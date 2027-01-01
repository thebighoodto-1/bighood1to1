// The tree shapes, five levels of detail with the same outline. All are 1 unit tall.
// Three kinds seen at Meadows: noble/silver fir in flat tiers, subalpine fir as a tight spire, mountain hemlock loose and nodding.
import * as THREE from 'three';
import { hash } from './forest.js';

// girth = widest reach; tiers, boughs = how many whorls and branches in each; lift, droop, curl = how a bough leaves the trunk, sags
// and turns up at its tip; wild = how uneven the outline is; nod = how far the top hangs over
export const KINDS = [
  { girth: 0.2, tiers: 27, boughs: 7, lift: 0.1, droop: 0.34, curl: 0.16, wild: 0.3, nod: 0.004 },
  { girth: 0.17, tiers: 33, boughs: 6, lift: 0, droop: 0.42, curl: 0.12, wild: 0.24, nod: 0 },
  { girth: 0.235, tiers: 27, boughs: 7, lift: 0.14, droop: 0.56, curl: 0.05, wild: 0.48, nod: 0.03 },
];
const reach = (girth, f) => girth * (1 - f) ** 0.8 + 0.014; // how far the boughs stick out, f = 0 at the bottom, 1 at the top

function builder() {
  const pos = [], nor = [], uv = [], shade = [], idx = [];
  const vert = (p, n, u, v, s) => { const l = Math.hypot(...n) || 1; pos.push(...p); nor.push(n[0] / l, n[1] / l, n[2] / l); uv.push(u, v); shade.push(s); return pos.length / 3 - 1; };
  const done = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aShade', new THREE.Float32BufferAttribute(shade, 1)); g.setIndex(idx);
    return g;
  };
  return { vert, idx, done };
}

/** A detailed tree: trunk with bare lower limbs, a dark heart so it is never see-through, and whorls of boughs, each a bent spray
 *  with a curtain of twigs hanging under it. `variant` grows another individual of the same kind.
 *  Texture: v above 0.5 is the spray, below 0.5 the curtain. u below -0.5 marks bark, below -1.5 the dark heart. */
export function conifer(kind, simple = false, variant = 0) {
  let k = 0; const seed = kind * 2 + variant, rnd = () => hash(k++, seed, 9);
  const { girth, tiers: many, boughs, lift, droop, curl, wild, nod } = KINDS[kind], { vert, idx, done } = builder();
  const bend = f => nod * Math.max(0, f - 0.8) ** 2 * 25, way = seed * 1.7; // the top leans over
  // an uneven crown: whole sides of the tree grow longer or shorter, the same way in both levels of detail
  const lobes = [0, 1, 2, 3].map(i => ({ a: hash(i, seed, 21) * 6.28, y: hash(i, seed, 22), s: hash(i, seed, 23) - 0.45 }));
  const uneven = (a, f) => 1 + wild * lobes.reduce((n, l) => n + l.s * Math.max(0, Math.cos(a - l.a)) * Math.exp(-(((f - l.y) * 4) ** 2)), 0) * 1.6;
  const sides = simple ? 4 : 8, rings = simple ? [[-0.03, 0.021], [0.97, 0.003]] : [[-0.03, 0.03], [0.05, 0.02], [0.5, 0.012], [0.97, 0.003]];
  const rows = rings.map(([y, r]) => Array.from({ length: sides }, (_, i) => { const a = i / sides * Math.PI * 2, n = [Math.cos(a), 0, Math.sin(a)]; return vert([n[0] * r + bend(y) * Math.cos(way), y, n[2] * r + bend(y) * Math.sin(way)], n, -1, i / sides, 0.9); }));
  for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < sides; i++) { const a = rows[j][i], b = rows[j][(i + 1) % sides], c = rows[j + 1][i], d = rows[j + 1][(i + 1) % sides]; idx.push(a, c, b, b, c, d); }
  if (!simple) for (let i = 0; i < 9; i++) { // dead limbs low on the trunk
    const a = i * 2.4 + rnd(), y = 0.035 + rnd() * 0.11, l = 0.04 + rnd() * 0.06, c = Math.cos(a), s = Math.sin(a), n = [-s, 0.5, c];
    idx.push(vert([c * 0.015, y, s * 0.015], n, -1, 0, 0.7), vert([c * l, y - l * 0.35, s * l], n, -1, 0, 0.7), vert([c * 0.015, y + 0.005, s * 0.015], n, -1, 0, 0.7));
  }
  { // the heart: a ragged dark cone inside the boughs
    const round = 7, levels = simple ? [0, 0.45] : [0, 0.25, 0.5, 0.75], rows = [];
    for (const f of levels) rows.push(Array.from({ length: round }, (_, i) => {
      const a = i / round * Math.PI * 2 + f * 3, r = reach(girth, f) * (simple ? 0.17 + 0.12 * rnd() : 0.22 + 0.16 * rnd()), n = [Math.cos(a), 0.6, Math.sin(a)];
      return vert([n[0] * r, 0.11 + 0.8 * f, n[2] * r], n, -2, 0, 0.42 + 0.25 * f);
    }));
    const tip = vert([0, simple ? 0.78 : 0.86, 0], [0, 1, 0], -2, 0, 0.7);
    for (let j = 0; j < rows.length; j++) for (let i = 0; i < round; i++) {
      const a = rows[j][i], b = rows[j][(i + 1) % round];
      if (j === rows.length - 1) idx.push(a, tip, b); else { const c = rows[j + 1][i], d = rows[j + 1][(i + 1) % round]; idx.push(a, c, b, b, c, d); }
    }
  }
  const spans = simple ? 1 : 3, taper = simple ? [0.55, 0.75] : [0.5, 1, 0.85, 0.45];
  const bough = (yaw, y, len, up, sag, width, s, hang) => {
    const c = Math.cos(yaw), z = Math.sin(yaw), rows = [], ox = bend(y) * Math.cos(way), oz = bend(y) * Math.sin(way);
    for (let i = 0; i <= spans; i++) {
      const t = i / spans, r = len * t, h = y + len * (up * t - sag * t * t + curl * t * t * t), w = width * len * taper[i] * (simple ? 1.85 : 1);
      const fall = up - 2 * sag * t + 3 * curl * t * t, out = 0.45 * t + 0.15; // its own tilt, leaned a little toward the outside of the crown
      const at = (side, dy) => [ox + c * r - z * w * side, h + dy, oz + z * r + c * w * side], n = [c * (out - fall * 0.8), 1, z * (out - fall * 0.8)], lit = s * (0.5 + 0.5 * t);
      rows.push([vert(at(-1, -w * 0.45), [n[0] + z * 0.55, 0.8, n[2] - c * 0.55], t, 0.5, lit), vert(at(0, w * 0.1), n, t, 0.75, lit), vert(at(1, -w * 0.45), [n[0] - z * 0.55, 0.8, n[2] + c * 0.55], t, 1, lit)]);
    }
    for (let i = 0; i < spans; i++) for (let j = 0; j < 2; j++) { const a = rows[i][j], b = rows[i + 1][j]; idx.push(a, a + 1, b, a + 1, b + 1, b); } // front = the top
    if (hang) { // twigs hanging under it, so a bough has body seen from the side
      const a = [0.12, 0.98].map(t => { const r = len * t, h = y + len * (up * t - sag * t * t + curl * t * t * t), n = [c * 0.8 - z * 0.5, 0.35, z * 0.8 + c * 0.5];
        return [vert([ox + c * r, h + len * 0.02, oz + z * r], n, t, 0.495, s * 0.75), vert([ox + c * r, h - len * hang * (1 - 0.35 * t), oz + z * r], n, t, 0.005, s * 0.45)]; });
      idx.push(a[0][0], a[0][1], a[1][0], a[1][0], a[0][1], a[1][1]);
    }
  };
  const tiers = simple ? 15 : many, each = simple ? 6 : boughs;
  for (let t = 0; t < tiers; t++) {
    const f = t / tiers, y = 0.06 + 0.91 * f, n = each - (f > 0.7 ? 1 : 0) - (!simple && wild > 0.4 && hash(t, seed, 31) < 0.25 ? 2 : 0);
    for (let b = 0; b < n; b++) {
      const a = (b + rnd() * 0.8) / n * Math.PI * 2 + t * 2.4, len = reach(girth, f) * uneven(a, f) * (0.72 + rnd() * 0.42);
      bough(a, y + (rnd() - 0.5) * 0.03, len, lift + f * 0.34 + (rnd() - 0.5) * 0.12, droop * (0.8 + rnd() * 0.5) * (1 - 0.35 * f), 0.36, 0.52 + 0.45 * f + rnd() * 0.16, simple || f > 0.86 ? 0 : 0.3 + rnd() * 0.14);
    }
  }
  for (let b = 0; b < 3; b++) bough(b * 2.1, 0.945, 0.016, 2.6, 0, 0.55, 1, 0); // the leader at the top: a small upright tuft
  return done();
}

/** The same outline in ever fewer triangles: 0 = a dark heart in tiers of real needle boughs, one triangle each,
 *  1 = four ragged skirts, 2 = two cones, 3 = a pyramid. Only 0 uses the needle texture; the others are marked plain (u = -2). */
export function farTree(level) {
  const { vert, idx, done } = builder(), girth = KINDS[0].girth; let k = 0; const rnd = () => hash(k++, 7, 5);
  const cone = (bottom, top, r, points, ragged, low = 0.75, high = 1) => {
    const apex = vert([0, top, 0], [0, 1, 0], -2, 0, high * 0.75), rim = [], turn = bottom * 11;
    for (let i = 0; i < points; i++) {
      const a = (i + (ragged ? rnd() * 0.5 : 0)) / points * Math.PI * 2 + turn, inner = ragged && i % 2, R = inner ? r * 0.55 : r * (ragged ? 0.78 + 0.24 * rnd() : 1);
      rim.push(vert([Math.cos(a) * R, bottom + (inner ? 0.035 : 0), Math.sin(a) * R], [Math.cos(a), 0.75, Math.sin(a)], -2, 0, inner ? low : high));
    }
    for (let i = 0; i < points; i++) idx.push(apex, rim[(i + 1) % points], rim[i]);
  };
  if (level === 0) {
    cone(0.1, 0.95, girth * 0.33, 6, false, 0.45, 0.5);
    for (let t = 0; t < 14; t++) {
      const f = t / 14, y = 0.09 + 0.93 * f, n = f > 0.6 ? 5 : 7;
      for (let b = 0; b < n; b++) {
        const a = (b + rnd() * 0.7) / n * Math.PI * 2 + t * 2.4, len = reach(girth, f) * (0.62 + 0.62 * rnd()), half = 0.46 + 0.22 * rnd(), s = 0.42 + 0.45 * f + rnd() * 0.5, yb = y + (rnd() - 0.5) * 0.05 * (1 - f); // uneven, or they stack like umbrellas
        const lean = (rnd() - 0.5) * 0.3, tip = (da, v) => vert([Math.cos(a + da) * len, yb - len * (0.5 - 0.35 * f) - (da > 0 ? len * lean : 0), Math.sin(a + da) * len], [Math.cos(a + da), 0.8, Math.sin(a + da)], 1, v, s);
        idx.push(vert([0, yb + len * 0.12, 0], [Math.cos(a) * 0.4, 0.8, Math.sin(a) * 0.4], 0, 0.75, s * 0.2), tip(half, 1), tip(-half, 0.5));
      }
    }
  } else if (level === 1) for (let i = 0; i < 4; i++) { const f = i / 4; cone(0.07 + 0.84 * f, [0.5, 0.68, 0.86, 1][i], reach(girth, f) * 1.14, 6, true, 0.6, 0.9 + 0.1 * f); }
  else if (level === 2) { cone(0.07, 0.72, 0.225, 5, false, 1, 0.9); cone(0.45, 0.99, 0.14, 5, false); }
  else cone(0.07, 0.99, 0.225, 4, false);
  return done();
}
