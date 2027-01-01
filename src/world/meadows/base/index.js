// The base area of the resort: lodges, car park and furniture, drawn in two levels, and what of it is solid.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { built, look } from '../kit/build.js';
import { signMaterial } from '../kit/signs.js';
import { pool, dye } from '../lift/towers.js';
import { BUILDINGS, ridges, solid, stalls } from './site.js';
import { lodge } from './lodges.js';
import { car, cap, furniture, skiBox, tops, PAINTS, SHAPES } from './props.js';

const NEAR = 190, FAR = 2600, CAR = 55, UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1), X = new THREE.Vector3(1, 0, 0);

export function buildBase(scene, world) {
  const root = new THREE.Group(), ground = (x, z) => world.height(x, z), { hit, free, away } = solid(ground, world.downhill); scene.add(root);
  const houses = Object.entries(BUILDINGS).map(([name, b]) => {
    const site = new THREE.Group(); site.position.set(b.at[0], 0, b.at[1]); site.rotation.y = b.turn; root.add(site); const near = lodge(name, ground, true), levels = [near.body, lodge(name, ground, false).body].map(q => { const m = q.mesh(); site.add(m); return m; });
    if (near.signs.length) { const s = new THREE.Mesh(mergeGeometries(near.signs), signMaterial()); s.receiveShadow = true; site.add(s); }
    const c = [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2]; return { site, levels, x: b.at[0] + b.cos * c[0] + b.sin * c[1], z: b.at[1] - b.sin * c[0] + b.cos * c[1] };
  });
  // patio furniture and machines never move: one mesh for all of it
  const things = built(k => { const made = {}; for (const [what, x, z, turn, n] of furniture()) { const i = n % SHAPES[what].length, g = (made[what + i] ||= built(SHAPES[what][i])), y = ground(x, z); k.at(x, y, z, () => k.join(g), turn); }
    for (const line of ridges()) { const PROFILE = [[-0.75, -0.25], [-0.4, 0.3], [0, 0.55], [0.35, 0.32], [0.75, -0.25]], [a, b] = [line[0], line.at(-1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, nz = (a[0] - b[0]) / l; k.skin(look('snow'), line.map(([x, z], i) => PROFILE.map(([o, h]) => { const u = x + nx * o, w = z + nz * o; return [u, ground(u, w) + (h > 0 ? h * (i && i < line.length - 1 ? 0.75 + 0.35 * Math.sin(i * 2.3 + x) : 0.1) : h), w]; })), { two: true }); }
  }).mesh(); root.add(things);

  const P = new THREE.Vector3(), Q = new THREE.Quaternion(), T = new THREE.Quaternion(), N = new THREE.Vector3(), cars = stalls().map(c => {
    const e = 1.5, nx = ground(c.x - e, c.z) - ground(c.x + e, c.z), nz = ground(c.x, c.z - e) - ground(c.x, c.z + e); Q.setFromAxisAngle(UP, c.turn).premultiply(T.setFromUnitVectors(UP, N.set(nx, 2 * e, nz).normalize())); const y = ground(c.x, c.z);
    const m = new THREE.Matrix4().compose(P.set(c.x, y - 0.03, c.z), Q, ONE), t = tops(c.kind), lay = ([w, h, a, b, drop], high) => m.clone().multiply(new THREE.Matrix4().compose(P.set(0, h - drop / 2, (a + b) / 2), T.setFromAxisAngle(X, Math.atan2(drop, b - a)), N.set(2 * w, high, b - a)));
    const thick = 0.1 + 0.16 * ((c.paint % 7) / 7); return { ...c, y, m, paint: dye(PAINTS[c.paint % PAINTS.length]), caps: c.snow ? [lay(t.roof, thick), lay(t.hood, thick * 0.6), ...(t.tail ? [lay(t.tail, thick * 1.4)] : [])] : [], box: !c.snow && c.box && t.rack ? lay([0.4, t.roof[1] + 0.12, t.roof[2] + 0.1, t.roof[3] + 0.3, 0], 0.3) : null };
  });
  const snow = pool(root, cap(), cars.reduce((n, c) => n + c.caps.length, 1), { shadow: false }), boxes = pool(root, skiBox(), cars.filter(c => c.box).length + 1), pools = [0, 1, 2, 3, 4, 5].map(kind => [pool(root, car(kind, true).geometry(), 60, { colour: true }), pool(root, car(kind, false).geometry(), cars.length, { colour: true })]), eye = new THREE.Vector3(Infinity);
  return {
    hit, free, away,
    update(camera) {
      const c = camera.position, d = Math.hypot(c.x, c.z); root.visible = d < FAR; if (!root.visible) return;
      for (const h of houses) { const near = Math.hypot(c.x - h.x, c.z - h.z) < NEAR; h.levels[0].visible = near; h.levels[1].visible = !near; } things.visible = d < 420;
      if (eye.distanceToSquared(c) < 9) return; eye.copy(c); // cars only swap as you get nearer
      const all = [snow, boxes, ...pools.flat()]; for (const p of all) p.begin(); const lot = Math.hypot(c.x - 90, c.z - 55) < 900;
      if (lot) cars.forEach((v, i) => { v.caps.forEach((m, j) => snow.add(i * 3 + j, m)); if (v.box) boxes.add(i, v.box); pools[v.kind][Math.hypot(c.x - v.x, c.z - v.z, c.y - v.y) < CAR ? 0 : 1].add(i, v.m, v.paint); }); for (const p of all) p.end();
    },
  };
}
