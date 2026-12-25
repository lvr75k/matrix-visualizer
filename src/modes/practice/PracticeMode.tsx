import { type FormEvent, useEffect, useRef, useState } from 'react';
import { ColumnVector, MatrixView } from '../../components/MatrixView';
import { parseFraction, toNumber } from '../../math/fraction';
import type { Matrix } from '../../math/matrix';
import type { Practice } from './usePractice';

function NumberAnswer({ onAnswer }: { onAnswer: (value: number) => void }) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = parseFraction(text);
    if (parsed.ok) onAnswer(toNumber(parsed.value));
    else setError(`Not counted: ${parsed.error}`);
  };
  return (
    <form onSubmit={submit}>
      <label className="answer">
        Your answer
        <input
          type="text" autoComplete="off" value={text} aria-invalid={error !== ''} aria-describedby="answer-error"
          onChange={(e) => {
            setText(e.target.value);
            setError('');
          }}
        />
      </label>
      <button type="submit" className="primary">Check</button>
      <p id="answer-error" className="error" aria-live="polite">{error}</p>
    </form>
  );
}

const show = (value: number | boolean) => (value === true ? 'Yes' : value === false ? 'No' : String(value));

export function PracticeMode({ practice, onVisualize }: { practice: Practice; onVisualize: (m: Matrix) => void }) {
  const { question, given, score, answer, next } = practice;
  const correct = given === question.answer;
  const prompt = useRef<HTMLHeadingElement>(null);
  const result = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  // The focused control disappears after each answer: move the focus to what replaces it.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    (given === null ? prompt : result).current?.focus();
  }, [given, question]);

  return (
    <div className="practice">
      <p className="score" aria-live="polite">Score: {score.correct} / {score.total}</p>
      <section className="question" aria-labelledby="question-title">
        <h2 id="question-title" ref={prompt} tabIndex={-1}>{question.prompt}</h2>
        <div className="data">
          {question.matrix && (
            <div className="named"><span>A =</span><MatrixView matrix={question.matrix} label="Matrix A" className="medium" /></div>
          )}
          {question.vectors.map(({ name, value }) => (
            <div className="named" key={name}><span>{name} =</span><ColumnVector vector={value} className="medium" /></div>
          ))}
        </div>
        {given === null &&
          (typeof question.answer === 'number' ? (
            <NumberAnswer onAnswer={answer} />
          ) : (
            <div className="yes-no">
              <button type="button" onClick={() => answer(true)}>Yes</button>
              <button type="button" onClick={() => answer(false)}>No</button>
            </div>
          ))}
      </section>

      {given !== null && (
        <section className={`correction ${correct ? 'right' : 'wrong'}`} aria-labelledby="correction-title">
          <h2 id="correction-title" ref={result} tabIndex={-1}>
            {correct ? '✓ Correct' : '✗ Incorrect'}: the answer is {show(question.answer)}
          </h2>
          {!correct && <p>You answered {show(given)}.</p>}
          {question.explanation.map((text) => <p key={text}>{text}</p>)}
          {question.reduced && (
            <div className="reduced">
              <p className="muted">{question.reduced.label}, with pivots boxed</p>
              <MatrixView matrix={question.reduced.matrix} pivots={question.reduced.pivots} label={question.reduced.label} />
            </div>
          )}
          <div className="correction-buttons">
            <button type="button" className="primary" onClick={next}>Next question</button>
            <button type="button" onClick={() => onVisualize(question.visualize)}>Visualize</button>
          </div>
        </section>
      )}
    </div>
  );
}
