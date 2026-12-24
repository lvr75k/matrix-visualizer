import { type Fraction, add, div, exactSqrt, frac, isZero, mul, sign, sub, toNumber } from './fraction';
import { type Matrix, type Vector, determinant, primitive } from './matrix';
import { rref } from './rref';

export interface Eigenspace {
  /** Exact eigenvalue, or null when it is irrational. */
  exact: Fraction | null;
  value: number;
  /** 1 or 2. */
  algebraicMultiplicity: number;
  /** Basis of the eigenspace, in floating point. Its length is the geometric multiplicity. */
  basis: [number, number][];
  /** Exact basis with coprime integer entries, when the eigenvalue is rational. */
  exactBasis: Vector[] | null;
}

export type Eigen =
  | { kind: 'real'; spaces: Eigenspace[] }
  /** Conjugate pair re ± im·i, with im > 0. */
  | { kind: 'complex'; re: Fraction; im: number; imExact: Fraction | null };

function rationalSpace(m: Matrix, value: Fraction, algebraicMultiplicity: number): Eigenspace {
  const [[a, b], [c, d]] = m;
  const { nullSpaceBasis } = rref([
    [sub(a, value), b],
    [c, sub(d, value)],
  ]);
  const exactBasis = nullSpaceBasis.map(primitive);
  return {
    exact: value,
    value: toNumber(value),
    algebraicMultiplicity,
    basis: exactBasis.map((v) => [toNumber(v[0]), toNumber(v[1])]),
    exactBasis,
  };
}

/** Eigenvalues (largest first) and eigenspaces of a 2×2 matrix. */
export function eigen2x2(m: Matrix): Eigen {
  const two = frac(2);
  const trace = add(m[0][0], m[1][1]);
  const half = div(trace, two);
  // λ = trace/2 ± √q, where q = (trace/2)² - det.
  const q = sub(mul(half, half), determinant(m));

  if (sign(q) < 0) {
    const minusQ = sub(frac(0), q);
    return { kind: 'complex', re: half, im: Math.sqrt(toNumber(minusQ)), imExact: exactSqrt(minusQ) };
  }
  if (isZero(q)) return { kind: 'real', spaces: [rationalSpace(m, half, 2)] };

  const root = exactSqrt(q);
  if (root) {
    return {
      kind: 'real',
      spaces: [rationalSpace(m, add(half, root), 1), rationalSpace(m, sub(half, root), 1)],
    };
  }

  // Irrational eigenvalues: b and c are both nonzero, otherwise the diagonal would give them exactly.
  const a = toNumber(m[0][0]);
  const b = toNumber(m[0][1]);
  const h = toNumber(half);
  const r = Math.sqrt(toNumber(q));
  return {
    kind: 'real',
    spaces: [h + r, h - r].map((value, i) => {
      // (b, λ - a), with λ - a computed from (d - a)/2 ± r to limit cancellation.
      const halfGap = (toNumber(m[1][1]) - a) / 2;
      const y = i === 0 ? halfGap + r : halfGap - r;
      const norm = Math.hypot(b, y);
      return {
        exact: null,
        value,
        algebraicMultiplicity: 1,
        basis: [[b / norm, y / norm]],
        exactBasis: null,
      };
    }),
  };
}
