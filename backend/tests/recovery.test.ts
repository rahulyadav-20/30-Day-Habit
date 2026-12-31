import { describe, expect, it } from 'vitest';
import { codeHash, codeMatches, newCode } from '../src/lib/recovery';

describe('recovery code', () => {
  it('is long, easy to read and different each time', () => {
    expect(newCode()).toMatch(/^([a-hj-km-np-z2-9]{4}-){3}[a-hj-km-np-z2-9]{4}$/);
    expect(newCode()).not.toBe(newCode());
  });
  it('matches however it is typed, and nothing else does', () => {
    const code = newCode(), hash = codeHash(code);
    expect(codeMatches(` ${code.toUpperCase().replaceAll('-', ' ')} `, hash)).toBe(true);
    expect(codeMatches(newCode(), hash)).toBe(false);
    expect(codeMatches('', hash)).toBe(false);
    expect(codeMatches(code, undefined)).toBe(false);
  });
});
