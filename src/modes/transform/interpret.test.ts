import { describe, expect, it } from 'vitest';
import { frac } from '../../math/fraction';
import { fromNumbers } from '../../math/matrix';
import { interpret } from './interpret';

describe('interpret', () => {
  it.each<[number[][], RegExp]>([
    [[[0, 0], [0, 0]], /onto the origin: A is not invertible/],
    [[[1, 2], [2, 4]], /^The plane collapses onto a line: A is not invertible\.$/],
    [[[1, 0], [0, 0]], /projected orthogonally/],
    [[[1, 1], [0, 0]], /is projected onto a line/],
    [[[0, 1], [0, 0]], /applying A twice/],
    [[[1, 0], [0, 1]], /Nothing moves/],
    [[[-1, 0], [0, -1]], /half-turn/],
    [[[-2, 0], [0, -2]], /multiplied by -2: lengths are scaled by 2 and directions reversed/],
    [[[0, -1], [1, 0]], /rotates by 90° counterclockwise/],
    [[[0, 1], [-1, 0]], /rotates by 90° clockwise/],
    [[[1, -1], [1, 1]], /rotates by 45° counterclockwise and every length/],
    [[[0, 1], [1, 0]], /reflected across a line/],
    [[[1, 1], [0, 1]], /sheared along a fixed line/],
    [[[2, 0], [0, -3]], /2 horizontally and -3 vertically: areas are multiplied by 6, and orientation is reversed/],
    [[[0, 0, 0], [0, 0, 0], [0, 0, 0]], /whole space collapses onto the origin/],
    [[[1, 2, 1], [1, 2, 1], [1, 2, 1]], /^The space collapses onto a line: A is not invertible\.$/],
    [[[1, 0, 1], [0, 1, 1], [1, 1, 2]], /^The space collapses onto a plane: A is not invertible\.$/],
    [[[1, 0, 0], [0, 1, 0], [0, 0, 0]], /projected orthogonally onto a plane/],
    [[[1, 0, 1], [0, 1, 0], [0, 0, 0]], /is projected onto a plane/],
    [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], /Nothing moves/],
    [[[-1, 0, 0], [0, -1, 0], [0, 0, -1]], /opposite side/],
    [[[0, -1, 0], [1, 0, 0], [0, 0, 1]], /rotates by 90° around an axis/],
    [[[0, 0, 1], [1, 0, 0], [0, 1, 0]], /rotates by 120° around an axis/],
    [[[0, 1, 0], [1, 0, 0], [0, 0, 1]], /reflected across a plane/],
    [[[0, -1, 0], [1, 0, 0], [0, 0, -1]], /rotated and reflected/],
    [[[1, 0, 1], [0, 1, 0], [0, 0, 1]], /sheared parallel to a fixed plane/],
    [[[2, 0, 0], [0, 3, 0], [0, 0, -1]], /scaled by 2, 3, -1: volumes are multiplied by 6, and orientation is reversed/],
    [[[2, 1, 0], [1, 2, 0], [0, 0, 2]], /keeps its three dimensions: volumes are multiplied by 6/],
    [[[2, 1], [1, 2]], /areas are multiplied by 3, orientation is preserved, and A is invertible/],
  ])('%j', (rows, expected) => expect(interpret(fromNumbers(rows))).toMatch(expected));

  it('marks approximate angles', () => {
    const m = [[frac(3, 5), frac(-4, 5)], [frac(4, 5), frac(3, 5)]];
    expect(interpret(m)).toMatch(/about 53.1° counterclockwise/);
  });
});
