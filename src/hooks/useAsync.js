import { useCallback, useState } from 'react';

// Generic {data, error, loading, run()} wrapper to avoid repeating try/catch/loading
// boilerplate in every page that fires off a single async call (e.g. on mount).
export function useAsync(asyncFn, initialData = null) {
  const [data, setData] = useState(initialData);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const run = useCallback(
    async (...args) => {
      setLoading(true);
      setError(null);
      try {
        const result = await asyncFn(...args);
        setData(result);
        return result;
      } catch (err) {
        setError(err);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [asyncFn]
  );

  return { data, error, loading, run, setData };
}
