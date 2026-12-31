// Shape and checks for the daily lines. No server or browser dependencies, so it is easy to test.
import library from '../../content/plans.json' with { type: 'json' };
import type { ProgramSlug } from '../shared/config';

export type Day = [string[], string[], string[]]; // morning, afternoon, night: 3 lines for each part of the program
export type Days = Record<string, Day>; // "0".."29"
/** One part of a ready-made plan: a title for each day and the closing lines. A part has its own name when a program has several. */
export type Part = { key?: string; name?: string; color?: string; titles: string[]; final: string[] };
/** A ready-made plan, written in content/days. */
export type ReadyPlan = { parts: Part[]; days: Day[] };

export const DAYS = 30;
export const WEEKS = [[0, 6], [7, 13], [14, 20], [21, 27], [28, 29]] as const;
export const weekDays = (w: number) => Array.from({ length: WEEKS[w][1] - WEEKS[w][0] + 1 }, (_, i) => WEEKS[w][0] + i);

export const readyPlans = library as unknown as Record<ProgramSlug, ReadyPlan>;

/** How many lines a program has at each time of day */
export const perTime = (program: ProgramSlug) => readyPlans[program].parts.length * 3;

export const normal = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}{} ]/gu, '').replace(/\s+/g, ' ').trim();

const PROMISES = [
  /\bguarante/i, /\b(will|is going to|has to|must) (come back|return|text|call|contact|marry|love me|want me|miss me|reach out)/i,
  /\bobsess/i, /\bcan(not|'t|’t) (stop thinking|live without)/i, /\b(only|just) (wants?|loves?|thinks? of) me\b/i,
  /\b(cured?|cures)\b/i, /\bin (\d+|thirty) days\b/i, /\bmillionaire\b/i,
  /\b(will|going to) meet\b/i, /\bby day (\d+|thirty)\b/i,
  /\b(will|going to) (get|land|win) (the|this|that|my|a|an) (\w+ )?(job|role|offer|position|promotion)\b/i, /\b(will|going to) (be|get) hired\b/i,
  /\bbetter than (others|other people|everyone|anyone)\b/i,
  /\b(stop|stopping|quit|skip|without|(do not|don['’]t|no longer) need)\b[^.]{0,20}\b(medicines?|medication|meds|pills|therapy|therapist|doctor)\b/i,
  // the same promises in Hinglish
  /\b(wapas|laut(kar)?)\b.{0,12}\b(aa?yeg[ai]|aa?enge|aa?yenge|aaeg[ai])\b/i, /\bpakk[aei]\b.{0,24}\b(mileg[ai]|hog[ai]|aayeg[ai])\b/i,
  /\b(naukri|job|paisa|paise|shaadi|promotion)\b.{0,16}\b(mileg[ai]|mil jaayeg[ai]|ho jaayeg[ai])\b/i, /\b(message|call|phone|shaadi) kareg[ai]\b/i,
];

export function lineProblem(line: string, program: ProgramSlug): string | null {
  const t = line.trim();
  if (t.length < 8) return 'too short';
  if (t.length > 160) return 'too long';
  if (/[<>\n]/.test(t)) return 'contains odd characters';
  const holes = t.match(/\{[^}]*\}?|\}/g) ?? [];
  if (holes.some((h) => h !== '{name}')) return 'contains an unknown placeholder';
  if (holes.length && program !== 'sp') return 'uses {name} outside the SP program';
  if (PROMISES.some((r) => r.test(t))) return 'promises a result or control over someone';
  return null;
}

export const REPEAT_GAP = 5; // a line may return after this many days

/** Checks the given days, and looks for repeats across the whole plan. */
export function findProblems(days: Days, program: ProgramSlug, only?: number[], { gap = REPEAT_GAP }: { /** days that must lie between two uses of a line */ gap?: number } = {}): string[] {
  const problems: string[] = [], used = new Map<string, number[]>();
  const check = new Set(only ?? Array.from({ length: DAYS }, (_, i) => i));
  // days not being checked go first, so a repeat is blamed on the new day
  const order = Array.from({ length: DAYS }, (_, i) => i).sort((a, b) => Number(check.has(a)) - Number(check.has(b)) || a - b);
  for (const d of order) {
    const day = days[String(d)];
    if (!day) { if (check.has(d)) problems.push(`Day ${d + 1} is missing.`); continue; }
    if (day.length !== 3 || day.some((p) => !Array.isArray(p) || p.length !== perTime(program) || p.some((l) => typeof l !== 'string'))) { problems.push(`Day ${d + 1} is incomplete.`); continue; }
    day.forEach((time, j) => time.forEach((line, k) => {
      const n = normal(line), near = used.get(n)?.find((x) => Math.abs(x - d) < gap);
      if (check.has(d)) {
        const p = lineProblem(line, program);
        if (p) problems.push(`Day ${d + 1}: "${line}" ${p}.`);
        // the ready-made text is kept as it was written, even where it says a line again
        if (near !== undefined && !(gap === REPEAT_GAP && readyPlans[program].days[d][j][k] === line)) problems.push(`Day ${d + 1}: "${line}" repeats a line in day ${near + 1}.`);
      }
      used.set(n, [...(used.get(n) ?? []), d]);
    }));
  }
  return problems;
}
