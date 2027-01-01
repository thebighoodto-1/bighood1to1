// Where the towers, haul rope and signal cables of one lift stand, and which version of each tower to draw: every bolt close by,
// a light one to 230 m, a few boxes beyond that.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { builtMaterial } from '../kit/material.js';
import { Build, look } from '../kit/build.js';
import { LAYERS, layerIndex } from '../kit/surfaces.js';
import { board, number, notice, signMaterial } from '../kit/signs.js';
import { TRAIN, head, sheaves, midHead, farHead, mast, ladder, collar, foot, lamps, mastTop, frameTop, plateAt } from './tower.js';

const NEAR = 65, MID = 230, FAR = 1600, ROPE = 1300, CABLE = 420, UP = new THREE.Vector3(0, 1, 0);
const shapes = new Map();
/** A geometry made once and shared by every lift that uses it. */
export const shape = (key, make) => { if (!shapes.has(key)) shapes.set(key, make().geometry()); return shapes.get(key); };

/** Instances that only go to the graphics card when the set of drawn things changes. */
export function pool(root, geometry, max, { shadow = true, colour = false, moving = false } = {}) {
  const mesh = new THREE.InstancedMesh(geometry, builtMaterial(), max); mesh.castShadow = shadow; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.count = 0; mesh.visible = false; root.add(mesh); mesh.userData.moving = moving;
  const WHITE = new THREE.Color(1, 1, 1); if (colour) for (let i = 0; i < max; i++) mesh.setColorAt(i, WHITE);
  let n = 0, was = '', now = '';
  return { mesh, begin() { n = 0; now = ''; }, add(key, matrix, tint) { if (n >= max) return; now += key + ','; mesh.setMatrixAt(n, matrix); if (tint && colour) mesh.setColorAt(n, tint); n++; },
    end() { mesh.count = n; mesh.visible = n > 0; if (n && (moving || now !== was)) for (const a of colour ? [mesh.instanceMatrix, mesh.instanceColor] : [mesh.instanceMatrix]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } was = now; } };
}
/** Plain-sRGB tint for the material's `dye` parts. */
export const dye = hex => new THREE.Color(hex).convertLinearToSRGB();

/** A rope through points, as a tube that the material keeps at least a pixel thick. */
function ropeMesh(points, r, tint, sides = 5) {
  const n = points.length, pos = [], nor = [], tints = [], wear = [], uv = [], idx = [], s = 1 / LAYERS.rope, side = new THREE.Vector3(), up = new THREE.Vector3(), d = new THREE.Vector3(); let run = 0;
  points.forEach((p, i) => {
    d.subVectors(points[Math.min(n - 1, i + 1)], points[Math.max(0, i - 1)]).normalize(); side.crossVectors(d, UP).normalize(); up.crossVectors(side, d); if (i) run += p.distanceTo(points[i - 1]);
    for (let k = 0; k <= sides; k++) { const a = k / sides * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), x = side.x * c + up.x * q, y = side.y * c + up.y * q, z = side.z * c + up.z * q; pos.push(p.x + x * r, p.y + y * r, p.z + z * r); nor.push(x * 127, y * 127, z * 127, 0); tints.push(tint >> 16, (tint >> 8) & 255, tint & 255, layerIndex.rope); wear.push(255, 0, 0, Math.round(r * 2550)); uv.push(k / sides, run * s); } // (the last number tells the material how thick it really is)
    if (i) for (let k = 0; k < sides; k++) { const a = (i - 1) * (sides + 1) + k, b = a + sides + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(nor), 4, true));
  g.setAttribute('tint', new THREE.BufferAttribute(new Uint8Array(tints), 4, true)); g.setAttribute('wear', new THREE.BufferAttribute(new Uint8Array(wear), 4, true)); g.setAttribute('uvm', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}
let thin = null;

export function buildTowers(root, line) {
  const { spec } = line, style = spec.tower || 'poma', G = spec.gauge, n = line.towers.length, Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), M = THREE.Matrix4;
  const list = line.towers.map((t, i) => {
    const c = line.centre(t.u), g = line.ground(t.u), behind = (t.y - line.cableY(t.u - TRAIN)) / TRAIN, ahead = (line.cableY(t.u + TRAIN) - t.y) / TRAIN, hold = ahead - behind > 0.012, top = t.y + mastTop(hold), h = top - g;
    Q.setFromAxisAngle(UP, Math.atan2(c.fx, c.fz));
    const at = (y, sy = 1, out = 0) => new M().compose(P.set(c.x + c.fx * out, y, c.z + c.fz * out), Q, S.set(1, sy, 1)), here = at(t.y);
    const tilt = k => here.clone().multiply(new M().set(1, 0, 0, 0, 0, 1, k, 0, 0, 0, 1, 0, 0, 0, 0, 1)); // lean the wheels to the rope's slope
    const ladders = []; for (let y = top - 0.15; y > g; y -= 3) ladders.push(at(y, 1, 0.34 + 0.11 * (1 - (y - g) / h) + 0.2));
    return { c, y: t.y, g, hold, hid: false, top: here, aft: tilt(behind), fore: tilt(ahead), mean: tilt((behind + ahead) / 2), tube: at(g - 0.5 + (h + 0.5) / 2, h + 0.5), foot: at(g - 0.1), splice: h > 9 ? at(g + h * 0.45) : null, ladders,
      lamps: spec.lamps && i >= n - spec.lamps ? at(t.y + frameTop(style, hold)) : null, paint: dye((spec.odd && spec.odd[i - n]) ?? spec.tube ?? 0xc6cbce), pad: dye((spec.pads && spec.pads[i]) ?? spec.pad ?? 0x17181a) };
  });
  const kinds = [false, true].map(hold => { if (!list.some(t => t.hold === hold)) return null; const k = `${style} ${G} ${hold}`, o = { style, hold, hoop: style === 'truss' || hold };
    return { near: [[shape('head ' + k, () => head(G, o)), 'top'], [shape('aft ' + k, () => sheaves(G, { ...o, end: -1 })), 'aft'], [shape('fore ' + k, () => sheaves(G, { ...o, end: 1 })), 'fore']].map(([g, m]) => [pool(root, g, Math.min(n, 12)), m]), mid: pool(root, shape('mid ' + k, () => midHead(G, o)), n), far: pool(root, shape('far ' + k, () => farHead(G, o)), n, { shadow: false }) }; });
  const mastN = pool(root, shape('mast0', () => mast(0)), 12, { colour: true }), mastM = pool(root, shape('mast1', () => mast(1)), n, { colour: true }), mastF = pool(root, shape('mast2', () => mast(2)), n, { colour: true, shadow: false });
  const footN = pool(root, shape('foot0', () => foot(0)), 12, { colour: true }), footM = pool(root, shape('foot1', () => foot(1)), n, { colour: true, shadow: false });
  const steps = pool(root, shape('ladder', ladder), 72), splices = pool(root, shape('collar', collar), 12, { colour: true }), lights = spec.lamps ? pool(root, shape('lamps', lamps), n) : null;
  const all = [...kinds.flatMap(k => k ? [...k.near.map(q => q[0]), k.mid, k.far] : []), mastN, mastM, mastF, footN, footM, steps, splices, ...(lights ? [lights] : [])];

  // number plates on both sides of the lifting frame, yellow notices on the masts by the stations
  const plates = list.flatMap((t, i) => [0, Math.PI].map(turn => board(number(i + 1), 0.34, 0.4).translate(0, plateAt(style, t.hold), 0.012).rotateY(turn).rotateY(Math.atan2(t.c.fx, t.c.fz)).translate(t.c.x, t.y, t.c.z)));
  for (const i of [1, n - 1, n - 2]) if (list[i]) { const t = list[i]; ['KEEP TIPS UP|NO SWINGING', 'PREPARE TO|UNLOAD'].slice(i > 1 ? 0 : 0, i > 1 ? 2 : 1).forEach((w, j) => plates.push(board(notice(w), 0.56, 0.7).translate(0, mastTop(t.hold) - 0.75 - j * 0.76, 0.375).rotateY(Math.PI + Math.atan2(t.c.fx, t.c.fz)).translate(t.c.x, t.y, t.c.z))); }
  const signs = new THREE.Mesh(mergeGeometries(plates), signMaterial()); signs.receiveShadow = true; root.add(signs);

  // the haul rope, all the way round, with points exactly where it meets and leaves the wheels
  const half = Math.PI * G, stops = []; thin ||= builtMaterial(true);
  for (let d = 0; d < line.total; d += d % 1 === 0 && (line.place(d).u < 6 || line.place(d).u > line.length - 6) ? 0.5 : 3) stops.push(d);
  const exact = line.towers.flatMap(t => [-TRAIN, 0, TRAIN].flatMap(o => [t.u + o, 2 * line.length + half - (t.u + o)])), spot = d => { const p = line.place(d); return new THREE.Vector3(p.x, p.y, p.z); };
  const points = [...stops.filter(d => exact.every(e => Math.abs(d - e) > 0.4)), ...exact].sort((a, b) => a - b).map(spot); points.push(points[0]);
  const ropes = [], lay = (pts, r, tint, sides, far) => { const mesh = new THREE.Mesh(ropeMesh(pts, r, tint, sides), thin); root.add(mesh); mesh.geometry.computeBoundingSphere(); ropes.push({ mesh, far, ball: mesh.geometry.boundingSphere, marks: Array.from({ length: 9 }, (_, i) => pts[Math.round(i / 8 * (pts.length - 1))]), hid: false }); };
  for (let i = 0; i < points.length - 1; i += 110) lay(points.slice(i, i + 111), 0.025, 0x4c4f50, 6, ROPE);
  // two signal cables from frame to frame, with a little sag
  for (const s of [-1, 1]) { const pts = []; list.forEach((t, i) => { const q = [t.c.x - t.c.fz * 0.36 * G * s, t.y + frameTop(style, t.hold), t.c.z + t.c.fx * 0.36 * G * s], b = list[i + 1]; pts.push(new THREE.Vector3(...q)); if (!b) return; const e = [b.c.x - b.c.fz * 0.36 * G * s, b.y + frameTop(style, b.hold), b.c.z + b.c.fx * 0.36 * G * s], L = Math.hypot(e[0] - q[0], e[2] - q[2]); for (const f of [0.17, 0.33, 0.5, 0.67, 0.83]) pts.push(new THREE.Vector3(q[0] + (e[0] - q[0]) * f, q[1] + (e[1] - q[1]) * f - 0.014 * L * 4 * f * (1 - f), q[2] + (e[2] - q[2]) * f)); }); if (!spec.plain) for (let i = 0; i < pts.length - 1; i += 24) lay(pts.slice(i, i + 25), 0.009, 0x2c2e30, 4, CABLE); }

  return {
    list,
    update(eye, seen, frame, world, hidden) {
      for (const p of all) p.begin();
      list.forEach((t, i) => {
        const d = seen(eye, t.c.x, t.y - 6, t.c.z, 9, FAR);
        if (d < 0) return;
        if ((frame + i) % 12 === 0) t.hid = d > 120 && hidden(world, eye, t.c.x, t.y, t.c.z);
        if (t.hid && d > 120) return;
        const k = kinds[+t.hold];
        if (d < NEAR) { for (const [p, m] of k.near) p.add(i, t[m]); mastN.add(i, t.tube, t.paint); footN.add(i, t.foot, t.pad); for (const m of t.ladders) steps.add(i, m); if (t.splice) splices.add(i, t.splice, t.paint); }
        else if (d < MID) { k.mid.add(i, t.mean); mastM.add(i, t.tube, t.paint); footM.add(i, t.foot, t.pad); }
        else { k.far.add(i, t.mean); mastF.add(i, t.tube, t.paint); if (d < 600) footM.add(i, t.foot, t.pad); }
        if (t.lamps && d < 500) lights.add(i, t.lamps);
      });
      for (const p of all) p.end();
      ropes.forEach((r, i) => { const d = r.ball.center.distanceTo(eye) - r.ball.radius; if ((frame + i) % 12 === 0) { const high = P.set(eye.x, eye.y + 6, eye.z); r.hid = d > 120 && r.marks.every(q => hidden(world, high, q.x, q.y, q.z)); } r.mesh.visible = d < r.far && !(r.hid && d > 120); }); // (a little raised, so a rope is there before you top the ridge)
    },
  };
}
