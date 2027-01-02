// Every sound but the music (music.js) is made here from numbers, so there is nothing to download. textures.js makes the raw material, graph.js places and
// mixes it, and skiing, lifts and mountain decide what should be heard each frame.
import * as THREE from 'three';
import { makeTextures } from './textures.js';
import { createGraph } from './graph.js';
import { createSkiing } from './skiing.js';
import { createLiftSounds } from './lifts.js';
import { createMountain } from './mountain.js';

const LOUD = 0.8, CALM = { base: 3, gust: 0.4 };
/** Did you turn sound off last time? */
export const wasMuted = () => { try { return localStorage.muted === '1'; } catch { return false; /* private window */ } };
/** make = how to open the sound system (tools/listen.mjs records through its own). */
export function createSound(make = () => new AudioContext()) {
  let G = null, parts, broken = false, muted = wasMuted(), paused = false, wasRiding = false; const textures = makeTextures(), ahead = new THREE.Vector3(), up = new THREE.Vector3();
  const loud = () => (muted || paused ? 0 : LOUD);
  function start() {
    if (G) { if (G.ctx.state !== 'running') G.ctx.resume?.(); return; }
    if (broken) return;
    let ctx; // sound must never get in the way of the controls: if it cannot start, say so once and play on in silence
    try {
      const g = createGraph(ctx = make(), textures, loud());
      parts = { ski: createSkiing(g), lifts: createLiftSounds(g), mountain: createMountain(g) }; G = g;
    } catch (e) { broken = true; ctx?.close?.(); console.warn('No sound:', e); }
  }
  function hear({ s, inp, dt, impact, camera, list, ride, body, wind = CALM, woods = 0 }) {
    if (!G || (G.ctx.state === 'suspended' && !G.ctx.startRendering)) return;
    const speed = Math.hypot(...s.v), eye = camera.position;
    G.listen(eye, camera.getWorldDirection(ahead), up.set(0, 1, 0).applyQuaternion(camera.quaternion));
    parts.ski({ s, inp, dt, impact, ride, body }); parts.lifts({ list, eye, dt });
    parts.mountain({ speed, ride, flying: !s.grounded && !ride, wind, woods, high: eye.y + 1640 });
    if (ride && !wasRiding) { G.tone({ f: 150, to: 60, level: 0.5, long: 0.22 }); G.burst({ of: 'crunch', f: 700, q: 0.8, level: 0.3, long: 0.2 }); G.tone({ f: 740, to: 700, level: 0.06, long: 0.6 }); }
    if (!ride && wasRiding) G.burst({ of: 'glide', f: 600, to: 1800, q: 1, level: 0.3, long: 0.3 });
    wasRiding = ride;
  }
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (G) document.hidden ? G.ctx.suspend?.() : G.ctx.resume?.(); }); // silent in a background tab
  return {
    start,
    get on() { return !!G; },
    get muted() { return muted; },
    mute() { muted = !muted; try { localStorage.muted = muted ? '1' : ''; } catch { /* private window */ } if (G) G.set(G.master.gain, loud(), 0.02); },
    /** Fall silent while the game waits behind the map or the menu. */
    pause(on) { paused = on; if (G) G.set(G.master.gain, loud(), 0.08); },
    /** Small interface blip for markers, maps and camera. */
    blip(f = 620) { G?.tone({ f, to: f * 1.35, level: 0.07, long: 0.09 }); },
    /** How loud the mix is right now, for testing. */
    level() { if (!G) return 0; const a = new Float32Array(G.meter.fftSize); G.meter.getFloatTimeDomainData(a); return Math.sqrt(a.reduce((n, v) => n + v * v, 0) / a.length); },
    update(now) { try { hear(now); } catch (e) { G = null; broken = true; console.warn('Sound stopped:', e); } },
  };
}
