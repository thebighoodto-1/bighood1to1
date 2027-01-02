// The loading pictures, step 1 of 2: photographs `load-*` views of the built game, then the same instant with a pink and a green sky so that
// the sky can be cut out exactly. Step 2 paints them: tools/paint-loading.py.   node tools/loading-shots.mjs DIR clear|sunset|night view,view [960x540]
import { preview } from 'vite'; import { createRequire } from 'node:module'; import { mkdirSync, writeFileSync } from 'node:fs'; import { VIEWS } from './views.mjs';
const pw = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright'), [,, out, sky, pick, size = '2560x1440'] = process.argv, [width, height] = size.split('x').map(Number); mkdirSync(out, { recursive: true });
const sv = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' }), b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width, height } }); p.on('pageerror', e => console.log(e.message)); await p.goto(sv.resolvedUrls.local[0] + '?sky=' + sky); await p.waitForFunction(() => window.game, null, { timeout: 100000, polling: 300 });
await p.evaluate(() => game.renderer.setAnimationLoop(null));
for (const v of (pick || 'cascade,vista,heather,horizon').split(',')) {
  const got = await p.evaluate(src => { const R = game.renderer, real = R.render, dome = game.scene.children.find(o => o.renderOrder === 1000); R.render = () => {};
    const q = (0, eval)(`(${src})`)(game); game.look(q.eye, q.to, q.stand); for (let i = 0; i < 2; i++) game.tick(16);
    if (q.lift && !q.lift.shut) for (let i = 0; i < 400 && !q.lift.chairs.some(c => c.up && Math.abs(c.u - q.from) < 0.5); i++) game.tick(33); // wait for a chair to hang between the terminal and its tower
    R.render = real; game.tick(1);
    const snap = () => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = R.domElement.width; c.height = R.domElement.height; g.fillRect(0, 0, c.width, c.height); g.drawImage(R.domElement, 0, 0); return c.toDataURL('image/png').split(',')[1]; };
    const list = [snap()], was = dome.material; for (const c of ['1.0, 0.0, 1.0', '0.0, 1.0, 0.0']) { dome.material = was.clone(); dome.material.fragmentShader = `void main() { gl_FragColor = vec4(${c}, 1.0); }`; R.render(game.scene, game.camera); list.push(snap()); } dome.material = was;
    const e = game.camera.matrixWorld.elements, level = Math.hypot(e[8], e[10]); // for the painter: how high the horizon stands in the picture (0 = top), and which way is right
    return { list, hz: 0.5 + 0.5 * game.camera.projectionMatrix.elements[5] * (-e[9]) / level, right: [e[0], e[2]], ahead: [-e[8] / level, -e[10] / level], shut: q.lift?.shut || '' }; }, VIEWS['load-' + v].toString());
  got.list.forEach((d, i) => writeFileSync(`${out}/${v}-${sky}-${['see', 'pink', 'green'][i]}.png`, Buffer.from(d, 'base64'))); delete got.list; writeFileSync(`${out}/${v}-${sky}.json`, JSON.stringify(got)); console.log(v, JSON.stringify(got));
}
await b.close(); process.exit();
