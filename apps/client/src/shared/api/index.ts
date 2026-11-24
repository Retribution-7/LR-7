export { api, setUnauthorizedHandler } from './client';
export { toApiError, type ApiError, type FieldIssue } from './errors';
export { useDetail } from './useDetail';
export {
  clearSession,
  getRefreshToken,
  getToken,
  setRefreshToken,
  setToken,
} from './session';
import { FILES_URL } from '../config';

/** Публичный URL загруженного файла. */
export const fileUrl = (path?: string | null) => (path ? `${FILES_URL}${path}` : null);
