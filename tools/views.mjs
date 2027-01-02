// Viewpoints for shots.mjs. Each runs inside the page, gets `game`, and returns { eye, to, stand? } in world metres
// (x east, z south, y = elevation - 1640), or { ticks, step, each } to play instead of look.
const lift = (n, end, side, out, up, aim = 0) => `(g) => {
  const l = g.lifts.find(l => l.line.name === ${JSON.stringify(n)}).line, u = ${end} ? l.length : 0, c = l.centre(u), d = ${end} ? -1 : 1, y = l.cableY(u);
  const at = (a, b) => [c.x + c.fx * d * a - c.fz * d * b, c.z + c.fz * d * a + c.fx * d * b], [x, z] = at(${out}, ${side}), [tx, tz] = at(6, 0);
  return { eye: [x, Math.max(g.world.height(x, z) + 1.7, y + ${up}), z], to: [tx, y + ${aim}, tz] };
}`;
const tower = (n, i, out, side, up, aim) => `(g) => {
  const l = g.lifts.find(l => l.line.name === ${JSON.stringify(n)}).line, t = l.towers[${i}], c = l.centre(t.u), x = c.x + c.fx * ${out} - c.fz * ${side}, z = c.z + c.fz * ${out} + c.fx * ${side};
  return { eye: [x, t.y + ${up}, z], to: [c.x, t.y + ${aim}, c.z] };
}`;
const chair = (n, out, side, up) => `(g) => {
  const l = g.lifts.find(l => l.line.name === ${JSON.stringify(n)}), u = l.line.length * 0.4; g.look([0, 900, 0], [0, 0, 1]); g.tick(1);
  const c = l.chairs.filter(c => c.up).sort((a, b) => Math.abs(a.u - u) - Math.abs(b.u - u))[0];
  return { eye: [c.x + c.fx * ${out} - c.fz * ${side}, c.y + ${up}, c.z + c.fz * ${out} + c.fx * ${side}], to: [c.x, c.y - 2.4, c.z] };
}`;
/** A tree near a wanted elevation (feet), from `back` metres away in the clear; `over` metres above the snow. */
const grove = (feet, back, over, x0 = -1900, z0 = -1500) => `(g) => {
  const want = ${feet} * 0.3048 - 1640, all = [];
  for (let x = ${x0} - 1408; x < ${x0} + 1800; x += 128) for (let z = ${z0} - 1408; z < ${z0} + 1800; z += 128) if (Math.abs(g.world.height(x + 64, z + 64) - want) < 60) all.push(...g.woodland.trees(x, z, 128, 1));
  let best = null;
  for (const t of all.filter(t => Math.abs(t.y - want) < 6 && t.h > 7).sort((a, b) => a.rank - b.rank).slice(0, 250)) {
    const by = all.filter(o => o !== t && Math.hypot(o.x - t.x, o.z - t.z) < Math.min(${back}, 40) + 12);
    for (let a = 0; a < 6.28; a += 0.52) { const c = Math.cos(a), s = Math.sin(a), ex = t.x + c * ${back}, ez = t.z + s * ${back};
      const way = by.reduce((n, o) => { const u = (o.x - t.x) * c + (o.z - t.z) * s, v = Math.abs((o.z - t.z) * c - (o.x - t.x) * s); return n + (u > -1 && u < ${back} + 6 && v < 5 ? 1 : 0); }, 0);
      const sunny = c * -0.55 + s * 0.66, score = way * 10 - sunny - t.h * 0.05 - Math.min(6, by.length) * 0.3; if (!best || score < best.score) best = { t, ex, ez, score }; } }
  const { t, ex, ez } = best; return { eye: [ex, g.world.height(ex, ez) + ${over}, ez], to: [t.x, t.y + t.h * 0.42, t.z] };
}`;
/** Rocky ground near x, z from across the slope below it, wherever the ground leaves the view open. */
const outcrop = (x, z) => `(g) => {
  const h = g.world.height, y = h(${x}, ${z}) + 1; let best = null;
  for (let a = 0; a < 6.28; a += 0.2) for (const r of [22, 32]) { const ex = ${x} + Math.cos(a) * r, ez = ${z} + Math.sin(a) * r, ey = h(ex, ez) + 3; let gap = 9; for (let t = 0.15; t < 0.9; t += 0.05) gap = Math.min(gap, ey + (y - ey) * t - h(ex + (${x} - ex) * t, ez + (${z} - ez) * t)); const score = Math.min(gap, 1.5) * 10 - Math.abs(ey - y + 4) + (Math.cos(a) * -0.55 + Math.sin(a) * 0.66) * 4; if (!best || score > best.score) best = { score, eye: [ex, ey, ez], to: [${x}, y, ${z}] }; }
  return best;
}`;
/** Standing on the slope at x, z: look downhill (or turned by \`turn\` radians) from \`over\` metres up. */
const slope = (x, z, over, turn = 0, drop = 0.16, ahead = 12) => `(g) => {
  const d = g.world.downhill(${x}, ${z}), a = Math.atan2(d[1], d[0]) + ${turn}, y = g.world.height(${x}, ${z}), e = [Math.cos(a), Math.sin(a)];
  return { eye: [${x}, y + ${over}, ${z}], to: [${x} + e[0] * 100, y + ${over} - ${drop} * 100, ${z} + e[1] * 100], stand: [${x} + e[0] * ${ahead}, 0, ${z} + e[1] * ${ahead}] };
}`;
const run = (test, over, ahead = 14) => `(g) => {
  const r = g.runs.filter(r => ${test}).sort((a, b) => b.line.length - a.line.length)[0], i = r.line.length >> 1, [ax, az] = r.line[i - 1], [bx, bz] = r.line[i], s = g.world.height(ax, az) > g.world.height(bx, bz) ? 1 : -1, l = Math.hypot(bx - ax, bz - az) * s, f = [(bx - ax) / l, (bz - az) / l], y = g.world.height(ax, az);
  return { eye: [ax, y + ${over}, az], to: [ax + f[0] * 40, g.world.height(ax + f[0] * 40, az + f[1] * 40), az + f[1] * 40], stand: [ax + f[0] * ${ahead}, 0, az + f[1] * ${ahead}] };
}`;
/** Ski for real from a drop-in, holding keys, and photograph the chase view. */
const ski = (spawn, seconds, keys) => `(g) => { g.dropIn(g.world.spawns[${spawn}]); const k = ${JSON.stringify(keys)};
  return { ticks: ${seconds * 30}, step: 33, each: i => { if (i === 0) for (const c of k) dispatchEvent(new KeyboardEvent('keydown', { code: c })); if (i === ${seconds * 30 - 1}) for (const c of k) dispatchEvent(new KeyboardEvent('keyup', { code: c })); } }; }`;

/** The views on the loading screen: loading-shots.mjs photographs them and paint-loading.py paints them into public/art. `zoom` tightens the lens: the free camera keeps its own angle. */
const along = (n, u, side, up, au, aside, aup, zoom) => `(g) => { // u = share of the way up the lift, side = metres beside it
  const l = g.lifts.find(l => l.line.name === ${JSON.stringify(n)}).line, a = l.centre(0), b = l.centre(l.length), L = Math.hypot(b.x - a.x, b.z - a.z), f = [(b.x - a.x) / L, (b.z - a.z) / L];
  const p = (u, s, y) => { const x = a.x + f[0] * L * u + f[1] * s, z = a.z + f[1] * L * u - f[0] * s; return [x, g.world.height(x, z) + y, z]; }, to = p(${au}, ${aside}, 0); to[1] = ${aup};
  g.camera.zoom = ${zoom}; g.camera.updateProjectionMatrix(); return { eye: p(${u}, ${side}, ${up}), to, stand: p(${u} + 0.02, ${side} * 3, 0) };
}`;
const LOADING = {
  'load-cascade': along('Cascade Express', 1.02, -26, 9, 0, 60, 275, 1.12), 'load-vista': along('Vista Express', 0.97, 18, 10, 0.2, 5, 190, 1.45),
  'load-horizon': `(g) => { g.camera.zoom = 2.6; g.camera.updateProjectionMatrix(); return { eye: [-1400, g.world.height(-1400, -2500) + 60, -2500], to: [-2050, 380, 9000], stand: [-1360, 0, -2540] }; }`,
  'load-heather': `(g) => { const h = g.world.height, r = [906, -1531]; let [x, z] = r; // the floor of the canyon near here
    for (let i = 0; i < 40; i++) { let low = [x, z]; for (let a = 0; a < 6.28; a += 0.5) { const q = [x + 6 * Math.cos(a), z + 6 * Math.sin(a)]; if (Math.hypot(q[0] - r[0], q[1] - r[1]) < 150 && h(...q) < h(...low)) low = q; } [x, z] = low; }
    const y = h(x, z) + 14; g.camera.zoom = 1.35; g.camera.updateProjectionMatrix(); return { eye: [x, y, z], to: [-2200, y + (1560 - y) * 0.72, -4500], stand: [x + 30, 0, z + 30] }; }`,
};

// Every lift by day, at sunset and at night, with its terminal, a tower and chairs in one picture. From further back with a longer lens (`far`) or close by
// (`near`); top or bottom station; side = which side of the rope you stand on. [end, distance, side, zoom, up?, aim along the rope?, aim across?, aim height?]
const far = (end, side, zoom, up = 7, ao = 16, as = 2, au = 5) => [end, 78, 26 * side, zoom, up, ao, as * side, au], near = (end, side, zoom = 1.25, up = 4, ao = 13, as = -1, au = 6) => [end, 46, 20 * side, zoom, up, ao, as * side, au], back = (side, zoom, end = 0) => [end, -24, 16 * side, zoom, 6, 30, 3 * side, 7];
const PHOTOS = {
  mthood: ['Mount Hood Express', near(1, 1), far(0, -1, 2.3), near(1, -1)], star: ['Shooting Star Express', near(1, 1), far(1, -1, 2.2), far(0, -1, 2.3)],
  cascade: ['Cascade Express', near(1, -1), near(1, 1, 1.3), far(1, 1, 2.1)], hoodriver: ['Hood River Express', near(1, -1), far(1, 1, 2.2), far(0, -1, 2.2)],
  stadium: ['Stadium Express', far(0, 1, 2), far(0, -1, 2.1), far(1, 1, 2.2)], vista: ['Vista Express', near(1, 1, 1.1), far(0, -1, 2.1), far(1, -1, 1.9)],
  buttercup: ['Buttercup', far(1, -1, 2.3), far(0, 1, 2.3), far(0, -1, 2.3)], daisy: ['Daisy', near(1, 1, 1.25), far(0, 1, 2.1), far(1, -1, 1.9)],
  easyrider: ['Easy Rider', near(1, 1, 1.4), far(0, -1, 2.3), near(1, 1, 1.5)], heather: ['Heather', back(1, 1.3), far(1, -1, 2.3), back(-1, 1.3)],
  blue: ['Blue', back(1, 1.3), near(1, -1, 1.15), far(0, -1, 2.5)],
};
const photo = (n, [end, out, side, zoom, up, ao, as, au]) => `(g) => {
  const l = g.lifts.find(l => l.line.name === ${JSON.stringify(n)}), L = l.line, h = g.world.height, c = L.centre(${end} ? L.length : 0), d = ${end} ? -1 : 1, at = (a, b) => [c.x + c.fx * d * a - c.fz * d * b, c.z + c.fz * d * a + c.fx * d * b];
  const [x, z] = at(${out}, ${side}), [tx, tz] = at(${ao}, ${as}), [sx, sz] = at(${out} + ${Math.sign(out) * 12}, ${side} * 1.5), y = h(c.x, c.z); g.camera.zoom = ${zoom}; g.camera.updateProjectionMatrix();
  return { eye: [x, Math.max(h(x, z) + 2, y + ${up}), z], to: [tx, y + ${au}, tz], stand: [sx, 0, sz], lift: l, from: ${end} ? L.length - 27 : 27 }; }`;
for (const [k, [n, ...three]] of Object.entries(PHOTOS)) three.forEach((v, i) => { LOADING[`load-${k}-${['day', 'sunset', 'night'][i]}`] = photo(n, v); });

export const VIEWS = {
  // night skiing: use with --query sky=night
  'night-top': `(g) => { const l = g.lifts[0].line, c = l.centre(l.length - 60), x = c.x + c.fz * 45, z = c.z - c.fx * 45; return { eye: [x, g.world.height(x, z) + 9, z], to: [x - c.fx * 200, g.world.height(x, z) - 52, z - c.fz * 200], stand: [x - c.fx * 16 + c.fz * 6, 0, z - c.fz * 16 - c.fx * 6] }; }`,
  'night-run': `(g) => { const f = g.floods.map(f => ({ f, n: g.floods.filter(o => Math.hypot(o.x - f.x, o.z - f.z) < 200).length })).sort((a, b) => b.n - a.n)[6].f, h = g.world.height, a = f.face, x = f.x + Math.sin(a) * 30, z = f.z + Math.cos(a) * 30, d = g.world.downhill(x, z), e = [x - d[0] * 40, z - d[1] * 40]; return { eye: [e[0], h(...e) + 3, e[1]], to: [x + d[0] * 30, h(x + d[0] * 30, z + d[1] * 30), z + d[1] * 30], stand: [x - d[0] * 26, 0, z - d[1] * 26] }; }`,
  'night-mast': `(g) => { const f = g.floods[3], h = g.world.height, x = f.x + Math.sin(f.face) * 17 + Math.cos(f.face) * 9, z = f.z + Math.cos(f.face) * 17 - Math.sin(f.face) * 9; return { eye: [x, h(x, z) + 1.8, z], to: [f.x, f.y + f.high * 0.62, f.z], stand: [x + 5, 0, z + 9] }; }`,
  'night-glow': `(g) => { const f = g.floods.filter(f => f.bulb === 'amber' && f.heads.length > 1)[1], h = g.world.height, a = f.heads[0] + 0.45, x = f.x + Math.sin(a) * 34, z = f.z + Math.cos(a) * 34; return { eye: [x, h(x, z) + 2.2, z], to: [f.x, f.y + f.high * 0.6, f.z], stand: [x - Math.sin(a) * 12, 0, z - Math.cos(a) * 12] }; }`,
  'night-tower': `(g) => { const b = g.lifts[0].line.bulbs, [x, y, z, a, , c] = b[b.length - 4]; return { eye: [x + a * 13 + 3, y - 3.5, z + c * 13], to: [x, y - 0.5, z], stand: [x + a * 30, 0, z + c * 30] }; }`,
  'night-pole': `(g) => { const h = g.world.height; return { eye: [-7.6, h(-7.6, -44.3) + 2, -44.3], to: [2.32, h(2.32, -35.98) + 7, -35.98], stand: [-1.6, 0, -38.3] }; }`,
  'night-far': `(g) => { const x = -1250, z = -1750, y = g.world.height(x, z); return { eye: [x, y + 30, z], to: [-150, 120, -350], stand: [x + 20, 0, z + 20] }; }`,
  'night-lodge': `(g) => ({ eye: [150, g.world.height(150, -170) + 22, -170], to: [0, 2, 10], stand: [90, 0, -110] })`,
  'night-dark': ski(1, 3, []), 'night-ski': `(g) => { const r = g.runs.find(r => r.id === 'w100704920'), i = r.line.length >> 2, [x, z] = r.line[i], d = g.world.downhill(x, z); g.dropIn({ x, z, heading: d, speed: 12 }); return { ticks: 70, step: 33 }; }`,
  'night-head': `(g) => { const s = g.floods[5], x = s.x + Math.sin(s.face) * 22, z = s.z + Math.cos(s.face) * 22, d = g.world.downhill(x, z), y = g.world.height(x, z); return { eye: [x + d[0] * 0.5 - d[1] * 1.1, y + 1.75, z + d[1] * 0.5 + d[0] * 1.1], to: [x + 0.1, y + 1.45, z], stand: [x, 0, z] }; }`,
  'night-helmet': `(g) => { const s = g.floods[5], x = s.x + Math.sin(s.face) * 22, z = s.z + Math.cos(s.face) * 22, d = g.world.downhill(x, z), y = g.world.height(x, z); return { eye: [x + d[0] * 2.3 + 0.9, y + 1.55, z + d[1] * 2.3 - 0.5], to: [x, y + 1.35, z], stand: [x, 0, z] }; }`,
  // must come first: the others leave the free camera on
  skiing: ski(1, 3, ['KeyD']),
  vista: slope(-1400, -2100, 3, 0, 0.12), across: slope(-1200, -1500, 3, 0.9, 0.05), summit: slope(-1200, -1500, 3, 3.14, -0.25),
  'woods-above': `(g) => { const r = g.runs.filter(r => r.level === 'black' && !r.groomed).sort((a, b) => b.line.length - a.line.length)[0], [x, z] = r.line[(r.line.length >> 1) - 1]; return { eye: [x, g.world.height(x, z) + 170, z + 60], to: [x, g.world.height(x, z), z] }; }`,
  groomed: run('r.groomed && r.level === "blue"', 1.8), ungroomed: run('r.level === "black" && !r.groomed', 1.8), powder: run('r.level === "double"', 1.8),
  'trees-5600': grove(5600, 14, 1.8), 'trees-5950': grove(5950, 14, 1.8), 'trees-5800': grove(5800, 14, 1.8), 'trees-6200': grove(6200, 14, 1.8), 'trees-6400': grove(6400, 14, 1.8), 'trees-6600': grove(6600, 14, 1.8), 'trees-6800': grove(6800, 14, 1.8),
  'tree-close': grove(5900, 5, 1.7), 'forest-mid': grove(6400, 150, 45), 'forest-far': grove(6400, 900, 260), 'forest-wide': grove(6200, 3000, 700),
  'mthood-bottom': lift('Mount Hood Express', 0, 17, 24, -2), 'mthood-top': lift('Mount Hood Express', 1, 17, 24, 2), 'star-bottom': lift('Shooting Star Express', 0, 17, 24, -2), 'star-top': lift('Shooting Star Express', 1, 17, 24, 2),
  'cascade-bottom': lift('Cascade Express', 0, 20, 28, 1), 'cascade-top': lift('Cascade Express', 1, 20, 28, 1), 'hoodriver-bottom': lift('Hood River Express', 0, 17, 24, -2), 'hoodriver-top': lift('Hood River Express', 1, 17, 24, 2),
  'stadium-bottom': lift('Stadium Express', 0, 17, 24, -2), 'stadium-top': lift('Stadium Express', 1, 17, 24, 2), 'vista-bottom': lift('Vista Express', 0, 17, 24, -2), 'vista-top': lift('Vista Express', 1, 17, 24, 2),
  'mthood-tower': tower('Mount Hood Express', 5, 7, 7, 1.5, -1), 'star-tower': tower('Shooting Star Express', 5, 7, 7, 1.5, -1), 'cascade-tower': tower('Cascade Express', 5, 7, 7, 1.5, -1), 'hoodriver-tower': tower('Hood River Express', 5, 7, 7, 1.5, -1), 'stadium-tower': tower('Stadium Express', 3, 7, 7, 1.5, -1), 'vista-tower': tower('Vista Express', 5, 7, 7, 1.5, -1),
  'mthood-chair': chair('Mount Hood Express', 4, 3, -2), 'star-chair': chair('Shooting Star Express', 4, 3, -2), 'cascade-chair': chair('Cascade Express', 4, 3, -2), 'hoodriver-chair': chair('Hood River Express', 4, 3, -2), 'stadium-chair': chair('Stadium Express', 4, 3, -2), 'vista-chair': chair('Vista Express', 4, 3, -2),
  'vista-loop': lift('Vista Express', 0, 20, -38, -1, -2), 'vista-hut': lift('Vista Express', 1, 20, 30, -1, -3), 'star-far': tower('Shooting Star Express', 6, -120, 30, 4, -6), 'riders': chair('Shooting Star Express', 3, 1.5, -2.2), 'riders-six': chair('Mount Hood Express', 3.4, -2, -2.3),
  'rocks-a': outcrop(1440, -2960), 'rocks-b': outcrop(1200, -800), 'rocks-c': outcrop(574, -1788), 'rocks-d': outcrop(-1760, 80), 'rocks-e': outcrop(-520, -2693),
  'queue-star': `(g) => { const l = g.lifts[1].line, c = l.centre(0), at = (x, z) => [c.x + c.fz * x + c.fx * z, c.z - c.fx * x + c.fz * z], [x, z] = at(-14, -32), [u, w] = at(0, -8); return { eye: [x, g.world.height(x, z) + 2.6, z], to: [u, g.world.height(u, w) + 1.5, w] }; }`,
  'rope-line': `(g) => { const l = g.lifts[1].line, c = l.centre(0), at = (x, z) => [c.x + c.fz * x + c.fx * z, c.z - c.fx * x + c.fz * z], [x, z] = at(18, -12), [u, w] = at(12, 10); return { eye: [x, g.world.height(x, z) + 1.7, z], to: [u, g.world.height(u, w) + 1.2, w] }; }`,
  'trail-sign': `(g) => { const r = g.runs.filter(r => r.name && r.level !== 'double' && r.half)[${0}], line = g.world.height(...r.line[0]) >= g.world.height(...r.line.at(-1)) ? r.line : [...r.line].reverse(), [a, b] = line, l = Math.hypot(b[0] - a[0], b[1] - a[1]), f = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { eye: [a[0] - f[1] * 11, g.world.height(a[0] - f[1] * 11, a[1] + f[0] * 11) + 2, a[1] + f[0] * 11], to: [a[0] + f[0] * 6 - f[1] * 11, g.world.height(a[0] + f[0] * 6 - f[1] * 11, a[1] + f[1] * 6 + f[0] * 11) + 1.8, a[1] + f[1] * 6 + f[0] * 11] }; }`,
  'rope-far': `(g) => ({ eye: [-14, g.world.height(-14, 90) + 2.4, 90], to: [-60, 30, -300] })`, 'ridge-end': `(g) => ({ eye: [23.9, g.world.height(23.9, 84.9) + 2, 84.9], to: [31.6, g.world.height(31.6, 77.9), 77.9] })`, 'bolts': `(g) => { const c = g.lifts[2].line.centre(8.5), x = c.x - c.fx * 5 - c.fz * 2, z = c.z - c.fz * 5 + c.fx * 2; return { eye: [x, g.world.height(x, z) + 1.6, z], to: [c.x, g.world.height(c.x, c.z) + 0.6, c.z] }; }`,
  'base-hall': `(g) => ({ eye: [14, g.world.height(14, -66) + 3, -66], to: [16, 2, -10] })`, 'base-south': `(g) => ({ eye: [-44, 3.6, -26], to: [-14, 3, 6] })`, 'base-lot': `(g) => ({ eye: [62, g.world.height(62, 34) + 2.2, 34], to: [0, 0, 22] })`, 'base-cars': `(g) => ({ eye: [47, g.world.height(47, 44) + 1.8, 44], to: [120, -11, 62] })`,
  lodge: `(g) => ({ eye: [110, g.world.height(110, 130) + 22, 130], to: [-10, g.world.height(-10, -10) + 5, -10] })`, 'lodge-snow': `(g) => ({ eye: [30, g.world.height(30, -95) + 2, -95], to: [0, g.world.height(0, 0) + 6, 0] })`,
  ...LOADING, // last: their zoom stays on
};

// the older lifts: each station from the side you board or leave on, from the other side, from behind and from under the rope; then a tower head and a chair
const old = (k, n, i) => { for (const [e, t] of [['bottom', 0], ['top', 1]]) Object.assign(VIEWS, { [`${k}-${e}`]: lift(n, t, t ? -13 : 13, 20, 0, -1.5), [`${k}-${e}-2`]: lift(n, t, t ? 14 : -14, 15, 0, -1.5), [`${k}-${e}-3`]: lift(n, t, 7, -15, 0, -1), [`${k}-${e}-4`]: lift(n, t, 0.6, 30, -1, -1) }); VIEWS[`${k}-tower`] = tower(n, i, 7, 5, 0.5, -1); VIEWS[`${k}-tower-2`] = tower(n, i, 16, 9, -5, -3.5); VIEWS[`${k}-chair`] = chair(n, 3.6, 2.6, -1.4); VIEWS[`${k}-chair-2`] = chair(n, -3.4, 2.4, -1.4); };
for (const [k, n, i] of [['butter', 'Buttercup', 2], ['daisy', 'Daisy', 5], ['easy', 'Easy Rider', 5], ['heather', 'Heather', 6], ['blue', 'Blue', 9]]) old(k, n, i);
VIEWS['blue-brow'] = tower('Blue', 24, -6, -34, 2, -3); VIEWS['blue-ramp'] = lift('Blue', 1, -26, 2, 3, -3); VIEWS['blue-brow-2'] = tower('Blue', 27, 14, 7, 3, -5); VIEWS['butter-carpet'] = lift('Buttercup', 0, 7, -12, 0, -3);
