import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { HttpError } from '../exceptions/http-error';
import type { AuthUser } from '../interfaces/auth-user';

/**
 * Глобальная аутентификация по JWT (Bearer).
 * Маршруты с @Public() пропускаются; для остальных требуется валидный access-токен.
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const req = context.switchToHttp().getRequest();
    const header = req.headers.authorization as string | undefined;
    if (!header || !header.startsWith('Bearer ')) {
      throw new HttpError(401, 'Требуется авторизация: передайте Bearer-токен');
    }
    return super.canActivate(context);
  }

  handleRequest<TUser = AuthUser>(err: unknown, user: unknown): TUser {
    if (err) throw err;
    if (user) return user as TUser;
    throw new HttpError(401, 'Недействительный или истёкший токен');
  }
}
