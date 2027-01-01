// Bamboo and rope along closed edges, and the blue queue nets, posts and bins at the lifts. Merged by stretch of mountain,
// so only the one or two near you are drawn.
import * as THREE from 'three';
import { look, built } from './kit/build.js';
import { fenceLines } from './fenceLines.js';

const BAMBOO = look('log', 0xc79a5c), ROPE = look('paint', 0xd8431f), YELLOW = look('paint', 0xe3b71c), FLAG = look('paint', 0xe8641c), NET = look('net', 0x1d3f7a), BLUE = look('paint', 0x2c62ad), PAD = look('vinyl', 0x17191b, { snow: 0.3 }), CORD = look('paint', 0x17305c), CELL = 500, REACH = 380;
const string = (k, lk, pts, r) => { for (let i = 1; i < pts.length; i++) k.rod(lk, pts[i - 1], pts[i], r, 4, r, true); };
const wob = (i, k) => Math.sin(i * 12.9898 + k * 78.233) * 0.5;

function rope(k, pts, ground, n) {
  const tops = pts.map(([x, z], i) => { const y = ground(x, z), h = 1.75 + wob(i, n) * 0.25, a = wob(i, n + 1) * 0.14, b = wob(i, n + 2) * 0.14; k.rod(BAMBOO, [x, y - 0.5, z], [x + a * h, y + h, z + b * h], 0.02, 6, 0.013); return [x + a * 1.1, y + 1.1, z + b * 1.1]; }), lk = n % 3 ? ROPE : YELLOW;
  for (let i = 1; i < tops.length; i++) { const a = tops[i - 1], b = tops[i], line = [0, 0.25, 0.5, 0.75, 1].map(t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.72 * t * (1 - t), a[2] + (b[2] - a[2]) * t]); string(k, lk, line, 0.011);
    for (const j of [1, 3]) { const q = line[j], l = Math.hypot(b[0] - a[0], b[2] - a[2]), ux = (b[0] - a[0]) / l * 0.11, uz = (b[2] - a[2]) / l * 0.11; if ((i + j + n) % 3) k.skin(FLAG, [[[q[0] - ux, q[1], q[2] - uz], [q[0] + ux, q[1], q[2] + uz]], [[q[0] - 0.02, q[1] - 0.24, q[2] + 0.02], [q[0] + 0.02, q[1] - 0.24, q[2] + 0.02]]], { two: true }); } }
}
function net(k, pts, ground) {
  const at = pts.map(([x, z]) => [x, ground(x, z), z]); at.forEach(([x, y, z], i) => { const end = i === 0 || i === at.length - 1; k.rod(BLUE, [x, y - 0.5, z], [x, y + 1.12, z], 0.022, 7); if (end) { k.rod(PAD, [x, y - 0.1, z], [x, y + 1.0, z], 0.1, 10); k.rod(PAD, [x, y + 1.0, z], [x, y + 1.05, z], 0.1, 10, 0.04); } });
  const row = h => at.map(([x, y, z], i) => [x, y + h - (i % 2 ? 0.02 : 0), z]); k.skin(NET, [row(0.12), row(0.95)], { two: true, swap: true }); for (const h of [0.95, 0.12]) string(k, CORD, row(h), 0.012);
}
function bins(k, pts, ground) { pts.forEach(([x, z], i) => { const y = ground(x, z), lk = look('paint', i ? 0x2d6b46 : 0x2456a0); k.upright(lk, [[0.24, -0.1], [0.3, 0.82], [0.33, 0.84], [0.33, 0.9], [0.29, 0.91]], x, y, z, 16); k.rod(look('paint', i ? 0x24573a : 0x1d4784, { snow: 0.7 }), [x, y + 0.88, z], [x, y + 0.95, z], 0.31, 16, 0.2); }); }

export function buildFences(scene, world, lines, runs) {
  const ground = (x, z) => world.height(x, z), cells = new Map(), make = { rope, net, bins };
  fenceLines(world, lines, runs).forEach((f, n) => { const [x, z] = f.pts[f.pts.length >> 1], key = Math.floor(x / CELL) + ',' + Math.floor(z / CELL); (cells.get(key) || cells.set(key, []).get(key)).push([f, n]); });
  const list = [...cells.values()].map(fs => { const mesh = built(k => { for (const [f, n] of fs) make[f.kind](k, f.pts, ground, n); }).mesh(); scene.add(mesh); mesh.geometry.computeBoundingSphere(); return { mesh, ...mesh.geometry.boundingSphere }; });
  return { update(camera) { for (const { mesh, center, radius } of list) mesh.visible = center.distanceTo(camera.position) < radius + REACH; } };
}
