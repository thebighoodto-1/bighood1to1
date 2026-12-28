// Renderer, sky, light and camera.
import * as THREE from 'three';
import { HAZE } from './world/meadows/sky.js';

/** Direction to the sun: a low winter afternoon, so bumps and tracks throw shadows. */
export const SUN = new THREE.Vector3(-0.55, 0.52, 0.66).normalize();

/** Distance haze that is blue away from the sun and glows warm towards it, on every surface that takes fog. */
function aerialHaze() {
  const C = THREE.ShaderChunk, sun = `vec3(${SUN.x.toFixed(4)}, ${SUN.y.toFixed(4)}, ${SUN.z.toFixed(4)})`;
  C.fog_pars_vertex += '\n#ifdef USE_FOG\n varying vec3 vFogRay;\n#endif';
  C.fog_vertex += '\n#ifdef USE_FOG\n vFogRay = mvPosition.xyz * mat3(viewMatrix);\n#endif';
  C.fog_pars_fragment += '\n#ifdef USE_FOG\n varying vec3 vFogRay;\n#endif';
  // thickens steadily with distance: near ridges turn blue first, the farthest fade into the pale horizon
  C.fog_fragment = `#ifdef USE_FOG
    float thick = 1.0 - exp(-fogDensity * max(vFogDepth - 120.0, 0.0));
    vec3 air = mix(vec3(0.38, 0.55, 0.84), fogColor, smoothstep(0.45, 0.97, thick));
    air += vec3(0.24, 0.14, 0.04) * pow(max(dot(normalize(vFogRay), ${sun}), 0.0), 6.0);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, air, thick);
  #endif`;
}

export function createScene(inPark) {
  if (!inPark) aerialHaze();
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xa9c4e4);
  scene.fog = inPark ? new THREE.Fog(0xa9c4e4, 80, 400) : new THREE.FogExp2(HAZE, 0.00024);
  const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, inPark ? 0.2 : 0.7, inPark ? 1000 : 60000);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(innerWidth, innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if (!inPark) { renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0; }
  document.body.prepend(renderer.domElement);
  scene.add(new THREE.HemisphereLight(inPark ? 0xdcebff : 0x86ade8, inPark ? 0x8090a8 : 0x98a4bc, inPark ? 1.4 : 1.1)); // blue sky above, snow bounce below
  const sun = new THREE.DirectionalLight(inPark ? 0xfff0dd : 0xffead0, inPark ? 1.8 : 3.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const half = inPark ? 15 : 45; Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, far: 200 }); sun.shadow.normalBias = 0.04; scene.add(sun, sun.target);
  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
  return { scene, camera, renderer, sun };
}
