// Shows the frame rate, and trades a little sharpness for smoothness only if the machine cannot hold 30 fps. A sharpness that
// proved too much is not tried again: climbing back to it every few seconds is what kept tipping one player's computer over.
// When the graphics card suddenly slows down, stall.js rests it first: that is not the sharpness's fault, so it costs none.
import { createStall } from './stall.js';

const AWAY = 1000, SETTLE = 10000; // ms: a longer gap means the tab was hidden; the first seconds are no test of the machine

/** How long the graphics card works on a frame, where the browser will tell. Measures a frame now and then; answers arrive later. */
function cardTimer(gl) {
  const ext = gl?.getExtension?.('EXT_disjoint_timer_query_webgl2'); let asked = null, open = false, n = 0, ms = null;
  return { /** The newest answer, once. */ take() { const v = ms; ms = null; return v; },
    begin() {
      if (!ext) return;
      if (asked && gl.getQueryParameter(asked, gl.QUERY_RESULT_AVAILABLE)) { if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) ms = gl.getQueryParameter(asked, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(asked); asked = null; }
      if (!asked && ++n % 2 === 0) { asked = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, asked); open = true; }
    },
    end() { if (open) { gl.endQuery(ext.TIME_ELAPSED_EXT); open = false; } } };
}
const cardName = gl => { try { const e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; } catch { return ''; } };

/** rest(ms) makes the game draw nothing for that long. */
export function createMeter(renderer, el, rest = () => {}) {
  const most = renderer.getPixelRatio(), least = Math.min(most, 1.1); // never drop so far that it looks blocky
  const gl = renderer.getContext?.(), card = cardTimer(gl), name = cardName(gl); let cap = most, before = null, resting = false;
  const stall = createStall(ms => { quiet = Math.max(quiet, 3); rest(ms); });
  let last = performance.now(), times = [], good = 0, age = 0;
  // long frames are caused by the frame before them, so remember what that one did
  let prior = null, seen = null, quiet = 30, spikes = 0, worst = '';
  const counts = () => [renderer.info.programs?.length || 0, renderer.info.memory.textures, renderer.info.memory.geometries];
  const some = (n, what) => n > 0 ? `, ${n} new ${what}${n > 1 ? 's' : ''}` : '';
  function watch(gap, work) {
    if (gap > 80 && gap < 3000 && !quiet && prior && !document.hidden) {
      const [shaders, textures, shapes] = prior.added, { logic, draw } = prior.work;
      spikes++;
      worst = `${gap.toFixed(0)} ms: ${draw > logic ? `drawing ${draw.toFixed(0)}` : `game code ${logic.toFixed(0)}`} ms${some(shaders, 'shader')}${some(textures, 'texture')}${shapes > 20 ? some(shapes, 'mesh') : ''}${Math.max(draw, logic) < gap * 0.4 ? ', mostly outside the game (browser or computer)' : ''}`;
      console.warn('lag spike', worst);
    }
    if (quiet) quiet--;
    const now = counts(); prior = work && { work, added: now.map((n, i) => n - (seen || now)[i]) }; seen = now;
  }
  return {
    /** Skip the next few frames: dropping in loads a whole new area on purpose. */
    hush() { quiet = Math.max(quiet, 3); stall.clear(); },
    /** Draw through this, so the graphics card's share can be timed. */
    draw(fn) { card.begin(); fn(); card.end(); },
    frame(now, work) {
      const gap = now - last; watch(gap, work); last = now;
      const taken = card.take();
      if (gap > AWAY) { times = []; good = 0; stall.clear(); return; } // you were in another tab: that says nothing about the machine
      if (resting) { resting = false; return; } // the rest itself
      const what = document.hidden ? '' : stall.frame(now, gap, taken);
      if (what === 'rest') { before ??= { ratio: renderer.getPixelRatio(), cap }; resting = true; }
      if (what === 'helped' && before) { cap = before.cap; if (before.ratio > renderer.getPixelRatio()) renderer.setPixelRatio(before.ratio); } // sharpness lost to the slowdown comes back
      if (what === 'helped') before = null;
      if (what) { times = []; good = 0; if (what !== 'rest') console.warn(stall.line); }
      if (stall.busy) return;
      times.push(gap); age += gap;
      const total = times.reduce((a, b) => a + b, 0); if (total < 1500) return;
      const sorted = [...times].sort((a, b) => a - b), fps = times.length * 1000 / total, slow = sorted[Math.floor(sorted.length * 0.95)];
      let ratio = renderer.getPixelRatio();
      if (fps < 32 && ratio > least) { if (age > SETTLE) cap = Math.max(least, ratio - 0.15); ratio = Math.max(least, ratio - 0.15); good = 0; }
      else if (fps > 50 && ratio < cap && ++good > 3) { ratio = Math.min(cap, ratio + 0.15); good = 0; }
      if (ratio !== renderer.getPixelRatio()) renderer.setPixelRatio(ratio);
      el.textContent = `${fps.toFixed(0)} fps · slowest ${slow.toFixed(0)} ms · sharpness ${Math.round(ratio / most * 100)}%${spikes ? ` · ${spikes} spike${spikes > 1 ? 's' : ''}, last ${worst}` : ''}${stall.line ? `\n${stall.line}${name ? ` · ${name}` : ''}` : ''}`;
      times = [];
    },
  };
}
