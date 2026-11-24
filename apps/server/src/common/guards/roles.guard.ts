import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY, Role } from '../decorators/roles.decorator';
import { HttpError } from '../exceptions/http-error';

/**
 * Глобальная авторизация по ролям.
 * Требуемые роли задаются декоратором @Roles(); без него доступ открыт
 * любому аутентифицированному пользователю.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!roles || roles.length === 0) return true;

    const { user } = context.switchToHttp().getRequest();
    if (!user || !roles.includes(user.role)) {
      throw new HttpError(403, `Недостаточно прав: требуется роль ${roles.join(' или ')}`);
    }
    return true;
  }
}
