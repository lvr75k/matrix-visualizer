import { type KeyboardEvent, type PointerEvent, useEffect, useRef } from 'react';
import { type Fraction, add, frac, snap, toDisplayString, toNumber } from '../math/fraction';
import type { Vector } from '../math/matrix';

interface Props {
  name: string;
  value: Vector;
  /** Pixels per unit. */
  scale: number;
  cx: number;
  cy: number;
  /** Power of ten to which positions are rounded. */
  step: number;
  className: string;
  onChange: (value: Vector) => void;
  onDragChange: (dragging: boolean) => void;
}

/** Tip of a vector, movable with a mouse, a finger or the arrow keys. */
export function Handle({ name, value, scale, cx, cy, step, className, onChange, onDragChange }: Props) {
  const ref = useRef<SVGGElement>(null);
  const grab = useRef<{ px: number; py: number; x: number; y: number } | null>(null);

  // Older iOS versions ignore touch-action on SVG children and would scroll the page.
  useEffect(() => {
    const el = ref.current;
    const stop = (e: TouchEvent) => e.preventDefault();
    el?.addEventListener('touchstart', stop, { passive: false });
    return () => el?.removeEventListener('touchstart', stop);
  }, []);

  const down = (e: PointerEvent<SVGGElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    grab.current = { px: e.clientX, py: e.clientY, x: toNumber(value[0]), y: toNumber(value[1]) };
    onDragChange(true);
  };
  const move = (e: PointerEvent<SVGGElement>) => {
    const g = grab.current;
    if (!g) return;
    onChange([
      snap(g.x + (e.clientX - g.px) / scale, step),
      snap(g.y - (e.clientY - g.py) / scale, step),
    ]);
  };
  const end = () => {
    if (!grab.current) return;
    grab.current = null;
    onDragChange(false);
  };

  const key = (e: KeyboardEvent) => {
    const direction: Record<string, [number, number]> = {
      ArrowRight: [1, 0],
      ArrowLeft: [-1, 0],
      ArrowUp: [0, 1],
      ArrowDown: [0, -1],
    };
    const d = direction[e.key];
    if (!d) return;
    e.preventDefault();
    const size = e.shiftKey ? step * 10 : step;
    const shift = (v: Fraction, k: number) => (k === 0 ? v : add(v, snap(k * size, step)));
    onChange([shift(value[0], d[0]), shift(value[1], d[1])]);
  };

  const text = `(${toDisplayString(value[0] ?? frac(0))}, ${toDisplayString(value[1] ?? frac(0))})`;
  return (
    <g
      ref={ref}
      className={`handle ${className}`}
      transform={`translate(${cx} ${cy})`}
      tabIndex={0}
      role="slider"
      aria-label={`${name}: drag it or use the arrow keys, with Shift for larger steps`}
      aria-valuenow={toNumber(value[0])}
      aria-valuetext={text}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
      onKeyDown={key}
    >
      <circle r={22} fill="transparent" />
      <circle className="focus-ring" r={13} />
      <circle className="knob" r={7} />
    </g>
  );
}
