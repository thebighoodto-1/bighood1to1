// A picture of the runs laid over the mountain for the snow shader, and a quick "which run am I on?".
// Per texel: metres across the run, +groomed or -tracked-out, and the sine and cosine of the distance down it.
import * as THREE from 'three';

const SIZE = 2048, CELL = 96;
const blank = new THREE.DataTexture(new Uint16Array(4), 1, 1, THREE.RGBAFormat, THREE.HalfFloatType); blank.needsUpdate = true;
export const PACKED = 4; // stretches of trodden snow at the old stations (ramps, loading mats): no loose powder, no rock showing. Ends of each, then half its width
export const runUniforms = { runMap: { value: blank }, runBox: { value: new THREE.Vector4(0, 0, 0, 0) }, packed: { value: Array.from({ length: PACKED }, () => new THREE.Vector4()) }, packedHalf: { value: new Array(PACKED).fill(-99) } };

export function createRunMap(world, runs) {
  const g = world.core, step = Math.max(g.x1 - g.x0, g.z1 - g.z0) / SIZE, data = new Uint16Array(SIZE * SIZE * 4), weight = new Float32Array(SIZE * SIZE);
  const half = THREE.DataUtils.toHalfFloat, buckets = new Map();
  for (const run of runs) {
    let along = 0;
    for (let i = 1; i < run.line.length; i++) {
      const [ax, az] = run.line[i - 1], [bx, bz] = run.line[i], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz); if (!l) continue;
      const seg = { ax, az, dx, dz, l, run };
      for (let a = Math.floor((Math.min(ax, bx) - run.half) / CELL); a <= Math.floor((Math.max(ax, bx) + run.half) / CELL); a++)
        for (let b = Math.floor((Math.min(az, bz) - run.half) / CELL); b <= Math.floor((Math.max(az, bz) + run.half) / CELL); b++) { const k = a + ',' + b; (buckets.get(k) || buckets.set(k, []).get(k)).push(seg); }
      if (run.level !== 'double') { // double blacks stay untouched snow
        const col = v => Math.max(1, Math.min(SIZE - 2, Math.round((v - g.x0) / step))), row = v => Math.max(1, Math.min(SIZE - 2, Math.round((v - g.z0) / step)));
        for (let r = row(Math.min(az, bz) - run.half); r <= row(Math.max(az, bz) + run.half); r++) for (let c = col(Math.min(ax, bx) - run.half); c <= col(Math.max(ax, bx) + run.half); c++) {
          const px = g.x0 + (c + 0.5) * step - ax, pz = g.z0 + (r + 0.5) * step - az, t = Math.max(0, Math.min(1, (px * dx + pz * dz) / (l * l)));
          const d = Math.hypot(px - dx * t, pz - dz * t), w = Math.min(1, (run.half - d) / 3); if (w <= 0) continue;
          const k = r * SIZE + c, was = weight[k], mine = run.groomed ? 2 + w : w; // groomed wins where runs cross
          if (mine <= was) continue;
          weight[k] = mine;
          const s = along + t * l; data.set([half((pz * dx - px * dz) / l), half(run.groomed ? w : -w), half(Math.sin(s * 0.33)), half(Math.cos(s * 0.33))], k * 4);
        }
      }
      along += l;
    }
  }
  const map = new THREE.DataTexture(data, SIZE, SIZE, THREE.RGBAFormat, THREE.HalfFloatType); map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true;
  (world.packed || []).slice(0, PACKED).forEach((p, i) => { runUniforms.packed.value[i].set(...p.a, ...p.b); runUniforms.packedHalf.value[i] = p.half; });
  runUniforms.runMap.value = map; runUniforms.runBox.value.set(g.x0, g.z0, 1 / (step * SIZE), 1 / (step * SIZE));
  return {
    /** The run under this spot, or null. Groomed runs win where two cross. */
    at(x, z) {
      let best = null, score = Infinity;
      for (const { ax, az, dx, dz, l, run } of buckets.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) || []) {
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (l * l))), d = Math.hypot(x - ax - dx * t, z - az - dz * t) / run.half;
        if (d <= 1 && d - (run.groomed ? 2 : 0) < score) { score = d - (run.groomed ? 2 : 0); best = run; }
      }
      return best;
    },
  };
}
