import { useState } from 'react';
import { type Question, createQuestion } from './questions';

export interface Practice {
  question: Question;
  /** Null until the current question is answered. */
  given: number | boolean | null;
  score: { correct: number; total: number };
  answer: (value: number | boolean) => void;
  next: () => void;
}

/** Practice session. Kept above the modes so that "Visualize" does not lose the question or the score. */
export function usePractice(): Practice {
  const [state, setState] = useState(() => ({
    question: createQuestion(),
    given: null as number | boolean | null,
    score: { correct: 0, total: 0 },
  }));
  return {
    ...state,
    answer: (value) =>
      setState((s) =>
        s.given !== null
          ? s
          : {
              ...s,
              given: value,
              score: {
                correct: s.score.correct + (value === s.question.answer ? 1 : 0),
                total: s.score.total + 1,
              },
            },
      ),
    next: () => setState((s) => ({ ...s, question: createQuestion(Math.random, s.question.kind), given: null })),
  };
}
