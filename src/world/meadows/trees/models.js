// What the trees look like: their needle texture, painted in code, and the materials for close and far trees.
import * as THREE from 'three';
import { hash } from './forest.js';
import { KINDS, conifer, farTree } from './shapes.js';
import { LEVELS, FULL_IN, FULL_OUT, NEAR_IN, NEAR_OUT } from './levels.js';

/** One bough seen from above: a stem, side twigs angled forward, and thousands of short needles. */
function boughTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); let k = 0; const rnd = () => hash(k++, 91, 2);
  const twigs = [];
  for (let i = 0; i < 58; i++) {
    const u = 16 + i * 16, side = i % 2 ? 1 : -1, out = 232 * Math.sin(Math.PI * (0.1 + 0.86 * u / 1024)) * (0.6 + 0.4 * rnd());
    twigs.push([u, 256, u + 70 + rnd() * 60, 256 + side * out]);
  }
  twigs.push([700, 256, 1012, 256]);
  g.lineCap = 'round';
  const stroke = (colour, width, ax, ay, bx, by) => { g.strokeStyle = colour; g.lineWidth = width; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); };
  stroke('#2b2119', 9, 0, 256, 900, 256);
  for (const [ax, ay, bx, by] of twigs) {
    stroke('#2b2119', 4, ax, ay, bx, by);
    const along = Math.atan2(by - ay, bx - ax), count = Math.hypot(bx - ax, by - ay) * 0.85;
    for (let n = 0; n < count; n++) {
      const t = rnd(), x = ax + (bx - ax) * t, y = ay + (by - ay) * t, a = along + (rnd() < 0.5 ? -1 : 1) * (0.55 + rnd() * 0.7), l = 11 + rnd() * 17;
      stroke(`hsl(${108 + rnd() * 42},${18 + rnd() * 20}%,${10 + 15 * t + rnd() * 11}%)`, 2.6 + rnd() * 1.6, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l);
    }
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.premultiplyAlpha = true;
  // the average needle colour, so the plain far shapes match the textured near ones
  const d = g.getImageData(0, 0, 1024, 512).data, sum = [0, 0, 0]; let weight = 0;
  const linear = new THREE.Color();
  for (let i = 0; i < d.length; i += 4 * 7) if (d[i + 3] > 100) { linear.setRGB(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, THREE.SRGBColorSpace); sum[0] += linear.r; sum[1] += linear.g; sum[2] += linear.b; weight++; }
  return { tex, average: sum.map(v => v / weight) };
}

// Detail levels overlap and swap pixel by pixel (screen-door dithering), so there is never a pop.
const DITHER = 'float h = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (h >= vFade.x || h < vFade.y) discard;';
const tint = at => `float one = fract(sin(dot(${at}, vec2(12.9898, 78.233))) * 43758.5453);
  vTint = mix(vec3(0.82, 0.92, 0.96), vec3(1.16, 1.08, 0.86), one) * (0.82 + 0.36 * fract(one * 7.13));`;
const vec3 = c => `vec3(${c.map(v => v.toFixed(4)).join(', ')})`;
const n1 = v => v.toFixed(3);
// light both faces like the outside of the crown
const OUTSIDE = ['#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'];

/** Far squares: how each tree thins out and the rest widen to cover, before the next coarser square takes over. Written from
 *  LEVELS, and the same for every square, so a tree looks alike whichever square is drawing it. */
function thinning() {
  return Object.values(LEVELS).filter(L => L.child).map(L => {
    const fine = LEVELS[L.child];
    return `{ float s = smoothstep(${n1(L.split * 0.65)}, ${n1(L.split)}, d); if (iB.y >= ${n1(L.keep)}) gone = max(gone, s); wide *= 1.0 + ${n1(Math.sqrt(fine.keep / L.keep) - 1)} * s; }`;
  }).join('\n');
}

export function createTreeModels() {
  const { tex, average } = boughTexture();
  const shapes = KINDS.map((_, i) => conifer(i)), simple = KINDS.map((_, i) => conifer(i, true)), far = [0, 1, 2].map(farTree);

  const nearMaterial = (fadeIn, fadeOut) => {
    const near = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.4, side: THREE.DoubleSide, alphaToCoverage: true });
    near.customProgramCacheKey = () => `tree${fadeIn}${fadeOut}`;
    near.onBeforeCompile = sh => {
      sh.vertexShader = 'attribute float aShade; varying float vShade; varying vec3 vTint; varying vec2 vFade; varying float vClose;\n' + sh.vertexShader
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vShade = aShade; ${tint('instanceMatrix[3].xz')}
          float d = length(cameraPosition.xz - instanceMatrix[3].xz);
          vFade = vec2(${fadeIn}, ${fadeOut});`)
        .replace('#include <project_vertex>', '#include <project_vertex>\nvClose = -mvPosition.z;');
      sh.fragmentShader = 'varying float vShade; varying vec3 vTint; varying vec2 vFade; varying float vClose; float treeEdge;\n' + sh.fragmentShader
        .replace('#include <map_fragment>', `
          ${DITHER}
          if (vClose < 1.2 + 3.0 * h) discard; // boughs melt away instead of filling the lens
          treeEdge = 1.0;
          if (vMapUv.x < -1.5) diffuseColor.rgb = ${vec3(average)} * vShade * vTint * 0.8;
          else if (vMapUv.x < -0.5) diffuseColor.rgb = vec3(0.045, 0.032, 0.025) * vShade;
          else {
            vec4 leaf = texture2D(map, vMapUv);
            vec2 dx = dFdx(vMapUv * vec2(1024.0, 512.0)), dy = dFdy(vMapUv * vec2(1024.0, 512.0));
            float a = leaf.a * (1.0 + 0.25 * max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy))))); // small copies thin out; put the body back
            treeEdge = clamp((a - 0.4) / max(fwidth(a), 0.001) + 0.5, 0.0, 1.0);
            diffuseColor = vec4(leaf.rgb / max(leaf.a, 0.25) * vShade * vTint * 1.7, a);
          }`)
        .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a = treeEdge; // coverage for smooth edges')
        .replace(...OUTSIDE);
    };
    return near;
  };
  const near = nearMaterial('1.01', `smoothstep(${n1(FULL_IN)}, ${n1(FULL_OUT)}, d)`);
  const mid = nearMaterial(`smoothstep(${n1(FULL_IN)}, ${n1(FULL_OUT)}, d)`, `smoothstep(${n1(NEAR_IN)}, ${n1(NEAR_OUT)}, d)`);
  const nearDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.4 });

  const distant = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  distant.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute vec4 iA; attribute vec4 iB; attribute float aShade; varying float vShade; varying vec3 vTint; varying vec2 vFade;\n' + sh.vertexShader
      .replace('#include <beginnormal_vertex>', `float cs = cos(iB.z), sn = sin(iB.z);
        vec3 objectNormal = vec3(cs * normal.x + sn * normal.z, normal.y, cs * normal.z - sn * normal.x);`)
      .replace('#include <begin_vertex>', `float d = length(cameraPosition.xz - iA.xz); ${tint('iA.xz')}
        float gone = 0.0, wide = 1.0;
        ${thinning()}
        float girth = iB.w < 0.5 ? 1.0 : iB.w < 1.5 ? 0.85 : 1.17;
        float across = max(iB.x * girth * wide, d * 0.0028); // never thinner than about a pixel, or it sparkles
        float shown = (1.0 - gone) * step(${n1(NEAR_IN)}, d);
        vec3 transformed = iA.xyz + vec3((cs * position.x + sn * position.z) * across, position.y * iA.w, (cs * position.z - sn * position.x) * across) * shown;
        vShade = aShade; vFade = vec2(smoothstep(${n1(NEAR_IN)}, ${n1(NEAR_OUT)}, d), 0.0);`);
    sh.fragmentShader = 'varying float vShade; varying vec3 vTint; varying vec2 vFade;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `${DITHER}\ndiffuseColor.rgb = ${vec3(average)} * vShade * vTint * 1.45;`)
      .replace(...OUTSIDE);
  };
  return { shapes, simple, far, near, mid, nearDepth, distant };
}
