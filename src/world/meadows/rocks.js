// Boulders and outcrops breaking through the snow on steep ground beside the runs, never on them. Where they stand is worked
// out from the terrain alone, so it is the same every time; the big ones are solid. Drawn by rockView.js.
import { classifyRuns } from './runs.js';

const LO = -3000, HI = 2000, CELL = 8, W = (HI - LO) / CELL, STEP = 5, MAX = 7000;
const rand = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

// the snow shader's own noise and its test for bare rock (snowMaterial.js, rockAmount): rocks stand where the ground is painted as rock
const grid = (() => { const d = new Uint8Array(65536); let s = 1; for (let i = 0; i < d.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; d[i] = s >>> 24; } return d; })();
const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), at = (a, b) => grid[((j + b) & 255) * 256 + ((i + a) & 255)] / 255; return (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v; };
export const bareRock = (x, z, up) => { if (up >= 0.87) return 0; const t = Math.max(0, Math.min(1, (up - (noise(x * 0.07, z * 0.07) * 0.6 + noise(x * 0.45, z * 0.45) * 0.4 - 0.5) * 0.2 - 0.66) / 0.11)); return 1 - t * t * (3 - 2 * t); };

/** Rocks as { x, y, z, r (half width), tall, turn, kind, n: ground normal }. */
export function placeRocks(world, osm, lines) {
  const taken = new Uint8Array(W * W), mark = (x, z, r) => { for (let a = Math.floor((x - r - LO) / CELL); a <= (x + r - LO) / CELL; a++) for (let b = Math.floor((z - r - LO) / CELL); b <= (z + r - LO) / CELL; b++) if (a >= 0 && b >= 0 && a < W && b < W) taken[b * W + a] = 1; };
  const along = (pts, r) => pts.forEach(([x, z], i) => { const [u, w] = pts[Math.max(0, i - 1)], n = Math.ceil(Math.hypot(x - u, z - w) / 6) || 1; for (let k = 1; k <= n; k++) mark(u + (x - u) * k / n, w + (z - w) * k / n, r); });
  for (const r of classifyRuns(osm)) along(r.line, r.half + 9);
  const found = [], h = (x, z) => world.height(x, z), tilt = (x, z) => [(h(x + 3, z) - h(x - 3, z)) / 6, (h(x, z + 3) - h(x, z - 3)) / 6];
  const put = (x, z, r, kind, turn, rank) => { const [gx, gz] = tilt(x, z), l = Math.hypot(gx, 1, gz); found.push({ x, z, y: h(x, z) + r * 0.08, r, tall: r * (kind > 2 ? 0.95 : 0.8), turn: kind > 2 ? Math.atan2(-gx, -gz) + (turn - 0.5) * 0.5 : turn * 6.28, kind, n: [-gx / l, 1 / l, -gz / l], rank }); };
  const free = (x, z) => !taken[Math.floor((z - LO) / CELL) * W + Math.floor((x - LO) / CELL)];
  for (const l of lines) { along(Array.from({ length: Math.ceil(l.length / 10) + 1 }, (_, i) => { const c = l.centre(Math.min(l.length, i * 10)); return [c.x, c.z]; }), 14); for (const u of [0, l.length]) { const c = l.centre(u); mark(c.x, c.z, 55); } }
  for (const s of [...world.spawns, ...(lines[1] ? [lines[1].centre(180)] : [])]) { let { x, z } = s; mark(x, z, 30); for (let i = 0; i < 120; i++) { const d = world.downhill(x, z); if (!d) break; x += d[0] * 8; z += d[1] * 8; mark(x, z, 16); } } // the way down from where you start
  for (let i = 0; i < (HI - LO) / STEP; i++) for (let j = 0; j < (HI - LO) / STEP; j++) {
    const x = LO + (i + rand(i, j)) * STEP, z = LO + (j + rand(j, i + 9)) * STEP; if (!free(x, z)) continue;
    const g = world.normal(x, z), bare = bareRock(x, z, g[1]); if (bare < 0.35) continue;
    const steep = Math.hypot(...tilt(x, z)), patch = 0.5 + 0.5 * Math.sin(x * 0.031 + 1) * Math.cos(z * 0.037 - x * 0.016), want = bare * (0.1 + 0.75 * patch * patch), roll = rand(i + 31, j + 7); if (roll > want) continue;
    const big = rand(i + 5, j + 77), r = 0.45 + 3.8 * big ** 3.6, kind = steep > 0.95 && big > 0.6 ? 3 + Math.floor(rand(j, i) * 2) : Math.floor(rand(j, i) * 3);
    put(x, z, r, kind, rand(i, j + 3), roll / want);
  }
  return found.sort((a, b) => a.rank - b.rank).slice(0, MAX);
}
/** Did a point (world metres) run into one of the big ones? */
export function rockHit(rocks) {
  const C = 16, map = new Map(); for (const k of rocks) if (k.r > 0.9) for (const a of [-1, 1]) for (const b of [-1, 1]) { const key = Math.floor((k.x + a * k.r) / C) * 4096 + Math.floor((k.z + b * k.r) / C); const l = map.get(key) || []; if (!l.includes(k)) l.push(k); map.set(key, l); }
  return p => (map.get(Math.floor(p[0] / C) * 4096 + Math.floor(p[2] / C)) || []).some(k => (p[0] - k.x) ** 2 + (p[2] - k.z) ** 2 < (k.r * 0.8) ** 2 && p[1] < k.y + k.tall + 0.6);
}
