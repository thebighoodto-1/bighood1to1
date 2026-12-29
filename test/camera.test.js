import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createFollowCamera } from '../src/camera/follow.js';
import { setWorld } from '../src/world/current.js';

setWorld({ height: () => 0 });
const dom = { addEventListener() {}, setPointerCapture() {} };
const forward = cam => new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
const heading = v => Math.atan2(v.x, v.z) * 180 / Math.PI;
const spin = (axis, deg) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(...axis), deg * Math.PI / 180).toArray();

test('first person turns with air rotations and comes back on landing', () => {
  const cam = new THREE.PerspectiveCamera(), follow = createFollowCamera(cam, dom), at = new THREE.Vector3(0, 5, 0), v = [0, 0, 10];
  follow.snap(at.toArray(), v); follow.next(); // V once = first person
  const run = (body, airborne, frames = 1) => { for (let i = 0; i < frames; i++) follow.update(1 / 60, at, v, airborne, at, body); };
  run(null, false, 60);
  const ahead = forward(cam);
  run(spin([0, 1, 0], 0), true); run(spin([0, 1, 0], 180), true);
  assert.ok(Math.abs(Math.abs(heading(forward(cam)) - heading(ahead)) - 180) < 2, 'half a spin looks backwards');
  run(spin([0, 1, 0], 360), true);
  assert.ok(forward(cam).angleTo(ahead) < 0.05, 'a full spin looks forward again');
  run(spin([1, 0, 0], 180), true);
  assert.ok(new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion).y < 0, 'halfway through a flip the view is upside down');
  run(null, false, 90);
  assert.ok(forward(cam).angleTo(ahead) < 0.05, 'after landing it looks where you are going');
});
