export type Point3 = readonly [number, number, number];

/** Direction from which the scene is seen, in radians. */
export interface Camera {
  azimuth: number;
  elevation: number;
}

export const DEFAULT_CAMERA: Camera = { azimuth: 0.6, elevation: 0.42 };
const MAX_ELEVATION = Math.PI / 2;

export const rotate = (c: Camera, azimuth: number, elevation: number): Camera => ({
  azimuth: c.azimuth + azimuth,
  elevation: Math.max(-MAX_ELEVATION, Math.min(MAX_ELEVATION, c.elevation + elevation)),
});

/** Orthographic projection: [right, up, depth], the third axis pointing up and larger depths being closer. */
export function project({ azimuth, elevation }: Camera, [x, y, z]: Point3): Point3 {
  const [sa, ca, se, ce] = [Math.sin(azimuth), Math.cos(azimuth), Math.sin(elevation), Math.cos(elevation)];
  const forward = ca * x + sa * y;
  return [ca * y - sa * x, ce * z - se * forward, ce * forward + se * z];
}

/** Orthonormal basis of the plane spanned by two independent vectors. */
export function orthonormal(u: readonly number[], v: readonly number[]): [Point3, Point3] {
  const nu = Math.hypot(...u);
  const a = u.map((x) => x / nu);
  const nv = Math.hypot(...v);
  const b = v.map((x) => x / nv);
  const dot = a.reduce((s, x, i) => s + x * b[i], 0);
  const w = b.map((x, i) => x - dot * a[i]);
  const nw = Math.hypot(...w);
  return [a as unknown as Point3, w.map((x) => x / nw) as unknown as Point3];
}
