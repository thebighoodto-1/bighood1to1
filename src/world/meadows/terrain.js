// The real mountain as a world the physics can ski on.
import { norm } from '../../core/math.js';
import { makeGrid, sample, snowSmooth, composite } from './heightfield.js';
import { SPAWNS } from './spawns.js';

export function createMeadows(tiles) {
  const layer = (l, kind = 'height') => makeGrid(tiles.filter(t => t.layer === l && (t.kind ?? 'height') === kind));
  const far = [80, 160, 320].filter(l => tiles.some(t => t.layer === l)); // the land out to the horizon (tools/bake-far.py)
  return fromGrids([snowSmooth(layer(1)), layer(4), layer(10), ...far.map(l => layer(l))], far.map(l => { const g = layer(l, 'wood'); return { ...g, data: Uint8Array.from(g.data, v => v * 17) }; }));
}
/** The same world rebuilt from finished grids (the background builder uses this). */
export function fromGrids(grids, wilds = []) {
  const core = grids[0];
  const height = composite(grids);
  const normal = (x, z) => norm([height(x - 0.5, z) - height(x + 0.5, z), 1, height(x, z - 0.5) - height(x, z + 0.5)]);
  /** Unit [x, z] pointing downhill. */
  const downhill = (x, z) => { const gx = height(x - 6, z) - height(x + 6, z), gz = height(x, z - 6) - height(x, z + 6), l = Math.hypot(gx, gz); return l > 1e-4 ? [gx / l, gz / l] : [0, 1]; };
  const spawnAt = (x, z, name) => ({ name, x, z, heading: downhill(x, z), speed: 3 });
  return {
    name: 'Mt. Hood Meadows', grids, wilds, core, height, normal, downhill, spawnAt,
    surface: (x, z) => ({ h: height(x, z), f: null, off: 0 }),
    /** How much of the ground is forest (0..1) past the edge of the woodland map, seen from space. */
    wild: (x, z) => { const d = Math.max(Math.abs(x), Math.abs(z)), g = wilds.find((g, i) => d < g.x1 - g.cell * 2 || i === wilds.length - 1); return g ? sample(g, x, z) / 255 : 0; },
    featureNormal: [0, 1, 0], hop: () => false, speedLimit: 20,
    spawns: SPAWNS.map(s => spawnAt(s.x, s.z, s.name)),
    outOfBounds: p => Math.max(Math.abs(p[0]), Math.abs(p[2])) > 14500,
  };
}
