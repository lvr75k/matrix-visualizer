import type { RrefStep } from '../../math/rref';

/** Why the operation is done, in one sentence. */
export function explainStep({ operation, pivot }: RrefStep): string {
  const col = pivot.col + 1;
  switch (operation.type) {
    case 'swap':
      return `Swap rows to bring a nonzero entry into the pivot position of column ${col}.`;
    case 'scale':
      return `Scale row ${operation.row + 1} so that the pivot of column ${col} equals 1.`;
    case 'eliminate':
      return `Use the pivot in row ${operation.source + 1} to create a zero in row ${operation.row + 1}, column ${col}.`;
  }
}

/** CSS class making the cells smaller as a matrix grows. Matrices up to 5×5 keep the normal size. */
export function densityClass(rows: number, cols: number): string {
  const size = Math.max(rows, cols);
  return size <= 5 ? '' : size <= 7 ? 'dense' : 'dense extra';
}

/** "1", "1 and 3", "1, 3 and 4". */
export const joinList = (items: string[]): string =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;

const SUBSCRIPTS = '₀₁₂₃₄₅₆₇₈₉';
export const subscript = (n: number): string => [...String(n)].map((d) => SUBSCRIPTS[Number(d)]).join('');
