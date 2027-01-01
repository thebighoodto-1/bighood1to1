// Where ropes and queue nets stand, from the lifts and runs alone: no DOM, so the tests can check that they block nothing.
// They give way: a skier passes through a rope or a net, as nothing here is meant to trap you.
const nearest = (runs, x, z, but) => { let best = Infinity; for (const r of runs) if (r !== but) for (let i = 1; i < r.line.length; i++) { const [ax, az] = r.line[i - 1], [bx, bz] = r.line[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t) - r.half); } return best; };
/** Keep the stretches of a line that are allowed and at least `least` points long. */
function pieces(pts, ok, least = 3) { const out = []; let now = []; for (const q of pts) { if (ok(q)) now.push(q); else { if (now.length >= least) out.push(now); now = []; } } if (now.length >= least) out.push(now); return out; }
const march = (a, b, step) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); return Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); };

/** [{ kind: 'rope' | 'net' | 'bins', pts: [[x, z], ...] }]: a pole or post stands at every point. */
export function fenceLines(world, lines, runs) {
  const list = [];
  for (const l of lines) for (const top of [false, true]) {
    const u = top ? l.length : 0, c = l.centre(u), d = top ? -1 : 1, fx = c.fx * d, fz = c.fz * d, at = ([x, z]) => [c.x + fz * x + fx * z, c.z - fx * x + fz * z], hall = !!l.spec.house, loop = l.spec.site === 'vista' && !top;
    const other = top ? -1 : 1, side = hall ? (top ? 11 : 12) : l.spec.site === 'hood' && !top ? 17 : 13.5; // the side nobody boards or gets off on
    for (const p of pieces(march([other * side, -8], [other * (side + 1), 24], 4).map(at), ([x, z]) => nearest(runs, x, z) > (top ? -6 : -99))) list.push({ kind: 'rope', pts: p });
    if (top) continue;
    const z0 = hall ? -34 : loop ? -46 : -24, x0 = hall ? -3 : -7.5; // the queue: four lanes behind the station, open at both ends
    for (let i = 0; i < 5; i++) list.push({ kind: 'net', pts: march([x0 + i * 2.6, z0], [x0 + i * 2.6, z0 + 12 - (i % 2) * 2], 2).map(at) });
    list.push({ kind: 'bins', pts: [[hall ? 10 : -11.5, z0 + 16], [hall ? 11 : -12.3, z0 + 16.3]].map(at) });
  }
  // along the top edge of a run, on its outer side, where no other run comes in
  runs.forEach((r, n) => {
    if (r.level === 'double' || !r.name) return; const line = world.height(...r.line[0]) >= world.height(...r.line.at(-1)) ? r.line : [...r.line].reverse(), s = n % 2 ? 1 : -1, pts = []; let run = 0;
    for (let i = 1; i < line.length && run < 130; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], l = Math.hypot(bx - ax, bz - az); if (!l) continue; for (let t = (6 - run % 6) % 6; t < l && run + t < 130; t += 6) if (run + t > 24) pts.push([ax + (bx - ax) * t / l - (bz - az) / l * s * (r.half + 2.5), az + (bz - az) * t / l + (bx - ax) / l * s * (r.half + 2.5)]); run += l; }
    for (const p of pieces(pts.filter((q, i) => !i || Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) > 1), ([x, z]) => nearest(runs, x, z) > 1.5 && lines.every(l => { const a = l.centre(0), b = l.centre(l.length), t = Math.max(0, Math.min(l.length, (x - a.x) * a.fx + (z - a.z) * a.fz)); return Math.hypot(x - a.x - a.fx * t, z - a.z - a.fz * t) > 9 && Math.hypot(x - a.x, z - a.z) > 45 && Math.hypot(x - b.x, z - b.z) > 45; }), 5)) if (p.every((q, i) => !i || Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) < 9)) list.push({ kind: 'rope', pts: p });
  });
  return list;
}
