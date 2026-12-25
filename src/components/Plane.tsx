import { useId, useState } from 'react';
import type { Eigen } from '../math/eigen';
import { formatNumber, toDisplayString, toNumber } from '../math/fraction';
import { type Matrix, type Vector, column, fromColumns } from '../math/matrix';
import type { RrefResult } from '../math/rref';
import { Handle } from './Handle';
import { Arrow, HatchPattern, type Layers, TipLabels, useAutoExtent, useSize } from './drawing';
import { type Point, dragStep, fitExtent, niceStep } from './viewport';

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
  const [box, width, height] = useSize();
  const hatch = useId();
  const [dragging, setDragging] = useState(false);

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

  const [shown, recenter] = useAutoExtent(fit, dragging);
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
  const arrow = (tip: Point, className: string, hasHandle: boolean) => (
    <Arrow
      ox={width / 2} oy={height / 2} dx={tip[0] * scale} dy={-tip[1] * scale}
      gap={hasHandle ? 8 : 0} className={className}
    />
  );

  const atEnd = t === 1;
  const prefix = atEnd ? 'A' : 'A(t)';
  const labels = [
    { text: `${prefix}e₁`, tip: c1, className: 'c-e1' },
    { text: `${prefix}e₂`, tip: c2, className: 'c-e2' },
    { text: 'x', tip: px, className: 'c-x' },
    { text: `${prefix}x`, tip: map(px), className: 'c-ax' },
  ];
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
          <HatchPattern id={hatch} />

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
            eigen.spaces.map((s) =>
              s.basis.length === 2 ? (
                <rect key="all" className="eigen whole" width={width} height={height} />
              ) : (
                <line key={s.value} className="eigen" {...fullLine([s.basis[0][0], s.basis[0][1]])} />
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

          <TipLabels
            width={width} height={height}
            labels={labels.map(({ tip, ...l }) => ({ ...l, dx: tip[0] * scale, dy: -tip[1] * scale }))}
          />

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
      <button type="button" className="recenter" onClick={recenter}>Recenter</button>
    </div>
  );
}
