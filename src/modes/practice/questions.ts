import { type Fraction, ONE, ZERO, absFrac, frac, isOne, isZero, neg, sign, toFractionString } from '../../math/fraction';
import { type Matrix, type Vector, determinant, fromColumns, isZeroVector, matMul, primitive } from '../../math/matrix';
import { type Pivot, rref } from '../../math/rref';
import { joinList, subscript } from '../row-reduction/describe';

export const KINDS = ['rank', 'determinant', 'nullity', 'span', 'independence'] as const;
export type Kind = (typeof KINDS)[number];

export interface Question {
  kind: Kind;
  prompt: string;
  /** Data shown under the prompt: either the matrix A or named vectors. */
  matrix: Matrix | null;
  vectors: { name: string; value: Vector }[];
  answer: number | boolean;
  /** Correction, one sentence per paragraph. */
  explanation: string[];
  /** Reduced matrix supporting the correction. */
  reduced: { label: string; matrix: Matrix; pivots: Pivot[] } | null;
  /** Matrix opened by the "Visualize" button. */
  visualize: Matrix;
}

/** Returns a number in [0, 1), like Math.random. */
export type Random = () => number;

const integer = (random: Random, min: number, max: number) => min + Math.floor(random() * (max - min + 1));
const randomMatrix = (random: Random, rows: number, cols: number, size = 3): Matrix =>
  Array.from({ length: rows }, () => Array.from({ length: cols }, () => frac(integer(random, -size, size))));

function nonzeroVector(random: Random, dimension: number): Vector {
  for (;;) {
    const v = randomMatrix(random, 1, dimension)[0];
    if (!isZeroVector(v)) return v;
  }
}

/** Matrix with small integers whose rank varies: random matrices alone almost always have full rank. */
function matrixOfVariedRank(random: Random): Matrix {
  const rows = integer(random, 2, 3);
  const cols = integer(random, 2, 4);
  const inner = integer(random, 1, Math.min(rows, cols));
  for (;;) {
    const m = matMul(randomMatrix(random, rows, inner, 2), randomMatrix(random, inner, cols, 2));
    if (!m.every(isZeroVector)) return m;
  }
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const parenthesized = (x: Fraction) => (sign(x) < 0 ? `(${toFractionString(x)})` : toFractionString(x));
const name = (i: number) => `v${subscript(i + 1)}`;

/** e.g. "2·v₁ - v₂", or "0" when every coefficient is zero. */
export function combination(coefficients: Vector, names: string[]): string {
  let text = '';
  coefficients.forEach((c, i) => {
    if (isZero(c)) return;
    const size = absFrac(c);
    const factor = isOne(size) ? '' : `${size.d === 1n ? toFractionString(size) : `(${toFractionString(size)})`}·`;
    const negative = sign(c) < 0;
    text += text ? (negative ? ' - ' : ' + ') : negative ? '-' : '';
    text += factor + names[i];
  });
  return text || '0';
}

const pivotSentence = (pivots: Pivot[], subject: string) =>
  `${subject} has ${plural(pivots.length, 'pivot')}, in ${pivots.length === 1 ? 'column' : 'columns'} ${joinList(pivots.map((p) => String(p.col + 1)))}.`;

function rankQuestion(random: Random, kind: 'rank' | 'nullity'): Question {
  const matrix = matrixOfVariedRank(random);
  const r = rref(matrix);
  const cols = matrix[0].length;
  const explanation = [pivotSentence(r.pivots, 'The RREF of A')];
  if (kind === 'rank') {
    explanation.push(`The rank is the number of pivots, so rank(A) = ${r.rank}.`);
  } else {
    explanation.push(
      `So rank(A) = ${r.rank}. By the rank-nullity theorem, nullity(A) = ${cols} - ${r.rank} = ${r.nullity}, the number of free variables.`,
    );
  }
  return {
    kind,
    prompt: kind === 'rank' ? 'What is the rank of A?' : 'What is the nullity of A?',
    matrix,
    vectors: [],
    answer: kind === 'rank' ? r.rank : r.nullity,
    explanation,
    reduced: { label: 'RREF of A', matrix: r.rref, pivots: r.pivots },
    visualize: matrix,
  };
}

function determinantQuestion(random: Random): Question {
  const n = random() < 0.65 ? 2 : 3;
  const matrix = randomMatrix(random, n, n, n === 2 ? 5 : 3);
  const det = determinant(matrix);
  const p = parenthesized;
  let explanation: string[];
  if (n === 2) {
    const [[a, b], [c, d]] = matrix;
    explanation = [
      'For a 2×2 matrix with rows (a, b) and (c, d), det(A) = ad - bc.',
      `det(A) = ${p(a)}·${p(d)} - ${p(b)}·${p(c)} = ${toFractionString(det)}.`,
    ];
  } else {
    const [first, ...rest] = matrix;
    const minors = first.map((_, j) => determinant(rest.map((row) => row.filter((__, k) => k !== j))));
    explanation = [
      'Expand along the first row, with signs +, -, +. Each entry multiplies the determinant left after removing its row and column.',
      `det(A) = ${p(first[0])}·${p(minors[0])} - ${p(first[1])}·${p(minors[1])} + ${p(first[2])}·${p(minors[2])} = ${toFractionString(det)}.`,
    ];
  }
  explanation.push(
    isZero(det) ? 'The determinant is zero, so A is not invertible.' : 'The determinant is not zero, so A is invertible.',
  );
  return {
    kind: 'determinant',
    prompt: 'What is the determinant of A?',
    matrix,
    vectors: [],
    answer: Number(det.n),
    explanation,
    reduced: null,
    visualize: matrix,
  };
}

function spanQuestion(random: Random): Question {
  const dimension = integer(random, 2, 3);
  const count = dimension - 1;
  const spanning = Array.from({ length: count }, () => nonzeroVector(random, dimension));
  let b: Vector;
  if (random() < 0.5) {
    do {
      const coefficients = spanning.map(() => [frac(integer(random, -2, 2))]);
      b = matMul(fromColumns(spanning), coefficients).map((row) => row[0]);
    } while (isZeroVector(b));
  } else {
    b = nonzeroVector(random, dimension);
  }

  const augmented = fromColumns([...spanning, b]);
  const r = rref(augmented);
  const answer = !r.pivots.some((p) => p.col === count);
  const names = spanning.map((_, i) => name(i));
  const set = `{${names.join(', ')}}`;
  const coefficients = spanning.map((_, j) => {
    const pivot = r.pivots.find((p) => p.col === j);
    return pivot ? r.rref[pivot.row][count] : ZERO;
  });
  return {
    kind: 'span',
    prompt: `Is b in the span of ${set}?`,
    matrix: null,
    vectors: [...spanning.map((value, i) => ({ name: names[i], value })), { name: 'b', value: b }],
    answer,
    explanation: answer
      ? [
          `Reduce the matrix with columns ${joinList([...names, 'b'])}. The last column has no pivot, so the system has a solution.`,
          `Yes: b = ${combination(coefficients, names)}, a linear combination of the given vectors.`,
        ]
      : [
          `Reduce the matrix with columns ${joinList([...names, 'b'])}. The last column has a pivot, so the system has no solution.`,
          `No: b is not a linear combination of ${joinList(names)}.`,
        ],
    reduced: { label: `RREF of [${names.join(' ')} | b]`, matrix: r.rref, pivots: r.pivots },
    visualize: augmented,
  };
}

function independenceQuestion(random: Random): Question {
  const dimension = integer(random, 2, 3);
  // Occasionally one vector more than the dimension, which is always dependent.
  const count = random() < 0.15 ? dimension + 1 : integer(random, 2, dimension);
  const vectors = Array.from({ length: count }, () => nonzeroVector(random, dimension));
  if (count <= dimension && random() < 0.5) {
    let last: Vector;
    do {
      const coefficients = vectors.slice(1).map(() => [frac(integer(random, -2, 2))]);
      last = matMul(fromColumns(vectors.slice(0, -1)), coefficients).map((row) => row[0]);
    } while (isZeroVector(last));
    vectors[count - 1] = last;
  }

  const m = fromColumns(vectors);
  const r = rref(m);
  const answer = r.nullity === 0;
  const names = vectors.map((_, i) => name(i));
  const explanation = [`Put the vectors in the columns of a matrix. ${pivotSentence(r.pivots, 'Its RREF')}`];
  if (answer) {
    explanation.push('Every column has a pivot, so the only combination equal to 0 is the trivial one: the vectors are linearly independent.');
  } else {
    let relation = primitive(r.nullSpaceBasis[0]);
    if (sign(relation.find((x) => !isZero(x)) ?? ONE) < 0) relation = relation.map(neg);
    explanation.push(
      `${plural(r.nullity, 'column')} ${r.nullity === 1 ? 'has' : 'have'} no pivot, so the vectors are linearly dependent.`,
      `For example, ${combination(relation, names)} = 0.`,
    );
    if (count > dimension) explanation.push(`More than ${dimension} vectors in R${dimension === 2 ? '²' : '³'} are always dependent.`);
  }
  return {
    kind: 'independence',
    prompt: `Are ${joinList(names)} linearly independent?`,
    matrix: null,
    vectors: vectors.map((value, i) => ({ name: names[i], value })),
    answer,
    explanation,
    reduced: { label: `RREF of [${names.join(' ')}]`, matrix: r.rref, pivots: r.pivots },
    visualize: m,
  };
}

/** Random question, of a different kind from the previous one. */
export function createQuestion(random: Random = Math.random, previous?: Kind): Question {
  const kinds = KINDS.filter((k) => k !== previous);
  const kind = kinds[integer(random, 0, kinds.length - 1)];
  switch (kind) {
    case 'rank':
    case 'nullity':
      return rankQuestion(random, kind);
    case 'determinant':
      return determinantQuestion(random);
    case 'span':
      return spanQuestion(random);
    case 'independence':
      return independenceQuestion(random);
  }
}

