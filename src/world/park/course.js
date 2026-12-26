// Practice park: a straight 22 degree run with rails, boxes, tubes and four tabletop jumps.
import { norm, clamp, smooth } from '../../core/math.js';

// ---- terrain: 22 degree park run. Rails, boxes and tubes up top, then a line of four tabletop jumps ----
const GRADE = Math.tan(22 * Math.PI / 180);
// d = distance down the hill. top = height above the snow, half = half width the skis can stand on
export const FEATURES = [
  { type: 'box', x: -5, d: 28, len: 22, half: 0.45, top: 0.45 },
  { type: 'rail', x: 0, d: 28, len: 26, half: 0.29, top: 0.45 },
  { type: 'tube', x: 5, d: 28, len: 22, half: 0.42, top: 0.55 },
  { type: 'rail', x: -5, d: 80, len: 30, half: 0.29, top: 0.5 },
  { type: 'tube', x: 0, d: 80, len: 24, half: 0.42, top: 0.55 },
  { type: 'box', x: 5, d: 80, len: 28, half: 0.45, top: 0.45 },
];
export const JUMPS = [ // lip position, takeoff length and height, deck to the knuckle, landing length
  { d: 150, run: 11, h: 1.6, deck: 8, land: 22 },
  { d: 225, run: 12, h: 2.0, deck: 10, land: 24 },
  { d: 305, run: 13, h: 2.5, deck: 12, land: 26 },
  { d: 390, run: 14, h: 3.0, deck: 14, land: 28 },
];
export function height(x, z) {
  const d = -z; let h = z * GRADE;
  for (const j of JUMPS) {
    const a = d - j.d; if (a < -j.run || a > j.deck + j.land) continue;
    const side = smooth((8 - Math.abs(x)) / 2.5), deck = j.h * 0.55;
    const up = a <= 0 ? j.h * ((a + j.run) / j.run) ** 2 : a < 1.2 ? j.h + (deck - j.h) * smooth(a / 1.2) : a < j.deck ? deck : deck * (1 - smooth((a - j.deck) / j.land));
    h += up * side;
  }
  for (const f of FEATURES) { // snow ride-on in front of each feature, flattening out level with its top
    const a = d - f.d; if (a > 0.3 || a < -8 || Math.abs(x - f.x) > 1.6) continue;
    h += f.top * smooth((a + 8) / 8) * smooth((1.6 - Math.abs(x - f.x)) / 0.7);
  }
  return h;
}
// what a point at height y stands on: snow, or a feature it is on top of (never snagged from the side)
export function surface(x, z, y) {
  const d = -z, snow = height(x, z);
  for (const f of FEATURES) {
    const off = x - f.x;
    if (d <= f.d || d > f.d + f.len || Math.abs(off) > f.half) continue;
    const top = z * GRADE + f.top - (f.type === 'tube' ? off * off / 0.9 : 0);
    if (top > snow && y > top - 0.3) return { h: top, f, off };
  }
  return { h: snow, f: null, off: 0 };
}
const normal = (x, z) => norm([height(x - 0.1, z) - height(x + 0.1, z), 0.2, height(x, z - 0.1) - height(x, z + 0.1)]);

const SLOPE = Math.atan(GRADE);
export const park = {
  name: 'Practice park', height, surface, normal, speedLimit: 14,
  featureNormal: [0, Math.cos(SLOPE), -Math.sin(SLOPE)],
  hop: (x, z) => JUMPS.some(j => -z > j.d - j.run && -z < j.d + 3),
  spawns: [{ name: 'Top of the park', x: 0, z: 0, heading: [0, -1], speed: 9.5 }],
  outOfBounds: p => -p[2] > 450 || Math.abs(p[0]) > 55,
};
