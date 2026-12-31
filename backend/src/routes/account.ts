import path from 'node:path';
import express, { Router, type Request, type Response } from 'express';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { passwordSchema, toEmail, toUserId } from '../lib/accounts';
import { distDir, env, isAdminEmail } from '../lib/env';
import { currentUser, requireUser, serviceClient, underLimit, userClient } from '../lib/supabase';
import { hasEnded, isRunning, planEnds } from '../lib/monthly';
import { trackerPlan } from '../lib/tracker';
import type { ProgramSlug } from '../shared/config';

export const accountRoutes = Router();
const json = express.json({ limit: '10kb' });
const isId = (s: unknown): s is string => z.uuid().safeParse(s).success;

accountRoutes.get('/auth/me', async (req, res) => {
  const user = await currentUser(req, res);
  res.json({ admin: isAdminEmail(user?.email), signedIn: !!user });
});

accountRoutes.post('/auth/login', json, async (req, res) => {
  const id = String(req.body?.userId ?? '').trim().toLowerCase().slice(0, 200);
  const password = String(req.body?.password ?? '').slice(0, 200);
  if (!id || !password) return void res.status(400).json({ error: 'Please enter your user ID and password.' });
  if (!(await underLimit(`login:${id}`, 10, 900)) || !(await underLimit(`login-ip:${req.ip}`, 50, 900))) return void res.status(429).json({ error: 'Too many tries. Please wait 15 minutes.' });
  const { data, error } = await userClient(req, res).auth.signInWithPassword({ email: toEmail(id), password });
  if (error) return void res.status(401).json({ error: 'That user ID or password is not right.' });
  res.json({ to: isAdminEmail(data.user.email) ? '/admin' : '/my-plan' });
});

// Forgot password, handled by the sign-in service: it emails a code, and the code allows a new password.
const oneTime = () => createClient(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'), { auth: { persistSession: false, autoRefreshToken: false } });
const emailSchema = z.string().trim().toLowerCase().max(200).pipe(z.email('Please enter your email address.'));

accountRoutes.post('/auth/forgot', json, async (req, res) => {
  const email = emailSchema.safeParse(req.body?.email);
  if (!email.success) return void res.status(400).json({ error: 'Please enter your email address.' });
  if (!(await underLimit(`forgot:${email.data}`, 3, 900)) || !(await underLimit(`forgot-ip:${req.ip}`, 10, 900))) return void res.status(429).json({ error: 'Too many tries. Please wait 15 minutes.' });
  const { error } = await oneTime().auth.resetPasswordForEmail(email.data);
  if (error) console.error('Reset email failed', error.message);
  res.json({ ok: true }); // the same answer for every address, so nobody can find out which have an account
});

accountRoutes.post('/auth/reset', json, async (req, res) => {
  const email = emailSchema.safeParse(req.body?.email), password = passwordSchema.safeParse(req.body?.password);
  const token = String(req.body?.code ?? '').replace(/\s/g, '');
  if (!email.success || !/^\d{6,10}$/.test(token)) return void res.status(400).json({ error: 'Please enter your email and the code we sent.' });
  if (!password.success) return void res.status(400).json({ error: password.error.issues[0].message });
  if (!(await underLimit(`reset:${email.data}`, 5, 900)) || !(await underLimit(`reset-ip:${req.ip}`, 20, 900))) return void res.status(429).json({ error: 'Too many tries. Please wait 15 minutes.' });
  const client = oneTime();
  if ((await client.auth.verifyOtp({ email: email.data, token, type: 'recovery' })).error) return void res.status(400).json({ error: 'That code is wrong or too old. Ask for a new one.' });
  const { error } = await client.auth.updateUser({ password: password.data });
  if (error) return void res.status(400).json({ error: 'Please choose a different, stronger password, and ask for a new code.' });
  await client.auth.signOut(); // every device must sign in with the new password
  res.json({ ok: true });
});

accountRoutes.post('/auth/logout', async (req, res) => {
  await userClient(req, res).auth.signOut({ scope: 'local' }); // this device only; others stay signed in
  res.json({ ok: true });
});

accountRoutes.get('/account/orders', requireUser, async (req, res) => {
  const db = userClient(req, res);
  const [orders, plans] = await Promise.all([
    db.from('orders').select('id, program, status, created_at, delivered_at').order('created_at', { ascending: false }),
    db.from('plans').select('id, order_id'),
  ]);
  if (orders.error || plans.error) throw orders.error ?? plans.error;
  res.json({ userId: toUserId(res.locals.user.email), orders: orders.data.map(({ delivered_at, ...o }) => {
    const endsAt = planEnds(res.locals.user.email, delivered_at);
    return { ...o, endsAt, ended: hasEnded(endsAt), planId: plans.data.find((p) => p.order_id === o.id)?.id ?? null };
  }) });
});

accountRoutes.delete('/account/orders/:id', requireUser, json, async (req, res) => {
  if (req.body?.sure !== true || !isId(req.params.id)) return void res.status(400).json({ error: 'Please confirm first.' });
  // Database rules return the order only if it belongs to this customer
  const { data: own } = await userClient(req, res).from('orders').select('id').eq('id', req.params.id).in('status', ['delivered', 'refunded']).maybeSingle();
  if (!own) return void res.status(404).json({ error: 'Not found' });
  const db = serviceClient();
  const a = await db.from('plans').delete().eq('order_id', own.id);
  const b = await db.from('orders').update({ answers: null }).eq('id', own.id);
  if (a.error || b.error) throw new Error('Delete failed');
  res.json({ ok: true });
});

// Tracker progress. Database rules decide whether this customer may read or change this plan.
accountRoutes.get('/progress/:id', requireUser, async (req, res) => {
  if (!isId(req.params.id)) return void res.status(404).json({ error: 'Not found' });
  const { data } = await userClient(req, res).from('progress').select('state, rev').eq('plan_id', req.params.id).maybeSingle();
  if (data && (await isRunning(req.params.id))) res.json(data); else res.status(404).json({ error: 'Not found' });
});

const bodySchema = z.object({ rev: z.number().int().min(0), state: z.record(z.string(), z.unknown()) });

accountRoutes.put('/progress/:id', requireUser, express.text({ type: '*/*', limit: '500kb' }), async (req, res) => {
  const id = req.params.id;
  let parsed: unknown = null;
  try { parsed = JSON.parse(req.body); } catch { /* handled below */ }
  const body = bodySchema.safeParse(parsed);
  if (!isId(id) || !body.success) return void res.status(400).json({ error: 'Bad request' });
  const db = userClient(req, res);
  const { rev, state } = body.data;
  // An ended plan takes no changes. They stay on the device and are saved after renewal.
  if (!(await isRunning(id))) return void res.status(404).json({ error: 'This plan has ended.' });

  // Saves only when this device has seen the latest version. Otherwise it gets that version to merge.
  const saved = rev === 0
    ? await db.from('progress').insert({ plan_id: id, state }).select('rev').maybeSingle()
    : await db.from('progress').update({ state, rev: rev + 1, updated_at: new Date().toISOString() }).eq('plan_id', id).eq('rev', rev).select('rev').maybeSingle();
  if (saved.data) return void res.json({ rev: saved.data.rev });
  if (saved.error && saved.error.code !== '23505' && saved.error.code !== '42501') { console.error('Progress save failed', saved.error.message); return void res.status(500).json({ error: 'Try again' }); }
  const { data: latest } = await db.from('progress').select('state, rev').eq('plan_id', id).maybeSingle();
  if (latest) res.status(409).json(latest); else res.status(404).json({ error: 'Not found' });
});

/** The signed-in customer's plan, or null when it is not theirs. */
async function ownPlan(req: Request, res: Response) {
  const id = String(req.params.id);
  if (!isId(id)) return null;
  const { data: plan } = await userClient(req, res).from('plans').select('id, order_id, days, progress(state, rev)').eq('id', id).maybeSingle();
  if (!plan || !(await isRunning(plan.id))) return null;
  // Ownership was just proven by the query above; the name lives in a column customers cannot read directly.
  const { data: order } = await serviceClient().from('orders').select('program, answers').eq('id', plan.order_id).single();
  if (!order) return null;
  const progress = (Array.isArray(plan.progress) ? plan.progress[0] : plan.progress) ?? null;
  return trackerPlan(plan.id, order.program as ProgramSlug, plan.days, order.answers?.personName ?? '', progress);
}

// Everything the tracker screen runs on. Database rules decide whether this customer may see the plan.
accountRoutes.get('/plan/:id', requireUser, async (req, res) => {
  const plan = await ownPlan(req, res);
  res.set('Cache-Control', 'private, no-store');
  if (plan) res.json(plan); else res.status(404).json({ error: 'We could not find that plan.' });
});

/** The tracker's page is handed out only to the customer it belongs to. */
export async function trackerPage(req: Request, res: Response) {
  if (!(await currentUser(req, res))) return res.redirect(303, '/login');
  if (!(await ownPlan(req, res))) return res.redirect(303, '/my-plan');
  res.set({ 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' }).sendFile(path.join(distDir(), 'tracker.html'));
}
