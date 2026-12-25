import { describe, expect, it } from 'vitest';
import { fromNumbers } from '../../math/matrix';
import { rref } from '../../math/rref';
import { explainStep, joinList, subscript } from './describe';

describe('row reduction texts', () => {
  it('explains each kind of operation', () => {
    const { steps } = rref(fromNumbers([[0, 2], [1, 3]]));
    expect(steps.map((s) => s.text)).toEqual(['R1 ↔ R2', 'R2 ← (1/2)·R2', 'R1 ← R1 - 3·R2']);
    expect(steps.map(explainStep)).toEqual([
      'Swap rows to bring a nonzero entry into the pivot position of column 1.',
      'Scale row 2 so that the pivot of column 2 equals 1.',
      'Use the pivot in row 2 to create a zero in row 1, column 2.',
    ]);
  });
  it('joins lists', () => {
    expect([[], ['1'], ['1', '3'], ['1', '3', '4']].map(joinList)).toEqual(['', '1', '1 and 3', '1, 3 and 4']);
    expect(subscript(12)).toBe('₁₂');
  });
});
