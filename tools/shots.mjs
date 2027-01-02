// Screenshots and drawing cost of the built game from fixed viewpoints, so two versions can be compared like for like.
//   npm run build && node tools/shots.mjs OUT_DIR [view,view,...] [--dist DIR] [--port N] [--size 960x540] [--query "sky=overcast"]
// Runs headless in software, so the milliseconds only mean something next to another run on the same idle machine.
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, extname } from 'node:path';
import { VIEWS } from './views.mjs';

const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args.splice(i, 2)[1]; };
const dist = flag('dist', 'dist'), port = +flag('port', 0), [w, h] = flag('size', '960x540').split('x').map(Number), query = flag('query', ''), timed = +flag('frames', 3); // --frames 13: the median of that many frames, for comparing builds
const [out = 'shots', pick] = args, names = pick ? pick.split(',') : Object.keys(VIEWS);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png' };
const server = createServer(async (q, r) => {
  const path = decodeURIComponent(q.url.split('?')[0]), file = join(dist, path.endsWith('/') ? path + 'index.html' : path);
  try { const body = await readFile(file); r.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' }); r.end(body); } catch { r.writeHead(404); r.end(); }
});
await new Promise(r => server.listen(port, '127.0.0.1', r));
const playwright = (() => { const need = createRequire(import.meta.url); try { return need('playwright'); } catch { return need('/opt/node22/lib/node_modules/playwright'); } })();
const browser = await playwright.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: w, height: h } });
const errors = [];
page.on('pageerror', e => errors.push('page error: ' + e.message)); page.on('console', m => { if (m.type() === 'error' || /THREE|shader/i.test(m.text())) errors.push(`${m.type()}: ${m.text().slice(0, 1500)}`); });
const began = Date.now();
await page.goto(`http://127.0.0.1:${server.address().port}/?${query}`);
await page.waitForFunction(() => window.game || /Could not start/.test(document.getElementById('loading').textContent), null, { timeout: 600000, polling: 500 });
if (!(await page.evaluate(() => !!window.game))) { console.log(await page.textContent('#loading')); console.log(errors.join('\n')); process.exit(1); }
console.log(`loaded in ${((Date.now() - began) / 1000).toFixed(0)} s`);
await page.evaluate(() => { game.renderer.setAnimationLoop(null); document.querySelectorAll('.panel, #loading').forEach(e => { e.style.display = 'none'; }); });
await mkdir(out, { recursive: true });
const stats = {};
for (const name of names) {
  const t = Date.now();
  try {
    const info = await page.evaluate(([src, label, timed]) => {
      const pose = (0, eval)(`(${src})`)(game); if (!pose) return { skipped: label };
      if (pose.eye) game.look(pose.eye, pose.to, pose.stand);
      const px = new Uint8Array(4), gl = game.renderer.getContext(), done = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const n = pose.ticks || 3, render = game.renderer.render;
      for (let i = 0; i < n; i++) { game.renderer.render = i < n - 3 ? () => {} : render; pose.each?.(i); game.tick(pose.step || 16); } done(); // only the last frames need drawing
      const ms = []; for (let i = 0; i < timed; i++) { const a = performance.now(); game.tick(1); done(); ms.push(performance.now() - a); }
      const r = game.renderer.info.render;
      const seen = document.createElement('canvas'), from = game.renderer.domElement, g = seen.getContext('2d'); seen.width = from.width; seen.height = from.height; g.fillRect(0, 0, seen.width, seen.height); g.drawImage(from, 0, 0); // on black, as the page shows it
      return { ms: Math.round(ms.sort((a, b) => a - b)[ms.length >> 1]), calls: r.calls, triangles: r.triangles, url: seen.toDataURL('image/png') };
    }, [VIEWS[name].toString(), name, timed]);
    if (info.url) { await writeFile(join(out, name + '.png'), Buffer.from(info.url.split(',')[1], 'base64')); delete info.url; }
    stats[name] = info; console.log(name.padEnd(18), JSON.stringify(info), `(${((Date.now() - t) / 1000).toFixed(0)} s)`);
  } catch (e) { console.log(name, 'FAILED', e.message.slice(0, 600)); }
}
await writeFile(join(out, 'stats.json'), JSON.stringify(stats, null, 1));
if (errors.length) console.log([...new Set(errors)].join('\n'));
await browser.close(); server.close();
