# VOLT RUSH — Project Context

> Read this file first. It is the durable memory of the project and survives across sessions, tools, and conversations. Update it whenever the state of the game or the plan changes.

## Project objective

Build a high-quality browser-based 3D racing game that runs offline, loads instantly, and looks and feels far more expensive than a single HTML file has any right to.

## Technology

- Vanilla JavaScript (ES2020+), no framework, no bundler
- Three.js **r160**, embedded in `index.html` as a base64 `data:text/javascript` module — deliberately, so the game works with zero network access
- WebGL 2 via `THREE.WebGLRenderer`, sRGB output colour space
- HTML + CSS for all UI (no UI library)
- `localStorage` for save data

## Development principles

1. **Preserve existing working functionality.** Never remove a feature to fix a bug.
2. **Zero external dependencies.** No CDN, no npm runtime, no fonts or textures fetched from the network. If it needs a file, it gets embedded.
3. **Single-file offline export is a hard requirement.** Any architecture must still produce one self-contained `index.html`.
4. **Prioritise visual fidelity and frame-time smoothness** over raw feature count.
5. **Desktop and mobile are both first-class.** Touch controls are not an afterthought.
6. **Measure, don't guess.** Verify numbers against the source before claiming them.

## Current functionality

Verified against `index.html` @ v2.0.0:

**Circuits** — 12, defined in the `tracks` array (six originals plus six pushed by `vrExtraTracks`):

| Circuit | Length (m) | Base biome | Grip | AI pace | Character |
|---|---:|---:|---:|---:|---|
| Neon Metropolitan | 4000 | own | 1.0 | 1.0 | Night city, neon, wet asphalt |
| Azure Coast | 4400 | own | 1.0 | 1.0 | Daylight coastal, water |
| Crimson Canyon | 4650 | own | 1.0 | 1.0 | Desert rock, canyon walls |
| Alpine Pass | 4800 | own | 1.0 | 1.0 | Mountain, snow, elevation |
| Midnight District | 4200 | own | 1.0 | 1.0 | Dark urban |
| World Tour | 6500 | own | 1.0 | 1.0 | Long combined circuit |
| Sakura Heights | 5160 | 3 | 0.986 | 1.025 | Blossom avenues, torii gates |
| Solar Mirage | 5520 | 2 | 0.970 | 1.050 | Solar fields, golden dunes |
| Arctic Pulse | 5880 | 3 | 0.925 | 1.075 | Ice spires, glacier arches |
| Emerald Monsoon | 6240 | 1 | 0.980 | 1.100 | Rainforest, rain |
| Obsidian Rift | 6720 | 2 | 0.910 | 1.125 | Volcanic canyon, lava |
| Eclipse Protocol | 7320 | 4 | 0.890 | 1.155 | Neon megastructures |

Circuits 07–12 carry extra fields the originals do not: `route` (5-term steering profile, adds a `sin(14a)` term), `hills` (3-term elevation), `sectors` (4 district names), `grip`, `pace`, `base`. `vrBase()` maps an extended circuit onto a compatible base environment for terrain and biome selection.

**Vehicles** — 3, defined in the `vehicles` array:

| Vehicle | Class | Price (cr) | Top speed | Accel | Grip |
|---|---|---:|---:|---:|---:|
| AERON GT | A | 0 (starter) | 82 | 18.5 | 1.05 |
| VORTEX R | S | 3500 | 90 | 21.0 | 1.18 |
| ZENITH X | S+ | 8500 | 99 | 24.0 | 1.12 |

**Race modes** — `mode` 0 = Grand Prix (3 laps, 10-car grid), 1 = Sprint (1 lap), 2 = Time Trial (solo, ghost replay).

**Gameplay systems**

- Arcade vehicle physics — speed, acceleration, grip, steering, drift with slip angle, damage model
- Nitro (NOS) with a 100-point meter and boost camera kick
- Drift mechanic (`Shift`) that feeds a drift timer
- 9 AI opponents with per-difficulty performance scaling, overlap separation, and rubber-banding
- Ghost replay — lap samples recorded to `ghostData`, replayed as a translucent `ghostCar`
- Slipstream / draft modelling (`draftTime`)
- Race earnings economy with per-mode and per-difficulty rewards
- Garage: car purchase/unlock, 8 body paints (`#08d9ef`, `#ff2454`, `#ff970f`, `#a45cff`, `#a1fa32`, `#eef4ff`, `#ffdb4e`, `#222b3d`)
- 3 camera modes — chase, close chase, hood/bumper
- Quality tiers (0/1) driving adaptive device-pixel-ratio clamping
- Camera shake, speed-based FOV, dynamic exposure of effects
- Procedural geometry for buildings, road, terrain, vegetation, props — no external models
- **Sculpted parametric bodywork** — `vrShape(z)` defines width/shoulder/centre/bottom per cross-section; `vrSurface(rows,cols,fn,mat,reverse)` lofts it into a smooth mesh. Body, sides, fascia, glass canopy and roof all derive from the same shape function, so the panels join without seams
- **Instanced landmark scenery** — `vrBuildLandmarks()` batches props by material into `InstancedMesh`, one draw call per material per circuit
- **Dynamic time of day** — `vrTimeMode` is `auto` / `day` / `sunset` / `night`. `vrWeights()` returns a normalised 3-vector over the day/sunset/night palettes; `vrUpdateLighting(dt)` interpolates fog, ambient, sun, rim light, exposure and water uniforms from it
- **Three-phase sky shader** — three procedural sky textures are generated once and blended in a single fragment shader via a `weights` uniform, so time-of-day changes cost no texture rebuild
- **Tabbed garage UI** — RACE / GARAGE / SETTINGS panes, built by `vrInstallMenu()` which restructures the original menu DOM in place
- **Synthesised engine/audio via WebAudio (no audio files)**
- Full UI: loading screen, main menu, garage, race HUD (speed, gear, lap, position, nitro, damage, minimap), pause, results, settings
- Touch controls for mobile
- Save migration — if no World Tour save exists, imports credits and owned cars from the older `voltRushApexSave1` key

**Persistence** — `localStorage` key `voltRushWorldTourSave1`; stores credits, owned cars, selected paint, best lap times.

## Current problems

- **Bodywork detail panels are flat.** The side inlets and front intake are single quads sitting on the body surface — they read as black stickers rather than recessed ducts. They need extrusion or an inset with depth.
- **Front grille protrudes.** The grille assembly and splitter sit noticeably ahead of the nose; the silhouette has a shelf.
- **Rear arches sit proud of the tyres.** The arch radius and the wheel position do not quite agree, leaving a visible lip.
- **Rear wing reads as a plank.** Thin flat element on minimal supports.
- Buildings read as procedural — silhouettes repeat, facades lack depth and material variation
- Environments lack close-range detail; nothing to look at between the road and the horizon
- No vehicle interiors; hood camera exposes an empty shell
- Terrain geometry is coarse and visibly faceted at speed
- Lighting is flat — no bounce, no real shadow depth, weak material response
- Everything lives in one 9,287-line file; no module boundaries, so every change risks unrelated regressions
- Sector label shows the World Tour default during countdown — the HUD only refreshes once `state==="race"`

## Performance targets

- 60 FPS on target desktop hardware
- 30+ FPS on supported mobile hardware
- Adaptive resolution and quality scaling
- LOD and world streaming for the long circuits
- No frame-time spikes above 20 ms during world build

## Current development milestone

**v2.0.0 shipped.** Twelve circuits, sculpted bodies, tabbed garage, dynamic time of day. Next milestone is fixing the bodywork detail panels and then the architectural split.

## Next milestones

1. **Bodywork detail pass** — give inlets and grille real depth, fix rear arch alignment, rebuild the rear wing
2. **Modularise** — split `index.html` into the `src/` tree, keep `tools/export-single-html.js` producing a single-file build
3. **Environment overhaul** — building generator with real facade variation, closer ground detail, better terrain
4. **Lighting and rendering pipeline** — shadows, ambient occlusion, reflections, tone mapping
5. **Vehicle models** — interiors, wheels that deform under load
6. **Advanced physics** — suspension, per-wheel tyre model, weight transfer
7. **Traffic and racing AI** — racing lines, overtaking, mistake modelling
8. **Career progression** — championships, unlocks, upgrades
9. **Multiplayer**

## Intended architecture

Not yet implemented. Target shape once modularised:

```text
volt-rush/
├── index.html
├── package.json
├── PROJECT_CONTEXT.md
├── src/
│   ├── main.js
│   ├── config.js
│   ├── engine/        GameEngine, Renderer, CameraSystem, PhysicsEngine, AssetManager, PerformanceManager
│   ├── vehicles/      Vehicle, VehiclePhysics, Suspension, TirePhysics, Drivetrain, VehicleCustomization
│   ├── environments/  EnvironmentManager, Metropolitan, AzureCoast, CrimsonCanyon, AlpinePass, MidnightDistrict, WorldTour
│   ├── world/         BuildingGenerator, TerrainGenerator, RoadGenerator, VegetationSystem, TrafficSystem, WeatherSystem, WorldStreaming
│   ├── graphics/      PostProcessing, Reflections, Lighting, ShadowManager, ParticleSystem, LODManager
│   ├── shaders/       Water, Sky, Asphalt, CarPaint, Rain
│   ├── ai/            RacingAI, RacingLine, OpponentManager
│   ├── audio/         AudioManager, EngineSound
│   └── ui/            HUD, Garage, MainMenu, Settings, RaceResults
├── assets/
├── tests/
└── tools/
    ├── build.js
    └── export-single-html.js
```

## Working agreement

- `main` is always playable. Broken states go on a branch.
- Every change is a patch or a diff against `main`, not a rewrite.
- Commit messages describe the player-visible effect, not the file touched.
- `CHANGELOG.md` gets an entry per user-visible change.
- If a change touches physics, save format, or controls, note the regression risk explicitly.

## Quick reference

```bash
# run locally — no build needed
start index.html          # Windows
open index.html           # macOS

# serve over http (needed if you add ES modules)
python -m http.server 8000
```
