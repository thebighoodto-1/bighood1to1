import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8'), script = page.match(/<script>([\s\S]*?)<\/script>/)[1];
/** Opens the page n times with one memory: the pictures of each visit. */
function visits(n, broken) {
  const kept = {}, storage = broken ? { getItem() { throw new Error('private'); }, setItem() { throw new Error('private'); } } : { getItem: k => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } }, list = [];
  for (let i = 0; i < n; i++) { const el = {}; new Function('document', 'localStorage', script)({ querySelector: () => el }, storage); list.push([...el.innerHTML.matchAll(/src="art\/(.+?)\.webp".*?<figcaption>(.+?)</g)].map(m => ({ file: m[1], name: m[2] }))); }
  return list;
}
test('loading: five places each time, with day, sunset and night among them, and every picture exists', () => {
  for (const v of visits(300)) {
    assert.equal(v.length, 5); assert.equal(new Set(v.map(p => p.name)).size, 5);
    for (const light of ['day', 'night']) assert.ok(v.some(p => p.file.endsWith('-' + light))); assert.ok(v.some(p => !/-(day|night)$/.test(p.file)));
    for (const p of v) assert.ok(existsSync(new URL(`../public/art/${p.file}.webp`, import.meta.url)), p.file);
  }
});
test('loading: all 38 pictures come round, hardly any twice before that, and a browser without storage still gets its five', () => {
  const list = visits(40), all = new Set(list.flat().map(p => p.file)); assert.equal(all.size, 38); assert.ok(new Set(list.slice(0, 6).flat().map(p => p.file)).size >= 26);
  assert.ok(new Set(visits(12).map(v => v[0].file)).size > 6, 'the first picture changes too'); assert.equal(visits(3, true)[2].length, 5);
});
