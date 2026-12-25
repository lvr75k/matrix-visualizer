# Matrix Visualizer

An interactive website for undergraduate students to see what linear algebra means.

**Live site: https://lvr75k.github.io/matrix-visualizer/**

## Transform mode

Edit a 2×2 matrix, or drag the images of e1 and e2, and watch the plane change. Or choose a 3×3 matrix and see the same ideas in a 3D view that you can rotate:

- original grid, transformed grid, unit square (or cube) with its area (or volume) and the sign of the determinant
- a slider and a "Play" button showing (1 - t)I + tA
- a vector x with Ax: drag it in 2D, type its entries in 3D
- optional layers for the column space, the null space and the eigenvectors
- determinant, rank, nullity, invertibility, eigenvalues and inverse

## Row Reduction mode

Choose a matrix from 1×1 to 10×10 and reduce it to its reduced row echelon form, one row operation at a time, or jump to any step with a slider. The changed rows and the pivots are highlighted. The result gives the rank, the pivot columns, the free variables, a basis of the column space and of the null space, and a check of the rank-nullity theorem.

## Practice mode

Random questions with small integers about rank, determinant, nullity, span and linear independence. Each answer gets an explained correction, and the score is kept until the page is reloaded. "Visualize" opens the matrix in Transform when it is 2×2, and in Row Reduction otherwise, where the pivots show the answer. For questions about vectors, these are the columns of the matrix.

## Input and links

Entries can be integers, decimals or fractions such as `1/2`. The mode and the matrix are stored in the address, so a link reopens the same page.

## Development

Requires Node.js 22 or later.

```bash
npm install
npm run dev      # local server
npm test         # unit tests
npm run build    # type check and production build
```

- `src/math/`: pure functions (exact fractions, matrices, row reduction, 2×2 and 3×3 eigenvalues), without React
- `src/components/`: shared interface components
- `src/modes/`: one folder per mode
- `src/state/`: encoding of the current mode and matrix in the URL hash

Computations use exact fractions. Floating point is used only for drawing and for irrational eigenvalues, which are marked with ≈.

Every push to `main` runs the tests, builds the site and deploys it to GitHub Pages.
