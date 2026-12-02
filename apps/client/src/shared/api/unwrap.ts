import { toApiError } from './errors';

export const unwrap = <T>(request: Promise<{ data: T }>): Promise<T> =>
  request.then((res) => res.data).catch((e: unknown) => {
    throw toApiError(e);
  });
