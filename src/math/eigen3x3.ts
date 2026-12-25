import type { ComplexPair, Eigen, Eigenspace } from './eigen';
import { rationalSpace } from './eigen2x2';
import { type Fraction, add, div, eq, exactSqrt, frac, gcd, mul, neg, sign, sub, toNumber } from './fraction';
import { type Matrix, determinant } from './matrix';

/** Monic cubic λ³ + b λ² + c λ + d with integer coefficients. */
type Cubic = [b: bigint, c: bigint, d: bigint];

const evaluate = ([b, c, d]: Cubic, x: bigint) => ((x + b) * x + c) * x + d;
const signOf = (x: bigint) => (x > 0n ? 1 : x < 0n ? -1 : 0);
const absInt = (x: bigint) => (x < 0n ? -x : x);
const floorDiv = (a: bigint, b: bigint) => (a % b !== 0n && a < 0n !== b < 0n ? a / b - 1n : a / b);

function floorSqrt(a: bigint): bigint {
  if (a < 2n) return a;
  let x = 1n << BigInt(Math.ceil(a.toString(2).length / 2));
  for (;;) {
    const y = (x + a / x) >> 1n;
    if (y >= x) return x;
    x = y;
  }
}

/**
 * Integers where the cubic vanishes, or just below a point where it changes sign.
 * Everything is exact: between its critical points the cubic is monotonic, so bisection is enough.
 */
function locateRoots(p: Cubic): bigint[] {
  const [b, c, d] = p;
  const bound = 1n + [b, c, d].map(absInt).reduce((m, x) => (x > m ? x : m));
  const q = b * b - 3n * c;
  const cuts = [-bound];
  if (q > 0n) {
    const root = floorSqrt(q);
    // Two integers around each critical point (-b ± √q)/3.
    for (const x of [floorDiv(-b - root - 1n, 3n), floorDiv(-b + root, 3n)]) cuts.push(x, x + 1n);
  }
  cuts.push(bound);

  const found = new Set<bigint>();
  for (let i = 0; i + 1 < cuts.length; i++) {
    let lo = cuts[i];
    let hi = cuts[i + 1];
    const s = signOf(evaluate(p, lo));
    const e = signOf(evaluate(p, hi));
    if (s === 0) found.add(lo);
    if (e === 0) found.add(hi);
    if (s * e >= 0) continue;
    while (hi - lo > 1n) {
      const mid = (lo + hi) >> 1n;
      const m = signOf(evaluate(p, mid));
      if (m === 0) {
        lo = mid;
        break;
      }
      if (m === s) lo = mid;
      else hi = mid;
    }
    found.add(lo);
  }
  return [...found];
}

/** Unit vector spanning the null space of A - λI for a simple approximate eigenvalue. */
function approximateVector(m: number[][], value: number): number[] {
  const [r0, r1, r2] = m.map((row, i) => row.map((x, j) => (i === j ? x - value : x)));
  const cross = (u: number[], v: number[]) => [
    u[1] * v[2] - u[2] * v[1],
    u[2] * v[0] - u[0] * v[2],
    u[0] * v[1] - u[1] * v[0],
  ];
  const best = [cross(r0, r1), cross(r0, r2), cross(r1, r2)].reduce((a, b) =>
    Math.hypot(...b) > Math.hypot(...a) ? b : a,
  );
  const norm = Math.hypot(...best) || 1;
  return best.map((x) => x / norm);
}

/** Eigenvalues and eigenspaces of a 3×3 matrix. */
export function eigen3x3(m: Matrix): Eigen {
  const numeric = m.map((row) => row.map(toNumber));
  const trace = add(add(m[0][0], m[1][1]), m[2][2]);
  const minor = (i: number, j: number) => sub(mul(m[i][i], m[j][j]), mul(m[i][j], m[j][i]));
  const second = add(add(minor(0, 1), minor(0, 2)), minor(1, 2));
  const det = determinant(m);

  /** Characteristic polynomial of k·A, whose roots are k times those of A. */
  const scaled = (k: bigint): Cubic => {
    const integer = (x: Fraction, power: bigint) => (x.n * power) / x.d;
    return [integer(neg(trace), k), integer(second, k * k), integer(neg(det), k * k * k)];
  };
  // With this scale the matrix has integer entries, so every rational eigenvalue is an integer.
  const scale = m.flat().reduce((l, x) => (l / gcd(l, x.d)) * x.d, 1n);
  const cubic = scaled(scale);
  const integerRoot = locateRoots(cubic).find((x) => evaluate(cubic, x) === 0n);

  const irrationalSpace = (value: number): Eigenspace => ({
    exact: null,
    value,
    algebraicMultiplicity: 1,
    basis: [approximateVector(numeric, value)],
    exactBasis: null,
  });

  const spaces: Eigenspace[] = [];
  let complex: ComplexPair | null = null;

  if (integerRoot !== undefined) {
    // Factor out λ - r. The other eigenvalues are half ± √q.
    const r = frac(integerRoot, scale);
    const half = div(sub(trace, r), frac(2));
    const product = sub(second, mul(r, sub(trace, r)));
    const q = sub(mul(half, half), product);
    const root = exactSqrt(q);
    const rational = [r];
    if (sign(q) < 0) {
      const minusQ = neg(q);
      complex = { re: toNumber(half), im: Math.sqrt(toNumber(minusQ)), reExact: half, imExact: exactSqrt(minusQ) };
    } else if (root) {
      rational.push(add(half, root), sub(half, root));
    } else {
      const s = Math.sqrt(toNumber(q));
      spaces.push(irrationalSpace(toNumber(half) + s), irrationalSpace(toNumber(half) - s));
    }
    rational.forEach((value, i) => {
      if (rational.findIndex((x) => eq(x, value)) !== i) return;
      spaces.push(rationalSpace(m, value, rational.filter((x) => eq(x, value)).length));
    });
  } else {
    // No rational eigenvalue: the three roots are distinct. Locate them to 15 decimals.
    const precision = scale * 10n ** 15n;
    const values = locateRoots(scaled(precision)).map((x) => toNumber(frac(x, precision)));
    spaces.push(...values.map(irrationalSpace));
    if (values.length === 1) {
      const re = (toNumber(trace) - values[0]) / 2;
      const product = toNumber(second) - values[0] * 2 * re;
      complex = { re, im: Math.sqrt(Math.max(0, product - re * re)), reExact: null, imExact: null };
    }
  }

  spaces.sort((a, b) => b.value - a.value);
  return { spaces, complex };
}

