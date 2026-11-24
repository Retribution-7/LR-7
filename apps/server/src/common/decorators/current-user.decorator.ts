import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { AuthUser } from '../interfaces/auth-user';

/**
 * Текущий аутентифицированный пользователь.
 * Извлекается на уровне контроллера — Request не передаётся в бизнес-логику.
 */
export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): AuthUser => {
  return ctx.switchToHttp().getRequest().user;
});
