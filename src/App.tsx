import { useCallback, useEffect, useState } from 'react';
import { useTheme } from './components/useTheme';
import { type Matrix, fromNumbers } from './math/matrix';
import { RowReductionMode } from './modes/row-reduction/RowReductionMode';
import { TransformMode } from './modes/transform/TransformMode';
import { MODES, type Mode, type UrlState, decodeHash, encodeHash } from './state/urlHash';

const MODE_NAMES: Record<Mode, string> = {
  transform: 'Transform',
  'row-reduction': 'Row Reduction',
};

interface AppState {
  mode: Mode;
  /** Each mode keeps its own matrix. */
  matrices: Record<Mode, Matrix>;
}

const INITIAL: AppState = {
  mode: 'transform',
  matrices: {
    transform: fromNumbers([[2, 1], [1, 2]]),
    'row-reduction': fromNumbers([[1, 2, 0, 3], [2, 4, 1, 8], [3, 6, 1, 11]]),
  },
};

const merge = (state: AppState, url: UrlState | null): AppState =>
  url
    ? { mode: url.mode, matrices: url.matrix ? { ...state.matrices, [url.mode]: url.matrix } : state.matrices }
    : state;

const hashOf = ({ mode, matrices }: AppState) => encodeHash({ mode, matrix: matrices[mode] });

export function App() {
  const [theme, toggleTheme] = useTheme();
  const [state, setState] = useState<AppState>(() => merge(INITIAL, decodeHash(location.hash)));
  const { mode, matrices } = state;

  // Debounced: browsers limit how often the address can change, and dragging updates it continuously.
  useEffect(() => {
    const timer = setTimeout(() => {
      const hash = hashOf(state);
      if (hash !== location.hash) history.replaceState(null, '', hash);
    }, 200);
    return () => clearTimeout(timer);
  }, [state]);

  // Links opened in the same tab, and the Back and Forward buttons.
  useEffect(() => {
    const read = () => setState((s) => merge(s, decodeHash(location.hash)));
    addEventListener('hashchange', read);
    return () => removeEventListener('hashchange', read);
  }, []);

  const setMatrix = useCallback(
    (matrix: Matrix) => setState((s) => ({ ...s, matrices: { ...s.matrices, [s.mode]: matrix } })),
    [],
  );

  const open = (next: Mode) => {
    if (next === mode) return;
    const target = { mode: next, matrices };
    history.replaceState(null, '', hashOf(state));
    history.pushState(null, '', hashOf(target));
    setState(target);
    scrollTo(0, 0);
  };

  return (
    <>
      <header>
        <h1>Matrix Visualizer</h1>
        <nav aria-label="Modes">
          {MODES.map((m) => (
            <button key={m} type="button" aria-current={m === mode ? 'page' : undefined} onClick={() => open(m)}>
              {MODE_NAMES[m]}
            </button>
          ))}
        </nav>
        <button type="button" onClick={toggleTheme}>{theme === 'dark' ? 'Light theme' : 'Dark theme'}</button>
      </header>
      <main>
        {mode === 'transform' && <TransformMode matrix={matrices.transform} onMatrixChange={setMatrix} />}
        {mode === 'row-reduction' && <RowReductionMode matrix={matrices['row-reduction']} onMatrixChange={setMatrix} />}
      </main>
    </>
  );
}
