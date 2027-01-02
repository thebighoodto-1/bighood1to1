// Where ropes and queue nets stand, from the lifts and runs alone: no DOM, so the tests can check that they block nothing.
// They give way: a skier passes through a rope or a net, as nothing here is meant to trap you.
import { solidsOf } from './lift/sites.js';
import { BUILDINGS, into } from './base/site.js';

const nearest = (runs, x, z, but) => { let best = Infinity; for (const r of runs) if (r !== but) for (let i = 1; i < r.line.length; i++) { const [ax, az] = r.line[i - 1], [bx, bz] = r.line[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t) - r.half); } return best; };
/** Metres from the middle of the closest run. */
const centre = (runs, x, z) => nearest(runs.map(r => ({ line: r.line, half: 0 })), x, z);
/** Keep the stretches of a line that are allowed and at least `least` points long. */
function pieces(pts, ok, least = 3) { const out = []; let now = []; for (const q of pts) { if (ok(q)) now.push(q); else { if (now.length >= least) out.push(now); now = []; } } if (now.length >= least) out.push(now); return out; }
const march = (a, b, step) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); return Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); };

/** Metres from a lift's line, seen from above. */
const beside = (l, x, z) => { const a = l.centre(0), t = Math.max(0, Math.min(l.length, (x - a.x) * a.fx + (z - a.z) * a.fz)); return Math.hypot(x - a.x - a.fx * t, z - a.z - a.fz * t); };
/** [{ kind: 'rope' | 'net' | 'bins', pts: [[x, z], ...] }]: a pole or post stands at every point. */
export function fenceLines(world, lines, runs) {
  const list = [];
  for (const l of lines) for (const top of l.count ? [false, true] : []) { // a lift that is gone has no queue
    const u = top ? l.length : 0, c = l.centre(u), d = top ? -1 : 1, fx = c.fx * d, fz = c.fz * d, at = ([x, z]) => [c.x + fz * x + fx * z, c.z - fx * x + fz * z], hall = !!l.spec.house, loop = l.spec.site === 'vista' && !top;
    const other = top ? -1 : 1, side = hall ? (top ? 11 : 12) : l.spec.site === 'hood' && !top ? 17 : !l.spec.fixed ? 13.5 : ['daisy', 'easy'].includes(l.spec.site) ? 12 : 9.5; // the side nobody boards or gets off on
    for (const p of pieces(march([other * side, -8], [other * (side + 1), 24], 4).map(at), ([x, z]) => centre(runs, x, z) > 8 && nearest(runs, x, z) > (top ? -6 : -99) && lines.every(o => o === l || beside(o, x, z) > 9))) list.push({ kind: 'rope', pts: p });
    if (top) continue;
    // the queue: lanes behind the station, open at both ends, wherever a whole set of them stands clear of the middle of every run
    const back = hall ? -34 : loop ? -46 : -24, blocks = solidsOf(l.spec, false), good = ([x, z]) => { const [u, w] = at([x, z]); return centre(runs, u, w) >= 9 && lines.every(o => o === l || beside(o, u, w) > 6) && !blocks.some(o => Math.abs(x - o.x) < o.w / 2 + 1.5 && Math.abs(z - o.z) < o.d / 2 + 1.5) && !Object.values(BUILDINGS).some(b => { const [p, q] = into(b, u, w); return p > b.x0 - 3 && p < b.x1 + 3 && q > b.z0 - 3 && q < b.z1 + 3; }); };
    const lanes = (x0, z0, n) => Array.from({ length: n }, (_, i) => march([x0 + i * 2.6, z0], [x0 + i * 2.6, z0 + 12 - (i % 2) * 2], 2)), spots = [5, 4, 3].flatMap(n => [0, 5, -5, 10, -10].flatMap(dz => [-7.5, -3, -12, 1, -16, 5].map(x0 => [hall ? x0 + 4.5 : x0, back + dz, n]))).filter(([, z]) => z + 12 < -7);
    const spot = spots.find(s => lanes(...s).flat().every(good)); if (spot) for (const pts of lanes(...spot)) list.push({ kind: 'net', pts: pts.map(at) });
    const bin = [[-11.5, 12], [11.5, 12], [-11.5, -8], [11.5, -8], [-15, 2], [15, 2], [-15, 20], [19, 20]].map(([x, z]) => hall ? [x > 0 ? x + 1 : x - 14, z] : [x, z]).map(([x, z]) => [[x, z], [x - 0.8, z + 0.3]]).find(p => p.every(good)); if (bin) list.push({ kind: 'bins', pts: bin.map(at) });
  }
  // along the top edge of a run, on its outer side, where no other run comes in
  runs.forEach((r, n) => {
    if (r.level === 'double' || !r.name) return; const line = world.height(...r.line[0]) >= world.height(...r.line.at(-1)) ? r.line : [...r.line].reverse(), s = n % 2 ? 1 : -1, pts = []; let run = 0;
    for (let i = 1; i < line.length && run < 130; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], l = Math.hypot(bx - ax, bz - az); if (!l) continue; for (let t = (6 - run % 6) % 6; t < l && run + t < 130; t += 6) if (run + t > 24) pts.push([ax + (bx - ax) * t / l - (bz - az) / l * s * (r.half + 2.5), az + (bz - az) * t / l + (bx - ax) / l * s * (r.half + 2.5)]); run += l; }
    for (const p of pieces(pts.filter((q, i) => !i || Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) > 1), ([x, z]) => nearest(runs, x, z) > 1.5 && lines.every(l => { const a = l.centre(0), b = l.centre(l.length); return beside(l, x, z) > 9 && Math.hypot(x - a.x, z - a.z) > 45 && Math.hypot(x - b.x, z - b.z) > 45; }), 5)) if (p.every((q, i) => !i || Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) < 9)) list.push({ kind: 'rope', pts: p });
  });
  return list;
}
