import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEXTURES, RATE, echo } from '../src/audio/textures.js';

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
