// Draws the mountain as a quadtree of square chunks: 1 m detail close by, coarser with distance.
import * as THREE from 'three';

const SEG = 64, ROOT = 32768, KEEP = 700;
const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 });
material.onBeforeCompile = shader => { // snow and rock are painted per pixel from the slope and some noise
  shader.vertexShader = 'varying vec3 vAt; varying vec3 vUpN;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vUpN = normal;');
  shader.fragmentShader = `varying vec3 vAt; varying vec3 vUpN;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  ` + shader.fragmentShader.replace('#include <color_fragment>', `
    float wob = noise(vAt.xz * 0.07) * 0.6 + noise(vAt.xz * 0.45) * 0.4;
    float rock = smoothstep(0.30, 0.22, vUpN.y - 0.45 - (wob - 0.5) * 0.16); // bare rock shows where it is too steep to hold snow
    vec3 snow = mix(vec3(0.84, 0.87, 0.93), vec3(0.93, 0.94, 0.96), noise(vAt.xz * 0.02));
    snow *= 0.97 + 0.03 * noise(vAt.xz * 2.3);
    vec3 stone = mix(vec3(0.13, 0.12, 0.12), vec3(0.30, 0.27, 0.25), noise(vAt.xz * 0.3 + vAt.y * 0.2));
    diffuseColor.rgb = mix(snow, stone, rock);`);
};

export function buildMeadowsView(scene, world) {
  const [core, mid] = world.grids, h = world.height, cache = new Map(); let frame = 0;
  const overlaps = (g, x, z, s) => x < g.x1 && x + s > g.x0 && z < g.z1 && z + s > g.z0;
  const finest = (x, z, s) => overlaps(core, x, z, s) ? 64 : overlaps(mid, x, z, s) ? 256 : 1024; // no finer than the data

  function build(x, z, size) {
    const cell = size / SEG, N = SEG + 3, pos = new Float32Array(N * N * 3), nor = new Float32Array(N * N * 3), idx = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const skirt = r === 0 || c === 0 || r === N - 1 || c === N - 1;
      const px = x + Math.min(SEG, Math.max(0, c - 1)) * cell, pz = z + Math.min(SEG, Math.max(0, r - 1)) * cell, k = (r * N + c) * 3;
      const e = Math.max(cell, 1), nx = h(px - e, pz) - h(px + e, pz), ny = 2 * e, nz = h(px, pz - e) - h(px, pz + e), l = Math.hypot(nx, ny, nz);
      pos[k] = px; pos[k + 1] = h(px, pz) - (skirt ? 1 + cell * 2 : 0); pos[k + 2] = pz; // skirts hide the seams between detail levels
      nor[k] = nx / l; nor[k + 1] = ny / l; nor[k + 2] = nz / l;
    }
    for (let r = 0; r < N - 1; r++) for (let c = 0; c < N - 1; c++) { const a = r * N + c, b = a + N; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, material); m.receiveShadow = true; m.matrixAutoUpdate = false; m.visible = false; scene.add(m);
    return { m, used: 0 };
  }

  function update(cam, budget = 3) {
    frame++; const show = [];
    const get = (x, z, size, must) => {
      const key = `${x},${z},${size}`; let t = cache.get(key);
      if (!t && (must || budget > 0)) { budget--; cache.set(key, t = build(x, z, size)); }
      if (t) t.used = frame; return t;
    };
    const visit = (x, z, size, me) => {
      const dx = Math.max(x - cam.x, 0, cam.x - x - size), dz = Math.max(z - cam.z, 0, cam.z - z - size);
      const dy = Math.max(0, cam.y - h(cam.x, cam.z) - 100), dist = Math.hypot(dx, dy, dz);
      if (dist < size * 1.4 && size > finest(x, z, size)) {
        const s = size / 2, kids = [[x, z], [x + s, z], [x, z + s], [x + s, z + s]].map(([a, b]) => [a, b, get(a, b, s, false)]);
        if (kids.every(k => k[2])) { for (const [a, b, t] of kids) visit(a, b, s, t); return; } // else keep the parent until all four are ready
      }
      show.push(me);
    };
    visit(-ROOT / 2, -ROOT / 2, ROOT, get(-ROOT / 2, -ROOT / 2, ROOT, true));
    for (const t of cache.values()) t.m.visible = false;
    for (const t of show) t.m.visible = true;
    if (cache.size > KEEP) for (const [k, t] of cache) if (frame - t.used > 120) { scene.remove(t.m); t.m.geometry.dispose(); cache.delete(k); }
  }
  return { update, prime: cam => { for (let i = 0; i < 12; i++) update(cam, 1e9); } };
}
