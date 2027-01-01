// Chase camera. Follows the direction of travel (not the skis, so spins and riding switch do not swing it),
// never goes into the ground, and can be orbited with the mouse.
import * as THREE from 'three';
import { world } from '../world/current.js';

const PRESETS = [{ dist: 6.5, lift: 0.3 }, { first: true }, { dist: 4, lift: 0.2 }, { dist: 13, lift: 0.42 }];
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const damp = (rate, dt) => 1 - Math.exp(-rate * dt);

export function createFollowCamera(cam, dom) {
  let yaw = 0, orbit = 0, tilt = 0, zoom = 1, preset = 0, idle = 9, drag = null, lift = 0;
  // first person in the air: the view takes on every rotation the body makes, then eases back after landing
  const view = new THREE.Quaternion(), target = new THREE.Quaternion(), spun = new THREE.Quaternion(), left = new THREE.Quaternion(), LEVEL = new THREE.Quaternion();
  const takeoff = new THREE.Quaternion(), atTakeoff = new THREE.Quaternion(), ahead = new THREE.Vector3(), up = new THREE.Vector3();
  let flying = false, wasFirst = false;
  const focus = new THREE.Vector3(), offset = new THREE.Vector3(0, 2, 6), want = new THREE.Vector3(), look = new THREE.Vector3();
  dom.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; dom.setPointerCapture(e.pointerId); });
  dom.addEventListener('pointerup', () => { drag = null; });
  dom.addEventListener('pointermove', e => {
    if (!drag) return;
    orbit -= (e.clientX - drag[0]) * 0.006; tilt = Math.max(-0.35, Math.min(0.9, tilt + (e.clientY - drag[1]) * 0.004));
    drag = [e.clientX, e.clientY]; idle = 0;
  });
  dom.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.max(0.5, Math.min(3, zoom * Math.exp(e.deltaY * 0.001))); }, { passive: false });

  return {
    next() { preset = (preset + 1) % PRESETS.length; },
    center() { orbit = 0; tilt = 0; zoom = 1; },
    snap(p, v) { wasFirst = false; yaw = Math.atan2(v[0], v[2]); orbit = tilt = lift = 0; focus.set(...p); offset.set(-Math.sin(yaw) * 6.5, 2.2, -Math.cos(yaw) * 6.5); cam.position.copy(focus).add(offset); cam.lookAt(focus); },
    /** eye = where the skier's head is; without it (mid-tumble) first person falls back to the chase view.
     * body = the skier's orientation while off the snow, so first person can spin and flip with it. */
    update(dt, at, v, airborne, eye, body) {
      const speed = Math.hypot(v[0], v[2]), P = PRESETS[preset];
      if (speed > 2.5) yaw += wrap(Math.atan2(v[0], v[2]) - yaw) * damp(airborne ? 0.6 : Math.min(3.2, speed * 0.35), dt);
      idle = drag ? 0 : idle + dt;
      if (idle > 2.5) { orbit += wrap(-orbit) * damp(1.6, dt); tilt += -tilt * damp(1.6, dt); }
      focus.lerp(at, damp(30, dt)); if (focus.distanceTo(at) > 3) focus.copy(at);
      const first = P.first && eye, near = first ? (airborne && !body ? 0.1 : 0.3) : 0.7; // closer on a chair, or the rider beside you is sliced open
      if (cam.near !== near) { cam.near = near; cam.updateProjectionMatrix(); }
      if (first) {
        // looking where you are travelling, tipped down the hill; spins and flips turn the skis under you, not your stomach
        const a = yaw + orbit, hill = Math.atan2(world.height(focus.x - Math.sin(a) * 5, focus.z - Math.cos(a) * 5) - world.height(focus.x + Math.sin(a) * 5, focus.z + Math.cos(a) * 5), 10);
        lift += (-Math.max(-0.3, Math.min(0.9, hill)) * 0.85 - lift) * damp(airborne ? 1.5 : 4, dt);
        const down = Math.max(-1.3, Math.min(0.9, lift - 0.36 - tilt));
        cam.position.copy(eye);
        look.set(Math.sin(a) * Math.cos(down), Math.sin(down), Math.cos(a) * Math.cos(down)).add(eye);
        cam.lookAt(look); target.copy(cam.quaternion); // where you would look with your feet on the snow
        if (!wasFirst) { flying = false; left.identity(); view.copy(target); wasFirst = true; }
        if (body) {
          spun.fromArray(body);
          if (!flying) { takeoff.copy(spun).invert(); atTakeoff.copy(view); flying = true; }
          view.copy(spun).multiply(takeoff).multiply(atTakeoff);
        } else {
          if (flying) { left.copy(view).multiply(spun.copy(target).invert()); flying = false; }
          left.slerp(LEVEL, damp(10, dt)); view.copy(left).multiply(target);
        }
        cam.quaternion.copy(view);
        ahead.set(0, 0, -1).applyQuaternion(view); up.set(0, 1, 0).applyQuaternion(view);
        cam.position.addScaledVector(ahead, 0.16).addScaledVector(up, 0.08);
        cam.position.y = Math.max(cam.position.y, world.height(cam.position.x, cam.position.z) + 0.15);
        const fov = 74 + Math.min(16, speed * 0.6); if (Math.abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * damp(4, dt); cam.updateProjectionMatrix(); }
        return;
      }
      wasFirst = false;
      const d = (P.dist || 6.5) * zoom * (1 + Math.min(0.25, speed * 0.008)), a = yaw + orbit;
      // tip the camera with the hill so the run ahead stays in view
      const bx = -Math.sin(a), bz = -Math.cos(a), slope = Math.atan2(world.height(focus.x + bx * 6, focus.z + bz * 6) - world.height(focus.x, focus.z), 6);
      const pitch = Math.max(-0.1, Math.min(1.3, (P.lift ?? 0.3) + tilt + Math.max(-0.3, slope) * 0.7));
      want.set(bx * d * Math.cos(pitch), d * Math.sin(pitch), bz * d * Math.cos(pitch));
      offset.lerp(want, damp(7, dt));
      cam.position.copy(focus).add(offset);
      // lift over any ridge that would hide the skier
      let need = 0;
      for (let i = 1; i <= 8; i++) { const t = i / 8, x = focus.x + offset.x * t, z = focus.z + offset.z * t, y = focus.y + offset.y * t; need = Math.max(need, (world.height(x, z) + 0.3 + 0.9 * t - y) / t); }
      lift += (need - lift) * damp(need > lift ? 14 : 2.5, dt);
      cam.position.y = Math.max(cam.position.y + lift, world.height(cam.position.x, cam.position.z) + 0.8);
      look.copy(focus); look.x += Math.sin(a) * 2.5; look.z += Math.cos(a) * 2.5; look.y += 0.2 + Math.min(0.2, slope) ;
      look.y -= Math.max(0, slope) * 1.6;
      cam.lookAt(look);
      const fov = 60 + Math.min(20, speed * 0.8); if (Math.abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * damp(4, dt); cam.updateProjectionMatrix(); }
    },
  };
}
