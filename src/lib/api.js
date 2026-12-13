import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAppStore } from '../store.js';

// True in the GitHub Pages build (VITE_STATIC=1): there is no server, and the
// API runs in the browser against the bundled content database.
export const STATIC_SITE = import.meta.env.VITE_STATIC === '1';

export async function api(path, { method = 'GET', body, signal } = {}) {
  if (STATIC_SITE) {
    const { handle } = await import('../static/backend.js');
    const data = await handle(path, { method, body });
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    return data;
  }
  const headers = {};
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (path.startsWith('/admin')) {
    const token = useAppStore.getState().adminToken;
    if (token) headers['x-admin-token'] = token;
  }
  const res = await fetch(`/api${path}`, { method, headers, signal, body: body !== undefined ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const qs = (params) => {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '' && v !== false) s.set(k, v === true ? '1' : String(v));
  const str = s.toString();
  return str ? `?${str}` : '';
};

export const useApi = (path, opts = {}) =>
  useQuery({ queryKey: [path], queryFn: () => api(path), enabled: path != null && opts.enabled !== false, staleTime: opts.staleTime ?? 60_000, placeholderData: opts.keepPrevious ? (p) => p : undefined });

/** Mutation that invalidates the given query keys (prefix match on the path string). */
export function useApiMutation(fn, invalidate = []) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      qc.invalidateQueries({
        predicate: (q) => invalidate.some((p) => String(q.queryKey[0]).startsWith(p)),
      });
    },
  });
}
