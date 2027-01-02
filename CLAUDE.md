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

- **Live on `main`: v82** (realistic lamp glow). Before it: v81 (random loading pictures of every lift), v80 (floodlights of many colours), v79 (night skiing), v78 (music), v77 (v76 with Blue's rope back; v76: the older lifts: Buttercup, Daisy, Easy Rider, Heather Canyon running, Blue standing empty), v75 (loading screen with five painted views, always 20 s), v73 (real land to the horizon, colours graded to the owner's photos, new chairs on Cascade and Hood River), v72 (new interface, trail map, loading screen, bold corduroy), v65 (the overhaul, owner said to push on 2027-01-01) with the dead controls fixed (v67) much cheaper trees (v68) and a cure for the stuck 13 fps (v69, v70) and trees of the right size (v71). v65 was the overhaul of light, snow, trees, lifts, base area and sound. Trees grow only in OpenStreetMap woodland.
- The owner re-baked `meadows-osm.json` on 2026-12-31: 313 wood rings and 197 clearings.
- **Frame rate:** the owner saw 23-30 fps in v63 with dips to about 10. v64 cut drawing time 41-51% in software rendering at three viewpoints, with matching screenshots. v65 cost more again; v68 takes 35-41% off in forest. The owner (on a Mac) then saw it stick at 13 fps: the graphics card turns slow until drawing pauses, which v70 does by itself (see the log).
- **Unconfirmed:** whether the v61 lag-spike fix cured the spikes on the owner's machine.

## Progress log

**Standing rule from the owner (2026-12-31): keep this log up to date.** In the same push as any change, add an entry at the top: what was done, what was checked, what is left or unconfirmed. Also record the owner's feedback when they play. Correct section 1 and any other part of this file the change makes untrue. Keep entries short; when there are more than about 15, fold the oldest into section 13.

**Next up:** nothing asked for; see section 14.

- **2027-01-02, v82, lamp glow.** Owner: the glow of the night lights is not "super realistic", "not that fake ball glow". The ball came from a glow with a fixed edge, added after the film response, which lifts its faint part into a flat disc. Now there are two things, as in life (`buildGlare` in `masts.js`): glare that is blinding in the middle and falls away with the square of the distance, with fine uneven rays, and the lamp's light in the cold air, worked out along the line of sight, fanning out the way the lamp points. The glass has its bulb's colour. Glare on lift towers, lodge poles and Buttercup's poles now sits on each bulb (it hung between them), and tower lamps tilt down (they looked slightly up). The moon's halo and the helmet light got the same. Six night loading pictures taken again. Also fixed: the lodge could stay hidden for a third of a second after a jump. Checked: 61 tests, keys by night at 48,000 Hz and by day with no sound device, screenshots near and far, drawing cost beside v81 (the same within 2%, 6% in a view that is mostly lamp and sky). *Unconfirmed:* how the rays and far lamps look in motion.
- **2027-01-02, v81, loading pictures of every lift.** Owner: "Game will show random photos at every lift, preferably showing terminals, tower and chairlift in one photo. 3 types", sunset, day and night. Now 33 new pictures: all 11 lifts in each light, from a different spot each, painted in the style they like. Each load shows five at random: at least one of each light, no place twice, nothing seen before until all have been (remembered in the browser). The five old pictures stay in the mix. Still 20 s. Blue has no chairs, and closed lifts stand in moonlight. Checked: 60 tests, every picture looked at, the loading screen on the built page, keys. Only the five chosen are downloaded (about 1.3 MB a visit).
- **2027-01-02, v80, lamp colours.** Owner sent a photo of Meadows lit up at dusk: "Make the lights more like this varied colors". Every mast now has its own bulb: amber, gold, peach, white, or white with a touch of violet, read off the photo; mostly warm, pale ones round Easy Rider as in the photo. Snow, trees, skier and spray take the colour of the lamp by them, paler than the lamp itself looks, and glares are a bit bigger. Checked: 58 tests, keys at night at 48,000 Hz and by day with no sound device, screenshots. Drawing cost unchanged in software. *Not changed:* the photo's blue dusk sky, its lit car park and tail lights (offered).
- **2027-01-02, v79, night skiing.** Owner: floodlights and night skiing "like the real lit up runs", only certain lifts, floodlights not overplaced or in lines (the map's runs have no width), realistic night light, a helmet light; then "no helmet strap, just a light". New sky `night` (menu, or `?sky=night`). Open: Mt. Hood Express, Stadium, Buttercup, Daisy, Easy Rider (resort's operations page, cloudserv.skihood.com, read today); the others stand still, empty and dark and say "closed at night". Lit: the 25 runs tagged as lit in OpenStreetMap (`LIT` in `runs.js`; Whoopee and Gingivitis have conflicting tags there, kept as lit). Width is measured out to the trees on both sides, then 95 masts go where each lights the most dark snow (section 11); they stand there by day too. Moon, stars, lit windows, helmet light (T). Map marks lit runs and closed lifts; you start on Chunky Swirly. Checked: 57 tests, keys by day and night at 48,000 Hz and with no sound device, all five night lifts ridden, a closed one refused, screenshots, day pictures beside v78. Cost in software drawing: day within 3% of v78, night the same as day. *Unconfirmed:* real frame rate, and flicker of distant lamps in motion. *Mine, not surveyed:* where each mast stands, its height and how bright it is.
- **2027-01-02, v78, music.** Owner: "Add some chill good music for loading, chairlift rides, skiing, etc and source for music if u need". Ten lo-fi songs by HoliznaCC0, public domain (CC0, read on each song's page), from Free Music Archive, 20 MB in `public/music`, streamed one at a time. First Snow opens on the loading screen and carries into the first run; six songs for skiing, four gentler ones for the chair; softer behind the map and menu. Menu: volume, song name, "Next song"; N mutes it too. Browsers that refuse music before a click show "Click or press a key for music". Chosen by measuring (beat, brightness, loudness, no voices found), **not by ear**: ask the owner which to drop. Checked: 53 tests, `tools/music.mjs` on the built game with and without a click first, keys at 48,000 Hz and with no sound device, screenshots. *Unconfirmed:* how it sounds, Safari.
- **2027-01-02, v77, Blue's rope.** Asked whether Blue's rope should stay off, the owner said "Put the cable back". The rope and the signal cable are up again and hang still; no chairs. Checked: 46 tests, build, keys at 48,000 Hz and with no sound device, pictures of the base, the brow and the ramp.
- **2027-01-02, v76, the older lifts.** Owner: "all the other lifts, use Liftblog for every single reference photo, NOTHING else", same detail, and Blue "but put no chairs on it", as it is discontinued and not all torn down. Buttercup (2017 quad), Daisy, Easy Rider and Heather Canyon run and can be ridden; ten stations, four tower heads and four chairs, each from its own Liftblog photos; speed, length, tower count and year from Liftblog's table. They never let go of the rope, so their chairs keep one slow speed through the stations. Blue has its motor room on three posts, 28 towers (seven leaning over the brow) and wooden ramp, no chairs, and says "retired" instead of boarding. I left Blue's rope off, as a Liftblog comment says it came off in summer 2025 (the owner had it put back in v77). Blue's route is not in the map data, so it is written in `lifts.js`. Ramps, Daisy's shed and Buttercup's carpet are trodden snow (`world.packed`). Also fixed: the snowmobiles' seats floated; fences keep clear of every lift line. Checked: 46 tests, every station, chair and tower beside the photos, all four ridden end to end, keys at 48,000 Hz and with no sound device, drawing cost the same as v75 (lodge 791 against 805 ms, Shooting Star 810 against 787). *Unconfirmed:* real frame rate.
- **2027-01-02, v75, painted loading pictures.** Owner on v74: "I want the cartoon art style" the first picture had. The other four are now painted to match it: blue sky falling to pink and gold, golden snow in the sun, blue in the shade, navy trees, flat dabs of colour, fine dark outlines. Made by `tools/loading-shots.mjs` then `tools/paint-loading.py`; **any new loading picture should go through them.** Checked: 45 tests, build, each picture beside the first one, the loading screen on the built page.
- **2027-01-02, v74, loading screen.** Owner: more views, "always 20sec": the top of Cascade looking out at the horizon, Vista's towers and lifts, Heather Canyon looking up at Mt. Hood, and a pure horizon. Now five pictures of 4 s each (the sunset Mt. Hood first, then those four), named at the top right, with a slow zoom. The screen always lasts 20 s, in the park too, longer only if loading is not done; the game and its keys wait behind it. Pictures were straight from the game (`load-*` in `tools/views.mjs`; painted since v75), 0.85 MB more to download. Checked: 45 tests, keys at 48,000 Hz and with no sound device, a picture of every view on the built page, gone at 20.6 s.
- **2027-01-02, v73, horizon, colour, chairs.** Owner sent four photos (three sunset, one day): match the horizon colours, the fade into the distance and the colour grading; and make the Cascade and Hood River chairs less rounded, as in the photos. I first painted skylines past the map's edge; owner: "Instead just do actual terrain as far as eye can see, just lower res". Now: real ground to 205 km in three rings (80, 160, 320 m, earth's curve included) with forest from satellite land cover, 3.9 MB more to download; Jefferson, the Sisters, Adams, St. Helens and Rainier stand where they really are. Clear day and sunset follow colours read off the photos (`look` in `conditions.js`), sky `golden` is now called `sunset`. Distant forest is darker and bluer, land below about 3,000 ft is snowless. The chair is a broad flat-topped hoop with a lighter hoop behind the back. Checked: 45 tests, keys at 48,000 Hz and with no sound device, screenshots of all four skies and both chairs, the picture with and without skipping hidden land. Cost in software drawing: the same as v72 while skiing in woods (523 against 542 ms), 9 to 15% more in two wide views. *Unconfirmed:* real frame rate, and any flicker of very distant ridges in motion.
- **2027-01-02, v72, interface, map, loading screen, corduroy.** Owner asked for a much friendlier interface and map, a loading screen showing Mt. Hood "in all its beautiful glory", speed, elevation and run on screen, then bigger, far more noticeable corduroy. Now: a card with run, speed and elevation; a small map; trick names; tips only when useful; buttons for map, sound and menu; H or Esc opens all controls and settings. Speed is in mph (my choice, to go with feet; switch in the menu). The map zooms, pans, finds runs by name or grade, and drops you at the top of a run, the bottom of a lift or any spot (one click picks, the button or a double click goes: it used to drop on the first click). The game pauses behind both. The loading picture is the game's own terrain, recoloured as a sunset. Ridges are 11 cm (real ones are 2.6), with 28 and 80 cm bands farther out. The frame-rate details are behind "Performance details" in the menu. Checked: 40 tests, keys and mouse at 48,000 Hz and with no sound device, screenshots of every screen, the park, groomed runs beside v71, picture on screen after about 0.2 s. *Unconfirmed:* real frame rate, and whether the ridges flicker in motion on the owner's screen.
- **2027-01-02, v71, trees the right size.** Owner said to resize, then to push without comparing further. Height now follows elevation (`growth` in `forest.js`) and varies between stands; the tallest tree per 40 m square is within about 4 ft of the real map (next entry) in every band. Crowns are about a third slimmer (`slim` in `shapes.js`; pictures, specks and shadows follow it). Same number of trees. Checked: tests, keys, a few views of the built game. *Not checked:* the change from model to picture at 55-70 m with the slimmer shapes. *Known:* slim trees cover less ground, so woods look more open from above than the real ones (about 0.9 covered). If the owner finds them thin, try `step` 5.12 in `forest.js` (56% more trees): a trial built, but its looks and cost were not measured, and `shade.js`'s far list (22,000) may be too short for it.
- **2027-01-02, tree sizes researched.** Owner called v70 "Perfect!!" (no readout sent), then asked whether the trees are the right size. Compared every wooded 40 m square with Meta/WRI's 1 m canopy height map (satellite photos 2017-2020, average error about 3 m, unproven above 25 m; public file `forests/v1/alsgedi_global_v6_float/chm/021230232.tif` in the `dataforgood-fb-data` bucket, readable from the container). Tallest tree per square, real / game in feet: below 4,600 ft 89 / 68, 4,600-5,200 72 / 68, 5,200-5,800 69 / 67, 5,800-6,400 52 / 67, above 49 / 65 (few squares). So mid-mountain is right, but the game has one size at every height where the real forest shrinks uphill. Crowns are too wide: 23-34 ft on a 60 ft tree, against roughly 12-20 ft (Bechtold 2004, trunks 12-24 in). Likely too few trees: 200 a hectare, against about 400 in one small 1960s plot at Hood River Meadows (Franklin and Mitchell 1967).
- **2027-01-01, v70, the stuck 13 fps, acted on.** Owner's v69 readout (a Mac, "Apple GPU"): 38 to 14 fps, *graphics card 17 to 57 ms*, game code 6 to 10 ms, sharpness 90 to 73%, "put right by: resting the drawing". So the card itself turns slow on much the same picture and a pause in drawing frees it; *why* is not proven (it fits the chip lowering its own speed). New `ui/stall.js` times the card and rests it within about a second: 120, 250 or 500 ms, the shortest that works, remembered, at least 4 s apart, and it gives up if resting does not help. Sharpness is no longer cut for it and comes back. The v69 cures (sound, hiding the picture) are gone. Checked: tests, a pretended slowdown in the built game (freed in 1.0 and 1.6 s, sharpness 100%), keys. *Unconfirmed:* on the owner's Mac how short a rest works and how often it is needed. **Ask for the "graphics slowed down" line.** If it comes back every few seconds, offer the 30 fps cap again.
- **2027-01-01, v69, the stuck 13 fps.** Owner on v68: very smooth for 10-15 s, then 13 fps *until they leave the tab and return*, which puts it right **instantly**. So not simply heat, as first thought. Found: `meter.js` raised sharpness 6, 12 and 18 s into smooth play and repeated that after every drop. Now a sharpness that failed is not tried again that visit, and time in another tab is not counted. What keeps it stuck is *not known*: so when it sticks, the game does by hand what leaving the tab does (rests the sound, rests the drawing, hides the picture) and the readout says what changed and which one helped. Checked: 34 tests, a forced slowdown in the built game, keys. *Unconfirmed:* whether it cures the owner's computer. **Ask for the lines at the top right** ("slowed from ... put right by ...").
- **2027-01-01, v68, lighter trees.** Owner asked for cheaper trees, allowed 2D ones, and wants no loss of quality. Trees beyond 55-70 m are now pictures of the close-up model, single triangles beyond 1.3 km. Software drawing against v67: glade 1439 to 938 ms, ungroomed run 1809 to 1129 ms (35-38% less), about 40% of the triangles. Also fixed: glowing rims on tree edges. Checked: 29 tests, screenshots beside v67 and beside real models, golden and storm skies, keys at 44,100 and 48,000 Hz and with no sound device, cost while moving (948 to 562 ms), and seven steps of 3 m through the change-over (no visible jump). Load took 25 s against 18 in software drawing, because the pictures are taken then; it should be brief on a real card. Released without a frame cap, as the owner chose. *Unconfirmed:* real frame rate and load time.
- **2027-01-01, owner on v67: 13 fps, but 30-45 for about 10 s after leaving the tab and coming back, even fast through deep forest.** Nothing in the game builds up (3.5 minutes of play with drawing off: game code, memory and scenery steady) and returning resets only sound and keys, so heat or a power limit was suspected (see v69: less likely now). Offered an optional 30 fps cap; they chose to release without it.
- **2027-01-01, v67, dead controls fixed.** Owner on v65: 7 8 9, M, L and jump did nothing, WASD and wind-ups only sometimes. Cause: the new echo was fixed at 44,100 Hz; browsers refuse that on a 48,000 Hz sound device, the error came back on every key press and threw the press away. Now the echo follows the device, and sound that fails is switched off without touching the controls. Checked: `tools/keys.mjs` at 44,100, 48,000, 96,000 Hz and with no sound device (v65 failed it at 48,000), plus two new tests. *Unconfirmed:* the owner's own computer. Another session had pushed its own v66 (`a1cf6d9`: ignore odd game controllers, a "free camera" message, input tests); the owner asked for it to be reverted in favour of this.
- **2027-01-01, v65, owner's changes.** Trees turn white from 5,800 to 6,100 ft (was 6,200 to 6,600), and the readout shows elevation in feet.
- **2027-01-01, v65, independent check and fixes.** A separate pass played the built game. Fixed: R after a fall now faces a clear way down (v64 put you back in front of the tree or tower: 51 of 53 towers and 36 of 42 trees crashed again with no steering; now 0 of 36 and 0 of 24); map drop-ins land clear of trees (37 of 48 crashed, now 0 of 37); on a chair in first person your neighbours' heads are whole; far snowy trees keep the near ones' patches; distant ropes fade instead of merging into a dark band; shadows follow the free camera; groomer, piers, poles and stairs are solid; queue gear stays 8 m off run centres. The help panel now has sky links. Load time equal to v64 (18 to 20 s here) after the woodland lookup was made quicker. **Cost against v64 (software drawing, short runs):** skiing through woods about 15% more (931 against 808 ms), still views 7 to 32% more (skiing 864/786, chair 1355/1265, lodge 990/795, snowy woods 1051/794). In the woods the extra is the trees. If the owner's frame rate drops, start with the far trees. *Unconfirmed:* real frame rate, how it sounds, flicker of glints and shadow edges in motion.
- **2027-01-01, v65, light, snow, base area.** One film response and a physical sky; three sun shadow maps; mountain shadow and sky in view baked at load; four skies (`?sky=`). Snow rebuilt: drifts, 2.6 cm corduroy, pass edges, ruts, round glints, rock with real grain. New chairs and passengers, lodges, car park, 3D rocks, trail signs, ropes and nets.
- **2027-01-01, overhaul, lift towers and stations.** All 12 stations and the towers rebuilt from photos; columns, huts and walls are solid; Cascade stands in its two buildings. Checked: tests, screenshots beside the photos, all six lifts ridden bottom to top.
- **2027-01-01, overhaul, trees and sound.** New conifers in six shapes, with snow by real elevation: green below 6,200 ft, white from 6,600 ft, the same at every detail level. Sound rebuilt in layers and placed in 3D. Checked: tests, screenshots, and a live run with drawing off (skiing and riding Shooting Star, no errors, about 0.1 ms a frame for sound). *Unconfirmed:* how it sounds (only measured), and real frame rate.

- **2026-12-31, v64, performance.** Owner on v63: 23-30 fps, sometimes dropping to about 10 in bursts; asked for optimizing with little to no visual difference, especially far out. Measured first: game code about 6 ms a frame with no long frames, so the graphics card is the limit. Added ridge culling, nearest-first drawing, solid far trees, trimming of vanished trees, and skips in the snow shader. Drawing time down 41-51% in software rendering; far view matches, mid-range woods slightly fuller. *Unconfirmed:* real frame rate, and whether anything pops in when coming over a ridge (only still views were checked).

## 2. Working with the owner

- Messages are short and casual. "quick" or "QUICK" means the smallest change that does the job, delivered fast.
- **Commit and push to `main` periodically** so they can keep playing while work continues. A push deploys. Check the deploy succeeded before saying it is live.
- **They also commit through the GitHub web page** (`Update model.js`, `Add files via upload`). Always `git pull --rebase origin main` before pushing, and keep their edits. Their values that look odd are deliberate: ski length **2.1 m** (they changed it from 2.4) and the map canvas size **1760**.
- They often change direction mid-task. Finish or park the current change cleanly and take the new one. "Do that first and push" means a separate commit for it.
- **No cheap optimizing.** Frame rate work must not visibly lower quality. This was asked more than once.
- They judge by playing. Look at the running game (screenshots) before calling visual work done.
- Reference photos: the owner opened network access to liftblog.com and Wikimedia for the v65 work. Photos are for looking at only, never in the repo. If access is missing, say so and ask for photos.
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

**Release habit:** bump `VERSION` in `src/ui/hud.js` (for example `v64`; it shows at the top right), and start the commit subject with it (`v64: ...`). The owner uses the on-screen number to know which build they are playing.

**Testing in a headless container:** there is no GPU. Playwright with Chromium flags `--use-gl=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist` against `vite preview` renders about 1 frame per second. Good for screenshots, errors, draw calls and triangle counts (`window.game.renderer.info`); useless for judging frame rate or lag spikes. Loading takes a long time, so wait for `window.game` with a generous timeout. To aim the camera for a screenshot, press `F` (free camera) and wrap `renderer.render` to set the camera pose. `tools/shots.mjs` does all of this; `game.look(eye, to)` and `game.tick(ms)` are there for it.

`window.game` = `{ renderer, scene, shadows, skier, lifts, runs, floods, torch, world, woodland, dropIn, camera, sound, music, look, tick }`.

## 4. Architecture

```
index.html                 loading screen (its small script picks five pictures from public/art and public/art/lifts) and the empty places the interface fills
src/main.js                load a world, build everything, frame loop, key actions
src/scene.js               renderer, lights, film response, air, and the ground light every surface reads (global shader patches)
src/shadows.js             three sun shadow maps: moving things each frame, still ones near (90 m) and far (420 m) now and then
src/input.js               keyboard and gamepad, smoothed
src/core/                  config.js (origin), math.js (arrays as vectors/quaternions), warmup.js
src/ski/                   physics.js, body.js  (no three.js; runs in Node tests)
src/rider/                 headlamp.js (night), character.js (skinned model), model.js (skis, poles), pose.js, ragdoll.js, wind.js, materials.js
src/camera/                follow.js (chase and first person), free.js
src/fx/snow.js             spray; line tracks only in the park
src/audio/                 sound.js (entry), textures.js, graph.js, skiing.js, lifts.js, mountain.js; all synthesized. music.js (player), songs.js (which, and where from)
src/ui/                    hud.js (and VERSION), menu.js (controls, settings, credits), map.js + mapSheet.js (trail and small map), loading.js, settings.js (remembered),
                           words.js (units, trail symbols, trick names; pure), meter.js, stall.js (rests a stuck graphics card), liftSpeed.js
src/world/current.js       the loaded world; physics, camera and effects read ground through it
src/world/meadows/         terrain.js, heightfield.js, pack.js, spawns.js, view.js, snowMaterial.js, powder.js,
                           sky.js, atmosphere.js, conditions.js (sky, sun, wind), groundLight.js (mountain shadow, sky in view),
                           night/: lit.js (lit area, where masts stand), glow.js (bakes their light), light.js (shader and colours), masts.js (masts, glare)
                           runs.js, runMap.js, runSigns.js, osm.js, rocks.js + rockView.js, fenceLines.js + fences.js, occlusion.js
  kit/                     build.js (geometry), material.js, surfaces.js (painted textures), signs.js: shared by lifts and buildings
  base/                    lodges.js, props.js (cars, groomer, racks), site.js (what is solid, plus away()), index.js
  build/                   builder.js, worker.js, chunk.js  (background thread)
  trees/                   forest.js (where), snowline.js, shapes.js, levels.js, models.js (texture, materials), pictures.js (far trees), view.js (drawing), shade.js
  lift/                    lifts.js (specs), sites.js (station layouts), line.js, ride.js, swing.js, earthworks.js, view.js, chair.js, passenger.js,
                           tower.js, towers.js, terminal.js, halls.js (Cascade's buildings),
                           stations.js, oldTower.js, oldChair.js (the older lifts)
src/world/park/            course.js, view.js
public/data/               terrain packs, terrain-manifest.json, meadows-osm.json
public/models/skier.glb    Meshy model
public/bake/               browser tools that download the data
public/ski/index.html      stub left from the early /ski/ physics test, redirects to ?park
test/                      physics, camera, meter, trees, occlusion, horizon, lifts, base, light, night, loading, sound, music, ui
tools/                     shots.mjs OUT views [--query sky=storm], views.mjs (viewpoints), rides.mjs, tree-bench.mjs, listen.mjs, pace.mjs (cost on the move),
                           keys.mjs (do the keys work, at any sound rate; run it before every release; add `night` for the night sky), music.mjs [OUT] (is the right song on), bake-music.sh (readies songs),
                           loading-shots.mjs then paint-loading.py (the loading pictures; spots are PHOTOS in views.mjs)
```

**Start-up order (order matters):** load terrain packs → scene → OSM → build lift lines → `gradeLifts` (level station pads, edits the height grids) → `line.settle()` → classify runs, run map → builder worker (**takes a copy of the grids**, so all grading must be done first) → forest, terrain view, sky, forest view, lift views → rider → `await model.ready` → `restart()` → `warmUp()` → the rest of the loading screen's 20 s → loop. The pictures change by CSS alone (opacity and transform), because the page's own thread is busy.

**Frame loop:** input → lift swing and ride → physics in fixed 1/480 s steps (skipped while riding) → tree and tower collision → pose or ragdoll → `s.run = runMap.at(...)` (**must stay before snow effects**, or groomed runs get a powder pit) → spray and powder → camera → terrain and forest streaming → lifts → sound → HUD → render → meter.

**Coordinates:** metres from the lodge origin 45.3318, -121.6650, elevation 1640 m. **+x east, +z south, y = elevation - 1640.** Ski-body axes: x right, y up, forward is -z. **Never change `CONFIG.origin`**; the baked terrain is tied to it.

**World interface** (`world/current.js`): `height(x,z)`, `surface(x,z,y)` → `{h,f,off}`, `normal`, `featureNormal`, `hop(x,z)`, `speedLimit`, `spawns`, `outOfBounds(p)`; meadows also has `grids`, `core`, `downhill`, `spawnAt`.

**Conventions**
- Compact files, long lines, a one or two line comment at the top of each module saying why it exists. Match it.
- Modules used by the worker or by tests stay free of DOM access: `physics`, `body`, `forest`, `chunk`, `runs`, `terrain`, `heightfield`, `pack`.
- Materials are customised by string replacement in `onBeforeCompile` (and a global `THREE.ShaderChunk` fog patch). These depend on three.js 0.160.0 internals, so re-check all of them before upgrading. Give variants a `customProgramCacheKey`.
- Anything loaded asynchronously must be in the scene before `warmUp`, or its shader compiles mid-run and causes a lag spike.

## 5. Terrain, data and baking

Nested height grids, sampled as one surface (`composite` blends each into the next over its outer 48 m, more for the coarse ones):

| Grid | Source | Extent (x and z, metres from lodge) |
|---|---|---|
| 1 m | DOGAMI OLC lidar (smoothed twice to read as snow cover) | -3072 to 2048 |
| 4 m | USGS 3DEP | -8192 to 7168 |
| 10 m | USGS 3DEP | -15360 to 15360 |
| 80, 160, 320 m | Terrain Tiles on AWS (3DEP and others) | ±51, ±102 and ±205 km |

`outOfBounds` at 14500. Packs are gzipped `MHT1` files (`pack.js` reads them; `/bake/` writes them).

**Baking** happens in the owner's browser, because the data hosts are not reachable from the build container. They download the files and upload them to `public/data` through GitHub. Do not try to bake those in CI or the container.

**The far rings are the exception:** `python3 tools/bake-far.py CACHE_DIR` makes `terrain-far-1.mht.gz` right in the container in about half a minute (its two public sources are reachable). `/bake/` writes a manifest without it: **if the owner re-bakes the terrain, put `terrain-far-1.mht.gz` back in `terrain-manifest.json`**, or the land ends at 15 km again. Heights out there are already lowered by the earth's curve; `sinks` in `heightfield.js` gives the amount, and anything that goes by elevation (snow, bare ground) must add it back. Forest past 15 km comes from `world.wild`.

`/bake/osm.html` queries Overpass: lifts and pistes within ±8 km, woodland within ±16 km. Woodland is `natural=wood` or `landuse=forest` (the OSM tag is `wood`; "natural=woodland" in conversation means this). Inner rings of multipolygons become `holes`. Output: `{version, source, lifts, runs, areas, woods, holes, stats, origin}`.

Current file: 28 lifts, 225 runs, 16 ski areas, 313 wood rings, 197 `holes`.

`terrain.js` builds the world. `view.js` draws a quadtree (root 524 km, 64 segments per square, split by screen-space error, cache 1100) built by the worker, with skirts to hide seams, baked mountain shadow (`lit`) and forest cover (`wood`) per vertex.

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
| M | trail map: click a run, lift or spot, then drop in (the game pauses) |
| H or Esc | menu: all controls and settings (the game pauses); Esc also closes the map |
| V / C | camera: chase, first person, close, far / recentre |
| Mouse | drag to look, wheel to zoom |
| F | free camera: WASD, E/Q, Shift, drag, wheel; Enter spawns there |
| N | mute (remembered) |
| T | helmet light, at night (remembered) |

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

The older lifts (v76), fixed to the rope, `fixed: true` in the specs. They come after the six in `LIFTS`, so key 6 keeps its lift.

| Lift | Seats | m/s | Towers | Tower / chair | Notes |
|---|---|---|---|---|---|
| Buttercup | 4 | 2.0 | 5 | skytrac / skytrac | Skytrac 2017, loading carpet, drive on top |
| Daisy | 2 | 2.54 | 15 | doppel / centre | 1972, shed by the lodge, ramp on top |
| Easy Rider | 2 | 2.29 | 11 | riblet / bail | Riblet 1969, A-frame, you board out in front of it |
| Heather Canyon | 2 | 2.38 | 17 | yan / yan | Yan, moved here 1996, drive on top |
| Blue | 0 | - | 28 | riblet / none | 1967 to 2025 (`retired`): rope but no chairs, cannot be ridden |

Ropeway maths for both kinds is in `line.js`; what is solid and level at the old stations is in `sites.js` (`OLDER`, `PADS`) and must match the posts drawn in `stations.js`. Other lifts in the map data (surface lifts, neighbouring areas) are not built. **Liftblog is the only photo source the owner accepts for lifts.**

**At night** only those with `night: true` in the specs run: Mt. Hood Express, Stadium, Buttercup, Daisy, Easy Rider. The rest are `shut`: no movement, riders, sound or boarding.

**Required behaviour**
- Real speeds and capacity; 1 m/s through terminals, accelerating out and braking in.
- Riding is physical: caught from behind, settle on a spring, swing as a damped pendulum, W/S pumps. Space hops off after 1 s. At the top you stand and peel right.
- L works only within 25 m of the loading spot; being within 5 m loads you automatically.
- Speed slider (0.25x to 4x) is visible **only while riding**.
- **Each express lift's chairs and terminals look different and match the real one.** **Towers follow each real lift** (2026-12-31 request; this replaces "one design on all"): the quads share the head the owner liked, Mt. Hood Express has its truss frame, Shooting Star and Hood River have black masts. Sheaves and sides line up with the rope.
- **No terrain smoothing under towers.** Only level pads at stations, just big enough to fit them. The rope and towers adapt to the ground (`settle()`), not the reverse. Nothing clips.
- Reference for Cascade: https://liftblog.com/cascade-express-mt-hood-meadows-or/

**Drawing** (`lift/view.js`): frustum, distance and terrain-occlusion culling, instanced chairs, towers and riders, simple far versions, terminals merged by material, rope built on its own support points (an evenly spaced curve cuts corners over towers), sheave trains sheared to the rope slope.

**Known:** all stations and towers are modelled on LIFTblog photos (for reference only, never in the repo). `tools/rides.mjs` rides any lift end to end; all six passed on 2027-01-01, the four older ones on 2027-01-02. At the top of Vista the ground rises on the side you peel off to, so steer left.

## 8. Runs and snow

`runs.js`: novice/easy → green, intermediate → blue, advanced → black, expert/extreme → double, freeride → park.
- Groomed: not double, and (`grooming: classic`, or no grooming tag and not black).
- Gladed: black, not groomed, and (name has wood/glade/stump, or at least 45% of it runs through woodland).
- Half width: glade 22 m, blue 18 m, others 14 m.
- **Double blacks stay untouched:** no grooming, no tracks, no tree cutting, no signs.

`runMap.js` paints runs into a texture: corduroy and seams on groomed, ski tracks on ungroomed. **Corduroy is deliberately larger than life** (11 cm ridges; owner, 2027-01-02): it must be obvious at a glance. Ridges fade where one run's picture meets another's, or they swirl. `runSigns.js` signs the top of each named run. Powder: 0.3 m loose snow on a packed base; `powder.js` draws a fine patch around the skier that the skis cut into (up to 0.45 m, shallow on groomed runs). `snowMaterial.js` does wind ripples, glints, rock on steep ground and distant forest canopy. `fx/snow.js` throws the spray.

## 9. Trees: where they stand

**Where** (`forest.js`, deterministic):
- Only inside OSM woodland, minus holes. **No procedural forest.** No map data means no trees.
- Candidate every 6.4 m; density clumped but never below 0.7; glades keep about 30%.
- Treeline thins out around 7,000 ft (2,134 m).
- **Size by elevation** (`growth`): the tallest in a 40 m square is about 89 ft low down, 70 at the lodge, 50 near the top, fitted to a real height map. Crowns are 0.24 to 0.30 of the height across (`slim` in `shapes.js`). None over 38 m (`TALLEST`).
- Kept clear: 190 m around the lodge, non-double runs (22 m each side), ski areas, lift lines (9 m) and stations (19 m), floodlight masts (2.6 m), the fall line below each spawn. Ground steeper than 45° has none.
- **Snow by real elevation** (`snowline.js`; owner moved it down on 2027-01-01, it was 6,200 to 6,600 ft): none below 5,800 ft, full from 6,100 ft, a smooth ramp between. JS and GLSL share the two heights; anything that paints trees must use them, the distant canopy included.
- Each tree: `x, y, z, height, width, rank, turn, kind` (`STRIDE = 8`). `rank` lets coarse squares hold a fixed subset, so trees never move between detail levels.

Trunks are solid.

## 10. Trees: how they are drawn

Close trees are 3D models; from 55-70 m out they are **pictures of those same models**, and beyond 1.3 km single triangles. The owner allowed 2D trees on 2027-01-01 for speed, *without losing visual quality*: they had disliked older tree pictures that pixelated and went flat, so a picture must stay indistinguishable from the model where it takes over.

`levels.js`: 64 root squares of 4096 m cover the whole terrain and split as you get closer.

| Square | Share of trees | Splits inside | Drawn as |
|---|---|---|---|
| 4096 | 0.018 | 7000 m | specks: one triangle facing you |
| 1024 | 0.12 | 2600 m | specks |
| 256 | 0.65 | 650 m | pictures; specks beyond 1300 m (`SPECKS`) |
| 128 | 1 | never | pictures; the full model inside 55-70 m |

- Each tree changes from model to picture at its own distance in the band, and quickly (`swap` in `models.js`), so few are ever mid-change.
- **Pictures** (`pictures.js`): taken while the game loads, of all six individuals, from 12 sides and 3 heights, into two textures. They hold no finished colours but what the light needs: brightness, lean of the boughs, how deep snow must be to cover a spot, which boughs the sun reaches, and the outline bare and snowy. So snow line, tint, weather and shade work as on the model. They sit on a two-triangle wedge and each pixel allows for the crown being round, so trees turn and keep their place.
- **Sun:** every tree's turn is moved to one of 3 ways of standing to the sun, give or take a little (`standing`, applied to the lists in `view.js`), because the shade inside a crown is baked for those three. It is baked with the same stand-in shape that casts the shadows (`standIn` in `shade.js`), or the picture and the model would be shaded differently. A new sun direction needs new pictures, which the next load makes.
- `shapes.js`: three kinds (fir, spire, hemlock), two individuals of each. Texture u = -1 marks bark, -2 the dark heart or plain colour; v above 0.5 is the spray, below it the curtain of twigs.
- Snow (`COVER` in `models.js`) lies on bough tops in patches and leaves dark gaps beneath; specks use the same cover averaged (`meanCover`). `treeWind` (set in `main.js`) sways the nearest trees.
- `tools/tree-bench.mjs OUT turns0:6400:0.3 levels:5000:-0.1` draws the models alone: `turns` sets the model above its picture from 12 sides (kind 0 to 2, then feet, then how far above you look from), `levels` prints each level's average colour. Use both after any change here, at 5000, 5950 and 6400 ft.
- Trees thin out by `rank` with distance and the ones left widen; none is drawn thinner than about a pixel.
- Soft tree edges leave the canvas slightly see-through, so its backing is black (`scene.js`); on the white page they had glowing rims.
- `view.js`: a far square uses its packed tree list directly as instance data. Lists are sorted by rank, so trees that have already vanished are simply left off the end (`rankLimit` must agree with the shader text in `goneGlsl`; a test checks it).
- Beyond about 1.5 km the ground itself is painted as canopy (`snowMaterial.js`), which closes the gaps.
- Headless screenshots: detail streams in very slowly at 1 fps. Call `game.dropIn` at the spot first, which loads everything at once, then press F and aim.

## 11. Look, sound, performance

**Lighting and sky:** `conditions.js` holds everything that changes with the weather: `?sky=clear|sunset|night|overcast|storm` (links in the help panel, remembered between visits). `atmosphere.js` (Rayleigh, Mie, ozone) drives the sky, sun colour and the air between you and far ridges. The clear day and the sunset do not come from that model: their sky, the colour distance fades to and how fast are written in `conditions.js` (`look`) as screen colours read off the owner's photos, and `seenAs` turns them back into light. To change the grading, change those numbers. `film` in `scene.js` is the only tone curve. Every lit material reads `groundLight` (mountain shadow and how much sky a spot sees, baked at load by `bakeLight` once the ground is final).

**Night** (`night/`, compiled only when `conditions.night`, so the day pays nothing):
- `lit.js` walks out from each lit run to the trees on both sides (36 m at most), joins that into one lit area, then places masts one at a time where they light the most snow still dark, with random liking, at least 46 m apart, off the run lines and clear of lifts. **Never place them along the run lines:** the owner asked for no rows. Lamps already on lift towers, stations and lodge poles count too.
- `BULBS` in `lit.js` are the lamp colours, `CAST` the paler light they throw on snow (full colour made snow look like sand), `bulbAt` says which hangs where.
- `glow.js` bakes all of it at load into one picture (1.6 m dots: direction and amount, and the colour in its upper half), with shadows of hills and trees. So any number of lamps costs two texture reads. Moon, floodlights and helmet light are merged into one light per pixel in `light.js`.
- **Glow** (`buildGlare` in `masts.js`): never a disc with an edge (owner). Anything added over the finished picture goes through `shown`, or its faint part turns into a ball. Each bulb's place comes from the model that draws it (`line.bulbs`, `glass` in `fittings`).
- The near shadow map is drawn from the strongest lamp by the skier instead of the moon.
- The helmet light is set into the helmet, **with no strap** (owner).

**Shadows:** `shadows.js`, three maps. Anything that casts and moves needs `userData.moving = true`, or its shadow lags. `shadows.update(at, true)` redraws all of them, used after a drop-in.

**Snow:** albedo about 0.78 so there is headroom for shape and sheen. Snow on roofs, rocks and trees is matched to it. `rocks.js` and `snowMaterial.js` share one test for where the ground is bare rock: change both or neither.

**Music** (`music.js`, `songs.js`): the browser's own player, apart from the mixing desk, so it runs during loading and cannot break the game's sound. One deck for skiing, one for the chair; each fades fully before the other starts and resumes where it was; a change must last 1.5 s to count. Songs are levelled to -18 LUFS and sit about 7 dB under the skiing. Only music that may be shared freely goes in (CC0 so far); credit it in the menu.

**Sound** (`src/audio/`): all synthesized, nothing downloaded. `textures.js` makes seamless loops as plain numbers, `graph.js` mixes and places them (3D panners, distance, valley echo), then `skiing.js`, `lifts.js` and `mountain.js` decide what is heard each frame. The container's sound device runs at 44,100 Hz but most computers use 48,000, so never assume the rate (`ctx.sampleRate`). Skiing follows speed, edge, skid, load and how firm the snow is; powder stays soft. **Keep** the lift's low 80 Hz drive hum and sheave tick-tock every 0.136 s: they match a recording the owner sent. `tools/listen.mjs OUT` records nine scripted moments as WAV files.

**Performance target: steady 30 fps without visible quality loss.**
- The game is limited by the graphics card, not game code (about 6 ms a frame). Snow shading is the largest cost; far trees were next until v68.
- `occlusion.js`: ground and tree squares wholly behind a ridge are skipped (big far squares ask again after you move 20 m), and everything is drawn nearest first (`band`), so covered snow is not shaded. Keep `renderOrder` when adding large meshes.
- `snowMaterial.js` skips rock, grain and sparkle where they would change nothing. Keep those guards.
- Terrain and forest are built in a worker (at most 6 jobs in flight).
- Nothing in the interface blurs what is behind it (`backdrop-filter`), and text is written only when it changes: both cost frames.
- `meter.js` lowers pixel ratio (not below 1.1) under 32 fps and restores it above 50, but never back to a level that failed. `stall.js` notices the card suddenly taking 1.7 times as long and under 25 fps, and rests it briefly (see v70 in the log). `renderer.render` goes through `meter.draw` so the card can be timed.
- **Lag spikes:** v61 loads the skier model before warm-up and renders two warm-up frames (three.js only has lights ready for the shadow pass on the second). The top-right readout (menu, "Performance details", off by default but always recording) records each 80–3000 ms frame and what caused it, for example `300 ms: drawing 250 ms, 1 new shader` or `mostly outside the game`. **If spikes are reported, ask the owner to switch it on and send that line before changing anything.**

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
| Snow-loaded trees everywhere | snow only by elevation, 5,800 to 6,100 ft (owner, 2027-01-01) |
| Endless procedural forest beyond the resort (was wanted earlier) | OSM woodland only |
| Far-tree pictures that pixelate or turn flat | 3D far trees (v63), then pictures that match the model (v68, owner allowed 2D) |
| Volumetric clouds and weather (built in v49, removed in v50) | deferred; "forget for now" |
| Flattening or smoothing terrain under towers; big station pads | natural ground; minimal pads |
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
| v63 | new tree model, 3D trees to the horizon, no billboards |
| v64 | drawing about half the cost: ridge culling, nearest first, solid far trees, lighter snow shader |
| v65 | the overhaul: light, skies, shadows, snow, trees with a snow line, lifts from photos, base area, rocks, signs, sound |
| v66 | another session's controls fix, reverted |
| v67 | controls no longer die when sound cannot start |
| v68 | far trees are pictures of the close-up model |
| v69 | sharpness no longer climbs back to what failed; a stuck game is shaken loose and explained |
| v70 | a graphics card that turns slow is rested within a second |
| v71 | tree heights follow elevation like the real ones, crowns a third slimmer |
| v72 | new interface, trail map, menu and loading screen; corduroy four times wider |
| v73 | real land to the horizon (205 km), colours graded to photos, flat-topped chairs on Cascade and Hood River |
| v74 | loading screen with five views, always 20 s |
| v75 | the loading pictures painted in the style of the first |
| v76 | the older lifts: Buttercup, Daisy, Easy Rider, Heather Canyon, and Blue without chairs |
| v77 | Blue's rope put back |
| v78 | music: ten lo-fi songs for loading, skiing and the chair |
| v79 | night skiing: floodlit runs, five night lifts, moon and stars, helmet light |
| v80 | floodlights in amber, gold, peach and white, after the owner's photo |
| v81 | loading screen shows five random pictures out of 38: every lift by day, at sunset and at night |
| v82 | lamp glow without the ball: real glare, light in the air, each bulb its own |

## 14. Outstanding goals

In rough priority. Confirm with the owner before starting a large one.

1. **Frame rate:** ask what v70's "graphics slowed down" line says, and how often it happens. If it is not enough: an optional frame cap, then the snow shader, now the largest cost.
2. Check clearings and far woodland from the new map data in play.
3. **Lag spikes:** confirm with the readout on real hardware.
4. **Steady 30 fps** while doing all of the above.
5. **Photorealism** of terrain, snow and lighting.
6. **Lifts:** all six express lifts are modelled from photos and ridden end to end (v65); get the owner's view.
7. **Older lifts** (v76) and **night skiing** (v79): get the owner's view.
8. **Deferred:** real volumetric clouds you can move through, at different heights and sizes, with localized real-time weather and fog. Do not start until asked.

**Known gaps**
- Nothing has been performance-tested on a real GPU by Claude.
- The ski topsheet says "PLAYFUL 200" while the ski is 2.1 m.

## 15. Before you push

1. `git pull --rebase origin main`.
2. Add a progress log entry (top of this file).
3. `npm test` and `npm run build`.
4. For anything visible, look at it in the built game.
5. Bump the HUD version for a game change.
6. Push, then check the deploy.
7. Tell the owner what changed and what was not verified.

**Credits to keep:** Jibbers by Off-Balance Interactive (inspiration, independent project); terrain from Oregon DOGAMI, USGS 3DEP and Terrain Tiles on AWS; distant forest © ESA WorldCover 2021, contains modified Copernicus Sentinel data (CC BY 4.0); map data © OpenStreetMap contributors (ODbL); skier model made with Meshy (CC BY 4.0); music by HoliznaCC0 (CC0, credit is a courtesy).
