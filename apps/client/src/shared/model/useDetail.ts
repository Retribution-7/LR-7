import { useCallback, useEffect, useRef, useState } from 'react';
import { toApiError } from '../api';

export function useDetail<T>(fetchItem: (id: number) => Promise<T>, id: number) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const seq = useRef(0);

  const fetchRef = useRef(fetchItem);
  fetchRef.current = fetchItem;

  const reload = useCallback(async () => {
    const mine = ++seq.current;
    setLoading(true);
    setError(null);
    try {
      const res = await fetchRef.current(id);
      if (mine !== seq.current) return;
      setData(res);
      setNotFound(false);
    } catch (e) {
      if (mine !== seq.current) return;
      const err = toApiError(e);
      if (err.status === 404) {
        setNotFound(true);
      } else {
        setNotFound(false);
        setError(err.message);
      }
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setData(null);
    setNotFound(false);
    void reload();
    return () => {
      seq.current++;
    };
  }, [reload]);

  return { data, loading, notFound, error, reload };
}
