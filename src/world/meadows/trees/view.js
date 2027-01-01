// Draws the forest. Each nearby tree picks its own detail: full boughs or lighter boughs. Further off, whole squares of trees
// are drawn at once in simpler 3D shapes, out to the edge of the terrain.
import * as THREE from 'three';
import { createTreeModels, VARIANTS } from './models.js';
import { LEVELS, LIGHTER, rankLimit, ROOT, REACH, FULL_IN, FULL_OUT, NEAR_OUT } from './levels.js';
import { createTreeShade } from './shade.js';
import { STRIDE, packTrees } from './forest.js';
import { outOfSight, band } from '../occlusion.js';

const SHADOW = 0; // trees off screen need no drawing: shadows have their own casters (shade.js)

export function buildForestView(scene, renderer, forest, builder, sunDir) {
  const shade = createTreeShade(renderer, sunDir), models = createTreeModels(), cache = new Map(), pending = new Set(); let frame = 0, shown = [], close = [];

  // one reusable set of instances per shape and detail; refilled every frame with only the trees in view
  const pool = (shape, capacity, material) => {
    const geo = new THREE.BufferGeometry(); geo.setIndex(shape.index); for (const n in shape.attributes) geo.setAttribute(n, shape.attributes[n]);
    const mesh = new THREE.InstancedMesh(geo, material, capacity); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.castShadow = mesh.receiveShadow = true; mesh.customDepthMaterial = models.nearDepth; mesh.frustumCulled = false; mesh.count = 0; scene.add(mesh);
    return mesh;
  };
  const full = models.shapes.map(s => pool(s, 300, models.near)), light = models.simple.map(s => pool(s, 1600, models.mid));
  for (const m of light) m.castShadow = false; // they start beyond the reach of the shadow map
  function add(mesh, t, i) {
    const n = mesh.count; if (n >= mesh.instanceMatrix.count) return;
    const w = t[i + 4], c = Math.cos(t[i + 6]) * w, s = Math.sin(t[i + 6]) * w, m = mesh.instanceMatrix.array;
    m.set([c, 0, -s, 0, 0, t[i + 3], 0, 0, s, 0, c, 0, t[i], t[i + 1], t[i + 2], 1], n * 16);
    mesh.count = n + 1;
  }
  const upload = (attr, n) => { attr.clearUpdateRanges(); attr.addUpdateRange(0, n * attr.itemSize); attr.needsUpdate = true; };

  /** One square of far trees. The tree list itself is the instance data, so nothing is copied. */
  function square(list, shape) {
    const base = models.far[shape], geo = new THREE.InstancedBufferGeometry(), data = new THREE.InstancedInterleavedBuffer(list, STRIDE);
    geo.index = base.index; for (const n of ['position', 'normal', 'uv', 'aShade']) geo.setAttribute(n, base.attributes[n]);
    geo.setAttribute('iA', new THREE.InterleavedBufferAttribute(data, 4, 0)); geo.setAttribute('iB', new THREE.InterleavedBufferAttribute(data, 4, 4));
    geo.instanceCount = list.length / STRIDE;
    const box = new THREE.Box3(), at = new THREE.Vector3();
    for (let i = 0; i < list.length; i += STRIDE) box.expandByPoint(at.set(list[i], list[i + 1], list[i + 2]));
    geo.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); geo.boundingSphere.radius += 40; geo.top = box.max.y + 24; // trees stand above their feet
    const mesh = new THREE.Mesh(geo, shape ? models.solid : models.distant); mesh.matrixAutoUpdate = false; mesh.visible = false; scene.add(mesh); return mesh;
  }
  const drop = mesh => { // the shape's own buffers are shared, so only this square's data is freed
    if (!mesh) return; scene.remove(mesh);
    const geo = mesh.geometry; geo.index = null; for (const n of ['position', 'normal', 'uv', 'aShade']) geo.deleteAttribute(n); geo.dispose();
  };

  const frustum = new THREE.Frustum(), matrix = new THREE.Matrix4(), ball = new THREE.Sphere();
  function update(camera, focus, now = false) {
    const cam = camera.position; frame++; const show = []; close = []; const around = [];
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
        const s = L.child, across = n.size / s, kids = [];
        for (let i = 0; i < across * across; i++) kids.push(get(n.x + (i % across) * s, n.z + Math.floor(i / across) * s, s));
        if (kids.every(Boolean)) { kids.forEach(visit); return; }
      }
      if (n.size === 128 && d < NEAR_OUT) close.push(n.list);
      if (n.size === 128 && d < shade.reach) around.push(n.list);
      if (!n.list.length) return;
      const less = LIGHTER[L.shape], far = less && d > less.beyond, mesh = far ? n.less ||= square(n.list, less.shape) : n.mesh ||= square(n.list, L.shape);
      if (outOfSight(forest.height, cam, n, mesh.geometry.top, frame)) return;
      const limit = rankLimit(d); let lo = 0, hi = n.list.length / STRIDE;
      while (lo < hi) { const m = (lo + hi) >> 1; if (n.list[m * STRIDE + 5] < limit) lo = m + 1; else hi = m; }
      if (!lo) return;
      mesh.geometry.instanceCount = lo; mesh.renderOrder = band(cam, n) + 1; show.push(mesh);
    };
    const roots = [];
    for (let x = -REACH; x < REACH; x += ROOT) for (let z = -REACH; z < REACH; z += ROOT) roots.push([x, z, Math.hypot(x + ROOT / 2 - cam.x, z + ROOT / 2 - cam.z)]);
    roots.sort((a, b) => a[2] - b[2]); // ask for the nearest first
    for (const [x, z] of roots) { const n = get(x, z, ROOT); if (n) visit(n); }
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
      if (d < FULL_OUT) add(full[t[i + 7] * VARIANTS + (t[i + 6] * 50 % VARIANTS | 0)], t, i);
      if (d > FULL_IN) add(light[t[i + 7]], t, i); // in the overlap both are drawn, sharing the pixels between them
    }
    for (const m of [...full, ...light]) { upload(m.instanceMatrix, m.count); m.visible = m.count > 0; }
    if (cache.size > 900) for (const [k, n] of cache) if (frame - n.used > 200) { drop(n.mesh); drop(n.less); cache.delete(k); }
  }

  /** The trunk the skier has run into, if any. */
  function hit(p) {
    for (const t of close) for (let i = 0; i < t.length; i += STRIDE)
      if (Math.abs(t[i] - p[0]) < 1 && Math.abs(t[i + 2] - p[2]) < 1 && Math.hypot(t[i] - p[0], t[i + 2] - p[2]) < 0.3 + t[i + 3] * 0.015 && p[1] - t[i + 1] < t[i + 3]) return true;
    return false;
  }
  /** How thick the forest is round a spot (0..1), for the sound of wind in it. */
  const around = p => { let n = 0; for (const t of close) for (let i = 0; i < t.length; i += STRIDE * 4) if ((t[i] - p.x) ** 2 + (t[i + 2] - p.z) ** 2 < 1600) n++; return Math.min(1, n / 14); };
  return { update, hit, around, prime: (camera, focus) => { for (let i = 0; i < 4; i++) update(camera, focus, true); } };
}
