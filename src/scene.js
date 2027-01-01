// Renderer, light and camera, and how light behaves on every surface: sun through the air, blue sky, snow throwing light back up.
import * as THREE from 'three';
import { airColour, airThickness, sunColour, BRIGHT } from './world/meadows/atmosphere.js';
import { conditions } from './world/meadows/conditions.js';
import { patchShadows, createShadows } from './shadows.js';
import { world } from './world/current.js';
import { bakeGroundLight } from './world/meadows/groundLight.js';

/** Direction to the sun. */
export const SUN = new THREE.Vector3(...conditions.sun);
const num = n => n.toFixed(7), vec = v => `vec3(${v.map(num).join(', ')})`;

/** Film response: gentle in the shade, rolling off softly in sunlit snow so it keeps its shape. Colours do not skew. */
const FILM = `vec3 film(vec3 c) { c = max(c, 0.0); return 1.0 - exp(-c * (c * 0.55 + 1.0) * ${num(BRIGHT)}); }`;

/** Aerial perspective: light lost on the way is replaced by light the air scatters in, colour by colour, so near ridges turn
 *  blue and the farthest melt into the horizon sky. Worked out in real light, before the film response, like the sky itself. */
function patchAir() {
  const C = THREE.ShaderChunk, flat = Math.hypot(SUN.x, SUN.z), [to, side, away] = [0, Math.PI / 2, Math.PI].map(a => airColour(a, conditions));
  C.fog_pars_vertex += '\n#ifdef USE_FOG\n varying vec3 vFogRay;\n#endif';
  C.fog_vertex += '\n#ifdef USE_FOG\n vFogRay = mvPosition.xyz * mat3(viewMatrix);\n#endif';
  C.fog_pars_fragment += `\n#ifdef USE_FOG
    varying vec3 vFogRay;
    vec3 throughAir(vec3 light) {
      float path = length(vFogRay), rise = vFogRay.y / 1800.0; // the air thins with height, so peaks stay clearer than valleys
      float thin = exp(-max(cameraPosition.y - 200.0, -400.0) / 1800.0) * (abs(rise) > 0.001 ? (1.0 - exp(-rise)) / rise : 1.0);
      vec3 kept = exp(-${vec(airThickness(conditions))} * max(path - ${conditions.snow ? '0.0' : '100.0'}, 0.0) * clamp(thin, 0.15, 1.6));
      float toSun = dot(normalize(vFogRay.xz + 1e-5), vec2(${num(SUN.x / flat)}, ${num(SUN.z / flat)}));
      return light * kept + (toSun > 0.0 ? mix(${vec(side)}, ${vec(to)}, toSun * toSun) : mix(${vec(side)}, ${vec(away)}, -toSun)) * (1.0 - kept);
    }
  #endif`;
  C.fog_fragment = '';
  C.tonemapping_fragment = `#ifdef USE_FOG
    gl_FragColor.rgb = throughAir(gl_FragColor.rgb);
  #endif\n` + C.tonemapping_fragment;
  C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `${FILM}\nvec3 CustomToneMapping(vec3 color) { return film(color * toneMappingExposure); }`);
}

// the mountain's own shadow and the sky in view: fine where the lifts are, coarse out to the edge (see groundLight.js)
const WIDE = 30720, pictures = [1536, 768].map(n => { const t = new THREE.DataTexture(new Uint16Array(n * n * 4), n, n, THREE.RGBAFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; return t; });
/** Work them out. Call once the ground is final and before anything is drawn. */
export function bakeLight(cover) {
  const g = world.core, half = THREE.DataUtils.toHalfFloat;
  for (const [t, x, z, size] of [[pictures[0], g.x0, g.z0, g.x1 - g.x0], [pictures[1], -WIDE / 2, -WIDE / 2, WIDE]]) {
    const a = bakeGroundLight(world.height, conditions.sun, x, z, size, t.image.width, cover), d = t.image.data; for (let i = 0; i < a.length; i++) d[i] = half(a[i]); t.needsUpdate = true;
  }
}
function patchGround() {
  const C = THREE.ShaderChunk, g = world.core;
  for (const name of ['standard', 'physical', 'lambert', 'phong']) THREE.ShaderLib[name].uniforms.groundLight = { value: pictures };
  const look = `uniform highp sampler2D groundLight[2];
    vec4 groundAt(vec2 p) { vec2 a = (p - vec2(${num(g.x0)}, ${num(g.z0)})) / ${num(g.x1 - g.x0)}, e = abs(a - 0.5); return max(e.x, e.y) < 0.498 ? textureLod(groundLight[0], a, 0.0) : textureLod(groundLight[1], p / ${num(WIDE)} + 0.5, 0.0); }`, lit = '#if defined(USE_FOG) && (defined(STANDARD) || defined(LAMBERT) || defined(PHONG))\n';
  // things ask once per corner; the snow defines OWN_GROUND and asks once per pixel
  C.fog_pars_vertex += `\n${lit}#ifndef OWN_GROUND\n varying vec2 vGround; ${look}\n#endif\n#endif`;
  C.fog_vertex += `\n${lit}#ifndef OWN_GROUND
    { vec3 at = vFogRay + cameraPosition; vec4 g = groundAt(at.xz); float up = max(at.y - g.g, 0.0); vGround = vec2(smoothstep(-g.b, g.b, up - g.r), mix(g.a, 1.0, clamp(up / 25.0, 0.0, 1.0))); }
  #endif\n#endif`;
  C.fog_pars_fragment += `\n${lit}#ifdef OWN_GROUND\n ${look}\n#else\n varying vec2 vGround;\n#define SUNLIT vGround.x\n#define SKYSEEN vGround.y\n#endif\n#endif`;
}

/** Sun (with every shadow picture applied), then light from the whole sky and from the snow all round. */
function patchLight() {
  const C = THREE.ShaderChunk;
  C.lights_fragment_begin = C.lights_fragment_begin.replace(/#if \( NUM_DIR_LIGHTS > 0 \)[\s\S]*?#pragma unroll_loop_end\s*#endif/, `
    #if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
      getDirectionalLightInfo( directionalLights[ 0 ], directLight );
      #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 2
        if (receiveShadow) directLight.color *= sunShadow();
      #endif
      #ifdef SUNLIT
        directLight.color *= SUNLIT;
      #endif
      RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
    #endif`);
  // the sky is brighter round the sun, so even the shade has a light side and a dark side
  C.lights_fragment_begin = C.lights_fragment_begin.replace('irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );', `irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal )
      #if NUM_DIR_LIGHTS > 0
        * (1.0 + 0.22 * dot(geometryNormal, directionalLights[ 0 ].direction))
      #endif
      ;`);
  C.lights_fragment_begin += `\n#if defined(SKYSEEN) && defined(RE_IndirectDiffuse)\n irradiance *= SKYSEEN * (0.85 + 0.15 * SUNLIT);\n#endif`; // (less comes back up from snow that is in shade)
  // reflections come from the sky picture, but soft light only from the hemisphere above, or it would be counted twice
  C.lights_fragment_maps = C.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', '') + `\n#if defined(SKYSEEN) && defined(RE_IndirectSpecular)\n radiance *= SKYSEEN;\n#endif`;
}

export function createScene(inPark) {
  if (!inPark) { patchAir(); patchGround(); patchShadows(); patchLight(); }
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xa9c4e4);
  scene.fog = inPark ? new THREE.Fog(0xa9c4e4, 80, 400) : new THREE.FogExp2(0xb8cbe4, 0.0001);
  const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, inPark ? 0.2 : 0.7, inPark ? 1000 : 60000);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); renderer.domElement.style.background = '#000'; // soft edges leave the canvas slightly see-through: on a white page they would glow
  renderer.setSize(innerWidth, innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.prepend(renderer.domElement);
  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
  if (!inPark) {
    renderer.toneMapping = THREE.CustomToneMapping;
    const sky = new THREE.HemisphereLight(); sky.color.setRGB(...conditions.sky); sky.groundColor.setRGB(...conditions.bounce); scene.add(sky);
    return { scene, camera, renderer, shadows: createShadows(renderer, scene, camera, new THREE.Color().setRGB(...sunColour(conditions.sun)), conditions.direct, conditions.sun) };
  }
  scene.add(new THREE.HemisphereLight(0xdcebff, 0x8090a8, 1.4));
  const sun = new THREE.DirectionalLight(0xfff0dd, 1.8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, far: 200 }); sun.shadow.normalBias = 0.04; scene.add(sun, sun.target);
  const toSun = SUN.clone().multiplyScalar(90);
  return { scene, camera, renderer, shadows: { update(at) { sun.target.position.copy(at); sun.position.copy(at).add(toSun); }, refresh() {} } };
}
