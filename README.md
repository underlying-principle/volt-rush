# VOLT RUSH — World Tour 14.4

A browser-based 3D arcade racing game. Single HTML file, no build step, no CDN, no network calls — Three.js r160 is embedded directly in the document, so the game runs fully offline once loaded.

## Play

**Live:** https://underlying-principle.github.io/volt-rush/

Or open `index.html` in any modern desktop or mobile browser.

## Drivers & victory ceremony

Eight playable drivers: Maya Chen, Dante Brooks, Elena Rossi, Luca Silva, Amara Okafor, Priya Rao, Tane Rangi and Erik Strand.
After a finished race the best-placed of the eight gets a full-screen animated ceremony with their car (`public/victory.js`), followed by the 3D podium.
Asset pipeline for new drivers, from the repository root: `tools/compose_portraits.py`, `tools/build_victory.py`, `tools/build_new_assets.py`, `tools/build_drivers.py`, `tools/build_new_rigs.py`.

## Contents

| | |
|---|---|
| Circuits | 14 — Neon Metropolitan, Azure Coast, Crimson Canyon, Alpine Pass, Midnight District, World Tour, Sakura Heights, Solar Mirage, Arctic Pulse, Emerald Monsoon, Obsidian Rift, Eclipse Protocol, Skybound Circuit, Xenothyr |
| Vehicles | 16 — three sculpted coupes plus thirteen kit archetypes: hatch, pickup, off-roader, muscle, formula, hypercar, tuner, rally, buggy, GT3, roadster, prototype, and the Aethryn AXIOM-01 expedition craft (522 km/h, 644.4 km/h quantum boost) |
| Race modes | Grand Prix (1 lap, 10-car grid), Sprint (1 lap), Time Trial (solo, ghost replay), Elimination (1 lap), Infected (1 lap), Knockdown (2 min traffic targets) |
| Time of day | Auto dynamic cycle, or lock to Day / Sunset / Night |
| Customisation | 8 body paints, unlockable cars purchased with race earnings |
| Track features | Slalom lane gates, raised 3D split medians, concrete tunnels with drivable/bouncing roofs, long stretched clothoid apex loops with side trusses + interior camera, 360° elevated helix corkscrews, 225° wall rides, 2 mega launch ramps (≈19 m apex), 3–4 cable-stayed sky bridges with open decks, cloud seas and horizon spires per circuit, plus an Earth Core lava cavern with a real descending/ascending road after every tunnel |
| Rendering | Three.js r160 / WebGL, blended three-phase sky shader, adaptive DPR, quality tiers, 4 camera views (chase, close chase, hood/bumper, architectural), cinematic track tour, 3-shot grid countdown |
| Environment | Circuits 02–12: dense instanced biome towns, signature landmarks, forests and sky life, blended PBR terrain; Circuit 01 keeps its original legacy city. Every circuit runs a 3D corridor + Earth Core purge so buildings, trees, rocks and concrete never sit on or block the road, and hides the ambient sea/desert plane inside the cavern |
| Sky High Protocol (v11, circuit 01) | 6.1 km zigzag sky district over the bay: 12% launch sweep, 4-leg ascent with 360-degree banked helix rings wrapped around supertall towers, 306 m cloud summit with cloud sea, 15% descent ladder, city return; megacolumn bents, cable-stayed pylons, front-row towers, gate portals the road drives through, slope gravity and banked-ring physics |
| Skybound Circuit (v13, circuit 13) | 8.64 km point-to-point ascent around a 604 m megatower (12.0 → 72.4 km, compressed 1:100): 6 ascending rotations on a 210 m helix ring, 2 tower-core penetrations (150°→120°→150° S-bend at 76.87 m radius through the shaft at 24.0 km and 54.2 km), ±11.9° banked deck tuned to the 2.8 G corner target, dual-shell glass pressure vessel with 627 ribs / 157 heavy frames / glow seals, ribbed transit corridors with portal flanges, open transit galleries, 4 suspended maglev guideways with 36 moving cars, 56 cantilever arms, orbital crown + comms mast, 12 checkpoint gates, orbital sky shader (Earth limb, fbm continents, atmosphere, stars, sun) and a 4th ARCHITECTURAL camera |
| Skybound deep systems (v13) | 12-sector pressure containment grid (integrity / pressure / temperature per sector), wall breaches with sparks + vapour, emergency sector isolation (+3 s), nanite hull repair, cabin thermal loop, ERS regenerative braking into NOS, mag-lock stability reserve wired into lateral grip, live + peak G telemetry, predictive 2.8 g corner-speed envelope with BRAKE NOW / EASE OFF / ON TARGET cue, persisted 12-sector split deltas, telemetry trace canvas, 12-cell sector strip, alert banner, 3 orbital halo rings, 8 solar wings, 4 service elevators with moving pods, 22-drone swarm, 300 crystal dust motes, 6 altitude holo-markers, emergency vessel glow lines, pulsing core-corridor ceiling strips and a cloud-sea storm flash |
| Sky & Core engine (v10) | Cable-stayed sky pylons with fan cables, crossbeams, cyan light strips and beacons; drifting cloud sea ribbons and cloud puffs under high spans; instanced horizon peaks with snow caps; volcanic cavern shell, reinforced portal rings, industrial support rings, steel arch bridges, rock formations, animated GLSL lava river, rising magma embers, flickering point lights and automatic fog/light transitions |
| Xenothyr (v14, circuit 14) | 11.59 km point-to-point expedition across six districts of the Aethryn Eternal Machine World on a true 3D frame-table route: Arrival Expanse (crystal plains under a ringed gas giant), Endless Megacity (120 spires, rotating-halo Ascendant Spire, sky traffic), Dimensional Complex (real 4D tesseract projections and the Dimensional Fold — a 420 m, 360° road-frame inversion), Celestial Ocean (suspended glass highway over a reflective alien sea), Planetary Machine Core (exact 170 m radius helical ascent climbing 165 m around a plasma reactor), Galactic Observatory (orbital rings, six dishes, golden finish portal); 18 checkpoint gates, 5 Phase gateways, 51-ring fold tube, 70 reactor drones, 4 fabricator arms |
| Xenothyr systems (v14) | Capacitor energy shared by Quantum Boost (522 km/h standard, 644.4 km/h boost) and four abilities: Q Phase Shift (gateway warp / phase window), E Energy Shield (absorbs wall impacts), G Gravity Override (traction lock in gravity fields and the fold), Z Spatial Echo (five real delayed projections + chronal camera). Hull integrity with nanite repair and +3 s matter reconstruction, predictive 3.0 g corner-speed envelope with BRAKE NOW / EASE OFF / ON TARGET, persisted 18-split sector timing (`voltXenoSectorSplits1`), bespoke HUD + ability dock + schematic expedition minimap + district banner, envelope-limited rival AI |
| Persistence | `localStorage` — credits, owned cars, selected paint, best laps, time-of-day preference, plus Skybound best sector splits (`voltSkySectorSplits1`) and Xenothyr best sector splits (`voltXenoSectorSplits1`) |
| Slope physics (v14.1) | No slope speed limit anywhere: Sky High, Skybound and Xenothyr physics no longer cap drive by tyre load, add slope drag or pull the car back with gravity along the ribbon tangent (`VR_NO_SLOPE_LIMIT`); rivals accelerate at the flat rate on every grade. Lateral banked-ring and helix forces are unchanged |
| Driver control & open edges (v14.2) | No grip limit and no corner-speed scrub on any circuit; no automatic steering at elevation (no self-aligning assist, banked-ring push, magnetic or rolled-ribbon centring) — the car goes straight unless you steer it. Bridges and sky routes are open-edged: leave the lane and the car free-falls (26 m/s²), then recovers onto the track (Xenothyr reconstructs, +3 s). City circuits keep their concrete barriers. CONTROLS tab + RACE control strip + 12 s in-race control hint for new players |
| Jumps, inversions & Earth Core (v14.4) | Full 360° angled-elevation inversions on all 14 circuits (180° + 180° non-linear roll over a raised crest, chase camera follows the rolled road normal, `FULL 360 INVERSION +480 CR`). Mega launch ramps on all 14 circuits, each placed at the start of a straight with a solved vertical launch speed (`vyMax`) so the car always lands on the straight before the next corner — autopilot landings x −0.2…+1.3 m, yaw ≤ 0.03 rad, also at aligned top speed. Skybound rotation 4 is a 460 m-straight oval (route 8,644 m) carrying two ramps; Xenothyr ramps at s 1102–1146 and 5624–5668. Circuit 01 Earth Core: at s = 1000 the road itself dives into the ground for 4,000 m (3,536 m / 2.20 miles roofed, 84 m deep through a lava cavern) and returns to the old loop at s = 5000 for the sky viaduct. Falling off any elevated span is GAME OVER (no respawn, no reward). True four-wheel contact solver (no sinking in menu or gameplay, gaps 0.012–0.04 m), speed-sensitive steering rack (`vrMaxYaw` 1.52 → 0.66 rad/s, no auto-steer), day/sunset/night/auto on every circuit including Skybound and Xenothyr, 3–5 bridge decks up to 920 m per circuit |
| Driving | Manual steering only (smooth loose progressive rack, no auto-steer, no grip-limit scrub), exact surface-pitch/roll tracking, free 360° rotation, reverse gear, backwards driving on straights and curves, 19 m mega jumps, barrel rolls, Asphalt-style pushing, takedowns and rival retaliation |

## The 14 circuits

Difficulty climbs with the circuit, not just the AI setting: later tracks have less grip, faster opponents, and higher payouts.

| # | Circuit | Length | Character |
|---:|---|---:|---|
| 01 | Neon Metropolitan | 9983 m | Night neon city + Sky High Protocol: 12 supertall helix towers (7 full 360° banked rings + 5 tower hairpins), 5 gate megastructures, 306 m cloud summit |
| 02 | Azure Coast | 4400 m | Daylight coastal, water |
| 03 | Crimson Canyon | 4650 m | Desert rock, canyon walls |
| 04 | Alpine Pass | 4800 m | Mountain, snow, elevation |
| 05 | Midnight District | 11227 m | Rain and neon + Blackout Protocol: storm-drain metro (-72 m), stacked expressway junction, rooftop double helix (+195 m), night market, 3 drivable shortcuts |
| 06 | World Tour | 15559 m | Four-biome grand loop + Golden Meridian: drydock and metro under the bay (-66 m), stacked highways, tower helix, suspension skyway and airship terminal (+190 m), 3 shortcuts |
| 07 | Sakura Heights | 12483 m | Blossom avenues + Tenku Protocol: thousand-torii descent, koi river gorge, lantern caverns (-40 m), World Tree double spiral, dragon-spine switchbacks, sky shrine isles (+178 m), stacked expressways, 3 shortcuts |
| 08 | Solar Mirage | 5520 m | Solar fields, golden dunes |
| 09 | Arctic Pulse | 5880 m | Ice spires, glacier arches |
| 10 | Emerald Monsoon | 14651 m | Rainforest, tropical rain + Cenote & Canopy Protocol: three-highway temple trident, open cenote spiral (-82 m), underworld river cave, root climb, storm switchbacks, World Tree spiral (+244 m), twin-deck cloud skyway, Cenote Leap shortcut, barrel ramps, nitro bottles, falling trees and flash floods. Source: `tools/snippets/monsoon-canopy/`, applied with `node tools/apply-monsoon-canopy.mjs` |
| 11 | Obsidian Rift | 17339 m | Volcanic canyon + Vulcan Pyre Protocol: three-highway magma trident, vent spiral, geode and foundry earth core, stratovolcano switchbacks, Pyre Spire, ash-cloud skyway, layered highways. Source: `tools/snippets/obsidian-forge/`, applied with `node tools/apply-obsidian-forge.mjs` |
| 12 | Eclipse Protocol | 7320 m | Neon megastructures, final challenge |
| 13 | Skybound Circuit | 7724 m | 72.4 km megatower: 6 ascending rotations, 2 core transits, 12 checkpoints, orbital crown, containment / ERS / mag-lock deep systems |
| 14 | Xenothyr | 11591 m | Eternal Machine World: 6 districts, 360° Dimensional Fold, 170 m reactor helix, 5 Phase gateways, 4 abilities + AXIOM-01 |

## Controls

| Action | Keyboard |
|---|---|
| Steer / throttle / brake / reverse | `W` `A` `S` `D` or arrow keys (`S` brakes, then reverses at low speed) |
| Hold a curve | Grip assist keeps the car planted automatically; small taps change lane |
| Rotate / U-turn / drive backwards | Hold steer — the car rotates freely, even pivoting at low speed; then drive along its nose |
| Nitro / Quantum Boost | `Space` (on Xenothyr this is the 644.4 km/h quantum boost, paid from the capacitor) |
| Drift / air barrel roll | `Shift` |
| Xenothyr abilities (circuit 14) | `Q` Phase Shift · `E` Energy Shield · `G` Gravity Override · `Z` Spatial Echo |
| Camera view | `C` |
| Pause | `P` or `Esc` |
| Restart race | `R` |
| Mute | `M` |
| Fullscreen | `F` |
| Start race / confirm | `Enter` |

Touch controls appear automatically on mobile.

## Repository layout

```text
volt-rush/
├── index.html                    # the entire game (HTML + CSS + JS + embedded Three.js)
├── PROJECT_CONTEXT.md            # durable project context — read this first
├── CHANGELOG.md
├── README.md
├── tools/
│   ├── apply-volt-rush-7.js      # the 6.0 → 7.0 patch, reproducible
│   ├── apply-volt-rush-8.js      # the 7.0 → 8.0 environment overhaul patch
│   ├── apply-volt-rush-12.js     # the 11.0 → 12.0 Skybound Circuit (circuit 13) patch
│   ├── apply-volt-rush-13.js     # the 12.0 → 13.0 Skybound deep-systems patch
│   ├── apply-volt-rush-14.js     # the 13.0 → 14.0 Xenothyr (circuit 14) patch
│   ├── apply-volt-rush-14-1.js   # the 14.0 → 14.1 no-slope-speed-limit patch (VR_NO_SLOPE_LIMIT)
│   ├── apply-volt-rush-14-2.js   # the 14.1 → 14.2 manual steering, open-edge bridges, no grip limit, controls UI patch (VR_MANUAL_STEER)
│   ├── snippets/skybound/        # route + world + systems + orbital sources spliced by the 12.0 / 13.0 patches
│   ├── snippets/xenothyr/        # route + systems + world + hud sources spliced by the 14.0 patch
│   ├── check-xenothyr.cjs        # analytic route check for Circuit 14 (no browser)
│   ├── xenothyr-v14-regression.json  # browser regression suite for Circuit 14 v14 (21 steps)
│   ├── xenothyr-v14-shots.json       # browser screenshot suite for Circuit 14 v14 (18 shots)
│   ├── skybound-v13-regression.json  # browser regression suite for Circuit 13 v13
│   ├── skybound-v13-shots.json       # browser screenshot suite for Circuit 13 v13
│   ├── snippets/v8/              # embedded scenery sources used by the 8.0 patch
│   └── vr-shot.mjs               # headless CDP test harness
└── .nojekyll                     # serve index.html as-is on GitHub Pages
```

`index.html` is the build artefact and the source of truth. The modular `src/` architecture described in `PROJECT_CONTEXT.md` is the intended direction, not the current state.

## Development

There is nothing to install and nothing to compile. Edit `index.html`, refresh the browser.

The 2.0 upgrade was produced by `tools/apply-world-tour-2.js`, which patches a 1.0 file by verified string anchors and aborts if any anchor is missing or ambiguous. It refuses to run twice.

For an AI-assisted workflow: read `PROJECT_CONTEXT.md` first, then `index.html`. Changes are proposed as patches against `main` and applied locally before pushing.

## Licence

Three.js is MIT licensed (© 2010–2023 Three.js Authors), embedded in `index.html`. Game code and assets: all rights reserved unless stated otherwise.
