// What may be written in the community. Posts wait for the admin; chat messages show at once and can be removed.
import { quickScreen } from './safety';

export const WIN_MAX = 140;
export const CHAT_MAX = 300;
export const HELP = 'It sounds like something very hard may be happening. Please talk to someone you trust today. In India you can call Tele-MANAS on 14416, or 112 in an emergency.';
const PRIVATE = /https?:|www\.|@|\d(?:[\s()+.-]*\d){6,}/i;

/** Why a post or chat message cannot be sent, or null when it can */
export function winProblem(text: string, max = WIN_MAX): string | null {
  if (!text) return 'Write a few words first.';
  if (text.length > max) return `Use at most ${max} letters.`;
  if (quickScreen(text)) return HELP;
  if (PRIVATE.test(text)) return 'Please leave out phone numbers, email addresses and links.';
  return null;
}
