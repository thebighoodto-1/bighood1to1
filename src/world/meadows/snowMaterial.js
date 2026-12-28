// What the ground looks like, painted per pixel: wind-textured snow, glitter, banded rock and forest floor.
import * as THREE from 'three';
import { shadeUniforms } from './trees/shade.js';

const noiseMap = (() => {
  const data = new Uint8Array(256 * 256); let s = 1;
  for (let i = 0; i < data.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; data[i] = s >>> 24; }
  const t = new THREE.DataTexture(data, 256, 256, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
})();

/** powder = shared deformation state; patch = true for the fine mesh that the skis dent. */
export function createSnowMaterial(sunDir, powder, patch = false, cut = false) {
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  material.customProgramCacheKey = () => (patch ? 'powder' : cut ? 'cut' : 'ground');
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, powder.uniforms, shadeUniforms, { noiseMap: { value: noiseMap } });
    shader.uniforms.sunDir = { value: sunDir.clone().normalize() };
    const dent = `uniform sampler2D deformMap; uniform vec4 hole;
      float fade(vec2 p) { return smoothstep(0.0, 5.0, min(min(p.x - hole.x, hole.z - p.x), min(p.y - hole.y, hole.w - p.y))); }
      float dent(vec2 p) { return (texture2D(deformMap, p / 64.0).r * 255.0 - 128.0) * 0.004; }
    `;
    shader.vertexShader = dent + 'attribute float aLit; varying float vLit; attribute float aWood; varying float vWood; varying vec3 vAt; varying vec3 vUpN;\n' +
      shader.vertexShader
        .replace('#include <beginnormal_vertex>', patch ? `
          vec2 world = position.xz + centre, at = position.xz * 2.0 + 49.0;
          float ground = lay(at);
          vec3 objectNormal = normalize(vec3(lay(at - vec2(2.0, 0.0)) - lay(at + vec2(2.0, 0.0)), 2.0, lay(at - vec2(0.0, 2.0)) - lay(at + vec2(0.0, 2.0))));` : '#include <beginnormal_vertex>')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${patch ? 'transformed = vec3(world.x, ground + (dent(world) + 0.3) * fade(world), world.y);' : ''}
        vAt = transformed; vUpN = objectNormal; vLit = aLit; vWood = aWood;`);
    if (patch) shader.vertexShader = `uniform sampler2D heightMap; uniform vec2 centre;
      float lay(vec2 p) { // smooth lookup of the ground height picture
        ivec2 i = ivec2(clamp(p, 0.0, 97.999)); vec2 f = clamp(p, 0.0, 97.999) - vec2(i);
        return mix(mix(texelFetch(heightMap, i, 0).r, texelFetch(heightMap, i + ivec2(1, 0), 0).r, f.x), mix(texelFetch(heightMap, i + ivec2(0, 1), 0).r, texelFetch(heightMap, i + ivec2(1, 1), 0).r, f.x), f.y);
      }
    ` + shader.vertexShader;
    shader.fragmentShader = dent + `uniform sampler2D treeShade; uniform vec4 shadeBox; uniform vec2 shadeFocus; uniform vec3 sunDir; varying float vWood; varying float vLit; varying vec3 vAt; varying vec3 vUpN;
      float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      uniform sampler2D noiseMap; // the same value noise as before, read from a picture instead of computed
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); return textureLod(noiseMap, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 256.0, 0.0).r; }
      // small relief in the snow surface: wind ripples, lumps and grain (metres)
      float relief(vec2 p, float far) {
        vec2 w = vec2(p.x * 0.8 + p.y * 0.6, p.y * 0.8 - p.x * 0.6);
        float h = 0.0;
        if (far < 400.0) h += noise(w * vec2(0.22, 0.75)) * 0.16 * (1.0 - smoothstep(60.0, 400.0, far));
        if (far < 90.0) h += noise(p * 1.7) * 0.05 * (1.0 - smoothstep(20.0, 90.0, far));
        if (far < 25.0) h += noise(p * 9.0) * 0.008 * (1.0 - smoothstep(5.0, 25.0, far));
        return h;
      }
      float rockAmount() { float wob = noise(vAt.xz * 0.07) * 0.6 + noise(vAt.xz * 0.45) * 0.4; return 1.0 - smoothstep(0.66, 0.77, vUpN.y - (wob - 0.5) * 0.2); }
    ` + shader.fragmentShader
      .replace('#include <color_fragment>', `
        ${!cut ? '' : 'if (vAt.x > hole.x && vAt.x < hole.z && vAt.z > hole.y && vAt.z < hole.w) discard;'}
        float far = length(vViewPosition);
        float rock = rockAmount();
        vec3 snow = mix(vec3(0.76, 0.82, 0.92), vec3(0.88, 0.91, 0.96), noise(vAt.xz * 0.018) * 0.7 + noise(vAt.xz * 0.11) * 0.3);
        float grain = 1.0 - smoothstep(60.0, 350.0, far);
        float strata = noise(vec2(vAt.y * 0.35 + noise(vAt.xz * 0.02) * 6.0, 1.0)) * 0.6 + mix(0.5, noise(vAt.xz * 0.6 + vAt.y * 0.4), grain) * 0.4;
        vec3 stone = mix(vec3(0.045, 0.04, 0.04), vec3(0.23, 0.19, 0.16), strata);
        stone = mix(stone, snow, mix(0.3, smoothstep(0.62, 0.85, noise(vAt.xz * 1.3 + vAt.y * 2.1)), grain) * 0.8); // snow caught on ledges
        diffuseColor.rgb = mix(snow, stone, rock);
        // distant forest: beyond the last detailed trees the ground itself carries the canopy, clumped like tree crowns
        float wood = vWood * smoothstep(450.0, 1500.0, far) * (1.0 - rock);
        if (wood > 0.001) {
          float crowns = mix(noise(vAt.xz / 13.0) * 0.6 + noise(vAt.xz / 5.0) * 0.4, 0.5, smoothstep(1500.0, 4500.0, far)); // evens out before it can shimmer
          float patchy = noise(vAt.xz / 90.0);
          vec3 canopy = mix(vec3(0.018, 0.045, 0.045), vec3(0.06, 0.105, 0.095), patchy);
          diffuseColor.rgb = mix(diffuseColor.rgb, canopy, clamp(wood * (0.55 + 0.9 * smoothstep(0.25, 0.75, crowns)), 0.0, 0.93));
        }
        diffuseColor.rgb *= mix(vec3(0.68, 0.76, 0.90), vec3(1.0), vLit); // blue shade cast by the mountain
        vec2 su = (vAt.xz - shadeBox.xy) / shadeBox.z;
        float inside = shadeBox.w * smoothstep(0.0, 0.08, min(min(su.x, su.y), min(1.0 - su.x, 1.0 - su.y)));
        float under = textureLod(treeShade, su, 0.0).r * inside * smoothstep(30.0, 44.0, max(abs(vAt.x - shadeFocus.x), abs(vAt.z - shadeFocus.y))); // nearer than this the shadow map does it
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.50, 0.62, 0.86), under);
        ${patch ? 'diffuseColor.rgb *= mix(vec3(1.0), vec3(0.72, 0.81, 0.97), clamp(-dent(vAt.xz) * 3.0, 0.0, 1.0) * fade(vAt.xz)); // packed blue inside the trench' : ''}`)
      .replace('#include <normal_fragment_maps>', `
        {
          float e = 0.04 + far * 0.002, h0 = relief(vAt.xz, far);
          vec3 bump = vec3(h0 - relief(vAt.xz + vec2(e, 0.0), far), 0.0, h0 - relief(vAt.xz + vec2(0.0, e), far)) / e * (1.0 - rock) * 1.35;
          bump += vec3(noise(vAt.xz * 0.9 + vAt.y) - 0.5, noise(vAt.xz * 1.4) - 0.5, noise(vAt.zx * 1.1 - vAt.y) - 0.5) * rock * 1.6;
          ${patch ? `vec2 dx = vec2(0.1, 0.0), dz = vec2(0.0, 0.1);
          bump += vec3(dent(vAt.xz - dx) - dent(vAt.xz + dx), 0.0, dent(vAt.xz - dz) - dent(vAt.xz + dz)) / 0.2 * 1.3 * fade(vAt.xz);` : ''}
          normal = normalize(normal + (viewMatrix * vec4(bump, 0.0)).xyz);
        }`)
      .replace('#include <emissivemap_fragment>', `
        { // single flakes catching the sun
          vec2 cell = floor(vAt.xz * 38.0);
          vec3 flake = normalize(vec3(hash(cell) - 0.5, 0.45, hash(cell + 17.0) - 0.5));
          vec3 toEye = normalize(cameraPosition - vAt);
          float glint = pow(max(dot(reflect(-sunDir, flake), toEye), 0.0), 260.0) * (1.0 - smoothstep(8.0, 45.0, far)) * (1.0 - rock) * vLit;
          totalEmissiveRadiance += vec3(glint * 1.6);
        }`);
  };
  return material;
}
