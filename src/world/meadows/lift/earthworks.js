// The only grading under a lift: a level pad just big enough for each station. The towers stand on the natural slope.
// It edits the height grids, so skiing, drawing and trees all see the same ground.
import { clamp, smooth } from '../../../core/math.js';
import { PADS } from './sites.js';

/** Call before anything reads the terrain for good (the background builder takes a copy of the grids). */
export function gradeLifts(world, lines) {
  const pads = lines.flatMap(line => {
    const L = line.length, house = line.spec.house, low = line.ground(line.load), high = line.ground(line.unload);
    if (line.spec.fixed) return PADS[line.spec.site].map(([z0, z1, x0, x1], top) => { const s = top ? [L - z1, L - z0, x0, x1, high] : [z0, z1, -x1, -x0, low]; return { line, pad: s }; }).filter((_, top) => !(top && line.spec.ramp));
    // [from, to] along the line, [left, right] across it: the hood and the operator's hut (on the right), or Cascade's
    // buildings; the lower one holds the parked chairs, far out to the right of the line
    return (house
      ? [[-13, 19, -8.5, 25, low], [L - 25, L + 10.5, -8, 10.5, high]]
      : [[-7, 20, -5.5, 10.5, low], [L - 20, L + 7, -5.5, 10.5, high]]
    ).map(pad => ({ line, pad })); // levels are all read from the untouched ground, before any pad is cut
  });
  // where snow is trodden hard: on the ramps and their banks, in Daisy's shed, on Buttercup's loading carpet (runMap.js hands these to the snow)
  const spot = (line, top, x, z0, z1, half) => { const at = z => { const u = top ? line.length - z : z, c = line.centre(u), s = top ? x : -x; return [c.x - c.fz * s, c.z + c.fx * s]; }; return { a: at(z0), b: at(z1), half }; };
  world.packed = lines.flatMap(l => [...(l.spec.ramp ? [spot(l, true, (l.spec.ramp.x0 + l.spec.ramp.x1) / 2, l.spec.ramp.z0 + 3, l.spec.ramp.z2, 12)] : []), ...(l.spec.site === 'daisy' ? [spot(l, false, 0, -7, 7.5, 4.5)] : l.spec.site === 'buttercup' ? [spot(l, false, -l.spec.gauge, -6, 5.5, 2.2)] : [])]);
  // a ramp is a bank of packed snow under the boards; its front falls away behind the stilts
  for (const line of lines) if (line.spec.ramp) { const L = line.length, { x0, x1, z0, z1, z2, rise } = line.spec.ramp, D = line.deck;
    reshape(world, line, L - z0 - 14, L - z2 + 16, x1 + 16, (u, x, h) => { const z = L - u, level = D - rise * clamp((z1 - z) / (z1 - z2), 0, 1), out = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z - z0 + 2.4, 0, (z2 - z) * 0.4)); return h + (level - h) * (out <= 0 ? 1 : 1 - smooth(clamp(out / clamp(0.85 * Math.abs(level - h), 1.6, 7), 0, 1))); }); }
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
