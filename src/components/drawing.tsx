import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';

export interface Layers {
  columnSpace: boolean;
  nullSpace: boolean;
  eigenvectors: boolean;
}

/** Size in pixels of an element, kept up to date. */
export function useSize(): [RefObject<HTMLDivElement | null>, number, number] {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setSize({ width: el.clientWidth, height: el.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, size.width, size.height];
}

/** Automatic zoom: never while `paused`, and only when something is cut off or has become tiny. */
export function useAutoExtent(fit: number, paused: boolean): [number, () => void] {
  const [extent, setExtent] = useState(0);
  useEffect(() => {
    if (fit === 0 || paused) return;
    setExtent((current) => (current === 0 || fit > current * 1.15 || fit < current * 0.4 ? fit : current));
  }, [fit, paused]);
  return [extent || fit, () => setExtent(fit)];
}

interface ArrowProps {
  /** Origin and displacement, in pixels. */
  ox: number;
  oy: number;
  dx: number;
  dy: number;
  /** Space left before the tip, for a round handle. */
  gap?: number;
  className: string;
}

export function Arrow({ ox, oy, dx, dy, gap = 0, className }: ArrowProps) {
  const full = Math.hypot(dx, dy);
  const length = full - gap;
  if (length < 1) return null;
  const [ux, uy] = [dx / full, dy / full];
  const head = Math.min(13, length * 0.5);
  const w = head * 0.42;
  const [tx, ty] = [ox + ux * length, oy + uy * length];
  const [bx, by] = [tx - ux * head, ty - uy * head];
  return (
    <g className={`arrow ${className}`}>
      <line x1={ox} y1={oy} x2={bx} y2={by} />
      <polygon points={`${tx},${ty} ${bx - uy * w},${by + ux * w} ${bx + uy * w},${by - ux * w}`} />
    </g>
  );
}

export interface TipLabel {
  text: string;
  /** Displacement from the origin, in pixels, y pointing down. */
  dx: number;
  dy: number;
  className: string;
}

/** Labels past the tips, kept inside the view and pushed down when two of them collide. */
export function TipLabels({ labels, width, height }: { labels: TipLabel[]; width: number; height: number }) {
  const placed: { x: number; y: number; text: string; className: string }[] = [];
  for (const { text, dx, dy, className } of labels) {
    const length = Math.hypot(dx, dy);
    const half = text.length * 4.5;
    let x = width / 2 + dx + (length > 0 ? (dx / length) * (14 + half) : 0);
    let y = height / 2 + dy + (length > 0 ? (dy / length) * 20 : 22);
    x = Math.min(width - half - 4, Math.max(half + 4, x));
    y = Math.min(height - 12, Math.max(12, y));
    while (placed.some((o) => Math.abs(o.x - x) < half + o.text.length * 4.5 && Math.abs(o.y - y) < 17)) y += 17;
    placed.push({ x, y, text, className });
  }
  return (
    <g className="labels" aria-hidden="true">
      {placed.map((l) => (
        <text key={l.className} className={l.className} x={l.x} y={l.y + 5} textAnchor="middle">{l.text}</text>
      ))}
    </g>
  );
}

/** Fill of the unit square or cube when the determinant is negative. */
export const HatchPattern = ({ id }: { id: string }) => (
  <defs>
    <pattern id={id} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect className="square-fill" width="8" height="8" />
      <line className="square-hatch" x1="0" y1="0" x2="0" y2="8" />
    </pattern>
  </defs>
);
