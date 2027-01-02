// The floodlight as a picture from above, worked out once while the game loads: for every spot on and round the lit runs, which way the
// light comes from, how strong it is, its colour, and what the ground and the trees keep out. A hundred lamps then cost the graphics card two lookups.
import { thrown } from './lit.js';

export const FINE = 1.6, FAR = 105; // metres: one dot of the picture, how far a lamp is followed
/** n x m dots of [x, y, z, all]: light as an arrow towards where it comes from (its length = how much), and all of it together, from
 *  whatever side. hue: the same dots as [red, green, blue, all]. trees(x0, z0, size) lists the trees of a square. */
export function bakeGlow(height, lamps, trees) {
  const xs = lamps.map(l => l.x), zs = lamps.map(l => l.z), x0 = Math.min(...xs) - FAR, z0 = Math.min(...zs) - FAR, w = Math.ceil((Math.max(...xs) + FAR - x0) / FINE), h = Math.ceil((Math.max(...zs) + FAR - z0) / FINE), out = new Float32Array(w * h * 4), hue = new Float32Array(w * h * 4), high = new Float32Array(w * h).fill(NaN);
  const ground = (i, j) => { const k = j * w + i; return Number.isNaN(high[k]) ? (high[k] = height(x0 + (i + 0.5) * FINE, z0 + (j + 0.5) * FINE)) : high[k]; };
  const SQ = 64, squares = new Map(), near = (x, z) => { const key = `${x},${z}`; if (!squares.has(key)) squares.set(key, trees(x * SQ, z * SQ, SQ)); return squares.get(key); };
  const BINS = 720, turn = BINS / (2 * Math.PI), bins = Array.from({ length: BINS }, () => []);
  for (const l of lamps) {
    for (const b of bins) b.length = 0; // trees, by the direction they stand in: [distance, half width, foot, height]
    const own = l.power < 1 ? 7 : 4; for (let a = Math.floor((l.x - FAR) / SQ); a <= Math.floor((l.x + FAR) / SQ); a++) for (let b = Math.floor((l.z - FAR) / SQ); b <= Math.floor((l.z + FAR) / SQ); b++) for (const t of near(a, b)) {
      const dx = t.x - l.x, dz = t.z - l.z, d = Math.hypot(dx, dz), r = t.w * 0.13; if (d > FAR || d < own) continue; const at = Math.atan2(dz, dx), half = Math.asin(Math.min(1, r / d)); for (let k = Math.floor((at - half) * turn); k <= Math.ceil((at + half) * turn); k++) bins[(k + BINS * 2) % BINS].push([dx, dz, d, r, t.y, t.h]);
    }
    const R = Math.ceil(FAR / FINE), ci = Math.floor((l.x - x0) / FINE), cj = Math.floor((l.z - z0) / FINE);
    for (let j = Math.max(0, cj - R); j <= Math.min(h - 1, cj + R); j++) for (let i = Math.max(0, ci - R); i <= Math.min(w - 1, ci + R); i++) {
      const dx = x0 + (i + 0.5) * FINE - l.x, dz = z0 + (j + 0.5) * FINE - l.z, flat = Math.hypot(dx, dz); if (flat > FAR) continue; const y = ground(i, j) + 0.3, dy = y - l.y, d = Math.hypot(flat, dy);
      let e = thrown(l, dx / d, dy / d, dz / d, d) * (1 - Math.max(0, flat / FAR - 0.7) / 0.3); if (e < 0.004) continue;
      for (let t = 0.2; t < 0.97; t += Math.max(0.06, 2.5 / flat)) { const over = l.y + dy * t - ground(Math.floor((l.x + dx * t - x0) / FINE), Math.floor((l.z + dz * t - z0) / FINE)); if (over < 0.5) { e *= Math.max(0, over * 2); if (!e) break; } } // behind a rise
      if (e < 0.004) continue;
      for (const [tx, tz, td, r, foot, tall] of bins[Math.floor((Math.atan2(dz, dx) * turn + BINS * 2) % BINS)]) { if (td > flat - r - 1.2) continue; // (a tree does not shade its own foot: that side of it is seen lit)
        const side = Math.abs(dx * tz - dz * tx) / flat, up = (l.y + dy * td / flat - foot) / tall; if (up > 1) continue; const wide = r * Math.min(1, (1 - up) * 1.5 + 0.1), soft = 0.5 + (flat - td) * 0.02, s = Math.max(0, Math.min(1, (side - wide) / soft + 0.5)); e *= up < 0.06 ? 1 - 0.3 * (1 - s) : 0.16 + 0.84 * s; if (e < 0.004) break; }
      const k = (j * w + i) * 4; out[k] -= dx / d * e; out[k + 1] -= dy / d * e; out[k + 2] -= dz / d * e; out[k + 3] += e; hue[k] += l.hue[0] * e; hue[k + 1] += l.hue[1] * e; hue[k + 2] += l.hue[2] * e; hue[k + 3] += e;
    }
  }
  const read = from => (x, z) => { const u = (x - x0) / FINE - 0.5, v = (z - z0) / FINE - 0.5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j; if (i < 0 || j < 0 || i >= w - 1 || j >= h - 1) return [0, 0, 0, 0]; const k = (j * w + i) * 4; return [0, 1, 2, 3].map(c => (from[k + c] * (1 - a) + from[k + 4 + c] * a) * (1 - b) + (from[k + w * 4 + c] * (1 - a) + from[k + w * 4 + 4 + c] * a) * b); };
  return { x0, z0, w, h, cell: FINE, data: out, hue, at: read(out), hueAt: read(hue) };
}
