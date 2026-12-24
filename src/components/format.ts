import { type Fraction, toDisplayString } from '../math/fraction';
import type { Vector } from '../math/matrix';

export const formatVector = (v: Vector, format: (x: Fraction) => string = (x) => toDisplayString(x)) =>
  `(${v.map(format).join(', ')})`;

/** Describes a subspace of R^dimension from a basis. */
export function describeSpan(basis: Vector[], dimension: number, format?: (x: Fraction) => string): string {
  if (basis.length === 0) return '{0}, only the zero vector';
  if (basis.length === dimension) return `all of R${'⁰¹²³⁴⁵'[dimension]}`;
  return `span{${basis.map((v) => formatVector(v, format)).join(', ')}}`;
}
