import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '../../generated/prisma/client';
import { HttpError } from '../../common/exceptions/http-error';
import { ValidationError } from '../../common/exceptions/validation-error';
import type { AuthUser } from '../../common/interfaces/auth-user';
import { toPublicUser, type PublicUser } from '../../common/utils/users';
import { PrismaService } from '../../database/prisma.service';
import type {
  ChangePasswordDto,
  ForgotPasswordDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
} from './dto/auth.dto';
import type { JwtPayload } from './strategies/jwt.strategy';

const RESET_TTL_MS = 15 * 60 * 1000;

const sha256 = (s: string) => crypto.createHash('sha256').update(s).digest('hex');

// Фиктивный хэш для выравнивания времени ответа: несуществующий логин
// не должен отличаться по времени от неверного пароля.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync('timing-equalizer', 10);

export interface TokenPair {
  token: string;
  refreshToken: string;
}

interface TokenOwner {
  id: number;
  username: string;
  role: string | { name: string };
  tokenVersion: number;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}


  private signToken(user: TokenOwner): string {
    const payload: JwtPayload = {
      sub: String(user.id),
      username: user.username,
      role: (typeof user.role === 'string' ? user.role : user.role.name) as JwtPayload['role'],
      tv: user.tokenVersion,
    };
    return this.jwt.sign(payload);
  }

  private async createRefreshToken(client: Pick<PrismaService, 'refreshToken'>, userId: number): Promise<string> {
    const token = crypto.randomBytes(32).toString('hex');
    await client.refreshToken.create({
      data: {
        tokenHash: sha256(token),
        userId,
        expiresAt: new Date(Date.now() + this.config.getOrThrow<number>('jwt.refreshTtlMs')),
      },
    });
    return token;
  }

  private async issueRefreshToken(userId: number): Promise<string> {
    return this.createRefreshToken(this.prisma, userId);
  }

  private async authPayload(user: TokenOwner): Promise<TokenPair> {
    return {
      token: this.signToken(user),
      refreshToken: await this.issueRefreshToken(user.id),
    };
  }

  private async rotateRefreshToken(token: string): Promise<TokenPair & { user: { id: number; username: string; role: { name: string } } }> {
    const hash = sha256(token);
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: hash },
      include: { user: { include: { role: true } } },
    });
    if (!stored || stored.expiresAt <= new Date()) {
      if (stored) await this.prisma.refreshToken.deleteMany({ where: { id: stored.id } });
      // Replay уже ротированного токена — признак кражи сессии:
      // отзываем все refresh-токены пользователя.
      const reused = this.consumeRotated(hash);
      if (reused) {
        await this.revokeUserTokens(reused.userId);
        throw new HttpError(401, 'Сессия недействительна: обнаружено повторное использование токена');
      }
      throw new HttpError(401, 'Сессия недействительна или истекла — войдите заново');
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.refreshToken.deleteMany({ where: { id: stored.id } });
      if (count === 0) return null;
      const refreshToken = await this.createRefreshToken(tx, stored.userId);
      // Пользователя читаем внутри транзакции: access-токен должен нести
      // актуальные tokenVersion/роль, а не снимок до транзакции.
      const user = await tx.user.findUnique({ where: { id: stored.userId }, include: { role: true } });
      return { refreshToken, user };
    });
    if (!result || !result.user) {
      throw new HttpError(401, 'Сессия недействительна или истекла — войдите заново');
    }
    this.rememberRotated(hash, stored.userId, stored.expiresAt);

    return {
      token: this.signToken({ ...result.user, role: result.user.role.name }),
      refreshToken: result.refreshToken,
      user: result.user,
    };
  }

  // Хэши недавно ротированных refresh-токенов для обнаружения повторного
  // использования. Запись живёт до исходного срока годности токена;
  // при накоплении просроченные записи вычищаются.
  private readonly rotatedTokens = new Map<string, { userId: number; expiresAt: number }>();

  private rememberRotated(hash: string, userId: number, expiresAt: Date): void {
    if (this.rotatedTokens.size >= 1000) {
      const now = Date.now();
      for (const [key, value] of this.rotatedTokens) {
        if (value.expiresAt <= now) this.rotatedTokens.delete(key);
      }
    }
    this.rotatedTokens.set(hash, { userId, expiresAt: expiresAt.getTime() });
  }

  private consumeRotated(hash: string): { userId: number } | null {
    const hit = this.rotatedTokens.get(hash);
    if (!hit) return null;
    this.rotatedTokens.delete(hash);
    return hit.expiresAt > Date.now() ? { userId: hit.userId } : null;
  }

  private async revokeUserTokens(userId: number): Promise<void> {
    await this.prisma.refreshToken.deleteMany({ where: { userId } });
  }


  async register(dto: RegisterDto): Promise<TokenPair & { user: PublicUser }> {
    const existing = await this.prisma.user.findUnique({ where: { username: dto.username } });
    if (existing) {
      throw new HttpError(409, 'Пользователь с таким логином уже существует', [
        { path: 'username', message: 'Логин уже занят' },
      ]);
    }

    const user = await this.prisma.user.create({
      data: {
        username: dto.username,
        passwordHash: await bcrypt.hash(dto.password, 10),
        role: { connect: { name: 'user' } },
      },
      include: { role: true },
    });

    return { ...(await this.authPayload({ ...user, role: user.role.name })), user: toPublicUser(user) };
  }

  async login(dto: LoginDto): Promise<TokenPair & { user: PublicUser }> {
    const user = await this.prisma.user.findUnique({ where: { username: dto.username }, include: { role: true } });
    const valid = await bcrypt.compare(dto.password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);
    if (!user || !valid) {
      throw new HttpError(401, 'Неверный логин или пароль');
    }
    return { ...(await this.authPayload({ ...user, role: user.role.name })), user: toPublicUser(user) };
  }

  async refresh(refreshToken: string): Promise<TokenPair> {
    const { token, refreshToken: newRefreshToken } = await this.rotateRefreshToken(refreshToken);
    return { token, refreshToken: newRefreshToken };
  }

  async logout(refreshToken: string): Promise<{ message: string }> {
    await this.prisma.refreshToken.deleteMany({ where: { tokenHash: sha256(refreshToken) } });
    return { message: 'Сессия завершена' };
  }

  me(user: AuthUser): AuthUser {
    return user;
  }

  async changePassword(user: AuthUser, dto: ChangePasswordDto): Promise<{ message: string } & TokenPair> {
    const record = await this.prisma.user.findUnique({ where: { id: user.id } });
    if (!record || !(await bcrypt.compare(dto.oldPassword, record.passwordHash))) {
      throw new ValidationError([{ path: 'oldPassword', message: 'Неверный текущий пароль' }]);
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 10);
    const updated = await this.prisma.$transaction(async (tx) => {
      const record = await tx.user.update({
        where: { id: user.id },
        data: {
          passwordHash,
          tokenVersion: { increment: 1 },
          // активная reset-ссылка аннулируется вместе со сменой пароля
          resetTokenHash: null,
          resetTokenExpiresAt: null,
        },
      });
      await tx.refreshToken.deleteMany({ where: { userId: user.id } });
      return record;
    });

    return {
      message: 'Пароль изменён',
      ...(await this.authPayload({ ...user, role: user.role, tokenVersion: updated.tokenVersion })),
    };
  }

  async forgotPassword(dto: ForgotPasswordDto): Promise<{ message: string }> {
    const user = await this.prisma.user.findUnique({ where: { username: dto.username } });
    if (user) {
      const token = crypto.randomBytes(32).toString('hex');
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          resetTokenHash: sha256(token),
          resetTokenExpiresAt: new Date(Date.now() + RESET_TTL_MS),
        },
      });
      console.log(`[reset] ${this.config.getOrThrow<string>('clientOrigin')}/reset-password?token=${token}`);
    } else {
      console.log(`[reset] пользователь «${dto.username}» не найден — ссылка не выдана`);
    }
    return { message: 'Если указанный логин зарегистрирован, ссылка для восстановления отправлена' };
  }

  async resetPassword(dto: ResetPasswordDto): Promise<{ message: string }> {
    const hash = sha256(dto.token);
    const invalidToken = () =>
      new HttpError(400, 'Ссылка для восстановления недействительна или истекла', [
        { path: 'token', message: 'Ссылка недействительна или истекла' },
      ]);

    const user = await this.prisma.user.findFirst({
      where: { resetTokenHash: hash, resetTokenExpiresAt: { gt: new Date() } },
      select: { id: true },
    });
    if (!user) throw invalidToken();

    // Атомарное погашение токена (compare-and-swap): параллельный повторный
    // запрос не применит пароль второй раз.
    const passwordHash = await bcrypt.hash(dto.newPassword, 10);
    const { count } = await this.prisma.$transaction(async (tx) => {
      const res = await tx.user.updateMany({
        where: { id: user.id, resetTokenHash: hash, resetTokenExpiresAt: { gt: new Date() } },
        data: {
          passwordHash,
          resetTokenHash: null,
          resetTokenExpiresAt: null,
          tokenVersion: { increment: 1 },
        },
      });
      if (res.count > 0) await tx.refreshToken.deleteMany({ where: { userId: user.id } });
      return res;
    });
    if (count === 0) throw invalidToken();
    return { message: 'Пароль восстановлен' };
  }
}
