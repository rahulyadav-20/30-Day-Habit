// The vision board and the community, for a signed-in customer's own plan.
import { createHash } from 'node:crypto';
import express, { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { requireUser, serviceClient, underLimit, userClient } from '../lib/supabase';
import { isRunning } from '../lib/monthly';
import { CHAT_MAX, winProblem } from '../lib/wall';

export const extraRoutes = Router();
export const PHOTOS_MAX = 6;
const WAITING_MAX = 3;
const isId = (s: unknown): s is string => z.uuid().safeParse(s).success;
const gone = (res: Response) => void res.status(404).json({ error: 'Not found' });

/** The plan's id, only when it belongs to the person asking (database rules decide) */
async function ownPlanId(req: Request, res: Response) {
  const id = String(req.params.plan);
  if (!isId(id)) return null;
  const { data } = await userClient(req, res).from('plans').select('id').eq('id', id).maybeSingle();
  return data && (await isRunning(id)) ? id : null;
}
const private_ = (res: Response) => res.set('Cache-Control', 'private, no-store');

// ---- vision board: up to six small photos, seen only by their owner
async function photos(plan: string) {
  const { data, error } = await serviceClient().from('photos').select('id, data, caption').eq('plan_id', plan).order('created_at');
  if (error) throw error;
  return data;
}

extraRoutes.get('/board/:plan', requireUser, async (req, res) => {
  const plan = await ownPlanId(req, res);
  if (!plan) return gone(res);
  private_(res).json({ photos: await photos(plan) });
});

const isJpeg = (data: string) => /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(data);

extraRoutes.post('/board/:plan', requireUser, express.json({ limit: '500kb' }), async (req, res) => {
  const plan = await ownPlanId(req, res), data = String(req.body?.data ?? '');
  if (!plan) return gone(res);
  if (data.length > 400000 || !isJpeg(data)) return void res.status(400).json({ error: 'That picture could not be used.' });
  if (!(await underLimit(`photo:${plan}`, 40, 3600))) return void res.status(429).json({ error: 'Too many pictures for now. Please try again later.' });
  if ((await photos(plan)).length >= PHOTOS_MAX) return void res.status(400).json({ error: `Your board holds ${PHOTOS_MAX} pictures. Remove one first.` });
  const { error } = await serviceClient().from('photos').insert({ plan_id: plan, data });
  if (error) throw error;
  res.json({ photos: await photos(plan) });
});

extraRoutes.put('/board/:plan/:id', requireUser, express.json({ limit: '2kb' }), async (req, res) => {
  const plan = await ownPlanId(req, res), caption = String(req.body?.caption ?? '').replace(/\s+/g, ' ').trim().slice(0, 60);
  if (!plan || !isId(req.params.id)) return gone(res);
  const { error } = await serviceClient().from('photos').update({ caption }).eq('id', req.params.id).eq('plan_id', plan);
  if (error) throw error;
  res.json({ photos: await photos(plan) });
});

extraRoutes.delete('/board/:plan/:id', requireUser, async (req, res) => {
  const plan = await ownPlanId(req, res);
  if (!plan || !isId(req.params.id)) return gone(res);
  const { error } = await serviceClient().from('photos').delete().eq('id', req.params.id).eq('plan_id', plan);
  if (error) throw error;
  res.json({ photos: await photos(plan) });
});

// ---- community: approved dreams and wins are shown to every customer, without a name
async function wall(plan: string) {
  const db = serviceClient();
  const [shared, mine, cheered] = await Promise.all([
    db.from('wins').select('id, kind, text, cheers(count)').not('approved_at', 'is', null).order('approved_at', { ascending: false }).limit(30),
    db.from('wins').select('id, kind, text, approved_at').eq('plan_id', plan).order('created_at', { ascending: false }).limit(10),
    db.from('cheers').select('win_id').eq('plan_id', plan),
  ]);
  if (shared.error || mine.error || cheered.error) throw shared.error ?? mine.error ?? cheered.error;
  const { data: own, error } = await db.from('wins').select('id').eq('plan_id', plan);
  if (error) throw error;
  const has = (list: string[]) => new Set(list), yours = has(own.map((w) => w.id)), liked = has(cheered.data.map((c) => c.win_id));
  return {
    shared: shared.data.map((w) => ({ id: w.id, kind: w.kind, text: w.text, cheers: w.cheers[0]?.count ?? 0, cheered: liked.has(w.id), yours: yours.has(w.id) })),
    mine: mine.data.map((w) => ({ id: w.id, kind: w.kind, text: w.text, shown: !!w.approved_at })),
  };
}

extraRoutes.get('/wall/:plan', requireUser, async (req, res) => {
  const plan = await ownPlanId(req, res);
  if (!plan) return gone(res);
  private_(res).json(await wall(plan));
});

extraRoutes.post('/wall/:plan', requireUser, express.json({ limit: '2kb' }), async (req, res) => {
  const plan = await ownPlanId(req, res), text = String(req.body?.text ?? '').replace(/\s+/g, ' ').trim();
  if (!plan) return gone(res);
  const kind = req.body?.kind === 'dream' ? 'dream' : 'win', problem = winProblem(text);
  if (problem) return void res.status(400).json({ error: problem });
  if (!(await underLimit(`win:${plan}`, 10, 86400))) return void res.status(429).json({ error: 'You have sent several posts today. Please try again tomorrow.' });
  const db = serviceClient();
  const { count } = await db.from('wins').select('id', { count: 'exact', head: true }).eq('plan_id', plan).is('approved_at', null);
  if ((count ?? 0) >= WAITING_MAX) return void res.status(400).json({ error: `You have ${WAITING_MAX} posts waiting. Please wait for them to be checked.` });
  const { error } = await db.from('wins').insert({ plan_id: plan, text, kind });
  if (error) throw error;
  res.json(await wall(plan));
});

// "I believe in you": one tap adds it, a second tap takes it back
extraRoutes.post('/wall/:plan/:id/cheer', requireUser, express.json({ limit: '1kb' }), async (req, res) => {
  const plan = await ownPlanId(req, res), id = req.params.id;
  if (!plan || !isId(id)) return gone(res);
  const db = serviceClient();
  const { data: post } = await db.from('wins').select('plan_id').eq('id', id).not('approved_at', 'is', null).maybeSingle();
  if (!post || post.plan_id === plan) return gone(res);
  const { error } = req.body?.on === false ? await db.from('cheers').delete().eq('win_id', id).eq('plan_id', plan)
    : await db.from('cheers').upsert({ win_id: id, plan_id: plan });
  if (error) throw error;
  res.json(await wall(plan));
});

extraRoutes.delete('/wall/:plan/:id', requireUser, async (req, res) => {
  const plan = await ownPlanId(req, res);
  if (!plan || !isId(req.params.id)) return gone(res);
  const { error } = await serviceClient().from('wins').delete().eq('id', req.params.id).eq('plan_id', plan);
  if (error) throw error;
  res.json(await wall(plan));
});

// ---- chat: questions and answers. No names: each person is shown as a number that stays the same
const friend = (plan: string) => `Friend ${1000 + (createHash('sha256').update(plan).digest().readUInt32BE(0) % 9000)}`;

async function chat(plan: string) {
  const db = serviceClient();
  const [list, reported] = await Promise.all([
    db.from('chat').select('id, plan_id, text, created_at').order('created_at', { ascending: false }).limit(60),
    db.from('chat_reports').select('message_id').eq('plan_id', plan),
  ]);
  if (list.error || reported.error) throw list.error ?? reported.error;
  const hidden = new Set(reported.data.map((r) => r.message_id)); // what someone reports, they stop seeing
  return {
    messages: list.data.filter((m) => !hidden.has(m.id)).reverse()
      .map((m) => ({ id: m.id, text: m.text, at: m.created_at, coach: !m.plan_id, yours: m.plan_id === plan, from: m.plan_id ? friend(m.plan_id) : 'Coach' })),
  };
}

extraRoutes.get('/chat/:plan', requireUser, async (req, res) => {
  const plan = await ownPlanId(req, res);
  if (!plan) return gone(res);
  private_(res).json(await chat(plan));
});

extraRoutes.post('/chat/:plan', requireUser, express.json({ limit: '4kb' }), async (req, res) => {
  const plan = await ownPlanId(req, res), text = String(req.body?.text ?? '').replace(/\s+/g, ' ').trim();
  if (!plan) return gone(res);
  const problem = winProblem(text, CHAT_MAX);
  if (problem) return void res.status(400).json({ error: problem });
  if (!(await underLimit(`chat:${plan}`, 20, 600))) return void res.status(429).json({ error: 'That is a lot of messages. Please wait a few minutes.' });
  const { error } = await serviceClient().from('chat').insert({ plan_id: plan, text });
  if (error) throw error;
  res.json(await chat(plan));
});

extraRoutes.post('/chat/:plan/:id/report', requireUser, async (req, res) => {
  const plan = await ownPlanId(req, res), id = req.params.id;
  if (!plan || !isId(id)) return gone(res);
  const { error } = await serviceClient().from('chat_reports').upsert({ message_id: id, plan_id: plan });
  if (error) return gone(res);
  res.json(await chat(plan));
});

extraRoutes.delete('/chat/:plan/:id', requireUser, async (req, res) => {
  const plan = await ownPlanId(req, res);
  if (!plan || !isId(req.params.id)) return gone(res);
  const { error } = await serviceClient().from('chat').delete().eq('id', req.params.id).eq('plan_id', plan);
  if (error) throw error;
  res.json(await chat(plan));
});
