// Warns the admin when a customer's story has words that can mean someone is in danger.
export const stopReasons = ['crisis', 'danger', 'pursuit', 'minor'] as const;
export type StopReason = (typeof stopReasons)[number];

const CRISIS = [
  /\bsuicid/i, /\bkill(ing)? my ?self\b/i, /\bend(ing)? my (own )?life\b/i, /\b(want|wish|going|ready) to die\b/i, /\bwish i (was|were) dead\b/i,
  /\bself[- ]?harm/i, /\b(hurt|hurting|cut|cutting) my ?self\b/i, /\b(don'?t|do not|no longer) want to (live|be alive|exist)\b/i, /\bno reason to live\b/i,
  /\b(marna chaht[ai]|mar jaana|jeena nahi|khudkushi|aatmahatya)\b/i,
];
const DANGER = [/\b(he|she|they|husband|wife|partner|boyfriend|girlfriend|ex) (still )?(hits?|beats?|chokes?|threatens?|rapes?) me\b/i, /\bafraid (for my life|(he|she|they)('ll| will) (hurt|kill))/i];
const PURSUIT = [/\brestraining order\b/i, /\bprotection order\b/i];

export function quickScreen(text: string): StopReason | null {
  const t = text.replace(/[’‘]/g, "'");
  if (CRISIS.some((r) => r.test(t))) return 'crisis';
  if (DANGER.some((r) => r.test(t))) return 'danger';
  if (PURSUIT.some((r) => r.test(t))) return 'pursuit';
  return null;
}
