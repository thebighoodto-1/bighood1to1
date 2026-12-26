import * as THREE from 'three';
import { height, FEATURES, JUMPS } from './course.js';

export function buildParkView(scene) {
const ground = new THREE.PlaneGeometry(120, 500, 480, 2000); ground.rotateX(-Math.PI / 2); ground.translate(0, 0, -210);
const gp = ground.attributes.position, col = [];
for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), z = gp.getZ(i); gp.setY(i, height(x, z)); const kick = JUMPS.some(j => -z > j.d - j.run && -z <= j.d && Math.abs(x) < 4.5); const c = kick ? 0.84 : (Math.floor(-z / 10) % 2 ? 0.93 : 0.9); const g = Math.tan(22 * Math.PI / 180), dx = (height(x + 0.3, z) - height(x - 0.3, z)) / 0.6, dz = (height(x, z + 0.3) - height(x, z - 0.3)) / 0.6 - g;
  const lit = Math.max(0.68, Math.min(1.08, 1 + dx * 0.45 - dz * 0.7)), blue = (1 - Math.min(1, lit)) * 0.35; // baked shade so the shapes read
  col.push(c * lit * (0.97 - blue), c * lit * (0.99 - blue * 0.5), c * Math.min(1, lit + blue * 0.4)); }
ground.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); ground.computeVertexNormals();
const snow = new THREE.Mesh(ground, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })); snow.receiveShadow = true; scene.add(snow);
const poleMat = new THREE.MeshStandardMaterial({ color: 0xd8432f });
for (let z = -10; z > -450; z -= 12) for (const x of [-12, 12]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2), poleMat); m.position.set(x, height(x, z) + 1, z); m.castShadow = true; scene.add(m); }

// park features, pitched with the hill
const SLOPE = 22 * Math.PI / 180;
const prop = (geo, color, x, d, lift, metal = 0.2) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: metal })); m.position.set(x, height(60, -d) + lift, -d); m.rotation.x = -SLOPE; m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
for (const f of FEATURES) {
  const mid = f.d + f.len / 2, L = f.len / Math.cos(SLOPE);
  if (f.type === 'tube') { prop(new THREE.CylinderGeometry(0.45, 0.45, L, 24).rotateX(Math.PI / 2), 0x14161a, f.x, mid, f.top - 0.46, 0.4); }
  else if (f.type === 'rail') {
    prop(new THREE.BoxGeometry(0.34, 0.07, L), 0x4a2f27, f.x, mid, f.top - 0.04, 0.7);
    for (const s2 of [-1, 1]) prop(new THREE.BoxGeometry(0.03, 0.09, L), 0xf2f5f8, f.x + s2 * 0.17, mid, f.top - 0.09);
  } else {
    prop(new THREE.BoxGeometry(f.half * 2, f.top, L), 0x1f4fa8, f.x, mid, f.top / 2 - 0.02);
    prop(new THREE.BoxGeometry(f.half * 2 - 0.08, 0.02, L), 0x2b2f36, f.x, mid, f.top - 0.008, 0.5);
  }
  if (f.type !== 'box') for (let d = f.d + 1; d <= f.d + f.len - 1; d += 6) prop(new THREE.BoxGeometry(0.12, f.top, 0.12), 0x2c4a86, f.x, d, f.top / 2 - 0.1);
}
for (const j of JUMPS) for (const x of [-4.2, 4.2]) { // yellow flags on the lip, as in the park
  const y = height(x, -j.d);
  if (x < 0) { const lip = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.03, 0.18), new THREE.MeshStandardMaterial({ color: 0x2b6fd6 })); lip.position.set(0, height(0, -j.d + 0.3) + 0.04, -j.d + 0.3); lip.rotation.x = -Math.atan(Math.tan(SLOPE) - 2 * j.h / j.run); scene.add(lip); } // painted lip line
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6), new THREE.MeshStandardMaterial({ color: 0x8fb4d8 })); pole.position.set(x, y + 0.8, -j.d); scene.add(pole);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.35, 0.02), new THREE.MeshStandardMaterial({ color: 0xffd21f })); flag.position.set(x + 0.28, y + 1.42, -j.d); scene.add(flag);
}
  return { update() {} };
}
