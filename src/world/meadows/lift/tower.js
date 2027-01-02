// Tower heads and masts. The head has y = 0 at the rope, +z uphill along the line, and everything stays inboard of the rope
// (|x| < gauge) so chair hangers pass outside. Poma lifts carry the open frame on leaning posts; Mt. Hood Express the braced truss.
// Where the rope turns upwards at a tower it would lift off its wheels, so there the whole train sits on top of it instead (hold).
import { CylinderGeometry } from 'three';
import { look, built } from '../kit/build.js';

const STEEL = look('galv', 0xe9ecee, { snow: 0.45 }), DULL = look('galv', 0xb9bfc2, { snow: 0.2 }), ALU = look('galv', 0xffffff), LINER = look('rubber', 0x1c1d1f), DARK = look('paint', 0x2b2f33), GRATE = look('grate', 0xd8dde0), PLATE = look('paint', 0xf0efe8), BOLT = look('galv', 0x8f9598);
export const TRAIN = 1.45; // how far the wheels reach either side of a tower
export const WHEEL = 0.185;
const SPACE = 0.4;

/** One wheel: cast aluminium hub and flanges round a grooved rubber liner. Axle along x. */
export function wheel(b, x, y, z, lod) {
  if (lod) { b.drum(LINER, WHEEL, 0.06, x, y, z, 10); b.drum(ALU, WHEEL * 0.78, 0.075, x, y, z, 10); return; }
  b.turned(LINER, [[-0.034, WHEEL + 0.004], [-0.018, WHEEL + 0.004], [-0.008, WHEEL - 0.006], [0.008, WHEEL - 0.006], [0.018, WHEEL + 0.004], [0.034, WHEEL + 0.004]], x, y, z, 18);
  b.turned(ALU, [[-0.042, 0.03], [-0.02, 0.06], [-0.014, 0.125], [-0.038, 0.14], [-0.034, 0.18], [0.034, 0.18], [0.038, 0.14], [0.014, 0.125], [0.02, 0.06], [0.042, 0.03]], x, y, z, 18);
  for (let i = 0; i < 5; i++) b.bolt(BOLT, x + 0.022, y + Math.sin(i * 1.257) * 0.096, z + Math.cos(i * 1.257) * 0.096, 0.012, 0.02);
  b.drum(DULL, 0.026, 0.3, x - 0.09, y, z, 8); b.drum(BOLT, 0.034, 0.03, x + 0.055, y, z, 6);
}
/** A tapered pair of side plates pivoting in the middle: half width `w` along the rope, deepest over the pivot. */
export function rocker(b, lk, x, y, z, w, deep, thin, end, drop, lod) {
  const o = [[-w - end, drop - end], [-w * 0.5, drop - deep * 0.75], [0, -deep], [w * 0.5, drop - deep * 0.75], [w + end, drop - end], [w + end, drop + end], [w * 0.3, deep * 0.35 + drop * 0.3], [-w * 0.3, deep * 0.35 + drop * 0.3], [-w - end, drop + end]];
  if (lod) { b.plate(lk, [o[0], o[2], o[4], o[5], o[8]], thin * 2, x, y, z); return; }
  for (const s of [-1, 1]) b.plate(lk, o, 0.012, x + s * thin, y, z);
  b.drum(DULL, 0.045, thin * 2 + 0.09, x, y, z, 12); b.drum(BOLT, 0.06, 0.016, x + thin + 0.03, y, z, 6); b.drum(BOLT, 0.06, 0.016, x - thin - 0.03, y, z, 6);
  for (const s of [-1, 1]) b.box(lk, thin * 2, 0.014, 0.05, x, y + drop * 0.4 - deep * 0.3, z + s * w * 0.55);
}
/** Half a sheave train (end -1 behind, +1 ahead) on both sides; it is sheared to the rope's slope. hold = wheels above the rope. */
export function sheaves(gauge, { hold = false, end = 1, lod = 0, hoop = false } = {}) {
  const up = hold ? -1 : 1; // mirrored in height when holding the rope down
  return built(k => k.both(() => {
    const X = gauge, y = v => v * up;
    for (const i of [0.5, 1.5, 2.5, 3.5]) wheel(k, X, y(-WHEEL - 0.025), end * i * SPACE, lod);
    for (const z of [0.4, 1.2]) rocker(k, STEEL, X - 0.105, y(-0.33), end * z, 0.2, 0.1 * up, 0.022, 0.035, 0.1 * up, lod);
    rocker(k, STEEL, X - 0.16, y(-0.45), end * 0.8, 0.4, 0.13 * up, 0.03, 0.045, 0.11 * up, lod);
    // half of the main beam: a deep tapered box from the pivot to the middle of the second beam
    const beam = [[0, y(-0.78)], [end * 0.45, y(-0.72)], [end * 0.9, y(-0.53)], [end * 0.9, y(-0.38)], [end * 0.4, y(-0.44)], [0, y(-0.48)]];
    if (end * up > 0) beam.reverse(); // plates want their outline one way round
    k.plate(STEEL, beam, 0.1, X - 0.26, 0, 0);
    if (!lod) {
      k.drum(DULL, 0.04, 0.2, X - 0.2, y(-0.45), end * 0.8, 12);
      // rope catcher past the last wheel, and the switch that stops the lift if the rope ever drops into it
      k.plate(STEEL, [[-0.05, 0], [0.05, 0], [0.09, y(-0.2)], [-0.02, y(-0.24)]].map(([a, c]) => [end * a, c]), 0.16, X - 0.03, y(-0.05), end * 1.72);
      k.rod(DARK, [X - 0.12, y(-0.3), end * 1.58], [X - 0.12, y(0.14), end * 1.66], 0.012, 5); k.rod(DARK, [X - 0.12, y(0.14), end * 1.66], [X + 0.02, y(0.14), end * 1.66], 0.012, 5);
      k.box(look('paint', 0xc9a21c), 0.05, 0.07, 0.09, X - 0.15, y(-0.28), end * 1.58);
      if (hoop) k.pipe(STEEL, [[X - 0.3, y(-0.5), end * 0.3], [X - 0.3, y(0.35), end * 0.4], [X - 0.3, y(0.35), end * 1.5], [X - 0.3, y(-0.35), end * 1.6]], 0.016, { sides: 6, round: 0.15 });
    }
    // work platform beside the wheels
    const near = X - 0.42, far = X - 0.98, fy = hold ? 0.55 : -0.86, L = TRAIN + 0.3;
    k.box(GRATE, far - near, 0.012, L, (near + far) / 2, fy, end * L / 2);
    for (const x of [near, far]) k.box(STEEL, 0.035, 0.07, L, x, fy - 0.03, end * L / 2);
    k.box(STEEL, 0.008, 0.11, L, far, fy + 0.06, end * L / 2); k.box(STEEL, Math.abs(far - near), 0.07, 0.03, (near + far) / 2, fy - 0.03, end * L);
    if (!lod) for (const z of [0.55, 1.15]) k.box(STEEL, Math.abs(far - near), 0.05, 0.03, (near + far) / 2, fy - 0.03, end * z);
  }));
}
const channel = (b, lk, a, c, w, h, bevel) => b.bar(lk, a, c, w, h, [0, 0, 1], bevel);

/** The cross-arm and the lifting frame on it. style: poma (open frame, leaning posts) or truss (braced, Mt. Hood Express). */
export function head(gauge, { style = 'poma', hold = false, lod = 0 } = {}) {
  const x = gauge, arm = hold ? 0.98 : -0.9, H = style === 'truss' ? 1.95 : 1.72, lo = 0.7 * x, hi = (style === 'truss' ? 0.84 : 0.8) * x, base = arm + 0.17, at = f => base + H * f, wide = f => lo + (hi - lo) * f;
  return built(k => {
    const cut = lod ? 0 : 0.012;
    // the arm: a box beam, deepest over the mast, tapering to the sheave pivots
    const end = x - 0.34, out = [[-end, 0.1], [-lo, 0.17], [lo, 0.17], [end, 0.1], [end, -0.1], [0.55, -0.2], [-0.55, -0.2], [-end, -0.1]].reverse();
    k.plate(STEEL, out, lod ? 0.3 : 0.26, 0, arm, 0, 'xy');
    if (!lod) { k.box(STEEL, 2 * lo, 0.016, 0.36, 0, arm + 0.175, 0); k.box(STEEL, 1.1, 0.016, 0.36, 0, arm - 0.2, 0); } // flange plates
    k.upright(STEEL, [[0.02, 0.06], [0.46, 0.06], [0.46, 0.02], [0.37, 0.02], [0.34, -0.3]], 0, arm - 0.24, 0, lod ? 8 : 24);
    if (!lod) for (let i = 0; i < 12; i++) k.bolt(BOLT, Math.cos(i * Math.PI / 6) * 0.415, arm - 0.17, Math.sin(i * Math.PI / 6) * 0.415, 0.025, 0.05, 'y');
    k.both(() => {
      // the stub that carries the main pivot, outside the arm's end
      const py = hold ? 0.63 : -0.63;
      k.box(STEEL, 0.28, 0.34, 0.24, x - 0.45, (arm + py) / 2 + (hold ? 0.02 : 0.02), 0, cut); k.drum(DULL, 0.075, 0.34, x - 0.28, py, 0, lod ? 8 : 16);
      if (!lod) k.drum(BOLT, 0.1, 0.02, x - 0.19, py, 0, 8);
      // the leaning post
      channel(k, STEEL, [lo, base, 0], [hi, at(1), 0], lod ? 0.14 : 0.12, 0.15, cut);
      if (!lod) { k.box(STEEL, 0.3, 0.02, 0.3, lo, base + 0.01, 0); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.bolt(BOLT, lo + i * 0.11, base + 0.03, j * 0.11, 0.016, 0.03, 'y');
        k.plate(STEEL, [[-0.1, 0], [0.16, 0.22], [0.2, 0.18], [0.06, -0.14]].reverse(), 0.02, hi, at(1) - 0.02, 0, 'xy'); } // the ear at each top corner
    });
    channel(k, STEEL, [-hi - 0.05, at(1), 0], [hi + 0.05, at(1), 0], 0.1, 0.12, cut);
    const p = lod ? 4 : 8, rail = (a, b, r) => k.rod(STEEL, a, b, r, p);
    if (style === 'truss') {
      for (const s of [-1, 1]) { // braces fan out from the mast to the corners, and back down to the arm
        channel(k, STEEL, [s * 0.18, base, 0], [s * (hi - 0.1), at(0.96), 0], 0.08, 0.1, cut); rail([s * 0.5 * hi, at(0.97), 0], [s * lo * 0.96, base + 0.05, 0], 0.036);
        if (!lod) { rail([s * 0.5 * hi, at(0.97), 0], [s * 0.5 * hi, base, 0], 0.022); rail([s * wide(0.5), at(0.5), 0], [s * 0.5 * hi, at(0.5), 0], 0.02); }
      }
      if (!lod) { k.pipe(STEEL, [[-0.24, base, 0.1], [-0.24, at(1.1), 0.1]], 0.022); k.pipe(STEEL, [[0.24, base, 0.1], [0.24, at(1.1), 0.1]], 0.022); for (let y = base + 0.25; y < at(1); y += 0.3) k.rod(STEEL, [-0.24, y, 0.1], [0.24, y, 0.1], 0.014, 6);
        k.both(() => { for (const z of [-1, 1]) k.pipe(STEEL, [[x - 1.0, arm + 0.1, z * 0.2], [x - 1.0, arm + 1.05, z * 0.2], [x - 1.0, arm + 1.05, z * 1.6], [x - 1.0, arm + 0.1, z * 1.6]], 0.02, { sides: 6, round: 0.18 }); }); } // handrails along the walkways
    } else {
      rail([-wide(0.66), at(0.66), 0], [wide(0.66), at(0.66), 0], 0.032);
      if (!lod) { k.both(() => { k.pipe(STEEL, [[0.2 * x, base, 0], [0.2 * x, at(0.47), 0], [wide(0.47) - 0.06, at(0.47), 0]], 0.026, { sides: 8, round: 0.16 }); rail([0.2 * x, at(0.24), 0], [wide(0.24), at(0.24), 0], 0.02); rail([0.085 * x, base, 0], [0.085 * x, at(1.0), 0], 0.018); }); }
    }
    if (!lod) { // anchors for the two signal cables that run from frame to frame, with their preformed grips
      k.both(() => { k.box(BOLT, 0.05, 0.08, 0.05, 0.36 * x, at(1) + 0.08, 0); for (const z of [-1, 1]) k.rod(DARK, [0.36 * x, at(1) + 0.08, z * 0.05], [0.36 * x, at(1) + 0.06, z * 0.6], 0.012, 5, 0.022); }); }
    k.box(PLATE, 0.36, 0.42, 0.012, 0, at(0.78), 0);
  });
}
/** Everything of a head in one light mesh, for towers a little way off; and a handful of boxes for far ones. */
export const midHead = (gauge, opts) => built(k => { for (const b of [head(gauge, { ...opts, lod: 1 }), sheaves(gauge, { ...opts, lod: 1, end: -1 }), sheaves(gauge, { ...opts, lod: 1, end: 1 })]) k.join(b); });
export const farHead = (gauge, { style = 'poma', hold = false } = {}) => built(k => {
  const x = gauge, arm = hold ? 0.98 : -0.9, up = hold ? 0.3 : -0.36, hi = 0.8 * x, top = arm + (style === 'truss' ? 2.1 : 1.9);
  k.box(STEEL, 2 * x - 0.5, 0.32, 0.3, 0, arm, 0); k.box(STEEL, 2 * hi + 0.2, 0.12, 0.12, 0, top, 0);
  k.both(() => { k.bar(STEEL, [0.7 * x, arm, 0], [hi, top, 0], 0.14, 0.14, [0, 0, 1]); k.box(DULL, 0.12, 0.4, 3.1, x - 0.02, up, 0); k.box(DULL, 0.56, 0.06, 3.4, x - 0.7, hold ? 0.55 : -0.86, 0); if (style === 'truss') k.bar(STEEL, [0.1, arm, 0], [hi, top, 0], 0.09, 0.09, [0, 0, 1]); });
});
/** A pair of floodlights for the lifting frame (night skiing). */
export const lamps = () => built(k => { for (const [x, a] of [[-0.8, 0.5], [0.75, -0.3]]) k.at(x, 0, 0, () => { k.rod(DARK, [0, 0, 0], [0, 0.22, 0], 0.025, 6); k.box(DARK, 0.46, 0.34, 0.2, 0, 0.38, 0, 0.03); k.box(look('glass', 0xd8dde0), 0.4, 0.28, 0.01, 0, 0.38, -0.105); k.box(DARK, 0.5, 0.02, 0.26, 0, 0.56, -0.04); }, a, -0.25); });
/** Where the glass of such a pair is: [x, y, z, turn, tilt], looking along -z. */
export const LAMPS = [[-0.8, 0.38, 0, 0.5, 0.25], [0.75, 0.38, 0, -0.3, 0.25]];
/** Height of the lifting frame's top beam, where the signal cables run, and how far out they are. */
export const frameTop = (style, hold) => (hold ? 0.98 : -0.9) + 0.17 + (style === 'truss' ? 1.95 : 1.72) + 0.08;
export const plateAt = (style, hold) => (hold ? 0.98 : -0.9) + 0.17 + (style === 'truss' ? 1.95 : 1.72) * 0.78;
/** Top of the mast below the rope. */
export const mastTop = hold => hold ? 0.72 : -1.2;

/** Unit-height tube: 0.45 m radius at the foot, 0.34 at the top. Takes the lift's colour. */
export const mast = lod => built(k => k.add(look('galv', 0xffffff, { dye: true, grow: true }), new CylinderGeometry(0.34, 0.45, 1, [26, 10, 6][lod], 1, true), [2.5, 1]));
/** Three metres of ladder with its stand-off brackets, hung down from y = 0. */
export const ladder = () => built(k => {
  for (const s of [-0.2, 0.2]) k.box(STEEL, 0.035, 3, 0.05, s, -1.5, 0);
  for (let y = -0.15; y > -3; y -= 0.3) k.rod(STEEL, [-0.2, y, 0], [0.2, y, 0], 0.015, 6);
  for (const s of [-0.2, 0.2]) k.box(STEEL, 0.03, 0.04, 0.2, s, -1.5, -0.1);
  k.rod(DARK, [0.25, 0, 0], [0.25, -3, 0], 0.012, 5); // fall-arrest cable
});
/** Bolted splice where two lengths of tube meet. */
export const collar = () => built(k => { k.upright(look('galv', 0xffffff, { dye: true, snow: 0.3 }), [[0.3, 0.07], [0.475, 0.07], [0.475, -0.07], [0.3, -0.07]], 0, 0, 0, 26); for (let i = 0; i < 16; i++) { const c = Math.cos(i * Math.PI / 8) * 0.44, s = Math.sin(i * Math.PI / 8) * 0.44; k.bolt(BOLT, c, 0, s, 0.02, 0.2, 'y'); } });
/** The foot: concrete pier with anchor bolts, and the crash pad strapped round the bottom of the tube. */
export const foot = lod => built(k => {
  k.upright(look('concrete', 0xffffff, { snow: 0.6 }), [[0.02, 0.32], [0.86, 0.32], [0.9, 0.28], [1, -1.6]], 0, 0, 0, lod ? 10 : 28);
  const PAD = look('vinyl', 0xffffff, { dye: true }); k.upright(PAD, [[0.47, 2.5], [0.58, 2.5], [0.62, 2.42], [0.68, 0.45], [0.72, 0.32]], 0, 0, 0, lod ? 8 : 24);
  if (lod) return;
  for (let i = 0; i < 12; i++) { const c = Math.cos(i * Math.PI / 6), s = Math.sin(i * Math.PI / 6); k.rod(BOLT, [c * 0.78, 0.3, s * 0.78], [c * 0.78, 0.45, s * 0.78], 0.022, 6); }
  for (const y of [0.85, 1.4, 1.95]) k.ring(look('cloth', 0xb5342a), 0.69 - 0.03 * (y - 0.45) , 0.012, 0, y, 0, { sides: 4, n: 28 });
});
