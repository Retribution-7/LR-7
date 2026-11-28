import { create } from 'zustand';
import { api, fetchAll, toApiError } from '../../../shared/api';
import { notifyError } from '../../../shared/lib/notify';
import type { Role, User } from './types';

interface UsersState {
  items: User[];
  total: number;
  loading: boolean;
  load: () => Promise<void>;
  setRole: (id: number, role: Role) => Promise<boolean>;
  remove: (id: number) => Promise<boolean>;
}

export const useUsersStore = create<UsersState>((set, get) => ({
  items: [],
  total: 0,
  loading: false,

  load: async () => {
    set({ loading: true });
    try {
      // все страницы: список пользователей не должен обрезаться на 100 записях
      const items = await fetchAll<User>('users');
      set({ items, total: items.length, loading: false });
    } catch (e) {
      set({ loading: false });
      notifyError('Не удалось загрузить пользователей', toApiError(e).message);
    }
  },

  setRole: async (id, role) => {
    try {
      const { data } = await api.patch<User>(`/users/${id}`, { role });
      set({ items: get().items.map((u) => (u.id === id ? data : u)) });
      return true;
    } catch (e) {
      notifyError('Не удалось изменить роль', toApiError(e).message);
      return false;
    }
  },

  remove: async (id) => {
    try {
      await api.delete(`/users/${id}`);
      set({ items: get().items.filter((u) => u.id !== id), total: get().total - 1 });
      return true;
    } catch (e) {
      notifyError('Не удалось удалить пользователя', toApiError(e).message);
      return false;
    }
  },
}));
