import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { setWorld } from '../src/world/current.js';
import { createSkier, step, speed } from '../src/ski/physics.js';
import { park } from '../src/world/park/course.js';
import { parsePack } from '../src/world/meadows/pack.js';
import { createMeadows } from '../src/world/meadows/terrain.js';

const run = (s, seconds, input = () => ({}), each = () => {}) => { for (let i = 0; i < seconds * 480; i++) { step(s, input(i / 480), 1 / 480); each(i / 480); } };
const heading = s => Math.atan2(s.v[0], -s.v[2]);

test('park: a straight run lands every jump', () => {
  setWorld(park); const s = createSkier(park.spawns[0]); let airs = 0, was = true;
  run(s, 40, () => ({}), () => { if (-s.p[2] < 440) { if (was && !s.grounded && -s.p[2] > 140) airs++; was = s.grounded; assert.ok(!s.crashed, `crashed at ${-s.p[2]}`); } });
  assert.ok(airs >= 4);
});

test('meadows: terrain loads and matches known heights', () => {
  const dir = new URL('../public/data/', import.meta.url), { files } = JSON.parse(readFileSync(new URL('terrain-manifest.json', dir)));
  const tiles = files.flatMap(f => parsePack(new Uint8Array(gunzipSync(readFileSync(new URL(f, dir))))));
  const world = setWorld(createMeadows(tiles));
  assert.ok(Math.abs(world.height(0, 0) + 1640 - 1638) < 8, 'lodge');
  let top = -1e9; for (let x = -3900; x < -1500; x += 10) for (let z = -5600; z < -3600; z += 10) top = Math.max(top, world.height(x, z) + 1640);
  assert.ok(top > 3400 && top < 3440, `summit ${top}`);

  for (const spawn of world.spawns) {
    const s = createSkier(spawn), e0 = s.p[1]; run(s, 8);
    assert.ok(!s.crashed, `${spawn.name} crashed`); assert.ok(e0 - s.p[1] > 10, `${spawn.name} did not slide downhill`);
    const before = heading(s); run(s, 0.8, () => ({ lean: 0.7 })); assert.ok(Math.abs(heading(s) - before) > 0.3, `${spawn.name} did not turn`);
    run(s, 6, () => ({ lean: 0.7, fore: -1 })); assert.ok(!s.crashed, `${spawn.name} crashed stopping`); assert.ok(speed(s) < 3, `${spawn.name} did not stop (${speed(s).toFixed(1)} m/s)`);
  }
});

test('forest whitens with height, stops at treeline, leaves runs clear', async () => {
  const { createForest, snowLoad, treeline, fallLine } = await import('../src/world/meadows/trees/forest.js');
  assert.ok(snowLoad(1200) < 0.15 && snowLoad(1900) > 0.65);
  assert.ok(treeline(1700, 0) === 1 && treeline(2100, 0) === 0);
  const flat = { height: () => -30, downhill: () => [0, 1], spawns: [{ x: 3000, z: 3000 }] };
  const forest = createForest(flat, null), a = forest.trees(2944, 3072, 128, 6, 1);
  assert.ok(a.length > 20);
  assert.deepEqual(a, forest.trees(2944, 3072, 128, 6, 1));
  assert.ok(fallLine(flat, 3000, 3000).length > 1);
  assert.ok(a.every(t => Math.abs(t.x - 3000) > 20), 'trees on the run');
});

test('a pop gets real air on the mountain, turning or not', () => {
  const dir = new URL('../public/data/', import.meta.url), { files } = JSON.parse(readFileSync(new URL('terrain-manifest.json', dir)));
  const world = setWorld(createMeadows(files.flatMap(f => parsePack(new Uint8Array(gunzipSync(readFileSync(new URL(f, dir))))))));
  for (const spawn of world.spawns) for (const lean of [0, 0.5]) {
    const s = createSkier(spawn); let air = 0;
    run(s, 4); run(s, 0.6, () => ({ lean, crouch: 1 })); run(s, 2.5, () => ({ lean }), () => { if (!s.grounded) air = Math.max(air, s.air); });
    assert.ok(air > 0.55, `${spawn.name} lean ${lean}: only ${air.toFixed(2)} s of air`);
    assert.ok(!s.crashed, `${spawn.name} lean ${lean}: crashed landing`);
  }
});
