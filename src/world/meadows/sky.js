// Winter sky: deep blue overhead fading to haze, thin cloud, and the sun itself.
import * as THREE from 'three';

export const HAZE = 0xb8cbe4;
export function createSky(scene, sunDir) {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { sunDir: { value: sunDir.clone().normalize() }, haze: { value: new THREE.Color(HAZE) } },
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.0)).xyww; }',
    fragmentShader: `uniform vec3 sunDir, haze; varying vec3 vDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.13 + 7.3; a *= 0.5; } return v; }
      void main() {
        vec3 d = normalize(vDir); float up = max(d.y, 0.0);
        vec3 col = mix(haze, vec3(0.34, 0.55, 0.85), smoothstep(0.0, 0.22, up));
        col = mix(col, vec3(0.13, 0.30, 0.66), smoothstep(0.18, 0.85, up));
        float s = max(dot(d, sunDir), 0.0);
        col += vec3(1.0, 0.86, 0.62) * (pow(s, 8.0) * 0.16 + pow(s, 120.0) * 0.35) + vec3(1.0, 0.97, 0.9) * smoothstep(0.99985, 0.99993, s);
        vec2 p = d.xz / (up + 0.12);
        float cloud = smoothstep(0.52, 0.85, fbm(p * vec2(0.9, 2.6) + fbm(p * 1.7))) * smoothstep(0.02, 0.2, up);
        col = mix(col, vec3(0.95, 0.96, 0.99), cloud * 0.7);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), material);
  dome.frustumCulled = false; dome.renderOrder = 10; // drawn last, so only the pixels that show sky are shaded
  scene.add(dome);
  return { follow: p => dome.position.copy(p) };
}
