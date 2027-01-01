// The buildings at the base, each in its own frame (see site.js): +z faces the slopes, y is the real height. Modelled on photos:
// a hall with a two-storey glass front under a deep brown fascia, a long lodge with a steep dark roof and glazed dormers,
// Sahale with its butterfly roof, Daisy's tan shed, the low buildings by the car park and two patio huts.
import { look, built } from '../kit/build.js';
import { board, words } from '../kit/signs.js';
import { pillow, bank } from '../lift/terminal.js';
import { BUILDINGS } from './site.js';

const TAUPE = look('batten', 0x8d8175), BROWN = look('rib', 0x4a3e38, { snow: 0.1 }), FRAME = look('paint', 0x1c1d1e), GLASS = look('glass', 0x6a6a52), DIM = look('glass', 0x3c444a), ROOM = look('room', 0xffe2b8), CASING = look('paint', 0x3b332d, { snow: 0.3 }), SLATE = look('seam', 0x4a4d51, { snow: 0.42 }), CONCRETE = look('concrete', 0xffffff, { snow: 0.5 }), SNOW = look('snow'),
  FIR = look('wood', 0x84776a), SOFFIT = look('wood', 0x94806a, { light: 0.7 }), BASALT = look('rock', 0x77787a), DARK = look('paint', 0x2b2a2a), STEEL = look('galv', 0xa9b0b4), TAN = look('batten', 0xa09478), PALE = look('batten', 0xb3b2aa), TIN = look('seam', 0xb9bcb8, { snow: 0.85 }), TANROOF = look('seam', 0x9d8a63, { snow: 0.8 }), CREAM = look('batten', 0xc4bda8);

/** A glazed wall facing +z: panes in a dark frame, `nx` by `ny`. */
function glazing(k, x0, x1, y0, y1, z, nx, ny, fine, glass = GLASS, frame = FRAME, t = 0.1) {
  k.box(glass, x1 - x0, y1 - y0, 0.06, (x0 + x1) / 2, (y0 + y1) / 2, z);
  for (let i = 0; i <= nx; i++) if (fine || i % 2 === 0) k.box(frame, i % 2 ? t * 0.7 : t, y1 - y0, 0.2, x0 + (x1 - x0) * i / nx, (y0 + y1) / 2, z);
  for (let j = 0; j <= ny; j++) if (fine || j === 0 || j === ny) k.box(frame, x1 - x0, t, 0.18, (x0 + x1) / 2, y0 + (y1 - y0) * j / ny, z);
}
/** A wall panel facing +z (or turned) made of cladding down to `foot`. */
const slab = (k, lk, x0, x1, y0, y1, z0, z1) => k.box(lk, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
/** A framed window standing a little out of the wall, seen from both sides of it; most rooms have their lights on. */
const window = (k, x, y, z, w, h, turn = 0, fine = true) => k.at(x, y, z, () => {
  const lit = Math.abs(Math.sin(x * 12.9 + y * 7.1 + z * 3.7) * 4375.85) % 1 > 0.3; k.box(lit ? ROOM : DIM, w, h, 0.1); if (!fine) return void k.box(CASING, w + 0.24, h + 0.24, 0.07);
  for (const s of [-1, 1]) { k.box(CASING, 0.14, h + 0.28, 0.26, s * (w / 2 + 0.07), 0, 0); k.box(CASING, w, 0.14, 0.26, 0, s * (h / 2 + 0.07), 0); } for (let i = 1, n = Math.max(2, Math.round(w / 0.9)); i < n; i++) k.box(DARK, 0.07, h, 0.17, w * (i / n - 0.5)); if (h > 1.3) k.box(DARK, w, 0.06, 0.16, 0, h * 0.18); k.box(SNOW, w + 0.1, 0.07, 0.24, 0, -h / 2 + 0.03, 0, 0.03);
}, turn);
const door = (k, x, y, z, turn = 0) => k.at(x, y, z, () => { k.box(DARK, 2, 2.3, 0.08, 0, 1.15); for (const s of [-1, 1]) k.box(ROOM, 0.8, 1.9, 0.12, s * 0.47, 1.15); }, turn);
const roofSnow = (k, x0, x1, z0, z1, y, h, lod) => k.add(SNOW, pillow(x1 - x0, h, z1 - z0, lod).translate((x0 + x1) / 2, y, (z0 + z1) / 2));

const MODELS = {
  hall(k, b, g, fine, signs) {
    const { x0, x1, z0, z1 } = b, foot = -7, sill = -1.7, head = 5.5, top = 8.7;
    slab(k, TAUPE, x0, x0 + 0.3, foot, head, z0, z1); slab(k, TAUPE, x1 - 0.3, x1, foot, head, z0, z1); slab(k, TAUPE, x0, x1, foot, head, z0, z0 + 0.3); slab(k, CONCRETE, x0 - 0.1, x1 + 0.1, foot, sill, z1 - 0.5, z1 - 0.1);
    for (const x of [x0 + 1.1, x1 - 1.1]) slab(k, TAUPE, x - 1.1, x + 1.1, foot, head, z1 - 0.6, z1 + 0.05);
    glazing(k, x0 + 2.2, x1 - 2.2, sill, head, z1 - 0.3, 18, 4, fine); if (fine) for (let i = 1; i < 9; i++) { const x = x0 + 2.2 + (x1 - x0 - 4.4) * i / 9; k.box(FRAME, 0.3, head - sill, 0.5, x, (head + sill) / 2, z1 - 0.45); }
    slab(k, BROWN, x0 - 0.7, x1 + 0.7, head, top, z1 - 0.6, z1 + 1.1); slab(k, BROWN, x0 - 0.7, x1 + 0.7, head + 1, top, z0 - 0.7, z0 + 0.1); for (const x of [x0 - 0.7, x1]) slab(k, BROWN, x, x + 0.7, head, top, z0 - 0.7, z1 + 1.1);
    slab(k, look('paint', 0x6d6459, { light: 0.7 }), x0, x1, head - 0.02, head + 0.15, z0, z1 + 1); roofSnow(k, x0 - 0.5, x1 + 0.5, z0 - 0.5, z1 + 0.9, top - 0.15, 0.7, fine ? 0 : 1);
    // the car park side: entrance under a canopy, a row of windows above
    door(k, -34, g(-34, z0 - 1), z0 - 0.06, Math.PI); door(k, -30.5, g(-30.5, z0 - 1), z0 - 0.06, Math.PI); slab(k, BROWN, -38, -26.5, g(-32, z0 - 1) + 2.7, g(-32, z0 - 1) + 3.2, z0 - 3.2, z0); if (fine) for (const x of [-37.4, -27.1]) k.rod(STEEL, [x, foot, z0 - 2.8], [x, g(-32, z0 - 1) + 2.8, z0 - 2.8], 0.09, 10);
    for (let i = 0; i < 9; i++) window(k, x0 + 3 + i * 4.3, 3.1, z0 - 0.04, 2.4, 1.5, 0, fine);
    window(k, x0 - 0.04, 2.6, 5.5, 2, 3, Math.PI / 2, fine); window(k, x0 - 0.04, 2.6, -3, 2, 1.5, Math.PI / 2, fine);
    if (fine) { // the outside stair on the north-east end, and roof plant
      for (let i = 0; i < 12; i++) k.box(STEEL, 1.4, 0.05, 0.3, x0 - 1.0, -4.6 + i * 0.42, 9 - i * 0.5); for (const x of [x0 - 1.7, x0 - 0.35]) { k.bar(STEEL, [x, -4.9, 9.2], [x, 0.1, 3.2], 0.06, 0.25); k.bar(STEEL, [x, -3.8, 9.2], [x, 1.1, 3.2], 0.05, 0.05); } slab(k, STEEL, x0 - 1.8, x0, -0.05, 0.05, 1.4, 3.2);
      for (const x of [-44, -25]) { slab(k, DARK, x, x + 2.4, top, top + 1.5, -3, -0.6); k.add(SNOW, pillow(2.6, 0.35, 2.6, 1).translate(x + 1.2, top + 1.45, -1.8)); }
    }
    signs.push([words('NORTH LODGE', 640, 90, { ground: '#3a302b', ink: '#efe8d8', size: 0.66 }), 7, 1, -34.5, 7.1, z1 + 1.13, 0]);
  },
  link(k, b, g, fine) {
    const { x0, x1, z0, z1 } = b; slab(k, TAUPE, x0 - 0.1, x1 + 0.1, -7, 3.4, z0, z1 - 0.4); glazing(k, x0 + 0.2, x1 - 0.2, 0.3, 3.1, z1 - 0.2, 6, 2, fine); slab(k, BROWN, x0, x1, 3.2, 4.2, z0 - 0.5, z1 + 0.9); roofSnow(k, x0, x1, z0 - 0.4, z1 + 0.8, 4.1, 0.6, fine ? 0 : 1); door(k, -9, g(-9, z0 - 1), z0 - 0.05, Math.PI);
  },
  south(k, b, g, fine, signs) {
    const { x0, x1, z0, z1 } = b, foot = -7, floor = 0.5, eave = 3.5, zr = 2.6, ridge = 9.2, top = 10.5;
    for (const x of [x0, x1]) k.plate(TAUPE, [[z0, foot], [z1, foot], [z1, eave], [zr, ridge], [zr, top], [z0, top]], 0.35, x + (x === x0 ? 0.18 : -0.18), 0, 0); // tall end walls, seen from the side
    slab(k, TAUPE, x0, x1, foot, top, z0, z0 + 0.3); slab(k, CONCRETE, x0, x1, foot, floor + 0.5, z1 - 0.35, z1 - 0.05);
    glazing(k, x0 + 0.4, x1 - 0.4, floor + 0.5, eave - 0.35, z1 - 0.2, 32, 1, fine, ROOM); if (fine) for (let i = 0; i <= 10; i++) k.box(TAUPE, 0.7, eave - floor, 0.34, x0 + 0.5 + i * (x1 - x0 - 1) / 10, (eave + floor) / 2, z1 - 0.15);
    const slope = z => eave + (ridge - eave) * (z1 + 0.9 - z) / (z1 + 0.9 - zr), row = (z, d) => [[x0 - 0.5, slope(z) + d, z], [x1 + 0.5, slope(z) + d, z]];
    k.skin(SLATE, [row(zr, 0.06), row(z1 + 0.9, 0.06)], { inside: DARK, swap: true }); slab(k, DARK, x0 - 0.5, x1 + 0.5, eave - 0.3, eave + 0.05, z1 + 0.85, z1 + 0.95);
    // what has not slid off yet: a drift along the eave
    const E = Array.from({ length: fine ? 40 : 12 }, (_, i, a) => i / ((fine ? 40 : 12) - 1)).map(t => [x0 - 0.3 + (x1 - x0 + 0.6) * t, 1.6 + 1.3 * Math.sin(t * 23) * Math.cos(t * 9 + 1)]);
    k.skin(SNOW, [E.map(([x]) => [x, slope(z1 + 1) - 0.12, z1 + 1.05]), E.map(([x, w]) => [x, slope(z1 + 0.7) + 0.4, z1 + 0.75]), E.map(([x, w]) => [x, slope(z1 + 0.8 - w) + 0.34, z1 + 0.8 - w]), E.map(([x, w]) => [x, slope(z1 + 0.1 - w) + 0.02, z1 + 0.1 - w])].reverse());
    glazing(k, x0 + 0.4, x1 - 0.4, ridge + 0.15, top - 0.1, zr + 0.05, 32, 1, fine, GLASS); slab(k, BROWN, x0 - 0.5, x1 + 0.5, top - 0.1, top + 0.5, z0 - 0.7, zr + 0.9); roofSnow(k, x0 - 0.4, x1 + 0.4, z0 - 0.6, zr + 0.8, top + 0.42, 0.55, fine ? 0 : 1);
    for (const x of [4.5, 13, 21.5, 30, 38.5]) k.at(x, 0, 0, () => { // dormers: glazed boxes standing out of the roof
      const zf = 9.6, y0 = slope(zf) - 0.1, y1 = 8.5, w = 2.3, zb = 4.2; slab(k, DARK, -w, w, y0, y1, zb, zf - 0.12); glazing(k, -w + 0.1, w - 0.1, y0 + 0.25, y1 - 0.2, zf, 4, 2, fine); slab(k, TAUPE, -w - 0.25, w + 0.25, y1 - 0.05, y1 + 0.3, zb - 0.3, zf + 0.5);
      if (fine) for (const s of [-1, 1]) k.at(s * w, 0, 0, () => glazing(k, s > 0 ? -zf + 0.4 : zf - 2.6, s > 0 ? -zf + 2.6 : zf - 0.4, y0 + 1.6, y1 - 0.25, 0.03, 2, 1, fine), s * Math.PI / 2); k.add(SNOW, pillow(2 * w + 0.5, 0.7, zf - zb + 0.7, fine ? 0 : 1).translate(0, y1 + 0.25, (zf + zb) / 2 + 0.1));
    });
    for (const [x, h] of [[8.8, 2.2], [17.2, 2.6], [25.8, 2.2], [34.2, 2.6], [43, 1.8]]) { slab(k, BROWN, x - 0.8, x + 0.8, top, top + h, 0.2, 1.8); k.add(SNOW, pillow(1.7, 0.3, 1.7, 1).translate(x, top + h - 0.05, 1)); } // flues and vents along the ridge
    for (let i = 0; i < 11; i++) { window(k, x0 + 3 + i * 4.3, 7.6, z0 - 0.04, 2.2, 1.3, 0, fine); window(k, x0 + 3 + i * 4.3, 3.6, z0 - 0.04, 2.2, 1.5, 0, fine); }
    for (const x of [6, 22]) { const y = g(x, z0 - 1); door(k, x, y, z0 - 0.06, Math.PI); slab(k, BROWN, x - 2.4, x + 2.4, y + 2.7, y + 3.1, z0 - 2.4, z0); } window(k, x0 - 0.02, 6, 0.5, 1.6, 3, Math.PI / 2, fine); window(k, x1 + 0.02, 5.4, 1, 2, 2, Math.PI / 2, fine);
    for (const x of [0, 17.3, 34.2]) door(k, x, floor + 0.1, z1, 0); signs.push([words('SOUTH LODGE', 640, 90, { ground: '#3a302b', ink: '#efe8d8', size: 0.66 }), 5.6, 0.8, 25.8, eave + 0.1, z1 + 0.99, 0]);
  },
  sahale(k, b, g, fine, signs) {
    const { x0, x1, z0, z1 } = b, foot = -8, floor = -3.4, mid = 0.6, head = 5.9, valley = 43, roof = x => x < valley ? 6.6 + (valley - x) * 0.15 : 6.6 + (x - valley) * 0.2, lod = fine ? 0 : 1;
    slab(k, BASALT, x0, x1, foot, mid, z0, z1); for (let i = 0; i < 6; i++) { window(k, x0 + 2.4 + i * 4, -1.4, z1 + 0.02, 2.4, 2, 0, fine); window(k, x0 + 2.4 + i * 4, -1.4, z0 - 0.02, 2.4, 2, 0, fine); } door(k, 39, g(39, z0 - 1), z0 - 0.08, Math.PI); door(k, x0 - 0.02, g(x0 - 1, -20), -20, -Math.PI / 2);
    const wallTop = [x0, valley, x1].map(x => [x, roof(x) - 0.1]), face = [[x0, mid], [x1, mid], ...wallTop.slice().reverse()];
    for (const z of [z1 - 0.3, z0 + 0.3]) k.plate(DARK, face, 0.1, 0, 0, z, 'xy'); glazing(k, x0 + 0.5, x1 - 0.5, mid + 0.1, head + 0.3, z1 - 0.12, 12, 3, fine, GLASS, look('wood', 0x6a5a49), 0.16); glazing(k, x0 + 8, x1 - 0.5, mid + 0.1, head + 0.3, z0 + 0.1, 8, 3, fine, GLASS, look('wood', 0x6a5a49), 0.16); slab(k, FIR, x0, x0 + 8, mid, roof(x0 + 8), z0, z0 + 0.3);
    for (const x of [x0, x1]) { slab(k, FIR, x - 0.15, x + 0.15, mid, roof(x) - 0.1, z0, z1); for (const z of [-28.5, -22, -15.5]) window(k, x + Math.sign(x - 40) * 0.17, 3.4, z, 4, 3.6, Math.PI / 2, fine); }
    for (const [a, c] of [[x0 - 4.2, valley], [valley, x1 + 4.2]]) { // the two roof wings, deep overhangs, timber below
      const zs = [z0 - 3, z1 + 4.2], q = (x, z, d) => [x, roof(x) + d, z]; k.skin(SOFFIT, zs.map(z => [q(c, z, 0), q(a, z, 0)]), { swap: true }); k.skin(TIN, zs.map(z => [q(a, z, 0.5), q(c, z, 0.5)]));
      for (const z of zs) k.bar(DARK, [a, roof(a) + 0.25, z], [c, roof(c) + 0.25, z], 0.12, 0.52); const e = a < x0 ? a : c; k.box(DARK, 0.12, 0.52, zs[1] - zs[0], e, roof(e) + 0.25, (zs[0] + zs[1]) / 2);
      const n = fine ? 12 : 3; k.skin(SNOW, Array.from({ length: n + 1 }, (_, i) => { const z = zs[1] - 0.05 - (zs[1] - zs[0] - 0.1) * i / n, edge = i === 0 || i === n; return Array.from({ length: n + 1 }, (_, j) => { const x = a + (c - a) * j / n, rim = edge || (x === e); return [x, roof(x) + (rim ? 0.45 : 1.05 + 0.1 * Math.sin(x * 0.9 + z * 0.6) + 0.5 * Math.exp(-(((x - valley) / 3) ** 2))), z]; }); }).reverse());
      if (fine) for (let i = 0; i < 5; i++) { const x = a + (c - a) * (i + 0.5) / 5; k.box(look('wood', 0x7a6753, { light: 0.8 }), 0.28, 0.5, zs[1] - zs[0] - 0.8, x, roof(x) - 0.28, (zs[0] + zs[1]) / 2); }
    }
    if (fine) for (const x of [x0 - 2.6, x1 + 2.6]) for (const z of [-30, -14]) { k.box(BASALT, 1.1, 5, 1.1, x, g(x, z) + 0.2, z); k.box(look('wood', 0x6a5a49), 0.4, roof(x) - g(x, z) - 2.4, 0.4, x, (roof(x) + g(x, z) + 2) / 2, z); }
    slab(k, TAUPE, 35, 38.6, 2.8, 3.1, z1 - 0.4, -2.9); slab(k, BROWN, 34.8, 38.8, 5.8, 6.1, z1 - 0.4, -2.9); for (const s of [-1, 1]) k.at(36.8 + s * 1.7, 0, -6.6, () => glazing(k, -3.7, 3.7, 3.1, 5.8, 0, 6, 1, fine), s * Math.PI / 2); // a glazed bridge across to the long lodge
    signs.push([words('SAHALE LODGE', 640, 90, { ground: '#3a302b', ink: '#efe8d8', size: 0.62 }), 5.6, 0.8, 34, 6.2, z1 + 0.25, 0]);
  },
  daisy(k, b, g, fine) {
    const { x0, x1, z0, z1 } = b, f = (g(0, z0) + g(0, z1)) / 2, lo = f + 4.2, hi = f + 9.3, foot = f - 3;
    for (const x of [x0, x1]) k.plate(TAN, [[z0, foot], [z1, foot], [z1, hi], [z0, lo]], 0.14, x, 0, 0); slab(k, TAN, x0, x1, foot, lo, z0 - 0.07, z0 + 0.07); slab(k, TAN, x0, x1, f + 5.2, hi, z1 - 0.07, z1 + 0.07); for (const s of [-1, 1]) slab(k, TAN, s > 0 ? x1 - 1.2 : x0, s > 0 ? x1 : x0 + 1.2, foot, f + 5.3, z1 - 0.07, z1 + 0.07);
    k.box(look('paint', 0x17181a, { light: 0.35 }), x1 - x0 - 0.3, 5.2, 0.05, 0, f + 2.4, z1 - 2.5); const q = (x, z, d) => [x, lo + (hi - lo) * (z - z0) / (z1 - z0) + d, z]; k.skin(TIN, [z0 - 0.6, z1 + 0.6].map(z => [q(x0 - 0.4, z, 0.16), q(x1 + 0.4, z, 0.16)]), { inside: DARK, swap: true });
    for (const x of [x0 - 0.4, x1 + 0.4]) k.bar(DARK, q(x, z0 - 0.6, 0.02), q(x, z1 + 0.6, 0.02), 0.08, 0.3); for (const z of [-4, 0.5]) for (const x of [x0, x1]) window(k, x + Math.sign(x) * 0.06, f + 2, z, 1.5, 1.1, Math.PI / 2, fine);
  },
  rental(k, b, g, fine, signs) {
    const { x0, x1, z0, z1 } = b, f = Math.max(g(x0, z1), g(x1, z1), g(0, z0), g(x0, z0), g(x1, z0)) - 0.9, e = f + 3.5, r = f + 5.6, foot = f - 5; slab(k, PALE, x0, x1, foot, e, z0, z1); for (const x of [x0, x1]) k.plate(PALE, [[z0, e - 0.01], [z1, e - 0.01], [0, r]], 0.12, x + (x < 0 ? 0.07 : -0.07), 0, 0);
    k.skin(TANROOF, [[x0 - 0.6], [x1 + 0.6]].map(([x]) => [[x, e - 0.18, z1 + 0.8], [x, r + 0.12, 0], [x, e - 0.18, z0 - 0.8]]), { sharp: true, inside: DARK }); for (const x of [x0 - 0.6, x1 + 0.6]) for (const z of [z0 - 0.8, z1 + 0.8]) k.bar(look('paint', 0x5b4636), [x, e - 0.25, z], [x, r + 0.06, 0], 0.1, 0.32);
    for (const x of [-7, 6]) { slab(k, TANROOF, x - 0.8, x + 0.8, r - 0.4, r + 1.5, -0.8, 0.8); slab(k, look('paint', 0x5b4636), x - 1, x + 1, r + 1.5, r + 1.7, -1, 1); } for (let i = 0; i < 7; i++) if (i !== 3) { window(k, x0 + 2.4 + i * 4.2, f + 2, z1 + 0.03, 1.6, 1.1, 0, fine); window(k, x0 + 2.4 + i * 4.2, f + 2, z0 - 0.03, 1.6, 1.1, 0, fine); } door(k, 0, f + 0.1, z1 + 0.03); door(k, 0, f + 0.1, z0 - 0.03, Math.PI);
    signs.push([words('RENTALS', 400, 90, { ground: '#4a2f22', ink: '#f4efe4' }), 3.6, 0.8, 0, f + 3, z1 + 0.1, 0], [words('RENTALS', 400, 90, { ground: '#4a2f22', ink: '#f4efe4' }), 3.6, 0.8, 0, f + 3, z0 - 0.1, Math.PI]);
  },
  tickets(k, b, g, fine, signs) {
    const { x0, x1, z0, z1 } = b, f = (g(x0, z0) + g(x1, z1)) / 2 + 0.3, t = f + 3.5; slab(k, CREAM, x0, x1, f - 4, t, z0, z1); slab(k, look('paint', 0x6b5a4a), x0 - 0.8, x1 + 0.8, t, t + 0.45, z0 - 0.8, z1 + 0.8); roofSnow(k, x0 - 0.7, x1 + 0.7, z0 - 0.7, z1 + 0.7, t + 0.38, 0.7, fine ? 0 : 1);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) window(k, x0 + 2 + i * 3.5, f + 1.8, s > 0 ? z1 + 0.03 : z0 - 0.03, 1.7, 1.2, 0, fine); window(k, x0 - 0.03, f + 1.8, 0, 2.4, 1.2, Math.PI / 2, fine); for (const s of [-1, 1]) signs.push([words('TICKETS & PASSES', 560, 90, { ground: '#4a2f22', ink: '#f4efe4' }), 4.4, 0.7, 0, f + 3, s > 0 ? z1 + 0.06 : z0 - 0.06, s > 0 ? 0 : Math.PI]);
  },
  hutA(k, b, g, fine) { pavilion(k, b, g, fine, look('batten', 0x8f9596)); }, hutB(k, b, g, fine) { pavilion(k, b, g, fine, look('batten', 0xc9cbc8)); },
};
function pavilion(k, { x0, x1, z0, z1 }, g, fine, lk) {
  const f = (Math.max(g(x0, z0), g(x1, z1), g(x0, z1), g(x1, z0)) + g(0, 0)) / 2, e = f + 2.7, r = f + 3.9, o = 0.7, ring = (m, y) => [[x0 - m, y, z1 + m], [x1 + m, y, z1 + m], [x1 + m, y, z0 - m], [x0 - m, y, z0 - m], [x0 - m, y, z1 + m]], cap = y => { const w = (x1 - x0) / 2 - (z1 - z0) / 2 * 0.9; return [[-w, y, 0.05], [w, y, 0.05], [w, y, -0.05], [-w, y, -0.05], [-w, y, 0.05]]; };
  slab(k, lk, x0, x1, f - 2, e, z0, z1); k.skin(look('seam', 0x5d6164, { snow: 0.6 }), [cap(r), ring(o, e - 0.1)], { sharp: true, inside: DARK }); k.skin(SNOW, [cap(r + 0.42), ring(o - 0.2, e + 0.32), ring(o - 0.05, e - 0.06)], {}); window(k, 0, f + 1.6, z1 + 0.03, x1 - x0 - 1.4, 1.2, 0, fine); door(k, x0 - 0.03, f, 0, Math.PI / 2);
}

/** One building: its mesh data and its signs [place, width, height, x, y, z, turn]. */
export function lodge(name, ground, fine) {
  const b = BUILDINGS[name], signs = [], g = (x, z) => ground(b.at[0] + b.cos * x + b.sin * z, b.at[1] - b.sin * x + b.cos * z);
  const body = built(k => { MODELS[name](k, b, g, fine, signs); if (name !== 'link') bank(k, { x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2, w: b.x1 - b.x0, d: b.z1 - b.z0 }, null, g, fine ? 0 : 1, 0.55); });
  return { body, signs: signs.map(([at, w, h, x, y, z, turn]) => board(at, w, h).rotateY(turn).translate(x, y, z)) };
}
