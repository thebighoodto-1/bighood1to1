// Baggy clothing: loose tubes of fabric, re-shaped every frame. The air pushes them downwind, flutters them and they wrinkle.
import * as THREE from 'three';
import { std, V } from './materials.js';

export const air = { wind: V(0, 0, 0), t: 0 };
const AROUND = 20, ALONG = 14;
const fabric = color => std(color, 0.92, 0, { side: THREE.DoubleSide });
export function garment(parent, color, profile, loose, phase, before = 0, after = 0) { // profile: radius at evenly spaced points from a to b
  const g = new THREE.BufferGeometry(), idx = [];
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((ALONG + 1) * (AROUND + 1) * 3), 3));
  for (let j = 0; j < ALONG; j++) for (let i = 0; i < AROUND; i++) { const k = j * (AROUND + 1) + i, n = k + AROUND + 1; idx.push(k, k + 1, n, k + 1, n + 1, n); }
  g.setIndex(idx);
  const m = new THREE.Mesh(g, fabric(color)); m.castShadow = true; m.frustumCulled = false; parent.add(m);
  m.userData.cloth = { profile, loose, phase, before, after }; return m;
}
export function drape(m, a, b) {
  const { profile, loose, phase, before, after } = m.userData.cloth, p = m.geometry.attributes.position;
  const dir = b.clone().sub(a).normalize(), from = a.clone().addScaledVector(dir, -before), span = b.clone().addScaledVector(dir, after).sub(from);
  const u = V(1, 0, 0).addScaledVector(dir, -dir.x); if (u.lengthSq() < 0.01) u.set(0, 0, 1).addScaledVector(dir, -dir.z); u.normalize(); const w = dir.clone().cross(u);
  const speed = air.wind.length(), blow = air.wind.clone().addScaledVector(dir, -air.wind.dot(dir)).normalize(), gust = Math.min(1, speed / 17);
  for (let j = 0; j <= ALONG; j++) {
    const t = j / ALONG, x = t * (profile.length - 1), k = Math.min(profile.length - 2, x | 0), r = profile[k] + (profile[k + 1] - profile[k]) * (x - k), free = loose(t);
    for (let i = 0; i <= AROUND; i++) {
      const th = i / AROUND * Math.PI * 2, out = u.clone().multiplyScalar(Math.cos(th)).addScaledVector(w, Math.sin(th)), lee = out.dot(blow);
      const fold = 0.0035 * Math.sin(th * 2 + t * 11 + phase) + 0.002 * Math.sin(th * 3 - t * 17 + phase * 2);                  // creases
      const flap = gust * free * (0.008 * Math.sin(air.t * (13 + speed * 0.9) - t * 8 + th * 2 + phase) + 0.003 * Math.sin(air.t * 37 + t * 11 - th * 3));
      const billow = gust * free * (lee > 0 ? 0.075 * lee : 0.02 * lee);                                                       // pressed flat in front, ballooning behind
      const q = from.clone().addScaledVector(span, t).addScaledVector(out, r + fold * (0.4 + free) + flap).addScaledVector(blow, billow * r / 0.14);
      p.setXYZ(j * (AROUND + 1) + i, q.x, q.y, q.z);
    }
  }
  p.needsUpdate = true; m.geometry.computeVertexNormals();
}
