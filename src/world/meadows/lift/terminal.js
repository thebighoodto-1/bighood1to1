// The stations, in terminal coordinates: the bull wheel at z = 0, +z towards the line, y = 0 at the rope.
// Each lift's own make: Poma Challenger (smoked dome on a white ribbed skirt: Shooting Star, Hood River), Leitner-Poma LPA
// (glazed barrel on curved silver sides: Mt. Hood, Stadium), Poma Omega (barrel on a square ribbed skirt: Vista),
// and Cascade's low steel box, which stands inside a building (halls.js).
// The chairs' hangers run through a slot in the floor; the end facing the line is open, with the big sheave frame in front.
import * as THREE from 'three';
import { look, built } from '../kit/build.js';
import { board, words, notice, liftBoard } from '../kit/signs.js';
import { sheaves } from './tower.js';
import { siteOf, canopyPosts, loopPosts } from './sites.js';
import { lowerHall, upperHall, farHall } from './halls.js';

const STEEL = look('galv', 0xc2c8cb, { snow: 0.3 }), FRAME = look('paint', 0x858f94, { snow: 0.3 }), DIM = look('paint', 0x777f84, { light: 0.5 }), DARK = look('paint', 0x24282b), BLACK = look('paint', 0x101214, { light: 0.35 }), TYRE = look('rubber', 0x1b1c1e, { light: 0.6 }),
  CONCRETE = look('concrete', 0xffffff, { snow: 0.7 }), GRATE = look('grate', 0xc4cacd), SNOW = look('snow'), GLASS = look('glass', 0x2c3033), BOLT = look('galv', 0x8f9598), UNDER = look('seam', 0xb9c0c3, { light: 0.55 });
const END = 15.3, KNEE = 17; // where the hood stops; where the rope leaves the level

const SILVER = look('paint', 0x979ea2), SAGE = look('paint', 0x87938f, { snow: 0.3 });
const STYLES = {
  challenger: { R: 4.4, skirt: look('rib', 0xd6d8d6), lip: look('paint', 0x7f8a91, { light: 0.85 }), glaze: look('glass', 0x1b1918), rib: look('paint', 0x3a3a3a, { snow: 0.25 }), crown: look('rib', 0x3a3c3e, { snow: 0.7 }), panels: 10, dome: true, top: 4.3, tint: 0x828d93 },
  lpa6: { R: 5.3, skirt: SILVER, lip: SILVER, glaze: look('glass', 0x5d4a40), rib: look('paint', 0x6b625c, { snow: 0.3 }), rim: SAGE, panels: 18, curved: true, top: 4.15, wood: true, tint: 0x808b8a },
  lpa: { R: 4.85, skirt: look('paint', 0x9ba3a8), lip: look('paint', 0x9ba3a8), glaze: look('glass', 0x1d2227), rib: look('paint', 0x9ca5a9, { snow: 0.3 }), rim: SAGE, panels: 15, curved: true, top: 4.2, tint: 0x7c8386 },
  omega: { R: 4.75, skirt: look('rib', 0xd2d5d5), lip: look('paint', 0xa9b0b3, { light: 0.85 }), glaze: look('glass', 0x2b2725), rib: look('paint', 0x595e60, { snow: 0.3 }), rim: look('paint', 0xc9cdcd, { snow: 0.3 }), cap: look('paint', 0x8c755a, { snow: 0.4 }), panels: 16, narrow: 0.94, top: 3.75, tint: 0x87929a },
  box: { R: 4.3, top: 2.3, skirt: look('rib', 0x85939e), lip: look('paint', 0x77838c, { light: 0.8 }), tint: 0x8b959b },
};

/** Plan outline of a hood at one height: from the line end along the left side, round the bull wheel end, back along the right. */
function outline(w, back, r, front, y, n) {
  const out = [[-w, y, front], [-w, y, back + r]];
  for (let i = 1; i < n; i++) { const a = Math.PI / 2 * i / n; out.push([-w + r - r * Math.cos(a), y, back + r - r * Math.sin(a)]); }
  out.push([-w + r, y, back], [w - r, y, back]);
  for (let i = 1; i < n; i++) { const a = Math.PI / 2 * (1 - i / n); out.push([w - r + r * Math.cos(a), y, back + r - r * Math.sin(a)]); }
  out.push([w, y, back + r], [w, y, front]); return out;
}

/** The hood, its floor and everything inside. slope = how steeply the rope leaves at the line end. */
function hood(k, st, G, lod, { ring, panels = st.panels }) {
  const { R } = st, back = -R + 0.1, n = lod ? 3 : 8, FLOOR = -0.42, seal = 1.5, slot = G + 0.66;
  // soffit, lip and skirt: one skin from the slot outwards and up
  if (st === STYLES.box) return casing(k, st, slot, lod);
  const inner = outline(slot, -slot, slot, END, FLOOR, n), rc = st.dome ? 2.3 : st === STYLES.box ? 1.7 : 0.06;
  const bands = st.curved ? [[R - 0.95, 0.4, FLOOR], [R - 0.5, 0.2, -0.24], [R - 0.18, 0.08, 0.2], [R - 0.03, 0.01, 0.8], [R, 0, seal]] : st.dome ? [[R - 0.72, 0.72, FLOOR], [R, 0, 0.14], [R, 0, seal]] : [[R - 0.3, 0.3, FLOOR], [R, 0, -0.24], [R, 0, seal]];
  const rows = bands.map(([w, e, y]) => outline(w, back + e, Math.min(rc, w - 0.1), END, y, n));
  k.skin(st.lip, [inner, rows[0]], { inside: BLACK, swap: true });
  if (st.curved) k.skin(st.skirt, rows, { inside: BLACK, swap: true }); else { k.skin(st.lip, rows.slice(0, 2), { inside: BLACK, swap: true }); k.skin(st.skirt, rows.slice(1), { inside: BLACK, swap: true }); }
  if (!lod) { // panel joints and the drip edge along the top of the skirt
    for (const [o, r, lk] of [[rows.at(-1), 0.045, st.lip], [rows[st.curved ? 0 : 1], 0.03, st.lip]]) k.pipe(lk, o, r, { sides: 5, round: 0.01, steps: 1 });
    k.both(() => { for (let z = back + 3; z < END; z += 3.3) k.box(DARK, 0.012, seal - 0.42, 0.02, R + 0.004, (seal + 0.42) / 2, z); });
  }
  const W = R * (st.narrow || 1), H = st.top - seal, N = lod ? 5 : 10, arc = a => [W * Math.cos(a), seal + H * Math.sin(a)], CROWN = 1.25;
  if (st.dome) { // smoked glass leaning in all round, under a ribbed roof strip
    const last = Math.acos(CROWN / R), glass = Array.from({ length: N + 1 }, (_, i) => { const a = last * i / N, [w, y] = arc(a); return outline(w, back + 3.1 * (1 - Math.cos(a)) * 1.25, Math.max(0.3, 2.3 * Math.cos(a)), END, y, n); });
    k.skin(st.glaze, glass, { inside: BLACK, swap: true });
    const rib = pts => k.pipe(st.rib, pts, 0.04, { sides: lod ? 3 : 5, round: 0.02, steps: 1 });
    for (let j = 0; j <= panels; j++) { const z = 0.4 + (END - 0.4) * j / panels; for (const s of [-1, 1]) rib(Array.from({ length: N + 1 }, (_, i) => { const [w, y] = arc(last * i / N); return [s * (w + 0.01), y + 0.01, z]; })); }
    if (!lod) for (const c of [1 + (n >> 1), n + 1, n + 2, n + 2 + (n >> 1)]) rib(glass.map(o => o[c]));
    const y = arc(last)[1], z0 = back + 2.2, z1 = END + 0.75, L = z1 - z0, mid = (z0 + z1) / 2;
    k.skin(st.crown, [z0, z1].map(z => [[-CROWN - 0.25, y - 0.06, z], [-CROWN * 0.6, y + 0.22, z], [0, y + 0.3, z], [CROWN * 0.6, y + 0.22, z], [CROWN + 0.25, y - 0.06, z]]), { inside: DARK }); // ribs run across
    k.box(st.crown, 2 * CROWN, 0.2, 0.05, 0, y + 0.1, z0 + 0.05); if (!lod) { for (const q of [0.2, 0.5, 0.8]) k.box(DARK, 0.9, 0.16, 1.3, 0, y + 0.34, z0 + L * q, 0.03); k.rod(STEEL, [0.6, y, mid + 4], [0.6, y + 2.6, mid + 4], 0.02, 5); k.rod(STEEL, [-0.5, y, mid + 5], [-0.5, y + 1.6, mid + 5], 0.015, 5); }
  } else { // a barrel, glazed from side to side, with a window wall at the bull wheel end
    const pts = Array.from({ length: 2 * N + 1 }, (_, i) => arc(Math.PI * (1 - i / (2 * N)))), z1 = END + 0.5;
    k.skin(st.glaze, [back, z1].map(z => pts.map(([x, y]) => [x, y, z])), { inside: BLACK });
    for (let j = 1; j < panels; j++) k.pipe(st.rib, pts.map(([x, y]) => [x * 1.003, y + 0.012, back + (z1 - back) * j / panels]), lod ? 0.03 : 0.032, { sides: lod ? 3 : 4, round: 0.01, steps: 1 });
    for (const z of [back, z1]) k.pipe(st.rim, pts.map(([x, y]) => [x, y, z]), lod ? 0.13 : 0.14, { sides: lod ? 4 : 6, round: 0.05, steps: 1 });
    k.box(look('paint', 0x4d5356, { snow: 0.8 }), 1.5, 0.1, z1 - back - 0.6, 0, st.top + 0.05, (z1 + back) / 2);
    // end wall: frame first, panes set in front of it
    k.plate(st.rim, pts.map(([x, y]) => [x * 0.985, y - 0.02]).reverse(), 0.1, 0, 0, back + 0.02, 'xy');
    if (st.cap) for (const [a, b] of [[back - 0.06, back + 0.7], [z1 - 0.7, z1 + 0.05]]) k.skin(st.cap, [a, b].map(z => pts.map(([x, y]) => [x * 1.012, y + 0.035, z])), { inside: BLACK });
    if (st.narrow) for (const s of [-1, 1]) k.box(st.lip, R - W + 0.05, 0.05, END - back, s * (R + W) / 2, seal, (END + back) / 2);
    const edges = st.curved ? [-0.92, -0.62, -0.37, -0.12, 0.12, 0.37, 0.62, 0.92] : [-0.92, -0.55, -0.2, 0.2, 0.55, 0.92];
    for (let i = 0; i + 1 < edges.length; i++) { const a = edges[i] * W + 0.07, b = edges[i + 1] * W - 0.07, roof = x => seal + H * Math.sqrt(Math.max(0, 1 - (x / W) ** 2)) - 0.34, low = seal + 0.2, M = 4, t = Array.from({ length: M + 1 }, (_, j) => a + (b - a) * j / M).map(x => [x, Math.max(low + 0.05, roof(x))]); k.plate(st.glaze, [[a, low], [b, low], ...t.reverse()], 0.04, 0, 0, back - 0.05, 'xy'); }
  }
  if (ring) { // the rail the chairs can be run out on, held up by stays
    const w = R * 0.93, y = 1.0, z = back + 0.3, out = 2.7, loop = Array.from({ length: 25 }, (_, i) => { const a = Math.PI * i / 24; return [-w * Math.cos(a), y, z - out * Math.sin(a) ** 0.75]; });
    k.skin(STEEL, [loop.map(([x, , q]) => [x, y - 0.13, q]), loop.map(([x, , q]) => [x, y + 0.13, q])], { two: true }); k.skin(STEEL, [loop.map(([x, , q]) => [x * 0.95, y + 0.13, z + (q - z) * 0.95]), loop.map(([x, , q]) => [x * 1.03, y + 0.13, z + (q - z) * 1.03])], { two: true });
    if (!lod) { for (const s of [-1, 1]) k.rod(STEEL, [s * w * 0.72, y + 0.12, z - out * 0.72], [s * 1.3, st.top - 0.5, back + 1.2], 0.022, 6); for (const q of [-0.5, 0.5]) k.bar(STEEL, [-w * 0.86, y, z + q * 0.8 - 1.2], [w * 0.86, y, z + q * 0.8 - 1.2], 0.08, 0.12); }
  }

}
/** Cascade's: a low faceted box of blue-grey corrugated steel with no windows, its ribs lying level. */
function casing(k, st, slot, lod) {
  const { R } = st, back = -R + 0.1, row = (w, y) => outline(w, back + R - w, 1.9, END, y, 1);
  k.skin(st.lip, [outline(slot, -slot, slot, END, -0.42, lod ? 3 : 8), outline(R - 0.8, back + 0.8, 1.9, END, -0.42, lod ? 3 : 8)], { inside: BLACK, swap: true });
  k.skin(st.lip, [row(R - 0.8, -0.42), row(R, 0.3)], { inside: BLACK, swap: true, sharp: true }); k.skin(st.skirt, [row(R, 0.3), row(R, 1.95)], { inside: BLACK, sharp: true }); k.skin(st.skirt, [row(R, 1.95), row(R - 0.3, st.top)], { inside: BLACK, sharp: true });
  k.plate(st.skirt, row(R - 0.3, st.top).map(([x, , z]) => [x, z]).reverse(), 0.04, 0, st.top, 0, 'xz');
  if (!lod) for (const y of [0.3, 1.95]) k.pipe(FRAME, row(R + 0.02, y), 0.05, { sides: 4, round: 0.01, steps: 1 });
  for (const x of [-1, 1]) k.box(FRAME, 0.35, 2.3, 0.1, x * (R - 0.25), 1.05, END);
  k.box(FRAME, 2 * R - 0.6, 0.35, 0.1, 0, st.top - 0.2, END);
}
/** What every station has inside: floor, bulkhead and deck at the line end, conveyor, bull wheel, sheave frame. */
function works(k, st, G, lod, slope) {
  const { R } = st, FLOOR = -0.42, seal = 1.5, N = lod ? 5 : 10, W0 = R * (st.narrow || 1), arc = a => [W0 * Math.cos(a), seal + (st.top - seal) * Math.sin(a)], flat = st === STYLES.box;
  // the inner floor, a long plate with a round end inside the slot
  const f = G - 0.34, m = lod ? 8 : 20, plan = [[f, END - 0.3], [-f, END - 0.3], ...Array.from({ length: m + 1 }, (_, i) => [-f * Math.cos(Math.PI * i / m), -f * Math.sin(Math.PI * i / m)])];
  k.plate(st.wood ? look('wood', 0xf0e2c8, { light: 0.75 }) : UNDER, plan, 0.1, 0, FLOOR, 0, 'xz');
  if (!lod) for (let z = 0.5; z < END; z += 3) k.box(FRAME, 2 * f - 0.1, 0.1, 0.12, 0, FLOOR - 0.09, z);

  // the open end: a bulkhead with a door, a grated deck with a railing, and a steel portal round each rope
  const glazed = !st.dome && !flat, wall = END - (glazed ? 0.9 : 1.5), top = st.top - 0.16;
  const inside = Array.from({ length: 2 * N + 1 }, (_, i) => arc(Math.PI * i / (2 * N))).map(([x, y]) => [x * 0.96, Math.min(top, y)]);
  k.plate(glazed ? GLASS : look('paint', 0x17191b, { light: 0.6 }), flat ? [[-R * 0.96, 0.35], [R * 0.96, 0.35], [R * 0.96, 1.9], [-R * 0.96, 1.9]] : [[-R * 0.96, 0.2], [R * 0.96, 0.2], ...inside], 0.08, 0, 0, wall, 'xy');
  if (glazed) { const roof = x => seal + (st.top - seal) * Math.sqrt(Math.max(0, 1 - (x / W0) ** 2)) - 0.1; for (const x of [-3.9, -3.1, -2.2, -0.75, 0.75, 2.2, 3.1, 3.9]) k.box(SAGE, 0.1, roof(x) - 0.2, 0.1, x, (roof(x) + 0.2) / 2, wall + 0.06); k.box(SAGE, 2 * R * 0.93, 0.1, 0.1, 0, 2.2, wall + 0.06); k.box(SAGE, 2 * R * 0.96, 0.24, 0.12, 0, 0.3, wall + 0.06); }
  k.box(GRATE, 2 * f, 0.02, 1.9, 0, FLOOR + 0.18, END - 0.6);
  if (!lod) {
    if (!glazed) for (const [x, w, lk] of [[-1.55, 1.25, GLASS], [1.55, 1.25, GLASS], [0, 1.1, look('paint', 0x0b0c0d, { light: 0.3 })]]) k.box(lk, w, 1.95, 0.05, x, 1.15, wall + 0.05);
    if (!glazed) for (const x of [-2.25, -0.85, 0.85, 2.25]) k.box(DIM, 0.07, 2.1, 0.1, x, 1.15, wall + 0.06);
    for (const y of [0.35, 0.85]) k.pipe(STEEL, [[-f, y, wall + 0.1], [-f, y, END + 0.3], [f, y, END + 0.3], [f, y, wall + 0.1]], 0.02, { sides: 6, round: 0.1 });
    for (const x of [-f, -f / 2, 0, f / 2, f]) k.rod(STEEL, [x, FLOOR + 0.15, END + 0.3], [x, 0.85, END + 0.3], 0.02, 6);
  }
  k.both(() => { // portal, and the rails of the conveyor behind it
    for (const [x, y0, y1, w] of [[G - 0.5, FLOOR, 1.35, 0.14], [Math.min(R - 0.08, G + 0.85), 0.05, 1.35, 0.14]]) k.box(FRAME, w, y1 - y0, 0.22, x, (y0 + y1) / 2, END, lod ? 0 : 0.01);
    k.box(FRAME, 1.5, 0.18, 0.24, G + 0.18, 1.38, END, lod ? 0 : 0.01);
    k.box(DIM, 0.12, 0.16, END + 3, G - 0.3, 0.4, END / 2 - 0.5); k.box(DIM, 0.1, 0.12, END, G + 0.34, 0.22, END / 2);
    if (!lod) for (let z = 0.6; z < END - 0.3; z += 0.46) { k.drum(TYRE, 0.2, 0.12, G + 0.02, 0.33, z, 10); k.drum(DIM, 0.09, 0.3, G - 0.12, 0.33, z, 6); }
  });
  if (!lod) { // bull wheel: rim, liner, spokes, hub and the curve of the chair rail
    const W = look('paint', 0x6e777b, { light: 0.55 }); k.ring(W, G - 0.12, 0.09, 0, 0, 0, { n: 40 }); k.ring(TYRE, G - 0.03, 0.035, 0, 0, 0, { n: 40, sides: 5 }); k.upright(W, [[0.02, 0.5], [0.16, 0.5], [0.16, 0.25], [0.45, 0.25], [0.45, -0.2], [0.02, -0.2]], 0, 0, 0, 16);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; k.bar(W, [0, 0.05, 0], [Math.cos(a) * (G - 0.15), 0.02, Math.sin(a) * (G - 0.15)], 0.1, 0.16); }
    k.ring(DIM, G + 0.34, 0.06, 0, 0.22, 0, { n: 30, sides: 4, arc: Math.PI, from: Math.PI });
  }
  // the sheave frame: rope held down where it climbs away, carried where it falls away
  const hold = slope > 0.01, lean = s => new THREE.Matrix4().set(1, 0, 0, 0, 0, 1, s, 0, 0, 0, 1, KNEE, 0, 0, 0, 1), fx = G - 0.62, far = KNEE + 1.9;
  k.with(lean(0), () => k.join(sheaves(G, { hold, end: -1, lod: lod ? 1 : 0 }))); k.with(lean(slope), () => k.join(sheaves(G, { hold, end: 1, lod: lod ? 1 : 0, hoop: hold })));
  k.both(() => {
    k.bar(FRAME, [fx, -0.3, END - 1.4], [fx, -0.3, far], 0.16, 0.26); k.box(FRAME, 0.2, hold ? 1.3 : 0.5, 0.26, fx, hold ? 0.25 : -0.5, KNEE); k.drum(STEEL, 0.07, 0.5, fx + 0.25, hold ? 0.63 : -0.63, KNEE, 10);
    if (hold) k.bar(FRAME, [fx, 0.92, END + 0.2], [fx, 0.92, far], 0.14, 0.2);
  });
  for (const z of [KNEE, far]) k.box(FRAME, 2 * fx, 0.2, 0.16, 0, -0.3, z);
  if (!lod) { k.pipe(STEEL, [[-fx, 0.75, KNEE + 0.1], [-fx, 0.75, far], [fx, 0.75, far], [fx, 0.75, KNEE + 0.1]], 0.02, { sides: 6, round: 0.1 }); for (const x of [-fx, 0, fx]) k.rod(STEEL, [x, -0.2, far], [x, 0.75, far], 0.02, 6); }
}

/** A column from the snow up to the cross-head under the hood. */
function column(k, c, floor, lod, tint) {
  const P = look('paint', tint, { snow: 0.2 }), top = -0.62, foot = floor - 1.2, z = y => c.z + c.lean * (top - y) / (top - floor), bevel = lod ? 0 : 0.03;
  k.bar(P, [-1.9, top + 0.02, c.z], [1.9, top + 0.02, c.z], 0.5, 0.26, [0, 1, 0], bevel); // cross-head, with gussets down to the column
  if (!lod) k.both(() => { for (const q of [-0.18, 0.18]) k.plate(P, [[0.45, top - 0.75], [1.5, top - 0.08], [0.45, top - 0.08]], 0.02, 0, 0, c.z + q, 'xy'); });
  if (c.kind === 'round') k.rod(P, [0, foot, z(foot)], [0, top, c.z], c.w * 0.52, lod ? 8 : 24, c.w * 0.45);
  else {
    const grow = c.kind === 'flare' ? 1.55 : 1.12, row = (y, g) => { const w = c.w / 2 * g, d = c.d / 2 * g; return [[-w, y, z(y) + d], [w, y, z(y) + d], [w, y, z(y) - d], [-w, y, z(y) - d], [-w, y, z(y) + d]]; };
    k.skin(P, [row(foot, grow), row(top, 1)], { sharp: true, two: true });
    if (c.kind === 'sleeve') { const y0 = floor + 0.1, y1 = floor + 2.2; k.skin(P, [row(y0, 1.5), row(y1, 1.42)], { sharp: true, two: true }); for (let y = y0 + 0.5; y < y1 + 0.1; y += lod ? 1 : 0.26) k.box(STEEL, c.w * 1.56, 0.05, c.d * 1.56, 0, y, z(y)); } // the sliding box that raises the station
  }
  k.box(CONCRETE, c.w + 1.1, 1.6, c.d + 1.5, 0, floor - 0.52, z(floor), lod ? 0 : 0.04);
  if (!lod && c.kind !== 'sleeve') for (const x of [-1, 1]) for (const q of [-1, 0, 1]) k.bolt(BOLT, x * (c.w / 2 + 0.16), floor + 0.265, z(floor) + q * c.d * 0.5, 0.03, 0.06, 'y');
}

/** The operator's hut. kinds: box (grey ribbed, raked parapet), white, gable (grey, pitched), timber. */
export function hut(k, h, floor, lod) {
  const face = h.x > 0 ? -1 : 1, { w, d } = h, tall = 2.55, y = floor + 0.35;
  k.at(h.x, y, h.z, () => {
    const WALL = { box: look('batten', 0xb4bcbf), white: look('batten', 0xe6e8e7), gable: look('batten', 0xa2a7a8), timber: look('wood', 0xe0a552) }[h.kind], TRIM = h.kind === 'timber' ? look('log', 0x9a6a38) : look('paint', h.kind === 'gable' ? 0x7f7770 : 0x9aa2a5), pane = look('glass', 0x49565c);
    k.box(CONCRETE, w + 0.1, 2.2, d + 0.1, 0, -1.1, 0); k.box(WALL, w, tall, d, 0, tall / 2, 0);
    // windows towards the chairs and up the line
    const sill = 1.0, high = 1.15, win = (x, z, ww, turn) => k.at(x, sill + high / 2, z, () => { k.box(TRIM, ww + 0.12, high + 0.12, 0.05); k.box(pane, ww, high, 0.07); if (!lod) k.box(TRIM, 0.05, high, 0.085); }, turn);
    win(face * w / 2, 0.2, d - 0.9, Math.PI / 2); win(0.1 * face, d / 2, w - 0.8, 0); if (h.gantry || h.z > 12) win(0.1 * face, -d / 2, w - 1.4, 0);
    k.box(TRIM, 0.06, 2.05, 0.86, -face * (w / 2 + 0.01), 1.05, d * 0.2); if (!lod) { k.box(DARK, 0.03, 0.05, 0.14, -face * (w / 2 + 0.06), 1.05, d * 0.2 + 0.3); for (const s of [-1, 1]) for (const q of [-1, 1]) k.box(TRIM, 0.1, tall, 0.1, s * w / 2, tall / 2, q * d / 2); }
    if (h.kind === 'gable') { for (const s of [-1, 1]) k.at(s * w / 4, tall + 0.34, 0, () => { k.box(look('seam', 0x6f7478, { snow: 0.3 }), w / 2 + 0.3, 0.06, d + 0.5); k.box(SNOW, w / 2 + 0.1, 0.16, d + 0.3, 0, 0.1, 0, 0.06); }, 0, 0, -s * 0.42); for (const q of [-1, 1]) k.plate(WALL, [[-w / 2, tall], [w / 2, tall], [0, tall + 0.58]], 0.05, 0, 0, q * (d / 2 - 0.02), 'xy'); }
    else if (h.kind === 'timber') { k.box(TRIM, w + 0.5, 0.16, d + 0.5, 0, tall + 0.08, 0, 0.02); k.add(SNOW, pillow(w + 0.7, 0.62, d + 0.7, lod).translate(0, tall + 0.16, 0)); }
    else { k.plate(look('seam', h.kind === 'white' ? 0xd5d9d9 : 0x9fabaf), [[-d / 2 - 0.16, tall - 0.06], [d / 2 + 0.16, tall - 0.06], [d / 2 + 0.22, tall + 0.62], [-d / 2 - 0.22, tall + 0.34]], w + 0.3, 0, 0, 0); k.add(SNOW, pillow(w + 0.2, 0.3, d + 0.2, lod).rotateX(-0.07).translate(0, tall + 0.44, 0)); }
    if (h.gantry) { for (const q of [-1.3, 1.3]) k.box(FRAME, 0.16, 6.2, 0.22, 0, 3, q * d / 2 * 0.9 + 0.2); k.box(FRAME, 0.2, 0.28, d * 1.2 + 0.4, 0, 6.1, 0.2); }
k.box(look('wood', 0xb59a74, { snow: 0.3 }), 1, 0.9, 1, -face * (w / 2 + 0.5), -0.5, d * 0.2); k.box(look('wood', 0xb59a74, { snow: 0.3 }), 0.35, 0.9, 1, -face * (w / 2 + 1.17), -0.68, d * 0.2);
  });
}
/** A rounded heap of snow sitting on something w by d. */
export function pillow(w, h, d, lod) {
  const n = lod ? 4 : 10, g = new THREE.PlaneGeometry(w, d, n, n).rotateX(-Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = Math.abs(p.getX(i) / w * 2), v = Math.abs(p.getZ(i) / d * 2), e = (1 - u ** 5) * (1 - v ** 5); p.setY(i, e < 0.001 ? -0.02 : h * (0.45 + 0.55 * e ** 0.5) * (0.92 + 0.12 * Math.sin(p.getX(i) * 1.7 + 1) * Math.cos(p.getZ(i) * 1.3))); }
  g.computeVertexNormals(); return g;
}

/** Everything at one end of a lift. floor = snow height below the rope; ground(x, z) the same anywhere near. */
export function terminal(spec, { top, floor, slope, ground, lod = 0 }) {
  const st = STYLES[spec.hood], G = spec.gauge, site = siteOf(spec, top), up = site.up, signs = [];
  const body = built(k => {
    hood(k, st, G, lod, { ring: spec.ring?.[+top], panels: spec.site === 'river' ? 8 : undefined }); works(k, st, G, lod, slope);
    if (spec.house) (top ? upperHall : lowerHall)(k, floor, lod);
    for (const c of site.columns) column(k, c, floor, lod, st.tint);
    if (!lod) { // ladder from the snow to a hatch in the floor
      const z = site.columns[1].z - 2.2; for (const x of [-0.22, 0.22]) k.bar(STEEL, [x, floor - 0.2, z - 0.9], [x, -0.5, z], 0.04, 0.07); for (let y = floor + 0.3; y < -0.6; y += 0.3) { const q = z - 0.9 * (-0.5 - y) / (-0.5 - floor + 0.2); k.rod(STEEL, [-0.22, y, q], [0.22, y, q], 0.016, 5); }
    }
    if (site.hut) { const at = stand(site.hut, ground); hut(k, site.hut, at, lod); bank(k, site.hut, at, ground, lod); }
    if (site.canopy) canopy(k, G, ground, lod);
    if (site.loop) loop(k, G, ground, lod);
    if (!lod) furniture(k, G, floor, up, top, ground);
  });
  const post = site.hut && stand(site.hut, ground), face = (at, w, h, x, y, z, turn) => signs.push(board(at, w, h).rotateY(turn).translate(x, y, z));
  if (spec.hood === 'lpa6') for (const s of [-1, 1]) face(words(spec.sign, 640, 96, { ground: '#c0c5c7', ink: '#2a2f33', size: 0.74, font: 600 }), 7.4, 1.0, s * (st.R + 0.02), 0.98, 5.4, s * Math.PI / 2);
  for (const [i, w] of ['RAISE BAR', 'KEEP|TIPS UP'].entries()) face(notice(w), 0.5, 0.62, 1.2 + i * 0.52, 0.55, END + 0.34, 0);
  // the brown board with the lift's name, and where to get on or off
  const h = site.hut, bx = up * (G + 2.6), here = notice(top ? 'UNLOAD|HERE' : 'LOAD|HERE');
  if (!top && h?.gantry) for (const q of [-1, 1]) face(liftBoard(spec.sign), 2.7, 1.6, h.x, post + 5.35, h.z + 0.2 + q * (h.d * 0.585 + 0.17), q < 0 ? Math.PI : 0);
  else if (!top && h) { face(liftBoard(spec.sign), 2.0, 1.17, h.x, post + 2.0, h.z - h.d / 2 - 0.08, Math.PI); }
  else if (!top) face(liftBoard(spec.sign), 2.7, 1.6, -9.6, floor + 2.6, 16.62, 0);
  face(here, 0.56, 0.7, bx, floor + 1.75, 9.04, 0); face(here, 0.56, 0.7, bx, floor + 1.75, 8.96, Math.PI);
  return { body, signs };
}
/** The level a hut stands at: dug in halfway on sloping ground. */
const stand = (h, ground) => { const g = [-1, 1].flatMap(a => [-1, 1].map(b => ground(h.x + a * h.w / 2, h.z + b * h.d / 2))); return (Math.max(...g) + Math.min(...g)) / 2; };
/** Snow banked up against a hut, from its floor level (or, without one, from the ground at each wall) down to the ground round it. */
export function bank(k, h, level, ground, lod, high = 0.3) {
  const n = lod ? 3 : 7, edge = []; // once round the walls: [x, z, outward x, outward z]
  for (const [ax, az, bx, bz, ox, oz] of [[-1, 1, 1, 1, 0, 1], [1, 1, 1, -1, 1, 0], [1, -1, -1, -1, 0, -1], [-1, -1, -1, 1, -1, 0]]) for (let i = 0; i <= n; i++) { const t = i / n, c = Math.abs(2 * t - 1) ** 3 * 0.7, s = t < 0.5 ? -1 : 1; edge.push([h.x + (ax + (bx - ax) * t) * h.w / 2, h.z + (az + (bz - az) * t) * h.d / 2, ox + (bx - ax) / 2 * c * s, oz + (bz - az) / 2 * c * s]); }
  edge.push(edge[0]); const rows = [0, 0.18, 0.45, 0.75, 1].map((f, j) => edge.map(([x, z, ox, oz], i) => {
    const wave = 0.5 + 0.5 * Math.sin(x * 1.9 + z * 1.3) * Math.cos(z * 0.8 - x), y0 = (level ?? ground(x + ox * 0.5, z + oz * 0.5)) + high * (0.55 + 0.6 * wave), out = 1 + 0.5 * wave + 0.9 * Math.max(0, y0 - ground(x + ox, z + oz)), px = x + ox * out * f, pz = z + oz * out * f, g = ground(px, pz) - 0.05 - 0.1 * f, e = (1 - f) ** 1.7; return [px, g + Math.max(0, y0 - g) * e * (j ? 1 : 1), pz]; }));
  k.skin(SNOW, rows, { swap: false });
}
/** Small things on the snow: board posts, cones, bins. up = the side riders go up on. */
function furniture(k, G, floor, up, top, ground) {
  const y = (x, z) => Math.min(floor, ground(x, z) + 0.02), bx = up * (G + 2.6), ORANGE = look('paint', 0xe2571a), WHITE = look('paint', 0xf2f2f2);
  k.rod(look('log', 0xb89a68), [bx, floor - 0.5, 9], [bx, floor + 2.1, 9], 0.03, 6);
  for (const [x, z] of top ? [[up * (G + 2.2), 12], [-up * (G + 2), 3]] : [[up * (G - 1.5), 6.6], [up * (G + 1.7), 6.6], [-up * (G + 2), 12]]) { k.upright(ORANGE, [[0.03, 0.62], [0.05, 0.62], [0.13, 0.05], [0.2, 0.05], [0.2, 0]], x, y(x, z), z, 12); k.upright(WHITE, [[0.082, 0.42], [0.108, 0.24]], x, y(x, z), z, 12); }
  for (const [i, c] of [0x2b5fa8, 0x2f6b45].entries()) k.upright(look('rubber', c), [[0.02, 0.92], [0.33, 0.92], [0.35, 0.86], [0.27, 0]], -up * 6.9, y(-up * 6.9, 1 + i * 0.8), 1 + i * 0.8, 14);
}

/** Mt. Hood's chair parking: a rail under a broad arched roof on round posts, deep in snow. */
function canopy(k, G, ground, lod) {
  const x0 = 7.9, x1 = 14.1, z0 = 0, z1 = 17, mid = (x0 + x1) / 2, w = (x1 - x0) / 2, y = 0.9, n = lod ? 4 : 10, arch = (x, lift) => y + lift + 0.75 * (1 - (x / w) ** 2);
  const xs = Array.from({ length: n + 1 }, (_, i) => -w + 2 * w * i / n), row = (z, lift, s = 1) => xs.map(x => [mid + x * s, arch(x, lift), z]);
  k.skin(look('seam', 0xa8b0b2), [row(z0, 0), row(z1, 0)], { inside: look('rib', 0xc9cfd0, { light: 0.6 }) });
  k.skin(SNOW, [0, 0.04, 0.5, 0.96, 1].map((f, i) => { const h = [0.02, 0.42, 0.55, 0.42, 0.02][i]; return [[mid - w, arch(-w, 0.01), z0 + (z1 - z0) * f], ...row(z0 + (z1 - z0) * f, h, 0.97), [mid + w, arch(w, 0.01), z0 + (z1 - z0) * f]]; }));
  for (const [x, z] of canopyPosts) { k.rod(FRAME, [x, ground(x, z) - 1, z], [x, arch(x - mid, -0.05), z], 0.19, lod ? 8 : 18); k.upright(CONCRETE, [[0.02, 0.1], [0.45, 0.1], [0.5, -1]], x, ground(x, z), z, 12); }
  for (const z of [2.2, 8.4, 14.6]) k.bar(FRAME, [x0 + 0.3, y - 0.05, z], [x1 - 0.3, y - 0.05, z], 0.16, 0.28);
  // the rail leaves the station, runs in a loop under the roof and comes back
  for (const o of [0, 0.34]) k.pipe(STEEL, [[G + 0.6, 0.35, -2.2 + o], [8.6 + o, 0.35, -2.2 + o], [8.6 + o, 0.35, 15.9 - o], [13.4 - o, 0.35, 15.9 - o], [13.4 - o, 0.35, 0.8 + o], [11, 0.35, 0.8 + o]], 0.06, { sides: lod ? 4 : 6, round: 1.9, steps: 8 });
}
/** Vista's chair parking: a long covered loop of rail behind the station. */
function loop(k, G, ground, lod) {
  const R = 2.6, far = -31, top = look('seam', 0xd3d8d9, { snow: 0.7 }), pts = [[-R, 0, -4.4], [-R, 0, far], ...Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (i + 1) / 10; return [-R * Math.cos(a), 0, far - R * Math.sin(a)]; }), [R, 0, far], [R, 0, -4.4]];
  const off = (d, y) => pts.map(([x, , z]) => { const f = 1 + d / R; return z < far ? [x * f, y, far + (z - far) * f] : [x + Math.sign(x) * d, y, z]; });
  k.skin(top, [off(0.45, 0.2), off(0.45, 0.72), off(-0.45, 0.82), off(-0.45, 0.25)], { inside: look('paint', 0x777e80, { light: 0.5 }), swap: true }); k.pipe(STEEL, off(0, 0.1), 0.06, { sides: 6, round: 0.02, steps: 1 });
  for (const [x, z] of loopPosts) { k.rod(FRAME, [x, ground(x, z) - 1, z], [x, 0.3, z], 0.3, lod ? 8 : 20); k.bar(FRAME, [-R - 0.3, 0.4, z], [R + 0.3, 0.4, z], 0.24, 0.3); k.upright(CONCRETE, [[0.02, 0.15], [0.7, 0.15], [0.75, -1]], x, ground(x, z), z, 14); }
}
/** Where spare chairs hang on those rails, as [x, y, z, heading]. */
export const parked = (spec, top) => { const out = []; if (top) return out; if (spec.site === 'vista') for (let z = -7; z > -30.5; z -= 1.25) out.push([-2.6, 0.1, z, Math.PI], [2.6, 0.1, z, 0]); if (spec.site === 'cascade') for (const x of [-19.9, -22.5]) for (let z = -7; z < 11; z += 1.3) out.push([x, 0.2, z, 0]); return out; };

/** A shape for when the station is a speck: the hood, two columns and the hut. */
export function farTerminal(spec, { top, floor }) {
  const st = STYLES[spec.hood], site = siteOf(spec, top), { R } = st;
  return built(k => {
    if (spec.house) return farHall(k, floor, top);
    k.box(st.skirt, 2 * R, 1.3, END + R, 0, 0.8, (END - R) / 2); k.box(BLACK, 2 * R - 1, 0.5, END + R - 1, 0, -0.1, (END - R) / 2);
    const H = st.top - 1.45, arc = Array.from({ length: 7 }, (_, i) => [-R * Math.cos(Math.PI * i / 6), 1.45 + H * Math.sin(Math.PI * i / 6)]), cut = st.dome ? 1.8 : 0;
    k.skin(st.glaze, [-R + 0.1, END].map((z, j) => arc.map(([x, y]) => [x * (j || !cut ? 1 : 0.8), y, z + (j ? 0 : cut * (y - 1.45) / H)]))); for (const z of [-R + 0.1 + cut * 0.4, END]) k.plate(st.dome || z > 0 ? st.glaze : st.rim, arc.slice().reverse(), 0.05, 0, 0, z, 'xy');
    for (const c of site.columns) k.bar(FRAME, [0, floor - 1, c.z + c.lean], [0, -0.3, c.z], c.w, c.d, [0, 0, 1]);
    const h = site.hut; if (h) { k.box(look('batten', h.kind === 'timber' ? 0xc98f45 : 0xaab1b3), h.w, 2.9, h.d, h.x, floor + 1.45, h.z); k.box(SNOW, h.w + 0.3, 0.4, h.d + 0.3, h.x, floor + 3.1, h.z); }
    for (const s of [-1, 1]) k.box(FRAME, 0.4, 0.6, 3.6, s * (spec.gauge - 0.4), 0, KNEE);
  });
}
