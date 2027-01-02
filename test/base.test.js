import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BUILDINGS, obstacles, solid, stalls, out } from '../src/world/meadows/base/site.js';
import { gunzipSync } from 'node:zlib';
import { parsePack } from '../src/world/meadows/pack.js';
import { createMeadows } from '../src/world/meadows/terrain.js';
import { createLine } from '../src/world/meadows/lift/line.js';
import { LIFTS, withRetired } from '../src/world/meadows/lift/lifts.js';
import { placeRocks, rockHit } from '../src/world/meadows/rocks.js';
import { fenceLines } from '../src/world/meadows/fenceLines.js';
import { classifyRuns } from '../src/world/meadows/runs.js';

const osm = withRetired(JSON.parse(readFileSync(new URL('../public/data/meadows-osm.json', import.meta.url)))), { hit, free } = solid(() => -6);

test('base: buildings are solid, clear of every run, and never trap you', () => {
  for (const b of Object.values(BUILDINGS)) assert.ok(hit([...out(b, 0.5 * (b.x0 + b.x1), b.z0 + 0.2).slice(0, 1), -8, out(b, 0.5 * (b.x0 + b.x1), b.z0 + 0.2)[1]]));
  for (const r of classifyRuns(osm)) r.line.forEach(([x, z], i) => { const [px, pz] = r.line[Math.max(0, i - 1)], n = Math.ceil(Math.hypot(x - px, z - pz) / 3) || 1; for (let k = 0; k <= n; k++) for (const [a, c] of [[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9]]) assert.ok(!hit([px + (x - px) * k / n + a, -7, pz + (z - pz) * k / n + c]), `${r.name} runs into the base at ${x}, ${z}`); });
  for (let x = -75; x < 190; x += 1.5) for (let z = -65; z < 150; z += 1.5) { const [u, w] = free(x, z); assert.ok(!Object.values(BUILDINGS).some(b => { const dx = u - b.at[0], dz = w - b.at[1], p = b.cos * dx - b.sin * dz, q = b.sin * dx + b.cos * dz; return p > b.x0 && p < b.x1 && q > b.z0 && q < b.z1; }), `inside at ${x}, ${z}`); }
  assert.ok(stalls().length > 200);
  for (const o of obstacles(() => -6)) assert.ok(hit([o.x, -5, o.z]), `${o.what} is not solid`); assert.ok(!hit([-9, -5, 103])); // Daisy's shed stands open there
});

test('rocks: off the runs, off the lift lines, clear of the stations and starting points, and solid', () => {
  const data = f => new URL(`../public/data/${f}`, import.meta.url), world = createMeadows(JSON.parse(readFileSync(data('terrain-manifest.json'))).files.flatMap(f => parsePack(new Uint8Array(gunzipSync(readFileSync(data(f)))))));
  const lines = LIFTS.map(s => createLine(world, osm.lifts.find(l => l.name === s.map), s)), rocks = placeRocks(world, osm, lines), at = rockHit(rocks), near = (k, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((k.x - ax) * dx + (k.z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(k.x - ax - dx * t, k.z - az - dz * t); };
  assert.ok(rocks.length > 400); assert.deepEqual(placeRocks(world, osm, lines).slice(0, 5), rocks.slice(0, 5));
  for (const r of classifyRuns(osm)) for (let i = 1; i < r.line.length; i++) for (const k of rocks) assert.ok(near(k, r.line[i - 1], r.line[i]) - k.r > r.half, `rock on ${r.name}`);
  for (const l of lines) for (const u of [0, l.length]) { const c = l.centre(u); for (const k of rocks) assert.ok(Math.hypot(k.x - c.x, k.z - c.z) - k.r > 11, `rock at ${l.spec.map}`); }
  for (const s of world.spawns) for (const k of rocks) assert.ok(Math.hypot(k.x - s.x, k.z - s.z) > 20); const big = rocks.find(k => k.r > 1.5); assert.ok(at([big.x, big.y + 0.5, big.z]) && !at([big.x, big.y + 9, big.z]));
});

test('ropes and queue nets: off the runs on the hill, and out of the way of boarding, riding and getting off', () => {
  const data = f => new URL(`../public/data/${f}`, import.meta.url), world = createMeadows(JSON.parse(readFileSync(data('terrain-manifest.json'))).files.flatMap(f => parsePack(new Uint8Array(gunzipSync(readFileSync(data(f)))))));
  const runs = classifyRuns(osm), lines = LIFTS.map(s => createLine(world, osm.lifts.find(l => l.name === s.map), s)), list = fenceLines(world, lines, runs); assert.ok(list.filter(f => f.kind === 'rope').length > 20 && list.filter(f => f.kind === 'net').length >= 15);
  for (const f of list) for (const [x, z] of f.pts) for (const r of runs) if (r.name) for (let i = 1; i < r.line.length; i++) { const [ax, az] = r.line[i - 1], [bx, bz] = r.line[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); assert.ok(Math.hypot(x - ax - dx * t, z - az - dz * t) >= 8, `${f.kind} in the middle of ${r.name}`); }
  for (const f of list) f.pts.forEach((q, i) => assert.ok(!i || Math.hypot(q[0] - f.pts[i - 1][0], q[1] - f.pts[i - 1][1]) > 0.5, 'two poles in one spot'));
  for (const f of list) for (const [x, z] of f.pts) for (const l of lines) for (let u = -8; u <= l.length + 8; u += 2) { const c = l.centre(Math.max(0, Math.min(l.length, u))); assert.ok(Math.hypot(x - c.x - c.fx * Math.min(0, u) , z - c.z - c.fz * Math.min(0, u)) > (u < 0 || u > l.length ? 3 : 5), `${f.kind} under ${l.spec.map} at ${u}`); }
});

test('nothing solid at the base stands in a lift queue', () => {
  const data = f => new URL(`../public/data/${f}`, import.meta.url), world = createMeadows(JSON.parse(readFileSync(data('terrain-manifest.json'))).files.flatMap(f => parsePack(new Uint8Array(gunzipSync(readFileSync(data(f)))))));
  const lines = LIFTS.map(s => createLine(world, osm.lifts.find(l => l.name === s.map), s)), base = solid((x, z) => world.height(x, z), world.downhill);
  for (const f of fenceLines(world, lines, classifyRuns(osm))) if (f.kind !== 'rope') for (const [x, z] of f.pts) for (const [a, b] of [[0, 0], [1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3]]) assert.ok(!base.hit([x + a, world.height(x + a, z + b) + 1, z + b]), `${f.kind} at ${x}, ${z}`);
  for (const o of obstacles((x, z) => world.height(x, z))) { const [x, z] = base.away(o.x, o.z); assert.ok(!base.hit([x, world.height(x, z) + 1, z]) && Math.hypot(x - o.x, z - o.z) < 30, `stuck in a ${o.what}`); }
});
