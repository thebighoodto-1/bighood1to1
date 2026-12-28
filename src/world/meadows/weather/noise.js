// A tiling block of 3D noise: the raw material the cloud volumes are carved from. R = soft lumps, G = billows (cells).
import * as THREE from 'three';
import { hash } from '../trees/forest.js';

const N = 64;
export function createNoise3D() {
  const wrap = (v, p) => ((v % p) + p) % p, fade = t => t * t * (3 - 2 * t), at = (x, y, z, p, k) => hash(wrap(x, p) + wrap(z, p) * 131, wrap(y, p), k);
  const value = (x, y, z, p) => {
    const i = Math.floor(x), j = Math.floor(y), l = Math.floor(z), u = fade(x - i), v = fade(y - j), w = fade(z - l), mix = (a, b, t) => a + (b - a) * t;
    const face = d => mix(mix(at(i, j, l + d, p, 1), at(i + 1, j, l + d, p, 1), u), mix(at(i, j + 1, l + d, p, 1), at(i + 1, j + 1, l + d, p, 1), u), v);
    return mix(face(0), face(1), w);
  };
  const cells = p => { // one feature point per cell; nearest distance gives round billows
    const pts = new Float32Array(p * p * p * 3); for (let i = 0; i < pts.length; i++) pts[i] = hash(i, p, 7);
    return (x, y, z) => {
      const i = Math.floor(x), j = Math.floor(y), l = Math.floor(z); let best = 9;
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) {
        const k = (wrap(i + a, p) + p * (wrap(j + b, p) + p * wrap(l + c, p))) * 3, dx = i + a + pts[k] - x, dy = j + b + pts[k + 1] - y, dz = l + c + pts[k + 2] - z;
        best = Math.min(best, dx * dx + dy * dy + dz * dz);
      }
      return 1 - Math.min(1, Math.sqrt(best));
    };
  };
  const c4 = cells(4), c8 = cells(8), data = new Uint8Array(N * N * N * 2);
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (x + N * (y + N * z)) * 2, u = x / N, v = y / N, w = z / N;
    data[i] = 255 * (value(u * 4, v * 4, w * 4, 4) * 0.55 + value(u * 8, v * 8, w * 8, 8) * 0.3 + value(u * 16, v * 16, w * 16, 16) * 0.15);
    data[i + 1] = 255 * (c4(u * 4, v * 4, w * 4) * 0.65 + c8(u * 8, v * 8, w * 8) * 0.35);
  }
  const t = new THREE.Data3DTexture(data, N, N, N); t.format = THREE.RGFormat; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
