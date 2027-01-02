// The screen while the mountain loads: a picture of Mt. Hood taken in the game itself, and how far along we are.
// Loading is heavy work on the page's own thread, so step() lets the browser paint before the next stretch of it.
const painted = () => new Promise(go => { const late = setTimeout(go, 90); requestAnimationFrame(() => setTimeout(() => { clearTimeout(late); go(); })); }); // (a hidden tab never paints: go on anyway)

export function createLoading(el) {
  const say = el.querySelector('#stage'), bar = el.querySelector('#bar i'), much = el.querySelector('#much');
  const show = (text, part) => { say.textContent = text; much.textContent = `${Math.round(part * 100)}%`; bar.style.transform = `scaleX(${part})`; };
  return {
    show,
    /** Say what comes next (part = how much is done, 0..1) and wait until it can be seen. */
    step(text, part) { show(text, part); return painted(); },
    done() { show('Ready', 1); el.classList.add('gone'); setTimeout(() => { el.hidden = true; }, 1100); },
    fail(why) { el.hidden = false; el.classList.remove('gone'); el.classList.add('failed'); say.textContent = 'Could not start: ' + why; },
  };
}
