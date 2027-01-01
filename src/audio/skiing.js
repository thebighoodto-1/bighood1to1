// What your skis, body and the snow do to each other. Steady layers follow speed, edging, sliding and the kind of snow; single
// sounds mark landings, pops, pole pushes and falls.
import { clamp } from './graph.js';

export function createSkiing(G) {
  const { burst, tone } = G;
  const beds = {
    hiss: G.bed('glide', 'lowpass', 3000, 0.4, { wide: 0.35 }), rip: G.bed('glide', 'bandpass', 2600, 1.1, { wide: 0.5 }), scrape: G.bed('scrape', 'lowpass', 3600, 0.5, { wide: 0.4 }),
    powder: G.bed('powder', 'lowpass', 500, 0.4, { wide: 0.6 }), spray: G.bed('air', 'bandpass', 1500, 0.5, { wide: 0.7 }), base: G.bed('powder', 'lowpass', 140, 0.8, { wide: 0.1, pair: false }),
    rail: G.bed('scrape', 'bandpass', 2300, 9, { wide: 0.2, pair: false }), flap: G.bed('air', 'bandpass', 260, 1.2, { wide: 0.3 }),
  };
  const ring = G.drone([['sine', 196, 0.5], ['sine', 587, 0.25]], undefined, 900);
  let firm = 0.5, turning = 0, was = {}, side = 1; const clock = {};
  const every = (key, seconds, now) => { if (now < (clock[key] || 0)) return false; clock[key] = now + seconds; return true; };

  return ({ s, inp, dt, impact, ride, body }) => {
    const now = G.ctx.currentTime, speed = Math.hypot(...s.v), on = s.grounded && !s.crashed && !ride && !s.rail, fast = clamp(speed / 25);
    // how hard the snow is: corduroy, a skied-out run, or untouched. Crossing from one to the next is a slide, not a switch
    firm += ((s.run?.groomed ? 0.92 : s.run && s.run.level !== 'double' ? 0.5 : 0.1) - firm) * Math.min(1, dt * 5);
    const soft = 1 - firm, weight = on ? clamp(s.load ?? 1, 0.15, 2.2) : 0, slide = on ? clamp((s.skid || 0) * 1.1) * clamp(speed / 4) : 0;
    const edge = on ? clamp(Math.abs(s.bank || 0) / 0.6) : 0, carve = edge * (1 - slide * 0.7) * clamp((speed - 3) / 12);
    // the ride is never perfectly even: small bumps come faster the faster you go
    const rough = 0.88 + 0.12 * Math.sin(now * (7 + speed * 0.9)) * Math.sin(now * 3.1 + 1);

    const run = on ? clamp(speed / 17) ** 0.8 * weight ** 0.5 : 0;
    beds.hiss.level(run * firm * 0.5 * rough, 0.07); beds.hiss.pitch(1300 + speed * 130 + edge * 900, 0.1); beds.hiss.rate(0.72 + fast * 0.5);
    beds.rip.level(carve * firm * 0.55 * weight ** 0.7, 0.06); beds.rip.pitch(1700 + speed * 70 + edge * 700, 0.1); beds.rip.rate(0.75 + fast * 0.4); // the long tearing sound of a clean carve
    beds.scrape.level(slide * (0.12 + firm * 0.75) * (0.55 + 0.45 * clamp(speed / 14)) * weight ** 0.5, 0.05); beds.scrape.pitch(900 + firm * 2200 + speed * 90, 0.08); beds.scrape.rate(0.7 + clamp(speed / 20) * 0.5);
    beds.powder.level(run * soft * 0.8 * (1 + slide * 0.5), 0.1); beds.powder.pitch(460 + speed * 24 + slide * 420, 0.12); beds.powder.rate(0.75 + fast * 0.5);
    beds.spray.level((slide * (0.18 + soft * 0.4) + carve * soft * 0.3) * clamp(speed / 10), 0.12); beds.spray.pitch(1000 + speed * 45, 0.2); // snow thrown clear of the skis
    beds.base.level(run * (0.14 + firm * 0.2), 0.1); // rumble up through the boots
    const railing = s.rail && !s.crashed; beds.rail.level(railing ? 0.5 + clamp(speed / 12) : 0, 0.02); ring.level(railing ? 0.07 : 0, 0.03);
    beds.flap.level(!ride && speed > 6 ? clamp((speed - 6) / 20) * 0.3 * (0.5 + 0.5 * Math.sin(now * (30 + speed))) : 0, 0.02); // jacket

    // setting an edge bites: a short crunch at the start of each turn
    const lean = on ? Math.sign(s.bank || 0) * (edge > 0.35 ? 1 : 0) : 0;
    if (lean && lean !== turning && speed > 4) burst({ of: 'crunch', f: 700 + firm * 1100, to: 500, q: 0.6, level: (0.1 + firm * 0.14) * clamp(speed / 12), long: 0.22, side: lean * 0.25 });
    if (lean || edge < 0.15) turning = lean;
    if (on && (s.load || 0) > 1.9 && speed > 5 && every('bump', 0.22, now)) { tone({ f: 85, to: 45, level: clamp((s.load - 1.6) * 0.25) * 0.5, long: 0.14 }); burst({ of: 'crunch', f: 900, q: 0.5, level: 0.12 * firm + 0.05, long: 0.12 }); }

    const spin = Math.hypot(...(s.w || [0, 0, 0]));
    if (!s.grounded && !ride && spin > 3 && every('spin', Math.PI / spin, now)) burst({ f: 350, to: 900, q: 1.5, level: clamp(spin / 14) * 0.5, long: 0.28, attack: 0.08 });
    if (was.grounded && !s.grounded && !ride && !s.crashed && (was.crouch > 0.3 || was.rail)) { burst({ of: 'scrape', f: 900, to: 2600, q: 0.8, level: 0.3, long: 0.2 }); tone({ f: 170, to: 80, level: 0.18, long: 0.12 }); }
    if (on && inp.crouch && !was.press) burst({ of: 'crunch', f: 420, q: 0.5, level: 0.14, long: 0.25, type: 'lowpass' });
    if (impact > 0.8) { // landing: a slap on firm snow, a deep whump in powder
      const hard = clamp(impact / 8);
      tone({ f: 70 + firm * 55, to: 34, level: 0.25 + hard * 0.6, long: 0.22 + soft * 0.25 });
      burst({ of: 'crunch', f: 500 + firm * 1500, to: 260, q: 0.4, type: 'lowpass', level: 0.25 + hard * 0.6, long: 0.3 + hard * 0.35 });
      burst({ of: 'powder', f: 700, to: 160, q: 0.3, type: 'lowpass', level: soft * (0.4 + hard * 0.9), long: 0.9, attack: 0.02 });
      if (firm > 0.4) burst({ of: 'scrape', f: 2300, to: 1500, q: 1.4, level: firm * (0.1 + hard * 0.35), long: 0.09 });
    }
    if (s.rail && !was.rail) { tone({ f: 880, to: 840, level: 0.25, long: 0.5, type: 'triangle' }); burst({ of: 'scrape', f: 2600, q: 4, level: 0.5, long: 0.1 }); }
    if (inp.grab && !was.grab && !s.grounded) burst({ f: 1400, to: 500, q: 1, level: 0.3, long: 0.18 });
    if (s.crashed && !was.crashed) { tone({ f: 90, to: 30, level: 0.8, long: 0.5 }); burst({ of: 'powder', f: 900, to: 180, q: 0.5, level: 0.9, long: 1, type: 'lowpass' }); for (let n = 1; n < 7; n++) burst({ of: n % 2 ? 'crunch' : 'scrape', f: 500 + Math.random() * 2300, q: 1.2, level: 0.5 / n + 0.06, long: 0.16, after: n * 0.1 + Math.random() * 0.07, side: Math.random() - 0.5 }); }
    if (s.crashed && body && speed > 2 && every('tumble', 0.15, now)) burst({ of: 'crunch', f: 620, q: 0.5, level: clamp(speed / 18) * 0.45, long: 0.22, type: 'lowpass', side: Math.random() * 0.6 - 0.3 });
    if (was.crashed && !s.crashed) burst({ of: 'crunch', f: 600, to: 1300, q: 0.6, level: 0.2, long: 0.45 });
    if (on && inp.fore > 0.3 && speed < 6 && every('push', 0.65, now)) { side = -side; burst({ of: 'scrape', f: 3000, q: 1.5, level: 0.16, long: 0.035, side: side * 0.45 }); burst({ of: 'crunch', f: 850, to: 400, q: 0.5, level: 0.3, long: 0.3, attack: 0.03, side: side * 0.35 }); } // pole tip, then the snow giving way
    was = { grounded: s.grounded, crouch: s.crouch, rail: !!s.rail, grab: !!inp.grab, crashed: s.crashed, press: !!inp.crouch };
  };
}
