import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bakeGroundLight } from '../src/world/meadows/groundLight.js';
import { conditionsFor, gust, NAMES } from '../src/world/meadows/conditions.js';

import { airColour, airThickness, seenAs, skyLight, BRIGHT } from '../src/world/meadows/atmosphere.js';

/** Light to a colour on screen, as `film` in scene.js does it. */
const shown = light => light.map(c => { const v = 1 - Math.exp(-c * (c * 0.55 + 1) * BRIGHT); return 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055); });
test('the graded skies reach the screen in the colours of the photographs', () => {
  for (const rgb of [[24, 39, 52], [146, 168, 186], [242, 166, 106]]) shown(seenAs(rgb)).forEach((v, i) => assert.ok(Math.abs(v - rgb[i]) < 0.5, `${v} for ${rgb[i]}`));
  const at = (sky, deg, a) => { const e = deg / 57.2958; return shown(skyLight([Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)], sky)); }, day = conditionsFor('clear'), dusk = conditionsFor('sunset');
  const [r, , b] = at(dusk, 3.5, Math.PI), [R, , B] = at(dusk, 3.5, 0); assert.ok(r > b + 20 && R > B + 100, 'pink away from the sun, orange under it');
  assert.ok(at(dusk, 30, Math.PI)[2] > at(dusk, 30, Math.PI)[0] + 30 && at(day, 40, 0)[2] > at(day, 40, 0)[0] + 50, 'blue overhead'); assert.equal(conditionsFor('golden').name, 'sunset');
  for (const sky of [day, dusk]) { const far = shown(airColour(Math.PI / 2, sky)), low = at(sky, 0, Math.PI / 2); assert.ok(far.every((v, i) => v < low[i] + 5), 'hills fade darker than the sky behind them'); assert.ok(airThickness(sky)[2] > airThickness(sky)[0], 'and bluer'); }
});
test('a wall shades the ground behind it as far as the sun is low, and nothing in front of it', () => {
  const n = 128, wall = x => (x > 60 && x < 64 ? 20 : 0), sun = [-Math.cos(Math.PI / 4), Math.sin(Math.PI / 4), 0]; // sun in the west, 45 degrees up
  const a = bakeGroundLight(wall, sun, 0, 0, 128, n), ceiling = x => a[(64 * n + x) * 4];
  assert.ok(ceiling(70) > 5, 'shaded just behind'); assert.ok(Math.abs(ceiling(74) - 9.5) < 2, 'the ceiling falls with the light');
  assert.ok(ceiling(95) < 0, 'sunlit again further on'); assert.ok(ceiling(40) < 0, 'sunlit in front');
  assert.ok(a[(64 * n + 58) * 4 + 3] < a[(64 * n + 10) * 4 + 3], 'less sky close to the wall');
});
test('every sky is usable and the wind stays in range', () => {
  for (const name of [...NAMES, 'nonsense']) { const c = conditionsFor(name); assert.ok(Math.abs(Math.hypot(...c.sun) - 1) < 1e-9); assert.ok(c.sun[1] > 0.1); }
  let most = 0, least = 1; for (let t = 0; t < 4000; t += 0.1) { const g = gust(t); most = Math.max(most, g); least = Math.min(least, g); assert.ok(Math.abs(gust(t + 0.02) - g) < 0.05, 'smooth'); }
  assert.ok(least >= 0 && most <= 1 && most > 0.8 && least < 0.1);
});
