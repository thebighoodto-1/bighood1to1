/** Optional mapped lifts, runs and woodland (made by /bake/osm.html). Null until the file is uploaded. */
export async function loadOsm(base) {
  try { const r = await fetch(base + 'meadows-osm.json'); return r.ok ? await r.json() : null; } catch { return null; }
}
