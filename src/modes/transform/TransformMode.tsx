import { useEffect, useMemo, useState } from 'react';
import { MatrixInput } from '../../components/MatrixInput';
import { type Layers, Plane } from '../../components/Plane';
import { describeSpan, formatVector } from '../../components/format';
import { eigen2x2 } from '../../math/eigen2x2';
import { absFrac, formatNumber, sign, toDisplayString, toExactString, toNumber } from '../../math/fraction';
import { type Matrix, type Vector, determinant, matEq, matVec, vector } from '../../math/matrix';
import { rref } from '../../math/rref';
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

function areaText(matrix: Matrix, t: number) {
  if (t === 1) {
    const det = determinant(matrix);
    const s = sign(det);
    return { area: toDisplayString(absFrac(det)), sign: s };
  }
  const [[a, b], [c, d]] = matrix.map((row) => row.map(toNumber));
  const det = (1 - t + t * a) * (1 - t + t * d) - t * t * b * c;
  return { area: `≈ ${formatNumber(Math.abs(det), 2)}`, sign: Math.abs(det) < 1e-9 ? 0 : Math.sign(det) };
}

interface Props {
  matrix: Matrix;
  onMatrixChange: (m: Matrix) => void;
}

export function TransformMode({ matrix, onMatrixChange }: Props) {
  const [t, setT] = useState(1);
  const [x, setX] = useState<Vector>(() => vector(-1, 2));
  const [layers, setLayers] = useState<Layers>({ columnSpace: false, nullSpace: false, eigenvectors: false });
  const [playing, setPlaying] = usePlayback(t, setT);

  const reduction = useMemo(() => rref(matrix), [matrix]);
  const eigen = useMemo(() => eigen2x2(matrix), [matrix]);
  const { area, sign: detSign } = areaText(matrix, t);
  const name = t === 1 ? 'A' : 'A(t)';

  const layerRows: { key: keyof Layers; label: string; className: string; detail: string }[] = [
    { key: 'columnSpace', label: 'Column space', className: 'c-col', detail: describeSpan(reduction.columnSpaceBasis, 2) },
    { key: 'nullSpace', label: 'Null space', className: 'c-null', detail: describeSpan(reduction.nullSpaceBasis, 2) },
    {
      key: 'eigenvectors',
      label: 'Eigenvectors',
      className: 'c-eigen',
      detail:
        eigen.kind === 'complex'
          ? 'no real eigenvector to draw'
          : eigen.spaces.map(describeEigenspace).join(' and '),
    },
  ];

  return (
    <div className="transform">
      <div className="stage">
        <p className="interpretation" aria-live="polite">{interpret(matrix)}</p>
        <Plane
          matrix={matrix} t={t} x={x} reduction={reduction} eigen={eigen} layers={layers}
          onMatrixChange={onMatrixChange} onXChange={setX}
        />
        <div className="readout">
          <span><b className="c-x">x</b> = {formatVector(x)}</span>
          <span><b className="c-ax">Ax</b> = {formatVector(matVec(matrix, x))}</span>
          <span>
            <i className={`square-key${detSign < 0 ? ' negative' : ''}`} aria-hidden="true" />
            Unit square: area {area}, det({name}) {detSign > 0 ? '> 0' : detSign < 0 ? '< 0 (flipped)' : '= 0'}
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
          The plane shows A(t) = (1 - t)I + tA. Points move in straight lines, so a rotation shrinks on the way.{' '}
          {t < 1 && <strong>Set t to 1 to drag Ae₁ and Ae₂.</strong>}
        </p>
      </div>

      <div className="side">
        <section aria-labelledby="matrix-title">
          <h2 id="matrix-title">Matrix A</h2>
          <MatrixInput
            matrix={matrix} onChange={onMatrixChange} format={toExactString}
            columnClass={(j) => (j === 0 ? 'c-e1' : 'c-e2')}
            errorHint="The plane still shows the last valid matrix."
          />
          <p className="muted">
            Column 1 is <b className="c-e1">Ae₁</b>, column 2 is <b className="c-e2">Ae₂</b>. You can also drag them on the plane.
          </p>
          <div className="presets" role="group" aria-label="Presets">
            {PRESETS.map((p) => (
              <button
                key={p.name} type="button" aria-pressed={matEq(p.matrix, matrix)}
                onClick={() => onMatrixChange(p.matrix.map((row) => [...row]))}
              >
                {p.name}
              </button>
            ))}
          </div>
        </section>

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
