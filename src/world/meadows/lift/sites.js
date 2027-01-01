// What stands on the ground at each station, as plain numbers: columns, huts, posts. The models are built on them and the
// skier collides with them, so the two always agree. Terminal coordinates: bullwheel at z = 0, +z towards the line; riders
// going up are on the `up` side (-x at the bottom, +x at the top). No DOM, no three.js: the tests read this too.
const column = (z, lean, w, d, kind = 'box') => ({ z, lean, w, d, kind });
const COLUMNS = {
  star: top => top ? [column(1.6, 1.9, 1.15, 0.95), column(11, -1.6, 1.05, 0.9)] : [column(2.2, 0.9, 1.05, 1.15, 'sleeve'), column(11.2, -0.9, 1.05, 1.15, 'sleeve')],
  river: top => top ? [column(1.4, 1.9, 1.1, 1.0), column(11, 0, 1.0, 1.0, 'round')] : [column(1.2, 1.2, 1.15, 1.0), column(11, 0, 1.0, 1.0, 'round')],
  hood: () => [column(2.6, 1.3, 1.0, 0.95, 'flare'), column(11.6, -1.2, 1.0, 0.95, 'flare')],
  stadium: top => top ? [column(1.8, 2.0, 1.1, 1.0, 'flare'), column(11, 0.4, 0.95, 0.9, 'flare')] : [column(2.2, 1.9, 1.1, 1.0, 'flare'), column(11, 0.6, 0.95, 0.9, 'flare')],
  vista: () => [column(2.4, 1.6, 1.15, 0.9), column(11.2, 1.3, 1.0, 0.85)],
  cascade: () => [column(1.4, 1.5, 1.0, 0.8), column(8.5, 0, 0.9, 0.9, 'round')],
};
/** The operator's hut: where, how big, which way its long side runs, which kind. */
const HUTS = {
  star: top => top ? { x: -8.8, z: 13.5, w: 2.6, d: 3.2, kind: 'box' } : { x: 8.8, z: 4.5, w: 2.6, d: 3.4, kind: 'box', gantry: true },
  river: top => ({ x: top ? 8.8 : -8.8, z: 13.5, w: 2.7, d: 3.4, kind: 'box' }),
  hood: top => ({ x: top ? 9 : -9, z: top ? 13.5 : 7.5, w: 3, d: 3.6, kind: 'timber' }),
  stadium: top => ({ x: -8.8, z: top ? 13.5 : 5.5, w: 2.6, d: 3.8, kind: 'gable' }),
  vista: top => ({ x: -8.8, z: top ? 13.5 : 6, w: 2.8, d: 3.4, kind: 'white' }),
};
/** Mt. Hood Express parks its chairs under a canopy beside the bottom station; Vista on a long covered loop behind it. */
export const canopyPosts = [[9.4, 2.2], [12.6, 2.2], [9.4, 8.4], [12.6, 8.4], [9.4, 14.6], [12.6, 14.6]];
export const loopPosts = [[0, -12.5], [0, -21], [0, -29.5]];

/** Cascade's two buildings as walls [x0, z0, x1, z1] and posts [x, z]. Both ends the lift runs through are open, and so is the
 * side you ski out of at the top; the big door at the back of the lower one stands open too. */
export const HALLS = {
  lower: { x0: -24, x1: 7.6, z0: -12, z1: 16.2, ridge: -4, eave: [1.6, 6.2, 3.1], door: [-14.4, -9.8], bay: 6.9, walls: [[7.6, -12, 7.6, 16.2], [-24, -12, -24, 16.2], [-24, -12, -14.4, -12], [-9.8, -12, 7.6, -12], [-24, 16.2, -6.9, 16.2], [6.9, 16.2, 7.6, 16.2]], posts: [[0, 16.2], [-8.4, -5.5], [-8.4, 1.5], [-8.4, 8.5], [-16.2, -5.5], [-16.2, 1.5], [-16.2, 8.5]] },
  upper: { x0: -6.6, x1: 8.2, z0: -9.4, z1: 16.2, eave: [3.4, 5.2], bay: 5.1, walls: [[-6.6, -9.4, -6.6, 16.2], [-6.6, -9.4, 8.2, -9.4], [-6.6, 16.2, -5.1, 16.2], [5.1, 16.2, 8.2, 16.2], [8.2, 11.2, 8.2, 16.2], [5.3, 11.2, 8.2, 11.2], [5.3, 11.2, 5.3, 16.2]], posts: [[0, 16.2], [8.2, -2.4]] },
};
export const siteOf = (spec, top) => ({ columns: COLUMNS[spec.site](top), hut: HUTS[spec.site]?.(top) || null, up: top ? 1 : -1, canopy: spec.site === 'hood' && !top, loop: spec.site === 'vista' && !top });

/** Boxes and posts you can run into: { x, z, w, d } in terminal coordinates, all reaching up to the rope or to `tall` above the snow. */
export function solidsOf(spec, top) {
  const s = siteOf(spec, top), out = s.columns.map(c => ({ x: 0, z: c.z + c.lean / 2, w: c.w + 0.35, d: c.d + Math.abs(c.lean) * 0.6 + 0.35, tall: 4 }));
  if (s.hut) out.push({ x: s.hut.x, z: s.hut.z, w: s.hut.w + 0.5, d: s.hut.d + 0.5, tall: 5 });
  if (s.canopy) for (const [x, z] of canopyPosts) out.push({ x, z, w: 0.8, d: 0.8, tall: 4 });
  if (s.loop) { for (const [x, z] of loopPosts) out.push({ x, z, w: 1, d: 1, tall: 9 }); for (const x of [-2.6, 2.6]) out.push({ x, z: -18.7, w: 2.5, d: 25, tall: 3 }); } // the posts, and the rows of parked chairs
  if (spec.house) { const h = HALLS[top ? 'upper' : 'lower']; for (const [a, b, c, d] of h.walls) out.push({ x: (a + c) / 2, z: (b + d) / 2, w: Math.abs(c - a) + 0.5, d: Math.abs(d - b) + 0.5, tall: 8 }); for (const [x, z] of h.posts) out.push({ x, z, w: 0.6, d: 0.6, tall: 8 }); }
  return out;
}
/** A test for a whole lift: did this point (world metres) run into anything at either station? */
export function stationHit(line) {
  const ends = [0, line.length].map(u => { const c = line.centre(u), d = u ? -1 : 1, s = solidsOf(line.spec, u > 0); return { x: c.x, z: c.z, fx: c.fx * d, fz: c.fz * d, floor: line.ground(u ? line.unload : line.load), s, reach: 8 + Math.max(...s.map(o => Math.hypot(Math.abs(o.x) + o.w, Math.abs(o.z) + o.d))) }; });
  return p => ends.some(e => {
    const dx = p[0] - e.x, dz = p[2] - e.z; if (dx * dx + dz * dz > e.reach * e.reach) return false;
    const z = dx * e.fx + dz * e.fz, x = dx * e.fz - dz * e.fx;
    return e.s.some(o => Math.abs(x - o.x) < o.w / 2 && Math.abs(z - o.z) < o.d / 2 && p[1] < e.floor + o.tall);
  });
}
