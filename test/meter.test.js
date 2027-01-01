import test from 'node:test';
import assert from 'node:assert/strict';
import { createMeter } from '../src/ui/meter.js';
import { createStall } from '../src/ui/stall.js';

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

/** A pretend machine. fps may depend on the sharpness; `stuck` holds it at 13 fps until drawing rests for `needs` ms. */
function machine({ needs = 250 } = {}) {
  globalThis.document = { hidden: false };
  let ratio = 1.5, now = performance.now(), pause = 0; const el = { textContent: '' }, raised = [], lowered = [], rests = [], at = [];
  const meter = createMeter({ info: { programs: [], memory: { textures: 0, geometries: 0 }, render: { triangles: 1e6 } }, getPixelRatio: () => ratio, setPixelRatio(v) { (v > ratio ? raised : lowered).push(v); ratio = v; } }, el,
    ms => { rests.push(ms); at.push(now); pause = ms; if (ms >= needs) m.stuck = false; });
  const m = { el, raised, lowered, rests, at, stuck: false, get ratio() { return ratio; }, away(s) { now += s * 1000; meter.frame(now, { logic: 5, draw: 5 }); },
    play(s, fps) { for (const end = now + s * 1000; now < end;) { now += pause + 1000 / (m.stuck ? 13 : typeof fps === 'function' ? fps(ratio) : fps); pause = 0; meter.frame(now, { logic: 5, draw: 5 }); } } };
  return m;
}

test('a sharpness the machine could not hold is not tried again', () => {
  const m = machine({ needs: Infinity }), fps = r => r > 1.3 ? 13 : 60;
  m.play(12, 60); m.play(120, fps);
  assert.ok(m.ratio <= 1.3 && m.ratio >= 1.1, `settled at ${m.ratio}`); assert.deepEqual(m.raised, []);
  m.away(5); m.play(60, fps); assert.deepEqual(m.raised, [], 'nor after a break in another tab');
});

test('a slow start does not cost sharpness for good, and leaving the tab costs none', () => {
  const m = machine(); m.play(5, 20); assert.ok(m.ratio < 1.5); m.play(40, 60); assert.equal(m.ratio, 1.5);
  m.away(8); m.play(3, 60); assert.equal(m.ratio, 1.5);
});

test('a card that gets stuck is rested within a second, at no cost in sharpness, and the right length is remembered', () => {
  const m = machine(); m.play(15, 40); assert.deepEqual(m.rests, []);
  m.stuck = true; m.play(1, 40); assert.equal(m.rests[0], 120, 'noticed within a second');
  m.play(10, 40); assert.deepEqual(m.rests, [120, 250]); assert.deepEqual(m.lowered, []); assert.equal(m.stuck, false);
  assert.match(m.el.textContent, /slowed down 1 time \(40 → 13 fps\); a 250 ms rest put it right/); assert.doesNotMatch(m.el.textContent, /spike/);
  m.play(10, 40); m.stuck = true; m.play(10, 40); assert.deepEqual(m.rests, [120, 250, 250]); assert.match(m.el.textContent, /2 times/);
});

test('if resting does not help, it stops pausing the game and lets sharpness go instead', () => {
  const m = machine({ needs: Infinity }); m.play(15, 60); m.stuck = true; m.play(18, 60);
  assert.deepEqual(m.rests, [120, 250, 500]); assert.ok(m.ratio < 1.2); assert.match(m.el.textContent, /did not help/);
  m.play(300, 60); assert.ok(m.rests.length <= 7, `${m.rests.length} rests in five minutes`);
});

test('a place that is merely heavier, or a single hitch, does not pause the game', () => {
  const m = machine(); m.play(15, 60); m.play(20, 35); m.play(20, 28); m.play(0.2, 5); m.play(10, 30); assert.deepEqual(m.rests, []);
});

test('where the card can be timed, slow game code does not count as a slow card', () => {
  const rests = [], s = createStall(ms => rests.push(ms)); let now = 0;
  for (let i = 0; i < 200; i++) s.frame(now += 25, 25, 17);
  for (let i = 0; i < 50; i++) s.frame(now += 77, 77, 18); assert.deepEqual(rests, []);
  for (let i = 0; i < 9; i++) s.frame(now += 77, 77, 57); assert.equal(rests[0], 120);
});

test('a card that gets stuck again straight away is given a longer rest, and never one after another', () => {
  const m = machine({ needs: 120 }); m.play(15, 40);
  for (let i = 0; i < 4; i++) { m.stuck = true; const n = m.rests.length; while (m.rests.length === n) m.play(0.1, 40); m.play(1, 40); }
  assert.deepEqual(m.rests, [120, 250, 500, 500]); assert.deepEqual(m.lowered, []);
  for (let i = 1; i < 4; i++) assert.ok(m.at[i] - m.at[i - 1] >= 4000, `${m.at[i] - m.at[i - 1]} ms apart`);
});
