import { useEffect, useId, useState } from 'react';
import { type Fraction, parseFraction } from '../math/fraction';
import { type Matrix, matEq } from '../math/matrix';
import { RowLabels } from './MatrixView';

interface Props {
  matrix: Matrix;
  onChange: (matrix: Matrix) => void;
  format: (x: Fraction) => string;
  /** CSS class for each column, used to colour the entries. */
  columnClass?: (col: number) => string;
  /** Accessible name of the group of fields. */
  label?: string;
  /** Shown after an error, to say what is still displayed. */
  errorHint: string;
  /** Lets the matrix scroll sideways, with columns wide enough for long entries. */
  scrollable?: boolean;
  /** Shows R1, R2… before the rows. Needs `scrollable`. */
  rowLabels?: boolean;
  /** Added to the scrolling container. Needs `scrollable`. */
  className?: string;
}

/** Longest entry that fits in a column of the normal width. */
const SHORT_ENTRY = 5;

/** Column widths set by the size of the matrix, or by the content when an entry is long. */
const scrollableColumns = (texts: string[][]) =>
  texts[0]
    .map((_, j) => {
      const longest = Math.max(...texts.map((row) => row[j].length));
      return longest <= SHORT_ENTRY
        ? 'minmax(var(--cell-min), var(--cell-max))'
        : `minmax(calc(${longest}ch + 1rem), max(var(--cell-max), calc(${longest}ch + 1rem)))`;
    })
    .join(' ');

/** Editable matrix. Only complete valid matrices are reported, so the parent keeps the last valid one. */
export function MatrixInput({
  matrix, onChange, format, columnClass, label = 'Entries of matrix A', errorHint,
  scrollable = false, rowLabels = false, className = '',
}: Props) {
  const errorId = useId();
  const toTexts = (m: Matrix) => m.map((row) => row.map(format));
  const [texts, setTexts] = useState(() => toTexts(matrix));

  const parse = (current: string[][]) =>
    current.map((row, i) =>
      row.map((text, j) => {
        const known = matrix[i]?.[j];
        // An untouched entry keeps its exact value, however long it is.
        return known && text === format(known)
          ? { ok: true as const, value: known }
          : parseFraction(text);
      }),
    );
  const valid = (cells: ReturnType<typeof parse>): Matrix | null => {
    const m = cells.map((row) => row.flatMap((r) => (r.ok ? [r.value] : [])));
    return m.every((row, i) => row.length === cells[i].length) ? m : null;
  };

  // Follow changes made elsewhere (dragging, presets, links) without rewriting what is being typed.
  useEffect(() => {
    const own = valid(parse(texts));
    if (!own || !matEq(own, matrix)) setTexts(toTexts(matrix));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matrix]);

  const cells = parse(texts);
  const errors = cells.flatMap((row, i) =>
    row.flatMap((r, j) => (r.ok ? [] : [`Row ${i + 1}, column ${j + 1}: ${r.error}`])),
  );

  const edit = (i: number, j: number, text: string) => {
    const next = texts.map((row, k) => (k === i ? row.map((t, l) => (l === j ? text : t)) : row));
    setTexts(next);
    const m = valid(parse(next));
    if (m && !matEq(m, matrix)) onChange(m);
  };

  const grid = (
    <div
      className="brackets"
      role="group"
      aria-label={label}
      style={{
        gridTemplateColumns: scrollable ? scrollableColumns(texts) : `repeat(${matrix[0].length}, minmax(0, 5rem))`,
      }}
    >
      {texts.map((row, i) =>
        row.map((text, j) => (
          <input
            key={`${i}-${j}`}
            type="text"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            className={columnClass?.(j)}
            value={text}
            aria-label={`Row ${i + 1}, column ${j + 1}`}
            aria-invalid={!cells[i][j].ok}
            aria-describedby={cells[i][j].ok ? undefined : errorId}
            onChange={(e) => edit(i, j, e.target.value)}
            onFocus={(e) => e.target.select()}
          />
        )),
      )}
    </div>
  );

  return (
    <div className="matrix-input">
      {scrollable ? (
        <div className={`matrix-scroll ${className}`}>
          {rowLabels && <RowLabels count={texts.length} />}
          {grid}
        </div>
      ) : (
        grid
      )}
      <div id={errorId} className="error" aria-live="polite">
        {errors.length > 0 && (
          <>
            {errors.slice(0, 2).map((e) => (
              <p key={e}>{e}</p>
            ))}
            {errors.length > 2 && <p>{errors.length - 2} more to fix.</p>}
            <p className="muted">{errorHint}</p>
          </>
        )}
      </div>
    </div>
  );
}
