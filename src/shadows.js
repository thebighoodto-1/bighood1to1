// Sun shadows in three pictures: what moves (sharp, every frame), the trees and buildings around you, and everything further out.
// The last two are only redrawn once you have moved on, which is what makes the longer reach affordable.
import * as THREE from 'three';
import { NIGHT, caster } from './world/meadows/night/light.js';
import { treeCasters, treesKnown, NEAR_LAYER, FAR_LAYER } from './world/meadows/trees/shade.js';

const MOVING = 1, SIZE = 2048; // (layers say who goes into which picture)
const MAPS = [
  { half: 40, back: 200, deep: 400, bias: 0.03, ahead: 0, layer: MOVING },
  { half: 90, back: 300, deep: 600, bias: 0.09, ahead: 40, layer: NEAR_LAYER, step: 9, far: 260 },
  { half: 420, back: 1000, deep: 2000, bias: 0.5, ahead: 220, layer: FAR_LAYER, step: 60, far: 560 },
];

export function patchShadows() {
  const C = THREE.ShaderChunk;
  // the graphics card compares and blends depths itself; four of those lookups make a smooth 3x3 tent
  C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace('uniform sampler2D directionalShadowMap', 'uniform highp sampler2DShadow directionalShadowMap').replace('float texture2DCompare(', `
    float tent(highp sampler2DShadow map, vec3 c) {
      const float size = ${SIZE}.0; vec2 uv = c.xy * size, b = floor(uv + 0.5), s = uv + 0.5 - b; b = (b - 0.5) / size;
      vec2 w0 = 3.0 - 2.0 * s, w1 = 1.0 + 2.0 * s, lo = b + ((2.0 - s) / w0 - 1.0) / size, hi = b + (s / w1 + 1.0) / size;
      return (w0.x * w0.y * texture(map, vec3(lo, c.z)) + w1.x * w0.y * texture(map, vec3(hi.x, lo.y, c.z)) + w0.x * w1.y * texture(map, vec3(lo.x, hi.y, c.z)) + w1.x * w1.y * texture(map, vec3(hi, c.z))) / 16.0;
    }
    float edge(vec3 c) { vec2 e = abs(c.xy - 0.5); return c.z >= 1.0 ? 1.0 : smoothstep(0.44, 0.49, max(e.x, e.y)); } // 1 = outside this picture
    float sunShadow() {
      vec3 a = vDirectionalShadowCoord[0].xyz, b = vDirectionalShadowCoord[1].xyz, c = vDirectionalShadowCoord[2].xyz;
      float beyond = edge(b), still = 1.0, moving = 1.0;
      if (beyond < 1.0) still = tent(directionalShadowMap[1], b);
      if (beyond > 0.0) { float out2 = edge(c); still = mix(still, out2 < 1.0 ? mix(tent(directionalShadowMap[2], c), 1.0, out2) : 1.0, beyond); }
      float out0 = edge(a); ${NIGHT ? 'if (torch[1].w > 0.0 && out0 < 1.0) movingShade = mix(tent(directionalShadowMap[0], a), 1.0, out0); return still; // at night you cast the shadow of the nearest floodlight, not of the moon' : 'if (still > 0.0 && out0 < 1.0) moving = mix(tent(directionalShadowMap[0], a), 1.0, out0);'}
      return min(still, moving);
    }
    float texture2DCompare(`);
}

export function createShadows(renderer, scene, camera, colour, strength, sunDir) {
  const toSun = new THREE.Vector3(...sunDir), turn = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(toSun, new THREE.Vector3(), new THREE.Vector3(0, 1, 0))), undo = turn.clone().invert();
  const lamp = { matrixWorld: new THREE.Matrix4(), target: { matrixWorld: new THREE.Matrix4() } }; // stands where the nearest floodlight does, seen from you
  const maps = MAPS.map((m, i) => { // only the first light shines; the others just carry their pictures
    const light = new THREE.DirectionalLight(0x000000, i ? 0 : strength), s = light.shadow; if (!i) light.color.copy(colour);
    light.castShadow = true; s.mapSize.set(SIZE, SIZE); s.normalBias = m.bias; s.autoUpdate = !i;
    Object.assign(s.camera, { left: -m.half, right: m.half, top: m.half, bottom: -m.half, near: 1, far: m.deep }); s.camera.updateProjectionMatrix();
    const depth = new THREE.DepthTexture(SIZE, SIZE, THREE.UnsignedIntType); depth.compareFunction = THREE.LessEqualCompare; depth.magFilter = depth.minFilter = THREE.LinearFilter;
    const target = new THREE.WebGLRenderTarget(SIZE, SIZE, { depthTexture: depth, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
    renderer.setRenderTarget(target); renderer.clear(); renderer.setRenderTarget(null);
    target.texture = depth; s.map = target; // hand the shaders the depths themselves
    const aim = s.updateMatrices; s.updateMatrices = function (l) { camera.layers.mask = 1 << m.layer; aim.call(this, NIGHT && !i ? lamp : l); }; // three asks the camera's layers what may cast
    scene.add(light, light.target);
    return { ...m, light, at: new THREE.Vector3(1e9, 0, 0), age: 1e9, trees: 0 };
  });
  const draw = renderer.shadowMap.render; renderer.shadowMap.render = (...a) => { const was = a[2].layers.mask; draw.apply(renderer.shadowMap, a); a[2].layers.mask = was; };

  scene.add(...Object.values(treeCasters));
  /** Sort everything that casts into moving and still. userData.moving on a thing counts for all its parts. */
  const sort = (o, moving = false) => {
    moving ||= !!o.userData.moving;
    if (o.castShadow && !o.isLight && !o.customDepthMaterial) { o.userData.moving = moving; if (moving) o.layers.enable(MOVING); else { o.layers.enable(NEAR_LAYER); o.layers.enable(FAR_LAYER); } } // (trees have stand-ins)
    for (const c of o.children) sort(c, moving);
  };
  const p = new THREE.Vector3(), q = new THREE.Vector3(), ahead = new THREE.Vector3(), stats = { redrawn: '' }; let all = true;
  /** At most one of the big pictures is redrawn per frame, except after a jump (see refresh), when all of it is. */
  function update(focus, now = all) {
    all = false;
    camera.getWorldDirection(ahead).setY(0).normalize(); stats.redrawn = '';
    for (const m of maps) {
      m.age++; p.copy(focus).addScaledVector(ahead, m.ahead);
      if (m.step) {
        if (!now && (stats.redrawn || (m.at.distanceTo(p) < m.step && m.age < 1e8 && (m.trees === treesKnown() || m.age < 30)))) continue;
        sort(scene); treeCasters[m.layer].userData.lay(p.x, p.z, m.far); m.trees = treesKnown(); stats.redrawn += `${m.half} `; m.age = 0; m.light.shadow.needsUpdate = true;
      }
      m.at.copy(p); if (NIGHT && !m.step) { lamp.target.matrixWorld.setPosition(p); q.copy(p).addScaledVector(caster.way, m.back); lamp.matrixWorld.setPosition(q); m.light.shadow.autoUpdate = caster.dark > 0; }
      // move in whole texels, or edges crawl as you ski
      const texel = m.half * 2 / SIZE; q.copy(p).applyQuaternion(undo); q.x = Math.round(q.x / texel) * texel; q.y = Math.round(q.y / texel) * texel; q.applyQuaternion(turn);
      m.light.target.position.copy(q); m.light.position.copy(q).addScaledVector(toSun, m.back);
    }
  }
  return { update, stats, maps, /** You have jumped somewhere else: redraw everything in the next frame. A drop-in loads for a moment anyway. */
    refresh() { all = true; } };
}
