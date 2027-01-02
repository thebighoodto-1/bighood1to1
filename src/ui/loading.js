// The screen while the mountain loads: painted views from the game itself (index.html picks five, style.css alone changes them), and how far along we are.
// Loading is heavy work on the page's own thread, so step() lets the browser paint before the next stretch of it.
// It always stays up for 20 s (the owner's choice), so every view gets its turn; the bar never runs ahead of that clock.
const LASTS = 20000, painted = () => new Promise(go => { const late = setTimeout(go, 90); requestAnimationFrame(() => setTimeout(() => { clearTimeout(late); go(); })); }); // (a hidden tab never paints: go on anyway)

export function createLoading(el) {
  const say = el.querySelector('#stage'), bar = el.querySelector('#bar i'), much = el.querySelector('#much'), began = performance.now(); let text = 'Getting ready', part = 0;
  const draw = () => { const shown = Math.min(part, (performance.now() - began) / LASTS); say.textContent = text; much.textContent = `${Math.round(shown * 100)}%`; bar.style.transform = `scaleX(${shown})`; };
  const show = (what, much) => { text = what; part = much; draw(); }, clock = setInterval(draw, 200);
  return {
    show,
    /** What is playing, or that the browser wants a click before it plays anything. */
    tune(song, blocked) { const t = el.querySelector('#tune'); t.textContent = blocked ? 'Click or press a key for music' : song ? `♪ ${song.name} by ${song.by}` : ''; t.classList.toggle('ask', blocked); },
    /** Say what comes next (part = how much is done, 0..1) and wait until it can be seen. */
    step(text, part) { show(text, part); return painted(); },
    /** Everything is loaded: wait out the rest of the 20 s, then give way to the game. */
    async done() {
      show('Ready, dropping in soon', 1); await new Promise(go => setTimeout(go, Math.max(0, began + LASTS - performance.now())));
      clearInterval(clock); draw(); el.classList.add('gone'); setTimeout(() => { el.hidden = true; el.querySelector('.views')?.remove(); }, 1100); // (the pictures are big: let their memory go)
    },
    fail(why) { clearInterval(clock); el.hidden = false; el.classList.remove('gone'); el.classList.add('failed'); say.textContent = 'Could not start: ' + why; },
  };
}
