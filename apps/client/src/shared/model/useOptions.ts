import { useEffect, useRef, useState } from 'react';
import { toApiError } from '../api';

export interface OptionsState<T> {
  items: T[];
  loading: boolean;
  error: string | null;
}

/**
 * Значения для селекта: запрашиваются при включении (например, при открытии
 * формы) и живут в компоненте. Глобального кеша нет, поэтому справочник не
 * может устареть между экранами.
 */
export function useOptions<T extends { id: number }>(
  fetcher: () => Promise<T[]>,
  enabled = true,
): OptionsState<T> {
  const fetchRef = useRef(fetcher);
  fetchRef.current = fetcher;

  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const seq = useRef(0);

  useEffect(() => {
    if (!enabled) return;
    const mine = ++seq.current;
    setLoading(true);
    setError(null);
    fetchRef
      .current()
      .then((res) => {
        if (mine === seq.current) setItems(res);
      })
      .catch((e: unknown) => {
        if (mine === seq.current) setError(toApiError(e).message);
      })
      .finally(() => {
        if (mine === seq.current) setLoading(false);
      });
    return () => {
      seq.current++;
    };
  }, [enabled]);

  return { items, loading, error };
}
