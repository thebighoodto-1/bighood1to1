// What the shaders know about lamps: the floodlight picture (glow.js), the lamp on your helmet, and how dark the shadow is that the
// nearest floodlight throws. Only the night has any of this in its shaders, so the day costs what it always did.
import * as THREE from 'three';
import { conditions } from '../conditions.js';
import { thrown } from './lit.js';

export const NIGHT = !!conditions.night, TORCH = [0.9, 0.96, 1]; // floodlights have a colour each (BULBS in lit.js), a helmet light is cold
const vec = v => `vec3(${v.map(n => n.toFixed(4)).join(', ')})`;
const picture = new THREE.DataTexture(new Uint16Array(4), 1, 1, THREE.RGBAFormat, THREE.HalfFloatType); picture.magFilter = picture.minFilter = THREE.LinearFilter; picture.needsUpdate = true;
const box = new THREE.Vector4(1e9, 1e9, 1, 1), torch = [new THREE.Vector4(0, -1e5, 0, 0), new THREE.Vector4(0, 0, 1, 0)]; // torch: where it is and how strong, which way it points and how dark the lamp's shadow is
/** Which way the floodlight comes from where you are (for the shadow picture), how much of the light that one lamp is, and what colour the light is. */
export const caster = { way: new THREE.Vector3(0, 1, 0), dark: 0, hue: [1, 1, 1] };
/** Lists on purpose: three.js copies the uniforms of every material, but not what stands in a list. */
export const nightUniforms = () => ({ flood: { value: [picture] }, floodBox: { value: [box] }, torch: { value: torch } });

const LOOK = `uniform highp sampler2D flood[1]; uniform vec4 floodBox[1];
    vec4 floodAt(vec2 p) { vec2 a = (p - floodBox[0].xy) * floodBox[0].zw, e = abs(a - 0.5); return max(e.x, e.y) < 0.499 ? textureLod(flood[0], vec2(a.x, a.y * 0.5), 0.0) : vec4(0.0); }
    vec3 hueAt(vec2 p) { vec2 a = clamp((p - floodBox[0].xy) * floodBox[0].zw, 0.001, 0.999); vec4 c = textureLod(flood[0], vec2(a.x, a.y * 0.5 + 0.5), 0.0); return c.rgb / max(c.a, 1e-4); }`; // (the colours are the upper half of the same picture)
/** Corners of things: the light on the ground below, more from the side the higher up, and little of it above the lamps. */
export const nightVertex = { pars: `varying vec4 vFlood; varying vec3 vHue; ${LOOK}`, main: `{ vec4 f = floodAt(at.xz); f.y *= clamp(1.0 - up / 16.0, -0.3, 1.0); vFlood = f * mix(1.0, 0.16, smoothstep(9.0, 21.0, up)); vHue = f.w > 0.0 ? hueAt(at.xz) : vec3(0.9); }` };
export const nightFragment = `uniform vec4 torch[2]; vec3 spill = vec3(0.0), lampWay = vec3(0.0, 1.0, 0.0); float movingShade = 1.0;
#ifdef OWN_GROUND
 ${LOOK}
 #define FLOODS floodAt((vFogRay + cameraPosition).xz)
 #define HUE hueAt((vFogRay + cameraPosition).xz)
#else
 varying vec4 vFlood; varying vec3 vHue;
 #define FLOODS vFlood
 #define HUE vHue
#endif`;
/** After the moon: all three lights become one that adds up to the same (arrows add, as long as they come from above), so whatever a surface
 *  does with sunlight by day, it does with lamplight now. What is lost because they come from different sides is spread out as soft light. */
export const nightLights = `#ifdef FLOODS
      { vec4 f = FLOODS * mix(1.0, movingShade, torch[1].w); vec3 hue = f.w > 0.0005 ? HUE : vec3(0.0); float n = length(f.xyz), m = dot(directLight.color, vec3(0.3, 0.6, 0.1));
        vec3 away = vFogRay + cameraPosition - torch[0].xyz; float d = length(away); away /= max(d, 0.01);
        float c = dot(away, torch[1].xyz), beam = torch[0].w * (0.82 * smoothstep(0.84, 0.985, c) + 0.18 * smoothstep(0.35, 0.9, c)) / (1.0 + d * d / 160.0);
        vec3 all = f.xyz - away * beam + ${vec(conditions.sun)} * m, tint = directLight.color + hue * n + ${vec(TORCH)} * beam; float sum = m + n + beam, len = length(all);
        lampWay = all / max(len, 1e-5); directLight.direction = normalize(mat3(viewMatrix) * lampWay); directLight.color = tint * (len / max(sum, 1e-5));
        spill = (tint - directLight.color + hue * max(f.w - n, 0.0)) * 0.5 + hue * f.w * 0.1 + ${vec(TORCH)} * beam * 0.03; } // (and a little comes back up from the snow)
      #endif`;

let glow = null, lamps = [];
export function showGlow(g, list) {
  const half = THREE.DataUtils.toHalfFloat, n = g.data.length, data = new Uint16Array(n * 2); for (let i = 0; i < n; i++) { data[i] = half(g.data[i]); data[n + i] = half(g.hue[i]); }
  picture.image = { data, width: g.w, height: g.h * 2 }; picture.dispose(); picture.needsUpdate = true; box.set(g.x0, g.z0, 1 / (g.w * g.cell), 1 / (g.h * g.cell)); glow = g; lamps = list;
}
/** Light falling where you are: how much there is. Also settles which floodlight throws your shadow: the strongest, and the more it outshines
 *  the next one the darker, so that it fades out and in again as you ski from one lamp to another. */
export function lightAt(p) {
  const all = glow?.at(p.x, p.z)[3] ?? 0; let one = 0, two = 0, best = null;
  if (all > 0.03) for (const l of lamps) { const dx = p.x - l.x, dy = p.y - l.y, dz = p.z - l.z, d = Math.hypot(dx, dy, dz); if (d > 105) continue; const e = thrown(l, dx / d, dy / d, dz / d, d); if (e > one) { two = one; one = e; best = l; } else if (e > two) two = e; }
  caster.dark = best ? Math.min(0.88, (one - two) / (all + 0.15) * 1.25) : 0; if (best) caster.way.set(best.x - p.x, best.y - p.y, best.z - p.z).normalize(); torch[1].w = Math.max(0, caster.dark);
  if (all > 0.001) { const c = glow.hueAt(p.x, p.z); caster.hue = [0, 1, 2].map(i => c[i] / c[3]); }
  return all;
}
/** Point the helmet light. power 0 = off. */
export function aimTorch(at, way, power) { torch[0].set(at.x, at.y, at.z, power); torch[1].set(way.x, way.y, way.z, torch[1].w); }
