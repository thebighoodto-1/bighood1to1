import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { parsePack } from '../src/world/meadows/pack.js';
import { createMeadows } from '../src/world/meadows/terrain.js';
import { createLine } from '../src/world/meadows/lift/line.js';
import { gradeLifts } from '../src/world/meadows/lift/earthworks.js';
import { LIFTS, withRetired } from '../src/world/meadows/lift/lifts.js';
import { classifyRuns } from '../src/world/meadows/runs.js';
import { createForest } from '../src/world/meadows/trees/forest.js';
import { clearings } from '../src/world/meadows/base/site.js';
import { BULBS, CELL, fittings, lampsOf, placeFloods } from '../src/world/meadows/night/lit.js';
import { bakeGlow } from '../src/world/meadows/night/glow.js';
import { conditionsFor } from '../src/world/meadows/conditions.js';

const dir = new URL('../public/data/', import.meta.url), { files } = JSON.parse(readFileSync(new URL('terrain-manifest.json', dir)));
const world = createMeadows(files.flatMap(f => parsePack(new Uint8Array(gunzipSync(readFileSync(new URL(f, dir)))))));
const osm = withRetired(JSON.parse(readFileSync(new URL('meadows-osm.json', dir)))), lines = LIFTS.map(spec => createLine(world, osm.lifts.find(l => l.name === spec.map), spec));
gradeLifts(world, lines); for (const l of lines) l.settle();
osm.clear = clearings(lines);
test('night: every bulb on a pole glares where its glass is, looking down', () => {
  const poles = fittings(world, lines).filter(f => f.on === 'pole'); assert.ok(poles.length >= 8);
  for (const p of poles) { assert.ok(p.glass.length >= 2); for (const [s, u, a, , tilt] of p.glass) { assert.ok(Math.hypot(s, u, a) < 1.1); assert.ok(tilt > 0.2); } }
});
const runs = classifyRuns(osm), forest = createForest(world, osm), floods = placeFloods(world, runs, lines, forest.cover), lamps = lampsOf(floods, fittings(world, lines)), glow = bakeGlow(world.height, lamps, forest.trees);
const toLine = (line, x, z) => { let best = Infinity; for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return best; };

test('night: only the lifts the resort keeps running run, and every lit run is beside one of them', () => {
  const on = LIFTS.filter(l => l.night).map(l => l.sign); assert.deepEqual(on.sort(), ['Buttercup', 'Daisy', 'Easy Rider', 'Mt. Hood Express', 'Stadium Express']);
  assert.equal(runs.filter(r => r.lit).length, 25);
  const ropes = lines.filter(l => l.spec.night).map(l => [l.centre(0), l.centre(l.length)].map(c => [c.x, c.z]));
  for (const r of runs.filter(r => r.lit)) assert.ok(r.line.some(([x, z]) => ropes.some(q => toLine(q, x, z) < 260)), `${r.name} has a night lift`);
});
test('night: floodlights are few, unevenly spaced, off the runs and clear of the lifts', () => {
  assert.ok(floods.length > 60 && floods.length < 120, `${floods.length} masts`);
  const gaps = floods.map(f => Math.min(...floods.filter(o => o !== f).map(o => Math.hypot(o.x - f.x, o.z - f.z)))); assert.ok(Math.min(...gaps) >= 45, 'never crowded'); assert.ok(Math.max(...gaps) > 1.5 * Math.min(...gaps), 'the spacing varies');
  // no runway: no three masts stand in a straight, evenly spaced row
  let rows = 0; for (const a of floods) for (const b of floods) { const d = Math.hypot(b.x - a.x, b.z - a.z); if (a !== b && d < 130 && floods.some(c => Math.hypot(c.x - 2 * b.x + a.x, c.z - 2 * b.z + a.z) < d * 0.1)) rows++; } assert.ok(rows / 2 <= 6, `${rows / 2} straight rows of three`);
  for (const f of floods) { assert.ok(runs.every(r => toLine(r.line, f.x, f.z) > 10.5), 'nobody skis into one on the line of a run'); assert.ok(f.heads.length >= 2 && f.heads.length <= 4); for (const l of lines) assert.ok(!l.hit([f.x, f.y + 1, f.z]), 'not inside a station or tower'); }
});
test('night: the lit runs are lit, and the rest of the mountain is not', () => {
  const lit = [], dark = []; for (const r of runs) for (const [x, z] of r.line) if (r.lit) lit.push(glow.at(x, z)[3]); else if (!runs.some(o => o.lit && toLine(o.line, x, z) < 130)) dark.push(glow.at(x, z)[3]);
  const seen = lit.filter(v => v > 0.12).length / lit.length; assert.ok(seen > 0.93, `${(seen * 100).toFixed(0)}% of points on lit runs have light`); assert.ok(dark.length > 500 && dark.every(v => v < 0.05));
  let n = 0, big = 0; const a = floods.area; for (let j = 0; j < a.h; j += 2) for (let i = 0; i < a.w; i += 2) if (a.cells[j * a.w + i]) { n++; if (glow.at(a.x0 + (i + 0.5) * CELL, a.z0 + (j + 0.5) * CELL)[3] > 0.1) big++; } assert.ok(big / n > 0.9, `${(big / n * 100).toFixed(0)}% of the lit area`);
  for (let i = 0; i < glow.data.length; i += 4) assert.ok(Math.hypot(glow.data[i], glow.data[i + 1], glow.data[i + 2]) <= glow.data[i + 3] + 1e-3);
});
test('night: the lamps are of many colours, mostly warm, equally bright, and the snow takes the colour of its lamp', () => {
  const n = {}; for (const f of floods) n[f.bulb] = (n[f.bulb] || 0) + 1; for (const b in BULBS) assert.ok(n[b] >= 4, `${b}: ${n[b]}`); assert.ok(n.amber + n.gold + n.peach > floods.length * 0.6);
  for (const l of lamps) assert.ok(Math.abs(0.3 * l.hue[0] + 0.6 * l.hue[1] + 0.1 * l.hue[2] - 0.9) < 1e-6);
  const blue = b => { const v = floods.filter(f => f.bulb === b).map(f => glow.hueAt(f.x + Math.sin(f.heads[0]) * 12, f.z + Math.cos(f.heads[0]) * 12)).filter(c => c[3] > 0.1).map(c => c[2] / c[0]); return v.reduce((a, c) => a + c, 0) / v.length; };
  assert.ok(blue('amber') < blue('peach') && blue('peach') < blue('white'), `${blue('amber')} ${blue('peach')} ${blue('white')}`);
});
test('night is a sky of its own, and no other sky has it', () => { assert.ok(conditionsFor('night').night); for (const n of ['clear', 'sunset', 'overcast', 'storm']) assert.ok(!conditionsFor(n).night); });
