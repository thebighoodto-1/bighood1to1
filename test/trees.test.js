import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conifer, farTree, KINDS } from '../src/world/meadows/trees/shapes.js';
import { WIDE, TURNS, REACH as REACH_OF, standing, individual, wedge } from '../src/world/meadows/trees/pictures.js';
import { snowLoad, SNOWLINE } from '../src/world/meadows/trees/snowline.js';
import { LEVELS, ROOT, REACH, THINNING, goneGlsl, rankLimit } from '../src/world/meadows/trees/levels.js';

const measure = g => {
  const p = g.getAttribute('position'); let wide = 0, top = 0;
  for (let i = 0; i < p.count; i++) { wide = Math.max(wide, Math.hypot(p.getX(i), p.getZ(i))); top = Math.max(top, p.getY(i)); }
  return { wide, top, tris: g.index.count / 3 };
};

test('far trees cost next to nothing and keep the outline of the close-up model', () => {
  KINDS.forEach((_, kind) => [0, 1].forEach(one => {
    const full = measure(conifer(kind, one)); assert.ok(full.tris > 1200 && full.tris < 3500, `full ${full.tris}`);
    assert.ok(full.wide < WIDE[kind] * 1.02, `kind ${kind} reaches ${full.wide.toFixed(3)}, its picture ${WIDE[kind]}`);
    assert.ok(REACH_OF[kind] > WIDE[kind], 'the wedge is wider than what it shows');
  }));
  const card = measure(wedge()), speck = measure(farTree());
  assert.equal(card.tris, 2); assert.ok(card.top >= 1); assert.equal(speck.tris, 1); assert.ok(Math.abs(speck.top - 1) < 0.01 && Math.abs(speck.wide / measure(conifer(0)).wide - 1) < 0.3, `speck ${speck.wide}`);
});

test('every tree stands one of three ways to the sun, near enough, and keeps its own look', () => {
  const sun = { x: 0.5, y: 0.6, z: -0.62 }, ways = new Set(), looks = new Set();
  for (let t = 0; t < 6.283; t += 0.01) {
    const s = standing(t, sun), off = (Math.atan2(sun.x, sun.z) - s) / (Math.PI * 2 / TURNS), way = Math.round(off);
    assert.ok(Math.abs(off - way) * Math.PI * 2 / TURNS <= 0.41, `turned ${off} away from its picture`);
    ways.add(((way % TURNS) + TURNS) % TURNS); const one = individual(s, 2); assert.ok(one === 0 || one === 1); looks.add(one);
  }
  assert.equal(ways.size, TURNS); assert.equal(looks.size, 2);
});

test('coarser squares hold a thinner share of the same trees, out to the edge of the terrain', () => {
  const sizes = Object.keys(LEVELS).map(Number).sort((a, b) => b - a);
  assert.equal(sizes[0], ROOT);
  assert.ok(REACH >= 15000);
  for (let i = 1; i < sizes.length; i++) {
    const coarse = LEVELS[sizes[i - 1]], fine = LEVELS[sizes[i]];
    assert.equal(coarse.child, sizes[i]);
    assert.ok(fine.keep > coarse.keep && fine.split < coarse.split);
  }
});

test('trees left off far squares are exactly ones that have already vanished', () => {
  const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (const t of THINNING) for (const d of [-0.01, 0.2, 0.5, 0.8, 1].map(f => t.from + (t.to - t.from) * f)) {
    const limit = rankLimit(d);
    assert.ok(limit <= 1 && limit >= LEVELS[ROOT].keep);
    for (let r = limit; r < t.fine; r += 0.001) assert.ok(THINNING.some(u => r < u.fine + 1e-9 && r >= u.keep && new Function('d', 'smoothstep', 'min', 'return ' + goneGlsl(u, r.toFixed(6)))(d, smoothstep, Math.min) > 0.99), `rank ${r} at ${d} m`);
  }
  for (const t of THINNING) for (let r = 0; r < 1; r += 0.01) for (const d of [10, t.from])
    assert.equal(new Function('d', 'smoothstep', 'min', 'return ' + goneGlsl(t, r.toFixed(6)))(d, smoothstep, Math.min), 0, `rank ${r} thinned too early at ${d} m`);
  assert.equal(rankLimit(100), 1);
});

test('trees are green below 5,800 ft, white above 6,100 ft, and change smoothly between', () => {
  const at = ft => snowLoad(ft * 0.3048);
  assert.equal(at(5000), 0); assert.equal(at(5800), 0); assert.equal(at(6100), 1); assert.equal(at(7200), 1); assert.ok(Math.abs(at(5950) - 0.5) < 1e-6);
  for (let ft = 5700, last = 0; ft <= 6200; ft += 5) { const v = at(ft); assert.ok(v >= last && v - last < 0.026, `a step at ${ft} ft`); last = v; }
  const [a, b] = SNOWLINE.match(/-?\d+\.\d+/g).map(Number); // the shaders use the same two heights, measured from the lodge
  assert.ok(Math.abs(a + 1640 - 5800 * 0.3048) < 0.01 && Math.abs(b + 1640 - 6100 * 0.3048) < 0.01);
});
