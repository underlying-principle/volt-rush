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

Verified against `index.html` @ v14.1.0:

**Circuits** — 14, defined in `tracks` (02–12 patched onto `91e1d8a` by `tools/apply-volt-rush-3.js`; 13 appended to `vrExtraTracks` by `tools/apply-volt-rush-12.js`, deep systems added by `tools/apply-volt-rush-13.js`; 14 Xenothyr appended by `tools/apply-volt-rush-14.js`):

| Circuit | Length (m) | Track model | Min R (m) | Elev range (m) | Width (m) | Character |
|---|---:|---|---:|---:|---:|---|
| 01 Neon Metropolitan | 4000 + 6117 sky = 9983 | sinusoidal city + authored sky commands | 34.0 (sky rings) | -4.5..+305.7 | 16.0 | Night neon city + Sky High Protocol: 12 helix towers, 7 full 360-degree rings, 5 tower hairpins, 5 gate megastructures, 306 m cloud summit |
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
| 13 Skybound Circuit | 7724 | authored 1 m route table (6 rotations, 2 core passages) | 76.87 (core) / 210 (ring) | 0..+604 world (12.0 → 72.4 km) | 18.0 | 72.4 km megatower: 6 ascending rotations, 2 tower-core transits, 12 checkpoints, glass pressure vessel, maglev trains, orbital crown, v13 deep systems (containment / ERS / mag-lock / envelope / orbital layer) |
| 14 Xenothyr | 11591 | authored 1 m 3D frame table (spline + exact helix, full orthonormal F/R/U) | 122.0 (min, 170 helix) | −7.0%..+15.4% grade; helix +165 m | 19.0 | Aethryn Eternal Machine World: 6 districts (Arrival Expanse, Endless Megacity, Dimensional Complex with real 4D tesseract projections and a 420 m 360° road-frame inversion, Celestial Ocean, Planetary Machine Core with a 170 m / 165 m helical ascent, Galactic Observatory), 18 checkpoints, 5 Phase gateways, v14 abilities + AXIOM-01 |

Circuit 14 (`Xenothyr`, `VR_XENO_INDEX = 13`) is point-to-point and does not use the 2D segment engine at all: every 1 m sample stores a full orthonormal 3D frame (F/R/U) plus heading, grade, curvature, bank and roll, baked by `vrXnBuildRoute()` (centripetal Catmull-Rom spline + exact analytic helix). `point()`, `vrSurfaceFrame()`, physics, camera, road ribbons, gates, gear and the minimap all consume that frame table, and every physics hook is guarded by `trackIndex === VR_XENO_INDEX` so the other thirteen circuits are untouched. See **Xenothyr (v14.0, Circuit 14 only)** below.

Circuit 01 keeps its sinusoidal 4 km downtown route; v11 replaces the last 134 m of the approach straight with the Sky High Protocol extension (6,117 m, cut at s = 3866, landing on the start/finish line from the west). The old v5 skyline ridge on the city hills is still in the city part. Circuits 02–12 multiply their segment elevations by `vrElevScaleTable = [1, 1.95, 2.05, 2.15, 2.05, 1.9, 2.05, 2.1, 2.05, 2.05, 2.0, 1.95]`, so actual v5 altitude ranges are roughly 1.9–2.15× the design ranges listed above.

Circuit 01 (`Neon Metropolitan`) retains the exact 2.0 sinusoidal `heading()`, `elevation()`, `ROAD = 8` width, zero banking, scenery, lighting, and sky. Circuits 02–12 run on the segment engine (`heading()`, `point()`, `elevation()`, `grade()`, `roadBank()`, `roadHalfWidth()` preserved as public interface).

**Stunt layer (v3.1, all 12 circuits)** — four procedural set-piece zones are planned per circuit on clean straights/corners and layered over the existing centreline without changing the routing:

- **Apex Loop** — full 360° clothoid inversion, 66–92 m long with 0.70 vertical compression (≈26–33 m tall), exact tangent frame, point light, cyan edge glow and twin side trusses with struts.
- **Corkscrew** — full 360° roll of the road around the racing line; violet edge glow.
- **225° Wall Ride** — long corner lifted up to 7.2 m and banked to 58°; amber edge glow.
- **Big Air** — two mega launch ramps per circuit where the layout allows (5.2–6.2 m high, trestle-supported, up to 26 m/s launch, ~19 m apex / ~2.2 s airtime), shared by player and AI.

Stunt zones are generated in `vrPlanStuntZones()`, baked into the 1 m sample table by `vrApplyStuntGeometry()`, oriented by `vrStuntFrame()`, and consumed by `point()`, `placeCar()` and `updateCamera()`. Scenery/terrain use `vrBasePointAt()` so landforms stay under an inversion. Every circuit also gets boost pads, nitro bottles, smashable `ROADBLOCK` barriers and an overhead stunt gantry (17–21 track items per circuit).

**Vehicles** — 16, defined in the `vehicles` array. The first three use the original sculpted bodywork; the thirteen kits use `makeKitCar()` with their own shape function and archetype hardware:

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
| AETHRYN AXIOM-01 | X | 0 (owned from start) | 145 (522 km/h) / 179 boost (644.4 km/h) | 31.0 | 1.26 | Aethryn expedition craft: halo wing with swept endplates + light blades, cyan energy strips, twin halo hoops per side, hover pods, quad thrusters, antimatter spine; auto-equipped when Xenothyr is selected |

**Race modes** — `mode` 0 = Grand Prix (1 lap, 10-car grid), 1 = Sprint (1 lap), 2 = Time Trial (solo, ghost replay), 3 = Elimination (1 lap, 8 cars, last place drops every 15 s), 4 = Infected (1 lap, 8 cars, rear-most rival carried first, 30 s carrier timer), 5 = Knockdown (120 s, 10 traffic knockdowns). `modeLaps()` returns 1 for every mode. Modes 3–5 run through a `director` state machine; `modeCarCount()` centralises per-mode grid size.

**Cinematics (v6.0)**
- **Cinematic track tour** — selecting a circuit (or START ENGINE) enters `state="preview"` and auto-plays a full-lap flythrough with six camera setups (AERIAL CHASE, TRACKSIDE, HELI ORBIT, LOW FRONT, HIGH SWEEP, CHASE PLANE). Overlay shows circuit facts, live sector, progress and `SKIP TO RACE`; `ESC` returns to the garage. Implemented by `startTrackPreview()`, `updatePreview()`, `previewCamera()`, `finishTrackPreview()`.
- **Cinematic countdown** — 3.0 s, three one-second grid shots (`updateCountdownCamera()`), letterbox bars, track/round meta, progressive red start lights, and 3-2-1 digits rendered inside the frame beside the cars (`vrBeginCountdownCinematic()`, `updateCountdown()`).
- **Planted road-holding driving model (v7.0, tuned v9.0)** — player velocity is stored as 2D ribbon-frame components `(u, w)` plus free heading offset `player.yaw` (unbounded), signed forward speed `player.v`, collision spin `yawVel`, wreck timers, recovery timer and reverse gear. `vrSurfaceYaw(s)` gives the true horizontal ribbon heading (including the corkscrew helix); road-frame rotation `dRoad` is subtracted from yaw each step. A self-aligning grip assist cancels curve rotation near forward/backward alignment, damps small steering inputs and adds a caster term; sustained steering breaks through for U-turns and backwards driving. v9 steering: build/release smoothing 3.25/4.9 s⁻¹ (5.4/6.4 drift), progressive input `|steer|^1.24`, max yaw 1.52 rad/s low speed → 0.68 rad/s high speed (drift ×1.3), caster 3.6, grip 8.2 (drift 2.5). Tyre grip turns velocity with heading via a `dYaw` feed-forward (0.94 grip, 0.55 drift, 0 wrecked). Loop adds gravity along the tangent + momentum floor; stunt ribbons use soft guide-rail barriers. Air jumps align with the road, bleed lateral drift and land straight; airborne lateral clamp is `w + 0.55 m`.
- **Loop camera (v7.0)** — orbits at the loop interior centre through the inversion, blends to a front camera on the exit straight for the descent, then returns to chase. `updateCamera()` keeps the car visible at every loop height.
- **Collision recovery (v7.0)** — one capped impulse per enemy per 0.45 s contact window, wrecks skip impulses, hard hits set `player.recover` (2.3 s) which steers the car back to face forward; barrier crashes require velocity into the wall.
- **Surface frame pose rebuild** — `vrSurfaceFrame(s, pitchOverride)` returns tangent/grade/bank or the stunt ribbon frame; `placeCar()` builds a quaternion basis from scratch and applies yaw, air pitch, barrel roll and wreck spin locally. Grounded cars always use the exact frame at the interpolated `s` (no smoothed/stale pitch); air arcs pass `pitch: player.airPitch` separately. The chase camera is clamped above the road surface on crests.
- **Mega ramps** — 5.2–6.2 m high, 38–44 m long, `vrRampLaunch(v) = clamp(v*0.44+4, 8, 26)`, `VR_GRAVITY = 26`. Steering in the air holds heading and only nudges the landing line; `Shift` performs a self-completing 360° barrel roll.
- **Car-to-car collisions** — `vrResolvePlayerHits()` uses oriented-box SAT in track coordinates, momentum split biased toward the aggressor, takedown detection (`TAKEDOWN +9 NOS`, `takedowns` counter), rival wreck state (tumble, spin-out, barrier bounce, hop), rival-on-rival shunts, and Sport/Expert AI aggression that can take the player down (`TAKEN DOWN!`).

**Gameplay systems**

- Arcade vehicle physics — free 360° rotation, reverse gear, forward/backward driving, grip/drift with slip angle, damage model, car-to-car pushing, takedowns and retaliation
- Nitro (NOS) with a 100-point meter and boost camera kick
- Drift mechanic (`Shift`) that feeds a drift timer
- 9 AI opponents with per-difficulty performance scaling, overlap separation, and rubber-banding
- Ghost replay — lap samples recorded to `ghostData`, replayed as a translucent `ghostCar`
- Slipstream / draft modelling (`draftTime`)
- **Stunt system** — apex loops, 360° corkscrews, 225° wall rides, mega launch ramps, Shift-triggered barrel rolls, landing scoring, `AIR` HUD and results payout
- **Rotated-lane physics (v5.0)** — the helix is a banked 360° turn (`gravityGain` 0.34, soft `-x·0.25` centring); the 58° wall ride uses gain 0.42; the loop applies no lateral curvature force. Barrier contact and shoulder friction stay muted on stunt ribbons. The loop uses a ribbon-following camera with world-up horizon; the helix uses the normal banked chase camera.
- **Sky bridges (v5.0, all 12 circuits)** — 3 elevated spans per circuit (4 on 6 km+ circuits), up to 640 m long, lift up to ~36 m, planned by `vrPlanBridges()` longest-first with a shorter fallback pass. `vrApplyBridgeGeometry()` bakes the lift; `vrBuildBridges()` builds deck, fascia, twin under-deck girders, cross beams every 16 m, glowing edge lines, twin piers and suspension towers/cables/hangers on the two longest spans (one on shorter circuits). Scenery is kept out of the deck corridor by `vrClearOfBridge()`. Pads, nitro and slalom gates may sit on bridge decks.
- **Lanes (v5.0)** — `vrLaneCount()` / `vrLaneX()`; traffic holds lanes, signals, avoids the player and never enters a closed lane; oncoming traffic on circuits 05–12 (55–85% chance in left lanes) with a double-amber centre line; lane markings drawn at true lane boundaries; 13–22 gates per circuit arranged as 3-gate slalom zig-zags plus standalone gates; `vrOpenLaneX()` lets AI, traffic and the test autopilot pick the lane that clears the whole slalom; gate hits use segment crossing
- **Track pickups/hazards** — boost pads, nitro bottles, smashable `ROADBLOCK` barriers, stunt gantries and zone-coloured edge glow
- **Road surface (v9.0)** — soft-edged weathered lane paint (alpha-feathered procedural texture, 16× anisotropy); concrete bridge parapets on every sky bridge; extruded 3D split median (plinth, sloped kerbs, crown light strip, amber studs).
- **Global environment clearance (v9.0)** — `vrPurgeRoadObstacles()` runs after each circuit's scenery is emitted and removes every mesh/instance whose OBB touches a dense 3D sampling of the drivable ribbon (+2.35 m shoulder, 0.9 m pad). Terrain around loop/corkscrew/bank is flattened to base road elevation (`vrLoopTerrainWeight`), and `vrNearestOtherTrack` returns base `y` + lifted `topY`.
- **Sky High Protocol (v11.0, Circuit 01 only)** — 6,117 m sky extension built over the central bay. `vrSkyBuildRoute()` authors the centreline as exact line/arc moves with smoothstep grade transitions and solves the return-line grade so the loop closes on the start line (offset 0.0000 m, height 0.05 m, heading north). Ascent: 12% launch sweep out of downtown through the SKY GATE, then 4 staggered legs (12% climb) joined by 3 tower hairpins and 5 full 360-degree helix rings (R = 42 m, 8-9.5% grade). Crown ring R5 exits at 305.7 m (90 storeys); descent uses 3 more hairpins + 2 rings (up to -15%), a sweep around the south-west of the city and a west return that lands on the start/finish straight. Twelve supertall towers (>= 176 m, crown tower ~390 m + 64 m spire) stand at the ring centres, each wrapped by its ring ~2 m outside the inner parapet and cantilevered by radial outrigger struts. Five gate megastructures (G1-G5) have 23.4 m x 11 m portals the road threads through. Ring decks carry a baked 14-degree bank (9.7-degree on hairpins, 28 m ease). Physics adds lateral gravity along the bank, a line-holding force and bank-aware corner grip; gravity acts along the 3D tangent, drive is power/grip limited, braking is tyre-limited, rivals lose drive on steep grades. Front-row towers hug the legs 3-6 m outside the parapet (3D corridor test), megacolumn bents and cable-stayed pylons carry the legs, four noise-masked cloud layers (176-240 m) part around the road and crown tower. Circuit 01's auto time-of-day runs an 1800 s night cycle (phase 0.62); altitude fog thins to 16%. Exposed in VRDebug.skyRoute(), skyClearance(), groundClearance(), env(), renderInfo().
- **Skybound Circuit (v12.0, Circuit 13 only)** — 7,724 m point-to-point ascent around a central megatower: 6 ascending rotations on a 210 m helix ring (world y 0 → 604 maps 12.0 → 72.4 km at 1:100; `altitude_km = 12 + y·0.1`), with two rotations leaving the ring to thread an equal-radius 3-arc S-bend (150° right / 120° left / 150° right at 76.87 m = R/(1+√3)) through the tower core at 24.04 km and 54.24 km (core offsets 0.20 / 0.32 m, 93–94 m inside the 46 m shaft). Grade is a sinusoidal profile 5.47%–10.17% (mean 7.82%) integrating to 604 m; bank ±11.9° (0.207 rad) follows curvature sign with a 72 m Hann ease — 0.207 rad is the exact bank where the sky grip model (`14 + 65·bank`) gives the 2.8 G corner target. `vrSky*` accessors serve both authored routes (`vrSkyCur()`, `vrSkyCut()`); Circuit 13 clamps `s` to [0, L] (not a loop) and `point()`/`vrBasePointAt()` evaluate the table via `vrSkyboundPoint()`. World: facade tower (r 50→38, y −900 → 604) with two open transit galleries, 840 armour panels, 1,882 window strips, neon seams, 9 mega-columns, collars, flared orbital crown (89 m deck, 20 struts, hub, 222 m comms mast); dual-shell glass containment vessel (r 10.65 / 10.43) with 627 ribs, 157 heavy frames, 314 glow seals, conduits, stringers; two opaque ribbed transit corridors with portal flanges and overhead banners; 4 suspended maglev guideways (y 78/238/398/556) with 4 nine-car trains; 56 cantilever arms; 12 checkpoint gates + start gantry + summit station/bulkhead; custom orbital sky shader (Earth limb, fbm continents/clouds, atmosphere, stars, sun) with equirect PMREM env and altitude-driven fog/lights; three cloud-sea rings. HUD: `#skyHud` panel (altitude km + bar, zone, rotation, checkpoint, lateral G), live-sector `ZONE · KM · grade%`, six-loop coil minimap with checkpoint ticks and rival markers, tour facts, results altitude line. 4th ARCHITECTURAL camera (exterior 17.8 m outside the vessel; interior variant inside corridors). Physics: shared sky model (gravity along tangent, power/grip-limited drive, banked lateral gravity, stress limit 14 + 65·bank), `vrSkyboundStep()` checkpoint gates (+14 NOS), vessel wall scrub 13 m/s² + `VESSEL WALL` hit, autopilot grip 0.86·2.8 g, rival grip 0.80·2.8 g. Debug: `VRDebug.skybound()`, `skyboundClearance()`, `skyboundHide()`, `skyboundRayAt()`, `skyboundRayCam()`. Sources of truth: `tools/snippets/skybound/{route,world}.js` spliced by `tools/apply-volt-rush-12.js`; analytic check `tools/check-skybound.cjs`; browser suites `tools/skybound-tour.json`, `tools/skybound-regression.json`.
- **Sky Highway & Earth Core engine (v10.0)** — `vrBuildSkyEngine()` adds 46 m cable-stayed pylons, fan cables, crossbeams, cyan strips, beacons, parapet light strips, cloud-sea ribbons, drifting cloud sprites and biome-coloured instanced horizon peaks. `vrPlanEarthCore()` / `vrApplyCoreGeometry()` reserve a free span after each tunnel (stopping before the next stunt/split), exclude bridges from it and bake a `depth*sin²(πu)` road descent (5.8–16 m). `vrBuildEarthCore()` builds a BackSide volcanic shell (18 m throat → 34–62 m radius), portal rings + glow arcs, industrial rings, steel arch bridges, rock formations, a custom GLSL fbm lava river, 1100 magma embers and three flickering point lights. `vrPurgeCoreScenery()` clears props within shell radius + 46 m, terrain sinks 56 m in the core footprint, and `vrWorldEngineUpdate(dt)` drives automatic fog/hemi/sun/exposure transitions, hides the ambient floor plane inside the cavern, animates lava/embers/clouds and announces `EARTH CORE` on entry. Exposed in `VRDebug.status()` as `core` and `engine`.
- **Split routes** — one per circuit: widened corridor around a raised glowing median, with a lane-scale `s` advance (`1 − x·curvature`) so the inside line is genuinely shorter. Median contact crashes. AI commit to a side.
- **Civilian traffic** — removed from every normal race in v6.0 (no traffic in Grand Prix, Sprint, Time Trial, Elimination or Infected; the Settings traffic toggle is gone). Only Knockdown (mode 5) spawns 18 target vehicles, which keep the Traffic Down / Near Miss mechanics.
- **Tunnels** — 88–126 m portal structures per circuit with walls, 6.4 m concrete roof (drivable on top, bounces airborne cars with restitution 0.38 and friction), roof parapets, frames, ceiling light strips and two point lights. Inside ceiling clamp at 5.05 m.
- **Moving hazards** — two sliding striped barriers per circuit sweeping across the road on a sine timer.
- Race earnings economy with per-mode and per-difficulty rewards
- Garage: car purchase/unlock, 8 body paints (`#08d9ef`, `#ff2454`, `#ff970f`, `#a45cff`, `#a1fa32`, `#eef4ff`, `#ffdb4e`, `#222b3d`)
- 3 camera modes — chase, close chase, hood/bumper
- Quality tiers (0/1) driving adaptive device-pixel-ratio clamping
- Camera shake, speed-based FOV, dynamic exposure of effects
- Procedural geometry for buildings, road, terrain, vegetation, props — no external models
- **Sculpted parametric bodywork** — `vrShape(z)` defines width/shoulder/centre/bottom per cross-section; `vrSurface(rows,cols,fn,mat,reverse)` lofts it into a smooth mesh. Body, sides, fascia, glass canopy and roof all derive from the same shape function, so the panels join without seams
- **Instanced landmark scenery** — `vrBuildLandmarks()` batches props by material into `InstancedMesh`, one draw call per material per circuit
- **Dense biome environment (v8.0, circuits 02–12 only)** — embedded scenery layer (`tools/apply-volt-rush-8.js` + `tools/snippets/v8/`) built on top of the landmark pools. Every circuit after Neon Metropolitan has a front/back row of instanced architecture (villas, hotels, adobe, western, chalets, alpine lodges, churches, machiya, pagodas, shrines, oasis houses, polar stations, geodesic domes, stilt huts, temples, forges, glass towers, neon townhouses, monoliths), layered vegetation and ground scatter, signature set pieces (sandstone arches and rock-cluster mesas, heliostat fields with receiver towers, lava falls, beach clubs, hillside pagodas), and sky life (striped balloons, airships, bird/drone flocks). New procedural facade materials: `stucco`, `timber`, `machiya`, `panel`, `leaf` (neutral mottled foliage) plus `facade3–5`. Circuit 01 is gated out at the top of `vrBuildLandmarks()` and keeps its legacy generator untouched.
- **Terrain pass (v8.0, circuits 02–12)** — 17 radial columns, smooth normals, neutral detail maps `v8_t_grass/sand/rock/ice/urban` + `v8_bump`, blended vertex colours, and a nearest-road conflict clamp that lowers terrain vertices (and `groundOffset()` for props) where a vertex lands near a different section of the circuit, removing hillsides that previously cut across tight corners.
- **Scenery budget** — 103–362 draw calls and 0.52–0.94 M triangles per circuit on 02–12 (v7 baseline 0.17–0.60 M; Circuit 01 0.43 M); scene build 2–6 s headless; no per-frame scenery updates or new lights/passes.
- **Dynamic time of day** — `vrTimeMode` is `auto` / `day` / `sunset` / `night`. `vrWeights()` returns a normalised 3-vector over the day/sunset/night palettes; `vrUpdateLighting(dt)` interpolates fog, ambient, sun, rim light, exposure and water uniforms from it
- **Three-phase sky shader** — three procedural sky textures are generated once and blended in a single fragment shader via a `weights` uniform, so time-of-day changes cost no texture rebuild
- **Tabbed garage UI** — RACE / GARAGE / SETTINGS panes, built by `vrInstallMenu()` which restructures the original menu DOM in place
- **Synthesised engine/audio via WebAudio (no audio files)**
- Full UI: loading screen, main menu, garage, race HUD (speed, gear, lap, position, nitro, damage, minimap), pause, results, settings
- Touch controls for mobile
- Save migration — if no World Tour save exists, imports credits and owned cars from the older `voltRushApexSave1` key

- **Skybound deep systems (v13.0, Circuit 13 only)** — completes the Batch 03 engineering layer that v12 left out. **Containment:** 12 sectors aligned to checkpoints, each with integrity / pressure / temperature / breaches; vessel-wall impacts deal scaled sector + hull damage, drop pressure, spike temperature, shock mag-lock stability, burst sparks + vapour and fire an alert banner. A sector below 50% triggers emergency isolation (+3.0 s added to race time, integrity reset to 85%, pressure 101.3 kPa, red strip flash); hull at 0 triggers an emergency patch (+2.5 s, hull 48%). Healthy sectors self-repair slowly and hull nanites repair after 3 s clear of impacts. **Life support:** cabin temperature loop (22°C base + boost/speed heat), pressure relaxation to 101.3 kPa. **Mag-lock:** 0–100 stability reserve driven by excess corner load over 2.8 g, lateral slide and boost heat; scales lateral grip by `0.78 + 0.22·stability`; recovers exponentially. **ERS:** braking above 6 m/s with NOS headroom recovers 4.2–11.6 NOS/s, shown as ERS units and a glowing nitro bar. **Predictive envelope:** 1 m backward-pass corner-speed profile (2.8 g lateral, 8.2 m/s² braking) giving 273.4 km/h on the 210 m ring and 165.4 km/h in the 76.87 m core; HUD shows TARGET km/h and ON TARGET / EASE OFF / BRAKE NOW. **Splits:** 12 cumulative checkpoint splits compared against persisted personal-best sectors (`voltSkySectorSplits1`), delta in checkpoint toast and LAST SPLIT row, sector record saved on finish. **HUD:** G-LOAD live + peak, MAG-LOCK bar, HULL bar, SECTOR line, THERMAL + ERS line, TARGET + brake bar, 84-sample speed/G/stability trace canvas, 12-cell sector strip, pulsing alert banner; mobile hides optional rows. **Results:** altitude/checkpoint line plus peak G, mag-lock/hull, isolations/penalty, ERS recovered, sector-record badge. **Orbital layer:** 3 tilted halo rings (R 152 / 196 / 236 m at y 672 / 716 / 642, 48 node pods), 8 solar wings on crown shoulders, 4 external service elevators with moving pods, 22-drone swarm, 300 crystal dust motes, 6 altitude holo-markers (20–70 km), emergency vessel glow lines, pulsing corridor ceiling strips and a cloud-sea storm flash sprite. **Debug:** `VRDebug.skybound().systems / splits / orbital`, `skyboundImpact(v,side)`, `skyboundEnvelope(s,v)`.

- **Xenothyr — The Eternal Machine World (v14.0, Circuit 14 only)** — Batch 04 built as a first-class circuit (`tools/apply-volt-rush-14.js` + `tools/snippets/xenothyr/{route,systems,world,hud}.js`). **Route:** 11,591 m point-to-point, 6 districts with contiguous `s` ranges (Arrival Expanse 0–1264, Endless Megacity 1264–3124, Dimensional Complex 3124–4751, Celestial Ocean 4751–6549, Machine Core 6549–9366, Galactic Observatory 9366–11591), 18 ordered checkpoint gates, 14 zones, min radius 122.0 m, grade −7.0%..+15.4%, bank ≤ 0.34 rad, frame orthonormality error 1.4e-7, 1 m spacing error 0.0029 m, self-separation ≥ 148.9 m. **Dimensional Fold:** s 3807–4227 (420 m) rolls the road frame a full 360.00° around the tangent (frame `uy` sweeps −1..+1) while magnetic hold (`lerp(1, .26, rollWeight)`) keeps the car planted. **Reactor helix:** s 7686–8766, exact circle R = 170 m centred (−280, 307.5, −5750), one full turn climbing 165 m (measured 164.9 m). **Phase gateways:** 5 gates (s → exit, skip): 2000→2200 (+200), 3450→3630 (+180), 4600→4810 (+210), 6850→7020 (+170), 9850→10080 (+230); each sits ≥ 120 m before the next checkpoint and exits ≥ 24 m before it, so a jump can never skip a checkpoint. **Axiom-01 speed model:** 522 km/h (145 m/s) standard ceiling, 644.4 km/h (179 m/s) quantum boost ceiling; `vrXnMaxSpeed / vrXnBoostCap / vrXnPassiveRecharge` (4.5/s) are Xenothyr-only. **Capacitor & abilities:** the 100-point capacitor (NOS bar, `player.nitro`) pays for boost and all four abilities; Q **Phase Shift** (22 energy, 3.2 s, 9 s cd) warps through the nearest gateway inside 150 m, otherwise grants a phase window (+8% grip); E **Energy Shield** (25, 5 s, 14 s cd) absorbs wall impacts entirely (`SHIELD ABSORPTION`, 5% speed scrub); G **Gravity Override** (18, 6 s, 11 s cd) only fires inside a gravity field (helix, fold, curvature > 0.0032 or bank > 0.16), adds +42% grip and locks the car to the ribbon in the fold; Z **Spatial Echo** (12, 3.5 s, 7 s cd) projects five real delayed transforms along the travelled path and pulls the camera back into a chronal view (+19.6 m back, +3.3 m up, faded by roll weight). **Hull:** 100%, wall impacts deal `clamp(4.5 + 1.15·impact, 5, 24)` %, nanites repair 0.45%/s after 4 s clear; hull at 0 triggers **matter reconstruction** (+3.0 s, hull 65%, respawn at last checkpoint + 8 m). Checkpoints give +14 energy and +4% hull. **Telemetry:** live/peak G, energy, hull, target speed with ON TARGET / EASE OFF / BRAKE NOW cue from a backward-pass 3.0 g / 0.84 safety / 10.5 m/s² braking envelope (235 km/h on the helix, 426.6 km/h at the start), 18 persisted cumulative checkpoint splits (`voltXenoSectorSplits1`), results lines (districts/checkpoints, phase jumps, peak G, hull, reconstructions + penalty, best split). **World:** deep-space procedural sky shader with six per-district palettes blended over the 240 m before each boundary; ringed gas giant, moons, crystal fields and mesas (Arrival), 120 spires + Colossal Ascendant Spire with rotating halo rings + 28 sky traffic hoppers (Megacity), real 4D tesseract projections (16 vertices / 32 edges, XW + YZ rotation), 51-ring fold tube, frame gates, holo slabs, phase gateway pylons with destination beacons (Dimensional), GLSL reflective alien ocean with bioluminescent currents, suspended glass highway shell with ribs, 16 levitation tethers, floating crystal islands (Ocean), plasma reactor sphere with additive halos, armillary containment rings, gears, fabricator platform, 136 helix struts, 4 molecular fabricator arms, 70 reactor drones (Core), orbital rings, axial spire, 6 observatory dishes, stellar collector avenue, halo beacons and the golden finish portal (Observatory). Track gear: boost pads, energy cells, barriers, sentinels. **HUD:** `#xenoHud` panel (district + checkpoint, live sector + last split, hull bar, capacitor bar, gravity load, target speed + cue bar, 4-button ability dock with key, state and cooldown), `#xnBanner` district banner, `#xnPrompt` phase-gate prompt, `#notice.xeno` scaled announcements, schematic anisotropic expedition minimap with district colour bands, checkpoint ticks, gateways, rival dots and heading arrow; `#skyHud`-style mobile compaction at ≤ 800 px and ≤ 510 px height. **Camera:** 4th ARCHITECTURAL / orbital tracking camera plus frame-relative up on all cameras so the chase view inherits the 360° roll; preview camera uses the frame up too. **Rivals:** a predictive envelope gate (`vrXnEnvelopeAt`, horizon min(1100 m, v²/14 + 140)) caps rival speed before braking so AI respects the helix and fold. **Debug:** `VRDebug.xenothyr()` (route, stat, systems, splits), `xenothyrValidate()`, `xenothyrSeat()`, `xenothyrActivate(name)`, `xenothyrImpact(v, side)`, `xenothyrHide(name, on)`, `xenothyrClearance()`, `xenothyrReconstruct()`, `xenothyrTick(n)`. **Sources of truth:** `tools/snippets/xenothyr/{route,systems,world,hud}.js`; analytic check `tools/check-xenothyr.cjs`; browser suites `tools/xenothyr-v14-regression.json` (21 steps) and `tools/xenothyr-v14-shots.json` (18 shots).

- **No slope speed limit (v14.1, all circuits)** — `tools/apply-volt-rush-14-1.js` (guard `VR_NO_SLOPE_LIMIT`). On the Sky High viaduct (Circuit 01), Skybound (13) and Xenothyr (14) the sky longitudinal physics no longer applies a tyre-load drive cap (`gripLimit`), slope drag, overspeed scrub gated on `!vrSkyAt`, or tangent gravity (`vrSkyGravity()` returns 0). Coast drag now applies on every surface. Rival AI loses the `skyG` grade drive penalty and both grade-based target reductions, so rivals accelerate at the flat rate on all grades. Lateral forces (banked-ring load `player.w += 9.81·sin(skyB)·dt`, Xenothyr helix lateral force) are untouched, as are circuits 02–12. Measured: tower climb from 78 m/s holds 82.0 m/s (295 km/h) instead of sagging to 45 m/s, climb from 30 m/s reaches 62.2 m/s in 2.4 s, descent holds 81.6 m/s, Xenothyr reactor climb 82.0 m/s. The Circuit 01 start grid is unobstructed in the countdown cinematic (sight ray 0 hits at 1280×720 and 1080×520).

**Persistence** — `localStorage` key `voltRushWorldTourSave1` (`version: 3`); stores `credits`, `owned`, `car`, `paint`, `records`, `completed`, `bestPos`, `unlocked`, `worldTourDone`, `autoNext`, `showPerf`. New saves start with the first three circuits unlocked (`unlocked = 2`); the migration also raises older saves to at least three. v14 extends `owned` to 16 entries (index 15, AETHRYN AXIOM-01, is owned from the start on new and migrated saves), raises `unlocked` to 13 and promotes any save that has `completed[12]` to `unlocked = 13`, so players who beat Skybound keep their progression into Xenothyr. Settings → `UNLOCK ALL TRACKS` unlocks all 14 for free exploration; `unlocked` migrates up to 13.

## Current problems

- **Knockdown still uses civilian-style target cars** because the mode is built around knocking them down; every other mode is traffic-free.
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
- **Tunnels may visually clip a distant flyover on long circuits.** (v9 added base-y clearance and bridge deck checks; visual sweep clean, but long-circuit flyover overlap is not formally asserted.)
- **Monolithic file.** Everything remains in one self-contained `index.html` per offline distribution constraint (modular split is next milestone).
- **Legacy low-poly leftovers on 02–12.** (v9 corridor purge removes any that touch the road, but off-road legacy props remain.) A few legacy landmark families remain alongside the v8 layer (base ice spires, karst towers, Eclipse orbital rings, roadside chevron signs). The cinematic trackside shot can still sit behind a legacy sign or bridge deck on a few circuits; this is pre-existing and not caused by the v8 scenery.
- **Circuit 01 city stays legacy.** Neon Metropolitan keeps its original 2.0 downtown city, terrain and lighting (no v8 facade/terrain pass); only the sky extension, its night cycle and altitude fog are new. Sky lap is long (~4-4.5 min autopilot; rings are grip-limited to ~23 m/s for the autopilot, ~35 m/s for a player).
- **Xenothyr rivals do not use the Phase gateways.** They drive the full 11.6 km road under the predictive envelope, so a player who lands all five jumps gains up to 990 m. Intentional for now (the four abilities are player-only), but Grand Prix balance on Circuit 14 leans on it.

## Performance targets

- 60 FPS on target desktop hardware (rolling-median adaptive governor targets <19.0 ms frame time, steps down DPR `1.40 → 1.20 → 1.00 → 0.85` / shadows with hysteresis, recovers below `14.2 ms`)
- 30+ FPS on supported mobile hardware
- Distance LOD & smooth enemy opacity fade (`-55 m` to `+380 m`)

## Current development milestone

**v14.1.0 implemented, verified and pushed (headless Chrome, zero console errors).** Maintenance release for two player-reported issues: (1) the published GitHub Pages site was still serving the pre-v11 `sky-high` snapshot (`f49cf75`), whose Circuit 01 grid countdown framed the car through a legacy concrete structure — pushing v11–v14 plus 14.1 publishes the rebuilt sky district and clear start grid; (2) the global slope speed limit was removed (`VR_NO_SLOPE_LIMIT`) on every circuit, uphill, downhill and boost: no tyre-load drive cap, no tangent gravity, no grade-based rival penalty. Verified by speed/climb probes (tower climb holds 82.0 m/s, boost 107.0 m/s, Xenothyr climb 82.0 m/s), `tools/check-xenothyr.cjs`, `tools/check-skybound.cjs` and the 21-step `tools/xenothyr-v14-regression.json` (boost clamp 179 m/s, standard 145 m/s, autopilot lap 136.7 s 18/18 checkpoints). Next milestone (v14.0.0): Circuit 14 **Xenothyr — The Eternal Machine World** ships as a first-class selectable circuit built from the Batch 04 brief: an 11.6 km point-to-point expedition on a full 3D frame-table route through six districts (Arrival Expanse, Endless Megacity, Dimensional Complex with real 4D tesseract projections and a 420 m 360° road-frame inversion, Celestial Ocean, Planetary Machine Core with an exact 170 m / 165 m helical ascent, Galactic Observatory), 18 checkpoints, 5 Phase gateways, the Aethryn AXIOM-01 (16th vehicle, 522 / 644.4 km/h, auto-equipped), four capacitor abilities (Q Phase Shift, E Energy Shield, G Gravity Override, Z Spatial Echo) plus quantum boost, hull + matter reconstruction, predictive corner envelope, persisted 18-split timing, bespoke HUD + schematic minimap + fourth orbital camera, and an envelope-aware rival AI. Analytic route check (`tools/check-xenothyr.cjs`) passes: 11,591 m, 402.01 m net climb, 6 districts, 18 checkpoints, 5 gateways, frames orthonormal to 1.4e-7, fold 360.00°, helix R 170 / climb 164.9 m, clearance 0 hits, seat scan worst 0.012 m. Browser suites pass with zero console errors: `tools/xenothyr-v14-regression.json` (21 steps: build/validate/HUD, HUD geometry + dock, helix envelope 234.8 km/h BRAKE NOW, gateway jump 1992.4 → 2203.3 with cooldown lockout, shield absorb → expiry → impact chain → matter reconstruction +3 s / hull 65 / respawn 7735.3, gravity no-field + fold lock drift −0.023 m, echo 5 projections + chronal camera 27.7 m, boost drive + 179 m/s clamp at 644 km/h, standard clamp 521 km/h, full autopilot lap 149.12 s with 18/18 checkpoints and saved splits, Grand Prix 9 envelope-limited rivals spread 164 m, Elimination 7 rivals + player, Infected carrier, Knockdown 18 traffic, Skybound and Neon Metropolitan regressions) and `tools/xenothyr-v14-shots.json` (18 screenshots `screenshots/xn14-*.png` across all six districts, abilities, cameras, results and Grand Prix, plus mobile 800×450 and 390×844 HUD captures). Render cost 129–577 draw calls / 0.45–0.65 M tris, comparable to existing circuits. Previous milestone (v13.0.0): Circuit 13 Skybound Circuit now carries the full Batch 03 deep-systems layer on top of v12: 12-sector containment grid with wall-breach damage and +3 s emergency isolation, hull patch + nanite repair, cabin thermal loop, ERS regenerative braking, mag-lock stability wired into lateral grip, live/peak G telemetry, predictive 2.8 g corner-speed envelope (273.4 km/h ring / 165.4 km/h core), persisted sector split deltas, results telemetry, and an orbital layer of 3 halo rings, 8 solar wings, 4 service elevators, 22 drones, 300 dust motes, 6 altitude markers, emergency glow lines, corridor pulse strips and storm flash. Browser suites (`skybound-v13-regression.json`, `skybound-v13-shots.json`, plus the v12 `skybound-regression.json` suite) pass with zero console errors: autopilot full lap 149.58 s with 12/12 checkpoints and 12 saved splits, 9-rival GP finishes, wall impact → breach → isolation (+3.0 s), ERS recovery 10.1 NOS in 0.75 s, split deltas on a second identical lap all 0.00, corridor sweep 1,260 hits all overhead, seat scan worst gap −0.021 m, render 141–204 calls / 0.66–0.68 M tris, mobile 800×450 HUD/alert layout clean. Previous milestone (v12.0.0): Circuit 13 Skybound Circuit added: 7,724 m megatower ascent (6 rotations, 2 tower-core transits, 12 checkpoints, 12.0 → 72.4 km), glass containment vessel, maglev trains, orbital crown and sky shader, coil minimap, architectural camera. Analytic route check passes; browser suites (`skybound-tour.json`, `skybound-regression.json`) confirm zero corridor obstructions, seat scan worst gap −0.021 m, autopilot lap and 9-rival Grand Prix finish, rollback/throttle/banked-lane/over-speed scrub, modes 3–5, and circuits 01/12 unchanged. Previous milestone (v11.0.0): Circuit 01's Sky High Protocol is rebuilt as a 6.1 km zigzag sky district over the bay: 12 supertall helix towers (7 full 360-degree banked rings + 5 tower hairpins), 5 gate megastructures, megacolumn bents, cable-stayed pylons, front-row towers, cloud sea and a 305.7 m cloud summit, with real slope/bank physics and the night neon look. Analytic checks pass (`tools/check-sky.cjs`); browser regression (`tools/sky-steps.json`, `sky-regression.json`, `sky-contact.json`) confirms zero corridor obstructions, vehicle seat gap -0.042..+0.062 m, autopilot lap and 9-rival Grand Prix finishes, rollback, throttle, downhill gravity, ring lane-holding and over-speed scrub. All v9/v10 fixes remain on circuits 02-12. Next milestone remains the bodywork detail pass and modular split.

## Next milestones

1. **True two-spline branches** — replace the widened-corridor split with an independent shortcut centreline (Tenerife-cave / Dubai-barrel-ramp model)
2. **Traffic awareness** — lane-change avoidance, convoy spacing, and traffic in racing modes at rookie difficulty
3. **Bodywork detail pass** — give inlets and grille real depth, fix rear arch alignment, rebuild the rear wing
4. **Modularise** — split `index.html` into the `src/` tree, keep `tools/export-single-html.js` producing a single-file build
5. **Environment polish** — LOD/culling for the v8 instanced pools, facade parallax/AO maps, and a legacy-prop cleanup pass (signs/bridges blocking the trackside camera)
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

# rebuild index.html from the v13 baseline (idempotent; refuses to run twice)
git checkout -- index.html && node tools/apply-volt-rush-14.js

# Circuit 14 analytic route check (no browser)
node tools/check-xenothyr.cjs

# Circuit 14 browser regression + screenshots (headless Chrome, zero console errors expected)
node tools/vr-shot.mjs "file:///C:/Users/Mark%20Pranto%20Sarkar/GPT-6.3%20Astra/volt-rush/index.html" "" 1280 720 --steps=tools/xenothyr-v14-regression.json
node tools/vr-shot.mjs "file:///C:/Users/Mark%20Pranto%20Sarkar/GPT-6.3%20Astra/volt-rush/index.html" "" 1280 720 --steps=tools/xenothyr-v14-shots.json
```
