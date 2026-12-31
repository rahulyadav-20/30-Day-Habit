import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

export async function api<T = any>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, { method, headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error ?? 'Something went wrong. Please try again.'), { status: res.status, fields: data.fields as Record<string, string> | undefined });
  return data as T;
}

/** Loads private data. Signed-out visitors go to sign-in, and non-admins to their own plans. */
export function useLoad<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const go = useNavigate();
  const reload = useCallback(() => api<T>(path).then((d) => { setData(d); setError(''); }, (e) => {
    if (e.status === 401) go('/login', { replace: true });
    else if (e.status === 403) go('/my-plan', { replace: true });
    else setError(e.message);
  }), [path, go]);
  useEffect(() => { setData(null); void reload(); }, [reload]);
  return { data, error, reload };
}
