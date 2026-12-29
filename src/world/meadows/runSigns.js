// A sign at the top of each named run: difficulty shape, name, and whether it is a glade. All in one mesh.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { std } from '../../rider/materials.js';

const COLS = 8, W = 256, H = 96;
export function buildRunSigns(scene, world, runs) {
  const tops = new Map(); // one sign per name, at its highest end
  for (const r of runs) {
    if (!r.name || r.level === 'double') continue;
    const line = world.height(...r.line[0]) >= world.height(...r.line.at(-1)) ? r.line : [...r.line].reverse(), y = world.height(...line[0]);
    if (!tops.has(r.name) || y > tops.get(r.name).y) tops.set(r.name, { run: r, line, y });
  }
  const list = [...tops.values()], rows = Math.ceil(list.length / COLS); if (!list.length) return;
  const c = document.createElement('canvas'); c.width = COLS * W; c.height = rows * H; const g = c.getContext('2d');
  const boards = [], posts = [];
  list.forEach(({ run, line }, i) => {
    const x = (i % COLS) * W, y = Math.floor(i / COLS) * H;
    g.fillStyle = '#f3f1ea'; g.fillRect(x, y, W, H); g.strokeStyle = '#1d242b'; g.lineWidth = 6; g.strokeRect(x + 3, y + 3, W - 6, H - 6);
    g.fillStyle = run.level === 'green' ? '#1f8a4c' : run.level === 'blue' ? '#1f5fb8' : run.level === 'park' ? '#e07a1f' : '#111';
    g.beginPath();
    if (run.level === 'green') g.arc(x + 34, y + H / 2, 20, 0, 7);
    else if (run.level === 'blue') g.rect(x + 15, y + H / 2 - 19, 38, 38);
    else if (run.level === 'park') g.ellipse(x + 34, y + H / 2, 24, 16, 0, 0, 7);
    else { g.moveTo(x + 34, y + 22); g.lineTo(x + 54, y + H / 2); g.lineTo(x + 34, y + H - 22); g.lineTo(x + 14, y + H / 2); }
    g.fill();
    g.fillStyle = '#14171a'; g.textBaseline = 'middle'; g.font = '700 32px sans-serif';
    g.fillText(run.name, x + 66, y + (run.gladed ? 36 : H / 2), W - 76);
    if (run.gladed) { g.font = '600 22px sans-serif'; g.fillText('GLADE', x + 66, y + 68); }
    // beside the entrance, facing whoever arrives from above
    const [ax, az] = line[0], [bx, bz] = line[1], l = Math.hypot(bx - ax, bz - az) || 1, fx = (bx - ax) / l, fz = (bz - az) / l;
    const px = ax + fx * 6 - fz * (run.half - 3), pz = az + fz * 6 + fx * (run.half - 3), py = world.height(px, pz), yaw = Math.atan2(-fx, -fz);
    const face = new THREE.PlaneGeometry(1.6, 0.6), uv = face.attributes.uv;
    for (let j = 0; j < uv.count; j++) uv.setXY(j, (i % COLS + uv.getX(j)) / COLS, 1 - (Math.floor(i / COLS) + 1 - uv.getY(j)) / rows);
    boards.push(face.translate(0, 1.75, 0.07).rotateY(yaw).translate(px, py, pz));
    posts.push(new THREE.BoxGeometry(1.68, 0.68, 0.08).translate(0, 1.75, 0.02).rotateY(yaw).translate(px, py, pz), new THREE.CylinderGeometry(0.06, 0.06, 2.2, 8).translate(0, 0.8, -0.06).rotateY(yaw).translate(px, py, pz));
  });
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  scene.add(new THREE.Mesh(mergeGeometries(boards), new THREE.MeshStandardMaterial({ map, roughness: 0.6 })));
  scene.add(new THREE.Mesh(mergeGeometries(posts), std(0x3b424a, 0.6, 0.3)));
}
