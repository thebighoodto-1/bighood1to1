// Terminals and the buildings around them, in terminal coordinates: the bull wheel at z = 0, +z towards the line, y = 0 at the rope.
import * as THREE from 'three';
import { steel, dark, rubber, shell, glass, yellow, concrete, snow, lamp, box, rod, drum, merged, woodMaterial, signTexture, boardTexture } from './parts.js';
import { std } from '../../../rider/materials.js';

const group = () => {
  const g = new THREE.Group();
  g.put = (geo, m) => { const mesh = new THREE.Mesh(Array.isArray(geo) ? merged(geo) : geo, m); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); return mesh; };
  return g;
};

/** The hood with the bull wheel and tyre conveyor under it. short = the partial hood used inside a building. */
export function terminal(name, GAUGE, roofColor, short = false) {
  const g = group(), L = short ? 12 : 21, Z = short ? 2.5 : 6.5, R = 4.7, TOP = 1.55, NOSE = 2.4, ends = [-1, 1];
  const roof = std(roofColor, 0.3, 0.55, { side: THREE.DoubleSide }), skin = std(0xb9bfc4, 0.45, 0.35, { side: THREE.DoubleSide });
  g.put([
    new THREE.CylinderGeometry(R, R, L, 40, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).scale(1, 0.5, 1).translate(0, TOP, Z),
    ...ends.map(e => new THREE.SphereGeometry(1, 32, 10, e > 0 ? 0 : Math.PI, Math.PI, 0, Math.PI / 2).scale(R, R * 0.5, NOSE).translate(0, TOP, Z + e * L / 2)),
  ], roof);
  g.put([ // lower skirt, round the noses too
    ...ends.map(s => box(0.16, 1.15, L, s * R, 0.98, Z)),
    ...ends.map(e => new THREE.CylinderGeometry(1, 1, 1.15, 28, 1, true, -Math.PI / 2, Math.PI).rotateY(e > 0 ? 0 : Math.PI).scale(R, 1, NOSE).translate(0, 0.98, Z + e * L / 2)),
  ], skin);
  g.put([ // panel seams, trim line and roof hatches
    ...Array.from({ length: Math.round(L / 1.5) + 1 }, (_, i) => new THREE.TorusGeometry(R + 0.02, 0.025, 4, 30, Math.PI).scale(1, 0.5, 1).translate(0, TOP, Z - L / 2 + i * L / Math.round(L / 1.5))),
    ...ends.map(s => box(0.07, 0.1, L, s * (R + 0.07), TOP + 0.02, Z)),
    ...[-0.3, 0, 0.3].map(f => box(1.1, 0.14, 1.5, 0, TOP + R * 0.5 + 0.02, Z + f * L)),
  ], dark);
  const windows = [];
  for (let z = Z - L / 2 + 0.8; z <= Z + L / 2 - 0.7; z += 1.25) if (Math.abs(z - Z) > 5.45) for (const s of ends) windows.push(box(0.05, 0.6, 0.95, s * (R + 0.09), 1.05, z));
  if (windows.length) g.put(windows, glass);
  const sign = new THREE.MeshStandardMaterial({ map: signTexture(name), roughness: 0.5 });
  for (const s of ends) g.put(new THREE.PlaneGeometry(10, 1.1).rotateY(s * Math.PI / 2).translate(s * (R + 0.1), 0.99, Z), sign);
  g.put([box(2 * R - 0.1, 0.08, L - 0.1, 0, 0.66, Z)], woodMaterial());
  g.put(ends.flatMap(s => [-0.35, 0, 0.35].map(f => box(0.22, 0.05, 1.3, s * (R - 0.9), 0.6, Z + f * L))), lamp);

  // conveyor tyres press on the grips and carry each chair through at walking pace
  const reach = short ? 8 : 15, tyres = [], frame = [];
  for (const s of ends) {
    for (let z = 1; z <= reach; z += 0.52) { tyres.push(drum(0.17, 0.13, s * GAUGE, 0.36, z, 12)); frame.push(drum(0.06, 0.3, s * (GAUGE - 0.1), 0.36, z, 6)); }
    frame.push(box(0.12, 0.16, reach, s * (GAUGE - 0.3), 0.38, reach / 2 + 0.4), box(0.1, 0.12, reach, s * (GAUGE - 0.7), 0.26, reach / 2 + 0.4)); // drive shaft housing and chair rail
    for (let z = 1; z <= reach; z += 3.5) frame.push(rod([s * (GAUGE - 0.3), 0.4, z], [s * (GAUGE - 0.3), 0.66, z], 0.05));
  }
  for (let z = -1; z <= reach; z += 4) frame.push(box(2 * GAUGE - 0.6, 0.14, 0.18, 0, 0.52, z));
  // the bull wheel
  frame.push(new THREE.TorusGeometry(GAUGE - 0.13, 0.09, 8, 56).rotateX(Math.PI / 2).translate(0, 0.02, 0), new THREE.CylinderGeometry(0.42, 0.42, 0.34, 18).translate(0, 0.08, 0), new THREE.CylinderGeometry(0.16, 0.16, 0.6, 10).translate(0, 0.42, 0));
  for (let i = 0; i < 8; i++) { const c = Math.cos(i * Math.PI / 4), s = Math.sin(i * Math.PI / 4); frame.push(rod([0, 0.13, 0], [c * (GAUGE - 0.18), 0.04, s * (GAUGE - 0.18)], 0.075)); }
  g.put(frame, steel);
  g.put([...tyres, new THREE.TorusGeometry(GAUGE - 0.03, 0.035, 6, 56).rotateX(Math.PI / 2).translate(0, -0.03, 0)], rubber);
  return g;
}

/** Everything that stands on the snow by a terminal: the columns, the operator's hut and the load/unload board.
 * floor = snow height; side = which local x the up-going chairs are on (-1 bottom, +1 top). */
export function groundworks(GAUGE, floor, side, short) {
  const g = group(), columns = short ? [1.5, 7] : [3.5, 11.5], tall = 0.4 - floor + 1;
  g.put(columns.flatMap(z => [box(0.85, tall, 1.3, 0, 0.4 - tall / 2, z), box(1.15, 0.14, 1.6, 0, 0.36, z)]), steel);
  g.put(columns.map(z => box(1.8, 0.55, 2.3, 0, floor + 0.05, z)), concrete);
  const z0 = columns[0] - 0.72, climb = [-0.2, 0.2].map(x => rod([x, floor, z0], [x, 0.4, z0], 0.022, 5));
  for (let y = floor + 0.3; y < 0.4; y += 0.32) climb.push(rod([-0.2, y, z0], [0.2, y, z0], 0.016, 4));
  g.put(climb, dark);
  // operator's hut, windows towards the line
  const x = side * 8, face = x - side * 1.31, wood = woodMaterial();
  g.put([box(2.6, 2.4, 3.2, x, floor + 1.25, 9), box(3.4, 0.12, 4.2, x, floor + 0.06, 9)], wood);
  g.put([box(3.3, 0.16, 3.9, x, floor + 2.52, 9)], dark);
  g.put([box(3.1, 0.22, 3.7, x, floor + 2.71, 9)], snow);
  g.put([box(0.04, 0.95, 2.6, face, floor + 1.65, 9), ...[-1, 1].map(s => box(1.8, 0.95, 0.04, x, floor + 1.65, 9 + s * 1.61))], glass);
  g.put([...[-1.3, -0.45, 0.45, 1.3].map(z => box(0.07, 1.05, 0.07, face - side * 0.01, floor + 1.65, 9 + z)), box(0.07, 0.07, 2.66, face - side * 0.01, floor + 1.15, 9), box(0.07, 0.07, 2.66, face - side * 0.01, floor + 2.15, 9),
    box(0.06, 1.95, 0.85, x + side * 1.32, floor + 1.02, 9)], steel);
  // where to stand, or where to get off
  const bx = side * (GAUGE + 2.5), board = new THREE.MeshStandardMaterial({ map: boardTexture(side < 0 ? 'LOAD HERE' : 'UNLOAD'), roughness: 0.6 });
  g.put([rod([bx, floor, 9], [bx, floor + 2.2, 9], 0.05)], steel);
  g.put([new THREE.PlaneGeometry(1.35, 0.45).translate(bx, floor + 2.3, 9.04), new THREE.PlaneGeometry(1.35, 0.45).rotateY(Math.PI).translate(bx, floor + 2.3, 8.96)], board);
  return g;
}

/** Cascade's buildings. The bottom one is a timber house with a gable roof and the rails the chairs are parked on;
 * the top one is a long open snowshed. */
export function station(roofColor, floor, top) {
  const g = group(), W = 6.4, back = -6, front = top ? 24 : 18, eave = 4.1, ridge = 6.4, mid = (front + back) / 2, len = front - back;
  const wood = woodMaterial(), metal = std(roofColor, 0.45, 0.5);
  const foot = floor - 2, post = (x, z, h = eave, t = 0.35) => box(t, h - foot, t, x, (h + foot) / 2, z);
  const sides = [-W, W], bays = Array.from({ length: Math.floor(len / 6) + 1 }, (_, i) => back + i * len / Math.floor(len / 6));
  g.put(sides.flatMap(x => bays.flatMap(z => [post(x, z), rod([x, eave - 1.6, z], [x * 0.75, eave, z], 0.09)])), top ? wood : steel);
  g.put(sides.map(x => box(0.3, 0.45, len, x, eave - 0.2, mid)), wood);
  if (top) { // one deep pitch that sheds the snow to one side
    const tilt = 0.16, wide = 2 * W + 1.6;
    g.put(box(wide, 0.2, len + 1).rotateZ(tilt).translate(0, eave + 1.2, mid), metal);
    g.put(box(wide - 0.4, 0.55, len + 0.6).rotateZ(tilt).translate(0, eave + 1.58, mid), snow);
    g.put(bays.map(z => box(2 * W, 0.3, 0.3, 0, eave, z)), wood);
    g.put(box(2 * W, eave - foot, 0.25, 0, (eave + foot) / 2, back), wood);
  } else {
    g.put([box(2 * W, eave - foot, 0.25, 0, (eave + foot) / 2, back), ...sides.map(x => box(0.25, eave - foot, 9, x, (eave + foot) / 2, back + 4.5))], wood);
    const slope = Math.hypot(W + 0.6, ridge - eave), tilt = Math.atan2(ridge - eave, W + 0.6);
    for (const s of [-1, 1]) for (const [m, up, thick, w] of [[metal, 0, 0.14, slope], [snow, 0.2, 0.26, slope - 0.5]])
      g.put(box(w, thick, len + 0.8 - up).rotateZ(-s * tilt).translate(s * (W + 0.6) / 2, (eave + ridge) / 2 + up, mid), m);
    const gable = new THREE.Shape([new THREE.Vector2(-W, eave), new THREE.Vector2(W, eave), new THREE.Vector2(0, ridge - 0.1)]);
    for (const z of [back, front]) g.put(new THREE.ShapeGeometry(gable).translate(0, 0, z), wood);
    // parking: rows of rail out of one side, each with its post and switch gate
    const rows = [0.5, 3, 5.5, 8], end = W + 9;
    g.put([...rows.flatMap(z => [box(end - 2.6, 0.12, 0.12, (end + 2.6) / 2, 0.3, z), post(end, z, 0.3, 0.18)]), box(0.16, 0.16, 8.4, end, 0.45, 4.25)], steel);
    g.put(rows.map(z => box(0.5, 0.4, 0.08, W + 0.5, 0.6, z)), yellow);
  }
  return g;
}
