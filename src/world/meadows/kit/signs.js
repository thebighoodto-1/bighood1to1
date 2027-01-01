// Everything with words on it: one big painted sheet, so all signs on the mountain share a single material and texture.
import * as THREE from 'three';

const SIZE = 2048; let sheet = null;
function open() {
  const c = document.createElement('canvas'); c.width = c.height = SIZE; const g = c.getContext('2d'); g.fillStyle = '#8a8f93'; g.fillRect(0, 0, SIZE, SIZE);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; map.flipY = false;
  return { g, map, x: 0, y: 0, row: 0, known: new Map(), material: new THREE.MeshStandardMaterial({ map, roughness: 0.55 }) };
}
/** Paint a sign once and get its place on the sheet. paint(ctx, w, h) draws in a w x h pixel box. */
export function sign(key, w, h, paint) {
  sheet ||= open(); if (sheet.known.has(key)) return sheet.known.get(key);
  if (sheet.x + w > SIZE) { sheet.x = 0; sheet.y += sheet.row; sheet.row = 0; }
  if (sheet.y + h > SIZE) { console.warn('sign sheet is full:', key); return { u0: 0, v0: 0, u1: 0.01, v1: 0.01 }; }
  const { g, x, y } = sheet; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); paint(g, w, h); g.restore(); sheet.map.needsUpdate = true;
  const at = { u0: (x + 1) / SIZE, v0: (y + 1) / SIZE, u1: (x + w - 1) / SIZE, v1: (y + h - 1) / SIZE }; sheet.known.set(key, at); sheet.x += w; sheet.row = Math.max(sheet.row, h);
  return at;
}
export const signMaterial = () => (sheet ||= open()).material;
/** A flat board showing `at`, facing +z. */
export function board(at, w, h) {
  const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) ? at.u1 : at.u0, uv.getY(i) ? at.v0 : at.v1);
  return g;
}
const plain = (text, { ink = '#15191c', ground = '#f0efe8', font = 700, size = 0.72, edge = 0 } = {}) => (g, w, h) => {
  g.fillStyle = ground; g.fillRect(0, 0, w, h); if (edge) { g.strokeStyle = ink; g.lineWidth = edge; g.strokeRect(edge, edge, w - 2 * edge, h - 2 * edge); }
  g.fillStyle = ink; g.font = `${font} ${Math.round(h * size)}px "Helvetica Neue", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h * 0.54, w * 0.92);
};
export const words = (text, w, h, o = {}) => sign(text + w + JSON.stringify(o), w, h, plain(text, o));
export const number = n => words(String(n), 48, 56, { size: 0.66 });
/** The brown board at the bottom of each lift: name on top, tiles of rules below. */
export const liftBoard = name => sign('board ' + name, 384, 224, (g, w, h) => {
  g.fillStyle = '#4a2f22'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4efe4'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 34px Arial'; g.fillText(name.toUpperCase(), w / 2, 32, w - 24);
  const c = ['#f4f4f0', '#e9d21d', '#e9d21d', '#1f57b0', '#c62b2b', '#c62b2b']; c.forEach((k, i) => { const x = 14 + i * 60.5; g.fillStyle = k; g.fillRect(x, 66, 54, 92); g.fillStyle = i === 0 || i < 3 ? '#222' : '#fff'; for (let j = 0; j < 7; j++) g.fillRect(x + 6, 74 + j * 11, 42 - (j * 17) % 20, 4); g.beginPath(); g.arc(x + 27, 142, 9, 0, 7); g.fill(); });
  g.fillStyle = '#f4efe4'; for (let j = 0; j < 4; j++) g.fillRect(20, 172 + j * 11, w - 60 - (j * 53) % 90, 4);
});
/** Yellow instruction plates on towers and stations. */
export const notice = text => sign('notice ' + text, 128, 160, (g, w, h) => {
  g.fillStyle = '#e8c21a'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#14171a'; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12); g.beginPath(); g.arc(w / 2, 52, 26, 0, 7); g.stroke(); g.fillRect(w / 2 - 4, 34, 8, 24); g.fillRect(w / 2 - 4, 63, 8, 8);
  g.font = '700 17px Arial'; g.textAlign = 'center'; text.split('|').forEach((t, i) => g.fillText(t, w / 2, 102 + i * 19, w - 20));
});
