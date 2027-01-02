// Is the right music on at the right time, in the built game? node tools/music.mjs [OUT_DIR]: loading, skiing, the chair, the menu, mute, next song; with and without a click first.
import { preview } from 'vite'; import { createRequire } from 'node:module'; const need = createRequire(import.meta.url); let pw; try { pw = need('playwright'); } catch { pw = need('/opt/node22/lib/node_modules/playwright'); }
const out = process.argv[2], sv = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' }), wait = ms => new Promise(go => setTimeout(go, ms));
async function run(strict) {
  const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', `--autoplay-policy=${strict ? 'document-user-activation-required' : 'no-user-gesture-required'}`] }), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), log = (...a) => console.log(strict ? 'click first:' : 'free to play:', ...a);
  p.on('pageerror', e => log('ERROR', e.message)); await p.addInitScript(() => { const A = window.Audio; window.els = []; window.Audio = class extends A { constructor(...a) { super(...a); els.push(this); } }; });
  const state = () => p.evaluate(() => els.map(e => `${e.src.split('/').pop()} ${e.paused ? 'paused' : 'playing'} ${e.currentTime.toFixed(1)}s vol ${e.volume.toFixed(2)}`));
  await p.goto(sv.resolvedUrls.local[0]); await wait(3500); log('loading', await p.textContent('#tune'), await state()); if (out) await p.screenshot({ path: `${out}/loading-${strict}.png` });
  if (strict) { await p.mouse.click(600, 300); await wait(4000); log('after a click', await p.textContent('#tune'), await state()); }
  if (strict) return b.close();
  await p.waitForFunction(() => window.game && document.querySelector('#loading').classList.contains('gone'), null, { timeout: 90000, polling: 200 });
  await p.evaluate(() => { game.renderer.setAnimationLoop(null); game.renderer.render = () => {}; window.going = setInterval(() => game.tick(33), 33); }); await wait(2500); log('skiing', await state());
  await p.evaluate(() => { const l = game.lifts[0], c = l.line.centre(l.line.spec.load ?? 4); game.dropIn({ x: c.x, z: c.z, heading: [c.fx, c.fz], speed: 0.2 }); }); await p.keyboard.press('l'); await wait(14000); log('on the chair:', await p.evaluate(() => !!game.lifts[0].ride.state && !game.lifts[0].ride.state.waiting), await state());
  await p.keyboard.press(' '); await p.keyboard.press('7'); await wait(6500); log('skiing again', await state());
  await p.keyboard.press('h'); await wait(1800); log('menu', await p.textContent('#song'), await state()); if (out) { await p.evaluate(() => document.querySelector('#menu .settings').scrollIntoView()); await p.screenshot({ path: `${out}/menu.png` }); }
  await p.click('[data-do=skip]'); await wait(3000); log('next song', await p.textContent('#song'), await state()); await p.click('#menu .main'); await p.keyboard.press('n'); await wait(2500); log('muted', await state()); await p.keyboard.press('n'); await wait(3500); log('back on', await state()); await b.close();
}
await Promise.all([run(true), run(false)]); process.exit(0);
