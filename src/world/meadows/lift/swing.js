// Every chair is a damped pendulum under its grip: braking, speeding up, the bullwheels, towers and your own pumping swing it.
import * as THREE from 'three';
import { HANG } from './line.js';

const G = 9.81, LEN = HANG - 0.3, DAMP = 0.35;

export function createSwing(line) {
  const chairs = Array.from({ length: line.count }, () => ({ pitch: 0, roll: 0, pv: 0, rv: 0, vel: null, u: null, q: new THREE.Quaternion() }));
  const E = new THREE.Euler(0, 0, 0, 'YXZ');
  let last = null;
  return {
    chairs,
    /** pump = { k, amount } is the rider kicking their legs. */
    update(now, pump) {
      const dt = last == null ? 0 : Math.min(0.1, now - last); last = now;
      chairs.forEach((c, k) => {
        Object.assign(c, line.chair(k, now), { wasU: c.u });
        const vx = c.fx * c.speed, vz = c.fz * c.speed;
        let ax = 0, az = 0;
        if (dt > 0 && c.vel) { ax = (vx - c.vel[0]) / dt; az = (vz - c.vel[1]) / dt; const m = Math.hypot(ax, az); if (m > 1.5) { ax *= 1.5 / m; az *= 1.5 / m; } }
        c.vel = [vx, vz];
        if (c.wasU != null && line.towers.some(t => (c.wasU - t.u) * (c.u - t.u) < 0)) c.pv += 0.035; // bumping over the sheaves
        const ahead = ax * c.fx + az * c.fz - (pump?.k === k ? pump.amount * 0.45 * Math.sign(c.pv || 1) : 0), across = ax * c.fz - az * c.fx;
        for (let n = 0; n < 4; n++) {
          const h = dt / 4;
          c.pv += (-G * Math.sin(c.pitch) - ahead * Math.cos(c.pitch) - DAMP * LEN * c.pv) / LEN * h; c.pitch += c.pv * h;
          c.rv += (-G * Math.sin(c.roll) - across * Math.cos(c.roll) - DAMP * LEN * c.rv) / LEN * h; c.roll += c.rv * h;
        }
        c.q.setFromEuler(E.set(-c.pitch, Math.atan2(c.fx, c.fz), c.roll));
      });
      return chairs;
    },
  };
}
