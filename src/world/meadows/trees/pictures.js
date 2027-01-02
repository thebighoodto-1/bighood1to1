// Trees from a stone's throw to over a kilometre off are pictures of the close-up model, taken while the game loads: every individual
// from twelve sides and three heights. Each picture holds brightness, the way the boughs lie, where snow settles first, and which
// boughs the sun reaches when the tree stands turned one of three ways to it; the light itself is worked out as on the real thing.
// They are wrapped on a two-sided wedge, not a flat card, so they turn and sit right.
import * as THREE from 'three';
import { KINDS } from './shapes.js';
import { standIn } from './shade.js';

export const SIDES = 12, HEIGHTS = [-4, 16, 45].map(d => d * Math.PI / 180), slimmed = a => a.map((v, i) => v * KINDS[i].slim), WIDE = slimmed([0.27, 0.235, 0.36]); // half the picture's width, per kind, for a tree 1 tall
const W = 128, H = 256, BLOCKS = 2, SHARP = 2, TOP = 1.02; // one picture in pixels; individuals side by side; taken this much bigger, then shrunk
/** Lowest point in a picture: seen from above, the near boughs hang below the foot. */
const floor = (kind, e) => -0.06 - WIDE[kind] * Math.abs(Math.tan(e));

export const TURNS = 3; // ways a tree may stand to the sun
const RAYS = 4, VIEW = 256; // for each, the sun's disc is taken as this many rays (so shade has soft edges), each seen at this many pixels
/** A tree's turn, moved to one of the three ways it can stand to the sun, give or take a little so no two look alike. */
export const standing = (turn, sun) => { const t = turn / (Math.PI * 2) * TURNS, k = Math.floor(t); return Math.atan2(sun.x, sun.z) - k * Math.PI * 2 / TURNS + (t - k - 0.5) * 0.8; };
/** Which individual of its kind a tree is, read off its turn. The shader does the same (INDIVIDUAL). */
export const individual = (turn, many) => ((Math.floor(turn * 50) % many) + many) % many;
export const INDIVIDUAL = many => `mod(floor(iB.z * 50.0), ${many}.0)`;
/** The rays, in the tree's own frame: TURNS bundles of RAYS. */
const raysOf = sun => Array.from({ length: TURNS * RAYS }, (_, i) => { const k = Math.floor(i / RAYS), n = i % RAYS, a = k * Math.PI * 2 / TURNS + (n & 1 ? 0.05 : -0.05), up = Math.asin(sun.y / sun.length()) + (n & 2 ? 0.04 : -0.04); return new THREE.Vector3(Math.sin(a) * Math.cos(up), Math.sin(up), Math.cos(a) * Math.cos(up)); });
/** Where a spot p lies in the view from direction d: across, up (-1..1), and how far off (0..1). */
const SEEN = `uniform vec3 rays[${TURNS * RAYS}]; vec3 seenFrom(vec3 p, vec3 d) { vec3 x = normalize(vec3(d.z, 0.0, -d.x)), y = cross(d, x); p.y -= 0.48; return vec3(dot(p, x), dot(p, y), 0.5 - dot(p, d) * 0.8) * vec3(1.7, 1.7, 1.0); }`;
/** Shader text: how much sun reaches p, for each way the tree may stand. */
export const SUNSHINE = `uniform sampler2D depths; ${SEEN}
  vec3 sunshine(vec3 p) { vec3 n = vec3(0.0); for (int i = 0; i < ${TURNS * RAYS}; i++) { vec3 s = seenFrom(p, rays[i]); vec4 d = texture2D(depths, (vec2(float(i % ${RAYS}), float(i / ${RAYS})) + s.xy * 0.5 + 0.5) / vec2(${RAYS}.0, ${TURNS}.0)); if (s.z - 0.01 < d.r + d.g / 255.0) n[i / ${RAYS}] += ${1 / RAYS}; } return n; }`;

/** Photograph the models. look = the shader text that colours a close-up tree; see models.js. */
export function photograph(renderer, shapes, uniforms, look, sun) {
  const rays = { value: raysOf(sun) };
  const many = shapes.length, each = many / KINDS.length, block = [SIDES * W, HEIGHTS.length * H], size = [block[0] * BLOCKS, block[1] * Math.ceil(many / BLOCKS)];
  const target = (w, h, mips) => new THREE.WebGLRenderTarget(w, h, { depthBuffer: !mips, generateMipmaps: mips, minFilter: mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const big = target(block[0] * SHARP, block[1] * SHARP, false), depths = new THREE.WebGLRenderTarget(VIEW * RAYS, VIEW * TURNS, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), pictures = [target(...size, true), target(...size, true)];
  const camera = new THREE.Camera(), scene = new THREE.Scene(), flat = new THREE.Scene(), frame = { side: { value: 0 }, tip: { value: 0 }, halfWide: { value: 1 }, low: { value: 0 }, kindOfPicture: { value: 0 } };
  const taker = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...uniforms, ...frame, depths: { value: depths.texture }, rays }, blending: THREE.NoBlending,
    vertexShader: `attribute float aShade; uniform float side, tip, halfWide, low; varying float vShade; varying vec2 vMapUv; varying vec3 vLies, vSpot, vAt;
      void main() {
        vec3 to = vec3(sin(side), 0.0, cos(side)); float ahead = dot(position, to);
        vMapUv = uv; vShade = aShade; vLies = normal; vAt = position; vSpot = vec3(position.xz * 11.0, 3.0) + vec3(0.37, -0.51, 0.0) * position.y * 11.0;
        gl_Position = vec4((position.x * to.z - position.z * to.x) / halfWide, (position.y - ahead * tan(tip) - low) / (${TOP} - low) * 2.0 - 1.0, -0.6 * (ahead * cos(tip) + position.y * sin(tip)), 1.0);
      }`, fragmentShader: look });
  const gauge = new THREE.ShaderMaterial({ side: THREE.DoubleSide, blending: THREE.NoBlending, uniforms: { map: uniforms.map, rays, from: { value: 0 } },
    vertexShader: `uniform int from; ${SEEN} varying vec3 vSeen; varying vec2 vMapUv; void main() { vMapUv = uv; vSeen = seenFrom(position, rays[from]); gl_Position = vec4(vSeen.xy, vSeen.z * 2.0 - 1.0, 1.0); }`,
    fragmentShader: 'uniform sampler2D map; varying vec3 vSeen; varying vec2 vMapUv; void main() { if (vMapUv.x > -0.5 && texture2D(map, vMapUv).a < 0.4) discard; float z = clamp(vSeen.z, 0.0, 0.999) * 255.0; gl_FragColor = vec4(floor(z) / 255.0, fract(z), 0.0, 1.0); }' });
  const shrink = new THREE.ShaderMaterial({ uniforms: { from: { value: big.texture } }, depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D from; varying vec2 at; void main() { gl_FragColor = texture2D(from, at); }' });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), shrink); sheet.frustumCulled = false; flat.add(sheet);
  const was = { target: renderer.getRenderTarget(), auto: renderer.autoClear, colour: renderer.getClearColor(new THREE.Color()), alpha: renderer.getClearAlpha() };
  renderer.autoClear = false; renderer.setClearColor(0, 0);
  for (const p of pictures) { renderer.setRenderTarget(p); renderer.clear(); }
  const solid = new THREE.Mesh(standIn(), gauge); solid.frustumCulled = false;
  shapes.forEach((shape, n) => {
    const kind = Math.floor(n / each), tree = new THREE.Mesh(shape, taker); tree.frustumCulled = false; scene.clear(); scene.add(solid); frame.halfWide.value = WIDE[kind];
    depths.viewport.set(0, 0, depths.width, depths.height); renderer.setClearColor(0xffffff, 1); renderer.setRenderTarget(depths); renderer.clear();
    for (let i = 0; i < TURNS * RAYS; i++) { gauge.uniforms.from.value = i; depths.viewport.set(i % RAYS * VIEW, Math.floor(i / RAYS) * VIEW, VIEW, VIEW); renderer.setRenderTarget(depths); renderer.render(scene, camera); }
    scene.clear(); scene.add(tree); renderer.setClearColor(0, 0);
    pictures.forEach((picture, i) => {
      frame.kindOfPicture.value = i; big.viewport.set(0, 0, big.width, big.height); renderer.setRenderTarget(big); renderer.clear();
      HEIGHTS.forEach((e, row) => { frame.tip.value = e; frame.low.value = floor(kind, e);
        for (let s = 0; s < SIDES; s++) { frame.side.value = s / SIDES * Math.PI * 2; big.viewport.set(s * W * SHARP, row * H * SHARP, W * SHARP, H * SHARP); renderer.setRenderTarget(big); renderer.render(scene, camera); } });
      picture.viewport.set(n % BLOCKS * block[0], Math.floor(n / BLOCKS) * block[1], ...block); renderer.setRenderTarget(picture); renderer.render(flat, camera);
    });
  });
  renderer.setRenderTarget(was.target); renderer.autoClear = was.auto; renderer.setClearColor(was.colour, was.alpha);
  big.dispose(); depths.dispose(); solid.geometry.dispose(); gauge.dispose(); taker.dispose(); shrink.dispose(); sheet.geometry.dispose();
  return pictures.map(p => p.texture);
}

/** What the pictures are wrapped on: two sides of a wedge with its edge toward you. x = to the right, y = up, z = toward you; 1 wide. */
export function wedge(tip = 1.08, foot = -0.04) {
  const g = new THREE.BufferGeometry(), w = (tip - foot) / tip;
  g.setAttribute('position', new THREE.Float32BufferAttribute([-w, foot, 0, 0, foot, w, w, foot, 0, 0, tip, 0], 3)); g.setIndex([0, 1, 3, 1, 2, 3]); return g;
}
export const REACH = slimmed([0.345, 0.315, 0.45]), ROUND = 0.75, CRISP = 0.8; // how wide the wedge must be at the foot to hold each kind; how round a crown is, front to back

const list = a => `float[${a.length}](${a.map(v => v.toFixed(4)).join(', ')})`;
const STEP = (Math.PI * 2 / SIDES).toFixed(6);
/** Shader text. In the vertex shader: finds the four nearest pictures. toEye and the answer are in the tree's own frame, 1 tall. */
export const FIND = `
  const float REACH[3] = ${list(REACH)};
  flat varying vec4 vCell, vTurn, vFrom; varying vec3 vAt; varying vec2 vPick;
  vec3 findPicture(vec3 toEye, vec3 corner, int kind, float individual, float odd) {
    float way = atan(toEye.x, toEye.z), turn = way / ${STEP}, side0 = floor(turn), rest = (turn - side0) * ${STEP}, away = length(toEye.xz);
    float rise = atan((toEye.y - 0.45) / away), row = rise < ${HEIGHTS[1].toFixed(5)} ? 0.0 : 1.0; // (neighbours change over at different heights: odd)
    rise = clamp((row < 0.5 ? (rise - ${HEIGHTS[0].toFixed(5)}) / ${(HEIGHTS[1] - HEIGHTS[0]).toFixed(5)} : (rise - ${HEIGHTS[1].toFixed(5)}) / ${(HEIGHTS[2] - HEIGHTS[1]).toFixed(5)}) + odd * 0.3 - 0.15, 0.0, 1.0);
    vec3 p = corner * vec3(REACH[kind], 1.0, REACH[kind]); vec2 block = vec2(mod(individual, ${BLOCKS}.0) * ${SIDES}.0, floor(individual / ${BLOCKS}.0) * ${HEIGHTS.length}.0);
    vAt = vec3(p.x * away, toEye.y * (away - p.z) + (p.y - toEye.y) * away, away - p.z); // where the sight line meets the plane through the trunk (divide by z)
    vFrom = vec4(toEye.y, away, float(kind), row); vTurn = vec4(cos(rest), sin(rest), cos(${STEP} - rest), -sin(${STEP} - rest));
    vCell = vec4(block.x + mod(side0, ${SIDES}.0), block.x + mod(side0 + 1.0, ${SIDES}.0), block.y + row, block.y + row + 1.0);
    vPick = smoothstep(0.46, 0.54, vec2(turn - side0, rise));
    return vec3(cos(way) * p.x + sin(way) * p.z, p.y, cos(way) * p.z - sin(way) * p.x);
  }`;
/** In the fragment shader: the nearest picture, melting into the next where it is about to change, so none ever pops. The crown is
 *  taken to be round when working out where this pixel lies in a picture from another side, so they line up. */
export const PICK = `
  const float WIDE[3] = ${list(WIDE)}, TIPS[3] = ${list(HEIGHTS.map(Math.tan))};
  flat varying vec4 vCell, vTurn, vFrom; varying vec3 vAt; varying vec2 vPick; uniform sampler2D pictures[2];
  void readPicture(bool s, bool r, vec3 p, float fine, out vec4 a, out vec4 b) {
    float wide = WIDE[int(vFrom.z + 0.5)], tip = TIPS[int(vFrom.w + 0.5) + (r ? 1 : 0)], low = -0.06 - wide * abs(tip);
    vec2 t = s ? vTurn.zw : vTurn.xy, at = vec2((p.x * t.x + p.z * t.y) / wide * 0.5 + 0.5, (p.y - (p.z * t.x - p.x * t.y) * tip - low) / (${TOP} - low)), inset = 0.5 * exp2(fine) / vec2(${W}.0, ${H}.0);
    if (at.x < 0.0 || at.x > 1.0 || at.y < 0.0 || at.y > 1.0) { a = b = vec4(0.0); return; }
    at = (vec2(s ? vCell.y : vCell.x, r ? vCell.w : vCell.z) + clamp(at, inset, 1.0 - inset)) / vec2(${SIDES * BLOCKS}.0, ${HEIGHTS.length * KINDS.length * 2 / BLOCKS}.0);
    a = textureLod(pictures[0], at, fine); b = textureLod(pictures[1], at, fine);
  }
  vec3 look(out vec4 a, out vec4 b) { // answers with the way out of the crown here: to the right, 0, toward you
    vec2 mid = vAt.xy / vAt.z; float wide = WIDE[int(vFrom.z + 0.5)], girth = wide * 0.85 * (1.0 - clamp(mid.y, 0.0, 1.0)) * smoothstep(-0.02, 0.07, mid.y), out2 = ${ROUND} * max(0.0, girth - mid.x * mid.x / max(girth, 0.02));
    vec2 dx = dFdx(mid) * ${W / 2}.0 / wide, dy = dFdy(mid) * ${W / 2}.0 / wide; float fine = clamp(0.5 * log2(max(dot(dx, dx), dot(dy, dy))) - ${CRISP}, 0.0, 5.0);
    vec3 p = vec3(mix(mid, vec2(0.0, vFrom.x), out2 / vFrom.y), out2); vec4 a2, b2; bool s = vPick.x > 0.5, r = vPick.y > 0.5;
    readPicture(s, r, p, fine, a, b);
    if (vPick.x > 0.0 && vPick.x < 1.0) { readPicture(!s, r, p, fine, a2, b2); float k = s ? 1.0 - vPick.x : vPick.x; a = mix(a, a2, k); b = mix(b, b2, k); }
    if (vPick.y > 0.0 && vPick.y < 1.0) { readPicture(s, !r, p, fine, a2, b2); float k = r ? 1.0 - vPick.y : vPick.y; a = mix(a, a2, k); b = mix(b, b2, k); }
    return normalize(vec3(p.x, 0.0, out2 + 0.02));
  }`;
