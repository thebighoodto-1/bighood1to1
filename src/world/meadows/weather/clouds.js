// Volumetric clouds: each sky direction is marched through a slab of 3D density, lit by the sun with self-shadowing.
// The dome of directions is drawn a strip per frame and cross-faded, so it costs little and stays smooth.
import * as THREE from 'three';
import { createNoise3D } from './noise.js';

const W = 1024, H = 320, STRIPS = 20;
export function createClouds(renderer, sunDir) {
  const uniforms = {
    noise: { value: createNoise3D() }, sunDir: { value: sunDir.clone().normalize() }, eye: { value: new THREE.Vector3() }, drift: { value: new THREE.Vector2() },
    cover: { value: 0.3 }, thick: { value: 1 }, base: { value: 1500 }, depth: { value: 900 }, sunLight: { value: new THREE.Color() }, skyLight: { value: new THREE.Color() }, horizon: { value: new THREE.Color() },
  };
  const material = new THREE.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `precision highp sampler3D; uniform sampler3D noise; uniform vec3 sunDir, eye, sunLight, skyLight, horizon; uniform vec2 drift; uniform float cover, thick, base, depth; varying vec2 vUv;
      float density(vec3 p, bool detail) {
        float h = (p.y - base) / depth; if (h <= 0.0 || h >= 1.0) return 0.0;
        vec3 q = vec3(p.x + drift.x, p.y, p.z + drift.y);
        float patches = texture(noise, q / 23000.0 + 0.37).r; // where the weather is thick and where it breaks
        vec2 n = texture(noise, q / 6500.0).rg;
        float shape = n.r * 0.55 + n.g * 0.45 + (patches - 0.5) * 0.7;
        float d = clamp((shape - (1.0 - cover)) * 2.6, 0.0, 1.0) * smoothstep(0.0, 0.12, h) * smoothstep(1.0, 0.4 + 0.3 * n.g, h);
        if (detail && d > 0.0) { vec2 f = texture(noise, q / 1300.0 + 0.11).rg; d = clamp(d - (1.0 - f.g * 0.7 - f.r * 0.3) * 0.45 * (1.0 - d), 0.0, 1.0); }
        return d * thick;
      }
      void main() {
        float az = vUv.x * 6.2831853, el = vUv.y * vUv.y * 1.5707963;
        vec3 ray = vec3(cos(el) * cos(az), sin(el), cos(el) * sin(az));
        float up = max(ray.y, 0.012), t0 = max(base - eye.y, 0.0) / up, t1 = min((base + depth - eye.y) / up, t0 + 14000.0);
        if (t0 > 60000.0) { gl_FragColor = vec4(0.0); return; }
        float mu = dot(ray, sunDir), g = 0.6, forward = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * mu, 1.5) * 0.25 + 0.55;
        float step = (t1 - t0) / 48.0, t = t0 + step * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453), clear = 1.0, far = 0.0; vec3 light = vec3(0.0);
        for (int i = 0; i < 48; i++) {
          vec3 p = eye + ray * t; float d = density(p, true);
          if (d > 0.003) {
            float shade = 0.0, ls = 70.0; vec3 q = p;
            for (int k = 0; k < 5; k++) { q += sunDir * ls; shade += density(q, false) * ls; ls *= 1.6; }
            float sun = max(exp(-shade * 0.012), exp(-shade * 0.003) * 0.3);
            vec3 lit = sunLight * sun * forward + skyLight * (0.45 + 0.55 * clamp((p.y - base) / depth, 0.0, 1.0));
            float keep = exp(-d * step * 0.009);
            light += lit * clear * (1.0 - keep); far += t * clear * (1.0 - keep); clear *= keep;
            if (clear < 0.02) break;
          }
          t += step;
        }
        float a = 1.0 - clear; if (a < 0.001) { gl_FragColor = vec4(0.0); return; }
        float haze = 1.0 - exp(-far / a / 32000.0); // distant cloud sinks into the horizon colour
        gl_FragColor = vec4(mix(light / a, horizon, haze) * a, a) * smoothstep(0.0, 0.035, ray.y);
      }`,
  });
  const scene = new THREE.Scene(), cam = new THREE.Camera(); const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material); quad.frustumCulled = false; scene.add(quad);
  const targets = [0, 1, 2].map(() => { const t = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false }); t.texture.wrapS = THREE.RepeatWrapping; return t; });
  let [older, newer, next] = targets, strip = 0;
  const draw = (target, y, height) => {
    const was = renderer.getRenderTarget();
    target.viewport.set(0, 0, W, H); target.scissor.set(0, y, W, height); target.scissorTest = true;
    renderer.setRenderTarget(target); renderer.render(scene, cam); renderer.setRenderTarget(was);
  };
  const shared = { from: { value: older.texture }, to: { value: newer.texture }, blend: { value: 0 }, grey: { value: new THREE.Color() }, murk: { value: 0 } };
  return {
    uniforms, shared,
    /** Fill all buffers at once (on loading, or after a jump in the weather). */
    prime() { for (const t of targets) draw(t, 0, H); strip = 0; },
    update(cameraPosition) {
      if (strip === 0) uniforms.eye.value.copy(cameraPosition);
      const h = H / STRIPS; draw(next, strip * h, h);
      if (++strip === STRIPS) { strip = 0; [older, newer, next] = [newer, next, older]; shared.from.value = older.texture; shared.to.value = newer.texture; }
      shared.blend.value = strip / STRIPS;
    },
  };
}
