// Tree shadows. The trees you see are not the ones that cast: each big shadow picture gets its own set of plain solid trees,
// laid out only when it is redrawn. So shadows never come and go with the view, hold still while boughs sway, and cost little.
import * as THREE from 'three';
import { STRIDE, hash } from './forest.js';
import { KINDS } from './shapes.js';

export const NEAR_LAYER = 2, FAR_LAYER = 3; // camera layers: what casts into the near and the far picture
const REACH = 640, lists = { now: [] }, corner = new WeakMap();

/** Whorls of pointed boughs round a trunk, all solid: seen from the sun it has a fir's ragged outline. */
function caster(tiers, boughs, rough) {
  const pos = []; let k = 0; const rnd = () => hash(k++, 3, 17), { girth, slim } = KINDS[0];
  for (let t = 0; t < tiers; t++) {
    const f = t / tiers, y = 0.08 + 0.9 * f, n = f > 0.7 ? boughs - 2 : boughs;
    for (let b = 0; b < n; b++) {
      const a = (b + rnd() * 0.7) / n * 6.283 + t * 2.4, len = (girth * (1 - f) ** 0.8 + 0.014) * (0.75 + 0.45 * rnd()), c = Math.cos(a), s = Math.sin(a), w = len * 0.3, r = len * 0.35;
      if (rough) pos.push(0, y + len * 0.5, 0, c * len * 0.8 - s * len * 0.62, y - len * 0.3, s * len * 0.8 + c * len * 0.62, c * len * 0.8 + s * len * 0.62, y - len * 0.3, s * len * 0.8 - c * len * 0.62);
      else pos.push(0, y + len * 0.12, 0, c * r - s * w, y - len * 0.05, s * r + c * w, c * len, y - len * 0.3, s * len, 0, y + len * 0.12, 0, c * len, y - len * 0.3, s * len, c * r + s * w, y - len * 0.05, s * r - c * w);
    }
  }
  for (const [a, b] of [[0, 2.1], [1.57, 3.67]]) { const r = 0.028; pos.push(Math.cos(a) * r, -0.03, Math.sin(a) * r, Math.cos(b + 1) * r, -0.03, Math.sin(b + 1) * r, 0, 0.9, 0); } // trunk
  for (let i = 0; i < pos.length; i++) if (i % 3 !== 1) pos[i] *= slim;
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return g;
}

/** Trees for one shadow picture; `lay` fills it with every tree in the squares that touch the circle. */
function casters(tiers, boughs, most, layer, rough) {
  const geo = caster(tiers, boughs, rough), data = new THREE.InstancedInterleavedBuffer(new Float32Array(most * STRIDE), STRIDE); data.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('iA', new THREE.InterleavedBufferAttribute(data, 4, 0)); geo.setAttribute('iB', new THREE.InterleavedBufferAttribute(data, 4, 4)); geo.instanceCount = 1;
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depth.onBeforeCompile = sh => { sh.vertexShader = 'attribute vec4 iA; attribute vec4 iB;\n' + sh.vertexShader.replace('#include <begin_vertex>', `float cs = cos(iB.z), sn = sin(iB.z);
    vec3 transformed = iA.xyz + vec3((cs * position.x + sn * position.z) * iB.x, position.y * iA.w, (cs * position.z - sn * position.x) * iB.x);`); };
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); mesh.customDepthMaterial = depth;
  mesh.castShadow = true; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.layers.set(layer);
  mesh.userData.lay = (x, z, radius) => {
    let n = 0;
    for (const t of lists.now) {
      if (!t.length) continue;
      let c = corner.get(t); if (!c) corner.set(t, c = [Math.floor(t[0] / 128) * 128, Math.floor(t[2] / 128) * 128]);
      if (Math.hypot(Math.max(c[0] - x, 0, x - c[0] - 128), Math.max(c[1] - z, 0, z - c[1] - 128)) > radius || (n + t.length) > data.array.length) continue;
      data.array.set(t, n); n += t.length;
    }
    geo.instanceCount = n / STRIDE; data.clearUpdateRanges(); data.addUpdateRange(0, n); data.needsUpdate = true; mesh.visible = n > 0; return n / STRIDE;
  };
  return mesh;
}
/** The same stand-in as plain geometry, so the pictures of trees can be shaded just as the real ones are. */
export function standIn() { const g = new THREE.BufferGeometry().copy(caster(15, 8)), n = g.attributes.position.count; g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2).fill(-1), 2)); return g; }
/** Made once; shadows.js puts them in the scene and lays them out. */
export const treeCasters = { [NEAR_LAYER]: casters(15, 8, 4000, NEAR_LAYER), [FAR_LAYER]: casters(4, 4, 22000, FAR_LAYER, true) };
/** How many squares of trees are known; when it changes, more forest has arrived. */
export const treesKnown = () => lists.now.length;

export const createTreeShade = () => ({ reach: REACH, update(eye, focus, around) { lists.now = around; } });
