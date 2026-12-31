// Fills a plan from the ready-made lines, mixed with the lines written for this customer.
import type { ProgramSlug } from '../shared/config';
import { lineProblem, normal, readyPlans, type Day } from './lines';

export const PERSONAL_MAX = 5; // for each time of day
export type Personal = string[][]; // morning, afternoon, night

/** One day: the ready-made lines. At each time a personal line, when there is one for that day, takes the third place. It returns every five days. */
export function filledDay(program: ProgramSlug, personal: Personal, d: number): Day {
  return readyPlans[program].days[d].map((time, j) => time.map((line, k) => (k === 2 ? personal[j]?.[d % PERSONAL_MAX] ?? line : line))) as Day;
}

/** What is wrong with the personal lines, if anything. */
export function personalProblems(personal: Personal, program: ProgramSlug): string[] {
  const known = new Set(readyPlans[program].days.flat(2).map(normal));
  const problems: string[] = [];
  for (const l of personal.flat()) {
    const p = lineProblem(l, program), n = normal(l);
    if (p) problems.push(`"${l}" ${p}.`);
    else if (known.has(n)) problems.push(`"${l}" is already a ready line, or is here twice.`);
    known.add(n);
  }
  return problems;
}
