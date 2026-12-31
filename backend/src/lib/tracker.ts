import { programs, type ProgramSlug } from '../shared/config';
import { DAYS, readyPlans, type Days } from './lines';

export type Progress = { state: unknown; rev: number } | null;

/** Builds the data the tracker screen runs on (see frontend/src/tracker). */
export function trackerPlan(id: string, slug: ProgramSlug, days: Days, person: string, progress: Progress) {
  const p = programs[slug];
  const rows = Array.from({ length: DAYS }, (_, i) => days[String(i)]);
  const topics = readyPlans[slug].parts.map((part, n) => ({
    key: part.key ?? p.main.key, name: part.name ?? p.main.name, color: part.color ?? p.color, titles: part.titles, final: part.final,
    lines: rows.map((day) => day.map((time) => time.slice(n * 3, n * 3 + 3))),
  }));
  return { id, topics, person: slug === 'sp' ? person : '', progress, syncUrl: `/api/progress/${id}` };
}

/** How far a customer has got, from their saved ticks. Their journal and edits are never read. */
export function progressSummary(state: unknown) {
  const ticks = Object.keys((state as { ticks?: Record<string, unknown> } | null)?.ticks ?? {});
  // A tick is stored as "d<day>:<topic>:<time of day>:<line>".
  const times = Array.from({ length: DAYS }, () => new Set<string>());
  for (const key of ticks) {
    const m = /^d(\d+):[^:]+:([0-2]):/.exec(key);
    if (m) times[Number(m[1])]?.add(m[2]);
  }
  const days = times.map((t) => t.size);
  return { days, done: days.reduce((a, b) => a + b, 0), lines: ticks.length };
}
