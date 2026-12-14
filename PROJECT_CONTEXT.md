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

Verified against `index.html` @ v5.0.0:

**Circuits** — 12, defined in `tracks` (patched onto `91e1d8a` by `tools/apply-volt-rush-3.js`):

| Circuit | Length (m) | Track model | Min R (m) | Elev range (m) | Width (m) | Character |
|---|---:|---|---:|---:|---:|---|
| 01 Neon Metropolitan | 4000 | sinusoidal (frozen 2.0) | 255.4 | ±6.1 | 16.0 | Night city, neon, wet asphalt (frozen baseline) |
| 02 Azure Coast | 4400 | segment C¹ (8 corners, bank 2.3°) | 120.0 | -8.0..+11.5 | 15.6–18.0 | Riviera cliffs, harbor marina, lighthouse, arches |
| 03 Crimson Canyon | 4650 | segment C¹ (10 corners, bank 3.1°) | 104.3 | ±12.0 | 13.8–17.8 | Red-rock mesas, canyon strata, oil rigs, viaducts |
| 04 Alpine Pass | 4800 | segment C¹ (12 corners, bank 3.7°) | 91.0 | ±16.0 | 13.2–17.6 | Glacial valley, chalets, cableway pylons, pines |
| 05 Midnight District | 4200 | segment C¹ (13 corners, bank 4.3°) | 79.2 | ±19.0 | 12.6–17.5 | Rainy expressway, skybridges, neon monorail, gantries |
| 06 World Tour | 6500 | segment C¹ (22 corners, bank 4.9°) | 69.9 | ±22.0 | 12.0–17.6 | Multi-biome grand loop: skyline, bay, desert, Alps |
| 07 Sakura Heights | 5160 | segment C¹ (19 corners, bank 5.5°) | 59.9 | ±25.0 | 11.8–17.3 | Torii avenue, stone lanterns, shrine roofs, cherry blossoms |
| 08 Solar Mirage | 5520 | segment C¹ (23 corners, bank 6.0°) | 51.4 | ±28.0 | 11.6–17.2 | CSP solar receiver towers, dunes, heliostats, palms |
| 09 Arctic Pulse | 5880 | segment C¹ (27 corners, bank 6.5°) | 43.8 | ±31.0 | 11.4–17.1 | Ice spires, pressure ridges, ice caves, aurora curtains |
| 10 Emerald Monsoon | 6240 | segment C¹ (31 corners, bank 7.0°) | 38.4 | ±34.0 | 11.2–17.1 | Karst rainforest peaks, waterfalls, bamboo, ruins |
| 11 Obsidian Rift | 6720 | segment C¹ (36 corners, bank 7.5°) | 32.9 | ±36.0 | 11.1–17.0 | Basalt columns, lava shader floor, cinder cones, bridges |
| 12 Eclipse Protocol | 7320 | segment C¹ (43 corners, bank 8.0°) | 28.5 | ±38.0 | 11.0–17.0 | Orbiting eclipse corona, neon megastructures, cyber-grid |

Circuit 01 keeps its sinusoidal route; v5 adds an elevated skyline ridge profile on top of its hills (about 0 to +38 m above the bay, flat at the start). Circuits 02–12 multiply their segment elevations by `vrElevScaleTable = [1, 1.95, 2.05, 2.15, 2.05, 1.9, 2.05, 2.1, 2.05, 2.05, 2.0, 1.95]`, so actual v5 altitude ranges are roughly 1.9–2.15× the design ranges listed above.

Circuit 01 (`Neon Metropolitan`) retains the exact 2.0 sinusoidal `heading()`, `elevation()`, `ROAD = 8` width, zero banking, scenery, lighting, and sky. Circuits 02–12 run on the segment engine (`heading()`, `point()`, `elevation()`, `grade()`, `roadBank()`, `roadHalfWidth()` preserved as public interface).

**Stunt layer (v3.1, all 12 circuits)** — four procedural set-piece zones are planned per circuit on clean straights/corners and layered over the existing centreline without changing the routing:

- **Apex Loop** — full 360° inversion (stretched vertical loop), 2–22 m tall depending on zone length, with a point light and cyan edge glow.
- **Corkscrew** — full 360° roll of the road around the racing line; violet edge glow.
- **225° Wall Ride** — long corner lifted up to 7.2 m and banked to 58°; amber edge glow.
- **Big Air** — 2.9 m launch kicker with ballistic air physics.

Stunt zones are generated in `vrPlanStuntZones()`, baked into the 1 m sample table by `vrApplyStuntGeometry()`, oriented by `vrStuntFrame()`, and consumed by `point()`, `placeCar()` and `updateCamera()`. Scenery/terrain use `vrBasePointAt()` so landforms stay under an inversion. Every circuit also gets boost pads, nitro bottles, smashable `ROADBLOCK` barriers and an overhead stunt gantry (17–21 track items per circuit).

**Vehicles** — 15, defined in the `vehicles` array. The first three use the original sculpted bodywork; the twelve kits use `makeKitCar()` with their own shape function and archetype hardware:

| Vehicle | Class | Price (cr) | Top speed | Accel | Grip | Body |
|---|---|---:|---:|---:|---:|---|
| AERON GT | A | 0 (starter) | 82 | 18.5 | 1.05 | sculpted coupe |
| VORTEX R | S | 3500 | 90 | 21.0 | 1.18 | sculpted coupe |
| ZENITH X | S+ | 8500 | 99 | 24.0 | 1.12 | sculpted coupe |
| KURO RS | C | 900 | 78 | 17.0 | 1.10 | hot hatch |
| TITAN HAULER | C | 1200 | 76 | 16.5 | 1.06 | pickup |
| NOMAD 4X4 | B | 1500 | 80 | 17.5 | 1.16 | off-roader |
| STRATOS V8 | B | 2200 | 88 | 20.5 | 1.00 | muscle car |
| APEX F1 | S | 12000 | 104 | 26.0 | 1.22 | open-wheel |
| SPECTRE EV | S+ | 16000 | 108 | 27.0 | 1.16 | hypercar |
| KITSUNE GT | B | 2600 | 86 | 20.0 | 1.05 | tuner coupe |
| MONSOON RX | B | 2900 | 84 | 21.5 | 1.12 | rally hatch |
| DUNE RAPTOR | C | 1800 | 79 | 18.2 | 1.08 | buggy |
| ORBIT GT3 | A | 4400 | 96 | 23.0 | 1.14 | GT racer |
| SOLSTICE SPYDER | A | 5400 | 98 | 23.5 | 1.10 | roadster |
| AETHER X | S+ | 24000 | 112 | 29.0 | 1.24 | prototype hypercar |

**Race modes** — `mode` 0 = Grand Prix (3 laps, 10-car grid), 1 = Sprint (1 lap), 2 = Time Trial (solo, ghost replay), 3 = Elimination (3 laps, 8 cars, last place drops every 15 s), 4 = Infected (8 cars, rear-most rival carried first, 30 s carrier timer), 5 = Knockdown (120 s, 10 traffic knockdowns). Modes 3–5 run through a `director` state machine; `modeCarCount()` and `modeLaps()` centralise per-mode grid and lap rules.

**Gameplay systems**

- Arcade vehicle physics — speed, acceleration, grip, steering, drift with slip angle, damage model
- Nitro (NOS) with a 100-point meter and boost camera kick
- Drift mechanic (`Shift`) that feeds a drift timer
- 9 AI opponents with per-difficulty performance scaling, overlap separation, and rubber-banding
- Ghost replay — lap samples recorded to `ghostData`, replayed as a translucent `ghostCar`
- Slipstream / draft modelling (`draftTime`)
- **Stunt system** — apex loops, 360° corkscrews, 225° wall rides, big-air ramps, airborne flat spins/barrel rolls, landing scoring, `AIR` HUD and results payout
- **Rotated-lane physics (v5.0)** — the helix is a banked 360° turn (`gravityGain` 0.34, soft `-x·0.25` centring); the 58° wall ride uses gain 0.42; the loop applies no lateral curvature force. Barrier contact and shoulder friction stay muted on stunt ribbons. The loop uses a ribbon-following camera with world-up horizon; the helix uses the normal banked chase camera.
- **Sky bridges (v5.0, all 12 circuits)** — 3 elevated spans per circuit (4 on 6 km+ circuits), up to 640 m long, lift up to ~36 m, planned by `vrPlanBridges()` longest-first with a shorter fallback pass. `vrApplyBridgeGeometry()` bakes the lift; `vrBuildBridges()` builds deck, fascia, twin under-deck girders, cross beams every 16 m, glowing edge lines, twin piers and suspension towers/cables/hangers on the two longest spans (one on shorter circuits). Scenery is kept out of the deck corridor by `vrClearOfBridge()`. Pads, nitro and slalom gates may sit on bridge decks.
- **Lanes (v5.0)** — `vrLaneCount()` / `vrLaneX()`; traffic holds lanes, signals, avoids the player and never enters a closed lane; oncoming traffic on circuits 05–12 (55–85% chance in left lanes) with a double-amber centre line; lane markings drawn at true lane boundaries; 13–22 gates per circuit arranged as 3-gate slalom zig-zags plus standalone gates; `vrOpenLaneX()` lets AI, traffic and the test autopilot pick the lane that clears the whole slalom; gate hits use segment crossing
- **Track pickups/hazards** — boost pads, nitro bottles, smashable `ROADBLOCK` barriers, stunt gantries and zone-coloured edge glow
- **Split routes** — one per circuit: widened corridor around a raised glowing median, with a lane-scale `s` advance (`1 − x·curvature`) so the inside line is genuinely shorter. Median contact crashes. AI commit to a side.
- **Civilian traffic** — 8–12 weaving cars per circuit with Traffic Down (+10 NOS, +5 CR) and Near Miss (+3 NOS); toggleable in Settings, disabled automatically in Time Trial / Elimination / Infected.
- **Tunnels** — 88–126 m portal structures per circuit with walls, roof, frames, ceiling light strips, two point lights and a 5.05 m airborne ceiling clamp.
- **Moving hazards** — two sliding striped barriers per circuit sweeping across the road on a sine timer.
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

**Persistence** — `localStorage` key `voltRushWorldTourSave1` (`version: 3`); stores `credits`, `owned`, `car`, `paint`, `records`, `completed`, `bestPos`, `unlocked`, `worldTourDone`, `autoNext`, `showPerf`. New saves start with the first three circuits unlocked (`unlocked = 2`); the migration also raises older saves to at least three. Settings → `UNLOCK ALL TRACKS` unlocks all 12 for free exploration.

## Current problems

- **Bodywork detail panels are flat.** The side inlets and front intake are single quads sitting on the body surface — they read as black stickers rather than recessed ducts. They need extrusion or an inset with depth.
- **Front grille protrudes.** The grille assembly and splitter sit noticeably ahead of the nose; the silhouette has a shelf.
- **Rear arches sit proud of the tyres.** The arch radius and the wheel position do not quite agree, leaving a visible lip.
- **Rear wing reads as a plank.** Thin flat element on minimal supports.
- **No vehicle interiors; hood camera exposes an empty shell.**
- **Loop camera uses a high top-down arc on the descending side.** The car stays visible, but a smoother roll blend would be better.
- **Wall Ride is unsupported geometry.** The lifted banked ribbon still has no pillars or retaining structure under it (bridges do).
- **Corkscrew support.** The narrowed twisted ribbon has no pylons either; it reads correctly but floats.
- **Split route is a widened corridor, not two centreline splines.** The length advantage is real (lane scale) but both lanes share one racing surface.
- **Traffic does not avoid the player or itself.** Lane targets can bunch.
- **Tunnels may visually clip a distant flyover on long circuits.**
- **Monolithic file.** Everything remains in one self-contained `index.html` per offline distribution constraint (modular split is next milestone).

## Performance targets

- 60 FPS on target desktop hardware (rolling-median adaptive governor targets <19.0 ms frame time, steps down DPR `1.40 → 1.20 → 1.00 → 0.85` / shadows with hysteresis, recovers below `14.2 ms`)
- 30+ FPS on supported mobile hardware
- Distance LOD & smooth enemy opacity fade (`-55 m` to `+380 m`)

## Current development milestone

**v5.0.0 implemented and browser-verified on all 12 circuits (headless CDP, zero console errors).** Rotated-lane rebuild (clothoid loop, elevated 360° helix, wall ride), 15 vehicles, slalom gate sequences with lane-aware AI/traffic, 3–4 long sky bridges per circuit, doubled altitude, and a reliable self-contained download export. Autopilot Sprint laps finish on every circuit; Elimination, Infected and Knockdown finish cleanly; all 15 cars are selectable and the six new models were visually checked. Next milestone is the bodywork detail pass (inlets/grille/arches), loop top-side polish and modular split.

## Next milestones

1. **True two-spline branches** — replace the widened-corridor split with an independent shortcut centreline (Tenerife-cave / Dubai-barrel-ramp model)
2. **Traffic awareness** — lane-change avoidance, convoy spacing, and traffic in racing modes at rookie difficulty
3. **Bodywork detail pass** — give inlets and grille real depth, fix rear arch alignment, rebuild the rear wing
4. **Modularise** — split `index.html` into the `src/` tree, keep `tools/export-single-html.js` producing a single-file build
5. **Environment overhaul** — building generator with real facade variation, closer ground detail, better terrain
6. **Lighting and rendering pipeline** — shadows, ambient occlusion, reflections, tone mapping
7. **Vehicle models** — interiors, wheels that deform under load
8. **Advanced physics** — suspension, per-wheel tyre model, weight transfer
9. **Career progression** — championships, unlocks, upgrades
10. **Multiplayer**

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
