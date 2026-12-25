import { describe, expect, it } from 'vitest';
import { frac, toNumber } from '../../math/fraction';
import { determinant, fromColumns, vector } from '../../math/matrix';
import { rank } from '../../math/rref';
import { KINDS, type Kind, type Question, combination, createQuestion } from './questions';

function seeded(seed: number) {
  return () => (seed = (seed * 48271) % 2147483647) / 2147483647;
}
const random = seeded(2024);
const questions: Question[] = [];
let previous: Kind | undefined;
for (let i = 0; i < 3000; i++) {
  const q = createQuestion(random, previous);
  expect(q.kind).not.toBe(previous);
  previous = q.kind;
  questions.push(q);
}
const ofKind = (kind: Kind) => questions.filter((q) => q.kind === kind);

/** Independent check of the answer, from ranks of the displayed data only. */
function expected(q: Question): number | boolean {
  const values = q.vectors.map((v) => v.value);
  switch (q.kind) {
    case 'rank': return rank(q.matrix!);
    case 'nullity': return q.matrix![0].length - rank(q.matrix!);
    case 'determinant': return toNumber(determinant(q.matrix!));
    case 'span': return rank(fromColumns(values)) === rank(fromColumns(values.slice(0, -1)));
    case 'independence': return rank(fromColumns(values)) === values.length;
  }
}

describe('practice questions', () => {
  it('have correct answers and small integers', () => {
    for (const q of questions) {
      expect(q.answer).toBe(expected(q));
      expect(q.explanation.length).toBeGreaterThan(1);
      for (const x of q.visualize.flat()) {
        expect(x.d).toBe(1n);
        expect(Math.abs(toNumber(x))).toBeLessThanOrEqual(18);
      }
      expect(q.visualize.length).toBeLessThanOrEqual(4);
      expect(q.visualize[0].length).toBeLessThanOrEqual(5);
    }
  });
  it('cover every kind with varied answers', () => {
    for (const kind of KINDS) expect(ofKind(kind).length).toBeGreaterThan(300);
    for (const kind of ['span', 'independence'] as const) {
      const yes = ofKind(kind).filter((q) => q.answer === true).length / ofKind(kind).length;
      expect(yes).toBeGreaterThan(0.3);
      expect(yes).toBeLessThan(0.7);
    }
    expect(new Set(ofKind('rank').map((q) => q.answer))).toEqual(new Set([1, 2, 3]));
  });
  it('write correct linear combinations', () => {
    const names = ['v₁', 'v₂', 'v₃'];
    expect(combination(vector(2, -1, 0), names)).toBe('2·v₁ - v₂');
    expect(combination([frac(-1), frac(1, 2), frac(3)], names)).toBe('-v₁ + (1/2)·v₂ + 3·v₃');
    expect(combination(vector(0, 0, 0), names)).toBe('0');
  });
  it('state the determinant expansion with the right total', () => {
    for (const q of ofKind('determinant')) {
      const [, expression, total] = /det\(A\) = (.+) = (-?\d+)\.$/.exec(q.explanation[1])!;
      const value = expression.split(/ (?=[+-] )/).reduce((sum, term) => {
        const s = term.startsWith('- ') ? -1 : 1;
        const [a, b] = term.replace(/^[+-] /, '').replace(/[()]/g, '').split('·').map(Number);
        return sum + s * a * b;
      }, 0);
      expect(value).toBeCloseTo(Number(total));
    }
  });
});
