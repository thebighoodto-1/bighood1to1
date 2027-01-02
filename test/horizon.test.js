import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { parsePack } from '../src/world/meadows/pack.js';
import { createMeadows } from '../src/world/meadows/terrain.js';
import { sinks } from '../src/world/meadows/heightfield.js';

const dir = new URL('../public/data/', import.meta.url), world = createMeadows(JSON.parse(readFileSync(new URL('terrain-manifest.json', dir))).files.flatMap(f => parsePack(new Uint8Array(gunzipSync(readFileSync(new URL(f, dir)))))));
const R = 6371008.8, rad = Math.PI / 180, LAT = 45.3318 * rad;
/** True bearing and distance from the lodge, as metres east and south. */
const place = (lat, lon) => { const a = lat * rad, b = (lon + 121.665) * rad, c = Math.acos(Math.sin(LAT) * Math.sin(a) + Math.cos(LAT) * Math.cos(a) * Math.cos(b)), k = c / Math.sin(c) * R; return [k * Math.cos(a) * Math.sin(b), -k * (Math.cos(LAT) * Math.sin(a) - Math.sin(LAT) * Math.cos(a) * Math.cos(b))]; };
const top = (x, z, r) => { let best = -1e9; for (let i = -r; i <= r; i += r / 12) for (let j = -r; j <= r; j += r / 12) best = Math.max(best, world.height(x + i, z + j) + 1640 + sinks(x + i, z + j)); return best; };

test('the great peaks stand where they really are, at about their real height', () => {
  for (const [name, lat, lon, high] of [['Jefferson', 44.6743, -121.7996, 3199], ['South Sister', 44.1035, -121.7692, 3157], ['Adams', 46.2024, -121.4909, 3743], ['St. Helens', 46.1914, -122.1956, 2549], ['Rainier', 46.8523, -121.7603, 4392]]) {
    const [x, z] = place(lat, lon), t = top(x, z, 900); assert.ok(t > high - 190 && t < high + 30, `${name}: ${t.toFixed(0)} m, really ${high}`);
  }
});
test('no cliff where one ring of ground hands over to the next', () => {
  for (const g of world.grids.slice(2, -1)) { let worst = 0, sum = 0, n = 0; for (let a = -g.x1 * 0.95; a < g.x1 * 0.95; a += g.x1 / 150) for (const [x, z, dx, dz] of [[g.x1, a, 1, 0], [-g.x1, a, -1, 0], [a, g.z1, 0, 1], [a, -g.z1, 0, -1]]) {
    for (let d = -1600; d < 400; d += 80) { const s = Math.abs(world.height(x + dx * (d + 80), z + dz * (d + 80)) - world.height(x + dx * d, z + dz * d)) / 80; worst = Math.max(worst, s); sum += s; n++; } }
    assert.ok(sum / n < 0.35 && worst < 2.2, `${g.cell} m ring: steepest ${worst.toFixed(2)}, usually ${(sum / n).toFixed(2)}`); }
});
test('forest to the west, open plains to the east, bare summits', () => {
  const share = (x, z, r) => { let s = 0, n = 0; for (let i = -r; i <= r; i += r / 10) for (let j = -r; j <= r; j += r / 10) { s += world.wild(x + i, z + j); n++; } return s / n; };
  assert.ok(share(-30000, 10000, 8000) > 0.75); assert.ok(share(90000, -10000, 15000) < 0.1); const [x, z] = place(44.6743, -121.7996); assert.ok(share(x, z, 800) < 0.1);
});
