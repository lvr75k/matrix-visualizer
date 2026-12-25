import type { Eigen, Eigenspace } from '../../math/eigen';
import { formatNumber, isZero, toDisplayString } from '../../math/fraction';
import { type Matrix, determinant } from '../../math/matrix';
import { type RrefResult, inverse as inverseOf } from '../../math/rref';
import { describeSpan } from '../../components/format';

const equals = (text: string) => (text.startsWith('≈') ? text : `= ${text}`);

export function describeEigenspace(s: Eigenspace): string {
  const [v] = s.basis;
  if (s.exactBasis) return describeSpan(s.exactBasis, v.length);
  // The first component of an irrational 2D eigenvector is never 0. In 3D, divide by the largest one.
  const pivot = v.length === 2 ? v[0] : v.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a));
  return `span{(${v.map((x) => formatNumber(x / pivot)).join(', ')})} (≈)`;
}

function complexText({ re, im, reExact, imExact }: NonNullable<Eigen['complex']>): string {
  const real = reExact ? (isZero(reExact) ? '' : toDisplayString(reExact)) : `≈ ${formatNumber(re)}`;
  const size = imExact ? toDisplayString(imExact) : `≈ ${formatNumber(im)}`;
  const imaginary = size === '1' ? 'i' : size.startsWith('≈') ? `(${size})i` : `${size}i`;
  return `${real} ± ${imaginary}`.trim();
}

const MULTIPLICITY = ['', '', 'double', 'triple'];

function Eigenvalues({ eigen: { spaces, complex } }: { eigen: Eigen }) {
  return (
    <ul>
      {spaces.length === 0 && <li>No real eigenvalue</li>}
      {spaces.map((s) => (
        <li key={s.value}>
          λ {equals(s.exact ? toDisplayString(s.exact) : `≈ ${formatNumber(s.value)}`)}
          {s.algebraicMultiplicity > 1 &&
            ` (${MULTIPLICITY[s.algebraicMultiplicity]}, eigenspace of dimension ${s.basis.length})`}
        </li>
      ))}
      {complex && <li>Complex pair: {complexText(complex)}</li>}
    </ul>
  );
}

export function InfoPanel({ matrix, reduction, eigen }: { matrix: Matrix; reduction: RrefResult; eigen: Eigen }) {
  const inverse = inverseOf(matrix);
  return (
    <section aria-labelledby="properties-title">
      <h2 id="properties-title">Properties</h2>
      <dl className="properties">
        <dt>Determinant</dt>
        <dd>{toDisplayString(determinant(matrix))}</dd>
        <dt>Rank</dt>
        <dd>{reduction.rank}</dd>
        <dt>Nullity</dt>
        <dd>{reduction.nullity}</dd>
        <dt>Invertibility</dt>
        <dd>{inverse ? 'Invertible' : 'Not invertible'}</dd>
        <dt>Eigenvalues</dt>
        <dd><Eigenvalues eigen={eigen} /></dd>
        <dt>Inverse</dt>
        <dd>
          {inverse ? (
            <span className="brackets static" style={{ gridTemplateColumns: `repeat(${matrix.length}, auto)` }}>
              {inverse.flatMap((row, i) => row.map((x, j) => <span key={`${i}${j}`}>{toDisplayString(x)}</span>))}
            </span>
          ) : (
            'None, because the determinant is 0'
          )}
        </dd>
      </dl>
    </section>
  );
}
