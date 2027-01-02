// Night skiing: which runs are lit, and where the floodlights stand. No DOM, no three.js, so the tests can check it.
// The map draws a run as a bare line, and lamps set along lines look like a runway. So the width is measured first: from the line out to
// the trees on both sides. All lit runs together make one lit area, and each lamp goes wherever it lights the most snow that is still
// dark: at the edge of the trees, on islands between runs, shared by neighbours, and never more of them than the area needs.
import { hash } from '../trees/forest.js';
import { HALLS } from '../lift/sites.js';
import { BUILDINGS, furniture, into } from '../base/site.js';

export const CELL = 4, REACH = 84, MAST = 17; // metres: the grid the lit area is drawn on, how far a lamp is useful, the usual mast
const WIDEST = 36, APART = 46; // half the widest lit band in open snow (all of it then comes near the 140 acres Meadows is said to light); least room between masts

/** The lit snow as a grid: for every run, out to the trees on each side. open(x, z) = no trees here. */
export function litArea(runs, open) {
  const lit = runs.filter(r => r.lit), xs = lit.flatMap(r => r.line.map(p => p[0])), zs = lit.flatMap(r => r.line.map(p => p[1])), m = WIDEST + 40;
  const x0 = Math.floor((Math.min(...xs) - m) / CELL) * CELL, z0 = Math.floor((Math.min(...zs) - m) / CELL) * CELL, w = Math.ceil((Math.max(...xs) + m - x0) / CELL), h = Math.ceil((Math.max(...zs) + m - z0) / CELL), cells = new Uint8Array(w * h);
  for (const r of lit) for (let i = 1; i < r.line.length; i++) {
    const [ax, az] = r.line[i - 1], [bx, bz] = r.line[i], l = Math.hypot(bx - ax, bz - az); if (!l) continue; const nx = -(bz - az) / l, nz = (bx - ax) / l;
    for (let t = 0; t < l; t += CELL * 0.7) for (const side of [-1, 1]) for (let d = 0, trees = 0; d <= WIDEST && trees < 3; d += CELL * 0.7) { // a few trees in a row are an edge, one alone is not
      const x = ax + (bx - ax) * t / l + nx * d * side, z = az + (bz - az) * t / l + nz * d * side; if (open(x, z)) { trees = 0; cells[Math.floor((z - z0) / CELL) * w + Math.floor((x - x0) / CELL)] = 1; } else trees++;
    }
  }
  return { x0, z0, w, h, cells, at: (x, z) => { const i = Math.floor((x - x0) / CELL), j = Math.floor((z - z0) / CELL); return i >= 0 && j >= 0 && i < w && j < h && cells[j * w + i] === 1; } };
}

// No two bulbs on the mountain are alike. Read off the owner's photo of Meadows at night: most are old amber and gold ones, then peach, and some plain
// white with a touch of violet. As real light (not screen colours), all equally bright to the eye.
const even = c => { const l = 0.3 * c[0] + 0.6 * c[1] + 0.1 * c[2]; return c.map(v => v / l * 0.9); };
export const BULBS = { amber: even([1, 0.46, 0.1]), gold: even([1, 0.6, 0.24]), peach: even([1, 0.74, 0.5]), white: even([1, 0.93, 0.85]), violet: even([1, 0.92, 1.02]) };
/** What lands on the snow is paler than the lamp looks: in the photo even the amber slopes are cream and peach where they are bright. */
const CAST = Object.fromEntries(Object.entries(BULBS).map(([k, c]) => [k, even(c.map((v, i) => v * 0.55 + [1, 0.84, 0.74][i] * 0.45))]));
/** Which bulb hangs at a spot: neighbours are often of one age, though never all of them. white: how much likelier a pale one is here. */
export function bulbAt(x, z, white = 0) {
  const block = hash(Math.floor((x + 40) / 190), Math.floor((z + 70) / 190), 31), own = hash(Math.round(x), Math.round(z), 32), v = block * 0.45 + own * 0.55 + white;
  return v < 0.33 ? 'amber' : v < 0.53 ? 'gold' : v < 0.68 ? 'peach' : v < 0.84 ? 'white' : 'violet';
}

const toLine = (line, x, z) => { let best = Infinity; for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return best; };
/** How well a mast lights snow d metres away. */
export const lights = d => 1 / (1 + (d / 48) ** 3.2);

/** What already carries lamps, on the photos: lift towers, the poles by two old stations and round the lodge. [{ x, z, y (the lamps), aim: [[x, z], ...] }] */
export function fittings(world, lines) {
  const list = [];
  for (const l of lines) { const { lamps } = l.spec, n = l.towers.length; if (!lamps || l.spec.retired) continue;
    l.towers.forEach((t, i) => { if (!(Array.isArray(lamps) ? lamps.includes(i) : i >= n - lamps)) return; const c = l.centre(t.u); for (const s of [-1, 1]) list.push({ x: c.x, z: c.z, y: t.y + 1.2, turn: Math.atan2(c.fx * s - c.fz * 0.5, c.fz * s + c.fx * 0.5), power: 0.55, on: 'tower', bulb: l.spec.fixed ? 'violet' : 'gold' }); }); }
  for (const l of lines) if (l.spec.site === 'buttercup') for (const [u, x, z] of [[0, -9.2, 0.4], [l.length, -6.5, -2]]) { const c = l.centre(u), d = u ? -1 : 1, fx = c.fx * d, fz = c.fz * d, px = c.x + fz * x + fx * z, pz = c.z - fx * x + fz * z; list.push({ x: px, z: pz, y: world.height(px, pz) + 8.6, turn: Math.atan2(fx, fz), power: 0.3, on: 'pole', bulb: 'white', glass: [[-0.5, -0.03, 0.13, -0.3, 0.35], [0.74, -0.03, 0.13, 0.3, 0.35]] }); } // (stations.js draws these)
  for (const [what, x, z, turn] of furniture()) if (what === 'pole') list.push({ x, z, y: world.height(x, z) + 9, turn, power: 0.3, on: 'pole', bulb: hash(Math.round(x), Math.round(z), 33) < 0.6 ? 'amber' : 'peach', glass: [-0.85, 0, 0.85].map(s => [s, -0.15, 0.2, 0, 0.5]) }); // glass: where each bulb of it is [to the side, up, ahead, turn, tilt]
  return list;
}

/** Every floodlight mast: [{ x, z, y (its foot), high, heads: [turn, ...] }]. */
export function placeFloods(world, runs, lines, cover) {
  const rider = lines.find(l => l.spec.map === 'Easy Rider'), easy = rider && [0, rider.length].map(u => { const c = rider.centre(u); return [c.x, c.z]; }); // (the lamps round Easy Rider are the pale ones)
  const wooded = (x, z) => cover(x, z, world.height(x, z)) > 0.3, area = litArea(runs, (x, z) => !wooded(x, z)), { x0, z0, w, h, cells } = area, high = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) high[j * w + i] = world.height(x0 + (i + 0.5) * CELL, z0 + (j + 0.5) * CELL);
  const near = (x, z, m) => runs.some(r => toLine(r.line, x, z) < m), inWay = (x, z) => lines.some(l => { const a = l.centre(0), b = l.centre(l.length); return toLine([[a.x, a.z], ...l.towers.map(t => { const c = l.centre(t.u); return [c.x, c.z]; }), [b.x, b.z]], x, z) < 11 || [a, b].some(e => Math.hypot(x - e.x, z - e.z) < (l.spec.house ? HALLS.lower.z1 + 12 : 24)); })
    || Object.values(BUILDINGS).some(b => { const [u, v] = into(b, x, z); return u > b.x0 - 5 && u < b.x1 + 5 && v > b.z0 - 5 && v < b.z1 + 5; }) || (x > 15 && x < 165 && z > 0 && z < 135); // (the car park)
  const need = Float32Array.from(cells, c => c), R = Math.ceil(REACH / CELL);
  /** Cells this mast lights, and by how much: what the ground hides stays dark. */
  const reach = (x, z, y) => { const out = [], ci = Math.floor((x - x0) / CELL), cj = Math.floor((z - z0) / CELL);
    for (let j = Math.max(0, cj - R); j <= Math.min(h - 1, cj + R); j++) for (let i = Math.max(0, ci - R); i <= Math.min(w - 1, ci + R); i++) {
      const k = j * w + i; if (!cells[k]) continue; const dx = x0 + (i + 0.5) * CELL - x, dz = z0 + (j + 0.5) * CELL - z, d = Math.hypot(dx, dz); if (d > REACH) continue; let seen = true;
      for (let t = 0.25; t < 0.95 && seen; t += 0.17) { const a = Math.floor((x + dx * t - x0) / CELL), b = Math.floor((z + dz * t - z0) / CELL); if (high[b * w + a] > y + (high[k] - y) * t + 0.5) seen = false; }
      if (seen) out.push(k, lights(d)); } return out; };
  // where a mast could stand: by the edge of the lit snow, out of everybody's way, on ground that can hold it
  const spots = [];
  for (let j = 3; j < h - 3; j++) for (let i = 3; i < w - 3; i++) {
    if (hash(i, j, 21) > 0.34) continue; let on = 0, all = 0; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { all++; on += cells[(j + b) * w + i + a]; }
    if (on < all * 0.25 || on > all * 0.72) continue;
    const x = x0 + (i + hash(i, j, 22)) * CELL, z = z0 + (j + hash(i, j, 23)) * CELL, y = world.height(x, z), n = world.normal(x, z); if (n[1] < 0.84 || near(x, z, 11) || inWay(x, z)) continue;
    const mast = MAST + (hash(i, j, 24) - 0.4) * 5; spots.push({ x, z, y, high: mast, sees: reach(x, z, y + mast), liked: 0.75 + 0.5 * hash(i, j, 25), gain: Infinity });
  }
  for (const f of fittings(world, lines)) { const s = reach(f.x, f.z, f.y); for (let i = 0; i < s.length; i += 2) need[s[i]] = Math.max(0, need[s[i]] - s[i + 1] * f.power); } // these light their part already
  const total = need.reduce((a, b) => a + b, 0), chosen = []; let left = total;
  const gainOf = s => { let g = 0; for (let i = 0; i < s.sees.length; i += 2) g += Math.min(need[s.sees[i]], s.sees[i + 1]); return g * s.liked; };
  while (left > total * 0.16 && chosen.length < 160) { // (some spots are simply liked better, or the spacing would be too even; a gain only ever shrinks, so an old figure below the best is not worth working out again)
    let best = null; for (const s of spots) { if (best && s.gain <= best.gain) continue; s.gain = gainOf(s); if (!best || s.gain > best.gain) best = s; }
    if (!best || best.gain < 95) break; // another mast would hardly add anything
    for (let i = 0; i < best.sees.length; i += 2) { const k = best.sees[i], g = Math.min(need[k], best.sees[i + 1] * 1.15); need[k] -= g; left -= g; }
    // turn its lamps to where the snow lies: the middle of it, and out to both sides
    const pull = [0, 0], ring = new Float32Array(12); for (let i = 0; i < best.sees.length; i += 2) { const k = best.sees[i], dx = x0 + (k % w + 0.5) * CELL - best.x, dz = z0 + (Math.floor(k / w) + 0.5) * CELL - best.z, d = Math.hypot(dx, dz); if (d < 8) continue; ring[Math.floor((Math.atan2(dx, dz) / (2 * Math.PI) + 1) * 12) % 12] += best.sees[i + 1]; pull[0] += dx / d * best.sees[i + 1]; pull[1] += dz / d * best.sees[i + 1]; }
    const heads = [], mean = ring.reduce((a, b) => a + b, 0) / 12, work = [...ring]; while (heads.length < 4) { let k = 0; for (let i = 1; i < 12; i++) if (work[i] + 0.5 * (work[(i + 1) % 12] + work[(i + 11) % 12]) > work[k] + 0.5 * (work[(k + 1) % 12] + work[(k + 11) % 12])) k = i; if (heads.length > 1 && work[k] < mean * 0.9) break; heads.push((k + 0.5) / 12 * 2 * Math.PI); for (const d of [-1, 0, 1]) work[(k + d + 12) % 12] *= d ? 0.35 : 0; }
    chosen.push({ x: best.x, z: best.z, y: best.y, high: best.high, heads, face: Math.atan2(...pull), bulb: bulbAt(best.x, best.z, easy && toLine(easy, best.x, best.z) < 190 ? 0.3 : 0) }); for (let i = spots.length - 1; i >= 0; i--) if (Math.hypot(spots[i].x - best.x, spots[i].z - best.z) < APART) spots.splice(i, 1);
  }
  return Object.assign(chosen, { area, lit: 1 - left / total });
}

const HEAD = 1.15; // radians: how wide one lamp throws
/** Every lamp as light: [{ x, y, z, power, hue: [r, g, b], beams: [[dx, dy, dz], ...] }]. Masts first, then what the lifts and the lodge carry. */
export function lampsOf(floods, fixed) {
  const beam = (turn, down) => [Math.sin(turn) * Math.cos(down), -Math.sin(down), Math.cos(turn) * Math.cos(down)];
  return [...floods.map(f => ({ x: f.x, y: f.y + f.high, z: f.z, power: 1, hue: CAST[f.bulb], bulb: f.bulb, beams: f.heads.map((t, i) => beam(t, 0.42 + 0.12 * (i % 2))) })), ...fixed.map(f => ({ x: f.x, y: f.y, z: f.z, power: f.on === 'pole' ? 0.42 : 0.5, hue: CAST[f.bulb], bulb: f.bulb, turn: f.turn, glass: f.glass, beams: [beam(f.turn, f.on === 'pole' ? 0.75 : 0.42)] }))];
}
/** Light from one lamp on something d metres off that faces it, in direction u from the lamp (a unit vector). */
export function thrown(lamp, ux, uy, uz, d) {
  let e = 0.035; for (const [x, y, z] of lamp.beams) { const c = x * ux + y * uy + z * uz; if (c > 0) { const a = Math.acos(Math.min(1, c)) / HEAD; e += a < 1 ? (1 - a * a) ** 2 : 0; } }
  return 2350 * lamp.power * Math.min(e, 1.35) / (d * d + 130);
}
