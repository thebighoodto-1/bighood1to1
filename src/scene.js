// Renderer, sky, light and camera.
import * as THREE from 'three';
import { HAZE } from './world/meadows/sky.js';

/** Direction to the sun: a low winter afternoon, so bumps and tracks throw shadows. */
export const SUN = new THREE.Vector3(-0.55, 0.52, 0.66).normalize();

export function createScene(inPark) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xa9c4e4);
  scene.fog = inPark ? new THREE.Fog(0xa9c4e4, 80, 400) : new THREE.FogExp2(HAZE, 0.000065);
  const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, inPark ? 0.2 : 0.7, inPark ? 1000 : 60000);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(innerWidth, innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if (!inPark) { renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; }
  document.body.prepend(renderer.domElement);
  scene.add(new THREE.HemisphereLight(inPark ? 0xdcebff : 0x9fc0f5, 0x8090a8, inPark ? 1.4 : 1.05));
  const sun = new THREE.DirectionalLight(inPark ? 0xfff0dd : 0xffe8c8, inPark ? 1.8 : 2.9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const half = inPark ? 15 : 45; Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, far: 200 }); sun.shadow.normalBias = 0.04; scene.add(sun, sun.target);
  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
  return { scene, camera, renderer, sun };
}
