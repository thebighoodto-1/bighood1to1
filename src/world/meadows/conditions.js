// The day you get: where the sun stands, how strong the light is, how thick the air, how the wind blows. Chosen once, at load
// (?sky=clear|golden|overcast|storm, remembered). Pure numbers, so the light, the sky, the snow, the trees and the sound all agree.
// direct and sky are light falling on a surface that faces it; bounce is what sunlit snow throws back up. haze = grey air per metre.
const SKIES = {
  clear: { sun: [-0.55, 0.52, 0.66], direct: 3.1, sky: [0.66, 0.84, 1.12], bounce: [1.18, 1.2, 1.24], haze: 0.00003, veil: 0, snow: 0, wind: 3.5 },
  golden: { sun: [-0.86, 0.2, 0.47], direct: 3.4, sky: [0.62, 0.7, 0.98], bounce: [0.86, 0.8, 0.8], haze: 0.00005, veil: 0.06, snow: 0, wind: 2 },
  overcast: { sun: [-0.55, 0.52, 0.66], direct: 0.5, sky: [1.62, 1.7, 1.82], bounce: [1.3, 1.34, 1.42], haze: 0.00014, veil: 0.94, snow: 0, wind: 5 },
  storm: { sun: [-0.55, 0.52, 0.66], direct: 0.1, sky: [1.5, 1.58, 1.7], bounce: [1.2, 1.25, 1.33], haze: 0.0032, veil: 1, snow: 1, wind: 12 },
};
/** Settings for a named sky; anything unknown is a clear day. */
export function conditionsFor(name) {
  const key = Object.hasOwn(SKIES, name) ? name : 'clear', c = SKIES[key], l = Math.hypot(...c.sun);
  return { ...c, name: key, sun: c.sun.map(v => v / l), wind: { base: c.wind, gust } };
}
/** How hard the wind is gusting, 0..1, at t seconds: smooth, and not repeating (the periods share no common multiple). */
export function gust(t) {
  const wave = (rate, warp, slow) => 0.5 + 0.5 * Math.sin(t * rate + warp * Math.sin(t * slow));
  return wave(0.217, 1.3, 0.0731) * (0.35 + 0.5 * wave(0.743, 2.1, 0.1913) + 0.15 * wave(2.39, 1, 0.917));
}
function chosen() {
  if (typeof location === 'undefined') return 'clear';
  const asked = new URLSearchParams(location.search).get('sky') ?? '';
  try { if (Object.hasOwn(SKIES, asked)) localStorage.setItem('sky', asked); return asked || localStorage.getItem('sky'); } catch { return asked; }
}
export const NAMES = Object.keys(SKIES);
export const conditions = conditionsFor(chosen());
export const wind = conditions.wind;
