import { parseFraction, toFractionString } from '../math/fraction';
import type { Matrix } from '../math/matrix';

export const MODES = ['transform', 'row-reduction', 'practice'] as const;
export type Mode = (typeof MODES)[number];

export interface UrlState {
  mode: Mode;
  matrix: Matrix | null;
}

export const MAX_ROWS = 10;
export const MAX_COLS = 10;
/** Exact entries can need more digits than what is accepted in a text field. */
const MAX_HASH_DIGITS = 40;

/** e.g. #mode=transform&m=1,1/2;0,1 (rows separated by ";", entries by ","). */
export function encodeHash({ mode, matrix }: UrlState): string {
  const m = matrix?.map((row) => row.map(toFractionString).join(',')).join(';');
  return `#mode=${mode}${m === undefined ? '' : `&m=${m}`}`;
}

function decodeMatrix(text: string): Matrix | null {
  const rows = text.split(';').map((row) => row.split(',').map((x) => parseFraction(x, MAX_HASH_DIGITS)));
  const cols = rows[0].length;
  if (rows.length > MAX_ROWS || cols > MAX_COLS || rows.some((r) => r.length !== cols)) return null;
  const matrix = rows.map((row) => row.flatMap((r) => (r.ok ? [r.value] : [])));
  return matrix.every((r) => r.length === cols) ? matrix : null;
}

/** Transform draws 2×2 and 3×3 matrices. */
const isTransformable = (m: Matrix) => m.length === m[0].length && (m.length === 2 || m.length === 3);

/** Returns null when the hash does not describe a valid state. */
export function decodeHash(hash: string): UrlState | null {
  let text: string;
  try {
    text = decodeURIComponent(hash.replace(/^#/, ''));
  } catch {
    return null;
  }
  const fields = new Map(text.split('&').map((part) => part.split('=', 2) as [string, string]));
  const mode = MODES.find((m) => m === fields.get('mode'));
  if (!mode) return null;
  const m = fields.get('m');
  const matrix = m ? decodeMatrix(m) : null;
  if (m && !matrix) return null;
  if (mode === 'transform' && matrix && !isTransformable(matrix)) return null;
  return { mode, matrix };
}
