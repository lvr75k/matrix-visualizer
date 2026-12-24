export type Point = [number, number];

/** Smallest half-extent shown, in units, so that e1 and e2 always look the same at rest. */
const MIN_EXTENT = 2.6;

/** Half-extent, along the shorter side of the plane, that shows every point with a margin. */
export function fitExtent(points: Point[], width: number, height: number): number {
  const short = Math.min(width, height);
  const needed = Math.max(...points.map(([x, y]) => Math.max((Math.abs(x) * short) / width, (Math.abs(y) * short) / height)));
  return Math.max(needed * 1.25, MIN_EXTENT);
}

/** Smallest of 1, 2, 5, 10, 20… (and 0.1, 0.2, 0.5…) not below `min`. */
export function niceStep(min: number): number {
  const base = 10 ** Math.floor(Math.log10(min));
  return ([1, 2, 5].find((k) => k * base >= min * 0.999999) ?? 10) * base;
}

/** Rounding applied to dragged vectors: 0.1, or a larger power of ten when zoomed out. */
export const dragStep = (scale: number): number => {
  const power = Math.max(-1, Math.ceil(Math.log10(1.5 / scale) - 1e-9));
  return power === -1 ? 0.1 : 10 ** power;
};
