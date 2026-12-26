"use client";

import { useCallback, useRef, useState } from "react";

/**
 * Data fetched from the API, with its loading and error state.
 * `load(...args)` never throws; read `error` instead.
 *
 * @param fetcher async function returning the data
 * @param options.initial value before the first load
 * @param options.resetOnLoad clear old data while loading (otherwise it stays on screen)
 */
export function useResource(fetcher, { initial = null, initialLoading = false, resetOnLoad = false } = {}) {
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(initialLoading);
  const [error, setError] = useState("");

  const latest = useRef({ fetcher, initial, resetOnLoad });
  latest.current = { fetcher, initial, resetOnLoad };

  const load = useCallback(async (...args) => {
    const { fetcher, initial, resetOnLoad } = latest.current;
    setLoading(true);
    setError("");
    if (resetOnLoad) setData(initial);
    try {
      setData(await fetcher(...args));
    } catch (loadError) {
      if (resetOnLoad) setData(initial);
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  return { data, setData, loading, error, setError, load };
}
