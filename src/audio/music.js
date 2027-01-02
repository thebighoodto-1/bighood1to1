// The music. It plays through the browser's own player rather than the game's mixing desk: a song is streamed when its turn comes, keeps going
// while loading holds up the page, and if anything is wrong with it the rest of the game's sound does not notice.
// Skiing and the chair each have a deck. One fades out before the other comes in, and each picks up where it left off.
import { SONGS } from './songs.js';

const OUT = 1.6, IN = 2.6, REST = 3, LINGER = 1.5; // seconds: fading out and in, the pause between songs, and how long a change must last to count
const shuffled = (list, rnd) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function createMusic({ make = () => new Audio(), base = '', volume = 0.7, muted = false, songs = SONGS, rnd = Math.random, onSong = () => {} } = {}) {
  let wanted = 'ski', asked = 'ski', since = 0, part = 1, goal = 1, hidden = false, blocked = false, told = null;
  // the very first song is always the same one (it is the sound of the loading screen); everything after it is shuffled
  const decks = Object.entries(songs).map(([name, list]) => ({ name, queue: name === 'ski' ? [list[0], ...shuffled(list.slice(1), rnd)] : shuffled(list, rnd), at: 0, level: 0, rest: 0, misses: 0, el: null, on: false }));
  const deck = () => decks.find(d => d.name === wanted), silent = () => muted || hidden || volume <= 0;
  const next = d => { const was = d.queue[d.at]; if (++d.at >= d.queue.length) { d.at = 0; d.queue = shuffled(d.queue, rnd); if (d.queue[0] === was && d.queue.length > 1) d.queue.push(d.queue.shift()); } d.on = false; d.loaded = null; };
  function load(d) {
    if (!d.el) {
      d.el = make(); d.el.preload = 'auto';
      d.el.addEventListener('ended', () => { d.misses = 0; next(d); d.rest = REST; });
      d.el.addEventListener('error', () => { if (!d.loaded) return; d.misses++; next(d); d.rest = REST; }); // missing or unplayable: try another, but not for ever
    }
    const song = d.queue[d.at]; if (d.loaded !== song) { d.loaded = song; d.el.src = `${base}${song.file}.mp3`; }
  }
  function play(d) {
    load(d); d.on = true; d.el.volume = 0; const song = d.loaded;
    d.el.play()?.then(() => { blocked = false; d.misses = 0; tell(); }, e => { if (d.loaded !== song) return; d.on = false; if (e?.name === 'NotAllowedError') { blocked = true; tell(); } });
  }
  const now = () => { const d = deck(); return d.on && !blocked && !silent() ? d.loaded : null; };
  const tell = () => { const key = `${now()?.file} ${blocked && !silent()}`; if (key !== told) { told = key; onSong(now(), blocked && !silent()); } };
  function step(dt) {
    if (asked !== wanted && (since += dt) > LINGER) wanted = asked;
    part += (goal - part) * Math.min(1, dt * 2); const d = deck(), quiet = silent();
    for (const o of decks) {
      const go = o === d && !quiet;
      if (go && !o.on) { if (o.rest > 0) o.rest -= dt; else if (!blocked && o.misses < o.queue.length && decks.every(x => x === o || x.level < 0.3)) play(o); }
      o.level = Math.max(0, Math.min(1, o.level + (go && o.on ? dt / IN : -dt / OUT)));
      if (!o.on) continue;
      if (!go && o.level === 0) { o.on = false; o.el.pause(); } else { const v = Math.min(1, volume * part * Math.sin(o.level * Math.PI / 2)); if (Math.abs(o.el.volume - v) > 0.003) o.el.volume = v; }
    }
    tell();
  }
  return {
    step,
    /** A key or click has come: browsers that refused to start music by themselves will allow it now. */
    press() { if (!blocked) return; blocked = false; const d = deck(); if (!silent() && !d.on) play(d); },
    /** What you are doing ('ski' or 'lift'), and how much of the chosen volume suits it. */
    scene(name = asked, loud = 1) { if (name !== asked) { asked = name; since = 0; } goal = loud; },
    volume(v) { volume = v; blocked = false; tell(); },
    mute(on) { muted = on; if (!on) blocked = false; tell(); },
    hide(on) { hidden = on; if (on) for (const d of decks) if (d.on) { d.on = false; d.level = 0; d.el.pause(); } },
    skip() { const d = deck(); if (!d.el) return; d.el.pause(); next(d); d.level = d.rest = d.misses = 0; },
    get song() { return now(); },
    get blocked() { return blocked; },
    decks,
  };
}
