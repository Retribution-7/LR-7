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

  // ─── Токены ────────────────────────────────────────────────────────────────

  private signToken(user: TokenOwner): string {
    const payload: JwtPayload = {
      sub: String(user.id),
      username: user.username,
      role: (typeof user.role === 'string' ? user.role : user.role.name) as JwtPayload['role'],
      tv: user.tokenVersion,
    };
    return this.jwt.sign(payload);
  }

  /** Создаёт refresh-токен в указанном клиенте/транзакции, возвращает сырой токен. */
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

  /**
   * Ротация refresh-токена: атомарная (один победитель).
   * Удаление старого и создание нового происходят в одной транзакции:
   * - deleteMany с проверкой count защищает от параллельных запросов — выигрывает ровно один;
   * - при ошибке создания нового токена транзакция откатывается и старый токен остаётся действительным.
   */
  private async rotateRefreshToken(token: string): Promise<TokenPair & { user: { id: number; username: string; role: { name: string } } }> {
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: sha256(token) },
      include: { user: { include: { role: true } } },
    });
    if (!stored || stored.expiresAt <= new Date()) {
      if (stored) await this.prisma.refreshToken.deleteMany({ where: { id: stored.id } });
      throw new HttpError(401, 'Сессия недействительна или истекла — войдите заново');
    }

    const refreshToken = await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.refreshToken.deleteMany({ where: { id: stored.id } });
      if (count === 0) return null;
      return this.createRefreshToken(tx, stored.userId);
    });
    if (!refreshToken) {
      // параллельный запрос уже произвёл ротацию — этот токен считается использованным
      throw new HttpError(401, 'Сессия недействительна или истекла — войдите заново');
    }

    return {
      token: this.signToken({ ...stored.user, role: stored.user.role.name }),
      refreshToken,
      user: stored.user,
    };
  }

  private async revokeUserTokens(userId: number): Promise<void> {
    await this.prisma.refreshToken.deleteMany({ where: { userId } });
  }

  // ─── Сценарии ──────────────────────────────────────────────────────────────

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
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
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

    // увеличение версии токена мгновенно инвалидирует все ранее выданные access-токены
    const updated = await this.prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: await bcrypt.hash(dto.newPassword, 10), tokenVersion: { increment: 1 } },
    });
    await this.revokeUserTokens(user.id);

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
    const user = await this.prisma.user.findFirst({
      where: { resetTokenHash: sha256(dto.token), resetTokenExpiresAt: { gt: new Date() } },
    });
    if (!user) {
      throw new HttpError(400, 'Ссылка для восстановления недействительна или истекла', [
        { path: 'token', message: 'Ссылка недействительна или истекла' },
      ]);
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await bcrypt.hash(dto.newPassword, 10),
        resetTokenHash: null,
        resetTokenExpiresAt: null,
        tokenVersion: { increment: 1 },
      },
    });
    await this.revokeUserTokens(user.id);
    return { message: 'Пароль восстановлен' };
  }
}
