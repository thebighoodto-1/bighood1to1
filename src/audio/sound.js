// Every sound is made here from noise and oscillators, so there is nothing to download. Continuous beds follow the
// skiing and the lifts each frame; one-off knocks, thuds and clacks are fired by what changes between frames.
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const TOWER_HEAR = 170;

export function createSound() {
  let ctx = null, master, meter, noise, beds, muted = false, was = {}, clock = {};
  try { muted = localStorage.muted === '1'; } catch { /* private window */ }

  const gainNode = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
  const filterNode = (type, f, q, to) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
  const loop = (type, f, q) => { // a looping noise bed with its own filter, level and stereo position
    const pan = ctx.createStereoPanner(); pan.connect(master);
    const g = gainNode(0, pan), filter = filterNode(type, f, q, g), src = ctx.createBufferSource();
    src.buffer = noise; src.loop = true; src.connect(filter); src.start(0, Math.random() * 2);
    return { g, filter, pan };
  };
  const drone = freqs => {
    const g = gainNode(0, master), low = filterNode('lowpass', 420, 0.7, g);
    for (const [type, f, v] of freqs) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(gainNode(v, low)); o.start(); }
    return { g };
  };
  function start() {
    if (ctx) { ctx.resume(); return; }
    ctx = new AudioContext();
    meter = ctx.createAnalyser(); meter.connect(ctx.destination);
    const squash = ctx.createDynamicsCompressor(); squash.connect(meter);
    master = gainNode(muted ? 0 : 0.8, squash);
    noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    beds = {
      wind: loop('lowpass', 500, 0.5), trees: loop('bandpass', 900, 0.4), glide: loop('lowpass', 750, 0.3), powder: loop('lowpass', 260, 0.5),
      carve: loop('lowpass', 1300, 0.4), rail: loop('bandpass', 2300, 14), flap: loop('bandpass', 260, 1.2), rope: loop('bandpass', 340, 5),
      tyres: loop('lowpass', 180, 2), motor: drone([['sine', 80.3, 1], ['sine', 93.2, 0.25], ['sine', 73.6, 0.12], ['triangle', 160.6, 0.14]]),
      ring: drone([['sine', 196, 0.5], ['sine', 587, 0.25]]),
    };
  }
  const set = (param, v, speed = 0.08) => param.setTargetAtTime(v, ctx.currentTime, speed);

  /** A filtered burst of noise: scrapes, rustles, knocks and clacks. */
  function burst({ f = 1000, q = 1, level = 0.3, long = 0.15, type = 'bandpass', pan = 0, after = 0, to = f }) {
    if (level < 0.004) return;
    const t = ctx.currentTime + after, p = ctx.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); p.connect(master);
    const g = gainNode(0, p), filter = filterNode(type, f, q, g), src = ctx.createBufferSource();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + 0.004); g.gain.exponentialRampToValueAtTime(0.001, t + long);
    filter.frequency.setValueAtTime(f, t); filter.frequency.exponentialRampToValueAtTime(to, t + long);
    src.buffer = noise; src.connect(filter); src.start(t, Math.random() * 2); src.stop(t + long + 0.05);
    src.onended = () => p.disconnect();
  }
  /** A pitched knock that drops: thuds, seat clunks, the ring of a sheave. */
  function tone({ f = 120, to = f * 0.5, level = 0.3, long = 0.2, type = 'sine', pan = 0, after = 0 }) {
    if (level < 0.004) return;
    const t = ctx.currentTime + after, o = ctx.createOscillator(), p = ctx.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); p.connect(master);
    const g = gainNode(0, p); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + long);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + 0.005); g.gain.exponentialRampToValueAtTime(0.001, t + long);
    o.connect(g); o.start(t); o.stop(t + long + 0.05); o.onended = () => p.disconnect();
  }
  // Matched to a recording of a real tower: a ringing "tick-tock" every 0.136 s, alternately strong and weak.
  const clack = (level, pan, after) => {
    burst({ f: 1130, q: 7, level: level * 1.3, long: 0.06, pan, after });
    burst({ f: 2450, q: 9, level: level * 0.8, long: 0.04, pan, after: after + 0.004 });
    tone({ f: 1345, to: 1320, level: level * 0.12, long: 0.09, pan, after });
    tone({ f: 93, to: 70, level: level * 0.6, long: 0.09, pan, after });
  };
  /** A grip rolling over a whole row of sheaves. */
  const train = (level, pan, ticks, pace = 1) => { for (let n = 0; n < ticks; n++) clack(level * (n % 2 ? 0.6 : 1) * Math.min(1, (n + 2) / 5, (ticks - n + 1) / 5), pan, n * 0.136 / pace); };
  const every = (key, seconds, now) => { if (now < (clock[key] || 0)) return false; clock[key] = now + seconds; return true; };

  function lifts(list, eye, right, dt) {
    const hear = (x, y, z, reach) => {
      const dx = x - eye.x, dy = y - eye.y, dz = z - eye.z, d = Math.hypot(dx, dy, dz);
      return { d, level: clamp(1 - d / reach) ** 2 / (1 + d / 25), pan: (dx * right.x + dz * right.z) / Math.max(8, d) };
    };
    let motor = 0, motorPan = 0, rope = 0, ropePan = 0;
    for (const l of list) {
      const { line, chairs } = l, mine = l.ride.state && !l.ride.state.waiting ? l.ride.state.k : -1;
      l.ends ||= [0, line.length].map(u => ({ ...line.centre(u), y: line.cableY(u) }));
      l.posts ||= line.towers.map(t => ({ ...line.centre(t.u), y: t.y, u: t.u }));
      for (const e of l.ends) { const h = hear(e.x, e.y, e.z, 140), v = clamp(1 - h.d / 140) ** 2; if (v > motor) { motor = v; motorPan = h.pan; } }
      const posts = l.posts.filter(t => Math.abs(t.x - eye.x) < TOWER_HEAR && Math.abs(t.z - eye.z) < TOWER_HEAR);
      chairs.forEach((c, k) => {
        const dx = c.x - eye.x, dz = c.z - eye.z;
        if (Math.abs(dx) > TOWER_HEAR || Math.abs(dz) > TOWER_HEAR || c.wasU == null || dt > 0.09) return;
        const h = hear(c.x, c.y, c.z, 60); if (h.level > rope) { rope = h.level; ropePan = h.pan; }
        const crossed = u => (c.wasU - u) * (c.u - u) < 0;
        for (const t of posts) if (crossed(t.u)) {
          if (k === mine) train(0.4, 0, 18, l.swing.rate);
          else if (every(`tower${line.name}${t.u}`, 1.5, ctx.currentTime)) { const at = hear(t.x, t.y, t.z, TOWER_HEAR); if (at.level > 0.01) train(at.level, at.pan, 12, l.swing.rate); }
        }
        if (crossed(14) || crossed(line.length - 14)) { // the grip letting go of, or catching, the rope
          const loud = k === mine ? 0.5 : h.level * 1.4;
          tone({ f: 140, to: 55, level: loud, long: 0.25, pan: h.pan }); burst({ f: 2600, q: 2, level: loud * 0.7, long: 0.12, pan: h.pan }); burst({ f: 900, q: 4, level: loud * 0.4, long: 0.3, pan: h.pan, after: 0.09 });
        }
        if (k === mine && Math.abs(c.pv) > 0.025 && every('creak', 1.1 + Math.random(), ctx.currentTime)) tone({ f: 420 + Math.random() * 180, to: 300, level: Math.min(0.09, Math.abs(c.pv)), long: 0.35, type: 'sawtooth' });
      });
    }
    if (list.some(l => l.ride.state && !l.ride.state.waiting)) motor = Math.max(motor, 0.45); // the hum comes up the rope to your chair
    set(beds.motor.g.gain, motor * 0.3, 0.2);
    set(beds.tyres.g.gain, motor * motor * 0.3 * (0.8 + 0.2 * Math.sin(ctx.currentTime * 26)), 0.03); set(beds.tyres.pan.pan, clamp(motorPan, -1, 1));
    set(beds.rope.g.gain, rope * 0.9, 0.2); set(beds.rope.pan.pan, clamp(ropePan, -1, 1));
  }

  return {
    start,
    get muted() { return muted; },
    mute() { muted = !muted; try { localStorage.muted = muted ? '1' : ''; } catch { /* private window */ } if (ctx) set(master.gain, muted ? 0 : 0.8, 0.02); },
    /** Small interface blip for markers, maps and camera. */
    blip(f = 620) { if (ctx) tone({ f, to: f * 1.35, level: 0.07, long: 0.09 }); },
    /** How loud the mix is right now, for testing. */
    level() { if (!ctx) return 0; const a = new Float32Array(meter.fftSize); meter.getFloatTimeDomainData(a); return Math.sqrt(a.reduce((n, v) => n + v * v, 0) / a.length); },
    update({ s, inp, dt, impact, eye, right, list, ride, body }) {
      if (!ctx || ctx.state !== 'running') return;
      const speed = Math.hypot(...s.v), snow = s.grounded && !s.crashed && !ride && !s.rail, t = ctx.currentTime, fast = clamp(speed / 25);
      set(beds.wind.g.gain, 0.04 + fast * fast * 0.75 + (s.grounded ? 0 : fast * 0.2)); set(beds.wind.filter.frequency, 280 + speed * 55);
      set(beds.trees.g.gain, 0.012 + 0.01 * Math.sin(t * 0.23) + 0.008 * Math.sin(t * 0.61), 0.5);
      const packed = s.run?.groomed; // corduroy hisses; powder whumps
      set(beds.glide.g.gain, snow ? clamp(speed / 14) * (packed ? 0.55 : 0.32) * (0.9 + 0.1 * Math.sin(t * 9)) : 0, 0.12); set(beds.glide.filter.frequency, 450 + speed * 22);
      set(beds.powder.g.gain, snow ? clamp(speed / 12) * (packed ? 0.18 : 0.75) : 0, 0.15);
      set(beds.carve.g.gain, snow ? clamp((s.skid || 0) * 0.9) * clamp(speed / 6) * 0.5 + clamp(Math.abs(inp.lean)) * fast * 0.2 : 0, 0.1);
      set(beds.rail.g.gain, s.rail && !s.crashed ? 0.5 + clamp(speed / 12) : 0, 0.02); set(beds.ring.g.gain, s.rail && !s.crashed ? 0.07 : 0, 0.03);
      set(beds.flap.g.gain, !ride && speed > 6 ? clamp((speed - 6) / 20) * 0.3 * (0.5 + 0.5 * Math.sin(t * (30 + speed))) : 0, 0.01);

      const spin = Math.hypot(...(s.w || [0, 0, 0]));
      if (!s.grounded && !ride && spin > 3 && every('spin', Math.PI * 2 / spin / 2, t)) burst({ f: 350, to: 900, q: 1.5, level: clamp(spin / 14) * 0.25, long: 0.28 });
      if (was.grounded && !s.grounded && !ride && !s.crashed && (was.crouch > 0.3 || was.rail)) { burst({ f: 700, to: 2400, q: 0.8, level: 0.3, long: 0.22 }); tone({ f: 170, to: 80, level: 0.18, long: 0.12 }); }
      if (snow && inp.crouch && !was.press) burst({ f: 350, q: 0.5, level: 0.1, long: 0.25, type: 'lowpass' });
      if (impact > 0.8) { const hard = clamp(impact / 8); tone({ f: 110, to: 38, level: 0.25 + hard * 0.6, long: 0.3 }); burst({ f: 700, to: 150, q: 0.3, level: 0.3 + hard * 0.6, long: 0.55, type: 'lowpass' }); }
      if (s.rail && !was.rail) { tone({ f: 880, to: 840, level: 0.25, long: 0.5, type: 'triangle' }); burst({ f: 2600, q: 4, level: 0.35, long: 0.1 }); }
      if (inp.grab && !was.grab && !s.grounded) burst({ f: 1400, to: 500, q: 1, level: 0.16, long: 0.18 });
      if (s.crashed && !was.crashed) { tone({ f: 90, to: 30, level: 0.8, long: 0.5 }); burst({ f: 1200, to: 200, q: 0.5, level: 0.7, long: 0.8, type: 'lowpass' }); for (let n = 1; n < 6; n++) burst({ f: 500 + Math.random() * 2500, q: 2, level: 0.3 / n + 0.05, long: 0.12, after: n * 0.11 + Math.random() * 0.06 }); }
      if (s.crashed && body && speed > 2 && every('tumble', 0.16, t)) burst({ f: 500, q: 0.7, level: clamp(speed / 20) * 0.3, long: 0.2, type: 'lowpass' });
      if (was.crashed && !s.crashed) burst({ f: 500, to: 1400, q: 0.8, level: 0.15, long: 0.4 });
      if (snow && inp.fore > 0.3 && speed < 6 && every('push', 0.65, t)) { burst({ f: 600, to: 220, q: 0.4, level: 0.25, long: 0.3, type: 'lowpass' }); }
      if (ride && !was.ride) { tone({ f: 150, to: 60, level: 0.5, long: 0.22 }); burst({ f: 700, q: 2, level: 0.3, long: 0.2 }); tone({ f: 740, to: 700, level: 0.06, long: 0.6 }); }
      if (!ride && was.ride) burst({ f: 500, to: 1800, q: 1, level: 0.25, long: 0.25 });
      if (speed < 3 && !ride && every('bird', 5 + Math.random() * 9, t)) { const pan = Math.random() * 2 - 1; for (let n = 0; n < 3; n++) tone({ f: 3100 + Math.random() * 900, to: 2500, level: 0.025, long: 0.11, pan, after: n * 0.17 }); }
      was = { grounded: s.grounded, crouch: s.crouch, rail: !!s.rail, grab: !!inp.grab, crashed: s.crashed, ride, press: !!inp.crouch };
      lifts(list, eye, right, dt);
    },
  };
}
