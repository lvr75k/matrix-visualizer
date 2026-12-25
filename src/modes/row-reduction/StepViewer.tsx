import { useState } from 'react';
import { MatrixView } from '../../components/MatrixView';
import type { Matrix } from '../../math/matrix';
import type { RrefResult } from '../../math/rref';
import { explainStep } from './describe';

/** Walks through the reduction one operation at a time. */
export function StepViewer({ matrix, reduction }: { matrix: Matrix; reduction: RrefResult }) {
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

  return (
    <section className="steps" aria-labelledby="steps-title">
      <h2 id="steps-title">Step {index} of {steps.length}</h2>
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
        className="large"
      />
      <p className="legend muted">
        <span><i className="key-changed" aria-hidden="true" /> changed row</span>
        <span><i className="key-pivot" aria-hidden="true" /> pivot</span>
      </p>
      <div className="step-buttons">
        <button type="button" disabled={index === 0} onClick={() => setIndex(index - 1)}>Previous</button>
        <button type="button" className="primary" disabled={last} onClick={() => setIndex(index + 1)}>Next</button>
      </div>
    </section>
  );
}
