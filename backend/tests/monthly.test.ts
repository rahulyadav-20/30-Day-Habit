import { beforeAll, describe, expect, it } from 'vitest';
import { hasEnded, planEnds, renewedFrom } from '../src/lib/monthly';

const DAY = 864e5, start = '2026-01-01T00:00:00.000Z', at = (days: number) => Date.parse(start) + days * DAY;
beforeAll(() => { process.env.ADMIN_EMAILS = 'owner@example.com'; });

describe('monthly plans', () => {
  it('runs for 35 days, then stops', () => {
    const ends = planEnds('a@example.com', start);
    expect(hasEnded(ends, at(34.9))).toBe(false);
    expect(hasEnded(ends, at(35))).toBe(true);
  });
  it('never stops the owner’s own plan, or one not delivered yet', () => {
    expect(planEnds('owner@example.com', start)).toBeNull();
    expect(planEnds('a@example.com', null)).toBeNull();
  });
  it('keeps the days left when renewed early, and starts today when renewed late', () => {
    expect(renewedFrom(start, at(30))).toBe(new Date(at(35)).toISOString());
    expect(renewedFrom(start, at(60))).toBe(new Date(at(60)).toISOString());
  });
});
