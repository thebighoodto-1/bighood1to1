// The floodlights themselves: wooden masts with a crossarm and two to four lamps each, and at night the glare you see when you look into one.
import * as THREE from 'three';
import { built, look } from '../kit/build.js';
import { BULBS } from './lit.js';
import { TORCH } from './light.js';

const WOOD = look('log', 0x7a6049), IRON = look('galv', 0x8d9396, { snow: 0.3 }), CASE = look('paint', 0x2a2c2e, { snow: 0.6 }), LENS = look('glass', 0xe3e7ea), R = 0.2;
/** Where the lamps of a mast hang: [x, y, z, turn, tilt]. */
const hung = f => f.heads.map((turn, i) => { const o = (i - (f.heads.length - 1) / 2) * 0.95, y = f.y + f.high - 0.25; return [f.x + Math.cos(f.face) * o + Math.sin(turn) * 0.22, y + 0.38, f.z - Math.sin(f.face) * o + Math.cos(turn) * 0.22, turn, 0.42 + 0.12 * (i % 2)]; });

export function buildMasts(scene, floods) {
  const mesh = built(k => { for (const f of floods) {
    const top = f.y + f.high, w = f.heads.length * 0.95 + 0.1; k.rod(WOOD, [f.x, f.y - 1.2, f.z], [f.x, top + 0.1, f.z], R, 9, 0.12);
    k.at(f.x, top - 0.25, f.z, () => { k.box(WOOD, w, 0.14, 0.12, 0, 0, 0.14); k.box(IRON, 0.34, 0.5, 0.2, 0, -1.1, 0.16); for (const s of [-1, 1]) k.rod(IRON, [s * w * 0.32, -0.02, 0.14], [0, -0.75, 0.14], 0.02, 5); }, f.face);
    k.box(CASE, 0.42, 0.62, 0.2, f.x + Math.sin(f.face + 2.6) * (R + 0.08), f.y + 1.9, f.z + Math.cos(f.face + 2.6) * (R + 0.08)); // the switch box, well above the snow
    for (const [x, y, z, turn, tilt] of hung(f)) k.at(x, y, z, () => { k.box(CASE, 0.66, 0.5, 0.2, 0, 0, -0.04, 0.04); k.box(CASE, 0.3, 0.26, 0.2, 0, 0, -0.2, 0.03); k.box(LENS, 0.58, 0.42, 0.02, 0, 0, 0.065); k.box(IRON, 0.05, 0.42, 0.05, 0, -0.34, -0.1); k.box(CASE, 0.7, 0.03, 0.24, 0, 0.265, 0.06); }, turn, tilt);
  } }).mesh();
  scene.add(mesh);
  const cells = new Map(), key = (x, z) => Math.floor(x / 16) + ',' + Math.floor(z / 16); for (const f of floods) (cells.get(key(f.x, f.z)) || cells.set(key(f.x, f.z), []).get(key(f.x, f.z))).push(f);
  /** Have you run into one? */
  const hit = p => { for (const a of [-1, 1]) for (const b of [-1, 1]) for (const f of cells.get(key(p[0] + a, p[2] + b)) || []) if ((p[0] - f.x) ** 2 + (p[2] - f.z) ** 2 < 0.3 && p[1] < f.y + f.high) return true; return false; };
  return { mesh, hit };
}

/** Glare round every lit lamp: small and sharp far off, a wide soft star close up, strongest when you look straight into it. The last one is the helmet light. */
export function buildGlare(scene, floods, lamps) {
  const spots = [...floods.flatMap(f => hung(f).map(([x, y, z, turn, tilt]) => [x, y, z, Math.sin(turn) * Math.cos(tilt), -Math.sin(tilt), Math.cos(turn) * Math.cos(tilt), 1, BULBS[f.bulb]])), ...lamps.filter(l => l.power < 1).map(l => [l.x, l.y, l.z, ...l.beams[0], 0.6, BULBS[l.bulb]]), [0, -1e5, 0, 0, 0, 1, 0, TORCH]], n = spots.length;
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
  const at = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3), aim = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), hue = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); spots.forEach((s, i) => { at.set(s.slice(0, 3), i * 3); aim.set(s.slice(3, 7), i * 4); hue.set(s[7].map(v => (v / Math.max(...s[7])) ** 1.25), i * 3); }); g.setAttribute('at', at); g.setAttribute('aim', aim); g.setAttribute('hue', hue);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 at; attribute vec4 aim; attribute vec3 hue; varying vec3 vHue; varying vec2 vUv; varying vec2 vGlow;
      void main() { vec3 to = cameraPosition - at; float d = length(to), facing = dot(to / d, aim.xyz), helmet = step(aim.w, 0.45);
        vec4 mv = viewMatrix * vec4(at, 1.0); mv.xyz *= 1.0 - min(0.8, 0.5 * d) / d; // just in front of its own lamp
        float glow = aim.w * (0.12 + 0.88 * smoothstep(0.0, 0.95, facing)) * smoothstep(0.3, 1.5, d), size = mix(1.5 + d * 0.022, 0.35 + d * 0.012, helmet) * (0.55 + 0.45 * smoothstep(0.0, 0.95, facing));
        vUv = position.xy; vHue = hue; vGlow = vec2(glow, 1.0 / (1.0 + d * 0.0012)); mv.xy += position.xy * size; gl_Position = glow > 0.001 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: `varying vec3 vHue; varying vec2 vUv; varying vec2 vGlow;
      void main() { float r = length(vUv), edge = max(0.0, 1.0 - r); if (r > 1.0) discard;
        float core = exp(-r * r * 90.0) * 2.2, halo = edge * edge * edge * 0.34, ray = exp(-abs(vUv.x * vUv.y) * 260.0) * edge * edge * edge * 0.22;
        gl_FragColor = vec4((mix(vec3(1.0, 0.97, 0.92), vHue, 0.4) * core + vHue * (halo + ray)) * vGlow.x * vGlow.y, 1.0);
        #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 2000; scene.add(mesh);
  return { /** The helmet light, as others would see it. */ helmet(p, way, on) { at.setXYZ(n - 1, p.x, p.y, p.z); aim.setXYZW(n - 1, way.x, way.y, way.z, on ? 0.4 : 0); at.needsUpdate = aim.needsUpdate = true; } };
}
