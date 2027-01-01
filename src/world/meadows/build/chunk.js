// The numbers for one square of terrain. Pure, so it can run in the background builder.
export const SEG = 64;

/** lit = the lie of the ground just here: 0.5 even, towards 0 in a dip, towards 1 on a crest. */
export function buildChunk(h, x, z, size, cover) {
  const cell = size / SEG, N = SEG + 3, pos = new Float32Array(N * N * 3), nor = new Float32Array(N * N * 3), lit = new Float32Array(N * N), wood = new Float32Array(N * N);
  const e = Math.max(cell, 1);
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const skirt = r === 0 || c === 0 || r === N - 1 || c === N - 1;
    const px = x + Math.min(SEG, Math.max(0, c - 1)) * cell, pz = z + Math.min(SEG, Math.max(0, r - 1)) * cell, i = r * N + c, k = i * 3, y = h(px, pz);
    const nx = h(px - e, pz) - h(px + e, pz), ny = 2 * e, nz = h(px, pz - e) - h(px, pz + e), l = Math.hypot(nx, ny, nz);
    pos[k] = px; pos[k + 1] = y - (skirt ? 1 + cell * 2 : 0); pos[k + 2] = pz; // skirts hide the seams between detail levels
    nor[k] = nx / l; nor[k + 1] = ny / l; nor[k + 2] = nz / l; lit[i] = Math.min(1, Math.max(0, 0.5 + (y - (h(px - 5, pz) + h(px + 5, pz) + h(px, pz - 5) + h(px, pz + 5)) / 4) * 0.8));
    if (cover) wood[i] = cover(px, pz, y);
  }
  // how far the real ground strays from this mesh: flat squares never need splitting
  let error = 0; const y = (c, r) => pos[((r + 1) * N + c + 1) * 3 + 1];
  for (let r = 1; r < SEG - 1; r += 2) for (let c = 1; c < SEG - 1; c += 2)
    error = Math.max(error, Math.abs(h(x + (c + 0.5) * cell, z + (r + 0.5) * cell) - (y(c, r) + y(c + 1, r) + y(c, r + 1) + y(c + 1, r + 1)) / 4), Math.abs(h(x + c * cell, z + r * cell) - (y(c - 1, r) + y(c + 1, r) + y(c, r - 1) + y(c, r + 1)) / 4) * 0.5);
  return { pos, nor, lit, wood, error };
}
