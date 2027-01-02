// npm run build && node tools/rides.mjs 0,1 [sky=night] : rides those lifts (numbers in LIFTS; 10 is Blue, which does not run) from bottom to top in the built game at four
// times speed with drawing off, then pushes off with W for 14 s. Each lift takes about 20 s; run a few at once.
import { preview } from 'vite'; import { createRequire } from 'node:module';
const need = createRequire(import.meta.url); let pw; try { pw = need('playwright'); } catch { pw = need('/opt/node22/lib/node_modules/playwright'); }
const sv = await preview({ preview:{port:0,host:'127.0.0.1'}, logLevel:'error' });
const b = await pw.chromium.launch({ args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport:{width:480,height:270} }); const errs=new Set();
p.on('pageerror',e=>errs.add('PAGE '+e.message)); p.on('console',m=>{ if(m.type()==='error') errs.add(m.text().slice(0,300)); });
await p.goto(sv.resolvedUrls.local[0] + '?' + (process.argv[3] || '')); await p.waitForFunction(()=>window.game,null,{timeout:90000,polling:300});

await p.evaluate(()=>{ game.renderer.setAnimationLoop(null); game.renderer.render=()=>{}; game.sound.update=()=>{}; });
for (const n of (process.argv[2] || '0,1,2,3,4,5,6,7,8,9').split(',').map(Number)) console.log(JSON.stringify(await p.evaluate(async n=>{
  const l=game.lifts[n],L=l.line,c=L.centre(L.load),d=game.world;
  // stand just short of the loading spot, facing uphill
  const seat=L.place?.(L.load,true)||c; game.dropIn({x:c.x-c.fx*2,z:c.z-c.fz*2,heading:[c.fx,c.fz],speed:0.5});
  const key=(t,code)=>dispatchEvent(new KeyboardEvent(t,{code,key:code}));
  l.goal=4; let on=null,off=null,t=0,maxSwing=0,near=1e9,low=1e9; const s0=performance.now();
  for(;t<900&&performance.now()-s0<70000;t+=1/30){ if(!on&&Math.round(t*30)%15===0){key('keydown','KeyL');key('keyup','KeyL');} game.tick(1000/30); const s=game.skier,r=l.ride.state;
    if(!on&&r&&!r.waiting)on=t; if(on&&!off){ const k=l.ride.state?.k; if(k!=null&&l.chairs[k])maxSwing=Math.max(maxSwing,Math.abs(l.chairs[k].pv||0)); if(t-on>8&&r)low=Math.min(low,s.p[1]-d.height(s.p[0],s.p[2])); if(!r)off=t; if(!s.p.every(Number.isFinite))return{n,nan:t}; }
    if(off&&t>off+0.5&&!window.w){window.w=1;key('keydown','KeyW');} if(off&&t>off+14)break; if(!on&&t>60)break; }
  key('keyup','KeyW');window.w=0;l.goal=1;const s=game.skier,e=L.centre(L.length); return {lift:L.name,boarded:on?.toFixed(1),rideSeconds:off&&(off-on).toFixed(0),expect:(L.length/L.spec.speed/4).toFixed(0),crashed:s.crashed,speedAfter:Math.hypot(...s.v).toFixed(1),fromTop:Math.hypot(s.p[0]-e.x,s.p[2]-e.z).toFixed(0),maxSwing:maxSwing.toFixed(2),lowestOverSnow:low.toFixed(1),hint:s.hint};
},n)));
console.log('errors',[...errs]); await b.close(); process.exit(0);
