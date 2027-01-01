// The tree shapes, five levels of detail with the same outline. All are 1 unit tall.
import * as THREE from 'three';
import { hash } from './forest.js';

export const KINDS = [{ girth: 0.2, tiers: 27 }, { girth: 0.17, tiers: 31 }, { girth: 0.235, tiers: 25 }]; // fir, spire, hemlock
const reach = (girth, f) => girth * (1 - f) ** 0.8 + 0.018; // how far the boughs stick out, f = 0 at the bottom, 1 at the top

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

/** A detailed tree: trunk, a dark heart so it is never see-through, and whorls of boughs that droop and turn up at the tip.
 *  Texture u below -0.5 marks bark, below -1.5 the dark heart. */
export function conifer(seed, simple = false) {
  let k = 0; const rnd = () => hash(k++, seed, 9);
  const { girth, tiers: many } = KINDS[seed], { vert, idx, done } = builder();
  const sides = simple ? 4 : 7;
  for (let i = 0; i < sides; i++) { // trunk
    const a = i / sides * Math.PI * 2, n = [Math.cos(a), 0, Math.sin(a)];
    vert([n[0] * 0.024, -0.03, n[2] * 0.024], n, -1, 0, 0.8); vert([n[0] * 0.004, 0.97, n[2] * 0.004], n, -1, 0, 0.9);
  }
  for (let i = 0; i < sides; i++) { const a = i * 2, b = (i + 1) % sides * 2; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  { // the heart: a ragged dark cone inside the boughs
    const round = 8, rings = simple ? [0, 0.45] : [0, 0.25, 0.5, 0.75], rows = [];
    for (const f of rings) rows.push(Array.from({ length: round }, (_, i) => {
      const a = i / round * Math.PI * 2 + f * 3, r = reach(girth, f) * (0.3 + 0.2 * rnd()), n = [Math.cos(a), 0.6, Math.sin(a)];
      return vert([n[0] * r, 0.1 + 0.83 * f, n[2] * r], n, -2, 0, 0.55 + 0.3 * f);
    }));
    const tip = vert([0, 0.97, 0], [0, 1, 0], -2, 0, 0.9);
    for (let j = 0; j < rows.length; j++) for (let i = 0; i < round; i++) {
      const a = rows[j][i], b = rows[j][(i + 1) % round];
      if (j === rows.length - 1) idx.push(a, tip, b); else { const c = rows[j + 1][i], d = rows[j + 1][(i + 1) % round]; idx.push(a, c, b, b, c, d); }
    }
  }
  const spans = simple ? 1 : 3, taper = simple ? [0.9, 0.7] : [0.7, 1, 0.9, 0.55];
  const bough = (yaw, y, len, lift, droop, width, s) => {
    const c = Math.cos(yaw), z = Math.sin(yaw), rows = [];
    for (let i = 0; i <= spans; i++) {
      const t = i / spans, r = len * t, h = y + len * (lift * t - droop * t * t + 0.14 * t * t * t), w = width * len * taper[i] * (simple ? 1.5 : 1);
      const at = (side, dy) => [c * r - z * w * side, h + dy, z * r + c * w * side];
      const out = 0.35 + 0.55 * t, n = [c * out, 0.62, z * out];
      rows.push([vert(at(-1, -w * 0.4), [n[0] - z * 0.4, n[1], n[2] + c * 0.4], t, 0, s * (0.6 + 0.4 * t)), vert(at(0, 0), n, t, 0.5, s * (0.5 + 0.5 * t)), vert(at(1, -w * 0.4), [n[0] + z * 0.4, n[1], n[2] - c * 0.4], t, 1, s * (0.6 + 0.4 * t))]);
    }
    for (let i = 0; i < spans; i++) for (let j = 0; j < 2; j++) { const a = rows[i][j], b = rows[i + 1][j]; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  };
  const tiers = simple ? 13 + seed : many;
  for (let t = 0; t < tiers; t++) {
    const f = t / tiers, y = 0.09 + 0.86 * f, n = (simple ? 4 : 6) - (f > 0.65 ? 1 : 0);
    for (let b = 0; b < n; b++) bough((b + rnd() * 0.7) / n * Math.PI * 2 + t * 2.4, y + (rnd() - 0.5) * 0.028, reach(girth, f) * (0.72 + rnd() * 0.43), 0.02 + f * 0.4,
      0.34 + rnd() * 0.26 - f * 0.14, 0.4, 0.55 + 0.45 * f + rnd() * 0.15);
  }
  for (let b = 0; b < 4; b++) bough(b * 1.57, 0.92, 0.06, 1.35, 0.1, 0.4, 1); // the leader at the top
  return done();
}

/** The same outline in ever fewer triangles, plain colour: 0 = six ragged skirts, 1 = two cones, 2 = a pyramid. */
export function farTree(level) {
  const { vert, idx, done } = builder(), girth = KINDS[0].girth;
  const skirt = (bottom, top, r, points, ragged) => {
    const apex = vert([0, top, 0], [0, 1, 0], 0, 0, 0.6), rim = [];
    for (let i = 0; i < points; i++) {
      const a = i / points * Math.PI * 2 + bottom * 11, inner = ragged && i % 2, R = inner ? r * 0.62 : r;
      rim.push(vert([Math.cos(a) * R, bottom + (inner ? 0.035 : 0), Math.sin(a) * R], [Math.cos(a), 0.75, Math.sin(a)], 0, 0, inner ? 0.72 : 1));
    }
    for (let i = 0; i < points; i++) idx.push(apex, rim[(i + 1) % points], rim[i]);
  };
  if (level === 0) for (let i = 0; i < 6; i++) { const f = i / 6, y = 0.07 + 0.85 * f; skirt(y, Math.min(0.99, y + 0.24 - 0.01 * i), reach(girth, f) * 1.14, 8, true); }
  else if (level === 1) { skirt(0.08, 0.7, 0.235, 5); skirt(0.42, 0.99, 0.15, 5); }
  else skirt(0.07, 0.99, 0.23, 4);
  return done();
}
