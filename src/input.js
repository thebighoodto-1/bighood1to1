// Keyboard and gamepad. read() returns what the legs and arms are being asked to do, smoothed like a real movement.
export function createInput(onPress) {
  const keys = new Set();
  addEventListener('keydown', e => { if (!e.repeat) onPress(e.code); keys.add(e.code); if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  const axis = (a, b) => (keys.has(b) ? 1 : 0) - (keys.has(a) ? 1 : 0);
  const smooth = { lean: 0, fore: 0, twist: 0, flipIn: 0 };
  // Browsers also list pedals, wheels, adapters and some keyboards and mice as controllers. Only one laid out like a gamepad may
  // steer: anything else has missing or stuck sticks, which froze the game or pinned every control.
  const gamepad = () => [...(navigator.getGamepads?.() ?? [])].find(g => g && g.connected !== false && g.mapping === 'standard' && g.axes.length >= 4 && g.buttons.length >= 10);
  let start = true; // was the start button down last time? (one already down when first seen does not count as a press)
  return {
    read(dt) {
      const want = { lean: axis('KeyA', 'KeyD') * 0.7, fore: axis('KeyS', 'KeyW'), twist: axis('ArrowLeft', 'ArrowRight'), flipIn: axis('ArrowDown', 'ArrowUp') };
      let crouch = keys.has('Space') ? 1 : 0, tuck = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 1 : 0, gl = keys.has('KeyQ') ? 1 : 0, gr = keys.has('KeyE') ? 1 : 0;
      const g = gamepad(); if (!g) start = true;
      if (g) {
        const dz = v => Math.abs(v) < 0.12 ? 0 : v;
        want.lean ||= dz(g.axes[0]) * 0.8; want.fore ||= -dz(g.axes[1]); want.twist ||= dz(g.axes[2]); want.flipIn ||= -dz(g.axes[3]);
        crouch = Math.max(crouch, g.buttons[7].value); tuck = Math.max(tuck, g.buttons[6].value); gl ||= g.buttons[4].value; gr ||= g.buttons[5].value; if (g.buttons[9].pressed && !start) onPress('KeyR'); start = g.buttons[9].pressed;
      }
      for (const k in smooth) smooth[k] += (want[k] - smooth[k]) * Math.min(1, dt * (k === 'twist' || k === 'flipIn' ? 30 : 18));
      return { ...smooth, crouch, tuck, gl, gr, grab: gl || gr };
    },
  };
}
