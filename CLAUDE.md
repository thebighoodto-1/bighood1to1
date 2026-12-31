# CLAUDE.md: Meadows Ski (project "meadows1to1")

The project brain for this repository. Read it before changing anything.
Written 2026-12-31 from the code at `f054864` (v62) and the development history since 2026-12-24.
Where this file and the code disagree, the code wins. Fix this file in the same commit.

| | |
|---|---|
| What | A browser ski game on Mt. Hood Meadows (Oregon), on real lidar. Physics-driven freestyle skiing, computer only |
| Stack | Three.js 0.160.0, Vite 5.4.11, plain JavaScript modules, no framework. Node 20 in CI |
| Repo | https://github.com/thebighoodto-1/bighood1to1 (public) |
| Play | https://thebighoodto-1.github.io/bighood1to1/ (practice park: add `?park`) |
| Bake pages | `/bake/` (terrain) and `/bake/osm.html` (lifts, runs, woodland) on the same site |

## 1. State right now

- **Live on `main`: v62.** Trees grow only in OpenStreetMap woodland. Latest game commit `f054864`.
- **Unfinished, not on GitHub: v63 trees** (better model, 3D levels of detail to the horizon). It was written in the original chat session's container, passed `npm test` and `npm run build`, and was never looked at in the running game or measured. Section 10 describes it well enough to rebuild. Check `git log` and `git ls-remote origin` first in case it has been pushed since.
- **Waiting on the owner:** re-run `/bake/osm.html` and upload the new `meadows-osm.json` to `public/data`. The file in the repo predates v62: it has no `holes` (clearings inside woods are filled with trees) and its woodland query did not cover the far corners of the terrain.
- **Unconfirmed:** whether the v61 lag-spike fix cured the spikes on the owner's machine.

## 2. Working with the owner

- Messages are short and casual. "quick" or "QUICK" means the smallest change that does the job, delivered fast.
- **Commit and push to `main` periodically** so they can keep playing while work continues. A push deploys. Check the deploy succeeded before saying it is live.
- **They also commit through the GitHub web page** (`Update model.js`, `Add files via upload`). Always `git pull --rebase origin main` before pushing, and keep their edits. Their values that look odd are deliberate: ski length **2.1 m** (they changed it from 2.4) and the map canvas size **1760**.
- They often change direction mid-task. Finish or park the current change cleanly and take the new one. "Do that first and push" means a separate commit for it.
- **No cheap optimizing.** Frame rate work must not visibly lower quality. This was asked more than once.
- They judge by playing. Look at the running game (screenshots) before calling visual work done.
- Reference photos: you cannot see the photos on liftblog.com (only captions and text). Say so and ask them to attach photos.
- Keep the Jibbers credit. The original zip came with project notes written by ChatGPT; the owner said not to treat those as limits on what is possible.

## 3. Commands, release and verification

```
npm install
npm run dev        # local play
npm test           # node --test: physics, forest, camera, spike meter
npm run build      # output in dist/
npm run preview    # serves dist/, so build first or you will test stale code
```

`.github/workflows/deploy.yml` runs `npm install` and `npm run build` on every push to `main`, then publishes `dist/` to GitHub Pages (about a minute). Check with `gh run list --limit 1`. `gh` GraphQL commands such as `gh repo view` were blocked in the original environment; `gh api` (REST) worked.

**Release habit:** bump the version string at the start of the HUD line in `src/ui/hud.js` (`v62`), and start the commit subject with it (`v63: ...`). The owner uses the on-screen number to know which build they are playing.

**Testing in a headless container:** there is no GPU. Playwright with Chromium flags `--use-gl=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist` against `vite preview` renders about 1 frame per second. Good for screenshots, errors, draw calls and triangle counts (`window.game.renderer.info`); useless for judging frame rate or lag spikes. Loading takes a long time, so wait for `window.game` with a generous timeout. To aim the camera for a screenshot, press `F` (free camera) and wrap `renderer.render` to set the camera pose. The helper scripts used so far were not committed.

`window.game` = `{ renderer, skier, lifts, runs, world, dropIn, camera, sound }`.

## 4. Architecture

```
index.html                 HUD, help text, balance slider (#assist, default 0.8), #fps, credits
src/main.js                load a world, build everything, frame loop, key actions
src/scene.js               renderer, camera, lights, ACES tone mapping, aerial-perspective fog patch
src/input.js               keyboard and gamepad, smoothed
src/core/                  config.js (origin), math.js (arrays as vectors/quaternions), warmup.js
src/ski/                   physics.js, body.js  (no three.js; runs in Node tests)
src/rider/                 character.js (skinned model), model.js (skis, poles), pose.js, ragdoll.js, wind.js, materials.js
src/camera/                follow.js (chase and first person), free.js
src/fx/snow.js             spray; line tracks only in the park
src/audio/sound.js         all sound, synthesized
src/ui/                    hud.js, map.js, meter.js, liftSpeed.js
src/world/current.js       the loaded world; physics, camera and effects read ground through it
src/world/meadows/         terrain.js, heightfield.js, pack.js, spawns.js, view.js, snowMaterial.js, powder.js,
                           sky.js, atmosphere.js, runs.js, runMap.js, runSigns.js, osm.js
  build/                   builder.js, worker.js, chunk.js  (background thread)
  trees/                   forest.js (where), models.js (shapes), view.js (drawing), shade.js (far shadows)
  lift/                    lifts.js (specs), line.js, ride.js, swing.js, earthworks.js, view.js, chair.js, tower.js, terminal.js, parts.js
src/world/park/            course.js, view.js
public/data/               terrain packs, terrain-manifest.json, meadows-osm.json
public/models/skier.glb    Meshy model
public/bake/               browser tools that download the data
public/ski/index.html      stub left from the early /ski/ physics test, redirects to ?park
test/                      physics.test.js, camera.test.js, meter.test.js
```

**Start-up order (order matters):** load terrain packs → scene → OSM → build lift lines → `gradeLifts` (level station pads, edits the height grids) → `line.settle()` → classify runs, run map → builder worker (**takes a copy of the grids**, so all grading must be done first) → forest, terrain view, sky, forest view, lift views → rider → `await model.ready` → `restart()` → `warmUp()` → loop.

**Frame loop:** input → lift swing and ride → physics in fixed 1/480 s steps (skipped while riding) → tree and tower collision → pose or ragdoll → `s.run = runMap.at(...)` (**must stay before snow effects**, or groomed runs get a powder pit) → spray and powder → camera → terrain and forest streaming → lifts → sound → HUD → render → meter.

**Coordinates:** metres from the lodge origin 45.3318, -121.6650, elevation 1640 m. **+x east, +z south, y = elevation - 1640.** Ski-body axes: x right, y up, forward is -z. **Never change `CONFIG.origin`**; the baked terrain is tied to it.

**World interface** (`world/current.js`): `height(x,z)`, `surface(x,z,y)` → `{h,f,off}`, `normal`, `featureNormal`, `hop(x,z)`, `speedLimit`, `spawns`, `outOfBounds(p)`; meadows also has `grids`, `core`, `downhill`, `spawnAt`.

**Conventions**
- Compact files, long lines, a one or two line comment at the top of each module saying why it exists. Match it.
- Modules used by the worker or by tests stay free of DOM access: `physics`, `body`, `forest`, `chunk`, `runs`, `terrain`, `heightfield`, `pack`.
- Materials are customised by string replacement in `onBeforeCompile` (and a global `THREE.ShaderChunk` fog patch). These depend on three.js 0.160.0 internals, so re-check all of them before upgrading. Give variants a `customProgramCacheKey`.
- Anything loaded asynchronously must be in the scene before `warmUp`, or its shader compiles mid-run and causes a lag spike.

## 5. Terrain, data and baking

Three nested height grids, sampled as one surface (`composite` blends each into the next over its outer 48 m):

| Grid | Source | Extent (x and z, metres from lodge) |
|---|---|---|
| 1 m | DOGAMI OLC lidar (smoothed twice to read as snow cover) | -3072 to 2048 |
| 4 m | USGS 3DEP | -8192 to 7168 |
| 10 m | USGS 3DEP | -15360 to 15360 |

`outOfBounds` at 14500. Packs are gzipped `MHT1` files (`pack.js` reads them; `/bake/` writes them).

**Baking** happens in the owner's browser, because the data hosts are not reachable from the build container. They download the files and upload them to `public/data` through GitHub. Do not try to bake in CI or the container.

`/bake/osm.html` queries Overpass: lifts and pistes within ±8 km, woodland within ±16 km. Woodland is `natural=wood` or `landuse=forest` (the OSM tag is `wood`; "natural=woodland" in conversation means this). Inner rings of multipolygons become `holes`. Output: `{version, source, lifts, runs, areas, woods, holes, stats, origin}`.

Current file: 28 lifts, 225 runs, 16 ski areas, 240 wood rings, no `holes`.

`terrain.js` builds the world. `view.js` draws a quadtree (root 32768 m, 64 segments per square, split by screen-space error, cache 700) built by the worker, with skirts to hide seams, baked mountain shadow (`lit`) and forest cover (`wood`) per vertex.

Spawns (`spawns.js`): Upper 2305 m (-1400, -2100), Mid 2096 m (-1200, -1500), Lower 1895 m (0, -1100). Keys 7, 8, 9.

## 6. Skiing: physics, controls, rider, camera

### Design rule
**Physics-driven, not animation-driven.** Every motion comes from forces. Feel is modelled on Jibbers (Off-Balance Interactive), with credit in README and index.html; no code or assets from it. Freestyle comes first.

### How it works (`ski/physics.js`, `ski/body.js`)
- One rigid body (80 kg, leg 1.0 m, sidecut 10 m) on two skis with five sprung contact points each (z = -0.83, -0.4, 0.08, 0.57, 1.0; negative is the tip), softer at tips and tails.
- Each leg finds its own ground (±0.34 m), so both skis stay on the snow in a turn.
- Edge angle bends the ski into an arc (carving). Bank is limited to ±0.68 rad and changes at 2.6 rad/s. Muscles only work while the skis are loaded.
- **Pop:** release a crouch (> 0.5). **Balance-help downforce** while turning keeps small bumps from launching you, but leaves pops and jumps alone.
- **S + A/D:** progressive stop. A tighter turn first, then a skid into a hockey stop over about 0.55 s. Weight stays forward and moves back only as the final stop bites.
- **Switch** is detected (`s.dir`) for leaning. A/D stay screen-relative.
- Skis that land or run slightly sideways swing back into line (within ±1.15 rad). Nearly fully sideways at speed catches an edge and crashes. So do a head or hip hit, or bottoming out (depth > 0.45 m).
- **Air:** angular momentum `L` is conserved; spin rate is `I⁻¹(L − h)` from a jointed mass model, so tucking speeds rotation and moving limbs counter-rotate the body. No key can add momentum in the air (there is a test for this).
- **Wind-ups** (arrows) swing arms and torso like real limbs. Momentum comes from throwing back out of a wind-up while the legs are loaded or popping.
- **Balance help** (`s.assist`, slider, default 0.8) steadies only jumps with no real momentum. At 0 it is off.
- **Rails, boxes, tubes:** a very slight pull toward the centre (position only, clamped ±130 N), never rotation help; tubes are round and slide you off; A/D swivels the skis.
- **W** skates below 5 m/s. Speed drag above 20 m/s (meadows) or 14 m/s (park).

These values were tuned through many rounds of "too slow", "too aggressive", "too much lean". Change them only when asked, and change little.

### Controls
| Input | Action |
|---|---|
| A / D | lean and steer |
| W / S | weight forward (push, nose press) / back (tail press) |
| Arrows ←→ / ↓↑ | wind up and throw: spin / flip |
| Space | crouch, release to pop; hops off a chair |
| Shift | tuck |
| Q / E | grab |
| R | crashed: get up where you are. Otherwise: respawn or return to marker |
| 2 | set marker |
| L | get on a lift (only when near) |
| 6 / 7 8 9 | drop in above Shooting Star / spawn points |
| M | map, click to drop in |
| V / C | camera: chase, first person, close, far / recentre |
| Mouse | drag to look, wheel to zoom |
| F | free camera: WASD, E/Q, Shift, drag, wheel; Enter spawns there |
| N | mute (remembered) |

Gamepad: left stick steer and weight, right stick wind-up, triggers crouch (7) and tuck (6), bumpers grab, button 9 = R.

Key 6 uses `lifts[1]`, so the order of `LIFTS` matters.

### Rider
- `character.js` binds `skier.glb` (Meshy, about 30k faces, A-pose, CC BY 4.0) to the physics joints as a skinned mesh, loosened into a baggy jacket, coloured in the shader (red jacket, off-white pants, black boots, gloves and helmet, purple goggles), with loose cloth on springs driven by the wind. `SIZE = 0.91` scales the whole figure evenly to about 5'10".
- `model.js`: skis are `BoxGeometry(0.23, 0.082, 2.1)` shaped in `pose.js` (rounded ends, gentle twin-tip rise, little visible bend) with original "BIG HOOD" topsheet art; bindings and poles.
- **Stance the owner asked for:** steezy, legs only slightly bent; arms resting against the sides of the torso (not held out); poles out and down on a diagonal; hold that through turns. **Tuck:** crouch, fists closed in to the chest, poles pointing out. **Grabs:** the body tucks to the ski; arms must never stretch.
- Ragdoll on crash (`ragdoll.js`); skis and poles come off.

### Camera
Chase follows the direction of travel, not the skis, stays above ground and lifts over ridges. **First person** turns with every air rotation and eases back after landing, but does **not** rotate with ground movement (`camera.test.js` covers the air rotation and the return after landing).

## 7. Lifts

Six express lifts, specs in `lift/lifts.js`. `map` must match the OSM lift name exactly.

| Lift | Seats | m/s | Chair every (s) | Towers | Chair / hood | Notes |
|---|---|---|---|---|---|---|
| Mt. Hood Express | 6 | 5.08 | 6 | 19 | six / lpa6 | Leitner-Poma 2023, first one built |
| Shooting Star Express | 4 | 5.3 | 6 | 14 | omega / challenger | Poma 1998 |
| Cascade Express | 4 | 5.0 | 6 | 18 | arceaux / challenger | Poma 1993, stations in buildings, chair parking rails |
| Hood River Express | 4 | 5.3 | 6.8 | 21 | arceauxPad / competition | Poma 1995 |
| Stadium Express | 4 | 4.8 | 6.5 | 10 | omegaPad / lpa | Leitner-Poma 2011 |
| Vista Express | 4 | 5.5 | 6.5 | 18 | omegaBack / omegaLP | Leitner-Poma 2004 |

The other lifts in the map data are not built.

**Required behaviour**
- Real speeds and capacity; 1 m/s through terminals, accelerating out and braking in.
- Riding is physical: caught from behind, settle on a spring, swing as a damped pendulum, W/S pumps. Space hops off after 1 s. At the top you stand and peel right.
- L works only within 25 m of the loading spot; being within 5 m loads you automatically.
- Speed slider (0.25x to 4x) is visible **only while riding**.
- **Each express lift's chairs and terminals look different and match the real one.** **Towers use one design on all lifts** (the "old good-looking" one), with sheaves and sides lined up with the rope.
- **No terrain smoothing under towers.** Only level pads at stations, just big enough to fit them. The rope and towers adapt to the ground (`settle()`), not the reverse. Nothing clips.
- Reference for Cascade: https://liftblog.com/cascade-express-mt-hood-meadows-or/

**Drawing** (`lift/view.js`): frustum, distance and terrain-occlusion culling, instanced chairs, towers and riders, simple far versions, terminals merged by material, rope built on its own support points (an evenly spaced curve cuts corners over towers), sheave trains sheared to the rope slope.

**Known:** Hood River, Stadium and Vista terminal colours and shapes are guesses; offer to match photos. Lifts have not been test-ridden end to end since the last model changes.

## 8. Runs and snow

`runs.js`: novice/easy → green, intermediate → blue, advanced → black, expert/extreme → double, freeride → park.
- Groomed: not double, and (`grooming: classic`, or no grooming tag and not black).
- Gladed: black, not groomed, and (name has wood/glade/stump, or at least 45% of it runs through woodland).
- Half width: glade 22 m, blue 18 m, others 14 m.
- **Double blacks stay untouched:** no grooming, no tracks, no tree cutting, no signs.

`runMap.js` paints runs into a texture: corduroy and seams on groomed, ski tracks on ungroomed. `runSigns.js` signs the top of each named run. Powder: 0.3 m loose snow on a packed base; `powder.js` draws a fine patch around the skier that the skis cut into (up to 0.45 m, shallow on groomed runs). `snowMaterial.js` does wind ripples, glints, rock on steep ground and distant forest canopy. `fx/snow.js` throws the spray.

## 9. Trees (v62, live)

**Where** (`forest.js`, deterministic):
- Only inside OSM woodland, minus holes. **No procedural forest.** No map data means no trees.
- Candidate every 6.4 m; density clumped but never below 0.7; glades keep about 30%.
- Treeline thins out around 7,000 ft (2,134 m).
- Kept clear: 190 m around the lodge, non-double runs (22 m each side), ski areas, lift lines (9 m) and stations (19 m), the fall line below each spawn. Ground steeper than 45° has none.
- Plain green, **no snow on them** (`snowLoad` returns 0).
- Each tree: `x, y, z, height, width, rank, turn, kind` (`STRIDE = 8`). `rank` lets coarse squares hold a fixed subset, so trees never move between detail levels.

**Drawing** (`view.js`, `models.js`): full mesh to 30–42 m, simpler mesh to 90–100 m, then camera-facing pictures of the tree. Squares of 2048 / 512 / 128 m to 6 km, screen-door crossfades, ground painted with canopy farther out, soft far shadows within a 640 m map (`shade.js`). Trunks are solid.

**What the owner dislikes about this:** the far pictures look pixelated and flat. They want a better model and **3D trees as far as the eye can see**, with LOD changes you cannot notice, photorealistic.

## 10. v63 tree work (not in the repo)

Design, as written and unit tested. Rebuild from this if the code was never pushed.

- New `trees/levels.js`: `ROOT = 4096`, `REACH = 16384`; `FULL_IN 55, FULL_OUT 70, NEAR_IN 170, NEAR_OUT 200`.

| Square | Share of trees | Splits inside | Into | Far shape |
|---|---|---|---|---|
| 4096 | 0.012 | 7000 m | 1024 | 2 (pyramid) |
| 1024 | 0.07 | 2600 m | 256 | 2 (pyramid) |
| 256 | 0.4 | 600 m | 128 | 1 (two cones) |
| 128 | 1 | never | | 0 (skirts) |

- New `trees/shapes.js`: three kinds (girth/tiers .2/27, .17/31, .235/25); bough reach `girth*(1-f)^0.8 + 0.018`. Full tree about 2,000 triangles (7-sided trunk, ragged dark inner cone so it is never see-through, whorls of drooping boughs with upturned tips, leader); light under 400; far shapes: six ragged skirts (48 triangles), two 5-sided cones, 4-sided pyramid, all with the same outline.
- `models.js`: a 1024x512 painted needle bough (premultiplied alpha; its average linear colour tints the far shapes), alpha-to-coverage with a mip alpha boost, and one instanced shader for all far trees that reads the tree array directly, thins by `rank` over `[0.65*split, split]`, widens the survivors by `sqrt(finer share / coarser share)`, and keeps each at least `distance*0.0028` wide. **Billboards removed.**
- `view.js`: each far square is one `InstancedBufferGeometry` using its packed tree list as the interleaved buffer (no copy); all 64 root squares requested nearest first; pools: full 500, light 1600.
- New `test/trees.test.js`: triangle budgets, far outlines within 20% of the full width, finer levels hold more and split closer, root = 4096, reach at least 15 km.
- **Still to do:** screenshots near and far, check transitions, draw calls, triangles, load time and worker time. Main risk: a 4096 m square tests about 410,000 candidate cells and there are 64 of them, so streaming time needs measuring.

## 11. Look, sound, performance

**Lighting and sky:** low winter sun `(-0.55, 0.52, 0.66)`, hemisphere sky light plus snow bounce, ACES tone mapping, PCF soft shadows (2048 map, ±45 m around the skier). `atmosphere.js` (Rayleigh, Mie, ozone) drives the sky texture, sun colour and aerial haze.

**Sound** (`sound.js`): all synthesized. Wind, powder (soft, not hard-snow scraping), carving, rails, landings, crashes, grabs, birds, and the chairlift: low 80 Hz drive hum and a low-pitched sheave tick-tock every 0.136 s, matched to a recording the owner sent.

**Performance target: steady 30 fps without visible quality loss.**
- Terrain and forest are built in a worker (at most 6 jobs in flight).
- `meter.js` lowers pixel ratio (not below 1.1) under 32 fps and restores it above 50.
- **Lag spikes:** v61 loads the skier model before warm-up and renders two warm-up frames (three.js only has lights ready for the shadow pass on the second). The top-right readout records each 80–3000 ms frame and what caused it, for example `300 ms: drawing 250 ms, 1 new shader` or `mostly outside the game`. **If spikes are reported, ask for that line before changing anything.**

**Practice park** (`?park`): 22° slope with rails, boxes, tubes and four tabletop jumps (lips at 150, 225, 305, 390 m).

## 12. Decisions and rejected approaches

Do not bring these back unless asked.

| Rejected | Instead |
|---|---|
| Animation-based or stiff character; no arms | physics joints drive a sprung, skinned body |
| Air "nudging" that adds or speeds spin (was briefly wanted) | momentum conserved; only tuck and limbs change spin rate |
| Arms stretching in grabs; arms held out while standing | body tucks; arms rest at the sides |
| Instant stop; sitting back when stopping | progressive turn into hockey stop, weight forward |
| Heavy lean, twitchy or sluggish turning | current tuning |
| Procedural "baggy pants" clothing | Meshy model with swaying cloth |
| Thin, very bendy skis; tall pointed tips | thick, stiff, rounded ends (length now 2.1 m, set by the owner) |
| Rock as a separate 3D model | rock is part of the terrain |
| Snow-loaded trees | plain green |
| Endless procedural forest beyond the resort (was wanted earlier) | OSM woodland only |
| Far-tree billboards that pixelate or turn flat | 3D far trees (v63, unfinished) |
| Volumetric clouds and weather (built in v49, removed in v50) | deferred; "forget for now" |
| Flattening or smoothing terrain under towers; big station pads | natural ground; minimal pads |
| A unique tower design per lift | the one old design on all |
| 2D texture clouds | if clouds return: real volumetric ones |
| Optimizing by lowering visual quality | culling, instancing, caching, background work |

History worth knowing: physics was first prototyped as a self-contained page at `/ski/`, then replaced by `src/` when the lidar terrain arrived (`6f0f535`).

## 13. Version history

| Commit / version | Change |
|---|---|
| `8fba0bb`–`92ef4e5` | first deploy, `/ski/` physics experiments, rails and jump line, ragdoll |
| `dcd7997`–`6f0f535` | bake page, real lidar terrain, modular code |
| `c36409e`–`2ba3018` | trees, snow surface, powder, background builder |
| `8f249fe` | physics rework: inertia and momentum from a jointed body |
| `ee4d7c5`–`9dc9712` | Meshy skier, skis, stance |
| `fa0602f`–`6202d07` | first two lifts, lift culling, rider scale |
| `4a45326`–`4737e98` | sound |
| `fac718a`–`68eb5db` | lighting, far trees, free camera, atmosphere |
| v49, v50 | volumetric clouds added, then removed |
| v51–v54 | Cascade Express, lift terrain, lift speed slider, tower tops |
| v55 | runs, grooming, glades, signs, map |
| v56–v58 | minimal station pads, all six express lifts, one tower design |
| v59, v60 | first person, and air rotation in first person |
| v61 | shaders built at load, spike readout |
| v62 | trees only in OSM woodland |

## 14. Outstanding goals

In rough priority. Confirm with the owner before starting a large one.

1. **Trees:** better model, seamless LODs, 3D to the horizon, photorealistic (finish v63).
2. **Re-bake OSM** (owner's step), then check clearings and far woodland.
3. **Lag spikes:** confirm with the readout on real hardware.
4. **Steady 30 fps** while doing all of the above.
5. **Photorealism** of terrain, snow and lighting.
6. **Lifts:** match Hood River, Stadium and Vista to photos; ride all six end to end.
7. **Deferred:** real volumetric clouds you can move through, at different heights and sizes, with localized real-time weather and fog. Do not start until asked.

**Known gaps**
- Nothing has been performance-tested on a real GPU by Claude.
- `README.md` is out of date where it says woodland and runs are generated without `meadows-osm.json`. Since v62 there are simply no trees, and there are no runs.
- The ski topsheet says "PLAYFUL 200" while the ski is 2.1 m.

## 15. Before you push

1. `git pull --rebase origin main`.
2. `npm test` and `npm run build`.
3. For anything visible, look at it in the built game.
4. Bump the HUD version for a game change.
5. Push, then check the deploy.
6. Tell the owner what changed and what was not verified.

**Credits to keep:** Jibbers by Off-Balance Interactive (inspiration, independent project); terrain from Oregon DOGAMI and USGS 3DEP; map data © OpenStreetMap contributors (ODbL); skier model made with Meshy (CC BY 4.0).
