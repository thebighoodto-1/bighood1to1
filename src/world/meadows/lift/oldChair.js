// The chairs of the older lifts, from Liftblog's photos. As in chair.js: the grip at the origin, riders facing +z, +x the tower side.
// centre (Daisy): one pole down the middle between two rows of teal slats. bail (Easy Rider): a rounded hoop round both seats on a bent
// stem. yan (Heather Canyon): thin flat bars in the shape of a house, a plain black seat. skytrac (Buttercup): a hooked stem, two curved
// hangers to the seat and a square bar round the lot. Each grip is a plain clamp: these chairs never let go of the rope.
import { look, built } from '../kit/build.js';
import { hoop } from './chair.js';

const GREY = look('galv', 0xb4babd, { snow: 0.12 }), PALE = look('galv', 0xd3d8da, { snow: 0.15 }), BLACK = look('paint', 0x17191b, { snow: 0.12 }), DARK = look('paint', 0x24272a), ROLL = look('vinyl', 0x141517), PLATE = look('paint', 0xe9e9e4), BOLT = look('galv', 0x8b9194);
export const OLDER = ['centre', 'bail', 'yan', 'skytrac'];

/** One chair. hang = from the rope to the seat. Levels: 0 close by, 1 to 130 m, 2 beyond. */
export function oldChair(style, hang, colour, lod) {
  const S = -hang, fine = lod === 0, tube = { sides: fine ? 9 : 4, n: fine ? 7 : 2 }, thin = { sides: fine ? 7 : 3, n: fine ? 5 : 1 }, slat = look('paint', colour ?? 0xcfd4d6, { snow: 0.15 });
  const rod = (k, lk, a, b, r) => k.rod(lk, a, b, r, fine ? 8 : 4);
  if (lod === 2) return built(k => { // far away: the stem, the outline and the seat
    const W = style === 'skytrac' ? 1.16 : 0.6, lk = style === 'yan' ? BLACK : GREY, top = style === 'yan' ? -1.08 : style === 'centre' ? S + 1.0 : style === 'bail' ? -1.2 : S + 1.4;
    k.box(lk, 0.07, -top, 0.07, style === 'centre' ? -0.03 : -0.08, top / 2, 0); if (style === 'centre') k.box(lk, 0.07, top - S, 0.07, 0, (top + S) / 2, -0.1);
    k.box(lk, 2 * W * 0.8, 0.06, 0.06, 0, top, 0); k.both(() => k.bar(lk, [W * 0.8, top, 0], [W, S, -0.05], 0.06, 0.06, [1, 0, 0])); k.box(style === 'skytrac' ? PALE : slat, 2 * W - 0.1, 0.08, 0.46, 0, S, 0.02); k.box(style === 'skytrac' ? PALE : slat, 2 * W - 0.1, 0.26, 0.06, 0, S + 0.32, -0.27);
  });
  /** Boards across the chair: n of them from a to b ([y, z] of the first and the last), with gaps. */
  const slats = (k, lk, x0, x1, a, b, n, deep, thick) => { const tilt = Math.atan2(b[0] - a[0], b[1] - a[1]), m = fine ? n : 1, d = fine ? deep : Math.hypot(b[0] - a[0], b[1] - a[1]) + deep; for (let i = 0; i < m; i++) { const t = m > 1 ? i / (m - 1) : 0.5; k.at((x0 + x1) / 2, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, () => k.box(lk, x1 - x0, thick, d, 0, 0, 0, fine ? 0.006 : 0), 0, -tilt); } };
  return built(k => {
    if (style === 'centre') {
      k.box(DARK, 0.09, 0.1, 0.3, 0, 0, 0, fine ? 0.02 : 0); if (fine) { k.rod(GREY, [-0.16, 0.02, -0.02], [0.13, 0.02, -0.02], 0.02, 7); k.bolt(BOLT, -0.17, 0.02, -0.02, 0.03, 0.03); }
      const bar = S + 1.72; // the pole swings out past the wheels, comes back under the rope and drops straight down behind the riders
      hoop(k, GREY, [[-0.02, 0, 0], [-0.14, -0.1, 0, 0.12], [-0.2, -0.62, 0, 0.3], [0, bar + 0.1, -0.04, 0.26], [0, bar - 0.4, -0.06, 0.2], [0, S + 0.1, -0.2, 0.16], [0, S - 0.12, -0.14]], 0.031, tube);
      rod(k, DARK, [-0.34, bar, -0.04], [0.34, bar, -0.04], 0.018); if (fine) { k.both(() => k.rod(GREY, [0.07, bar, -0.04], [0.06, bar - 0.42, -0.07], 0.01, 6)); k.box(GREY, 0.17, 0.02, 0.05, 0, bar - 0.42, -0.07); k.box(PLATE, 0.12, 0.16, 0.01, 0, bar - 0.24, -0.02); }
      // the frame: out from the pole, down the sides with its corners cut, forward under the seat; and a lighter loop for an arm rest
      const W = 0.6, hi = S + 1.0; k.both(() => { hoop(k, GREY, [[0.02, hi, -0.08], [0.34, hi - 0.02, -0.08, 0.1], [W, hi - 0.3, -0.1, 0.14], [W + 0.03, S + 0.3, -0.26, 0.2], [W - 0.04, S - 0.1, -0.24, 0.1], [W - 0.06, S - 0.1, 0.26]], 0.019, thin); hoop(k, GREY, [[W + 0.02, S + 0.3, -0.26], [W + 0.05, S + 0.26, 0.2, 0.12], [W - 0.04, S - 0.06, 0.27]], 0.018, thin); });
      for (const z of fine ? [-0.2, 0.24] : [0.24]) rod(k, GREY, [-W + 0.04, S - 0.1, z], [W - 0.04, S - 0.1, z], 0.02); rod(k, GREY, [-W, S + 0.52, -0.31], [W, S + 0.52, -0.31], 0.016);
      for (const [a, b] of [[-0.56, -0.045], [0.045, 0.56]]) { slats(k, slat, a, b, [S - 0.02, -0.16], [S + 0.01, 0.22], 5, 0.062, 0.028); slats(k, slat, a, b, [S + 0.14, -0.25], [S + 0.46, -0.3], 4, 0.068, 0.026); }
      k.box(GREY, 0.09, 0.09, 0.5, 0, S - 0.09, 0.02, fine ? 0.01 : 0); if (fine) k.both(() => k.box(GREY, 0.03, 0.05, 0.46, 0.3, S - 0.06, 0.02));
    } else if (style === 'bail') {
      const y = -1.16, W = 0.6; k.box(GREY, 0.16, 0.07, 0.14, -0.04, 0.0, 0, fine ? 0.015 : 0); // the clip woven into the rope, and a stem bent like a dog's leg
      hoop(k, GREY, [[-0.11, 0, 0], [-0.12, -0.5, 0, 0.16], [0, -0.78, 0, 0.16], [0, y, 0]], 0.034, tube); k.box(GREY, 0.34, 0.06, 0.07, 0, y + 0.01, 0, fine ? 0.01 : 0);
      hoop(k, GREY, [[-W + 0.1, S - 0.12, 0.02], [-W - 0.04, y - 0.95, 0.01, 0.2], [-W + 0.16, y - 0.02, 0, 0.26], [W - 0.16, y - 0.02, 0, 0.26], [W + 0.04, y - 0.95, 0.01, 0.2], [W - 0.1, S - 0.12, 0.02]], 0.029, tube);
      rod(k, GREY, [-W + 0.09, S - 0.12, 0.02], [W - 0.09, S - 0.12, 0.02], 0.024);
      // the safety bar, swung up behind, and the seat's own light frame
      hoop(k, GREY, [[-W + 0.02, S + 0.3, -0.24], [-W + 0.12, y - 0.3, -0.34, 0.16], [W - 0.12, y - 0.3, -0.34, 0.16], [W - 0.02, S + 0.3, -0.24]], 0.014, thin); if (fine) k.rod(DARK, [0.02, y, 0], [0.2, y - 0.34, -0.34], 0.01, 5);
      k.both(() => { hoop(k, GREY, [[W - 0.05, S + 0.5, -0.33], [W - 0.06, S + 0.02, -0.24, 0.12], [W - 0.06, S - 0.04, 0.27]], 0.02, thin); hoop(k, GREY, [[W - 0.02, S + 0.28, -0.28], [W, S + 0.27, 0.16, 0.1], [W - 0.05, S - 0.02, 0.26]], 0.016, thin); });
      slats(k, slat, -W + 0.05, W - 0.05, [S - 0.01, -0.17], [S + 0.01, 0.23], 4, 0.085, 0.03); slats(k, slat, -W + 0.05, W - 0.05, [S + 0.22, -0.28], [S + 0.44, -0.32], 2, 0.1, 0.028); if (fine) for (const x of [-0.18, 0.18]) k.box(GREY, 0.03, 0.03, 0.48, x, S - 0.04, 0.02);
    } else if (style === 'yan') {
      const y = -1.08, W = 0.58, flat = (a, b, w = 0.05) => k.bar(BLACK, a, b, 0.028, w, [0, 0, 1]); k.box(BLACK, 0.14, 0.09, 0.22, -0.02, 0, 0, fine ? 0.015 : 0);
      flat([-0.09, 0.02, 0], [-0.4, -0.2, 0], 0.07); flat([-0.4, -0.18, 0], [-W, y, 0]); flat([-0.38, -0.2, 0], [W, y, 0]); // the grip sits over the outer side of the frame rod(k, BLACK, [-W, y - 0.03, 0], [W, y - 0.03, 0], 0.016);
      k.both(() => { flat([W, y, 0], [W + 0.01, S - 0.06, 0]); k.box(BLACK, 0.03, 0.04, 0.5, W, S - 0.05, 0.02); rod(k, BLACK, [W, S - 0.03, -0.24], [W, S + 0.36, -0.32], 0.016); rod(k, BLACK, [W, S + 0.24, -0.29], [W + 0.01, S + 0.22, 0], 0.014); });
      slats(k, slat, -W, W, [S - 0.01, -0.16], [S + 0.01, 0.22], 3, 0.13, 0.045); hoop(k, BLACK, [[-W, S + 0.1, -0.26], [-W + 0.02, S + 0.38, -0.33, 0.1], [W - 0.02, S + 0.38, -0.33, 0.1], [W, S + 0.1, -0.26]], 0.016, thin);
      slats(k, slat, -W, W, [S + 0.14, -0.26], [S + 0.25, -0.29], 2, 0.055, 0.03); if (fine) for (const x of [-0.2, 0.2]) k.rod(BLACK, [x, S, -0.22], [x, S + 0.37, -0.33], 0.012, 6);
    } else {
      const c = S + 1.72, W = 1.13; k.box(PALE, 0.2, 0.09, 0.1, -0.05, 0, 0, fine ? 0.02 : 0); k.rod(PALE, [0.0, 0.0, -0.13], [0, 0, 0.13], 0.045, fine ? 12 : 5);
      hoop(k, PALE, [[-0.12, 0.02, 0], [-0.24, c + 0.24, 0, 0.22], [-0.16, c, 0, 0.24], [0.14, c, 0]], 0.04, tube); k.box(PALE, 0.34, 0.15, 0.12, 0.02, c - 0.02, 0, fine ? 0.015 : 0); if (fine) for (const x of [-0.1, 0.02, 0.14]) for (const z of [-1, 1]) k.bolt(BOLT, x, c - 0.02, z * 0.07, 0.022, 0.03, 'z');
      k.both(() => { // each hanger curves out from the clamp, drops behind the back and hooks forward under the seat
        hoop(k, PALE, [[0.05, c - 0.04, 0], [0.34, c - 0.06, 0, 0.16], [0.52, c - 0.38, -0.04, 0.2], [0.4, c - 0.72, -0.12, 0.25], [0.52, S + 0.5, -0.34, 0.25], [0.52, S + 0.02, -0.3, 0.16], [0.52, S - 0.14, -0.16, 0.1], [0.52, S - 0.12, 0.2, 0.08], [0.52, S - 0.03, 0.27]], 0.032, tube);
        hoop(k, PALE, [[0, c - 0.62, 0.02], [W - 0.06, c - 0.62, 0.02, 0.12], [W, S + 0.5, 0.04, 0.2], [W + 0.05, S + 0.3, -0.02, 0.1], [W + 0.04, S - 0.12, 0.12, 0.1], [W - 0.2, S - 0.16, 0.2]], 0.021, thin); hoop(k, PALE, [[W - 0.02, S + 0.34, -0.26], [W + 0.02, S + 0.3, 0.12, 0.12], [W - 0.02, S, 0.24]], 0.018, thin); if (fine) k.rod(DARK, [0.45, c - 0.55, -0.06], [0.52, c - 0.76, 0.02], 0.02, 6);
      });
      const SEAT = look('galv', 0xe3e7e9, { snow: 0.15 }); slats(k, SEAT, -W + 0.06, W - 0.06, [S - 0.02, -0.2], [S, 0.16], 4, 0.1, 0.03); slats(k, SEAT, -W + 0.06, W - 0.06, [S + 0.2, -0.27], [S + 0.46, -0.32], 3, 0.105, 0.028); k.rod(ROLL, [-W + 0.05, S - 0.01, 0.25], [W - 0.05, S - 0.01, 0.25], 0.048, fine ? 12 : 5);
      if (fine) { k.box(PLATE, 0.2, 0.14, 0.01, 0, c - 0.02, 0.07); k.both(() => k.box(PALE, 0.04, 0.05, 0.48, W - 0.08, S - 0.05, 0)); }
    }
  });
}
