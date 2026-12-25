import { useLayoutEffect, useRef, useState } from 'react';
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
  /** Makes the matrix focusable when it is wider than its container, to scroll it with the arrow keys. */
  keyboardScroll?: boolean;
  className?: string;
}

/** Column R1, R2… that stays visible while the matrix scrolls sideways. */
export const RowLabels = ({ count, changedRows = [] }: { count: number; changedRows?: number[] }) => (
  <div className="row-labels" aria-hidden="true">
    {Array.from({ length: count }, (_, i) => (
      <span key={i} className={changedRows.includes(i) ? 'changed' : undefined}>R{i + 1}</span>
    ))}
  </div>
);

function useOverflow(enabled: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [overflows, setOverflows] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!enabled || !el) return;
    const measure = () => setOverflows(el.scrollWidth > el.clientWidth);
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    if (el.lastElementChild) observer.observe(el.lastElementChild);
    return () => observer.disconnect();
  }, [enabled]);
  return [ref, overflows] as const;
}

/** Read-only matrix. Pivots are boxed and changed rows are tinted. */
export function MatrixView({
  matrix, label, format = toFractionString, pivots = [], changedRows = [], rowLabels = false, keyboardScroll = false,
  className = '',
}: Props) {
  const [ref, overflows] = useOverflow(keyboardScroll);
  return (
    <div ref={ref} className={`matrix-view ${className}`} tabIndex={overflows ? 0 : undefined} role="group" aria-label={label}>
      {rowLabels && <RowLabels count={matrix.length} changedRows={changedRows} />}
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

export const ColumnVector = ({ vector, className, keyboardScroll }: { vector: Vector; className?: string; keyboardScroll?: boolean }) => (
  <MatrixView
    matrix={vector.map((x) => [x])}
    label={`Vector (${vector.map(toFractionString).join(', ')})`}
    className={className}
    keyboardScroll={keyboardScroll}
  />
);
