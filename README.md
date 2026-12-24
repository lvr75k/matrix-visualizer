# Matrix Visualizer

An interactive website for undergraduate students to see what linear algebra means.

**Live site: https://lvr75k.github.io/matrix-visualizer/**

## Transform mode

Edit a 2×2 matrix, or drag the images of e1 and e2, and watch the plane change:

- original grid, transformed grid, unit square with its area and the sign of the determinant
- a slider and a "Play" button showing (1 - t)I + tA
- a movable vector x with Ax
- optional layers for the column space, the null space and the eigenvectors
- determinant, rank, nullity, invertibility, eigenvalues and inverse

Entries can be integers, decimals or fractions such as `1/2`. The matrix is stored in the address, so a link reopens the same matrix.

## Development

Requires Node.js 22 or later.

```bash
npm install
npm run dev      # local server
npm test         # unit tests
npm run build    # type check and production build
```

- `src/math/`: pure functions (exact fractions, matrices, row reduction, 2×2 eigenvalues), without React
- `src/components/`: shared interface components
- `src/modes/`: one folder per mode
- `src/state/`: encoding of the current mode and matrix in the URL hash

Computations use exact fractions. Floating point is used only for drawing and for irrational eigenvalues, which are marked with ≈.

Every push to `main` runs the tests, builds the site and deploys it to GitHub Pages.
