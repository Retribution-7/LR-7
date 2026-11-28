import axios from 'axios';
import { API_URL } from '../config';
import { getRefreshToken, getSessionEpoch, getToken, setRefreshToken, setToken } from './session';

export const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
  const t = getToken();
  if (t) config.headers.Authorization = `Bearer ${t}`;
  return config;
});

interface TokenPair {
  token: string;
  refreshToken: string;
}

let refreshInFlight: Promise<TokenPair> | null = null;

const refreshSession = (): Promise<TokenPair> => {
  refreshInFlight ??= (async () => {
    const refreshToken = getRefreshToken();
    if (!refreshToken) throw new Error('Refresh-токен отсутствует');
    const epoch = getSessionEpoch();
    const { data } = await axios.post<TokenPair>(`${API_URL}/auth/refresh`, { refreshToken });
    if (epoch !== getSessionEpoch()) {
      // Сессия завершилась во время обновления — не восстанавливаем токены
      throw new Error('Сессия завершена');
    }
    setToken(data.token);
    setRefreshToken(data.refreshToken);
    return data;
  })().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
};

let onUnauthorized: (() => void) | null = null;

export const setUnauthorizedHandler = (handler: () => void): void => {
  onUnauthorized = handler;
};

api.interceptors.response.use(undefined, async (error) => {
  const original = error.config;
  if (axios.isAxiosError(error) && error.response?.status === 401 && original && !original._retry) {
    const url = original.url ?? '';
    // Рефреш не выполняется только для эндпоинтов, где 401 — это штатный ответ.
    // /auth/me и /auth/change-password проходят рефреш, чтобы истёкший
    // access-токен не разлогинивал пользователя при загрузке страницы.
    const noRefresh = ['/auth/login', '/auth/register', '/auth/logout', '/auth/forgot-password', '/auth/reset-password', '/auth/refresh'];
    if (!noRefresh.some((p) => url.includes(p))) {
      original._retry = true;
      try {
        const { token } = await refreshSession();
        original.headers = { ...original.headers, Authorization: `Bearer ${token}` };
        return api.request(original);
      } catch {
        onUnauthorized?.();
      }
    }
  }
  return Promise.reject(error);
});
