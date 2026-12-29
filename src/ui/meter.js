// Shows the frame rate, and trades a little sharpness for smoothness only if the machine cannot hold 30 fps.
export function createMeter(renderer, el) {
  const most = renderer.getPixelRatio(), least = Math.min(most, 1.1); // never drop so far that it looks blocky
  let last = performance.now(), times = [], good = 0;
  // long frames are caused by the frame before them, so remember what that one did
  let before = null, seen = null, quiet = 30, spikes = 0, worst = '';
  const counts = () => [renderer.info.programs?.length || 0, renderer.info.memory.textures, renderer.info.memory.geometries];
  const some = (n, what) => n > 0 ? `, ${n} new ${what}${n > 1 ? 's' : ''}` : '';
  function watch(gap, work) {
    if (gap > 80 && gap < 3000 && !quiet && before && !document.hidden) {
      const [shaders, textures, shapes] = before.added, { logic, draw } = before.work;
      spikes++;
      worst = `${gap.toFixed(0)} ms: ${draw > logic ? `drawing ${draw.toFixed(0)}` : `game code ${logic.toFixed(0)}`} ms${some(shaders, 'shader')}${some(textures, 'texture')}${shapes > 20 ? some(shapes, 'mesh') : ''}${Math.max(draw, logic) < gap * 0.4 ? ', mostly outside the game (browser or computer)' : ''}`;
      console.warn('lag spike', worst);
    }
    if (quiet) quiet--;
    const now = counts(); before = work && { work, added: now.map((n, i) => n - (seen || now)[i]) }; seen = now;
  }
  return {
    /** Skip the next few frames: dropping in loads a whole new area on purpose. */
    hush() { quiet = Math.max(quiet, 3); },
    frame(now, work) {
      watch(now - last, work);
      times.push(now - last); last = now;
      const total = times.reduce((a, b) => a + b, 0); if (total < 1500) return;
      const sorted = [...times].sort((a, b) => a - b), fps = times.length * 1000 / total, slow = sorted[Math.floor(sorted.length * 0.95)];
      let ratio = renderer.getPixelRatio();
      if (fps < 32 && ratio > least) { ratio = Math.max(least, ratio - 0.15); good = 0; }
      else if (fps > 50 && ratio < most && ++good > 3) { ratio = Math.min(most, ratio + 0.15); good = 0; }
      if (ratio !== renderer.getPixelRatio()) renderer.setPixelRatio(ratio);
      el.textContent = `${fps.toFixed(0)} fps · slowest ${slow.toFixed(0)} ms · sharpness ${Math.round(ratio / most * 100)}%${spikes ? ` · ${spikes} spike${spikes > 1 ? 's' : ''}, last ${worst}` : ''}`;
      times = [];
    },
  };
}
