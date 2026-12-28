// The sky: scattering worked out once into a picture (by angle from the sun and height), plus thin cloud and the sun.
import * as THREE from 'three';
import { scatter, display } from './atmosphere.js';

const W = 96, H = 64;
export function createSky(scene, sunDir) {
  const sun = sunDir.clone().normalize(), flat = Math.hypot(sun.x, sun.z), data = new Uint8Array(W * H * 4);
  for (let j = 0; j < H; j++) {
    const v = j / (H - 1), el = v * v * Math.PI / 2; // more rows near the horizon
    for (let i = 0; i < W; i++) {
      const az = i / (W - 1) * Math.PI, d = [Math.cos(el) * Math.cos(az), Math.sin(el) + 0.004, Math.cos(el) * Math.sin(az)];
      data.set([...display(scatter(d, [flat, sun.y, 0])).map(c => Math.round(c * 255)), 255], (j * W + i) * 4);
    }
  }
  const sky = new THREE.DataTexture(data, W, H); sky.magFilter = sky.minFilter = THREE.LinearFilter; sky.needsUpdate = true;
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { sunDir: { value: sun }, skyMap: { value: sky } },
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.0)).xyww; }',
    fragmentShader: `uniform vec3 sunDir; uniform sampler2D skyMap; varying vec3 vDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.13 + 7.3; a *= 0.5; } return v; }
      void main() {
        vec3 d = normalize(vDir); float up = max(d.y, 0.0);
        float az = acos(clamp(dot(normalize(d.xz + 1e-5), normalize(sunDir.xz)), -1.0, 1.0)) / 3.14159265;
        vec2 uv = vec2(az, sqrt(asin(min(up, 1.0)) / 1.5707963));
        vec3 col = texture2D(skyMap, (uv * vec2(95.0, 63.0) + 0.5) / vec2(96.0, 64.0)).rgb;
        float s = max(dot(d, sunDir), 0.0);
        col += vec3(1.0, 0.96, 0.88) * (pow(s, 900.0) * 0.35 + smoothstep(0.99985, 0.99993, s));
        vec2 p = d.xz / (up + 0.12);
        float cloud = smoothstep(0.52, 0.85, fbm(p * vec2(0.9, 2.6) + fbm(p * 1.7))) * smoothstep(0.02, 0.2, up);
        col = mix(col, vec3(0.95, 0.96, 0.99), cloud * 0.6);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), material);
  dome.frustumCulled = false; dome.renderOrder = 10; // drawn last, so only the pixels that show sky are shaded
  scene.add(dome);
  return { follow: p => dome.position.copy(p) };
}
