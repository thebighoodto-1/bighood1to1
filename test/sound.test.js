import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEXTURES, RATE, echo } from '../src/audio/textures.js';
import { createSound } from '../src/audio/sound.js';

test('sound textures are even in loudness, loop without a click and stay in range', () => {
  for (const [name, make] of Object.entries(TEXTURES)) {
    const a = make(); let sum = 0, peak = 0, step = 0;
    for (let i = 0; i < a.length; i++) { sum += a[i] ** 2; peak = Math.max(peak, Math.abs(a[i])); if (i) step = Math.max(step, Math.abs(a[i] - a[i - 1])); }
    assert.ok(Math.abs(Math.sqrt(sum / a.length) - 0.2) < 0.03, `${name} loudness`); assert.ok(peak <= 1, `${name} peak ${peak}`);
    assert.ok(Math.abs(a[0] - a.at(-1)) <= step, `${name} clicks where it loops`);
    assert.ok(a.length > 4 * RATE, `${name} too short, it would sound like a loop`);
  }
  for (const ear of echo()) assert.ok(ear.every(Number.isFinite));
});

/** A stand-in sound system as strict as a browser: an echo must match the computer's own sample rate. */
const device = rate => {
  const param = () => ({ value: 0, setTargetAtTime() {}, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = () => new Proxy({ connect() {}, disconnect() {}, start() {}, stop() {} }, { get: (o, k) => k in o ? o[k] : (o[k] = param()), set: (o, k, v) => { o[k] = v; return true; } });
  const ctx = { sampleRate: rate, currentTime: 0, state: 'running', destination: {}, listener: node(), createBuffer: (c, length, sampleRate) => ({ length, sampleRate, duration: length / sampleRate, copyToChannel() {} }) };
  for (const n of ['Analyser', 'DynamicsCompressor', 'Gain', 'BiquadFilter', 'StereoPanner', 'BufferSource', 'Panner', 'Oscillator', 'ConstantSource']) ctx['create' + n] = node;
  ctx.createConvolver = () => { const n = { connect() {} }; Object.defineProperty(n, 'buffer', { set(b) { if (b.sampleRate !== rate) throw new Error(`echo at ${b.sampleRate} on a ${rate} device`); } }); return n; };
  return ctx;
};
test('sound starts whatever rate the computer plays at', () => {
  for (const rate of [22050, 44100, 48000, 96000, 192000]) { let opened = 0; const sound = createSound(() => { opened++; return device(rate); }); sound.start(); sound.start(); assert.equal(opened, 1); assert.ok(sound.on, `no sound at ${rate}`); }
});
test('a computer that cannot make sound still gets every key press', () => {
  let tries = 0; const sound = createSound(() => { tries++; throw new Error('no sound device'); });
  for (let i = 0; i < 5; i++) { sound.start(); sound.blip(); sound.mute(); } assert.equal(tries, 1); assert.equal(sound.on, false);
});
