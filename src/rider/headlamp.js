// The light on the helmet: a small lamp set into the front of it, and a beam that points where you look, a little down the hill. It follows the head through spins
// and flips, softly, so that it does not shake with every bump.
import * as THREE from 'three';
import { std, V } from './materials.js';
import { SIZE } from './character.js';
import { aimTorch } from '../world/meadows/night/light.js';

const DOWN = 0.2, POWER = 5.2, R = 0.119; // radians below level; how bright; from the middle of the head to the front of the helmet
export function createHeadlamp(rider) {
  const lamp = new THREE.Group(), put = (g, m, x, y, z, rx = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.rotation.x = rx; lamp.add(q); return q; }, black = std(0x15171a, 0.5), glass = std(0xffffff, 0.2, 0, { emissive: 0xeaf2ff, emissiveIntensity: 0 });
  put(new THREE.CylinderGeometry(0.02, 0.024, 0.022, 20), black, 0, 0, 0, Math.PI / 2); put(new THREE.CylinderGeometry(0.016, 0.016, 0.006, 20), glass, 0, 0, 0.011, Math.PI / 2); // (no strap: the owner's choice)
  lamp.visible = false; rider.add(lamp);
  const feet = V(0, 0, 0), up = V(0, 1, 0), ahead = V(0, 0, 1), side = V(1, 0, 0), at = V(0, 0, 0), want = V(0, 0, 1), way = V(0, 0, -1), turn = new THREE.Matrix4(); let on = true, bright = 0;
  return {
    lamp, at, way, get on() { return on; }, set on(v) { on = v; },
    /** J = the joints, in the rider's own frame. */
    update(J, dt, jump = false) {
      if (!J.head) return; feet.copy(J.foot[0]).add(J.foot[1]).multiplyScalar((1 - SIZE) / 2); side.copy(J.look || side).normalize(); if (J.headUp) up.copy(J.headUp); else up.copy(J.chest).sub(J.hip); up.normalize();
      ahead.crossVectors(up, side).normalize(); up.crossVectors(side, ahead); // (the head looks along -z when it is upright)
      lamp.position.copy(J.head).addScaledVector(up, 0.155).addScaledVector(ahead, R).multiplyScalar(SIZE).add(feet); lamp.quaternion.setFromRotationMatrix(turn.makeBasis(V(0, 0, 0).crossVectors(up, ahead), up, ahead)); lamp.scale.setScalar(SIZE);
      rider.updateMatrixWorld(); rider.localToWorld(at.copy(lamp.position)); want.copy(ahead).multiplyScalar(Math.cos(DOWN)).addScaledVector(up, -Math.sin(DOWN)).transformDirection(rider.matrixWorld);
      way.lerp(want, jump ? 1 : 1 - Math.exp(-dt * 14)).normalize(); bright += ((on ? 1 : 0) - bright) * (jump ? 1 : Math.min(1, dt * 18)); glass.emissiveIntensity = 6 * bright; lamp.visible = true; aimTorch(at, way, POWER * bright);
    },
  };
}
