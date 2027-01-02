// (The older lifts bring their own heads, posts and lamps from oldTower.js.)
// Where the towers, haul rope and signal cables of one lift stand, and which version of each tower to draw: every bolt close by,
// a light one to 230 m, a few boxes beyond that.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { builtMaterial } from '../kit/material.js';
import { built, look } from '../kit/build.js';
import { LAYERS, layerIndex } from '../kit/surfaces.js';
import { board, number, notice, signMaterial } from '../kit/signs.js';
import { TRAIN, head, sheaves, midHead, farHead, mast, ladder, collar, foot, lamps, LAMPS, mastTop, frameTop, plateAt } from './tower.js';
import { older, squareMast, block, poleLamps, LAMPS as POLE_LAMPS, rungs } from './oldTower.js';

const NEAR = 65, MID = 230, FAR = 1600, ROPE = 1300, CABLE = 420, UP = new THREE.Vector3(0, 1, 0), SIDE = new THREE.Vector3(1, 0, 0);
const shapes = new Map();
/** What a tower is made of: this for the express lifts. */
const express = style => ({ train: TRAIN, head, sheaves, mid: midHead, far: farHead, mastTop, frameTop: hold => frameTop(style, hold), plate: hold => [plateAt(style, hold), 0.012] });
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
  const { spec } = line, style = spec.tower || 'poma', old = older(style), K = old || express(style), reach = K.train, slim = spec.slim ?? 1, square = spec.mast === 'square', lit = i => Array.isArray(spec.lamps) ? spec.lamps.includes(i) : spec.lamps && i >= n - spec.lamps, G = spec.gauge, n = line.towers.length, Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), M = THREE.Matrix4;
  const list = line.towers.map((t, i) => {
    const c = line.centre(t.u), turn = Math.atan(t.lean || 0), rel = s => turn ? Math.tan(Math.atan(s) - turn) : s, behind = rel((t.y - line.cableY(t.u - reach)) / reach), ahead = rel((line.cableY(t.u + reach) - t.y) / reach), hold = ahead - behind > 0.012, up = K.mastTop(hold), sink = (() => { let d = t.y - line.ground(t.u); for (let i = 0; i < 12 && turn; i++) d += (t.y - d * Math.cos(turn) - line.ground(t.u + d * Math.sin(turn))) * 0.8; return d; })(), h = up + sink, top = t.y + up, g = top - h;
    Q.setFromAxisAngle(UP, Math.atan2(c.fx, c.fz)); if (turn) Q.multiply(new THREE.Quaternion().setFromAxisAngle(SIDE, -turn)); // (on the brow the whole tower leans with the rope)
    const at = (y, sy = 1, out = 0, wide = 1) => { const d = y - t.y; return new M().compose(P.set(0, d, out).applyQuaternion(Q).add(S.set(c.x, t.y, c.z)), Q, S.set(wide, sy, wide)); }, here = at(t.y);
    const tilt = k => here.clone().multiply(new M().set(1, 0, 0, 0, 0, 1, k, 0, 0, 0, 1, 0, 0, 0, 0, 1)); // lean the wheels to the rope's slope
    const ladders = []; for (let y = top - 0.15; y > g; y -= 3) ladders.push(at(y, 1, style === 'yan' || spec.site === 'blue' ? 0.1 * slim * (1 - (y - g) / h) : square ? 0.5 : (0.34 + 0.11 * (1 - (y - g) / h)) * slim + 0.2));
    return { c, y: t.y, g, hold, hid: false, top: here, aft: tilt(behind), fore: tilt(ahead), mean: tilt((behind + ahead) / 2), tube: at(g - 0.5 + (h + 0.5) / 2, h + 0.5, 0, slim), foot: at(g - 0.1, 1, 0, slim), splice: h > 9 && (!old || style === 'skytrac') ? at(g + h * 0.45) : null, ladders,
      lamps: lit(i) ? at(t.y + K.frameTop(hold)) : null, paint: dye((spec.odd && spec.odd[i - n]) ?? spec.tube ?? 0xc6cbce), pad: dye((spec.pads && spec.pads[i]) ?? spec.pad ?? 0x17181a) };
  });
  if (!spec.retired) line.bulbs = list.flatMap(t => t.lamps ? (old ? POLE_LAMPS : LAMPS).map(([x, y, z, a, d]) => { const way = new THREE.Vector3(-Math.sin(a) * Math.cos(d), -Math.sin(d), -Math.cos(a) * Math.cos(d)), p = new THREE.Vector3(x, y, z).addScaledVector(way, 0.12).applyMatrix4(t.lamps); return [...p.toArray(), ...way.applyQuaternion(Q.setFromRotationMatrix(t.lamps)).toArray()]; }) : []); // (for the glare at night: where each bulb is, and which way it looks)
  const kinds = [false, true].map(hold => { if (!list.some(t => t.hold === hold)) return null; const k = `${style} ${G} ${hold} ${!!spec.oval}`, o = { style, hold, hoop: style === 'truss' || hold, oval: spec.oval };
    return { near: [[shape('head ' + k, () => K.head(G, o)), 'top'], [shape('aft ' + k, () => K.sheaves(G, { ...o, end: -1 })), 'aft'], [shape('fore ' + k, () => K.sheaves(G, { ...o, end: 1 })), 'fore']].map(([g, m]) => [pool(root, g, Math.min(n, 12)), m]), mid: pool(root, shape('mid ' + k, () => K.mid(G, o)), n), far: pool(root, shape('far ' + k, () => K.far(G, o)), n, { shadow: false }) }; });
  const post = lod => square ? shape('square post', squareMast) : shape('mast' + lod, () => mast(lod)), base = lod => square ? shape('block', block) : shape('foot' + lod, () => foot(lod));
  const mastN = pool(root, post(0), 12, { colour: true }), mastM = pool(root, post(1), n, { colour: true }), mastF = pool(root, post(2), n, { colour: true, shadow: false });
  const footN = pool(root, base(0), 12, { colour: true }), footM = pool(root, base(1), n, { colour: true, shadow: false });
  const steps = pool(root, style === 'yan' || spec.site === 'blue' ? shape('rungs ' + slim, () => rungs(0.34 * slim)) : shape('ladder', ladder), 72), splices = pool(root, shape('collar', collar), 12, { colour: true }), lights = spec.lamps ? pool(root, old ? shape('pole lamps' + !!spec.retired, () => poleLamps(!!spec.retired)) : shape('lamps', lamps), n) : null;
  const all = [...kinds.flatMap(k => k ? [...k.near.map(q => q[0]), k.mid, k.far] : []), mastN, mastM, mastF, footN, footM, steps, splices, ...(lights ? [lights] : [])];

  // number plates on both sides of the lifting frame, yellow notices on the masts by the stations
  const plates = list.flatMap((t, i) => [0, Math.PI].map(turn => board(number(i + 1), old ? 0.26 : 0.34, old ? 0.3 : 0.4).translate(0, K.plate(t.hold)[0], K.plate(t.hold)[1]).rotateY(turn).applyMatrix4(t.top)));
  for (const i of spec.retired ? [] : [1, n - 1, n - 2]) if (list[i]) { const t = list[i]; ['KEEP TIPS UP|NO SWINGING', 'PREPARE TO|UNLOAD'].slice(i > 1 ? 0 : 0, i > 1 ? 2 : 1).forEach((w, j) => plates.push(board(notice(w), 0.56, 0.7).translate(0, K.mastTop(t.hold) - (old ? 1.15 : 0.75) - j * 0.76, square ? 0.31 : 0.345 * slim + 0.03).rotateY(Math.PI).applyMatrix4(t.top))); }
  const signs = new THREE.Mesh(mergeGeometries(plates), signMaterial()); signs.receiveShadow = true; root.add(signs);

  // the haul rope, all the way round, with points exactly where it meets and leaves the wheels
  const half = Math.PI * G, stops = []; thin ||= builtMaterial(true);
  for (let d = 0; d < line.total; d += d % 1 === 0 && (line.place(d).u < 6 || line.place(d).u > line.length - 6) ? 0.5 : 3) stops.push(d);
  const exact = line.towers.flatMap(t => [-reach, 0, reach].flatMap(o => [t.u + o, 2 * line.length + half - (t.u + o)])), spot = d => { const p = line.place(d); return new THREE.Vector3(p.x, p.y, p.z); };
  const points = [...stops.filter(d => exact.every(e => Math.abs(d - e) > 0.4)), ...exact].sort((a, b) => a - b).map(spot); points.push(points[0]);
  const ropes = [], lay = (pts, r, tint, sides, far) => { const mesh = new THREE.Mesh(ropeMesh(pts, r, tint, sides), thin); root.add(mesh); mesh.geometry.computeBoundingSphere(); ropes.push({ mesh, far, ball: mesh.geometry.boundingSphere, marks: Array.from({ length: 9 }, (_, i) => pts[Math.round(i / 8 * (pts.length - 1))]), hid: false }); };
  for (let i = 0; i < points.length - 1; i += 110) lay(points.slice(i, i + 111), 0.025, 0x4c4f50, 6, ROPE);
  // two signal cables from frame to frame, with a little sag (the older lifts have one, in the middle)
  for (const s of spec.wires === 1 ? [0] : [-1, 1]) { const pts = []; list.forEach((t, i) => { const q = [t.c.x - t.c.fz * 0.36 * G * s, t.y + K.frameTop(t.hold), t.c.z + t.c.fx * 0.36 * G * s], b = list[i + 1]; pts.push(new THREE.Vector3(...q)); if (!b) return; const e = [b.c.x - b.c.fz * 0.36 * G * s, b.y + K.frameTop(b.hold), b.c.z + b.c.fx * 0.36 * G * s], L = Math.hypot(e[0] - q[0], e[2] - q[2]); for (const f of [0.17, 0.33, 0.5, 0.67, 0.83]) pts.push(new THREE.Vector3(q[0] + (e[0] - q[0]) * f, q[1] + (e[1] - q[1]) * f - 0.014 * L * 4 * f * (1 - f), q[2] + (e[2] - q[2]) * f)); }); if (!spec.plain) for (let i = 0; i < pts.length - 1; i += 24) lay(pts.slice(i, i + 25), 0.009, 0x2c2e30, 4, CABLE); }

  const stays = list.some((_, i) => line.towers[i].brow) ? built(k => list.forEach((t, i) => { const T = line.towers[i]; if (!T.brow) return; // struts from the leaning posts down to the rock behind them
    const o = list[0].c, loc = (x, y, z) => { const p = new THREE.Vector3(x, y, z).applyMatrix4(t.top); return [p.x - o.x, p.y, p.z - o.z]; }, a = Math.atan(T.lean), B = look('paint', 0x1b1d21, { snow: 0.3 });
    for (const [s, from, far] of [[-1, -3.4, 3.6], [1, -5.2, 2.6]]) { const u = T.u + Math.sin(a) * -from + far, c = line.centre(u); k.rod(B, loc(s * 0.2, from, 0.2), [c.x - o.x - c.fz * s * 0.9, line.ground(u) - 0.3, c.z - o.z + c.fx * s * 0.9], 0.1, 10); }
    k.with(new M().makeTranslation(-o.x, 0, -o.z).multiply(t.top), () => { k.box(B, 0.5, 1.5, 0.22, 0, -4.4, -0.38, 0.01); k.box(B, 0.42, 1.1, 0.2, 0.04, -6.4, -0.38, 0.01); }); })).mesh() : null;
  if (stays) { stays.position.set(list[0].c.x, 0, list[0].c.z); root.add(stays); }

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
