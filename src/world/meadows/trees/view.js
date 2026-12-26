// Draws the forest: real 3D boughs next to you, pictures of trees beyond, thinned out to the horizon.
import * as THREE from 'three';
import { createTreeModels } from './models.js';

// node size -> tree spacing and width; a node splits into finer ones when the camera is closer than `split`
const LEVELS = { 2048: { spacing: 27, scale: 1.7, split: 2600 }, 512: { spacing: 13, scale: 1.25, split: 650 }, 128: { spacing: 6.2, scale: 1, split: 0 } };
const REACH = 9500, NEAR = 85;

export function buildForestView(scene, renderer, forest) {
  const models = createTreeModels(renderer), cache = new Map(), dummy = new THREE.Object3D(); let frame = 0, shown = [], trunks = [];

  function meshes(list, detailed) {
    const group = new THREE.Group();
    for (let kind = 0; kind < 3; kind++) {
      const mine = list.filter(t => t.kind === kind); if (!mine.length) continue;
      const base = detailed ? models.shapes[kind] : models.billboards[kind].quad;
      const geo = new THREE.BufferGeometry(); geo.setIndex(base.index); for (const n in base.attributes) geo.setAttribute(n, base.attributes[n]);
      geo.setAttribute('aSnow', new THREE.InstancedBufferAttribute(Float32Array.from(mine, t => t.snow), 1));
      const mesh = new THREE.InstancedMesh(geo, detailed ? models.near : models.billboards[kind].material, mine.length);
      mine.forEach((t, i) => {
        dummy.position.set(t.x, t.y, t.z); dummy.rotation.set(0, detailed ? t.turn : 0, 0); dummy.scale.set(t.w, t.h, t.w);
        dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.computeBoundingSphere();
      if (detailed) { mesh.castShadow = mesh.receiveShadow = true; mesh.customDepthMaterial = models.nearDepth; }
      group.add(mesh);
    }
    group.visible = false; scene.add(group); return group;
  }
  const drop = g => { if (!g) return; scene.remove(g); for (const m of g.children) { m.geometry.dispose(); m.dispose(); } };

  function update(cam, budget = 6) {
    frame++; const show = [], near = []; trunks = [];
    const get = (x, z, size, must) => {
      const key = `${x},${z},${size}`; let n = cache.get(key);
      if (!n && (must || budget > 0)) { budget -= size > 128 ? 2 : 1; const L = LEVELS[size]; cache.set(key, n = { x, z, size, list: forest.trees(x, z, size, L.spacing, L.scale) }); }
      if (n) n.used = frame; return n;
    };
    const distance = n => Math.hypot(Math.max(n.x - cam.x, 0, cam.x - n.x - n.size), Math.max(n.z - cam.z, 0, cam.z - n.z - n.size));
    const visit = n => {
      const d = distance(n), L = LEVELS[n.size];
      if (d < L.split) {
        const s = n.size / 4, kids = [];
        for (let i = 0; i < 16; i++) kids.push(get(n.x + (i % 4) * s, n.z + (i >> 2) * s, s, false));
        if (kids.every(Boolean)) { kids.forEach(visit); return; }
      }
      if (n.size === 128 && d < NEAR) { n.detail ||= meshes(n.list, true); show.push(n.detail); trunks.push(n.list); }
      else { n.flat ||= meshes(n.list, false); show.push(n.flat); }
    };
    const i0 = Math.floor((cam.x - REACH) / 2048), i1 = Math.floor((cam.x + REACH) / 2048), j0 = Math.floor((cam.z - REACH) / 2048), j1 = Math.floor((cam.z + REACH) / 2048);
    const roots = [];
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) roots.push([i * 2048, j * 2048, Math.hypot((i + 0.5) * 2048 - cam.x, (j + 0.5) * 2048 - cam.z)]);
    roots.sort((a, b) => a[2] - b[2]);
    for (const [x, z, d] of roots) { if (d > REACH) continue; const n = get(x, z, 2048, false); if (n) visit(n); }
    for (const g of shown) g.visible = false;
    for (const g of show) g.visible = true;
    shown = show;
    if (cache.size > 900) for (const [k, n] of cache) if (frame - n.used > 200) { drop(n.detail); drop(n.flat); cache.delete(k); }
  }

  /** The trunk the skier has run into, if any. */
  function hit(p) {
    for (const list of trunks) for (const t of list) if (Math.abs(t.x - p[0]) < 1 && Math.abs(t.z - p[2]) < 1 && Math.hypot(t.x - p[0], t.z - p[2]) < 0.3 + t.h * 0.015 && p[1] - t.y < t.h) return t;
    return null;
  }
  return { update, hit, prime: cam => { for (let i = 0; i < 4; i++) update(cam, 400); } };
}
