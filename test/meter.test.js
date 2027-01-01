import test from 'node:test';
import assert from 'node:assert/strict';
import { createMeter } from '../src/ui/meter.js';

test('a long frame is reported with what the frame before it was doing', () => {
  globalThis.document = { hidden: false };
  const info = { programs: [], memory: { textures: 0, geometries: 0 } };
  const el = { textContent: '' }, meter = createMeter({ info, getPixelRatio: () => 1, setPixelRatio() {} }, el);
  let now = performance.now();
  const frame = (gap, work = { logic: 5, draw: 10 }) => meter.frame(now += gap, work);
  for (let i = 0; i < 40; i++) frame(33);
  info.programs.push({}); frame(33, { logic: 6, draw: 250 }); // this frame builds a shader...
  frame(300); // ...so the next one arrives late
  for (let i = 0; i < 60; i++) frame(33);
  assert.match(el.textContent, /1 spike/);
  assert.match(el.textContent, /300 ms: drawing 250 ms, 1 new shader/);
});

test('the pause while dropping in is not counted', () => {
  globalThis.document = { hidden: false };
  const el = { textContent: '' }, meter = createMeter({ info: { programs: [], memory: { textures: 0, geometries: 0 } }, getPixelRatio: () => 1, setPixelRatio() {} }, el);
  let now = performance.now();
  const frame = gap => meter.frame(now += gap, { logic: 5, draw: 10 });
  for (let i = 0; i < 40; i++) frame(33);
  meter.hush(); frame(900);
  for (let i = 0; i < 60; i++) frame(33);
  assert.doesNotMatch(el.textContent, /spike/);
});

/** A pretend machine: give it seconds and a frame rate that may depend on the sharpness. */
function machine() {
  globalThis.document = { hidden: false };
  let ratio = 1.5, now = performance.now(); const el = { textContent: '' }, raised = [];
  const meter = createMeter({ info: { programs: [], memory: { textures: 0, geometries: 0 }, render: { triangles: 1e6 } }, getPixelRatio: () => ratio, setPixelRatio(v) { if (v > ratio) raised.push(v); ratio = v; } }, el);
  return { el, raised, get ratio() { return ratio; }, away(s) { now += s * 1000; meter.frame(now, { logic: 5, draw: 5 }); },
    play(s, fps) { for (const end = now + s * 1000; now < end;) { now += 1000 / (typeof fps === 'function' ? fps(ratio) : fps); meter.frame(now, { logic: 5, draw: 5 }); } } };
}

test('a sharpness the machine could not hold is not tried again', () => {
  const m = machine(), fps = r => r > 1.3 ? 13 : 60;
  m.play(12, 60); m.play(120, fps);
  assert.ok(m.ratio <= 1.3 && m.ratio >= 1.1, `settled at ${m.ratio}`); assert.deepEqual(m.raised, []);
  m.away(5); m.play(60, fps); assert.deepEqual(m.raised, [], 'nor after a break in another tab');
});

test('a slow start does not cost sharpness for good, and leaving the tab costs none', () => {
  const m = machine(); m.play(5, 20); assert.ok(m.ratio < 1.5); m.play(40, 60); assert.equal(m.ratio, 1.5);
  m.away(8); m.play(3, 60); assert.equal(m.ratio, 1.5);
});

test('a lasting slowdown is explained, a short one is not', () => {
  const m = machine(); m.play(15, 60); m.play(2, 13); m.play(15, 60); assert.doesNotMatch(m.el.textContent, /slowed/);
  m.play(8, 13); assert.match(m.el.textContent, /slowed from 60 to 13 fps: .*game code 5 → 5 ms.*sharpness .*triangles 1\.0/);
});

test('a game that gets stuck is shaken loose, and what worked is tried first the next time', () => {
  globalThis.document = { hidden: false }; let now = performance.now(), stuck = false; const ran = [], el = { textContent: '' };
  const cure = (name, works) => ({ name, run() { ran.push(name); if (works) stuck = false; } });
  const meter = createMeter({ info: { programs: [], memory: { textures: 0, geometries: 0 } }, getPixelRatio: () => 1, setPixelRatio() {} }, el, [cure('a', false), cure('b', true), cure('c', true)]);
  const play = s => { for (const end = now + s * 1000; now < end;) { now += stuck ? 77 : 16; meter.frame(now, { logic: 5, draw: 5 }); } };
  play(15); stuck = true; play(15); assert.deepEqual(ran, ['a', 'b']); assert.match(el.textContent, /slowed from.*\nput right by: b/);
  stuck = true; play(15); assert.deepEqual(ran, ['a', 'b', 'b']);
});

test('if nothing helps it says so and leaves the game alone', () => {
  globalThis.document = { hidden: false }; let now = performance.now(), n = 0; const el = { textContent: '' };
  const meter = createMeter({ info: { programs: [], memory: { textures: 0, geometries: 0 } }, getPixelRatio: () => 1, setPixelRatio() {} }, el, [{ name: 'a', run() { n++; } }]);
  for (const [s, gap] of [[15, 16], [40, 77]]) for (const end = now + s * 1000; now < end;) meter.frame(now += gap, { logic: 5, draw: 5 });
  assert.equal(n, 1); assert.match(el.textContent, /nothing tried here helped/);
});
