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

export function towerParts(x) {
  const head = [
    box(2 * x - 0.3, 0.32, 0.36, 0, -0.88, 0), new THREE.CylinderGeometry(0.43, 0.43, 0.34, 16).translate(0, -0.98, 0),
    ...topFrame(x),
  ];
  // everything that runs along the rope is kept in two halves, behind (0) and ahead (1) of the tower
  const half = () => ({ head: [], wheels: [], liners: [], walk: [], stubs: [] }), ends = [half(), half()], end = z => ends[z < 0 ? 0 : 1];
  for (const s of [-1, 1]) {
    const at = s * x, in1 = at - s * 0.14; // the beams sit just inside the wheels
    head.push(box(0.34, 0.5, 0.26, at - s * 0.3, -0.72, 0), drum(0.07, 0.3, in1 - s * 0.03, -0.6, 0)); // stub arm and main pivot
    for (const z of [-0.43, 0.43]) end(z).head.push(box(0.09, 0.13, 0.86, in1, -0.6, z)); // main beam
    for (const z of [-0.8, 0.8]) end(z).head.push(box(0.08, 0.1, 0.86, in1, -0.45, z), drum(0.045, 0.14, in1, -0.52, z));
    for (const z of [-1.2, -0.4, 0.4, 1.2]) end(z).head.push(box(0.07, 0.08, 0.44, in1, -0.33, z), drum(0.035, 0.12, in1, -0.39, z));
    for (let i = -3.5; i <= 3.5; i++) {
      end(i).wheels.push(drum(0.135, 0.05, at, -0.22, i * 0.4, 14), drum(0.045, 0.19, at - s * 0.05, -0.22, i * 0.4, 8));
      end(i).liners.push(new THREE.TorusGeometry(0.145, 0.028, 6, 16).rotateY(Math.PI / 2).translate(at, -0.22, i * 0.4));
    }
    for (const z of [-1.68, 1.68]) end(z).head.push(box(0.26, 0.05, 0.08, at - s * 0.07, -0.19, z), box(0.05, 0.3, 0.06, in1, -0.32, z)); // rope catchers
    // grated platform with its toe board
    const near = at - s * 0.34, far = at - s * 0.9;
    for (const z of [-0.875, 0.875]) end(z).walk.push(rod([near, -0.86, z - 0.875], [near, -0.86, z + 0.875], 0.03), rod([far, -0.86, z - 0.875], [far, -0.86, z + 0.875], 0.03), box(0.03, 0.12, 1.75, far, -0.8, z));
    for (let z = -1.72; z <= 1.73; z += 0.215) end(z).walk.push(box(0.56, 0.025, 0.07, (near + far) / 2, -0.83, z));
    // rope switch posts standing at each end of the sheave train
    for (const z of [-1.5, 1.5]) end(z).stubs.push(box(0.05, 0.4, 0.05, in1, -0.03, z), box(0.05, 0.05, 0.16, in1, 0.17, z));
  }
  // unit height (the instance stretches these to the tower)
  const ladder = [rod([-0.2, -0.5, 0], [-0.2, 0.5, 0], 0.022, 5), rod([0.2, -0.5, 0], [0.2, 0.5, 0], 0.022, 5)];
  for (let i = 1; i < 32; i++) ladder.push(box(0.4, 0.0028, 0.028, 0, -0.5 + i / 32, 0));
  const flange = [new THREE.CylinderGeometry(1, 1, 0.1, 16).scale(0.46, 1, 0.46)];
  for (let i = 0; i < 12; i++) flange.push(new THREE.CylinderGeometry(0.028, 0.028, 0.18, 6).translate(Math.cos(i * Math.PI / 6) * 0.42, 0, Math.sin(i * Math.PI / 6) * 0.42));
  const footing = [new THREE.CylinderGeometry(0.85, 0.95, 1.2, 16).translate(0, -0.25, 0)];
  for (let i = 0; i < 8; i++) footing.push(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 6).translate(Math.cos(i * Math.PI / 4) * 0.62, 0.45, Math.sin(i * Math.PI / 4) * 0.62));
  return {
    head: merged(head), ends: ends.map(e => Object.fromEntries(Object.entries(e).map(([k, v]) => [k, merged(v)]))),
    ladder: merged(ladder), flange: merged(flange), footing: merged(footing),
    farHead: merged([box(2 * x, 0.34, 0.36, 0, -0.88, 0), rod([-0.81 * x, 1.03, 0], [0.81 * x, 1.03, 0], 0.08, 4),
      ...[-1, 1].map(s => rod([s * 0.69 * x, -0.72, 0], [s * 0.81 * x, 1.08, 0], 0.095, 4)),
      ...[-x, x].flatMap(s => [box(0.12, 0.45, 3.1, s, -0.36, 0), box(0.6, 0.06, 3.5, s - Math.sign(s) * 0.62, -0.83, 0)])]),
    pole: new THREE.CylinderGeometry(0.32, 0.45, 1, 18), padding: new THREE.CylinderGeometry(0.66, 0.66, 2.2, 16),
  };
}
