// Cascade's station buildings: a taupe board-and-batten shed with an off-centre ridge at the bottom, where the chairs are also
// parked, and a charcoal snowshed with a single tilted roof at the top, which you leave by its open side.
// Terminal coordinates as in terminal.js; the plan is in sites.js, where the skier's collisions read it too.
import { look } from '../kit/build.js';
import { HALLS } from './sites.js';

const TAUPE = look('batten', 0xa3947d), IVORY = look('paint', 0xcfcbbd, { light: 0.75 }), LINING = look('batten', 0xc4c0b2, { light: 0.6 }), CHAR = look('batten', 0x3d444c), BATTEN = look('paint', 0x8c9499), TIN = look('rib', 0xc3c9cc, { snow: 0.2 }), ROOF = look('seam', 0xd9dad6, { snow: 0.75 }), CONCRETE = look('concrete', 0xf2f0e6, { snow: 0.5 }), TRIM = look('paint', 0x857c6f), PANE = look('glass', 0x55636b), RAIL = look('paint', 0x8494a0, { light: 0.7 }), DARK = look('paint', 0x2a2d30), BLUE = look('paint', 0x3f6f86), STEEL = look('galv', 0xaeb5b8);

/** An end wall: outline of roof line `top` (left to right), two bays for the chairs with slots above them for the grips. */
function front(k, H, lk, lining, z, top, lod) {
  const B = H.bay, low = -6.2, lintel = -1.0, slot = 0.75, bay = s => s < 0 ? [[-B, low], [-B, lintel], [-3.4, lintel], [-3.4, slot], [-1.75, slot], [-1.75, lintel], [-0.3, lintel], [-0.3, low]] : [[0.3, low], [0.3, lintel], [1.75, lintel], [1.75, slot], [3.4, slot], [3.4, lintel], [B, lintel], [B, low]];
  const line = [[H.x0, low], ...bay(-1), ...bay(1), [H.x1, low], ...top.slice().reverse()];
  k.plate(lk, line, 0.1, 0, 0, z, 'xy'); if (!lod) k.plate(lining, line, 0.06, 0, 0, z - 0.14, 'xy');
}
const window = (k, x, y, z, w, h, turn = 0, trim = TRIM) => k.at(x, y, z, () => { k.box(trim, w + 0.16, h + 0.16, 0.1); k.box(PANE, w, h, 0.14); k.box(trim, 0.06, h, 0.17); }, turn);
const louvre = (k, x, y, z, w, h, turn = 0) => k.at(x, y, z, () => { k.box(TRIM, w, h, 0.08); for (let i = 0; i < 8; i++) k.box(IVORY, w - 0.16, 0.02, 0.12, 0, h * (i / 8 - 0.44), 0.04, 0); }, turn);

export function lowerHall(k, floor, lod) {
  const H = HALLS.lower, { x0, x1, z0, z1, ridge } = H, [er, top, el] = H.eave, mid = (z0 + z1) / 2, long = z1 - z0, base = floor - 2.4, roofAt = x => x > ridge ? el + (top - el) * (x1 - x) / (x1 - ridge) : er + (top - er) * (x - x0) / (ridge - x0), line = [[x0, er], [ridge, top], [x1, el]];
  front(k, H, TAUPE, LINING, z1, line, lod);
  const [d0, d1] = H.door, sill = floor + 4.3; // back wall, with the roll-up door standing open
  const back = [[x0, floor - 1], [d0, floor - 1], [d0, sill], [d1, sill], [d1, floor - 1], [x1, floor - 1], ...line.slice().reverse()]; k.plate(TAUPE, back, 0.1, 0, 0, z0, 'xy'); if (!lod) k.plate(LINING, back, 0.06, 0, 0, z0 + 0.14, 'xy');
  for (const [x, e] of [[x0, er], [x1, el]]) { k.box(TAUPE, 0.1, e - floor + 1, long, x, (e + floor - 1) / 2, mid); if (!lod) k.box(LINING, 0.06, e - floor + 1, long - 0.2, x - Math.sign(x) * 0.14, (e + floor - 1) / 2, mid); k.box(CONCRETE, 0.3, 3, long + 0.2, x, floor - 0.9, mid); }
  for (const [a, b] of [[x0, d0], [d1, x1]]) k.box(CONCRETE, b - a, 3, 0.3, (a + b) / 2, floor - 0.9, z0); for (const [a, b] of [[x0, -H.bay], [H.bay, x1]]) k.box(CONCRETE, b - a, 3, 0.34, (a + b) / 2, floor - 0.9, z1);
  for (const [a, b] of [[line[0], line[1]], [line[1], line[2]]]) { // roof slabs, overhanging a little
    const s = (b[1] - a[1]) / (b[0] - a[0]), p = a === line[0] ? [a[0] - 0.5, a[1] - 0.5 * s] : a, q = b === line[2] ? [b[0] + 0.5, b[1] + 0.5 * s] : b, z = [z0 - 0.5, z1 + 0.6];
    k.skin(ROOF, z.map(w => [[q[0], q[1] + 0.22, w], [p[0], p[1] + 0.22, w]]).reverse(), { two: false, swap: false, inside: LINING }); k.skin(ROOF, z.map(w => [[p[0], p[1] + 0.02, w], [q[0], q[1] + 0.02, w]]).reverse(), { inside: LINING });
    for (const w of z) k.bar(TRIM, [p[0], p[1] + 0.1, w], [q[0], q[1] + 0.1, w], 0.08, 0.3);
  }
  for (const [x, e] of [[x0 - 0.5, roofAt(x0) - 0.11], [x1 + 0.5, roofAt(x1) - 0.13]]) k.box(TRIM, 0.08, 0.3, long + 1.1, x, e + 0.1, mid + 0.05);
  // windows: pairs down the long sides, a band and a louvre in each gable
  for (let i = 0; i < 6; i++) for (const s of [0, 1]) window(k, s ? x1 + 0.06 : x0 - 0.06, s ? 0.9 : -0.6, z0 + 2.6 + i * 4.6, 1.5, 1, Math.PI / 2);
  for (let i = 0; i < 5; i++) window(k, d0 + 0.5 + i * 0.95 - 0.1, sill + 0.95, z0 - 0.06, 0.78, 0.8); louvre(k, (d0 + d1) / 2, sill + 2.5, z0 - 0.06, 1.3, 1);
  for (const x of [-17, -19.4, -22]) window(k, x, -1, z0 - 0.06, 1.3, 1); k.box(TRIM, 1, 2.1, 0.12, -8.4, floor + 1.05, z0 - 0.02);
  for (const x of [-5.9, -1, 1, 5.9]) window(k, x, -0.15, z1 + 0.07, 1.3, 1.25); window(k, -5.9, 1.6, z1 + 0.07, 1.3, 1.6); louvre(k, -1.3, 1.9, z1 + 0.07, 2, 1.3);
  for (let i = 0; i < 2; i++) window(k, -14 - i * 4, -1.2, z1 + 0.07, 1.5, 1);
  k.box(IVORY, d1 - d0 + 0.5, 0.5, 0.5, (d0 + d1) / 2, sill + 0.2, z0 + 0.45); // the rolled-up door
  if (lod) return;
  for (const z of [-11.4, -5.5, 1.5, 8.5, 15.4]) { // steel portal frames, tapered, with posts under the long side
    for (const [a, b] of [[line[0], line[1]], [line[1], line[2]]]) k.bar(IVORY, [a[0] + (a === line[0] ? 0.3 : 0), a[1] - 0.35, z], [b[0] - (b === line[2] ? 0.3 : 0), b[1] - 0.35, z], 0.22, 0.5);
    for (const [x, e] of [[x0 + 0.45, er], [x1 - 0.45, el]]) k.box(IVORY, 0.55, e - floor + 0.8, 0.24, x, (e + floor - 0.8) / 2, z);
    if (z > -6 && z < 9) for (const x of [-8.4, -16.2]) { k.box(IVORY, 0.3, roofAt(x) - floor + 0.3, 0.3, x, (roofAt(x) + floor - 0.9) / 2, z); k.bar(IVORY, [x, 1, z], [x + 2, roofAt(x + 2) - 0.5, z], 0.14, 0.18); }
  }
  for (let i = 0; i < 13; i++) { const x = x0 + 1.2 + i * 2.5; if (x < x1) k.box(IVORY, 0.08, 0.2, long - 0.4, x, roofAt(x) - 0.1, mid); } // purlins
  // parking: a header rail out of the station and rows of beams over the gravel, hung from a cross beam
  for (const z of [-7, 2, 11]) k.box(RAIL, 15.6, 0.3, 0.2, -16, 0.85, z);
  for (let i = 0; i < 6; i++) { const x = -9.6 - i * 2.6; k.box(RAIL, 0.16, 0.06, 20, x, 0.55, 1.5); k.box(RAIL, 0.05, 0.26, 20, x, 0.4, 1.5); k.box(RAIL, 0.16, 0.06, 20, x, 0.25, 1.5); }
  k.pipe(RAIL, [[-3.2, 0.35, -4.6], [-7.4, 0.35, -6], [-7.4, 0.35, 13.2], [-22.6, 0.35, 13.2], [-22.6, 0.35, 11]], 0.09, { sides: 6, round: 1.8 });
  k.box(look('concrete', 0xb8b6ae, { light: 0.7 }), 7, 0.5, 3, 3, floor - 0.24, -9.5);
}

export function upperHall(k, floor, lod) {
  const H = HALLS.upper, { x0, x1, z0, z1 } = H, [e0, e1] = H.eave, mid = (z0 + z1) / 2, long = z1 - z0, roofAt = x => e0 + (e1 - e0) * (x - x0) / (x1 - x0), line = [[x0, e0], [x1, e1]], plinth = floor + 1.25;
  front(k, H, CHAR, LINING, z1, line, lod);
  k.box(CHAR, 0.1, e0 - floor + 1, long, x0, (e0 + floor - 1) / 2, mid); k.plate(CHAR, [[x0, floor], [x1, floor], [x1, e1], [x0, e0]], 0.2, 0, 0, z0, 'xy'); k.box(CONCRETE, x1 - x0 + 0.1, 3.65, 0.4, (x0 + x1) / 2, floor - 0.58, z0); k.box(CONCRETE, 0.25, plinth - floor + 4.5, long, x0 + 0.2, (plinth + floor) / 2 - 1, mid);
  for (const [a, b] of [[x0, -H.bay], [H.bay, x1]]) k.box(CONCRETE, b - a + 0.3, 1.25 + 2.4, 0.9, (a + b) / 2, floor - 0.6 + 0.03, z1 + 0.1, 0.03); k.box(CONCRETE, 0.8, 3, 0.8, 0, floor - 0.9, z1 + 0.1);
  k.box(DARK, 0.6, 3.9, 0.5, 0, floor + 2.3, z1 + 0.05);
  // pale battens over the joints, and the silver fascia under the roof edge
  for (const x of [-4.9, -3.55, -1.6, 0, 1.6, 3.55, 5.2, 6.7]) { const a = Math.abs(x) > 1 && Math.abs(x) < 3.6 ? 0.8 : -0.95; k.box(BATTEN, 0.1, roofAt(x) - a - 0.5, 0.05, x, (roofAt(x) + a - 0.5) / 2, z1 + 0.08); }
  const edge = z => [[x0 - 0.5, e0 - 0.06, z], [x1 + 0.6, e1 + 0.07, z]], a = edge(z0 - 0.5), b = edge(z1 + 0.5), up = (q, d) => [q[0], q[1] + d, q[2]];
  k.skin(ROOF, [[up(a[0], 0.3), up(a[1], 0.3)], [up(b[0], 0.3), up(b[1], 0.3)]], { inside: LINING }); k.skin(LINING, [[a[1], a[0]], [b[1], b[0]]], { two: true });
  for (const [p, q] of [[a, b]]) { k.skin(TIN, [[up(q[0], -0.55), up(q[1], -0.55)], [up(q[0], 0.34), up(q[1], 0.34)]], { two: true, swap: true }); k.skin(TIN, [[up(p[1], -0.4), up(q[1], -0.4)], [up(p[1], 0.34), up(q[1], 0.34)]], { two: true, swap: true }); k.skin(TIN, [[up(p[0], -0.4), up(q[0], -0.4)], [up(p[0], 0.34), up(q[0], 0.34)]], { two: true, swap: true }); }
  // the operator's cabin in the corner beside the line, and the open side
  const cx = 5.3, cz = 11.2; k.box(CHAR, 0.1, e1 - floor + 1, z1 - cz, x1, (e1 + floor - 1) / 2, (cz + z1) / 2); k.box(LINING, 0.1, e1 - floor - 0.4, z1 - cz, cx, (e1 + floor) / 2 - 0.3, (cz + z1) / 2); k.box(LINING, x1 - cx, e1 - floor - 0.4, 0.1, (cx + x1) / 2, (e1 + floor) / 2 - 0.3, cz);
  window(k, 6.7, floor + 2.3, z1 + 0.08, 2, 1.9, 0, BLUE); window(k, cx - 0.06, floor + 2.2, 13.7, 2.2, 1.2, Math.PI / 2, BLUE); window(k, 6.7, floor + 2.2, cz - 0.06, 1.5, 1.2, 0, BLUE);
  k.box(IVORY, 0.35, e1 - floor + 0.5, 0.35, x1, (e1 + floor - 0.7) / 2, -2.4); k.box(DARK, 0.4, 1.3, 0.4, x1, floor + 0.6, -2.4); k.box(IVORY, 0.3, 0.5, cz - z0, x1, e1 - 0.4, (cz + z0) / 2);
  if (lod) return;
  for (let z = z0 + 1; z < z1; z += 2.1) k.bar(IVORY, [x0 + 0.1, e0 - 0.16, z], [x1, e1 - 0.16, z], 0.1, 0.24); for (const x of [-3, 1.5, 5]) k.box(look('paint', 0xb9a98c, { light: 0.7 }), 0.25, 0.4, long - 0.5, x, roofAt(x) - 0.5, mid);
  for (let z = z0 + 3; z < z1 - 1; z += 4) k.box(IVORY, 0.25, e0 - floor, 0.3, x0 + 0.35, (e0 + floor) / 2, z);
  for (let y = plinth + 0.5; y < 2.8; y += 0.7) k.box(STEEL, 0.06, 0.1, long - 0.6, x0 + 0.24, y, mid);
}

/** Either building from far away: walls, roof and dark openings. */
export function farHall(k, floor, top) {
  const H = HALLS[top ? 'upper' : 'lower'], { x0, x1, z0, z1 } = H, line = top ? [[x0, H.eave[0]], [x1, H.eave[1]]] : [[x0, H.eave[0]], [H.ridge, H.eave[1]], [x1, H.eave[2]]], lk = top ? CHAR : TAUPE, over = line.map(([x, y], i) => [x + (i ? (i === line.length - 1 ? 0.5 : 0) : -0.5), y + 0.2]);
  k.plate(lk, [[x0, floor - 2], [x1, floor - 2], ...line.slice().reverse()], z1 - z0, 0, 0, (z0 + z1) / 2, 'xy'); k.skin(ROOF, [z0 - 0.5, z1 + 0.5].map(z => over.map(([x, y]) => [x, y, z])), { inside: DARK });
  if (top) k.box(CONCRETE, x1 - x0 + 0.2, 3.65, z1 - z0 + 0.2, (x0 + x1) / 2, floor - 0.58, (z0 + z1) / 2);
  for (const s of [-1, 1]) k.box(DARK, H.bay - 0.4, 3.6, 0.1, s * (H.bay / 2 + 0.1), floor + 1.8, z1 + 0.06); if (top) k.box(DARK, 0.1, 6, cz0(H), x1 + 0.03, floor + 3, 1); else k.box(DARK, 4.6, 4.3, 0.1, -12.1, floor + 2.1, z0 - 0.06);
}
const cz0 = H => 11.2 - H.z0 - 1;
