import { type Fraction, toFractionString } from '../math/fraction';
import type { Matrix, Vector } from '../math/matrix';
import type { Pivot } from '../math/rref';

interface Props {
  matrix: Matrix;
  label: string;
  format?: (x: Fraction) => string;
  pivots?: Pivot[];
  changedRows?: number[];
  /** Shows R1, R2… before the rows. */
  rowLabels?: boolean;
  className?: string;
}

/** Read-only matrix. Pivots are boxed and changed rows are tinted. */
export function MatrixView({
  matrix, label, format = toFractionString, pivots = [], changedRows = [], rowLabels = false, className = '',
}: Props) {
  return (
    <div className={`matrix-view ${className}`} tabIndex={rowLabels ? 0 : undefined} role="group" aria-label={label}>
      {rowLabels && (
        <div className="row-labels" aria-hidden="true">
          {matrix.map((_, i) => (
            <span key={i} className={changedRows.includes(i) ? 'changed' : undefined}>R{i + 1}</span>
          ))}
        </div>
      )}
      <table className="brackets-table">
        <tbody>
          {matrix.map((row, i) => (
            <tr key={i} className={changedRows.includes(i) ? 'changed' : undefined}>
              {row.map((x, j) => {
                const isPivot = pivots.some((p) => p.row === i && p.col === j);
                return (
                  <td key={j}>
                    <span className={isPivot ? 'pivot' : undefined}>
                      {format(x)}
                      {isPivot && <span className="visually-hidden"> (pivot)</span>}
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const ColumnVector = ({ vector, className }: { vector: Vector; className?: string }) => (
  <MatrixView
    matrix={vector.map((x) => [x])}
    label={`Vector (${vector.map(toFractionString).join(', ')})`}
    className={className}
  />
);
