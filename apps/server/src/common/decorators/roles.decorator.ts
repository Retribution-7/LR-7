import { SetMetadata } from '@nestjs/common';

export type Role = 'admin' | 'user';

export const ROLES_KEY = 'roles';

/** Роли, необходимые для доступа к маршруту (проверяется RolesGuard). */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
