import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './client';
import { toApiError } from './errors';

export function useDetail<T>(resource: string, id: number) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const seq = useRef(0);

  const reload = useCallback(async () => {
    const my = ++seq.current;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<T>(`/${resource}/${id}`);
      if (my !== seq.current) return;
      setData(res.data);
      setNotFound(false);
    } catch (e) {
      if (my !== seq.current) return;
      const err = toApiError(e);
      if (err.status === 404) {
        setNotFound(true);
      } else {
        setNotFound(false);
        setError(err.message);
      }
    } finally {
      if (my === seq.current) setLoading(false);
    }
  }, [resource, id]);

  useEffect(() => {
    // Смена записи: сбрасываем данные предыдущей, чтобы не показать
    // чужую запись под новым id, пока идёт загрузка.
    setData(null);
    setNotFound(false);
    void reload();
  }, [reload]);

  return { data, loading, notFound, error, reload };
}
