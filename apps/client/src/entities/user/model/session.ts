import { create } from 'zustand';
import {
  clearSession,
  getRefreshToken,
  getToken,
  setRefreshToken,
  setToken,
  setUnauthorizedHandler,
  toApiError,
} from '../../../shared/api';
import * as authApi from '../api/auth';
import type { User } from './types';

interface AuthState {
  user: User | null;
  initializing: boolean;
  init: () => Promise<void>;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string) => Promise<void>;
  logout: () => void;
  changePassword: (oldPassword: string, newPassword: string) => Promise<void>;
}

// Единственный стор сущности: текущая сессия нужна одновременно роутеру,
// layout, формам и axios-интерцептору. Данные запросов сюда не попадают.
export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  initializing: !!getToken(),

  init: async () => {
    if (!getToken()) {
      set({ initializing: false });
      return;
    }
    try {
      set({ user: await authApi.me(), initializing: false });
    } catch (e) {
      // Стираем сессию только при явном отказе в авторизации (после попытки
      // рефреша); сетевой сбой не должен уничтожать сохранённые токены.
      const err = toApiError(e);
      if (err.status === 401 || err.status === 403) clearSession();
      set({ user: null, initializing: false });
    }
  },

  login: async (username, password) => {
    const { token, refreshToken, user } = await authApi.login(username, password);
    setToken(token);
    setRefreshToken(refreshToken);
    set({ user });
  },

  register: async (username, password) => {
    const { token, refreshToken, user } = await authApi.register(username, password);
    setToken(token);
    setRefreshToken(refreshToken);
    set({ user });
  },

  logout: () => {
    void authApi.logout(getRefreshToken()).catch(() => undefined);
    clearSession();
    set({ user: null });
  },

  changePassword: async (oldPassword, newPassword) => {
    const data = await authApi.changePassword(oldPassword, newPassword);
    if (data.token && data.refreshToken) {
      setToken(data.token);
      setRefreshToken(data.refreshToken);
    }
  },
}));

setUnauthorizedHandler(() => useAuthStore.getState().logout());
