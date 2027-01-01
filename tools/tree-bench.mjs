// node tools/tree-bench.mjs OUT what:feet[:angle] ...   what = near (six close trees), close (from 7 m), levels (one tree at every detail),
// turns0..2 (the model above its picture from 12 sides, for each kind; angle = how far above you are),
// small0..2 (the same at the size they have on the screen)
import { createServer } from 'vite'; import { createRequire } from 'node:module'; import { mkdir, writeFile } from 'node:fs/promises';
const [out, ...jobs] = process.argv.slice(2), need = createRequire(import.meta.url); let pw; try { pw = need('playwright'); } catch { pw = need('/opt/node22/lib/node_modules/playwright'); }
const server = await createServer({ server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' }); await server.listen();
const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await browser.newPage();
page.on('console', m => m.type() !== 'debug' && console.log(m.text().slice(0, 1800))); page.on('pageerror', e => console.log('ERR', e.message));
await page.goto(server.resolvedUrls.local[0] + 'tools/tree-bench.html'); await page.waitForFunction(() => window.ready, null, { timeout: 60000 }); console.log(JSON.stringify(await page.evaluate(() => window.ready)));
await mkdir(out, { recursive: true });
for (const j of jobs) { const [what, ft, angle = 0] = j.split(':'), r = await page.evaluate(([f, w, a]) => /^(turns|small)/.test(w) ? turns(+f, +a, +w[5], w[0] === 's') : shoot(+f, w, +a), [ft, what, angle]); await writeFile(`${out}/${what}-${ft}-${angle}.png`, Buffer.from(r.url.split(',')[1], 'base64')); console.log(j, r.stats.join('  ')); }
await browser.close(); await server.close();
