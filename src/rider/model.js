// The skier's hard gear: skis, bindings and poles. The body is the model in character.js.
import * as THREE from 'three';
import { std, UP } from './materials.js';
import { createCharacter } from './character.js';

export function createRiderModel(scene) {
const rider = new THREE.Group(); scene.add(rider);
const put = (parent, geo, material, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
const side2 = f => [f(), f()];
const black = std(0x121317, 0.55), shell = std(0x0d0e11, 0.24, 0.3), steel = std(0xc9d2da, 0.28, 0.85), trim = std(0x6b2bd9, 0.4, 0.2), plastic = std(0x1d2026, 0.42);

// skis: the physics pose bends these boxes, so only the graphic and hardware live here
const skiGeo = () => new THREE.BoxGeometry(0.17, 0.034, 1.85, 4, 1, 64);
const art = document.createElement('canvas'); art.width = 128; art.height = 1024; {
  const g = art.getContext('2d'), fade = g.createLinearGradient(0, 0, 0, 1024); fade.addColorStop(0, '#3a0a8c'); fade.addColorStop(0.45, '#6d23e0'); fade.addColorStop(1, '#2a0766'); g.fillStyle = fade; g.fillRect(0, 0, 128, 1024);
  let s = 3; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '190,120,255' : '30,0,90'},${0.1 + rnd() * 0.3})`; g.fillRect(rnd() * 128, rnd() * 1024, 2 + rnd() * 7, 2 + rnd() * 7); }
  g.save(); g.translate(64, 260); g.rotate(Math.PI / 2); g.fillStyle = '#f2f0f7'; g.fillRect(-170, -38, 340, 76); g.fillStyle = '#17101f'; g.font = '900 56px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BIG HOOD', 0, 3); g.restore();
  g.fillStyle = '#f2f0f7'; g.fillRect(0, 940, 128, 10); g.fillRect(0, 962, 128, 4);
}
const artTex = new THREE.CanvasTexture(art); artTex.colorSpace = THREE.SRGBColorSpace; artTex.anisotropy = 8;
const topsheet = std(0xffffff, 0.3, 0.1, { map: artTex }), pbase = std(0x2a1450, 0.35), base = skiGeo().attributes.position.array;
const skis = side2(() => {
  const ski = put(rider, skiGeo(), [steel, steel, topsheet, pbase, topsheet, topsheet]);
  const box = (w, h, d, y, z, m) => put(ski, new THREE.BoxGeometry(w, h, d), m, 0, y, z);
  box(0.09, 0.016, 0.5, 0.027, 0.03, black); box(0.11, 0.045, 0.09, 0.055, -0.17, plastic); box(0.15, 0.02, 0.04, 0.078, -0.145, trim);
  box(0.11, 0.065, 0.1, 0.066, 0.2, plastic); box(0.065, 0.026, 0.11, 0.108, 0.25, trim).rotation.x = -0.4;
  for (const x of [-0.092, 0.092]) box(0.012, 0.012, 0.19, 0.024, 0.19, steel);
  return ski;
});

const poles = side2(() => { // shaft length is scaled by the pose, so grip and basket counter that
  const m = put(rider, new THREE.CylinderGeometry(0.009, 0.007, 1, 10), black);
  put(m, new THREE.CylinderGeometry(0.02, 0.017, 0.15, 12), plastic, 0, -0.46, 0);
  put(m, new THREE.CylinderGeometry(0.052, 0.038, 0.016, 14), black, 0, 0.43, 0);
  put(m, new THREE.CylinderGeometry(0.0025, 0.0025, 0.05, 6), steel, 0, 0.515, 0);
  return m;
});

const stretch = (m, a, b) => { const d = b.clone().sub(a); m.position.copy(a).addScaledVector(d, 0.5); m.scale.y = d.length(); m.quaternion.setFromUnitVectors(UP, d.normalize()); };
return { rider, skis, base, poles, stretch, dress: createCharacter(rider) };
}
