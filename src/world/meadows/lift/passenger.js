// The people riding the lifts: soft clothed bodies sitting back in the chair, hips at the origin, facing +z. Four poses, each
// one mesh; the jacket takes its colour from the instance. kind 0 on skis with poles across the lap, 1 on a snowboard,
// 2 on skis looking aside with an arm on the back of the chair, 3 hunched against the wind. light = the version beyond 40 m.
import * as THREE from 'three';
import { look, built } from '../kit/build.js';

export const KINDS = 4, JACKETS = [0x4b2528, 0x2b3c4c, 0x232527, 0x3c4a3d, 0x6f5539, 0x80827e, 0x38504f, 0x5c5b43, 0x6d3b2b, 0x3f3a4a, 0x94897a];
const JACKET = look('cloth', 0xffffff, { dye: true }), SHADE = look('cloth', 0xb4b4b4, { dye: true }), ZIP = look('rubber', 0x16171a), SKIN = look('paint', 0xb98a6d), MITT = look('cloth', 0x1a1a1c), BOOT = look('paint', 0x202225), BUCKLE = look('paint', 0x9da3a6), BASE = look('paint', 0x1b1c1e), POLE = look('paint', 0x767c80);
const OUTFIT = [
  { pants: 0x24272b, helmet: 0x1c1e20, lens: 0x5a3a22, deck: 0x6e4236, scarf: 0x3a3d40 },
  { pants: 0x4a4436, helmet: 0x6b6f70, lens: 0x274a52, deck: 0x3a585a, scarf: 0x24282c },
  { pants: 0x2c3440, helmet: 0xa9aaa5, lens: 0x3d2a46, deck: 0x3c4b5c, scarf: 0x5b2a2a },
  { pants: 0x1e1f21, helmet: 0x32404a, lens: 0x6a4a1e, deck: 0x9a8a5e, scarf: 0x43503f },
];
const mirror = (p, s) => p.map(q => [q[0] * s, ...q.slice(1)]);

/** A ski or board: outline half-width and height along its length, a thin solid with a base. */
function deck(k, lk, sections, thick, two) {
  const rows = sections.map(([z, w, y]) => [[-w, y, z], [-w, y + thick, z], [w, y + thick, z], [w, y, z]]); k.skin(lk, rows.map(r => [r[1], r[2]]), { swap: true });
  k.skin(BASE, rows.map(r => [r[3], r[0]])); if (two) { k.skin(BASE, rows.map(r => [r[2], r[3]]), { sharp: true }); k.skin(BASE, rows.map(r => [r[0], r[1]]), { sharp: true }); }
}
const SKI = [[-0.86, 0.018, 0.045], [-0.82, 0.045, 0.022], [-0.7, 0.056, 0.004], [-0.35, 0.05, 0], [0.05, 0.046, 0], [0.45, 0.052, 0], [0.7, 0.061, 0.012], [0.83, 0.06, 0.05], [0.92, 0.046, 0.1], [0.96, 0.018, 0.128]];
const BOARD = [[-0.76, 0.05, 0.085], [-0.72, 0.1, 0.06], [-0.62, 0.142, 0.02], [-0.5, 0.15, 0], [0, 0.127, 0], [0.5, 0.15, 0], [0.62, 0.142, 0.02], [0.72, 0.1, 0.06], [0.76, 0.05, 0.085]];

export function passenger(kind, light = false) {
  const o = OUTFIT[kind], PANTS = look('cloth', o.pants), HELMET = look('paint', o.helmet, { snow: 0.1 }), LENS = look('glass', o.lens), SCARF = look('cloth', o.scarf), DECK = look('paint', o.deck), board = kind === 1;
  const f = light ? { sides: 6, per: 1 } : { sides: 10, per: 2 }, soft = (lk, pts, folds = 0.035) => k0.flesh(lk, pts, { ...f, folds: light ? 0 : folds }); let k0 = null;
  return built(k => {
    k0 = k; const lean = [-0.1, -0.06, -0.14, 0.14][kind], turn = [0.12, -0.18, 0.7, 0][kind], slump = kind === 3 ? 0.05 : 0;
    // torso, leaning back into the seat: hem over the hips, waist, chest, round shoulders
    k.at(0, 0, -0.03, () => {
      soft(JACKET, [[0, -0.035, 0.02, 0.215, 0.16], [0, 0.08, 0, 0.21, 0.16], [0, 0.24, -0.01, 0.185, 0.145], [0, 0.38, 0, 0.205, 0.15], [0, 0.48, 0, 0.19, 0.13], [0, 0.545, 0.005, 0.1, 0.09]], 0.03);
      soft(SHADE, [[0, 0.51, 0.0, 0.115, 0.105], [0, 0.57, 0.015, 0.1, 0.095]]); // collar
      if (!light) { soft(SHADE, [[-0.1, 0.545, -0.07, 0.045], [0, 0.535, -0.105, 0.065], [0.1, 0.545, -0.07, 0.045]]); k.bar(ZIP, [0, 0.05, 0.158], [0, 0.3, 0.136], 0.014, 0.008); k.bar(ZIP, [0, 0.3, 0.138], [0, 0.5, 0.132], 0.014, 0.008); for (const s of [-1, 1]) k.bar(ZIP, [s * 0.1, 0.08, 0.145], [s * 0.15, 0.17, 0.118], 0.01, 0.006); }
      // head: neck warmer, face, goggles, helmet
      k.at(0, 0.6 - slump * 0.4, 0.02 + slump, () => {
        soft(SCARF, [[0, -0.04, 0, 0.075], [0, 0.05, 0.02, 0.083, 0.088]]);
        k.add(SKIN, new THREE.SphereGeometry(0.095, light ? 7 : 12, light ? 5 : 9).scale(0.9, 1.15, 1).translate(0, 0.1, 0.02));
        k.add(HELMET, new THREE.SphereGeometry(0.128, light ? 9 : 18, light ? 5 : 10, 0, Math.PI * 2, 0, 1.75).scale(0.94, 1, 1.12).rotateX(-0.22).translate(0, 0.145, 0.0)); k.both(() => k.add(HELMET, new THREE.SphereGeometry(0.05, 8, 6).scale(0.5, 1.2, 1).translate(0.1, 0.07, 0.0)));
        k.add(LENS, new THREE.SphereGeometry(0.117, light ? 6 : 14, light ? 2 : 5, 0.62, 1.9, 1.2, 0.56).scale(0.98, 1, 1.02).translate(0, 0.1, 0.022));
        if (!light) { k.ring(ZIP, 0.119, 0.012, 0, 0.095, 0.005, { n: 24, sides: 5, arc: Math.PI * 1.1, from: -0.05 * Math.PI }); k.box(SKIN, 0.026, 0.045, 0.03, 0, 0.06, 0.118, 0.008); }
      }, turn, lean * -0.8 + (kind === 3 ? 0.25 : 0.05));
      // arms: shoulder, elbow, cuff, mitten
      const rest = { 0: [[0.19, 0.45, 0, 0.085], [0.25, 0.3, 0.02, 0.078], [0.25, 0.17, 0.12, 0.07], [0.13, 0.15, 0.29, 0.055]], 1: [[0.19, 0.45, 0, 0.085], [0.25, 0.29, 0.04, 0.078], [0.235, 0.17, 0.15, 0.07], [0.14, 0.13, 0.33, 0.055]], 3: [[0.18, 0.44, 0.01, 0.085], [0.245, 0.28, 0.06, 0.078], [0.2, 0.16, 0.17, 0.07], [0.05, 0.19, 0.24, 0.055]] }[kind === 2 ? 0 : kind];
      for (const s of [-1, 1]) {
        const arm = mirror(kind === 2 && s > 0 ? [[0.19, 0.46, -0.01, 0.085], [0.27, 0.36, -0.06, 0.078], [0.36, 0.3, -0.04, 0.07], [0.42, 0.38, 0.1, 0.055]] : rest, s), e = arm[3], b = arm[2], l = Math.hypot(e[0] - b[0], e[1] - b[1], e[2] - b[2]), d = [0, 1, 2].map(i => (e[i] - b[i]) / l);
        soft(JACKET, arm, 0.05); const at = (q, r, r2) => [e[0] + d[0] * q, e[1] + d[1] * q, e[2] + d[2] * q, r, r2]; soft(MITT, [at(0.0, 0.05), at(0.06, 0.052, 0.045), at(0.12, 0.045, 0.036)]); if (!light) k.add(MITT, new THREE.SphereGeometry(0.026, 6, 5).scale(1, 1, 1.5).translate(e[0] - s * 0.045, e[1] + 0.025, e[2] + 0.05));
      }
    }, 0, lean);
    // legs: thighs along the seat, round knees, shins down into the boots
    const yaw = board ? 0.5 : 0;
    for (const s of [-1, 1]) {
      const swing = board ? 0.02 : [0.02, 0, 0.06, -0.02][kind] * s, kx = board ? 0.16 : 0.125, fx = board ? 0.2 : 0.115, fz = (board ? 0.42 - 0.02 * s : 0.4) + swing;
      soft(PANTS, mirror([[0.095, 0.03, -0.04, 0.115, 0.1], [0.105, 0.045, 0.2, 0.108, 0.1], [kx, 0.035, 0.4, 0.096], [(kx + fx) / 2, -0.09, 0.46 + swing * 0.5, 0.09], [fx, -0.24, 0.43 + swing * 0.8, 0.088], [fx, -0.395, fz + 0.03, 0.098]], s), 0.05);
      k.at(s * fx, -0.43, fz + 0.03, () => { // boot: shell, cuff, sole
        if (light) { soft(BOOT, [[0, 0.02, -0.03, 0.052, 0.07], [0, -0.03, 0.15, 0.046, 0.045]]); return; }
        soft(BOOT, [[0, 0.07, -0.05, 0.058, 0.066], [0, 0.02, -0.045, 0.056, 0.068], [0, -0.02, 0.05, 0.053, 0.05], [0, -0.03, 0.14, 0.046, 0.038]], 0); k.box(BASE, 0.085, 0.03, 0.31, 0, -0.07, 0.045, 0.008); if (!board) for (const [y, z] of [[0.045, 0.028], [0.012, 0.05], [-0.005, 0.1]]) k.box(BUCKLE, 0.07, 0.014, 0.02, 0.02 * s, y, z, 0.004);
      }, board ? yaw * 0.6 - 0.3 * s : 0, 0.08);
      if (!board) k.at(s * fx, -0.535, fz + 0.1, () => { deck(k, DECK, light ? SKI.filter((_, i) => [1, 2, 4, 6, 8, 9].includes(i)) : SKI, 0.014, !light); if (!light) { k.box(BASE, 0.07, 0.035, 0.1, 0, 0.03, 0.17, 0.008); k.box(BASE, 0.07, 0.045, 0.13, 0, 0.035, -0.2, 0.01); } }, -0.03 * s, [0.1, 0, 0.16, 0.05][kind]);
    }
    if (board) k.at(0, -0.525, 0.47, () => k.at(0, 0, 0, () => { deck(k, DECK, light ? BOARD.filter((_, i) => i % 2 === 0) : BOARD, 0.014, !light); if (!light) for (const z of [-0.2, 0.2]) { k.box(BASE, 0.2, 0.02, 0.12, 0, 0.022, z, 0.006); k.pipe(BASE, [[-0.1, 0.02, z - 0.05], [-0.13, 0.17, z - 0.05], [-0.13, 0.17, z + 0.05], [-0.1, 0.02, z + 0.05]], 0.01, { sides: 5, round: 0.03, steps: 2 }); } }, Math.PI / 2), 0.1, 0.06);
    else if (!light) for (const [a, b] of kind === 2 ? [[[-0.14, 0.2, 0.3], [0.3, -0.05, 0.62]], [[-0.13, 0.17, 0.33], [0.34, -0.1, 0.6]]] : [[[-0.42, 0.2, 0.3], [0.62, 0.1, 0.36]], [[0.45, 0.21, 0.31], [-0.6, 0.12, 0.37]]]) { k.rod(POLE, a, b, 0.0075, 5); const d = a.map((v, i) => a[i] - b[i]), l = Math.hypot(...d); k.rod(ZIP, a, a.map((v, i) => v + d[i] / l * 0.12), 0.015, 6); k.add(BASE, new THREE.CylinderGeometry(0.028, 0.028, 0.01, 8).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d).normalize())).translate(...b.map((v, i) => v + d[i] / l * 0.05))); }
  });
}
