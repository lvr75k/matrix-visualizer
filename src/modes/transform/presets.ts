import { type Matrix, fromNumbers } from '../../math/matrix';

/** Presets for 2×2 and 3×3 matrices. The interface shows those of the current size. */
export const PRESETS: { name: string; matrix: Matrix }[] = [
  { name: 'Identity', matrix: fromNumbers([[1, 0], [0, 1]]) },
  { name: 'Rotation 90°', matrix: fromNumbers([[0, -1], [1, 0]]) },
  { name: 'Shear', matrix: fromNumbers([[1, 1], [0, 1]]) },
  { name: 'Projection', matrix: fromNumbers([[1, 0], [0, 0]]) },
  { name: 'Reflection', matrix: fromNumbers([[1, 0], [0, -1]]) },
  { name: 'Scaling', matrix: fromNumbers([[2, 0], [0, 3]]) },
  { name: 'Rank 1', matrix: fromNumbers([[1, 2], [2, 4]]) },
  { name: 'Zero', matrix: fromNumbers([[0, 0], [0, 0]]) },
  { name: 'Identity', matrix: fromNumbers([[1, 0, 0], [0, 1, 0], [0, 0, 1]]) },
  { name: 'Rotation 90°', matrix: fromNumbers([[0, -1, 0], [1, 0, 0], [0, 0, 1]]) },
  { name: 'Shear', matrix: fromNumbers([[1, 0, 1], [0, 1, 0], [0, 0, 1]]) },
  { name: 'Projection', matrix: fromNumbers([[1, 0, 0], [0, 1, 0], [0, 0, 0]]) },
  { name: 'Reflection', matrix: fromNumbers([[1, 0, 0], [0, 1, 0], [0, 0, -1]]) },
  { name: 'Scaling', matrix: fromNumbers([[2, 0, 0], [0, 3, 0], [0, 0, 1]]) },
  { name: 'Rank 2', matrix: fromNumbers([[1, 0, 1], [0, 1, 1], [1, 1, 2]]) },
  { name: 'Rank 1', matrix: fromNumbers([[1, 2, 1], [1, 2, 1], [1, 2, 1]]) },
  { name: 'Zero', matrix: fromNumbers([[0, 0, 0], [0, 0, 0], [0, 0, 0]]) },
];
