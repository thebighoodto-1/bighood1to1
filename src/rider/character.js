// The skier: a modelled mesh (public/models/skier.glb, in an A-pose) bound to the physics joints and coloured here.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { V } from './materials.js';
import { air } from './wind.js';

// joints of the A-pose, measured on the model (x right, y up, -z forward; 1.9 tall, soles at -0.95)
const A = { hip: [0, -0.02, 0], chest: [0, 0.38, 0], head: [0, 0.76, 0] };
const LIMB = { sh: [0.21, 0.5, 0], el: [0.35, 0.27, 0], hand: [0.475, 0.06, 0], top: [0.11, -0.05, 0], knee: [0.17, -0.45, 0], foot: [0.2, -0.84, 0] };
const at = (name, side) => A[name] ? V(...A[name]) : V(side * LIMB[name][0], LIMB[name][1], LIMB[name][2]);

// each bone: from, to, which way is "across", and roughly how thick the cloth round it is
const BONES = [
  { a: ['hip'], b: ['chest'], across: 'hips', r: 0.19 }, { a: ['chest'], b: ['head'], across: 'shoulders', r: 0.17 }, { a: ['head'], b: null, across: 'look', r: 0.13 },
  ...[0, 1].flatMap(i => [
    { a: ['sh', i], b: ['el', i], across: 'arm', r: 0.085, arm: i }, { a: ['el', i], b: ['hand', i], across: 'arm', r: 0.08, arm: i }, { a: ['hand', i], b: null, across: 'wrist', r: 0.07, arm: i },
    { a: ['top', i], b: ['knee', i], across: 'hips', r: 0.15, leg: i }, { a: ['knee', i], b: ['foot', i], across: 'hips', r: 0.19, leg: i }, { a: ['foot', i], b: null, across: 'foot', r: 0.1, leg: i },
  ]),
];
const SIDE = [-1, 1];
const bindEnds = bone => {
  const a = at(bone.a[0], SIDE[bone.a[1]]);
  if (bone.b) return [a, at(bone.b[0], SIDE[bone.b[1]])];
  const s = SIDE[bone.a[1]];
  if (bone.a[0] === 'head') return [a, a.clone().add(V(0, 0.18, 0))];
  if (bone.a[0] === 'foot') return [a, a.clone().add(V(0, -0.11, 0))];
  return [a, a.clone().add(a.clone().sub(at('el', s)).setLength(0.11))];
};
/** A frame whose y runs from a to b and whose x leans toward `across`. */
function frame(a, b, across, out, stretch = 1) {
  const y = b.clone().sub(a).normalize(), x = across.clone().addScaledVector(y, -across.dot(y)).normalize(), z = x.clone().cross(y);
  return out.makeBasis(x, y.multiplyScalar(stretch), z).setPosition(a);
}

/** Which bones move each vertex, how much, and how loose the cloth is there. */
function bind(geo) {
  const p = geo.attributes.position, index = geo.index.array, ids = new Int32Array(p.count), points = [], seen = new Map();
  for (let i = 0; i < p.count; i++) { // the file repeats vertices along hard edges: treat them as one
    const key = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
    if (!seen.has(key)) { seen.set(key, points.length); points.push(V(p.getX(i), p.getY(i), p.getZ(i))); }
    ids[i] = seen.get(key);
  }
  const ends = BONES.map(bindEnds), ab = V(0, 0, 0), q = V(0, 0, 0);
  const distance = (v, k) => { const [a, b] = ends[k]; ab.copy(b).sub(a); const t = Math.max(0, Math.min(1, q.copy(v).sub(a).dot(ab) / ab.lengthSq())); return q.copy(a).addScaledVector(ab, t).distanceTo(v); };
  let weights = points.map(v => {
    const w = BONES.map((bone, k) => {
      const side = bone.arm !== undefined ? SIDE[bone.arm] : bone.leg !== undefined ? SIDE[bone.leg] : 0;
      if (side && v.x * side < -0.01) return 0;                                     // never the other side's limb
      if (bone.arm !== undefined && (v.y < -0.14 || v.y > 0.66 || Math.abs(v.x) < 0.17)) return 0;
      if (bone.leg !== undefined && v.y > -0.08) return 0;
      if (bone.leg === undefined && bone.arm === undefined && v.y < -0.13) return 0; // the jacket ends at the hips
      if (k === 2 && v.y < 0.62) return 0;                                          // the head does not drag the collar
      return (bone.r / (distance(v, k) + 0.012)) ** 6;
    });
    const sum = w.reduce((s, x) => s + x, 0);
    if (!sum) w[0] = 1; else for (let k = 0; k < w.length; k++) w[k] /= sum;
    return w;
  });
  const near = points.map(() => new Set());
  for (let i = 0; i < index.length; i += 3) for (let k = 0; k < 3; k++) { const a = ids[index[i + k]], b = ids[index[i + (k + 1) % 3]]; near[a].add(b); near[b].add(a); }
  for (let pass = 0; pass < 6; pass++) weights = weights.map((w, i) => { // blend across neighbours so joints crease smoothly
    const out = w.slice(); let n = 1;
    for (const j of near[i]) { n++; for (let k = 0; k < out.length; k++) out[k] += weights[j][k]; }
    return out.map(x => x / n);
  });
  const skinIndex = new Uint16Array(p.count * 4), skinWeight = new Float32Array(p.count * 4), sway = new Float32Array(p.count * 2);
  const ramp = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < p.count; i++) {
    const v = points[ids[i]], w = weights[ids[i]], best = w.map((x, k) => [x, k]).sort((a, b) => b[0] - a[0]).slice(0, 4), sum = best.reduce((s, b) => s + b[0], 0);
    best.forEach(([x, k], j) => { skinIndex[i * 4 + j] = k; skinWeight[i * 4 + j] = x / sum; });
    // loose cloth: 0 hem, 1 hood, 2-3 sleeves, 4-5 pant legs
    const bone = BONES[best[0][1]], out = distance(v, best[0][1]) / bone.r;
    let group = 0, amount = 0;
    if (v.y > 0.55 && v.z > 0.07 && Math.abs(v.x) < 0.2) { group = 1; amount = ramp(0.07, 0.2, v.z); }
    else if (bone.arm !== undefined && v.y > 0.08) { group = 2 + bone.arm; amount = 0.6 * ramp(0.4, 1.3, out); }
    else if (bone.leg !== undefined && v.y < -0.2 && v.y > -0.86) { group = 4 + bone.leg; amount = ramp(0.35, 1.15, out) * ramp(-0.2, -0.45, v.y); }
    else if (v.y < 0.2 && v.y > -0.13 && Math.abs(v.x) < 0.3) { group = 0; amount = ramp(0.2, -0.1, v.y) * ramp(0.4, 0.9, out); }
    sway[i * 2] = group; sway[i * 2 + 1] = amount;
  }
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(skinIndex, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(skinWeight, 4));
  geo.setAttribute('aSway', new THREE.BufferAttribute(sway, 2));
}

// how much bigger than the file to cut the jacket (0 = as modelled)
const BAGGY = { body: 0.34, depth: 0.5, drop: 0.11, sleeve: 0.55 };

/** Puff the jacket out: wider body, longer hem, fatter sleeves. Colours stay tied to the original shape. */
function loosen(geo) {
  const p = geo.attributes.position, idx = geo.attributes.skinIndex, wgt = geo.attributes.skinWeight;
  geo.setAttribute('aPaint', p.clone());
  const ramp = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const v = V(0, 0, 0), q = V(0, 0, 0), ab = V(0, 0, 0), ends = BONES.map(bindEnds);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); if (v.y < -0.114) continue;
    let torso = 0, move = V(0, 0, 0);
    for (let j = 0; j < 4; j++) {
      const k = idx.getComponent(i, j), w = wgt.getComponent(i, j), bone = BONES[k];
      if (k < 2) torso += w;
      else if (bone.arm !== undefined && bone.b) { // out from the middle of the sleeve, easing off at the cuff
        const [a, b] = ends[k]; ab.copy(b).sub(a); const t = Math.max(0, Math.min(1, q.copy(v).sub(a).dot(ab) / ab.lengthSq()));
        q.copy(a).addScaledVector(ab, t); move.addScaledVector(v.clone().sub(q), w * BAGGY.sleeve * ramp(0.46, 0.37, Math.abs(v.x)));
      }
    }
    const low = ramp(0.52, 0.0, v.y), below = 1 - ramp(0.52, 0.66, v.y); // fullest at the hem, none at the collar
    move.x += v.x * torso * BAGGY.body * (0.35 + 0.65 * low) * below;
    move.z += v.z * torso * BAGGY.depth * (0.35 + 0.65 * low) * below;
    move.y -= BAGGY.drop * torso * ramp(0.22, -0.1, v.y);
    p.setXYZ(i, v.x + move.x, v.y + move.y, v.z + move.z);
  }
  geo.computeVertexNormals();
}

/** Colours are painted per pixel from where that pixel sat in the A-pose. */
function outfit(uniforms) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.82, side: THREE.DoubleSide });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = 'attribute vec2 aSway; attribute vec3 aPaint; uniform vec3 sway[6]; uniform float time, gust; varying vec3 vBind;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBind = aPaint;')
      .replace('#include <skinning_vertex>', `#include <skinning_vertex>
        {
          int g = int(aSway.x + 0.5);
          float ripple = sin(time * 19.0 - position.y * 23.0 + position.x * 17.0) + 0.5 * sin(time * 31.0 + position.z * 29.0 - position.y * 11.0);
          transformed += (sway[g] + objectNormal * ripple * 0.011 * gust) * aSway.y;
        }`);
    sh.fragmentShader = `varying vec3 vBind;
      float speck(vec3 p) { return fract(sin(dot(floor(p * 420.0), vec3(12.9, 78.2, 37.7))) * 43758.5); }
    ` + sh.fragmentShader.replace('#include <color_fragment>', `
      vec3 p = vBind; float ax = abs(p.x);
      vec3 red = vec3(0.42, 0.006, 0.014), snowPants = vec3(0.52, 0.49, 0.42), black = vec3(0.012);
      vec3 c = red;
      if (p.y < -0.112) c = snowPants;
      if (p.y < -0.885 || (p.y < -0.83 && p.z < -0.13)) c = black;                              // boots
      if (ax > 0.415 && p.y < 0.115 + (ax - 0.47) * 0.6) c = black;                             // gloves
      if (p.y > 0.655 && ax < 0.135 && !(p.z > 0.085 && p.y < 0.8) && p.z < 0.15) c = black;    // gaiter and helmet
      if (p.y > 0.722 && p.y < 0.808 && p.z < -0.075 && ax < 0.118) { c = mix(vec3(0.16, 0.05, 0.32), vec3(0.55, 0.3, 0.75), smoothstep(0.74, 0.8, p.y)); }
      if (p.z < -0.05 && ax < 0.006 && p.y > -0.1 && p.y < 0.6) c = black;                      // front zip
      diffuseColor.rgb = c * (0.93 + 0.14 * speck(p));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (p.y > 0.722 && p.y < 0.808 && p.z < -0.075 && ax < 0.118) roughnessFactor = 0.12; else if (p.y > 0.8) roughnessFactor = 0.3;');
  };
  return m;
}

// The whole figure is shrunk evenly (about 6'5" down to 5'10") around the feet, so they stay on the skis.
export const SIZE = 0.91;
export function createCharacter(rider) {
  const body = new THREE.Group(); body.scale.setScalar(SIZE); rider.add(body);
  const uniforms = { sway: { value: Array.from({ length: 6 }, () => V(0, 0, 0)) }, time: { value: 0 }, gust: { value: 0 } };
  const bones = BONES.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; body.add(b); return b; });
  const hipsX = V(1, 0, 0), ends = BONES.map(bindEnds), lengths = ends.map(([a, b]) => a.distanceTo(b));
  const bindAcross = bone => bone.across === 'arm' || bone.across === 'wrist' ? V(0, 0, -1) : hipsX;
  const inverses = BONES.map((bone, k) => frame(ends[k][0], ends[k][1], bindAcross(bone), new THREE.Matrix4()).invert());
  let loaded; const whenLoaded = new Promise(done => { loaded = done; });
  new GLTFLoader().load(`${import.meta.env.BASE_URL}models/skier.glb`, gltf => {
    let geo; gltf.scene.traverse(o => { if (o.isMesh) geo ||= o.geometry; });
    bind(geo); loosen(geo);
    const mesh = new THREE.SkinnedMesh(geo, outfit(uniforms)); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
    rider.add(mesh); mesh.bind(new THREE.Skeleton(bones, inverses), new THREE.Matrix4());
    loaded();
  }, undefined, e => { console.error('Could not load the skier model:', e); loaded(); });

  // loose cloth: each patch is a weight on a soft spring, dragged by the wind and left behind by sudden moves
  const cloth = uniforms.sway.value.map((at, i) => ({ at, v: V(0, 0, 0), anchor: null, was: V(0, 0, 0), k: [95, 60, 190, 190, 120, 120][i], c: [7, 5, 12, 12, 9, 9][i], drag: [0.045, 0.085, 0.025, 0.025, 0.05, 0.05][i] }));
  let last = 0;
  const out = new THREE.Matrix4();
  const dress = J => {
    body.position.copy(J.foot[0]).add(J.foot[1]).multiplyScalar((1 - SIZE) / 2);
    const shoulders = J.sh[1].clone().sub(J.sh[0]).normalize(), hips = J.top[1].clone().sub(J.top[0]).normalize();
    const spine = J.chest.clone().sub(J.hip).normalize(), ahead = spine.clone().cross(shoulders).normalize();
    BONES.forEach((bone, k) => {
      const i = bone.a[1], a = bone.a[0] === 'hip' || bone.a[0] === 'chest' || bone.a[0] === 'head' ? J[bone.a[0]] : J[bone.a[0]][i];
      let b, across = bone.across === 'hips' ? hips : bone.across === 'shoulders' ? shoulders : ahead;
      if (bone.b) b = bone.b[0] === 'chest' || bone.b[0] === 'head' ? J[bone.b[0]] : J[bone.b[0]][bone.b[1]];
      else if (bone.a[0] === 'head') { b = a.clone().addScaledVector(J.headUp || spine, 0.18); across = J.look || shoulders; }
      else if (bone.a[0] === 'foot') { b = a.clone().addScaledVector(J.footUp?.[i] || V(0, 1, 0), -0.11); across = J.skiSide?.[i] || hips; }
      else b = a.clone().add(a.clone().sub(J.el[i]).setLength(0.11));
      if (bone.a[0] === 'foot') { // the sole frame points down in the bind pose too
        frame(a, b, across, out);
      } else frame(a, b, across, out, a.distanceTo(b) / lengths[k]);
      bones[k].matrix.copy(out); bones[k].matrixWorldNeedsUpdate = true;
    });

    const dt = Math.min(0.05, Math.max(0.001, air.t - last)); last = air.t;
    const speed = air.wind.length(), gust = Math.min(1, speed / 17);
    uniforms.time.value = air.t; uniforms.gust.value = gust;
    const anchors = [J.hip, J.head, J.el[0], J.el[1], J.knee[0], J.knee[1]];
    cloth.forEach((q, i) => {
      const moved = q.anchor ? anchors[i].clone().sub(q.anchor) : V(0, 0, 0); (q.anchor ||= V(0, 0, 0)).copy(anchors[i]);
      if (moved.length() > 0.5) moved.set(0, 0, 0);
      const vel = moved.divideScalar(dt), jolt = vel.clone().sub(q.was).clampLength(0, 3); q.was.copy(vel);
      const push = air.wind.clone().multiplyScalar(q.drag * q.k / 17 * (1 + 0.35 * Math.sin(air.t * (9 + i) + i * 2) * gust));
      for (let n = 0; n < 3; n++) { const h = dt / 3; q.v.addScaledVector(push, h).addScaledVector(q.at, -q.k * h).multiplyScalar(Math.exp(-q.c * h)); q.at.addScaledVector(q.v, h); }
      q.v.addScaledVector(jolt, -0.35); q.at.clampLength(0, 0.11);
    });
  };
  dress.ready = whenLoaded; // settles once the body is in the scene
  return dress;
}
