// What you see while skiing: speed, height and run at the bottom left, a small map at the bottom right, tricks and hints in the
// middle only when there is something to say. Text is written only when it changes, and nothing blurs the picture behind it: both cost frames.
import { settings, onChoice } from './settings.js';
import { elevation, kept, LEVELS, mark, safe, speedOf, speedUnit, trick } from './words.js';

export const VERSION = 'v73';
const starter = map => `<kbd>A</kbd><kbd>D</kbd> steer <kbd>Space</kbd> jump <kbd>Shift</kbd> tuck ${map ? '<kbd>M</kbd> map ' : ''}<kbd>H</kbd> all controls`;
const keyed = text => text.replace(/^Press (\w+) to (\w)/, (_, k, c) => `<kbd>${k}</kbd> ${c.toUpperCase()}`); // "Press L to get on": the key, then what it does

export function createHud(el, world, { mini = null, fps = null } = {}) {
  el.innerHTML = `<div id="now"><div class="run"><span></span><div><b></b><small></small></div></div>
    <div class="stats"><div class="speed"><b>0</b><small></small></div>${world.core ? '<div><b>0</b><small>ft elevation</small></div>' : ''}</div></div>
    <div id="trick"><b></b><small></small></div><div id="hint"></div>`;
  const q = s => el.querySelector(s), last = new Map();
  const write = (node, html) => { if (node && last.get(node) !== html) { last.set(node, html); node.innerHTML = html; } };
  const sign = q('.run span'), name = q('.run b'), sub = q('.run small'), speed = q('.speed b'), unit = q('.speed small'), high = q('.stats > div:nth-child(2) b'), air = q('#trick'), hint = q('#hint');
  let shown, next, since = 0, best = 1, until = 0, flying = false, top = 0, played = 0, aboard = 0, before = performance.now(), readout = '';
  const place = (icon, title, text) => { write(sign, mark(icon)); write(name, title); write(sub, text); };
  const tell = () => { if (fps) fps.textContent = settings.perf ? `${VERSION} · ${readout}` : [VERSION, readout.split(' · ')[0]].filter(Boolean).join(' · '); };
  onChoice(() => { write(unit, speedUnit()); tell(); });
  return {
    /** The frame meter writes here: just the frame rate, or everything when the player asks for it in the menu. */
    readout: { set textContent(text) { readout = text; tell(); } },
    /** lift = { name, part } while riding; free = flying the free camera. */
    update(s, { lift = null, free = false } = {}) {
      const now = performance.now(); played += Math.min(200, now - before); before = now; aboard = lift ? aboard || now : 0;
      write(speed, String(speedOf(Math.hypot(...s.v)))); if (high) write(high, elevation(s.p[1]));
      if (s.run !== next) { next = s.run; since = now; } if (shown === undefined || now - since > 350) shown = next; // runs cross: do not flicker between them
      if (lift) place('lift', lift.name, `${Math.round(lift.part * 100)}% of the way up`);
      else if (shown) place(shown.level, safe(shown.name) || 'Unnamed run', `${LEVELS[shown.level].word} · ${kept(shown)}`);
      else place('off', world.core ? 'Off trail' : world.name, world.core ? world.name : 'Rails, boxes and jumps');
      // in the air, and for a moment after a clean landing
      if (!s.grounded && !lift && !s.crashed && s.air > 0.45) { flying = true; top = s.air; write(air.children[0], trick(s.spin, s.flip) || 'Air'); write(air.children[1], `${s.air.toFixed(1)} s`); until = now + 200; }
      else if (flying && (s.grounded || s.crashed || lift)) {
        flying = false; if (s.crashed || lift) until = 0;
        else { until = now + 2200; write(air.children[1], `${top.toFixed(1)} s in the air${top > best ? ' · your longest yet' : ''}`); best = Math.max(best, top); }
      }
      air.classList.toggle('on', now < until);
      const say = free ? 'Free camera: <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> fly <kbd>Enter</kbd> drop in here <kbd>F</kbd> back to your skier' : s.crashed ? '<kbd>R</kbd> Get up' : s.hint ? keyed(s.hint) : lift ? (now - aboard < 7000 ? '<kbd>Space</kbd> Hop off any time' : '') : played < 24000 ? starter(world.core) : '';
      if (say) write(hint, say); hint.classList.toggle('on', !!say);
      mini?.(s, now);
    },
  };
}
