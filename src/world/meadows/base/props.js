// The small things round the lodges: cars in the car park, picnic tables, ski racks, wooden light poles, a groomer and sleds.
import { look, built } from '../kit/build.js';
import { pillow } from '../lift/terminal.js';
import { BUILDINGS, out } from './site.js';

const BLACK = look('rubber', 0x18191b), STEEL = look('galv', 0xb5bbbe, { snow: 0.3 }), WOOD = look('wood', 0x9c8463, { snow: 0.55 }), POLE = look('log', 0x8f7556), SNOW = look('snow'), GLASS = look('glass', 0x2a3236), DARK = look('paint', 0x1d1f21), RED = look('paint', 0x8e2a22, { snow: 0.3 }), LAMP = look('paint', 0xd8d8cf);
export const PAINTS = [0xd9dbda, 0x24272a, 0x7d8387, 0xaeb4b7, 0x1f4470, 0x8c1f22, 0x2f5a3f, 0xe6e6e1, 0x3f464c, 0x4f7ea6, 0xa39a82, 0x191b1e, 0xb5541f, 0x2a3c55, 0x9aa06a, 0x5c3a2a, 0xc2c6c8, 0x6b1a22];

// Side profiles from tail to nose, each row [z, sill, belt line, roof], with the half width and wheel size.
const CARS = [
  { w: 0.93, tyre: 0.35, body: [[-2.3, 0.5, 0.95, 0.95], [-2.26, 0.4, 1.02, 1.1], [-2.0, 0.34, 1.05, 1.56], [-1.75, 0.34, 1.05, 1.68], [-0.5, 0.34, 1.03, 1.72], [0.15, 0.34, 1.01, 1.66], [0.35, 0.34, 1.0, 1.58], [1.1, 0.34, 1.0, 1.03], [1.7, 0.36, 0.95, 0.96], [2.15, 0.4, 0.84, 0.85], [2.3, 0.46, 0.7, 0.7]] }, // estate
  { w: 0.89, tyre: 0.32, body: [[-2.32, 0.5, 0.85, 0.85], [-2.26, 0.36, 0.97, 0.98], [-1.75, 0.3, 0.97, 1.03], [-1.0, 0.3, 0.95, 1.36], [-0.7, 0.3, 0.94, 1.42], [0.05, 0.3, 0.93, 1.43], [0.25, 0.3, 0.92, 1.37], [1.0, 0.3, 0.91, 0.94], [1.7, 0.32, 0.86, 0.87], [2.15, 0.36, 0.76, 0.77], [2.3, 0.42, 0.62, 0.62]] }, // saloon
  { w: 0.98, tyre: 0.41, body: [[-2.8, 0.62, 1.1, 1.1], [-2.76, 0.55, 1.18, 1.18], [-0.8, 0.5, 1.17, 1.19], [-0.74, 0.47, 1.15, 1.74], [-0.55, 0.47, 1.15, 1.86], [0.45, 0.47, 1.14, 1.87], [0.65, 0.47, 1.13, 1.78], [1.3, 0.47, 1.12, 1.16], [2.1, 0.5, 1.1, 1.11], [2.55, 0.52, 1.0, 1.01], [2.7, 0.56, 0.84, 0.84]] }, // pickup
  { w: 0.98, tyre: 0.39, body: [[-2.36, 0.6, 1.1, 1.1], [-2.32, 0.48, 1.16, 1.3], [-2.15, 0.44, 1.18, 1.76], [-1.95, 0.44, 1.18, 1.86], [-0.4, 0.44, 1.17, 1.9], [0.3, 0.44, 1.15, 1.86], [0.5, 0.44, 1.14, 1.78], [1.15, 0.44, 1.12, 1.16], [1.85, 0.46, 1.09, 1.1], [2.25, 0.5, 0.98, 0.99], [2.4, 0.54, 0.82, 0.82]] }, // tall 4x4
  { w: 0.87, tyre: 0.32, body: [[-1.95, 0.48, 0.88, 0.88], [-1.92, 0.36, 0.98, 1.04], [-1.6, 0.3, 1.0, 1.44], [-1.3, 0.3, 0.99, 1.5], [-0.2, 0.3, 0.97, 1.53], [0.3, 0.3, 0.95, 1.46], [0.5, 0.3, 0.94, 1.38], [1.2, 0.3, 0.92, 0.95], [1.6, 0.32, 0.86, 0.87], [1.9, 0.36, 0.76, 0.77], [2.02, 0.42, 0.62, 0.62]] }, // hatchback
  { w: 1.0, tyre: 0.36, body: [[-2.6, 0.5, 1.1, 1.1], [-2.57, 0.38, 1.16, 1.5], [-2.45, 0.36, 1.18, 2.12], [-2.25, 0.36, 1.18, 2.24], [0.2, 0.36, 1.16, 2.26], [0.8, 0.36, 1.14, 2.14], [1.0, 0.36, 1.13, 2.02], [1.9, 0.38, 1.12, 1.2], [2.25, 0.4, 1.02, 1.04], [2.5, 0.44, 0.88, 0.9], [2.6, 0.48, 0.72, 0.72]] }, // van
];
const house = body => { const t = body.map(s => s[3] > s[2] + 0.3); return [t.indexOf(true), t.lastIndexOf(true)]; };
/** Where snow lies and a roof box sits: [half width, height, rear z, front z, drop to the front]. */
export const tops = kind => { const { w, body } = CARS[kind], [a, b] = house(body), h = body[b + 1], n = body.at(-3); return { roof: [w * 0.72, body[b - 1][3], body[a + 1][0] - 0.1, body[b][0], 0], hood: [w * 0.8, h[3], h[0] + 0.02, n[0] + 0.25, h[3] - n[3]], tail: kind === 2 ? [w * 0.88, 1.17, -2.7, -0.85, 0] : null, rack: kind !== 2 && kind !== 5 }; };
/** A parked car facing +z. Its paint comes from the instance. */
export function car(kind, fine) {
  const { w, tyre, body } = CARS[kind], PAINT = look('paint', 0xffffff, { dye: true }), use = fine ? body : body.filter((_, i) => ![3, 5, 8].includes(i)), [cab, end] = house(use), L = use.length - 1;
  return built(k => {
    const sec = ([z, sill, belt, roof], i) => { const c = i === 0 || i === L ? 0.84 : i === 1 || i === L - 1 ? 0.96 : 1, t = roof > belt + 0.3 ? 0.84 : 0.95, half = fine ? [[w * c * 0.9, sill], [w * c, sill + 0.17], [w * c * 1.01, (sill + belt) / 2 + 0.1], [w * c * 0.985, belt - 0.05], [w * c * 0.94, belt], [w * c * t, roof - 0.07], [w * c * t * 0.93, roof - 0.02], [w * c * t * 0.78, roof]] : [[w * c, sill], [w * c * 0.96, belt], [w * c * t * 0.9, roof]]; return [...half.map(([x, y]) => [-x, y, z]), ...half.slice().reverse().map(([x, y]) => [x, y, z])]; };
    const rows = use.map(sec), n = rows[0].length, B = fine ? 4 : 1, R = fine ? 5 : 2, strip = (lk, a, b, rs = rows) => k.skin(lk, rs.map(r => r.slice(a, b + 1))), mid = rows.slice(cab - 1, end + 2), lid = (r, s, d) => [r[R + 1 - (fine ? 0 : 1)], r[n - R - 2 + (fine ? 0 : 1)]].map(([x, y, z]) => [x * s, y + 0.012, z + d]);
    strip(PAINT, 0, B); strip(PAINT, n - 1 - B, n - 1); strip(GLASS, B, R, mid); strip(GLASS, n - 1 - R, n - 1 - B, mid); strip(PAINT, R, n - 1 - R);
    k.skin(GLASS, [mid.at(-2), mid.at(-1)].map((r, i) => lid(r, 0.97, 0.025 - i * 0.02))); k.skin(GLASS, [mid[0], mid[1]].map((r, i) => lid(r, 0.94, i * 0.02 - 0.025)));
    for (const e of [0, L]) { const r = rows[e], z = r[0][2], o = e ? 1 : -1, y = use[e][2]; k.plate(PAINT, r.map(q => [q[0], q[1]]).reverse(), 0.03, 0, 0, z, 'xy'); k.box(DARK, 2 * w * 0.8, 0.14, 0.12, 0, r[0][1] + 0.08, z, fine ? 0.02 : 0); for (const s of [-1, 1]) k.box(e ? LAMP : TAIL, 0.32, kind === 5 && !e ? 0.3 : 0.13, 0.1, s * w * 0.62, y - 0.07, z + o * 0.005, fine ? 0.02 : 0); if (fine) { k.box(e ? DARK : PLATE, e ? 0.7 : 0.3, 0.13, 0.05, 0, y - 0.14, z + o * 0.02); } }
    const ax = use.at(-1)[0] - 0.82, bx = use[0][0] + (kind === 2 ? 1.05 : 0.82); k.box(BLACK, 2 * w * 0.84, 0.25, ax - bx - 0.3, 0, 0.42, (ax + bx) / 2, 0);
    for (const z of [ax, bx]) for (const s of [-1, 1]) { k.drum(BLACK, tyre + 0.07, 0.03, s * (w + 0.005), tyre + 0.02, z, fine ? 18 : 7); k.drum(RUBBER, tyre, 0.22, s * (w - 0.08), tyre, z, fine ? 16 : 6); if (fine) { k.drum(STEEL, tyre * 0.6, 0.23, s * (w - 0.075), tyre, z, 10); k.drum(DARK, tyre * 0.18, 0.24, s * (w - 0.07), tyre, z, 6); } }
    if (!fine) return; const zs = f => mid[1][0][2] + (mid.at(-2)[0][2] - mid[1][0][2]) * f;
    for (const s of [-1, 1]) { k.box(PAINT, 0.12, 0.14, 0.18, s * (w + 0.1), use[end][2] + 0.1, use[end][0] + 0.4, 0.04); for (const f of kind === 2 ? [0.5] : [0.33, 0.7]) { const y0 = use[cab + 1][2], y1 = use[end - 1][3] - 0.08; k.bar(PAINT, [s * w * 0.95, y0 - 0.02, zs(f)], [s * w * 0.845, y1, zs(f)], 0.07, 0.03, [0, 0, 1]); k.box(DARK, 0.015, y0 - 0.5, 0.012, s * w * 1.012, (y0 + 0.5) / 2, zs(f)); k.box(DARK, 0.03, 0.03, 0.16, s * w * 1.0, y0 - 0.12, zs(f) - 0.12); } if (kind === 0 || kind === 3) k.rod(DARK, [s * w * 0.62, use[3][3] + 0.05, use[cab + 1][0]], [s * w * 0.62, use[end - 1][3] + 0.05, use[end - 1][0]], 0.02, 5); }
  });
}
const RUBBER = look('rubber', 0x232427), TAIL = look('paint', 0x8f1512), PLATE = look('paint', 0xc9ccc8);
/** Snow lying on a car and a box for skis, each a metre long and wide, stretched to fit by the instance. */
export const cap = () => built(k => k.add(SNOW, pillow(1, 1, 1, 1))).geometry();
export const skiBox = () => built(k => { k.box(DARK, 1, 1, 1, 0, 0.5, 0, 0.16); for (const z of [-0.25, 0.3]) k.box(STEEL, 1.5, 0.12, 0.03, 0, -0.1, z); }).geometry();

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
