# Meadows Ski

A browser ski game on Mt. Hood Meadows, built on real lidar. Three.js + Vite; keyboard or gamepad.

`npm install`, then `npm run dev` to play locally, `npm test` to check the physics. Pushing to `main` deploys to GitHub Pages.

## Layout

| Folder | What is in it |
|---|---|
| `src/main.js`, `src/scene.js` | startup and the frame loop |
| `src/ski/` | the physics: forces only, no three.js |
| `src/rider/` | skier meshes, clothing, pose and ragdoll |
| `src/world/meadows/` | loading the lidar, the height surface, drawing the mountain, drop-in points |
| `src/world/park/` | the practice park (add `?park` to the address) |
| `src/camera/`, `src/input.js`, `src/fx/`, `src/ui/` | camera, controls, snow effects, map and readout |
| `public/data/` | baked terrain: 1 m at Meadows, 4 m around it, 10 m out to 15 km |
| `public/bake/` | pages that download data: terrain (`/bake/`) and OpenStreetMap lifts and runs (`/bake/osm.html`) |

World coordinates are meters from the lodge (45.3318, -121.6650): +x east, +z south, y = elevation - 1640.

## Credits

Skiing physics and controls are inspired by [Jibbers](https://store.steampowered.com/app/4314170/Jibbers/) by Off-Balance Interactive. This is an independent project, not affiliated with or endorsed by them, and contains none of their code or assets.
Terrain: Oregon DOGAMI lidar and USGS 3D Elevation Program. Lift and run data: OpenStreetMap contributors (ODbL).

## Trees and snow

- `src/world/meadows/trees/`: where trees stand (`forest.js`), their shapes (`models.js`) and drawing (`view.js`).
- `src/world/meadows/build/`: a background thread that builds terrain and forest so the game does not stall.
- `src/world/meadows/powder.js` and `snowMaterial.js`: the snow the skis cut into.
- Run `/bake/osm.html` and put `meadows-osm.json` in `public/data` for mapped woodland, runs and lift lines. Without it there are no trees, runs or lifts.
