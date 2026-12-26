// Ragdoll: on a crash the body goes limp (points joined by sticks) and the skis and poles come off.
import * as THREE from 'three';
import { V, UP } from './materials.js';
import { world } from '../world/current.js';

export function createRagdoll(model, poser) {
const { rider, skis, shin, thigh, knees, upper, foreArm, elbows, shoulders, gloves, poles, torso, pelvis, chestBall, boots, headM, stretch } = model;
const { hang, joints: J } = poser;
let rag = null;
function makeRag(s) {
  rider.updateMatrixWorld();
  const pts = [], sticks = [];
  const pt = (local, r, mu, kick = 0) => {
    const p = local.clone().applyMatrix4(rider.matrixWorld);
    const v = V(...s.v).add(V(...s.w).cross(p.clone().sub(rider.position)).multiplyScalar(0.8));
    if (kick) v.add(V(Math.random() - 0.5, Math.random() * 0.8, Math.random() - 0.5).multiplyScalar(kick));
    const o = { p, o: p.clone().addScaledVector(v, -1 / 240), r, mu }; pts.push(o); return o;
  };
  const stick = (a, b, len = a.p.distanceTo(b.p), min = false) => sticks.push({ a, b, len, min });
  const hip = pt(J.hip, 0.17, 0.7), chest = pt(J.chest, 0.21, 0.7), head = pt(J.head, 0.15, 0.6);
  const sh = [0, 1].map(i => pt(J.sh[i], 0.11, 0.7)), el = [0, 1].map(i => pt(J.el[i], 0.08, 0.7)), hand = [0, 1].map(i => pt(J.hand[i], 0.08, 0.7));
  const top = [0, 1].map(i => pt(J.top[i], 0.11, 0.7)), knee = [0, 1].map(i => pt(J.knee[i], 0.09, 0.7)), foot = [0, 1].map(i => pt(J.foot[i], 0.09, 0.7));
  stick(hip, chest, 0.38); stick(chest, head, 0.36); stick(head, hip, 0.55, true); stick(sh[0], sh[1], 0.5); stick(top[0], top[1], 0.24);
  for (const i of [0, 1]) {
    stick(chest, sh[i], 0.27); stick(hip, sh[i], 0.53); stick(head, sh[i], 0.43); stick(hip, top[i], 0.12); stick(chest, top[i], 0.4); stick(sh[i], top[i]);
    stick(sh[i], el[i], 0.31); stick(el[i], hand[i], 0.31); stick(sh[i], hand[i], 0.22, true); stick(el[i], chest, 0.25, true);
    stick(top[i], knee[i], 0.48); stick(knee[i], foot[i], 0.48); stick(top[i], foot[i], 0.5, true);
  }
  stick(knee[0], knee[1], 0.2, true); stick(foot[0], foot[1], 0.22, true);
  const ski = [0, 1].map(i => { const a = pt(J.foot[i].clone().add(V(0, -0.11, -0.92)), 0.04, 0.42, 4), b = pt(J.foot[i].clone().add(V(0, -0.11, 0.92)), 0.04, 0.42, 4); stick(a, b, 1.84); return [a, b]; });
  const pole = [0, 1].map(i => { const a = pt(J.hand[i], 0.03, 0.55, 3), b = pt(J.tip[i], 0.02, 0.55, 3); stick(a, b, 0.95); return [a, b]; });
  rag = { pts, sticks, hip, chest, head, sh, el, hand, top, knee, foot, ski, pole, t: 0 };
}
function ragStep(dt) {
  const h = 1 / 240;
  for (rag.t += dt; rag.t >= h; rag.t -= h) {
    for (const q of rag.pts) {
      const v = q.p.clone().sub(q.o).multiplyScalar(0.999); q.o.copy(q.p); q.p.add(v); q.p.y -= 9.81 * h * h;
    }
    for (let n = 0; n < 6; n++) {
      for (const c of rag.sticks) {
        const d = c.b.p.clone().sub(c.a.p), L = d.length() || 1e-4; if (c.min && L >= c.len) continue;
        d.multiplyScalar(0.5 * (L - c.len) / L); c.a.p.add(d); c.b.p.sub(d);
      }
    }
    for (const q of rag.pts) {
      const floor = world.surface(q.p.x, q.p.z, q.p.y).h + q.r; if (q.p.y >= floor) continue;
      q.p.y = floor; const vx = q.p.x - q.o.x, vz = q.p.z - q.o.z, sp = Math.hypot(vx, vz), keep = sp ? Math.max(0, sp * 0.995 - q.mu * 9.81 * h * h) / sp : 0;
      q.o.set(q.p.x - vx * keep, q.p.y - Math.max(0, q.p.y - q.o.y) * 0.3, q.p.z - vz * keep);
    }
  }
}
function ragPose() {
  rider.position.set(0, 0, 0); rider.quaternion.identity();
  const R = rag, up = R.chest.p.clone().sub(R.hip.p).normalize(), right = R.sh[1].p.clone().sub(R.sh[0].p).normalize();
  const fwd = up.clone().cross(right).normalize(), basis = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(up.clone().cross(fwd.clone().negate()).normalize(), up, fwd.clone().negate()));
  stretch(torso, R.hip.p, R.chest.p); pelvis.position.copy(R.hip.p); chestBall.position.copy(R.chest.p); headM.position.copy(R.head.p);
  headM.quaternion.copy(basis); hang(R.chest.p, R.head.p, fwd.clone().negate());
  for (const i of [0, 1]) {
    shoulders[i].position.copy(R.sh[i].p); stretch(upper[i], R.sh[i].p, R.el[i].p); elbows[i].position.copy(R.el[i].p); stretch(foreArm[i], R.el[i].p, R.hand[i].p); gloves[i].position.copy(R.hand[i].p);
    stretch(shin[i], R.foot[i].p, R.knee[i].p); stretch(thigh[i], R.knee[i].p, R.top[i].p); knees[i].position.copy(R.knee[i].p);
    boots[i].position.copy(R.foot[i].p); boots[i].quaternion.setFromUnitVectors(UP, R.knee[i].p.clone().sub(R.foot[i].p).normalize());
    const [a, b] = R.ski[i], z = b.p.clone().sub(a.p).normalize(), mx = (a.p.x + b.p.x) / 2, mz = (a.p.z + b.p.z) / 2, n = V(...world.normal(mx, mz));
    const x = n.clone().cross(z).normalize();
    skis[i].position.copy(a.p).add(b.p).multiplyScalar(0.5); skis[i].quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z));
    stretch(poles[i], R.pole[i][0].p, R.pole[i][1].p);
  }
}
return {
  get active() { return !!rag; },
  get hip() { return rag?.hip; },
  start: makeRag,
  update(dt) { ragStep(dt); ragPose(); },
  clear() { if (rag) { rag = null; boots.forEach(b => b.quaternion.identity()); skis.forEach(k => k.quaternion.identity()); } },
};
}
