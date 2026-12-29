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
