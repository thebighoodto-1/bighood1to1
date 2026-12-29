// Terminals and the buildings around them, in terminal coordinates: the bull wheel at z = 0, +z towards the line, y = 0 at the rope.
import * as THREE from 'three';
import { steel, dark, rubber, shell, glass, yellow, concrete, snow, lamp, box, rod, drum, merged, woodMaterial, signTexture, boardTexture } from './parts.js';
import { std } from '../../../rider/materials.js';

const group = () => {
  const g = new THREE.Group();
  g.put = (geo, m) => { const mesh = new THREE.Mesh(Array.isArray(geo) ? merged(geo) : geo, m); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); return mesh; };
  return g;
};

/** A shell lofted along z: `profile` is the cross-section over the top, `stations` are [z, widthScale, heightScale]. */
function loft(profile, stations, y0, flat) {
  const pos = [], uv = [], idx = [], n = profile.length;
  stations.forEach(([z, sx, sy], i) => profile.forEach(([x, y], k) => { pos.push(x * sx, y0 + y * sy, z); uv.push(k / (n - 1), i / (stations.length - 1)); }));
  for (let i = 0; i + 1 < stations.length; i++) for (let k = 0; k + 1 < n; k++) { const a = i * n + k, b = a + n; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  for (const i of [0, stations.length - 1]) { // close the ends
    if (stations[i][1] < 0.05) continue;
    const mid = pos.length / 3; pos.push(0, y0, stations[i][0]); uv.push(0.5, 0.5);
    for (let k = 0; k + 1 < n; k++) idx.push(mid, i * n + k, i * n + k + 1);
  }
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  if (flat) g = g.toNonIndexed();
  g.computeVertexNormals();
  return g;
}

const arc = (R, h, n) => Array.from({ length: n + 1 }, (_, i) => [-R * Math.cos(Math.PI * i / n), h * Math.sin(Math.PI * i / n)]);
/** Rounded noses: quarter-ellipse stations either side of the straight middle. */
const domed = (z0, z1, nose) => {
  const steps = [0, 1, 2, 3, 4, 5, 6].map(i => Math.PI / 2 * i / 6);
  return [...steps.map(a => [z0 - nose * Math.cos(a), Math.sin(a), Math.sin(a)]), ...steps.reverse().map(a => [z1 + nose * Math.cos(a), Math.sin(a), Math.sin(a)])];
};

/** Each maker's hood. skirt = height of the side panel, windows = which row of glazing it carries. */
const HOODS = {
  challenger: (R, z0, z1) => ({ profile: arc(R, R * 0.5, 24), stations: domed(z0, z1, 2.4), skin: 0xb9bfc4, skirt: 1.15, windows: 'row', seams: 1.5 }),
  // Mt. Hood Express: tall dark ribbed vault on silver sides, glazed wall facing the line
  lpa6: (R, z0, z1) => ({ profile: arc(R, 2.35, 14), stations: [[z0 - 2, 0.82, 0.7], [z0, 1, 1], [z1 + 2, 1, 1]], skin: 0xaeb6bc, skirt: 1.3, windows: 'end', seams: 0.9 }),
  // LPA: low faceted shell drawn down to pointed noses, long strip of dark glass
  lpa: (R, z0, z1) => ({ profile: [[-R, 0], [-R * 0.95, 0.75], [-R * 0.68, 1.4], [-R * 0.22, 1.66], [R * 0.22, 1.66], [R * 0.68, 1.4], [R * 0.95, 0.75], [R, 0]], stations: [[z0 - 2.4, 0.45, 0.18], [z0 - 0.6, 0.93, 0.8], [z0 + 1, 1, 1], [z1 - 1, 1, 1], [z1 + 0.6, 0.93, 0.8], [z1 + 2.4, 0.45, 0.18]], flat: true, skin: 0x30363c, skirt: 0.8, windows: 'strip' }),
  // the mid-nineties Poma box: slab sides, flat roof, raked ends, square windows
  competition: (R, z0, z1) => ({ profile: [[-R, 0], [-R * 0.74, 2.05], [R * 0.74, 2.05], [R, 0]], stations: [[z0 - 2.1, 0.9, 0.12], [z0 - 0.4, 1, 1], [z1 + 0.4, 1, 1], [z1 + 2.1, 0.9, 0.12]], flat: true, skin: 0xd9d4c4, skirt: 1.35, windows: 'square' }),
  // Vista: a high round back with long bulbous noses
  omegaLP: (R, z0, z1) => ({ profile: arc(R, 3.0, 24), stations: domed(z0 + 1.4, z1 - 1.4, 3.6), skin: 0xe3e6e8, skirt: 0.95, windows: 'row' }),
};

/** The hood with the bull wheel and tyre conveyor under it. short = the partial hood used inside a building. */
export function terminal(name, GAUGE, roofColor, short = false, style = 'challenger') {
  const g = group(), L = short ? 12 : 21, Z = short ? 2.5 : 6.5, R = 4.7, TOP = 1.55, ends = [-1, 1], z0 = Z - L / 2, z1 = Z + L / 2;
  const h = HOODS[style](R, z0, z1), roof = std(roofColor, 0.3, 0.55, { side: THREE.DoubleSide }), skin = std(h.skin, 0.45, 0.35, { side: THREE.DoubleSide });
  const back = h.stations[0][0], front = h.stations.at(-1)[0], straight = h.stations.filter(s => s[1] === 1).map(s => s[0]), a = straight[0], b = straight.at(-1);
  g.put(loft(h.profile, h.stations, TOP, h.flat), roof);
  g.put([ // side panels, following the hood round its ends
    loft([[-R, -1.15], [-R, 0]], h.stations.map(([z, sx, sy]) => [z, Math.max(sx, 0.05), h.skirt / 1.15]), TOP, h.flat),
    loft([[R, 0], [R, -1.15]], h.stations.map(([z, sx]) => [z, Math.max(sx, 0.05), h.skirt / 1.15]), TOP, h.flat),
  ], skin);
  const trim = ends.map(s => box(0.07, 0.1, b - a, s * (R + 0.07), TOP + 0.02, (a + b) / 2));
  if (h.seams) { const n = Math.round((b - a) / h.seams), rise = h.profile[h.profile.length >> 1][1] / R; for (let i = 0; i <= n; i++) trim.push(new THREE.TorusGeometry(R + 0.02, 0.025, 4, 30, Math.PI).scale(1, rise, 1).translate(0, TOP, a + i * (b - a) / n)); }
  if (style === 'challenger') trim.push(...[-0.3, 0, 0.3].map(f => box(1.1, 0.14, 1.5, 0, TOP + R * 0.5 + 0.02, Z + f * L)));
  g.put(trim, dark);
  const windows = [], mid = TOP - h.skirt * 0.45;
  if (h.windows === 'row') { for (let z = a + 0.8; z <= b - 0.7; z += 1.25) if (Math.abs(z - Z) > 5.45) for (const s of ends) windows.push(box(0.05, 0.6, 0.95, s * (R + 0.09), mid, z)); }
  if (h.windows === 'square') for (let z = a + 1; z <= b - 0.9; z += 2.1) if (Math.abs(z - Z) > 5.45) for (const s of ends) windows.push(box(0.05, 0.85, 0.85, s * (R + 0.09), mid, z));
  if (h.windows === 'strip') for (const s of ends) windows.push(box(0.05, 0.34, b - a - 0.4, s * (R * 0.95 + 0.06), TOP + 0.72, (a + b) / 2));
  if (h.windows === 'end' && !short) { // the glazed wall, its mullions and the ladder up to the roof
    windows.push(loft(arc(R - 0.45, 1.9, 14), [[front + 0.04, 1, 1], [front + 0.08, 1, 1]], TOP - 0.1));
    g.put([...[-3, -1.8, -0.6, 0.6, 1.8, 3].map(x => box(0.09, 1.9 * Math.sqrt(1 - (x / (R - 0.45)) ** 2), 0.06, x, TOP - 0.1 + 0.95 * Math.sqrt(1 - (x / (R - 0.45)) ** 2), front + 0.11)),
      box(2 * R - 1.4, 0.08, 0.06, 0, TOP + 0.8, front + 0.11), rod([-0.3, TOP, front + 0.2], [-0.3, TOP + 3.1, front + 0.2], 0.04), rod([0.3, TOP, front + 0.2], [0.3, TOP + 3.1, front + 0.2], 0.04),
      ...Array.from({ length: 9 }, (_, i) => rod([-0.3, TOP + 0.3 + i * 0.32, front + 0.2], [0.3, TOP + 0.3 + i * 0.32, front + 0.2], 0.022))], steel);
  }
  if (windows.length) g.put(windows, glass);
  const sign = new THREE.MeshStandardMaterial({ map: signTexture(name), roughness: 0.5 }), len = Math.min(10, b - a - 1);
  for (const s of ends) g.put(new THREE.PlaneGeometry(len, h.skirt - 0.1).rotateY(s * Math.PI / 2).translate(s * (R + 0.1), TOP - h.skirt / 2, (a + b) / 2), sign);
  g.put([box(2 * R - 0.1, 0.08, b - a, 0, TOP - h.skirt + 0.1, (a + b) / 2)], woodMaterial());
  g.put(ends.flatMap(s => [-0.35, 0, 0.35].map(f => box(0.22, 0.05, 1.3, s * (R - 0.9), TOP - h.skirt, Z + f * L))), lamp);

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
export function groundworks(GAUGE, floor, side, short, style = 'challenger') {
  const g = group(), columns = short ? [1.5, 7] : [3.5, 11.5], tall = 0.4 - floor + 1;
  const round = (r, z) => new THREE.CylinderGeometry(r, r * 1.08, tall, 14).translate(0, 0.4 - tall / 2, z);
  const column = {
    lpa6: z => [new THREE.CylinderGeometry(0.55, 1.05, tall, 4).rotateY(Math.PI / 4).translate(0, 0.4 - tall / 2, z)], // splayed square pylons
    lpa: z => [round(0.55, z)],
    omegaLP: z => [-0.75, 0.75].map(x => box(0.34, tall, 0.8, x, 0.4 - tall / 2, z)), // twin legs
    competition: z => [box(1.3, tall, 0.9, 0, 0.4 - tall / 2, z)],
    challenger: z => [box(0.85, tall, 1.3, 0, 0.4 - tall / 2, z), box(1.0, 0.5, 1.45, 0, floor + 1.2, z)], // height-adjusting sleeves
  }[style];
  g.put(columns.flatMap(z => [...column(z), box(1.15, 0.14, 1.6, 0, 0.36, z)]), steel);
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
