// The small things round the lodges: cars in the car park, picnic tables, ski racks, wooden light poles, a groomer and sleds.
import { look, built } from '../kit/build.js';
import { pillow } from '../lift/terminal.js';
import { BUILDINGS, out } from './site.js';

const BLACK = look('rubber', 0x18191b), STEEL = look('galv', 0xb5bbbe, { snow: 0.3 }), WOOD = look('wood', 0x9c8463, { snow: 0.55 }), POLE = look('log', 0x8f7556), SNOW = look('snow'), GLASS = look('glass', 0x14181b), DARK = look('paint', 0x1d1f21), RED = look('paint', 0x8e2a22, { snow: 0.3 }), LAMP = look('paint', 0xd8d8cf);
export const PAINTS = [0xc9cbca, 0x2a2c2e, 0x6e7376, 0x8f9497, 0x1f2c3b, 0x5d2024, 0x3b4a3f, 0xd6d6d2, 0x40464b, 0x4b5a68, 0x7a7466, 0x17191a];

// side profile of each kind: [z, sill, belt line, roof] from tail to nose, and the half width
const CARS = [
  { w: 0.93, body: [[-2.25, 0.5, 0.95, 0.95], [-2.2, 0.4, 1.02, 1.1], [-1.95, 0.35, 1.05, 1.66], [-0.6, 0.35, 1.03, 1.76], [0.25, 0.35, 1.0, 1.7], [1.0, 0.35, 1.0, 1.02], [1.95, 0.38, 0.9, 0.9], [2.28, 0.45, 0.72, 0.72]] }, // a tall wagon
  { w: 0.89, body: [[-2.3, 0.5, 0.85, 0.85], [-2.25, 0.38, 0.95, 0.96], [-1.6, 0.3, 0.96, 1.02], [-0.85, 0.3, 0.94, 1.42], [0.1, 0.3, 0.92, 1.43], [0.95, 0.3, 0.9, 0.92], [1.95, 0.34, 0.8, 0.8], [2.28, 0.42, 0.62, 0.62]] }, // a saloon
  { w: 0.97, body: [[-2.75, 0.6, 1.1, 1.1], [-2.7, 0.55, 1.15, 1.15], [-0.75, 0.5, 1.15, 1.17], [-0.65, 0.45, 1.13, 1.82], [0.55, 0.45, 1.12, 1.84], [1.25, 0.45, 1.1, 1.12], [2.3, 0.5, 1.02, 1.02], [2.6, 0.55, 0.85, 0.85]] }, // a pickup
];
/** A parked car facing +z. Its paint comes from the instance. */
export function car(kind, fine) {
  const { w, body } = CARS[kind], PAINT = look('paint', 0xffffff, { dye: true, snow: 0.35 }), ROOF = look('paint', 0xffffff, { dye: true, snow: 0.72 });
  return built(k => {
    const sec = ([z, sill, belt, roof], i) => { const c = i === 0 || i === body.length - 1 ? 0.86 : 1, t = roof > belt + 0.2 ? 0.8 : 0.94; return [[-w * c * 0.9, sill, z], [-w * c, sill + 0.18, z], [-w * c, belt - 0.1, z], [-w * c * 0.95, belt, z], [-w * c * t, roof - 0.05, z], [-w * c * t * 0.88, roof, z], [w * c * t * 0.88, roof, z], [w * c * t, roof - 0.05, z], [w * c * 0.95, belt, z], [w * c, belt - 0.1, z], [w * c, sill + 0.18, z], [w * c * 0.9, sill, z]]; }, rows = body.map(sec), strip = (lk, a, b, rs = rows, o = {}) => k.skin(lk, rs.map(r => r.slice(a, b + 1)), o);
    strip(PAINT, 0, 3); strip(PAINT, 8, 11); const cab = body.findIndex(s => s[3] > s[2] + 0.2), end = body.length - 1 - [...body].reverse().findIndex(s => s[3] > s[2] + 0.2), house = rows.slice(cab - 1, end + 2);
    strip(GLASS, 3, 4, house); strip(GLASS, 7, 8, house); strip(ROOF, 4, 7); k.skin(GLASS, [house.at(-2), house.at(-1)].map((r, i) => [[r[5][0] * 0.96, r[5][1] + 0.012 * 1, r[5][2] + 0.02], [r[6][0] * 0.96, r[6][1] + 0.012, r[6][2] + 0.02]])); k.skin(GLASS, [house[0], house[1]].map(r => [[r[5][0] * 0.94, r[5][1] + 0.012, r[5][2] - 0.02], [r[6][0] * 0.94, r[6][1] + 0.012, r[6][2] - 0.02]]));
    for (const e of [0, rows.length - 1]) { const r = rows[e], z = r[0][2]; k.plate(PAINT, r.map(q => [q[0], q[1]]).reverse().slice(), 0.04, 0, 0, z, 'xy'); k.box(DARK, 2 * w * 0.84, 0.16, 0.1, 0, r[0][1] + 0.1, z); for (const s of [-1, 1]) k.box(e ? LAMP : look('paint', 0x7a1a18), 0.3, 0.13, 0.08, s * w * 0.62, r[3][1] - 0.18, z + (e ? 0.01 : -0.01)); }
    k.box(BLACK, 2 * w * 0.86, 0.3, body.at(-1)[0] - body[0][0] - 0.5, 0, 0.45, 0); const ax = body.at(-1)[0] - 0.85, bx = body[0][0] + 0.85; for (const z of [ax, bx]) for (const s of [-1, 1]) { k.drum(BLACK, 0.34, 0.24, s * (w - 0.1), 0.34, z, fine ? 16 : 7); if (fine) k.drum(STEEL, 0.19, 0.25, s * (w - 0.09), 0.34, z, 10); }
    if (fine) { for (const s of [-1, 1]) { k.box(PAINT, 0.1, 0.13, 0.17, s * (w + 0.1), body[3][2] + 0.1, body[end][0] + 0.25, 0.03); const r = body[end][3]; if (kind !== 1) k.rod(DARK, [s * w * 0.62, r + 0.05, body[cab][0] + 0.2], [s * w * 0.62, r + 0.05, body[end][0] - 0.1], 0.02, 5); } if (kind === 0) { k.box(DARK, 0.9, 0.3, 1.9, 0.1, body[3][3] + 0.24, -0.6, 0.12); } }
    if (kind !== 2) k.add(SNOW, pillow(w * 1.1, 0.14, 1.2, 1).translate(0, body[3][3] - 0.01, -0.5));
  });
}

export function table(k) { for (const z of [-0.28, 0, 0.28]) k.box(WOOD, 1.9, 0.05, 0.26, 0, 0.76, z, 0.01); for (const z of [-0.72, 0.72]) k.box(WOOD, 1.9, 0.05, 0.27, 0, 0.45, z, 0.01); for (const x of [-0.7, 0.7]) { k.bar(WOOD, [x, -0.3, -0.75], [x, 0.74, -0.2], 0.05, 0.1); k.bar(WOOD, [x, -0.3, 0.75], [x, 0.74, 0.2], 0.05, 0.1); k.box(WOOD, 0.05, 0.1, 1.7, x, 0.4, 0); } }
const PAIRS = [0x5f3a33, 0x36454c, 0x2a2b2d, 0x8b846a, 0x4b5547, 0x7f8284].map(c => look('paint', c));
/** A rack with skis and boards leaning in it. */
export function rack(k, n = 0) {
  for (const x of [-1.5, 1.5]) { k.bar(WOOD, [x, -0.4, -0.45], [x, 1.05, 0], 0.07, 0.1); k.bar(WOOD, [x, -0.4, 0.45], [x, 1.05, 0], 0.07, 0.1); } for (const y of [0.35, 1.02]) k.rod(STEEL, [-1.6, y, 0], [1.6, y, 0], 0.025, 8);
  for (let i = 0; i < 9; i++) { const r = Math.abs(Math.sin((i + n * 9) * 78.233) * 43758.5) % 1; if (r < 0.25) continue; const s = r > 0.6 ? 1 : -1, x = -1.35 + i * 0.335, lk = PAIRS[Math.floor(r * 997) % 6], board = r > 0.9;
    k.at(x, -0.06, s * 0.42, () => { if (board) { k.box(lk, 0.28, 1.5, 0.014, 0, 0.75, 0, 0.006); k.rod(lk, [0, 1.5, -0.007], [0, 1.5, 0.007], 0.14, 14); } else for (const o of [-0.05, 0.05]) k.skin(lk, [[0, 0.04, 0.02], [0.3, 0.05, 0], [0.9, 0.042, 0], [1.5, 0.05, 0], [1.68, 0.04, 0.05], [1.74, 0.015, 0.09]].map(([y, w, b]) => [[o - w, y, b], [o + w, y, b]]), { two: true }); }, 0, -s * 0.34); }
}
export function lightPole(k, h = 9) { k.rod(POLE, [0, -1.5, 0], [0, h, 0], 0.17, 10, 0.12); k.box(POLE, 2, 0.12, 0.12, 0, h - 0.4, 0); for (const x of [-0.85, 0, 0.85]) k.at(x, h - 0.1, 0.1, () => { k.box(DARK, 0.4, 0.3, 0.22, 0, 0, 0, 0.03); k.box(LAMP, 0.34, 0.24, 0.02, 0, 0, 0.115); }, 0, 0.5); }
/** The groomer: cab on wide tracks, blade in front, tiller behind, facing +z. */
export function groomer(k) {
  k.both(() => { const path = [[1.5, 0.15, -1.9], [1.5, 0.05, -1.5], [1.5, 0.05, 1.6], [1.5, 0.3, 2.1], [1.5, 0.75, 2.2], [1.5, 0.95, 1.8], [1.5, 1.0, -1.7], [1.5, 0.8, -2.15], [1.5, 0.15, -1.9]]; k.skin(BLACK, path.map(([, y, z]) => [[0.95, y, z], [2.1, y, z]]), { two: true }); for (let z = -1.5; z <= 1.6; z += 0.62) k.drum(DARK, 0.36, 0.3, 1.5, 0.45, z, 14); for (let z = -1.6; z < 1.8; z += 0.32) { k.box(STEEL, 1.2, 0.06, 0.05, 1.52, 1.02, z); k.box(STEEL, 1.2, 0.06, 0.05, 1.52, 0.03, z); } });
  k.box(RED, 1.9, 0.75, 4.2, 0, 1.0, -0.1, 0.06); k.box(RED, 3.6, 0.12, 3.9, 0, 1.32, -0.1, 0.03); k.at(0, 1.35, 0.95, () => { k.box(GLASS, 2.0, 1.25, 1.5, 0, 0.68, 0, 0.2); k.box(RED, 2.05, 0.16, 1.6, 0, 1.36, -0.05, 0.05); k.box(DARK, 1.7, 0.12, 0.2, 0, 1.5, 0.5, 0.03); for (const x of [-0.6, -0.2, 0.2, 0.6]) k.box(LAMP, 0.2, 0.12, 0.05, x, 1.5, 0.62); }); k.box(DARK, 2.8, 0.7, 1.8, 0, 1.65, -1.1, 0.08); k.rod(DARK, [0.9, 1.9, -0.3], [0.9, 2.9, -0.35], 0.07, 8);
  const blade = [[0.06, 3.5], [0.5, 3.28], [0.95, 3.3], [1.25, 3.5]]; k.skin(RED, blade.map(([y, z]) => [[-2.5, y, z + 0.35], [-1.9, y, z], [1.9, y, z], [2.5, y, z + 0.35]]), { two: true }); k.both(() => k.bar(DARK, [0.7, 0.55, 1.9], [0.9, 0.55, 3.3], 0.16, 0.2)); k.box(DARK, 4.6, 0.5, 0.9, 0, 0.35, -3.2, 0.1); k.box(BLACK, 4.6, 0.06, 0.9, 0, 0.08, -3.9); k.both(() => k.bar(DARK, [0.7, 0.8, -2.1], [0.7, 0.5, -3.0], 0.15, 0.2));
}
export function sled(k, lk = look('paint', 0xb7bcbe)) { k.both(() => { k.skin(DARK, [[-0.1, 1.55], [0.02, 1.35], [0, 0.6]].map(([y, z], i) => [[0.42, 0.06 + (i === 0 ? 0.16 : 0), z], [0.6, 0.06 + (i === 0 ? 0.16 : 0), z]]), { two: true }); k.bar(STEEL, [0.5, 0.1, 1], [0.25, 0.5, 0.75], 0.04, 0.05); k.rod(DARK, [0.05, 1.0, 0.25], [0.4, 1.02, 0.15], 0.02, 6); }); k.box(BLACK, 0.42, 0.28, 1.9, 0, 0.16, -0.55, 0.1); k.flesh(lk, [[0, 0.5, 1.2, 0.18, 0.1], [0, 0.55, 0.85, 0.36, 0.22], [0, 0.6, 0.35, 0.34, 0.26], [0, 0.5, 0.0, 0.2, 0.16]], { sides: 12 }); k.flesh(BLACK, [[0, 0.58, 0.0, 0.17, 0.12], [0, 0.56, -0.6, 0.19, 0.13], [0, 0.6, -1.2, 0.17, 0.1]], { sides: 10 }); k.at(0, 0.95, 0.5, () => k.box(GLASS, 0.5, 0.32, 0.02, 0, 0, 0), 0, -0.6); }

const H = BUILDINGS.south, on = (x, z) => out(H, x, z); // the patio, in the long lodge's frame
/** Everything on the patio and round it as [what, x, z, turn, n], in world metres. */
export function furniture() {
  const list = [], t = H.turn;
  for (let i = 0; i < 12; i++) { const [x, z] = on(-1 + (i % 6) * 8.2 + (i > 5 ? 3.4 : 0), i > 5 ? 20.6 : 17.2); list.push(['table', x, z, t + Math.sin(i * 7) * 0.25, i]); }
  for (let i = 0; i < 9; i++) { const [x, z] = on(-50 + i * 4.3, 15.4); list.push(['rack', x, z, t, i]); } for (let i = 0; i < 5; i++) { const [x, z] = on(8 + i * 4.3, 24.2); list.push(['rack', x, z, t, i + 20]); }
  for (const [a, b, r] of [[-58, 17, 0.4], [-20, 30, 0], [14, 31, 0], [50, 22, -0.5], [-58, -16, 2.4], [-10, -14, 3]]) { const [x, z] = on(a, b); list.push(['pole', x, z, t + r, 0]); }
  list.push(['groomer', 22, 94, 2.2, 0], ['sled', 24, -57, 0.6, 0], ['sled', 22.2, -58.3, 0.75, 1], ['sled', -20, 91, 2.5, 2]); return list;
}
export const SHAPES = { table: [table], rack: [0, 1, 2, 3].map(n => k => rack(k, n)), pole: [k => lightPole(k)], groomer: [groomer], sled: [k => sled(k), k => sled(k, look('paint', 0x2b2d2f))] };
