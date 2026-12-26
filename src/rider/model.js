// Meshes for the skier: skis, bindings, boots, clothes, helmet and poles.
import * as THREE from 'three';
import { mat, std, V, UP } from './materials.js';
import { garment, drape } from './cloth.js';

export function createRiderModel(scene) {
const rider = new THREE.Group(); scene.add(rider);
const mesh = (g, c) => { const m = new THREE.Mesh(g, mat(c)); m.castShadow = true; rider.add(m); return m; };
const PANTS = 0x23303d, JACKET = 0xe06a1f, SLEEVE = 0xffc42e, BLACK = 0x171a1f;
const skiGeo = () => new THREE.BoxGeometry(0.17, 0.042, 1.85, 2, 1, 48);
const skis = [-1, 1].map(() => mesh(skiGeo(), 0x19c3b1)), base = skiGeo().attributes.position.array;
const art = document.createElement('canvas'); art.width = 64; art.height = 1024; { // topsheet graphic
  const g = art.getContext('2d'), fade = g.createLinearGradient(0, 0, 0, 1024); fade.addColorStop(0, '#0d6f78'); fade.addColorStop(0.5, '#19c3b1'); fade.addColorStop(1, '#0b3f52'); g.fillStyle = fade; g.fillRect(0, 0, 64, 1024);
  g.fillStyle = '#f4f7f8'; for (const y of [90, 130, 170]) { g.beginPath(); g.moveTo(0, y + 40); g.lineTo(32, y); g.lineTo(64, y + 40); g.lineTo(64, y + 58); g.lineTo(32, y + 18); g.lineTo(0, y + 58); g.fill(); }
  g.fillStyle = '#ff3d7f'; g.fillRect(0, 880, 64, 18); g.fillRect(0, 912, 64, 8);
  g.save(); g.translate(32, 300); g.rotate(Math.PI / 2); g.fillStyle = '#f4f7f8'; g.font = 'bold 44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BIG HOOD', 0, 0); g.restore();
}
const artTex = new THREE.CanvasTexture(art); artTex.colorSpace = THREE.SRGBColorSpace; artTex.anisotropy = 8;
const steel = std(0xc9d2da, 0.3, 0.85), topsheet = std(0xffffff, 0.35, 0.1, { map: artTex }), pbase = std(0x111418, 0.4);
skis.forEach(ski => {
  ski.material = [steel, steel, topsheet, pbase, steel, steel];
  const add = (w, h, d, y, z, c, m = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std(c, 0.45, m)); o.position.set(0, y, z); o.castShadow = true; ski.add(o); return o; };
  add(0.11, 0.022, 0.46, 0.033, 0.03, 0x171a1f);                                   // binding rail
  add(0.1, 0.05, 0.1, 0.066, -0.16, 0x22262c); add(0.14, 0.022, 0.045, 0.088, -0.13, 0xff3d7f);   // toe piece and wings
  add(0.11, 0.075, 0.11, 0.08, 0.21, 0x22262c); add(0.07, 0.03, 0.1, 0.125, 0.25, 0xff3d7f).rotation.x = -0.35; // heel and lever
  for (const x of [-0.092, 0.092]) add(0.014, 0.014, 0.17, 0.03, 0.2, 0xaab4bd, 0.8); // brake arms
});
const bone = (r0, r1, c) => mesh(new THREE.CylinderGeometry(r1, r0, 1, 12), c), ball = (r, c) => mesh(new THREE.SphereGeometry(r, 16, 12), c);
const side2 = f => [f(), f()];
// Baggy clothing: loose tubes of fabric, re-shaped every frame. The air pushes them downwind, flutters them and they wrinkle.
const mid = t => Math.sin(Math.PI * t) * 0.8 + 0.2;
const shin = side2(() => garment(rider, PANTS, [0.135, 0.148, 0.128, 0.12, 0.122], t => 1 - t * 0.55, 1.3, -0.07, 0.02));
const thigh = side2(() => garment(rider, PANTS, [0.12, 0.132, 0.14, 0.135, 0.115], mid, 4.1, 0.02, 0.01));
const knees = side2(() => ball(0.116, PANTS));
const upper = side2(() => garment(rider, SLEEVE, [0.098, 0.112, 0.114, 0.104, 0.098], mid, 2.2, 0.02, 0.02));
const foreArm = side2(() => garment(rider, SLEEVE, [0.098, 0.11, 0.106, 0.086, 0.058], mid, 5.3, 0.02));
const elbows = side2(() => ball(0.092, SLEEVE)), shoulders = side2(() => ball(0.122, SLEEVE));
const gloves = side2(() => { const g = ball(0.072, BLACK); g.scale.set(1, 0.85, 1.15); const cuff = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mat(0x2b2f36)); cuff.position.y = 0.05; g.add(cuff); return g; });
const poles = side2(() => { const m = bone(0.01, 0.01, 0xb9c2cc); // grip and basket ride along with the shaft
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.022, 0.16, 8), mat(BLACK)), basket = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.012, 12), mat(0xff3d7f));
  grip.position.y = -0.46; basket.position.y = 0.42; grip.scale.y = basket.scale.y = 1 / 0.95; m.add(grip, basket); return m; });
const torso = garment(rider, JACKET, [0.205, 0.222, 0.2, 0.232, 0.25, 0.225, 0.14, 0.085], t => Math.max(0.08, 1 - t * 1.25), 0.4, 0.14, 0.14);
const pelvis = ball(0.165, PANTS), chestBall = ball(0.17, JACKET);
const hood = ball(0.115, 0xb24f17);
const boots = side2(() => {
  const g = new THREE.Group(); rider.add(g);
  const part = (w, h, d, y, z, c, r = 0.35) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std(c, r)); o.position.set(0, y, z); o.castShadow = true; g.add(o); return o; };
  part(0.125, 0.035, 0.33, -0.07, -0.01, 0x0c0e11); part(0.118, 0.085, 0.29, -0.015, -0.015, 0x20242a); part(0.122, 0.13, 0.15, 0.075, 0.045, 0x2b3038).rotation.x = -0.18;
  part(0.132, 0.018, 0.035, 0.04, -0.06, 0xc9d2da, 0.25); part(0.132, 0.018, 0.035, 0.085, 0.04, 0xc9d2da, 0.25); part(0.132, 0.03, 0.16, 0.135, 0.055, 0xff3d7f);
  return g;
});
const headM = new THREE.Group(); rider.add(headM); {
  const part = (geo, c, r = 0.6, m = 0) => { const o = new THREE.Mesh(geo, std(c, r, m)); o.castShadow = true; headM.add(o); return o; };
  part(new THREE.SphereGeometry(0.118, 18, 14), 0xd9a27c).position.y = -0.012;                                   // face
  part(new THREE.SphereGeometry(0.152, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), 0x1b1e24, 0.22, 0.25).position.set(0, 0.012, 0.006); // shell
  for (const x of [-1, 1]) { const ear = part(new THREE.SphereGeometry(0.066, 14, 10), 0x2b2f36, 0.8); ear.position.set(x * 0.118, -0.04, 0.015); ear.scale.set(0.55, 1.05, 0.9);
    const strap = part(new THREE.BoxGeometry(0.012, 0.105, 0.018), 0x111418); strap.position.set(x * 0.088, -0.108, -0.035); strap.rotation.z = x * 0.75; }
  for (const x of [-0.045, 0, 0.045]) part(new THREE.BoxGeometry(0.016, 0.008, 0.08), 0x050607).position.set(x, 0.164, 0.01); // vents
  part(new THREE.TorusGeometry(0.15, 0.016, 8, 32), 0xff3d7f, 0.8).rotation.x = Math.PI / 2;                       // goggle strap
  const lens = part(new THREE.CylinderGeometry(0.152, 0.146, 0.082, 24, 1, true, Math.PI - 0.95, 1.9), 0x49c6ff, 0.08, 0.75); lens.material.side = THREE.DoubleSide; lens.position.y = 0.002;
  part(new THREE.SphereGeometry(0.075, 14, 10), 0x2b2f36, 0.95).position.set(0, -0.092, -0.062);                    // neck gaiter over the chin
}
const stretch = (m, a, b) => {
  if (m.userData.cloth) return drape(m, a, b);
  const d = b.clone().sub(a); m.position.copy(a).addScaledVector(d, 0.5); m.scale.y = d.length(); m.quaternion.setFromUnitVectors(UP, d.normalize()); };
return { rider, skis, base, shin, thigh, knees, upper, foreArm, elbows, shoulders, gloves, poles, torso, pelvis, chestBall, hood, boots, headM, stretch };
}
