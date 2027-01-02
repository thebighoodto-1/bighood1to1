// The day you get: where the sun stands, how strong the light is, how thick the air, how the wind blows. Chosen once, at load
// (?sky=clear|sunset|night|overcast|storm, remembered). Pure numbers, so the light, the sky, the snow, the trees and the sound all agree.
// The two clear-weather skies are graded to photographs from the mountain (the owner's, 2027-01-02: webcams at sunset, a winter day looking
// south to Mt. Jefferson). Their colours are written as they look on screen, 0..255, and atmosphere.js turns them back into light:
//   away, near = the sky by degrees above the horizon, on the far side from the sun and under it
//   air = what distance fades to, towards the sun, beside it and away from it; thick = how much of that per metre, colour by colour
//   bank = the layer of cloud lying on the horizon, and how solid it is
const DAY = {
  away: [[0, 146, 168, 186], [1.5, 160, 178, 193], [4, 155, 180, 204], [9, 127, 166, 207], [18, 92, 141, 197], [35, 60, 111, 176], [60, 40, 86, 152], [90, 32, 74, 139]],
  near: [[0, 180, 185, 188], [1.5, 194, 196, 195], [4, 198, 201, 201], [9, 168, 191, 213], [18, 135, 173, 212], [35, 94, 143, 201], [60, 54, 101, 168], [90, 32, 74, 139]],
  air: [[148, 166, 183], [122, 149, 178], [118, 146, 178]], thick: [2.6e-5, 2.9e-5, 3.5e-5], bank: [166, 180, 192, 0.5],
};
const DUSK = {
  away: [[0, 106, 111, 126], [0.6, 121, 117, 130], [1.8, 155, 131, 139], [3.5, 178, 143, 143], [6, 168, 148, 143], [9, 149, 147, 145], [14, 122, 143, 150], [22, 97, 135, 152], [45, 68, 109, 139], [90, 52, 86, 118]],
  near: [[0, 176, 118, 92], [1.5, 218, 139, 91], [3.5, 242, 166, 106], [7, 228, 172, 127], [12, 192, 165, 146], [20, 148, 151, 155], [45, 80, 113, 140], [90, 52, 86, 118]],
  air: [[142, 114, 108], [84, 106, 125], [90, 102, 122]], thick: [3.2e-5, 3.5e-5, 4e-5], bank: [112, 113, 127, 0.75],
};
// A clear night with the moon up. Everything else you see by comes from lamps (night/).
const MOONLIT = {
  away: [[0, 27, 32, 50], [2, 25, 30, 48], [6, 21, 26, 43], [14, 16, 20, 35], [30, 11, 14, 27], [60, 8, 10, 20], [90, 6, 8, 17]],
  near: [[0, 34, 40, 60], [2, 32, 38, 58], [6, 28, 34, 54], [14, 23, 28, 47], [30, 18, 22, 39], [60, 11, 14, 26], [90, 6, 8, 17]],
  air: [[30, 36, 55], [25, 30, 47], [23, 28, 45]], thick: [3e-5, 3.3e-5, 3.9e-5], bank: [22, 26, 40, 0.5],
};
// direct and sky are light falling on a surface that faces it; bounce is what sunlit snow throws back up. haze = grey air per metre.
const SKIES = {
  clear: { sun: [-0.55, 0.52, 0.66], direct: 3.5, sky: [0.57, 0.69, 0.87], bounce: [1.1, 1.13, 1.18], haze: 0.00002, veil: 0, snow: 0, wind: 3.5, look: DAY },
  sunset: { sun: [-0.84, 0.15, 0.53], direct: 4.3, light: [1, 0.6, 0.37], sky: [0.5, 0.63, 0.76], bounce: [0.68, 0.62, 0.6], haze: 0.00005, veil: 0, snow: 0, wind: 2, look: DUSK },
  night: { night: true, sun: [-0.42, 0.6, 0.68], direct: 0.085, light: [0.56, 0.74, 1], sky: [0.01, 0.0165, 0.036], bounce: [0.011, 0.017, 0.031], haze: 0.00002, veil: 0, snow: 0, wind: 2, look: MOONLIT },
  overcast: { sun: [-0.55, 0.52, 0.66], direct: 0.5, sky: [1.62, 1.7, 1.82], bounce: [1.3, 1.34, 1.42], haze: 0.00014, veil: 0.94, snow: 0, wind: 5 },
  storm: { sun: [-0.55, 0.52, 0.66], direct: 0.1, sky: [1.5, 1.58, 1.7], bounce: [1.2, 1.25, 1.33], haze: 0.0032, veil: 1, snow: 1, wind: 12 },
};
/** Settings for a named sky; anything unknown is a clear day. */
export function conditionsFor(name) {
  if (name === 'golden') name = 'sunset'; // (its name until v72, still remembered by some browsers)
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
