// The only grading under a lift: a level pad just big enough for each station. The towers stand on the natural slope.
// It edits the height grids, so skiing, drawing and trees all see the same ground.
import { clamp, smooth } from '../../../core/math.js';

/** Call before anything reads the terrain for good (the background builder takes a copy of the grids). */
export function gradeLifts(world, lines) {
  const pads = lines.flatMap(line => {
    const L = line.length, house = line.spec.house, low = line.ground(line.load), high = line.ground(line.unload);
    // [from, to] along the line, [left, right] across it: the hood and the operator's hut (on the right), or Cascade's
    // buildings; the lower one holds the parked chairs, far out to the right of the line
    return (house
      ? [[-13, 19, -8.5, 25, low], [L - 25, L + 10.5, -8, 10.5, high]]
      : [[-7, 20, -5.5, 10.5, low], [L - 20, L + 7, -5.5, 10.5, high]]
    ).map(pad => ({ line, pad })); // levels are all read from the untouched ground, before any pad is cut
  });
  for (const { line, pad: [u0, u1, x0, x1, level] } of pads)
    reshape(world, line, u0 - 24, u1 + 24, 42, (u, x, h) => blend(h, level, Math.hypot(Math.max(u0 - u, 0, u - u1), Math.max(x0 - x, 0, x - x1)), 3, 22));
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
