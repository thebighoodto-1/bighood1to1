// Draws the mountain as a quadtree of square chunks: 1 m detail close by, coarser with distance.
import * as THREE from 'three';
import { createSnowMaterial } from './snowMaterial.js';
import { createPowder, createPowderState } from './powder.js';

const SEG = 64, ROOT = 32768, KEEP = 700;
export function buildMeadowsView(scene, world, sunDir) {
  const state = createPowderState(), material = createSnowMaterial(sunDir, state), cut = createSnowMaterial(sunDir, state, false, true);
  const powder = createPowder(scene, world, createSnowMaterial(sunDir, state, true), state), flat = Math.hypot(sunDir.x, sunDir.z), sx = sunDir.x / flat, sz = sunDir.z / flat, rise = sunDir.y / flat;
  /** 0 where a ridge stands between this spot and the sun. */
  const sunlit = (x, y, z) => { let worst = 0; for (let d = 12; d < 3000; d *= 1.7) worst = Math.max(worst, (h(x + sx * d, z + sz * d) - y - rise * d) / d); return Math.max(0, 1 - worst * 14); };
  const [core, mid] = world.grids, h = world.height, cache = new Map(); let frame = 0;
  const overlaps = (g, x, z, s) => x < g.x1 && x + s > g.x0 && z < g.z1 && z + s > g.z0;
  const finest = (x, z, s) => overlaps(core, x, z, s) ? 64 : overlaps(mid, x, z, s) ? 256 : 1024; // no finer than the data

  function build(x, z, size) {
    const cell = size / SEG, N = SEG + 3, pos = new Float32Array(N * N * 3), nor = new Float32Array(N * N * 3), lit = new Float32Array(N * N), idx = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const skirt = r === 0 || c === 0 || r === N - 1 || c === N - 1;
      const px = x + Math.min(SEG, Math.max(0, c - 1)) * cell, pz = z + Math.min(SEG, Math.max(0, r - 1)) * cell, k = (r * N + c) * 3;
      const e = Math.max(cell, 1), nx = h(px - e, pz) - h(px + e, pz), ny = 2 * e, nz = h(px, pz - e) - h(px, pz + e), l = Math.hypot(nx, ny, nz);
      pos[k] = px; pos[k + 1] = h(px, pz) - (skirt ? 1 + cell * 2 : 0); pos[k + 2] = pz; // skirts hide the seams between detail levels
      nor[k] = nx / l; nor[k + 1] = ny / l; nor[k + 2] = nz / l;
      lit[r * N + c] = sunlit(px, h(px, pz), pz);
    }
    for (let r = 0; r < N - 1; r++) for (let c = 0; c < N - 1; c++) { const a = r * N + c, b = a + N; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('aLit', new THREE.BufferAttribute(lit, 1)); g.setIndex(idx);
    const m = new THREE.Mesh(g, material); m.receiveShadow = true; m.matrixAutoUpdate = false; m.visible = false; scene.add(m);
    return { m, used: 0, x, z, size };
  }

  function update(cam, budget = 3) {
    frame++; const show = [];
    const get = (x, z, size, must) => {
      const key = `${x},${z},${size}`; let t = cache.get(key);
      if (!t && (must || budget > 0)) { budget--; cache.set(key, t = build(x, z, size)); }
      if (t) t.used = frame; return t;
    };
    const visit = (x, z, size, me) => {
      const dx = Math.max(x - cam.x, 0, cam.x - x - size), dz = Math.max(z - cam.z, 0, cam.z - z - size);
      const dy = Math.max(0, cam.y - h(cam.x, cam.z) - 100), dist = Math.hypot(dx, dy, dz);
      if (dist < size * 1.4 && size > finest(x, z, size)) {
        const s = size / 2, kids = [[x, z], [x + s, z], [x, z + s], [x + s, z + s]].map(([a, b]) => [a, b, get(a, b, s, false)]);
        if (kids.every(k => k[2])) { for (const [a, b, t] of kids) visit(a, b, s, t); return; } // else keep the parent until all four are ready
      }
      show.push(me);
    };
    visit(-ROOT / 2, -ROOT / 2, ROOT, get(-ROOT / 2, -ROOT / 2, ROOT, true));
    for (const t of cache.values()) t.m.visible = false;
    const hole = state.uniforms.hole.value;
    for (const t of show) { t.m.visible = true; t.m.material = t.x < hole.z && t.x + t.size > hole.x && t.z < hole.w && t.z + t.size > hole.y ? cut : material; }
    if (cache.size > KEEP) for (const [k, t] of cache) if (frame - t.used > 120) { scene.remove(t.m); t.m.geometry.dispose(); cache.delete(k); }
  }
  return { update, powder, prime: cam => { for (let i = 0; i < 12; i++) update(cam, 1e9); } };
}
