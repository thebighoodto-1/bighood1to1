// The painted paper of the trail map: shaded snow, forest and height lines from the same ground you ski on. Drawn once while the game loads.
export function paintSheet(world, cover, size) {
  const g = world.core, cv = document.createElement('canvas'); cv.width = cv.height = size;
  const ctx = cv.getContext('2d'), img = ctx.createImageData(size, size), out = img.data, step = (g.x1 - g.x0) / size, N = size + 1;
  const high = new Float32Array(N * N); for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) high[r * N + c] = world.height(g.x0 + c * step, g.z0 + r * step);
  const COARSE = 5, M = Math.ceil(size / COARSE) + 2, wood = new Float32Array(M * M); // the forest is asked about every few pixels and smoothed in between
  if (cover) for (let r = 0; r < M; r++) for (let c = 0; c < M; c++) { const x = g.x0 + c * COARSE * step, z = g.z0 + r * COARSE * step; wood[r * M + c] = cover(x, z, high[Math.min(size, r * COARSE) * N + Math.min(size, c * COARSE)]); }
  const LINE = 200 * 0.3048, BASE = 1640;
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
    const k = r * N + c, h = high[k], dx = (high[k + 1] - h) / step, dz = (high[k + N] - h) / step;
    const light = Math.max(0, Math.min(1, 0.62 + (dx + dz) * 0.62 / Math.sqrt(1 + dx * dx + dz * dz))); // lit from the top left, as maps are
    const u = c / COARSE, v = r / COARSE, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, w = j * M + i;
    const grain = ((Math.imul(c * 73856093 ^ r * 19349663, 1274126177) >>> 24) / 255 - 0.5), t = (wood[w] * (1 - a) + wood[w + 1] * a) * (1 - b) + (wood[w + M] * (1 - a) + wood[w + M + 1] * a) * b;
    const tree = Math.max(0, Math.min(0.86, (t - 0.12) * 1.7 + grain * 0.5 * Math.min(1, t * 3)));
    const level = Math.floor((h + BASE) / LINE), edge = level !== Math.floor((high[k + 1] + BASE) / LINE) || level !== Math.floor((high[k + N] + BASE) / LINE), ink = edge ? (Math.max(level, Math.floor((high[k + N] + BASE) / LINE)) % 5 === 0 ? 0.24 : 0.1) : 0;
    const o = (r * size + c) * 4, mix = (snowDark, snowLit, woodDark, woodLit, line) => { const s = snowDark + (snowLit - snowDark) * light, f = woodDark + (woodLit - woodDark) * light, v0 = s + (f - s) * tree; return v0 + (line - v0) * ink; };
    out[o] = mix(118, 252, 58, 138, 40); out[o + 1] = mix(146, 253, 88, 168, 70); out[o + 2] = mix(188, 255, 78, 146, 110); out[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}
