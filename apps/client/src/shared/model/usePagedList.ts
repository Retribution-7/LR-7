import { useCallback, useEffect, useRef, useState } from 'react';
import { toApiError } from '../api';
import type { ListParams, Paged } from '../types';

export interface PagedList<T> {
  items: T[];
  total: number;
  pages: number;
  params: ListParams;
  loading: boolean;
  error: string | null;
  load: () => Promise<void>;
  setParams: (p: Partial<ListParams>) => void;
  setFilter: (key: string, value: string) => void;
  resetParams: () => void;
}

const makeParams = (sortBy: string, order: 'asc' | 'desc'): ListParams => ({
  page: 1,
  limit: 10,
  search: '',
  sortBy,
  order,
  filters: {},
});

/**
 * Жизненный цикл пагинированного списка: данные и статус запроса живут в
 * компоненте-владельце экрана и умирают вместе с ним. Это локальное состояние
 * запроса к api сущности, а не глобальный стор.
 */
export function usePagedList<T>(
  fetchPage: (params: ListParams) => Promise<Paged<T>>,
  defaults: { sortBy: string; order?: 'asc' | 'desc' },
): PagedList<T> {
  const defaultsRef = useRef(defaults);
  defaultsRef.current = defaults;
  const fetchRef = useRef(fetchPage);
  fetchRef.current = fetchPage;

  const [params, setParams] = useState<ListParams>(() =>
    makeParams(defaults.sortBy, defaults.order ?? 'asc'),
  );
  const [data, setData] = useState<{ items: T[]; total: number; pages: number }>({
    items: [],
    total: 0,
    pages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const seq = useRef(0);

  const load = useCallback(async () => {
    const mine = ++seq.current;
    setLoading(true);
    setError(null);
    try {
      const res = await fetchRef.current(params);
      if (mine !== seq.current) return;
      setData({ items: res.data, total: res.total, pages: res.pages });
    } catch (e) {
      if (mine === seq.current) setError(toApiError(e).message);
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, [params]);

  useEffect(() => {
    void load();
    return () => {
      seq.current++;
    };
  }, [load]);

  const setParamsAndReload = (p: Partial<ListParams>) => setParams((s) => ({ ...s, page: 1, ...p }));

  const setFilter = (key: string, value: string) =>
    setParams((s) => ({ ...s, page: 1, filters: { ...s.filters, [key]: value } }));

  const resetParams = () =>
    setParams((s) => ({
      ...makeParams(defaultsRef.current.sortBy, defaultsRef.current.order ?? 'asc'),
      limit: s.limit,
    }));

  return {
    ...data,
    params,
    loading,
    error,
    load,
    setParams: setParamsAndReload,
    setFilter,
    resetParams,
  };
}
