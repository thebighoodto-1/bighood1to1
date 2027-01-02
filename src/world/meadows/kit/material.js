// One material for everything that is built. Each vertex says which surface it is made of, its tint, how much daylight
// reaches it and how much snow may lie on it, so a tower, a terminal or a lodge is one mesh and one draw.
import * as THREE from 'three';
import { conditions } from '../conditions.js';
import { paintLayers, layerIndex } from './surfaces.js';

let kit = null, stack = null;
const GLOW = { clear: 0.09, sunset: 0.3, night: 1.1, overcast: 0.5, storm: 0.62 }[conditions.name]; // lit windows barely show beside sunlit snow
export function textures() {
  if (stack) return stack;
  const { A, B, size, depth } = paintLayers();
  const make = (data, space) => { const t = new THREE.DataArrayTexture(data, size, size, depth); Object.assign(t, { format: THREE.RGBAFormat, type: THREE.UnsignedByteType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 4, colorSpace: space, needsUpdate: true }); return t; };
  return (stack = { kitA: { value: make(A, THREE.NoColorSpace) }, kitB: { value: make(B, THREE.NoColorSpace) } });
}
/** fat = true is for ropes: never thinner than about a pixel, but paler the more that thickens them, until they are gone; and one
 * calm dark grey from a distance, as strands and highlights smaller than a pixel would only flicker. */
export function builtMaterial(fat = false) {
  if (!fat && kit) return kit;
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, transparent: fat, depthWrite: !fat });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, textures());
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 tint; attribute vec4 wear; attribute vec2 uvm; varying vec3 vTint; varying vec3 vWear; varying vec2 vUvm; varying vec3 vAt; varying float vUp; flat varying float vLayer; ${fat ? 'varying float vRope;' : ''}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      vTint = tint.rgb; vLayer = floor(tint.a * 255.0 + 0.5); vWear = wear.rgb; vUvm = uvm; vec3 upN = objectNormal;
      #ifdef USE_INSTANCING
        upN = mat3(instanceMatrix) * upN; if (wear.a > 0.5) vUvm.y *= length(instanceMatrix[1].xyz); // tower tubes are stretched to length: the surface is not
      #endif
      #ifdef USE_INSTANCING_COLOR
        if (wear.b > 0.5) vTint *= instanceColor; // only the parts marked for it: jackets, tower tubes
      #endif
      upN = normalize(mat3(modelMatrix) * upN); vUp = upN.y;`)
      .replace('#include <color_vertex>', '')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vAt = position;
      ${fat ? '{ float real = wear.a * 0.1, away = distance(cameraPosition, (modelMatrix * vec4(position, 1.0)).xyz), drawn = max(real, away * 0.00048); transformed += normal * (drawn - real); vRope = pow(real / drawn, 0.62) * (1.0 - smoothstep(0.65, 1.0, away / (real > 0.015 ? 1300.0 : 420.0))); }' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2DArray kitA, kitB; varying vec3 vTint; varying vec3 vWear; varying vec2 vUvm; varying vec3 vAt; varying float vUp; flat varying float vLayer;
      float kitLight; ${fat ? 'varying float vRope;' : ''}`)
      .replace('#include <color_pars_fragment>', '').replace('#include <color_fragment>', '')
      .replace('#include <map_fragment>', `
      vec4 kA = texture(kitA, vec3(vUvm, vLayer)), kB = texture(kitB, vec3(vUvm, vLayer));
      if ((vLayer == ${layerIndex.grate}.0 || vLayer == ${layerIndex.net}.0) && kB.a < 0.4) discard;
      float patchy = texture(kitA, vec3(vAt.xz * 0.37 + vAt.y * 0.21, ${layerIndex.rock}.0)).g;
      float snowy = vWear.g * smoothstep(0.52, 0.7, vUp + (patchy - 0.5) * 0.7 + (vWear.g - 1.0) * 0.35);
      vec3 made = kA.rgb * kA.rgb * pow(vTint, vec3(2.2)) / 0.81; // the layers are painted around 0.9
      vec3 lamps = vec3(0.0); if (vLayer == ${layerIndex.room}.0) { lamps = made * ${GLOW.toFixed(3)}; made *= 0.07; } // rooms with the lights on
      ${conditions.night ? `if (vLayer == ${layerIndex.glass}.0 && vTint.r > 0.83) lamps = vTint.r > 0.99 ? 7.0 * pow(vTint, vec3(2.2)) : vec3(9.0, 8.3, 7.0); // the glass of a floodlight, in its own colour if it has one` : ''}
      ${fat ? 'diffuseColor.a = vRope;' : ''}
      diffuseColor.rgb = mix(made, vec3(0.775, 0.79, 0.805), snowy); kitLight = vWear.r;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(kA.a, 0.9, snowy);' + (fat ? ' float away = smoothstep(3.0, 14.0, length(vViewPosition)); roughnessFactor = mix(roughnessFactor, 1.0, away); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.045, 0.048, 0.052), away);' : ''))
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mix(kB.b, 0.0, snowy);' + (fat ? ' metalnessFactor *= 1.0 - away;' : ''))
      .replace('#include <normal_fragment_maps>', `
      { vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 st0 = dFdx(vUvm), st1 = dFdy(vUvm); // bumps, from how the texture lies on the screen
        vec3 q1p = cross(q1, normal), q0p = cross(normal, q0), T = q1p * st0.x + q0p * st1.x, Bt = q1p * st0.y + q0p * st1.y;
        float det = max(dot(T, T), dot(Bt, Bt)), k = det == 0.0 ? 0.0 : inversesqrt(det); vec2 b = (kB.rg * 2.0 - 1.0) * (1.0 - 0.7 * snowy);
        normal = normalize(T * (b.x * k) + Bt * (b.y * k) + normal * sqrt(max(0.05, 1.0 - dot(b, b)))); }${fat ? `
      normal = normalize(mix(normal, normalize(mat3(viewMatrix) * vec3(-0.35, 0.8, 0.45)), away));` : ''}`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += lamps;')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= kitLight; reflectedLight.indirectSpecular *= kitLight * kitLight;');
  };
  m.customProgramCacheKey = () => 'built' + fat;
  return fat ? m : (kit = m);
}
