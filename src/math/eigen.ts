import type { Fraction } from './fraction';
import type { Vector } from './matrix';

/** A real eigenvalue with its eigenspace. */
export interface Eigenspace {
  /** Exact eigenvalue, or null when it is irrational. */
  exact: Fraction | null;
  value: number;
  algebraicMultiplicity: number;
  /** Basis of the eigenspace, in floating point. Its length is the geometric multiplicity. */
  basis: number[][];
  /** Exact basis with coprime integer entries, when the eigenvalue is rational. */
  exactBasis: Vector[] | null;
}

/** Conjugate pair re ± im·i, with im > 0. */
export interface ComplexPair {
  re: number;
  im: number;
  /** Exact parts, or null when irrational. */
  reExact: Fraction | null;
  imExact: Fraction | null;
}

export interface Eigen {
  /** Real eigenvalues, largest first. */
  spaces: Eigenspace[];
  complex: ComplexPair | null;
}
