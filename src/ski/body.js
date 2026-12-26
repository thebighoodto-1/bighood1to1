// The skier as a set of moving masses. Inertia and the momentum of swinging limbs come from where the parts really are.
import { clamp } from '../core/math.js';

export const UPPER_YAW = 0.75; // radians of torso turn per unit of wind-up

/** Forward bend of the spine (radians). tilt + = thrown forward, fold 0..1 = tucked. */
export const spineBend = (tilt, fold) => 0.18 + 0.4 * fold + 0.32 * tilt;

/** Unit direction of an upper arm, before the torso turns. side -1 left, +1 right. */
export function armDir(side, twist, tilt, fold) {
  // angle measured from straight up, toward the front: hanging by default, overhead when wound back, driven down when thrown forward
  const w = clamp(Math.abs(tilt) / 1.2, 0, 1), a = 2.75 * (1 - w) + (1.45 + tilt * 0.72) * w;
  const out = 0.8 + 0.5 * clamp(Math.abs(twist) / 1.6, 0, 1) - 0.7 * fold; // arms go wide to swing, hug in to tuck
  return [side * Math.sin(out), Math.cos(a) * Math.cos(out), -Math.sin(a) * Math.cos(out)];
}

const MASSES = [];
for (let i = 0; i < 2; i++) MASSES.push(0.7, 0.8, 1, 0.8, 0.7, /* boot */ 2, /* shin */ 4.5, /* thigh */ 8.5);
MASSES.push(8, 7, 7, 7, 6, /* two arms: upper, forearm, pole */ 2.3, 1.8, 0.4, 2.3, 1.8, 0.4);
const TOTAL = MASSES.reduce((a, b) => a + b, 0), N = MASSES.length;
const pts = new Float64Array(N * 3);

/** Positions of every mass in body axes (x right, y up, -z forward) for leg length `leg`. */
function place(leg, twist, tilt, fold) {
  let k = 0; const put = (x, y, z) => { pts[k++] = x; pts[k++] = y; pts[k++] = z; };
  const l = leg * (1 - 0.32 * fold), knee = Math.sqrt(Math.max(0, 1.05 - l * l)) * 0.42; // tucking draws skis and knees up to the body
  for (const side of [-1, 1]) {
    for (const z of [-0.69, -0.33, 0.07, 0.47, 0.83]) put(side * 0.19, -l, z);
    put(side * 0.19, -l + 0.1, 0); put(side * 0.16, -l * 0.7, -knee * 0.6); put(side * 0.13, -l * 0.28, -knee * 0.6);
  }
  const yaw = -twist * UPPER_YAW, c = Math.cos(yaw), s = Math.sin(yaw), b = spineBend(tilt, fold), sy = Math.cos(b), sz = -Math.sin(b);
  const upper = (x, y, z) => put(x * c + z * s, y, -x * s + z * c); // the upper body turns on the hips
  put(0, 0, 0);
  for (const h of [0.16, 0.32, 0.48]) upper(0, h * sy, h * sz);
  upper(0, 0.72 * sy, 0.72 * sz);
  for (const side of [-1, 1]) {
    const d = armDir(side, twist, tilt, fold), x = side * 0.22, y = 0.5 * sy, z = 0.5 * sz;
    for (const r of [0.15, 0.45, 0.8]) upper(x + d[0] * r, y + d[1] * r, z + d[2] * r);
  }
}

/**
 * Inertia tensor [xx, yy, zz, xy, xz, yz] about the centre of mass, and the angular momentum h carried by
 * limbs moving relative to the trunk. `memo` keeps the last positions so velocities can be measured.
 */
export function bodyState(leg, twist, tilt, fold, memo, dt) {
  place(leg, twist, tilt, fold);
  let cx = 0, cy = 0, cz = 0;
  for (let i = 0; i < N; i++) { const m = MASSES[i]; cx += m * pts[i * 3]; cy += m * pts[i * 3 + 1]; cz += m * pts[i * 3 + 2]; }
  cx /= TOTAL; cy /= TOTAL; cz /= TOTAL;
  const prev = memo.length === N * 3 ? memo : null, h = [0, 0, 0];
  let xx = 0.9, yy = 0.7, zz = 0.9, xy = 0, xz = 0, yz = 0; // plus the thickness of the parts themselves
  for (let i = 0; i < N; i++) {
    const m = MASSES[i], x = pts[i * 3] - cx, y = pts[i * 3 + 1] - cy, z = pts[i * 3 + 2] - cz;
    xx += m * (y * y + z * z); yy += m * (x * x + z * z); zz += m * (x * x + y * y); xy -= m * x * y; xz -= m * x * z; yz -= m * y * z;
    if (prev) {
      const vx = (x - prev[i * 3]) / dt, vy = (y - prev[i * 3 + 1]) / dt, vz = (z - prev[i * 3 + 2]) / dt;
      h[0] += m * (y * vz - z * vy); h[1] += m * (z * vx - x * vz); h[2] += m * (x * vy - y * vx);
    }
    memo[i * 3] = x; memo[i * 3 + 1] = y; memo[i * 3 + 2] = z;
  }
  return { I: [xx, yy, zz, xy, xz, yz], h };
}

/** Angular velocity w with I w = L, for a symmetric tensor. */
export function solve([a, b, c, d, e, f], [x, y, z]) {
  const A = b * c - f * f, B = e * f - d * c, C = d * f - e * b, D = a * c - e * e, E = d * e - a * f, F = a * b - d * d, det = a * A + d * B + e * C;
  return [(A * x + B * y + C * z) / det, (B * x + D * y + E * z) / det, (C * x + E * y + F * z) / det];
}
