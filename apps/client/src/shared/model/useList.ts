import { useCallback, useEffect, useRef, useState } from 'react';
import { toApiError } from '../api';

export interface AsyncList<T> {
  items: T[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
}

/**
 * Локальный список из api сущности: справочник для селектов, админ-список
 * пользователей. Запрашивается при включении и живёт в компоненте — глобального
 * кеша нет, поэтому данные не могут устареть между экранами.
 */
export function useList<T extends { id: number }>(
  fetcher: () => Promise<T[]>,
  enabled = true,
): AsyncList<T> {
  const fetchRef = useRef(fetcher);
  fetchRef.current = fetcher;

  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const seq = useRef(0);

  const reload = useCallback(async () => {
    const mine = ++seq.current;
    setLoading(true);
    setError(null);
    try {
      const res = await fetchRef.current();
      if (mine !== seq.current) return;
      setItems(res);
    } catch (e) {
      if (mine === seq.current) setError(toApiError(e).message);
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    void reload();
    return () => {
      seq.current++;
    };
  }, [enabled, reload]);

  return { items, loading, error, reload };
}
