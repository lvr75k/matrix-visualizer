import { describe, expect, it } from 'vitest';
import { DEFAULT_CAMERA, type Point3, orthonormal, project, rotate } from './camera';

const dot = (a: Point3, b: Point3) => a.reduce((s, x, i) => s + x * b[i], 0);

describe('camera', () => {
  it('keeps lengths, angles and right-handedness', () => {
    for (const c of [DEFAULT_CAMERA, { azimuth: 4, elevation: -1 }]) {
      const [a, b, d] = ([[1, 0, 0], [0, 1, 0], [0, 0, 1]] as Point3[]).map((p) => project(c, p));
      expect(dot(a, a)).toBeCloseTo(1);
      expect(dot(a, b)).toBeCloseTo(0);
      expect(dot(b, d)).toBeCloseTo(0);
      const cross: Point3 = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      expect(dot(cross, d)).toBeCloseTo(1);
    }
  });
  it('shows the third axis upwards and stops at the poles', () => {
    expect(project(DEFAULT_CAMERA, [0, 0, 1])[1]).toBeGreaterThan(0.5);
    expect(rotate(DEFAULT_CAMERA, 0, 10).elevation).toBeCloseTo(Math.PI / 2);
  });
  it('builds an orthonormal basis', () => {
    const [u, v] = orthonormal([3, 0, 0], [5, 2, 0]);
    expect(u).toEqual([1, 0, 0]);
    expect(v[1]).toBeCloseTo(1);
    expect(dot(u, v)).toBeCloseTo(0);
  });
});
