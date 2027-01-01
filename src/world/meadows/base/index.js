// The base area of the resort: lodges, car park and furniture, drawn in two levels, and what of it is solid.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { built } from '../kit/build.js';
import { signMaterial } from '../kit/signs.js';
import { pool, dye } from '../lift/towers.js';
import { BUILDINGS, solid, stalls } from './site.js';
import { lodge } from './lodges.js';
import { car, furniture, PAINTS, SHAPES } from './props.js';

const NEAR = 190, FAR = 2600, CAR = 55, UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1);

export function buildBase(scene, world) {
  const root = new THREE.Group(), ground = (x, z) => world.height(x, z), { hit, free } = solid(ground); scene.add(root);
  const houses = Object.entries(BUILDINGS).map(([name, b]) => {
    const site = new THREE.Group(); site.position.set(b.at[0], 0, b.at[1]); site.rotation.y = b.turn; root.add(site); const near = lodge(name, ground, true), levels = [near.body, lodge(name, ground, false).body].map(q => { const m = q.mesh(); site.add(m); return m; });
    if (near.signs.length) { const s = new THREE.Mesh(mergeGeometries(near.signs), signMaterial()); s.receiveShadow = true; site.add(s); }
    const c = [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2]; return { site, levels, x: b.at[0] + b.cos * c[0] + b.sin * c[1], z: b.at[1] - b.sin * c[0] + b.cos * c[1] };
  });
  // patio furniture and machines never move: one mesh for all of it
  const things = built(k => { const made = {}; for (const [what, x, z, turn, n] of furniture()) { const i = n % SHAPES[what].length, g = (made[what + i] ||= built(SHAPES[what][i])), y = ground(x, z); k.at(x, y, z, () => k.join(g), turn); } }).mesh(); root.add(things);

  const P = new THREE.Vector3(), Q = new THREE.Quaternion(), T = new THREE.Quaternion(), N = new THREE.Vector3(), cars = stalls().map(c => {
    const e = 1.5, nx = ground(c.x - e, c.z) - ground(c.x + e, c.z), nz = ground(c.x, c.z - e) - ground(c.x, c.z + e); Q.setFromAxisAngle(UP, c.turn).premultiply(T.setFromUnitVectors(UP, N.set(nx, 2 * e, nz).normalize())); const y = ground(c.x, c.z);
    return { ...c, y, m: new THREE.Matrix4().compose(P.set(c.x, y - 0.03, c.z), Q, ONE), paint: dye(PAINTS[c.paint % PAINTS.length]) };
  });
  const pools = [0, 1, 2].map(kind => [pool(root, car(kind, true).geometry(), 60, { colour: true }), pool(root, car(kind, false).geometry(), cars.length, { colour: true })]), eye = new THREE.Vector3(Infinity);
  return {
    hit, free,
    update(camera) {
      const c = camera.position, d = Math.hypot(c.x, c.z); root.visible = d < FAR; if (!root.visible) return;
      for (const h of houses) { const near = Math.hypot(c.x - h.x, c.z - h.z) < NEAR; h.levels[0].visible = near; h.levels[1].visible = !near; } things.visible = d < 420;
      if (eye.distanceToSquared(c) < 9) return; eye.copy(c); // cars only swap as you get nearer
      for (const q of pools) for (const p of q) p.begin(); const lot = Math.hypot(c.x - 90, c.z - 55) < 900;
      if (lot) cars.forEach((v, i) => pools[v.kind][Math.hypot(c.x - v.x, c.z - v.z, c.y - v.y) < CAR ? 0 : 1].add(i, v.m, v.paint)); for (const q of pools) for (const p of q) p.end();
    },
  };
}
