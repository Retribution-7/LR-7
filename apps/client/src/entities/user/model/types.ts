export type Role = 'admin' | 'user';

export interface User {
  id: number;
  username: string;
  role: Role;
}

export interface PublicUser {
  id: number;
  username: string;
  role: string;
}
