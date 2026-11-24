import type { Role } from '../decorators/roles.decorator';

export interface AuthUser {
  id: number;
  username: string;
  role: Role;
}
