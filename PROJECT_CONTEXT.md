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

Verified against `index.html` @ v1.0.0:

**Circuits** — 6, defined in the `tracks` array:

| Circuit | Length (m) | Character |
|---|---:|---|
| Neon Metropolitan | 4000 | Night city, neon, wet asphalt |
| Azure Coast | 4400 | Daylight coastal, water |
| Crimson Canyon | 4650 | Desert rock, canyon walls |
| Alpine Pass | 4800 | Mountain, snow, elevation |
| Midnight District | 4200 | Dark urban |
| World Tour | 6500 | Long combined circuit |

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
- Synthesised engine/audio via WebAudio (no audio files)
- Full UI: loading screen, main menu, garage, race HUD (speed, gear, lap, position, nitro, damage, minimap), pause, results, settings
- Touch controls for mobile
- Save migration — if no World Tour save exists, imports credits and owned cars from the older `voltRushApexSave1` key

**Persistence** — `localStorage` key `voltRushWorldTourSave1`; stores credits, owned cars, selected paint, best lap times.

## Current problems

- Buildings read as procedural — silhouettes repeat, facades lack depth and material variation
- Environments lack close-range detail; nothing to look at between the road and the horizon
- No vehicle interiors; hood camera exposes an empty shell
- Terrain geometry is coarse and visibly faceted at speed
- Lighting is flat — no bounce, no real shadow depth, weak material response
- Everything lives in one 7,213-line file; no module boundaries, so every change risks unrelated regressions

## Performance targets

- 60 FPS on target desktop hardware
- 30+ FPS on supported mobile hardware
- Adaptive resolution and quality scaling
- LOD and world streaming for the long circuits
- No frame-time spikes above 20 ms during world build

## Current development milestone

**v1.0.0 shipped to GitHub.** Single-file game is the source of truth, versioned, and deployed. Next milestone is the architectural split.

## Next milestones

1. **Modularise** — split `index.html` into the `src/` tree, keep `tools/export-single-html.js` producing a single-file build
2. **Environment overhaul** — building generator with real facade variation, closer ground detail, better terrain
3. **Lighting and rendering pipeline** — shadows, ambient occlusion, reflections, tone mapping
4. **Vehicle models** — real bodies, interiors, wheels that deform under load
5. **Advanced physics** — suspension, per-wheel tyre model, weight transfer
6. **Traffic and racing AI** — racing lines, overtaking, mistake modelling
7. **Career progression** — championships, unlocks, upgrades
8. **Multiplayer**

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
