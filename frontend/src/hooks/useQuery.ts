"use client";
import { useState, useEffect, useCallback } from "react";

interface UseQueryResult<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

/**
 * useQuery — minimal data-fetching hook.
 * Re-runs whenever `key` changes (like SWR key).
 *
 * Usage:
 *   const { data, loading, error } = useQuery(
 *     ["vendors", category],
 *     () => vendorsApi.list({ category })
 *   );
 */
export function useQuery<T>(
  key: unknown[],
  fetcher: () => Promise<T>
): UseQueryResult<T> {
  const [data,    setData]    = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);
  const [tick,    setTick]    = useState(0);

  const refetch = useCallback(() => setTick(t => t + 1), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetcher()
      .then(d => { if (!cancelled) { setData(d); setLoading(false); } })
      .catch(e => { if (!cancelled) { setError(e?.message ?? "Error"); setLoading(false); } });

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...key, tick]);

  return { data, loading, error, refetch };
}

/**
 * useMutation — wraps an async action with loading/error state.
 *
 * Usage:
 *   const { mutate, loading, error } = useMutation(
 *     (ref: string) => paymentsApi.initiate({ ... })
 *   );
 */
export function useMutation<TArgs, TResult>(
  fn: (args: TArgs) => Promise<TResult>
) {
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState<string | null>(null);
  const [data,    setData]    = useState<TResult | null>(null);

  const mutate = useCallback(async (args: TArgs): Promise<TResult | null> => {
    setLoading(true);
    setError(null);
    try {
      const result = await fn(args);
      setData(result);
      setLoading(false);
      return result;
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Unknown error";
      setError(msg);
      setLoading(false);
      return null;
    }
  }, [fn]);

  return { mutate, loading, error, data };
}
