// Draws the mountain, and the land all the way to the horizon, as a quadtree of square chunks: 1 m detail close by, coarser with distance.
import * as THREE from 'three';
import { createSnowMaterial } from './snowMaterial.js';
import { SEG, buildChunk } from './build/chunk.js';
import { outOfSight, band } from './occlusion.js';
import { bakeLight } from '../../scene.js';
import { createPowder, createPowderState } from './powder.js';

const KEEP = 1100;
export function buildMeadowsView(scene, world, sunDir, builder, cover) {
  bakeLight(cover);
  const state = createPowderState(), material = createSnowMaterial(sunDir, state), cut = createSnowMaterial(sunDir, state, false, true);
  const powder = createPowder(scene, world, createSnowMaterial(sunDir, state, true), state);
  const [core, mid, wide, ...far] = world.grids, EDGE = world.grids.at(-1).x1, ROOT = far.length ? 524288 : 32768, h = world.height, cache = new Map(), pending = new Set(); let frame = 0;
  const overlaps = (g, x, z, s) => x < g.x1 && x + s > g.x0 && z < g.z1 && z + s > g.z0;
  const finest = (x, z, s) => overlaps(core, x, z, s) ? 64 : overlaps(mid, x, z, s) ? 256 : overlaps(wide, x, z, s) ? 1024 : 4096 * 2 ** Math.max(0, far.findIndex(g => overlaps(g, x, z, s))); // no finer than the data
  const index = [], N = SEG + 3; // every square has the same triangles
  for (let r = 0; r < N - 1; r++) for (let c = 0; c < N - 1; c++) { const a = r * N + c, b = a + N; index.push(a, b, a + 1, a + 1, b, b + 1); }
  const indexAttr = new THREE.BufferAttribute(new Uint16Array(index), 1);

  function mesh(data, x, z, size) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(data.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(data.nor, 3)); g.setAttribute('aLit', new THREE.BufferAttribute(data.lit, 1));
    g.setAttribute('aWood', new THREE.BufferAttribute(data.wood, 1));
    g.setIndex(indexAttr);
    const m = new THREE.Mesh(g, material); m.receiveShadow = true; m.matrixAutoUpdate = false; m.visible = false; scene.add(m);
    let top = -Infinity; for (let i = 1; i < data.pos.length; i += 3) if (data.pos[i] > top) top = data.pos[i];
    return { m, used: frame, x, z, size, top, error: data.error };
  }

  /** now = build on the spot (when dropping in); otherwise ask the builder and draw it when it arrives. */
  function update(cam, now = false) {
    frame++; const show = [];
    const get = (x, z, size, must) => {
      const key = `${x},${z},${size}`; let t = cache.get(key);
      if (!t && (now || must)) cache.set(key, t = mesh(buildChunk(h, x, z, size, cover), x, z, size));
      else if (!t && !pending.has(key) && builder.ask({ type: 'terrain', x, z, size }, data => { pending.delete(key); if (!cache.has(key)) cache.set(key, mesh(data, x, z, size)); })) pending.add(key);
      if (t) t.used = frame; return t;
    };
    const visit = (x, z, size, me) => {
      const dx = Math.max(x - cam.x, 0, cam.x - x - size), dz = Math.max(z - cam.z, 0, cam.z - z - size);
      const dy = Math.max(0, cam.y - h(cam.x, cam.z) - 100), dist = Math.hypot(dx, dy, dz);
      // split only while close enough for the difference to be seen (about one pixel)
      if (dist < size * (size > 8192 ? 3 : 1.4) && size > finest(x, z, size) && (dist < 220 || me.error > dist * (dist > 15000 ? 0.0018 : 0.0013))) {
        const s = size / 2, kids = [[x, z], [x + s, z], [x, z + s], [x + s, z + s]].filter(([a, b]) => far.length === 0 || a < EDGE && b < EDGE && a + s > -EDGE && b + s > -EDGE).map(([a, b]) => [a, b, get(a, b, s, false)]);
        if (kids.every(k => k[2])) { for (const [a, b, t] of kids) visit(a, b, s, t); return; } // else keep the parent until all four are ready
      }
      show.push(me);
    };
    visit(-ROOT / 2, -ROOT / 2, ROOT, get(-ROOT / 2, -ROOT / 2, ROOT, true));
    for (const t of cache.values()) t.m.visible = false;
    const hole = state.uniforms.hole.value;
    for (const t of show) {
      if (outOfSight(h, cam, t, t.top, frame)) continue;
      t.m.visible = true; t.m.renderOrder = band(cam, t); t.m.material = t.x < hole.z && t.x + t.size > hole.x && t.z < hole.w && t.z + t.size > hole.y ? cut : material; }
    if (cache.size > KEEP) for (const [k, t] of cache) if (frame - t.used > 120) { scene.remove(t.m); t.m.geometry.dispose(); cache.delete(k); }
  }
  return { update, powder, prime: cam => { for (let i = 0; i < 15; i++) update(cam, true); } };
}
