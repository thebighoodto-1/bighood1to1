// Press M: a shaded map of the lidar. Click anywhere to drop in there.
export function createMap(world, onPick) {
  const g = world.core, size = 1760, el = document.createElement('div'), cv = document.createElement('canvas');
  el.id = 'map'; el.hidden = true; cv.width = cv.height = size;
  el.innerHTML = '<p>Click anywhere to drop in. Press M to close.</p>'; el.append(cv); document.body.append(el);
  const span = g.x1 - g.x0, ctx = cv.getContext('2d'), img = ctx.createImageData(size, size), step = span / size;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const wx = g.x0 + x * step, wz = g.z0 + y * step, h = world.height(wx, wz);
    const v = Math.max(40, Math.min(250, 170 + 110 * ((world.height(wx + step, wz) - h) + (world.height(wx, wz + step) - h)) / step));
    img.data.set([v, v, v + 8, 255], (y * size + x) * 4);
  }
  const toPx = (x, z) => [(x - g.x0) / step, (z - g.z0) / step];
  const draw = at => {
    ctx.putImageData(img, 0, 0); ctx.font = 'bold 13px system-ui';
    const dot = (x, z, color, label) => { const [px, py] = toPx(x, z); ctx.fillStyle = color; ctx.beginPath(); ctx.arc(px, py, 6, 0, 7); ctx.fill(); ctx.fillStyle = '#000'; ctx.fillText(label, px + 10, py + 4); };
    dot(0, 0, '#222', 'Lodge'); world.spawns.forEach((s, i) => dot(s.x, s.z, '#d8432f', `${i + 1}`)); if (at) dot(at[0], at[2], '#1f7ae0', 'You');
  };
  cv.addEventListener('click', e => { const r = cv.getBoundingClientRect(), x = g.x0 + (e.clientX - r.left) / r.width * span, z = g.z0 + (e.clientY - r.top) / r.height * span; el.hidden = true; onPick(world.spawnAt(x, z, 'Map drop')); });
  return { toggle(at) { el.hidden = !el.hidden; if (!el.hidden) draw(at); }, close() { el.hidden = true; } };
}
