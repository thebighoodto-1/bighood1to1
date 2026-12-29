// The skier's hard gear: skis, bindings and poles. The body is the model in character.js.
import * as THREE from 'three';
import { std, UP } from './materials.js';
import { createCharacter, SIZE } from './character.js';

export function createRiderModel(scene) {
const rider = new THREE.Group(); scene.add(rider);
const put = (parent, geo, material, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
const side2 = f => [f(), f()];
const black = std(0x121317, 0.55), shell = std(0x0d0e11, 0.24, 0.3), steel = std(0xc9d2da, 0.28, 0.85), trim = std(0xff1f9c, 0.4, 0.2), plastic = std(0x1d2026, 0.42);

// skis: the physics pose bends these boxes, so only the graphic and hardware live here
const skiGeo = () => new THREE.BoxGeometry(0.23, 0.082, 2.1, 12, 4, 194); // long, very wide and thick; rounded off in the pose
// Original arcade-style topsheet: black, with pink and violet lanes, bumpers and checkers.
const art = document.createElement('canvas'); art.width = 128; art.height = 1024; {
  const g = art.getContext('2d'); let s = 11; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
  const PINK = '#ff1f9c', VIOLET = '#8a2be2', PALE = '#f4eefb';
  const poly = (colour, ...p) => { g.fillStyle = colour; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill(); };
  g.fillStyle = '#0c0a10'; g.fillRect(0, 0, 128, 1024);
  for (const [x, w, c] of [[-10, 26, VIOLET], [22, 9, PINK], [97, 9, PINK], [112, 26, VIOLET]]) poly(c, [64, 300], [x, 900], [x + w, 900]); // lanes running to a point
  g.strokeStyle = PALE; g.lineWidth = 1.5; for (const x of [6, 40, 88, 122]) { g.beginPath(); g.moveTo(64, 300); g.lineTo(x, 900); g.stroke(); }
  for (const [x, y, r] of [[34, 560, 24], [96, 636, 18], [64, 448, 13], [30, 770, 14]]) { // bumpers
    [PINK, '#0c0a10', PALE, VIOLET, PINK].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r * (1 - i * 0.19), 0, 7); g.fill(); });
  }
  for (const [x0, y0, cols, rows] of [[70, 752, 6, 5], [8, 852, 7, 3], [84, 372, 4, 3]]) for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { g.fillStyle = (i + j) % 2 ? PALE : '#0c0a10'; g.fillRect(x0 + i * 7, y0 + j * 7, 7, 7); }
  for (let i = 0; i < 26; i++) { const x = rnd() * 128, y = 90 + rnd() * 250, r = 4 + rnd() * 17; poly([PINK, VIOLET, PALE][i % 3], [x, y - r], [x + r * 0.35, y - r * 0.2], [x + r, y], [x + r * 0.2, y + r * 0.4], [x, y + r], [x - r * 0.4, y + r * 0.2], [x - r, y], [x - r * 0.3, y - r * 0.3]); }
  for (let i = 0; i < 380; i++) { g.fillStyle = [PINK, VIOLET, PALE][i % 3]; g.beginPath(); g.arc(rnd() * 128, 100 + rnd() * 800, 0.6 + rnd() * 2, 0, 7); g.fill(); }
  g.fillStyle = '#0c0a10'; g.fillRect(0, 0, 128, 70); g.fillRect(0, 910, 128, 114); g.fillRect(34, 96, 60, 300);
  g.fillStyle = PALE; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 30px sans-serif'; g.fillText('BH', 64, 40); g.font = '900 22px sans-serif'; g.fillText('PLAYFUL 200', 64, 958);
  g.save(); g.translate(64, 246); g.rotate(Math.PI / 2); g.font = '900 46px sans-serif'; g.fillText('BIG HOOD', 0, 2); g.restore();
}
const artTex = new THREE.CanvasTexture(art); artTex.colorSpace = THREE.SRGBColorSpace; artTex.anisotropy = 8;
const topsheet = std(0xffffff, 0.3, 0.1, { map: artTex }), pbase = std(0x140a1c, 0.35), side = std(0x141018, 0.4), base = skiGeo().attributes.position.array;
const skis = side2(() => {
  const ski = put(rider, skiGeo(), [side, side, topsheet, pbase, side, side]);
  const box = (w, h, d, y, z, m) => put(ski, new THREE.BoxGeometry(w, h, d), m, 0, y + 0.024, z);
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
const skin = createCharacter(rider);
const dress = J => { // the poles follow the hands of the resized figure
  skin(J);
  const feet = J.foot[0].clone().add(J.foot[1]).multiplyScalar((1 - SIZE) / 2);
  for (const p of poles) { p.position.multiplyScalar(SIZE).add(feet); p.scale.y *= SIZE; }
};
return { rider, skis, base, poles, stretch, dress, ready: skin.ready };
}
