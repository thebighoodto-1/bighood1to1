import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BUILDINGS, solid, stalls, out } from '../src/world/meadows/base/site.js';
import { classifyRuns } from '../src/world/meadows/runs.js';

const osm = JSON.parse(readFileSync(new URL('../public/data/meadows-osm.json', import.meta.url))), { hit, free } = solid(() => -6);

test('base: buildings are solid, clear of every run, and never trap you', () => {
  for (const b of Object.values(BUILDINGS)) assert.ok(hit([...out(b, 0.5 * (b.x0 + b.x1), b.z1 - 0.2).slice(0, 1), -8, out(b, 0.5 * (b.x0 + b.x1), b.z1 - 0.2)[1]]));
  for (const r of classifyRuns(osm)) r.line.forEach(([x, z], i) => { const [px, pz] = r.line[Math.max(0, i - 1)], n = Math.ceil(Math.hypot(x - px, z - pz) / 3) || 1; for (let k = 0; k <= n; k++) for (const [a, c] of [[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9]]) assert.ok(!hit([px + (x - px) * k / n + a, -7, pz + (z - pz) * k / n + c]), `${r.name} runs into the base at ${x}, ${z}`); });
  for (let x = -75; x < 190; x += 1.5) for (let z = -65; z < 150; z += 1.5) { const [u, w] = free(x, z); assert.ok(!Object.values(BUILDINGS).some(b => { const dx = u - b.at[0], dz = w - b.at[1], p = b.cos * dx - b.sin * dz, q = b.sin * dx + b.cos * dz; return p > b.x0 && p < b.x1 && q > b.z0 && q < b.z1; }), `inside at ${x}, ${z}`); }
  assert.ok(stalls().length > 200);
});
