// A recovery code lets customers choose a new password themselves: they have no email address to send a link to.
// Only a fingerprint of the code is kept, so the code itself cannot be read back by anyone.
import { createHash, randomInt, timingSafeEqual } from 'node:crypto';

const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789'; // no look-alikes, so it can be copied by hand
/** Sixteen letters in groups of four, for example k7mn-4qrs-9abc-hj2d */
export const newCode = () => Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => LETTERS[randomInt(LETTERS.length)]).join('')).join('-');
/** Capitals, spaces and dashes do not matter when the code is typed back */
export const codeHash = (code: string) => createHash('sha256').update(code.toLowerCase().replace(/[^a-z0-9]/g, '')).digest('hex');
export const codeMatches = (code: string, hash: unknown) => typeof hash === 'string' && hash.length === 64 && timingSafeEqual(Buffer.from(codeHash(code)), Buffer.from(hash));
