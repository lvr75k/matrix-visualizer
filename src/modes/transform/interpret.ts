import {
  absFrac, add, eq, formatNumber, frac, isOne, isZero, neg, sign, toDisplayString, toNumber,
} from '../../math/fraction';
import { type Matrix, determinant, identity, matEq, matMul, transpose } from '../../math/matrix';
import { rank } from '../../math/rref';

/** One sentence describing what a 2×2 or 3×3 matrix does. */
export const interpret = (m: Matrix): string => (m.length === 2 ? interpretPlane(m) : interpretSpace(m));

function interpretPlane(m: Matrix): string {
  const [[a, b], [c, d]] = m;
  const r = rank(m);
  if (r === 0) return 'The whole plane collapses onto the origin: A is not invertible.';

  if (r === 1) {
    const square = matMul(m, m);
    if (matEq(square, m)) {
      const how = eq(b, c) ? 'projected orthogonally' : 'projected';
      return `The plane is ${how} onto a line, and points of that line stay fixed: A is not invertible.`;
    }
    if (square.every((row) => row.every(isZero))) {
      return 'The plane collapses onto a line, and applying A twice sends everything to the origin: A is not invertible.';
    }
    return 'The plane collapses onto a line: A is not invertible.';
  }

  const det = determinant(m);
  if (matEq(m, identity(2))) return 'Nothing moves: every vector is sent to itself.';

  const diagonal = isZero(b) && isZero(c);
  if (diagonal && eq(a, d)) {
    if (isOne(neg(a))) return 'Every vector is reversed: this is a half-turn around the origin.';
    const flip = sign(a) < 0 ? ' and directions reversed' : '';
    return `Every vector is multiplied by ${toDisplayString(a)}: lengths are scaled by ${toDisplayString(absFrac(a))}${flip}.`;
  }

  const angle = () => {
    const degrees = (Math.atan2(toNumber(c), toNumber(a)) * 180) / Math.PI;
    const rounded = formatNumber(Math.abs(degrees), 1);
    const exact = isZero(a) || eq(absFrac(a), absFrac(c));
    return `${exact ? '' : 'about '}${rounded}° ${degrees > 0 ? 'counterclockwise' : 'clockwise'}`;
  };
  if (matEq(matMul(transpose(m), m), identity(2))) {
    return sign(det) > 0
      ? `The plane rotates by ${angle()}: lengths and angles are preserved.`
      : 'The plane is reflected across a line through the origin: lengths are preserved, orientation is reversed.';
  }
  if (eq(a, d) && isZero(add(b, c))) {
    return `The plane rotates by ${angle()} and every length is scaled by the same factor.`;
  }

  const size = absFrac(det);
  const areas = isOne(size) ? 'areas are preserved' : `areas are multiplied by ${toDisplayString(size)}`;
  const orientation = sign(det) > 0 ? 'orientation is preserved' : 'orientation is reversed';
  if (diagonal) {
    return `The axes are scaled by ${toDisplayString(a)} horizontally and ${toDisplayString(d)} vertically: ${areas}, and ${orientation}.`;
  }
  // Trace 2 and determinant 1 without being the identity: every vector moves parallel to a fixed line.
  if (isOne(det) && eq(add(a, d), frac(2))) {
    return 'The plane is sheared along a fixed line: areas and orientation are preserved.';
  }
  return `The plane keeps its two dimensions: ${areas}, ${orientation}, and A is invertible.`;
}

function interpretSpace(m: Matrix): string {
  const id = identity(3);
  const r = rank(m);
  const square = matMul(m, m);
  if (r === 0) return 'The whole space collapses onto the origin: A is not invertible.';
  if (r < 3) {
    const target = r === 1 ? 'line' : 'plane';
    if (matEq(square, m)) {
      const how = matEq(transpose(m), m) ? 'projected orthogonally' : 'projected';
      return `The space is ${how} onto a ${target}, and points of that ${target} stay fixed: A is not invertible.`;
    }
    return `The space collapses onto a ${target}: A is not invertible.`;
  }
  if (matEq(m, id)) return 'Nothing moves: every vector is sent to itself.';

  const det = determinant(m);
  const diagonal = m.every((row, i) => row.every((x, j) => i === j || isZero(x)));
  const [a, b, c] = m.map((row, i) => row[i]);
  if (diagonal && eq(a, b) && eq(b, c)) {
    if (isOne(neg(a))) return 'Every vector is reversed: points go to the opposite side of the origin.';
    const flip = sign(a) < 0 ? ' and directions reversed' : '';
    return `Every vector is multiplied by ${toDisplayString(a)}: lengths are scaled by ${toDisplayString(absFrac(a))}${flip}.`;
  }

  const trace = add(add(a, b), c);
  if (matEq(matMul(transpose(m), m), id)) {
    if (sign(det) > 0) {
      // The trace of a rotation is 1 + 2cos(angle).
      const degrees = (Math.acos(Math.max(-1, Math.min(1, (toNumber(trace) - 1) / 2))) * 180) / Math.PI;
      const about = trace.d === 1n ? '' : 'about ';
      return `The space rotates by ${about}${formatNumber(degrees, 1)}° around an axis: lengths and angles are preserved.`;
    }
    return matEq(square, id) && isOne(trace)
      ? 'The space is reflected across a plane through the origin: lengths are preserved, orientation is reversed.'
      : 'The space is rotated and reflected: lengths are preserved, orientation is reversed.';
  }

  const size = absFrac(det);
  const volumes = isOne(size) ? 'volumes are preserved' : `volumes are multiplied by ${toDisplayString(size)}`;
  const orientation = sign(det) > 0 ? 'orientation is preserved' : 'orientation is reversed';
  if (diagonal) {
    return `The axes are scaled by ${[a, b, c].map((x) => toDisplayString(x)).join(', ')}: ${volumes}, and ${orientation}.`;
  }
  // (A - I)² = 0 without being the identity: every point moves parallel to a fixed plane.
  const n = m.map((row, i) => row.map((x, j) => (i === j ? add(x, frac(-1)) : x)));
  if (matMul(n, n).every((row) => row.every(isZero))) {
    return 'The space is sheared parallel to a fixed plane: volumes and orientation are preserved.';
  }
  return `The space keeps its three dimensions: ${volumes}, ${orientation}, and A is invertible.`;
}
