// The rocks' shapes and drawing. A boulder is a lump cut by random fracture planes; an outcrop is a stack of tilted lava
// beds with a broken face downhill. Each shape is sampled at three densities from one function, so levels match.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { look, built } from './kit/build.js';
import { pool, dye } from './lift/towers.js';

const ROCK = look('rock', 0xffffff, { snow: 0.62, dye: true }), TINTS = [0xbcaea2, 0xa79c94, 0xc6b8aa, 0xb09f92], LEVEL = [[40, 7], [130, 3], [420, 1]]; // reach (m, for a rock of 1 m), density
const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** A lump with flat broken faces, in a unit box. */
function lump(seed, detail, size = [1, 1, 1], beds = 0) {
  const r = rnd(seed), planes = Array.from({ length: 13 }, () => { const u = r() * 2 - 1, a = r() * 6.28, q = Math.sqrt(1 - u * u); return [new THREE.Vector3(Math.cos(a) * q, u, Math.sin(a) * q), 0.6 + r() * 0.3]; });
  const wave = (v, f, o) => Math.sin(v.x * f + o) * Math.sin(v.y * f * 1.3 + o * 2) * Math.sin(v.z * f * 0.9 + o * 3), at = v => { let d = 1.02, n = v; for (const [p, k] of planes) { const c = v.dot(p); if (c > 0.05 && k / c < d) { d = k / c; n = p; } } return [d + 0.035 * wave(v, 5, seed) + 0.02 * wave(v, 11, seed + 1), n]; };
  let g = new THREE.IcosahedronGeometry(1, detail); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g, 1e-4); const P = g.attributes.position, v = new THREE.Vector3(), face = [];
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).normalize(); const [d, n] = at(v); face.push(n.clone()); const y = v.y * d, step = beds ? 1 + 0.07 * Math.sign(Math.sin(y * beds + seed)) : 1; P.setXYZ(i, v.x * d * size[0] * step, y * size[1], v.z * d * size[2] * step); }
  g.computeVertexNormals(); const N = g.attributes.normal; face.forEach((n, i) => { v.fromBufferAttribute(N, i).lerp(n.set(n.x / size[0], n.y / size[1], n.z / size[2]).normalize(), 0.55).normalize(); N.setXYZ(i, v.x, v.y, v.z); }); return g;
}
function shape(kind, detail) {
  return built(k => {
    if (kind < 3) return k.add(ROCK, lump(41 + kind * 97, detail, [[1, 0.9, 0.85], [0.8, 1, 0.95], [1, 0.75, 0.7]][kind]));
    const r = rnd(500 + kind * 31), n = detail > 1 ? 6 : 3, d = Math.max(1, detail - 2); // +z looks downhill
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, w = 0.62 + r() * 0.35; k.add(ROCK, lump(900 + kind * 50 + i, d, [w, 1.25 / n + 0.12, 0.62 + 0.22 * r()], 9).rotateY((r() - 0.5) * 0.7).rotateZ((r() - 0.5) * 0.14).rotateX(0.08).translate((r() - 0.5) * 0.6, -0.8 + 1.65 * t, 0.28 - 0.62 * t + (r() - 0.5) * 0.25)); }
  }).geometry();
}
export function buildRocks(scene, rocks) {
  const root = new THREE.Group(), up = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion(), T = new THREE.Quaternion(), N = new THREE.Vector3(); scene.add(root);
  const all = rocks.map((k, i) => { T.identity().slerp(Q.setFromUnitVectors(up, N.set(...k.n)), k.kind > 2 ? 0.15 : 0.5); const q = T.clone().multiply(Q.setFromAxisAngle(up, k.turn)); return { k, m: new THREE.Matrix4().compose(new THREE.Vector3(k.x, k.y, k.z), q, new THREE.Vector3(k.r, k.tall, k.r)), tint: dye(TINTS[i % 4]) }; });
  const pools = [0, 1, 2, 3, 4].map(kind => LEVEL.map(([, detail], i) => pool(root, shape(kind, detail), [100, 400, rocks.filter(k => k.kind === kind).length][i] || 1, { colour: true, shadow: i === 0 }))), eye = new THREE.Vector3(Infinity);
  return { update(camera) {
    const c = camera.position; if (eye.distanceToSquared(c) < 16) return; eye.copy(c); // only the level of detail depends on where you are
    for (const q of pools) for (const p of q) p.begin();
    all.forEach(({ k, m, tint }, i) => { const d = Math.hypot(c.x - k.x, c.y - k.y, c.z - k.z) / Math.max(0.6, Math.min(2.2, k.r)), l = LEVEL.findIndex(q => d < q[0]); if (l >= 0) pools[k.kind][l].add(i, m, tint); });
    for (const q of pools) for (const p of q) p.end();
  } };
}
