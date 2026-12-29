// The lift as you see it: towers, terminals, haul rope, chairs and riders. Shapes live in chair.js, tower.js and terminal.js.
import * as THREE from 'three';
import { std, V, UP } from '../../../rider/materials.js';
import { HANG } from './line.js';
import { steel, dark, rubber, pad, concrete, lamp, merged, numberAtlas } from './parts.js';
import { chairParts, riderParts } from './chair.js';
import { towerParts } from './tower.js';
import { terminal, groundworks, station } from './terminal.js';

// What is worth drawing: close enough, on screen, and not hidden behind a ridge. DETAIL and NEAR swap in simple shapes.
const CHAIRS = 900, DETAIL = 130, RIDERS = 220, TOWERS = 1600, NEAR = 230, TERMINALS = 2000, ROPE = 1100;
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

/** A terminal is dozens of pieces that never move: join the ones that share a material, so it costs a handful of draws. */
function bake(site, parts) {
  const by = new Map();
  for (const p of parts) {
    p.updateMatrixWorld(true);
    for (const m of p.children) by.set(m.material, [...(by.get(m.material) || []), m.geometry.clone().applyMatrix4(m.matrixWorld)]);
  }
  for (const [material, list] of by) { const mesh = new THREE.Mesh(merged(list), material); mesh.castShadow = mesh.receiveShadow = true; site.add(mesh); }
}

export function buildLiftView(scene, line, world) {
  const root = new THREE.Group(); scene.add(root);
  const shadowed = m => { m.castShadow = true; m.frustumCulled = false; root.add(m); return m; };
  const instanced = (geo, m, n) => shadowed(new THREE.InstancedMesh(geo, m, n));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = V(0, 0, 0), S = V(1, 1, 1), ONE = V(1, 1, 1);
  const yawTo = (fx, fz) => Q.setFromAxisAngle(UP, Math.atan2(fx, fz));

  const n = line.towers.length, part = towerParts(line.spec.gauge);
  const train = e => [[e.head, steel], [e.wheels, steel], [e.liners, rubber], [e.walk, dark], [e.stubs, dark]];
  const fine = [[part.head, steel], ...train(part.ends[0]), ...train(part.ends[1]), [part.ladder, steel], [part.flange, dark], [part.flange, dark], [part.footing, concrete]];
  const all = [[part.pole, steel], [part.padding, pad]], rough = [[part.farHead, steel]];
  const [fineMeshes, allMeshes, roughMeshes] = [fine, all, rough].map(list => list.map(([geo, m]) => instanced(geo, m, n)));
  const TRAIN = 1.45; // how far the sheaves reach either side of a tower
  const towers = line.towers.map(t => {
    const c = line.centre(t.u), g = line.ground(t.u), h = t.y - 0.9 - g;
    yawTo(c.fx, c.fz);
    const at = (y, sy = 1, back = 0) => new THREE.Matrix4().compose(P.set(c.x - c.fx * back, y, c.z - c.fz * back), Q, S.set(1, sy, 1));
    const top = at(t.y);
    // shear the wheels and beams to the rope's slope coming in and going out
    const behind = (t.y - line.cableY(t.u - TRAIN)) / TRAIN, ahead = (line.cableY(t.u + TRAIN) - t.y) / TRAIN;
    const tilt = k => top.clone().multiply(new THREE.Matrix4().set(1, 0, 0, 0, 0, 1, k, 0, 0, 0, 1, 0, 0, 0, 0, 1));
    const aft = tilt(behind), fore = tilt(ahead);
    return {
      c, y: t.y, g, hid: false, near: [top, aft, aft, aft, aft, aft, fore, fore, fore, fore, fore, at(g + 2.2 + (h - 2.2) / 2, h - 2.2, 0.5), at(g + h * 0.34), at(g + h * 0.67), at(g)],
      always: [at(g + h / 2 - 0.5, h + 1), at(g + 1.2)], far: [tilt((behind + ahead) / 2)],
    };
  });
  // number plates, all in one mesh
  const plates = towers.map((t, i) => {
    const geo = new THREE.PlaneGeometry(0.5, 0.6), uv = geo.attributes.uv, k = i % 40;
    for (let j = 0; j < uv.count; j++) uv.setXY(j, (k % 8 + uv.getX(j)) / 8, 1 - (Math.floor(k / 8) + 1 - uv.getY(j)) / 5);
    return geo.rotateY(Math.PI).translate(0, 3.2, -0.69).rotateY(Math.atan2(t.c.fx, t.c.fz)).translate(t.c.x, t.g, t.c.z);
  });
  root.add(new THREE.Mesh(merged(plates), new THREE.MeshStandardMaterial({ map: numberAtlas(), roughness: 0.6 })));

  const terminals = [];
  for (const u of [0, line.length]) {
    const site = new THREE.Group(); root.add(site);
    const c = line.centre(u), dir = u ? -1 : 1, y = line.cableY(u), floor = line.ground(u) - y, spec = line.spec;
    const parts = [terminal(spec.sign, spec.gauge, spec.roof, spec.house, spec.hood), groundworks(spec.gauge, floor, -dir, spec.house, spec.hood), ...(spec.house ? [station(spec.roof, floor, u > 0)] : [])];
    for (const p of parts) { p.position.set(c.x, y, c.z); p.rotation.y = Math.atan2(c.fx * dir, c.fz * dir); }
    bake(site, parts);
    terminals.push({ group: site, x: c.x, y, z: c.z });
  }

  // the haul rope, all the way round
  const half = Math.PI * line.spec.gauge, stops = [];
  for (let d = 0; d < line.total; d += d % 1 === 0 && (line.place(d).u < 6 || line.place(d).u > line.length - 6) ? 1 : 3) stops.push(d);
  const exact = line.towers.flatMap(t => [-TRAIN, 0, TRAIN].flatMap(o => [t.u + o, 2 * line.length + half - (t.u + o)])); // up side, down side
  const rope = [...stops.filter(d => exact.every(e => Math.abs(d - e) > 0.4)), ...exact].sort((a, b) => a - b).map(d => { const p = line.place(d); return V(p.x, p.y, p.z); });
  const ropes = [];
  for (let i = 0; i < rope.length; i += 24) {
    // ring the tube on the rope's own points (an evenly spaced curve would cut the corners over the towers)
    const end = Math.min(rope.length, i + 24), pts = Array.from({ length: end - i + 1 }, (_, j) => rope[(i + j) % rope.length]), path = new THREE.Curve();
    path.getPoint = (t, out = new THREE.Vector3()) => { const f = t * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(f)); return out.lerpVectors(pts[k], pts[k + 1], f - k); };
    path.getPointAt = path.getPoint; path.getTangentAt = path.getTangent;
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(path, end - i, 0.04, 4), dark); root.add(mesh);
    ropes.push({ mesh, at: rope[Math.min(rope.length - 1, i + 12)] });
  }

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

      let posts = 0, close = 0, distant = 0;
      const place = (meshes, matrices, i) => meshes.forEach((mesh, j) => mesh.setMatrixAt(i, matrices[j]));
      towers.forEach((t, i) => {
        const d = seen(eye, t.c.x, t.y - 6, t.c.z, 9, TOWERS);
        if (d < 0) return;
        if ((frame + i) % 12 === 0) t.hid = d > 120 && hidden(world, eye, t.c.x, t.y, t.c.z);
        if (t.hid && d > 120) return;
        place(allMeshes, t.always, posts++);
        if (d < NEAR) place(fineMeshes, t.near, close++); else place(roughMeshes, t.far, distant++);
      });
      for (const [meshes, count] of [[allMeshes, posts], [fineMeshes, close], [roughMeshes, distant]]) for (const m of meshes) { m.count = count; m.visible = count > 0; m.instanceMatrix.needsUpdate = true; }
      for (const t of terminals) t.group.visible = seen(eye, t.x, t.y, t.z, 25, TERMINALS) >= 0;
      for (const r of ropes) r.mesh.visible = r.at.distanceTo(eye) < ROPE;
    },
  };
}
