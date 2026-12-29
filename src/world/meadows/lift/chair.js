// A detachable chair hanging from its grip at the origin. Riders face +z; +x is the tower side of the line.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { HANG } from './line.js';
import { box, tube, rod, drum, merged } from './parts.js';

const HANGER = [[-0.05, -0.02, 0], [-0.32, -0.16, -0.04], [-0.36, -0.6, -0.22], [-0.18, -1.2, -0.5], [0, -1.8, -0.45], [0, -2.18, -0.14]];

/** style: six (Mt. Hood Express), omega / omegaPad / omegaBack (rounded-rectangle bail), arceaux / arceauxPad (arched bail, wider at the seat). */
export function chairParts(seats, style = 'six') {
  const W = seats * 0.265 + 0.07, top = -2.35, bottom = -HANG, x0 = -(seats - 1) * 0.265, lanes = Array.from({ length: seats }, (_, j) => x0 + j * 0.53);
  const arch = style.startsWith('arceaux'), six = style === 'six', crown = arch ? 0.56 * W : six ? W - 0.3 : W - 0.22;
  const frame = [
    // the grip: jaws round the rope, the spring barrel that holds them shut, and the arm for the guide rollers
    box(0.1, 0.14, 0.42, 0, 0.02, 0), box(0.07, 0.05, 0.3, 0.07, 0.06, 0), rod([-0.05, 0.12, -0.2], [-0.05, 0.12, 0.2], 0.045, 8),
    rod([-0.04, 0.08, 0.16], [-0.24, 0.08, 0.16], 0.025), rod([-0.04, 0.08, -0.16], [-0.24, 0.08, -0.16], 0.025),
    // the hanger: a gooseneck to the middle of the top bar, or on the arched chairs a J that comes down one side and runs in along the bar
    arch ? tube([[-0.05, -0.02, 0], [-0.33, -0.2, -0.04], [-0.45, -0.85, -0.14], [-0.46, -1.75, -0.12], [-0.42, top + 0.13, -0.06], [-0.2, top, -0.05], [0.16, top, -0.05]], 0.066, 30, 8)
      : tube([...HANGER, [0, top, -0.05]], 0.066, 28, 8),
    rod([-crown, top, -0.05], [crown, top, -0.05], arch ? 0.045 : 0.06, 8),
  ];
  for (const s of [-1, 1]) {
    if (arch) frame.push(tube([[s * crown, top, -0.05], [s * 0.8 * W, top - 0.17, -0.08], [s * (W - 0.02), -2.95, -0.2], [s * (W + 0.14), bottom + 0.14, -0.3], [s * (W + 0.04), bottom - 0.09, -0.14], [s * W, bottom - 0.08, 0.26]], 0.045, 30));
    else if (six) frame.push(tube([[s * (W - 0.3), top, -0.05], [s * W, top - 0.16, -0.1], [s * (W + 0.05), -2.75, -0.22], [s * (W + 0.03), bottom + 0.15, -0.33], [s * W, bottom - 0.08, -0.16], [s * W, bottom - 0.08, 0.26]], 0.045, 30));
    else frame.push(tube([[s * crown, top, -0.05], [s * (W - 0.04), top - 0.05, -0.07], [s * (W + 0.07), top - 0.24, -0.1], [s * (W + 0.07), bottom + 0.22, -0.3], [s * (W + 0.02), bottom - 0.02, -0.24], [s * (W - 0.14), bottom - 0.08, -0.14], [s * (W - 0.14), bottom - 0.08, 0.24]], 0.045, 34));
    frame.push(tube([[s * (W + 0.03), bottom + 0.38, -0.3], [s * (W + 0.03), bottom + 0.37, 0.14], [s * (W + 0.02), bottom + 0.2, 0.24], [s * W, bottom - 0.08, 0.24]], 0.03, 14));
  }
  // seat and back rails
  for (const [y, z] of [[bottom - 0.07, -0.14], [bottom - 0.07, 0.22], [bottom + 0.2, -0.33], [bottom + 0.52, -0.34]]) frame.push(rod([-W, y, z], [W, y, z], 0.028));
  if (six) { // slim posts between places, and the safety bar raised overhead with its footrests
    for (let j = 0; j <= seats; j++) { const x = x0 - 0.265 + j * 0.53; frame.push(rod([x, bottom - 0.07, -0.33], [x, bottom + 0.55, -0.34], 0.015), rod([x, bottom - 0.07, -0.33], [x, bottom - 0.07, 0.24], 0.015)); }
    frame.push(tube([[-W, -2.7, -0.2], [-W + 0.02, top - 0.14, 0.02], [-W + 0.2, top - 0.2, 0.14], [0, top - 0.2, 0.14], [W - 0.2, top - 0.2, 0.14], [W - 0.02, top - 0.14, 0.02], [W, -2.7, -0.2]], 0.024, 30));
    for (const x of [-0.54 * W, 0, 0.54 * W]) frame.push(rod([x, top - 0.2, 0.14], [x, top - 0.52, 0.34], 0.018), rod([x - 0.2, top - 0.52, 0.34], [x + 0.2, top - 0.52, 0.34], 0.022));
  } else { // the raised restraint bar, hung inside the bail on two short links
    const low = arch ? -2.86 : -2.8, side = arch ? 0.84 * W : W - 0.06;
    frame.push(arch ? tube([[-W - 0.02, -3.12, -0.16], [-side, low - 0.05, -0.05], [-0.5 * W, low, 0.02], [0.5 * W, low, 0.02], [side, low - 0.05, -0.05], [W + 0.02, -3.12, -0.16]], 0.026, 30)
      : tube([[-side - 0.1, low - 0.12, -0.18], [-side + 0.08, low, 0], [side - 0.08, low, 0], [side + 0.1, low - 0.12, -0.18]], 0.024, 24));
    for (const x of [-0.45 * W, 0.45 * W]) frame.push(tube([[x, top, -0.05], [x * 1.08, top - 0.22, 0], [x, low, 0.02]], 0.019, 10), box(0.09, 0.03, 0.06, x, low, 0.03));
    for (const x of [-W * 0.5, W * 0.5]) frame.push(rod([x, bottom - 0.07, -0.33], [x, bottom + 0.52, -0.34], 0.018));
  }
  const trim = [
    drum(0.055, 0.05, -0.27, 0.08, 0.16, 10), drum(0.055, 0.05, -0.27, 0.08, -0.16, 10), // guide rollers
    drum(0.11, 0.34, 0, top + 0.02, -0.05), drum(0.13, 0.05, -0.19, top + 0.02, -0.05), drum(0.13, 0.05, 0.19, top + 0.02, -0.05), // damper where it pivots
    ...[-1, 1].map(s => rod([s * (W + 0.03), bottom + 0.38, -0.2], [s * (W + 0.03), bottom + 0.375, 0.1], 0.045, 8)), // armrest grips
    box(0.22, 0.15, 0.015, 0, six ? -1.55 : top + 0.12, six ? -0.4 : 0.02), // number plate
  ];
  const slab = (w, h, d, x, y, z, tilt = 0, r = 0.04) => new RoundedBoxGeometry(w, h, d, 1, r).rotateX(tilt).translate(x, y, z), wide = 2 * W - 0.1;
  const cushion = {
    six: () => lanes.flatMap(x => [slab(0.5, 0.11, 0.5, x, bottom, 0.04), slab(0.5, 0.4, 0.09, x, bottom + 0.36, -0.27, -0.08)]),
    omega: () => [-0.14, 0.04, 0.21].map(z => slab(wide, 0.05, 0.14, 0, bottom, z, 0, 0.02)), // bare slats
    omegaPad: () => lanes.flatMap(x => [slab(0.48, 0.09, 0.48, x, bottom, 0.04), slab(0.44, 0.26, 0.07, x, bottom + 0.4, -0.3, -0.1, 0.03)]),
    omegaBack: () => [slab(wide, 0.1, 0.48, 0, bottom, 0.04), slab(wide, 0.2, 0.08, 0, bottom + 0.42, -0.32, -0.1, 0.035)],
    arceaux: () => [slab(wide, 0.19, 0.52, 0, bottom + 0.02, 0.04, 0, 0.08)], // one deep padded bench
    arceauxPad: () => [slab(wide, 0.14, 0.5, 0, bottom, 0.04, 0, 0.06), ...lanes.map(x => slab(0.4, 0.2, 0.07, x, bottom + 0.34, -0.3, -0.1, 0.03))],
  }[style]();
  return {
    frame: merged(frame), trim: merged(trim), cushion: merged(cushion),
    farFrame: merged([box(0.1, 2.4, 0.1, arch ? -0.4 : 0, -1.2, 0), box(2 * crown + 0.1, 0.09, 0.09, 0, top, 0),
      ...[-1, 1].map(s => rod([s * crown, top, -0.05], [s * (arch ? W + 0.1 : W), bottom, -0.2], 0.055, 4))]),
    farCushion: merged([box(2 * W - 0.08, arch ? 0.18 : 0.1, 0.5, 0, bottom, 0.04), ...(style === 'omega' || style === 'arceaux' ? [] : [box(2 * W - 0.08, 0.34, 0.08, 0, bottom + 0.38, -0.28)])]),
  };
}

/** A seated rider: jacket (tinted per person) and everything else. Origin at the hips. */
export function riderParts() {
  const jacket = merged([
    new THREE.CapsuleGeometry(0.17, 0.3, 2, 8).scale(1.15, 1, 0.9).translate(0, 0.33, -0.02),
    ...[-1, 1].flatMap(s => [rod([s * 0.2, 0.52, -0.02], [s * 0.23, 0.25, 0.08], 0.065), rod([s * 0.23, 0.25, 0.08], [s * 0.1, 0.18, 0.28], 0.055)]),
  ]);
  const rest = merged([
    new THREE.SphereGeometry(0.135, 9, 7).translate(0, 0.74, 0), box(0.2, 0.06, 0.06, 0, 0.73, 0.12),
    ...[-0.1, 0.1].flatMap(x => [rod([x, 0.04, 0], [x, 0.03, 0.42], 0.095), rod([x, 0.03, 0.42], [x, -0.38, 0.45], 0.08), box(0.13, 0.11, 0.26, x, -0.43, 0.49), box(0.1, 0.025, 1.75, x, -0.5, 0.55)]),
  ]);
  return { jacket, rest };
}
