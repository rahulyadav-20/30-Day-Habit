import { describe, expect, it } from 'vitest';
import demo from '../content/demo.json';
import { general, targeted } from '../src/shared/affirmations';
import { programs, programSlugs } from '../src/shared/config';
import { withHead } from '../src/lib/html';
import { pageText } from '../src/shared/pages';
import { DAYS, lineProblem, normal, readyPlans } from '../src/lib/lines';
import { HOW, THEMES } from '../../frontend/src/tracker/content.js';

describe('ready-made plans', () => {
  it.each(programSlugs)('%s has 30 named days, 9 allowed lines for each part, and closing lines', (slug) => {
    const p = readyPlans[slug];
    expect(p.days).toHaveLength(DAYS);
    for (const part of p.parts) expect([part.titles.length, new Set(part.titles).size, part.final.length >= 3]).toEqual([DAYS, DAYS, true]);
    for (const day of p.days) {
      expect(day.map((t) => t.length)).toEqual(Array(3).fill(p.parts.length * 3));
      for (let n = 0; n < p.parts.length; n++) expect(new Set(day.flatMap((t) => t.slice(n * 3, n * 3 + 3)).map(normal)).size).toBe(9);
      for (const l of day.flat()) expect([l, lineProblem(l, slug), l.length <= 90]).toEqual([l, null, true]);
    }
  });

  it('keeps the home page sample the same as the self-love plan', () => expect(demo).toEqual(readyPlans.selflove));
  it('has the sample lines of each program from its own plan', () => {
    for (const slug of programSlugs) for (const d of programs[slug].sample) expect(d.title).toBe(readyPlans[slug].parts[0].titles[d.day - 1]);
  });
  it('has a daily practice and a drawing for all 30 days', () => expect([THEMES.length, HOW.length]).toEqual([30, 30]));
  it('has nothing on the website that promises a result', () => {
    for (const l of general.flatMap((g) => [...g.basic, ...g.intermediate].flat()).concat(Object.values(targeted).flat())) expect([l, lineProblem(l, 'calm')]).toEqual([l, null]);
  });
});

it('gives each page its own title, description and link preview', () => {
  process.env.SITE_URL = 'https://x.test';
  const html = withHead('<head><!-- page --><title>old</title><!-- /page --></head>', { title: 'A "b" <c>', description: 'costs $1 & $&' }, '/guide');
  expect(html).toContain('<title>A &quot;b&quot; &lt;c&gt;</title>'); expect(html).toContain('content="costs $1 &amp; $&amp;"');
  expect(html).toContain('content="https://x.test/share.png"'); expect(html).not.toContain('old');
  expect(new Set(['/', '/programs', '/programs/sp', '/programs/money', '/guide', '/blog', '/contact', '/login'].map((p) => pageText(p).description)).size).toBe(8);
});
