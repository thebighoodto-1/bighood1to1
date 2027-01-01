// Renderer, light and camera, and how light behaves on every surface: sun through the air, blue sky, snow throwing light back up.
import * as THREE from 'three';
import { airColour, airThickness, sunColour, BRIGHT } from './world/meadows/atmosphere.js';
import { conditions } from './world/meadows/conditions.js';
import { patchShadows, createShadows } from './shadows.js';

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
  // reflections come from the sky picture, but soft light only from the hemisphere above, or it would be counted twice
  C.lights_fragment_maps = C.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', '');
}

export function createScene(inPark) {
  if (!inPark) { patchAir(); patchShadows(); patchLight(); }
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xa9c4e4);
  scene.fog = inPark ? new THREE.Fog(0xa9c4e4, 80, 400) : new THREE.FogExp2(0xb8cbe4, 0.0001);
  const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, inPark ? 0.2 : 0.7, inPark ? 1000 : 60000);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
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
