// node tools/listen.mjs OUT_DIR : records scripted moments through the game's sound code, one WAV each, to hear or measure a change.
import { createServer } from 'vite'; import { createRequire } from 'node:module'; import { mkdir, writeFile } from 'node:fs/promises';
const out = process.argv[2] || 'sounds', need = createRequire(import.meta.url); let pw; try { pw = need('playwright'); } catch { pw = need('/opt/node22/lib/node_modules/playwright'); }
const server = await createServer({ server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' }); await server.listen();
const browser = await pw.chromium.launch(), page = await browser.newPage(); page.on('console', m => console.log(m.text().slice(0, 600))); page.on('pageerror', e => console.log('ERR', e.message));
await page.goto(server.resolvedUrls.local[0] + 'tools/listen.html'); await page.waitForFunction(() => window.scenes, null, { timeout: 30000 }); await mkdir(out, { recursive: true });
const wav = pcm => { const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(176400, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40); return Buffer.concat([h, pcm]); };
for (const [i, name] of (await page.evaluate(() => scenes)).entries()) { const t = Date.now(), pcm = Buffer.from(await page.evaluate(n => record(n), name), 'base64'); await writeFile(`${out}/${i + 1} ${name.replace(/[:,]/g, '')}.wav`, wav(pcm)); console.log(name, `(${((Date.now() - t) / 1000).toFixed(1)} s)`); }
await browser.close(); await server.close();
