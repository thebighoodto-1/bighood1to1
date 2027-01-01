// What the trees look like: needles and snow painted in code, and the materials for close and far trees.
import * as THREE from 'three';
import { hash } from './forest.js';
import { KINDS, conifer, farTree } from './shapes.js';
import { THINNING, goneGlsl, FULL_IN, FULL_OUT, NEAR_IN, NEAR_OUT } from './levels.js';
import { SNOWLINE, SNOW_ON_TREES } from './snowline.js';

export const VARIANTS = 2; // individuals of each kind close up
/** Set each frame: seconds, and how hard the wind blows (0..1). */
export const treeWind = { value: new THREE.Vector2(0, 0) };

const SIZE = 1024;
/** Top half: one bough seen from above, twigs angled forward with gaps of daylight between. Bottom half: the curtain of twigs under it. */
function needleTexture() {
  const c = document.createElement('canvas'); c.width = c.height = SIZE; const g = c.getContext('2d', { willReadFrequently: true }); let k = 0; const rnd = () => hash(k++, 91, 2);
  g.lineCap = 'round';
  const stroke = (colour, width, ax, ay, bx, by) => { g.strokeStyle = colour; g.lineWidth = width; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); };
  const needles = (ax, ay, bx, by, thick, tip) => { // dark underneath first, then lit ones on top, yellower where they are young
    const long = Math.hypot(bx - ax, by - ay), along = Math.atan2(by - ay, bx - ax);
    for (const layer of [0, 1]) for (let n = 0; n < long * thick; n++) {
      const t = rnd(), x = ax + (bx - ax) * t, y = ay + (by - ay) * t, a = along + (rnd() < 0.5 ? -1 : 1) * (0.35 + rnd() * 0.5), l = 6 + rnd() * 7;
      stroke(layer ? `hsl(${56 + rnd() * 36 - tip * t * 8},${14 + rnd() * 14}%,${19 + 12 * t * tip + rnd() * 17}%)` : `hsl(${75 + rnd() * 35},16%,${9 + rnd() * 9}%)`, 1.1 + rnd() * 0.8, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l);
    }
  };
  const twig = (ax, ay, bx, by, size) => {
    const long = Math.hypot(bx - ax, by - ay), along = Math.atan2(by - ay, bx - ax);
    stroke('#33281f', 1.4 + size * 2.2, ax, ay, bx, by);
    if (size > 0.6) for (let d = 26 + rnd() * 16, side = 1; d < long - 10; d += 20 + rnd() * 20, side = -side) {
      const x = ax + (bx - ax) * d / long, y = ay + (by - ay) * d / long, l = (long - d) * (0.3 + rnd() * 0.16) + 14, a = along + side * (0.55 + rnd() * 0.4);
      twig(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, 0.4);
    }
    needles(ax, ay, bx, by, 0.95, 1);
  };
  g.save(); g.beginPath(); g.rect(0, 0, SIZE, 510); g.clip();
  for (let i = 0; i < 26; i++) {
    const u = 10 + i * 34 + rnd() * 14, side = i % 2 ? 1 : -1, out = 236 * Math.sin(Math.PI * (0.14 + 0.86 * u / SIZE)) * (0.5 + 0.5 * rnd());
    twig(u, 256, Math.min(985, u + out * (0.6 + rnd() * 0.5)), 256 + side * out, 1);
  }
  twig(0, 256, 1000, 256, 1);
  g.restore(); g.save(); g.beginPath(); g.rect(0, 516, SIZE, 508); g.clip();
  for (let i = 0; i < 40; i++) {
    const x = 12 + i * 25 + rnd() * 16, l = (210 + rnd() * 250) * Math.min(1, 0.45 + x / 400) * Math.max(0, 1 - (x / 1000) ** 3) + 12, sway = (rnd() - 0.2) * 90;
    twig(x, 516, Math.min(1000, x + sway), 516 + l, l > 120 && rnd() < 0.5 ? 1 : 0.5);
  }
  for (let i = 0; i < 2; i++) twig(0, 522 + i * 8, 990, 524 + i * 10, 0.5);
  g.restore();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.premultiplyAlpha = true;
  // the average needle colour, so the plain far shapes match the textured near ones
  const d = g.getImageData(0, 0, SIZE, 512).data, sum = [0, 0, 0]; let weight = 0;
  const linear = new THREE.Color();
  for (let i = 0; i < d.length; i += 4 * 7) if (d[i + 3] > 100) { linear.setRGB(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, THREE.SRGBColorSpace); sum[0] += linear.r; sum[1] += linear.g; sum[2] += linear.b; weight++; }
  return { tex, average: sum.map(v => v / weight) };
}

/** Soft repeating blotches whose values are spread evenly from 0 to 1, so "snow where the blotch is below x" covers exactly the share x. */
function clumpTexture() {
  const N = 128, raw = new Float32Array(N * N), cell = (x, y, p, k) => { const i = Math.floor(x), j = Math.floor(y), s = t => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), h = (a, b) => hash(((a % p) + p) % p, ((b % p) + p) % p, k); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) raw[y * N + x] = cell(x / 8, y / 8, 16, 41) * 0.62 + cell(x / 3.2, y / 3.2, 40, 42) * 0.38;
  const order = Array.from(raw.keys()).sort((a, b) => raw[a] - raw[b]), data = new Uint8Array(N * N); order.forEach((at, i) => { data[at] = i / order.length * 255; });
  const t = new THREE.DataTexture(data, N, N, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

// Detail levels overlap and swap pixel by pixel (screen-door dithering), so there is never a pop.
const DITHER = 'float h = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (h >= vFade.x || h < vFade.y) discard;';
const vec3 = c => `vec3(${c.map(v => v.toFixed(4)).join(', ')})`;
const n1 = v => v.toFixed(3);
/** Each tree's own colour, and how snowed-in this part of it is: by its real height, a little more or less from tree to tree. */
const tint = (at, y) => `float one = fract(sin(dot(${at}, vec2(12.9898, 78.233))) * 43758.5453);
  vTint = mix(vec3(0.82, 0.96, 1.02), vec3(1.06, 1.03, 0.92), one) * (0.80 + 0.40 * fract(one * 7.13));
  vSnow = pow(snowLine(${y}), mix(0.75, 1.3, fract(one * 3.7)));`;
const PARS = 'varying float vShade; varying vec3 vTint; varying float vSnow;\n';
const VERTEX = `attribute float aShade; varying vec2 vFade; ${SNOWLINE}\n` + PARS;
/** Share of a surface the snow covers: `up` = 1 facing the sky, 0 underneath. */
const COVER = `float coverOf(float up) { return vSnow * (0.42 + 0.58 * up) * (0.72 + 0.28 * min(vShade * 1.2, 1.0)); }
  float meanCover(float c) { float x = c * 1.25; return x < 0.25 ? 2.0 * x * x : x < 1.0 ? x - 0.125 : 1.0 - 2.0 * (1.25 - x) * (1.25 - x); } // what the blotches average to, for trees too far to show them
  vec3 frosted(vec3 needles) { needles = mix(vec3(dot(needles, vec3(0.3, 0.6, 0.1))), needles, 0.9) * vec3(0.93, 1.02, 0.98); // real conifers are a dark, greyish olive
    return mix(needles, vec3(0.30, 0.34, 0.37) * vShade, vSnow * 0.35); } // rime on the needles themselves
  const vec3 SNOW = ${SNOW_ON_TREES};
`;
const GAIN = '1.25';
/** A needle spray with soft edges at any distance. Snow fills in its gaps. */
const leaf = (snow) => `vec4 leaf = texture2D(map, vMapUv);
            vec2 dx = dFdx(vMapUv) * ${SIZE}.0, dy = dFdy(vMapUv) * ${SIZE}.0;
            float fine = max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy))));
            float a = leaf.a * (1.0 + 0.25 * fine); // small copies thin out; put the body back
            diffuseColor.rgb = frosted(leaf.rgb / max(leaf.a, 0.25) * vShade * vTint * ${GAIN});
            ${snow}
            treeEdge = clamp((a - 0.4) / max(fwidth(a), 0.001) + 0.5, 0.0, 1.0);
            diffuseColor.a = a;`;
/** Each tree changes over at its own distance within the band, and quickly, so only a few are ever mid-change. */
const swap = (a, b) => `smoothstep(-2.5, 2.5, d - mix(${n1(a + 2.5)}, ${n1(b - 2.5)}, one))`;
// both faces of a bough are lit by the way the bough lies, not by which side we see
const OUTSIDE = ['#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'];
/** Needles let light through: a soft edge to the shade, and a glow when the sun is behind them. Snow scatters it round further. */
const THROUGH = ['#include <lights_fragment_begin>', `#include <lights_fragment_begin>
  { float facing = dot(normal, directLight.direction), soft = max(0.0, (facing + 0.45) / 1.45) - max(0.0, facing);
    float back = max(0.0, -dot(geometryViewDir, directLight.direction)), glow = back * back * back * back * max(0.0, 0.6 - facing) * 0.9 * (1.0 - treeSnow);
    reflectedLight.directDiffuse = (reflectedLight.directDiffuse + directLight.color * BRDF_Lambert(diffuseColor.rgb) * (soft * mix(0.55, 0.8, treeSnow) + glow)) * TREE_SUN;
    irradiance *= mix(TREE_SKY * (0.25 + 0.75 * vShade), 0.55 + 0.35 * vShade, treeSnow); } // little sky gets in between the boughs`];
/** Snow up close lies in lumps, rounded off at the edge of each patch. */
const LUMPS = `\nif (treeSnow > 0.05 && vClose < 30.0) {
  float high = treeSnow * (0.035 + 0.05 * texture2D(clumps, vSpot.xy * 0.43 + vSpot.z).r) * (1.0 - smoothstep(14.0, 30.0, vClose));
  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), rx = cross(sy, normal), ry = cross(normal, sx); float det = dot(sx, rx);
  vec3 tipped = normalize(abs(det) * normal - sign(det) * (dFdx(high) * rx + dFdy(high) * ry)); normal = normalize(mix(normal, tipped, 0.75)); }`;
/** Share of the sun that gets past a tree's own boughs, where no shadow map is there to work it out. */
const OPEN = { full: 0.78, mid: 0.74, tiers: 0.62, plain: 0.6 }, SKY = { full: 0.8, mid: 0.75, tiers: 0.7, plain: 0.6 }; // (and of the sky)

/** Far trees vanish one by one with distance, and the rest widen a little to cover. The same for every square, so a tree
 *  looks alike whichever square is drawing it. */
const thinning = () => THINNING.map(t => `gone = max(gone, ${goneGlsl(t, 'iB.y')}); wide *= 1.0 + ${n1((t.fine / t.keep) ** 0.34 - 1)} * smoothstep(${n1(t.from)}, ${n1(t.to)}, d);`).join('\n');

export function createTreeModels() {
  const { tex, average } = needleTexture(), clumps = { value: clumpTexture() };
  const shapes = KINDS.flatMap((_, i) => Array.from({ length: VARIANTS }, (_, v) => conifer(i, false, v))), simple = KINDS.map((_, i) => conifer(i, true)), far = [0, 1, 2, 3].map(farTree);

  const nearMaterial = (fadeIn, fadeOut, full) => {
    const near = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.4, side: THREE.DoubleSide, alphaToCoverage: true });
    near.customProgramCacheKey = () => `tree${fadeIn}${fadeOut}`;
    near.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { clumps, treeWind });
      sh.vertexShader = VERTEX + 'uniform vec2 treeWind; varying float vClose; varying vec3 vSpot;\n' + sh.vertexShader
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float d = length(cameraPosition.xz - instanceMatrix[3].xz), tall = instanceMatrix[1].y;
          ${tint('instanceMatrix[3].xz', 'instanceMatrix[3].y + position.y * tall')}
          vShade = aShade; vFade = vec2(${fadeIn}, ${fadeOut});
          vSpot = vec3(position.xz * tall, one * 17.0) + vec3(0.37, -0.51, 0.0) * position.y * tall;
          float out2 = dot(position.xz, position.xz);
          transformed.y -= vSnow * out2 * 0.5; // loaded boughs sag
          ${full ? `float gust = treeWind.y * (1.0 - smoothstep(25.0, 50.0, d)), phase = treeWind.x * 1.7 + one * 40.0;
          transformed.xz += vec2(sin(phase), cos(phase * 0.83)) * gust * (0.006 * position.y * position.y);
          transformed.y += sin(phase * 2.3 + position.x * 30.0 + position.y * 20.0) * gust * out2 * 0.15 * (1.0 - 0.7 * vSnow);` : ''}`)
        .replace('#include <project_vertex>', '#include <project_vertex>\nvClose = -mvPosition.z;');
      sh.fragmentShader = `#define TREE_SUN ${n1(full ? OPEN.full : OPEN.mid)}\n#define TREE_SKY ${n1(full ? SKY.full : SKY.mid)}\n` + PARS + 'varying vec2 vFade; varying float vClose; varying vec3 vSpot; uniform sampler2D clumps; float treeEdge; float treeSnow;\n' + COVER + sh.fragmentShader
        .replace('#include <map_fragment>', `
          ${DITHER}
          float melt = smoothstep(1.0, 3.2, vClose); if (melt < 0.02) discard; // boughs melt away instead of filling the lens
          treeEdge = 1.0; treeSnow = 0.0;
          float clump = vSnow > 0.0 ? texture2D(clumps, vSpot.xy * 0.16 + vSpot.z).r : 1.0;
          if (vMapUv.x < -1.5) { treeSnow = smoothstep(clump, clump + 0.3, vSnow * 0.45) * 0.4; diffuseColor.rgb = ${vec3(average)} * vShade * vTint * 0.6; }
          else if (vMapUv.x < -0.5) { float ridges = abs(fract(vMapUv.y * 9.0 + vSpot.y * 0.3) - 0.5); treeSnow = smoothstep(0.75, 1.0, vSnow * (1.3 - clump)) * 0.8; diffuseColor.rgb = mix(vec3(0.075, 0.058, 0.045), vec3(0.17, 0.145, 0.12), ridges) * vShade; }
          else {
            bool curtain = vMapUv.y < 0.5; float up = curtain ? 0.55 * vMapUv.y * 2.0 : gl_FrontFacing ? 1.0 : 0.12;
            ${leaf(`if (vSnow > 0.0) {
              float cover = coverOf(up) * 1.25; treeSnow = smoothstep(clump, clump + 0.25, cover);
              float rim = curtain ? 1.0 : smoothstep(0.0, 0.07, min(vMapUv.y - 0.5, 1.0 - vMapUv.y)) * smoothstep(1.0, 0.93, vMapUv.x); // stay clear of the card's own edge
              float body = textureLod(map, vMapUv, fine + 3.5).a; a = max(a, treeSnow * smoothstep(0.12, 0.5, body) * rim * (curtain ? 0.9 : 1.3));
            }`)}
            if (!curtain && !gl_FrontFacing) diffuseColor.rgb *= 0.62;
          }
          diffuseColor.rgb = mix(diffuseColor.rgb, SNOW * (0.72 + 0.28 * min(1.0, vShade)) * (0.86 + 0.2 * (1.0 - clump)), treeSnow);`)
        .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a = treeEdge * melt; // coverage for smooth edges')
        .replace(OUTSIDE[0], OUTSIDE[1] + (full ? LUMPS : '')).replace(...THROUGH);
    };
    return near;
  };
  const near = nearMaterial('1.01', swap(FULL_IN, FULL_OUT), true);
  const mid = nearMaterial(swap(FULL_IN, FULL_OUT), swap(NEAR_IN, NEAR_OUT));
  const nearDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.4 });
  nearDepth.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', 'if (vMapUv.x < -0.5) diffuseColor.a = 1.0; // trunk and heart are solid\n#include <alphatest_fragment>'); };

  // plain shapes have no holes and never cross-fade, so they get a solid material the graphics card can rush through
  const distantMaterial = plain => {
  const distant = new THREE.MeshLambertMaterial(plain ? {} : { map: tex, alphaTest: 0.4, side: THREE.DoubleSide, alphaToCoverage: true });
  distant.customProgramCacheKey = () => `far${plain}`;
  distant.onBeforeCompile = sh => {
    if (!plain) sh.uniforms.clumps = clumps;
    sh.vertexShader = VERTEX + `attribute vec4 iA; attribute vec4 iB; ${plain ? '' : 'varying vec3 vSpot;'}\n` + sh.vertexShader
      .replace('#include <beginnormal_vertex>', `float cs = cos(iB.z), sn = sin(iB.z);
        vec3 objectNormal = vec3(cs * normal.x + sn * normal.z, normal.y, cs * normal.z - sn * normal.x);`)
      .replace('#include <begin_vertex>', `float d = length(cameraPosition.xz - iA.xz); ${tint('iA.xz', 'iA.y + position.y * iA.w')}
        float gone = 0.0, wide = 1.0;
        ${thinning()}
        float girth = iB.w < 0.5 ? 1.0 : iB.w < 1.5 ? 0.85 : 1.17;
        float across = max(iB.x * girth * wide, d * 0.0028); // never thinner than about a pixel, or it sparkles
        float shown = (1.0 - gone) * step(${n1(NEAR_IN)}, d);
        vec3 transformed = iA.xyz + vec3((cs * position.x + sn * position.z) * across, position.y * iA.w, (cs * position.z - sn * position.x) * across) * shown;
        vShade = aShade; vFade = vec2(${swap(NEAR_IN, NEAR_OUT)}, 0.0);${plain ? '' : ' vSpot = vec3(position.xz * across, one * 17.0) + vec3(0.37, -0.51, 0.0) * position.y * iA.w;'}`);
    const white = 'diffuseColor.rgb = mix(diffuseColor.rgb, SNOW * (0.72 + 0.28 * min(1.0, vShade)) * 0.96, treeSnow);';
    sh.fragmentShader = `#define TREE_SUN ${n1(plain ? OPEN.plain : OPEN.tiers)}\n#define TREE_SKY ${n1(plain ? SKY.plain : SKY.tiers)}\n` + PARS + 'float treeSnow;\n' + COVER + (plain ? sh.fragmentShader
      .replace('#include <map_fragment>', `treeSnow = meanCover(coverOf(0.62)); diffuseColor.rgb = frosted(${vec3(average)} * vShade * vTint * 0.8); ${white}`)
      : 'varying vec2 vFade; varying vec3 vSpot; uniform sampler2D clumps; float treeEdge;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `${DITHER}
        treeEdge = 1.0;
        if (vMapUv.x < -0.5) { treeSnow = meanCover(coverOf(0.1)) * 0.3; diffuseColor.rgb = ${vec3(average)} * vShade * vTint * 0.75; }
        else { ${leaf('treeSnow = 0.0; if (vSnow > 0.0) { float clump = texture2D(clumps, vSpot.xy * 0.16 + vSpot.z, -1.5).r; treeSnow = smoothstep(clump, clump + 0.3, coverOf(gl_FrontFacing ? 0.9 : 0.3) * 1.3); a = max(a, treeSnow * smoothstep(0.1, 0.45, textureLod(map, vMapUv, fine + 3.0).a)); }')} }
        ${white}`)
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a = treeEdge;'));
    sh.fragmentShader = sh.fragmentShader.replace(...OUTSIDE).replace(...THROUGH);
  };
  return distant;
  };
  return { shapes, simple, far, near, mid, nearDepth, distant: distantMaterial(false), solid: distantMaterial(true) };
}
