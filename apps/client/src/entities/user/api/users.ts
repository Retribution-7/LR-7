import { api, fetchAll, unwrap } from '../../../shared/api';
import type { Role, User } from '../model/types';

export const listUsers = () => fetchAll<User>('users');

export const setUserRole = (id: number, role: Role) => unwrap(api.patch<User>(`/users/${id}`, { role }));

export const deleteUser = (id: number) =>
  unwrap(api.delete<{ message: string; id: number }>(`/users/${id}`));
