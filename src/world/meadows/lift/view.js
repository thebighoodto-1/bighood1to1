// The lift as you see it: towers, terminals, haul rope, chairs and riders. Shapes live in chair.js, tower.js and terminal.js.
import * as THREE from 'three';
import { std, V, UP } from '../../../rider/materials.js';
import { HANG } from './line.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { signMaterial } from '../kit/signs.js';
import { steel, rubber } from './parts.js';
import { chairParts, riderParts } from './chair.js';
import { buildTowers } from './towers.js';
import { terminal, farTerminal } from './terminal.js';

// What is worth drawing: close enough, on screen, and not hidden behind a ridge. DETAIL and NEAR swap in simple shapes.
const CHAIRS = 900, DETAIL = 130, RIDERS = 220, TERMINALS = 2000;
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
    const o = { top: u > 0, floor: line.ground(u ? line.unload : line.load) - y, slope: (end(23) - end(17.5)) / 5.5, ground };
    const near = terminal(line.spec, o), levels = [near.body, terminal(line.spec, { ...o, lod: 1 }).body, farTerminal(line.spec, o)].map(b => { const m = b.mesh(); m.visible = false; site.add(m); return m; });
    const signs = new THREE.Mesh(mergeGeometries(near.signs), words); signs.receiveShadow = true; site.add(signs); levels[2].castShadow = false;
    return { x: c.x, y, z: c.z, site, levels, signs };
  });
}

export function buildLiftView(scene, line, world) {
  const root = new THREE.Group(); scene.add(root);
  const shadowed = m => { m.castShadow = true; m.frustumCulled = false; root.add(m); return m; };
  const instanced = (geo, m, n) => shadowed(new THREE.InstancedMesh(geo, m, n));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = V(0, 0, 0), S = V(1, 1, 1), ONE = V(1, 1, 1);

  const towers = buildTowers(root, line);
  const stations = buildStations(root, line, world);

  const seats = line.spec.seats, parts = chairParts(seats, line.spec.chair), seat = std(line.spec.seat, 0.55), person = riderParts(), N = line.count, x0 = -(seats - 1) * 0.265;
  const frames = instanced(parts.frame, steel, N), trims = instanced(parts.trim, rubber, N), cushions = instanced(parts.cushion, seat, N);
  const farFrames = instanced(parts.farFrame, steel, N), farCushions = instanced(parts.farCushion, seat, N);
  const jackets = instanced(person.jacket, std(0xffffff, 0.8), N * seats), bodies = instanced(person.rest, std(0x22252b, 0.7), N * seats);
  const colors = [0xb3121f, 0x1d5fa8, 0x151515, 0x2f6b3c, 0xd46a12, 0x5a2a82, 0x8d949b, 0x0f8a8a].map(c => new THREE.Color(c));
  for (let i = 0; i < N * seats; i++) jackets.setColorAt(i, colors[(i * 7 + (i >> 3)) % colors.length]);
  const local = V(0, 0, 0), tint = new THREE.Color(), hid = new Uint8Array(N);
  farFrames.castShadow = farCushions.castShadow = jackets.castShadow = bodies.castShadow = false;
  let frame = 0;
  return {
    /** Move every chair. `mine` = { k, seat } leaves the player's seat empty of a stand-in. */
    update(chairs, mine, camera) {
      frame++;
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const eye = camera.position;
      let near = 0, far = 0, people = 0;
      for (let k = 0; k < N; k++) {
        const c = chairs[k], d = seen(eye, c.x, c.y - 2.5, c.z, 3.5, CHAIRS);
        if (d < 0) continue;
        if ((frame + k) % 12 === 0) hid[k] = d > 90 && hidden(world, eye, c.x, c.y, c.z);
        if (hid[k] && d > 90) continue;
        Q.copy(c.q);
        M.compose(P.set(c.x, c.y, c.z), Q, ONE);
        if (d < DETAIL) { frames.setMatrixAt(near, M); trims.setMatrixAt(near, M); cushions.setMatrixAt(near++, M); }
        else { farFrames.setMatrixAt(far, M); farCushions.setMatrixAt(far++, M); }
        if (d > RIDERS || !(c.up && c.u > line.load && c.u < line.unload)) continue;
        const full = [6, 4, 6, 5, 2, 6, 3, 6][((k * 5 + c.trip * 3) % 8 + 8) % 8];
        for (let j = 0; j < seats; j++) {
          if (!(mine?.k === k ? j !== mine.seat : j < Math.ceil(full * seats / 6))) continue;
          local.set(x0 + j * 0.53, -HANG + 0.13, -0.02).applyQuaternion(Q).add(P.set(c.x, c.y, c.z)); M.compose(local, Q, ONE);
          jackets.setColorAt(people, tint.copy(colors[((k * seats + j) * 7 + ((k * seats + j) >> 3)) % colors.length]));
          jackets.setMatrixAt(people, M); bodies.setMatrixAt(people++, M);
        }
      }
      for (const [m, n] of [[frames, near], [trims, near], [cushions, near], [farFrames, far], [farCushions, far], [jackets, people], [bodies, people]]) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; }
      jackets.instanceColor.needsUpdate = true;

      towers.update(eye, seen, frame, world, hidden);
      stations.forEach((t, i) => {
        const d = seen(eye, t.x, t.y, t.z, 34, TERMINALS); if ((frame + i * 6) % 12 === 0) t.hid = d > 120 && hidden(world, eye, t.x, t.y + 4, t.z);
        const k = d < 0 || (t.hid && d > 120) ? -1 : LEVELS.findIndex(far => d < far); t.site.visible = k >= 0; t.signs.visible = k < 2;
        for (let n = 0; n < 3; n++) t.levels[n].visible = n === k;
      });
    },
  };
}
