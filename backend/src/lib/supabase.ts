import { createServerClient, parseCookieHeader, serializeCookieHeader } from '@supabase/ssr';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import type { NextFunction, Request, Response } from 'express';
import { env, isAdminEmail, siteUrl } from './env';

// Acts as the signed-in customer. Database rules limit it to their own data.
// The session lives in cookies the browser's scripts cannot read.
export function userClient(req: Request, res: Response): SupabaseClient {
  return (res.locals.supabase ??= createServerClient(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'), {
    cookies: {
      getAll: () => parseCookieHeader(req.headers.cookie ?? '').map((c) => ({ name: c.name, value: c.value ?? '' })),
      setAll: (list) => {
        if (res.headersSent) return;
        for (const { name, value, options } of list)
          res.append('Set-Cookie', serializeCookieHeader(name, value, { ...options, httpOnly: true, secure: siteUrl().startsWith('https:') }));
      },
    },
  }));
}

// Bypasses database rules. Only for webhooks, jobs, and code that has already checked who is asking.
export function serviceClient() {
  return createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function currentUser(req: Request, res: Response): Promise<User | null> {
  const { data } = await userClient(req, res).auth.getUser();
  return data.user;
}

export async function requireUser(req: Request, res: Response, next: NextFunction) {
  const user = await currentUser(req, res);
  if (!user) return void res.status(401).json({ error: 'Signed out' });
  res.locals.user = user;
  next();
}

export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const user = await currentUser(req, res);
  if (!user) return void res.status(401).json({ error: 'Signed out' });
  if (!isAdminEmail(user.email)) return void res.status(403).json({ error: 'Not allowed' });
  res.locals.user = user;
  next();
}

export async function underLimit(key: string, max: number, seconds: number): Promise<boolean> {
  const { data, error } = await serviceClient().rpc('hit_rate_limit', { p_key: key, p_max: max, p_seconds: seconds });
  if (error) throw error;
  return data === true;
}
