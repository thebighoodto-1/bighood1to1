// The lifts: each terminal hums and rumbles from where it stands, towers clatter as grips roll over, chairs creak by.
import { clamp } from './graph.js';

const HEAR = 420, TOWER = 190, STEADY = 3; // metres; how many terminals can sound at once
export function createLiftSounds(G) {
  const { burst, tone } = G;
  const stations = Array.from({ length: STEADY }, () => { // the 80 Hz hum was matched to a recording of a real drive
    const spot = G.spot(13, { rolloff: 1.5, wet: 0.3 }), hum = G.drone([['sine', 80.3, 1], ['sine', 93.2, 0.25], ['sine', 73.6, 0.12], ['triangle', 160.6, 0.14]], spot.in, 600), works = G.bed('machine', 'lowpass', 900, 0.5, { wide: 0, pair: false, to: spot.in });
    return { spot, hum, works, end: null };
  });
  const rope = { spot: G.spot(5, { rolloff: 1.6 }) }; rope.bed = G.bed('air', 'bandpass', 340, 4, { wide: 0, pair: false, to: rope.spot.in }); // wind and travel over the nearest cable
  const seat = G.drone([['sine', 80.3, 1], ['triangle', 160.6, 0.1]], undefined, 300), line = G.bed('air', 'bandpass', 300, 2, { wide: 0.5 }); // carried up the rope to your own chair
  const clock = {}, every = (key, seconds, now) => { if (now < (clock[key] || 0)) return false; clock[key] = now + seconds; return true; };

  // Matched to a recording of a real tower: a ringing "tick-tock" every 0.136 s, alternately strong and weak.
  const clack = (level, after, out) => {
    burst({ f: 1130, q: 7, level: level * 2.2, long: 0.06, after, out }); burst({ f: 2450, q: 9, level: level * 1.9, long: 0.04, after: after + 0.004, out });
    tone({ f: 1345, to: 1320, level: level * 0.12, long: 0.09, after, out }); tone({ f: 93, to: 70, level: level * 0.6, long: 0.09, after, out });
  };
  /** A grip rolling over a whole row of sheaves, heard from the tower. */
  function train(level, at, eye, ticks, pace) {
    const spot = G.spot(9, { rolloff: 1.25, wet: 0.5 }); spot.at(at.x, at.y, at.z, eye, 0.001);
    for (let n = 0; n < ticks; n++) clack(level * (n % 2 ? 0.6 : 1) * (0.85 + Math.random() * 0.3) * Math.min(1, (n + 2) / 5, (ticks - n + 1) / 5), n * 0.136 / pace, spot.in);
    G.after(ticks * 0.136 / pace + 1, spot.done);
  }

  return ({ list, eye, dt }) => {
    const now = G.ctx.currentTime, ends = []; let near = null, mine = null;
    for (const l of list) {
      if (l.shut) continue; // retired, or not running at night: silent
      const { line: L, chairs } = l, fixed = !!L.spec.fixed, k0 = l.ride.state && !l.ride.state.waiting ? l.ride.state.k : -1, pace = l.swing.rate;
      if (k0 >= 0) mine = l;
      // the drive end is the loud one
      l.ends ||= [0, L.length].map((u, i) => ({ ...L.centre(u), y: L.cableY(u), id: L.name + i, loud: (L.spec.drive === 'bottom') === (i === 0) ? 1 : 0.62, fixed }));
      l.posts ||= L.towers.map(t => ({ ...L.centre(t.u), y: t.y, u: t.u, wheels: 12 }));
      for (const e of l.ends) { const d = Math.hypot(e.x - eye.x, e.y - eye.y, e.z - eye.z); if (d < HEAR) ends.push({ e, d, pace }); }
      const posts = l.posts.filter(t => Math.abs(t.x - eye.x) < TOWER && Math.abs(t.z - eye.z) < TOWER);
      chairs?.forEach((c, k) => {
        if (Math.abs(c.x - eye.x) > TOWER || Math.abs(c.z - eye.z) > TOWER || c.wasU == null || dt > 0.09) return;
        const d = Math.hypot(c.x - eye.x, c.y - eye.y, c.z - eye.z); if (!near || d < near.d) near = { c, d };
        const crossed = u => (c.wasU - u) * (c.u - u) < 0;
        for (const t of posts) if (crossed(t.u)) { if (k === k0) train(0.5, t, eye, 18, pace); else if (every(`tower${L.name}${t.u}`, 1.5, now)) train(0.9, t, eye, t.wheels, pace); }
        if (!fixed && (crossed(14) || crossed(L.length - 14)) && d < 110) { // the grip letting go of, or catching, the rope
          const spot = G.spot(8, { wet: 0.5 }), loud = k === k0 ? 0.5 : 0.8; spot.at(c.x, c.y, c.z, eye, 0.001);
          tone({ f: 140, to: 55, level: loud, long: 0.25, out: spot.in }); burst({ f: 2600, q: 2, level: loud * 1.1, long: 0.12, out: spot.in }); burst({ of: 'machine', f: 900, q: 2, level: loud * 0.6, long: 0.35, after: 0.09, out: spot.in }); G.after(1.5, spot.done);
        }
        if (k === k0 && Math.abs(c.pv) > 0.025 && every('creak', 1.1 + Math.random() * 1.4, now)) { const f = 380 + Math.random() * 200; tone({ f, to: f * 0.72, level: Math.min(0.1, Math.abs(c.pv)), long: 0.35, attack: 0.06, type: 'triangle' }); tone({ f: f * 2.7, to: f * 2.2, level: Math.min(0.02, Math.abs(c.pv) * 0.3), long: 0.2, attack: 0.05, after: 0.05 }); }
      });
    }
    // each loud-speaker keeps its terminal while that is still one of the nearest; a new one fades in rather than jumping across
    ends.sort((a, b) => a.d - b.d); const want = ends.slice(0, STEADY);
    for (const st of stations) {
      const hit = want.find(w => w.e === st.end);
      if (!hit) { st.hum.level(0, 0.12); st.works.level(0, 0.12); if (st.end && !st.fade) st.fade = now + 0.6; if (!st.end || now > st.fade) { st.end = want.find(w => !stations.some(o => o.end === w.e))?.e || null; st.fade = 0; if (st.end) st.spot.at(st.end.x, st.end.y, st.end.z, eye, 0.001); } continue; }
      st.fade = 0; st.spot.at(st.end.x, st.end.y, st.end.z, eye);
      const edge = clamp((HEAR - hit.d) / 120); // dies away before it is dropped
      st.hum.level(0.34 * st.end.loud * edge); st.hum.pitch(0.6 + 0.4 * hit.pace); st.works.level((st.end.fixed ? 0.25 : 0.5) * st.end.loud * edge * clamp(hit.pace)); st.works.rate(clamp(0.5 + hit.pace * 0.5, 0.4, 1.5));
    }
    if (near) { rope.spot.at(near.c.x, near.c.y, near.c.z, eye, 0.1); rope.bed.level(mine ? 0 : 0.55 * clamp(1 - near.d / 90), 0.25); } else rope.bed.level(0);
    seat.level(mine ? 0.09 : 0); line.level(mine ? 0.16 : 0, 0.4);
  };
}
