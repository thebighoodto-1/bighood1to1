// The raw material of every sound: a few seconds each of wind, snow crystals, scraping edges, powder, crunching snow and machinery,
// worked out as plain numbers while the game loads. Each one runs into its own start without a seam. Pure, so tests can check it.
export const RATE = 44100;
function dice(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

/** In-place two-pole filter. */
function filter(a, type, f, q) {
  const w = 2 * Math.PI * f / RATE, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al, a1 = -2 * c / a0, a2 = (1 - al) / a0;
  const [b0, b1, b2] = (type === 'low' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : type === 'high' ? [(1 + c) / 2, -1 - c, (1 + c) / 2] : [al, 0, -al]).map(v => v / a0);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < a.length; i++) { const x = a[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; a[i] = y; }
  return a;
}
const white = (n, rnd) => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = rnd() * 2 - 1; return a; };
function pink(n, rnd) { const a = new Float32Array(n); let x = 0, y = 0, z = 0; for (let i = 0; i < n; i++) { const w = rnd() * 2 - 1; x = 0.99765 * x + w * 0.099046; y = 0.963 * y + w * 0.2965164; z = 0.57 * z + w * 1.0526913; a[i] = (x + y + z + w * 0.1848) * 0.2; } return a; }
/** Loudness that wanders between lo and 1, changing about `pace` times a second. */
function wander(a, pace, lo, rnd) {
  const step = RATE / pace; let from = rnd(), to = rnd();
  for (let i = 0, k = 0; i < a.length; i++, k++) { if (k >= step) { k = 0; from = to; to = rnd(); } const t = k / step; a[i] *= lo + (1 - lo) * (from + (to - from) * t * t * (3 - 2 * t)); }
  return a;
}
/** Thousands of tiny ticks: ice crystals breaking. Each is a few milliseconds of a damped ring. */
function crystals(a, perSecond, fLow, fHigh, ms, level, rnd) {
  for (let g = 0, n = a.length / RATE * perSecond; g < n; g++) {
    const at = Math.floor(rnd() * a.length), f = fLow * (fHigh / fLow) ** rnd(), loud = level * rnd() ** 3, fall = Math.exp(-1 / (ms * (0.4 + rnd()) * RATE / 1000)), w = 2 * Math.PI * f / RATE, end = Math.min(a.length, at + ms * 0.006 * RATE | 0);
    for (let i = at, e = loud, p = rnd() * 6; i < end; i++) { a[i] += Math.sin(p) * e; e *= fall; p += w; }
  }
  return a;
}
const mix = (a, b, v = 1) => { for (let i = 0; i < a.length; i++) a[i] += b[i] * v; return a; };
/** Fold the last stretch over the beginning so the loop has no seam, and bring it to an even loudness. */
function finish(a, seconds, loud = 0.2) {
  const n = Math.floor(seconds * RATE), over = a.length - n, out = a.slice(0, n);
  for (let i = 0; i < over; i++) { const t = i / over; out[i] = a[i] * Math.sqrt(t) + a[n + i] * Math.sqrt(1 - t); }
  let sum = 0; for (let i = 0; i < n; i++) sum += out[i] * out[i];
  const k = loud / Math.sqrt(sum / n); for (let i = 0; i < n; i++) out[i] = Math.max(-1, Math.min(1, out[i] * k));
  return out;
}
const FOLD = 0.5, length = s => Math.floor((s + FOLD) * RATE);

// lengths share no common beat, so layers never line up the same way twice
export const TEXTURES = {
  /** Moving air. */
  air: () => finish(pink(length(11.3), dice(11)), 11.3),
  /** A ski running over packed snow: a fine dry hiss with sparkle. */
  glide: () => { const r = dice(21), n = length(7.1), a = wander(filter(filter(white(n, r), 'high', 900, 0.6), 'low', 5200, 0.6), 24, 0.55, r); return finish(crystals(a, 1500, 1800, 6500, 1.6, 0.8, r), 7.1); },
  /** An edge dragged sideways over firm snow: harsher, with chatter as it grips and lets go. */
  scrape: () => { const r = dice(31), n = length(8.3), a = mix(filter(white(n, r), 'band', 1500, 0.8), filter(white(n, r), 'band', 3300, 1.4), 0.7); wander(a, 46, 0.25, r); wander(a, 7, 0.6, r); return finish(crystals(a, 700, 700, 3800, 3, 0.9, r), 8.3); },
  /** Loose snow streaming past: soft and low, in billows. */
  powder: () => { const r = dice(41), n = length(9.7), a = filter(filter(pink(n, r), 'low', 1400, 0.5), 'high', 90, 0.6); wander(a, 9, 0.35, r); return finish(crystals(a, 260, 260, 900, 4, 0.12, r), 9.7); },
  /** Snow packing down under weight: clusters of creaks and grains. Played in short snatches. */
  crunch: () => { const r = dice(51), n = length(4.1), a = filter(white(n, r), 'band', 900, 0.7); wander(a, 70, 0, r); wander(a, 18, 0.15, r); return finish(crystals(a, 900, 350, 2600, 5, 1.1, r), 4.1); },
  /** Tyres, gearbox and chain in a lift terminal. */
  machine: () => { const r = dice(61), n = length(6.1), a = mix(filter(pink(n, r), 'band', 150, 0.8), filter(white(n, r), 'band', 720, 3), 0.1); for (let i = 0; i < n; i++) a[i] *= 0.7 + 0.3 * Math.sin(2 * Math.PI * 26 * i / RATE); return finish(crystals(a, 60, 500, 1900, 9, 0.16, r), 6.1); },
};
export const makeTextures = () => Object.fromEntries(Object.entries(TEXTURES).map(([k, make]) => [k, make()]));
/** The space around you: a few far slaps off trees and slopes, then a short soft tail. Two ears.
 *  Browsers refuse an echo that is not at the computer's own rate, so it is stretched to fit. */
export function echo(rate = RATE, seconds = 1.5) {
  const n = Math.floor(seconds * RATE);
  return [71, 72].map(seed => {
    const r = dice(seed), a = new Float32Array(n);
    for (let i = Math.floor(0.03 * RATE); i < n; i++) a[i] = (r() * 2 - 1) * 0.05 * Math.exp(-i / RATE * 4.2);
    for (let k = 0; k < 9; k++) { const at = Math.floor((0.06 + r() * 0.7) * RATE), v = 0.5 * Math.exp(-at / RATE * 3.2); for (let i = 0; i < 400; i++) a[at + i] += (r() * 2 - 1) * v * Math.exp(-i / 110); }
    filter(a, 'low', 2600, 0.6); if (rate === RATE) return a;
    return Float32Array.from({ length: Math.floor(seconds * rate) }, (_, i) => { const x = i * RATE / rate, j = Math.min(n - 2, x | 0), f = Math.min(1, x - j); return (a[j] + (a[j + 1] - a[j]) * f) * RATE / rate; });
  });
}
