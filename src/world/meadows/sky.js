// The sky: scattering worked out once into a picture (by angle from the sun and height), plus thin cloud and the sun.
import * as THREE from 'three';
import { scatter, display } from './atmosphere.js';

const W = 96, H = 64;
export function createSky(scene, sunDir, clouds) {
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
    side: THREE.BackSide, depthWrite: false, uniforms: { sunDir: { value: sun }, skyMap: { value: sky }, cloudFrom: clouds.from, cloudTo: clouds.to, blend: clouds.blend, grey: clouds.grey, murk: clouds.murk },
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.0)).xyww; }',
    fragmentShader: `uniform vec3 sunDir; uniform sampler2D skyMap, cloudFrom, cloudTo; uniform float blend, murk; uniform vec3 grey; varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir); float up = max(d.y, 0.0), height = sqrt(asin(min(up, 1.0)) / 1.5707963);
        float az = acos(clamp(dot(normalize(d.xz + 1e-5), normalize(sunDir.xz)), -1.0, 1.0)) / 3.14159265;
        vec3 col = texture2D(skyMap, (vec2(az, height) * vec2(95.0, 63.0) + 0.5) / vec2(96.0, 64.0)).rgb;
        float s = max(dot(d, sunDir), 0.0);
        col += vec3(1.0, 0.96, 0.88) * (pow(s, 900.0) * 0.35 + smoothstep(0.99985, 0.99993, s));
        vec2 at = vec2(atan(d.z, d.x) / 6.2831853, height);
        vec4 cloud = mix(textureLod(cloudFrom, at, 0.0), textureLod(cloudTo, at, 0.0), blend);
        vec3 seen = col * (1.0 - cloud.a) + cloud.rgb;
        gl_FragColor = vec4(mix(seen, grey, murk * (1.0 - smoothstep(0.0, 0.3, up) * 0.6)), 1.0); // murk closes in from the horizon
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), material);
  dome.frustumCulled = false; dome.renderOrder = 10; // drawn last, so only the pixels that show sky are shaded
  scene.add(dome);
  return { follow: p => dome.position.copy(p) };
}
