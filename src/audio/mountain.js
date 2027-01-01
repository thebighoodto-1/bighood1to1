// The mountain itself: wind that builds with height, weather and your own speed, trees sighing in it, and the odd bird.
import { clamp } from './graph.js';

export function createMountain(G) {
  const rush = G.bed('air', 'lowpass', 500, 0.4, { wide: 0.8 }), body = G.bed('air', 'lowpass', 160, 0.7, { wide: 0.9 }), helmet = G.bed('air', 'bandpass', 700, 2.2, { wide: 0.6 }), whistle = G.bed('air', 'bandpass', 620, 11, { wide: 0.9 }), trees = G.bed('air', 'bandpass', 900, 0.55, { wide: 0.95 });
  let next = 4;
  /** wind = { base (m/s), gust (0..1) }, woods = how much forest is round you (0..1), high = height above the sea in metres. */
  return ({ speed, ride, flying, wind, woods, high }) => {
    const now = G.ctx.currentTime, open = clamp((high - 1650) / 650), blow = wind.base * (0.35 + 0.65 * open) * (0.45 + 1.1 * wind.gust) * (1 - 0.45 * woods), fast = clamp(speed / 28), gale = clamp(blow / 16);
    rush.level(0.05 + fast ** 2 * 1.5 + gale * 0.5 + (flying ? fast * 0.25 : 0), 0.15); rush.pitch(260 + speed * 52 + blow * 38, 0.15); // moving air over your ears
    body.level(0.06 + gale * 0.9 + fast * 0.25, 0.4); // the low buffet of a gust
    helmet.level(clamp((speed - 9) / 18) ** 1.5 * 0.5, 0.15); helmet.pitch(480 + speed * 22, 0.15);
    whistle.level(clamp((blow - 5) / 12) ** 2 * (0.25 + 0.75 * open) * 0.5, 0.5); whistle.pitch(430 + blow * 30 + 60 * Math.sin(now * 0.37), 0.5);
    trees.level(woods * (0.05 + gale * 0.55), 0.5); trees.pitch(650 + 500 * wind.gust, 0.6);
    if (now > next) { next = now + 6 + Math.random() * 14; if (speed < 4 && !ride && woods > 0.15 && gale < 0.5) { const side = Math.random() * 1.6 - 0.8, f = 2900 + Math.random() * 1100, dee = Math.random() < 0.5; for (let n = 0; n < (dee ? 4 : 2); n++) G.tone({ f: dee && n ? f * 0.72 : f, to: dee && n ? f * 0.7 : f * 0.84, level: 0.018, long: dee && n ? 0.09 : 0.26, attack: 0.02, side, after: n * (dee ? 0.13 : 0.32), wet: 0.8 }); } }
  };
}
