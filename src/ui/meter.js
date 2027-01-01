// Shows the frame rate, and trades a little sharpness for smoothness only if the machine cannot hold 30 fps. A sharpness that
// proved too much is not tried again: climbing back to it every few seconds is what kept tipping one player's computer over.
// When a smooth game turns slow and stays slow, it says what changed (see `compare`) and tries to shake it loose: one player's game
// stuck at 13 fps until they left the tab and came back, then ran well at once. `cures` do by hand what leaving the tab does, one by
// one, and the one that works is remembered and named on screen.
const AWAY = 1000, SETTLE = 10000; // ms: a longer gap means the tab was hidden; the first seconds are no test of the machine

/** How long the graphics card works on a frame, where the browser will tell. Measures a frame now and then; answers arrive later. */
function cardTimer(gl) {
  const ext = gl?.getExtension?.('EXT_disjoint_timer_query_webgl2'); let asked = null, open = false, n = 0, ms = null;
  return { get ms() { return ms; },
    begin() {
      if (!ext) return;
      if (asked && gl.getQueryParameter(asked, gl.QUERY_RESULT_AVAILABLE)) { if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) ms = gl.getQueryParameter(asked, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(asked); asked = null; }
      if (!asked && ++n % 12 === 0) { asked = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, asked); open = true; }
    },
    end() { if (open) { gl.endQuery(ext.TIME_ELAPSED_EXT); open = false; } } };
}
/** A fixed bit of arithmetic, timed: it takes longer when the processor has been slowed down. */
function effort() { let best = Infinity; for (let k = 0; k < 3; k++) { const t = performance.now(); let v = 1.1; for (let i = 0; i < 60000; i++) v = Math.sqrt(v * 1.7 + i); best = Math.min(best, performance.now() - t + v * 0); } return best; }
const cardName = gl => { try { const e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; } catch { return ''; } };
/** One line: what was different once it had turned slow. */
const compare = (a, b, name) => `slowed from ${a.fps.toFixed(0)} to ${b.fps.toFixed(0)} fps: graphics card ${b.card == null ? 'not measured' : `${a.card?.toFixed(0) ?? '?'} → ${b.card.toFixed(0)} ms`}, game code ${a.logic.toFixed(0)} → ${b.logic.toFixed(0)} ms, sending ${a.draw.toFixed(0)} → ${b.draw.toFixed(0)} ms, processor at ${Math.round(Math.min(1, a.effort / b.effort) * 100)}%, sharpness ${Math.round(a.sharp * 100)} → ${Math.round(b.sharp * 100)}%, triangles ${(a.tris / 1e6).toFixed(1)} → ${(b.tris / 1e6).toFixed(1)} M${name ? `, ${name}` : ''}`;

/** cures = [{ name, run() }], mildest first. */
export function createMeter(renderer, el, cures = []) {
  const most = renderer.getPixelRatio(), least = Math.min(most, 1.1); // never drop so far that it looks blocky
  const gl = renderer.getContext?.(), card = cardTimer(gl); let cap = most, smooth = null, slowFor = 0, story = '', works = [], left = [...cures], tried = null, wait = 3, deaf = 0;
  let last = performance.now(), times = [], good = 0, age = 0;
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
    /** Draw through this, so the graphics card's share can be timed. */
    draw(fn) { card.begin(); fn(); card.end(); },
    frame(now, work) {
      const gap = now - last; watch(gap, work); last = now;
      if (now < deaf) return; // (a cure makes a hitch of its own)
      if (gap > AWAY) { times = []; works = []; good = 0; return; } // you were in another tab: that says nothing about the machine
      times.push(gap); if (work) works.push(work); age += gap;
      const total = times.reduce((a, b) => a + b, 0); if (total < 1500) return;
      const sorted = [...times].sort((a, b) => a - b), fps = times.length * 1000 / total, slow = sorted[Math.floor(sorted.length * 0.95)];
      let ratio = renderer.getPixelRatio();
      if (fps < 32 && ratio > least) { if (age > SETTLE) cap = Math.max(least, ratio - 0.15); ratio = Math.max(least, ratio - 0.15); good = 0; }
      else if (fps > 50 && ratio < cap && ++good > 3) { ratio = Math.min(cap, ratio + 0.15); good = 0; }
      if (ratio !== renderer.getPixelRatio()) renderer.setPixelRatio(ratio);
      const mean = k => works.reduce((a, w) => a + w[k], 0) / (works.length || 1), state = { fps, logic: mean('logic'), draw: mean('draw'), card: card.ms, effort: effort(), sharp: renderer.getPixelRatio() / most, tris: renderer.info.render?.triangles || 0 };
      if (fps > 28 && (!smooth || fps > smooth.fps * 0.7)) {
        if (tried) { story += `\nput right by: ${tried.name}`; console.warn('put right by', tried.name); cures = [tried, ...cures.filter(c => c !== tried)]; tried = null; wait = 2; }
        smooth = state; slowFor = 0; left = [...cures];
      }
      else if (smooth && fps < smooth.fps * 0.6) {
        if (++slowFor === wait) { story = compare(smooth, state, cardName(gl)); console.warn(story); } // (three windows: after sharpness has had its chance to help)
        if (slowFor >= wait && fps < 24) { tried = left.shift() || null; if (tried) { deaf = now + 900; tried.run(); } else if (cures.length && slowFor === wait + cures.length) story += '\nnothing tried here helped'; }
      }
      el.textContent = `${fps.toFixed(0)} fps · slowest ${slow.toFixed(0)} ms · sharpness ${Math.round(ratio / most * 100)}%${spikes ? ` · ${spikes} spike${spikes > 1 ? 's' : ''}, last ${worst}` : ''}${story ? `\n${story}` : ''}`;
      times = []; works = [];
    },
  };
}
