// Shadows for trees too far for the shadow map: every tree stamps a soft shape, stretched away from the sun, into a
// top-down picture of the ground that the snow then reads.
import * as THREE from 'three';
import { STRIDE } from './forest.js';

const SIZE = 640, RES = 1024, MAX = 16000;
export const shadeUniforms = { treeShade: { value: null }, shadeBox: { value: new THREE.Vector4(0, 0, SIZE, 0) }, shadeFocus: { value: new THREE.Vector2() } };

export function createTreeShade(renderer, sunDir) {
  const rt = new THREE.WebGLRenderTarget(RES, RES, { depthBuffer: false });
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d');
  g.filter = 'blur(3px)'; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(32, 250);
  for (let i = 0; i <= 8; i++) { const y = 225 - i * 25, w = 26 * (1 - i / 9); g.lineTo(32 - w, y); g.lineTo(32 - w * 0.55, y - 14); } // left edge, ragged
  for (let i = 8; i >= 0; i--) { const y = 225 - i * 25, w = 26 * (1 - i / 9); g.lineTo(32 + w * 0.55, y - 14); g.lineTo(32 + w, y); }
  g.fill();
  const flat = Math.hypot(sunDir.x, sunDir.z), reach = flat / sunDir.y, ax = -sunDir.x / flat, az = -sunDir.z / flat; // shadows run away from the sun
  const geo = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  geo.index = quad.index; geo.setAttribute('position', quad.attributes.position); geo.setAttribute('uv', quad.attributes.uv);
  const data = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); geo.setAttribute('tree', data);
  const material = new THREE.ShaderMaterial({
    uniforms: { map: { value: new THREE.CanvasTexture(c) }, box: shadeUniforms.shadeBox, along: { value: new THREE.Vector2(ax, az) }, reach: { value: reach } },
    vertexShader: `attribute vec4 tree; uniform vec4 box; uniform vec2 along; uniform float reach; varying vec2 vUv;
      void main() { vUv = uv; vec2 p = tree.xy + along * ((position.y - 0.06) * tree.z * reach) + vec2(-along.y, along.x) * position.x * tree.w * 0.62;
        gl_Position = vec4((p - box.xy) / box.z * 2.0 - 1.0, 0.0, 1.0); }`,
    fragmentShader: 'uniform sampler2D map; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(map, vUv).r); }',
    side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true,
    blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  });
  const mesh = new THREE.Mesh(geo, material); mesh.frustumCulled = false;
  const scene = new THREE.Scene(); scene.add(mesh); const cam = new THREE.Camera();
  shadeUniforms.treeShade.value = rt.texture;
  let at = null, seen = 0;
  return {
    reach: SIZE / 2,
    /** lists = tree data of the squares around the camera. Redrawn only when you have moved or squares have arrived. */
    update(eye, focus, lists) {
      shadeUniforms.shadeFocus.value.set(focus.x, focus.z);
      if (at && Math.hypot(eye.x - at.x, eye.z - at.z) < 24 && lists.length === seen) return;
      at = { x: eye.x, z: eye.z }; seen = lists.length;
      let n = 0; const a = data.array;
      for (const t of lists) for (let i = 0; i < t.length && n < MAX; i += STRIDE) { a.set([t[i], t[i + 2], t[i + 3], t[i + 4]], n * 4); n++; }
      geo.instanceCount = n; data.clearUpdateRanges(); data.addUpdateRange(0, n * 4); data.needsUpdate = true;
      shadeUniforms.shadeBox.value.set(eye.x - SIZE / 2, eye.z - SIZE / 2, SIZE, 1);
      const was = renderer.getRenderTarget(), colour = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
      renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, cam);
      renderer.setRenderTarget(was); renderer.setClearColor(colour, alpha);
    },
  };
}
