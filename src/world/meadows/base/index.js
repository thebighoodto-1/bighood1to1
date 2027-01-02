// The base area of the resort: lodges, car park and furniture, drawn in two levels, and what of it is solid.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { built, look } from '../kit/build.js';
import { signMaterial } from '../kit/signs.js';
import { pool, dye } from '../lift/towers.js';
import { behindRidge } from '../occlusion.js';
import { BUILDINGS, furniture, ridges, solid, stalls } from './site.js';
import { lodge } from './lodges.js';
import { car, cap, skiBox, tops, PAINTS, SHAPES } from './props.js';

const NEAR = 190, FAR = 2600, CAR = 55, UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1), X = new THREE.Vector3(1, 0, 0);

export function buildBase(scene, world) {
  const root = new THREE.Group(), ground = (x, z) => world.height(x, z), { hit, free, away } = solid(ground, world.downhill); scene.add(root);
  const houses = Object.entries(BUILDINGS).map(([name, b]) => {
    const site = new THREE.Group(); site.position.set(b.at[0], 0, b.at[1]); site.rotation.y = b.turn; root.add(site); const near = lodge(name, ground, true), levels = [near.body, lodge(name, ground, false).body].map(q => { const m = q.mesh(); site.add(m); return m; });
    if (near.signs.length) { const s = new THREE.Mesh(mergeGeometries(near.signs), signMaterial()); s.receiveShadow = true; site.add(s); }
    const c = [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2]; return { site, levels, top: b.top + 4, r: Math.hypot(b.x1 - b.x0, b.z1 - b.z0) / 2 + 5, x: b.at[0] + b.cos * c[0] + b.sin * c[1], z: b.at[1] - b.sin * c[0] + b.cos * c[1] };
  });
  // patio furniture and machines never move: one mesh for all of it
  const things = built(k => { const made = {}; for (const [what, x, z, turn, n] of furniture()) { const i = n % SHAPES[what].length, g = (made[what + i] ||= built(SHAPES[what][i])), y = ground(x, z); k.at(x, y, z, () => k.join(g), turn); }
    for (const line of ridges()) { const PROFILE = [[-0.75, -0.25], [-0.4, 0.3], [0, 0.55], [0.35, 0.32], [0.75, -0.25]], [a, b] = [line[0], line.at(-1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, nz = (a[0] - b[0]) / l; k.skin(look('snow'), line.map(([x, z], i) => { const e = Math.min(1, Math.min(i, line.length - 1 - i) / 4), full = e * e * (3 - 2 * e); return PROFILE.map(([o, h]) => { const wide = o * (0.25 + 0.75 * full), u = x + nx * wide, w = z + nz * wide; return [u, ground(u, w) + (h > 0 ? h * full * (0.75 + 0.35 * Math.sin(i * 2.3 + x)) - 0.12 * (1 - full) : h), w]; }); }), { two: true }); }
  }).mesh(); root.add(things);

  const P = new THREE.Vector3(), Q = new THREE.Quaternion(), T = new THREE.Quaternion(), N = new THREE.Vector3(), cars = stalls().map(c => {
    const e = 1.5, nx = ground(c.x - e, c.z) - ground(c.x + e, c.z), nz = ground(c.x, c.z - e) - ground(c.x, c.z + e); Q.setFromAxisAngle(UP, c.turn).premultiply(T.setFromUnitVectors(UP, N.set(nx, 2 * e, nz).normalize())); const y = ground(c.x, c.z);
    const m = new THREE.Matrix4().compose(P.set(c.x, y - 0.03, c.z), Q, ONE), t = tops(c.kind), lay = ([w, h, a, b, drop], high) => m.clone().multiply(new THREE.Matrix4().compose(P.set(0, h - drop / 2, (a + b) / 2), T.setFromAxisAngle(X, Math.atan2(drop, b - a)), N.set(2 * w, high, b - a)));
    const thick = 0.1 + 0.16 * ((c.paint % 7) / 7); return { ...c, y, m, paint: dye(PAINTS[c.paint % PAINTS.length]), caps: c.snow ? [lay(t.roof, thick), lay(t.hood, thick * 0.6), ...(t.tail ? [lay(t.tail, thick * 1.4)] : [])] : [], box: !c.snow && c.box && t.rack ? lay([0.4, t.roof[1] + 0.12, t.roof[2] + 0.1, t.roof[3] + 0.3, 0], 0.3) : null };
  });
  const lotRoot = new THREE.Group(); root.add(lotRoot);
  const snow = pool(lotRoot, cap(), cars.reduce((n, c) => n + c.caps.length, 1), { shadow: false }), boxes = pool(lotRoot, skiBox(), cars.filter(c => c.box).length + 1), pools = [0, 1, 2, 3, 4, 5].map(kind => [pool(lotRoot, car(kind, true).geometry(), 60, { colour: true }), pool(lotRoot, car(kind, false).geometry(), cars.length, { colour: true })]), eye = new THREE.Vector3(Infinity);
  const lotTop = Math.max(...cars.map(c => c.y)) + 3, cells = [...houses, { x: 90, z: 65, r: 85, top: lotTop }, { x: 10, z: 15, r: 85, top: 12 }]; let frame = 0; // (the last two: the car park, and what stands about)
  return {
    hit, free, away,
    update(camera) {
      const c = camera.position, d = Math.hypot(c.x, c.z); root.visible = d < FAR; if (!root.visible) return;
      const jumped = eye.distanceToSquared(c) > 900; frame++; cells.forEach((h, i) => { if (h.behind === undefined || jumped || (frame + i) % 11 === 0) h.behind = Math.hypot(c.x - h.x, c.z - h.z) > h.r + 150 && behindRidge(world.height, c, h.x - h.r, h.z - h.r, h.r * 2, h.top); }); // out of sight behind a ridge
      for (const h of houses) { const near = Math.hypot(c.x - h.x, c.z - h.z) < NEAR; h.site.visible = !h.behind; h.levels[0].visible = near; h.levels[1].visible = !near; } lotRoot.visible = !cells.at(-2).behind; things.visible = d < 420 && !cells.at(-1).behind;
      if (eye.distanceToSquared(c) < 9) return; eye.copy(c); // cars only swap as you get nearer
      const all = [snow, boxes, ...pools.flat()]; for (const p of all) p.begin(); const lot = Math.hypot(c.x - 90, c.z - 55) < 900;
      if (lot) cars.forEach((v, i) => { v.caps.forEach((m, j) => snow.add(i * 3 + j, m)); if (v.box) boxes.add(i, v.box); pools[v.kind][Math.hypot(c.x - v.x, c.z - v.z, c.y - v.y) < CAR ? 0 : 1].add(i, v.m, v.paint); }); for (const p of all) p.end();
    },
  };
}
