// The base area as plain numbers: where each building stands, what is solid, and which ground must stay free of trees.
// The lodges' footprints are read off the lidar (the bare patches left where the roofs were filtered out), the rest from photos.
// No DOM, no three.js: the builder thread's trees and the tests read this too.
import { HALLS } from '../lift/sites.js';

// Each building has its own frame: x0..x1 along its front, z0..z1 front to back with +z the side that faces the slopes.
const turned = a => ({ sin: Math.sin(a), cos: Math.cos(a), turn: a }), LODGE = turned(Math.atan2(-0.5, -0.866));
export const BUILDINGS = {
  hall: { at: [0, 0], ...LODGE, x0: -55, x1: -14, z0: -8, z1: 11, top: 9 }, // the glass-fronted lodge
  link: { at: [0, 0], ...LODGE, x0: -14, x1: -4, z0: -2, z1: 7, top: 4.4 },
  south: { at: [0, 0], ...LODGE, x0: -4, x1: 46, z0: -3, z1: 13, top: 11 }, // the long one with dormers
  sahale: { at: [0, 0], ...LODGE, x0: 27, x1: 52, z0: -34, z1: -10, top: 9 },
  daisy: { at: [-3, 107], ...turned(Math.atan2(-0.845, -0.535)), x0: -5, x1: 5, z0: -8, z1: 7, top: 5, porch: [3.5, 4.9] },
  rental: { at: [40, 105], ...turned(-3.05), x0: -15, x1: 15, z0: -6, z1: 6, top: 1 },
  tickets: { at: [68, 121], ...turned(-2.75), x0: -9, x1: 9, z0: -5, z1: 5, top: -5 },
  hutA: { at: [-13, -36], ...LODGE, x0: -3, x1: 3, z0: -2.2, z1: 2.2, top: 3 },
  hutB: { at: [-29, -25], ...LODGE, x0: -2.4, x1: 2.4, z0: -2, z1: 2, top: 4 },
};
/** Building coordinates to the world, and back. */
export const out = (b, x, z) => [b.at[0] + b.cos * x + b.sin * z, b.at[1] - b.sin * x + b.cos * z];
export const into = (b, px, pz) => { const dx = px - b.at[0], dz = pz - b.at[1]; return [b.cos * dx - b.sin * dz, b.sin * dx + b.cos * dz]; };
const corners = (b, m) => [[b.x0 - m, b.z0 - m], [b.x1 + m, b.z0 - m], [b.x1 + m, b.z1 + m], [b.x0 - m, b.z1 + m]].map(q => out(b, ...q));

/** Ground to keep free of trees: round every building, and round Cascade's two halls, which are bigger than an ordinary station. */
export function clearings(lines) {
  const list = Object.values(BUILDINGS).map(b => corners(b, 7));
  for (const line of lines) if (line.spec.house) for (const [u, h] of [[0, HALLS.lower], [line.length, HALLS.upper]]) {
    const c = line.centre(u), d = u ? -1 : 1, fx = c.fx * d, fz = c.fz * d;
    list.push([[h.x0 - 7, h.z0 - 8], [h.x1 + 7, h.z0 - 8], [h.x1 + 7, h.z1 + 8], [h.x0 - 7, h.z1 + 8]].map(([x, z]) => [c.x + fz * x + fx * z, c.z - fx * x + fz * z]));
  }
  return list;
}

// The car park: rows of stalls across a slope that falls gently to the south-east; lanes between every pair of rows.
const LOT = { along: [0.52, -0.854], down: [0.854, 0.52], from: [20, 58] };
const inLot = (x, z) => x > 24 && x + z * 0.35 < 158 - (z < 20 ? (20 - z) * 0.9 : 0) && z > 4 + Math.max(0, 48 - x) * 0.9 && z < 128 - Math.max(0, 92 - x) * 0.75 && Math.hypot(x - 68, z - 121) > 17;
const spot = (s, d) => [LOT.from[0] + LOT.along[0] * s + LOT.down[0] * d, LOT.from[1] + LOT.along[1] * s + LOT.down[1] * d];
/** The longest stretch inside the lot of the line `d` metres down it. */
const across = d => { let best = [], now = []; for (let s = -52; s <= 74; s += 2) { const q = spot(s, d); if (inLot(...q)) { now.push(q); if (now.length > best.length) best = now; } else now = []; } return best; };
/** Ploughed drive lanes, in the form of groomed runs, so the snow shader and the powder treat them as packed. */
export const lanes = () => Array.from({ length: 7 }, (_, i) => across(i * 17.5 + 11.55)).filter(l => l.length > 3).map(line => ({ name: 'Car park', level: 'green', groomed: true, gladed: false, half: 4.6, line }));
/** Ridges of ploughed snow between the noses of facing cars. */
export const ridges = () => Array.from({ length: 7 }, (_, i) => across(i * 17.5 + 2.8)).filter(l => l.length > 3);
export function stalls() {
  const list = []; let n = 0;
  for (let row = 0; row < 14; row++) for (let i = -18; i < 26; i++) {
    const r = Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1, q = Math.abs(Math.sin(n++ * 78.233 + 4) * 24634.6345) % 1, d = Math.floor(row / 2) * 17.5 + (row % 2) * 5.6 + (q - 0.5) * 0.5, [x, z] = spot(i * 2.75 + (r - 0.5) * 0.3, d);
    if (!inLot(x, z) || i % 15 === 7 || r < 0.15 || Math.sin(i * 0.7 + row * 2.1) * Math.sin(i * 0.23 + row) > 0.62) continue; // gaps, some of them whole stretches
    list.push({ x, z, turn: Math.atan2(LOT.down[0], LOT.down[1]) + ((row % 2) ^ (q > 0.8) ? Math.PI : 0) + (r - 0.5) * 0.08, kind: [0, 1, 1, 2, 3, 3, 3, 4, 4, 5, 0, 3][Math.floor(q * 997) % 12], paint: Math.floor(r * 1009), snow: (q * 13) % 1 < 0.45, box: (q * 29) % 1 < 0.22 });
  }
  return list;
}

const H = BUILDINGS.south, on = (x, z) => out(H, x, z); // the patio, in the long lodge's frame
/** Everything on the patio and round it as [what, x, z, turn, n], in world metres. */
export function furniture() {
  const list = [], t = H.turn;
  for (let i = 0; i < 12; i++) { const [x, z] = on(-1 + (i % 6) * 8.2 + (i > 5 ? 3.4 : 0), i > 5 ? 20.6 : 17.2); list.push(['table', x, z, t + Math.sin(i * 7) * 0.25, i]); }
  for (let i = 0; i < 9; i++) { const [x, z] = on(-50 + i * 4.3, 15.4); list.push(['rack', x, z, t, i]); } for (let i = 0; i < 5; i++) { const [x, z] = on(8 + i * 4.3, 24.2); list.push(['rack', x, z, t, i + 20]); }
  for (const [a, b, r] of [[-58, 17, 0.4], [-20, 30, 0], [14, 31, 0], [50, 22, -0.5], [-58, -16, 2.4], [-10, -14, 3]]) { const [x, z] = on(a, b); list.push(['pole', x, z, t + r, 0]); }
  list.push(['groomer', 22, 94, 2.2, 0], ['sled', 66, -22, 0.6, 0], ['sled', 64.2, -23.3, 0.75, 1], ['sled', -20, 91, 2.5, 2]); return list;
}
// half width, half length and height of what stands about, for running into
const SIZE = { table: [1, 0.85, 0.8], rack: [1.6, 0.5, 1.1], pole: [0.2, 0.2, 9], groomer: [2.2, 3.9, 3], sled: [0.6, 1.5, 1.1] };
/** Everything solid that is not a building or a car, as upright boxes: furniture, Sahale's roof piers, the hall's stair and canopy posts. */
export function obstacles(ground) {
  const list = furniture().map(([what, x, z, turn]) => ({ what, x, z, turn, w: SIZE[what][0], d: SIZE[what][1], top: ground(x, z) + SIZE[what][2] }));
  const put = (what, b, x, z, w, d, top) => { const [u, v] = out(b, x, z); list.push({ what, x: u, z: v, turn: b.turn, w, d, top }); }, { hall, sahale } = BUILDINGS;
  for (const x of [sahale.x0 - 2.6, sahale.x1 + 2.6]) for (const z of [-30, -14]) put('pier', sahale, x, z, 0.55, 0.55, 9);
  put('stair', hall, hall.x0 - 0.95, 5.3, 0.9, 4, 1.2); for (const x of [-37.4, -27.1]) put('post', hall, x, hall.z0 - 2.8, 0.1, 0.1, 2);
  return list.map(o => ({ ...o, sin: Math.sin(o.turn), cos: Math.cos(o.turn), r: Math.hypot(o.w, o.d) + 0.6 }));
}

/** What you can run into: fn(p) for a point in world metres. */
export function solid(ground, downhill) {
  const cars = stalls(), things = obstacles(ground), blocks = Object.values(BUILDINGS).map(b => ({ b, r: Math.hypot(Math.max(-b.x0, b.x1), Math.max(-b.z0, b.z1)) + 1 }));
  const wall = (x, z, m) => { for (const { b, r } of blocks) { if ((x - b.at[0]) ** 2 + (z - b.at[1]) ** 2 > r * r) continue; const [u, w] = into(b, x, z); if (u > b.x0 - m && u < b.x1 + m && w > b.z0 - m && w < b.z1 + m) return b; } return null; };
  const inPorch = (b, p) => { const [u, w] = into(b, p[0], p[2]); return Math.abs(u) < b.porch[0] && w > b.porch[1]; }; // the open mouth of a shed
  const hit = p => {
    if (p[0] < -75 || p[0] > 190 || p[2] < -65 || p[2] > 150) return false;
    const b = wall(p[0], p[2], 0.35); if (b && p[1] < b.top && !(b.porch && inPorch(b, p))) return true;
    for (const o of things) { const dx = p[0] - o.x, dz = p[2] - o.z; if (dx * dx + dz * dz < o.r * o.r && p[1] < o.top + 0.9 && Math.abs(dx * o.cos - dz * o.sin) < o.w + 0.3 && Math.abs(dx * o.sin + dz * o.cos) < o.d + 0.3) return true; }
    if (p[0] < 20) return false;
    return cars.some(c => { const dx = p[0] - c.x, dz = p[2] - c.z; if (dx * dx + dz * dz > 7) return false; const s = Math.sin(c.turn), k = Math.cos(c.turn); return Math.abs(dx * k - dz * s) < 1.15 && Math.abs(dx * s + dz * k) < 2.5 && p[1] < ground(c.x, c.z) + 1.9; });
  };
  /** The nearest free spot to x, z: for landing or getting up where a building stands. */
  const free = (x, z) => { const b = wall(x, z, 1.5); if (!b) return [x, z]; const [u, w] = into(b, x, z), d = [[u - b.x0, [b.x0 - 2.5, w]], [b.x1 - u, [b.x1 + 2.5, w]], [w - b.z0, [u, b.z0 - 2.5]], [b.z1 - w, [u, b.z1 + 2.5]]].sort((p, q) => p[0] - q[0]); const n = d.map(q => out(b, ...q[1])).find(q => !wall(...q, 1)); return n || [x, z]; };
  /** The nearest spot to stand up in: not in a wall, and with nothing in the way for the first 30 m down the hill. */
  const open = (x, z) => { for (let i = 0; i < 16; i++) { if (wall(x, z, 1) || hit([x, ground(x, z) + 1, z])) return false; const d = downhill?.(x, z); if (!d) return true; x += d[0] * 2; z += d[1] * 2; } return true; };
  const away = (x, z) => { if (x < -75 || x > 190 || z < -65 || z > 150 || open(x, z)) return [x, z]; for (let r = 2; r < 130; r += 2) for (let i = 0; i < 20; i++) { const u = x + Math.cos(i * 0.314) * r, w = z + Math.sin(i * 0.314) * r; if (open(u, w)) return [u, w]; } return free(x, z); };
  return { hit, free, away, wall };
}
