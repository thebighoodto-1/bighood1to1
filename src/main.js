// Entry point: load a world, then run input -> physics -> rider -> effects -> camera -> render.
import * as THREE from 'three';
import './style.css';
import { setWorld } from './world/current.js';
import { createScene, SUN } from './scene.js';
import { conditions } from './world/meadows/conditions.js';
import { createSky } from './world/meadows/sky.js';
import { createSkier, reset, step } from './ski/physics.js';
import { SIZE } from './rider/character.js';
import { createRiderModel } from './rider/model.js';
import { createPoser } from './rider/pose.js';
import { createRagdoll } from './rider/ragdoll.js';
import { air } from './rider/wind.js';
import { createSnowFx } from './fx/snow.js';
import { createFollowCamera } from './camera/follow.js';
import { createInput } from './input.js';
import { createHud } from './ui/hud.js';
import { createLoading } from './ui/loading.js';
import { createMenu } from './ui/menu.js';
import { createMap } from './ui/map.js';
import { trails } from './ui/words.js';
import { warmUp } from './core/warmup.js';
import { createMeter } from './ui/meter.js';
import { park } from './world/park/course.js';
import { buildParkView } from './world/park/view.js';
import { loadPacks } from './world/meadows/pack.js';
import { createMeadows } from './world/meadows/terrain.js';
import { buildMeadowsView } from './world/meadows/view.js';
import { clearings, lanes } from './world/meadows/base/site.js';
import { buildBase } from './world/meadows/base/index.js';
import { placeRocks, rockHit } from './world/meadows/rocks.js';
import { buildRocks } from './world/meadows/rockView.js';
import { createForest } from './world/meadows/trees/forest.js';
import { buildForestView } from './world/meadows/trees/view.js';
import { loadOsm } from './world/meadows/osm.js';
import { classifyRuns } from './world/meadows/runs.js';
import { createRunMap } from './world/meadows/runMap.js';
import { buildFences } from './world/meadows/fences.js';
import { buildRunSigns } from './world/meadows/runSigns.js';
import { createFreeCamera } from './camera/free.js';
import { createSound, wasMuted } from './audio/sound.js';
import { createMusic } from './audio/music.js';
import { settings } from './ui/settings.js';
import { treeWind } from './world/meadows/trees/models.js';
import { LIFTS, withRetired } from './world/meadows/lift/lifts.js';
import { createLine } from './world/meadows/lift/line.js';
import { buildLiftView } from './world/meadows/lift/view.js';
import { createSwing } from './world/meadows/lift/swing.js';
import { createLiftSpeed } from './ui/liftSpeed.js';
import { createRide } from './world/meadows/lift/ride.js';
import { gradeLifts } from './world/meadows/lift/earthworks.js';
import { fittings, lampsOf, placeFloods } from './world/meadows/night/lit.js';
import { bakeGlow } from './world/meadows/night/glow.js';
import { NIGHT, caster, lightAt, showGlow } from './world/meadows/night/light.js';
import { buildGlare, buildMasts } from './world/meadows/night/masts.js';
import { createHeadlamp } from './rider/headlamp.js';
import { createBuilder } from './world/meadows/build/builder.js';

const $ = id => document.getElementById(id);
const inPark = new URLSearchParams(location.search).has('park');

const loading = createLoading($('loading'));
// music starts with the loading screen if the browser lets it, or else at the first key or click
let tuned = () => {}; const music = createMusic({ base: `${import.meta.env.BASE_URL}music/`, volume: settings.music, muted: wasMuted(), onSong: (song, blocked) => { loading.tune(song, blocked); tuned(); } });
let beat = performance.now(); setInterval(() => { const t = performance.now(); music.step(Math.min(0.6, (t - beat) / 1000)); beat = t; }, 50); music.step(0.05); // (by the clock: loading holds these up)
for (const type of ['keydown', 'pointerdown', 'pointerup']) addEventListener(type, () => music.press());
document.addEventListener('visibilitychange', () => music.hide(document.hidden));

async function start() {
  await loading.step('Getting ready', 0.02);
  const world = setWorld(inPark ? park : createMeadows(await loadPacks(`${import.meta.env.BASE_URL}data/`, (n, of) => loading.show('Downloading the mountain', 0.02 + 0.3 * n / of))));
  await loading.step('Setting up the light', 0.34);
  const { scene, camera, renderer, shadows } = createScene(inPark);
  const osm = inPark ? null : withRetired(await loadOsm(`${import.meta.env.BASE_URL}data/`));
  await loading.step('Putting up the lifts', 0.38);
  const lines = LIFTS.flatMap(spec => { const data = osm?.lifts?.find(l => l.name === spec.map); return data ? [createLine(world, data, spec)] : []; });
  if (!inPark) { gradeLifts(world, lines); for (const l of lines) l.settle(); } // station pads first (the builder copies the ground), then fit the ropes over it
  const runs = classifyRuns(osm), runMap = inPark ? null : createRunMap(world, [...runs, ...lanes()]);
  if (osm) osm.clear = [...(osm.clear || []), ...clearings(lines)]; // no trees where buildings stand (before the builder takes its copy)
  const floods = inPark ? [] : placeFloods(world, runs, lines, createForest(world, osm).cover); // floodlights stand by the lit runs, day and night
  if (osm) osm.clear.push(...floods.map(f => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [f.x + a * 2.6, f.z + b * 2.6])));
  const builder = inPark ? null : createBuilder(world, osm, SUN);
  let woodland = null; await loading.step('Laying down the snow', 0.44);
  const view = inPark ? buildParkView(scene) : buildMeadowsView(scene, world, SUN, builder, (woodland = createForest(world, osm)).cover);
  const sky = inPark ? null : createSky(scene, SUN, renderer);
  await loading.step('Growing the forest', 0.58);
  const forest = inPark ? null : buildForestView(scene, renderer, woodland, builder, SUN);
  await loading.step('Opening the lodge', 0.7);
  const lifts = lines.map(line => { const shut = !line.count ? 'retired' : NIGHT && !line.spec.night ? 'closed at night' : ''; return { line, shut, view: buildLiftView(scene, line, world, !!shut), ride: createRide(world, line, shut), swing: createSwing(line, shut ? 0 : 1), chairs: null, goal: shut ? 0 : 1 }; });
  const masts = inPark ? null : buildMasts(scene, floods); let glare = null;
  if (NIGHT && !inPark) { await loading.step('Switching on the lights', 0.74); const lamps = lampsOf(floods, fittings(world, lines)); showGlow(bakeGlow(world.height, lamps, woodland.trees), lamps); glare = buildGlare(scene, floods, lamps, lines); }
  const base = inPark ? null : buildBase(scene, world), rocks = inPark ? [] : placeRocks(world, osm, lines), rocky = inPark ? null : buildRocks(scene, rocks), rockAt = rockHit(rocks);
  const liftSpeed = createLiftSpeed();
  const cancelRides = () => lifts.forEach(l => l.ride.cancel()), towerHit = p => lifts.some(l => l.line.hit(p)) || !!base?.hit(p) || !!masts?.hit(p) || rockAt(p);
  const model = createRiderModel(scene); model.rider.userData.moving = true; // (its shadow is redrawn every frame)
  const poser = createPoser(model), ragdoll = createRagdoll(model, poser);
  const fx = createSnowFx(scene, model.rider, { tracks: inPark }), follow = createFollowCamera(camera, renderer.domElement);
  const torch = NIGHT && !inPark ? createHeadlamp(model.rider) : null; if (torch) torch.on = settings.torch;
  // at night you start on a lit run, a little below the top of the lift that serves most of them
  const nightStart = () => {
    const top = lines[0].centre(lines[0].length), off = t => Math.hypot(t.start[0][0] - top.x, t.start[0][1] - top.z), line = trails(runs.filter(r => r.lit), world).sort((a, b) => off(a) - off(b))[0].start;
    for (let i = 1, left = 90; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], l = Math.hypot(bx - ax, bz - az) || 1; if (left < l || i === line.length - 1) { const d = Math.min(left, l), h = [(bx - ax) / l, (bz - az) / l]; return { name: 'Night start', x: ax + h[0] * d, z: az + h[1] * d, heading: h, speed: 3 }; } left -= l; }
  };
  let spawn = torch && lines.length ? nightStart() : world.spawns[0], s = createSkier(spawn), marker = null;

  let hold = 0; // until then the game stands still
  let mini = null; const bearing = () => { const { p, v, q: [x, y, z, w] } = s, going = Math.hypot(v[0], v[2]) > 1.5, fx = going ? v[0] : -2 * (x * z + w * y), fz = going ? v[2] : 2 * (x * x + y * y) - 1; return { x: p[0], z: p[2], turn: Math.atan2(fx, -fz) }; }; // where you are and which way you are going, 0 = north
  const hud = createHud($('hud'), world, { fps: $('fps'), mini: (_, now) => mini?.update(bearing(), now) });
  const meter = createMeter(renderer, hud.readout, ms => { hold = performance.now() + ms; });
  const restart = () => { meter.hush(); cancelRides(); fx.reset(); view.powder?.reset(); ragdoll.clear(); follow.snap(s.p, s.v); view.prime?.(camera.position); forest?.prime(camera, new THREE.Vector3(...s.p)); shadows.refresh(); };
  /** Is there a tree, tower, wall or boulder here? And the nearest spot where there is not. */
  const solidAt = (x, z) => { const p = [x, world.height(x, z) + 1, z]; return forest?.hit(p) || towerHit(p); };
  const tight = (x, z) => solidAt(x, z) || [0, 1, 2, 3, 4, 5].some(i => solidAt(x + Math.cos(i * 1.047) * 1.1, z + Math.sin(i * 1.047) * 1.1)); // room to stand
  const clearOf = (x, z) => { let u = x, w = z; for (let i = 1; i <= 40 && tight(u, w); i++) { const r = 0.8 + i * 0.25; u = x + Math.cos(i * 2.4) * r; w = z + Math.sin(i * 2.4) * r; } return [u, w]; };
  const dropIn = at => { const [x, z] = base ? base.free(at.x, at.z) : [at.x, at.z]; spawn = { ...at, x, z }; marker = null; reset(s, spawn); restart();
    if (solidAt(x, z)) { const [u, w] = clearOf(x, z); spawn = { ...spawn, x: u, z: w }; reset(s, spawn); follow.snap(s.p, s.v); } };
  const respawn = () => { const help = s.assist; if (marker) Object.assign(s, JSON.parse(marker)); else reset(s, spawn); s.assist = help; restart(); };
  // drop in on the slope above Shooting Star's bottom terminal, or just short of any lift's loading line, facing it
  const aboveStar = () => { const c = lifts[1].line.centre(180), x = c.x - c.fz * 14, z = c.z + c.fx * 14, at = lifts[1].ride.spot(), l = Math.hypot(at.x - x, at.z - z); return { x, z, heading: [(at.x - x) / l, (at.z - z) / l], speed: 3 }; };
  const toLift = l => { const q = l.ride.spot(); const d = l.line.spec.back ?? 12; return { x: q.x - q.fx * d, z: q.z - q.fz * d, heading: [q.fx, q.fz], speed: 0 }; };
  const places = [...(world.core ? world.spawns : []).map((at, i) => ({ key: `${i + 7}`, name: at.name.replace(/ \(.*/, ''), at: () => at })), ...(lifts[1] ? [{ key: '6', name: 'Above Shooting Star', at: aboveStar }] : [])];
  await loading.step('Drawing the trail map', 0.8);
  // everything stands still behind the loading screen, the map and the menu
  let ready = false; const paused = () => !ready || !!map?.open || !!menu?.open, wait = () => { sound.pause(paused()); if (ready && paused()) music.scene(undefined, 0.6); meter.hush(); input?.release(); };
  const sound = createSound(); let menu = null, input = null;
  const chairs = (osm?.lifts || []).filter(l => l.type === 'chair_lift' && l.line.every(([x, z]) => x > world.core.x0 && x < world.core.x1 && z > world.core.z0 && z < world.core.z1))
    .map(l => { const ours = lifts.find(o => o.line.spec.map === l.name); return { name: ours?.line.spec.sign || l.name, line: l.line, at: ours && !ours.shut ? () => toLift(ours) : undefined, note: ours && (ours.line.count ? 'Closed at night' : `Retired in ${ours.line.spec.retired}`) }; });
  const map = inPark ? null : createMap(world, at => { if (free.active) free.toggle(); dropIn(at); }, runs, { cover: woodland.cover, lifts: chairs, places, night: NIGHT, onToggle: wait });
  const openMap = () => { menu.close(); map?.toggle(bearing()); };
  menu = createMenu($('buttons'), { inPark, sound, music, onMap: openMap, onToggle: wait, onAssist: v => { s.assist = v; }, onTorch: on => { if (torch) torch.on = on; } });
  tuned = menu.tune;
  if (map) { mini = map.createMini($('ui')); mini.el.onclick = openMap; }
  addEventListener('resize', () => { if (paused()) renderer.render(scene, camera); }); // (a resized picture is blank until it is drawn again)
  const ropes = inPark ? null : buildFences(scene, world, lines, runs); if (!inPark) buildRunSigns(scene, world, runs);
  // after a fall, R stands you up where you ended up (stepping clear of whatever tree or tower you hit)
  const getUp = () => {
    const at = ragdoll.active ? ragdoll.hip.p : new THREE.Vector3(...s.p), help = s.assist;
    let [x, z] = base ? base.away(at.x, at.z) : [at.x, at.z];
    [x, z] = clearOf(x, z);
    // face downhill, or as near to it as there is a way past what you hit
    const down = world.downhill?.(x, z) ?? spawn.heading, way = a => [down[0] * Math.cos(a) - down[1] * Math.sin(a), down[1] * Math.cos(a) + down[0] * Math.sin(a)];
    const clear = ([hx, hz]) => { for (let d = 0.4; d < 14; d += 0.4) for (const o of [-0.8, -0.4, 0, 0.4, 0.8]) if (solidAt(x + hx * d - hz * o, z + hz * d + hx * o)) return d; return 14; };
    let turn = 0, far = 0; for (const a of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.2, -1.2, 1.5, -1.5]) { const d = clear(way(a)); if (d > far + 0.5) { far = d; turn = a; } if (far >= 14) break; }
    reset(s, { x, z, heading: way(turn), speed: 1.5 }); s.assist = help;
    cancelRides(); ragdoll.clear(); follow.snap(s.p, s.v);
  };
  const breeze = { base: conditions.wind.base, gust: 0 }; let woods = 0;
  for (const type of ['keydown', 'pointerdown']) addEventListener(type, () => sound.start()); // browsers only allow sound after a press
  const free = createFreeCamera(camera, renderer.domElement);
  input = createInput(code => {
    sound.start(); if (!ready) return;
    if (code === 'KeyN') menu.mute();
    if (code === 'Escape' && map?.open) { map.close(); return; }
    if (code === 'Escape' || code === 'KeyH') { map?.close(); menu.toggle(); return; }
    if (code === 'KeyM') { sound.blip(); openMap(); return; }
    if (code === 'Enter' && map?.open) { map.go(); return; }
    if (paused()) { if (!/^Digit[6-9]$/.test(code)) return; map?.close(); menu.close(); } // the drop-in keys work from here too
    if (code === 'KeyF') { free.toggle(); sound.blip(); return; }
    if (code === 'Enter' && free.active) { // spawn where you are looking from
      const x = camera.position.x, z = camera.position.z, d = camera.getWorldDirection(new THREE.Vector3()), l = Math.hypot(d.x, d.z) || 1;
      free.toggle(); dropIn({ x, z, heading: [d.x / l, d.z / l], speed: 2 }); return;
    }
    if (free.active) return; // the skier waits while you fly
    if (['Digit2', 'KeyL', 'KeyV', 'KeyC'].includes(code)) sound.blip();
    if (code === 'KeyR') (s.crashed ? getUp : respawn)();
    if (code === 'Digit2' && s.grounded && !s.crashed) marker = JSON.stringify(s); // set a marker to come back to
    if (code === 'KeyL') lifts.forEach(l => l.ride.call(s));
    if (code === 'Digit6' && lifts[1]) dropIn(aboveStar());
    if (code === 'KeyV') follow.next();
    if (code === 'KeyC') follow.center();
    if (code === 'KeyT' && torch) { sound.blip(); menu.torch(!torch.on); }
    const n = { Digit7: 0, Digit8: 1, Digit9: 2 }[code];
    if (n !== undefined && world.spawns[n]) dropIn(world.spawns[n]);
  });
  await loading.step('Waxing the skis', 0.9); await model.ready; // the skier has to be in the scene to be warmed up with everything else
  await loading.step('Warming up', 0.94);
  if (torch) lightAt(new THREE.Vector3(...s.p));
  restart(); shadows.update(new THREE.Vector3(...s.p), true); warmUp(renderer, scene, camera);
  wait(); await loading.done(); ready = true; wait(); // nothing moves, sounds or answers keys until the loading screen goes
  const STEP = 1 / 480; let last = performance.now(), acc = 0;
  const wind = new THREE.Quaternion(); let first = true;
  const shade = new THREE.Vector3(), head = new THREE.Vector3(), feet = new THREE.Vector3();
  /** Where the skier's head is in the world, matching the resized figure. */
  const eyes = () => {
    const J = poser.joints; if (!J.head) return null;
    feet.copy(J.foot[0]).add(J.foot[1]).multiplyScalar((1 - SIZE) / 2);
    model.rider.updateMatrixWorld();
    return model.rider.localToWorld(head.copy(J.head).multiplyScalar(SIZE).add(feet));
  };
  const frame = now => {
    if (now < hold || paused()) { last = now; return; }
    const began = performance.now();
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now; acc += dt;
    let inp = input.read(dt), impact = 0;
    if (free.active) { inp = { lean: 0, fore: 0, twist: 0, flipIn: 0, crouch: 0, tuck: 0, gl: 0, gr: 0, grab: 0 }; acc = 0; }
    s.hint = '';
    let ridden = null;
    for (const l of lifts) {
      const seat = l.ride.state && !l.ride.state.waiting ? l.ride.state : null;
      l.chairs = l.swing.update(now / 1000, seat && { k: seat.k, amount: Math.abs(inp.fore) }, l.goal);
      if (l.ride.update(s, l.chairs, inp, dt)) ridden = l;
    }
    const riding = !!ridden, sitting = riding && !ridden.ride.state.waiting; if (riding) acc = 0;
    while (acc >= STEP) { step(s, inp, STEP); impact = Math.max(impact, s.impact); acc -= STEP; }
    if (world.outOfBounds(s.p)) { reset(s, spawn); restart(); }
    if (!s.crashed && !riding && (forest?.hit(s.p) || towerHit(s.p))) { s.crashed = true; s.v = s.v.map(v => v * -0.1); }
    air.t = now / 1000;
    if (ragdoll.active) air.wind.copy(ragdoll.hip.o).sub(ragdoll.hip.p).multiplyScalar(240);
    else air.wind.set(...s.v).negate().applyQuaternion(wind.set(...s.q).invert());
    if (sitting) { ragdoll.clear(); poser.sit(s); }
    else if (!s.crashed) { ragdoll.clear(); poser.pose(s, inp, dt); }
    else { if (!ragdoll.active) { poser.pose(s, inp, dt); ragdoll.start(s); } ragdoll.update(dt); }
    s.run = runMap?.at(s.p[0], s.p[2]) ?? null; // before the snow reacts, so groomed runs never get a powder pit
    fx.update(dt, s, impact);
    view.powder?.update(s, model.rider, impact, ragdoll.active ? ragdoll.hip.p : null);
    const at = ragdoll.active ? ragdoll.hip.p : new THREE.Vector3(...s.p);
    if (free.active) free.update(dt); else follow.update(dt, at, ragdoll.active ? [0, 0, 0] : s.v, !s.grounded, ragdoll.active ? null : eyes(), !s.grounded && !s.rail && !riding ? s.q : null);
    if (torch) { // what there is to see by: the floodlights, the moon, and the lamp on your head
      torch.update(poser.joints, dt, first); first = false; glare.helmet(torch.at, torch.way, torch.on); const lit = lightAt(at); fx.light(...caster.hue.map(c => Math.min(1, 0.05 + 0.42 * lit * c + (torch.on ? 0.12 : 0))));
    }
    view.update(camera.position); forest?.update(camera, free.active ? camera.position : at);
    shadows.update(free.active && camera.position.distanceTo(at) > 60 ? shade.set(camera.position.x, world.height(camera.position.x, camera.position.z), camera.position.z) : at);
    sky?.follow(camera.position);
    base?.update(camera); rocky?.update(camera); ropes?.update(camera);
    for (const l of lifts) l.view.update(l.chairs, l.ride.state && !l.ride.state.waiting ? l.ride.state : null, camera);
    breeze.gust = conditions.wind.gust(now / 1000); treeWind.value.set(now / 1000 % 7200, breeze.gust * Math.min(1.6, 0.5 + breeze.base / 7)); // trees sway with the wind you hear
    if (woodland) woods += (forest.around(camera.position) - woods) * Math.min(1, dt);
    sound.update({ s, inp, dt, impact, camera, list: lifts, ride: sitting, body: ragdoll.active, woods, wind: breeze }); music.scene(sitting ? 'lift' : 'ski', sitting ? 0.8 : 0.75 + 0.25 * Math.min(1, Math.hypot(...s.v) / 12)); // (softer while you stand about in the quiet)
    liftSpeed.follow(sitting ? ridden : null);
    hud.update(s, { free: free.active, lift: sitting ? { name: ridden.line.spec.sign, part: Math.max(0, Math.min(1, ridden.chairs[ridden.ride.state.k].u / ridden.line.length)) } : null });
    const drawing = performance.now();
    meter.draw(() => renderer.render(scene, camera));
    meter.frame(now, { logic: drawing - began, draw: performance.now() - drawing });
  };
  renderer.setAnimationLoop(frame);
  /** For tools/shots.mjs: put the free camera at `eye` looking at `to` with everything there loaded, the skier standing at `stand`. */
  const look = (eye, to, stand = to) => {
    dropIn({ x: stand[0], z: stand[2], heading: world.downhill?.(stand[0], stand[2]) ?? [0, -1], speed: 0 });
    camera.position.set(...eye); camera.lookAt(...to);
    if (free.active) free.toggle(); free.toggle();
    view.prime?.(camera.position); forest?.prime(camera, new THREE.Vector3(...s.p));
  };
  /** Run one frame by hand, `ms` after the last one (stop the loop first with renderer.setAnimationLoop(null)). */
  const tick = (ms = 16) => frame(last + ms);
  window.game = { renderer, scene, shadows, get skier() { return s; }, lifts, runs, floods, torch, world, woodland, dropIn, camera, sound, music, look, tick }; // handy from the browser console
}
start().catch(e => { loading.fail(e.message); console.error(e); });
