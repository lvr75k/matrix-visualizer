/** Exact rational numbers on BigInt. The denominator is always positive and the fraction reduced. */
export interface Fraction {
  readonly n: bigint;
  readonly d: bigint;
}

export type ParseResult =
  | { ok: true; value: Fraction }
  | { ok: false; error: string };

const abs = (a: bigint): bigint => (a < 0n ? -a : a);

export function gcd(a: bigint, b: bigint): bigint {
  a = abs(a);
  b = abs(b);
  while (b !== 0n) [a, b] = [b, a % b];
  return a;
}

export function frac(n: bigint | number, d: bigint | number = 1n): Fraction {
  let num = BigInt(n);
  let den = BigInt(d);
  if (den === 0n) throw new RangeError('The denominator cannot be zero.');
  if (den < 0n) {
    num = -num;
    den = -den;
  }
  const g = gcd(num, den);
  return { n: num / g, d: den / g };
}

export const ZERO = frac(0);
export const ONE = frac(1);

export const add = (a: Fraction, b: Fraction) => frac(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a: Fraction, b: Fraction) => frac(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a: Fraction, b: Fraction) => frac(a.n * b.n, a.d * b.d);
export const div = (a: Fraction, b: Fraction) => frac(a.n * b.d, a.d * b.n);
export const neg = (a: Fraction): Fraction => ({ n: -a.n, d: a.d });
export const isZero = (a: Fraction) => a.n === 0n;
export const isOne = (a: Fraction) => a.n === 1n && a.d === 1n;
export const eq = (a: Fraction, b: Fraction) => a.n === b.n && a.d === b.d;
export const sign = (a: Fraction): -1 | 0 | 1 => (a.n > 0n ? 1 : a.n < 0n ? -1 : 0);
export const absFrac = (a: Fraction): Fraction => ({ n: abs(a.n), d: a.d });

/** Integer square root, or null when `a` is not a perfect square. */
function exactSqrtInt(a: bigint): bigint | null {
  if (a < 0n) return null;
  if (a < 2n) return a;
  let x = 1n << BigInt(Math.ceil(a.toString(2).length / 2));
  for (;;) {
    const y = (x + a / x) >> 1n;
    if (y >= x) break;
    x = y;
  }
  return x * x === a ? x : null;
}

/** Square root when it is rational, null otherwise. */
export function exactSqrt(a: Fraction): Fraction | null {
  const n = exactSqrtInt(a.n);
  const d = exactSqrtInt(a.d);
  return n === null || d === null ? null : frac(n, d);
}

export function toNumber(a: Fraction): number {
  const n = Number(a.n);
  const d = Number(a.d);
  if (Number.isFinite(n) && Number.isFinite(d)) return n / d;
  // Both parts can exceed the double range: drop the same number of low bits from each.
  const shift = BigInt(Math.max(abs(a.n).toString(2).length, a.d.toString(2).length) - 1000);
  return Number(a.n >> shift) / Number(a.d >> shift);
}

/** Nearest multiple of `step`, where 1/step or step is an integer power of ten. */
export function snap(value: number, step: number): Fraction {
  const k = BigInt(Math.round(value / step));
  return step >= 1 ? frac(k * BigInt(Math.round(step))) : frac(k, BigInt(Math.round(1 / step)));
}

export const toFractionString = (a: Fraction) => (a.d === 1n ? `${a.n}` : `${a.n}/${a.d}`);

/** Rounded decimal without trailing zeros, e.g. 1.618. */
export function formatNumber(x: number, digits = 3): string {
  if (x !== 0 && (Math.abs(x) >= 1e9 || Math.abs(x) < 0.5 * 10 ** -digits)) {
    return x.toExponential(2).replace('e+', 'e');
  }
  const s = x.toFixed(digits).replace(/\.?0+$/, '');
  return s === '-0' ? '0' : s;
}

/** Decimal notation when it is exact with at most 3 decimals, a fraction otherwise. */
export function toExactString(a: Fraction): string {
  if (a.d !== 1n && 1000n % a.d === 0n) {
    const thousandths = abs(a.n) * (1000n / a.d);
    const decimals = (thousandths % 1000n).toString().padStart(3, '0').replace(/0+$/, '');
    return `${a.n < 0n ? '-' : ''}${thousandths / 1000n}.${decimals}`;
  }
  return toFractionString(a);
}

/** Same as toExactString, but falls back to a rounded value marked with ≈ when too long to read. */
export function toDisplayString(a: Fraction, maxLength = 12): string {
  const s = toExactString(a);
  return s.length <= maxLength ? s : `≈ ${formatNumber(toNumber(a))}`;
}

const NUMBER = /^[+-]?(\d+\.?\d*|\.\d+)$/;
const MAX_DIGITS = 9;

function parseDecimal(s: string): Fraction {
  const [whole, decimals = ''] = s.split('.');
  const negative = whole.startsWith('-');
  const digits = BigInt(whole.replace(/[+-]/, '') + decimals || '0');
  return frac(negative ? -digits : digits, 10n ** BigInt(decimals.length));
}

/** Parses an integer, a decimal or a fraction such as "1/2". */
export function parseFraction(input: string, maxDigits = MAX_DIGITS): ParseResult {
  const text = input.replace(/\u2212/g, '-').replace(/\s+/g, '');
  if (text === '') return { ok: false, error: 'this field is empty. Enter a number.' };
  const parts = text.split('/');
  if (parts.length > 2 || !parts.every((p) => NUMBER.test(p))) {
    return {
      ok: false,
      error: 'this is not a valid number. Use an integer, a decimal (0.5) or a fraction (1/2).',
    };
  }
  if (parts.some((p) => p.replace(/\D/g, '').length > maxDigits)) {
    return { ok: false, error: `this number is too long. Use at most ${maxDigits} digits.` };
  }
  const [num, den] = parts.map(parseDecimal);
  if (den === undefined) return { ok: true, value: num };
  if (isZero(den)) return { ok: false, error: 'the denominator cannot be zero.' };
  return { ok: true, value: div(num, den) };
}
