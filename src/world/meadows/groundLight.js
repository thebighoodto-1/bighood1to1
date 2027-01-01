// Light the shape of the mountain decides, worked out once at load: where ridges stand in the sun's way, and how much sky each
// spot can see past hills and trees. Every surface reads it, so snow, trees and lifts go into the mountain's shadow together.
const DIRS = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4 + 0.2), Math.sin(i * Math.PI / 4 + 0.2)]), REACH = [1, 2, 4, 9, 20];

/** One square picture, n x n texels of: how far the shadow's ceiling is above the ground (m), the ground (m), half the width of the
 *  shadow's soft edge (m), and the share of the sky in view. cover(x, z, y) = how thick the forest is. */
export function bakeGroundLight(height, sun, x0, z0, size, n, cover) {
  const c = size / n, flat = Math.hypot(sun[0], sun[2]), sx = sun[0] / flat, sz = sun[2] / flat, rise = sun[1] / flat;
  const ground = new Float32Array(n * n), top = new Float32Array(n * n).fill(-1e4), from = new Float32Array(n * n);
  for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) ground[r * n + q] = height(x0 + (q + 0.5) * c, z0 + (r + 0.5) * c);
  // walk away from the sun a row at a time: each spot's shadow ceiling is its sunward neighbour's, lowered by the slope of the light
  const rows = Math.abs(sz) > Math.abs(sx), k = Math.sign(rows ? sz : sx), slip = rows ? sx / Math.abs(sz) : sz / Math.abs(sx), step = c * Math.hypot(1, slip);
  for (let a = 1; a < n; a++) {
    const i = k > 0 ? n - 1 - a : a, p = i + k;
    for (let j = 0; j < n; j++) {
      const f = j + slip, b = Math.floor(f), u = f - b; if (b < 0 || b >= n - 1) continue;
      const id = rows ? i * n + j : j * n + i, A = rows ? p * n + b : b * n + p, B = rows ? A + 1 : A + n, freshA = ground[A] >= top[A], freshB = ground[B] >= top[B];
      top[id] = (freshA ? ground[A] : top[A]) * (1 - u) + (freshB ? ground[B] : top[B]) * u - rise * step;
      from[id] = (freshA ? 0 : from[A]) * (1 - u) + (freshB ? 0 : from[B]) * u + step;
    }
  }
  const m = n >> 1, sky = new Float32Array(m * m); // the sky in view changes slowly, so half the detail will do
  for (let r = 0; r < m; r++) for (let q = 0; q < m; q++) {
    const h = ground[r * 2 * n + q * 2]; let lost = 0;
    for (const [dx, dz] of DIRS) {
      let t = 0;
      for (const e of REACH) { const cc = Math.min(m - 1, Math.max(0, Math.round(q + dx * e))), rr = Math.min(m - 1, Math.max(0, Math.round(r + dz * e))), v = (ground[rr * 2 * n + cc * 2] - h) / (e * c * 2); if (v > t) t = v; }
      lost += t * t / (1 + t * t);
    }
    // (only part is lost: what hides the sky is snow too, and throws light back)
    sky[r * m + q] = (1 - lost / 8 * 0.6) * (1 - 0.24 * (cover ? cover(x0 + (q + 0.5) * c * 2, z0 + (r + 0.5) * c * 2, h) : 0));
  }
  const out = new Float32Array(n * n * 4);
  for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) {
    const i = r * n + q, fq = Math.min(m - 1.001, q / 2), fr = Math.min(m - 1.001, r / 2), a = fq | 0, b = fr | 0, u = fq - a, v = fr - b, s = b * m + a;
    out[i * 4] = Math.max(-8, top[i] - ground[i]); out[i * 4 + 1] = ground[i]; out[i * 4 + 2] = Math.max(0.35, from[i] * 0.0047); // the sun is half a degree wide
    out[i * 4 + 3] = (sky[s] * (1 - u) + sky[s + 1] * u) * (1 - v) + (sky[s + m] * (1 - u) + sky[s + m + 1] * u) * v;
  }
  return out;
}
