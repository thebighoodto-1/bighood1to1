import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync } from 'node:fs';
import { createMusic } from '../src/audio/music.js'; import { SONGS } from '../src/audio/songs.js';

const settle = () => new Promise(go => setTimeout(go));
function rig(opts = {}, play = () => Promise.resolve()) {
  const made = []; const make = () => { const on = {}, el = { volume: 1, src: '', paused: true, plays: 0, addEventListener: (k, f) => { on[k] = f; }, fire: k => on[k](), play() { el.plays++; el.paused = false; return play(el); }, pause() { el.paused = true; } }; made.push(el); return el; };
  const m = createMusic({ make, ...opts }); return { m, made, run: async s => { for (let i = 0; i < s * 10; i++) { m.step(0.1); await settle(); } } };
}
test('every song is there', () => { for (const s of [...SONGS.ski, ...SONGS.lift]) assert.ok(existsSync(new URL(`../public/music/${s.file}.mp3`, import.meta.url)), s.file); });
test('loading opens with First Snow; the chair fades to its own song and back to where skiing left off', async () => {
  const { m, made, run } = rig(); await run(4); assert.match(made[0].src, /first-snow/); assert.ok(Math.abs(made[0].volume - 0.7) < 0.01);
  m.scene('lift', 0.8); await run(1); assert.equal(made.length, 1); await run(7);
  assert.ok(made[0].paused); assert.ok(!made[1].paused); assert.ok(SONGS.lift.some(s => made[1].src.includes(s.file))); assert.ok(Math.abs(made[1].volume - 0.56) < 0.01);
  m.scene('ski'); await run(8); assert.ok(made[1].paused); assert.ok(!made[0].paused); assert.match(made[0].src, /first-snow/);
});
test('hopping on and straight off changes nothing', async () => { const { m, made, run } = rig(); await run(4); m.scene('lift'); await run(1); m.scene('ski'); await run(3); assert.equal(made.length, 1); assert.ok(made[0].volume > 0.69); });
test('plays every song before repeating one', async () => { const { made, run } = rig(), heard = []; await run(1); for (let i = 0; i < 6; i++) { heard.push(made[0].src); made[0].fire('ended'); await run(4); } assert.equal(new Set(heard).size, 6); assert.notEqual(made[0].src, heard[5]); });
test('a browser that wants a click first gets one', async () => {
  let ok = false; const said = [], { m, made, run } = rig({ onSong: (s, b) => said.push([s?.name, b]) }, () => ok ? Promise.resolve() : Promise.reject(Object.assign(new Error(), { name: 'NotAllowedError' })));
  await run(3); assert.equal(made[0].plays, 1); assert.deepEqual(said.at(-1), [undefined, true]); ok = true; m.press(); await run(3); assert.deepEqual(said.at(-1), ['First Snow', false]); assert.ok(made[0].volume > 0.5);
});
test('missing files are given up on, and silence downloads nothing', async () => {
  const { made, run } = rig({}, el => { setTimeout(() => el.fire('error')); return Promise.reject(new Error('404')); }); await run(60); assert.equal(made[0].plays, 6);
  for (const o of [{ muted: true }, { volume: 0 }]) { const q = rig(o); await q.run(5); assert.equal(q.made.length, 0); }
});
test('mute, other tab and skip', async () => { const { m, made, run } = rig(); await run(4); m.mute(true); await run(2); assert.ok(made[0].paused); m.mute(false); await run(4); assert.ok(!made[0].paused); m.hide(true); assert.ok(made[0].paused); m.hide(false); await run(4); assert.ok(!made[0].paused); const was = made[0].src; m.skip(); await run(1); assert.notEqual(made[0].src, was); assert.ok(!made[0].paused); });
