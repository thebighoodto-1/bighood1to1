// Is a whole square of mountain out of sight behind a ridge? Then neither its ground nor its trees need drawing.
const STEPS = 18, CLEAR = 3, LIFT = 6;

/** True only if the top of the square (height `top`) is blocked everywhere we look. The eye is raised a little, so things
 *  are already being drawn when you come over a crest. */
export function behindRidge(height, eye, x, z, size, top) {
  const n = size > 1024 ? 9 : size > 300 ? 5 : 3, ey = eye.y + LIFT;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const dx = x + size * i / (n - 1) - eye.x, dz = z + size * j / (n - 1) - eye.z, dy = top - ey;
    let blocked = false;
    for (let k = 1; k < STEPS && !blocked; k++) { const t = (k / STEPS) ** 1.6; blocked = height(eye.x + dx * t, eye.z + dz * t) > ey + dy * t + CLEAR; }
    if (!blocked) return false;
  }
  return true;
}

const EVERY = 8;
/** Remembers the answer on the square itself (`n.behind`) and asks again every few frames, a share of the squares at a time; at once after
 *  a jump to somewhere else. The big far squares ask again when you have moved 20 m: their view changes slowly and asking costs more. */
export function outOfSight(height, eye, n, top, frame) {
  const d = Math.hypot(Math.max(n.x - eye.x, 0, eye.x - n.x - n.size), Math.max(n.z - eye.z, 0, eye.z - n.z - n.size)), big = n.size > 1024;
  if (d < 250 || big && (d < 9000 || n.size > 16384)) return (n.behind = false);
  n.slot ??= Math.floor(Math.abs(n.x * 7 + n.z * 13) / 128) % EVERY;
  const moved = n.behind === undefined ? Infinity : Math.hypot(eye.x - n.fromX, (eye.y - n.fromY) * 3, eye.z - n.fromZ);
  if (moved > (big ? 20 : 60) || !big && (frame + n.slot) % EVERY === 0) { n.behind = behindRidge(height, eye, n.x, n.z, n.size, top); n.fromX = eye.x; n.fromY = eye.y; n.fromZ = eye.z; }
  return n.behind;
}
/** Draw near things first, in widening bands, so the graphics card can skip whatever they cover. Ground before far trees. */
export const band = (eye, n) => {
  const d = Math.hypot(Math.max(n.x - eye.x, 0, eye.x - n.x - n.size), Math.max(n.z - eye.z, 0, eye.z - n.z - n.size));
  return 1 + 2 * Math.floor(Math.log2(1 + d / 48) * 2);
};
