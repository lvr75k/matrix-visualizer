import { useEffect, useState } from 'react';
import { useTheme } from './components/useTheme';
import { type Matrix, fromNumbers } from './math/matrix';
import { TransformMode } from './modes/transform/TransformMode';
import { decodeHash, encodeHash } from './state/urlHash';

const DEFAULT_MATRIX = fromNumbers([[2, 1], [1, 2]]);

export function App() {
  const [theme, toggleTheme] = useTheme();
  const [matrix, setMatrix] = useState<Matrix>(() => decodeHash(location.hash)?.matrix ?? DEFAULT_MATRIX);

  // Debounced: browsers limit how often the address can change, and dragging updates it continuously.
  useEffect(() => {
    const timer = setTimeout(() => {
      const hash = encodeHash({ mode: 'transform', matrix });
      if (hash !== location.hash) history.replaceState(null, '', hash);
    }, 200);
    return () => clearTimeout(timer);
  }, [matrix]);

  useEffect(() => {
    const read = () => {
      const state = decodeHash(location.hash);
      if (state?.matrix) setMatrix(state.matrix);
    };
    addEventListener('hashchange', read);
    return () => removeEventListener('hashchange', read);
  }, []);

  return (
    <>
      <header>
        <h1>Matrix Visualizer</h1>
        <button type="button" onClick={toggleTheme}>{theme === 'dark' ? 'Light theme' : 'Dark theme'}</button>
      </header>
      <main>
        <TransformMode matrix={matrix} onMatrixChange={setMatrix} />
      </main>
    </>
  );
}
