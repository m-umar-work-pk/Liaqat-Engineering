import { useState, useEffect, useCallback, useRef } from 'react';

const usePolling = (fetchFn, intervalMs = 5000, enabled = true) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const intervalRef = useRef(null);
  const mountedRef = useRef(true);

  const fetchData = useCallback(async () => {
    try {
      const result = await fetchFn();
      if (mountedRef.current) {
        setData(result);
        setError(null);
        setLoading(false);
      }
    } catch (err) {
      if (mountedRef.current) {
        setError(err.message);
        setLoading(false);
      }
    }
  }, [fetchFn]);

  useEffect(() => {
    mountedRef.current = true;
    if (!enabled) {
      return;
    }

    // fetchData only sets state after an await; call it through an
    // effect-local callback so the initial fetch counts as async work.
    const poll = () => {
      fetchData();
    };
    poll();
    intervalRef.current = setInterval(poll, intervalMs);

    return () => {
      mountedRef.current = false;
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [fetchData, intervalMs, enabled]);

  const refetch = useCallback(() => {
    fetchData();
  }, [fetchData]);

  // Polling disabled → nothing is in flight; adjust during render instead of in the effect
  if (!enabled && loading) setLoading(false);

  return { data, loading, error, refetch };
};

export default usePolling;
