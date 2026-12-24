import { describe, expect, it } from 'vitest';
import { frac } from '../math/fraction';
import { decodeHash, encodeHash } from './urlHash';

describe('URL hash', () => {
  it('round-trips the mode and the exact matrix', () => {
    const state = {
      mode: 'transform' as const,
      matrix: [[frac(1, 2), frac(-3)], [frac(123456789, 1000000000), frac(0)]],
    };
    expect(encodeHash(state)).toBe('#mode=transform&m=1/2,-3;123456789/1000000000,0');
    expect(decodeHash(encodeHash(state))).toEqual(state);
  });
  it('accepts percent-encoded links', () => {
    expect(decodeHash('#mode=transform&m=1%2F2%2C0%3B0%2C1')?.matrix?.[0][0]).toEqual(frac(1, 2));
  });
  it.each(['', '#', '#mode=nope', '#mode=transform&m=1,2;3', '#mode=transform&m=1,2,3', '#mode=transform&m=1,1/0;0,1',
    '#mode=transform&m=a,b;c,d', '#%E0%A4%A'])('rejects %s', (hash) => expect(decodeHash(hash)).toBeNull());
});
