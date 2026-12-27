// Draws the forest. Each nearby tree picks its own detail: full boughs, lighter boughs, or (further) a picture of itself.
import * as THREE from 'three';
import { createTreeModels, FULL_IN, FULL_OUT, NEAR_OUT } from './models.js';
import { createTreeShade } from './shade.js';
import { STRIDE, packTrees } from './forest.js';

// node size -> share of the trees it holds; a node splits into finer ones when the camera is closer than `split`
const LEVELS = { 2048: { keep: 0.07, split: 2600 }, 512: { keep: 0.26, split: 650 }, 128: { keep: 1, split: 0 } };
const REACH = 6000, SHADOW = 45;

export function buildForestView(scene, renderer, forest, builder, sunDir) {
  const shade = createTreeShade(renderer, sunDir), models = createTreeModels(renderer), cache = new Map(), pending = new Set(); let frame = 0, shown = [], close = [];

  // one reusable set of instances per shape and detail; refilled every frame with only the trees in view
  const pool = (shape, capacity, material) => {
    const geo = new THREE.BufferGeometry(); geo.setIndex(shape.index); for (const n in shape.attributes) geo.setAttribute(n, shape.attributes[n]);
    const mesh = new THREE.InstancedMesh(geo, material, capacity); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.castShadow = mesh.receiveShadow = true; mesh.customDepthMaterial = models.nearDepth; mesh.frustumCulled = false; mesh.count = 0; scene.add(mesh);
    return mesh;
  };
  const full = models.shapes.map(s => pool(s, 900, models.near)), light = models.simple.map(s => pool(s, 2500, models.mid));
  function add(mesh, t, i) {
    const n = mesh.count; if (n >= mesh.instanceMatrix.count) return;
    const w = t[i + 4], c = Math.cos(t[i + 6]) * w, s = Math.sin(t[i + 6]) * w, m = mesh.instanceMatrix.array;
    m.set([c, 0, -s, 0, 0, t[i + 3], 0, 0, s, 0, c, 0, t[i], t[i + 1], t[i + 2], 1], n * 16);
    mesh.count = n + 1;
  }
  const upload = (attr, n) => { attr.clearUpdateRanges(); attr.addUpdateRange(0, n * attr.itemSize); attr.needsUpdate = true; };

  /** Far trees of one square, as pictures. */
  function pictures(t) {
    const group = new THREE.Group(), dummy = new THREE.Matrix4();
    for (let kind = 0; kind < 3; kind++) {
      const mine = []; for (let i = 0; i < t.length; i += STRIDE) if (t[i + 7] === kind) mine.push(i);
      if (!mine.length) continue;
      const base = models.billboards[kind].quad, geo = new THREE.BufferGeometry(); geo.setIndex(base.index); for (const n in base.attributes) geo.setAttribute(n, base.attributes[n]);
      geo.setAttribute('aRank', new THREE.InstancedBufferAttribute(Float32Array.from(mine, i => t[i + 5]), 1));
      const mesh = new THREE.InstancedMesh(geo, models.billboards[kind].material, mine.length);
      mine.forEach((i, n) => mesh.setMatrixAt(n, dummy.makeScale(t[i + 4], t[i + 3], t[i + 4]).setPosition(t[i], t[i + 1], t[i + 2])));
      mesh.computeBoundingSphere(); mesh.matrixAutoUpdate = false; group.add(mesh);
    }
    group.visible = false; group.matrixAutoUpdate = false; scene.add(group); return group;
  }
  const drop = g => { if (!g) return; scene.remove(g); for (const m of g.children) { m.geometry.dispose(); m.dispose(); } };

  const frustum = new THREE.Frustum(), matrix = new THREE.Matrix4(), ball = new THREE.Sphere();
  function update(camera, focus, now = false) {
    const cam = camera.position; frame++; const show = []; close = []; let meshed = 0; const around = [];
    const get = (x, z, size) => {
      const key = `${x},${z},${size}`; let n = cache.get(key);
      const L = LEVELS[size], store = list => cache.set(key, { x, z, size, list, used: frame });
      if (!n && now) { store(packTrees(forest.trees(x, z, size, L.keep))); n = cache.get(key); }
      else if (!n && !pending.has(key) && builder.ask({ type: 'trees', x, z, size, keep: L.keep }, data => { pending.delete(key); if (!cache.has(key)) store(data.trees); })) pending.add(key);
      if (n) n.used = frame; return n;
    };
    const distance = n => Math.hypot(Math.max(n.x - cam.x, 0, cam.x - n.x - n.size), Math.max(n.z - cam.z, 0, cam.z - n.z - n.size));
    const visit = n => {
      const d = distance(n), L = LEVELS[n.size];
      if (d < L.split) {
        const s = n.size / 4, kids = [];
        for (let i = 0; i < 16; i++) kids.push(get(n.x + (i % 4) * s, n.z + (i >> 2) * s, s));
        if (kids.every(Boolean)) { kids.forEach(visit); return; }
      }
      if (n.size === 128 && d < NEAR_OUT) close.push(n.list);
      if (n.size === 128 && d < shade.reach) around.push(n.list);
      if (!n.flat) { if (!now && meshed >= 3) return; meshed++; n.flat = pictures(n.list); } // a few uploads per frame at most
      show.push(n.flat);
    };
    const i0 = Math.floor((cam.x - REACH) / 2048), i1 = Math.floor((cam.x + REACH) / 2048), j0 = Math.floor((cam.z - REACH) / 2048), j1 = Math.floor((cam.z + REACH) / 2048);
    const roots = [];
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) roots.push([i * 2048, j * 2048, Math.hypot((i + 0.5) * 2048 - cam.x, (j + 0.5) * 2048 - cam.z)]);
    roots.sort((a, b) => a[2] - b[2]);
    for (const [x, z, d] of roots) { if (d > REACH) continue; const n = get(x, z, 2048); if (n) visit(n); }
    for (const g of shown) g.visible = false;
    for (const g of show) g.visible = true;
    shown = show;
    shade.update(cam, focus, around);

    camera.updateMatrixWorld(); frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const m of [...full, ...light]) m.count = 0;
    for (const t of close) for (let i = 0; i < t.length; i += STRIDE) {
      const d = Math.hypot(t[i] - cam.x, t[i + 2] - cam.z); if (d >= NEAR_OUT) continue;
      ball.center.set(t[i], t[i + 1] + t[i + 3] * 0.5, t[i + 2]); ball.radius = t[i + 3] * 0.62;
      // trees just out of view are kept when near the skier, because their shadows are not
      if (!frustum.intersectsSphere(ball) && Math.hypot(t[i] - focus.x, t[i + 2] - focus.z) > SHADOW) continue;
      if (d < FULL_OUT) add(full[t[i + 7]], t, i);
      if (d > FULL_IN) add(light[t[i + 7]], t, i); // in the overlap both are drawn, sharing the pixels between them
    }
    for (const m of [...full, ...light]) { upload(m.instanceMatrix, m.count); m.visible = m.count > 0; }
    if (cache.size > 900) for (const [k, n] of cache) if (frame - n.used > 200) { drop(n.flat); cache.delete(k); }
  }

  /** The trunk the skier has run into, if any. */
  function hit(p) {
    for (const t of close) for (let i = 0; i < t.length; i += STRIDE)
      if (Math.abs(t[i] - p[0]) < 1 && Math.abs(t[i + 2] - p[2]) < 1 && Math.hypot(t[i] - p[0], t[i + 2] - p[2]) < 0.3 + t[i + 3] * 0.015 && p[1] - t[i + 1] < t[i + 3]) return true;
    return false;
  }
  return { update, hit, prime: (camera, focus) => { for (let i = 0; i < 4; i++) update(camera, focus, true); } };
}
