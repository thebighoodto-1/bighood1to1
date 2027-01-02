// A small slider for the line speed, on screen only while you are riding a chair. Each lift keeps what you set.
import { speedOf, speedUnit } from './words.js';

export function createLiftSpeed() {
  const el = document.createElement('div'); el.id = 'lift-speed'; el.hidden = true;
  el.innerHTML = '<b></b><input type="range" min="0.25" max="4" step="0.25" aria-label="Lift speed"><button type="button">Normal</button>';
  document.body.append(el);
  const [label, slider, normal] = el.children;
  let lift = null;
  const show = () => { slider.value = lift.goal; label.textContent = `Lift speed ${lift.goal}× · ${speedOf(lift.line.spec.speed * lift.goal)} ${speedUnit()}`; };
  slider.oninput = () => { lift.goal = +slider.value; show(); };
  normal.onclick = () => { lift.goal = 1; show(); normal.blur(); };
  for (const type of ['pointerup', 'change']) slider.addEventListener(type, () => slider.blur()); // keep the arrow keys for skiing
  return {
    /** Call every frame with the lift you are sitting on, or null. */
    follow(riding) {
      if (riding === lift) return;
      lift = riding; el.hidden = !lift; if (lift) show();
    },
  };
}
