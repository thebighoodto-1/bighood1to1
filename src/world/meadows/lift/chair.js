// The chairs, modelled on photos of each lift. A chair hangs from its grip at the origin; riders face
// +z; +x is the tower side of the line. Styles: six (Mt. Hood Express: a broad C-shaped arm, a wide frame, three footrest pads
// on top), omega (square frame with round corners on a J-shaped arm; Pad and Back differ in the seat), arceaux (Cascade and
// Hood River: a broad flat-topped hoop whose sides lean out as they come down, a lighter hoop behind the back; see below). Levels: 0 close by, 1 to 130 m, 2 beyond.
import * as THREE from 'three';
import { look, built } from '../kit/build.js';
import { HANG } from './line.js';

const STEEL = look('galv', 0xc9ced1, { snow: 0.15 }), ARM = look('galv', 0xb9bfc2), DARK = look('paint', 0x1d2022), BLACK = look('rubber', 0x141517), SPRING = look('paint', 0x0c0d0e), ROLL = look('rubber', 0x2c2e30), PLATE = look('paint', 0xe9e9e4), BACK = look('paint', 0xb4babd), BOLT = look('galv', 0x8b9194);
const S = -HANG; // where you sit

/** The grip on the rope: jaws, the springs that hold them shut, and the arm and rollers the station opens it with. */
function grip(k, poma) {
  k.box(ARM, 0.13, 0.15, 0.4, 0, 0.0, 0, 0.02); k.box(DARK, 0.05, 0.07, 0.46, 0.085, 0.04, 0, 0.01); k.box(ARM, 0.16, 0.05, 0.2, 0, -0.1, 0, 0.01);
  if (poma) { // the flat black Poma grip: two springs lying along the rope under a lever
    for (const x of [-0.13, -0.22]) k.rod(SPRING, [x, 0.07, -0.2], [x, 0.07, 0.2], 0.042, 10); k.box(DARK, 0.26, 0.05, 0.1, -0.14, 0.13, 0.2, 0.01); k.box(DARK, 0.26, 0.05, 0.1, -0.14, 0.13, -0.2, 0.01);
    k.box(DARK, 0.12, 0.16, 0.14, -0.14, 0.02, 0, 0.02); k.drum(ROLL, 0.06, 0.05, -0.3, 0.13, 0, 14);
  } else for (const z of [-0.09, 0.09]) { // the two upright coil springs of the Leitner-Poma grip
    k.rod(ARM, [-0.1, 0.06, z], [-0.3, 0.3, z], 0.018, 6); for (let i = 0; i < 6; i++) k.at(-0.13 - i * 0.028, 0.095 + i * 0.034, z, () => k.ring(SPRING, 0.05, 0.014, 0, 0, 0, { sides: 4, n: 10 }), 0, 0, 0.7); k.box(ARM, 0.12, 0.03, 0.14, -0.31, 0.31, z, 0);
  }
  for (const z of [-0.17, 0.17]) { k.bar(ARM, [0.04, 0.02, z], [-0.3, -0.01, z * 0.8], 0.04, 0.06); k.drum(ROLL, 0.055, 0.045, -0.3, -0.01, z * 0.8, 14); k.drum(ROLL, 0.05, 0.04, 0.17, 0.0, z, 12); k.drum(BOLT, 0.018, 0.1, 0.13, 0, z, 6); }
}
const arc = (pts, n = 24) => new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal').getPoints(n).map(p => p.toArray());
/** A flat bar following a curve: `wide` across, `thick` through. */
function strap(k, lk, path, wide, thick) { const rows = path.map((p, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * thick / 2, ny = (b[0] - a[0]) / l * thick / 2, w = wide / 2; return [[p[0] + nx, p[1] + ny, p[2] - w], [p[0] + nx, p[1] + ny, p[2] + w], [p[0] - nx, p[1] - ny, p[2] + w], [p[0] - nx, p[1] - ny, p[2] - w], [p[0] + nx, p[1] + ny, p[2] - w]]; }); k.skin(lk, rows, { two: false, sharp: true, inside: lk }); }

function cushion(k, lk, w, h, d, x, y, z, tilt = 0) { k.at(x, y, z, () => k.box(lk, w, h, d, 0, 0, 0, Math.min(w, h, d) * 0.3), 0, tilt); }

/** A tube through points [x, y, z, r], each corner rounded by its own r. */
export function hoop(k, lk, pts, radius, { sides, n, closed = false }) {
  const V = p => new THREE.Vector3(p[0], p[1], p[2]), m = pts.length, out = [];
  pts.forEach((p, i) => { const at = V(p), r = p[3] || 0; if (!closed && (i === 0 || i === m - 1) || !r) { out.push(at); return; }
    const a = V(pts[(i + m - 1) % m]), b = V(pts[(i + 1) % m]), from = at.clone().add(a.clone().sub(at).setLength(Math.min(r, at.distanceTo(a) * 0.5))), to = at.clone().add(b.clone().sub(at).setLength(Math.min(r, at.distanceTo(b) * 0.5)));
    for (let j = 0; j <= n; j++) { const t = j / n; out.push(from.clone().multiplyScalar((1 - t) ** 2).addScaledVector(at, 2 * t * (1 - t)).addScaledVector(to, t * t)); } });
  if (closed) out.push(out[0].clone()); k.pipe(lk, out.map(p => p.toArray()), radius, { sides, round: 0, steps: 1 });
}
/** The Poma quad chair of the nineties, sized from photos of chairs 12 and 17 (Hood River) and 47 and 97 (Cascade): 2.46 m across, 1.85 m from
 *  the flat top to under the seat. runs = the arm's foot runs on along the top bar (Cascade) or stops past the middle (Hood River). */
function arceaux(k, { W, top, zt, fine, SEAT, runs }) {
  const A = W + 0.1, low = S - 0.12, tube = { sides: fine ? 10 : 4, n: fine ? 7 : 2 }, thin = { sides: fine ? 7 : 3, n: fine ? 5 : 1 }, full = 2 * W - 0.06, RIB = ARM;
  // the grip: black jaws, two upright coil springs beside the arm, pale guide rollers fore and aft
  k.box(DARK, 0.12, 0.15, 0.34, 0, 0, 0, fine ? 0.025 : 0); k.box(DARK, 0.2, 0.3, 0.2, -0.13, -0.11, 0, fine ? 0.02 : 0);
  if (fine) {
    for (const z of [-0.1, 0.1]) { k.rod(DARK, [-0.19, 0.08, z], [-0.19, -0.34, z], 0.022, 7); for (let i = 0; i < 7; i++) k.ring(SPRING, 0.048, 0.015, -0.19, 0.03 - i * 0.05, z, { sides: 4, n: 10 }); }
    for (const z of [-0.25, 0.25]) { k.bar(DARK, [0.02, 0.02, z * 0.5], [0.02, 0.05, z], 0.05, 0.08); k.drum(PLATE, 0.062, 0.05, 0.06, 0.05, z, 16); k.drum(DARK, 0.022, 0.07, 0.06, 0.05, z, 8); } k.bar(DARK, [-0.1, 0.06, 0], [-0.34, 0.1, 0], 0.07, 0.05); k.drum(PLATE, 0.05, 0.045, -0.35, 0.1, 0, 14);
  }
  // the arm: out to the side, straight down, and round under itself onto the top bar
  hoop(k, ARM, [[0, -0.05, 0], [-0.12, -0.16, 0, 0.08], [-0.42, -0.75, -0.02, 0.3], [-0.44, top + 0.085, zt, 0.36], [runs ? 0.68 : 0.17, top + 0.085, zt]], 0.047, tube);
  // the main hoop, and the flat bar that stiffens its top
  const side = s => [[s * A * 0.84, top, zt, 0.5], [s * A, S + 0.2, -0.25, 0.34], [s * A * 0.95, low, -0.12, 0.13], [s * A * 0.9, low, 0.2]];
  hoop(k, STEEL, [...side(-1).reverse(), ...side(1)], 0.036, tube); k.box(ARM, A * 1.24, 0.075, 0.022, 0, top - 0.035, zt + 0.035, fine ? 0.006 : 0);
  // the lighter hoop behind the back, hung from the flat bar
  const y = top - 0.56, back = s => [[s * A * 0.84, y, -0.3, 0.24], [s * A * 0.86, low - 0.1, -0.46, 0.22]];
  hoop(k, STEEL, [...back(-1).reverse(), ...back(1)], 0.021, { ...thin, closed: true });
  for (const s of [-1, 1]) { hoop(k, STEEL, [[s * A * 0.44, top - 0.05, zt + 0.02], [s * A * 0.47, y + 0.07, -0.25, 0.1], [s * A * 0.52, y, -0.3]], 0.017, thin); if (fine) hoop(k, BLACK, [[s * A * 0.47, y + 0.03, -0.27], [s * A * 0.47, y - 0.05, -0.2, 0.05], [s * A * 0.47 - s * 0.1, y - 0.04, -0.16]], 0.016, thin); }
  // seat: one long black pad on a steel channel; back: three panels with steel ribs up the joints
  cushion(k, SEAT, full, 0.1, 0.5, 0, S, 0.03); k.box(ARM, full + 0.06, 0.075, 0.05, 0, low + 0.01, 0.2, fine ? 0.008 : 0); k.box(ARM, full + 0.06, 0.06, 0.05, 0, low + 0.01, -0.16, 0);
  const third = full / 3; for (let j = 0; j < (fine ? 3 : 1); j++) cushion(k, SEAT, fine ? third - 0.022 : full, 0.42, 0.055, fine ? (j - 1) * third : 0, S + 0.31, -0.285, -0.12);
  if (fine) for (const x of [-1.47, -0.5, 0.5, 1.47]) { const rib = arc([[0, S + 0.53, -0.37], [0, S + 0.2, -0.33], [0, S - 0.03, -0.27], [0, low + 0.03, -0.12], [0, low + 0.03, 0.18]], 8); for (let i = 1; i < rib.length; i++) k.bar(RIB, [x * third, rib[i - 1][1], rib[i - 1][2]], [x * third, rib[i][1], rib[i][2]], 0.045, 0.014, [0, 0.3, 1]); }
  // arms: thick black bars from the back to the front corner of the seat
  k.both(() => { hoop(k, BLACK, [[W - 0.02, S + 0.25, -0.3], [W + 0.03, S + 0.24, 0.16, 0.12], [W + 0.02, S + 0.02, 0.27]], fine ? 0.029 : 0.034, thin); });
  // its number, bolted over the joint
  k.box(PLATE, 0.25, 0.2, 0.012, 0, top + 0.025, zt + 0.062); if (fine) { k.box(look('paint', 0x23406e), 0.1, 0.09, 0.005, 0, top + 0.01, zt + 0.07); for (const x of [-0.09, 0.09]) k.bolt(BOLT, x, top + 0.095, zt + 0.07, 0.014, 0.02, 'z'); }
}

/** One chair. seats = places across, colour = of the cushions. */
export function chair(seats, style, colour, lod) {
  const W = seats * 0.265 + 0.07, six = style === 'six', egg = style.startsWith('arceaux'), SEAT = look('vinyl', colour, { snow: 0.1 }), top = six ? -1.98 : egg ? -2.02 : -2.16, zt = -0.05, fine = lod === 0, tube = { sides: fine ? 9 : 4, steps: fine ? 6 : 2 };
  const crown = egg ? 0.74 * (W + 0.1) : W + 0.03, round = six ? 0.34 : 0.36, wide = W + (egg ? 0.1 : 0.03);
  if (lod === 2) return built(k => {
    k.box(ARM, 0.1, -top, 0.1, six ? -0.28 : egg ? -0.25 : -0.08, top / 2, 0); k.box(STEEL, 2 * crown, 0.09, 0.09, 0, top, zt); k.both(() => k.bar(STEEL, [crown, top, zt], [wide, S, -0.2], 0.09, 0.09, [1, 0, 0]));
    k.box(SEAT, 2 * W - 0.08, 0.11, 0.5, 0, S, 0.04); k.box(style === 'omegaBack' || six ? BACK : SEAT, 2 * W - 0.08, 0.36, 0.08, 0, S + 0.34, -0.3);
  });
  if (egg) return built(k => arceaux(k, { W, top, zt, fine, SEAT, runs: style === 'arceaux' }));
  return built(k => {
    if (fine) grip(k, style === 'omega'); else { k.box(ARM, 0.16, 0.18, 0.4, 0, 0.01, 0); k.box(DARK, 0.2, 0.16, 0.2, -0.16, 0.12, 0); }
    // the arm down from the rope
    if (six) { strap(k, ARM, arc([[-0.02, -0.06, 0], [-0.3, -0.2, 0], [-0.52, -0.62, -0.01], [-0.56, -1.05, -0.03], [-0.46, -1.45, -0.04], [-0.22, -1.72, zt], [0, top + 0.1, zt]], fine ? 22 : 7), 0.24, 0.1); k.box(ARM, 0.36, 0.2, 0.22, 0, top + 0.07, zt, 0.03); if (fine) { k.rod(ARM, [0, top + 0.08, zt - 0.16], [0, top + 0.08, zt + 0.16], 0.07, 14); k.box(DARK, 0.2, 0.1, 0.02, 0, top + 0.1, zt + 0.17, 0.005); k.rod(ARM, [0, -0.08, -0.15], [0, -0.08, 0.15], 0.065, 12); } }
    else { k.pipe(ARM, [[0, -0.04, 0], [-0.05, -0.2, 0], [-0.52, -0.6, -0.02], [-0.55, top + 0.34, zt], [-0.38, top + 0.13, zt], [0.05, top + 0.13, zt]], 0.05, { ...tube, round: 0.3 }); k.box(ARM, 0.42, 0.17, 0.06, 0, top + 0.1, zt + 0.02, 0.01); k.box(ARM, 0.42, 0.17, 0.06, 0, top + 0.1, zt - 0.08, 0.01); }
    // the frame, in one bent tube from knee to knee over the top
    const side = s => [[s * wide, top, zt], [s * (wide + (six ? 0.1 : 0.03)), -2.9, -0.19], [s * wide, S - 0.08, -0.33], [s * W, S - 0.09, 0.28]];
    k.pipe(STEEL, [...side(-1).reverse(), ...side(1)], six ? 0.042 : 0.034, { ...tube, round });
    k.both(() => k.pipe(STEEL, [[W + 0.06, S + 0.42, -0.3], [W + 0.06, S + 0.4, 0.24], [W + 0.01, S - 0.08, 0.26]], 0.022, { ...tube, sides: fine ? 7 : 3, round: 0.1, steps: fine ? 4 : 1 })); // armrests
    for (const [y, z] of fine ? [[S - 0.08, -0.14], [S - 0.08, 0.24], [S + 0.16, -0.32], [S + 0.54, -0.35]] : [[S - 0.08, 0.24], [S + 0.54, -0.35]]) k.rod(STEEL, [-W, y, z], [W, y, z], 0.022, fine ? 8 : 4);
    // seat and back
    const lanes = Array.from({ length: seats }, (_, j) => (j - (seats - 1) / 2) * 0.53), full = 2 * W - 0.1;
    if (six) { for (const x of fine ? lanes : [0]) { const w = fine ? 0.515 : full; cushion(k, SEAT, w, 0.1, 0.5, x, S, 0.04); cushion(k, SEAT, w, 0.52, 0.08, x, S + 0.29, -0.25, -0.1); } k.at(0, S + 0.28, -0.305, () => k.box(BACK, full, 0.54, 0.02, 0, 0, 0, fine ? 0.008 : 0), 0, -0.1); k.box(BACK, full, 0.03, 0.46, 0, S - 0.065, 0.03); }
    else { if (style === 'omega' && fine) for (const z of [-0.15, 0.02, 0.19]) k.box(SEAT, full, 0.07, 0.155, 0, S, z, 0.02); else cushion(k, SEAT, full, 0.09, 0.48, 0, S, 0.04); cushion(k, SEAT, full, 0.44, 0.06, 0, S + 0.27, -0.26, -0.08); if (style === 'omegaBack') k.at(0, S + 0.27, -0.305, () => k.box(BACK, full, 0.48, 0.02), 0, -0.08); }
    // the restraint bar, swung up, with what you put your skis on
    if (six) for (const x of [-0.62 * W, 0, 0.62 * W]) {
      if (!x && !fine) continue; k.box(BLACK, 0.62, 0.05, 0.16, x + (x ? 0 : 0.0), top + (x ? 0.1 : 0.2), zt + 0.02, fine ? 0.02 : 0);
      if (fine) { k.rod(DARK, [x - 0.1, top + 0.08, zt], [x, top - 0.28, zt + 0.2], 0.018, 6); k.rod(DARK, [x + 0.1, top + 0.08, zt], [x, top - 0.28, zt + 0.2], 0.018, 6); k.pipe(BLACK, [[x - 0.03, top - 0.28, zt + 0.2], [x - 0.05, top - 0.5, zt + 0.22], [x + 0.13, top - 0.52, zt + 0.24]], 0.022, { sides: 6, round: 0.06, steps: 2 }); }
    } else {
      const y = top - 0.38, w = W - 0.1;
      k.pipe(STEEL, [[-w - 0.1, y - 0.5, -0.17], [-w, y, 0.02], [w, y, 0.02], [w + 0.1, y - 0.5, -0.17]], 0.018, { ...tube, sides: fine ? 7 : 3, round: 0.16 });
      if (fine) for (const x of [-0.5, 0.5]) { k.rod(DARK, [x * w, y, 0.02], [x * w, y - 0.05, 0.2], 0.014, 5); k.pipe(STEEL, [[x * w - 0.3, y - 0.1, 0.22], [x * w - 0.24, y + 0.02, 0.2], [x * w + 0.24, y + 0.02, 0.2], [x * w + 0.3, y - 0.1, 0.22]], 0.015, { sides: 6, round: 0.06, steps: 2 }); k.box(BLACK, 0.16, 0.05, 0.06, x * w, y + 0.02, 0.2, 0.015); }
    }
    k.box(PLATE, 0.24, 0.17, 0.012, six ? 0 : 0.02, six ? top - 0.16 : top + 0.13, six ? zt + 0.06 : zt + 0.08); // its number
    if (fine) { k.box(DARK, 0.1, 0.09, 0.005, six ? 0 : 0.02, six ? top - 0.16 : top + 0.13, six ? zt + 0.068 : zt + 0.088); for (const x of [-0.14, 0.14]) for (const z of [-1, 1]) k.bolt(BOLT, x, top + 0.07, zt + z * (six ? 0.11 : 0.1), 0.018, 0.03, 'z'); }
  });
}
