import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bakeGroundLight } from '../src/world/meadows/groundLight.js';
import { conditionsFor, gust, NAMES } from '../src/world/meadows/conditions.js';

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
