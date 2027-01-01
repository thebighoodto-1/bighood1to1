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
  daisy: { at: [-3, 107], ...turned(Math.atan2(-0.845, -0.535)), x0: -5, x1: 5, z0: -8, z1: 7, top: 5 },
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
export function stalls() {
  const list = []; let n = 0;
  for (let row = 0; row < 14; row++) for (let i = -18; i < 26; i++) {
    const s = i * 2.75, d = Math.floor(row / 2) * 17.5 + (row % 2) * 5.6, x = LOT.from[0] + LOT.along[0] * s + LOT.down[0] * d, z = LOT.from[1] + LOT.along[1] * s + LOT.down[1] * d, chance = Math.abs(Math.sin(n++ * 12.9898) * 43758.5453) % 1;
    const inside = x > 24 && x + z * 0.35 < 158 - (z < 20 ? (20 - z) * 0.9 : 0) && z > 4 + Math.max(0, 48 - x) * 0.9 && z < 128 - Math.max(0, 92 - x) * 0.75;
    if (!inside || Math.hypot(x - 68, z - 121) < 17 || i % 15 === 7 || chance < 0.16) continue;
    list.push({ x, z, turn: Math.atan2(LOT.down[0], LOT.down[1]) + (row % 2 ? Math.PI : 0) + (chance - 0.5) * 0.06, kind: Math.floor(chance * 97) % 3, paint: Math.floor(chance * 1009) });
  }
  return list;
}

/** What you can run into: fn(p) for a point in world metres. */
export function solid(ground) {
  const cars = stalls(), blocks = Object.values(BUILDINGS).map(b => ({ b, r: Math.hypot(Math.max(-b.x0, b.x1), Math.max(-b.z0, b.z1)) + 1 }));
  const wall = (x, z, m) => { for (const { b, r } of blocks) { if ((x - b.at[0]) ** 2 + (z - b.at[1]) ** 2 > r * r) continue; const [u, w] = into(b, x, z); if (u > b.x0 - m && u < b.x1 + m && w > b.z0 - m && w < b.z1 + m) return b; } return null; };
  const hit = p => {
    if (p[0] < -75 || p[0] > 190 || p[2] < -65 || p[2] > 150) return false;
    const b = wall(p[0], p[2], 0.35); if (b && p[1] < b.top) return true;
    if (p[0] < 20) return false;
    return cars.some(c => { const dx = p[0] - c.x, dz = p[2] - c.z; if (dx * dx + dz * dz > 7) return false; const s = Math.sin(c.turn), k = Math.cos(c.turn); return Math.abs(dx * k - dz * s) < 1.15 && Math.abs(dx * s + dz * k) < 2.5 && p[1] < ground(c.x, c.z) + 1.9; });
  };
  /** The nearest free spot to x, z: for landing or getting up where a building stands. */
  const free = (x, z) => { const b = wall(x, z, 1.5); if (!b) return [x, z]; const [u, w] = into(b, x, z), d = [[u - b.x0, [b.x0 - 2.5, w]], [b.x1 - u, [b.x1 + 2.5, w]], [w - b.z0, [u, b.z0 - 2.5]], [b.z1 - w, [u, b.z1 + 2.5]]].sort((p, q) => p[0] - q[0]); const n = d.map(q => out(b, ...q[1])).find(q => !wall(...q, 1)); return n || [x, z]; };
  return { hit, free, wall };
}
