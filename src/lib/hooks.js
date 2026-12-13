import { useEffect } from 'react';
import { useApi } from './api.js';

/** Continuities are needed by many components for badges and colors. */
export function useContinuities() {
  const { data } = useApi('/continuities', { staleTime: 10 * 60_000 });
  return data ?? [];
}

export function useMeta() {
  return useApi('/meta', { staleTime: 5 * 60_000 }).data;
}

export function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · Universe Explorer` : 'Universe Explorer: an unofficial guide to Marvel on screen';
  }, [title]);
}
