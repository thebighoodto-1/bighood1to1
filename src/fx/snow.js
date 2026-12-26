// Powder spray from scraping skis and landings, and the two grooves left in the snow.
import * as THREE from 'three';
import { len } from '../core/math.js';
import { world } from '../world/current.js';

export function createSnowFx(scene, rider) {
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const N_P = 1500, pPos = new Float32Array(N_P * 3).fill(-9999), pVel = Array.from({ length: N_P }, () => [0, 0, 0, 0]); let next = 0, emit = 0;
const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
const dot2 = document.createElement('canvas'); dot2.width = dot2.height = 64; { const g = dot2.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,0.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
const spray = new THREE.Points(pGeo, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dot2), size: 0.24, transparent: true, opacity: 0.5, depthWrite: false })); spray.frustumCulled = false; scene.add(spray);
const puff = (x, y, z, vx, vy, vz, life) => { pPos.set([x, y, z], next * 3); pVel[next] = [vx, vy, vz, life]; next = (next + 1) % N_P; };
// tracks: two grooves left in the snow
const N_T = 2400, tPos = new Float32Array(N_T * 6), tGeo = new THREE.BufferGeometry(); tGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3));
const tracks = new THREE.LineSegments(tGeo, new THREE.LineBasicMaterial({ color: 0x8fa6c4, transparent: true, opacity: 0.75 })); tracks.frustumCulled = false; scene.add(tracks);
let seg = 0, prev = [null, null];
function update(dt, s, impact) {
  const speed = len(s.v), r = () => Math.random() - 0.5;
  [-1, 1].forEach((side, i) => {
    const q = rider.quaternion, at = z => { const p = V(side * 0.19, 0, z).applyQuaternion(q).add(rider.position); p.y = world.height(p.x, p.z) + 0.04; return p; };
    if (!s.grounded || s.rail || s.crashed) { prev[i] = null; return; }
    const mid = at(0); if (prev[i] && prev[i].distanceToSquared(mid) > 0.09) { tPos.set([...prev[i].toArray(), ...mid.toArray()], seg * 6); seg = (seg + 1) % N_T; tGeo.attributes.position.needsUpdate = true; prev[i] = mid; }
    prev[i] ||= mid;
    emit += dt * Math.min(350, s.skid * 90 + Math.max(0, speed - 6) * 3);
    for (; emit >= 1; emit--) { const p = at(Math.random() * 0.9); puff(p.x + r() * 0.3, p.y, p.z + r() * 0.3, s.v[0] * 0.35 + r() * 3, 0.6 + Math.random() * Math.min(3.5, s.skid * 1.4), s.v[2] * 0.35 + r() * 3, 0.4 + Math.random() * 0.6); }
  });
  if (impact) for (let k = 0; k < Math.min(450, impact * 55); k++) puff(s.p[0] + r() * 1.4, world.height(s.p[0], s.p[2]) + 0.1, s.p[2] + r() * 1.8, s.v[0] * 0.4 + r() * 7, Math.random() * 4.5, s.v[2] * 0.4 + r() * 7, 0.5 + Math.random() * 0.8);
  for (let k = 0; k < N_P; k++) {
    const v = pVel[k]; if (v[3] <= 0) continue; v[3] -= dt; const drag = Math.exp(-2.2 * dt); v[0] *= drag; v[2] *= drag; v[1] = v[1] * drag - 4 * dt;
    pPos[k * 3] += v[0] * dt; pPos[k * 3 + 1] = v[3] <= 0 ? -9999 : pPos[k * 3 + 1] + v[1] * dt; pPos[k * 3 + 2] += v[2] * dt;
  }
  pGeo.attributes.position.needsUpdate = true;
}
return { update, reset() { prev = [null, null]; } };
}
