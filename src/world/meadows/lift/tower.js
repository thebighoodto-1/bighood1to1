// A tower: tapered pipe on a concrete footing, cross-arm, two rocking trains of eight sheaves, work platforms and the
// tall frame standing on the cross-arm, used to lift the rope. The head has y = 0 at the rope; everything stays inboard of the rope so chair hangers pass outside.
import * as THREE from 'three';
import { box, rod, tube, drum, merged } from './parts.js';

/** The frame on top: posts leaning outward, a top and a middle bar, a hand hoop each side and two rods up the middle. */
function topFrame(x) {
  const base = -0.72, H = 1.75, lo = 0.69 * x, hi = 0.81 * x, at = f => base + H * f, wide = f => lo + (hi - lo) * f;
  const out = [rod([-hi, at(1), 0], [hi, at(1), 0], 0.07), rod([-wide(0.64), at(0.64), 0], [wide(0.64), at(0.64), 0], 0.035)];
  for (const s of [-1, 1]) {
    out.push(rod([s * lo, base, 0], [s * hi, at(1) + 0.05, 0], 0.085, 8), box(0.3, 0.1, 0.3, s * lo, base + 0.03, 0));
    out.push(tube([[s * 0.17 * x, base, 0], [s * 0.17 * x, at(0.4), 0], [s * 0.21 * x, at(0.47), 0], [s * 0.6 * x, at(0.47), 0], [s * 0.64 * x, at(0.4), 0], [s * 0.64 * x, base, 0]], 0.03, 40));
    out.push(rod([s * 0.17 * x, at(0.22), 0], [s * 0.64 * x, at(0.22), 0], 0.022), rod([s * 0.22, base, 0], [s * 0.22, at(1.14), 0], 0.022));
  }
  return out;
}

/** The other lifts' tower tops. Each returns [detail, far-away shape]. */
const RIGS = {
  star: x => [topFrame(x), [rod([-0.81 * x, 1.03, 0], [0.81 * x, 1.03, 0], 0.08, 4), ...[-1, 1].map(s => rod([s * 0.69 * x, -0.72, 0], [s * 0.81 * x, 1.08, 0], 0.095, 4))]],
  // Cascade: a low trapezoid of three rails on leaning square posts
  cascade: x => {
    const lo = 0.5 * x, hi = 0.66 * x, y = f => -0.72 + 1.45 * f, w = f => lo + (hi - lo) * f;
    const posts = [-1, 1].map(s => rod([s * lo, y(0), 0], [s * hi, y(1.04), 0], 0.08, 4));
    const rails = [1, 0.68, 0.36].map(f => rod([-w(f), y(f), 0], [w(f), y(f), 0], f === 1 ? 0.06 : 0.032, 4));
    return [[...posts, ...rails, ...[-0.22, 0.22].map(f => rod([f * x, y(0), 0], [f * x, y(1), 0], 0.028, 4))], [...posts, rails[0]]];
  },
  // Hood River: one wide bar on two stout posts, braced down to the middle
  river: x => {
    const posts = [-1, 1].map(s => rod([s * 0.76 * x, -0.72, 0], [s * 0.76 * x, 0.34, 0], 0.09, 8)), bar = rod([-0.94 * x, 0.34, 0], [0.94 * x, 0.34, 0], 0.085, 8);
    return [[...posts, bar, ...[-1, 1].flatMap(s => [rod([s * 0.76 * x, 0.34, 0], [0, -0.72, 0], 0.04), box(0.12, 0.26, 0.12, s * 0.94 * x, 0.42, 0)])], [...posts, bar]];
  },
  // Stadium: a square-cornered guard rail with pickets
  stadium: x => {
    const posts = [-1, 1].map(s => box(0.11, 1.4, 0.11, s * 0.86 * x, -0.02, 0)), top = box(1.72 * x + 0.11, 0.11, 0.11, 0, 0.68, 0);
    const pickets = [];
    for (let i = -4; i <= 4; i++) pickets.push(box(0.035, 1.32, 0.035, i * 0.19 * x, -0.04, 0));
    return [[...posts, top, box(1.72 * x, 0.05, 0.05, 0, 0.05, 0), ...pickets], [...posts, top]];
  },
  // Vista: a peaked gin pole for lifting the rope, with a small pulley at the top
  vista: x => {
    const legs = [-1, 1].map(s => rod([s * 0.8 * x, -0.72, 0], [0, 1.35, 0], 0.085, 8));
    return [[...legs, rod([-0.44 * x, 0.2, 0], [0.44 * x, 0.2, 0], 0.045), rod([0, -0.72, 0], [0, 1.35, 0], 0.04), drum(0.17, 0.09, 0, 1.42, 0),
      ...[-1, 1].flatMap(s => [rod([s * 0.8 * x, -0.72, 0], [s * 0.8 * x, 0.05, 0], 0.035), rod([s * 0.8 * x, 0.05, 0], [s * 0.5 * x, 0.05, 0], 0.035)])], legs];
  },
  // Mt. Hood Express: a tall braced lifting frame
  mhx: x => {
    const main = [rod([0, -0.72, 0], [0, 1.6, 0], 0.11, 8), rod([-0.9 * x, 1.02, 0], [0.9 * x, 1.02, 0], 0.085, 8)];
    return [[...main, ...[-1, 1].flatMap(s => [rod([s * 0.72 * x, -0.72, 0], [0, 1.55, 0], 0.07, 8), rod([s * 0.9 * x, 1.02, 0], [s * 0.82 * x, -0.62, 0], 0.035),
      rod([s * 0.36 * x, 0.41, 0], [0, -0.3, 0], 0.035), drum(0.14, 0.09, s * 0.86 * x, 0.88, 0)])], main];
  },
};

export function towerParts(x, style = 'star') {
  const [rig, farRig] = RIGS[style](x), lamps = [], head = [
    box(2 * x - 0.3, 0.32, 0.36, 0, -0.88, 0), new THREE.CylinderGeometry(0.43, 0.43, 0.34, 16).translate(0, -0.98, 0),
    ...rig,
  ], wheels = [], liners = [], walk = [], stubs = [];
  for (const s of [-1, 1]) {
    const at = s * x, in1 = at - s * 0.14; // the beams sit just inside the wheels
    head.push(box(0.34, 0.5, 0.26, at - s * 0.3, -0.72, 0), drum(0.07, 0.3, in1 - s * 0.03, -0.6, 0)); // stub arm and main pivot
    head.push(box(0.09, 0.13, 1.72, in1, -0.6, 0)); // main beam
    for (const z of [-0.8, 0.8]) head.push(box(0.08, 0.1, 0.86, in1, -0.45, z), drum(0.045, 0.14, in1, -0.52, z));
    for (const z of [-1.2, -0.4, 0.4, 1.2]) head.push(box(0.07, 0.08, 0.44, in1, -0.33, z), drum(0.035, 0.12, in1, -0.39, z));
    for (let i = -3.5; i <= 3.5; i++) {
      wheels.push(drum(0.135, 0.05, at, -0.22, i * 0.4, 14), drum(0.045, 0.19, at - s * 0.05, -0.22, i * 0.4, 8));
      liners.push(new THREE.TorusGeometry(0.145, 0.028, 6, 16).rotateY(Math.PI / 2).translate(at, -0.22, i * 0.4));
    }
    for (const z of [-1.68, 1.68]) head.push(box(0.26, 0.05, 0.08, at - s * 0.07, -0.19, z), box(0.05, 0.3, 0.06, in1, -0.32, z)); // rope catchers
    // grated platform with its toe board
    const near = at - s * 0.34, far = at - s * 0.9;
    walk.push(rod([near, -0.86, -1.75], [near, -0.86, 1.75], 0.03), rod([far, -0.86, -1.75], [far, -0.86, 1.75], 0.03), box(0.03, 0.12, 3.5, far, -0.8, 0));
    for (let z = -1.72; z <= 1.73; z += 0.215) walk.push(box(0.56, 0.025, 0.07, (near + far) / 2, -0.83, z));
    // rope switch posts standing at each end of the sheave train
    for (const z of [-1.5, 1.5]) stubs.push(box(0.05, 0.4, 0.05, in1, -0.03, z), box(0.05, 0.05, 0.16, in1, 0.17, z));
  }
  if (style === 'mhx') { // platform handrails and the night lights
    for (const s of [-1, 1]) {
      const rail = s * (x - 1.04);
      walk.push(rod([rail, 0.14, -1.75], [rail, 0.14, 1.75], 0.025), rod([rail, -0.34, -1.75], [rail, -0.34, 1.75], 0.018), ...[-1.75, -0.6, 0.6, 1.75].map(z => rod([rail, -0.86, z], [rail, 0.14, z], 0.022)));
      head.push(rod([0, 1.55, 0], [s * 0.34, 1.78, 0], 0.035));
      lamps.push(box(0.3, 0.2, 0.34, s * 0.42, 1.76, 0));
    }
  }
  // unit height (the instance stretches these to the tower)
  const ladder = [rod([-0.2, -0.5, 0], [-0.2, 0.5, 0], 0.022, 5), rod([0.2, -0.5, 0], [0.2, 0.5, 0], 0.022, 5)];
  for (let i = 1; i < 32; i++) ladder.push(box(0.4, 0.0028, 0.028, 0, -0.5 + i / 32, 0));
  const flange = [new THREE.CylinderGeometry(1, 1, 0.1, 16).scale(0.46, 1, 0.46)];
  for (let i = 0; i < 12; i++) flange.push(new THREE.CylinderGeometry(0.028, 0.028, 0.18, 6).translate(Math.cos(i * Math.PI / 6) * 0.42, 0, Math.sin(i * Math.PI / 6) * 0.42));
  const square = style === 'cascade' || style === 'river'; // the older lifts stand on square blocks
  const footing = [square ? box(1.7, 1.2, 1.7, 0, -0.25, 0) : new THREE.CylinderGeometry(0.85, 0.95, 1.2, 16).translate(0, -0.25, 0)];
  for (let i = 0; i < 8; i++) footing.push(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 6).translate(Math.cos(i * Math.PI / 4) * 0.62, 0.45, Math.sin(i * Math.PI / 4) * 0.62));
  return {
    head: merged(head), wheels: merged(wheels), liners: merged(liners), walk: merged(walk), stubs: merged(stubs),
    ladder: merged(ladder), flange: merged(flange), footing: merged(footing),
    lamps: lamps.length ? merged(lamps) : null,
    farHead: merged([box(2 * x, 0.34, 0.36, 0, -0.88, 0), ...farRig,
      ...[-x, x].flatMap(s => [box(0.12, 0.45, 3.1, s, -0.36, 0), box(0.6, 0.06, 3.5, s - Math.sign(s) * 0.62, -0.83, 0)])]),
    pole: new THREE.CylinderGeometry(0.32, 0.45, 1, 18), padding: new THREE.CylinderGeometry(0.66, 0.66, 2.2, 16),
  };
}
