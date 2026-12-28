// Shared materials and shapes for the lift models.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { std, V, UP } from '../../../rider/materials.js';

export const steel = std(0xaab2b8, 0.38, 0.65), dark = std(0x23272c, 0.6, 0.3), rubber = std(0x101113, 0.85), pad = std(0x151515, 0.9), seat = std(0x17191c, 0.55),
  shell = std(0xb9bfc4, 0.45, 0.35), glass = std(0x29404f, 0.1, 0.6), yellow = std(0xd9a514, 0.6), concrete = std(0x8d8a84, 0.95), snow = std(0xe9eef6, 0.9),
  lamp = std(0xfff3d6, 0.5, 0, { emissive: 0xffe2a8, emissiveIntensity: 0.7 });

export const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
export const tube = (pts, r, n = 14, sides = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'catmullrom', 0.15), n, r, sides);
export const rod = (a, b, r, n = 6) => {
  const A = V(...a), d = V(...b).sub(A), len = d.length(), g = new THREE.CylinderGeometry(r, r, len, n);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  return g.translate(...A.addScaledVector(d, len / 2).toArray());
};
/** A short cylinder lying across the line (its axle along x). */
export const drum = (r, wide, x, y, z, n = 12) => new THREE.CylinderGeometry(r, r, wide, n).rotateZ(Math.PI / 2).translate(x, y, z);
export const merged = list => mergeGeometries(list.map(g => g.index ? g.toNonIndexed() : g));

function canvasTexture(w, h, paint) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
let planks = null;
export function woodMaterial() {
  if (planks) return planks;
  const map = canvasTexture(256, 256, g => {
    for (let i = 0; i < 16; i++) {
      g.fillStyle = `hsl(31, 46%, ${52 + ((i * 37) % 17) - 6}%)`; g.fillRect(i * 16, 0, 16, 256); g.fillStyle = '#6b4524'; g.fillRect(i * 16, 0, 1, 256);
      g.beginPath(); g.arc(i * 16 + 8, (i * 97) % 256, 2.5, 0, 7); g.fill();
    }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(2, 1);
  return (planks = new THREE.MeshStandardMaterial({ map, roughness: 0.85, side: THREE.DoubleSide }));
}
export const signTexture = text => canvasTexture(1024, 128, g => {
  g.fillStyle = '#b9bfc4'; g.fillRect(0, 0, 1024, 128); g.fillStyle = '#1d242b'; g.font = '700 82px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 560, 68); g.lineWidth = 7; g.strokeStyle = '#1d242b'; g.beginPath(); g.arc(128, 64, 40, 0, 7); g.moveTo(100, 82); g.lineTo(128, 42); g.lineTo(156, 82); g.stroke();
});
export const boardTexture = text => canvasTexture(384, 128, g => {
  g.fillStyle = '#e3b21b'; g.fillRect(0, 0, 384, 128); g.strokeStyle = '#14171a'; g.lineWidth = 8; g.strokeRect(6, 6, 372, 116);
  g.fillStyle = '#14171a'; g.font = '700 58px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 192, 66);
});
/** Tower number plates, 8 across and 5 down. */
export const numberAtlas = () => canvasTexture(512, 320, g => {
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 40px sans-serif';
  for (let i = 0; i < 40; i++) { const x = (i % 8) * 64, y = Math.floor(i / 8) * 64; g.fillStyle = '#e3b21b'; g.fillRect(x, y, 64, 64); g.fillStyle = '#14171a'; g.fillText(i + 1, x + 32, y + 34); }
});
