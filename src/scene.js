// Renderer, sky, light and camera.
import * as THREE from 'three';

export function createScene(inPark) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xa9c4e4);
  scene.fog = inPark ? new THREE.Fog(0xa9c4e4, 80, 400) : new THREE.Fog(0xa9c4e4, 1500, 30000);
  const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.2, inPark ? 1000 : 60000);
  const renderer = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: !inPark });
  renderer.setSize(innerWidth, innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true;
  document.body.prepend(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xdcebff, 0x8090a8, inPark ? 1.4 : 1.1));
  const sun = new THREE.DirectionalLight(0xfff0dd, inPark ? 1.8 : 2.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const half = inPark ? 15 : 45; Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, far: 200 }); sun.shadow.normalBias = 0.04; scene.add(sun, sun.target);
  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
  return { scene, camera, renderer, sun };
}
