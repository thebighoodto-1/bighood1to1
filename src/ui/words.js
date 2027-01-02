// How things are named and measured on screen. Pure, so it can be tested.
import { settings } from './settings.js';

const BASE = 1640, FOOT = 0.3048;
export const feet = metres => Math.round(metres / FOOT).toLocaleString('en-US') + ' ft';
/** World height (0 at the lodge) as feet above the sea. */
export const elevation = y => Math.round((y + BASE) / FOOT).toLocaleString('en-US');
export const speedUnit = () => (settings.mph ? 'mph' : 'km/h');
export const speedOf = metresPerSecond => Math.round(metresPerSecond * (settings.mph ? 2.23694 : 3.6));
/** Names come from the map data, so they are never trusted as page code. */
export const safe = text => text.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
export const miles = metres => `${(metres / 1609.34).toFixed(1)} mi`;

/** Trail colours on light ground, and the words that go with them. */
export const LEVELS = {
  green: { ink: '#178a47', word: 'Easier' }, blue: { ink: '#1660c4', word: 'More difficult' }, black: { ink: '#14171b', word: 'Most difficult' },
  double: { ink: '#c8102e', word: 'Experts only' }, park: { ink: '#dd6f12', word: 'Terrain park' },
};
export const kept = r => (r.level === 'double' ? 'Untouched' : r.gladed ? 'Glade' : r.groomed ? 'Groomed' : 'Ungroomed');

/** The sign-post symbol of a trail, as a small picture. */
export function mark(level) {
  const diamond = x => `<path d="M${x} 2.5l7.5 9.5-7.5 9.5L${x - 7.5} 12z" fill="#14171b" stroke="#fff" stroke-width="1.6"/>`;
  const shape = {
    green: '<circle cx="12" cy="12" r="9" fill="#22a559" stroke="#fff" stroke-width="1.6"/>', blue: '<rect x="3.5" y="3.5" width="17" height="17" rx="1.5" fill="#2b78e4" stroke="#fff" stroke-width="1.6"/>',
    black: diamond(12), double: diamond(8) + diamond(18), park: '<rect x="2" y="6" width="20" height="12" rx="6" fill="#ee7f22" stroke="#fff" stroke-width="1.6"/>',
    lift: '<path d="M2 7L22 2M12 4.5V11M6 11h12M6 11v7h12M18 11v3" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
    off: '<path d="M2 20L9 7l4 6 2.5-4L22 20z" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/>',
  }[level];
  return `<svg class="mark" viewBox="0 0 ${level === 'double' ? 26 : 24} 24" aria-hidden="true">${shape}</svg>`;
}

/** What you just did in the air, from the turning you did (radians): "360", "Backflip", "180 + Double frontflip", or nothing. */
export function trick(spin, flip) {
  const turn = Math.round(Math.abs(spin) / Math.PI) * 180, over = Math.round(Math.abs(flip) / (2 * Math.PI));
  const flips = over ? `${['', '', 'Double ', 'Triple '][over] ?? over + '× '}${flip > 0 ? 'backflip' : 'frontflip'}` : '';
  return [turn || '', flips].filter(Boolean).join(' + ').replace(/^[a-z]/, c => c.toUpperCase());
}

/** Runs as a skier thinks of them: pieces with one name and grade belong together, and start at their highest end. */
export function trails(runs, world) {
  const by = new Map(), g = world.core, inside = ([x, z]) => x > g.x0 && x < g.x1 && z > g.z0 && z < g.z1;
  for (const r of runs) {
    if (!r.line.some(inside)) continue;
    const high = world.height(...r.line[0]), low = world.height(...r.line.at(-1)), line = high >= low ? r.line : [...r.line].reverse();
    const key = r.name ? `${r.name}|${r.level}` : r, t = by.get(key) || by.set(key, { name: r.name, level: r.level, groomed: r.groomed, gladed: r.gladed, lit: false, lines: [], long: 0, top: -Infinity, foot: Infinity }).get(key);
    let long = 0; for (let i = 1; i < line.length; i++) long += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
    t.lines.push(line); t.lit ||= !!r.lit; t.long += long; t.foot = Math.min(t.foot, high, low);
    if (Math.max(high, low) > t.top && inside(line[0])) { t.top = Math.max(high, low); t.start = line; }
  }
  return [...by.values()].filter(t => t.start);
}
/** Where to put a skier at the top of a trail: a few metres in, pointing down it. */
export function trailHead({ name, start: [[ax, az], [bx, bz]] }) {
  const l = Math.hypot(bx - ax, bz - az) || 1, f = [(bx - ax) / l, (bz - az) / l], d = Math.min(6, l / 2);
  return { name, x: ax + f[0] * d, z: az + f[1] * d, heading: f, speed: 3 };
}
