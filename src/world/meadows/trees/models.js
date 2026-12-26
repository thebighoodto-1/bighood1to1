// Conifer shapes and their needle textures, painted in code. Also the flat "photo" of each used far away.
import * as THREE from 'three';
import { hash } from './forest.js';

/** One bough seen from above: colour texture plus a mask saying where snow settles first. */
function boughTextures() {
  const make = () => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; return [c, c.getContext('2d')]; };
  const [colour, g] = make(), [mask, m] = make(); let k = 0; const rnd = () => hash(k++, 91, 2);
  m.fillStyle = '#000'; m.fillRect(0, 0, 512, 256);
  const sprigs = [];
  for (let i = 0; i < 46; i++) {
    const u = 10 + i * 10, side = i % 2 ? 1 : -1, reach = 112 * Math.sin(Math.PI * (0.12 + 0.86 * u / 512)) * (0.65 + 0.35 * rnd());
    sprigs.push([u, 128, u + 42 + rnd() * 24, 128 + side * reach]);
  }
  sprigs.push([380, 128, 508, 128]);
  g.lineCap = m.lineCap = 'round';
  for (const [ax, ay, bx, by] of sprigs) {
    g.strokeStyle = '#2b2119'; g.lineWidth = 3; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
    const along = Math.atan2(by - ay, bx - ax);
    for (let n = 0; n < 75; n++) {
      const t = rnd(), x = ax + (bx - ax) * t, y = ay + (by - ay) * t, a = along + (rnd() < 0.5 ? -1 : 1) * (0.6 + rnd() * 0.7), l = 7 + rnd() * 12;
      g.strokeStyle = `hsl(${100 + rnd() * 40},${34 + rnd() * 22}%,${19 + rnd() * 22}%)`; g.lineWidth = 1.6 + rnd();
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
  }
  const blob = (x, y, r, v) => { const q = m.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,255,255,${v})`); q.addColorStop(0.6, `rgba(255,255,255,${v * 0.75})`); q.addColorStop(1, 'rgba(255,255,255,0)'); m.fillStyle = q; m.beginPath(); m.arc(x, y, r, 0, 7); m.fill(); };
  for (const [ax, ay, bx, by] of sprigs) for (let n = 0; n < 5; n++) { const t = rnd(); blob(ax + (bx - ax) * t, ay + (by - ay) * t, 9 + rnd() * 17, 0.35 + rnd() * 0.65); }
  for (let x = 20; x < 500; x += 18) blob(x, 128, 24, 0.6 + rnd() * 0.4);
  const tex = new THREE.CanvasTexture(colour); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return { colour: tex, mask: new THREE.CanvasTexture(mask) };
}

/** A tree 1 unit tall: trunk plus whorls of drooping boughs. */
function conifer(seed, simple = false) {
  let k = 0; const rnd = () => hash(k++, seed, 9);
  const pos = [], nor = [], uv = [], shade = [], idx = [];
  const vert = (p, n, u, v, s) => { pos.push(...p); nor.push(...n); uv.push(u, v); shade.push(s); return pos.length / 3 - 1; };
  for (let i = 0; i < 6; i++) { // trunk (uv outside 0..1 marks it as bark)
    const a = i / 6 * Math.PI * 2, n = [Math.cos(a), 0, Math.sin(a)];
    vert([n[0] * 0.022, -0.03, n[2] * 0.022], n, -1, 0, 0.8); vert([n[0] * 0.004, 0.96, n[2] * 0.004], n, -1, 0, 0.8);
  }
  for (let i = 0; i < 6; i++) { const a = i * 2, b = (i + 1) % 6 * 2; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const bough = (yaw, y, len, lift, droop, width, s) => {
    const c = Math.cos(yaw), z = Math.sin(yaw), rows = [];
    const spans = simple ? 1 : 2;
    for (let i = 0; i <= spans; i++) {
      const t = i / spans, r = len * t, h = y + lift * len * t - droop * len * t * t, w = width * len * (i === spans ? 0.55 : 1) * (simple ? 1.45 : 1);
      const n = [c * 0.55, 0.83, z * 0.55], at = (side, dy) => [c * r - z * w * side, h + dy, z * r + c * w * side];
      rows.push([vert(at(-1, -w * 0.45), n, t, 0, s), vert(at(0, 0), n, t, 0.5, s), vert(at(1, -w * 0.45), n, t, 1, s)]);
    }
    for (let i = 0; i < spans; i++) for (let j = 0; j < 2; j++) { const a = rows[i][j], b = rows[i + 1][j]; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  };
  const tiers = simple ? 11 + seed : 21 + seed * 3, girth = [0.2, 0.17, 0.235][seed];
  for (let t = 0; t < tiers; t++) {
    const f = t / tiers, y = 0.08 + 0.87 * f, len = girth * (1 - f) ** 0.8 + 0.018, n = (simple ? 4 : 5) - (f > 0.7 ? 1 : 0);
    for (let b = 0; b < n; b++) bough((b + rnd() * 0.6) / n * Math.PI * 2 + t * 2.4, y + (rnd() - 0.5) * 0.025, len * (0.75 + rnd() * 0.4), 0.05 + f * 0.35, 0.3 + rnd() * 0.25 - f * 0.1, 0.4, 0.55 + 0.45 * f + rnd() * 0.15);
  }
  for (let b = 0; b < 4; b++) bough(b * 1.57, 0.93, 0.055, 1.3, 0.1, 0.4, 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aShade', new THREE.Float32BufferAttribute(shade, 1)); g.setIndex(idx);
  return g;
}

const SNOW = 'vec3(0.72, 0.78, 0.88)';

export function createTreeModels(renderer, nearRange) {
  const nearby = { value: nearRange };
  const tex = boughTextures(), shapes = [conifer(0), conifer(1), conifer(2)], simple = [conifer(0, true), conifer(1, true), conifer(2, true)];

  const near = new THREE.MeshLambertMaterial({ map: tex.colour, alphaTest: 0.45, side: THREE.DoubleSide });
  near.onBeforeCompile = sh => {
    sh.uniforms.snowMask = { value: tex.mask };
    sh.vertexShader = 'attribute float aShade; attribute float aSnow; varying float vShade; varying float vSnow;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvShade = aShade; vSnow = aSnow;');
    sh.fragmentShader = 'uniform sampler2D snowMask; varying float vShade; varying float vSnow;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `
        if (vMapUv.x < -0.5) diffuseColor.rgb = vec3(0.045, 0.032, 0.025);
        else {
          diffuseColor *= texture2D(map, vMapUv); diffuseColor.rgb *= vShade;
          float cover = smoothstep(1.0 - vSnow, 1.12 - vSnow, texture2D(snowMask, vMapUv).r);
          diffuseColor.rgb = mix(diffuseColor.rgb, ${SNOW} * (0.55 + 0.45 * vShade), cover);
          diffuseColor.a = max(diffuseColor.a, cover * 0.9 * step(0.1, texture2D(map, vMapUv).a));
        }`)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); // light both faces like the outside of the crown
  };
  const nearDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex.colour, alphaTest: 0.45 });

  // Far trees are two triangles showing a picture of the near model; take those pictures now.
  const W = 192, H = 384, cam = new THREE.OrthographicCamera(-0.25, 0.25, 1, 0, 0.1, 10); cam.position.set(0, 0, 3);
  const flat = bake => new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { map: { value: tex.colour }, snowMask: { value: tex.mask } },
    vertexShader: 'attribute float aShade; varying vec2 vUv; varying float vShade; varying float vDepth; void main() { vUv = uv; vShade = aShade; vDepth = position.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D map, snowMask; varying vec2 vUv; varying float vShade; varying float vDepth;
      void main() {
        bool bark = vUv.x < -0.5; vec4 t = texture2D(map, vUv);
        if (!bark && t.a < 0.3) discard;
        float ao = vShade * (0.8 + 1.4 * max(vDepth, -0.14));
        ${bake === 'colour' ? 'gl_FragColor = vec4(bark ? vec3(0.045, 0.032, 0.025) : t.rgb * ao * 1.45, 1.0);' : 'gl_FragColor = vec4(bark ? 0.0 : texture2D(snowMask, vUv).r, clamp(ao, 0.0, 1.0), 0.0, 1.0);'}
      }`,
  });
  const clearColour = renderer.getClearColor(new THREE.Color()), clearAlpha = renderer.getClearAlpha(), materials = [flat('colour'), flat('mask')];
  renderer.setClearColor(0x0a120c, 0);
  const billboards = shapes.map(shape => {
    const [colour, mask] = materials.map(material => {
      const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
      const scene = new THREE.Scene(); scene.add(new THREE.Mesh(shape, material));
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); return rt.texture;
    });
    const material = new THREE.MeshLambertMaterial({ map: colour, alphaTest: 0.35 });
    material.onBeforeCompile = sh => {
      sh.uniforms.snowMask = { value: mask }; sh.uniforms.nearby = nearby;
      sh.vertexShader = 'uniform float nearby; attribute float aSnow; varying float vSnow;\n' + sh.vertexShader
        .replace('#include <beginnormal_vertex>', `vec3 toCam = cameraPosition - instanceMatrix[3].xyz; vec2 face = normalize(toCam.xz);
          vec3 objectNormal = normalize(vec3(face.x * 0.55 + face.y * position.x * 2.5, 0.8, face.y * 0.55 - face.x * position.x * 2.5));`)
        .replace('#include <begin_vertex>', 'vec3 transformed = vec3(face.y * position.x, position.y, -face.x * position.x) * step(nearby, length(toCam.xz)); vSnow = aSnow;')
        .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalMatrix * objectNormal;');
      sh.fragmentShader = 'uniform sampler2D snowMask; varying float vSnow;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
        diffuseColor *= texture2D(map, vMapUv); vec2 info = texture2D(snowMask, vMapUv).rg;
        float cover = smoothstep(1.0 - vSnow, 1.12 - vSnow, info.r);
        diffuseColor.rgb = mix(diffuseColor.rgb, ${SNOW} * (0.55 + 0.45 * info.g), cover);`)
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
    };
    const quad = new THREE.PlaneGeometry(0.5, 1).translate(0, 0.5, 0);
    return { quad, material };
  });
  renderer.setRenderTarget(null); renderer.setClearColor(clearColour, clearAlpha);
  return { shapes, simple, near, nearDepth, billboards };
}
