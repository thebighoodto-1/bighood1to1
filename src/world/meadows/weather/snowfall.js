// Falling flakes in a box that travels with the camera.
import * as THREE from 'three';

const N = 9000, BOX = 50;
export function createSnowfall(scene) {
  const at = new Float32Array(N * 3); for (let i = 0; i < at.length; i++) at[i] = Math.random() * BOX;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3));
  const uniforms = { eye: { value: new THREE.Vector3() }, time: { value: 0 }, amount: { value: 0 }, wind: { value: new THREE.Vector2(1.5, 0.6) }, scale: { value: 600 } };
  const points = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: `uniform vec3 eye; uniform vec2 wind; uniform float time, amount, scale; varying float vSeen;
      void main() {
        float k = fract(position.x * 7.13 + position.z * 3.71);
        vec3 p = position + vec3(wind.x * time + sin(time * 1.3 + k * 40.0) * 0.4, -time * (1.0 + k), wind.y * time + cos(time + k * 50.0) * 0.4);
        p = mod(p - eye + ${BOX / 2}.0, ${BOX}.0) - ${BOX / 2}.0 + eye;
        vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = min(9.0, (0.03 + 0.025 * k) * scale / -mv.z);
        vSeen = step(k, amount) * smoothstep(0.5, 2.0, -mv.z) * (1.0 - smoothstep(18.0, ${BOX / 2}.0, -mv.z));
      }`,
    fragmentShader: 'varying float vSeen; void main() { float a = smoothstep(0.5, 0.15, length(gl_PointCoord - 0.5)) * vSeen; if (a < 0.02) discard; gl_FragColor = vec4(0.94, 0.96, 1.0, a * 0.85); }',
  }));
  points.frustumCulled = false; scene.add(points);
  return {
    update(eye, time, amount, height) { points.visible = amount > 0.01; uniforms.eye.value.copy(eye); uniforms.time.value = time; uniforms.amount.value = amount; uniforms.scale.value = height; },
  };
}
