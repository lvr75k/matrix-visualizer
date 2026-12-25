import { useCallback, useEffect, useState } from 'react';
import { useTheme } from './components/useTheme';
import { type Matrix, fromNumbers } from './math/matrix';
import { PracticeMode } from './modes/practice/PracticeMode';
import { usePractice } from './modes/practice/usePractice';
import { RowReductionMode } from './modes/row-reduction/RowReductionMode';
import { TransformMode } from './modes/transform/TransformMode';
import { MODES, type Mode, type UrlState, decodeHash, encodeHash } from './state/urlHash';

const MODE_NAMES: Record<Mode, string> = {
  transform: 'Transform',
  'row-reduction': 'Row Reduction',
  practice: 'Practice',
};

type MatrixMode = Exclude<Mode, 'practice'>;

interface AppState {
  mode: Mode;
  /** Each mode keeps its own matrix. Practice questions are random and have none. */
  matrices: Record<MatrixMode, Matrix>;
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
    ? {
        mode: url.mode,
        matrices:
          url.matrix && url.mode !== 'practice' ? { ...state.matrices, [url.mode]: url.matrix } : state.matrices,
      }
    : state;

const hashOf = ({ mode, matrices }: AppState) => encodeHash({ mode, matrix: mode === 'practice' ? null : matrices[mode] });

export function App() {
  const [theme, toggleTheme] = useTheme();
  const [state, setState] = useState<AppState>(() => merge(INITIAL, decodeHash(location.hash)));
  const practice = usePractice();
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

  const open = (target: AppState) => {
    history.replaceState(null, '', hashOf(state));
    history.pushState(null, '', hashOf(target));
    setState(target);
    scrollTo(0, 0);
  };

  /** 2×2 matrices open in Transform, all the others in Row Reduction. */
  const visualize = (matrix: Matrix) => {
    const target = matrix.length === 2 && matrix[0].length === 2 ? 'transform' : 'row-reduction';
    open({ mode: target, matrices: { ...matrices, [target]: matrix } });
  };

  return (
    <>
      <header>
        <h1>Matrix Visualizer</h1>
        <nav aria-label="Modes">
          {MODES.map((m) => (
            <button key={m} type="button" aria-current={m === mode ? 'page' : undefined} onClick={() => m !== mode && open({ mode: m, matrices })}>
              {MODE_NAMES[m]}
            </button>
          ))}
        </nav>
        <button type="button" onClick={toggleTheme}>{theme === 'dark' ? 'Light theme' : 'Dark theme'}</button>
      </header>
      <main>
        {mode === 'transform' && <TransformMode matrix={matrices.transform} onMatrixChange={setMatrix} />}
        {mode === 'row-reduction' && <RowReductionMode matrix={matrices['row-reduction']} onMatrixChange={setMatrix} />}
        {mode === 'practice' && <PracticeMode practice={practice} onVisualize={visualize} />}
      </main>
    </>
  );
}
