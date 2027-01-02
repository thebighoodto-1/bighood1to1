// Tower heads of the older lifts, from Liftblog's photos. Same place as in tower.js: y = 0 at the rope, +z uphill, all of it inboard of the
// rope. riblet (Blue, Easy Rider): a slim post that ends level with the rope, a thin lattice arm, four wheels a side and bent tubes that keep
// a swinging chair off the post. yan (Heather Canyon): a fat post, a box arm and two horns leaning out. doppel (Daisy): a square post, a flat
// arm and a low V of struts under one long beam. skytrac (Buttercup): all galvanised, a railed frame with straight sides.
import { look, built } from '../kit/build.js';
import { WHEEL, wheel, rocker } from './tower.js';

const BLACK = look('paint', 0x1a1c1f, { snow: 0.3 }), SOOT = look('paint', 0x121315, { light: 0.8 }), GALV = look('galv', 0xdfe3e5, { snow: 0.4 }), DULL = look('galv', 0x9ba1a5), BOLT = look('galv', 0x8f9598), GRATE = look('grate', 0x2a2c2f, { snow: 0.3 }), SILVER = look('grate', 0xd5dadd), RUBBER = look('rubber', 0x1c1d1f);

// per = wheels on each half of a train, space = metres between them, arm = height of the arm under (or, holding the rope down, over) the rope
const KINDS = {
  riblet: { steel: BLACK, per: 2, space: 0.37, arm: 0.5, top: 0.18, wire: 0.34, plate: [-0.55, 0.3], rail: 0 },
  yan: { steel: BLACK, per: 4, space: 0.36, arm: 0.66, top: -0.84, wire: 1.5, plate: [-1.35, 0.4], rail: 0.62 },
  doppel: { steel: BLACK, per: 3, space: 0.36, arm: 0.58, top: -0.72, wire: 1.0, plate: [-1.2, 0.3], rail: 0.4 },
  skytrac: { steel: GALV, per: 3, space: 0.38, arm: 0.72, top: -0.9, wire: 1.12, plate: [0.62, 0.02], rail: 0.9 },
};
const armY = (K, hold) => hold ? K.arm + 0.12 : -K.arm;

/** Half a train of wheels (end -1 behind, +1 ahead), both sides of the lift. */
function train(style, gauge, { hold = false, end = 1, lod = 0 } = {}) {
  const K = KINDS[style], up = hold ? -1 : 1, y = v => v * up, L = K.per * K.space;
  return built(k => k.both(() => {
    for (let i = 0; i < K.per; i++) wheel(k, gauge, y(-WHEEL - 0.025), end * (i + 0.5) * K.space, lod);
    if (style === 'yan') { // one long straight beam with every wheel bolted to it, and a light rail over the top
      k.box(K.steel, 0.07, 0.17, L + 0.1, gauge - 0.14, y(-WHEEL - 0.03), end * L / 2, lod ? 0 : 0.008);
      if (!lod) { k.pipe(K.steel, [[gauge - 0.2, y(-0.2), end * 0.2], [gauge - 0.2, y(0.1), end * 0.35], [gauge - 0.2, y(0.1), end * (L - 0.1)], [gauge - 0.2, y(-0.15), end * (L + 0.22)], [gauge - 0.05, y(-0.16), end * (L + 0.26)]], 0.014, { sides: 5, round: 0.08, steps: 2 }); k.box(K.steel, 0.12, 0.26, 0.2, gauge - 0.2, y(-0.3), end * 0.1); }
    } else {
      for (let i = 0; i + 1 < K.per || i === 0; i += 2) rocker(k, K.steel, gauge - 0.105, y(-0.33), end * (i + 1) * K.space, K.space / 2, 0.08 * up, 0.02, 0.03, 0.1 * up, lod);
      if (K.per === 3) rocker(k, K.steel, gauge - 0.16, y(-0.44), end * 1.55 * K.space, 0.3, 0.1 * up, 0.026, 0.04, 0.1 * up, lod);
      k.bar(K.steel, [gauge - 0.2, y(-K.arm + 0.02), 0], [gauge - 0.2, y(-0.43), end * (L - K.space * 0.9)], 0.07, 0.11, [0, 1, 0]);
    }
    if (!lod) { k.box(K.steel, 0.13, 0.03, 0.12, gauge - 0.02, y(-0.28), end * (L + 0.06)); k.box(K.steel, 0.02, 0.16, 0.1, gauge + 0.03, y(-0.22), end * (L + 0.06)); } // the catcher past the last wheel
  }));
}

/** The arm and what stands on it. oval = Blue's thin ring round the head, in place of two bent tubes. */
function head(style, gauge, { hold = false, lod = 0, oval = false } = {}) {
  const K = KINDS[style], S = K.steel, arm = armY(K, hold), x = gauge - 0.2, cut = lod ? 0 : 0.01, n = lod ? 4 : 8, rod = (k, a, b, r) => k.rod(S, a, b, r, n);
  return built(k => {
    if (style === 'riblet') {
      const lo = arm - 0.34, hz = 0.2; // two long angles side by side, drawn together at the tips, and a third below
      for (const z of [-1, 1]) k.both(() => { k.bar(S, [0.1, arm, z * hz], [x, arm, z * 0.05], 0.05, 0.07); k.bar(S, [0.12, lo, z * hz], [x, arm - 0.1, z * 0.04], 0.045, 0.06); });
      if (!lod) k.both(() => { for (const [a, b] of [[0.3, 0.62], [0.62, 0.9]]) { const h = f => lo + (arm - 0.1 - lo) * f, w = f => hz * (1 - f) + 0.05 * f; for (const z of [-1, 1]) { k.rod(S, [x * a, arm, z * w(a)], [x * b, h(b), z * w(b)], 0.014, 5); k.rod(S, [x * a, arm, z * w(a)], [x * b, arm, -z * w(b)], 0.012, 5); } k.rod(S, [x * b, arm, w(b)], [x * b, arm, -w(b)], 0.014, 5); } });
      k.both(() => { k.box(S, 0.2, 0.22, 0.2, x - 0.02, (arm + (hold ? 0.45 : -0.45)) / 2, 0, cut); if (!lod) k.drum(DULL, 0.05, 0.2, x + 0.06, hold ? 0.44 : -0.44, 0, 10); });
      const a = gauge - 0.14, low = lo - 0.1;
      if (oval) k.pipe(S, Array.from({ length: lod ? 14 : 32 }, (_, i) => { const t = i / (lod ? 14 : 32) * Math.PI * 2; return [Math.cos(t) * a, low + 0.1, Math.sin(t) * 1.15]; }), 0.018, { sides: lod ? 3 : 6, round: 0.01, steps: 1, closed: true });
      else k.both(() => k.pipe(S, [[0.22, lo + 0.05, -0.08], [a - 0.3, low - 0.35, -0.75], [a, low - 0.05, -0.62], [a, low - 0.05, 0.62], [a - 0.3, low - 0.35, 0.75], [0.22, lo + 0.05, 0.08]], 0.02, { sides: lod ? 3 : 6, round: 0.25, steps: lod ? 2 : 5 }));
      if (oval && !lod) for (const t of [0.6, 2.54, 3.74, 5.68]) k.rod(S, [Math.cos(t) * a, low + 0.1, Math.sin(t) * 1.15], [Math.cos(t) * a * 0.5, arm - 0.05, Math.sin(t) * 0.12], 0.012, 5);
      k.box(SOOT, 0.3, 0.3, 0.1, 0, arm + 0.02, -0.24);
    } else if (style === 'yan') {
      k.box(S, 2 * x - 0.02, 0.24, 0.32, 0, arm, 0, cut); k.box(S, 1, 0.03, 0.9, 0, arm - 0.16, 0);
      k.both(() => {
        const foot = [0.5 * gauge, arm + 0.1, 0], tip = [0.86 * gauge + 0.06, 1.28 + (hold ? 0.9 : 0), 0]; k.bar(S, foot, tip, 0.2, 0.12, [0, 0, 1], cut); k.box(S, 0.36, 0.07, 0.22, tip[0] - 0.06, tip[1], 0, cut);
        k.box(S, 0.16, 0.14, 0.6, x - 0.03, hold ? arm - 0.22 : arm + 0.2, 0, cut); k.box(GRATE, 0.62, 0.03, 1.5, x - 0.42, arm + 0.15, 0);
        if (!lod) { k.pipe(S, [[x - 0.72, arm + 0.14, -0.7], [x - 0.72, arm + 1.02, -0.7], [x - 0.15, arm + 1.02, -0.7], [x - 0.15, arm + 0.14, -0.7]], 0.016, { sides: 6, round: 0.14, steps: 3 }); k.pipe(S, [[x - 0.72, arm + 0.14, 0.7], [x - 0.72, arm + 1.02, 0.7], [x - 0.15, arm + 1.02, 0.7], [x - 0.15, arm + 0.14, 0.7]], 0.016, { sides: 6, round: 0.14, steps: 3 });
          for (const q of [-0.7, 0.7]) k.rod(S, [x - 0.72, arm + 0.6, q], [x - 0.15, arm + 0.6, q], 0.012, 5); for (const o of [-0.1, 0.1]) k.bolt(BOLT, x - 0.5, arm - 0.02 + o * 0.4, 0.165, 0.035, 0.02, 'z'); }
      });
      const w = 0.5 * gauge + (0.36 * gauge + 0.06) * 0.66, h = arm + 0.1 + (1.18 + (hold ? 0.9 : 0) - arm) * 0.66; rod(k, [-w, h, 0], [w, h, 0], 0.035); k.box(S, 0.34, 0.24, 0.06, 0, arm - 0.24, 0.3);
    } else if (style === 'doppel') {
      const top = arm + 1.28, wide = 0.92 * gauge; k.box(S, 2 * x, 0.14, 0.34, 0, arm, 0, cut); k.both(() => k.bar(S, [0.2, arm - 0.32, 0], [0.75 * x, arm - 0.06, 0], 0.16, 0.05, [0, 0, 1]));
      k.box(S, 2 * wide, 0.09, 0.12, 0, top, 0, cut); k.both(() => { k.bar(S, [0.42 * gauge, arm + 0.06, 0], [wide - 0.12, top, 0], 0.08, 0.1, [0, 0, 1]); k.bar(S, [0.42 * gauge, arm + 0.06, 0], [0.1, top - 0.02, 0], 0.05, 0.06, [0, 0, 1]); k.box(S, 0.2, 0.32, 0.26, x + 0.02, (arm + (hold ? 0.45 : -0.45)) / 2 + (hold ? -0.05 : 0.05), 0, cut);
        if (!lod) { for (const o of [0, 0.1, 0.2]) k.bolt(BOLT, wide - 0.05 - o, top, 0.065, 0.014, 0.02, 'z'); k.box(GRATE, 0.42, 0.025, 1.3, x - 0.3, arm + 0.085, 0); } });
    } else {
      const top = arm + 1.42, hi = 0.97 * gauge; k.box(S, 2 * x, 0.3, 0.28, 0, arm, 0, cut); k.box(S, 2 * hi, 0.17, 0.17, 0, top, 0, cut);
      k.both(() => {
        k.bar(S, [0.74 * gauge, arm + 0.1, 0], [0.84 * gauge, top, 0], 0.2, 0.16, [0, 0, 1], cut); k.box(S, 0.24, 0.3, 0.3, x + 0.02, (arm + (hold ? 0.45 : -0.45)) / 2, 0, cut); k.plate(S, [[0.5 * gauge, arm - 0.14], [0.3, arm - 0.5], [0.3, arm - 0.14]].reverse(), 0.03, 0, 0, 0, 'xy');
        for (const f of lod ? [0.35] : [0.12, 0.36, 0.6]) k.rod(S, [f * gauge, arm + 0.1, 0.1], [f * gauge, top, 0.1], 0.024, n); k.box(SILVER, 0.5, 0.03, 2.3, x - 0.42, hold ? arm + 0.16 : arm - 0.02, 0); for (const q of [-1.15, 1.15]) k.box(S, 0.54, 0.09, 0.04, x - 0.42, arm - 0.04, q);
      });
      for (const f of lod ? [0.5] : [0.34, 0.66]) k.rod(S, [-0.78 * gauge, arm + 0.1 + 1.3 * f, 0.1], [0.78 * gauge, arm + 0.1 + 1.3 * f, 0.1], 0.02, n);
      k.upright(S, [[0.02, 0.08], [0.48, 0.08], [0.48, 0.03], [0.34, 0.03], [0.34, -0.2]], 0, arm - 0.22, 0, lod ? 8 : 20); if (!lod) k.box(look('paint', 0x3d8fc0), 0.34, 0.44, 0.02, 0, arm - 1.1, -0.36);
    }
  });
}
/** A few boxes for towers far away. */
function far(style, gauge, { hold = false } = {}) {
  const K = KINDS[style], arm = armY(K, hold), L = 2 * K.per * K.space; return built(k => {
    k.box(K.steel, 2 * gauge - 0.4, style === 'riblet' ? 0.14 : 0.24, 0.26, 0, arm, 0); k.both(() => k.box(K.steel === GALV ? DULL : RUBBER, 0.13, 0.36, L, gauge - 0.03, hold ? 0.26 : -0.26, 0)); if (style === 'riblet') { k.both(() => k.bar(K.steel, [0, arm - 0.34, 0], [gauge - 0.3, arm - 0.08, 0], 0.08, 0.07)); return; }
    const top = style === 'yan' ? 1.28 : arm + 1.35, [a, b] = style === 'yan' ? [0.5, 0.9] : style === 'doppel' ? [0.42, 0.86] : [0.74, 0.84]; k.both(() => k.bar(K.steel, [a * gauge, arm, 0], [b * gauge, top, 0], 0.14, 0.14, [0, 0, 1])); k.box(K.steel, 2 * gauge * (style === 'yan' ? 0.74 : 0.95), 0.1, 0.1, 0, style === 'yan' ? top * 0.55 : top, 0);
  });
}
/** What towers.js asks of a make: the same things tower.js exports for the express lifts. null for those. */
export function older(style) {
  const K = KINDS[style]; if (!K) return null; const up = hold => hold ? K.arm * 2 + 0.1 : 0;
  return { train: K.per * K.space, head: (g, o) => head(style, g, o), sheaves: (g, o) => train(style, g, o), far: (g, o) => far(style, g, o),
    mid: (g, o) => built(k => { for (const b of [head(style, g, { ...o, lod: 1 }), train(style, g, { ...o, lod: 1, end: -1 }), train(style, g, { ...o, lod: 1, end: 1 })]) k.join(b); }),
    mastTop: hold => K.top + up(hold), frameTop: hold => K.wire + up(hold), plate: hold => [K.plate[0] + (style === 'skytrac' ? up(hold) : 0), K.plate[1]] };
}
/** Unit-height square post (Daisy), and the pale block it stands on. */
export const squareMast = () => built(k => { const P = look('paint', 0xffffff, { dye: true, grow: true }); k.box(P, 0.54, 1, 0.5); k.box(P, 0.6, 1, 0.08, 0, 0, 0.25); k.box(P, 0.6, 1, 0.08, 0, 0, -0.25); });
export const block = () => built(k => { k.box(look('concrete', 0xffffff, { snow: 0.6 }), 1.15, 2.6, 1.15, 0, -0.35, 0, 0.05); k.box(BLACK, 0.8, 0.05, 0.8, 0, 0.97, 0); for (const i of [-1, 1]) for (const j of [-1, 1]) k.bolt(BOLT, i * 0.34, 1.02, j * 0.34, 0.03, 0.08, 'y'); });
/** Two floodlights on a short pole above the post. */
export const poleLamps = (dead = false) => built(k => { k.rod(BLACK, [0, -0.3, 0], [0, 1.25, 0], 0.045, 8); k.rod(BLACK, [-0.42, 1.25, 0], [0.42, 1.25, 0], 0.03, 6); for (const [x, a] of [[-0.42, 0.6], [0.42, -0.5]]) k.at(x, 1.42, 0, () => { k.box(DULL, 0.4, 0.3, 0.22, 0, 0, 0, 0.03); k.box(look('glass', dead ? 0xb9bec2 : 0xdfe3e6), 0.34, 0.24, 0.01, 0, 0, -0.115); k.box(GALV, 0.42, 0.03, 0.26, 0, 0.16, 0); }, a, -0.3); });
export const LAMPS = [[-0.42, 1.42, 0, 0.6, 0.3], [0.42, 1.42, 0, -0.5, 0.3]];
/** Rungs up the back of a round post: three metres of them, hung from y = 0 (r = the post's radius). */
export const rungs = r => built(k => { for (let y = -0.2; y > -3; y -= 0.36) k.pipe(BLACK, [[-0.17, y, r - 0.06], [-0.17, y, r + 0.13], [0.17, y, r + 0.13], [0.17, y, r - 0.06]], 0.013, { sides: 5, round: 0.03, steps: 1 }); });
