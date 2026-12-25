import { useEffect, useState } from 'react';
import type { Matrix } from '../../math/matrix';
import { type RrefResult, reduceStepwise, rref } from '../../math/rref';

/** Longest time, in milliseconds, spent computing without letting the browser handle input. */
const SLICE = 12;

/**
 * Reduces the matrix without blocking typing: the fields update first, and a long exact reduction is cut into slices.
 * Until it is finished, the previous matrix and its reduction are returned together.
 */
export function useReduction(matrix: Matrix): { matrix: Matrix; reduction: RrefResult } {
  const [current, setCurrent] = useState(() => ({ matrix, reduction: rref(matrix) }));

  useEffect(() => {
    if (current.matrix === matrix) return;
    const work = reduceStepwise(matrix);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const run = () => {
      const end = performance.now() + SLICE;
      do {
        const { done, value } = work.next();
        if (done) {
          setCurrent({ matrix, reduction: value });
          return;
        }
      } while (performance.now() < end);
      timer = setTimeout(run);
    };
    run();
    return () => clearTimeout(timer);
    // Only a new matrix starts a reduction.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matrix]);

  return current;
}
