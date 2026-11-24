import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { AuthUser } from '../../../common/interfaces/auth-user';
import type { Role } from '../../../common/decorators/roles.decorator';
import { HttpError } from '../../../common/exceptions/http-error';
import { PrismaService } from '../../../database/prisma.service';

export interface JwtPayload {
  sub: string;
  username: string;
  role: Role;
  tv?: number;
  iat?: number;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('jwt.secret'),
    });
  }

  async validate(payload: JwtPayload): Promise<AuthUser> {
    const user = await this.prisma.user.findUnique({
      where: { id: Number(payload.sub) },
      include: { role: true },
    });
    if (!user) throw new HttpError(401, 'Пользователь не найден');

    if ((payload.tv ?? 0) !== user.tokenVersion) {
      throw new HttpError(401, 'Недействительный или истёкший токен');
    }

    return { id: user.id, username: user.username, role: user.role.name as Role };
  }
}
