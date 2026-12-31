import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { customerSchema, phoneSchema } from '../src/lib/answers';
import { enquiryText, forms, parseEnquiry, whatsappNumber } from '../src/shared/forms';
import { general, targeted } from '../src/shared/affirmations';
import { programs, programSlugs } from '../src/shared/config';
import { DAYS, findProblems, lineProblem, readyPlans, type Day, type Days } from '../src/lib/lines';
import { toEmail, toUserId } from '../src/lib/accounts';
import { quickScreen } from '../src/lib/safety';
import { progressSummary, trackerPlan } from '../src/lib/tracker';

const plan = (parts = 1): Days => Object.fromEntries(Array.from({ length: DAYS }, (_, d) => [d, [0, 1, 2].map((t) => Array.from({ length: parts * 3 }, (_, n) => `I take calm step number ${d * 100 + t * 20 + n} today.`)) as Day]));

describe('draft checks', () => {
  it('accepts a full plan', () => expect(findProblems(plan(), 'money')).toEqual([]));
  it('finds a missing day and a repeat', () => {
    const p = plan(); delete p['4'];
    p['7'][0][0] = p['6'][0][0].toUpperCase();
    const out = findProblems(p, 'money').join('\n');
    expect(out).toMatch(/Day 5 is missing/); expect(out).toMatch(/Day 8.*repeats a line in day 7/);
  });
  it('blames the edited day for a repeat of a later day', () => {
    const p = plan(); p['2'][0][0] = p['6'][0][0];
    expect(findProblems(p, 'money', [2]).join()).toMatch(/Day 3.*repeats a line in day 7/);
  });
  it('lets a line return after five days, except when the AI writes', () => {
    const p = plan(); p['2'][0][0] = p['7'][0][0];
    expect(findProblems(p, 'money')).toEqual([]);
    expect(findProblems(p, 'money', [2], { gap: Infinity }).join()).toMatch(/Day 3.*repeats a line in day 8/);
  });
  it.each(['He will come back to me soon.', 'I am guaranteed to be rich.', 'My ex is obsessed with me.', 'My illness is cured by my mind.', 'Hi me.', 'I greet {person} with love.', 'I love <b>this</b> life I have.'])('rejects: %s', (l) => expect(lineProblem(l, 'sp')).toBeTruthy());
  it.each(['I will meet someone kind this month.', 'My person arrives by day 30 for sure.', 'I will get the job I applied for.', 'I am going to be hired very soon.', 'I am better than other people here.', 'My anxiety is cured and gone today.', 'I can stop taking my medicine now.', 'I do not need therapy any more.'])('rejects what a program never says: %s', (l) => expect(lineProblem(l, 'calm')).toBeTruthy());
  it('allows {name} only for SP', () => { expect(lineProblem('I wish {name} well today.', 'sp')).toBeNull(); expect(lineProblem('I wish {name} well today.', 'breakup')).toBeTruthy(); });
  it('sample lines pass', () => {
    for (const s of programSlugs) { for (const d of programs[s].sample) for (const l of d.lines) expect(lineProblem(l, s), l).toBeNull(); }
  });
});

describe('safety word check', () => {
  it.each([['I want to die', 'crisis'], ['I don’t want to live anymore', 'crisis'], ['thinking about suicide', 'crisis'], ['my husband hits me', 'danger'], ['she got a restraining order', 'pursuit']])('%s -> %s', (t, r) => expect(quickScreen(t)).toBe(r));
  it.each(['I am dying to see him again', 'My dad died last year and I miss him', 'He blocked me and I feel lost', 'My debt is killing me'])('lets through: %s', (t) => expect(quickScreen(t)).toBeNull());
});

it('turns a user ID into an account and back', () => {
  expect(toEmail(' Asha01 ')).toBe('asha01@clients.local'); expect(toUserId('asha01@clients.local')).toBe('asha01'); expect(toEmail('me@x.co')).toBe('me@x.co');
});

it('builds the tracker data for the customer', () => {
  const data = trackerPlan('id', 'sp', plan(), 'Sam', null);
  expect([data.person, data.topics[0].titles.length, data.topics[0].final.length, data.syncUrl]).toEqual(['Sam', 30, 5, '/api/progress/id']);
  expect(trackerPlan('id', 'money', plan(), 'Sam', null).person).toBe('');
});

const answers = { name: 'A', personName: 'S', situation: 'A sample story that is long enough.', goal: 'Feel calm', struggle: 'Nights', tone: 'gentle' };
const customer = { userId: 'Asha01', password: 'abcd2345', program: 'sp', currency: 'INR', amount: 99900, adult: true, answers };

it('validates a new customer', () => {
  expect(customerSchema.parse(customer).userId).toBe('asha01');
  for (const bad of [{ userId: 'a b' }, { userId: 'x@clients.local' }, { password: 'short' }, { adult: false }, { amount: 0 }, { answers: { ...answers, personName: '' } }]) expect(customerSchema.safeParse({ ...customer, ...bad }).success).toBe(false);
});

it.each(programSlugs)('%s: accepts a customer and builds the tracker', (slug) => {
  expect(customerSchema.safeParse({ ...customer, program: slug }).success).toBe(true);
  const full = plan(readyPlans[slug].parts.length);
  expect(findProblems(full, slug)).toEqual([]);
  const data = trackerPlan('id', slug, full, '', null);
  expect([data.topics.length, data.topics[0].lines.length, data.topics[0].titles[0]]).toEqual([readyPlans[slug].parts.length, DAYS, readyPlans[slug].parts[0].titles[0]]);
  expect(programs[slug].sample).toHaveLength(3);
});

it('counts a customer\u2019s progress from their ticks', () => {
  const s = progressSummary({ ticks: { 'd0:calm:0:0': true, 'd0:self:0:1': true, 'd0:calm:2:0': true, 'd29:calm:1:0': true, 'd99:calm:0:0': true, bad: true } });
  expect([s.days[0], s.days[29], s.done, s.days.length]).toEqual([2, 1, 3, 30]);
  expect(progressSummary(null).done).toBe(0);
});

describe('WhatsApp numbers and pasted messages', () => {
  it('reads numbers the ways people write them', () => {
    for (const v of ['8850819170', '08850819170', '+91 88508-19170', '0091 8850819170']) expect(whatsappNumber(v)).toBe('918850819170');
    expect(whatsappNumber('+1 (415) 555-0134')).toBe('14155550134');
    for (const v of ['asha@example.com', '12345', 'call me']) expect(whatsappNumber(v)).toBeNull();
    expect(phoneSchema.parse('')).toBeNull();
    expect(phoneSchema.safeParse('123').success).toBe(false);
  });
  it('reads back every program\u2019s own message', () => {
    for (const slug of programSlugs) {
      const q = forms[slug].questions;
      const p = parseEnquiry(enquiryText(slug, 'Asha', q.map((x) => x.choices?.[0] ?? `answer to ${x.label}`)));
      expect([p.name, p.slug]).toEqual(['Asha', slug]);
      expect(p.details.length).toBeGreaterThan(20);
    }
  });
  it('keeps the person\u2019s name out of the story and finds the sender\u2019s number', () => {
    const p = parseEnquiry(`[10:15, 25/12/2026] +91 98765 43210: ${enquiryText('sp', 'Asha', ['No contact', 'Sam', 'Calm when quiet'])}`);
    expect(p).toMatchObject({ name: 'Asha', slug: 'sp', person: 'Sam', goal: 'Calm when quiet', phone: '919876543210' });
    expect(p.details).not.toContain('Sam');
  });
});

describe('free affirmations on the website', () => {
  const all = [...general.flatMap((g) => [...g.basic, ...g.intermediate].flat()), ...programSlugs.flatMap((s) => targeted[s])];
  it('promises nothing and repeats nothing', () => {
    for (const l of all) expect([l, lineProblem(l, 'calm')]).toEqual([l, null]);
    expect(new Set(all).size).toBe(all.length);
  });
});

describe('gender in the form', () => {
  it('travels with the message and is read back, outside the story', () => {
    const p = parseEnquiry(enquiryText('calm', 'Asha', ['At night', 'Work'], undefined, 'female'));
    expect(p.gender).toBe('female');
    expect(p.details).not.toContain('Gender');
    expect(parseEnquiry(enquiryText('calm', 'Asha', ['At night'])).gender).toBe('');
  });
});
