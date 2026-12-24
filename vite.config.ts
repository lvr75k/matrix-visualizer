import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: '/matrix-visualizer/',
  plugins: [react()],
  test: { include: ['src/**/*.test.ts'] },
});
