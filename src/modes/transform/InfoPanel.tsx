import type { Eigen, Eigenspace } from '../../math/eigen2x2';
import { formatNumber, isZero, toDisplayString } from '../../math/fraction';
import { type Matrix, determinant, inverse2x2 } from '../../math/matrix';
import type { RrefResult } from '../../math/rref';
import { describeSpan } from '../../components/format';

const equals = (text: string) => (text.startsWith('≈') ? text : `= ${text}`);

export function describeEigenspace(s: Eigenspace): string {
  if (s.exactBasis) return describeSpan(s.exactBasis, 2);
  const [[u, v]] = s.basis;
  return `span{(1, ${formatNumber(v / u)})} (≈)`;
}

function Eigenvalues({ eigen }: { eigen: Eigen }) {
  if (eigen.kind === 'complex') {
    const im = eigen.imExact ? toDisplayString(eigen.imExact) : `≈ ${formatNumber(eigen.im)}`;
    const imaginary = im === '1' ? 'i' : im.startsWith('≈') ? `(${im})i` : `${im}i`;
    const re = isZero(eigen.re) ? '' : `${toDisplayString(eigen.re)} `;
    return <>No real eigenvalue. Complex pair: {re}± {imaginary}</>;
  }
  return (
    <ul>
      {eigen.spaces.map((s) => (
        <li key={s.value}>
          λ {equals(s.exact ? toDisplayString(s.exact) : `≈ ${formatNumber(s.value)}`)}
          {s.algebraicMultiplicity === 2 && ` (double, eigenspace of dimension ${s.basis.length})`}
        </li>
      ))}
    </ul>
  );
}

export function InfoPanel({ matrix, reduction, eigen }: { matrix: Matrix; reduction: RrefResult; eigen: Eigen }) {
  const inverse = inverse2x2(matrix);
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
            <span className="brackets static" style={{ gridTemplateColumns: 'repeat(2, auto)' }}>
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
