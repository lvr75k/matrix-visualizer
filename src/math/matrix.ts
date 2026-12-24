import { type Fraction, ONE, ZERO, add, div, eq, frac, gcd, isZero, mul, neg, sub } from './fraction';

/** Rows of exact entries. Matrices are never mutated. */
export type Matrix = readonly (readonly Fraction[])[];
export type Vector = readonly Fraction[];

export const fromNumbers = (rows: number[][]): Matrix => rows.map((r) => r.map((x) => frac(x)));
export const vector = (...xs: number[]): Vector => xs.map((x) => frac(x));

export const identity = (n: number): Matrix =>
  Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? ONE : ZERO)));

export const column = (m: Matrix, j: number): Vector => m.map((row) => row[j]);

export const fromColumns = (cols: readonly Vector[]): Matrix =>
  cols[0].map((_, i) => cols.map((c) => c[i]));

export const matVec = (m: Matrix, v: Vector): Vector =>
  m.map((row) => row.reduce((sum, a, j) => add(sum, mul(a, v[j])), ZERO));

export const matMul = (a: Matrix, b: Matrix): Matrix =>
  fromColumns(b[0].map((_, j) => matVec(a, column(b, j))));

export const transpose = (m: Matrix): Matrix => m[0].map((_, j) => column(m, j));

export const matEq = (a: Matrix, b: Matrix): boolean =>
  a.length === b.length &&
  a[0].length === b[0].length &&
  a.every((row, i) => row.every((x, j) => eq(x, b[i][j])));

export const isZeroVector = (v: Vector): boolean => v.every(isZero);

/** Determinant of a square matrix by Gaussian elimination. */
export function determinant(m: Matrix): Fraction {
  if (m.length !== m[0].length) throw new RangeError('The determinant needs a square matrix.');
  const a = m.map((row) => [...row]);
  let det = ONE;
  for (let c = 0; c < a.length; c++) {
    const p = a.findIndex((row, i) => i >= c && !isZero(row[c]));
    if (p < 0) return ZERO;
    if (p !== c) {
      [a[p], a[c]] = [a[c], a[p]];
      det = neg(det);
    }
    det = mul(det, a[c][c]);
    for (let i = c + 1; i < a.length; i++) {
      const k = div(a[i][c], a[c][c]);
      a[i] = a[i].map((x, j) => sub(x, mul(k, a[c][j])));
    }
  }
  return det;
}

/** Inverse of a 2×2 matrix, or null when it is singular. */
export function inverse2x2(m: Matrix): Matrix | null {
  const det = determinant(m);
  if (isZero(det)) return null;
  const [[a, b], [c, d]] = m;
  return [
    [div(d, det), div(neg(b), det)],
    [div(neg(c), det), div(a, det)],
  ];
}

/** Positive multiple of `v` with coprime integer entries. */
export function primitive(v: Vector): Vector {
  if (isZeroVector(v)) return v;
  const lcm = v.reduce((l, x) => (l / gcd(l, x.d)) * x.d, 1n);
  const ints = v.map((x) => (x.n * lcm) / x.d);
  const g = ints.reduce((acc, x) => gcd(acc, x), 0n);
  return ints.map((x) => frac(x / g));
}
