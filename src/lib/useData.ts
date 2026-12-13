import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

type DataState<T> = {
  data: T | undefined;
  error: string | null;
  loading: boolean;
  reload: () => void;
};

/**
 * Loads data for a screen and reloads it each time the screen comes back
 * into view, so a change made elsewhere (a new session, a rating) shows up.
 */
export function useData<T>(load: () => Promise<T>, deps: unknown[] = []): DataState<T> {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const run = useRef(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const reload = useCallback(() => {
    const id = ++run.current;
    load()
      .then((value) => {
        if (id !== run.current) return;
        setData(value);
        setError(null);
      })
      .catch((e: unknown) => {
        if (id !== run.current) return;
        setError(e instanceof Error ? e.message : String(e));
      })
      .finally(() => {
        if (id === run.current) setLoading(false);
      });
  }, deps);

  useFocusEffect(reload);

  return { data, error, loading, reload };
}
