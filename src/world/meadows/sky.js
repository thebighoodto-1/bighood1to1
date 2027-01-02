// The sky: scattering worked out once into a picture (by angle from the sun and height), plus the sun and any high cloud.
// It also lights reflections: a small blurred copy, with snow for a floor, is what steel and glass mirror.
import * as THREE from 'three';
import { seenAs, skyLight } from './atmosphere.js';
import { conditions } from './conditions.js';

const W = 128, H = 96, num = n => n.toFixed(6), vec = v => `vec3(${v.map(num).join(', ')})`;
/** The layer of cloud that lies on the horizon of a clear sky, behind the last hills: how high it reaches (degrees) and how solid it is, all round. */
const BANK = 1024, hash = (i, k) => { let h = Math.imul(i, 374761393) ^ Math.imul(k, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const round = (t, n, k) => { const x = t * n, i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f); return hash(i % n, k) * (1 - s) + hash((i + 1) % n, k) * s; }; // smooth noise, n bumps to the full turn
function bankPicture() {
  const data = new Uint16Array(BANK * 2), half = THREE.DataUtils.toHalfFloat;
  for (let i = 0; i < BANK; i++) { const t = i / BANK; data[i * 2] = half(0.15 + 0.75 * round(t, 9, 80) + 0.45 * round(t, 31, 81) + 0.16 * round(t, 110, 82)); data[i * 2 + 1] = half(Math.min(1, 0.45 + 0.8 * round(t, 7, 83))); }
  const t = new THREE.DataTexture(data, BANK, 1, THREE.RGFormat, THREE.HalfFloatType); t.wrapS = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
/** Stars, and the faint band of the Milky Way. Each is about a pixel and a half wide whatever the screen, and they thin out towards the horizon. */
const STARS = `
        { float px = length(fwidth(d)), high = smoothstep(0.02, 0.3, d.y), band = dot(d, normalize(vec3(0.55, 0.35, -0.76))); band = exp(-band * band * 22.0);
          for (int k = 0; k < 2; k++) { vec3 q = d * (k == 0 ? 62.0 : 130.0), id = floor(q); vec3 r = fract(sin(vec3(dot(id, vec3(127.1, 311.7, 74.7)), dot(id, vec3(269.5, 183.3, 246.1)), dot(id, vec3(113.5, 271.9, 124.6)))) * 43758.5453);
            float mag = fract(r.x * 57.31 + r.y * 13.7); if (mag < (k == 0 ? 0.86 : 0.93 - 0.12 * band)) continue; mag = (mag - (k == 0 ? 0.86 : 0.8)) / (k == 0 ? 0.14 : 0.2); vec3 star = normalize(id + 0.25 + 0.5 * r); float far = length(star - d), wide = max(px * (k == 0 ? 0.62 + 0.4 * mag * mag : 0.6), 0.0005);
            col += mix(vec3(0.75, 0.85, 1.0), vec3(1.0, 0.86, 0.7), r.z) * (1.0 - smoothstep(wide * 0.3, wide, far)) * (k == 0 ? 0.05 + 0.9 * pow(mag, 7.0) : 0.02 + 0.07 * mag) * high; }
          col += vec3(0.0042, 0.0048, 0.0066) * band * high * (0.5 + 0.5 * sin(d.x * 9.0 + sin(d.z * 7.0) * 2.0) * sin(d.y * 11.0 + d.x * 5.0)); }`;
/** The moon: half a degree across in truth, a little more here, with its dark seas. */
const MOON = `
        { float s = dot(d, sunDir), a = sqrt(max(0.0, 2.0 - 2.0 * s)); col += vec3(0.6, 0.72, 1.0) * (1.5e-5 / (a * a + 0.00013) + 0.005 * exp(-a * 5.0));
          if (a < 0.0085) { vec3 u = normalize(cross(vec3(0.0, 1.0, 0.0), sunDir)), v = cross(sunDir, u); vec2 m = vec2(dot(d, u), dot(d, v)) / 0.0078; float sea = smoothstep(0.1, 0.9, sin(m.x * 3.1 + 1.0) * sin(m.y * 2.7 - 0.6) + 0.35 * sin(m.x * 7.0 - m.y * 5.0));
            col = mix(col, vec3(1.35, 1.32, 1.22) * (1.0 - 0.45 * sea), 1.0 - smoothstep(0.0073, 0.0080, a)); } }`;
const bank = ([r, g, b, solid]) => `
        if (d.y < 0.07) { float deg = d.y / length(d.xz) * 57.3; vec2 cloud = textureLod(bankMap, vec2(atan(d.x, -d.z) / 6.2831853, 0.5), 0.0).rg;
          col = mix(col, ${vec(seenAs([r, g, b]))} * (1.0 + 0.16 * smoothstep(-1.0, 0.1, deg - cloud.r)), (1.0 - smoothstep(-0.35, 0.3, deg - cloud.r)) * cloud.g * ${num(solid)}); } // (its top is a little brighter)`;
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
  const uniforms = { sunDir: { value: sun }, skyMap: { value: map }, bankMap: { value: bankPicture() } }, clear = 1 - conditions.veil;
  const paint = (floor, after) => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.0)).xyww; }',
    fragmentShader: `uniform vec3 sunDir; uniform sampler2D skyMap; uniform sampler2D bankMap; varying vec3 vDir;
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
  const dome = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), paint(conditions.night ? STARS + MOON + bank(conditions.look.bank) : `
        float s = max(dot(d, sunDir), 0.0);
        col += ${vec(conditions.light ?? [1, 0.95, 0.86])} * ${num(clear)} * (pow(s, 1400.0) * 0.5 + pow(s, 90.0) * 0.07 + 6.0 * smoothstep(0.99985, 0.99993, s));${conditions.look ? bank(conditions.look.bank) : ''}`, `
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0; // breaks up the steps a smooth sky shows on screen`));
  dome.frustumCulled = false; dome.renderOrder = 1000; // drawn last, so only the pixels that show sky are shaded
  scene.add(dome);
  // what shiny things reflect
  const floor = conditions.bounce.map(v => num(v * 0.5)), room = new THREE.Scene(), mirror = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), paint(`col = mix(vec3(${floor}), col, smoothstep(-0.06, 0.03, d.y));`, ''));
  room.add(mirror); const maker = new THREE.PMREMGenerator(renderer); scene.environment = maker.fromScene(room, 0, 0.1, 100).texture; maker.dispose(); mirror.geometry.dispose(); mirror.material.dispose();
  return { follow: p => dome.position.copy(p) };
}
