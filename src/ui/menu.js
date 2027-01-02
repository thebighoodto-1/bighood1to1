// The row of buttons at the top right, and the menu (H or Esc): every control in one place, settings, and the credits. The game waits while it is open.
import { conditions, NAMES } from '../world/meadows/conditions.js';
import { NIGHT } from '../world/meadows/night/light.js';
import { choose, settings } from './settings.js';
import { VERSION } from './hud.js';

const key = text => text.split(' ').map(k => `<kbd>${k}</kbd>`).join('');
const GROUPS = [
  ['Skiing', [['A D', 'Steer'], ['W', 'Push off, lean forward'], ['S', 'Lean back'], ['S + A D', 'Sharp turn, hold to stop'], ['Shift', 'Tuck'], ['R', 'Get up after a fall, or start again']]],
  ['Jumps and tricks', [['Space', 'Hold to crouch, let go to jump'], ['← →', 'Wind up and throw a spin'], ['↓ ↑', 'Wind up and throw a flip'], ['Q E', 'Grab'], ['Shift', 'Tuck in to spin faster']]],
  ['Getting around', [['M', 'Trail map: pick where to drop in'], ['L', 'Get on a lift when you are near one'], ['Space', 'Hop off the chair'], ['7 8 9', 'Upper, mid, lower mountain'], ['6', 'Above Shooting Star Express'], ['2', 'Set a marker (R brings you back to it)']]],
  ['Camera and sound', [['V', 'Next view'], ['C', 'Centre the view'], ['Mouse', 'Drag to look, scroll to zoom'], ['F', 'Free camera'], ['N', 'Sound on or off'], ...(NIGHT ? [['T', 'Helmet light']] : []), ['Esc', 'This menu']]],
];
const ICON = {
  map: '<path d="M3 6l6-2.5 6 2.5 6-2.5v14.5L15 20.5 9 18 3 20.5zM9 3.5V18M15 6v14.5"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  on: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.5 4.5 0 010 6M18 6.5a8 8 0 010 11"/>', off: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5"/>',
};
const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;

export function createMenu(bar, { inPark, sound, music, onMap, onAssist, onTorch = () => {}, onToggle = () => {} }) {
  const el = document.createElement('div'); el.id = 'menu'; el.className = 'sheet'; el.hidden = true;
  const tick = (id, on, text) => `<label class="row"><span>${text}</span><input type="checkbox" id="${id}" ${on ? 'checked' : ''}></label>`;
  el.innerHTML = `<div class="box" role="dialog" aria-label="Menu">
    <header><h2>Paused</h2><button type="button" class="main" data-do="close">Back to skiing</button></header>
    <div class="groups">${GROUPS.map(([title, rows]) => `<section><h3>${title}</h3>${rows.map(([k, what]) => `<div class="row"><span class="k">${k === 'S + A D' ? `${key('S')}+${key('A D')}` : key(k)}</span><span>${what}</span></div>`).join('')}</section>`).join('')}</div>
    <section class="settings"><h3>Settings</h3><div class="two">
      <label class="row"><span>Balance help<small>Steadies you in the air. All the way left is off.</small></span><input id="assist" type="range" min="0" max="1" step="0.05" value="0.8"></label>
      <div class="row"><span>Speed in</span><span class="pick"><button type="button" data-mph="1">mph</button><button type="button" data-mph="">km/h</button></span></div>
      ${inPark ? '' : `<div class="row"><span>Sky<small>Loads the mountain again.</small></span><span class="pick">${NAMES.map(n => `<a href="./?sky=${n}" class="${n === conditions.name ? 'on' : ''}">${n}</a>`).join('')}</span></div>${tick('mini-on', settings.mini, 'Small map')}${NIGHT ? tick('torch-on', settings.torch, 'Helmet light') : ''}`}
      <label class="row"><span>Music<small>All the way left is off.</small></span><input id="music" type="range" min="0" max="1" step="0.05" value="${settings.music}"></label>
      <div class="row"><span>Now playing<small id="song"></small></span><span class="pick"><button type="button" data-do="skip">Next song</button></span></div>
      ${tick('sound-on', !sound.muted, 'Sound')}${tick('perf-on', settings.perf, 'Performance details')}
      <div class="row"><span>${inPark ? 'The mountain' : 'Practice park'}</span><span class="pick"><a href="${inPark ? './' : './?park'}">${inPark ? 'Go to Mt. Hood Meadows' : 'Go to the park'}</a></span></div>
    </div></section>
    <footer>${VERSION} · Independent project, not affiliated with the resort. Physics inspired by <a href="https://store.steampowered.com/app/4314170/Jibbers/">Jibbers</a> by Off-Balance Interactive, also not affiliated. Terrain: Oregon DOGAMI and USGS lidar. Far land: Terrain Tiles on AWS (USGS 3DEP and others). Distant forest: © ESA WorldCover project 2021 / contains modified Copernicus Sentinel data (2021), CC BY 4.0. Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> (ODbL). Skier model made with Meshy (CC BY 4.0). Music by <a href="https://freemusicarchive.org/music/holiznacc0/">HoliznaCC0</a> (public domain, CC0). A game controller works too.</footer></div>`;
  document.body.append(el);
  bar.innerHTML = `${inPark ? '' : `<button type="button" data-do="map" title="Trail map (M)">${icon('map')}<span>Map</span></button>`}<button type="button" data-do="sound" title="Sound (N)"></button><button type="button" data-do="menu" title="Menu and controls (H)">${icon('menu')}<span>Menu</span></button>`;
  const q = s => el.querySelector(s), ear = bar.querySelector('[data-do=sound]');
  const tune = () => { const s = music.song; q('#song').textContent = s ? `${s.name} by ${s.by}` : sound.muted ? 'Sound is off' : settings.music ? 'Between songs' : 'Music is off'; };
  const show = () => { tune();
    ear.innerHTML = icon(sound.muted ? 'off' : 'on'); ear.setAttribute('aria-label', sound.muted ? 'Turn sound on' : 'Turn sound off'); q('#sound-on').checked = !sound.muted;
    for (const b of el.querySelectorAll('[data-mph]')) b.classList.toggle('on', !!b.dataset.mph === settings.mph);
  };
  const set = open => { if (el.hidden !== open) return; el.hidden = !open; if (open) { show(); q('.box').scrollTop = 0; } onToggle(); };
  const mute = () => { sound.mute(); music.mute(sound.muted); show(); };
  const acts = { close: () => set(false), menu: () => set(el.hidden), map: () => onMap(), sound: mute, skip: () => { music.skip(); tune(); } };
  for (const part of [bar, el]) part.addEventListener('click', e => {
    const b = e.target.closest('button'); if (e.target === el) return set(false); if (!b) return;
    if (b.dataset.mph !== undefined) { choose('mph', !!b.dataset.mph); show(); } else acts[b.dataset.do]?.();
  });
  const torch = on => { choose('torch', on); if (NIGHT) q('#torch-on').checked = on; onTorch(on); }; if (NIGHT) q('#torch-on').onchange = e => torch(e.target.checked);
  q('#music').oninput = e => { choose('music', +e.target.value); music.volume(settings.music); tune(); };
  q('#assist').oninput = e => onAssist(+e.target.value); q('#sound-on').onchange = mute; q('#perf-on').onchange = e => choose('perf', e.target.checked); if (!inPark) q('#mini-on').onchange = e => choose('mini', e.target.checked);
  // the keyboard belongs to the skier: nothing you click keeps hold of it (or Space would press that button again)
  for (const type of ['pointerup', 'change']) addEventListener(type, () => { const a = document.activeElement; if (a && a !== document.body && a.type !== 'search') setTimeout(() => a.blur()); });
  show();
  return { get open() { return !el.hidden; }, toggle() { set(el.hidden); }, close() { set(false); }, mute, tune, torch };
}
