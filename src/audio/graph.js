// The mixing desk: where every sound is made, placed in the world and sent to your ears.
import { RATE, echo } from './textures.js';

export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export function createGraph(ctx, textures, loud) {
  const meter = ctx.createAnalyser(); meter.connect(ctx.destination);
  const squash = ctx.createDynamicsCompressor(); squash.threshold.value = -16; squash.ratio.value = 5; squash.attack.value = 0.004; squash.release.value = 0.22; squash.connect(meter);
  const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const master = gain(loud, squash);
  const filter = (type, f, q, to) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
  const buffers = Object.fromEntries(Object.entries(textures).map(([k, a]) => { const b = ctx.createBuffer(1, a.length, RATE); b.copyToChannel(a, 0); return [k, b]; }));
  // the valley answering back
  const hall = ctx.createConvolver(), [l, r] = echo(ctx.sampleRate), room = ctx.createBuffer(2, l.length, ctx.sampleRate); room.copyToChannel(l, 0); room.copyToChannel(r, 1); hall.normalize = false; hall.buffer = room; hall.connect(gain(0.55, master));

  const last = new Map();
  /** Glide a setting to v. Skipped when it is already there, so a quiet scene costs nothing. */
  const set = (param, v, speed = 0.08) => { if (!Number.isFinite(v)) return; const was = last.get(param); if (was !== undefined && Math.abs(was - v) <= Math.abs(was) * 0.004 + 1e-5) return; last.set(param, v); param.setTargetAtTime(v, ctx.currentTime, speed); };
  const pan = (v, to) => { const p = ctx.createStereoPanner(); p.pan.value = clamp(v, -1, 1); p.connect(to); return p; };
  const loop = (name, to, rate = 1) => { const src = ctx.createBufferSource(); src.buffer = buffers[name]; src.loop = true; src.playbackRate.value = rate; src.connect(to); src.start(0, Math.random() * buffers[name].duration); return src; };

  /** A steady layer: two copies of a texture, one each side and never in step, through one filter. */
  function bed(name, type, f, q, { wide = 0.5, to = master, pair = true } = {}) {
    const g = gain(0, to), tone = filter(type, f, q, g), srcs = [loop(name, pan(-wide, tone), 0.97)]; if (pair) srcs.push(loop(name, pan(wide, tone), 1.04));
    return { g, tone, level: (v, speed) => set(g.gain, v, speed), pitch: (v, speed) => set(tone.frequency, v, speed), rate: (v, speed = 0.2) => srcs.forEach((s, i) => set(s.playbackRate, v * (i ? 1.04 : 0.97), speed)) };
  }
  /** A place in the world that sound comes from. It fades and dulls with distance. near = metres at which it is at full level. */
  function spot(near = 8, { rolloff = 1.1, wet = 0.25 } = {}) {
    const p = ctx.createPanner(); p.panningModel = 'equalpower'; /* HRTF barely separates the ears on sounds this low, and costs more */ p.distanceModel = 'inverse'; p.refDistance = near; p.rolloffFactor = rolloff; p.maxDistance = 2000; p.connect(master);
    const dull = filter('lowpass', 18000, 0.4, p); dull.connect(gain(wet * 0.3, hall));
    return {
      in: dull,
      at(x, y, z, eye, speed = 0.04) {
        if (p.positionX) { set(p.positionX, x, speed); set(p.positionY, y, speed); set(p.positionZ, z, speed); } else p.setPosition(x, y, z);
        set(dull.frequency, Math.max(500, 17000 * Math.exp(-Math.hypot(x - eye.x, y - eye.y, z - eye.z) / 110)), 0.1); // air eats the high notes first
      },
      done: () => p.disconnect(),
    };
  }
  /** Where your head is and which way it faces. */
  function listen(at, ahead, up) {
    const L = ctx.listener;
    if (L.positionX) { const s = (p, v) => { if (p.value !== v) set(p, v, 0.015); }; s(L.positionX, at.x); s(L.positionY, at.y); s(L.positionZ, at.z); s(L.forwardX, ahead.x); s(L.forwardY, ahead.y); s(L.forwardZ, ahead.z); s(L.upX, up.x); s(L.upY, up.y); s(L.upZ, up.z); }
    else { L.setPosition(at.x, at.y, at.z); L.setOrientation(ahead.x, ahead.y, ahead.z, up.x, up.y, up.z); } // Firefox
  }
  const envelope = (g, t, level, attack, long) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + attack); g.gain.exponentialRampToValueAtTime(0.0008, t + long); };

  /** A snatch of a texture: scrapes, crunches, rustles, knocks. */
  function burst({ of = 'air', f = 1000, to = f, q = 1, type = 'bandpass', level = 0.3, long = 0.15, attack = 0.004, side = 0, after = 0, rate = 1, out = null, wet = 0.12 }) {
    if (level < 0.004) return;
    const t = ctx.currentTime + after, end = out || pan(side, master), g = gain(0, end), tone = filter(type, f, q, g), src = ctx.createBufferSource(), b = buffers[of];
    if (!out) g.connect(gain(wet * 0.3, hall));
    envelope(g, t, level, attack, long); tone.frequency.setValueAtTime(f, t); tone.frequency.exponentialRampToValueAtTime(to, t + long);
    src.buffer = b; src.loop = true; src.playbackRate.value = rate * (0.94 + Math.random() * 0.12); src.connect(tone); src.start(t, Math.random() * b.duration); src.stop(t + long + 0.05);
    src.onended = () => { g.disconnect(); if (!out) end.disconnect(); };
  }
  /** A pitched knock that drops: thuds, clunks, the ring of a sheave. */
  function tone({ f = 120, to = f * 0.5, level = 0.3, long = 0.2, attack = 0.005, type = 'sine', side = 0, after = 0, out = null, wet = 0.12 }) {
    if (level < 0.004) return;
    const t = ctx.currentTime + after, o = ctx.createOscillator(), end = out || pan(side, master), g = gain(0, end); if (!out) g.connect(gain(wet * 0.3, hall));
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + long); envelope(g, t, level, attack, long);
    o.connect(g); o.start(t); o.stop(t + long + 0.05); o.onended = () => { g.disconnect(); if (!out) end.disconnect(); };
  }
  /** Steady notes, as from a motor or a humming rail: [wave, pitch, level]. */
  function drone(notes, to = master, low = 420) { const g = gain(0, to), dull = filter('lowpass', low, 0.7, g); const os = notes.map(([type, f, v]) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(gain(v, dull)); o.start(); return [o, f]; }); return { level: (v, speed = 0.2) => set(g.gain, v, speed), pitch: k => os.forEach(([o, f]) => set(o.frequency, f * k, 0.3)) }; }
  /** Call fn when this much sound has played. */
  const after = (seconds, fn) => { const c = ctx.createConstantSource(); c.connect(gain(0, master)); c.start(); c.stop(ctx.currentTime + seconds); c.onended = () => { c.disconnect(); fn(); }; };
  return { after, ctx, master, meter, gain, filter, set, bed, spot, listen, burst, tone, drone };
}
