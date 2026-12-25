import { type Fraction, ONE, ZERO, absFrac, div, isOne, isZero, mul, neg, sign, sub, toFractionString } from './fraction';
import { type Matrix, type Vector, column, identity } from './matrix';

export interface Pivot {
  row: number;
  col: number;
}

export type RowOperation =
  | { type: 'swap'; a: number; b: number }
  | { type: 'scale'; row: number; factor: Fraction }
  | { type: 'eliminate'; row: number; source: number; factor: Fraction };

export interface RrefStep {
  operation: RowOperation;
  /** Written form, e.g. "R2 ← R2 - 2·R1". */
  text: string;
  /** Matrix after the operation. */
  matrix: Matrix;
  /** Zero-based indices of the rows changed by the operation. */
  changedRows: number[];
  /** Pivot being processed. */
  pivot: Pivot;
  /** Pivots found so far, the current one included. */
  pivots: Pivot[];
}

export interface RrefResult {
  steps: RrefStep[];
  rref: Matrix;
  pivots: Pivot[];
  rank: number;
  nullity: number;
  freeColumns: number[];
  /** Pivot columns of the ORIGINAL matrix. */
  columnSpaceBasis: Vector[];
  nullSpaceBasis: Vector[];
}

const factorString = (f: Fraction) => (f.d === 1n ? toFractionString(f) : `(${toFractionString(f)})`);

export function describeOperation(op: RowOperation): string {
  switch (op.type) {
    case 'swap':
      return `R${op.a + 1} ↔ R${op.b + 1}`;
    case 'scale': {
      const f = op.factor;
      const factor = f.n < 0n || f.d !== 1n ? `(${toFractionString(f)})` : toFractionString(f);
      return `R${op.row + 1} ← ${factor}·R${op.row + 1}`;
    }
    case 'eliminate': {
      const size = absFrac(op.factor);
      const factor = isOne(size) ? '' : `${factorString(size)}·`;
      const operator = sign(op.factor) > 0 ? '-' : '+';
      return `R${op.row + 1} ← R${op.row + 1} ${operator} ${factor}R${op.source + 1}`;
    }
  }
}

export function applyOperation(m: Matrix, op: RowOperation): Matrix {
  switch (op.type) {
    case 'swap':
      return m.map((row, i) => (i === op.a ? m[op.b] : i === op.b ? m[op.a] : row));
    case 'scale':
      return m.map((row, i) => (i === op.row ? row.map((x) => mul(op.factor, x)) : row));
    case 'eliminate':
      return m.map((row, i) =>
        i === op.row
          ? // Entries above or below a zero do not change: skipping them saves costly gcds on long fractions.
            row.map((x, j) => (isZero(m[op.source][j]) ? x : sub(x, mul(op.factor, m[op.source][j]))))
          : row,
      );
  }
}

/**
 * Gauss-Jordan elimination, recording every row operation.
 * It pauses after each one, so that a caller can spread a long reduction over time.
 */
export function* reduceStepwise(original: Matrix): Generator<undefined, RrefResult> {
  const rows = original.length;
  const cols = original[0].length;
  const steps: RrefStep[] = [];
  const pivots: Pivot[] = [];
  let m = original;

  const apply = (operation: RowOperation, changedRows: number[]) => {
    m = applyOperation(m, operation);
    steps.push({
      operation,
      text: describeOperation(operation),
      matrix: m,
      changedRows,
      pivot: pivots[pivots.length - 1],
      pivots: [...pivots],
    });
  };

  for (let col = 0; col < cols && pivots.length < rows; col++) {
    const row = pivots.length;
    const found = m.findIndex((r, i) => i >= row && !isZero(r[col]));
    if (found < 0) continue;
    pivots.push({ row, col });
    if (found !== row) apply({ type: 'swap', a: row, b: found }, [row, found]);
    if (!isOne(m[row][col])) {
      apply({ type: 'scale', row, factor: div(ONE, m[row][col]) }, [row]);
      yield;
    }
    for (let i = 0; i < rows; i++) {
      if (i !== row && !isZero(m[i][col])) {
        apply({ type: 'eliminate', row: i, source: row, factor: m[i][col] }, [i]);
        yield;
      }
    }
  }

  const pivotCols = pivots.map((p) => p.col);
  const freeColumns = Array.from({ length: cols }, (_, j) => j).filter((j) => !pivotCols.includes(j));
  const nullSpaceBasis = freeColumns.map((free) => {
    const v: Fraction[] = Array.from({ length: cols }, (_, j) => (j === free ? ONE : ZERO));
    for (const p of pivots) v[p.col] = neg(m[p.row][free]);
    return v;
  });

  return {
    steps,
    rref: m,
    pivots,
    rank: pivots.length,
    nullity: freeColumns.length,
    freeColumns,
    columnSpaceBasis: pivotCols.map((j) => column(original, j)),
    nullSpaceBasis,
  };
}

/** Complete reduction in one go. */
export function rref(original: Matrix): RrefResult {
  const work = reduceStepwise(original);
  for (;;) {
    const { done, value } = work.next();
    if (done) return value;
  }
}

/** Inverse of a square matrix, or null when it is singular: reduces [A | I] to [I | A⁻¹]. */
export function inverse(m: Matrix): Matrix | null {
  const n = m.length;
  if (rank(m) < n) return null;
  const id = identity(n);
  return rref(m.map((row, i) => [...row, ...id[i]])).rref.map((row) => row.slice(n));
}

export const rank = (m: Matrix): number => rref(m).rank;
