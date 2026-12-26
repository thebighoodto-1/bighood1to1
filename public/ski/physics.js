// Skier physics: one rigid body on two edged, flexing skis. No animations: every motion comes from forces.
// Units m, kg, s. +Y up, the slope falls toward -Z. Body axes: x right, y up, forward = -z.
// Inspired by the feel of Jibbers (Off-Balance Interactive). Independent code.
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = a => Math.hypot(a[0], a[1], a[2]);
export const norm = a => mul(a, 1 / (len(a) || 1));
export const rot = (q, v) => { const u = [q[0], q[1], q[2]], t = mul(cross(u, v), 2); return add(add(v, mul(t, q[3])), cross(u, t)); };
const inv = q => [-q[0], -q[1], -q[2], q[3]];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---- terrain: 22 degree park run. Rails, boxes and tubes up top, then a line of four tabletop jumps ----
const GRADE = Math.tan(22 * Math.PI / 180);
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
// d = distance down the hill. top = height above the snow, half = half width the skis can stand on
export const FEATURES = [
  { type: 'box', x: -5, d: 28, len: 22, half: 0.45, top: 0.45 },
  { type: 'rail', x: 0, d: 28, len: 26, half: 0.29, top: 0.45 },
  { type: 'tube', x: 5, d: 28, len: 22, half: 0.42, top: 0.55 },
  { type: 'rail', x: -5, d: 80, len: 30, half: 0.29, top: 0.5 },
  { type: 'tube', x: 0, d: 80, len: 24, half: 0.42, top: 0.55 },
  { type: 'box', x: 5, d: 80, len: 28, half: 0.45, top: 0.45 },
];
export const JUMPS = [ // lip position, takeoff length and height, deck to the knuckle, landing length
  { d: 150, run: 11, h: 1.6, deck: 8, land: 22 },
  { d: 225, run: 12, h: 2.0, deck: 10, land: 24 },
  { d: 305, run: 13, h: 2.5, deck: 12, land: 26 },
  { d: 390, run: 14, h: 3.0, deck: 14, land: 28 },
];
export function height(x, z) {
  const d = -z; let h = z * GRADE;
  for (const j of JUMPS) {
    const a = d - j.d; if (a < -j.run || a > j.deck + j.land) continue;
    const side = smooth((8 - Math.abs(x)) / 2.5), deck = j.h * 0.55;
    const up = a <= 0 ? j.h * ((a + j.run) / j.run) ** 2 : a < 1.2 ? j.h + (deck - j.h) * smooth(a / 1.2) : a < j.deck ? deck : deck * (1 - smooth((a - j.deck) / j.land));
    h += up * side;
  }
  for (const f of FEATURES) { // snow ride-on in front of each feature, flattening out level with its top
    const a = d - f.d; if (a > 0.3 || a < -8 || Math.abs(x - f.x) > 1.6) continue;
    h += f.top * smooth((a + 8) / 8) * smooth((1.6 - Math.abs(x - f.x)) / 0.7);
  }
  return h;
}
// what a point at height y stands on: snow, or a feature it is on top of (never snagged from the side)
export function surface(x, z, y) {
  const d = -z, snow = height(x, z);
  for (const f of FEATURES) {
    const off = x - f.x;
    if (d <= f.d || d > f.d + f.len || Math.abs(off) > f.half) continue;
    const top = z * GRADE + f.top - (f.type === 'tube' ? off * off / 0.9 : 0);
    if (top > snow && y > top - 0.3) return { h: top, f, off };
  }
  return { h: snow, f: null, off: 0 };
}
export const normal = (x, z) => norm([height(x - 0.1, z) - height(x + 0.1, z), 0.2, height(x, z - 0.1) - height(x, z + 0.1)]);

const MASS = 80, G = 9.81, LEG = 1.0, SIDECUT = 10;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const POINTS = [-0.77, -0.37, 0.08, 0.53, 0.93]; // along each ski, negative = tip. Body sits a bit ahead of the ski's middle
const FLEX = [0.55, 0.85, 1.2, 0.85, 0.55];   // tips and tails are softer than underfoot

export function createSkier() {
  const s = { p: [0, 0, 0], v: [0, 0, 0], q: [0, 0, 0, 1], L: [0, 0, 0], w: [0, 0, 0], crouch: 0, air: 0, spin: 0, flip: 0, crashed: false, grounded: true, assist: 0.8 };
  reset(s); return s;
}
export function reset(s) {
  const a = -Math.atan(GRADE) / 2; // pitched to match the slope
  s.q = [Math.sin(a), 0, 0, Math.cos(a)];
  s.p = add([0, height(0, 0), 0], mul(normal(0, 0), LEG - 0.02));
  s.v = [0, -3.6, -9]; s.twist = 0; s.twistV = 0; s.swing = 0; s.tilt = 0; s.tiltV = 0; s.tiltSwing = 0; s.tiltWound = 0; s.L = [0, 0, 0]; s.w = [0, 0, 0]; s.crouch = 0; s.air = 0; s.spin = 0; s.flip = 0; s.crashed = false; s.grounded = true;
  s.legs = [0, 0]; s.touch = [true, true]; s.bank = 0; s.dir = 1; s.absorb = 0; s.landing = 0; s.skid = 0; s.impact = 0; s.stopSide = 0; s.rail = null; s.hold = 0; s.stance = null;
}

/** input: lean -1..1 (right +), fore -1..1 (forward +), twist -1..1 (right +), crouch 0..1, brake 0..1 */
export function step(s, input, dt) {
  const i = { lean: 0, fore: 0, twist: 0, flipIn: 0, crouch: 0, tuck: 0, grab: 0, brake: 0, ...input };
  if (s.crashed) Object.assign(i, { lean: 0, fore: 0, twist: 0, flipIn: 0, crouch: 1, brake: 0 });
  // legs: fold at a moderate rate, extend fast (a quick release is a pop)
  const before = s.crouch;
  s.absorb = Math.max(0, s.absorb - 1.1 * dt); s.landing = Math.max(0, s.landing - dt);
  const want = Math.max(i.crouch, s.absorb);
  s.crouch += clamp(want - s.crouch, -(i.crouch < before && !s.landing ? 4.5 : 1.6) * dt, (s.landing ? 7 : 2.2) * dt);
  const legLen = LEG - 0.38 * s.crouch, legRate = -(s.crouch - before) * 0.38 / dt;

  // upper body: muscles swing it toward the wind-up target (+ = wound to the left of the rider's right-hand side)
  const release = !i.twist && s.wound && i.lean * s.wound < -0.3 ? -s.wound : 0;
  const acc = ((i.twist || release) * 1.9 - s.twist) * 150 - s.twistV * 17;
  s.twistV += acc * dt; s.twist += s.twistV * dt;
  // the hardest recent swing is what you carry off the snow; it fades if you wait
  s.swing *= 1 - 2.2 * dt;
  if (Math.abs(s.twist) > 1.2 && Math.abs(s.twistV) < 3) s.wound = Math.sign(s.twist); // only a swing out of a wind-up counts
  if (s.wound && s.twistV * s.wound < -2 && Math.abs(s.twistV) > Math.abs(s.swing)) s.swing = s.twistV;

  // the same wind-up vertically (+ = thrown forward), so the two can be combined into off-axis spins
  s.tiltV += (((i.flipIn || i.fore) * 1.9 - s.tilt) * 150 - s.tiltV * 17) * dt; s.tilt += s.tiltV * dt;
  s.tiltSwing *= 1 - 2.2 * dt;
  if (Math.abs(s.tilt) > 1.2 && Math.abs(s.tiltV) < 3) s.tiltWound = Math.sign(s.tilt);
  if (s.tiltWound && s.tiltV * s.tiltWound < -2 && Math.abs(s.tiltV) > Math.abs(s.tiltSwing)) s.tiltSwing = s.tiltV;

  const q = s.q, right = rot(q, [1, 0, 0]), up = rot(q, [0, 1, 0]), fwd = rot(q, [0, 0, -1]);
  const n = normal(s.p[0], s.p[2]);
  // S + A/D builds up: first a tighter turn, and only if held does it slide out into a hockey stop
  if (i.fore < -0.5 && Math.abs(i.lean) > 0.4 && !s.rail) i.brake = 1;
  if (i.brake && i.lean * s.stopSide < -0.4) { s.hold = 0; s.stopSide = 0; } // other way: start over
  s.hold = clamp((s.hold || 0) + (i.brake ? (s.grounded ? dt / 0.55 : 0) : -3 * dt), 0, 1);
  const slide = smooth((s.hold - 0.4) / 0.6), sharp = 1 + 0.45 * smooth(s.hold / 0.2); // slide: how far into the skid
  let rail = null;
  // stopping: weight stays forward, and only shifts back right as the skid bites into the final hockey stop
  const back = smooth((s.hold - 0.75) / 0.25) * smooth((10 - len(s.v)) / 4);
  s.stance = null; if (s.hold && s.grounded && !s.rail) s.stance = i.fore = 0.55 - 0.3 * back;
  const butter = s.hold ? 0 : Math.max(0, Math.abs(i.fore) - 0.3); // weight on nose or tail frees the ski to pivot
  let F = [0, -MASS * G, 0], T = [0, 0, 0], load = 0, deepest = 0, skid = 0;
  if (!s.hold) s.stopSide = 0; else if (!s.stopSide) s.stopSide = Math.sign(i.lean) || 1;
  // edge angle: how far the body is rolled relative to the snow
  const edge = Math.asin(clamp(dot(right, n) * -1, -0.95, 0.95));

  // each leg finds its own ground: in a turn the inside knee folds and the outside leg reaches
  const gap = [-1, 1].map(side => { const P = add(s.p, mul(right, side * 0.19)); return (P[1] - surface(P[0], P[2], P[1] - legLen + 0.2).h) * n[1] / Math.max(0.35, dot(up, n)); });
  const mean = (gap[0] + gap[1]) / 2;
  s.legs = s.legs.map((o, k) => { const want = s.grounded && !s.crashed ? clamp(gap[k] - mean, -0.34, 0.34) : 0; return o + clamp(want - o, -5 * dt, 5 * dt); });
  s.touch = [false, false];
  for (const side of [-1, 1]) POINTS.forEach((z, k) => {
    const r = rot(q, [side * 0.19, -legLen - s.legs[(side + 1) / 2], z]), P = add(s.p, r), under = surface(P[0], P[2], P[1]);
    let gn = under.f ? [0, Math.cos(Math.atan(GRADE)), -Math.sin(Math.atan(GRADE))] : normal(P[0], P[2]);
    if (under.f?.type === 'tube') gn = norm(add(gn, [under.off * 0.5, 0, 0])); // round: off centre slides you off
    const depth = (under.h - P[1]) * gn[1];
    if (depth <= 0) return;
    const vp = add(add(s.v, cross(s.w, r)), mul(up, -legRate)), vn = dot(vp, gn);
    const N = Math.max(0, (9000 * depth - 850 * vn) * FLEX[k] * clamp(1 - i.fore * z * 0.45, 0.5, 1.5));
    if (!N) return;
    if (under.f) rail = under.f;
    deepest = Math.max(deepest, depth); s.touch[(side + 1) / 2] = true;
    // ski direction on the snow; an edged, flexed ski bends into an arc, which is what carves
    let along = norm(sub(fwd, mul(gn, dot(fwd, gn))));
    const bend = clamp(-z * Math.sin(edge) / (SIDECUT * Math.max(0.35, Math.cos(edge))), -0.4, 0.4);
    const across0 = norm(cross(along, gn));
    along = norm(add(along, mul(across0, bend)));
    const across = norm(cross(along, gn));
    const vAlong = dot(vp, along), vAcross = dot(vp, across);
    skid += Math.abs(vAcross) * N;
    const carve = (0.6 + 3.2 * Math.min(1, Math.abs(Math.sin(edge)) * 2.2) - butter * 0.6 * Math.min(1, Math.abs(i.twist))) * (1 - 0.75 * s.landing / 0.5);
    const grip = under.f ? 0.04 : carve + (0.85 - carve) * slide;
    const lat = -clamp(vAcross * 2600 * FLEX[k], -grip * N, grip * N);
    const glide = -(0.012 + slide * 0.1) * N * clamp(vAlong * 4, -1, 1);
    const force = add(mul(gn, N), add(mul(across, lat), mul(along, glide)));
    F = add(F, force); T = add(T, cross(r, force)); load += N;
  });

  F = add(F, mul(s.v, -0.5 * 1.2 * (0.34 - 0.2 * s.crouch) * len(s.v))); // air drag, less when tucked
  // while turning, the legs reach down to keep the skis on the snow (not at a jump, where air is wanted)
  const d = -s.p[2], hop = JUMPS.some(j => d > j.d - j.run && d < j.d + 3);
  if ((i.lean || i.brake) && !hop && !s.crashed && s.air < 0.25) {
    const clear = (s.p[1] - surface(s.p[0], s.p[2], s.p[1]).h) * n[1] - legLen;
    if (clear < 0.45) F = add(F, mul(n, -MASS * (5 + 14 * Math.max(0, dot(s.v, n)))));
  }
  const was = s.grounded; s.grounded = load > 40;
  s.rail = s.grounded ? rail : null;
  if (s.rail) { // a very slight pull toward the middle. Position only: the rotation is all yours
    F[0] += clamp((s.rail.x - s.p[0]) * 220 - s.v[0] * 70, -130, 130);
  } else if (s.grounded && len(s.v) > 14) F = add(F, mul(norm(s.v), -MASS * 1.3 * (len(s.v) - 14))); // park speed check keeps every jump reachable
  const snowTorque = T.slice();
  if (s.grounded && !s.crashed) {
    // Muscles: hold the stance the player asks for. They can only push while the skis are loaded.
    const flat = sub(s.v, mul(n, dot(s.v, n))), moving = len(flat);
    // which way the skis point, for leaning (switch); the margin stops it flickering when sideways
    const facing = moving > 2 ? dot(norm(flat), norm(sub(fwd, mul(n, dot(fwd, n))))) : 0;
    if (facing < -0.3) s.dir = -1; else if (facing > 0.3) s.dir = 1;
    const steer = i.lean; // screen-relative: A goes left either way
    // how fast the legs are asked to turn the skis (+ = left), limited by speed
    const turn = -clamp(steer, -0.7, 0.7) * Math.min(moving / 3, 42 / Math.max(moving, 1)) * sharp;
    const side = norm(cross(fwd, n)), ahead = norm(sub(fwd, mul(n, dot(fwd, n))));
    // lean as far as this turn needs; in a stop, lean back against the skid
    // roll from edge to edge at a human pace: snapping across would fling the body off the snow
    const bankTo = clamp(Math.atan(-turn * moving / G) * 0.65 + steer * 0.08, -0.68, 0.68);
    s.bank = (s.bank || 0) + clamp(bankTo - (s.bank || 0), -2.6 * dt, 2.6 * dt);
    if (s.rail) s.bank = 0;
    const carving = norm(add(n, add(mul(side, s.dir * Math.tan(s.bank)), mul(ahead, i.fore * 0.18))));
    const skidding = moving > 0.6 ? norm(sub(n, mul(norm(flat), (0.04 + 0.14 * back) * Math.min(1, moving / 5)))) : n;
    const tn = s.rail ? n : norm(add(mul(carving, 1 - slide), mul(skidding, slide)));
    const err = cross(up, tn), str = clamp(load / (MASS * G), 0, 1.5);
    const tilt = sub(s.w, mul(up, dot(s.w, up))), snowTilt = sub(T, mul(up, dot(T, up)));
    T = add(T, mul(snowTilt, -s.assist)); // balance help: absorb part of the tipping torque from the snow
    T = add(T, mul(sub(mul(err, 1500), mul(tilt, 250)), str * (1 + s.absorb)));
    // legs steer: they overpower the snow's twisting force and hold the turn rate that was asked for
    let rate = s.rail ? -i.lean * 4 : turn - i.twist * butter * 3; // on a feature A/D swivels the skis
    if (moving <= 3 && s.hold > 0.6 && !s.rail) { // at a standstill, keep the skis across the hill so the stop holds
      const acr = [s.stopSide * s.dir, 0, 0];
      rate = clamp(Math.atan2(dot(cross(ahead, acr), n), dot(ahead, acr)) * 6, -5, 5);
    }
    if (moving > (s.hold > 0.6 ? 3 : 2) && !s.rail) {
      const v = norm(flat), off = Math.atan2(dot(cross(ahead, v), n), dot(ahead, v)); // turn needed to point along travel
      if (slide) { // swing the skis progressively across the travel direction
        const slip = wrap((s.dir < 0 ? wrap(off - Math.PI) : off) - s.stopSide * 1.3 * slide);
        rate = turn * (1 - slide) + clamp(slip * 9, -7, 7) * slide;
      } else {
        const near = Math.abs(off) > Math.PI / 2 ? wrap(off - Math.PI) : off; // forwards or switch, whichever is closer
        // snow dragging on a slightly sideways ski swings it back into line
        if (Math.abs(near) < 1.15) rate += near * (s.landing ? 8 : Math.abs(i.lean) < 0.1 ? 3 : 4);
      }
    }
    T = add(T, mul(up, -dot(snowTorque, up) * (s.hold ? 1 : 0.9) + clamp((rate - dot(s.w, up)) * 500, -900 - 1600 * s.hold, 900 + 1600 * s.hold) * Math.min(1, str)));
  }

  const small = s.grounded ? s.crouch : Math.max(s.crouch, i.tuck, i.grab * 0.85);
  const I = [10 - 5 * small, 3.6 - 1.4 * small, 9 - 4.5 * small]; // tucking lowers inertia
  if (!s.grounded && !s.crashed) { // in the air only small body movements: they cannot create much rotation
    T = add(T, add(mul(right, -i.flipIn * 24 - i.fore * 26), [0, -i.twist * 6 - i.lean * 7, 0]));
        if (!s.flipping && !i.flipIn && !i.fore) { // without a thrown flip the rider naturally keeps feet under them
      const tilt = [s.w[0], 0, s.w[2]];
      T = add(T, mul(sub(mul(cross(up, [0, 1, 0]), 45), mul(tilt, 22)), Math.max(0, s.assist - 0.3) * 2));
    }
  }
  s.load = load / (MASS * G); s.skid = skid / (MASS * G);
  s.felt = mul(add(F, [0, MASS * G, 0]), 1 / MASS); // what the body feels: zero in free fall, large on a hard landing
  s.v = add(s.v, mul(F, dt / MASS)); s.p = add(s.p, mul(s.v, dt));
  s.L = add(s.L, mul(T, dt));
  if (s.grounded) s.L = mul(s.L, 1 - 0.6 * dt);
  const lb = rot(inv(s.q), s.L); s.w = rot(s.q, [lb[0] / I[0], lb[1] / I[1], lb[2] / I[2]]); // spin speed = momentum / inertia
  const [wx, wy, wz] = s.w, [x, y, z, w] = s.q, h = dt / 2;
  const nq = [x + h * (wx * w + wy * z - wz * y), y + h * (wy * w + wz * x - wx * z), z + h * (wz * w + wx * y - wy * x), w - h * (wx * x + wy * y + wz * z)];
  const m = Math.hypot(...nq); s.q = nq.map(c => c / m);

  s.impact = 0;
  if (s.grounded && !was && s.air > 0.15 && !s.crashed) {
    const hit = Math.max(0, -dot(s.v, n) + 2);
    s.impact = hit; s.absorb = clamp(hit / 7, 0, 1); s.landing = 0.5; s.air = 0.001;
    const flat = sub(s.v, mul(n, dot(s.v, n))), head = sub(fwd, mul(n, dot(fwd, n)));
    const c = Math.abs(dot(norm(flat), norm(head)));
    if (!s.rail && len(flat) > 8 && c < 0.3) s.crashed = true; // close to fully sideways: the edges catch
    else s.L = mul(s.L, 0.45); // the snow takes most of the leftover rotation
  }
  if (!s.grounded) { if (was) { s.air = 0; s.spin = 0; s.flip = 0; } const air0 = s.air; s.air += dt;
    // once properly airborne, the swinging shoulders and a thrown head and hips become the whole body's momentum
    if (air0 <= 0.08 && s.air > 0.08 && !s.crashed) { s.L = add(s.L, add([0, -s.swing * 1.45, 0], mul(right, -s.tiltSwing * 2.3))); s.flipping = Math.abs(s.tiltSwing) > 5; s.swing = 0; s.wound = 0; s.tiltSwing = 0; s.tiltWound = 0; } s.spin += dot(s.w, up) * dt; s.flip += dot(s.w, right) * dt; }

  // crash: head or hips hit the snow, or the legs bottom out on a hard landing
  for (const local of [[0, 0.75, 0], [0, -0.1, 0]]) {
    const P = add(s.p, rot(s.q, local)), d = surface(P[0], P[2], P[1]).h + 0.15 - P[1];
    if (d > 0) { s.crashed = true; s.p[1] += d; s.v = mul(s.v, 1 - 2.5 * dt); if (s.v[1] < 0) s.v[1] = 0; s.L = mul(s.L, 1 - 4 * dt); }
  }
  if (deepest > 0.45) s.crashed = true;
}
export const speed = s => len(s.v);
