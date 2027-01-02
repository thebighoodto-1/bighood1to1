// Deep snow around the skier: a finely divided patch of ground that the skis press grooves and banks into.
import * as THREE from 'three';

const WINDOW = 64, TEX = 512, TEXEL = WINDOW / TEX; // metres and texels of remembered snow
const SIZE = 48, RECENTRE = 6, HEIGHTS = SIZE * 2 + 3; // a height every 0.5 m
const FLAT = 128, UNIT = 0.004; // one texel level = 4 mm
export const FLUFF = 0.3; // loose snow sitting on the packed base the skis ride on

export function createPowderState() {
  const data = new Uint8Array(TEX * TEX).fill(FLAT);
  const map = new THREE.DataTexture(data, TEX, TEX, THREE.RedFormat, THREE.UnsignedByteType);
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true;
  const heights = new Float32Array(HEIGHTS * HEIGHTS), heightMap = new THREE.DataTexture(heights, HEIGHTS, HEIGHTS, THREE.RedFormat, THREE.FloatType);
  // shared with the terrain shader: the deformation picture and the square the patch replaces
  return { data, map, heights, heightMap, uniforms: { deformMap: { value: map }, heightMap: { value: heightMap }, centre: { value: new THREE.Vector2() }, hole: { value: new THREE.Vector4(1e9, 1e9, -1e9, -1e9) } } };
}

/** Grid lines 12.5 cm apart near the skier, widening toward the edge where the difference cannot be seen. */
function lines() {
  const out = [0]; let u = 0;
  while (u < SIZE / 2) { u = Math.min(SIZE / 2, u + (u < 11 ? 0.125 : Math.min(0.6, 0.125 + (u - 11) * 0.06))); out.push(u); }
  return [...out.slice(1).reverse().map(v => -v), ...out];
}

export function createPowder(scene, world, material, state) {
  const { data, map, uniforms, heights, heightMap } = state, axis = lines(), N = axis.length;
  const pos = new Float32Array(N * N * 3), up = new Float32Array(N * N * 3), idx = new Uint32Array((N - 1) * (N - 1) * 6);
  for (let r = 0, i = 0; r < N; r++) for (let c = 0; c < N; c++, i++) { pos[i * 3] = axis[c]; pos[i * 3 + 2] = axis[r]; up[i * 3 + 1] = 1; }
  for (let r = 0, k = 0; r < N - 1; r++) for (let c = 0; c < N - 1; c++, k += 6) { const a = r * N + c, b = a + N; idx.set([a, b, a + 1, a + 1, b, b + 1], k); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(up, 3));
  geo.setAttribute('aLit', new THREE.BufferAttribute(new Float32Array(N * N).fill(1), 1)); geo.setIndex(new THREE.BufferAttribute(idx, 1));
  const mesh = new THREE.Mesh(geo, material); mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh);

  let cx = Infinity, cz = Infinity, win = null; const wrap = i => ((i % TEX) + TEX) % TEX;
  /** Forget snow that scrolls out of the remembered window, so its texels can be reused. */
  function scroll(x, z) {
    const next = [Math.floor(x / TEXEL) - TEX / 2, Math.floor(z / TEXEL) - TEX / 2];
    if (!win || Math.abs(next[0] - win[0]) >= TEX || Math.abs(next[1] - win[1]) >= TEX) data.fill(FLAT);
    else for (let axis = 0; axis < 2; axis++) {
      const from = next[axis] > win[axis] ? win[axis] : next[axis], to = next[axis] > win[axis] ? next[axis] : win[axis];
      for (let i = from; i < to; i++) { const w = wrap(i); if (axis) data.fill(FLAT, w * TEX, w * TEX + TEX); else for (let r = 0; r < TEX; r++) data[r * TEX + w] = FLAT; }
    }
    win = next;
  }

  /** Move the patch: only the small height picture changes, the mesh itself never does. */
  function recentre(x, z) {
    cx = Math.round(x); cz = Math.round(z); const x0 = cx - SIZE / 2 - 0.5, z0 = cz - SIZE / 2 - 0.5;
    for (let r = 0; r < HEIGHTS; r++) for (let c = 0; c < HEIGHTS; c++) heights[r * HEIGHTS + c] = world.height(x0 + c * 0.5, z0 + r * 0.5);
    heightMap.needsUpdate = true; uniforms.centre.value.set(cx, cz);
    uniforms.hole.value.set(cx - SIZE / 2 + 0.3, cz - SIZE / 2 + 0.3, cx + SIZE / 2 - 0.3, cz + SIZE / 2 - 0.3);
  }

  /** Press a round dent: a flat-bottomed trench of `depth` metres with a low bank of pushed-out snow round it. */
  function press(x, z, radius, depth) {
    const reach = radius * 2.3, low = Math.max(0, FLAT - Math.round(depth / UNIT)), bank = Math.min(0.12, depth * 0.3) / UNIT;
    for (let j = Math.floor((z - reach) / TEXEL); j <= Math.floor((z + reach) / TEXEL); j++) for (let i = Math.floor((x - reach) / TEXEL); i <= Math.floor((x + reach) / TEXEL); i++) {
      const d = Math.hypot((i + 0.5) * TEXEL - x, (j + 0.5) * TEXEL - z) / radius, k = wrap(j) * TEX + wrap(i);
      if (d < 1.35) { const v = d < 0.75 ? low : Math.round(low + (FLAT - low) * (d - 0.75) / 0.6); if (v < data[k]) data[k] = v; }
      else if (d < 2.3 && data[k] >= FLAT) { const v = Math.round(FLAT + bank * Math.sin(Math.PI * (d - 1.35) / 0.95) * (0.6 + 0.4 * Math.random())); if (v > data[k]) data[k] = v; }
    }
  }

  let last = [null, null];
  const p = new THREE.Vector3();
  function update(s, rider, impact, body) {
    const at = body || rider.position;
    if (Math.abs(at.x - cx) > RECENTRE || Math.abs(at.z - cz) > RECENTRE || !win) { scroll(at.x, at.z); recentre(at.x, at.z); map.needsUpdate = true; }
    if (s.crashed) { press(at.x, at.z, 0.45, s.run?.groomed ? 0.07 : 0.4); last = [null, null]; map.needsUpdate = true; return; }
    if (!s.grounded || s.rail) { last = [null, null]; return; }
    const packed = s.run?.groomed || world.packed?.some(({ a, b, half }) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((at.x - a[0]) * dx + (at.z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(at.x - a[0] - dx * t, at.z - a[1] - dz * t) < half; }); // corduroy only takes a shallow line
    const depth = packed ? Math.min(0.05, 0.02 + s.skid * 0.015) : Math.min(0.45, 0.34 + s.skid * 0.05);
    [-1, 1].forEach((side, n) => {
      const ends = [-0.98, 0.98].map(z => { p.set(side * 0.19, 0, z).applyQuaternion(rider.quaternion).add(rider.position); return [p.x, p.z]; });
      const prev = last[n] || ends; last[n] = ends;
      const moved = Math.min(3, Math.max(Math.hypot(ends[0][0] - prev[0][0], ends[0][1] - prev[0][1]), Math.hypot(ends[1][0] - prev[1][0], ends[1][1] - prev[1][1])));
      if (moved >= 3) return; // teleported
      const sweeps = Math.max(1, Math.ceil(moved / 0.07));
      for (let i = 1; i <= sweeps; i++) {
        const t = i / sweeps, mix = (e, axis) => prev[e][axis] + (ends[e][axis] - prev[e][axis]) * t;
        for (let j = 0; j <= 14; j++) { const u = j / 14; press(mix(0, 0) * (1 - u) + mix(1, 0) * u, mix(0, 1) * (1 - u) + mix(1, 1) * u, packed ? 0.11 : 0.22, depth); }
      }
      map.needsUpdate = true;
    });
    if (impact > 2) { for (let k = 0; k < 40; k++) press(at.x + (Math.random() - 0.5) * 0.8, at.z + (Math.random() - 0.5) * 1.4, 0.13, packed ? 0.04 : Math.min(0.48, 0.3 + impact * 0.03)); map.needsUpdate = true; }
  }
  return { update, reset() { last = [null, null]; win = null; } };
}
