// Where every tree stands. Pure and deterministic: the same square of mountain always grows the same forest.
import { clamp, smooth } from '../../../core/math.js';

const FT4000 = 1219, ORIGIN_ELEV = 1640;
/** Deepest snow load high up, almost bare branches low down; starts whitening at 4,000 ft. */
export const snowLoad = elev => 0.08 + 0.6 * smooth(clamp((elev - FT4000) / 620, 0, 1));
/** 1 = full forest, 0 = above the trees. Thins out around 6,500 ft (1,981 m). */
export const treeline = (elev, wobble) => 1 - smooth(clamp((elev + wobble - 1800) / 240, 0, 1));

export const hash = (x, z, k = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(k + 1, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x, z, k) {
  const i = Math.floor(x), j = Math.floor(z), u = smooth(x - i), v = smooth(z - j);
  return (hash(i, j, k) * (1 - u) + hash(i + 1, j, k) * u) * (1 - v) + (hash(i, j + 1, k) * (1 - u) + hash(i + 1, j + 1, k) * u) * v;
}

export const STRIDE = 8; // x, y, z, height, width, snow, turn, kind
export function packTrees(list) {
  const out = new Float32Array(list.length * STRIDE);
  list.forEach((t, i) => out.set([t.x, t.y, t.z, t.h, t.w, t.snow, t.turn, t.kind], i * STRIDE));
  return out;
}

const CELL = 128;
/** Buckets of line segments to keep clear (runs and lifts), for fast "am I on a run?" tests. */
function corridors() {
  const map = new Map();
  const add = (line, half) => {
    for (let i = 0; i < line.length - 1; i++) {
      const [ax, az] = line[i], [bx, bz] = line[i + 1], seg = [ax, az, bx, bz, half];
      for (let i0 = Math.floor((Math.min(ax, bx) - half - 8) / CELL); i0 <= Math.floor((Math.max(ax, bx) + half + 8) / CELL); i0++)
        for (let j0 = Math.floor((Math.min(az, bz) - half - 8) / CELL); j0 <= Math.floor((Math.max(az, bz) + half + 8) / CELL); j0++) {
          const key = i0 + ',' + j0; (map.get(key) || map.set(key, []).get(key)).push(seg);
        }
    }
  };
  const blocked = (x, z, wobble) => {
    for (const [ax, az, bx, bz, half] of map.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) || []) {
      const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
      if (Math.hypot(x - ax - t * dx, z - az - t * dz) < half + wobble) return true;
    }
    return false;
  };
  return { add, blocked };
}

function inPolygon(p, x, z) {
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) inside = !inside;
  return inside;
}
const polygons = list => (list || []).map(p => ({ p, x0: Math.min(...p.map(q => q[0])), x1: Math.max(...p.map(q => q[0])), z0: Math.min(...p.map(q => q[1])), z1: Math.max(...p.map(q => q[1])) }));
const within = (list, x, z) => list.some(a => x >= a.x0 && x <= a.x1 && z >= a.z0 && z <= a.z1 && inPolygon(a.p, x, z));

/** Follow the fall line downhill from a point: a stand-in ski run until real ones are mapped. */
export function fallLine(world, x, z) {
  const line = [[x, z]]; let dir = world.downhill(x, z);
  for (let i = 0; i < 220 && world.height(x, z) + ORIGIN_ELEV > 1590; i++) {
    const d = world.downhill(x, z), l = Math.hypot(dir[0] * 2 + d[0], dir[1] * 2 + d[1]) || 1;
    dir = [(dir[0] * 2 + d[0]) / l, (dir[1] * 2 + d[1]) / l]; x += dir[0] * 16; z += dir[1] * 16; line.push([x, z]);
  }
  return line;
}

export function createForest(world, osm) {
  const clear = corridors(), woods = polygons(osm?.woods), open = polygons(osm?.areas?.map(a => a.line));
  for (const r of osm?.runs || []) clear.add(r.line, 22);
  for (const l of osm?.lifts || []) clear.add(l.line, 9);
  for (const s of world.spawns) clear.add(fallLine(world, s.x, s.z), osm?.runs?.length ? 14 : 30);
  if (!osm?.runs?.length) for (const [x, z] of [[-1700, -1500], [-900, -1900], [-500, -1300], [-1900, -900], [200, -1500]]) clear.add(fallLine(world, x, z), 22);

  /** Trees in one square. spacing = average gap, scale = how much each stands in for thinned neighbours. */
  function trees(x0, z0, size, spacing, scale) {
    const out = [], n = Math.round(size / spacing), step = size / n;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const i = Math.round((x0 + c * step) * 7), j = Math.round((z0 + r * step) * 7);
      const x = x0 + (c + 0.1 + 0.8 * hash(i, j, 1)) * step, z = z0 + (r + 0.1 + 0.8 * hash(i, j, 2)) * step;
      const y = world.height(x, z), elev = y + ORIGIN_ELEV;
      const line = treeline(elev, (noise(x / 180, z / 180, 7) - 0.5) * 170); if (line <= 0) continue;
      const stand = noise(x / 140, z / 140, 3) * 0.65 + noise(x / 37, z / 37, 4) * 0.35; // clumps and glades
      let density = smooth(clamp((stand - 0.3) / 0.3, 0, 1));
      if (woods.length && Math.max(Math.abs(x), Math.abs(z)) < 8000) density = within(woods, x, z) ? Math.max(density, 0.7) : density * 0.2;
      if (hash(i, j, 3) > density * line) continue;
      if (Math.hypot(x, z) < 190 || clear.blocked(x, z, (noise(x / 23, z / 23, 5) - 0.5) * 14) || within(open, x, z)) continue;
      const gx = world.height(x + 3, z) - world.height(x - 3, z), gz = world.height(x, z + 3) - world.height(x, z - 3);
      if (Math.hypot(gx, gz) > 6) continue; // steeper than 45 degrees: rock and avalanche ground
      const stunted = 0.3 + 0.7 * line, tall = (7 + 15 * hash(i, j, 4) ** 1.3) * stunted * (1 + (scale - 1) * 0.3);
      out.push({ x, y: y - 0.3, z, h: tall, w: tall * scale * (0.85 + 0.3 * hash(i, j, 5)), snow: snowLoad(elev), turn: hash(i, j, 6) * 6.283, kind: Math.floor(hash(i, j, 8) * 3) });
    }
    return out;
  }
  return { trees };
}
