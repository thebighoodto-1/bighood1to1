// Free camera (F): fly anywhere to look around while the skier waits.
// Drag to look, WASD to fly, E/Q up and down, Shift to go fast, scroll to change speed.
import * as THREE from 'three';
import { world } from '../world/current.js';

export function createFreeCamera(cam, dom) {
  const keys = new Set(), angle = new THREE.Euler(0, 0, 0, 'YXZ'), move = new THREE.Vector3();
  let active = false, speed = 40, drag = null;
  addEventListener('keydown', e => keys.add(e.code)); addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  dom.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; });
  addEventListener('pointerup', () => { drag = null; });
  addEventListener('pointermove', e => {
    if (!drag || !active) return;
    angle.y -= (e.clientX - drag[0]) * 0.004; angle.x = Math.max(-1.55, Math.min(1.55, angle.x - (e.clientY - drag[1]) * 0.004));
    drag = [e.clientX, e.clientY];
  });
  dom.addEventListener('wheel', e => { if (active) speed = Math.max(3, Math.min(800, speed * Math.exp(-e.deltaY * 0.001))); }, { passive: true });
  const axis = (a, b) => (keys.has(b) ? 1 : 0) - (keys.has(a) ? 1 : 0);
  return {
    get active() { return active; },
    toggle() { active = !active; if (active) angle.setFromQuaternion(cam.quaternion, 'YXZ'); return active; },
    update(dt) {
      cam.quaternion.setFromEuler(angle);
      move.set(axis('KeyA', 'KeyD'), 0, -axis('KeyS', 'KeyW')).applyQuaternion(cam.quaternion);
      move.y += axis('KeyQ', 'KeyE');
      cam.position.addScaledVector(move, speed * (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 5 : 1) * dt);
      cam.position.y = Math.max(cam.position.y, world.height(cam.position.x, cam.position.z) + 1);
      if (cam.fov !== 60) { cam.fov = 60; cam.updateProjectionMatrix(); }
    },
  };
}
