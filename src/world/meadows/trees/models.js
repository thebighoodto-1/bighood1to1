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
    for (let n = 0; n < 130; n++) {
      const t = rnd(), x = ax + (bx - ax) * t, y = ay + (by - ay) * t, a = along + (rnd() < 0.5 ? -1 : 1) * (0.6 + rnd() * 0.7), l = 7 + rnd() * 12;
      g.strokeStyle = `hsl(${112 + rnd() * 40},${16 + rnd() * 18}%,${13 + rnd() * 21}%)`; g.lineWidth = 2 + rnd() * 1.3;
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
      const at = (side, dy) => [c * r - z * w * side, h + dy, z * r + c * w * side];
      const n = [c * (0.35 + 0.55 * t), 0.62, z * (0.35 + 0.55 * t)];
      rows.push([vert(at(-1, -w * 0.45), [n[0] - z * 0.4, n[1], n[2] + c * 0.4], t, 0, s * (0.62 + 0.38 * t)), vert(at(0, 0), n, t, 0.5, s * (0.55 + 0.45 * t)), vert(at(1, -w * 0.45), [n[0] + z * 0.4, n[1], n[2] - c * 0.4], t, 1, s * (0.62 + 0.38 * t))]);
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

// Detail levels overlap and swap pixel by pixel (screen-door dithering), so there is never a pop.
export const FULL_IN = 30, FULL_OUT = 42, NEAR_IN = 90, NEAR_OUT = 100;
const DITHER = 'float h = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (h >= vFade.x || h < vFade.y) discard;';
const TINT = `float one = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
  vTint = mix(vec3(0.82, 0.92, 0.96), vec3(1.16, 1.08, 0.86), one) * (0.82 + 0.36 * fract(one * 7.13));`;

export function createTreeModels(renderer) {
  const tex = boughTextures(), shapes = [conifer(0), conifer(1), conifer(2)], simple = [conifer(0, true), conifer(1, true), conifer(2, true)];

  const nearMaterial = (fadeIn, fadeOut) => {
    const near = new THREE.MeshLambertMaterial({ map: tex.colour, alphaTest: 0.42, side: THREE.DoubleSide });
    near.customProgramCacheKey = () => `tree${fadeIn}${fadeOut}`;
    near.onBeforeCompile = sh => {
      sh.vertexShader = 'attribute float aShade; varying float vShade; varying vec3 vTint; varying vec2 vFade; varying float vClose;\n' + sh.vertexShader
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vShade = aShade; ${TINT}
          float d = length(cameraPosition.xz - instanceMatrix[3].xz);
          vFade = vec2(${fadeIn}, ${fadeOut});`)
        .replace('#include <project_vertex>', '#include <project_vertex>\nvClose = -mvPosition.z;');
      sh.fragmentShader = 'varying float vShade; varying vec3 vTint; varying vec2 vFade; varying float vClose;\n' + sh.fragmentShader
        .replace('#include <map_fragment>', `
          ${DITHER}
          if (vClose < 1.2 + 3.0 * h) discard; // boughs melt away instead of filling the lens
          if (vMapUv.x < -0.5) diffuseColor.rgb = vec3(0.045, 0.032, 0.025);
          else { diffuseColor *= texture2D(map, vMapUv); diffuseColor.rgb *= vShade * vTint * 1.7; }`)
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); // light both faces like the outside of the crown
    };
    return near;
  };
  const near = nearMaterial('1.01', `smoothstep(${FULL_IN}.0, ${FULL_OUT}.0, d)`);
  const mid = nearMaterial(`smoothstep(${FULL_IN}.0, ${FULL_OUT}.0, d)`, `smoothstep(${NEAR_IN}.0, ${NEAR_OUT}.0, d)`);
  const nearDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex.colour, alphaTest: 0.42 });

  // Far trees are two triangles showing a picture of the near model; take those pictures now.
  const W = 256, H = 512, cam = new THREE.OrthographicCamera(-0.25, 0.25, 1, 0, 0.1, 10); cam.position.set(0, 0, 3);
  const flat = () => new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { map: { value: tex.colour } },
    vertexShader: 'attribute float aShade; varying vec2 vUv; varying float vShade; varying float vDepth; void main() { vUv = uv; vShade = aShade; vDepth = position.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vShade; varying float vDepth;
      void main() {
        bool bark = vUv.x < -0.5; vec4 t = texture2D(map, vUv);
        if (!bark && t.a < 0.3) discard;
        float ao = vShade * (0.95 + 1.1 * max(vDepth, -0.14));
        gl_FragColor = vec4(bark ? vec3(0.045, 0.032, 0.025) : t.rgb * ao * 1.9, 1.0);
      }`,
  });
  // (fragment shader reads only the colour picture)
  const clearColour = renderer.getClearColor(new THREE.Color()), clearAlpha = renderer.getClearAlpha(), material0 = flat();
  renderer.setClearColor(0x0a120c, 0);
  const billboards = shapes.map(shape => {
    const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    const scene = new THREE.Scene(); scene.add(new THREE.Mesh(shape, material0));
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam);
    rt.texture.anisotropy = 8;
    const material = new THREE.MeshLambertMaterial({ map: rt.texture, alphaToCoverage: true });
    material.onBeforeCompile = sh => {
      sh.vertexShader = 'attribute float aRank; varying vec3 vTint; varying vec2 vFade;\n' + sh.vertexShader
        .replace('#include <beginnormal_vertex>', `vec3 toCam = cameraPosition - instanceMatrix[3].xyz; vec2 face = normalize(toCam.xz);
          vec3 objectNormal = normalize(vec3(face.x * 0.7 + face.y * position.x * 2.6, 0.62, face.y * 0.7 - face.x * position.x * 2.6));`)
        .replace('#include <begin_vertex>', `float d = length(toCam.xz); ${TINT}
          // the thinned-out ones dissolve well before the coarser squares take over, and the rest fill out to cover for them
          float gone = max(aRank > 0.26 ? smoothstep(400.0, 630.0, d) : aRank > 0.07 ? smoothstep(1700.0, 2400.0, d) : 0.0, smoothstep(3800.0, 5600.0, d));
          vFade = vec2(smoothstep(${NEAR_IN}.0, ${NEAR_OUT}.0, d), 0.0);
          float wide = 1.0 + 0.45 * smoothstep(420.0, 800.0, d) + 0.5 * smoothstep(1800.0, 2600.0, d);
          vec3 transformed = vec3(face.y * position.x * wide, position.y, -face.x * position.x * wide) * step(${NEAR_IN}.0, d) * (1.0 - gone);`)
        .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalMatrix * objectNormal;');
      sh.fragmentShader = 'varying vec3 vTint; varying vec2 vFade; float treeEdge;\n' + sh.fragmentShader
        .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a = treeEdge; // coverage for smooth edges')
        .replace('#include <map_fragment>', `
        ${DITHER}
        vec4 tree = texture2D(map, vMapUv);
        vec2 dx = dFdx(vMapUv * vec2(256.0, 512.0)), dy = dFdy(vMapUv * vec2(256.0, 512.0));
        float level = max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy))));
        float a = tree.a * (1.0 + 0.22 * level); // small mip levels thin out; put the body back
        float edge = clamp((a - 0.35) / max(fwidth(a), 0.001) + 0.5, 0.0, 1.0);
        if (edge < 0.01) discard;
        vec3 leaf = tree.rgb / max(tree.a, 0.25); // undo the darkening from averaging with empty texels
        float tiers = 0.82 + 0.36 * smoothstep(0.2, 0.8, fract(vMapUv.y * 9.0 + vTint.r * 7.0 + abs(vMapUv.x - 0.5) * 3.0));
        treeEdge = edge; diffuseColor = vec4(leaf * vTint * mix(1.0, tiers * (0.75 + 0.45 * vMapUv.y), smoothstep(0.5, 2.5, level)), edge);`)
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
    };
    const quad = new THREE.PlaneGeometry(0.5, 1).translate(0, 0.5, 0);
    return { quad, material };
  });
  renderer.setRenderTarget(null); renderer.setClearColor(clearColour, clearAlpha);
  return { shapes, simple, near, mid, nearDepth, billboards };
}
