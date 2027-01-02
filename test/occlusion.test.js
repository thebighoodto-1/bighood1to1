import { test } from 'node:test';
import assert from 'node:assert/strict';
import { behindRidge, outOfSight } from '../src/world/meadows/occlusion.js';
import { farTree } from '../src/world/meadows/trees/shapes.js';

test('only squares wholly behind a ridge are skipped', () => {
  const ridge = x => Math.max(0, 80 - Math.abs(x - 300)), eye = { x: 0, y: 2, z: 0 };
  assert.equal(behindRidge(ridge, eye, 700, -64, 128, 20), true, 'low ground behind the ridge');
  assert.equal(behindRidge(ridge, eye, 700, -64, 128, 300), false, 'a peak above the ridge');
  assert.equal(behindRidge(ridge, eye, 128, -64, 128, 20), false, 'in front of the ridge');
  assert.equal(behindRidge(ridge, { x: 0, y: 150, z: 0 }, 700, -64, 128, 20), false, 'seen from above');
});

test('solid far trees face outwards, so their backs can be skipped', () => {
  for (const level of [1, 2, 3]) {
    const g = farTree(level), p = g.attributes.position, n = g.attributes.normal, at = (a, i) => [a.getX(i), a.getY(i), a.getZ(i)];
    for (let i = 0; i < g.index.count; i += 3) {
      const [a, b, c] = [0, 1, 2].map(k => g.index.getX(i + k)), [A, B, C] = [a, b, c].map(k => at(p, k)), N = at(n, b).map((v, k) => v + at(n, c)[k]);
      const u = B.map((v, k) => v - A[k]), w = C.map((v, k) => v - A[k]), f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      assert.ok(f[0] * N[0] + f[1] * N[1] + f[2] * N[2] > 0, `level ${level} triangle ${i / 3}`);
    }
  }
});
test('after a jump to another place nothing stays hidden that is now in plain view', () => {
  const wall = (x, z) => (x > 900 && x < 2200 ? 400 : 0), low = { x: 0, y: 2, z: 0 }, high = { x: 0, y: 2500, z: 0 };
  for (const n of [{ x: 20000, z: -4096, size: 8192 }, { x: 3000, z: -128, size: 256 }]) { assert.equal(outOfSight(wall, low, n, 20, 1), true); assert.equal(outOfSight(wall, high, n, 20, 2), false); }
});
