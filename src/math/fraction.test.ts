import { describe, expect, it } from 'vitest';
import {
  add, div, exactSqrt, formatNumber, frac, mul, parseFraction, snap, sub, toDisplayString,
  toExactString, toFractionString, toNumber,
} from './fraction';

const parsed = (s: string) => {
  const r = parseFraction(s);
  return r.ok ? toFractionString(r.value) : r.error;
};

describe('fraction arithmetic', () => {
  it('reduces and normalises the sign', () => {
    expect(frac(2, -4)).toEqual({ n: -1n, d: 2n });
    expect(frac(0, -7)).toEqual({ n: 0n, d: 1n });
  });
  it('is exact', () => {
    expect(add(frac(1, 10), frac(2, 10))).toEqual(frac(3, 10));
    expect(sub(frac(1, 2), frac(1, 3))).toEqual(frac(1, 6));
    expect(mul(frac(2, 3), frac(3, 4))).toEqual(frac(1, 2));
    expect(div(frac(1, 2), frac(-1, 4))).toEqual(frac(-2));
  });
  it('refuses a zero denominator', () => {
    expect(() => frac(1, 0)).toThrow();
    expect(() => div(frac(1), frac(0))).toThrow();
  });
  it('finds rational square roots only', () => {
    expect(exactSqrt(frac(9, 4))).toEqual(frac(3, 2));
    expect(exactSqrt(frac(0))).toEqual(frac(0));
    expect(exactSqrt(frac(2))).toBeNull();
    expect(exactSqrt(frac(-4))).toBeNull();
    expect(exactSqrt(frac(10n ** 40n))).toEqual(frac(10n ** 20n));
  });
  it('converts huge fractions to finite numbers', () => {
    expect(toNumber(frac(3n * 10n ** 400n + 1n, 10n ** 400n))).toBeCloseTo(3);
  });
  it('snaps to a step', () => {
    expect(snap(0.3000001, 0.1)).toEqual(frac(3, 10));
    expect(snap(-1234, 100)).toEqual(frac(-1200));
  });
});

describe('parseFraction', () => {
  it.each([
    ['3', '3'], ['-2', '-2'], ['+4', '4'], ['0.25', '1/4'], ['-.5', '-1/2'], ['-0.5', '-1/2'],
    ['2.', '2'], ['1/2', '1/2'], [' -3 / 6 ', '-1/2'], ['1/-2', '-1/2'], ['0.5/2', '1/4'], ['−1', '-1'],
  ])('reads %s', (input, expected) => expect(parsed(input)).toBe(expected));
  it.each([
    ['', /empty/], ['   ', /empty/], ['abc', /not a valid/], ['1/', /not a valid/], ['1/2/3', /not a valid/],
    ['-', /not a valid/], ['.', /not a valid/], ['1e5', /not a valid/], ['1/0', /denominator/],
    ['0/0', /denominator/], ['1234567890', /too long/],
  ])('rejects "%s" with a clear message', (input, message) => expect(parsed(input)).toMatch(message));
});

describe('formatting', () => {
  it('prefers short decimals, then fractions, then ≈', () => {
    expect(toExactString(frac(3, 10))).toBe('0.3');
    expect(toExactString(frac(-5, 4))).toBe('-1.25');
    expect(toExactString(frac(1, 3))).toBe('1/3');
    expect(toDisplayString(frac(123456789, 987654322))).toBe('≈ 0.125');
  });
  it('rounds', () => {
    expect(formatNumber(1.61803)).toBe('1.618');
    expect(formatNumber(100)).toBe('100');
    expect(formatNumber(-0)).toBe('0');
    expect(formatNumber(0.00001)).toBe('1.00e-5');
  });
});
