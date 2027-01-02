// The floodlights themselves: wooden masts with a crossarm and two to four lamps each, and at night the glare you see when you look into one.
import * as THREE from 'three';
import { built, look } from '../kit/build.js';
import { BULBS } from './lit.js';
import { NIGHT, TORCH } from './light.js';
import { BRIGHT } from '../atmosphere.js';

const WOOD = look('log', 0x7a6049), IRON = look('galv', 0x8d9396, { snow: 0.3 }), CASE = look('paint', 0x2a2c2e, { snow: 0.6 }), LENS = look('glass', 0xe3e7ea), R = 0.2;
/** At night the glass has the colour of its bulb (red at full tells material.js so). */
const LIT = Object.fromEntries(Object.entries(BULBS).map(([k, c]) => [k, NIGHT ? look('glass', new THREE.Color(1, ...c.slice(1).map(v => Math.min(1, v / c[0])).map(v => v ** (1 / 2.2))).getHex(THREE.LinearSRGBColorSpace)) : LENS]));
/** Where the lamps of a mast hang: [x, y, z, turn, tilt]. */
const hung = f => f.heads.map((turn, i) => { const o = (i - (f.heads.length - 1) / 2) * 0.95, y = f.y + f.high - 0.25; return [f.x + Math.cos(f.face) * o + Math.sin(turn) * 0.22, y + 0.38, f.z - Math.sin(f.face) * o + Math.cos(turn) * 0.22, turn, 0.42 + 0.12 * (i % 2)]; });

export function buildMasts(scene, floods) {
  const mesh = built(k => { for (const f of floods) {
    const top = f.y + f.high, w = f.heads.length * 0.95 + 0.1; k.rod(WOOD, [f.x, f.y - 1.2, f.z], [f.x, top + 0.1, f.z], R, 9, 0.12);
    k.at(f.x, top - 0.25, f.z, () => { k.box(WOOD, w, 0.14, 0.12, 0, 0, 0.14); k.box(IRON, 0.34, 0.5, 0.2, 0, -1.1, 0.16); for (const s of [-1, 1]) k.rod(IRON, [s * w * 0.32, -0.02, 0.14], [0, -0.75, 0.14], 0.02, 5); }, f.face);
    k.box(CASE, 0.42, 0.62, 0.2, f.x + Math.sin(f.face + 2.6) * (R + 0.08), f.y + 1.9, f.z + Math.cos(f.face + 2.6) * (R + 0.08)); // the switch box, well above the snow
    for (const [x, y, z, turn, tilt] of hung(f)) k.at(x, y, z, () => { k.box(CASE, 0.66, 0.5, 0.2, 0, 0, -0.04, 0.04); k.box(CASE, 0.3, 0.26, 0.2, 0, 0, -0.2, 0.03); k.box(LIT[f.bulb], 0.58, 0.42, 0.02, 0, 0, 0.065); k.box(IRON, 0.05, 0.42, 0.05, 0, -0.34, -0.1); k.box(CASE, 0.7, 0.03, 0.24, 0, 0.265, 0.06); }, turn, tilt);
  } }).mesh();
  scene.add(mesh);
  const cells = new Map(), key = (x, z) => Math.floor(x / 16) + ',' + Math.floor(z / 16); for (const f of floods) (cells.get(key(f.x, f.z)) || cells.set(key(f.x, f.z), []).get(key(f.x, f.z))).push(f);
  /** Have you run into one? */
  const hit = p => { for (const a of [-1, 1]) for (const b of [-1, 1]) for (const f of cells.get(key(p[0] + a, p[2] + b)) || []) if ((p[0] - f.x) ** 2 + (p[2] - f.z) ** 2 < 0.3 && p[1] < f.y + f.high) return true; return false; };
  return { mesh, hit };
}

// How light that is added to the picture ends up on screen: through the same film response as everything else, and counted from a night sky, because adding
// screen colours straight on lifts the faintest part of a glow into a flat disc with a rim: the "ball" the owner saw. Mixed in so that it never adds up past white.
const SHOWN = `vec3 shown(vec3 c) { c = 1.0 - exp(-c * (c * 0.55 + 1.0) * ${BRIGHT.toFixed(3)}); const vec3 dark = vec3(0.0060, 0.0066, 0.0110); c = pow(dark + c * (1.0 - dark), vec3(0.41667)) - pow(dark, vec3(0.41667));
  return max(vec3(0.0), c * 1.055 + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0); }`;
const added = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
/** One square facing you for each of the lists' rows; lists: name -> [numbers each, rows]. */
function squares(scene, lists, shaders) {
  const g = new THREE.InstancedBufferGeometry(), at = {}; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  for (const [k, [n, rows]] of Object.entries(lists)) { g.setAttribute(k, at[k] = new THREE.InstancedBufferAttribute(new Float32Array(rows.flat()), n)); g.instanceCount = rows.length; }
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...added, ...shaders })); mesh.frustumCulled = false; mesh.renderOrder = 2000; scene.add(mesh); return at;
}
const pure = c => c.map(v => (v / Math.max(...c)) ** 1.25);

/** What you see of a lit lamp besides the lamp itself. Two things, as in life:
 *  1. Glare, made in the eye or the lens: blinding in the middle, then falling away with the square of the distance, so it has no rim, with fine uneven rays close in.
 *     It depends on how straight you look into the lamp, and keeps its size against the lamp from near and far.
 *  2. Its light in the cold air: the haze in front of the lamp, worked out along each line of sight, so it fans out the way the lamp points and is dark behind it.
 *  The last glare is the helmet light. */
export function buildGlare(scene, floods, lamps, lines) {
  const facing = (turn, tilt) => [Math.sin(turn) * Math.cos(tilt), -Math.sin(tilt), Math.cos(turn) * Math.cos(tilt)], spots = [...floods.flatMap(f => hung(f).map(([x, y, z, turn, tilt]) => [x, y, z, ...facing(turn, tilt), 1, BULBS[f.bulb]])), ...lines.flatMap(l => (l.bulbs || []).map(b => [...b, 0.6, BULBS[l.spec.fixed ? 'violet' : 'gold']])),
    ...lamps.flatMap(l => (l.glass || []).map(([s, u, a, t, d]) => [l.x + Math.cos(l.turn) * s + Math.sin(l.turn) * a, l.y + u, l.z - Math.sin(l.turn) * s + Math.cos(l.turn) * a, ...facing(l.turn + t, d), 0.5, BULBS[l.bulb]])), [0, -1e5, 0, 0, 0, 1, 0, TORCH]], n = spots.length;
  const { at, aim } = squares(scene, { at: [3, spots.map(s => s.slice(0, 3))], aim: [4, spots.map(s => s.slice(3, 7))], hue: [3, spots.map(s => pure(s[7]))] }, {
    vertexShader: `attribute vec3 at; attribute vec4 aim; attribute vec3 hue; varying vec3 vHue; varying vec2 vUv; varying vec4 vGlow;
      void main() { vec3 to = cameraPosition - at; float d = length(to), facing = dot(to / d, aim.xyz), helmet = step(aim.w, 0.45);
        vec4 mv = viewMatrix * vec4(at, 1.0); mv.xyz *= 1.0 - min(0.8, 0.5 * d) / d; // just in front of its own lamp
        float glow = aim.w * (0.025 + 0.975 * smoothstep(-0.1, 0.95, facing)) * smoothstep(0.3, 1.5, d) / (1.0 + d * 0.0006), size = mix(5.0 + d * 0.022, 0.8 + d * 0.012, helmet);
        vUv = position.xy * size; vHue = hue; vGlow = vec4(glow * mix(1.0, 0.007, helmet), mix(0.06, 0.004, helmet) + d * d * 2.0e-6, 1.0 / (size * size), 1.0 + d * d * 6.0e-5); // (strength, how soft the middle is, the edge, a lift for far ones, or they would be lost between the pixels)
        mv.xy += vUv; gl_Position = glow > 0.001 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: `varying vec3 vHue; varying vec2 vUv; varying vec4 vGlow; ${SHOWN}
      void main() { float q = dot(vUv, vUv), end = 1.0 - q * vGlow.z; if (end <= 0.0) discard;
        float s = vGlow.y, a = atan(vUv.y, vUv.x), rays = 0.5 + 0.25 * cos(a * 5.0 + 1.1) * cos(a * 8.0 + 0.4) + 0.25 * cos(a * 13.0 + 2.6) * cos(a * 21.0); // (always the same rays: they belong to the eye, not to the lamp)
        float veil = 0.075 / (q + s) * (0.3 + 0.16 / (q + s) * (1.0 - smoothstep(0.0, s * 9.0, q)) + 0.3 / sqrt(q + s) * mix(1.0, 0.25 + 3.0 * rays * rays * rays, smoothstep(s, s * 14.0, q)));
        gl_FragColor = vec4(shown(mix(vHue, vec3(1.0, 0.97, 0.93), 0.15 * s / (q + s)) * veil * vGlow.x * vGlow.w * end * end), 1.0); }` });
  // the air: one square for each mast, its lamps taken together
  const mean = l => { const v = [0, 1, 2].map(i => l.beams.reduce((s, b) => s + b[i], 0)), m = Math.hypot(...v) || 1; return v.map(c => c / m); };
  squares(scene, { at: [3, lamps.map(l => [l.x, l.y + (l.power === 1 ? 0.13 : 0), l.z])], aim: [4, lamps.map(l => [...mean(l), l.power * (0.6 + 0.2 * l.beams.length)])], hue: [3, lamps.map(l => pure(l.hue))], foot: [1, lamps.map((l, i) => [floods[i] ? floods[i].high : 8])] }, {
    vertexShader: `attribute vec3 at; attribute vec4 aim; attribute vec3 hue; attribute float foot; varying vec3 vRay; flat varying vec3 vTo, vHue; flat varying vec4 vAim; flat varying float vFoot;
      void main() { vec4 mv = viewMatrix * vec4(at, 1.0); float near = smoothstep(1.0, 6.0, -mv.z) * (1.0 - smoothstep(500.0, 900.0, -mv.z)); vTo = at - cameraPosition; vAim = vec4(aim.xyz, aim.w * near); vHue = hue; vFoot = foot;
        mv.xy += position.xy * foot; vRay = mv.xyz * mat3(viewMatrix); gl_Position = near > 0.0 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: `varying vec3 vRay; flat varying vec3 vTo, vHue; flat varying vec4 vAim; flat varying float vFoot; ${SHOWN}
      void main() { vec3 ray = normalize(vRay); float b = dot(vTo, ray); vec3 side = ray * b - vTo; float h = length(side), end = 1.0 - h / vFoot; if (end <= 0.0) discard; side /= max(h, 1e-3); // h: how close this line of sight passes the lamp
        float stop = ray.y < -0.001 ? (vTo.y - vFoot) / ray.y : 1e4, from = atan(-b, h), to = atan(stop - b, h), sum = 0.0; // (as far as the snow)
        for (int i = 0; i < 6; i++) { float a = mix(from, to, (float(i) + 0.5) / 6.0), sn = sin(a), c = dot(side * cos(a) + ray * sn, vAim.xyz), on = clamp((c + 0.05) / 0.95, 0.0, 1.0), f = 0.5 - 0.5 * sn; sum += on * on * (0.35 + 1.9 * f * f * f); } // (ice and mist throw light mostly onward: brighter when it shines your way)
        gl_FragColor = vec4(shown(vHue * (0.013 * vAim.w * sum / 6.0 * max(to - from, 0.0) / (h + 0.35) * end * end)), 1.0); }` });
  return { /** The helmet light, as others would see it. */ helmet(p, way, on) { at.setXYZ(n - 1, p.x, p.y, p.z); aim.setXYZW(n - 1, way.x, way.y, way.z, on ? 0.4 : 0); at.needsUpdate = aim.needsUpdate = true; } };
}
