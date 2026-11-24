import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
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

/** Момент времени с точностью до секунды (сравнение с iat JWT). */
const nowToSecond = () => new Date(Math.floor(Date.now() / 1000) * 1000);

export interface TokenPair {
  token: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  // ─── Токены ────────────────────────────────────────────────────────────────

  private signToken(user: { id: number; username: string; role: string }): string {
    const payload: JwtPayload = {
      sub: String(user.id),
      username: user.username,
      role: user.role as JwtPayload['role'],
    };
    return this.jwt.sign(payload);
  }

  private async issueRefreshToken(userId: number): Promise<string> {
    const token = crypto.randomBytes(32).toString('hex');
    await this.prisma.refreshToken.create({
      data: {
        tokenHash: sha256(token),
        userId,
        expiresAt: new Date(Date.now() + this.config.getOrThrow<number>('jwt.refreshTtlMs')),
      },
    });
    return token;
  }

  private async authPayload(user: { id: number; username: string; role: string | { name: string } }): Promise<TokenPair> {
    const role = typeof user.role === 'string' ? user.role : user.role.name;
    return {
      token: this.signToken({ id: user.id, username: user.username, role }),
      refreshToken: await this.issueRefreshToken(user.id),
    };
  }

  /**
   * Ротация refresh-токена: атомарная (один победитель).
   * Повторное использование отозванного токена невозможно — запись удаляется.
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

    const { count } = await this.prisma.refreshToken.deleteMany({ where: { id: stored.id } });
    if (count === 0) {
      // параллельный запрос уже произвёл ротацию — этот токен считается использованным
      throw new HttpError(401, 'Сессия недействительна или истекла — войдите заново');
    }

    const refreshToken = await this.issueRefreshToken(stored.userId);
    return {
      token: this.signToken({ id: stored.user.id, username: stored.user.username, role: stored.user.role.name }),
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

    return { ...(await this.authPayload(user)), user: toPublicUser(user) };
  }

  async login(dto: LoginDto): Promise<TokenPair & { user: PublicUser }> {
    const user = await this.prisma.user.findUnique({ where: { username: dto.username }, include: { role: true } });
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new HttpError(401, 'Неверный логин или пароль');
    }
    return { ...(await this.authPayload(user)), user: toPublicUser(user) };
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

    await this.prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: await bcrypt.hash(dto.newPassword, 10), passwordChangedAt: nowToSecond() },
    });
    await this.revokeUserTokens(user.id);

    return { message: 'Пароль изменён', ...(await this.authPayload(user)) };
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
        passwordChangedAt: nowToSecond(),
      },
    });
    await this.revokeUserTokens(user.id);
    return { message: 'Пароль восстановлен' };
  }
}
