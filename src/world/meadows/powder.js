// Deep snow around the skier: a finely divided patch of ground that the skis press grooves and banks into.
import * as THREE from 'three';

const WINDOW = 64, TEX = 512, TEXEL = WINDOW / TEX; // metres and texels of remembered snow
const SIZE = 48, SEG = 384, STEP = SIZE / SEG, RECENTRE = 6;
const FLAT = 128, UNIT = 0.0025; // one texel level = 2.5 mm
export const FLUFF = 0.05; // loose snow sitting on the packed base the skis ride on

export function createPowderState() {
  const data = new Uint8Array(TEX * TEX).fill(FLAT);
  const map = new THREE.DataTexture(data, TEX, TEX, THREE.RedFormat, THREE.UnsignedByteType);
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true;
  // shared with the terrain shader: the deformation picture and the square the patch replaces
  return { data, map, uniforms: { deformMap: { value: map }, hole: { value: new THREE.Vector4(1e9, 1e9, -1e9, -1e9) } } };
}

export function createPowder(scene, world, material, state) {
  const { data, map, uniforms } = state, N = SEG + 1;
  const pos = new Float32Array(N * N * 3), nor = new Float32Array(N * N * 3), lit = new Float32Array(N * N).fill(1), idx = new Uint32Array(SEG * SEG * 6);
  for (let r = 0, k = 0; r < SEG; r++) for (let c = 0; c < SEG; c++, k += 6) { const a = r * N + c, b = a + N; idx.set([a, b, a + 1, a + 1, b, b + 1], k); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('aLit', new THREE.BufferAttribute(lit, 1));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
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

  function recentre(x, z) {
    cx = Math.round(x); cz = Math.round(z); const x0 = cx - SIZE / 2, z0 = cz - SIZE / 2;
    // heights on a 0.5 m lattice, interpolated: cheap, and smooth enough for snow
    const G = SIZE * 2 + 3, grid = new Float32Array(G * G);
    for (let r = 0; r < G; r++) for (let c = 0; c < G; c++) grid[r * G + c] = world.height(x0 + (c - 1) * 0.5, z0 + (r - 1) * 0.5);
    const at = (u, v) => { const c = Math.min(G - 2, Math.max(0, u | 0)), r = Math.min(G - 2, Math.max(0, v | 0)), fu = u - c, fv = v - r, k = r * G + c; return (grid[k] * (1 - fu) + grid[k + 1] * fu) * (1 - fv) + (grid[k + G] * (1 - fu) + grid[k + G + 1] * fu) * fv; };
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const u = c * STEP * 2 + 1, v = r * STEP * 2 + 1, k = (r * N + c) * 3;
      const nx = at(u - 2, v) - at(u + 2, v), nz = at(u, v - 2) - at(u, v + 2), l = Math.hypot(nx, 2, nz);
      pos[k] = x0 + c * STEP; pos[k + 1] = at(u, v); pos[k + 2] = z0 + r * STEP; nor[k] = nx / l; nor[k + 1] = 2 / l; nor[k + 2] = nz / l;
    }
    geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
    uniforms.hole.value.set(x0 + 0.3, z0 + 0.3, x0 + SIZE - 0.3, z0 + SIZE - 0.3);
  }

  /** Press a round dent: a flat-bottomed trench of `depth` metres with a low bank of pushed-out snow round it. */
  function press(x, z, radius, depth) {
    const reach = radius * 2.3, low = Math.max(0, FLAT - Math.round(depth / UNIT)), bank = Math.min(0.045, depth * 0.3) / UNIT;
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
    if (s.crashed) { press(at.x, at.z, 0.34, 0.14); last = [null, null]; map.needsUpdate = true; return; }
    if (!s.grounded || s.rail) { last = [null, null]; return; }
    const depth = Math.min(0.2, 0.12 + s.skid * 0.025);
    [-1, 1].forEach((side, n) => {
      const ends = [-0.85, 0.85].map(z => { p.set(side * 0.19, 0, z).applyQuaternion(rider.quaternion).add(rider.position); return [p.x, p.z]; });
      const prev = last[n] || ends; last[n] = ends;
      const moved = Math.min(3, Math.max(Math.hypot(ends[0][0] - prev[0][0], ends[0][1] - prev[0][1]), Math.hypot(ends[1][0] - prev[1][0], ends[1][1] - prev[1][1])));
      if (moved < 0.02 || moved >= 3) return; // standing still, or teleported
      const sweeps = Math.ceil(moved / 0.07);
      for (let i = 1; i <= sweeps; i++) {
        const t = i / sweeps, mix = (e, axis) => prev[e][axis] + (ends[e][axis] - prev[e][axis]) * t;
        for (let j = 0; j <= 14; j++) { const u = j / 14; press(mix(0, 0) * (1 - u) + mix(1, 0) * u, mix(0, 1) * (1 - u) + mix(1, 1) * u, 0.14, depth); }
      }
      map.needsUpdate = true;
    });
    if (impact > 2) { for (let k = 0; k < 40; k++) press(at.x + (Math.random() - 0.5) * 0.8, at.z + (Math.random() - 0.5) * 1.4, 0.13, Math.min(0.2, impact * 0.03)); map.needsUpdate = true; }
  }
  return { update, reset() { last = [null, null]; win = null; } };
}
