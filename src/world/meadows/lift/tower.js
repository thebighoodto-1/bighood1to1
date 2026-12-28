// A tower: tapered pipe on a concrete footing, cross-arm, two rocking trains of eight sheaves, work platforms and a
// lifting frame. The head has y = 0 at the rope; everything stays inboard of the rope so chair hangers pass outside.
import * as THREE from 'three';
import { box, rod, drum, merged } from './parts.js';

export function towerParts(x) {
  const head = [
    box(2 * x - 0.3, 0.32, 0.36, 0, -0.88, 0), new THREE.CylinderGeometry(0.43, 0.43, 0.34, 16).translate(0, -0.98, 0),
    rod([0, -1.95, 0], [-x * 0.68, -1.02, 0], 0.085), rod([0, -1.95, 0], [x * 0.68, -1.02, 0], 0.085),
    new THREE.CylinderGeometry(0.37, 0.37, 0.1, 16).translate(0, -1.95, 0),
  ], wheels = [], liners = [], walk = [], lamps = [];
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
    // grated platform with toe board and two-bar handrail
    const near = at - s * 0.34, far = at - s * 0.9;
    walk.push(rod([near, -0.86, -1.75], [near, -0.86, 1.75], 0.03), rod([far, -0.86, -1.75], [far, -0.86, 1.75], 0.03), box(0.03, 0.12, 3.5, far, -0.8, 0));
    for (let z = -1.72; z <= 1.73; z += 0.215) walk.push(box(0.56, 0.025, 0.07, (near + far) / 2, -0.83, z));
    for (const z of [-1.72, -0.58, 0.58, 1.72]) walk.push(rod([far, -0.86, z], [far, 0.22, z], 0.022));
    for (const y of [-0.3, 0.22]) walk.push(rod([far, y, -1.72], [far, y, 1.72], 0.022));
    // lifting frame: up from the arm and out over the rope
    head.push(rod([at - s * 0.62, -0.72, 0], [at - s * 0.62, 0.78, 0], 0.055), rod([at - s * 0.62, 0.78, 0], [at + s * 0.04, 0.92, 0], 0.05), rod([at - s * 0.62, 0.2, 0], [at - s * 0.25, 0.83, 0], 0.03));
    lamps.push(box(0.26, 0.17, 0.2, at - s * 0.62, 0.93, 0));
  }
  // unit height (the instance stretches these to the tower)
  const ladder = [rod([-0.2, -0.5, 0], [-0.2, 0.5, 0], 0.022, 5), rod([0.2, -0.5, 0], [0.2, 0.5, 0], 0.022, 5)];
  for (let i = 1; i < 32; i++) ladder.push(box(0.4, 0.0028, 0.028, 0, -0.5 + i / 32, 0));
  const flange = [new THREE.CylinderGeometry(1, 1, 0.1, 16).scale(0.46, 1, 0.46)];
  for (let i = 0; i < 12; i++) flange.push(new THREE.CylinderGeometry(0.028, 0.028, 0.18, 6).translate(Math.cos(i * Math.PI / 6) * 0.42, 0, Math.sin(i * Math.PI / 6) * 0.42));
  const footing = [new THREE.CylinderGeometry(0.85, 0.95, 1.2, 16).translate(0, -0.25, 0)];
  for (let i = 0; i < 8; i++) footing.push(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 6).translate(Math.cos(i * Math.PI / 4) * 0.62, 0.45, Math.sin(i * Math.PI / 4) * 0.62));
  return {
    head: merged(head), wheels: merged(wheels), liners: merged(liners), walk: merged(walk), lamps: merged(lamps),
    ladder: merged(ladder), flange: merged(flange), footing: merged(footing),
    farHead: merged([box(2 * x, 0.34, 0.36, 0, -0.88, 0), rod([0, -1.95, 0], [-x * 0.68, -1, 0], 0.09, 4), rod([0, -1.95, 0], [x * 0.68, -1, 0], 0.09, 4),
      ...[-x, x].flatMap(s => [box(0.12, 0.45, 3.1, s, -0.36, 0), box(0.6, 0.06, 3.5, s - Math.sign(s) * 0.62, -0.83, 0)])]),
    pole: new THREE.CylinderGeometry(0.32, 0.45, 1, 18), padding: new THREE.CylinderGeometry(0.66, 0.66, 2.2, 16),
  };
}
