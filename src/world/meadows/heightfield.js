// Nested height grids (1 m at Meadows, 4 m around it, 10 m out to 15 km, then 80, 160 and 320 m to the horizon) sampled as one surface.
import { smooth } from '../../core/math.js';

/** How far the earth curves away below level, d metres from the lodge (already in the far grids, easing in where the 10 m one ends). */
export const sinks = (x, z) => (x * x + z * z) * 6.766e-8 * smooth(Math.min(1, Math.max(0, (Math.max(Math.abs(x), Math.abs(z)) - 15360) / 15000)));
export const SINKS = `float sinks(vec2 p) { return dot(p, p) * 6.766e-8 * smoothstep(15360.0, 30360.0, max(abs(p.x), abs(p.y))); }`;

export function makeGrid(tiles) {
  const { n, cell } = tiles[0], T = cell * (n - 1);
  const x0 = Math.min(...tiles.map(t => t.x0)), z0 = Math.min(...tiles.map(t => t.z0));
  const w = Math.round((Math.max(...tiles.map(t => t.x0)) + T - x0) / cell) + 1, h = Math.round((Math.max(...tiles.map(t => t.z0)) + T - z0) / cell) + 1;
  const data = new Float32Array(w * h);
  for (const t of tiles) {
    const c0 = Math.round((t.x0 - x0) / cell), r0 = Math.round((t.z0 - z0) / cell);
    for (let r = 0; r < n; r++) data.set(t.heights.subarray(r * n, r * n + n), (r0 + r) * w + c0);
  }
  return { x0, z0, cell, w, h, data, x1: x0 + (w - 1) * cell, z1: z0 + (h - 1) * cell };
}
/** Snow cover rounds off the sharp detail of bare earth, which also keeps the skis from chattering. */
export function snowSmooth(g, passes = 2) {
  const { w, h, data } = g, row = new Float32Array(Math.max(w, h));
  const blur = (start, stride, count) => {
    for (let i = 0; i < count; i++) row[i] = data[start + i * stride];
    for (let i = 1; i < count - 1; i++) data[start + i * stride] = 0.25 * row[i - 1] + 0.5 * row[i] + 0.25 * row[i + 1];
  };
  for (let p = 0; p < passes; p++) { for (let r = 0; r < h; r++) blur(r * w, 1, w); for (let c = 0; c < w; c++) blur(c, w, h); }
  return g;
}
export function sample(g, x, z) {
  let fx = (x - g.x0) / g.cell, fz = (z - g.z0) / g.cell;
  fx = fx < 0 ? 0 : fx > g.w - 1.001 ? g.w - 1.001 : fx; fz = fz < 0 ? 0 : fz > g.h - 1.001 ? g.h - 1.001 : fz;
  const c = fx | 0, r = fz | 0, u = fx - c, v = fz - r, k = r * g.w + c, d = g.data;
  return (d[k] * (1 - u) + d[k + 1] * u) * (1 - v) + (d[k + g.w] * (1 - u) + d[k + g.w + 1] * u) * v;
}
const inside = (g, x, z) => Math.min(x - g.x0, g.x1 - x, z - g.z0, g.z1 - z); // distance in from the edge
/** grids ordered fine to coarse; each fades into the next over its outer 48 m (more where the next is coarse) so there is no step. */
export function composite(grids) {
  const fade = grids.map((g, k) => Math.max(48, (grids[k + 1]?.cell ?? 0) * 6));
  const at = (x, z, k) => {
    const g = grids[k]; if (k === grids.length - 1) return sample(g, x, z);
    const d = inside(g, x, z); if (d <= 0) return at(x, z, k + 1);
    const here = sample(g, x, z); if (d >= fade[k]) return here;
    const t = smooth(d / fade[k]); return here * t + at(x, z, k + 1) * (1 - t);
  };
  return (x, z) => at(x, z, 0);
}
