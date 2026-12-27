// The lift as you see it: galvanised towers with sheave trains, the two terminals, the haul rope, six-pack chairs and their riders.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { std, V, UP } from '../../../rider/materials.js';
import { HANG } from './line.js';

const steel = std(0xaab2b8, 0.38, 0.65), dark = std(0x23272c, 0.6, 0.3), pad = std(0x151515, 0.9), seat = std(0x17191c, 0.55),
  shell = std(0xb9bfc4, 0.45, 0.35), roof = std(0x2a2422, 0.35, 0.55), glass = std(0x29404f, 0.1, 0.6), yellow = std(0xd9a514, 0.6);

const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const tube = (pts, r, n = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'catmullrom', 0.15), n, r, 7);
const rod = (a, b, r, n = 8) => {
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
    tube([[-W, bottom + 0.1, -0.2], [-W - 0.05, -2.75, -0.18], [-W + 0.28, top, -0.08], [0, top, -0.05], [W - 0.28, top, -0.08], [W + 0.05, -2.75, -0.18], [W, bottom + 0.1, -0.2]], 0.048, 56),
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
    new THREE.CapsuleGeometry(0.17, 0.3, 3, 8).scale(1.15, 1, 0.9).translate(0, 0.33, -0.02),
    ...[-1, 1].flatMap(s => [rod([s * 0.2, 0.52, -0.02], [s * 0.23, 0.25, 0.08], 0.065), rod([s * 0.23, 0.25, 0.08], [s * 0.1, 0.18, 0.28], 0.055)]),
  ]);
  const rest = merged([
    new THREE.SphereGeometry(0.135, 10, 8).translate(0, 0.74, 0),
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
  for (const s of [-x, x]) for (let i = -3.5; i <= 3.5; i++) wheels.push(new THREE.CylinderGeometry(0.17, 0.17, 0.1, 12).rotateZ(Math.PI / 2).translate(s, -0.22, i * 0.4));
  return { frame: merged(parts), wheels: merged(wheels), lamps: merged([-1.3, 1.3].map(p => box(0.35, 0.2, 0.22, p, 0.72, 0))) };
}

/** A terminal, built along +z (towards the line) from its wheel at z = 0, with y = 0 at the cable. */
function terminal(name, GAUGE, roofColor) {
  const g = new THREE.Group(), add = (geo, m) => { const mesh = new THREE.Mesh(geo, m); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); return mesh; };
  const L = 21, Z = 6.5, R = 4.7;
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

export function buildLiftView(scene, line) {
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
  line.towers.forEach((t, i) => {
    const c = line.centre(t.u), g = line.ground(t.u), h = t.y - 0.8 - g;
    yawTo(c.fx, c.fz);
    heads.forEach(m => m.setMatrixAt(i, M.compose(P.set(c.x, t.y, c.z), Q, ONE)));
    poles.setMatrixAt(i, M.compose(P.set(c.x, g + h / 2 - 0.5, c.z), Q, S.set(1, h + 1, 1)));
    pads.setMatrixAt(i, M.compose(P.set(c.x, g + 0.9, c.z), Q, ONE));
    ladders.setMatrixAt(i, M.compose(P.set(c.x - c.fx * 0.5, g + 2 + (h - 2) / 2, c.z - c.fz * 0.5), Q, S.set(1, h - 2, 1)));
    tags.setMatrixAt(i, M.compose(P.set(c.x - c.fx * 0.46, g + 3.2, c.z - c.fz * 0.46), Q, ONE));
  });

  for (const u of [0, line.length]) {
    const c = line.centre(u), dir = u ? -1 : 1, t = terminal(line.spec.sign, line.spec.gauge, line.spec.roof), y = line.cableY(u);
    t.position.set(c.x, y, c.z); t.rotation.y = Math.atan2(c.fx * dir, c.fz * dir); root.add(t);
    for (const z of [3.5, 11.5]) { // the two big legs, standing on the snow
      const x = c.x + c.fx * dir * z, zz = c.z + c.fz * dir * z, g = line.ground(u + dir * z) - 1, leg = new THREE.Mesh(new THREE.BoxGeometry(0.85, y + 0.4 - g, 1.3), steel);
      leg.position.set(x, (y + 0.4 + g) / 2, zz); leg.rotation.y = t.rotation.y; leg.castShadow = true; root.add(leg);
    }
    const hx = c.x - c.fz * 8 + c.fx * dir * 9, hz = c.z + c.fx * 8 + c.fz * dir * 9, hy = line.ground(u + dir * 9);
    const hut = new THREE.Group(); hut.position.set(hx, hy, hz); hut.rotation.y = t.rotation.y; root.add(hut);
    for (const [geo, m, py] of [[box(2.6, 2.4, 3.2), new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.85 }), 1.1], [box(3, 0.2, 3.6), roof, 2.4], [box(2.64, 0.8, 2), glass, 1.55]]) {
      const mesh = new THREE.Mesh(geo, m); mesh.position.y = py; mesh.castShadow = true; hut.add(mesh);
    }
  }

  // the haul rope, all the way round
  const rope = [];
  for (let d = 0; d < line.total; d += d % 1 === 0 && (line.place(d).u < 6 || line.place(d).u > line.length - 6) ? 1 : 3) { const p = line.place(d); rope.push(V(p.x, p.y, p.z)); }
  const path = new THREE.CurvePath();
  rope.forEach((p, i) => path.add(new THREE.LineCurve3(p, rope[(i + 1) % rope.length])));
  shadowed(new THREE.Mesh(new THREE.TubeGeometry(path, rope.length, 0.04, 5), dark));

  const seats = line.spec.seats, parts = chairParts(seats), person = riderParts(), N = line.count, x0 = -(seats - 1) * 0.265;
  const frames = instanced(parts.frame, steel, N), cushions = instanced(parts.cushion, seat, N);
  const jackets = instanced(person.jacket, std(0xffffff, 0.8), N * seats), bodies = instanced(person.rest, std(0x22252b, 0.7), N * seats);
  const colors = [0xb3121f, 0x1d5fa8, 0x151515, 0x2f6b3c, 0xd46a12, 0x5a2a82, 0x8d949b, 0x0f8a8a].map(c => new THREE.Color(c));
  for (let i = 0; i < N * seats; i++) jackets.setColorAt(i, colors[(i * 7 + (i >> 3)) % colors.length]);
  const local = V(0, 0, 0);
  return {
    /** Move every chair. `mine` = { k, seat } leaves the player's seat empty of a stand-in. */
    update(chairs, mine) {
      for (let k = 0; k < N; k++) {
        const c = chairs[k];
        Q.copy(c.q);
        M.compose(P.set(c.x, c.y, c.z), Q, ONE); frames.setMatrixAt(k, M); cushions.setMatrixAt(k, M);
        const loaded = c.up && c.u > line.load && c.u < line.unload, full = [6, 4, 6, 5, 2, 6, 3, 6][((k * 5 + c.trip * 3) % 8 + 8) % 8];
        for (let j = 0; j < seats; j++) {
          const sits = loaded && (mine?.k === k ? j !== mine.seat : j < Math.ceil(full * seats / 6));
          if (sits) { local.set(x0 + j * 0.53, -HANG + 0.13, -0.02).applyQuaternion(Q).add(P.set(c.x, c.y, c.z)); M.compose(local, Q, ONE); }
          jackets.setMatrixAt(k * seats + j, sits ? M : NONE); bodies.setMatrixAt(k * seats + j, sits ? M : NONE);
        }
      }
      for (const m of [frames, cushions, jackets, bodies]) m.instanceMatrix.needsUpdate = true;
    },
  };
}
