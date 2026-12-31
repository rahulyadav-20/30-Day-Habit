// Everything that is worked out from the plan and the saved progress. No screen code here.
import { DAYS, clamp, dateStr, parseDate, type Plan, type State } from './state';

export const nowIdx = () => { const h = new Date().getHours(); return h < 12 ? 0 : h < 17 ? 1 : 2; };
export const activeCats = (p: Plan, s: State) => p.topics.filter((_, i) => s.topics[i]).map((t) => t.key);
export const topicOf = (p: Plan, c: string) => p.topics.find((t) => t.key === c)!;
export const labelOf = (p: Plan, s: State, c: string) => (c === 'person' && s.person.trim() ? `For ${s.person.trim()}` : topicOf(p, c).name);

// n is the line's place (0, 1 or 2) among the lines of that day and time
export const editKey = (i: number, c: string, j: number, n: number) => `d${i}:${c}:${j}${['', 'b', 'c'][n]}`;
export const tickKey = (i: number, c: string, j: number, n: number) => `d${i}:${c}:${j}:${n}`;

export function defaultText(p: Plan, s: State, i: number, c: string, j: number, n: number) {
  const text = topicOf(p, c).lines[i][j][n].split('{name}').join(s.person.trim() || 'my person');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// A gentler way to say a line you do not believe yet
function soften(s: State, t: string) {
  if (/^I am (learning|open)\b/.test(t)) return `Slowly, ${t}`;
  const nm = s.person.trim(), cap = nm ? nm.charAt(0).toUpperCase() + nm.slice(1) : '';
  if (/^(I[ '\u2019]|My )/.test(t) || (cap && t.startsWith(cap))) return `I am learning that ${t.replace(/^My /, 'my ')}`;
  return `I am learning to believe this: ${t}`;
}

export function lineText(p: Plan, s: State, i: number, c: string, j: number, n: number) {
  const e = s.edits[editKey(i, c, j, n)];
  if (typeof e === 'string') return e;
  const d = defaultText(p, s, i, c, j, n);
  return s.soft[tickKey(i, c, j, n)] ? soften(s, d) : d;
}

/** Which lines one topic has at one time of day. Quick mode shows the first two. */
export const lineNumbers = (s: State) => (s.quick ? [0, 1] : [0, 1, 2]);
export const lineKeys = (p: Plan, s: State, i: number) => activeCats(p, s).flatMap((c) => [0, 1, 2].flatMap((j) => lineNumbers(s).map((n) => tickKey(i, c, j, n))));
export const tickCount = (p: Plan, s: State, i: number) => lineKeys(p, s, i).filter((k) => s.ticks[k]).length;

// Ticking every line of one time of day also checks that time in. One way only: unticking never un-checks.
export function autoCheckIn(p: Plan, s: State, i: number, j: number) {
  if (s.same || s.days[i][j]) return;
  if (activeCats(p, s).every((c) => lineNumbers(s).every((n) => s.ticks[tickKey(i, c, j, n)]))) s.days[i][j] = true;
}

export const dayDate = (s: State, i: number) => { const d = parseDate(s.start); d.setDate(d.getDate() + i); return d; };
export const todayIndex = (s: State) => { const t = new Date(); t.setHours(0, 0, 0, 0); return Math.round((t.getTime() - parseDate(s.start).getTime()) / 864e5); };
export const count = (s: State, i: number) => s.days[i].filter(Boolean).length;
export const isFull = (s: State, i: number) => count(s, i) === 3;
export const posOf = (s: State, i: number) => s.pos[dateStr(dayDate(s, i))] ?? [];
export const posTotal = (s: State) => Object.values(s.pos).reduce((n, l) => n + l.length, 0);

// which days have any check-in or tick
export function touchedDays(s: State) {
  const t = s.days.map((d) => d.some(Boolean));
  for (const k of Object.keys(s.ticks)) { const d = parseInt(k.slice(1), 10); if (d >= 0 && d < DAYS) t[d] = true; }
  return t;
}
// the day to continue from: the first day after the last one you touched
export const resumeDay = (s: State) => touchedDays(s).lastIndexOf(true) + 1;

export function summaryStats(s: State) {
  let sessions = 0, full = 0, best = 0, run = 0;
  for (let i = 0; i < DAYS; i++) {
    sessions += count(s, i);
    if (isFull(s, i)) { full++; best = Math.max(best, ++run); } else run = 0;
  }
  return { sessions, full, best, ticks: Object.keys(s.ticks).length, pos: posTotal(s), favs: Object.keys(s.fav).length, done: full === DAYS || todayIndex(s) >= DAYS };
}

/** Complete days in a row, ending today (or yesterday while today is not finished) */
export function streak(s: State) {
  const ti = todayIndex(s);
  let d = clamp(ti), n = 0;
  if (ti < 0) return 0;
  if (d === ti && !isFull(s, d)) d--;
  while (d >= 0 && isFull(s, d)) { n++; d--; }
  return n;
}

export function favList(p: Plan, s: State) {
  const keys = p.topics.map((t) => t.key);
  return Object.keys(s.fav).map((k) => { const [d, c, j, n] = k.split(':'); return { k, i: Number(d.slice(1)), c, j: Number(j), n: Number(n) }; })
    .filter((f) => f.i >= 0 && f.i < DAYS && keys.includes(f.c))
    .sort((a, b) => a.i - b.i || keys.indexOf(a.c) - keys.indexOf(b.c) || a.j - b.j || a.n - b.n);
}

// A small check on how the customer feels, on days 1, 15 and 30
export const CHECK_DAYS = [0, 14, 29];
export const CHECK_QUESTIONS = ['How calm do I feel?', 'How kind am I to myself?', 'How true do my lines feel?'];
/** The checks that have every answer */
export const checksDone = (s: State) => CHECK_DAYS.filter((d) => s.check[d]?.every((v) => v > 0));
/** The check to show on this day. A missed or half-done one is still offered for two more days. */
export const checkFor = (s: State, i: number) => CHECK_DAYS.find((d) => d === i || (i > d && i <= d + 2 && !checksDone(s).includes(d))) ?? null;
/** The first and the last check that have every answer */
export function checkChange(s: State) {
  const done = checksDone(s);
  return done.length > 1 ? { first: done[0], last: done[done.length - 1] } : null;
}

// My Dream: a plan and a closeness score for each week of 7 days, and a mood for each day
export const WEEK_DAYS = [0, 7, 14, 21, 28];
export const weekStart = (i: number) => Math.floor(i / 7) * 7;
export const MOODS = [['😞', 'Very low'], ['😕', 'Low'], ['😐', 'Okay'], ['🙂', 'Good'], ['😄', 'Very good']] as const;
