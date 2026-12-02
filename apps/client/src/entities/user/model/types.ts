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

export interface AuthResponse {
  token: string;
  refreshToken: string;
  user: User;
}

export interface ChangePasswordResponse {
  message: string;
  token: string;
  refreshToken: string;
}
