import { memo } from 'react';
import { MatrixInput } from '../../components/MatrixInput';
import { ColumnVector, MatrixView } from '../../components/MatrixView';
import { ZERO, toFractionString } from '../../math/fraction';
import type { Matrix, Vector } from '../../math/matrix';
import type { RrefResult } from '../../math/rref';
import { MAX_COLS, MAX_ROWS } from '../../state/urlHash';
import { densityClass, joinList, subscript } from './describe';
import { StepViewer } from './StepViewer';
import { useReduction } from './useReduction';

const resize = (m: Matrix, rows: number, cols: number): Matrix =>
  Array.from({ length: rows }, (_, i) => Array.from({ length: cols }, (_, j) => m[i]?.[j] ?? ZERO));

function SizeSelect({ label, value, max, onChange }: { label: string; value: number; max: number; onChange: (n: number) => void }) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {Array.from({ length: max }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
      </select>
    </label>
  );
}

function Basis({ vectors, className }: { vectors: Vector[]; className: string }) {
  if (vectors.length === 0) return <>Empty basis: this space is {'{0}'}</>;
  return (
    <div className="basis">
      {vectors.map((v, i) => <ColumnVector key={i} vector={v} className={`${className} ${densityClass(v.length, 1)}`} keyboardScroll />)}
    </div>
  );
}

const Results = memo(function Results({ reduction }: { reduction: RrefResult }) {
  const { rank, nullity, pivots, freeColumns } = reduction;
  const rows = reduction.rref.length;
  const cols = reduction.rref[0].length;
  const density = densityClass(rows, cols);
  return (
    <section aria-labelledby="result-title">
      <h2 id="result-title">Result</h2>
      <dl className="results">
        <dt>RREF</dt>
        <dd>
          <MatrixView
            matrix={reduction.rref} pivots={pivots} label="Reduced row echelon form of A"
            rowLabels={density !== ''} keyboardScroll className={density}
          />
        </dd>
        <dt>Rank</dt>
        <dd>{rank}</dd>
        <dt>Pivot columns</dt>
        <dd>{joinList(pivots.map((p) => String(p.col + 1))) || 'None'}</dd>
        <dt>Free variables</dt>
        <dd>{joinList(freeColumns.map((j) => `x${subscript(j + 1)}`)) || 'None'}</dd>
        <dt className="c-col">Basis of the column space</dt>
        <dd>
          <Basis vectors={reduction.columnSpaceBasis} className="c-col" />
          {rank > 0 && <p className="muted">The pivot columns of the original matrix A, not of its RREF.</p>}
        </dd>
        <dt className="c-null">Basis of the null space</dt>
        <dd>
          <Basis vectors={reduction.nullSpaceBasis} className="c-null" />
          {nullity > 0 && <p className="muted">One vector per free variable: set it to 1 and the other free variables to 0.</p>}
        </dd>
        <dt>Rank-nullity theorem</dt>
        <dd>
          rank + nullity = {rank} + {nullity} = {rank + nullity}, and A has {cols} column{cols > 1 ? 's' : ''}{' '}
          {rank + nullity === cols ? '✓' : '✗'}
        </dd>
      </dl>
    </section>
  );
});

interface Props {
  matrix: Matrix;
  onMatrixChange: (m: Matrix) => void;
}

export function RowReductionMode({ matrix, onMatrixChange }: Props) {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const density = densityClass(rows, cols);
  const { matrix: reduced, reduction } = useReduction(matrix);
  return (
    <div className="reduction">
      <div className="work">
        <section aria-labelledby="reduction-matrix-title">
          <h2 id="reduction-matrix-title">Matrix A</h2>
          <div className="sizes">
            <SizeSelect label="Rows" value={rows} max={MAX_ROWS} onChange={(n) => onMatrixChange(resize(matrix, n, cols))} />
            <SizeSelect label="Columns" value={cols} max={MAX_COLS} onChange={(n) => onMatrixChange(resize(matrix, rows, n))} />
          </div>
          <MatrixInput
            matrix={matrix} onChange={onMatrixChange} format={toFractionString}
            errorHint="The steps below still use the last valid matrix."
            scrollable rowLabels={density !== ''} className={density}
          />
        </section>
        {/* The key restarts the steps whenever the matrix changes. */}
        <StepViewer
          key={reduced.map((r) => r.map(toFractionString).join()).join(';')}
          matrix={reduced} reduction={reduction}
        />
      </div>
      <Results reduction={reduction} />
    </div>
  );
}
