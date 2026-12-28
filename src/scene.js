// Renderer, sky, light and camera.
import * as THREE from 'three';
import { AIR, scatter, display, sunColour } from './world/meadows/atmosphere.js';

/** Direction to the sun: a low winter afternoon, so bumps and tracks throw shadows. */
export const SUN = new THREE.Vector3(-0.55, 0.52, 0.66).normalize();

/** Aerial perspective on every surface that takes fog: light lost on the way is replaced by light the air scatters in,
 * colour by colour, so near ridges turn blue and the farthest melt into the horizon sky. */
function aerialScattering() {
  const C = THREE.ShaderChunk, s = [SUN.x, SUN.y, SUN.z], flat = Math.hypot(s[0], s[2]);
  const vec = v => `vec3(${v.map(n => n.toFixed(5)).join(', ')})`;
  // the sky's own colour along the horizon: towards the sun, to the side, and away from it
  const [to, side, away] = [0, Math.PI / 2, Math.PI].map(a => display(scatter([Math.cos(a), 0.035, Math.sin(a)], [flat, s[1], 0])).map(v => v ** 2.2));
  // air thickness per metre: molecules (boosted so it reads at game scale) plus grey haze
  const beta = AIR.BETA_R.map(b => b * 5 + 0.000045); // clear air; the weather's fog density adds cloud and snow on top
  C.fog_pars_vertex += '\n#ifdef USE_FOG\n varying vec3 vFogRay;\n#endif';
  C.fog_vertex += '\n#ifdef USE_FOG\n vFogRay = mvPosition.xyz * mat3(viewMatrix);\n#endif';
  C.fog_pars_fragment += '\n#ifdef USE_FOG\n varying vec3 vFogRay;\n#endif';
  C.fog_fragment = `#ifdef USE_FOG
    float path = length(vFogRay);
    float rise = vFogRay.y / 1800.0; // the air thins with height, so peaks stay clearer than valleys
    float thin = exp(-max(cameraPosition.y - 200.0, -400.0) / 1800.0) * (abs(rise) > 0.001 ? (1.0 - exp(-rise)) / rise : 1.0);
    float murk = max(fogDensity - 0.0001, 0.0), grey = clamp(murk / 0.0003, 0.0, 1.0);
    vec3 kept = exp(-(${vec(beta)} + murk) * max(path - 100.0 * (1.0 - grey), 0.0) * mix(clamp(thin, 0.15, 1.6), 1.0, grey));
    vec2 look = normalize(vFogRay.xz + 1e-5);
    float toSun = dot(look, ${`vec2(${(s[0] / flat).toFixed(5)}, ${(s[2] / flat).toFixed(5)})`});
    vec3 air = toSun > 0.0 ? mix(${vec(side)}, ${vec(to)}, toSun * toSun) : mix(${vec(side)}, ${vec(away)}, -toSun);
    air = mix(air, pow(fogColor, vec3(2.2)), grey); // fogColor arrives as display colour
    gl_FragColor.rgb = pow(pow(max(gl_FragColor.rgb, 0.0), vec3(2.2)) * kept + air * (1.0 - kept), vec3(1.0 / 2.2));
  #endif`;
}

export function createScene(inPark) {
  if (!inPark) aerialScattering();
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xa9c4e4);
  scene.fog = inPark ? new THREE.Fog(0xa9c4e4, 80, 400) : new THREE.FogExp2(0xb8cbe4, 0.0001);
  const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, inPark ? 0.2 : 0.7, inPark ? 1000 : 60000);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(innerWidth, innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if (!inPark) { renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0; }
  document.body.prepend(renderer.domElement);
  scene.add(new THREE.HemisphereLight(inPark ? 0xdcebff : 0x86ade8, inPark ? 0x8090a8 : 0x98a4bc, inPark ? 1.4 : 1.1)); // blue sky above, snow bounce below
  const sun = new THREE.DirectionalLight(inPark ? 0xfff0dd : 0xffead0, inPark ? 1.8 : 3.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const half = inPark ? 15 : 45; Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, far: 200 }); sun.shadow.normalBias = 0.04; scene.add(sun, sun.target);
  if (!inPark) sun.color.setRGB(...sunColour([SUN.x, SUN.y, SUN.z]));
  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
  return { scene, camera, renderer, sun };
}
