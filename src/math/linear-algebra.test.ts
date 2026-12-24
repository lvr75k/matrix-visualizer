import { describe, expect, it } from 'vitest';
import { eigen2x2 } from './eigen2x2';
import { ONE, frac, isOne, isZero, toNumber } from './fraction';
import {
  type Matrix, type Vector, column, determinant, fromColumns, fromNumbers, identity, inverse2x2,
  isZeroVector, matEq, matMul, matVec, primitive, vector,
} from './matrix';
import { applyOperation, rank, rref } from './rref';

/** Checks the basis by its defining properties, not by its exact entries. */
function expectNullSpaceBasis(m: Matrix, basis: Vector[], dimension: number) {
  expect(basis).toHaveLength(dimension);
  for (const v of basis) expect(isZeroVector(matVec(m, v))).toBe(true);
  if (basis.length) expect(rank(fromColumns(basis))).toBe(dimension);
}
const spans = (basis: Vector[], v: Vector) => rank(fromColumns([...basis, v])) === rank(fromColumns(basis));

function realSpaces(m: Matrix) {
  const e = eigen2x2(m);
  if (e.kind !== 'real') throw new Error('expected real eigenvalues');
  for (const s of e.spaces) {
    for (const [x, y] of s.basis) {
      const [[a, b], [c, d]] = m.map((r) => r.map(toNumber));
      expect(a * x + b * y).toBeCloseTo(s.value * x, 8);
      expect(c * x + d * y).toBeCloseTo(s.value * y, 8);
      expect(Math.hypot(x, y)).toBeGreaterThan(0);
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
    expect(inverse2x2(m)).toBeNull();
  });
  it('2. [[0,-1],[1,0]]', () => {
    const m = fromNumbers([[0, -1], [1, 0]]);
    expect(isOne(determinant(m))).toBe(true);
    expect(eigen2x2(m)).toEqual({ kind: 'complex', re: frac(0), im: 1, imExact: ONE });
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

describe('2×2 and determinant', () => {
  it('inverts exactly', () => {
    const m = [[frac(1, 2), frac(3)], [frac(-2, 7), frac(5)]];
    expect(matEq(matMul(m, inverse2x2(m)!), identity(2))).toBe(true);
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
