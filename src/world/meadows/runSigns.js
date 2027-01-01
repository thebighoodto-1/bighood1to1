// Trail signs as the resort has them: low brown boards, one trail to a row in white capitals, a white square with an arrow
// at the end it points to. One post of them at the top of each named run; runs that start together share a board.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { look, built } from './kit/build.js';

const COLS = 4, W = 512, H = 76, WIDE = 2.5, ROW = WIDE * H / W, TOGETHER = 30;
const POST = look('galv', 0xb4babd, { snow: 0.3 }), BACK = look('paint', 0x5a3a22, { snow: 0.5 }), PAD = look('vinyl', 0x1b1d1f, { snow: 0.25 }), SNOW = look('snow');

function paint(g, x, y, { run, turn }) {
  const right = turn < 0, sq = H - 8, ax = right ? x + W - sq - 4 : x + 4, cy = y + H / 2; // the arrow sits at the end it points to
  g.fillStyle = '#6a4324'; g.fillRect(x, y, W, H); g.fillStyle = 'rgba(0,0,0,.12)'; for (let i = 0; i < 7; i++) g.fillRect(x, y + ((i * 29) % H), W, 1); g.fillStyle = '#d8cfbf'; g.fillRect(x, y + H - 2, W, 2);
  g.fillStyle = '#f2f0ea'; g.fillRect(ax, y + 4, sq, sq); g.save(); g.translate(ax + sq / 2, cy); g.rotate(-turn); g.strokeStyle = '#15181a'; g.lineWidth = 9; g.beginPath(); g.moveTo(0, 23); g.lineTo(0, -20); g.moveTo(-17, -3); g.lineTo(0, -21); g.lineTo(17, -3); g.stroke(); g.restore();
  const sx = right ? x + 34 : x + W - 34; g.lineWidth = 3; g.strokeStyle = '#f2f0ea'; g.fillStyle = { green: '#1f8a4c', blue: '#2361b5', park: '#e07a1f' }[run.level] || '#121416'; g.beginPath();
  if (run.level === 'green') g.arc(sx, cy, 18, 0, 7); else if (run.level === 'blue') g.rect(sx - 17, cy - 17, 34, 34); else if (run.level === 'park') g.ellipse(sx, cy, 22, 14, 0, 0, 7); else { g.moveTo(sx, cy - 23); g.lineTo(sx + 21, cy); g.lineTo(sx, cy + 23); g.lineTo(sx - 21, cy); g.closePath(); } g.fill(); g.stroke();
  const room = W - sq - 82, tx = right ? x + 66 + room / 2 : x + sq + 14 + room / 2; g.fillStyle = '#f6f3ea'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 38px "Trebuchet MS", "Gill Sans", Arial, sans-serif';
  if (!run.gladed) return g.fillText(run.name.toUpperCase(), tx, cy + 2, room); g.fillText(run.name.toUpperCase(), tx, cy - 9, room); g.font = '700 19px "Trebuchet MS", Arial, sans-serif'; g.fillText('GLADES', tx, cy + 22, room);
}
export function buildRunSigns(scene, world, runs) {
  const tops = new Map(); // one row per name, at its highest end
  for (const r of runs) {
    if (!r.name || r.level === 'double') continue;
    const line = world.height(...r.line[0]) >= world.height(...r.line.at(-1)) ? r.line : [...r.line].reverse(), y = world.height(...line[0]);
    if (!tops.has(r.name) || y > tops.get(r.name).y) tops.set(r.name, { run: r, line, y });
  }
  const list = [...tops.values()], posts = []; if (!list.length) return;
  for (const t of list) { const [ax, az] = t.line[0], [bx, bz] = t.line[1], l = Math.hypot(bx - ax, bz - az) || 1; t.f = [(bx - ax) / l, (bz - az) / l]; const p = posts.find(p => p.rows.length < 4 && Math.hypot(p.at[0] - ax, p.at[1] - az) < TOGETHER); if (p) p.rows.push(t); else posts.push({ at: [ax, az], f: t.f, half: t.run.half, rows: [t] }); }
  const lines = Math.ceil(list.length / COLS), c = document.createElement('canvas'); c.width = COLS * W; c.height = lines * H; const g = c.getContext('2d'), boards = []; let n = 0;
  const clear = (x, z) => runs.every(r => r.level === 'double' || r.line.every(([u, w]) => Math.hypot(x - u, z - w) > 7)); // never in the middle of a run
  const body = built(k => { for (const { at, f, half, rows } of posts) {
    let x, z; for (const s of [half - 3, 3 - half, half + 1, -half - 1]) { x = at[0] + f[0] * 6 - f[1] * s; z = at[1] + f[1] * 6 + f[0] * s; if (clear(x, z)) break; } // beside the entrance, facing whoever arrives from above
    const y = world.height(x, z), yaw = Math.atan2(-f[0], -f[1]), base = 1.55, high = rows.length * ROW;
    rows.sort((a, b) => a.run.name < b.run.name ? -1 : 1).forEach((t, i) => {
      const turn = Math.max(-1.57, Math.min(1.57, Math.atan2(f[1] * t.f[0] - f[0] * t.f[1], f[0] * t.f[0] + f[1] * t.f[1]))), side = Math.abs(turn) < 0.25 ? 0 : turn, u = n % COLS, v = Math.floor(n++ / COLS); paint(g, u * W, v * H, { run: t.run, turn: side });
      const face = new THREE.PlaneGeometry(WIDE, ROW), uv = face.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setXY(j, (u + uv.getX(j)) / COLS, 1 - (v + 1 - uv.getY(j)) / lines); boards.push(face.translate(0, base + high - ROW * (i + 0.5), 0.085).rotateY(yaw).translate(x, y, z));
    });
    k.at(x, y, z, () => { k.box(BACK, WIDE + 0.06, high + 0.06, 0.05, 0, base + high / 2, 0.055); for (const s of [-0.85, 0.85]) { k.box(POST, 0.09, base + high + 0.9, 0.09, s, (base + high - 0.7) / 2, -0.02, 0.01); k.rod(PAD, [s, 0.15, -0.02], [s, 1.25, -0.02], 0.13, 10); for (const h of [0.12, high - 0.12]) k.bolt(POST, s, base + h, 0.088, 0.02, 0.02, 'z'); } k.box(SNOW, WIDE + 0.02, 0.09, 0.12, 0, base + high + 0.06, 0.04, 0.035); }, yaw);
  } });
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const faces = new THREE.Mesh(mergeGeometries(boards), new THREE.MeshStandardMaterial({ map, roughness: 0.6 })); faces.receiveShadow = true; scene.add(faces, body.mesh());
}
