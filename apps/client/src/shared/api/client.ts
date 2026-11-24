import axios from 'axios';
import { API_URL } from '../config';
import { getRefreshToken, getToken, setRefreshToken, setToken } from './session';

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
    const { data } = await axios.post<TokenPair>(`${API_URL}/auth/refresh`, { refreshToken });
    setToken(data.token);
    setRefreshToken(data.refreshToken);
    return data;
  })().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
};

/**
 * Обработчик «сессия недействительна»: вызывается, когда refresh невозможен.
 * Регистрируется слоем entities/user — shared ничего не знает о пользователях.
 */
let onUnauthorized: (() => void) | null = null;

export const setUnauthorizedHandler = (handler: () => void): void => {
  onUnauthorized = handler;
};

api.interceptors.response.use(undefined, async (error) => {
  const original = error.config;
  if (axios.isAxiosError(error) && error.response?.status === 401 && original && !original._retry) {
    const url = original.url ?? '';
    if (!url.includes('/auth/')) {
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
