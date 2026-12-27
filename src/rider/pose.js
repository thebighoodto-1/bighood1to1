// Turns the physics state into a body: hips, chest, head and hands hang on springs, so they lag, absorb and swing with the forces.
import * as THREE from 'three';
import { V, UP } from './materials.js';
import { world } from '../world/current.js';
import { armDir, spineBend, UPPER_YAW } from '../ski/body.js';

export function createPoser(model) {
const { rider, skis, base, poles, stretch, dress } = model;
const spring = (k, c) => ({ p: null, v: V(0, 0, 0), k, c });
const follow = (sp, target, push, dt) => {
  sp.p ||= target.clone();
  for (let n = 0; n < 4; n++) { const h = dt / 4; sp.v.addScaledVector(target.clone().sub(sp.p), sp.k * h).addScaledVector(push, h).multiplyScalar(Math.exp(-sp.c * h)); sp.p.addScaledVector(sp.v, h); }
  const off = sp.p.clone().sub(target); if (off.length() > 0.4) sp.p.copy(target).add(off.setLength(0.4));
  return sp.p;
};
const joint = (a, b, l1, l2, bend) => { // two-bone limb: where the knee or elbow goes
  const d = b.clone().sub(a), len = Math.min(d.length(), l1 + l2 - 0.001), dir = d.normalize(), x = (l1 * l1 - l2 * l2 + len * len) / (2 * len), y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  return a.clone().addScaledVector(dir, x).addScaledVector(bend.clone().addScaledVector(dir, -bend.dot(dir)).normalize(), y);
};
const sp = { hip: spring(190, 16), chest: spring(130, 11), head: spring(150, 12), hands: [spring(400, 30), spring(400, 30)] };
let flex = 0, shift = 0, grabAmt = 0, tucked = 0;
  // how the arms are carried when not winding up: down against the sides of the torso
  const relaxed = (side) => V(side * 0.36, -0.93, -0.1);
const J = { sh: [], el: [], hand: [], top: [], knee: [], foot: [], tip: [] }; // last pose, for the ragdoll to start from
function pose(s, inp, dt) {
  if (s.stance != null) inp = { ...inp, fore: s.stance }; // when stopping the body shows where the weight really is
  rider.position.set(...s.p); rider.quaternion.set(...s.q);
  const inv = rider.quaternion.clone().invert();
  const push = V(...(s.felt || [0, 9.8, 0])).applyQuaternion(inv).multiplyScalar(-1).add(V(0, 9.81, 0).applyQuaternion(inv)).clampLength(0, 30);
  const c = s.grounded ? s.crouch : Math.max(s.crouch, inp.tuck, inp.grab), g = !s.grounded && !s.crashed ? inp.grab : 0;
  grabAmt += (g - grabAmt) * Math.min(1, dt * 14);
  tucked += ((s.crashed ? 0 : inp.tuck) - tucked) * Math.min(1, dt * 9);
  const wound = THREE.MathUtils.clamp(Math.max(Math.abs(s.twist) / 0.6, Math.abs(s.tilt) / 0.5), 0, 1); // wind-ups swing the arms as the physics has them
  const L = 1 - 0.38 * c - 0.1 * grabAmt, reach = inp.fore > 0.3 ? -0.18 : inp.fore < -0.3 ? 0.24 : 0, // grabbing pulls the skis up to the body
   air = s.grounded ? 0 : Math.min(1, s.air * 3), load = Math.min(3, s.load || 0);
  flex += ((s.grounded ? (load - 0.4) * 0.11 : -0.035) - flex) * Math.min(1, dt * 14);
  const squat = Math.min(0.06, Math.max(0, load - 1) * 0.04); // stays tall through turns
  const lx = inp.lean * (s.dir || 1); const hipT = V(-lx * 0.12, -0.025 - 0.2 * c - squat - 0.22 * tucked + 0.05 * air, 0.09 * c - inp.fore * 0.07 + squat * 0.5);
  const hip = follow(sp.hip, hipT, push.clone().multiplyScalar(0.5), dt);
  // angulation: the upper body stays more upright than the legs in a carve, and counters the skis
  const bend = spineBend(s.tilt, s.fold) + 0.06 + 0.45 * tucked;
  const chestT = hip.clone().add(V(lx * 0.16, 0.39 * Math.cos(bend) - squat * 0.3, -0.39 * Math.sin(bend)));
  chestT.lerp(hip.clone().add(V(lx * 0.08, 0.1, -0.36 - reach * 0.3)), grabAmt); // fold at the waist
  const chest = follow(sp.chest, chestT, push, dt);
  const head = follow(sp.head, chest.clone().add(V(inp.lean * 0.04, 0.36 - 0.03 * c, -0.05)), push.clone().multiplyScalar(0.6), dt);
  const turn = (v, amount = 1) => v.applyAxisAngle(UP, -s.twist * UPPER_YAW * amount);
  [-1, 1].forEach((side, i) => {
    // each leg reaches for the snow on its own ski
    const probe = V(side * 0.18, -L, 0).applyQuaternion(rider.quaternion).add(rider.position);
    const lift = s.grounded ? Math.max(-0.08, Math.min(0.2, world.height(probe.x, probe.z) - probe.y)) : 0.1 * c + 0.04 * Math.sin(performance.now() / 180 + i * 2);
    const foot = V(side * 0.19, -L - s.legs[i] + 0.11, side * inp.lean * 0.05 + reach * grabAmt);
    const top = hip.clone().add(V(side * 0.12, 0, 0)), knee = joint(foot, top, 0.48, 0.48, V(side * 0.15 + lx * 0.35, 0, -1));
    
    skis[i].position.set(foot.x, foot.y - 0.11, reach * grabAmt); const shifty = !s.grounded && inp.lean * inp.twist < -0.1 ? -inp.lean * 0.9 : 0;
    shift += (shifty - shift) * Math.min(1, dt * 8);
    skis[i].rotation.set(0, shift, 0);
    const a = skis[i].geometry.attributes.position;
    for (let v = 0; v < a.count; v++) {
      const z = base[v * 3 + 2] / 1.05, n = z, curl = z < -0.66 ? (-z - 0.66) ** 2 * 0.52 : z > 0.69 ? (z - 0.69) ** 2 * 0.45 : 0; // twin tips, rising gently
      const tip = Math.max(0, (Math.abs(z) - 0.83) / 0.17), end = Math.sqrt(Math.max(0, 1 - tip * tip * 0.98)); // half-round tip and tail
      const edge = Math.sqrt(1 - 0.75 * Math.min(1, Math.abs(base[v * 3]) / 0.115) ** 6) * (1 - 0.4 * tip * tip); // soft rails, thinner at the very ends
      a.array[v * 3] = base[v * 3] * (0.96 + 0.07 * n * n) * end; // sidecut: narrow waist, wide ends
      a.array[v * 3 + 1] = base[v * 3 + 1] * edge + flex * n * n * 0.7 + curl * 1.2; // a stiff ski: little visible bend
    }
    a.needsUpdate = true; skis[i].geometry.computeVertexNormals();
    const sh = chest.clone().add(turn(V(side * 0.25, 0.09, 0)));
    // hands go where the physics has the arms
    const handT = sh.clone().add(turn(relaxed(side).lerp(V(...armDir(side, s.twist, s.tilt, s.fold)), wound).setLength(0.6)));
    if (s.crashed) handT.add(V(side * 0.2, 0.4 * Math.sin(performance.now() / 90 + i * 3), 0));
    const grabbing = !s.grounded && !s.crashed && (side < 0 ? inp.gl : inp.gr);
    if (grabbing) handT.set((inp.lean * side < -0.3 ? -side : side) * 0.22, -L + 0.1, reach * 2.2 - 0.12);
    if (grabbing) sp.hands[i].p?.lerp(handT, Math.min(1, dt * 18));
    handT.lerp(chest.clone().add(turn(V(side * 0.08, -0.08, -0.27))), tucked * (1 - grabAmt)); // tuck: fists close in to the chest
    const hand = follow(sp.hands[i], handT, push.clone().multiplyScalar(0.15), dt).clone().sub(sh).clampLength(0, 0.615).add(sh), elbow = joint(sh, hand, 0.31, 0.31, turn(V(side, -0.25, 0.35)));
    // poles aimed out and down on the diagonal; tucking swings them straight out
    const tip = hand.clone().add(V(side * 0.66, -0.68, 0.32).lerp(V(side, -0.08, 0.18), tucked).applyAxisAngle(UP, -s.twist * UPPER_YAW).setLength(0.95)); stretch(poles[i], hand, tip);
    Object.entries({ sh, el: elbow, hand, top, knee, foot, tip }).forEach(([k, v]) => (J[k][i] = v.clone()));
  });
  J.look = turn(V(1, 0, 0)); J.skiSide = [0, 1].map(() => V(Math.cos(shift), 0, -Math.sin(shift))); J.hip = hip.clone(); J.chest = chest.clone(); J.head = head.clone();
  dress(J);
}
/** Sitting on a chair: thighs forward, shins hanging, skis level, poles held across. */
function sit(s) {
  rider.position.set(...s.p); rider.quaternion.set(...s.q);
  const hip = V(0, 0, 0), chest = V(0, 0.39, 0.04), head = V(0, 0.75, 0.01);
  [-1, 1].forEach((side, i) => {
    const top = V(side * 0.12, 0, 0), knee = V(side * 0.17, -0.01, -0.46), foot = V(side * 0.19, -0.47, -0.47 + (s.swing || 0) * 0.5 + 0.02 * Math.sin(performance.now() / 700 + i * 2)), sh = V(side * 0.24, 0.48, 0.04), hand = V(side * 0.17, 0.1, -0.27);
    const elbow = joint(sh, hand, 0.31, 0.31, V(side, -0.3, 0.3)), tip = hand.clone().add(V(side * 0.1, -0.2, -0.92));
    skis[i].position.set(foot.x, foot.y - 0.11, foot.z); skis[i].rotation.set(0, 0, 0); stretch(poles[i], hand, tip);
    Object.entries({ sh, el: elbow, hand, top, knee, foot, tip }).forEach(([k, v]) => (J[k][i] = v));
  });
  J.look = V(1, 0, 0); J.skiSide = [V(1, 0, 0), V(1, 0, 0)]; J.hip = hip; J.chest = chest; J.head = head;
  for (const k of [sp.hip, sp.chest, sp.head, ...sp.hands]) { k.p = null; k.v.set(0, 0, 0); }
  dress(J);
}
return { pose, sit, joints: J };
}
