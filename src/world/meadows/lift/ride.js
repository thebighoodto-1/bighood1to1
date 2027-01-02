// Getting on and off. The chair catches you from behind and you settle into the seat on a spring; while you ride you hang
// from the swinging chair; Space hops off anywhere, and at the top you stand up and ski away with whatever speed you have.
import * as THREE from 'three';
import { reset } from '../../../ski/physics.js';

const NEAR = 25;
const TURN = new THREE.Quaternion(0, 1, 0, 0); // the rider model faces -z, the chair +z
const facing = (fx, fz) => { const a = Math.atan2(-fx, -fz) / 2; return [0, Math.sin(a), 0, Math.cos(a)]; };

/** shut = why nobody can get on now, or nothing. */
export function createRide(world, line, shut = '') {
  let state = null, rest = 0;
  const seats = line.spec.seats, SEAT = Math.floor((seats - 1) / 2), across = -(seats - 1) * 0.265 + SEAT * 0.53; // your seat
  const off = new THREE.Vector3(), vel = new THREE.Vector3(), seat = new THREE.Vector3(), Q = new THREE.Quaternion();
  const spot = () => { // where you stand to load: in your seat's lane under the bottom terminal
    const c = line.centre(line.load), side = line.place(line.load), x0 = across;
    const x = side.x + c.fz * x0, z = side.z - c.fx * x0;
    return { x, z, y: world.height(x, z), fx: c.fx, fz: c.fz };
  };
  const seatOf = c => seat.set(across, -line.hang + 0.15, 0).applyQuaternion(c.q).add(off.set(c.x, c.y, c.z));
  const standUp = (s, x, y, z, heading, v) => {
    reset(s, { x, z, heading, speed: 0 });
    Object.assign(s, { p: [x, Math.max(y, world.height(x, z) + 0.95), z], v, grounded: false });
    state = null;
  };
  const offset = new THREE.Vector3();
  const near = s => { const at = spot(); return !s.crashed && Math.hypot(s.p[0] - at.x, s.p[2] - at.z) < NEAR && Math.abs(s.p[1] - at.y) < 8; };
  return {
    spot,
    get state() { return state; },
    cancel() { state = null; },
    /** L: get in line, but only from close by. You glide over to the loading spot. */
    call(s) { if (line.count && !shut && !state && near(s)) state = { waiting: true }; },
    /** Returns true while the lift, not the skis, is moving you. */
    update(s, chairs, inp, dt) {
      if (shut) { if (near(s)) s.hint = `${line.spec.sign} is ${shut}`; return false; }
      const at = spot();
      if (!state && !s.crashed && Math.hypot(s.p[0] - at.x, s.p[2] - at.z) < 5 && Math.abs(s.p[1] - at.y) < 3 && !(rest > 0)) state = { waiting: true };
      rest = Math.max(0, rest - dt);
      if (!state && near(s)) s.hint = `Press L to get on ${line.spec.sign}`;
      if (state?.waiting) {
        const k = chairs.findIndex(c => c.up && c.wasU < line.load && c.u >= line.load);
        if (k >= 0) {
          // caught: keep where you are and how you are moving, relative to the seat, and let the spring take it up
          const c = chairs[k]; seatOf(c);
          offset.set(...s.p).sub(seat); vel.set(s.v[0] - c.fx * c.speed - c.fx * 0.8, 1.1, s.v[2] - c.fz * c.speed - c.fz * 0.8);
          state = { k, seat: SEAT, t: 0, jump: !inp.crouch };
        } else { // glide up to the loading line and stop there
          const ease = Math.min(1, dt * 2.5), x = s.p[0] + (at.x - s.p[0]) * ease, z = s.p[2] + (at.z - s.p[2]) * ease;
          Object.assign(s, { p: [x, world.height(x, z) + 0.98, z], v: [0, 0, 0], q: facing(at.fx, at.fz), grounded: true, twist: 0, tilt: 0, crouch: 0, air: 0 });
          return true;
        }
      }
      if (!state) return false;
      const c = chairs[state.k]; seatOf(c);
      state.t += dt; if (!inp.crouch) state.jump = true;
      for (let n = 0; n < 4; n++) { const h = dt / 4; vel.addScaledVector(offset, -55 * h).multiplyScalar(Math.exp(-9 * h)); offset.addScaledVector(vel, h); }
      const p = seat.add(offset), rx = -c.fz, rz = c.fx, v = [c.fx * c.speed + vel.x, vel.y, c.fz * c.speed + vel.z];
      if (inp.crouch && state.jump && state.t > 1) { // hop off, wherever you are
        rest = 3; standUp(s, p.x + c.fx * 0.5, p.y + 0.3, p.z + c.fz * 0.5, [c.fx, c.fz], [v[0] + c.fx * 1.5, 1.8, v[2] + c.fz * 1.5]);
        return false;
      }
      if (!c.up || c.u >= line.unload) { // the top: stand up and peel away to the side, or go straight on down a ramp
        const k = line.exit.turn, h = [rx * k + c.fx, rz * k + c.fz], l = Math.hypot(...h); h[0] /= l; h[1] /= l;
        rest = 3; standUp(s, p.x + rx * line.exit.side, p.y + 0.2, p.z + rz * line.exit.side, h, [h[0] * 3.5, 0, h[1] * 3.5]);
        return false;
      }
      Q.copy(c.q).multiply(TURN);
      Object.assign(s, { p: [p.x, p.y, p.z], v, q: Q.toArray(), swing: c.pv, grounded: false, air: 0, spin: 0, flip: 0, twist: 0, tilt: 0, crouch: 0 });
      return true;
    },
  };
}
