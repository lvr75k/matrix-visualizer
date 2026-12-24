import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { Eigen } from '../math/eigen2x2';
import { formatNumber, toDisplayString, toNumber } from '../math/fraction';
import { type Matrix, type Vector, column, fromColumns } from '../math/matrix';
import type { RrefResult } from '../math/rref';
import { Handle } from './Handle';
import { type Point, dragStep, fitExtent, niceStep } from './viewport';

export interface Layers {
  columnSpace: boolean;
  nullSpace: boolean;
  eigenvectors: boolean;
}

interface Props {
  matrix: Matrix;
  t: number;
  x: Vector;
  reduction: RrefResult;
  eigen: Eigen;
  layers: Layers;
  onMatrixChange: (m: Matrix) => void;
  onXChange: (x: Vector) => void;
}

const toPoint = (v: Vector): Point => [toNumber(v[0]), toNumber(v[1])];

export function Plane({ matrix, t, x, reduction, eigen, layers, onMatrixChange, onXChange }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const hatch = useId();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [extent, setExtent] = useState(0);
  const [dragging, setDragging] = useState(false);
  const { width, height } = size;

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setSize({ width: el.clientWidth, height: el.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // A(t) = (1 - t)I + tA
  const a1 = toPoint(column(matrix, 0));
  const a2 = toPoint(column(matrix, 1));
  const c1: Point = [1 - t + t * a1[0], t * a1[1]];
  const c2: Point = [t * a2[0], 1 - t + t * a2[1]];
  const map = ([u, v]: Point): Point => [u * c1[0] + v * c2[0], u * c1[1] + v * c2[1]];
  const px = toPoint(x);
  const ax: Point = [px[0] * a1[0] + px[1] * a2[0], px[0] * a1[1] + px[1] * a2[1]];

  const ready = width > 0 && height > 0;
  const fit = ready
    ? fitExtent([[1, 1], a1, a2, [a1[0] + a2[0], a1[1] + a2[1]], px, ax], width, height)
    : 0;

  // Automatic zoom: never while dragging, and only when something is cut off or has become tiny.
  useEffect(() => {
    if (!ready || dragging) return;
    setExtent((current) => (current === 0 || fit > current * 1.15 || fit < current * 0.4 ? fit : current));
  }, [fit, ready, dragging]);

  const shown = extent || fit;
  const scale = ready ? Math.min(width, height) / 2 / shown : 1;
  const sx = (u: number) => width / 2 + u * scale;
  const sy = (v: number) => height / 2 - v * scale;

  const halfW = width / 2 / scale;
  const halfH = height / 2 / scale;
  const step = Math.max(1, niceStep(38 / scale));
  const range = (half: number, by: number) => {
    const n = Math.floor(half / by);
    return Array.from({ length: 2 * n + 1 }, (_, i) => i - n);
  };
  const tick = (k: number) => formatNumber(k * step, 6);

  const segment = (p: Point, q: Point) => ({ x1: sx(p[0]), y1: sy(p[1]), x2: sx(q[0]), y2: sy(q[1]) });
  /** Line through the origin across the whole view. */
  const fullLine = ([u, v]: Point) => {
    const k = (width + height) / scale / Math.hypot(u, v);
    return segment([-u * k, -v * k], [u * k, v * k]);
  };

  const lines = Math.min(40, Math.max(10, Math.ceil(Math.max(halfW, halfH))));
  const gridIndices = range(lines, 1);

  /** Arrow from the origin. It stops short of the tip when a round handle is drawn there. */
  const arrow = (tip: Point, className: string, hasHandle: boolean) => {
    const full = Math.hypot(tip[0], tip[1]) * scale;
    const length = full - (hasHandle ? 8 : 0);
    if (length < 1) return null;
    const dx = (tip[0] * scale * length) / full;
    const dy = (-tip[1] * scale * length) / full;
    const head = Math.min(13, length * 0.5);
    const [ux, uy] = [dx / length, dy / length];
    const [bx, by] = [width / 2 + dx - ux * head, height / 2 + dy - uy * head];
    const w = head * 0.42;
    return (
      <g className={`arrow ${className}`}>
        <line x1={width / 2} y1={height / 2} x2={bx} y2={by} />
        <polygon
          points={`${width / 2 + dx},${height / 2 + dy} ${bx - uy * w},${by + ux * w} ${bx + uy * w},${by - ux * w}`}
        />
      </g>
    );
  };

  const atEnd = t === 1;
  const prefix = atEnd ? 'A' : 'A(t)';
  const labels = [
    { text: `${prefix}e₁`, tip: c1, className: 'c-e1' },
    { text: `${prefix}e₂`, tip: c2, className: 'c-e2' },
    { text: 'x', tip: px, className: 'c-x' },
    { text: `${prefix}x`, tip: map(px), className: 'c-ax' },
  ];
  // Labels sit past the tips, inside the view, and are pushed down when two of them collide.
  const placed: { x: number; y: number; text: string; className: string }[] = [];
  for (const { text, tip, className } of labels) {
    const length = Math.hypot(...tip) || 1;
    const half = text.length * 4.5;
    let lx = sx(tip[0]) + (tip[0] / length) * (14 + half);
    let ly = sy(tip[1]) - (tip[1] / length) * 20;
    if (tip[0] === 0 && tip[1] === 0) ly += 22;
    lx = Math.min(width - half - 4, Math.max(half + 4, lx));
    ly = Math.min(height - 12, Math.max(12, ly));
    while (placed.some((o) => Math.abs(o.x - lx) < half + o.text.length * 4.5 && Math.abs(o.y - ly) < 17)) ly += 17;
    placed.push({ x: lx, y: ly, text, className });
  }

  const determinantT = c1[0] * c2[1] - c1[1] * c2[0];
  const spaceShape = (basis: Vector[], className: string) => {
    if (basis.length === 2) return <rect className={`${className} whole`} width={width} height={height} />;
    if (basis.length === 1) return <line className={className} {...fullLine(toPoint(basis[0]))} />;
    return <circle className={`${className} point`} cx={sx(0)} cy={sy(0)} r={className === 'column-space' ? 6 : 11} />;
  };

  const rounding = dragStep(scale);
  const summary = `Coordinate plane. The columns of A are (${column(matrix, 0).map((v) => toDisplayString(v)).join(', ')}) and (${column(matrix, 1).map((v) => toDisplayString(v)).join(', ')}).`;

  return (
    <div className={`plane${dragging ? ' dragging' : ''}`} ref={box}>
      {ready && (
        <svg width={width} height={height} role="group" aria-label={summary}>
          <defs>
            <pattern id={hatch} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect className="square-fill" width="8" height="8" />
              <line className="square-hatch" x1="0" y1="0" x2="0" y2="8" />
            </pattern>
          </defs>

          <g className="grid-original">
            {range(halfW, step).map((k) => (
              <line key={`v${k}`} className={k === 0 ? 'axis' : undefined} x1={sx(k * step)} x2={sx(k * step)} y1={0} y2={height} />
            ))}
            {range(halfH, step).map((k) => (
              <line key={`h${k}`} className={k === 0 ? 'axis' : undefined} y1={sy(k * step)} y2={sy(k * step)} x1={0} x2={width} />
            ))}
          </g>

          {layers.columnSpace && spaceShape(reduction.columnSpaceBasis, 'column-space')}

          <g className="grid-transformed">
            {gridIndices.map((k) => (
              <g key={k} className={k === 0 ? 'main' : undefined}>
                <line className="c-e2" {...segment(map([k, -lines]), map([k, lines]))} />
                <line className="c-e1" {...segment(map([-lines, k]), map([lines, k]))} />
              </g>
            ))}
          </g>

          <polygon
            className="unit-square"
            style={determinantT < 0 ? { fill: `url(#${hatch})` } : undefined}
            points={[[0, 0], c1, [c1[0] + c2[0], c1[1] + c2[1]], c2].map(([u, v]) => `${sx(u)},${sy(v)}`).join(' ')}
          />

          {layers.nullSpace && spaceShape(reduction.nullSpaceBasis, 'null-space')}
          {layers.eigenvectors &&
            eigen.kind === 'real' &&
            eigen.spaces.map((s) =>
              s.basis.length === 2 ? (
                <rect key="all" className="eigen whole" width={width} height={height} />
              ) : (
                <line key={s.value} className="eigen" {...fullLine(s.basis[0])} />
              ),
            )}

          <g className="ticks" aria-hidden="true">
            {range(halfW - 14 / scale, step).filter((k) => k !== 0 && (step * scale > 50 || k % 2 === 0)).map((k) => (
              <text key={`v${k}`} x={sx(k * step)} y={sy(0) + 15} textAnchor="middle">{tick(k)}</text>
            ))}
            {range(halfH - 14 / scale, step).filter((k) => k !== 0).map((k) => (
              <text key={`h${k}`} x={sx(0) - 6} y={sy(k * step) + 4} textAnchor="end">{tick(k)}</text>
            ))}
          </g>

          {arrow(px, 'c-x', true)}
          {arrow(map(px), 'c-ax', false)}
          {arrow(c2, 'c-e2', atEnd)}
          {arrow(c1, 'c-e1', atEnd)}
          <circle className="origin" cx={sx(0)} cy={sy(0)} r={3} />

          <g className="labels" aria-hidden="true">
            {placed.map((l) => (
              <text key={l.className} className={l.className} x={l.x} y={l.y + 5} textAnchor="middle">{l.text}</text>
            ))}
          </g>

          <Handle
            name="Vector x" className="c-x" value={x} scale={scale} step={rounding}
            cx={sx(px[0])} cy={sy(px[1])} onChange={onXChange} onDragChange={setDragging}
          />
          {atEnd && (
            <>
              <Handle
                name="Image of e1" className="c-e1" value={column(matrix, 0)} scale={scale} step={rounding}
                cx={sx(c1[0])} cy={sy(c1[1])} onDragChange={setDragging}
                onChange={(v) => onMatrixChange(fromColumns([v, column(matrix, 1)]))}
              />
              <Handle
                name="Image of e2" className="c-e2" value={column(matrix, 1)} scale={scale} step={rounding}
                cx={sx(c2[0])} cy={sy(c2[1])} onDragChange={setDragging}
                onChange={(v) => onMatrixChange(fromColumns([column(matrix, 0), v]))}
              />
            </>
          )}
        </svg>
      )}
      <button type="button" className="recenter" onClick={() => setExtent(fit)}>Recenter</button>
    </div>
  );
}
