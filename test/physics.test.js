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

const meadows = () => {
  const dir = new URL('../public/data/', import.meta.url), { files } = JSON.parse(readFileSync(new URL('terrain-manifest.json', dir)));
  return setWorld(createMeadows(files.flatMap(f => parsePack(new Uint8Array(gunzipSync(readFileSync(new URL(f, dir))))))));
};
const flying = () => { const s = createSkier(park.spawns[0]); s.assist = 0; s.p = [s.p[0], s.p[1] + 500, s.p[2]]; s.grounded = false; run(s, 0.2); return s; };
const mag = v => Math.hypot(...v);

test('air: momentum is conserved whatever the keys do, and nudging cannot add spin', () => {
  setWorld(park); const s = flying(); s.L = [3, 30, 4]; const before = [...s.L];
  run(s, 1.5, t => ({ lean: t < 0.5 ? 1 : -1, fore: t < 0.7 ? 1 : -1, twist: t < 1 ? -1 : 1, flipIn: t < 0.9 ? 1 : -1, tuck: t > 0.6 ? 1 : 0 }));
  assert.ok(mag(s.L.map((v, k) => v - before[k])) < 1e-6);
  const still = flying(); run(still, 1, () => ({ lean: 0.7 })); run(still, 1);
  assert.ok(mag(still.w) < 0.2, `left spinning at ${mag(still.w)}`);
});

test('air: tucking speeds rotation by a believable amount', () => {
  setWorld(park);
  for (const [axis, lo, hi] of [[0, 1.4, 2.6], [1, 0.98, 1.6]]) {
    const open = flying(), tucked = flying(); open.L = [0, 0, 0]; open.L[axis] = 25; tucked.L = [...open.L];
    run(open, 0.4); run(tucked, 0.4, () => ({ tuck: 1 }));
    const ratio = tucked.I[axis] ? open.I[axis] / tucked.I[axis] : 0;
    assert.ok(ratio > lo && ratio < hi, `axis ${axis}: ${ratio.toFixed(2)}x`);
  }
});

test('wind-up and release off the snow makes rotation; no wind-up makes little', () => {
  const world = meadows(), spawn = world.spawns[2];
  const jump = (wind, release) => {
    const s = createSkier(spawn); run(s, 4); run(s, 0.6, () => ({ ...wind, crouch: 1 }));
    let L = 0, air = 0; run(s, 1.4, () => release, () => { if (!s.grounded && s.air > 0.1 && s.air < 0.2) L = mag(s.L); if (!s.grounded) air = Math.max(air, s.air); });
    return { L, air };
  };
  const plain = jump({}, {}), spin = jump({ twist: -1 }, { twist: 1 }), flip = jump({ flipIn: -1 }, { flipIn: 1 });
  assert.ok(plain.air > 0.4, `air ${plain.air}`);
  assert.ok(spin.L > plain.L + 12, `spin ${spin.L.toFixed(0)} vs ${plain.L.toFixed(0)}`);
  assert.ok(flip.L > plain.L + 12, `flip ${flip.L.toFixed(0)} vs ${plain.L.toFixed(0)}`);
});
