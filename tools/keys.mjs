// Presses real keys in the built game (drawing off) and says which ones worked, on any kind of sound device: node tools/keys.mjs DIST [48000|96000|none]
import { preview } from 'vite'; import { createRequire } from 'node:module';
const pw=createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright'), [,,dist=process.cwd()+'/dist',rate]=process.argv, sv=await preview({preview:{port:0,host:'127.0.0.1'},build:{outDir:dist},logLevel:'error'}), b=await pw.chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}), p=await b.newPage({viewport:{width:640,height:360}});
const errs={}; p.on('pageerror',e=>{const m=e.message.slice(0,200);errs[m]=(errs[m]||0)+1;});
await p.addInitScript(rate=>{ const A=window.AudioContext; window.made=0; window.AudioContext=class extends A{constructor(){ if(rate==='none')throw new Error('no sound device'); super(rate?{sampleRate:+rate}:{}); window.made++; window.rate=this.sampleRate; }}; },rate);
await p.goto(sv.resolvedUrls.local[0]); await p.waitForFunction(()=>window.game,null,{timeout:60000,polling:300}); await p.evaluate(()=>{game.renderer.render=()=>{};});
const s=()=>p.evaluate(()=>({x:game.skier.p[0],z:game.skier.p[2],dir:Math.atan2(game.skier.v[0],game.skier.v[2])*57.3,vy:game.skier.v[1],g:game.skier.grounded})), wait=ms=>p.waitForTimeout(ms), out={};
await p.keyboard.press('9'); await wait(700); let a=await s(); out['9 drop-in']=Math.hypot(a.x,a.z+1100)<40;
await p.keyboard.press('8'); await wait(700); a=await s(); out['8 drop-in']=Math.hypot(a.x+1200,a.z+1500)<40;
await p.keyboard.press('7'); await wait(700); let h=await s(); out['7 drop-in']=Math.hypot(h.x+1400,h.z+2100)<40;
await p.keyboard.down('d'); await wait(900); await p.keyboard.up('d'); a=await s(); out['D steers']=Math.abs(a.dir-h.dir)>20; await wait(900);
await p.keyboard.down(' '); await wait(450); await p.keyboard.up(' '); let air=false; for(let i=0;i<12;i++){await wait(40); air||=!(await s()).g;} out['Space jumps']=air;
const vis=()=>p.evaluate(()=>[...document.querySelectorAll('canvas')].some(c=>c!==game.renderer.domElement&&c.offsetParent!==null&&c.width>800)); await p.keyboard.press('m'); await wait(200); out['M map']=await vis(); await p.keyboard.press('m');
await p.evaluate(()=>{const q=game.lifts[0].ride.spot();game.dropIn({x:q.x-q.fx*12,z:q.z-q.fz*12,heading:[q.fx,q.fz],speed:0});}); await wait(150); await p.keyboard.press('l'); await wait(100); out['L lift']=await p.evaluate(()=>!!game.lifts[0].ride.state);
await wait(600); console.log(dist.slice(-9),'rate',await p.evaluate(()=>window.rate),'contexts made',await p.evaluate(()=>window.made),JSON.stringify(out),'loudness',await p.evaluate(()=>game.sound.level?.().toFixed(4)),'errors',errs); await b.close(); process.exit(0);
