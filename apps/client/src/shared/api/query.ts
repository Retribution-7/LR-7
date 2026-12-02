import type { ListParams } from '../types';

/** Разворачивает параметры списка в query-параметры запроса к API. */
export const toListQuery = (params: ListParams): Record<string, string | number> => {
  const query: Record<string, string | number> = {
    page: params.page,
    limit: params.limit,
    sortBy: params.sortBy,
    order: params.order,
  };
  if (params.search) query.search = params.search;
  for (const [k, v] of Object.entries(params.filters)) if (v) query[k] = v;
  return query;
};
