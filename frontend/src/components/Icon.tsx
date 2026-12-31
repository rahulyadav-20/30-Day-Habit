import type { ProgramSlug } from '@shared/config';

// Picture icons, the same on every page and in the tracker.
const pictures = {
  grid: '🧩', person: '👤', pen: '✍️', check: '✅', lock: '🔒', bell: '🔔', chat: '💬', chart: '📊', list: '📋', plus: '➕', exit: '🚪',
  heart: '❤️', spark: '✨', coin: '💰', briefcase: '💼', leaf: '🍃', sun: '☀️', star: '⭐', moon: '🌙', flame: '🔥',
} as const;
// drawn, so it takes the colour of the text beside it
const ARROW = 'M5 12h14M13 6l6 6-6 6';

export type IconName = keyof typeof pictures | 'arrow';
export const programIcons: Record<ProgramSlug, IconName> = { sp: 'heart', attract: 'spark', intimacy: 'flame', money: 'coin', career: 'briefcase', breakup: 'leaf', healing: 'sun', selflove: 'star', calm: 'moon', complete: 'grid' };

export function Icon({ name }: { name: IconName }) {
  if (name === 'arrow') return <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={ARROW} /></svg>;
  return <span className="icon pic" aria-hidden="true">{pictures[name]}</span>;
}
