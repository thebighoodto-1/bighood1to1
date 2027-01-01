// How steady is the picture while moving? Flies the camera along the longest wooded run at 20 m/s, 30 pictures a second, and
// reports the mean and the slowest frames, with what the shadows redrew in them.  node tools/pace.mjs [--dist DIR] [--frames 60]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, extname } from 'node:path';
const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args.splice(i, 2)[1]; };
const dist = flag('dist', 'dist'), frames = +flag('frames', 60), query = flag('query', ''), farStep = +flag('farstep', 0); // --farstep 5 redraws the far shadows every 5 m, to time enough of them
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const server = createServer(async (q, r) => { const path = decodeURIComponent(q.url.split('?')[0]), file = join(dist, path.endsWith('/') ? path + 'index.html' : path);
  try { const body = await readFile(file); r.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' }); r.end(body); } catch { r.writeHead(404); r.end(); } });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const playwright = (() => { const need = createRequire(import.meta.url); try { return need('playwright'); } catch { return need('/opt/node22/lib/node_modules/playwright'); } })();
const browser = await playwright.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
await page.goto(`http://127.0.0.1:${server.address().port}/?${query}`); await page.waitForFunction(() => window.game, null, { timeout: 600000, polling: 500 });
const out = await page.evaluate(async ([frames, farStep]) => {
  const g = game, r = g.runs.filter(r => r.level === 'black' && !r.groomed).sort((a, b) => b.line.length - a.line.length)[0]; g.renderer.setAnimationLoop(null);
  const up = g.world.height(...r.line[0]) > g.world.height(...r.line.at(-1)) ? r.line : [...r.line].reverse(), px = new Uint8Array(4), gl = g.renderer.getContext();
  const at = d => { for (let i = 1; i < up.length; i++) { const [ax, az] = up[i - 1], [bx, bz] = up[i], l = Math.hypot(bx - ax, bz - az); if (d <= l) return [ax + (bx - ax) * d / l, az + (bz - az) * d / l]; d -= l; } return up.at(-1); };
  const pose = d => { const [x, z] = at(d), [tx, tz] = at(d + 25), y = g.world.height(x, z) + 2.5; return [[x, y, z], [tx, g.world.height(tx, tz) + 1, tz]]; };
  const [e, t] = pose(150); g.look(e, t); for (let i = 0; i < 12; i++) { g.tick(33); await new Promise(r => setTimeout(r, 60)); }
  const list = []; if (farStep && g.shadows?.maps) g.shadows.maps[2].step = farStep;
  for (let i = 0; i < frames; i++) {
    const [e, t] = pose(150 + i * 20 / 30); g.camera.position.set(...e); g.camera.lookAt(...t); g.skier.p[0] = t[0]; g.skier.p[1] = t[1]; g.skier.p[2] = t[2];
    const a = performance.now(); g.tick(33); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); list.push([performance.now() - a, g.shadows?.stats.redrawn || '']); await new Promise(r => setTimeout(r)); // lets background work arrive
  }
  return list;
}, [frames, farStep]);
const ms = out.map(f => f[0]), mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1), plain = out.filter(f => !f[1]).map(f => f[0]), sorted = [...ms].sort((a, b) => a - b);
console.log(`mean ${mean(ms).toFixed(0)}  median ${sorted[ms.length >> 1].toFixed(0)}  95% ${sorted[Math.floor(ms.length * 0.95)].toFixed(0)}  worst ${sorted.at(-1).toFixed(0)}`);
for (const k of new Set(out.map(f => f[1]))) { const a = out.filter(f => f[1] === k).map(f => f[0]); console.log(`${(k || 'no redraw').padEnd(12)} ${a.length} frames, mean ${mean(a).toFixed(0)}, worst ${Math.max(...a).toFixed(0)}, ${(mean(a) / mean(plain)).toFixed(2)}x`); }
await browser.close(); server.close();
