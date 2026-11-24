import type { Role } from '../decorators/roles.decorator';

export interface PublicUser {
  id: number;
  username: string;
  role: string;
}

/** Публичное представление пользователя (без хеша пароля и служебных полей). */
export function toPublicUser(u: { id: number; username: string; role: { name: string } }): PublicUser {
  return { id: u.id, username: u.username, role: u.role.name };
}

export function toRole(name: string): Role {
  return name as Role;
}
