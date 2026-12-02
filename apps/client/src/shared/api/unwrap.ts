import { toApiError } from './errors';

/** Разворачивает ответ axios и нормализует любую ошибку в ApiError. */
export const unwrap = <T>(request: Promise<{ data: T }>): Promise<T> =>
  request.then((res) => res.data).catch((e: unknown) => {
    throw toApiError(e);
  });
