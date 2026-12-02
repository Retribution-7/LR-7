import type { Paged } from '../types';
import { api } from './client';
import { toApiError } from './errors';

const PAGE_LIMIT = 100;

/**
 * Загружает все страницы списка: сервер ограничивает `limit` значением 100,
 * поэтому запросы идут постранично, пока не будут получены все записи.
 */
export async function fetchAll<T>(resource: string, params: Record<string, unknown> = {}): Promise<T[]> {
  try {
    const first = await api.get<Paged<T>>(`/${resource}`, { params: { ...params, page: 1, limit: PAGE_LIMIT } });
    const items = [...first.data.data];
    for (let page = 2; page <= first.data.pages; page++) {
      const res = await api.get<Paged<T>>(`/${resource}`, { params: { ...params, page, limit: PAGE_LIMIT } });
      items.push(...res.data.data);
    }
    return items;
  } catch (e) {
    throw toApiError(e);
  }
}
