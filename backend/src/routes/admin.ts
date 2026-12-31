import express, { Router } from 'express';
import { z } from 'zod';
import { findAccount, newPassword, setPassword, toEmail, toUserId } from '../lib/accounts';
import { writeDays } from '../lib/ai';
import { answersSchema, customerSchema, personalSchema, phoneSchema } from '../lib/answers';
import { isAdminEmail } from '../lib/env';
import { filledDay, personalProblems, type Personal } from '../lib/fill';
import { startDraft } from '../lib/jobs';
import { DAYS, findProblems, perTime, readyPlans, type Day, type Days } from '../lib/lines';
import { quickScreen } from '../lib/safety';
import { requireAdmin, serviceClient } from '../lib/supabase';
import { progressSummary } from '../lib/tracker';
import { hasEnded, PLAN_DAYS, planEnds, renewedFrom } from '../lib/monthly';
import { programSlugs, type ProgramSlug } from '../shared/config';

export const adminRoutes = Router();
adminRoutes.use(requireAdmin, express.json({ limit: '150kb' }));

type Result = { ok: boolean; message: string; lines?: string[] };
const nameOf = (answers: unknown) => (answers as { name?: string } | null)?.name ?? null;
// Only the name is read from the answers, so long lists stay small.
const LIST = 'id, email, program, status, created_at, paid_at, delivered_at, amount, currency, draft_error, name:answers->>name';

async function paidOrders() {
  const rows = [];
  // The database hands out at most 1000 rows at a time, so read until a short page.
  for (let from = 0; ; from += 1000) {
    const { data, error } = await serviceClient().from('orders').select(LIST).order('paid_at', { ascending: false }).order('id').range(from, from + 999);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 1000) break;
  }
  return rows.map(({ email, ...o }) => ({ ...o, userId: toUserId(email), ended: hasEnded(planEnds(email, o.delivered_at)) }));
}

adminRoutes.get('/overview', async (_req, res) => {
  // the admin's own plans are not sales
  const orders = (await paidOrders()).filter((o) => !isAdminEmail(o.userId));
  const since = Date.now() - 30 * 864e5;
  const money = (list: typeof orders) => ({ INR: 0, USD: 0, ...list.reduce<Record<string, number>>((sum, o) => ({ ...sum, [o.currency]: (sum[o.currency] ?? 0) + o.amount }), {}) });
  const kept = orders.filter((o) => o.status !== 'refunded');
  const count = (status: string) => orders.filter((o) => o.status === status).length;
  res.json({
    counts: { review: count('review'), writing: count('paid') + count('drafting'), delivered: count('delivered'), refunded: count('refunded') },
    revenue: money(kept),
    revenue30: money(kept.filter((o) => o.paid_at && Date.parse(o.paid_at) >= since)),
    programs: programSlugs.map((slug) => ({ slug, orders: kept.filter((o) => o.program === slug).length })),
    waiting: orders.filter((o) => ['review', 'paid', 'drafting'].includes(o.status)).reverse().slice(0, 8),
  });
});

adminRoutes.get('/orders', async (_req, res) => void res.json({ orders: await paidOrders() }));

// A new customer, or another plan for one who already has an account.
adminRoutes.post('/customers', async (req, res) => {
  const parsed = customerSchema.safeParse(req.body);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const i of parsed.error.issues) fields[String(i.path.at(-1) ?? 'form')] ??= i.message;
    return void res.status(400).json({ error: 'Please check the highlighted answers.', fields });
  }
  const { userId, password, program, currency, amount, answers, phone } = parsed.data;
  const email = toEmail(userId);
  const exists = !!(await findAccount(email));
  if (password && exists) return void res.status(409).json({ error: 'That user ID is taken. To add a plan for this customer, leave the password empty.', fields: { userId: 'Already in use.' } });
  if (!password && !exists) return void res.status(400).json({ error: 'A new customer needs a password.', fields: { password: 'Please enter a password.' } });
  if (password) await setPassword(email, password);

  const db = serviceClient();
  const warn = !!quickScreen([answers.situation, answers.goal, answers.struggle].join('\n'));
  const { data, error } = await db.from('orders').insert({ email, program, answers, phone, currency, amount, status: 'paid', paid_at: new Date().toISOString(), safety_unchecked: warn }).select('id').single();
  if (error) throw error;
  const plan = await db.from('plans').insert({ order_id: data.id });
  if (plan.error) throw plan.error;
  res.json({ id: data.id });
});

async function load(id: string) {
  if (!z.uuid().safeParse(id).success) return null;
  const db = serviceClient();
  const { data, error } = await db.from('orders').select('*, plans(days)').eq('id', id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const plan = (Array.isArray(data.plans) ? data.plans[0] : data.plans) as { days: Days } | undefined;
  return { db, order: data, program: data.program as ProgramSlug, days: plan?.days ?? {}, personal: (data.answers?.personal ?? [[], [], []]) as Personal };
}
type Loaded = NonNullable<Awaited<ReturnType<typeof load>>>;

adminRoutes.get('/orders/:id', async (req, res) => {
  const o = await load(req.params.id);
  if (!o) return void res.status(404).json({ error: 'Not found' });
  const { order, days } = o;
  res.json({
    id: order.id, endsAt: planEnds(order.email, order.delivered_at), ended: hasEnded(planEnds(order.email, order.delivered_at)), userId: toUserId(order.email), phone: order.phone, program: order.program, status: order.status, answers: order.answers, draftError: order.draft_error,
    per: perTime(o.program), warning: order.safety_unchecked, writing: order.status === 'drafting' && !!order.draft_lease,
    days: Array.from({ length: DAYS }, (_, i) => ({ day: i, theme: readyPlans[o.program].parts.map((x) => x.titles[i]).join(' · '), lines: days[String(i)]?.flat() ?? null })),
  });
});

const validDay = (d: number) => Number.isInteger(d) && d >= 0 && d < DAYS;
// Days can be typed by hand or corrected at any time, except while the AI is writing them.
const editable = (o: { status: string; draft_lease: string | null }) => ['paid', 'review', 'delivered'].includes(o.status) || (o.status === 'drafting' && !o.draft_lease);

// A plan written by hand or filled is ready to approve once every day is there.
const toReview = (db: Loaded['db'], id: string) => db.from('orders').update({ status: 'review', draft_error: null }).eq('id', id).in('status', ['paid', 'drafting']);

async function saveDay({ db, order, program, days }: Loaded, day: number, lines: unknown): Promise<Result> {
  if (!editable(order) || !validDay(day) || !Array.isArray(lines) || lines.length !== perTime(program) * 3) return { ok: false, message: 'This day cannot be edited now.' };
  const l = lines.map((s) => String(s).trim());
  const per = perTime(program), next = [0, 1, 2].map((j) => l.slice(j * per, (j + 1) * per)) as Day;
  const problems = findProblems({ ...days, [day]: next }, program, [day]);
  if (problems.length) return { ok: false, message: problems.join(' ') };
  const { error } = await db.rpc('save_days', { p_order: order.id, p_days: { [day]: next } });
  if (error) return { ok: false, message: 'Could not save. Please try again.' };
  if (Object.keys({ ...days, [day]: next }).length === DAYS) await toReview(db, order.id);
  return { ok: true, message: 'Saved' };
}

async function rewriteDay({ db, order, program, days }: Loaded, day: number): Promise<Result> {
  if (order.status !== 'review' || !validDay(day)) return { ok: false, message: 'Only plans in review can be rewritten.' };
  try {
    const out = await writeDays(program, answersSchema.parse(order.answers), [day], days, true);
    const { error } = await db.rpc('save_days', { p_order: order.id, p_days: out });
    if (error) throw error;
    return { ok: true, message: 'Rewritten', lines: out[String(day)].flat() };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : 'Could not rewrite this day.' };
  }
}

/** Fills the empty days with ready-made lines and this customer's personal lines. Days with lines are never touched. */
async function fill({ db, order, program, days, personal }: Loaded): Promise<Result> {
  if (!editable(order)) return { ok: false, message: 'This plan cannot be filled now.' };
  const empty = Array.from({ length: DAYS }, (_, d) => d).filter((d) => !days[String(d)]);
  if (!empty.length) return { ok: false, message: 'Every day already has lines.' };
  const next: Days = Object.fromEntries(empty.map((d) => [d, filledDay(program, personal, d)]));
  const problems = findProblems({ ...days, ...next }, program, empty);
  if (problems.length) return { ok: false, message: `Some of your own lines are too close to the ready lines. ${problems.slice(0, 3).join(' ')}` };
  const { error } = await db.rpc('save_days', { p_order: order.id, p_days: next });
  if (error) return { ok: false, message: 'Could not save. Please try again.' };
  await toReview(db, order.id);
  return { ok: true, message: `${empty.length} ${empty.length === 1 ? 'day' : 'days'} filled. Read them, then approve.` };
}

/** Saves the personal lines. Filled days nobody has changed take the new lines, until the customer has the plan. */
async function savePersonal({ db, order, program, days, personal: before }: Loaded, body: unknown): Promise<Result> {
  const parsed = personalSchema.safeParse(body);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  if (!order.answers) return { ok: false, message: 'The answers of this customer were deleted.' };
  if (!editable(order)) return { ok: false, message: 'This plan cannot be edited now.' };
  const personal = parsed.data, problems = personalProblems(personal, program);
  if (problems.length) return { ok: false, message: problems.slice(0, 3).join(' ') };
  const same = (a: Day, b: Day) => JSON.stringify(a) === JSON.stringify(b);
  const next: Days = {};
  if (order.status !== 'delivered') for (const [d, day] of Object.entries(days)) {
    const was = filledDay(program, before, Number(d)), now = filledDay(program, personal, Number(d));
    if (same(day, was) && !same(was, now)) next[d] = now;
  }
  const changed = Object.keys(next).map(Number);
  const clash = findProblems({ ...days, ...next }, program, changed);
  if (clash.length) return { ok: false, message: clash.slice(0, 3).join(' ') };
  const { error } = await db.from('orders').update({ answers: { ...order.answers, personal } }).eq('id', order.id);
  if (error) return { ok: false, message: 'Could not save. Please try again.' };
  if (changed.length) {
    const { error: e2 } = await db.rpc('save_days', { p_order: order.id, p_days: next });
    if (e2) return { ok: false, message: 'Could not save. Please try again.' };
  }
  return { ok: true, message: changed.length ? `Saved, and ${changed.length} filled days now use them.` : 'Personal lines saved.' };
}

async function approve({ db, order, program, days }: Loaded): Promise<Result> {
  const problems = findProblems(days, program);
  if (problems.length) return { ok: false, message: `Fix these first. ${problems.slice(0, 5).join(' ')}` };
  const now = new Date().toISOString();
  const { error: e1 } = await db.from('plans').update({ approved_at: now }).eq('order_id', order.id);
  if (e1) return { ok: false, message: 'Could not approve. Please try again.' };
  const { data, error: e2 } = await db.from('orders').update({ status: 'delivered', delivered_at: now }).eq('id', order.id).eq('status', 'review').select('id');
  if (e2 || !data?.length) return { ok: false, message: 'This order is not waiting for review.' };
  return { ok: true, message: 'Approved. The customer can see it now.' };
}

const actions: Record<string, (o: Loaded) => Promise<Result>> = {
  approve,
  // another month: only the date changes, so their lines, ticks and journal stay
  renew: async ({ db, order }) => {
    if (order.status !== 'delivered') return { ok: false, message: 'Only a delivered plan can be renewed.' };
    const { error } = await db.from('orders').update({ delivered_at: renewedFrom(order.delivered_at) }).eq('id', order.id);
    return error ? { ok: false, message: 'Could not renew. Please try again.' } : { ok: true, message: `Renewed for ${PLAN_DAYS} days.` };
  },
  fill,
  continue: async ({ db, order }) => {
    await db.from('orders').update({ draft_attempts: 0 }).eq('id', order.id).in('status', ['paid', 'drafting']);
    startDraft(order.id);
    return { ok: true, message: 'Writing. This page updates by itself.' };
  },
  password: async ({ order }) => {
    const password = newPassword();
    await setPassword(order.email, password);
    return { ok: true, message: `New password: ${password}` };
  },
};

adminRoutes.put('/orders/:id/days/:day', async (req, res) => {
  const o = await load(req.params.id);
  if (!o) return void res.status(404).json({ error: 'Not found' });
  res.json(await saveDay(o, Number(req.params.day), req.body?.lines));
});
adminRoutes.post('/orders/:id/days/:day/rewrite', async (req, res) => {
  const o = await load(req.params.id);
  if (!o) return void res.status(404).json({ error: 'Not found' });
  res.json(await rewriteDay(o, Number(req.params.day)));
});
adminRoutes.put('/orders/:id/personal', async (req, res) => {
  const o = await load(req.params.id);
  if (!o) return void res.status(404).json({ error: 'Not found' });
  res.json(await savePersonal(o, req.body?.personal));
});
adminRoutes.put('/orders/:id/phone', async (req, res) => {
  const o = await load(req.params.id);
  if (!o) return void res.status(404).json({ error: 'Not found' });
  const phone = phoneSchema.safeParse(req.body?.phone);
  if (!phone.success) return void res.json({ ok: false, message: phone.error.issues[0].message });
  const { error } = await o.db.from('orders').update({ phone: phone.data }).eq('id', o.order.id);
  if (error) throw error;
  res.json({ ok: true, message: 'Number saved' });
});

// Removes this plan, and the sign-in too if the customer has no other plan.
adminRoutes.delete('/orders/:id', async (req, res) => {
  const o = await load(req.params.id);
  if (!o) return void res.status(404).json({ error: 'Not found' });
  const { db, order } = o;
  const { error } = await db.from('orders').delete().eq('id', order.id);
  if (error) throw error;
  const rest = await db.from('orders').select('id', { count: 'exact', head: true }).eq('email', order.email);
  if (rest.error) throw rest.error;
  const user = rest.count ? null : await findAccount(order.email);
  if (user) await db.auth.admin.deleteUser(user.id);
  res.json({ ok: true });
});

adminRoutes.post('/orders/:id/:action', async (req, res) => {
  const o = await load(req.params.id), action = Object.hasOwn(actions, req.params.action) ? actions[req.params.action] : null;
  if (!o || !action) return void res.status(404).json({ error: 'Not found' });
  res.json(await action(o));
});

// ---- every ready-made line, to read through
adminRoutes.get('/lines', (_req, res) => void res.json({ plans: programSlugs.map((slug) => ({ slug, ...readyPlans[slug] })) }));

// ---- blog
const postSchema = z.object({
  title: z.string().trim().min(3, 'Please add a title.').max(140),
  excerpt: z.string().trim().max(300),
  body: z.string().trim().min(20, 'Please write the article.').max(30_000),
  published: z.boolean(),
});
const isId = (s: string) => z.uuid().safeParse(s).success;
const slugOf = (title: string) => title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70) || 'post';

adminRoutes.get('/posts', async (_req, res) => {
  const { data, error } = await serviceClient().from('posts').select('id, slug, title, published, created_at').order('created_at', { ascending: false });
  if (error) throw error;
  res.json({ posts: data });
});

adminRoutes.get('/posts/:id', async (req, res) => {
  const { data } = isId(req.params.id) ? await serviceClient().from('posts').select('*').eq('id', req.params.id).maybeSingle() : { data: null };
  if (data) res.json(data); else res.status(404).json({ error: 'Not found' });
});

adminRoutes.post('/posts', async (req, res) => {
  const parsed = postSchema.safeParse(req.body);
  if (!parsed.success) return void res.status(400).json({ error: parsed.error.issues[0].message });
  const db = serviceClient();
  const post = { ...parsed.data, published_at: parsed.data.published ? new Date().toISOString() : null };
  const base = slugOf(post.title);
  // a second article with the same title gets a number
  for (let n = 1; n <= 20; n++) {
    const { data, error } = await db.from('posts').insert({ ...post, slug: n === 1 ? base : `${base}-${n}` }).select('id').single();
    if (!error) return void res.json({ id: data.id });
    if (error.code !== '23505') throw error;
  }
  res.status(409).json({ error: 'Please choose a different title.' });
});

// The web address of an article never changes, so shared links keep working.
adminRoutes.put('/posts/:id', async (req, res) => {
  const parsed = postSchema.safeParse(req.body);
  if (!parsed.success) return void res.status(400).json({ error: parsed.error.issues[0].message });
  const db = serviceClient();
  const { data: old } = isId(req.params.id) ? await db.from('posts').select('published_at').eq('id', req.params.id).maybeSingle() : { data: null };
  if (!old) return void res.status(404).json({ error: 'Not found' });
  const published_at = old.published_at ?? (parsed.data.published ? new Date().toISOString() : null);
  const { error } = await db.from('posts').update({ ...parsed.data, published_at }).eq('id', req.params.id);
  if (error) throw error;
  res.json({ id: req.params.id });
});

adminRoutes.delete('/posts/:id', async (req, res) => {
  if (!isId(req.params.id)) return void res.status(404).json({ error: 'Not found' });
  const { error } = await serviceClient().from('posts').delete().eq('id', req.params.id);
  if (error) throw error;
  res.json({ ok: true });
});

// ---- messages from the contact page
adminRoutes.get('/messages', async (_req, res) => {
  const { data, error } = await serviceClient().from('messages').select('*').order('created_at', { ascending: false }).limit(500);
  if (error) throw error;
  res.json({ messages: data });
});

adminRoutes.delete('/messages/:id', async (req, res) => {
  if (!isId(req.params.id)) return void res.status(404).json({ error: 'Not found' });
  const { error } = await serviceClient().from('messages').delete().eq('id', req.params.id);
  if (error) throw error;
  res.json({ ok: true });
});

// ---- each customer's own tracker progress
const one = <T>(v: T | T[] | null | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;

// A page at a time: ?show=50, and ?q= to find one customer by name or user ID.
adminRoutes.get('/progress', async (req, res) => {
  const show = Math.min(1000, Math.max(50, Number(req.query.show) || 50));
  // characters that would change the meaning of the search filter are dropped
  const q = String(req.query.q ?? '').replace(/[,()"\\%*:]/g, '').trim().slice(0, 60);
  let query = serviceClient().from('orders').select('id, email, program, name:answers->>name, plans(progress(ticks:state->ticks, updated_at))', { count: 'exact' }).eq('status', 'delivered');
  if (q) query = query.or(`email.ilike.*${q}*,answers->>name.ilike.*${q}*`);
  const { data, error, count } = await query.order('delivered_at', { ascending: false }).order('id').range(0, show - 1);
  if (error) throw error;
  res.json({
    total: count ?? 0,
    customers: data.map((o) => {
      const progress = one(one(o.plans as any)?.progress) as { ticks: unknown; updated_at: string } | null;
      return { id: o.id, userId: toUserId(o.email), name: o.name, program: o.program, lastSeen: progress?.updated_at ?? null, ...progressSummary({ ticks: progress?.ticks }) };
    }),
  });
});

// ---- who needs a message today: delivered plans never opened, and ones left for three days or more
const QUIET_DAYS = 3;
adminRoutes.get('/today', async (_req, res) => {
  const notStarted = [], stopped = [], due = [];
  const SOON = 5 * 864e5, LONG_AGO = 30 * 864e5; // ending within 5 days, or ended in the last 30
  for (let from = 0; ; from += 1000) {
    const { data, error } = await serviceClient().from('orders')
      .select('id, email, phone, program, delivered_at, name:answers->>name, plans(progress(ticks:state->ticks, days:state->days, round:state->round, updated_at))')
      .eq('status', 'delivered').order('delivered_at').order('id').range(from, from + 999);
    if (error) throw error;
    for (const o of data) {
      const userId = toUserId(o.email);
      if (isAdminEmail(userId)) continue;
      const ends = planEnds(o.email, o.delivered_at), left = ends ? Date.parse(ends) - Date.now() : Infinity;
      if (left <= SOON && left > -LONG_AGO) due.push({ id: o.id, userId, name: o.name, phone: o.phone as string | null, program: o.program, since: ends, ended: left <= 0 });
      if (hasEnded(ends)) continue; // a closed plan needs renewing, not a reminder to practise
      const p = one(one(o.plans as any)?.progress) as { ticks: unknown; days: unknown; round: unknown; updated_at: string } | null;
      const checkins = Array.isArray(p?.days) ? p.days.flat().filter(Boolean).length : 0;
      const { done, lines } = progressSummary({ ticks: p?.ticks });
      const who = { id: o.id, userId, name: o.name, phone: o.phone as string | null, program: o.program };
      if (!lines && !checkins && !(Number(p?.round) > 1)) notStarted.push({ ...who, since: o.delivered_at });
      else if (p && Math.max(done, checkins) < 90 && Date.now() - Date.parse(p.updated_at) >= QUIET_DAYS * 864e5) stopped.push({ ...who, since: p.updated_at });
    }
    if (data.length < 1000) break;
  }
  // the longest quiet come first
  stopped.sort((a, b) => a.since.localeCompare(b.since));
  due.sort((a, b) => a.since!.localeCompare(b.since!));
  res.json({ notStarted, stopped, due });
});

// ---- the community: nothing is shown to other customers until it is allowed here
adminRoutes.get('/wins', async (_req, res) => {
  const { data, error } = await serviceClient().from('wins').select('id, kind, text, created_at, approved_at').order('created_at', { ascending: false }).limit(200);
  if (error) throw error;
  res.json({ wins: data });
});

adminRoutes.post('/wins/:id/approve', async (req, res) => {
  if (!z.uuid().safeParse(req.params.id).success) return void res.status(404).json({ error: 'Not found' });
  const { error } = await serviceClient().from('wins').update({ approved_at: new Date().toISOString() }).eq('id', req.params.id);
  if (error) throw error;
  res.json({ ok: true });
});

adminRoutes.delete('/wins/:id', async (req, res) => {
  if (!z.uuid().safeParse(req.params.id).success) return void res.status(404).json({ error: 'Not found' });
  const { error } = await serviceClient().from('wins').delete().eq('id', req.params.id);
  if (error) throw error;
  res.json({ ok: true });
});

// ---- community chat: reported messages come first
adminRoutes.get('/chat', async (_req, res) => {
  const { data, error } = await serviceClient().from('chat').select('id, plan_id, text, created_at, chat_reports(count)').order('created_at', { ascending: false }).limit(100);
  if (error) throw error;
  res.json({ messages: data.map((m) => ({ id: m.id, text: m.text, created_at: m.created_at, coach: !m.plan_id, reports: m.chat_reports[0]?.count ?? 0 })) });
});

adminRoutes.post('/chat', async (req, res) => {
  const text = String(req.body?.text ?? '').trim();
  if (!text || text.length > 300) return void res.status(400).json({ error: 'Write 1 to 300 letters.' });
  const { error } = await serviceClient().from('chat').insert({ plan_id: null, text });
  if (error) throw error;
  res.json({ ok: true });
});

adminRoutes.delete('/chat/:id', async (req, res) => {
  if (!z.uuid().safeParse(req.params.id).success) return void res.status(404).json({ error: 'Not found' });
  const { error } = await serviceClient().from('chat').delete().eq('id', req.params.id);
  if (error) throw error;
  res.json({ ok: true });
});
