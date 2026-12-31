// The customer's progress: what is saved, how it is checked, and how two devices are brought together.
export const DAYS = 30;
/** Longest story for one day, and for all stories together (so saving never gets too big) */
export const STORY = 2000, ALL_STORIES = 100_000;

/** lines[day][time of day] are that time's three lines */
export type Topic = { key: string; name: string; color: string; titles: string[]; final: string[]; lines: string[][][] };
export type Plan = { id: string; person: string; syncUrl: string; topics: Topic[]; progress: { state: unknown; rev: number } | null };
type Flags = Record<string, boolean>;
export type Good = { t: number; text: string; at: number };
export type Round = { round: number; start: string; days: number; checkins: number; lines: number; pos: number };
export type Week = { wish: string; block: string; then: string; action: string; done: boolean };
export type State = {
  start: string; days: boolean[][]; topics: boolean[]; person: string; edits: Record<string, string>; view: 'topic' | 'time'; same: boolean;
  ticks: Flags; quick: boolean; focus: boolean; theme: 'auto' | 'light' | 'dark'; size: number; remind: string[];
  soft: Flags; fav: Flags; pos: Record<string, Good[]>; thanks: Record<string, Good[]>; think: Record<string, Good[]>; script: Record<string, string>; // wins, gratitude, positive thoughts and stories, by date
   reflect: Record<string, string>; cele: Flags; round: number; rounds: Round[]; sumShown: boolean;
  check: Record<string, number[]>; // answers from 1 to 5, by day; 0 is not answered yet
  dream: { what: string; why: string };
  future: Record<string, string>; // the story (day 0) and the notes of days 15 and 30
  weeks: Record<string, Week>; // by the first day of the week
  close: Record<string, number>; // 1 to 5, by the first day of the week
  mood: Record<string, number>; // 1 to 5, by day
};

const pad = (n: number) => String(n).padStart(2, '0');
export const dateStr = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseDate = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const clamp = (i: number) => Math.max(0, Math.min(DAYS - 1, i));
export const TIMEFMT = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATEKEY = /^\d{4}-\d{2}-\d{2}$/;
const isObj = (o: unknown): o is Record<string, any> => !!o && typeof o === 'object' && !Array.isArray(o);

export const fresh = (plan: Plan): State => ({
  start: dateStr(new Date()), days: Array.from({ length: DAYS }, () => [false, false, false]), topics: plan.topics.map(() => true), person: plan.person || '',
  edits: {}, view: 'topic', same: false, ticks: {}, quick: false, focus: true, theme: 'auto', size: 1, remind: ['07:30', '13:00', '21:30'],
  soft: {}, fav: {}, pos: {}, thanks: {}, think: {}, script: {}, reflect: {}, cele: {}, round: 1, rounds: [], sumShown: false, check: {},
  dream: { what: '', why: '' }, future: {}, weeks: {}, close: {}, mood: {},
});

/** Turns anything (saved data or an imported file) into a valid state, or null when it is not a tracker state. */
export function sanitize(plan: Plan, s: unknown): State | null {
  if (!isObj(s) || !Array.isArray(s.days) || s.days.length !== DAYS || typeof s.start !== 'string' || !DATEKEY.test(s.start) || isNaN(parseDate(s.start).getTime())) return null;
  const f = fresh(plan), o = fresh(plan), keys = plan.topics.map((t) => t.key);
  // A line key is only valid for a real day and a real topic (so a stray key cannot inflate the counts)
  const lineKey = (k: string) => { const m = /^d(\d{1,2}):([a-z]+):[0-2]:[0-4]$/.exec(k); return !!m && Number(m[1]) < DAYS && keys.includes(m[2]); };
  const flags = (v: unknown, ok: (k: string) => boolean): Flags => Object.fromEntries(Object.entries(isObj(v) ? v : {}).filter(([k, on]) => on === true && ok(k))) as Flags;
  const count = (v: unknown) => Math.max(0, Math.floor(Number(v)) || 0);
  o.start = s.start;
  o.days = s.days.map((d) => [0, 1, 2].map((j) => !!(Array.isArray(d) && d[j])));
  o.topics = Array.isArray(s.topics) && s.topics.length === keys.length && s.topics.some(Boolean) ? s.topics.map(Boolean) : f.topics;
  o.person = typeof s.person === 'string' ? s.person.slice(0, 40) : '';
  if (isObj(s.edits)) for (const [k, v] of Object.entries(s.edits)) if (k.split(':').length <= 3 && typeof v === 'string') o.edits[k] = v.slice(0, 600);
  o.view = s.view === 'time' ? 'time' : 'topic';
  o.same = s.same === true;
  o.ticks = flags(s.ticks, lineKey);
  o.quick = s.quick === true;
  o.focus = s.focus !== false;
  o.theme = s.theme === 'light' || s.theme === 'dark' ? s.theme : 'auto';
  o.size = typeof s.size === 'number' && s.size >= 0 && s.size <= 3 ? Math.round(s.size) : 1;
  o.remind = Array.isArray(s.remind) && s.remind.length === 3 && s.remind.every((t) => typeof t === 'string' && TIMEFMT.test(t)) ? s.remind.slice() : f.remind;
  o.soft = flags(s.soft, lineKey);
  o.fav = flags(s.fav, lineKey);
  for (const k of ['pos', 'thanks', 'think'] as const) for (const [d, list] of Object.entries(isObj(s[k]) ? (s[k] as Record<string, unknown>) : {})) {
    if (!DATEKEY.test(d) || !Array.isArray(list)) continue;
    const good = list.filter((e) => isObj(e) && typeof e.text === 'string' && e.text.trim()).slice(0, 100)
      .map((e): Good => ({ t: e.t === 1 || e.t === 2 ? e.t : 0, text: e.text.trim().slice(0, 140), at: typeof e.at === 'number' ? e.at : 0 }));
    if (good.length) o[k][d] = good;
  }
  if (isObj(s.script)) for (const [d, v] of Object.entries(s.script)) if (DATEKEY.test(d) && typeof v === 'string' && v.trim()) o.script[d] = v.slice(0, STORY);
  if (isObj(s.reflect)) for (const [k, v] of Object.entries(s.reflect)) {
    if (Number(k) >= 0 && Number(k) < DAYS && typeof v === 'string' && v.trim()) o.reflect[Number(k)] = v.slice(0, 400);
  }
  o.cele = flags(s.cele, (k) => /^\d{1,2}$/.test(k));
  o.round = typeof s.round === 'number' && s.round >= 1 && s.round < 100 ? Math.floor(s.round) : 1;
  if (Array.isArray(s.rounds)) o.rounds = s.rounds.filter(isObj).slice(0, 20).map((r) => ({
    round: Math.max(1, Math.floor(Number(r.round)) || 1), start: typeof r.start === 'string' && DATEKEY.test(r.start) ? r.start : '',
    days: count(r.days), checkins: count(r.checkins), lines: count(r.lines), pos: count(r.pos),
  }));
  o.sumShown = s.sumShown === true;
  if (isObj(s.check)) for (const [k, v] of Object.entries(s.check)) {
    if (/^\d{1,2}$/.test(k) && Number(k) < DAYS && Array.isArray(v) && v.length === 3) o.check[k] = v.map((x) => Math.min(5, count(x)));
  }
  const text = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');
  const byDay = <T>(v: unknown, keys: number[], read: (x: unknown) => T | null): Record<string, T> =>
    Object.fromEntries(Object.entries(isObj(v) ? v : {}).flatMap(([k, x]) => { const got = keys.includes(Number(k)) ? read(x) : null; return got === null ? [] : [[k, got]]; }));
  const all = Array.from({ length: DAYS }, (_, i) => i), weekDays = [0, 7, 14, 21, 28];
  const scale = (x: unknown) => (typeof x === 'number' && x >= 1 && x <= 5 ? Math.round(x) : null);
  if (isObj(s.dream)) o.dream = { what: text(s.dream.what, 300), why: text(s.dream.why, 300) };
  o.future = byDay(s.future, [0, 14, 29], (x) => text(x, 2000).trim() ? text(x, 2000) : null);
  o.weeks = byDay(s.weeks, weekDays, (w) => (isObj(w) ? { wish: text(w.wish, 200), block: text(w.block, 200), then: text(w.then, 200), action: text(w.action, 140), done: w.done === true } : null));
  o.close = byDay(s.close, weekDays, scale);
  o.mood = byDay(s.mood, all, scale);
  return o;
}

// Two devices changed the plan at once: keep every tick, note and favourite from both.
function merge(server: State, local: State): State {
  if (server.round !== local.round) return server.round > local.round ? server : local;
  if (server.start !== local.start) return local;
  const o: State = structuredClone(local);
  o.days = o.days.map((d, i) => d.map((v, j) => v || server.days[i][j]));
  for (const k of ['ticks', 'fav', 'soft', 'cele', 'edits', 'script', 'reflect', 'check', 'future', 'weeks', 'close', 'mood'] as const) o[k] = { ...server[k], ...local[k] } as never;
  o.dream = { what: local.dream.what || server.dream.what, why: local.dream.why || server.dream.why };
  for (const k of ['pos', 'thanks', 'think'] as const) for (const [day, theirs] of Object.entries(server[k])) {
    const mine = o[k][day] ?? [], seen = new Set(mine.map((e) => `${e.at}|${e.text}`));
    o[k][day] = [...theirs.filter((e) => !seen.has(`${e.at}|${e.text}`)), ...mine].sort((a, b) => a.at - b.at).slice(0, 100);
  }
  return o;
}

const readJSON = (k: string) => { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } };

/** Holds the progress. It is saved in this browser first, then in the customer's account. */
export function createStore(plan: Plan) {
  const key = `plan-${plan.id}`, syncKey = `${key}:sync`;
  const local = sanitize(plan, readJSON(key)), meta = readJSON(syncKey) ?? {}, server = plan.progress ? sanitize(plan, plan.progress.state) : null;
  let rev = plan.progress?.rev ?? 0, dirty = false, busy = false, seq = 0, warned = false, timer: number | undefined, version = 0;
  let state: State;
  if (local && (meta.dirty || !server)) { dirty = true; state = server && meta.rev !== rev ? merge(server, local) : local; }
  else state = server ?? fresh(plan);

  const listeners = new Set<() => void>();
  const changed = () => { version++; listeners.forEach((l) => l()); };
  const writeLocal = () => { try { localStorage.setItem(key, JSON.stringify(state)); localStorage.setItem(syncKey, JSON.stringify({ rev, dirty })); } catch { /* storage is blocked */ } };
  const schedule = (ms: number) => { clearTimeout(timer); timer = window.setTimeout(push, ms); };
  const save = () => { dirty = true; seq++; writeLocal(); schedule(1000); };

  async function push() {
    if (!dirty || busy) return;
    const sent = seq;
    busy = true;
    try {
      const r = await fetch(plan.syncUrl, { method: 'PUT', keepalive: document.visibilityState === 'hidden', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rev, state }) });
      if (r.status === 401) { if (!warned) { warned = true; store.onSignedOut(); } return; }
      if (r.status !== 200 && r.status !== 409) throw new Error(`sync ${r.status}`);
      const j = await r.json();
      rev = j.rev;
      if (r.status === 409) {
        const theirs = sanitize(plan, j.state);
        if (theirs) state = merge(theirs, state);
        writeLocal(); changed(); schedule(50);
        return;
      }
      if (sent === seq) dirty = false; else schedule(1000);
      writeLocal();
    } catch { schedule(30000); }
    finally { busy = false; }
  }

  const store = {
    plan,
    get state() { return state; },
    get version() { return version; },
    /** true while the customer is typing or practising: changes from other devices wait */
    hold: false,
    onSignedOut: () => {},
    subscribe: (l: () => void) => { listeners.add(l); return () => void listeners.delete(l); },
    update(change: (s: State) => void) { change(state); save(); changed(); },
    replace(next: State) { state = next; save(); changed(); },
    push,
    // Picks up changes made on another device
    async pull() {
      if (dirty) return push();
      if (busy || store.hold) return;
      const sent = seq;
      const j = await fetch(plan.syncUrl, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null), () => null);
      const theirs = j && j.rev > rev && sent === seq && !store.hold ? sanitize(plan, j.state) : null;
      if (theirs) { state = theirs; rev = j.rev; writeLocal(); changed(); }
    },
    start() {
      writeLocal();
      if (dirty) schedule(500);
      const seen = () => void (document.visibilityState === 'hidden' ? push() : store.pull());
      window.addEventListener('online', push);
      document.addEventListener('visibilitychange', seen);
      return () => { window.removeEventListener('online', push); document.removeEventListener('visibilitychange', seen); };
    },
  };
  return store;
}
export type Store = ReturnType<typeof createStore>;
