import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { parsePack } from '../src/world/meadows/pack.js';
import { createMeadows } from '../src/world/meadows/terrain.js';
import { createLine } from '../src/world/meadows/lift/line.js';
import { gradeLifts } from '../src/world/meadows/lift/earthworks.js';
import { LIFTS, withRetired } from '../src/world/meadows/lift/lifts.js';

const dir = new URL('../public/data/', import.meta.url), { files } = JSON.parse(readFileSync(new URL('terrain-manifest.json', dir)));
const world = createMeadows(files.flatMap(f => parsePack(new Uint8Array(gunzipSync(readFileSync(new URL(f, dir)))))));
const osm = withRetired(JSON.parse(readFileSync(new URL('meadows-osm.json', dir))));
const lines = LIFTS.map(spec => createLine(world, osm.lifts.find(l => l.name === spec.map), spec));
gradeLifts(world, lines); for (const l of lines) l.settle();

test('lifts: nothing at a station stands in the way of getting on, riding, hopping off or skiing away', () => {
  for (const line of lines) {
    if (!line.count) continue; const turn = line.exit.turn, off = line.exit.side;
    const seats = line.spec.seats, lane = Math.floor((seats - 1) / 2) * 0.53 - (seats - 1) * 0.265, free = (x, y, z, what) => assert.ok(!line.hit([x, y, z]), `${line.spec.sign}: ${what}`);
    for (let u = 0; u <= line.length; u += 0.5) { // you in your seat, and where you land if you hop off a moment later
      const p = line.place(u), rx = -p.fz, rz = p.fx; if (!p.up) continue;
      for (const side of [-0.45, 0, 0.45]) {
        const x = p.x + rx * (side - lane), z = p.z + rz * (side - lane); free(x, p.y - line.hang + 0.6, z, `seat at ${u}`);
        if (Math.min(u, line.length - u) < 40) free(x, world.height(x, z) + 1, z, `snow under the chair at ${u}`);
      }
    }
    const p = line.place(line.unload), rx = -p.fz, rz = p.fx, h = [rx * Math.sin(turn) + p.fx * Math.cos(turn), rz * Math.sin(turn) + p.fz * Math.cos(turn)]; // off at the top and away to the right
    for (let d = 0; d < 30; d += 0.5) for (const side of [-0.6, 0, 0.6]) { const x = p.x + rx * (off - lane) + h[0] * d - h[1] * side, z = p.z + rz * (off - lane) + h[1] * d + h[0] * side; free(x, world.height(x, z) + 1, z, `${d} m after unloading`); }
    for (const u of [0, line.length]) for (let a = -28; a <= 28; a += 1.5) for (let b = -28; b <= 28; b += 1.5) { // wherever you fall, R finds room within reach (the search main.js makes)
      const c = line.centre(u), x0 = c.x + a, z0 = c.z + b; let x = x0, z = z0, ok = false;
      for (let i = 1; i <= 25 && !ok; i++) { ok = !line.hit([x, world.height(x, z) + 1, z]); const r = 0.6 + i * 0.25; if (!ok) { x = x0 + Math.cos(i * 2.4) * r; z = z0 + Math.sin(i * 2.4) * r; } }
      assert.ok(ok, `${line.spec.sign}: stuck at ${a}, ${b}`);
    }
  }
});

test('lifts: station columns and huts are solid', () => {
  for (const line of lines) { let n = 0; for (const u of [0, line.length]) { const c = line.centre(u); for (let a = -30; a <= 30; a += 0.5) for (let b = -30; b <= 30; b += 0.5) if (line.hit([c.x + a, world.height(c.x + a, c.z + b) + 1, c.z + b])) n++; } assert.ok(n > 40, line.spec.sign); }
});

test('lifts: the old ones run at one slow speed, and Blue stands without a single chair', () => {
  const old = lines.filter(l => l.spec.fixed); assert.deepEqual(old.map(l => l.spec.sign), ['Buttercup', 'Daisy', 'Easy Rider', 'Heather Canyon', 'Blue']);
  for (const l of old) { assert.equal(l.towers.length, l.spec.towers, l.spec.sign); for (let i = 0; i < l.count; i += 5) assert.ok(Math.abs(l.chair(i, 100).speed - l.spec.speed) < 1e-6, `${l.spec.sign}, chair ${i}`); }
  assert.deepEqual(old.map(l => l.count > 0), [true, true, true, true, false]);
});
