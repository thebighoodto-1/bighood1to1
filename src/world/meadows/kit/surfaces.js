// The materials of everything built: galvanised steel, paint, ribbed panels, timber, concrete, rubber, glazing, lit rooms, rock, snow.
// Each is one 512 px layer of two stacked textures, so a whole lift tower or lodge is a single mesh with a single material.
// Painted in code at load. A = colour + roughness, B = bump direction + metalness + holes.
const N = 512, M = N - 1;
/** Metres one tile covers, by layer. */
export const LAYERS = { galv: 1.2, paint: 2, rib: 1, batten: 1.6, wood: 1.6, log: 1.2, concrete: 2.4, rubber: 0.5, vinyl: 0.6, grate: 0.4, glass: 2, room: 3, snow: 2, rock: 3, cloth: 0.5, seam: 1.6, perf: 1, rope: 0.16, net: 0.5 };
export const layerIndex = Object.fromEntries(Object.keys(LAYERS).map((k, i) => [k, i]));

const hash = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Smooth noise that wraps, `cells` blobs across the tile. */
function noise(cellsX, cellsY, seed) {
  const out = new Float32Array(N * N), fade = t => t * t * (3 - 2 * t);
  for (let y = 0; y < N; y++) {
    const fy = y / N * cellsY, y0 = Math.floor(fy), ty = fade(fy - y0), y1 = (y0 + 1) % cellsY;
    for (let x = 0; x < N; x++) {
      const fx = x / N * cellsX, x0 = Math.floor(fx), tx = fade(fx - x0), x1 = (x0 + 1) % cellsX;
      const a = hash(x0, y0, seed), b = hash(x1, y0, seed), c = hash(x0, y1, seed), d = hash(x1, y1, seed);
      out[y * N + x] = (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
    }
  }
  return out;
}
/** Crystal cells (the spangle on galvanised steel): a flat random value per cell, and the distance to the cell's edge. */
function cells(n, seed) {
  const id = new Float32Array(N * N), edge = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const fx = x / N * n, fy = y / N * n, cx = Math.floor(fx), cy = Math.floor(fy); let a = 9, b = 9, who = 0;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const gx = (cx + i + n) % n, gy = (cy + j + n) % n, d = Math.hypot(cx + i + hash(gx, gy, seed) - fx, cy + j + hash(gx, gy, seed + 1) - fy);
      if (d < a) { b = a; a = d; who = hash(gx, gy, seed + 2); } else if (d < b) b = d;
    }
    id[y * N + x] = who; edge[y * N + x] = b - a;
  }
  return { id, edge };
}

export function paintLayers() {
  const names = Object.keys(LAYERS), A = new Uint8Array(N * N * 4 * names.length), B = new Uint8Array(N * N * 4 * names.length);
  const soft = noise(4, 4, 1), mid = noise(16, 16, 2), fine = noise(64, 64, 3), grit = noise(256, 256, 4), streak = noise(48, 3, 5), grain = noise(6, 128, 6), crystal = cells(44, 7), stones = cells(9, 11);
  const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const wave = (u, n) => 0.5 - 0.5 * Math.cos(u * n * 2 * Math.PI);
  /** Trapezoid rib profile: n ribs across the tile, `top` of each rib flat. */
  const trap = (u, n, top = 0.3, side = 0.12) => { const t = Math.abs(((u * n) % 1) - 0.5) * 2; return 1 - step(top, top + side * 2, t); };
  const h = new Float32Array(N * N), px = [0, 0, 0, 0, 0, 1]; // r g b roughness metalness solid
  // every painter sets px and returns the height in millimetres
  const paint = {
    galv: (i) => { const s = crystal.id[i], dull = 0.55 * soft[i] + 0.45 * streak[i], g = 0.66 + 0.09 * (s - 0.5) + 0.2 * (dull - 0.5) + 0.05 * (grit[i] - 0.5); px[0] = g * 0.98; px[1] = g; px[2] = g * 1.015; px[3] = 0.42 + 0.16 * dull + 0.1 * s; px[4] = 0.72 - 0.25 * step(0.55, 0.85, dull); return 0.1 * s + 0.15 * soft[i]; },
    paint: (i) => { const d = soft[i] * 0.5 + streak[i] * 0.5, g = 0.93 + 0.07 * (fine[i] - 0.5) - 0.05 * step(0.6, 0.95, d); px[0] = g; px[1] = g * 0.995; px[2] = g * 0.985; px[3] = 0.42 + 0.18 * d + 0.08 * (grit[i] - 0.5); px[4] = 0; return 0.05 * fine[i] + 0.08 * soft[i]; },
    rib: (i, u) => { const r = trap(u, 5, 0.34, 0.1), d = streak[i], g = 0.9 + 0.08 * r - 0.16 * step(0.55, 0.95, d) * (1 - 0.4 * r) + 0.04 * (grit[i] - 0.5); px[0] = g; px[1] = g; px[2] = g * 0.985; px[3] = 0.44 + 0.2 * d; px[4] = 0; return 22 * r; },
    batten: (i, u) => { const r = trap(u, 4, 0.1, 0.05), d = streak[i], g = 0.92 - 0.045 * step(0.5, 0.95, d) + 0.04 * (soft[i] - 0.5) - (Math.abs(((u * 4) % 1) - 0.5) > 0.05 && Math.abs(((u * 4) % 1) - 0.5) < 0.12 ? 0.26 : 0); px[0] = g; px[1] = g * 0.99; px[2] = g * 0.97; px[3] = 0.55 + 0.2 * d; px[4] = 0; return 28 * r; },
    wood: (i, u, v, x, y) => { // tongue and groove pine, boards running along u, each its own shade, with knots
      const n = 12, b = Math.floor(v * n), f = v * n - b, k = hash(b, 3, 9), gx = (x + Math.floor(k * N)) & M, lines = grain[(y * N + gx)], knotX = hash(b, 5, 9), du = Math.abs(((u - knotX + 1.5) % 1) - 0.5), knot = Math.exp(-((du * 46) ** 2 + ((f - 0.35 - 0.3 * k) * 5) ** 2)), groove = f < 0.035 || f > 0.975 ? 1 : 0;
      const t = 0.86 + 0.24 * (k - 0.5) + 0.16 * (lines - 0.5) - 0.42 * knot - 0.5 * groove; px[0] = t; px[1] = t * (0.84 - 0.16 * knot); px[2] = t * (0.58 - 0.2 * knot); px[3] = 0.55 + 0.18 * lines; px[4] = 0; return 1.0 * lines - 5 * groove; },
    log: (i, u, v, x, y) => { const g = grain[((x * 1) & M) * N + y] , crack = step(0.78, 0.92, g), t = 0.72 + 0.3 * (g - 0.5) + 0.16 * (soft[i] - 0.5) - 0.3 * crack; px[0] = t; px[1] = t * 0.94; px[2] = t * 0.86; px[3] = 0.85; px[4] = 0; return 2 * g - 3 * crack; },
    concrete: (i, u, v) => { const line = v % 0.5 < 0.006 ? 1 : 0, hole = (Math.hypot((u % 0.5) - 0.25, (v % 0.5) - 0.25) < 0.009) ? 1 : 0, d = 0.5 * soft[i] + 0.5 * mid[i], wet = step(0.55, 0.9, streak[i]), g = 0.62 + 0.18 * (d - 0.5) + 0.09 * (grit[i] - 0.5) - 0.05 * wet - 0.2 * (line + hole); px[0] = g; px[1] = g * 0.985; px[2] = g * 0.95; px[3] = 0.9 - 0.12 * wet; px[4] = 0; return 1.2 * fine[i] + 0.8 * grit[i] - 4 * line - 12 * hole; },
    rubber: (i) => { const g = 0.9 + 0.2 * (fine[i] - 0.5) + 0.2 * step(0.6, 0.9, soft[i]); px[0] = px[1] = px[2] = clamp(g); px[3] = 0.72 + 0.16 * mid[i]; px[4] = 0; return 0.3 * grit[i]; },
    vinyl: (i, u, v) => { const s = Math.abs(u - 0.5) > 0.485 ? 1 : 0, g = 0.88 + 0.16 * (fine[i] - 0.5) + 0.12 * (soft[i] - 0.5); px[0] = px[1] = px[2] = clamp(g); px[3] = 0.5 + 0.16 * soft[i]; px[4] = 0; return 0.5 * fine[i] + 2.5 * soft[i] - 3 * s; },
    grate: (i, u, v) => { // bearing bars close together, twisted cross bars farther apart
      const a = Math.abs(((u * 12) % 1) - 0.5), b = Math.abs(((v * 4) % 1) - 0.5), bar = a > 0.36, cross = b > 0.42; px[0] = px[1] = px[2] = bar ? 0.6 : 0.5; px[3] = 0.5; px[4] = 0.8; px[5] = bar || cross ? 1 : 0; return bar ? 6 : 2; },
    glass: (i, u, v) => { const g = 0.86 + 0.14 * soft[i] + 0.06 * (streak[i] - 0.5); px[0] = g; px[1] = g; px[2] = g; px[3] = 0.1 + 0.1 * step(0.5, 0.9, streak[i]) + 0.04 * soft[i]; px[4] = 0; return 1.5 * soft[i]; },
    room: (i, u, v) => { // a window with the lights on behind it: lamps, furniture and people out of focus
      const lamp = step(0.52, 0.85, mid[i]), deep = 0.3 + 0.45 * soft[i] - 0.22 * step(0.5, 0.7, streak[i]), g = deep + 0.34 * lamp; px[0] = clamp(g); px[1] = clamp(g * 0.84); px[2] = clamp(g * (0.56 + 0.12 * lamp)); px[3] = 0.12; px[4] = 0; return 1.5 * soft[i]; },
    snow: (i) => { const g = 0.95 + 0.05 * (mid[i] - 0.5) + 0.04 * (grit[i] - 0.5); px[0] = g * 0.985; px[1] = g * 0.995; px[2] = Math.min(1, g * 1.01); px[3] = 0.9; px[4] = 0; return 26 * soft[i] + 7 * mid[i] + 0.6 * grit[i]; },
    rock: (i) => { const c = stones.edge[i], d = 0.45 * soft[i] + 0.3 * mid[i] + 0.25 * fine[i], lichen = step(0.66, 0.78, mid[i]) * step(0.45, 0.7, soft[i]), g = 0.52 + 0.5 * (d - 0.5) + 0.16 * (grit[i] - 0.5) - 0.07 * (1 - step(0, 0.05, c)); px[0] = mix(g * 1.03, g * 1.0, lichen); px[1] = mix(g * 0.98, g * 1.12, lichen); px[2] = mix(g * 0.93, g * 0.82, lichen); px[3] = 0.92; px[4] = 0; return 60 * d + 14 * fine[i] + 5 * grit[i] + 6 * step(0, 0.08, c) + 22 * stones.id[i]; },
    cloth: (i, u, v, x, y) => { const g = 0.9 + 0.14 * (soft[i] - 0.5) + 0.12 * (((x >> 1) + (y >> 1)) & 1 ? 0.5 : -0.5) * 0.5; px[0] = px[1] = px[2] = clamp(g); px[3] = 0.82; px[4] = 0; return 9 * soft[i] + 3 * mid[i]; },
    seam: (i, u) => { const r = trap(u, 4, 0.02, 0.03), d = streak[i], g = 0.9 - 0.1 * step(0.5, 0.95, d) + 0.06 * (soft[i] - 0.5); px[0] = px[1] = px[2] = g; px[3] = 0.42 + 0.2 * d; px[4] = 0.25; return 30 * r; },
    rope: (i, u, v) => { const t = ((u * 3 + v) % 1) * 2 - 1, r = Math.sqrt(1 - t * t * 0.9), g = 0.5 + 0.42 * r + 0.1 * (grit[i] - 0.5); px[0] = px[1] = px[2] = g; px[3] = 0.5; px[4] = 0.6; return 7 * r; },
    net: (i, u, v) => { const a = Math.abs(((u * 10) % 1) - 0.5), b = Math.abs(((v * 10) % 1) - 0.5), cord = a > 0.33 || b > 0.33; px[0] = px[1] = px[2] = 0.85; px[3] = 0.8; px[4] = 0; px[5] = cord ? 1 : 0; return cord ? 1 : 0; },
    perf: (i, u, v) => { const a = Math.hypot((u * 24) % 1 - 0.5, (v * 24) % 1 - 0.5) < 0.3; px[0] = px[1] = px[2] = a ? 0.12 : 0.8; px[3] = 0.5; px[4] = a ? 0 : 0.7; return a ? -4 : 0; },
  };
  names.forEach((name, layer) => {
    const at = layer * N * N * 4, fn = paint[name], mm = LAYERS[name] * 1000 / N; // millimetres a texel spans
    for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
      px[5] = 1; h[i] = fn(i, x / N, y / N, x, y); const o = at + i * 4;
      A[o] = clamp(px[0]) * 255; A[o + 1] = clamp(px[1]) * 255; A[o + 2] = clamp(px[2]) * 255; A[o + 3] = clamp(px[3]) * 255; B[o + 2] = clamp(px[4]) * 255; B[o + 3] = px[5] * 255;
    }
    for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
      const dx = (h[y * N + ((x + 1) & M)] - h[y * N + ((x - 1) & M)]) / (2 * mm), dy = (h[((y + 1) & M) * N + x] - h[((y - 1) & M) * N + x]) / (2 * mm), l = 1 / Math.hypot(dx, dy, 1), o = at + i * 4;
      B[o] = (-dx * l * 0.5 + 0.5) * 255; B[o + 1] = (-dy * l * 0.5 + 0.5) * 255;
    }
  });
  return { A, B, size: N, depth: names.length };
}
