// Builds one mesh out of many parts. Parts are placed in metres; each gets its surface ("look") and texture coordinates in
// metres, so ribs, boards and zinc crystals are the right size on everything.
import * as THREE from 'three';
import { LAYERS, layerIndex } from './surfaces.js';
import { builtMaterial } from './material.js';

/** A surface: which layer, its tint, `snow` = how readily snow lies on it, `dark` = how much daylight it loses, `dye` = takes the instance colour,
 * `grow` = the part is stretched in height by its instance. */
export const look = (layer, tint = 0xffffff, { snow = 0, light = 1, dye = false, grow = false } = {}) => ({ layer, tint, snow, light, dye, grow });
const V = (a) => new THREE.Vector3(...a), UP = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3(), nor = new THREE.Vector3();

export class Build {
  constructor() { this.p = []; this.n = []; this.t = []; this.w = []; this.u = []; this.i = []; this.m = new THREE.Matrix4(); this.stack = []; }
  /** Place everything made inside `fn` with a matrix (mirrors are fine). */
  with(m, fn) { this.stack.push(this.m); this.m = this.m.clone().multiply(m); fn(this); this.m = this.stack.pop(); return this; }
  at(x, y, z, fn, ry = 0, rx = 0, rz = 0) { return this.with(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z), fn); }
  /** Once as is and once mirrored left to right. fn gets the side (-1, 1). */
  both(fn) { this.with(new THREE.Matrix4().makeScale(-1, 1, 1), () => fn(-1)); fn(1); return this; }
  /** Any three.js shape. `size` = metres its own texture coordinates span; without it they come from the position. */
  add(lk, g, size) {
    const P = g.attributes.position, Nn = g.attributes.normal, T = g.attributes.uv, base = this.p.length / 3, flip = this.m.determinant() < 0, nm = new THREE.Matrix3().getNormalMatrix(this.m);
    const s = 1 / LAYERS[lk.layer], id = layerIndex[lk.layer], r = lk.tint >> 16, gr = (lk.tint >> 8) & 255, b = lk.tint & 255, light = Math.round(lk.light * 255), snow = Math.round(lk.snow * 255), dye = lk.dye ? 255 : 0, grow = lk.grow ? 255 : 0;
    for (let i = 0; i < P.count; i++) {
      tmp.fromBufferAttribute(P, i); nor.fromBufferAttribute(Nn, i); let u, v;
      if (size) { u = T.getX(i) * size[0]; v = T.getY(i) * size[1]; }
      else { const ax = Math.abs(nor.x), ay = Math.abs(nor.y), az = Math.abs(nor.z); if (ay > ax && ay > az) { u = tmp.x; v = tmp.z; } else if (ax > az) { u = tmp.z; v = tmp.y; } else { u = tmp.x; v = tmp.y; } }
      tmp.applyMatrix4(this.m); nor.applyMatrix3(nm).normalize();
      this.p.push(tmp.x, tmp.y, tmp.z); this.n.push(nor.x * 127, nor.y * 127, nor.z * 127, 0); this.t.push(r, gr, b, id); this.w.push(light, snow, dye, grow); this.u.push(u * s, v * s);
    }
    const I = g.index, c = I ? I.count : P.count, get = I ? k => I.getX(k) : k => k;
    for (let k = 0; k < c; k += 3) { const a = base + get(k), d = base + get(k + 1), e = base + get(k + 2); if (flip) this.i.push(a, e, d); else this.i.push(a, d, e); }
    g.dispose(); return this;
  }
  box(lk, w, h, d, x = 0, y = 0, z = 0, bevel = 0) { return this.add(lk, (bevel ? chamfered(w, h, d, Math.min(bevel, w / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(w, h, d)).translate(x, y, z)); }
  /** A round bar from a to b; r2 tapers it. */
  rod(lk, a, b, r, n = 8, r2 = r, open = false) {
    const A = V(a), d = V(b).sub(A), len = d.length(), g = new THREE.CylinderGeometry(r2, r, len, n, 1, open);
    return this.add(lk, g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())).translate(...A.addScaledVector(d, len / 2).toArray()), [Math.PI * 2 * r, len]);
  }
  /** A rectangular bar from a to b, `w` across and `h` in the direction closest to `up`. */
  bar(lk, a, b, w, h, up = [0, 1, 0], bevel = 0) {
    const A = V(a), d = V(b).sub(A), len = d.length(), z = d.normalize(), x = V(up).cross(z).normalize(), y = z.clone().cross(x), g = bevel ? chamfered(w, h, len, bevel) : new THREE.BoxGeometry(w, h, len), m = new THREE.Matrix4().makeBasis(x, y, z).setPosition(A.addScaledVector(z, len / 2));
    return this.with(m, () => this.add(lk, g));
  }
  /** A bent pipe through the points, with corners rounded by `round` metres. */
  pipe(lk, pts, r, { sides = 8, round = 0.12, steps = 5, closed = false } = {}) {
    const path = bent(pts.map(V), round, steps, closed), len = path.reduce((s, q, i) => i ? s + q.distanceTo(path[i - 1]) : 0, 0), c = new THREE.Curve();
    c.getPoint = (t, o = new THREE.Vector3()) => { const f = t * (path.length - 1), k = Math.min(path.length - 2, Math.floor(f)); return o.lerpVectors(path[k], path[k + 1], f - k); }; c.getPointAt = c.getPoint;
    c.getTangentAt = (t, o = new THREE.Vector3()) => { const k = Math.round(t * (path.length - 1)), a = path[Math.max(0, k - 1)], b = path[Math.min(path.length - 1, k + 1)]; return o.subVectors(b, a).normalize(); }; c.getTangent = c.getTangentAt;
    this.add(lk, new THREE.TubeGeometry(c, path.length - 1, r, sides), [len, Math.PI * 2 * r]);
    for (const [e, f] of [[0, 1], [path.length - 1, path.length - 2]]) { // caps
      if (closed) break; const g = new THREE.CircleGeometry(r, sides), d = path[e].clone().sub(path[f]).normalize();
      this.add(lk, g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d)).translate(...path[e].toArray()));
    }
    return this;
  }
  /** A cylinder lying across the line (axle along x). */
  drum(lk, r, wide, x, y, z, n = 14) { return this.add(lk, new THREE.CylinderGeometry(r, r, wide, n).rotateZ(Math.PI / 2).translate(x, y, z)); }
  /** A turned shape about the x axis: profile = [[x, radius], ...]. */
  turned(lk, profile, x, y, z, n = 18) { return this.add(lk, new THREE.LatheGeometry(profile.map(([a, r]) => new THREE.Vector2(r, a)), n).rotateZ(-Math.PI / 2).translate(x, y, z)); }
  upright(lk, profile, x, y, z, n = 24) { return this.add(lk, new THREE.LatheGeometry(profile.map(([r, a]) => new THREE.Vector2(r, a)), n).translate(x, y, z), [n * 0.1, profile.reduce((s, q, i) => i ? s + Math.hypot(q[0] - profile[i - 1][0], q[1] - profile[i - 1][1]) : 0, 0)]); }
  /** A plate cut to an outline in the y-z plane (x = its thickness) or, with plane 'xy', standing across the line; 'xz' lies flat. */
  plate(lk, outline, thick, x = 0, y = 0, z = 0, plane = 'zy', holes = []) {
    const s = new THREE.Shape(outline.map(q => new THREE.Vector2(...q))); for (const [cx, cy, r] of holes) s.holes.push(new THREE.Path().absarc(cx, cy, r, 0, Math.PI * 2, true));
    const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -thick / 2);
    if (plane === 'zy') g.applyMatrix4(new THREE.Matrix4().set(0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1)); if (plane === 'xz') g.rotateX(Math.PI / 2);
    return this.add(lk, g.translate(x, y, z));
  }
  ring(lk, R, r, x, y, z, { sides = 8, n = 48, arc = Math.PI * 2, axis = 'y', from = 0 } = {}) {
    const g = new THREE.TorusGeometry(R, r, sides, n, arc).rotateZ(from); if (axis === 'y') g.rotateX(Math.PI / 2); if (axis === 'x') g.rotateY(Math.PI / 2);
    return this.add(lk, g.translate(x, y, z), [R * arc, Math.PI * 2 * r]);
  }
  /** A skin through cross-sections: rows[i][k] = [x, y, z]. two = seen from both sides. `sharp` keeps facets. */
  skin(lk, rows, { two = false, sharp = false, inside = null, swap = false, closed = false } = {}) {
    const n = rows[0].length, pos = [], uv = [], idx = []; let run = 0;
    rows.forEach((row, i) => { if (i) run += Math.max(...row.map((q, k) => Math.hypot(q[0] - rows[i - 1][k][0], q[1] - rows[i - 1][k][1], q[2] - rows[i - 1][k][2]))); let a = 0; row.forEach((q, k) => { if (k) a += Math.hypot(q[0] - row[k - 1][0], q[1] - row[k - 1][1], q[2] - row[k - 1][2]); pos.push(...q); uv.push(swap ? a : run, swap ? run : a); }); });
    for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k + 1 < n; k++) { const a = i * n + k, b = a + n; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const make = turn => { let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(turn ? idx.map((_, j) => idx[j % 3 === 1 ? j + 1 : j % 3 === 2 ? j - 1 : j]) : idx); if (sharp) g = g.toNonIndexed(); g.computeVertexNormals(); if (closed) { const N = g.attributes.normal; for (let i = 0; i < rows.length; i++) { const a = i * n, b = a + n - 1, v = [0, 1, 2].map(c => N.array[a * 3 + c] + N.array[b * 3 + c]), l = Math.hypot(...v) || 1; N.setXYZ(a, v[0] / l, v[1] / l, v[2] / l); N.setXYZ(b, v[0] / l, v[1] / l, v[2] / l); } } return g; };
    this.add(lk, make(false), [1, 1]); if (two || inside) this.add(inside || lk, make(true), [1, 1]); return this;
  }
  /** A soft body round a smooth path: at each point [x, y, z, across, deep] the half widths of an oval (deep defaults to across). Sleeves, legs, torsos. */
  flesh(lk, pts, { sides = 10, per = 3, side = [1, 0, 0], folds = 0 } = {}) {
    const c = new THREE.CatmullRomCurve3(pts.map(q => V(q)), false, 'centripetal'), n = (pts.length - 1) * per, rows = [], X = V(side), t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
    for (let i = 0; i <= n; i++) {
      const f = i / per, j = Math.min(pts.length - 2, Math.floor(f)), g = f - j, e = g * g * (3 - 2 * g), P = pts[j], Q = pts[j + 1], w = P[3] + (Q[3] - P[3]) * e, d = (P[4] ?? P[3]) + ((Q[4] ?? Q[3]) - (P[4] ?? P[3])) * e, o = c.getPoint(i / n); c.getTangent(i / n, t); b.crossVectors(t, X).normalize(); a.crossVectors(b, t);
      const row = (s, q) => Array.from({ length: sides + 1 }, (_, k) => { const h = k / sides * Math.PI * 2, m = s * (1 + folds * Math.sin(i * 2.1 + h * 3) * Math.sin(h * 2 + i)); return [q.x + (a.x * Math.cos(h) * w + b.x * Math.sin(h) * d) * m, q.y + (a.y * Math.cos(h) * w + b.y * Math.sin(h) * d) * m, q.z + (a.z * Math.cos(h) * w + b.z * Math.sin(h) * d) * m]; });
      const cap = s => { const r = Math.min(w, d), q = o.clone().addScaledVector(t, s * r); return sides > 7 ? (s < 0 ? [row(0.01, q), row(0.72, o.clone().addScaledVector(t, s * r * 0.7))] : [row(0.72, o.clone().addScaledVector(t, s * r * 0.7)), row(0.01, q)]) : [row(0.01, o.clone().addScaledVector(t, s * r * 0.6))]; };
      if (!i) rows.push(...cap(-1)); rows.push(row(1, o)); if (i === n) rows.push(...cap(1));
    }
    return this.skin(lk, rows, { closed: true });
  }
  /** Add everything of another build, moved by the current matrix. */
  join(b) {
    const base = this.p.length / 3, flip = this.m.determinant() < 0, nm = new THREE.Matrix3().getNormalMatrix(this.m);
    for (let i = 0; i < b.p.length; i += 3) { tmp.set(b.p[i], b.p[i + 1], b.p[i + 2]).applyMatrix4(this.m); this.p.push(tmp.x, tmp.y, tmp.z); const j = i / 3 * 4; nor.set(b.n[j], b.n[j + 1], b.n[j + 2]).applyMatrix3(nm).normalize(); this.n.push(nor.x * 127, nor.y * 127, nor.z * 127, 0); }
    for (const k of ['t', 'w', 'u']) for (let i = 0; i < b[k].length; i++) this[k].push(b[k][i]);
    for (let i = 0; i < b.i.length; i += 3) this.i.push(base + b.i[i], base + b.i[i + (flip ? 2 : 1)], base + b.i[i + (flip ? 1 : 2)]); return this;
  }
  bolt(lk, x, y, z, r = 0.018, h = 0.02, axis = 'x') { const g = new THREE.CylinderGeometry(r, r, h, 6); if (axis === 'x') g.rotateZ(Math.PI / 2); if (axis === 'z') g.rotateX(Math.PI / 2); return this.add(lk, g.translate(x, y, z)); }
  get triangles() { return this.i.length / 3; }
  geometry() {
    const g = new THREE.BufferGeometry(), count = this.p.length / 3;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.n), 4, true));
    g.setAttribute('tint', new THREE.BufferAttribute(new Uint8Array(this.t), 4, true)); g.setAttribute('wear', new THREE.BufferAttribute(new Uint8Array(this.w), 4, true)); g.setAttribute('uvm', new THREE.Float32BufferAttribute(this.u, 2));
    g.setIndex(new THREE.BufferAttribute(count > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1));
    return g;
  }
  mesh(shadow = true) { const m = new THREE.Mesh(this.geometry(), builtMaterial()); m.castShadow = shadow; m.receiveShadow = true; return m; }
}
export const built = fn => { const b = new Build(); fn(b); return b; };

/** A box with its edges cut, so they catch the light. */
function chamfered(w, h, d, c) {
  const x = w / 2, y = h / 2, z = d / 2, pos = [], nr = [];
  const quad = (a, b, e, f, n) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], cr = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], ok = cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] > 0; for (const q of f ? (ok ? [a, b, e, a, e, f] : [a, e, b, a, f, e]) : (ok ? [a, b, e] : [a, e, b])) { pos.push(...q); nr.push(...n); } };
  const H = [x, y, z], S = [-1, 1], r2 = Math.SQRT1_2, r3 = 1 / Math.sqrt(3);
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, e = (a + 2) % 3; for (const s of S) {
    const P = (i, j, full) => { const q = []; q[a] = s * H[a]; q[b] = i * (H[b] - c); q[e] = j * (H[e] - c); return q; }, n = [0, 0, 0]; n[a] = s; quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), n);
    for (const t of S) { const Q = (k, g) => { const q = []; q[a] = s * (g ? H[a] : H[a] - c); q[b] = t * (g ? H[b] - c : H[b]); q[e] = k * (H[e] - c); return q; }, m = [0, 0, 0]; m[a] = s * r2; m[b] = t * r2; quad(Q(-1, 1), Q(1, 1), Q(1, 0), Q(-1, 0), m); }
  } }
  for (const i of S) for (const j of S) for (const k of S) quad([i * x, j * (y - c), k * (z - c)], [i * (x - c), j * y, k * (z - c)], [i * (x - c), j * (y - c), k * z], null, [i * r3, j * r3, k * r3]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3)); return g;
}
/** The points of a path with every corner rounded. */
function bent(p, round, steps, closed) {
  const out = []; if (!closed) out.push(p[0]);
  const last = closed ? p.length : p.length - 1;
  for (let i = closed ? 0 : 1; i < last; i++) {
    const a = p[(i - 1 + p.length) % p.length], b = p[i], c = p[(i + 1) % p.length], ab = a.clone().sub(b), cb = c.clone().sub(b), r = Math.min(round, ab.length() * 0.49, cb.length() * 0.49), s = b.clone().add(ab.setLength(r)), e = b.clone().add(cb.setLength(r));
    for (let k = 0; k <= steps; k++) { const t = k / steps; out.push(s.clone().multiplyScalar((1 - t) ** 2).addScaledVector(b, 2 * t * (1 - t)).addScaledVector(e, t * t)); }
  }
  out.push(closed ? out[0].clone() : p.at(-1));
  return out;
}
