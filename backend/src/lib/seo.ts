// What search engines read, the "not found" answer, and the rule for what a page may load.
import { createHash } from 'node:crypto';
import { isProgram, programSlugs } from '../shared/config';
import { serviceClient } from './supabase';

const PAGES = ['/', '/programs', '/blog', '/contact', '/guide'];

async function publishedSlugs(): Promise<string[]> {
  const { data, error } = await serviceClient().from('posts').select('slug').eq('published', true).limit(1000);
  if (error) throw error;
  return data.map((p) => p.slug);
}

/** Whether the app has a page at this address (see frontend/src/App.tsx). */
export async function pageExists(path: string): Promise<boolean> {
  const p = path.replace(/\/+$/, '') || '/';
  if (PAGES.includes(p) || p === '/login' || p === '/my-plan' || p === '/admin' || p.startsWith('/admin/')) return true;
  const [, section, slug, more] = p.split('/');
  if (!slug || more) return false;
  if (section === 'programs') return isProgram(slug);
  return section === 'blog' && (await publishedSlugs()).includes(slug);
}

export const robots = (site: string) => `User-agent: *
Disallow: /admin
Disallow: /api/
Disallow: /my-plan
Disallow: /login
Sitemap: ${site}/sitemap.xml
`;

export async function sitemap(site: string) {
  const paths = [...PAGES, ...programSlugs.map((s) => `/programs/${s}`), ...(await publishedSlugs()).map((s) => `/blog/${s}`)];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `<url><loc>${site}${p}</loc></url>`).join('\n')}\n</urlset>\n`;
}

/**
 * Pages may load only what this site itself serves. Scripts written inside the built pages are
 * allowed by their fingerprint, so anything slipped into a page later does not run.
 */
export function contentPolicy(pages: string[]) {
  const inline = pages.flatMap((html) => [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1].replace(/\r\n?/g, '\n')).digest('base64')}'`));
  return [
    "default-src 'self'", `script-src 'self' ${inline.join(' ')}`.trim(), "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:",
    "media-src 'self' data: blob:", "font-src 'self' data:", "connect-src 'self' data: blob:", "worker-src 'self' blob:",
    "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
  ].join('; ');
}
