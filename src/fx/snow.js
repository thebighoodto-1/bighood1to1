// Powder thrown by the skis and by landings: fine crystals plus soft clouds that hang and drift.
import * as THREE from 'three';
import { len } from '../core/math.js';
import { world } from '../world/current.js';

function flake() { // a clumpy soft sprite, so puffs do not look like round dots
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  for (let i = 0; i < 90; i++) {
    const a = Math.random() * 6.283, d = Math.random() ** 0.7 * 44, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, r = 5 + Math.random() * 15;
    const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,0.22)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 70; i++) { g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(20 + Math.random() * 88, 20 + Math.random() * 88, 1.6, 1.6); }
  return new THREE.CanvasTexture(c);
}

export function createSnowFx(scene, rider, { tracks: drawTracks = true } = {}) {
  const N = 6000, pos = new Float32Array(N * 3), size = new Float32Array(N), alpha = new Float32Array(N);
  const live = Array.from({ length: N }, () => ({ vx: 0, vy: 0, vz: 0, age: 1, life: 0, s0: 0, s1: 0, a: 0, fall: 0 })); let next = 0, emit = 0;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1)); geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { map: { value: flake() }, height: { value: 800 }, lit: { value: new THREE.Vector3(1, 1, 1) } },
    vertexShader: `#include <common>
      #include <logdepthbuf_pars_vertex>
      attribute float aSize, aAlpha; uniform float height; varying float vAlpha;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = min(aSize * height * projectionMatrix[1][1] * 0.5 / -mv.z, 220.0); vAlpha = aAlpha * smoothstep(0.4, 2.0, -mv.z);
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `#include <logdepthbuf_pars_fragment>
      uniform sampler2D map; uniform vec3 lit; varying float vAlpha;
      void main() {
        #include <logdepthbuf_fragment>
        float a = texture2D(map, gl_PointCoord).a * vAlpha; if (a < 0.01) discard;
        gl_FragColor = vec4(mix(vec3(0.78, 0.84, 0.95), vec3(1.0), 1.0 - gl_PointCoord.y) * lit, a);
        #include <colorspace_fragment>
      }`,
  });
  const spray = new THREE.Points(geo, material); spray.frustumCulled = false; scene.add(spray);
  const view = new THREE.Vector2();
  spray.onBeforeRender = renderer => { material.uniforms.height.value = renderer.getDrawingBufferSize(view).y; };

  const add = (x, y, z, vx, vy, vz, life, s0, s1, a, fall) => { pos.set([x, y, z], next * 3); Object.assign(live[next], { vx, vy, vz, life, age: 0, s0, s1, a, fall }); next = (next + 1) % N; };
  const r = () => Math.random() - 0.5;
  /** One handful: mostly small grains that fall fast, now and then a big slow cloud. */
  const puff = (x, y, z, vx, vy, vz) => Math.random() < 0.22
    ? add(x, y, z, vx * 0.55, vy * 0.45, vz * 0.55, 0.9 + Math.random(), 0.25, 1.1 + Math.random() * 0.9, 0.42, 0.8)
    : add(x, y, z, vx + r() * 1.5, vy + Math.random(), vz + r() * 1.5, 0.35 + Math.random() * 0.55, 0.05 + Math.random() * 0.09, 0.04, 0.95, 7);

  // Grooves as thin lines, for worlds without deformable snow (the park).
  const N_T = 2400, tPos = new Float32Array(N_T * 6), tGeo = new THREE.BufferGeometry(); tGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3));
  const tracks = new THREE.LineSegments(tGeo, new THREE.LineBasicMaterial({ color: 0x8fa6c4, transparent: true, opacity: 0.75 })); tracks.frustumCulled = false; tracks.visible = drawTracks; scene.add(tracks);
  let seg = 0, prev = [null, null];

  function update(dt, s, impact) {
    const speed = len(s.v);
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(rider.quaternion), right = new THREE.Vector3(1, 0, 0).applyQuaternion(rider.quaternion);
    const slip = right.x * s.v[0] + right.z * s.v[2], out = Math.sign(slip) || 1; // the skis throw snow the way they are sliding
    [-1, 1].forEach((side, i) => {
      const at = z => { const p = new THREE.Vector3(side * 0.19, 0, z).applyQuaternion(rider.quaternion).add(rider.position); p.y = world.height(p.x, p.z) + 0.04; return p; };
      if (!s.grounded || s.rail || s.crashed) { prev[i] = null; return; }
      const mid = at(0); if (prev[i] && prev[i].distanceToSquared(mid) > 0.09) { tPos.set([...prev[i].toArray(), ...mid.toArray()], seg * 6); seg = (seg + 1) % N_T; tGeo.attributes.position.needsUpdate = true; prev[i] = mid; }
      prev[i] ||= mid;
      if (speed < 1.5) return;
      emit += dt * (s.run?.groomed ? 0.2 : 1) * Math.min(900, s.skid * 260 + Math.max(0, speed - 4) * 14); // packed snow barely throws any
      for (; emit >= 1; emit--) {
        const p = at(-0.2 + Math.random() * 1.05), kick = Math.min(6, s.skid * 1.7), throwOut = out * kick * (0.3 + Math.random() * 0.6);
        puff(p.x + r() * 0.2, p.y, p.z + r() * 0.2, s.v[0] * 0.3 + right.x * throwOut - forward.x * speed * 0.08, 0.5 + Math.random() * (0.6 + kick * 0.8), s.v[2] * 0.3 + right.z * throwOut - forward.z * speed * 0.08);
      }
    });
    if (impact > 1.5) for (let k = 0; k < Math.min(900, impact * 110); k++) puff(s.p[0] + r() * 1.4, world.height(s.p[0], s.p[2]) + 0.1, s.p[2] + r() * 1.8, s.v[0] * 0.4 + r() * 7, Math.random() * 4.5, s.v[2] * 0.4 + r() * 7);
    const drag = Math.exp(-2.2 * dt);
    for (let k = 0; k < N; k++) {
      const q = live[k]; if (q.age >= q.life) { alpha[k] = 0; continue; }
      q.age += dt; const t = Math.min(1, q.age / q.life);
      q.vx *= drag; q.vz *= drag; q.vy = q.vy * drag - q.fall * dt;
      pos[k * 3] += q.vx * dt; pos[k * 3 + 1] += q.vy * dt; pos[k * 3 + 2] += q.vz * dt;
      size[k] = q.s0 + (q.s1 - q.s0) * Math.sqrt(t); alpha[k] = q.a * (1 - t * t);
    }
    for (const n in geo.attributes) geo.attributes[n].needsUpdate = true;
  }
  return { update, /** What light the spray is in: 1, 1, 1 by day, less and coloured at night. */ light(r, g, b) { material.uniforms.lit.value.set(r, g, b); }, reset() { prev = [null, null]; } };
}
