// Reads the baked terrain files (made by /bake/): gzipped "MHT1" packs of square height tiles.
import { CONFIG } from '../../core/config.js';

export function decodeTile(bytes, n, base, scale) {
  const q = new Uint16Array(n * n), out = new Float32Array(n * n), y0 = base - CONFIG.origin.elevM;
  for (let r = 0, k = 0; r < n; r++) for (let c = 0; c < n; c++, k++) {
    const z = bytes[k] | (bytes[n * n + k] << 8), d = (z >>> 1) ^ -(z & 1);
    q[k] = d + (c ? q[k - 1] : 0) + (r ? q[k - n] : 0) - (c && r ? q[k - n - 1] : 0);
    out[k] = q[k] / scale + y0;
  }
  return out;
}
export function parsePack(u8) {
  if (String.fromCharCode(...u8.subarray(0, 4)) !== 'MHT1') throw new Error('not a terrain file');
  const len = new DataView(u8.buffer, u8.byteOffset).getUint32(4, true), head = JSON.parse(new TextDecoder().decode(u8.subarray(8, 8 + len)));
  let at = 8 + len;
  return head.tiles.map(t => {
    const size = t.n * t.n * 2, heights = decodeTile(u8.subarray(at, at + size), t.n, t.base, t.scale ?? head.scale);
    at += size; return { ...t, heights };
  });
}
export async function loadPacks(base, onProgress = () => {}) {
  const manifest = await (await fetch(base + 'terrain-manifest.json')).json();
  let done = 0; const tiles = [];
  await Promise.all(manifest.files.map(async file => {
    const res = await fetch(base + file); if (!res.ok) throw new Error(`${file}: HTTP ${res.status}`);
    let data = new Uint8Array(await res.arrayBuffer());
    if (data[0] === 0x1f && data[1] === 0x8b) data = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    tiles.push(...parsePack(data)); onProgress(++done, manifest.files.length);
  }));
  return tiles;
}
