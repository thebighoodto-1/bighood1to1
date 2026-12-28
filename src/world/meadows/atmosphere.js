// Atmospheric scattering. Air molecules (Rayleigh) scatter blue light most; haze droplets (Mie) scatter all colours,
// mostly forwards. The sky, the sun's colour and the haze over distant ground all come from this one model.
const PLANET = 6371000, TOP = 6431000, ALTITUDE = 1900;
const BETA_R = [5.8e-6, 13.5e-6, 33.1e-6], H_R = 8000, BETA_M = 3e-6, H_M = 1200, G = 0.76, SUNLIGHT = 22;
const OZONE = [0.65e-6, 1.881e-6, 0.085e-6], ozone = h => Math.max(0, 1 - Math.abs(h - 25000) / 15000); // a layer that eats orange and green
export const AIR = { BETA_R, H_R };

/** Distance from p (planet-centred, metres) along unit d to the top of the air. */
const exit = (p, d) => { const b = p[0] * d[0] + p[1] * d[1] + p[2] * d[2], c = p[0] ** 2 + p[1] ** 2 + p[2] ** 2 - TOP * TOP; return -b + Math.sqrt(b * b - c); };
function depth(p, d, steps) { // optical depth [molecules, haze] out to space
  const len = exit(p, d); let r = 0, m = 0, o = 0, last = 0;
  for (let i = 0; i < steps; i++) {
    const next = len * ((i + 1) / steps) ** 2, ds = next - last, t = last + ds / 2; last = next; // short steps near the ground, where the air is
    const h = Math.max(0, Math.hypot(p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t) - PLANET);
    r += Math.exp(-h / H_R) * ds; m += Math.exp(-h / H_M) * ds; o += ozone(h) * ds;
  }
  return [r, m, o];
}
const through = (r, m, o) => BETA_R.map((b, c) => Math.exp(-(b * r + BETA_M * 1.1 * m + OZONE[c] * o)));

/** Light arriving from direction d (unit, y up) with the sun at s: linear RGB. */
export function scatter(d, s) {
  const eye = [0, PLANET + ALTITUDE, 0], len = exit(eye, d), mu = d[0] * s[0] + d[1] * s[1] + d[2] * s[2];
  const pr = 3 / (16 * Math.PI) * (1 + mu * mu), pm = 3 / (8 * Math.PI) * ((1 - G * G) * (1 + mu * mu)) / ((2 + G * G) * (1 + G * G - 2 * G * mu) ** 1.5);
  const sumR = [0, 0, 0], sumM = [0, 0, 0]; let r = 0, m = 0, o = 0, last = 0;
  for (let i = 0; i < 20; i++) {
    const next = len * ((i + 1) / 20) ** 2, ds = next - last, t = last + ds / 2; last = next;
    const p = [eye[0] + d[0] * t, eye[1] + d[1] * t, eye[2] + d[2] * t], h = Math.max(0, Math.hypot(...p) - PLANET);
    const dr = Math.exp(-h / H_R) * ds, dm = Math.exp(-h / H_M) * ds; r += dr; m += dm;
    o += ozone(h) * ds;
    const [lr, lm, lo] = depth(p, s, 8), reach = through(r + lr, m + lm, o + lo);
    for (let c = 0; c < 3; c++) { sumR[c] += reach[c] * dr; sumM[c] += reach[c] * dm; }
  }
  // a little extra blue-white stands in for light scattered more than once
  return [0, 1, 2].map(c => SUNLIGHT * (sumR[c] * BETA_R[c] * (pr + 0.028) + sumM[c] * BETA_M * pm));
}
/** Scattered light as it should look on screen (0..1, display colour). */
export const display = L => L.map(v => (1 - Math.exp(-v * 0.95)) ** (1 / 2.2));
/** Colour of direct sunlight after crossing the air, brightest channel 1. */
export function sunColour(s) { const t = through(...depth([0, PLANET + ALTITUDE, 0], s, 32)), top = Math.max(...t); return t.map(v => v / top); }
