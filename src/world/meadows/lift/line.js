import { clamp, smooth } from '../../../core/math.js';
import { stationHit } from './sites.js';
// A detachable chairlift as numbers: where the cable runs, where the towers stand, and where every chair is at any moment.
// Fast on the line, 1 m/s through the terminals.
export const STATION_SPEED = 1, HANG = 3.9;
const STATION = 14, ACCEL = 0.8, TOWER = 11.5, CLEAR = 7.2, LOAD = 9;

export function createLine(world, lift, spec) {
  const GAUGE = spec.gauge, ends = [lift.line[0], lift.line.at(-1)].map(p => world.height(p[0], p[1]));
  const flip = ends[0] > ends[1], run = lift.line.reduce((n, p, i) => i ? n + Math.hypot(p[0] - lift.line[i - 1][0], p[1] - lift.line[i - 1][1]) : 0, 0);
  const pylons = (lift.pylons || []).map(p => ({ ...p, s: flip ? run - p.s : p.s })).sort((a, b) => a.s - b.s);
  const pts = flip ? [...lift.line].reverse() : lift.line, at = [0]; // always from the bottom up
  for (let i = 1; i < pts.length; i++) at[i] = at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const length = at.at(-1);
  const seg = u => { let i = 1; while (i < pts.length - 1 && at[i] < u) i++; return i; };
  const centre = u => {
    const i = seg(u), a = pts[i - 1], b = pts[i], d = at[i] - at[i - 1] || 1, t = (u - at[i - 1]) / d;
    return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, fx: (b[0] - a[0]) / d, fz: (b[1] - a[1]) / d };
  };
  const ground = u => { const c = centre(u); return world.height(c.x, c.z); };

  // supports: flat cable through each terminal, towers from the map, plus more wherever the chairs would drag
  const low = ground(LOAD) + HANG + 0.62, high = ground(length - LOAD) + HANG + 0.62;
  const sup = [{ u: 0, y: low }, { u: 17, y: low }, { u: length - 17, y: high }, { u: length, y: high }];
  const tower = u => sup.push({ u, y: ground(u) + TOWER, tower: true });
  let last = 17;
  for (const p of pylons) if (p.s > 34 && p.s < length - 34 && p.s - last > 14) { tower(p.s); last = p.s; }
  if (!sup.some(s => s.tower && s.u < 60)) tower(38);
  if (!sup.some(s => s.tower && s.u > length - 46 && s.u < length - 26)) tower(length - 32);
  sup.sort((a, b) => a.u - b.u);
  const sagAt = (a, b, u) => { const t = (u - a.u) / (b.u - a.u); return a.y + (b.y - a.y) * t - 0.004 * (b.u - a.u) * 4 * t * (1 - t); };
  for (let n = 0; n < 40; n++) {
    let worst = null;
    for (let i = 1; i < sup.length; i++) {
      const a = sup[i - 1], b = sup[i];
      for (let u = a.u + 14; u < b.u - 14; u += 3) {
        const short = CLEAR - (sagAt(a, b, u) - ground(u));
        if (short > 0 && u > 30 && u < length - 30 && (!worst || short > worst.short)) worst = { u, short };
      }
    }
    if (!worst) break;
    tower(worst.u); sup.sort((a, b) => a.u - b.u);
  }
  while (sup.filter(s => s.tower).length < spec.towers) { // as many as the real one: fill the longest spans
    let gap = null;
    for (let i = 1; i < sup.length; i++) { const w = sup[i].u - sup[i - 1].u; if (sup[i].u > 30 && sup[i - 1].u < length - 30 && (!gap || w > gap.w)) gap = { w, u: (sup[i].u + sup[i - 1].u) / 2 }; }
    tower(gap.u); sup.sort((a, b) => a.u - b.u);
  }
  // the towers coming into the top stand tall enough that the rope arrives level, however steep the last pitch is
  for (const s of sup) if (s.tower && s.u > length - 75) s.y = Math.max(s.y, high + 0.3 - 0.06 * Math.max(0, length - 45 - s.u));
  const cableY = u => { let i = 1; while (i < sup.length - 1 && sup[i].u < u) i++; return sagAt(sup[i - 1], sup[i], u); };

  // the loop: up on the right-hand side, round the top wheel, down on the left, round the bottom wheel
  const half = Math.PI * GAUGE, total = 2 * length + 2 * half;
  const place = d => {
    d = ((d % total) + total) % total;
    let u, side, turn = null;
    if (d < length) { u = d; side = 1; }
    else if (d < length + half) { u = length; turn = (d - length) / GAUGE; }
    else if (d < 2 * length + half) { u = 2 * length + half - d; side = -1; }
    else { u = 0; turn = Math.PI + (d - 2 * length - half) / GAUGE; }
    const c = centre(u), rx = -c.fz, rz = c.fx;
    let ox, oz, fx, fz;
    if (turn == null) { ox = rx * side * GAUGE; oz = rz * side * GAUGE; fx = c.fx * side; fz = c.fz * side; }
    else {
      const co = Math.cos(turn), si = Math.sin(turn);
      ox = (rx * co + c.fx * si) * GAUGE; oz = (rz * co + c.fz * si) * GAUGE; fx = -rx * si + c.fx * co; fz = -rz * si + c.fz * co;
    }
    return { x: c.x + ox, y: cableY(u), z: c.z + oz, fx, fz, u, up: side === 1 && turn == null };
  };

  // speed along the loop: crawl in the terminals, accelerate out, brake in
  const speedAt = u => { const d = Math.min(u, length - u) - STATION; return d <= 0 ? STATION_SPEED : Math.min(spec.speed, Math.sqrt(STATION_SPEED ** 2 + 2 * ACCEL * d)); };
  const STEP = 0.5, times = [0];
  for (let d = 0; d < total; d += STEP) times.push(times.at(-1) + Math.min(STEP, total - d) / speedAt(place(d + STEP / 2).u));
  const period = times.at(-1), count = Math.round(period / spec.interval), gap = period / count;
  const distanceAt = t => {
    let lo = 0, hi = times.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (times[m] <= t) lo = m; else hi = m; }
    return Math.min(total, (lo + (t - times[lo]) / (times[hi] - times[lo] || 1)) * STEP);
  };
  /** Chair k at time `now` (seconds): position of its grip on the cable, heading, and which trip it is on. */
  const chair = (k, now) => {
    const t = now + k * gap, d = distanceAt(((t % period) + period) % period);
    return { ...place(d), trip: Math.floor(t / period), speed: speedAt(place(d).u) };
  };
  const towers = [], poles = [];
  const list = () => { const t = sup.filter(s => s.tower); towers.splice(0, Infinity, ...t); poles.splice(0, Infinity, ...t.map(s => ({ ...centre(s.u), top: s.y }))); };
  list();
  /** The ground stays as it is, so the rope moves instead: raise towers, or add one, until no chair touches the snow. */
  const settle = () => {
    const wide = spec.seats * 0.265 + 0.07, need = [];
    for (let u = 18; u <= length - 18; u++) { // the stations themselves sit on their own level pads
      const c = centre(u);
      let top = -Infinity;
      for (const side of [-GAUGE, GAUGE]) for (const o of [-wide, 0, wide]) top = Math.max(top, world.height(c.x - c.fz * (side + o), c.z + c.fx * (side + o)));
      need.push({ u, y: top + HANG + 0.55 + 1.3 * smooth(clamp((Math.min(u, length - u) - 16) / 20, 0, 1)) });
    }
    for (let n = 0; n < 200; n++) {
      let worst = null;
      for (let i = 1, k = 0; k < need.length; k++) {
        const { u, y } = need[k];
        while (i < sup.length - 1 && sup[i].u < u) i++;
        const short = y - sagAt(sup[i - 1], sup[i], u);
        if (short > 0.02 && (!worst || short > worst.short)) worst = { u, y, short, a: sup[i - 1], b: sup[i] };
      }
      if (!worst) break;
      const { u, y, short, a, b } = worst, t = (u - a.u) / (b.u - a.u);
      if (a.tower && b.tower && Math.min(u - a.u, b.u - u) < 8) { a.y += short; b.y += short; }
      else if (a.tower && t < 0.3) a.y += short / (1 - t);
      else if (b.tower && t > 0.7) b.y += short / t;
      else { sup.push({ u, y: Math.max(y + 0.1, ground(u) + 4), tower: true }); sup.sort((p, q) => p.u - q.u); }
    }
    list();
  };
  /** Did you ski into a tower, or something at a station? (Worked out on first use, once the station pads are level.) */
  let stations = null;
  const hit = p => (stations ||= stationHit({ spec, length, centre, ground, load: LOAD, unload: length - LOAD }))(p) || poles.some(t => (p[0] - t.x) ** 2 + (p[2] - t.z) ** 2 < 0.8 && p[1] < t.top);
  return { hit, settle, spec, name: lift.name, length, total, count, gap, period, supports: sup, towers, centre, ground, cableY, place, chair, load: LOAD, unload: length - LOAD };
}
