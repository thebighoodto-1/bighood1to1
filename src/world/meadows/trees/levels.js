// The forest is drawn in squares. Far squares are big and hold a thin share of the trees; coming closer, each splits into
// finer ones that hold more. Every square picks from the same trees, so a tree never moves when its square is swapped.
export const ROOT = 4096, REACH = 16384; // out to the edge of the terrain
// size -> share of the trees held, distance inside which it splits, into what, and which far shape it is drawn with
export const LEVELS = {
  4096: { keep: 0.018, split: 7000, child: 1024, shape: 3 },
  1024: { keep: 0.12, split: 2600, child: 256, shape: 3 },
  256: { keep: 0.65, split: 650, fade: 0.8, child: 128, shape: 1 },
  128: { keep: 1, split: 0, shape: 0 },
};
const FADE = 0.5, EACH = 0.2; // thinning starts at this share of the split distance (later close by, where it would show); each tree takes this much of it to go
/** The steps at which the forest thins with distance: between `from` and `to` metres the share standing falls from `fine` to `keep`. */
export const THINNING = Object.values(LEVELS).filter(L => L.child).map(L => ({ from: L.split * (L.fade ?? FADE), to: L.split, keep: L.keep, fine: LEVELS[L.child].keep }));
/** Shader text: how far gone a tree of this rank is at distance d, highest ranks first. */
export const goneGlsl = ({ from, to, keep, fine }, rank) => {
  const n = v => v.toFixed(4);
  return `${rank} < ${n(keep)} ? 0.0 : smoothstep(0.0, ${n(EACH)}, (d - ${n(from)}) / ${n(to - from)} - ${n(1 - EACH)} * (1.0 - min(1.0, (${rank} - ${n(keep)}) / ${n(fine - keep)})))`;
};
/** Trees ranked at or above this have all vanished at distance d, so they need not be drawn. */
export function rankLimit(d) {
  let limit = 1;
  for (const { from, to, keep, fine } of THINNING) {
    const s = (d - from) / (to - from);
    if (s > EACH) limit = Math.min(limit, Math.max(keep, keep + (fine - keep) * (1 - (s - EACH) / (1 - EACH))));
  }
  return limit;
}
// a square drawn with the key shape switches to the lighter one beyond this distance
export const LIGHTER = { 1: { beyond: 1300, shape: 2 } };
// closer than these, single trees are drawn in full or lighter detail; the pairs are where one blends into the next
export const FULL_IN = 55, FULL_OUT = 70, NEAR_IN = 170, NEAR_OUT = 200;
