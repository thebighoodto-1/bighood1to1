import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createInput } from '../src/input.js';
import { setWorld } from '../src/world/current.js';
import { createSkier, step } from '../src/ski/physics.js';

/** The real input module with a pretend keyboard and whatever controllers the browser reports. */
function rig(pads = []) {
  const on = {}, pressed = []; let list = pads;
  globalThis.addEventListener = (type, fn) => { (on[type] ||= []).push(fn); };
  Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => list }, configurable: true });
  const input = createInput(code => pressed.push(code)), send = (type, code) => on[type].forEach(f => f({ code, preventDefault() {} }));
  return { input, pressed, down: c => send('keydown', c), up: c => send('keyup', c), plug: p => { list = p; }, hold(frames = 60) { let r; for (let i = 0; i < frames; i++) r = input.read(1 / 60); return r; } };
}
const pad = ({ axes = [0, 0, 0, 0], buttons = 17, held = [], mapping = 'standard' } = {}) => ({ connected: true, mapping, axes, buttons: Array.from({ length: buttons }, (_, i) => ({ value: held.includes(i) ? 1 : 0, pressed: held.includes(i) })) });
const KEYS = { KeyA: ['lean', -0.7], KeyD: ['lean', 0.7], KeyW: ['fore', 1], KeyS: ['fore', -1], ArrowLeft: ['twist', -1], ArrowRight: ['twist', 1], ArrowDown: ['flipIn', -1], ArrowUp: ['flipIn', 1], Space: ['crouch', 1], ShiftLeft: ['tuck', 1], KeyQ: ['gl', 1], KeyE: ['gr', 1] };
// pedals, wheels, adapters and some keyboards and mice show up as controllers with odd shapes
const ODD = { none: [], empty: [null, null], 'two axes, four buttons': [pad({ axes: [0, 0], buttons: 4, mapping: '' })], 'two axes': [pad({ axes: [0, 0], mapping: '' })], 'nothing at all': [pad({ axes: [], buttons: 0, mapping: '' })], 'resting at full lock': [pad({ axes: [-1, -1, -1, -1], held: [6, 7, 9], mapping: '' })], 'odd one, then a real one': [pad({ axes: [1], buttons: 2, mapping: '' }), pad()] };

for (const [name, pads] of Object.entries(ODD)) test(`every key works with controllers: ${name}`, () => {
  for (const [key, [what, full]] of Object.entries(KEYS)) {
    const r = rig(pads); let out = r.hold();
    for (const v of Object.values(out)) assert.ok(Math.abs(v) < 1e-6, `hands off means hands off, got ${JSON.stringify(out)}`);
    r.down(key); out = r.hold(); assert.ok(Math.abs(out[what] - full) < 0.01, `${key} gives ${what} ${out[what]}`);
    r.up(key); out = r.hold(); assert.ok(Math.abs(out[what]) < 0.01, `${key} lets go`);
    assert.ok(!r.pressed.includes('KeyR'), 'nobody pressed R');
  }
});

test('a real controller steers, and its start button respawns once per press', () => {
  const r = rig([pad({ held: [9] })]); r.hold(); assert.deepEqual(r.pressed, [], 'already down when first seen: stuck, not pressed');
  r.plug([pad({ axes: [1, 0, 0, 0] })]); assert.ok(r.hold().lean > 0.7);
  r.plug([pad({ held: [9] })]); r.hold(); assert.deepEqual(r.pressed, ['KeyR']);
});

test('pressing A and D really turns the skier left and right', () => {
  const slope = 0.3, n = Math.hypot(1, slope);
  setWorld({ name: 'slope', speedLimit: 20, spawns: [], height: (x, z) => z * slope, surface: (x, z) => ({ h: z * slope, f: null, off: 0 }), normal: () => [0, 1 / n, -slope / n], featureNormal: () => [0, 1 / n, -slope / n], hop: () => 0, outOfBounds: () => false });
  const turned = key => {
    const r = rig(ODD['two axes, four buttons']), s = createSkier({ x: 0, z: 0, heading: [0, -1], speed: 8 }); r.down(key);
    for (let i = 0; i < 60; i++) { const inp = r.input.read(1 / 60); for (let k = 0; k < 8; k++) step(s, inp, 1 / 480); }
    return s.v[0];
  };
  const left = turned('KeyA'), right = turned('KeyD');
  assert.ok(left < -1 && right > 1, `left ${left}, right ${right}`);
});
