// The grading a resort does for its lifts: a level pad for each station and an evened-out bench under the chairs, cut
// wherever the snow would reach them. It edits the height grids, so skiing, drawing and trees all see the same ground.
import { clamp, smooth } from '../../../core/math.js';
import { HANG } from './line.js';

/** Call before anything reads the terrain for good (the background builder takes a copy of the grids). */
export function gradeLifts(world, lines) {
  // read the untouched ground first
  const jobs = lines.map(line => {
    const L = line.length, raw = Array.from({ length: Math.ceil(L) + 1 }, (_, u) => line.ground(Math.min(u, L)));
    const mid = raw.map((_, u) => { let sum = 0, n = 0; for (let k = u - 6; k <= u + 6; k++) if (k >= 0 && k < raw.length) { sum += raw[k]; n++; } return sum / n; });
    return { line, mid, low: line.ground(line.load), high: line.ground(line.unload), house: line.spec.house };
  });
  for (const { line, mid } of jobs) bench(world, line, (u, h) => h + (mid[Math.round(u)] - h) * 0.85, 8, 28);
  for (const { line, low, high, house } of jobs) { // pads last, so nothing disturbs them
    const L = line.length;
    // [from, to] along the line, [left, right] across it; Cascade's parking rails reach out to one side
    for (const [u0, u1, x0, x1, level] of [[-9, 24, house ? -18 : -11, 11, low], [L - (house ? 27 : 24), L + 9, -11, 11, high]])
      reshape(world, line, u0 - 34, u1 + 34, 52, (u, x, h) => blend(h, level, Math.hypot(Math.max(u0 - u, 0, u - u1), Math.max(x0 - x, 0, x - x1)), 10, 34));
  }
  for (const { line } of jobs) bench(world, line, (u, h) => h, 5, 18); // a pad's banks must not reach up into the chairs
}
/** Shape the strip under one lift to want(u, height), and never closer to the rope than a chair needs. */
function bench(world, line, want, least, most) {
  const wide = line.spec.gauge + 3, L = line.length;
  reshape(world, line, 0, L, wide + most, (u, x, h) => {
    if (u < 0 || u > L) return h;
    const clear = 0.55 + 1.7 * smooth(clamp((Math.min(u, L - u) - 16) / 20, 0, 1)); // skis skim at the stations, fly higher on the line
    return blend(h, Math.min(want(u, h), line.cableY(u) - HANG - clear), Math.abs(x) - wide, least, most);
  });
}
/** h moved to the target: fully inside (out <= 0), easing off over a distance that grows with how much is moved. */
const blend = (h, target, out, least, most) => h + (target - h) * (out <= 0 ? 1 : 1 - smooth(clamp(out / clamp(2.8 * Math.abs(target - h), least, most), 0, 1)));

/** Run edit(u, x, height) once on every sample of every grid near the stretch u0..u1 (x = metres right of the cable's centre). */
function reshape(world, line, u0, u1, reach, edit) {
  const a = line.centre(0), b = line.centre(line.length), l = Math.hypot(b.x - a.x, b.z - a.z), dx = (b.x - a.x) / l, dz = (b.z - a.z) / l;
  for (const g of world.grids) {
    const seen = new Set(), step = g.cell * 0.7;
    for (let u = u0; u <= u1 + step; u += step) {
      const c = line.centre(u);
      for (let x = -reach; x <= reach; x += step) {
        const col = Math.round((c.x - c.fz * x - g.x0) / g.cell), row = Math.round((c.z + c.fx * x - g.z0) / g.cell);
        if (col >= 0 && row >= 0 && col < g.w && row < g.h) seen.add(row * g.w + col);
      }
    }
    for (const k of seen) {
      const px = g.x0 + (k % g.w) * g.cell, pz = g.z0 + Math.floor(k / g.w) * g.cell;
      let u = (px - a.x) * dx + (pz - a.z) * dz; const c = line.centre(u); u += (px - c.x) * c.fx + (pz - c.z) * c.fz;
      g.data[k] = edit(u, (px - c.x) * -c.fz + (pz - c.z) * c.fx, g.data[k]);
    }
  }
}
