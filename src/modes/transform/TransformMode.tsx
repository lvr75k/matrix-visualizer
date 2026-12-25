import { useEffect, useMemo, useRef, useState } from 'react';
import { MatrixInput } from '../../components/MatrixInput';
import { Plane } from '../../components/Plane';
import { Space } from '../../components/Space';
import type { Layers } from '../../components/drawing';
import { describeSpan, formatVector } from '../../components/format';
import { eigen2x2 } from '../../math/eigen2x2';
import { eigen3x3 } from '../../math/eigen3x3';
import { absFrac, formatNumber, sign, toDisplayString, toExactString, toNumber } from '../../math/fraction';
import { type Matrix, type Vector, column, determinant, fromNumbers, matEq, matVec, vector } from '../../math/matrix';
import { rref } from '../../math/rref';
import { joinList } from '../row-reduction/describe';
import { InfoPanel, describeEigenspace } from './InfoPanel';
import { interpret } from './interpret';
import { PRESETS } from './presets';

const DURATION = 2200;

/** Moves t from its current value to 1, in a few steps when reduced motion is requested. */
function usePlayback(t: number, setT: (t: number) => void) {
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const from = t === 1 ? 0 : t;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      let k = 0;
      setT(from);
      const timer = setInterval(() => {
        k += 1;
        setT(k === 2 ? 1 : (from + 1) / 2);
        if (k === 2) setPlaying(false);
      }, 900);
      return () => clearInterval(timer);
    }
    let start: number | null = null;
    let frame = requestAnimationFrame(function tick(now) {
      start ??= now;
      const s = Math.min(1, (now - start) / (DURATION * (1 - from)));
      const eased = s * s * (3 - 2 * s);
      setT(s === 1 ? 1 : from + (1 - from) * eased);
      if (s === 1) setPlaying(false);
      else frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
    // Only starting or pausing restarts the animation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing]);

  return [playing, setPlaying] as const;
}

/** Area or volume of the image of the unit square or cube under A(t), and the sign of its determinant. */
function sizeText(matrix: Matrix, t: number) {
  if (t === 1) {
    const det = determinant(matrix);
    return { size: toDisplayString(absFrac(det)), detSign: sign(det) as number };
  }
  const m = matrix.map((row, i) => row.map((x, j) => t * toNumber(x) + (i === j ? 1 - t : 0)));
  const minor = (i: number, j: number) => m[1][i] * m[2][j] - m[1][j] * m[2][i];
  const det =
    m.length === 2
      ? m[0][0] * m[1][1] - m[0][1] * m[1][0]
      : m[0][0] * minor(1, 2) - m[0][1] * minor(0, 2) + m[0][2] * minor(0, 1);
  return { size: `≈ ${formatNumber(Math.abs(det), 2)}`, detSign: Math.abs(det) < 1e-9 ? 0 : Math.sign(det) };
}

type Size = 2 | 3;
const DEFAULTS: Record<Size, Matrix> = {
  2: fromNumbers([[2, 1], [1, 2]]),
  3: fromNumbers([[2, -1, 0], [-1, 2, 0], [0, 0, 2]]),
};

interface Props {
  matrix: Matrix;
  onMatrixChange: (m: Matrix) => void;
}

export function TransformMode({ matrix, onMatrixChange }: Props) {
  const [t, setT] = useState(1);
  const [xs, setXs] = useState<Record<Size, Vector>>(() => ({ 2: vector(-1, 2), 3: vector(-1, 1, 1) }));
  const [layers, setLayers] = useState<Layers>({ columnSpace: false, nullSpace: false, eigenvectors: false });
  const [playing, setPlaying] = usePlayback(t, setT);

  const n = matrix.length as Size;
  const x = xs[n];
  const setX = (v: Vector) => setXs((all) => ({ ...all, [n]: v }));
  // A stable reference: a new one would reset the text being typed.
  const xMatrix = useMemo(() => x.map((v) => [v]), [x]);
  // Going back to a size restores its last matrix.
  const latest = useRef(DEFAULTS);
  useEffect(() => {
    latest.current = { ...latest.current, [n]: matrix };
  }, [matrix, n]);

  const reduction = useMemo(() => rref(matrix), [matrix]);
  const eigen = useMemo(() => (matrix.length === 2 ? eigen2x2(matrix) : eigen3x3(matrix)), [matrix]);
  const { size, detSign } = sizeText(matrix, t);
  const name = t === 1 ? 'A' : 'A(t)';

  const layerRows: { key: keyof Layers; label: string; className: string; detail: string }[] = [
    { key: 'columnSpace', label: 'Column space', className: 'c-col', detail: describeSpan(reduction.columnSpaceBasis, n) },
    { key: 'nullSpace', label: 'Null space', className: 'c-null', detail: describeSpan(reduction.nullSpaceBasis, n) },
    {
      key: 'eigenvectors',
      label: 'Eigenvectors',
      className: 'c-eigen',
      detail:
        eigen.spaces.length === 0
          ? 'no real eigenvector to draw'
          : joinList(eigen.spaces.map(describeEigenspace)),
    },
  ];

  return (
    <div className="transform">
      <div className="stage">
        <p className="interpretation" aria-live="polite">{interpret(matrix)}</p>
        {n === 2 ? (
          <Plane
            matrix={matrix} t={t} x={x} reduction={reduction} eigen={eigen} layers={layers}
            onMatrixChange={onMatrixChange} onXChange={setX}
          />
        ) : (
          <Space matrix={matrix} t={t} x={x} reduction={reduction} eigen={eigen} layers={layers} />
        )}
        <div className="readout">
          <span><b className="c-x">x</b> = {formatVector(x)}</span>
          <span><b className="c-ax">Ax</b> = {formatVector(matVec(matrix, x))}</span>
          <span>
            <i className={`square-key${detSign < 0 ? ' negative' : ''}`} aria-hidden="true" />
            {n === 2 ? 'Unit square: area' : 'Unit cube: volume'} {size}, det({name}) {detSign > 0 ? '> 0' : detSign < 0 ? '< 0 (flipped)' : '= 0'}
          </span>
        </div>
        <div className="playback">
          <button type="button" className="primary" onClick={() => setPlaying(!playing)}>
            {playing ? 'Pause' : 'Play'}
          </button>
          <label>
            <span className="t-value">t = {t.toFixed(2)}</span>
            <input
              type="range" min={0} max={1} step={0.01} value={t}
              onChange={(e) => {
                setPlaying(false);
                setT(Number(e.target.value));
              }}
            />
          </label>
        </div>
        <p className="muted note">
          The {n === 2 ? 'plane' : 'view'} shows A(t) = (1 - t)I + tA. Points move in straight lines, so a rotation shrinks on the way.{' '}
          {n === 3 && 'Drag the view to rotate it.'}
          {n === 2 && t < 1 && <strong>Set t to 1 to drag Ae₁ and Ae₂.</strong>}
        </p>
      </div>

      <div className="side">
        <section aria-labelledby="matrix-title">
          <h2 id="matrix-title">Matrix A</h2>
          <div className="size-switch" role="group" aria-label="Size of A">
            {([2, 3] as const).map((size) => (
              <button
                key={size} type="button" aria-pressed={size === n}
                onClick={() => size !== n && onMatrixChange(latest.current[size])}
              >
                {size}×{size}
              </button>
            ))}
          </div>
          <MatrixInput
            matrix={matrix} onChange={onMatrixChange} format={toExactString}
            columnClass={(j) => `c-e${j + 1}`}
            errorHint="The drawing still shows the last valid matrix."
          />
          <p className="muted">
            {n === 2 ? (
              <>
                Column 1 is <b className="c-e1">Ae₁</b>, column 2 is <b className="c-e2">Ae₂</b>. You can also drag them on the plane.
              </>
            ) : (
              <>
                The columns are <b className="c-e1">Ae₁</b>, <b className="c-e2">Ae₂</b> and <b className="c-e3">Ae₃</b>.
              </>
            )}
          </p>
          <div className="presets" role="group" aria-label="Presets">
            {PRESETS.filter((p) => p.matrix.length === n).map((p) => (
              <button
                key={p.name} type="button" aria-pressed={matEq(p.matrix, matrix)}
                onClick={() => onMatrixChange(p.matrix.map((row) => [...row]))}
              >
                {p.name}
              </button>
            ))}
          </div>
        </section>

        {n === 3 && (
          <section aria-labelledby="vector-title">
            <h2 id="vector-title">Vector x</h2>
            <MatrixInput
              matrix={xMatrix} onChange={(m) => setX(column(m, 0))} format={toExactString}
              label="Entries of vector x" errorHint="The drawing still shows the last valid vector."
            />
          </section>
        )}

        <section aria-labelledby="layers-title">
          <h2 id="layers-title">Layers</h2>
          <div className="layers">
            {layerRows.map(({ key, label, className, detail }) => (
              <label key={key}>
                <input
                  type="checkbox" checked={layers[key]}
                  onChange={(e) => setLayers({ ...layers, [key]: e.target.checked })}
                />
                <span>
                  <b className={className}>{label}</b>
                  <span className="detail">{detail}</span>
                </span>
              </label>
            ))}
          </div>
        </section>

        <InfoPanel matrix={matrix} reduction={reduction} eigen={eigen} />
      </div>
    </div>
  );
}
