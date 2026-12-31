// Title and description of each public page, for the browser tab, search results and link previews.
// Safe to import in the browser: no secrets.
import { business, isProgram, programs } from './config';

export type PageText = { title: string; description: string };

const home: PageText = {
  title: `${business.name}: a 30-day affirmation plan written for you`,
  description: 'Tell me your story. I write you 30 days of simple affirmations, for morning, afternoon and night, in your own private tracker.',
};
const pages: Record<string, [string, string]> = {
  '/programs': ['Programs', 'Choose what you want to work on: love, money, work, healing or yourself. Each 30-day plan is written for your own situation.'],
  '/guide': ['Guide', 'How to practise affirmations: when to say them, what to do, and free lines for morning, afternoon and night.'],
  '/blog': ['Blog', 'How manifestation and affirmations work, in plain words.'],
  '/contact': ['Contact me', 'Tell me what you want to work on. We talk it through, and I write your 30-day plan.'],
  '/login': ['Sign in', 'Sign in to your private 30-day tracker.'],
};
export const pageTitle = (title: string) => `${title} | ${business.name}`;

export function pageText(path: string): PageText {
  const p = path.replace(/\/+$/, '');
  const slug = p.startsWith('/programs/') ? p.slice('/programs/'.length) : '';
  if (isProgram(slug)) return { title: pageTitle(programs[slug].name), description: programs[slug].intro };
  return Object.hasOwn(pages, p) ? { title: pageTitle(pages[p][0]), description: pages[p][1] } : home;
}
