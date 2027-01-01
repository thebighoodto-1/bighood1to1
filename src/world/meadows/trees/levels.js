// The forest is drawn in squares. Far squares are big and hold a thin share of the trees; coming closer, each splits into
// finer ones that hold more. Every square picks from the same trees, so a tree never moves when its square is swapped.
export const ROOT = 4096, REACH = 16384; // out to the edge of the terrain
// size -> share of the trees held, distance inside which it splits, into what, and which far shape it is drawn with
export const LEVELS = {
  4096: { keep: 0.035, split: 7000, child: 1024, shape: 2 },
  1024: { keep: 0.12, split: 2600, child: 256, shape: 2 },
  256: { keep: 0.4, split: 600, child: 128, shape: 1 },
  128: { keep: 1, split: 0, shape: 0 },
};
// closer than these, single trees are drawn in full or lighter detail; the pairs are where one blends into the next
export const FULL_IN = 55, FULL_OUT = 70, NEAR_IN = 170, NEAR_OUT = 200;
