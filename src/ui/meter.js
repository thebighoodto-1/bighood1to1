// Shows the frame rate, and trades a little sharpness for smoothness only if the machine cannot hold 30 fps.
export function createMeter(renderer, el) {
  const most = renderer.getPixelRatio(), least = Math.min(most, 1.1); // never drop so far that it looks blocky
  let last = performance.now(), times = [], good = 0;
  return {
    frame(now) {
      times.push(now - last); last = now;
      const total = times.reduce((a, b) => a + b, 0); if (total < 1500) return;
      const sorted = [...times].sort((a, b) => a - b), fps = times.length * 1000 / total, slow = sorted[Math.floor(sorted.length * 0.95)];
      let ratio = renderer.getPixelRatio();
      if (fps < 32 && ratio > least) { ratio = Math.max(least, ratio - 0.15); good = 0; }
      else if (fps > 50 && ratio < most && ++good > 3) { ratio = Math.min(most, ratio + 0.15); good = 0; }
      if (ratio !== renderer.getPixelRatio()) renderer.setPixelRatio(ratio);
      el.textContent = `${fps.toFixed(0)} fps · slowest ${slow.toFixed(0)} ms · sharpness ${Math.round(ratio / most * 100)}%`;
      times = [];
    },
  };
}
