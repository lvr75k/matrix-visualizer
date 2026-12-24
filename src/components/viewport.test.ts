import { describe, expect, it } from 'vitest';
import { dragStep, fitExtent, niceStep } from './viewport';

describe('viewport', () => {
  it('shows large vectors entirely', () => {
    expect(fitExtent([[1000, 0], [0, 10]], 400, 400)).toBeGreaterThan(1000);
    // A wide plane has more room horizontally.
    expect(fitExtent([[1000, 0]], 800, 400)).toBeCloseTo(625);
    expect(fitExtent([[0, 0]], 400, 400)).toBeGreaterThan(1);
  });
  it('chooses round grid steps', () => {
    expect([0.7, 1, 1.2, 3, 7, 130].map(niceStep)).toEqual([1, 1, 2, 5, 10, 200]);
  });
  it('rounds dragged vectors to a power of ten no finer than 0.1', () => {
    expect(dragStep(80)).toBe(0.1);
    expect(dragStep(1.5)).toBe(1);
    expect(dragStep(0.1)).toBe(100);
  });
});
