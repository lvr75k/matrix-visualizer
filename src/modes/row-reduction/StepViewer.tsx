import { memo, useState } from 'react';
import { MatrixView } from '../../components/MatrixView';
import type { Matrix } from '../../math/matrix';
import type { RrefResult } from '../../math/rref';
import { densityClass, explainStep } from './describe';

/** Walks through the reduction one operation at a time, or straight to a chosen step. */
export const StepViewer = memo(function StepViewer({ matrix, reduction }: { matrix: Matrix; reduction: RrefResult }) {
  const [index, setIndex] = useState(0);
  const { steps } = reduction;
  const step = index > 0 ? steps[index - 1] : null;
  const last = index === steps.length;

  let title = step ? step.text : 'Original matrix A';
  let text = step ? explainStep(step) : 'Press Next to apply the first row operation.';
  if (steps.length === 0) {
    title = 'Nothing to do';
    text = 'A is already in reduced row echelon form.';
  }

  /** Unavailable buttons stay focusable, so that the keyboard focus is not lost at either end. */
  const button = (label: string, target: number, available: boolean, className?: string) => (
    <button type="button" className={className} aria-disabled={!available} onClick={() => available && setIndex(target)}>
      {label}
    </button>
  );

  return (
    <section className="steps" aria-labelledby="steps-title">
      <h2 id="steps-title">Step {index} of {steps.length}</h2>
      {/* Above everything whose height depends on the step, so the controls never move. */}
      <div className="step-controls">
        <div className="step-buttons" role="group" aria-label="Steps">
          {button('First', 0, index > 0)}
          {button('Previous', index - 1, index > 0)}
          {button('Next', index + 1, !last, 'primary')}
          {button('Last', steps.length, !last)}
        </div>
        <input
          type="range" min={0} max={steps.length} step={1} value={index} disabled={steps.length === 0}
          aria-label="Go to step" aria-valuetext={`Step ${index} of ${steps.length}: ${title}`}
          onChange={(e) => setIndex(Number(e.target.value))}
        />
      </div>
      <div className="operation" aria-live="polite">
        <p className="operation-text">{title}</p>
        <p>
          {text}
          {last && steps.length > 0 && <strong> The matrix is now in reduced row echelon form (RREF).</strong>}
        </p>
      </div>
      <MatrixView
        matrix={step ? step.matrix : matrix}
        label={step ? `Matrix after step ${index}` : 'Original matrix'}
        pivots={last ? reduction.pivots : (step?.pivots ?? [])}
        changedRows={step?.changedRows}
        rowLabels
        keyboardScroll
        className={`large ${densityClass(matrix.length, matrix[0].length)}`}
      />
      <p className="legend muted">
        <span><i className="key-changed" aria-hidden="true" /> changed row</span>
        <span><i className="key-pivot" aria-hidden="true" /> pivot</span>
      </p>
    </section>
  );
});
