import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conifer, farTree, KINDS } from '../src/world/meadows/trees/shapes.js';
import { LEVELS, ROOT, REACH } from '../src/world/meadows/trees/levels.js';

const measure = g => {
  const p = g.getAttribute('position'); let wide = 0, top = 0;
  for (let i = 0; i < p.count; i++) { wide = Math.max(wide, Math.hypot(p.getX(i), p.getZ(i))); top = Math.max(top, p.getY(i)); }
  return { wide, top, tris: g.index.count / 3 };
};

test('each tree detail level is much lighter but keeps the same outline', () => {
  const full = measure(conifer(0)), light = measure(conifer(0, true)), far = [0, 1, 2].map(n => measure(farTree(n)));
  assert.ok(full.tris > 1200 && full.tris < 3500, `full ${full.tris}`);
  assert.ok(light.tris < 400, `light ${light.tris}`);
  assert.deepEqual(far.map(f => f.tris <= [110, 24, 4][far.indexOf(f)]), [true, true, true], far.map(f => f.tris).join());
  for (const f of [light, ...far]) {
    assert.ok(Math.abs(f.wide / full.wide - 1) < 0.2, `width ${f.wide.toFixed(3)} against ${full.wide.toFixed(3)}`);
    assert.ok(f.top > 0.93 && f.top < 1.05, `height ${f.top}`);
  }
  assert.equal(KINDS.length, 3);
});

test('coarser squares hold a thinner share of the same trees, out to the edge of the terrain', () => {
  const sizes = Object.keys(LEVELS).map(Number).sort((a, b) => b - a);
  assert.equal(sizes[0], ROOT);
  assert.ok(REACH >= 15000);
  for (let i = 1; i < sizes.length; i++) {
    const coarse = LEVELS[sizes[i - 1]], fine = LEVELS[sizes[i]];
    assert.equal(coarse.child, sizes[i]);
    assert.ok(fine.keep > coarse.keep && fine.split < coarse.split);
  }
});
