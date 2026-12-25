import { describe, expect, it } from 'vitest';
import { eigen2x2 } from './eigen2x2';
import { eigen3x3 } from './eigen3x3';
import { type Fraction, ONE, ZERO, div, frac, isOne, isZero, sub, toNumber } from './fraction';
import {
  type Matrix, type Vector, column, determinant, fromColumns, fromNumbers, identity, isZeroVector, matEq, matMul, matVec, primitive, vector,
} from './matrix';
import { applyOperation, inverse, rank, rref } from './rref';

/** Checks the basis by its defining properties, not by its exact entries. */
function expectNullSpaceBasis(m: Matrix, basis: Vector[], dimension: number) {
  expect(basis).toHaveLength(dimension);
  for (const v of basis) expect(isZeroVector(matVec(m, v))).toBe(true);
  if (basis.length) expect(rank(fromColumns(basis))).toBe(dimension);
}
const spans = (basis: Vector[], v: Vector) => rank(fromColumns([...basis, v])) === rank(fromColumns(basis));

function realSpaces(m: Matrix) {
  const e = m.length === 2 ? eigen2x2(m) : eigen3x3(m);
  for (const s of e.spaces) {
    for (const v of s.basis) {
      const size = Math.max(1, Math.abs(s.value)) * Math.hypot(...v);
      expect(size).toBeGreaterThan(0);
      m.forEach((row, i) => {
        const image = row.reduce((sum, entry, j) => sum + toNumber(entry) * v[j], 0);
        expect((image - s.value * v[i]) / size).toBeCloseTo(0, 8);
      });
    }
  }
  return e.spaces;
}

describe('course cases', () => {
  it('1. [[1,2],[2,4]]', () => {
    const m = fromNumbers([[1, 2], [2, 4]]);
    const r = rref(m);
    expect(isZero(determinant(m))).toBe(true);
    expect(r.rank).toBe(1);
    expectNullSpaceBasis(m, r.nullSpaceBasis, 1);
    expect(spans(r.nullSpaceBasis, vector(-2, 1))).toBe(true);
    expect(r.columnSpaceBasis).toHaveLength(1);
    expect(spans(r.columnSpaceBasis, vector(1, 2))).toBe(true);
    expect(realSpaces(m).map((s) => s.exact)).toEqual([frac(5), frac(0)]);
    expect(inverse(m)).toBeNull();
  });
  it('2. [[0,-1],[1,0]]', () => {
    const m = fromNumbers([[0, -1], [1, 0]]);
    expect(isOne(determinant(m))).toBe(true);
    expect(eigen2x2(m)).toEqual({ spaces: [], complex: { re: 0, im: 1, reExact: frac(0), imExact: ONE } });
  });
  it('3. [[1,1],[0,1]]', () => {
    const [s, ...rest] = realSpaces(fromNumbers([[1, 1], [0, 1]]));
    expect(rest).toHaveLength(0);
    expect(s.exact).toEqual(ONE);
    expect(s.algebraicMultiplicity).toBe(2);
    expect(s.basis).toHaveLength(1);
  });
  it('4. [[2,1],[1,2]]', () => {
    const m = fromNumbers([[2, 1], [1, 2]]);
    expect(determinant(m)).toEqual(frac(3));
    const spaces = realSpaces(m);
    expect(spaces.map((s) => s.exact)).toEqual([frac(3), frac(1)]);
    expect(spans(spaces[0].exactBasis!, vector(1, 1))).toBe(true);
    expect(spans(spaces[1].exactBasis!, vector(1, -1))).toBe(true);
  });
  it('5. zero matrix', () => {
    const m = fromNumbers([[0, 0], [0, 0]]);
    const r = rref(m);
    expect(r.rank).toBe(0);
    expect(r.steps).toHaveLength(0);
    expect(r.columnSpaceBasis).toHaveLength(0);
    expectNullSpaceBasis(m, r.nullSpaceBasis, 2);
    expect(realSpaces(m)[0].basis).toHaveLength(2);
  });
  it('6. 3×4 matrix', () => {
    const m = fromNumbers([[1, 2, 0, 3], [2, 4, 1, 8], [3, 6, 1, 11]]);
    const r = rref(m);
    expect(matEq(r.rref, fromNumbers([[1, 2, 0, 3], [0, 0, 1, 2], [0, 0, 0, 0]]))).toBe(true);
    expect(r.rank).toBe(2);
    expect(r.pivots.map((p) => p.col)).toEqual([0, 2]);
    expect(r.freeColumns).toEqual([1, 3]);
    expectNullSpaceBasis(m, r.nullSpaceBasis, 2);
    expect(spans(r.nullSpaceBasis, vector(-2, 1, 0, 0))).toBe(true);
    expect(spans(r.nullSpaceBasis, vector(-3, 0, -2, 1))).toBe(true);
    expect(r.columnSpaceBasis).toEqual([column(m, 0), column(m, 2)]);
  });
});

describe('row reduction', () => {
  it('writes operations as in the course', () => {
    const texts = (rows: number[][]) => rref(fromNumbers(rows)).steps.map((s) => s.text);
    expect(texts([[1, 2], [2, 4]])).toEqual(['R2 ← R2 - 2·R1']);
    expect(texts([[0, 1], [1, 0]])).toEqual(['R1 ↔ R2']);
    expect(texts([[-2, 1], [1, 0]])).toEqual([
      'R1 ← (-1/2)·R1', 'R2 ← R2 - R1', 'R2 ← 2·R2', 'R1 ← R1 + (1/2)·R2',
    ]);
  });
  it('holds its invariants on random matrices of every size', () => {
    let seed = 7;
    const next = () => (seed = (seed * 48271) % 2147483647);
    for (let rows = 1; rows <= 4; rows++) {
      for (let cols = 1; cols <= 5; cols++) {
        for (let k = 0; k < 40; k++) {
          const m: Matrix = Array.from({ length: rows }, () =>
            Array.from({ length: cols }, () => frac((next() % 7) - 3, (next() % 3) + 1)));
          const r = rref(m);
          let replay = m;
          for (const s of r.steps) {
            const before = replay;
            replay = applyOperation(replay, s.operation);
            expect(matEq(replay, s.matrix)).toBe(true);
            const changed = before.flatMap((row, i) => (matEq([row], [replay[i]]) ? [] : [i]));
            expect(changed.every((i) => s.changedRows.includes(i))).toBe(true);
          }
          expect(matEq(replay, r.rref)).toBe(true);
          expect(rref(r.rref).steps).toHaveLength(0);
          expect(r.rank + r.nullity).toBe(cols);
          expectNullSpaceBasis(m, r.nullSpaceBasis, r.nullity);
          if (r.rank) expect(rank(fromColumns(r.columnSpaceBasis))).toBe(r.rank);
        }
      }
    }
  });
});

describe('10×10 row reduction', () => {
  const build = (entry: (i: number, j: number) => Fraction): Matrix =>
    Array.from({ length: 10 }, (_, i) => Array.from({ length: 10 }, (__, j) => entry(i, j)));

  function check(m: Matrix, expectedRank: number) {
    const r = rref(m);
    expect(r.rank).toBe(expectedRank);
    expect(r.rank + r.nullity).toBe(10);
    expectNullSpaceBasis(m, r.nullSpaceBasis, 10 - expectedRank);
    expect(r.columnSpaceBasis).toHaveLength(expectedRank);
    if (expectedRank > 0) expect(rank(fromColumns(r.columnSpaceBasis))).toBe(expectedRank);
    // Replaying the written operations gives the RREF, which needs no further step.
    expect(matEq(r.steps.reduce((a, s) => applyOperation(a, s.operation), m), r.rref)).toBe(true);
    expect(rref(r.rref).steps).toHaveLength(0);
    return r;
  }

  it('leaves the identity unchanged', () => {
    const r = check(identity(10), 10);
    expect(r.steps).toHaveLength(0);
    expect(r.freeColumns).toEqual([]);
  });
  it('handles the zero matrix', () => {
    const r = check(build(() => ZERO), 0);
    expect(r.steps).toHaveLength(0);
    expect(r.freeColumns).toHaveLength(10);
  });
  it('handles an intermediate rank', () => {
    // Product of a 10×4 and a 4×10 matrix, each containing an identity block, so the rank is exactly 4.
    const left = Array.from({ length: 10 }, (_, i) => Array.from({ length: 4 }, (__, j) => frac(i < 4 ? +(i === j) : ((i * 3 + j * 5) % 7) - 3)));
    const right = Array.from({ length: 4 }, (_, i) => Array.from({ length: 10 }, (__, j) => frac(j < 4 ? +(i === j) : ((i * 4 + j * 3) % 9) - 4)));
    const r = check(matMul(left, right), 4);
    expect(r.pivots.map((p) => p.col)).toEqual([0, 1, 2, 3]);
  });
  it('stays exact with fractions', () => {
    // The Hilbert matrix is invertible, but so close to singular that floating point fails.
    const hilbert = build((i, j) => frac(1, i + j + 1));
    expect(matEq(check(hilbert, 10).rref, identity(10))).toBe(true);
    // Same matrix with its last row replaced by a combination of the first two.
    const singular = hilbert.map((row, i) => (i < 9 ? row : row.map((_, j) => sub(div(hilbert[0][j], frac(3)), hilbert[1][j]))));
    check(singular, 9);
  });
  it('takes about 100 steps on a dense matrix', () => {
    let seed = 5;
    const next = () => (seed = (seed * 48271) % 2147483647);
    const r = check(build(() => frac((next() % 19) - 9, (next() % 9) + 1)), 10);
    expect(r.steps.length).toBeGreaterThan(90);
  });
});

describe('2×2 and determinant', () => {
  it('inverts exactly', () => {
    const m = [[frac(1, 2), frac(3)], [frac(-2, 7), frac(5)]];
    expect(matEq(matMul(m, inverse(m)!), identity(2))).toBe(true);
  });
  it('computes larger determinants', () => {
    expect(determinant(fromNumbers([[0, 2, 1], [1, 1, 0], [3, 0, 1]]))).toEqual(frac(-5));
    expect(() => determinant(fromNumbers([[1, 2]]))).toThrow();
  });
  it('handles irrational eigenvalues', () => {
    const spaces = realSpaces(fromNumbers([[1, 1], [1, 0]]));
    expect(spaces[0].exact).toBeNull();
    expect(spaces[0].value).toBeCloseTo(1.618034);
    expect(spaces[1].value).toBeCloseTo(-0.618034);
  });
  it('keeps nearly singular matrices exact', () => {
    expect(rank([[frac(1, 3), frac(1)], [frac(1), frac(3)]])).toBe(1);
    expect(rank(fromNumbers([[999999999, 999999998], [999999998, 999999997]]))).toBe(2);
  });
  it('makes primitive vectors', () => {
    expect(primitive([frac(-1, 2), frac(3, 4)])).toEqual(vector(-2, 3));
  });
});

describe('3×3 eigenvalues', () => {
  const exact = (rows: number[][]) =>
    realSpaces(fromNumbers(rows)).map((s) => [s.exact && toNumber(s.exact), s.algebraicMultiplicity, s.basis.length]);

  it('finds rational eigenvalues with both multiplicities', () => {
    expect(exact([[2, 1, 0], [1, 2, 0], [0, 0, 2]])).toEqual([[3, 1, 1], [2, 1, 1], [1, 1, 1]]);
    expect(exact([[1, 0, 0], [0, 1, 0], [0, 0, 1]])).toEqual([[1, 3, 3]]);
    expect(exact([[1, 1, 0], [0, 1, 1], [0, 0, 1]])).toEqual([[1, 3, 1]]);
    expect(exact([[1, 1, 0], [0, 1, 0], [0, 0, 1]])).toEqual([[1, 3, 2]]);
    expect(exact([[1, 0, 0], [0, 1, 0], [0, 0, 0]])).toEqual([[1, 2, 2], [0, 1, 1]]);
    expect(exact([[0, 0, 0], [0, 0, 0], [0, 0, 0]])).toEqual([[0, 3, 3]]);
  });
  it('finds fractional eigenvalues', () => {
    const m = [[frac(1, 2), frac(1), frac(0)], [frac(0), frac(-1, 3), frac(5)], [frac(0), frac(0), frac(1, 7)]];
    expect(realSpaces(m).map((s) => s.exact)).toEqual([frac(1, 2), frac(1, 7), frac(-1, 3)]);
  });
  it('separates a real eigenvalue from a complex pair', () => {
    const e = eigen3x3(fromNumbers([[0, -1, 0], [1, 0, 0], [0, 0, 1]]));
    expect(e.spaces.map((s) => s.exact)).toEqual([ONE]);
    expect(e.complex).toEqual({ re: 0, im: 1, reExact: frac(0), imExact: ONE });
  });
  it('handles a rational eigenvalue next to irrational ones', () => {
    const spaces = realSpaces(fromNumbers([[1, 1, 0], [1, 0, 0], [0, 0, 1]]));
    expect(spaces.map((s) => s.value.toFixed(6))).toEqual(['1.618034', '1.000000', '-0.618034']);
    expect(spaces.map((s) => s.exact === null)).toEqual([true, false, true]);
  });
  it('handles three irrational eigenvalues, and one with a complex pair', () => {
    // λ³ - 3λ + 1 has roots 2cos(40°), 2cos(80°), 2cos(160°).
    const spaces = realSpaces(fromNumbers([[0, 0, -1], [1, 0, 3], [0, 1, 0]]));
    [40, 80, 160].forEach((a, i) => expect(spaces[i].value).toBeCloseTo(2 * Math.cos((a * Math.PI) / 180), 12));
    // λ³ - 2
    const e = eigen3x3(fromNumbers([[0, 0, 2], [1, 0, 0], [0, 1, 0]]));
    expect(e.spaces.map((s) => s.value)[0]).toBeCloseTo(Math.cbrt(2), 12);
    expect(e.complex!.re).toBeCloseTo(-Math.cbrt(2) / 2, 12);
    expect(e.complex!.im).toBeCloseTo((Math.cbrt(2) * Math.sqrt(3)) / 2, 12);
  });
  it('agrees with the trace, the determinant and the nullity on random matrices', () => {
    let seed = 11;
    const next = () => (seed = (seed * 48271) % 2147483647);
    for (let k = 0; k < 3000; k++) {
      const m: Matrix = Array.from({ length: 3 }, () =>
        Array.from({ length: 3 }, () => frac((next() % 9) - 4, k % 3 === 0 ? (next() % 4) + 1 : 1)));
      const spaces = realSpaces(m);
      const { complex } = eigen3x3(m);
      const count = spaces.reduce((n, s) => n + s.algebraicMultiplicity, complex ? 2 : 0);
      expect(count).toBe(3);
      const sum = spaces.reduce((n, s) => n + s.value * s.algebraicMultiplicity, complex ? 2 * complex.re : 0);
      const product = spaces.reduce((n, s) => n * s.value ** s.algebraicMultiplicity,
        complex ? complex.re ** 2 + complex.im ** 2 : 1);
      expect(sum).toBeCloseTo(toNumber(m[0][0]) + toNumber(m[1][1]) + toNumber(m[2][2]), 8);
      expect(product).toBeCloseTo(toNumber(determinant(m)), 7);
      for (const s of spaces) {
        expect(s.basis.length).toBeGreaterThan(0);
        expect(s.basis.length).toBeLessThanOrEqual(s.algebraicMultiplicity);
      }
      expect(spaces.find((s) => s.exact && isZero(s.exact))?.basis.length ?? 0).toBe(3 - rank(m));
      const inv = inverse(m);
      expect(inv === null).toBe(isZero(determinant(m)));
      if (inv) expect(matEq(matMul(m, inv), identity(3))).toBe(true);
    }
  });
  it('stays exact with large entries', () => {
    const big = 999999999;
    expect(exact([[big, 1, 0], [0, big, 0], [0, 0, big - 1]])).toEqual([[big, 2, 1], [big - 1, 1, 1]]);
  });
});
