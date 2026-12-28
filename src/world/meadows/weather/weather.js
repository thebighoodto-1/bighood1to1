// The weather changes by itself every few minutes (T skips ahead), easing between states: cloud, light, haze and snow.
import * as THREE from 'three';
import { createClouds } from './clouds.js';
import { createSnowfall } from './snowfall.js';
import { shadeUniforms } from '../trees/shade.js';

// cover/thick/base/depth shape the cloud layer (metres above the lodge); sun and sky scale the light; haze is the air's thickness
const STATES = [
  { name: 'Clear', cover: 0.24, thick: 0.8, base: 2000, depth: 700, sun: 1, sky: 1, haze: 0.0001, grey: 0xb8cbe4, snow: 0 },
  { name: 'Partly cloudy', cover: 0.46, thick: 1, base: 1500, depth: 1200, sun: 0.85, sky: 1.05, haze: 0.00012, grey: 0xb6c6dc, snow: 0 },
  { name: 'Overcast', cover: 0.86, thick: 1.1, base: 1200, depth: 900, sun: 0.28, sky: 1.35, haze: 0.00028, grey: 0xaab4c2, snow: 0 },
  { name: 'Snowing', cover: 0.95, thick: 1.3, base: 1000, depth: 900, sun: 0.14, sky: 1.35, haze: 0.0009, grey: 0xbac3cd, snow: 1 },
];
const KEYS = ['cover', 'thick', 'base', 'depth', 'sun', 'sky', 'haze', 'snow'];

export function createWeather({ scene, renderer, sun, sunDir }) {
  const clouds = createClouds(renderer, sunDir), flakes = createSnowfall(scene), hemisphere = scene.children.find(o => o.isHemisphereLight);
  const full = sun.intensity, ambient = hemisphere.intensity, colour = sun.color.clone(), goalGrey = new THREE.Color(), now = { ...STATES[1], grey: new THREE.Color(STATES[1].grey) };
  let index = 1, left = 150, time = 0, primed = false;
  const go = i => { index = i; left = 150 + Math.random() * 150; };
  return {
    clouds,
    get name() { return STATES[index].name; },
    get sunAmount() { return now.sun; },
    next() { go((index + 1) % STATES.length); },
    update(dt, camera) {
      time += dt; if ((left -= dt) <= 0) go(Math.max(0, Math.min(STATES.length - 1, index + (index === 0 ? 1 : index === 3 ? -1 : Math.random() < 0.5 ? -1 : 1))));
      const goal = STATES[index], ease = 1 - Math.exp(-dt / 7);
      for (const k of KEYS) now[k] += (goal[k] - now[k]) * ease;
      now.grey.lerp(goalGrey.set(goal.grey), ease);
      sun.intensity = full * now.sun; hemisphere.intensity = ambient * now.sky; scene.fog.density = now.haze; scene.fog.color.copy(now.grey);
      shadeUniforms.shadeBox.value.w = now.sun;
      clouds.shared.murk.value = Math.min(1, Math.max(0, (now.haze - 0.0001) / 0.0003));
      clouds.shared.grey.value.copy(now.grey).convertLinearToSRGB(); // the sky is painted in display colour
      const u = clouds.uniforms, dim = 0.35 + 0.65 * now.sun;
      u.cover.value = now.cover; u.thick.value = now.thick; u.base.value = now.base; u.depth.value = now.depth; u.drift.value.set(time * 14, time * 5);
      u.sunLight.value.copy(colour).multiplyScalar(0.62 * dim);
      u.skyLight.value.setRGB(0.42, 0.52, 0.68).lerp(goalGrey.setRGB(0.5, 0.53, 0.58), Math.min(1, now.cover)).multiplyScalar(0.55 + 0.45 * now.sun);
      u.horizon.value.setRGB(0.82, 0.87, 0.91).lerp(goalGrey.setRGB(0.66, 0.69, 0.74), 1 - now.sun);
      if (primed) clouds.update(camera.position); else { u.eye.value.copy(camera.position); clouds.prime(); primed = true; }
      flakes.update(camera.position, time, now.snow, renderer.domElement.height);
    },
  };
}
