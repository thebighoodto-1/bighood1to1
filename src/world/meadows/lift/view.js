// The lift as you see it: galvanised towers with sheave trains, the two terminals, the haul rope, six-pack chairs and their riders.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { std, V, UP } from '../../../rider/materials.js';
import { HANG } from './line.js';

const steel = std(0xaab2b8, 0.38, 0.65), dark = std(0x23272c, 0.6, 0.3), pad = std(0x151515, 0.9), seat = std(0x17191c, 0.55),
  shell = std(0xb9bfc4, 0.45, 0.35), roof = std(0x2a2422, 0.35, 0.55), glass = std(0x29404f, 0.1, 0.6), yellow = std(0xd9a514, 0.6);

const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const tube = (pts, r, n = 14) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'catmullrom', 0.15), n, r, 5);
const rod = (a, b, r, n = 5) => {
  const A = V(...a), d = V(...b).sub(A), len = d.length(), g = new THREE.CylinderGeometry(r, r, len, n);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  return g.translate(...A.addScaledVector(d, len / 2).toArray());
};
const merged = list => mergeGeometries(list.map(g => g.index ? g.toNonIndexed() : g));

function woodTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  for (let i = 0; i < 16; i++) {
    g.fillStyle = `hsl(31, 46%, ${52 + ((i * 37) % 17) - 6}%)`; g.fillRect(i * 16, 0, 16, 256); g.fillStyle = '#6b4524'; g.fillRect(i * 16, 0, 1, 256);
    g.beginPath(); g.arc(i * 16 + 8, (i * 97) % 256, 2.5, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 1); t.anisotropy = 8; return t;
}
function signTexture(text) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#b9bfc4'; g.fillRect(0, 0, 1024, 128); g.fillStyle = '#1d242b'; g.font = '700 82px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 560, 68); g.lineWidth = 7; g.strokeStyle = '#1d242b'; g.beginPath(); g.arc(128, 64, 40, 0, 7); g.moveTo(100, 82); g.lineTo(128, 42); g.lineTo(156, 82); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/** Chair hanging from its grip at the origin; riders face +z, the direction of travel. */
function chairParts(seats) {
  const W = seats * 0.265 + 0.07, top = -2.35, bottom = -HANG;
  const frame = merged([
    box(0.16, 0.12, 0.42, 0, 0.02, 0), rod([-0.14, 0.09, 0.22], [0.14, 0.09, 0.22], 0.035),
    tube([[0, 0, 0], [0, -0.35, -0.12], [0, -1.05, -0.5], [0, -1.8, -0.45], [0, -2.2, -0.12], [0, top, -0.05]], 0.07),
    tube([[-W, bottom + 0.1, -0.2], [-W - 0.05, -2.75, -0.18], [-W + 0.28, top, -0.08], [0, top, -0.05], [W - 0.28, top, -0.08], [W + 0.05, -2.75, -0.18], [W, bottom + 0.1, -0.2]], 0.048, 30),
    rod([-W, bottom + 0.05, -0.22], [W, bottom + 0.05, -0.22], 0.045),
    rod([-W + 0.12, top - 0.2, 0.08], [W - 0.12, top - 0.2, 0.08], 0.022), // safety bar, raised
    ...[-0.54 * W, 0, 0.54 * W].map(x => rod([x, top, -0.05], [x, top - 0.34, 0.14], 0.018)),
  ]);
  const cushion = merged([box(2 * W - 0.08, 0.1, 0.5, 0, bottom, 0.04), box(2 * W - 0.08, 0.42, 0.08, 0, bottom + 0.34, -0.25)]);
  return { frame, cushion };
}
/** A seated rider: jacket (tinted per person) and everything else. Origin at the hips. */
function riderParts() {
  const jacket = merged([
    new THREE.CapsuleGeometry(0.17, 0.3, 2, 6).scale(1.15, 1, 0.9).translate(0, 0.33, -0.02),
    ...[-1, 1].flatMap(s => [rod([s * 0.2, 0.52, -0.02], [s * 0.23, 0.25, 0.08], 0.065), rod([s * 0.23, 0.25, 0.08], [s * 0.1, 0.18, 0.28], 0.055)]),
  ]);
  const rest = merged([
    new THREE.SphereGeometry(0.135, 7, 5).translate(0, 0.74, 0),
    ...[-0.1, 0.1].flatMap(x => [rod([x, 0.04, 0], [x, 0.03, 0.42], 0.095), rod([x, 0.03, 0.42], [x, -0.38, 0.45], 0.08), box(0.13, 0.11, 0.26, x, -0.43, 0.49), box(0.1, 0.025, 1.75, x, -0.5, 0.55)]),
  ]);
  return { jacket, rest };
}

function towerHead(x) {
  const parts = [
    box(2 * x + 1.1, 0.22, 0.3, 0, -0.75, 0), rod([0, -1.7, 0], [-x * 0.7, -0.8, 0], 0.09), rod([0, -1.7, 0], [x * 0.7, -0.8, 0], 0.09),
    box(2 * x + 1.5, 0.05, 0.8, 0, -0.42, 0), rod([-x - 0.7, 0.55, 0], [x + 0.7, 0.55, 0], 0.03), // catwalk and rail
    ...[-x - 0.7, -1.5, 0, 1.5, x + 0.7].map(p => rod([p, -0.42, 0], [p, 0.55, 0], 0.025)),
    ...[-x, x].flatMap(s => [box(0.12, 0.16, 3.1, s + 0.19, -0.3, 0), box(0.14, 0.45, 0.3, s + 0.19, -0.55, 0)]),
  ];
  const wheels = [];
  for (const s of [-x, x]) for (let i = -3.5; i <= 3.5; i++) wheels.push(new THREE.CylinderGeometry(0.17, 0.17, 0.1, 8).rotateZ(Math.PI / 2).translate(s, -0.22, i * 0.4));
  return { frame: merged(parts), wheels: merged(wheels), lamps: merged([-1.3, 1.3].map(p => box(0.35, 0.2, 0.22, p, 0.72, 0))) };
}

/** A terminal, built along +z (towards the line) from its wheel at z = 0, with y = 0 at the cable. */
function terminal(name, GAUGE, roofColor, short = false) {
  const g = new THREE.Group(), add = (geo, m) => { const mesh = new THREE.Mesh(geo, m); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); return mesh; };
  const L = short ? 12 : 21, Z = short ? 2.5 : 6.5, R = 4.7; // inside a building only a partial hood is needed
  add(new THREE.CylinderGeometry(R, R, L, 40, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).scale(1, 0.5, 1).translate(0, 1.55, Z), std(roofColor, 0.35, 0.55, { side: THREE.DoubleSide }));
  add(merged(Array.from({ length: 22 }, (_, i) => new THREE.TorusGeometry(R + 0.02, 0.035, 5, 30, Math.PI).scale(1, 0.5, 1).translate(0, 1.55, Z - L / 2 + i * L / 21))), dark);
  add(merged([...[-R, R].map(x => box(0.16, 1.15, L, x, 0.98, Z)), box(2 * R, 0.14, 0.2, 0, 0.45, Z - L / 2), box(2 * R, 0.14, 0.2, 0, 0.45, Z + L / 2)]), shell);
  add(box(2 * R - 0.1, 0.08, L - 0.1, 0, 0.42, Z), new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.8, emissive: 0x2a1a0c }));
  for (const end of [-1, 1]) add(new THREE.CircleGeometry(R - 0.15, 32, 0, Math.PI).scale(1, 0.48, 1).translate(0, 1.55, Z + end * (L / 2 - 0.25)), Object.assign(glass.clone(), { side: THREE.DoubleSide }));
  const sign = new THREE.MeshStandardMaterial({ map: signTexture(name), roughness: 0.5 });
  for (const s of [-1, 1]) add(new THREE.PlaneGeometry(10, 1.1).rotateY(s * Math.PI / 2).translate(s * (R + 0.09), 0.99, Z), sign);
  // bullwheel, the rail the chairs ride round on, and the service stairs
  add(new THREE.TorusGeometry(GAUGE - 0.12, 0.09, 8, 48).rotateX(Math.PI / 2).translate(0, 0.04, 0), dark);
  add(merged([
    ...[0, 1, 2, 3].map(i => rod([-GAUGE * Math.cos(i * Math.PI / 4), 0.14, -GAUGE * Math.sin(i * Math.PI / 4) * 0], [GAUGE * Math.cos(i * Math.PI / 4), 0.14, 0], 0.07)),
    ...[-1, 1].map(s => box(0.14, 0.14, 15, s * (GAUGE - 0.7), 0.26, 7.5)), ...[-1, 3, 7, 11, 15].map(z => box(2 * R, 0.16, 0.2, 0, 0.32, z)),
  ]), steel);
  return g;
}

/** Cascade's buildings, in terminal coordinates (+z down the line, y = 0 at the cable). The bottom one is a timber house with
 * a gable roof and the rails the chairs are parked on; the top one is a long open snowshed. */
function station(roofColor, floor, top) {
  const g = new THREE.Group(), W = 6.4, back = -6, front = top ? 24 : 18, eave = 4.1, ridge = 6.4, mid = (front + back) / 2, len = front - back;
  const add = (geo, m) => { const mesh = new THREE.Mesh(geo, m); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); };
  const wood = new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.85, side: THREE.DoubleSide }), metal = std(roofColor, 0.45, 0.5), snow = std(0xe9eef6, 0.9);
  const foot = floor - 2, post = (x, z, h = eave, t = 0.35) => box(t, h - foot, t, x, (h + foot) / 2, z);
  const sides = [-W, W], bays = Array.from({ length: Math.floor(len / 6) + 1 }, (_, i) => back + i * len / Math.floor(len / 6));
  add(merged(sides.flatMap(x => bays.flatMap(z => [post(x, z), rod([x, eave - 1.6, z], [x * 0.75, eave, z], 0.09)]))), top ? wood : steel);
  add(merged(sides.map(x => box(0.3, 0.45, len, x, eave - 0.2, mid))), wood);
  if (top) { // one deep pitch that sheds the snow to one side
    const tilt = 0.16, wide = 2 * W + 1.6;
    add(box(wide, 0.2, len + 1).rotateZ(tilt).translate(0, eave + 1.2, mid), metal);
    add(box(wide - 0.4, 0.55, len + 0.6).rotateZ(tilt).translate(0, eave + 1.58, mid), snow);
    add(merged(bays.map(z => box(2 * W, 0.3, 0.3, 0, eave, z))), wood);
    add(box(2 * W, eave - foot, 0.25, 0, (eave + foot) / 2, back), wood);
  } else {
    add(merged([box(2 * W, eave - foot, 0.25, 0, (eave + foot) / 2, back), ...sides.map(x => box(0.25, eave - foot, 9, x, (eave + foot) / 2, back + 4.5))]), wood);
    const slope = Math.hypot(W + 0.6, ridge - eave), tilt = Math.atan2(ridge - eave, W + 0.6);
    for (const s of [-1, 1]) for (const [m, up, thick, w] of [[metal, 0, 0.14, slope], [snow, 0.2, 0.26, slope - 0.5]])
      add(box(w, thick, len + 0.8 - up).rotateZ(-s * tilt).translate(s * (W + 0.6) / 2, (eave + ridge) / 2 + up, mid), m);
    const gable = new THREE.Shape([new THREE.Vector2(-W, eave), new THREE.Vector2(W, eave), new THREE.Vector2(0, ridge - 0.1)]);
    for (const z of [back, front]) add(new THREE.ShapeGeometry(gable).translate(0, 0, z), wood);
    // parking: rows of rail out of one side, each with its post and switch gate
    const rows = [0.5, 3, 5.5, 8], end = W + 9;
    add(merged([...rows.flatMap(z => [box(end - 2.6, 0.12, 0.12, (end + 2.6) / 2, 0.3, z), post(end, z, 0.3, 0.18)]), box(0.16, 0.16, 8.4, end, 0.45, 4.25)]), steel);
    add(merged(rows.map(z => box(0.5, 0.4, 0.08, W + 0.5, 0.6, z))), std(0xd9a514, 0.6));
  }
  return g;
}

// What is worth drawing: close enough, on screen, and not hidden behind a ridge.
const CHAIRS = 900, DETAIL = 160, RIDERS = 220, TOWERS = 1600, TERMINALS = 2000, ROPE = 1100;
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

export function buildLiftView(scene, line, world) {
  const root = new THREE.Group(); scene.add(root);
  const shadowed = m => { m.castShadow = true; m.frustumCulled = false; root.add(m); return m; };
  const instanced = (geo, m, n) => shadowed(new THREE.InstancedMesh(geo, m, n));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = V(0, 0, 0), S = V(1, 1, 1), ONE = V(1, 1, 1), NONE = new THREE.Matrix4().makeScale(0, 0, 0);
  const yawTo = (fx, fz) => Q.setFromAxisAngle(UP, Math.atan2(fx, fz));

  const n = line.towers.length, head = towerHead(line.spec.gauge);
  const heads = [instanced(head.frame, steel, n), instanced(head.wheels, dark, n), instanced(head.lamps, dark, n)];
  const poles = instanced(new THREE.CylinderGeometry(0.34, 0.44, 1, 16), steel, n), pads = instanced(new THREE.CylinderGeometry(0.66, 0.66, 2.2, 14), pad, n);
  const ladders = instanced(merged([rod([-0.2, -0.5, 0], [-0.2, 0.5, 0], 0.02, 5), rod([0.2, -0.5, 0], [0.2, 0.5, 0], 0.02, 5)]), steel, n);
  const tags = instanced(box(0.5, 0.6, 0.06), yellow, n);
  const braces = line.spec.house ? instanced(merged([[0, 1.9], [0, -1.9], [1.5, 0], [-1.5, 0]].map(([x, z]) => rod([x, -0.8, z], [x * 0.15, 4, z * 0.15], 0.11, 6))), steel, n) : null;
  line.towers.forEach((t, i) => {
    const c = line.centre(t.u), g = line.ground(t.u), h = t.y - 0.8 - g;
    yawTo(c.fx, c.fz);
    heads.forEach(m => m.setMatrixAt(i, M.compose(P.set(c.x, t.y, c.z), Q, ONE)));
    poles.setMatrixAt(i, M.compose(P.set(c.x, g + h / 2 - 0.5, c.z), Q, S.set(1, h + 1, 1)));
    pads.setMatrixAt(i, M.compose(P.set(c.x, g + 0.9, c.z), Q, ONE));
    ladders.setMatrixAt(i, M.compose(P.set(c.x - c.fx * 0.5, g + 2 + (h - 2) / 2, c.z - c.fz * 0.5), Q, S.set(1, h - 2, 1)));
    braces?.setMatrixAt(i, M.compose(P.set(c.x, g, c.z), Q, ONE));
    tags.setMatrixAt(i, M.compose(P.set(c.x - c.fx * 0.46, g + 3.2, c.z - c.fz * 0.46), Q, ONE));
  });

  const towerMeshes = [...heads, poles, pads, ladders, tags, ...(braces ? [braces] : [])];
  const towers = line.towers.map((t, i) => ({ c: line.centre(t.u), y: t.y, m: towerMeshes.map(mesh => { const m = new THREE.Matrix4(); mesh.getMatrixAt(i, m); return m; }), hid: false }));
  const terminals = [];

  for (const u of [0, line.length]) {
    const group = new THREE.Group(); root.add(group);
    const c = line.centre(u), dir = u ? -1 : 1, t = terminal(line.spec.sign, line.spec.gauge, line.spec.roof, line.spec.house), y = line.cableY(u);
    t.position.set(c.x, y, c.z); t.rotation.y = Math.atan2(c.fx * dir, c.fz * dir); group.add(t); terminals.push({ group, x: c.x, y, z: c.z });
    if (line.spec.house) { const h = station(line.spec.roof, line.ground(u) - y, u > 0); h.position.copy(t.position); h.rotation.y = t.rotation.y; group.add(h); }
    for (const z of [3.5, 11.5]) { // the two big legs, standing on the snow
      const x = c.x + c.fx * dir * z, zz = c.z + c.fz * dir * z, g = line.ground(u + dir * z) - 1, leg = new THREE.Mesh(new THREE.BoxGeometry(0.85, y + 0.4 - g, 1.3), steel);
      leg.position.set(x, (y + 0.4 + g) / 2, zz); leg.rotation.y = t.rotation.y; leg.castShadow = true; group.add(leg);
    }
    const hx = c.x - c.fz * 8 + c.fx * dir * 9, hz = c.z + c.fx * 8 + c.fz * dir * 9, hy = line.ground(u + dir * 9);
    const hut = new THREE.Group(); hut.position.set(hx, hy, hz); hut.rotation.y = t.rotation.y; group.add(hut);
    for (const [geo, m, py] of [[box(2.6, 2.4, 3.2), new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.85 }), 1.1], [box(3, 0.2, 3.6), roof, 2.4], [box(2.64, 0.8, 2), glass, 1.55]]) {
      const mesh = new THREE.Mesh(geo, m); mesh.position.y = py; mesh.castShadow = true; hut.add(mesh);
    }
  }

  // the haul rope, all the way round
  const rope = [];
  for (let d = 0; d < line.total; d += d % 1 === 0 && (line.place(d).u < 6 || line.place(d).u > line.length - 6) ? 1 : 3) { const p = line.place(d); rope.push(V(p.x, p.y, p.z)); }
  const ropes = [];
  for (let i = 0; i < rope.length; i += 24) {
    const path = new THREE.CurvePath(), end = Math.min(rope.length, i + 24);
    for (let j = i; j < end; j++) path.add(new THREE.LineCurve3(rope[j], rope[(j + 1) % rope.length]));
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(path, end - i, 0.04, 4), dark); root.add(mesh);
    ropes.push({ mesh, at: rope[Math.min(rope.length - 1, i + 12)] });
  }

  const seats = line.spec.seats, parts = chairParts(seats), person = riderParts(), N = line.count, x0 = -(seats - 1) * 0.265;
  const frames = instanced(parts.frame, steel, N), farFrames = instanced(merged([box(0.1, 2.4, 0.1, 0, -1.2, 0), box(seats * 0.53 + 0.14, 0.09, 0.09, 0, -2.35, 0), ...[-1, 1].map(x => box(0.09, 1.5, 0.09, x * (seats * 0.265 + 0.05), -3.1, 0))]), steel, N), cushions = instanced(parts.cushion, seat, N);
  const jackets = instanced(person.jacket, std(0xffffff, 0.8), N * seats), bodies = instanced(person.rest, std(0x22252b, 0.7), N * seats);
  const colors = [0xb3121f, 0x1d5fa8, 0x151515, 0x2f6b3c, 0xd46a12, 0x5a2a82, 0x8d949b, 0x0f8a8a].map(c => new THREE.Color(c));
  for (let i = 0; i < N * seats; i++) jackets.setColorAt(i, colors[(i * 7 + (i >> 3)) % colors.length]);
  const local = V(0, 0, 0), tint = new THREE.Color(), hid = new Uint8Array(N);
  farFrames.castShadow = jackets.castShadow = bodies.castShadow = false;
  let frame = 0;
  return {
    /** Move every chair. `mine` = { k, seat } leaves the player's seat empty of a stand-in. */
    update(chairs, mine, camera) {
      frame++;
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const eye = camera.position;
      let near = 0, far = 0, shown = 0, people = 0;
      for (let k = 0; k < N; k++) {
        const c = chairs[k], d = seen(eye, c.x, c.y - 2.5, c.z, 3.5, CHAIRS);
        if (d < 0) continue;
        if ((frame + k) % 12 === 0) hid[k] = d > 90 && hidden(world, eye, c.x, c.y, c.z);
        if (hid[k] && d > 90) continue;
        Q.copy(c.q);
        M.compose(P.set(c.x, c.y, c.z), Q, ONE);
        if (d < DETAIL) frames.setMatrixAt(near++, M); else farFrames.setMatrixAt(far++, M);
        cushions.setMatrixAt(shown++, M);
        if (d > RIDERS || !(c.up && c.u > line.load && c.u < line.unload)) continue;
        const full = [6, 4, 6, 5, 2, 6, 3, 6][((k * 5 + c.trip * 3) % 8 + 8) % 8];
        for (let j = 0; j < seats; j++) {
          if (!(mine?.k === k ? j !== mine.seat : j < Math.ceil(full * seats / 6))) continue;
          local.set(x0 + j * 0.53, -HANG + 0.13, -0.02).applyQuaternion(Q).add(P.set(c.x, c.y, c.z)); M.compose(local, Q, ONE);
          jackets.setColorAt(people, tint.copy(colors[((k * seats + j) * 7 + ((k * seats + j) >> 3)) % colors.length]));
          jackets.setMatrixAt(people, M); bodies.setMatrixAt(people++, M);
        }
      }
      for (const [m, n] of [[frames, near], [farFrames, far], [cushions, shown], [jackets, people], [bodies, people]]) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; }
      jackets.instanceColor.needsUpdate = true;

      let posts = 0;
      towers.forEach((t, i) => {
        const d = seen(eye, t.c.x, t.y - 6, t.c.z, 9, TOWERS);
        if (d < 0) return;
        if ((frame + i) % 12 === 0) t.hid = d > 120 && hidden(world, eye, t.c.x, t.y, t.c.z);
        if (t.hid && d > 120) return;
        towerMeshes.forEach((mesh, j) => mesh.setMatrixAt(posts, t.m[j])); posts++;
      });
      for (const m of towerMeshes) { m.count = posts; m.visible = posts > 0; m.instanceMatrix.needsUpdate = true; }
      for (const t of terminals) t.group.visible = seen(eye, t.x, t.y, t.z, 25, TERMINALS) >= 0;
      for (const r of ropes) r.mesh.visible = r.at.distanceTo(eye) < ROPE;
    },
  };
}
