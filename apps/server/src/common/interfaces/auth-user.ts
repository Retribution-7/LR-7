import type { Role } from '../decorators/roles.decorator';

/** Пользователь, извлечённый из проверенного JWT (роль всегда актуальна из БД). */
export interface AuthUser {
  id: number;
  username: string;
  role: Role;
}
