// The lift as you see it: towers, terminals, haul rope, chairs and riders. Shapes live in chair.js, passenger.js, tower.js, terminal.js and halls.js.
import * as THREE from 'three';
import { V } from '../../../rider/materials.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { signMaterial } from '../kit/signs.js';
import { builtMaterial } from '../kit/material.js';
import { chair } from './chair.js';
import { OLDER, oldChair } from './oldChair.js';
import { passenger, KINDS, JACKETS } from './passenger.js';
import { buildTowers, pool, shape, dye } from './towers.js';
import { terminal, farTerminal, parked } from './terminal.js';
import { station } from './stations.js';

// What is worth drawing: close enough, on screen, and not hidden behind a ridge. CLOSE and DETAIL swap in lighter shapes.
const CHAIRS = 900, CLOSE = 38, DETAIL = 130, RIDERS = 220, TERMINALS = 2000;
const frustum = new THREE.Frustum(), view = new THREE.Matrix4(), ball = new THREE.Sphere();
function hidden(world, eye, x, y, z) {
  for (let i = 1; i < 14; i++) { const t = i / 14; if (world.height(eye.x + (x - eye.x) * t, eye.z + (z - eye.z) * t) > eye.y + (y - eye.y) * t + 3) return true; }
  return false;
}
/** Distance to the thing if it should be drawn, otherwise -1. Anything very close stays, for its shadow. */
function seen(eye, x, y, z, radius, far) {
  const d = Math.hypot(x - eye.x, y - eye.y, z - eye.z);
  if (d < 45) return d;
  if (d > far) return -1;
  ball.center.set(x, y, z); ball.radius = radius;
  return frustum.intersectsSphere(ball) ? d : -1;
}

// A station comes in three levels; each is one mesh, drawn up to this far away.
const LEVELS = [75, 280, TERMINALS];
function buildStations(root, line, world) {
  const words = signMaterial(), L = line.length;
  return [0, L].map(u => {
    const c = line.centre(u), dir = u ? -1 : 1, y = line.cableY(u), site = new THREE.Group(), fx = c.fx * dir, fz = c.fz * dir; root.add(site);
    site.position.set(c.x, y, c.z); site.rotation.y = Math.atan2(fx, fz);
    const ground = (x, z) => world.height(c.x + fz * x + fx * z, c.z - fx * x + fz * z) - y, end = k => line.cableY(u ? L - k : k);
    const o = { top: u > 0, floor: line.ground(u ? line.unload : line.load) - y, slope: line.spec.fixed ? (end(line.flat[+(u > 0)] + 4) - end(line.flat[+(u > 0)] + 1)) / 3 : (end(23) - end(17.5)) / 5.5, ground }, make = line.spec.fixed ? station : terminal;
    const near = make(line.spec, o), levels = [near.body, make(line.spec, { ...o, lod: 1 }).body, line.spec.fixed ? station(line.spec, { ...o, lod: 2 }).body : farTerminal(line.spec, o)].map(b => { const m = b.mesh(); m.visible = false; site.add(m); return m; });
    const signs = new THREE.Mesh(mergeGeometries(near.signs), words); signs.receiveShadow = true; site.add(signs); levels[2].castShadow = false;
    return { x: c.x, y, z: c.z, top: u > 0, site, levels, signs, ground };
  });
}

/** empty = the chairs hang there with nobody on them. */
export function buildLiftView(scene, line, world, empty = false) {
  const root = new THREE.Group(); scene.add(root);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = V(0, 0, 0), ONE = V(1, 1, 1);

  const towers = buildTowers(root, line);
  const stations = buildStations(root, line, world);

  // chairs and the people on them: near, light and far versions of each, so a whole lift is a few draws
  const { seats, chair: style, seat } = line.spec, N = line.count, lane = j => (j - (seats - 1) / 2) * 0.53, HANG = line.hang, made = lod => shape(`chair ${seats} ${style} ${lod}`, () => OLDER.includes(style) ? oldChair(style, HANG, seat, lod) : chair(seats, style, seat, lod));
  const near = pool(root, made(0), 24, { moving: true }), mid = pool(root, made(1), N || 1, { moving: true }), far = pool(root, made(2), N || 1, { moving: true, shadow: false });
  const people = Array.from({ length: KINDS }, (_, i) => [pool(root, shape('person ' + i, () => passenger(i)), 40, { moving: true, colour: true }), pool(root, shape('light person ' + i, () => passenger(i, true)), N * seats || 1, { moving: true, colour: true, shadow: false })]);
  const pools = [near, mid, far, ...people.flat()], coats = JACKETS.map(dye), local = V(0, 0, 0), hid = new Uint8Array(N);
  for (const t of stations) { // spare chairs on the parking rails
    const spots = parked(line.spec, t.top).filter(([x, y, z]) => y - line.hang - 0.3 > t.ground(x, z)); t.spare = [made(1), made(2)].map(g => { const m = new THREE.InstancedMesh(g, builtMaterial(), Math.max(1, spots.length)); m.count = spots.length; m.castShadow = m.receiveShadow = true; spots.forEach(([x, y, z, turn], i) => m.setMatrixAt(i, M.makeRotationY(turn).setPosition(x, y, z))); if (spots.length) t.site.add(m); return m; });
  }
  let frame = 0;
  return {
    /** Move every chair. `mine` = { k, seat } leaves the player's seat empty of a stand-in. */
    update(chairs, mine, camera) {
      frame++;
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const eye = camera.position; for (const p of pools) p.begin();
      for (let k = 0; k < N; k++) {
        const c = chairs[k], d = seen(eye, c.x, c.y - 2.5, c.z, 3.5, CHAIRS);
        if (d < 0) continue;
        if ((frame + k) % 12 === 0) hid[k] = d > 90 && hidden(world, eye, c.x, c.y, c.z);
        if (hid[k] && d > 90) continue;
        Q.copy(c.q);
        (d < CLOSE ? near : d < DETAIL ? mid : far).add(k, M.compose(P.set(c.x, c.y, c.z), Q, ONE));
        if (empty || d > RIDERS || !(c.up && c.u > line.load && c.u < line.unload)) continue;
        const full = [6, 4, 6, 5, 2, 6, 3, 6][((k * 5 + c.trip * 3) % 8 + 8) % 8];
        for (let j = 0; j < seats; j++) {
          if (!(mine?.k === k ? j !== mine.seat : j < Math.ceil(full * seats / 6))) continue;
          const who = k * seats + j + (c.trip & 7) * 3; local.set(lane(j), -HANG + 0.13, -0.02).applyQuaternion(Q).add(P.set(c.x, c.y, c.z));
          people[(who * 5 + (who >> 2)) % KINDS][d < CLOSE ? 0 : 1].add(who, M.compose(local, Q, ONE), coats[(who * 7 + (who >> 3)) % coats.length]);
        }
      }
      for (const p of pools) p.end();

      towers.update(eye, seen, frame, world, hidden);
      stations.forEach((t, i) => {
        const d = seen(eye, t.x, t.y, t.z, 34, TERMINALS); if ((frame + i * 6) % 12 === 0) t.hid = d > 120 && hidden(world, eye, t.x, t.y + 4, t.z);
        const k = d < 0 || (t.hid && d > 120) ? -1 : LEVELS.findIndex(far => d < far); t.site.visible = k >= 0; t.signs.visible = k < 2; t.spare[0].visible = k === 0; t.spare[1].visible = k > 0;
        for (let n = 0; n < 3; n++) t.levels[n].visible = n === k;
      });
    },
  };
}
