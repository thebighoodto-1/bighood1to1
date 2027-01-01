// The sky: scattering worked out once into a picture (by angle from the sun and height), plus the sun and any high cloud.
// It also lights reflections: a small blurred copy, with snow for a floor, is what steel and glass mirror.
import * as THREE from 'three';
import { skyLight } from './atmosphere.js';
import { conditions } from './conditions.js';
import { FILM } from '../../scene.js';

const W = 128, H = 96, num = n => n.toFixed(6);
export function createSky(scene, sunDir, renderer) {
  const sun = sunDir.clone().normalize(), data = new Uint16Array(W * H * 4), half = THREE.DataUtils.toHalfFloat;
  for (let j = 0; j < H; j++) {
    const v = j / (H - 1), el = v * v * Math.PI / 2; // more rows near the horizon
    for (let i = 0; i < W; i++) {
      const az = i / (W - 1) * Math.PI, d = [Math.cos(el) * Math.cos(az), Math.sin(el) + 0.004, Math.cos(el) * Math.sin(az)];
      data.set([...skyLight(d, conditions).map(half), half(1)], (j * W + i) * 4);
    }
  }
  const map = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.HalfFloatType); map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true;
  const uniforms = { sunDir: { value: sun }, skyMap: { value: map } }, clear = 1 - conditions.veil;
  const paint = (floor, after) => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.0)).xyww; }',
    fragmentShader: `uniform vec3 sunDir; uniform sampler2D skyMap; varying vec3 vDir; ${FILM}
      void main() {
        vec3 d = normalize(vDir); float up = max(d.y, 0.0);
        float az = acos(clamp(dot(normalize(d.xz + 1e-5), normalize(sunDir.xz)), -1.0, 1.0)) / 3.14159265;
        vec2 uv = vec2(az, sqrt(asin(min(up, 1.0)) / 1.5707963));
        vec3 col = texture2D(skyMap, (uv * vec2(${W - 1}.0, ${H - 1}.0) + 0.5) / vec2(${W}.0, ${H}.0)).rgb;
        ${floor}
        gl_FragColor = vec4(col, 1.0);
        ${after}
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), paint(`
        float s = max(dot(d, sunDir), 0.0);
        col += vec3(1.0, 0.95, 0.86) * ${num(clear)} * (pow(s, 1400.0) * 0.5 + pow(s, 90.0) * 0.07 + 6.0 * smoothstep(0.99985, 0.99993, s));`, `
        gl_FragColor.rgb = film(gl_FragColor.rgb);
        #include <colorspace_fragment>
        gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0; // breaks up the steps a smooth sky shows on screen`));
  dome.frustumCulled = false; dome.renderOrder = 1000; // drawn last, so only the pixels that show sky are shaded
  scene.add(dome);
  // what shiny things reflect
  const floor = conditions.bounce.map(v => num(v * 0.5)), room = new THREE.Scene(), mirror = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), paint(`col = mix(vec3(${floor}), col, smoothstep(-0.06, 0.03, d.y));`, ''));
  room.add(mirror); const maker = new THREE.PMREMGenerator(renderer); scene.environment = maker.fromScene(room, 0, 0.1, 100).texture; maker.dispose(); mirror.geometry.dispose(); mirror.material.dispose();
  return { follow: p => dome.position.copy(p) };
}
