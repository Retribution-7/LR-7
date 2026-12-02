import { api, unwrap } from '../../../shared/api';
import type { AuthResponse, ChangePasswordResponse, User } from '../model/types';

export const login = (username: string, password: string) =>
  unwrap(api.post<AuthResponse>('/auth/login', { username, password }));

export const register = (username: string, password: string) =>
  unwrap(api.post<AuthResponse>('/auth/register', { username, password }));

export const me = () => unwrap(api.get<User>('/auth/me'));

export const logout = async (refreshToken: string | null): Promise<void> => {
  if (!refreshToken) return;
  await unwrap(api.post<{ message: string }>('/auth/logout', { refreshToken }));
};

export const changePassword = (oldPassword: string, newPassword: string) =>
  unwrap(api.post<ChangePasswordResponse>('/auth/change-password', { oldPassword, newPassword }));
