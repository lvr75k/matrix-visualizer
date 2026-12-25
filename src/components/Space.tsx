import { type KeyboardEvent, type PointerEvent, type ReactNode, useId, useRef, useState } from 'react';
import type { Eigen } from '../math/eigen';
import { formatNumber, toDisplayString, toNumber } from '../math/fraction';
import { type Matrix, type Vector, transpose } from '../math/matrix';
import type { RrefResult } from '../math/rref';
import { DEFAULT_CAMERA, type Point3, orthonormal, project, rotate } from './camera';
import { Arrow, HatchPattern, type Layers, TipLabels, useAutoExtent, useSize } from './drawing';
import { fitExtent, niceStep } from './viewport';

interface Props {
  matrix: Matrix;
  t: number;
  x: Vector;
  reduction: RrefResult;
  eigen: Eigen;
  layers: Layers;
}

/** Lines of the transformed grid on each side of the origin. */
const GRID = 4;
const SIGNS = Array.from({ length: 2 * GRID + 1 }, (_, i) => i - GRID);
/** Corners of each face of the unit cube, as coefficients of the three columns. */
const FACES: Point3[][] = [0, 1, 2].flatMap((axis) =>
  [0, 1].map((side) =>
    [[0, 0], [1, 0], [1, 1], [0, 1]].map((corner) => {
      const p = [...corner];
      p.splice(axis, 0, side);
      return p as unknown as Point3;
    }),
  ),
);

const toPoint = (v: readonly { n: bigint; d: bigint }[]) => v.map(toNumber) as unknown as Point3;

/** 3D view of a 3×3 matrix. Dragging or the arrow keys rotate it. */
export function Space({ matrix, t, x, reduction, eigen, layers }: Props) {
  const [box, width, height] = useSize();
  const [camera, setCamera] = useState(DEFAULT_CAMERA);
  const [rotating, setRotating] = useState(false);
  const last = useRef<[number, number] | null>(null);
  const hatch = useId();
  const ready = width > 0 && height > 0;

  const columns = transpose(matrix).map(toPoint);
  // A(t) = (1 - t)I + tA
  const c = columns.map((col, j) => col.map((v, i) => t * v + (i === j ? 1 - t : 0)) as unknown as Point3);
  const combine = (cols: Point3[], [u, v, w]: Point3): Point3 =>
    [0, 1, 2].map((i) => u * cols[0][i] + v * cols[1][i] + w * cols[2][i]) as unknown as Point3;
  const px = toPoint(x);

  // Measured in every direction, so that rotating never changes the zoom.
  const reach = Math.max(Math.sqrt(3), ...[...FACES.flat(), px].map((p) => Math.hypot(...combine(columns, p))), Math.hypot(...px));
  const [extent, recenter] = useAutoExtent(ready ? fitExtent([[reach, 0], [0, reach]], 1, 1) : 0, false);
  const scale = ready ? Math.min(width, height) / 2 / extent : 1;

  /** Displacement from the centre of the view, in pixels. */
  const offset = (p: Point3): [number, number] => {
    const [right, up] = project(camera, p);
    return [right * scale, -up * scale];
  };
  const at = (p: Point3): [number, number] => {
    const [dx, dy] = offset(p);
    return [width / 2 + dx, height / 2 + dy];
  };
  const segment = (p: Point3, q: Point3) => {
    const [[x1, y1], [x2, y2]] = [at(p), at(q)];
    return { x1, y1, x2, y2 };
  };
  const polygon = (points: Point3[]) => points.map((p) => at(p).join(',')).join(' ');
  const depth = (p: Point3) => project(camera, p)[2];

  const step = Math.max(1, niceStep(38 / scale));
  const count = Math.max(1, Math.floor(extent / step));
  const floor = Array.from({ length: 2 * count + 1 }, (_, i) => (i - count) * step);
  const edge = count * step;

  /** Draws a subspace given by a basis: the origin, a line, a plane or the whole space. */
  const subspace = (basis: readonly (readonly number[])[], className: string, key?: string): ReactNode => {
    if (basis.length === 0) return <circle key={key} className={`${className} point`} cx={width / 2} cy={height / 2} r={className === 'column-space' ? 6 : 11} />;
    if (basis.length === 3) return <rect key={key} className={`${className} whole`} width={width} height={height} />;
    if (basis.length === 1) {
      const k = (width + height) / scale / Math.hypot(...basis[0]);
      const end = (s: number) => basis[0].map((v) => v * s * k) as unknown as Point3;
      return <line key={key} className={className} {...segment(end(-1), end(1))} />;
    }
    const [u, v] = orthonormal(basis[0], basis[1]);
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(
      ([a, b]) => u.map((ui, i) => (a * ui + b * v[i]) * extent * 0.85) as unknown as Point3,
    );
    return <polygon key={key} className={`${className} flat`} points={polygon(corners)} />;
  };

  const move = (e: PointerEvent) => {
    if (!last.current) return;
    const [lx, ly] = last.current;
    last.current = [e.clientX, e.clientY];
    setCamera((cam) => rotate(cam, -(e.clientX - lx) * 0.01, (e.clientY - ly) * 0.01));
  };
  const end = () => {
    last.current = null;
    setRotating(false);
  };
  const key = (e: KeyboardEvent) => {
    const turns: Record<string, [number, number]> = {
      ArrowLeft: [0.1, 0],
      ArrowRight: [-0.1, 0],
      ArrowUp: [0, -0.1],
      ArrowDown: [0, 0.1],
    };
    const turn = turns[e.key];
    if (!turn) return;
    e.preventDefault();
    setCamera((cam) => rotate(cam, ...turn));
  };

  const prefix = t === 1 ? 'A' : 'A(t)';
  const vectors = [
    ...c.map((p, i) => ({ p, text: `${prefix}e${'₁₂₃'[i]}`, className: `c-e${i + 1}` })),
    { p: px, text: 'x', className: 'c-x' },
    { p: combine(c, px), text: `${prefix}x`, className: 'c-ax' },
  ];
  const [p1, p2, p3] = c;
  const det =
    p1[0] * (p2[1] * p3[2] - p2[2] * p3[1]) - p2[0] * (p1[1] * p3[2] - p1[2] * p3[1]) + p3[0] * (p1[1] * p2[2] - p1[2] * p2[1]);
  const axes: Point3[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const along = (axis: Point3, k: number) => axis.map((v) => v * k) as unknown as Point3;
  const faces = FACES.map((face) => face.map((p) => combine(c, p))).sort(
    (f, g) => f.reduce((s, p) => s + depth(p), 0) - g.reduce((s, p) => s + depth(p), 0),
  );
  const summary = transpose(matrix).map((col) => `(${col.map((v) => toDisplayString(v)).join(', ')})`).join(', ');

  return (
    <div className="plane" ref={box}>
      {ready && (
        <svg
          width={width} height={height} className={`space${rotating ? ' rotating' : ''}`} tabIndex={0} role="application"
          aria-label={`3D view. The columns of A are ${summary}. Drag or use the arrow keys to rotate the view.`}
          onPointerDown={(e) => {
            if (e.button !== 0 || !e.isPrimary) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            last.current = [e.clientX, e.clientY];
            setRotating(true);
          }}
          onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} onKeyDown={key}
        >
          <HatchPattern id={hatch} />
          <g className="grid-original">
            {floor.map((k) => (
              <g key={k}>
                <line {...segment([k, -edge, 0], [k, edge, 0])} />
                <line {...segment([-edge, k, 0], [edge, k, 0])} />
              </g>
            ))}
            {axes.map((axis, i) => <line key={`a${i}`} className="axis" {...segment(along(axis, -edge), along(axis, edge))} />)}
          </g>

          {layers.columnSpace && subspace(reduction.columnSpaceBasis.map(toPoint), 'column-space')}

          <g className="grid-transformed">
            {SIGNS.map((k) => (
              <g key={k} className={k === 0 ? 'main' : undefined}>
                <line className="c-e2" {...segment(combine(c, [k, -GRID, 0]), combine(c, [k, GRID, 0]))} />
                <line className="c-e1" {...segment(combine(c, [-GRID, k, 0]), combine(c, [GRID, k, 0]))} />
              </g>
            ))}
          </g>

          {layers.nullSpace && subspace(reduction.nullSpaceBasis.map(toPoint), 'null-space')}
          {layers.eigenvectors && eigen.spaces.map((s) => subspace(s.basis, 'eigen', String(s.value)))}

          <g className="unit-cube" style={det < 0 ? { fill: `url(#${hatch})` } : undefined}>
            {faces.map((face, i) => <polygon key={i} points={polygon(face)} />)}
          </g>

          <g className="ticks" aria-hidden="true">
            {axes.map((axis, i) => {
              // A fixed distance on screen past the end of the axis, clear of the last tick.
              const [dx, dy] = offset(along(axis, edge));
              const length = Math.hypot(dx, dy) || 1;
              const [lx, ly] = [width / 2 + dx + (dx / length) * 24, height / 2 + dy + (dy / length) * (i === 2 ? 14 : 24)];
              return (
                <g key={i}>
                  <text className="axis-name" x={lx} y={ly + 4} textAnchor="middle">x{'₁₂₃'[i]}</text>
                  {Array.from({ length: count }, (_, k) => {
                    const [tx, ty] = at(along(axis, (k + 1) * step));
                    return <text key={k} x={tx + (i === 2 ? -9 : 0)} y={ty + (i === 2 ? 4 : 14)} textAnchor={i === 2 ? 'end' : 'middle'}>{formatNumber((k + 1) * step, 6)}</text>;
                  })}
                </g>
              );
            })}
          </g>

          {[...vectors].sort((a, b) => depth(a.p) - depth(b.p)).map(({ p, className }) => {
            const [dx, dy] = offset(p);
            return <Arrow key={className} className={className} ox={width / 2} oy={height / 2} dx={dx} dy={dy} />;
          })}
          <circle className="origin" cx={width / 2} cy={height / 2} r={3} />
          <TipLabels
            width={width} height={height}
            labels={vectors.map(({ p, text, className }) => {
              const [dx, dy] = offset(p);
              return { text, className, dx, dy };
            })}
          />
        </svg>
      )}
      <button
        type="button" className="recenter"
        onClick={() => {
          recenter();
          setCamera(DEFAULT_CAMERA);
        }}
      >
        Recenter
      </button>
    </div>
  );
}
