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
  it('accepts sizes up to 10×10 in Row Reduction only', () => {
    const link = (mode: string, rows: number, cols: number) =>
      `#mode=${mode}&m=${Array.from({ length: rows }, () => Array(cols).fill('1/2').join(',')).join(';')}`;
    for (const [rows, cols] of [[1, 1], [2, 3], [4, 5], [5, 4], [10, 1], [1, 10], [10, 10]]) {
      const matrix = decodeHash(link('row-reduction', rows, cols))?.matrix;
      expect(matrix).toHaveLength(rows);
      expect(matrix?.[0]).toHaveLength(cols);
    }
    for (const [rows, cols] of [[11, 10], [10, 11], [11, 1], [1, 11]]) {
      expect(decodeHash(link('row-reduction', rows, cols))).toBeNull();
    }
    for (const [rows, cols] of [[2, 3], [4, 4], [10, 10]]) {
      expect(decodeHash(link('transform', rows, cols))).toBeNull();
    }
  });
  it('round-trips a 10×10 matrix with fractions', () => {
    const matrix = Array.from({ length: 10 }, (_, i) => Array.from({ length: 10 }, (__, j) => frac(i * 10 + j - 50, j + 1)));
    const state = { mode: 'row-reduction' as const, matrix };
    expect(decodeHash(encodeHash(state))).toEqual(state);
  });
  it('accepts 2×2 and 3×3 matrices in Transform', () => {
    expect(decodeHash('#mode=transform&m=1,0,0;0,1,0;0,0,1')?.matrix).toHaveLength(3);
    expect(decodeHash('#mode=transform&m=1')).toBeNull();
    expect(decodeHash('#mode=transform&m=1,0,0,0;0,1,0,0;0,0,1,0;0,0,0,1')).toBeNull();
  });
  it('keeps the Practice mode without a matrix', () => {
    expect(encodeHash({ mode: 'practice', matrix: null })).toBe('#mode=practice');
    expect(decodeHash('#mode=practice')).toEqual({ mode: 'practice', matrix: null });
  });
  it('accepts percent-encoded links', () => {
    expect(decodeHash('#mode=transform&m=1%2F2%2C0%3B0%2C1')?.matrix?.[0][0]).toEqual(frac(1, 2));
  });
  it.each(['', '#', '#mode=nope', '#mode=transform&m=1,2;3', '#mode=transform&m=1,2,3', '#mode=transform&m=1,1/0;0,1',
    '#mode=transform&m=a,b;c,d', '#%E0%A4%A'])('rejects %s', (hash) => expect(decodeHash(hash)).toBeNull());
});
