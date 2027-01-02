// The loading pictures, step 1 of 2: photographs each `load-*` view of the built game, then the same instant with a pink and a green sky so
// that the sky can be cut out exactly. Step 2 paints them: tools/paint-loading.py.   node tools/loading-shots.mjs DIR clear|sunset [view,view]
import { preview } from 'vite'; import { createRequire } from 'node:module'; import { mkdirSync, writeFileSync } from 'node:fs'; import { VIEWS } from './views.mjs';
const pw = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright'), [,, out, sky, pick] = process.argv; mkdirSync(out, { recursive: true });
const sv = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' }), b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 2560, height: 1440 } }); await p.goto(sv.resolvedUrls.local[0] + '?sky=' + sky); await p.waitForFunction(() => window.game, null, { timeout: 90000, polling: 300 });
await p.evaluate(() => game.renderer.setAnimationLoop(null));
for (const v of (pick || 'cascade,vista,heather,horizon').split(',')) {
  const got = await p.evaluate(src => { const q = (0, eval)(`(${src})`)(game), R = game.renderer, real = R.render, dome = game.scene.children.find(o => o.renderOrder === 1000); game.look(q.eye, q.to, q.stand);
    R.render = () => {}; for (let i = 0; i < 2; i++) game.tick(16); R.render = real; game.tick(16);
    const snap = () => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = R.domElement.width; c.height = R.domElement.height; g.fillRect(0, 0, c.width, c.height); g.drawImage(R.domElement, 0, 0); return c.toDataURL('image/png').split(',')[1]; };
    const list = [snap()], was = dome.material; for (const c of ['1.0, 0.0, 1.0', '0.0, 1.0, 0.0']) { dome.material = was.clone(); dome.material.fragmentShader = `void main() { gl_FragColor = vec4(${c}, 1.0); }`; R.render(game.scene, game.camera); list.push(snap()); } dome.material = was; return list; }, VIEWS['load-' + v].toString());
  got.forEach((d, i) => writeFileSync(`${out}/${v}-${sky}-${['see', 'pink', 'green'][i]}.png`, Buffer.from(d, 'base64'))); console.log(v);
}
await b.close(); process.exit();
