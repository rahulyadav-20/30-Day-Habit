// Puts each page's own title, description and link preview into the built index.html.
// WhatsApp and search engines read these tags without running the app's code.
import { pageText, pageTitle, type PageText } from '../shared/pages';
import { siteUrl } from './env';
import { serviceClient } from './supabase';

const safe = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function withHead(html: string, text: PageText, path: string) {
  const site = siteUrl();
  const tags = `<title>${safe(text.title)}</title>
    <meta name="description" content="${safe(text.description)}" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${safe(text.title)}" />
    <meta property="og:description" content="${safe(text.description)}" />
    <meta property="og:url" content="${safe(site + path)}" />
    <meta property="og:image" content="${safe(site)}/share.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />`;
  return html.replace(/<!-- page -->[\s\S]*<!-- \/page -->/, () => tags);
}

export async function textFor(path: string): Promise<PageText> {
  const slug = /^\/blog\/([a-z0-9-]+)\/?$/.exec(path)?.[1];
  if (slug) {
    const { data } = await serviceClient().from('posts').select('title, excerpt').eq('published', true).eq('slug', slug).maybeSingle();
    if (data) return { title: pageTitle(data.title), description: data.excerpt || pageText('/blog').description };
  }
  return pageText(path);
}
