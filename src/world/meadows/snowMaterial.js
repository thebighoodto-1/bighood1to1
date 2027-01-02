// What the ground looks like, painted per pixel: groomed, skied-out, deep or wind-scoured snow, glitter, rock and forest floor.
import { SINKS } from './heightfield.js';
import * as THREE from 'three';
import { conditions } from './conditions.js';
import { runUniforms, PACKED } from './runMap.js';
import { textures } from './kit/material.js';
import { layerIndex } from './kit/surfaces.js';
import { SNOWLINE, SNOW_ON_TREES } from './trees/snowline.js';

const noiseMap = (() => {
  const data = new Uint8Array(256 * 256); let s = 1;
  for (let i = 0; i < data.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; data[i] = s >>> 24; }
  const t = new THREE.DataTexture(data, 256, 256, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
})();
/** Slopes of two kinds of snow surface, seamless: wind drifts (red, green) and soft lumps (blue, alpha). Kept as slopes, not pictures of
 *  light, so they shade rightly from every side, and the graphics card smooths them with distance instead of letting them shimmer. */
function reliefMap() {
  const N = 512, hash = (x, y, k) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(k, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const noise = (u, v, fu, fv, k) => { // smooth noise that repeats after one tile
    const x = ((u % 1) + 1) % 1 * fu, y = ((v % 1) + 1) % 1 * fv, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, s = a * a * a * (a * (a * 6 - 15) + 10), t = b * b * b * (b * (b * 6 - 15) + 10);
    const at = (p, q) => hash((i + p) % fu, (j + q) % fv, k); return (at(0, 0) * (1 - s) + at(1, 0) * s) * (1 - t) + (at(0, 1) * (1 - s) + at(1, 1) * s) * t;
  };
  const drift = new Float32Array(N * N), lump = new Float32Array(N * N);
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    let u = c / N, v = r / N; lump[r * N + c] = noise(u, v, 9, 9, 1) + 0.5 * noise(u, v, 21, 21, 2) + 0.24 * noise(u, v, 47, 47, 3) + 0.1 * noise(u, v, 110, 110, 4);
    v += (noise(u, v, 5, 5, 5) - 0.5) * 0.06; u += (noise(u, v, 4, 6, 6) - 0.5) * 0.06;
    const crest = (fu, fv, k) => { const n = noise(u, v, fu, fv, k); return n * n * (3 - 2 * n); };
    drift[r * N + c] = crest(4, 15, 7) + 0.5 * crest(9, 34, 8) + 0.16 * noise(u, v, 30, 80, 9);
  }
  const data = new Uint8Array(N * N * 4);
  [drift, lump].forEach((h, n) => {
    const s = new Float32Array(N * N * 2); let sum = 0;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const i = (r * N + c) * 2; s[i] = h[r * N + (c + 1) % N] - h[r * N + (c + N - 1) % N]; s[i + 1] = h[(r + 1) % N * N + c] - h[(r + N - 1) % N * N + c]; sum += s[i] ** 2 + s[i + 1] ** 2; }
    const unit = 32 / Math.sqrt(sum / (N * N)); for (let i = 0; i < N * N; i++) for (let k = 0; k < 2; k++) data[i * 4 + n * 2 + k] = Math.max(0, Math.min(255, 128 + s[i * 2 + k] * unit)); // average slope = 1/4 of full scale
  });
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
let relief = null;

/** powder = shared deformation state; patch = true for the fine mesh that the skis dent. */
export function createSnowMaterial(sunDir, powder, patch = false, cut = false) {
  const material = new THREE.MeshLambertMaterial({ color: 0xffffff }); relief ||= reliefMap();
  material.customProgramCacheKey = () => (patch ? 'powder' : cut ? 'cut' : 'ground');
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, powder.uniforms, runUniforms, textures(), { noiseMap: { value: noiseMap }, reliefMap: { value: relief }, sunDir: { value: sunDir.clone().normalize() } });
    const dent = `uniform sampler2D deformMap; uniform vec4 hole; uniform highp sampler2D runMap; uniform vec4 runBox; uniform vec4 packed[${PACKED}]; uniform float packedHalf[${PACKED}];
      float trodden(vec2 p) { float t = 0.0; for (int i = 0; i < ${PACKED}; i++) { vec2 a = packed[i].xy, d = packed[i].zw - a; float l = length(p - a - d * clamp(dot(p - a, d) / max(dot(d, d), 0.01), 0.0, 1.0)); t = max(t, 1.0 - smoothstep(0.0, 1.5, l - packedHalf[i])); } return t; }
      vec4 runAt(vec2 p) { return textureLod(runMap, (p - runBox.xy) * runBox.zw, 0.0); }
      float fade(vec2 p) { return smoothstep(0.0, 5.0, min(min(p.x - hole.x, hole.z - p.x), min(p.y - hole.y, hole.w - p.y))); }
      float dent(vec2 p) { return (texture2D(deformMap, p / 64.0).r * 255.0 - 128.0) * 0.004; }
    `;
    shader.vertexShader = '#define OWN_GROUND\n' + dent + 'attribute float aLit; varying float vLie; attribute float aWood; varying float vWood; varying vec3 vAt; varying vec3 vUpN;\n' +
      shader.vertexShader
        .replace('#include <beginnormal_vertex>', patch ? `
          vec2 world = position.xz + centre, at = position.xz * 2.0 + 49.0;
          float ground = lay(at);
          vec3 objectNormal = normalize(vec3(lay(at - vec2(2.0, 0.0)) - lay(at + vec2(2.0, 0.0)), 2.0, lay(at - vec2(0.0, 2.0)) - lay(at + vec2(0.0, 2.0))));` : '#include <beginnormal_vertex>')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${patch ? 'transformed = vec3(world.x, ground + (dent(world) + mix(mix(0.3, 0.04, max(runAt(world).g, 0.0)), 0.02, trodden(world))) * fade(world), world.y);' : ''}
        vAt = transformed; vUpN = objectNormal; vWood = aWood;
        vLie = ${patch ? 'clamp(0.5 + (ground - (lay(at - vec2(10.0, 0.0)) + lay(at + vec2(10.0, 0.0)) + lay(at - vec2(0.0, 10.0)) + lay(at + vec2(0.0, 10.0))) / 4.0) * 0.8, 0.0, 1.0)' : 'aLit'};`);
    if (patch) shader.vertexShader = `uniform sampler2D heightMap; uniform vec2 centre;
      float lay(vec2 p) { // smooth lookup of the ground height picture
        ivec2 i = ivec2(clamp(p, 0.0, 97.999)); vec2 f = clamp(p, 0.0, 97.999) - vec2(i);
        return mix(mix(texelFetch(heightMap, i, 0).r, texelFetch(heightMap, i + ivec2(1, 0), 0).r, f.x), mix(texelFetch(heightMap, i + ivec2(0, 1), 0).r, texelFetch(heightMap, i + ivec2(1, 1), 0).r, f.x), f.y);
      }
    ` + shader.vertexShader;
    shader.fragmentShader = '#define OWN_GROUND\n#define SUNLIT sunlit\n#define SKYSEEN skySeen\n' + dent + SINKS + `uniform vec3 sunDir; varying float vWood; varying float vLie; varying vec3 vAt; varying vec3 vUpN;
      ${SNOWLINE}
      float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      uniform sampler2D noiseMap, reliefMap;
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); return textureLod(noiseMap, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 256.0, 0.0).r; }
      vec4 shape(vec2 uv, float pixel) { return textureLod(reliefMap, uv, max(0.0, log2(pixel * 512.0))) - 0.502; } // detail to suit the pixel, by hand: cheaper than the card's own way and safe inside an if
      vec3 acrossRun(vec2 p) { // metres across the run, and which way that grows. Blended by hand: the graphics card's own blending is too coarse for the ridges
        vec2 n = runBox.zw * vec2(textureSize(runMap, 0)), t = (p - runBox.xy) * n - 0.5; ivec2 i = ivec2(floor(t)); t -= floor(t);
        float a = texelFetch(runMap, i, 0).r, b = texelFetch(runMap, i + ivec2(1, 0), 0).r, c = texelFetch(runMap, i + ivec2(0, 1), 0).r, d = texelFetch(runMap, i + ivec2(1, 1), 0).r;
        return vec3(mix(mix(a, b, t.x), mix(c, d, t.x), t.y), mix(b - a, d - c, t.y) * n.x, mix(c - a, d - b, t.x) * n.y);
      }
      // where the ground is bare rock. rocks.js has the same sum, so boulders stand on it: change both or neither
      float rockAmount() { if (vUpN.y >= 0.87 || trodden(vAt.xz) > 0.5) return 0.0; float wob = noise(vAt.xz * 0.07) * 0.6 + noise(vAt.xz * 0.45) * 0.4; return 1.0 - smoothstep(0.66, 0.77, vUpN.y - (wob - 0.5) * 0.2); }
      uniform mediump sampler2DArray kitA, kitB; // the same rock picture as the boulders wear, laid on from three sides so steep faces are not smeared
      vec3 tilted(vec3 p, vec3 w, float lod) { vec3 t = vec3(0.0); vec2 b;
        if (w.x > 0.0) { b = textureLod(kitB, vec3(p.zy, ${layerIndex.rock}.0), lod).rg * 2.0 - 1.0; t += vec3(0.0, b.y, b.x) * w.x; }
        if (w.y > 0.0) { b = textureLod(kitB, vec3(p.xz, ${layerIndex.rock}.0), lod).rg * 2.0 - 1.0; t += vec3(b.x, 0.0, b.y) * w.y; }
        if (w.z > 0.0) { b = textureLod(kitB, vec3(p.xy, ${layerIndex.rock}.0), lod).rg * 2.0 - 1.0; t += vec3(b.x, b.y, 0.0) * w.z; }
        return t;
      }
      vec3 stoneAt(vec3 p, vec3 w, float lod) { vec3 c = vec3(0.0);
        if (w.x > 0.0) c += textureLod(kitA, vec3(p.zy, ${layerIndex.rock}.0), lod).rgb * w.x;
        if (w.y > 0.0) c += textureLod(kitA, vec3(p.xz, ${layerIndex.rock}.0), lod).rgb * w.y;
        if (w.z > 0.0) c += textureLod(kitA, vec3(p.xy, ${layerIndex.rock}.0), lod).rgb * w.z;
        return c * c;
      }
    ` + shader.fragmentShader
      .replace('#include <color_fragment>', `
        ${!cut ? '' : 'if (vAt.x > hole.x && vAt.x < hole.z && vAt.z > hole.y && vAt.z < hole.w) discard;'}
        vec2 at = vAt.xz, px = dFdx(at), py = dFdy(at); // how much ground one pixel covers
        float far = length(vViewPosition), foot = sqrt(length(px) * length(py)), det = px.x * py.y - px.y * py.x;
        vec4 lay = groundAt(at); float sunlit = smoothstep(-lay.b, lay.b, -lay.r), skySeen = lay.a * mix(0.72, 1.0, smoothstep(0.05, 0.5, vLie));
        float rock = rockAmount(); vec3 stone = vec3(0.135, 0.117, 0.102), crag = vec3(0.0);
        if (rock > 0.0) {
          float pix = sqrt(length(dFdx(vAt)) * length(dFdy(vAt))), near = 1.0 - smoothstep(0.12, 0.7, pix), ledge = 0.26; // (from afar: the same share of snow, evenly)
          stone *= 0.75 + 0.5 * noise(vec2(vAt.y * 0.35 + noise(at * 0.02) * 6.0, 1.0)); // beds of darker and lighter lava
          if (near > 0.0) {
            vec3 w = abs(normalize(vUpN)); w *= w; w = max(w - 0.16, 0.0); w /= w.x + w.y + w.z; float lod = log2(pix * 512.0);
            vec3 t1 = tilted((vAt + vec3(0.0, noise(at * 0.3) * 0.8, 0.0)) / 7.3, w, max(0.0, lod - 2.87)), t2 = vec3(0.0), fine = vec3(0.285, 0.27, 0.25); float close = 1.0 - smoothstep(0.03, 0.11, pix); // the small grain goes before its repeats could show
            if (close > 0.0) { vec3 c = stoneAt(vAt / 1.9, w, max(0.0, lod - 0.93)); fine = mix(fine, mix(c, c.g * vec3(1.05, 1.0, 0.93), 0.6), close); t2 = tilted(vAt / 1.9, w, max(0.0, lod - 0.93)) * close; }
            vec2 block = vec2(noise(at * 0.13 + vAt.y * 0.05), noise(at * 0.37 - vAt.y * 0.11)); // the cliff is broken into blocks that have slipped against each other
            float lift = vAt.y * 0.42 + sin(vAt.y * 0.9) * 0.3 + dot(at, vec2(0.07, -0.05)) + block.x * 2.2 + floor(block.y * 5.0) * 0.31 + t1.y * 0.8, bed = floor(lift), f = lift - bed;
            float strong = smoothstep(0.3, 0.7, noise(at * 0.17 + bed * 17.3)); // a shelf runs a few metres, then dies out
            float shelf = smoothstep(0.62, 0.78, f) * (1.0 - smoothstep(0.94, 1.0, f)) * strong, under = (1.0 - smoothstep(0.0, 0.13, f)) * strong;
            crag = (t1 * 1.8 + t2 * 1.1) * near; crag.y += (shelf * 0.55 - under * 0.5) * near;
            stone = mix(stone, fine * vec3(0.52, 0.45, 0.395) * (0.6 + 0.5 * block.x + 0.3 * block.y) * (stone.g / 0.117) * (1.0 - 0.55 * under), near);
            float lies = vUpN.y * 0.8 + t1.y * 0.55 + t2.y * 0.3 + shelf * 0.36 - under * 0.3 + (noise(vAt.xz * 0.23 + vAt.y * 0.19) - 0.5) * 0.5; // how level it is just here
            float crisp = clamp(pix * 1.2, 0.02, 0.3); ledge = mix(ledge, smoothstep(0.66 - crisp, 0.66 + crisp, lies), near);
            rock = mix(rock, smoothstep(0.5 - crisp - 0.04, 0.5 + crisp + 0.04, rock + (fine.g - 0.27 + t1.x * 0.5) * 1.4 - (lies - 0.6) * 0.25), near * step(rock, 0.999)); // a broken edge, not a fade
          }
          rock *= 1.0 - ledge; // snow caught on the shelves
        }
        vec4 run = runAt(at);
        float groom = max(run.g, 0.0) * (1.0 - rock), tracked = max(-run.g, 0.0) * (1.0 - rock);
        // crests high up are scoured by the wind; dips and sheltered woods keep it soft
        float scour = clamp(smoothstep(0.5, 0.72, vLie) * 0.7 + smoothstep(250.0, 700.0, vAt.y) * 0.5, 0.0, 1.0) * (1.0 - groom) * (1.0 - tracked * 0.7);
        float drifted = noise(at * 0.018) * 0.7 + noise(at * 0.11) * 0.3; // broad patches: older, denser snow is a little greyer
        vec3 snow = mix(vec3(0.67, 0.70, 0.735), vec3(0.775, 0.79, 0.805), drifted);
        snow = mix(snow, vec3(0.705, 0.725, 0.75), scour * 0.6);
        // -- the shape of the surface, as slopes: big drifts, small drifts, lumps, grain
        const mat2 WIND = mat2(0.8, -0.6, 0.6, 0.8), TURN = mat2(0.545, 0.838, -0.838, 0.545); // (slopes are turned back with the transpose: v * M)
        vec2 slope = vec2(0.0); // (each is left out once a pixel covers more ground than its bumps do)
        if (foot < 6.0) slope = shape(WIND * at / 83.0 + 0.37, foot / 83.0).rg * WIND * 0.34;
        if (foot < 1.6) slope += shape(WIND * at / 19.0, foot / 19.0).rg * WIND * mix(0.34, 0.8, scour);
        if (foot < 0.5) slope += shape(TURN * at / 6.7, foot / 6.7).ba * TURN * mix(0.26, 0.75, tracked);
        if (foot < 0.05) slope += shape(at / 1.13, foot / 1.13).ba * 0.3 * (1.0 - smoothstep(0.02, 0.05, foot));
        slope *= 1.0 - groom * 0.9;
        // -- groomed: corduroy, and the edge between one pass of the machine and the next. Real ridges are 2.6 cm apart and only show at your
        // feet; these are 11 cm (the owner wants grooming seen at a glance), and wider bands carry the look on where a pixel covers too much
        vec3 over = groom + tracked > 0.01 ? acrossRun(at) : vec3(0.0); float across = over.x, steep = length(over.yz), blur = abs(dot(over.yz, px)) + abs(dot(over.yz, py));
        float clean = 1.0 - smoothstep(0.12, 0.35, abs(steep - 1.0)); vec2 way = over.yz / max(steep, 1.0); // a metre across is a metre, except where one run's picture turns into another's: left smooth
        if (groom > 0.01) {
          float mine = groom * clean, pass = across / 5.6, lane = mod(floor(pass), 2.0) * 2.0 - 1.0, side = (fract(pass + 0.5) - 0.5) * 5.6; // side = metres from the nearest edge
          vec3 wide = vec3(0.112, 0.28, 0.8), seen = 1.0 - smoothstep(wide * 0.2, wide * 0.42, vec3(blur)); // each size melts away before it is narrower than about two pixels
          if (seen.z > 0.0) {
            vec3 much = seen * vec3(1.0, 1.0 - 0.8 * seen.x, 1.0 - 0.8 * seen.y), a = across * 6.2832 / wide;
            slope += way * dot(cos(a), much * vec3(0.45, 0.27, 0.15)) * mine; snow *= 1.0 + dot(sin(a), much * vec3(0.075, 0.055, 0.035)) * mine;
          }
          float sharp = (1.0 - smoothstep(0.08, 0.4, blur)) * smoothstep(0.15, 0.4, noise(at * 0.031)); // a low ridge of spilled snow along each edge
          slope += way * side * exp(-side * side * 60.0) * 2.4 * mine * sharp; snow *= 1.0 - 0.15 * exp(-side * side * 40.0) * mine * sharp;
          snow *= 1.0 + (lane * 0.045 * (1.0 - smoothstep(0.8, 2.5, blur)) + (noise(vec2(across * 4.1, 7.0)) + noise(vec2(across * 1.3, 3.0)) - 1.0) * 0.07 * (1.0 - smoothstep(0.1, 0.5, blur))) * mine; // the nap lies one way up the hill and the other way down
        }
        // -- skied out: old turns winding down, worn into soft ruts
        if (tracked > 0.01 && blur < 0.25) {
          float worn = 0.0, wall = 0.0;
          for (int k = 0; k < 5; k++) {
            float f = float(k), turn = run.b * cos(f * 2.4) + run.a * sin(f * 2.4), off = (f - 2.0) * 3.7 + turn * (1.7 + 0.5 * fract(f * 0.618));
            float e = across - off, d = abs(e) - 0.2, mine = 1.0 - smoothstep(0.03, 0.2 + blur, abs(d)); if (mine > worn) { worn = mine; wall = mine * (1.0 - mine) * sign(d) * sign(e); }
          }
          float shown = tracked * clean * (1.0 - smoothstep(0.08, 0.25, blur)) * smoothstep(0.35, 0.75, noise(at * 0.13)); // broken up where others have crossed
          slope += way * wall * 0.9 * shown; skySeen *= 1.0 - worn * shown * 0.12;
        }
        if (foot < 0.02) snow *= 1.0 + (noise(at * 23.0) + noise(at * 61.0) - 1.0) * 0.07 * (1.0 - smoothstep(0.008, 0.02, foot)); // clumped crystals
        diffuseColor.rgb = snow;
        if (rock > 0.0) { diffuseColor.rgb = mix(snow, stone, rock); slope *= 1.0 - rock; }
        float high = vAt.y + sinks(at), bare = far > 4000.0 ? 1.0 - smoothstep(-930.0, -560.0, high + noise(at / 900.0) * 160.0) : 0.0; // below about 3,000 ft the valleys and the dry plains to the east are snowless
        if (bare > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.085, 0.085, 0.055), vec3(0.15, 0.125, 0.085), noise(at / 2100.0)), bare * (1.0 - rock));
        // distant forest: beyond the last detailed trees the ground itself carries the canopy, clumped like tree crowns
        float wood = vWood * smoothstep(450.0, 1500.0, far) * (1.0 - rock);
        if (wood > 0.001) {
          float crowns = mix(noise(at / 13.0) * 0.6 + noise(at / 5.0) * 0.4, 0.5, smoothstep(1500.0, 4500.0, far)); // evens out before it can shimmer
          vec3 canopy = mix(mix(vec3(0.013, 0.019, 0.019), vec3(0.025, 0.034, 0.034), noise(at / 90.0)), ${SNOW_ON_TREES} * 0.5, max(snowLine(high) * 0.72, 0.045)); // (a dusting of snow greys it, even low down)
          diffuseColor.rgb = mix(diffuseColor.rgb, canopy, clamp(wood * (mix(0.55, 1.0, smoothstep(1500.0, 5000.0, far)) + 0.9 * smoothstep(0.25, 0.75, crowns)), 0.0, mix(0.93, 0.985, smoothstep(1500.0, 5000.0, far)))); // seen from afar, slopes of trees hide the snow between them
        }
        ${patch ? 'skySeen *= 1.0 - 0.42 * clamp(-dent(at) * 3.0, 0.0, 1.0) * fade(at); // less sky down in the trench' : ''}`)
      .replace('#include <normal_fragment_maps>', `
        {
          ${patch ? `vec2 dx = vec2(0.1, 0.0), dz = vec2(0.0, 0.1);
          slope += vec2(dent(at + dx) - dent(at - dx), dent(at + dz) - dent(at - dz)) / 0.2 * 1.3 * fade(at);` : ''}
          skySeen *= 1.0 - clamp(dot(slope, normalize(sunDir.xz)) * 0.55, -0.3, 0.3); // even in shade, the side towards the bright part of the sky is lighter
          normal = normalize(normal - (viewMatrix * vec4(vec3(slope.x, 0.0, slope.y) - crag * (0.25 + 0.75 * rock), 0.0)).xyz);
        }`)
      .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
        float white = (1.0 - rock) * (1.0 - min(wood * 1.2 + bare, 1.0));
        if (white > 0.0 && directLight.color.g > 0.001) {
          float facing = dot(normal, directLight.direction);
          reflectedLight.directDiffuse += directLight.color * BRDF_Lambert(diffuseColor.rgb) * (max(0.0, (facing + 0.18) / 1.18) - max(0.0, facing)) * 0.5 * vec3(0.9, 1.0, 1.12) * white; // light soaks through thin crests
          vec3 mid = normalize(geometryViewDir + directLight.direction); // smooth, packed or scoured snow shines when you look towards the sun along it
          float shine = pow(max(dot(normal, mid), 0.0), 22.0) * (0.03 + 0.97 * pow(1.0 - max(dot(geometryViewDir, mid), 0.0), 5.0)) * (0.5 + 0.9 * groom + 0.9 * scour);
          reflectedLight.directDiffuse += directLight.color * shine * white * 0.55;
          if (foot < 0.12) { // single flakes catching the sun: round, about a pixel, as dense near as far
            float cell = exp2(ceil(log2(max(foot * 4.0, 0.006)))); vec2 q = at / cell, id = floor(q) + cell * 977.0;
            float r1 = hash(id), r2 = hash(id + 19.7); vec2 off = (fract(q) - 0.25 - 0.5 * vec2(r1, r2)) * cell, dot2 = vec2(off.x * py.y - off.y * py.x, off.y * px.x - off.x * px.y) / (abs(det) + 1e-12); // in pixels
            float spot = 1.0 - smoothstep(0.3, 1.0, length(dot2));
            if (spot > 0.0) {
              vec3 flake = normalize(vec3(hash(id + 3.1) - 0.5, 0.42, hash(id + 7.3) - 0.5)), between = normalize(${conditions.night ? 'lampWay' : 'sunDir'} - normalize(vFogRay));
              float glint = smoothstep(0.985, 0.9985, dot(flake, between)) * spot * (1.0 - smoothstep(0.06, 0.12, foot)) * (1.0 - 0.5 * groom);
              reflectedLight.directDiffuse += directLight.color * mix(vec3(1.0), 0.5 + vec3(r1, r2, fract(r1 + r2 * 3.0)), 0.3) * glint * ${conditions.night ? 0.5 : 1.6} * white; // ice splits the light a little
            }
          }
        }`);
  };
  return material;
}
