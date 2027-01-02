// Sends build jobs to the background thread. A few at a time, so newest wants are served soon.
export function createBuilder(world, osm, sun) {
  const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  const waiting = new Map(); let next = 0;
  worker.postMessage({ type: 'init', grids: world.grids, wilds: world.wilds, osm, sun: [sun.x, sun.y, sun.z] });
  worker.onmessage = ({ data }) => { const done = waiting.get(data.id); waiting.delete(data.id); done?.(data); };
  worker.onerror = e => console.error('builder:', e.message);
  return {
    /** Queue a job; false if the builder is already busy enough. */
    ask(job, done) { if (waiting.size >= 6) return false; waiting.set(++next, done); worker.postMessage({ ...job, id: next }); return true; },
  };
}
