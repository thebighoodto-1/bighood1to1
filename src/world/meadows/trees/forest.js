// Where every tree stands: only in the woodland OpenStreetMap has mapped (natural=wood). Pure and deterministic, so the same
// square of mountain always grows the same forest.
import { clamp, smooth } from '../../../core/math.js';
import { classifyRuns, inPolygon, isDouble } from '../runs.js';

const ORIGIN_ELEV = 1640;
/** 1 = full forest, 0 = above the trees. Thins out around 7,000 ft (2,134 m). */
export const treeline = (elev, wobble) => 1 - smooth(clamp((elev + wobble - 1952) / 240, 0, 1));

/** How big the trees grow at a height above the sea: tall by the river, shorter all the way up. Fitted to real tree heights at Meadows
 *  (Meta and WRI's canopy height map, 2017-2020): the tallest in a 40 m square is about 89 ft low down, 70 at the lodge, 50 on top. */
const GROWTH = [[1310, 1.3], [1495, 1.07], [1675, 1], [1800, 0.8], [1900, 0.66], [2010, 0.64]]; // metres, times the usual size
export function growth(elev) {
  const i = GROWTH.findIndex(g => elev < g[0]); if (i < 1) return GROWTH[i < 0 ? GROWTH.length - 1 : 0][1];
  const [a, u] = GROWTH[i - 1], [b, v] = GROWTH[i]; return u + (v - u) * (elev - a) / (b - a);
}
export const TALLEST = 38; // metres: no tree stands higher above its foot

export const hash = (x, z, k = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(k + 1, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x, z, k) {
  const i = Math.floor(x), j = Math.floor(z), u = smooth(x - i), v = smooth(z - j);
  return (hash(i, j, k) * (1 - u) + hash(i + 1, j, k) * u) * (1 - v) + (hash(i, j + 1, k) * (1 - u) + hash(i + 1, j + 1, k) * u) * v;
}

export const STRIDE = 8; // x, y, z, height, width, rank, turn, kind
export function packTrees(list) {
  const out = new Float32Array(list.length * STRIDE);
  list.forEach((t, i) => out.set([t.x, t.y, t.z, t.h, t.w, t.rank, t.turn, t.kind], i * STRIDE));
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

const BAND = 32, TILE = 64;
/** "Is this spot inside any of these outlines?" Edges are sorted into strips, and the map into squares that remember the answer
 *  when no outline crosses them, because this is asked millions of times while the game loads. */
export function region(rings) {
  const shapes = rings.map(ring => {
    const bands = new Map(); let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [ax, az] = ring[i], [bx, bz] = ring[j];
      x0 = Math.min(x0, ax); x1 = Math.max(x1, ax); z0 = Math.min(z0, az); z1 = Math.max(z1, az);
      for (let k = Math.floor(Math.min(az, bz) / BAND); k <= Math.floor(Math.max(az, bz) / BAND); k++) (bands.get(k) || bands.set(k, []).get(k)).push(ax, az, bx, bz);
    }
    return { bands, x0, x1, z0, z1 };
  });
  const inside = (s, x, z) => {
    if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) return false;
    const e = s.bands.get(Math.floor(z / BAND)); let odd = false;
    for (let i = 0; e && i < e.length; i += 4) if ((e[i + 1] > z) !== (e[i + 3] > z) && x < e[i] + (e[i + 2] - e[i]) * (z - e[i + 1]) / (e[i + 3] - e[i + 1])) odd = !odd;
    return odd;
  };
  const crosses = (s, x, z) => { // could an edge run through the square at x, z?
    for (let k = Math.floor(z / BAND); k <= Math.floor((z + TILE) / BAND); k++) { const e = s.bands.get(k);
      for (let i = 0; e && i < e.length; i += 4) if (Math.min(e[i], e[i + 2]) <= x + TILE && Math.max(e[i], e[i + 2]) >= x && Math.min(e[i + 1], e[i + 3]) <= z + TILE && Math.max(e[i + 1], e[i + 3]) >= z) return true; }
    return false;
  };
  const cells = new Map(), look = (i, j) => {
    const x = i * TILE, z = j * TILE, near = [];
    for (const s of shapes) if (x <= s.x1 && x + TILE >= s.x0 && z <= s.z1 && z + TILE >= s.z0) { if (crosses(s, x, z)) near.push(s); else if (inside(s, x + TILE / 2, z + TILE / 2)) return true; }
    return near.length ? near : false;
  };
  const has = (x, z) => {
    const i = Math.floor(x / TILE), j = Math.floor(z / TILE), key = (i + 4096) * 8192 + j + 4096; let c = cells.get(key); if (c === undefined) cells.set(key, c = look(i, j));
    if (typeof c === 'boolean') return c; for (const s of c) if (inside(s, x, z)) return true; return false;
  };
  const touches = (x, z, size) => shapes.some(s => x < s.x1 && x + size > s.x0 && z < s.z1 && z + size > s.z0);
  return { has, touches };
}

export function createForest(world, osm) {
  const clear = corridors(), glades = corridors(), woods = region(osm?.woods || []), holes = region([...(osm?.holes || []), ...(osm?.clear || [])]), // clear = ground under buildings
    open = polygons(osm?.areas?.filter(a => !isDouble(a.difficulty)).map(a => a.line));
  for (const r of classifyRuns(osm)) if (r.level !== 'double') (r.gladed ? glades : clear).add(r.line, r.gladed ? r.half + 4 : 22); // double blacks keep every tree
  for (const l of osm?.lifts || []) {
    clear.add(l.line, 9);
    for (const [a, b] of [[l.line[0], l.line.at(-1)], [l.line.at(-1), l.line[0]]]) { // and room round the stations
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, at = s => [a[0] + (b[0] - a[0]) / d * s, a[1] + (b[1] - a[1]) / d * s];
      clear.add([at(-8), at(26)], 19);
    }
  }
  for (const s of world.spawns) clear.add(fallLine(world, s.x, s.z), osm?.runs?.length ? 14 : 30);
  const wooded = (x, z) => woods.has(x, z) && !holes.has(x, z);
  /** How full the woodland is here: clumps and small gaps, never bare. */
  const thickness = (x, z) => Math.max(0.7, smooth(clamp((noise(x / 140, z / 140, 3) * 0.65 + noise(x / 37, z / 37, 4) * 0.35 - 0.3) / 0.3, 0, 1)));

  /** Trees in one square. keep = share of them wanted; every level picks from the same trees, so far ones never move. */
  function trees(x0, z0, size, keep = 1) {
    const out = [], step = 6.4, n = Math.round(size / step);
    if (!woods.touches(x0, z0, size)) return out;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const i = Math.round(x0 / step) + c, j = Math.round(z0 / step) + r, rank = hash(i, j, 9);
      if (rank >= keep) continue;
      const x = x0 + (c + 0.1 + 0.8 * hash(i, j, 1)) * step, z = z0 + (r + 0.1 + 0.8 * hash(i, j, 2)) * step;
      if (!wooded(x, z)) continue;
      const y = world.height(x, z), elev = y + ORIGIN_ELEV;
      const line = treeline(elev, (noise(x / 180, z / 180, 7) - 0.5) * 170); if (line <= 0) continue;
      let density = thickness(x, z);
      if (glades.blocked(x, z, 0)) density *= 0.3; // a glade keeps about one tree in three
      if (hash(i, j, 3) > density * line) continue;
      if (Math.hypot(x, z) < 190 || clear.blocked(x, z, (noise(x / 23, z / 23, 5) - 0.5) * 14) || within(open, x, z)) continue;
      const gx = world.height(x + 3, z) - world.height(x - 3, z), gz = world.height(x, z + 3) - world.height(x, z - 3);
      if (Math.hypot(gx, gz) > 6) continue; // steeper than 45 degrees: rock and avalanche ground
      const stunted = 0.3 + 0.7 * line, old = 0.72 + 0.56 * noise(x / 210, z / 210, 11), tall = Math.min(TALLEST, (7 + 15 * hash(i, j, 4) ** 1.3) * growth(elev) * old * stunted); // old = older and younger stands
      out.push({ x, y: y - 0.3, z, h: tall, w: tall * (0.85 + 0.3 * hash(i, j, 5)), rank, turn: hash(i, j, 6) * 6.283, kind: Math.floor(hash(i, j, 8) * 3) });
    }
    return out.sort((a, b) => a.rank - b.rank); // so the thinned-out ones are at the end and can be left off
  }
  /** How thick the canopy is at a spot (0..1), by the same rules that place the trees. Paints distant forest onto the ground. */
  function cover(x, z, y) {
    if (Math.max(Math.abs(x), Math.abs(z)) > 15360) return world.wild?.(x, z) ?? 0;
    if (!wooded(x, z)) return 0;
    const line = treeline(y + ORIGIN_ELEV, (noise(x / 180, z / 180, 7) - 0.5) * 170); if (line <= 0) return 0;
    if (Math.hypot(x, z) < 190 || clear.blocked(x, z, 0) || within(open, x, z)) return 0;
    return thickness(x, z) * line * (glades.blocked(x, z, 0) ? 0.3 : 1);
  }
  return { trees, cover, height: world.height };
}
