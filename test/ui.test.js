import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { elevation, feet, safe, speedOf, speedUnit, trailHead, trails, trick } from '../src/ui/words.js';
import { choose } from '../src/ui/settings.js';
import { classifyRuns } from '../src/world/meadows/runs.js';
import { createSkier, step } from '../src/ski/physics.js';
import { setWorld } from '../src/world/current.js';
import { park } from '../src/world/park/course.js';

test('tricks are named from the turning that was done', () => {
  const turn = Math.PI * 2;
  assert.equal(trick(0.3, 0.2), ''); assert.equal(trick(-turn * 0.97, 0.4), '360'); assert.equal(trick(Math.PI, 0), '180');
  assert.equal(trick(0, turn), 'Backflip'); assert.equal(trick(turn * 1.5, -turn * 2), '540 + Double frontflip');
});
test('a flip is called what it is: a backflip turns the ski tips up first', () => {
  setWorld(park); const s = createSkier(park.spawns[0]); s.assist = 0; s.p[1] += 500; s.grounded = false; s.q = [0, 0, 0, 1]; s.v = [0, 0, 0];
  for (let i = 0; i < 60; i++) step(s, { lean: 0, fore: 0, twist: 0, flipIn: 0, crouch: 0, tuck: 0, gl: 0, gr: 0, grab: 0 }, 1 / 480);
  s.flip = 0; const inertia = 12; s.L = [inertia * 3, 0, 0]; for (let i = 0; i < 120; i++) step(s, { lean: 0, fore: 0, twist: 0, flipIn: 0, crouch: 0, tuck: 0, gl: 0, gr: 0, grab: 0 }, 1 / 480);
  const [x, y, z, w] = s.q, tipUp = -2 * (y * z - w * x); // height of the forward direction
  assert.ok(Math.abs(tipUp) > 0.05 && Math.sign(tipUp) === Math.sign(s.flip), `tips ${tipUp}, flip ${s.flip}`);
});
test('heights and speeds read as a skier expects', () => {
  assert.equal(elevation(0), '5,381'); assert.equal(feet(304.8), '1,000 ft'); choose('mph', true); assert.equal(speedOf(10) + speedUnit(), '22mph'); choose('mph', false); assert.equal(speedOf(10) + speedUnit(), '36km/h'); choose('mph', true);
  assert.equal(safe('S&R <Cliffs>'), 'S&#38;R &#60;Cliffs&#62;');
});
test('every trail on the map starts at its highest end, on the map, pointing down it', () => {
  const osm = JSON.parse(readFileSync(new URL('../public/data/meadows-osm.json', import.meta.url))), world = { core: { x0: -3072, x1: 2048, z0: -3072, z1: 2048 }, height: (x, z) => -z * 0.3 + x * 0.01 };
  const list = trails(classifyRuns(osm), world); assert.ok(list.length > 80); const names = list.filter(t => t.name).map(t => t.name + t.level); assert.equal(new Set(names).size, names.length);
  for (const t of list) { const a = trailHead(t), g = world.core; assert.ok(t.top >= t.foot && t.long > 0 && a.x > g.x0 && a.x < g.x1 && a.z > g.z0 && a.z < g.z1 && Math.abs(Math.hypot(...a.heading) - 1) < 1e-6, t.name); assert.ok(world.height(...t.start[0]) >= world.height(...t.start.at(-1)), t.name); }
});
