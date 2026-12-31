import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { contentPolicy, pageExists, robots } from '../src/lib/seo';

describe('pages that exist', () => {
  it('knows the real addresses', async () => {
    for (const p of ['/', '/programs', '/programs/money', '/blog/', '/login', '/my-plan', '/admin/new', '/guide'])
      expect(await pageExists(p), p).toBe(true);
    for (const p of ['/nothing', '/programs/nothing', '/programs/money/more', '/wp-login.php', '/assets/gone.js'])
      expect(await pageExists(p), p).toBe(false);
  });
});

describe('what pages may load', () => {
  it('allows only the scripts that were built into the pages', () => {
    const hash = createHash('sha256').update('go()').digest('base64');
    const policy = contentPolicy(['<script>go()</script><script type="module" src="/a.js"></script>']);
    expect(policy).toContain(`script-src 'self' 'sha256-${hash}';`);
    expect(policy).not.toContain("script-src 'self' 'unsafe-inline'");
  });
  it('keeps private pages out of search', () => expect(robots('https://x.test')).toContain('Disallow: /my-plan'));
});
