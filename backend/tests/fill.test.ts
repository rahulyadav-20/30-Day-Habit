import { HELP, winProblem } from '../src/lib/wall';
import { describe, expect, it } from 'vitest';
import { answersSchema } from '../src/lib/answers';
import { filledDay, personalProblems } from '../src/lib/fill';
import { DAYS, findProblems, readyPlans, type Days } from '../src/lib/lines';
import { trackerPlan } from '../src/lib/tracker';
import { programSlugs } from '../src/shared/config';
import { sanitize, fresh, type Plan } from '../../frontend/src/tracker/state';
import { checkChange, checkFor, lineText } from '../../frontend/src/tracker/model';

const none = [[], [], []];
const five = (t: string) => ['one', 'two', 'three', 'four', 'five'].map((n) => `I feel ${t} for reason ${n}.`);
const full = (slug: (typeof programSlugs)[number], personal: string[][]): Days => Object.fromEntries(Array.from({ length: DAYS }, (_, d) => [d, filledDay(slug, personal, d)]));

describe('filling a plan', () => {
  it.each(programSlugs)('%s passes every check', (slug) => {
    for (const personal of [none, [five('calm'), five('strong'), five('safe')], [five('calm').slice(0, 2), [], five('safe').slice(0, 1)]]) {
      expect(personalProblems(personal, slug)).toEqual([]);
      expect(findProblems(full(slug, personal), slug)).toEqual([]);
    }
  });
  it('puts a personal line third at every time of day when there are fifteen', () => {
    const p = [five('calm'), five('strong'), five('safe')];
    for (let d = 0; d < DAYS; d++) filledDay('calm', p, d).forEach((lines, j) => expect(p[j]).toContain(lines[2]));
  });
  it('refuses personal lines that promise, repeat or copy a ready line', () => {
    expect(personalProblems([['He will come back to me.'], [], []], 'breakup')).toHaveLength(1);
    expect(personalProblems([['I feel good here.'], ['I feel good here.'], []], 'calm')).toHaveLength(1);
    expect(personalProblems([[readyPlans.calm.days[0][0][0]], [], []], 'calm')).toHaveLength(1);
  });
});

describe('saved progress', () => {
  const plan = trackerPlan('id', 'calm', full('calm', none), '', null) as unknown as Plan;
  it('opens older progress and answers that have none of the new parts', () => {
    const { check: _new, ...old } = fresh(plan); old.ticks['d0:calm:0:0'] = true; old.ticks['d0:health:0:1'] = true;
    const s = sanitize(plan, old)!; expect([s.check, s.ticks]).toEqual([{}, { 'd0:calm:0:0': true }]);
    expect(answersSchema.parse({ name: 'A', situation: 'A sample story that is long enough.', goal: 'Feel calm', struggle: 'Nights', tone: 'gentle' })).toMatchObject({ personal: none });
  });
  it('keeps the check on days 1, 15 and 30', () => {
    const s = fresh(plan); expect([0, 2, 3, 15, 29].map((d) => checkFor(s, d))).toEqual([0, 0, null, 14, 29]);
    s.check[0] = [2, 0, 0]; expect(checkFor(s, 1)).toBe(0); // half done, a day late
    s.check[0] = [2, 2, 3]; expect(checkFor(s, 1)).toBeNull(); expect(checkChange(s)).toBeNull();
    s.check[29] = [4, 3, 0]; expect(checkChange(s)).toBeNull(); s.check[29] = [4, 3, 9];
    expect(checkChange(sanitize(plan, s)!)).toEqual({ first: 0, last: 29 }); expect(sanitize(plan, s)!.check[29]).toEqual([4, 3, 5]);
  });
  it('softens a line that does not feel true yet', () => {
    const s = fresh(plan); s.soft['d0:calm:0:2'] = true;
    expect(lineText(plan, s, 0, 'calm', 0, 2)).toBe(`I am learning to believe this: ${readyPlans.calm.days[0][0][2]}`.replace(/^I am learning to believe this: (I )/, 'I am learning that $1'));
  });
});

describe('My Dream', () => {
  const plan = trackerPlan('id', 'calm', full('calm', none), '', null) as unknown as Plan;
  it('opens older progress with nothing written yet', () => {
    const { dream: _d, future: _f, weeks: _w, close: _c, mood: _m, ...old } = fresh(plan);
    expect(sanitize(plan, old)).toMatchObject({ dream: { what: '', why: '' }, future: {}, weeks: {}, close: {}, mood: {} });
  });
  it('keeps what is valid and cuts what is too long', () => {
    const s = sanitize(plan, { ...fresh(plan), dream: { what: 'x'.repeat(999), why: 5 }, future: { 0: 'story', 3: 'no', 14: '  ' }, weeks: { 7: { wish: 'w', done: 'yes' }, 2: { wish: 'no' } },
      close: { 0: 4, 1: 4, 7: 9 }, mood: { 0: 5, 29: 1, 30: 3, 2: 'a' } })!;
    expect([s.dream.what.length, s.dream.why, s.future, s.close, s.mood]).toEqual([300, '', { 0: 'story' }, { 0: 4 }, { 0: 5, 29: 1 }]);
    expect(s.weeks).toEqual({ 7: { wish: 'w', block: '', then: '', action: '', done: false } });
  });
});

describe('wins wall', () => {
  it('accepts a short win', () => expect(winProblem('I saved 500 rupees this week')).toBeNull());
  it('refuses empty, long and private text', () => {
    for (const t of ['', 'x'.repeat(141), 'Call me on 98765 43210', 'write to me@home.in', 'see www.example.com']) expect(winProblem(t)).toBeTruthy();
  });
  it('lets a chat message be longer, within its limit', () => { expect(winProblem('x'.repeat(300), 300)).toBeNull(); expect(winProblem('x'.repeat(301), 300)).toBeTruthy(); });
  it('answers hard words with help, not with the wall', () => expect(winProblem('I want to die')).toBe(HELP));
});
