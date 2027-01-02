// The trail map (M). Drag to move, scroll to zoom, click a run, a lift or any spot and drop in there. The list beside it finds runs by name
// or grade. The game waits while it is open. The small map in the corner of the screen is cut from the same sheet.
import { paintSheet } from './mapSheet.js';
import { onChoice, settings } from './settings.js';
import { elevation, feet, kept, LEVELS, mark, miles, safe, trailHead, trails } from './words.js';

const SIZE = 1760, ORDER = ['green', 'blue', 'black', 'double', 'park'], LIFT = '#7a2233';
const DASH = t => (t.gladed ? [1, 2] : t.groomed ? [] : [3.2, 1.9]); // in line widths

/** lifts = [{ name, line, at? }] (no `at`: not running), places = [{ key, name, at }]. Each at() says where to put the skier. */
export function createMap(world, onPick, runs, { cover = null, lifts = [], places = [], night = false, onToggle = () => {} } = {}) {
  const g = world.core, span = g.x1 - g.x0, sheet = paintSheet(world, cover, SIZE);
  const list = trails(runs, world).sort((a, b) => ORDER.indexOf(a.level) - ORDER.indexOf(b.level) || a.name.localeCompare(b.name));
  const things = [...list.map(t => ({ kind: 'run', name: t.name || 'Unnamed run', t, level: t.level, lines: t.lines, at: () => trailHead(t), pin: t.start[0], text: `${night ? (t.lit ? 'Lit · ' : 'Dark · ') : ''}${LEVELS[t.level].word} · ${kept(t)} · ${miles(t.long)} · drops ${feet(t.top - t.foot)}`, go: 'Drop in at the top' })),
    ...lifts.map(l => ({ kind: 'lift', name: l.name, level: 'lift', lines: [l.line], at: l.at, pin: l.line[0], text: l.at ? `Chairlift · climbs ${feet(Math.abs(world.height(...l.line.at(-1)) - world.height(...l.line[0])))}` : l.note || 'Not running yet', go: 'Go to the bottom' })),
    ...places.map(p => { const a = p.at(); return { kind: 'place', name: p.name, level: 'off', lines: [], at: p.at, key: p.key, pin: [a.x, a.z], text: `${elevation(world.height(a.x, a.z))} ft · key ${p.key}`, go: 'Drop in here' }; })];
  const el = document.createElement('div'); el.id = 'map'; el.className = 'sheet'; el.hidden = true;
  const row = (o, i) => `<button type="button" class="row ${o.at ? '' : 'shut'}" data-i="${i}" data-level="${o.level}">${o.key ? `<kbd>${o.key}</kbd>` : mark(o.level)}<span>${safe(o.name)}</span><small>${o.kind === 'run' ? (night && o.t.lit ? '<b class="lit">Lit</b>' : kept(o.t)) : o.kind === 'lift' ? (o.at ? 'Open' : 'Closed') : elevation(world.height(...o.pin)) + ' ft'}</small></button>`;
  const rows = kind => things.map((o, i) => (o.kind === kind ? row(o, i) : '')).join('');
  el.innerHTML = `<div class="land"><canvas></canvas>
      <div class="zoom"><button type="button" data-do="in" aria-label="Zoom in">+</button><button type="button" data-do="out" aria-label="Zoom out">−</button><button type="button" data-do="you" title="Show me where I am">You</button><button type="button" data-do="all" title="Show the whole resort">All</button></div>
      <div class="pick-card" hidden><div><b></b><small></small></div><button type="button" class="main" data-do="go"></button></div></div>
    <aside><header><h2>Trail map</h2><button type="button" class="shut-it" data-do="close" aria-label="Close the map" title="Close (M)">×</button></header>
      <p>Click a run, a lift or any spot on the map, then drop in. Double-click to go straight there.</p>
      <input type="search" placeholder="Find a run or lift" aria-label="Find a run or lift" autocomplete="off" spellcheck="false">
      <div class="grades">${ORDER.filter(l => list.some(t => t.level === l)).map(l => `<button type="button" data-grade="${l}" title="${LEVELS[l].word}" aria-label="${LEVELS[l].word}">${mark(l)}</button>`).join('')}</div>
      <div class="key"><span><i></i>Groomed</span><span><i class="dash"></i>Ungroomed</span><span><i class="dot"></i>Glade</span>${night ? '<span><i class="glow"></i>Lit at night</span>' : ''}</div>
      <div class="list"><h3>Quick drop-ins</h3>${rows('place')}<h3>Lifts</h3>${rows('lift')}<h3>Runs</h3>${rows('run')}<p class="none" hidden>Nothing by that name.</p></div></aside>`;
  document.body.append(el);
  const q = s => el.querySelector(s), cv = q('canvas'), ctx = cv.getContext('2d'), land = q('.land'), card = q('.pick-card'), find = q('input'), buttons = [...el.querySelectorAll('.list button')];
  let view = null, chosen = null, over = null, you = null, grade = '', due = false;

  const dot = () => Math.min(2, devicePixelRatio || 1), wide = () => land.clientWidth, tall = () => land.clientHeight;
  const toPx = (x, z) => [(x - view.x) * view.k + wide() / 2, (z - view.z) * view.k + tall() / 2], toWorld = (px, py) => [(px - wide() / 2) / view.k + view.x, (py - tall() / 2) / view.k + view.z];
  const hold = () => { // never lose the mountain off the edge
    const least = Math.min(wide(), tall()) / span; view.k = Math.max(least, Math.min(4, view.k));
    const keep = (v, lo, hi, room) => (hi - lo <= room ? (lo + hi) / 2 : Math.max(lo + room / 2, Math.min(hi - room / 2, v))); view.x = keep(view.x, g.x0, g.x1, wide() / view.k); view.z = keep(view.z, g.z0, g.z1, tall() / view.k);
  };
  const everything = () => { const p = things.flatMap(o => (o.kind === 'lift' && o.at ? o.lines[0] : o.kind === 'place' ? [o.pin] : [])), xs = p.map(a => a[0]), zs = p.map(a => a[1]), lo = [Math.min(...xs, -500), Math.min(...zs, -500)], hi = [Math.max(...xs, 500), Math.max(...zs, 300)];
    view = { x: (lo[0] + hi[0]) / 2, z: (lo[1] + hi[1]) / 2, k: Math.min(wide() / (hi[0] - lo[0] + 500), tall() / (hi[1] - lo[1] + 400)) }; hold(); draw(); };
  const zoom = (by, px = wide() / 2, py = tall() / 2) => { const [x, z] = toWorld(px, py); view.k *= by; hold(); const [u, w] = toWorld(px, py); view.x += x - u; view.z += z - w; hold(); draw(); };
  const trace = (c, line, put) => { c.beginPath(); line.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...put(...p))); };
  /** All runs and lifts, `w` thick, on any canvas. */
  const lines = (c, put, w, show = () => true) => {
    c.lineJoin = c.lineCap = 'round';
    if (night) for (const o of things) if (o.kind === 'run' && o.t.lit && show(o)) for (const line of o.lines) { trace(c, line, put); c.setLineDash([]); c.strokeStyle = '#ffd24a90'; c.lineWidth = w * 3.2 + 6; c.stroke(); } // floodlit
    for (const o of things) if (o.kind === 'run' && show(o)) for (const line of o.lines) { trace(c, line, put); c.setLineDash([]); c.strokeStyle = '#ffffffd0'; c.lineWidth = w + 2.4; c.stroke(); }
    for (const o of things) if (o.kind === 'run' && show(o)) for (const line of o.lines) { trace(c, line, put); c.lineCap = o.t.gladed ? 'round' : 'butt'; c.setLineDash(DASH(o.t).map(v => v * w)); c.strokeStyle = LEVELS[o.level].ink; c.lineWidth = w; c.stroke(); }
    c.setLineDash([]); c.lineCap = 'round';
    for (const o of things) if (o.kind === 'lift') { trace(c, o.lines[0], put); c.strokeStyle = '#ffffffd0'; c.lineWidth = w + 1.6; c.stroke(); c.strokeStyle = o.at ? LIFT : '#7d8590'; c.lineWidth = Math.max(1.4, w * 0.5); c.stroke(); for (const end of [o.lines[0][0], o.lines[0].at(-1)]) { const [x, y] = put(...end); c.fillStyle = c.strokeStyle; c.beginPath(); c.arc(x, y, w * 0.85 + 1, 0, 7); c.fill(); } }
  };
  const arrow = (c, x, y, turn, r) => { c.save(); c.translate(x, y); c.rotate(turn); c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 0.72, r * 0.8); c.lineTo(0, r * 0.42); c.lineTo(-r * 0.72, r * 0.8); c.closePath(); c.lineWidth = r * 0.4; c.lineJoin = 'round'; c.strokeStyle = '#fff'; c.stroke(); c.fillStyle = '#ff6a1f'; c.fill(); c.restore(); };
  const wanted = o => (!grade || o.level === grade) && o.name.toLowerCase().includes(find.value.trim().toLowerCase());

  function paint() {
    due = false; if (el.hidden) return;
    const W = wide(), H = tall(), d = dot(); if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
    ctx.setTransform(d, 0, 0, d, 0, 0); ctx.fillStyle = '#cfdcec'; ctx.fillRect(0, 0, W, H); ctx.imageSmoothingQuality = 'high';
    const [x0, y0] = toPx(g.x0, g.z0); ctx.drawImage(sheet, x0, y0, span * view.k, span * view.k);
    const w = Math.max(2.6, Math.min(8, view.k * 9)), some = grade || find.value.trim();
    if (some) { ctx.globalAlpha = 0.28; lines(ctx, toPx, w, o => !wanted(o)); ctx.globalAlpha = 1; } lines(ctx, toPx, w, some ? wanted : undefined);
    for (const o of new Set([over, chosen])) if (o?.lines) for (const line of o.lines) { trace(ctx, line, toPx); ctx.strokeStyle = '#ffc21f'; ctx.lineWidth = w + 7; ctx.stroke(); ctx.strokeStyle = o.kind === 'lift' ? LIFT : LEVELS[o.level].ink; ctx.lineWidth = w; ctx.stroke(); }
    // names: what you point at first, then lifts and places, then the longest runs, and none on top of another
    const taken = []; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.lineJoin = 'round';
    const write = (text, x, y, ink, font, must) => {
      ctx.font = font; const wd = ctx.measureText(text).width; if (x < 2 || x + wd > W - 2 || y < 8 || y > H - 8) { if (!must) return false; x = Math.max(4, Math.min(W - wd - 4, x)); y = Math.max(10, Math.min(H - 10, y)); }
      if (!must && taken.some(([a, b, c]) => x < a + c + 6 && x + wd + 6 > a && Math.abs(y - b) < 17)) return false;
      taken.push([x, y, wd]); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.strokeText(text, x, y); ctx.fillStyle = ink; ctx.fillText(text, x, y); return true;
    };
    const along = (o, font, must) => { const line = o.lines.reduce((a, b) => (b.length > a.length ? b : a)); for (const f of [0.5, 0.32, 0.68, 0.18, 0.84]) { const i = (line.length - 1) * f, a = line[Math.floor(i)], b = line[Math.ceil(i)], t = i % 1, [x, y] = toPx(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); if (write(o.name, x + w + 3, y, o.kind === 'lift' ? (o.at ? LIFT : '#5d6570') : LEVELS[o.level].ink, font, must)) return; } };
    const pin = (x, z, text, ink) => { const [u, v] = toPx(x, z); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(u, v, 10.5, 0, 7); ctx.fill(); ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(u, v, 8.5, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '700 11px system-ui'; ctx.textAlign = 'center'; ctx.fillText(text, u, v + 0.5); ctx.textAlign = 'left'; taken.push([u - 11, v, 22]); };
    for (const o of things) if (o.kind === 'place') pin(...o.pin, o.key, '#17324f');
    { const [u, v] = toPx(0, 0); ctx.fillStyle = '#17324f'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(u - 8, v + 6); ctx.lineTo(u - 8, v - 1); ctx.lineTo(u, v - 8); ctx.lineTo(u + 8, v - 1); ctx.lineTo(u + 8, v + 6); ctx.closePath(); ctx.stroke(); ctx.fill(); write('Lodge', u + 12, v, '#17324f', '700 13px system-ui', true); }
    for (const o of new Set([over, chosen])) if (o?.lines?.length) along(o, '700 15px system-ui', true);
    for (const o of things) if (o.kind === 'lift' && o !== over && o !== chosen) along(o, `700 12.5px system-ui`);
    for (const o of things.filter(o => o.kind === 'run' && o.t.name && o !== over && o !== chosen && (!some || wanted(o))).sort((a, b) => b.t.long - a.t.long)) { ctx.font = '600 12px system-ui'; if (some || o.t.long * view.k > ctx.measureText(o.name).width * 0.8) along(o, '600 12px system-ui'); }
    if (chosen) { const [u, v] = toPx(...chosen.pin); ctx.fillStyle = '#ffc21f'; ctx.strokeStyle = '#17324f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(u, v - 15, 8, Math.PI * 0.85, Math.PI * 2.15); ctx.lineTo(u, v); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#17324f'; ctx.beginPath(); ctx.arc(u, v - 15, 2.8, 0, 7); ctx.fill(); }
    if (you) { const [u, v] = toPx(you.x, you.z); arrow(ctx, u, v, you.turn, 12); write('You', u + 14, v, '#c2410c', '700 13px system-ui', true); }
    // how far is how far
    const long = [100, 250, 500, 1000, 2500].map(f => [f, f * 0.3048 * view.k]).filter(([, p]) => p < 150).at(-1); if (long) { ctx.strokeStyle = '#17324f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(W - 20 - long[1], H - 16); ctx.lineTo(W - 20 - long[1], H - 11); ctx.lineTo(W - 20, H - 11); ctx.lineTo(W - 20, H - 16); ctx.stroke(); ctx.fillStyle = '#17324f'; ctx.font = '600 11px system-ui'; ctx.textAlign = 'right'; ctx.fillText(`${long[0].toLocaleString('en-US')} ft`, W - 20, H - 23); ctx.textAlign = 'left'; }
  }
  const draw = () => { if (!due) { due = true; requestAnimationFrame(paint); } };

  /** The run, lift or place within reach of the pointer. */
  function near(px, py) {
    let best = null, d = 11;
    for (const o of things) {
      if (o.kind === 'place') { const [u, v] = toPx(...o.pin), e = Math.hypot(u - px, v - py) - 6; if (e < d) { d = e; best = o; } continue; }
      for (const line of o.lines) for (let i = 1; i < line.length; i++) { const [ax, ay] = toPx(...line[i - 1]), [bx, by] = toPx(...line[i]), dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1))), e = Math.hypot(ax + dx * t - px, ay + dy * t - py); if (e < d) { d = e; best = o; } }
    }
    return best;
  }
  const spot = (px, py) => { const [x, z] = toWorld(px, py); return x > g.x0 && x < g.x1 && z > g.z0 && z < g.z1 ? { kind: 'spot', name: 'This spot', pin: [x, z], at: () => world.spawnAt(x, z, 'Map drop'), text: `${elevation(world.height(x, z))} ft`, go: 'Drop in here' } : null; };
  function choose(o, show) {
    chosen = o; card.hidden = !o;
    if (o) { card.querySelector('b').innerHTML = (o.level ? mark(o.level) : '') + safe(o.name); card.querySelector('small').textContent = o.text; const go = card.querySelector('button'); go.textContent = o.go; go.hidden = !o.at; }
    buttons.forEach(b => b.classList.toggle('on', things[b.dataset.i] === o));
    if (o && show) { const p = o.lines.flat(); if (p.length) { const xs = p.map(a => a[0]), zs = p.map(a => a[1]); view.x = (Math.min(...xs) + Math.max(...xs)) / 2; view.z = (Math.min(...zs) + Math.max(...zs)) / 2; view.k = Math.min(view.k * 2.2 + 0.1, Math.max(view.k, Math.min(wide() / (Math.max(...xs) - Math.min(...xs) + 500), tall() / (Math.max(...zs) - Math.min(...zs) + 500)))); } else [view.x, view.z] = o.pin; hold(); }
    draw();
  }
  const go = () => { if (!chosen?.at) return; const at = chosen.at(); set(false); onPick(at); };
  function set(open, at) {
    if (el.hidden !== open) return; el.hidden = !open;
    if (open) { you = at || null; over = null; if (!view) everything(); choose(null); hold(); if (you) { const [u, v] = toPx(you.x, you.z); if (u < 0 || v < 0 || u > wide() || v > tall()) { view.x = you.x; view.z = you.z; hold(); } } draw(); } else find.blur();
    onToggle();
  }
  const sift = () => { let any = false; for (const b of buttons) { const ok = wanted(things[b.dataset.i]); b.hidden = !ok; any ||= ok; } for (const h of el.querySelectorAll('.list h3')) { let n = h.nextElementSibling, some = false; while (n?.tagName === 'BUTTON') { some ||= !n.hidden; n = n.nextElementSibling; } h.hidden = !some; } q('.none').hidden = any; draw(); };

  let drag = null, moved = 0;
  const where = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', e => { drag = where(e); moved = 0; cv.setPointerCapture?.(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    const p = where(e); if (drag) { moved += Math.hypot(p[0] - drag[0], p[1] - drag[1]); if (moved > 4) { view.x -= (p[0] - drag[0]) / view.k; view.z -= (p[1] - drag[1]) / view.k; drag = p; hold(); cv.style.cursor = 'grabbing'; draw(); } return; }
    const o = near(...p); cv.style.cursor = o ? 'pointer' : 'crosshair'; if (o !== over) { over = o; draw(); }
  });
  cv.addEventListener('pointerup', e => { const was = drag; drag = null; if (was && moved <= 4) { const p = where(e); choose(near(...p) || spot(...p)); } cv.style.cursor = 'crosshair'; });
  cv.addEventListener('pointercancel', () => { drag = null; }); cv.addEventListener('pointerleave', () => { if (over) { over = null; draw(); } });
  cv.addEventListener('dblclick', go);
  cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * (e.ctrlKey ? 0.01 : 0.0022)), ...where(e)); }, { passive: false });
  addEventListener('resize', () => { if (!el.hidden) { hold(); draw(); } });
  find.addEventListener('input', sift);
  find.addEventListener('keydown', e => { // typing must not steer the skier
    if (e.code !== 'Escape') e.stopPropagation(); if (e.key === 'Enter') { const b = buttons.find(b => !b.hidden); if (b) { choose(things[b.dataset.i], true); find.blur(); } }
  });
  const acts = { in: () => zoom(1.5), out: () => zoom(1 / 1.5), all: everything, go, close: () => set(false), you: () => { if (you) { view.x = you.x; view.z = you.z; view.k = Math.max(view.k, 0.6); hold(); draw(); } } };
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.i) choose(things[b.dataset.i], true); else if (b.dataset.grade) { grade = grade === b.dataset.grade ? '' : b.dataset.grade; for (const c of el.querySelectorAll('[data-grade]')) c.classList.toggle('on', c.dataset.grade === grade); sift(); } else acts[b.dataset.do]?.();
  });
  q('.list').addEventListener('pointerover', e => { const o = things[e.target.closest('button')?.dataset.i] || null; if (o !== over) { over = o; draw(); } }); q('.list').addEventListener('pointerleave', () => { over = null; draw(); });

  /** The small map: north up, you in the middle. Cut from a copy of the sheet with the runs already on it, a few times a second. */
  function createMini(box, across = 900) {
    const small = document.createElement('canvas'), px = 168, side = SIZE, whole = document.createElement('canvas'); whole.width = whole.height = side;
    const w = whole.getContext('2d'); w.drawImage(sheet, 0, 0); lines(w, (x, z) => [(x - g.x0) / span * side, (z - g.z0) / span * side], 3.6);
    const d = dot(); small.width = small.height = px * d; const c = small.getContext('2d'), holder = document.createElement('button'); holder.type = 'button'; holder.id = 'mini'; holder.title = 'Trail map (M)'; holder.append(small); box.append(holder);
    onChoice(() => { holder.hidden = !settings.mini; }); let last = -1e9, seen = '';
    return { el: holder, update(at, now) {
      if (holder.hidden || now - last < 120) return; last = now; const key = `${at.x.toFixed(0)},${at.z.toFixed(0)},${at.turn.toFixed(1)}`; if (key === seen) return; seen = key;
      const s = across / span * side; c.fillStyle = '#cfdcec'; c.fillRect(0, 0, small.width, small.height); c.drawImage(whole, (at.x - g.x0) / span * side - s / 2, (at.z - g.z0) / span * side - s / 2, s, s, 0, 0, small.width, small.height);
      arrow(c, small.width / 2, small.height / 2, at.turn, 8.5 * d);
    } };
  }
  return { get open() { return !el.hidden; }, toggle(at) { set(el.hidden, at); }, close() { set(false); }, go, createMini };
}
