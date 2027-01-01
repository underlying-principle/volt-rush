# Changelog

All notable changes to VOLT RUSH are recorded here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions follow [SemVer](https://semver.org/).

## Circuit 11 — Vulcan Pyre Protocol

Obsidian Rift grows from 6.7 km to 17.3 km. The original lap is kept; the road peels off the west caldera
straight (s 4860) and rejoins at s 5240 of the original survey.

- Districts: Obsidian Shards zig-zags, Magma Trident (three highways), The Throat (360 degree vent spiral),
  Geode Cathedral, Vulcan Foundry (twin road), Basalt Chimney, Cinder Switchbacks, Pyre Spire, Ash Crown
  (twin deck), Pyroclast Descent.
- Road architecture: forks, Throat Leap shortcut, ramps, corkscrew, loop, barrel wedges, layered highway network
  with traffic, companion and zig-zag overpasses.
- Mechanics (whole circuit 11): nitro bottles, flat spins, shockwave nitro, near misses, air takedowns, perfect
  runs, ore haulers, fuel drums, rockfalls, lava geysers, volcanic bombs.
- Art: `public/maps/or-*.jpg` (sources in `public/maps/credits.txt`).
- Source: `tools/snippets/obsidian-forge/`, applied with `node tools/apply-obsidian-forge.mjs`.

## Circuit 09 — Arctic Overdrive

- Arctic Pulse grows from 5.88 km to 15.65 km; the original lap is kept, and the new road leaves the home straight and rejoins it.
- Districts: Aurora Interchange, Crystal Fork, Beneath the Shelf (-114 m), Icebreaker Graveyard, Polar Spaceport, Aurora Twin Skyway (+236 m), Calving Descent.
- Two drivable forks, curved barrel-roll ramps, drift flat spin, shockwave nitro, falling ice, rocket launch, traffic on surrounding highways.
- Source: tools/snippets/arctic-overdrive*.js, injected with `node tools/apply-arctic-overdrive.mjs`. Textures: public/maps/ap-*.jpg.
- Records for circuit 09 use a new "-v2" key because the lap length changed.

## Helios Protocol — Circuit 08 expansion

- Solar Mirage grows from 5.52 km to 13.31 km. The original lap keeps its layout; the road forks west off the home straight and rejoins it.
- Underground (-112 m): Heliostat Cut, Pharaoh Sun Vault, Molten Salt Core, Aquifer Oasis, Scarab Geode climb.
- Sky (+261 m): Solar Updraft Tower spiral, Sun Gate Stratoway, Mirage Skybridge, Helios Beacon spiral, Dunefall Dive, Solar City Express.
- Decorative highways with traffic (stacked, crossing and over the original lap), zigzags, two split routes, 3 ride-through shortcuts.
- Barrel wedges, flat spins, perfect landing, shockwave nitro, yellow nitro, near-miss haulers, air takedowns, breakable amphorae, swinging sun discs.
- Ten generated textures in `public/maps/sm-*.jpg`. Circuit 08 records use a new key (`-v2`).
- Source: `art/solar-mirage-expansion.js` and `art/solar-route.js`, applied with `node tools/apply-solar-expansion.mjs`.

## Tenku Protocol — Circuit 07 expansion

- Sakura Heights grows from 5.16 km to 12.48 km. The original lap is unchanged; the road leaves the home straight and rejoins it.
- New districts: Senbon torii descent, Koi River gorge, Yomi lantern caverns, Goshinboku spiral, Ryu dragon spine, Tenku shrine isles, Pagoda interchange.
- 3 drivable shortcuts, 24 scenery highways with moving traffic, ramps, curved barrel-roll wedges, corkscrew, wall-ride hairpins.
- Circuit 07 now has shockwave nitro, flat spins, air takedowns, breakable sake stacks, yellow nitro, swinging bells, daruma hazards and truck traffic.
- Source: `art/sakura-tenku.js`, applied with `node tools/apply-sakura-tenku.cjs`. Textures: `public/maps/sk-*.jpg`.
- Circuit 07 records use a new key because the lap length changed.

## Circuit 06 — Golden Meridian

- The original 6.5 km World Tour lap keeps its layout and scenery; a district over the western bay forks from the home straight (lap 15.56 km).
- Below sea level: Tidebreak Drydock (cofferdams, hulls, gantries, swinging cargo), Anchorage Vaults, World Line Metro (Paris / Tokyo / London / Rio) down to -66 m.
- Above: Five Continents zigzag interchange, Meridian Tower double helix, Golden Skyway suspension bridge, Stratoport (airships, rocket launch, low airliner), Sunset Switchbacks, Bascule Leap, up to about +190 m.
- Stacked and companion highways with traffic. Shortcuts: Crane Lift Cut, Cable Runner, Zeppelin Bay Hop.
- Now on Circuit 06: half-road barrel ramps, Shockwave nitro, drift flat spins, perfect landing, air takedowns, near-miss haulers.
- Eight generated textures in `public/maps/wt-*.jpg`. Circuit 06 records use a new key (`-v2`).
- Source: `tools/snippets/worldtour-expansion.js`, applied with `node tools/apply-worldtour-expansion.mjs`.

## Circuit 05 — Blackout Protocol

- The original 4.2 km Midnight District lap is kept; a 7.1 km district branches off the home straight (lap 11.23 km, one lap).
- The Sump (-72 m storm drains, ghost metro, turbine hall), Spaghetti Junction (zigzag weave, self-crossing cloverleaf, decorative stacked highways with traffic), Stormcrown (rooftops, Needle double helix, lightning, helicopter), cable corkscrew, zigzag Neon Dive, night market.
- Drivable shortcuts: Maintenance Pipe, Mag-Lift Clover Cut, Billboard Smash Leap.
- Now on Circuit 05: half-road barrel ramps, Shockwave nitro (3 taps), drift flat spins, perfect landing, air takedowns, near-miss haulers.
- Source: `tools/snippets/midnight-expansion.js`, applied with `node tools/apply-midnight-expansion.mjs`.

## Circuit 04 — Alpine Ascension

- The original Alpine lap is kept; a 7.6 km expansion forks from the home straight (lap 4.8 km -> 12.24 km).
- Below the valley: crevasse dive, Glacier Heart ice vaults, frozen Mirror Lake, crystal geode (-136 m).
- Above it: four stacked zigzag switchbacks, observatory, ski-jump tower, Matterhorn spiral (+224 m), twin-peak skybridge, avalanche alley, bobsleigh run, loop.
- Companion and valley highways with traffic, a mountain train and cable cars.
- Barrel ramps, flat spin, perfect landing, shockwave nitro, base-jump shortcut (Circuit 04 only).
- Source: `tools/snippets/alpine-expansion.js`, applied with `node tools/apply-alpine-expansion.mjs`.

## Circuit 02 — Azure Tidal Hyperway

- Abyssal Glassway (glass tube dive to -50 m, reef, sea life, deep expressways), Halo Stratoway (+112 m), four drivable zigzags, skyline highways with traffic, tide spires, tide planet, holo billboards, one ramp and one corkscrew. Source: `tools/snippets/azure-tidal.js`.
- Race start: shaders compile and GPU uploads finish before 3-2-1; shadows are no longer toggled mid-race.
- Countdown: soft synthesised tones replace the loud samples.
- Handling (road circuits): speed-dependent nose angle limit, release settles the car, chase camera follows part of the yaw.

## 15.0 — Race build

- Results screen: the 3D podium is gone; real driver portraits are shown after the victory ceremony.
- Circuits 03–12 have new, individually designed layouts (`tools/design_circuits.cjs`) with a few signature stunts each.
- Race-track surface: racing line, corner kerbs and exit turf, grid slots, braking bars.
- 360° sections mag-lock the car to the deck so a rotation can always be completed.
- Garage: every car is built on a detailed mesh (GT or CarConcept, CC BY 4.0) with its own aero package.
- Every car on track has a driver.

## Eight-driver roster & animated victory ceremony

- Added Amara Okafor, Priya Rao, Tane Rangi and Erik Strand: roster portraits, cards, cockpit head/suit/gloves, 3D podium rigs, rival names and numbers.
- New winner ceremony: GPU animation of each driver's own portrait (breathing, bounce, sway, head turn, blink, wink, smile) with their car; optional video clips.
- Roster grid and flags updated for eight drivers; service-worker cache bumped to v2.

## Crash realism, game-character drivers, instant loads

- Fall physics: corrected 3x aero drag, edge-departure rotation from gravity torque, gyroscopic tumbling, road-frame momentum, real-time impacts (no slow motion), no mid-air steering.
- Fixed sliding wrecks being pinched to a stop by layered road surfaces, and the last impact replaying while airborne.
- Car-to-car contact is now a momentum-conserving rigid-body impulse.
- New 3D game-character art for Maya, Dante, Elena and Luca.
- Menu paints before the Playgama SDK handshake; SDK script deferred; service worker caches repeat visits.

## [Unreleased] — 2026-12-21

### Changed — audio overhaul (Playgama-compliant)

- **Removed the old engine, music and gameplay SFX set.** `engine.mp3`, `revs.mp3`, `menu.mp3`, `race.mp3`, `neon.mp3`, `paddock.mp3` and the old one-shots are deleted. UI click samples (`press`, `choose`, `return`, `panel`, `dial`, `tick` — Kenney Interface Sounds, CC0) are kept, and every primary/secondary UI button now plays a click instead of the V8 launch cue.
- **Real recorded five-layer RPM engine.** `engine-idle/low/high.mp3` (GiocoSound CC0 real car loops), `engine-metal.mp3` (Mini Cooper S contact-mic recording by TheLittleCrow, metallic layer) and `engine-track.mp3` (onboard race car by nnus_) are looped and crossfaded by RPM, throttle and gear in `src/audio.ts`. Playback rates rise and fall with RPM, layers crossfade on gear changes, skid/wind follow drift, speed, boost and rain, and the real S63 AMG V8 rev (`start.mp3`, marcelweiss CC0) fires on GO.
- **New real CC0 gameplay SFX:** crash (`crash.mp3`, HoBoTrails), turbo spool + blow-off (`boost.mp3`, EwanPenman11), gear/transmission clunk (`shift.mp3`, `prize.mp3`, greatsoundstube), tyre squeal loop (`skid.mp3`, audible-edge), in-car wind loop (`wind.mp3`, ra_gun), race countdown pulse (`lights.mp3`, aditwayer), industrial air horn (`warning.mp3`, mcpable) and horn + crowd finish (`finish.mp3`, mcpable + Krizin).
- **New music:** `music-menu.mp3` — Cybersecutor (industrial metal, ShggothSlave, CC0, 108 s seamless loop); `music-race.mp3` — Hyper Ultra-Racing (cinematic drum & bass, cynicmusic, CC0, 77 s seamless loop). The old soundtrack selector is removed; Music/Engine/Effects volume sliders remain.
- **Playgama compliance for audio:** bridge script moved to the first script in `<head>` and loaded normally; `initAudio()` awaits `bridge.initialize()` before React mounts; `game_ready` is sent after the first interactive frame. Audio starts muted when `platform.isAudioEnabled` is false, follows `audio_state_changed` / `pause_state_changed` / ad events, suspends on `visibilitychange`, and stores mute + channel levels through `bridge.storage` (`vrMute`, `vrLevelMusic`, `vrLevelEngine`, `vrLevelEffects`) — `src/audio.ts` has no `localStorage` access. No external audio requests; total `public/audio` size is 3.7 MB.

### Verified

- `npm run build` succeeds; `node --test tests/*.test.mjs` 11/11 pass.
- Headless Chrome (mocked Playgama platform): starts silent with `isAudioEnabled=false`, unmute event restores menu loop, storage levels restored (65/75/70), UI click increments only the click family, simulated RPM sweep crossfades idle → low → high + metal + track layers and raises playback rates, boost/drift fire turbo/skid/wind, platform pause and interstitial open suspend audio (`ctx=suspended`, master 0) and resume cleanly, mute persists `vrMute=off` via bridge storage, all 23 MP3 files decode in-browser.
- Real menu → race flow reaches countdown with `race=true`, race music + engine layers running; zero console errors.

## [14.4.0] — 2026-12-18

**WORLD TOUR 14.4 — LANDABLE MEGA JUMPS, 360° INVERSIONS ON EVERY CIRCUIT, THE UNDERGROUND EARTH CORE, TRUE WHEEL CONTACT, CLEAN PORTALS AND STEERING THAT ALWAYS ANSWERS THE KEY.** Player-reported fixes: steering felt reversed at speed, the car sank into the road, falls off a bridge respawned instead of ending the run, day / sunset / night / auto were not applied on every circuit, elevated spans were short and one-sided, there were no full 360° inversions or long jumps on every circuit, and Circuit 01 needed a real Earth Core detour that dives into the ground for 2+ miles.

### Added

- **Full 360° angled-elevation inversion on all 14 circuits.** Each circuit carries a 170–260 m raised-crest `inversion` zone where the road rolls 180° (cubic ease), floats inverted past the half-way point, then rolls the second 180° at a non-linear rate back to upright — 360° total, measured frame up.y −1.000 … +1.000. The chase camera follows the rolled road normal (Skybound) and the ribbon U vector (circuits 01–12), the car holds the ribbon with a gentle line hold, and `FULL 360 INVERSION +480 CR` is awarded on exit. Skybound: s 500–720. Xenothyr: s 900–1100 with a 7 m raised crest. Circuits 01–12: planned on the longest free straights (170–260 m).
- **Mega launch ramps with guaranteed landing strips on all 14 circuits.** A ramp is only placed at the start of a straight that stays straight for the whole flight; its vertical launch speed (`vyMax`) is solved from the room left for the fastest possible car (170 m/s = 145 m/s top car + 25 m/s boost pad, 179 m/s on Xenothyr) so the flight always lands on the straight before the next corner. The ramp zone also owns its landing strip (`z.land`): loops, corkscrews, inversions, splits, tunnels, bridges and gear are kept out of it. Flight is true world-space ballistics (26 m/s² gravity, launch from the lip height); measured landings are x −0.2 … +1.3 m, yaw ≤ 0.03 rad, at autopilot speed and at aligned top speed.
- **Skybound Circuit oval rotation + two 460 m launch straights.** Rotation 4 (index 3) is rebuilt as an oval — 180° arc, 460 m straight, 180° arc, 460 m straight — closing exactly on the original helix axis. Route length 7,724 → 8,644 m (mean grade 6.99%, passage altitudes 22.9 / 56.4 km, zones follow real rotation spans). The two ramps sit 24 m into the straights with `vyMax` 25.9 m/s. Support arms, saddle posts, boost pads, HUD rotation counter and zone labels follow the real deck radius.
- **Xenothyr launch ramps re-sited onto clean launch windows.** Ramp A at s 1102–1146 (lip 1146, vyMax 9.1 m/s — clean drift ≤ 1.1 m out to 200 m) and ramp B at s 5624–5668 (lip 5668, vyMax 21.5 m/s — clean drift ≤ 1.6 m out to 340 m), both clear of the fold, the helix and every phase gateway.
- **Circuit 01 Earth Core underground detour.** At s = 1000 the road leaves the downtown loop and drives itself into the ground: an analytic 4,000 m detour (three R=300 right arcs + solved straights + final arc, C1-continuous in x/z/heading/grade) dives 84 m below the surface and returns exactly to the old loop at s = 5000 where the sky viaduct departs. 3,536 m (2.20 miles) of the bore is roofed underground through a lava-lit cavern (13.5 m throat swelling to a 46 m chamber, ribbed rings every 24 m, arch bridges, volcanic rocks, magma lights, animated lava river). The old 4 km downtown loop stays as the city environment table.

### Fixed

- **Falling off a bridge is GAME OVER.** Leaving an elevated span (bridge deck or sky route) past the lane edge drops the car under gravity with no respawn and no reconstruction: at 12 m below the deck or 7 s the run ends with `GAME OVER · FELL OFF THE BRIDGE`; results show `FELL OFF THE BRIDGE`, no record, no reward, Next Circuit hidden. Xenothyr no longer reconstructs after a fall.
- **Car no longer sinks into the road — menu and gameplay, every circuit.** `placeCar()` now fits a true four-wheel contact plane against the rendered ribbon: the 3D length per unit s is measured under the car (loops/corkscrews stretch 1 m of s over up to 2.3 m of road) and, inside those zones, each wheel station is projected onto the ribbon by three tangent steps before the pitch/roll fit and the lift to the highest contact. `vrSurfaceFrame()` derives F/R/U from the ribbon itself (point() at s±0.55 and ±1 m lateral), ground pitch follows the real table slope, the start grid is a flush painted checkerboard that follows the road, and the garage hero uses the same contact solver. Measured wheel gap across all circuits: 0.012–0.04 m (no negative gap on road or stunt ribbons).
- **Steering restored to a responsive, speed-sensitive rack (`vrMaxYaw`).** The v14.3 grip cap (aLat/v) left only 0.2 rad/s at 300 km/h — slower than the road bend rate, so the car drifted wide in fast corners and the input read as reversed. Yaw authority is now 1.52 rad/s at walking pace easing to 0.72 rad/s at 55 m/s and ~0.66 rad/s at top speed (shared with the autopilot); rack build 0.2 s, release 0.15 s; no auto-steer, no self-straightening, left/right verified in forward, reverse, air, banked, loop, inversion, fold and every camera mode.
- **Day / sunset / night / auto on every circuit, including Skybound and Xenothyr.** Both circuits publish the shared time-of-day weights to their own lighting rigs; Skybound now has a real stratosphere night (dark navy fog, blue moonlight, dimmed clouds, reduced exposure) and Xenothyr grades its sky shader and fog with the same day/dusk/night blend.
- **Longer, varied elevated spans on every circuit.** 3–5 bridge decks per circuit up to 920 m (planning pass raised to 5 spans on circuits ≥ 6 km, primary pass 300–920 m), plus the open-edge rule on all of them.
- **Earth Core mouths cleared (Circuit 01).** The city ground sheet (a coarse grid laid along the old 4 km loop) used to slice straight across the tunnel where the detour dives under it, burying the road and leaving the portal arch floating. Ground triangles that poke into the bore above the road are dropped (`vrCoreBoreHit`), the tunnel gained a solid outer rock skin, and a reinforced headwall collar with radial ribs frames both mouths. The road now runs cleanly from the city into the tunnel and out again.
- **Gear, splits, tunnels and bridges keep clear of ramps and their landing strips.**

### Verified

- `tools/check-skybound.cjs` — 8,644 m, 6 rotations, 2 tower penetrations (22.88 / 56.40 km), grade 4.89–9.08%, stacked decks ≥ 78.7 m apart, 11 zones contiguous.
- `tools/check-xenothyr.cjs` — 11,591 m, fold 360.00°, second inversion 180+180°, two ramps, helix R 170 / +164.9 m, envelope 198–624 km/h.
- Headless Chrome (`marketing-research/_cine/check_144.mjs`, `probe_144.mjs`): zero console errors; autopilot full lap on all 14 circuits with no falls (Neon 04:43.4, Azure 01:25.8, Crimson 01:28.6, Alpine 01:32.5, Midnight 01:24.9, World Tour 02:25.0, Sakura 02:11.1, Solar 02:18.6, Arctic 02:28.5, Emerald 02:49.7, Obsidian 03:12.5, Eclipse 03:33.9, Skybound 02:16.2 12/12, Xenothyr 02:17.1 18/18); steering no-input drift 0.00 m, right +1.23 m / left −0.74 m, high-speed (81 m/s) right turn yaw 0.004 → 0.26 rad with x +3.31 m; fall → GAME OVER on circuits 01/02/06/13/14; time-of-day weights and luminance on all 14 circuits; 360° inversions on all 14; Earth Core 2.20 miles underground with seamless seams; ramp landings at autopilot and top speed on all 14.

## [14.2.0] — 2026-12-17

**WORLD TOUR 14.2 — FULL DRIVER CONTROL, OPEN-EDGE BRIDGES, NO GRIP LIMIT, VISIBLE CONTROLS.** Four player-reported fixes shipped to the public build: the corner-speed grip scrub (and its `GRIP LIMIT · BRAKE FOR THE HAIRPIN` banner) is gone on every circuit, the car no longer steers itself on high-elevation roads, bridges and sky routes are open-edged so leaving the lane makes the car fall, and the controls are visible to a new player from the first second.

### Fixed

- **No grip limit anywhere (`VR_MANUAL_STEER`).** The corner-stress block in `physics()` is deleted, so nothing scrubs speed for an upcoming bend — no `GRIP LIMIT` banner, no automatic braking, on any circuit (city, Sky High, Skybound, Xenothyr helix and fold). The only speed limits left are the vehicle's rated top speed and the player's own brakes.
- **No automatic steering at elevation.** Removed the self-aligning grip assist (caster look-ahead + road-rotation feed into the rack), the banked-ring gravity push (`player.w += 9.81·sin(skyB)·dt`), the rolled-ribbon lateral centring on elevated spans, and the Xenothyr magnetic centring / lateral pull (`vrXnLateralForce`). Steering is now purely the player's input: with the wheel centred the car keeps its world heading and drives straight, so every bend must be steered. Rolled centring remains only on flat city roads (`!vrElevatedAt`).
- **Open-edge bridges and sky routes (all circuits).** On elevated spans (`vrElevatedAt(s)` = sky route or raised bridge deck via `vrBridgeDeckAt(s)`) the invisible wall barriers and airborne guardrail are disabled. Leaving the lane past the deck edge (`roadHalfWidth − 0.12 m`) launches the car into a free-fall (`player.fall`): gravity 26 m/s², lateral momentum clamped, tunnel roof / barrel-roll / landing logic bypassed; once it is 12 m below the deck (or 7 s in the air) `vrRecoverFromFall()` puts it back on the track at the same station with a 1.1 s cooldown (`FELL OFF THE BRIDGE · RECOVERED TO TRACK`); Xenothyr routes through matter reconstruction (`+3.0 s`). Deck geometry was rebuilt to match: bridge parapet blocks and the continuous edge rails/kerbs are removed on elevated spans, the shoulder strip narrows to 0.06 m, the deck slab is cut to `±(roadHalfWidth + 0.28)`, girders/fascia/cross-beams and tower legs pulled in to the deck edge, and the light strip moved onto the deck lip. Flat city circuits keep their concrete barriers and `BARRIER CONTACT` bounce.
- **Controls visible to new players.** The menu gains a **CONTROLS** tab (four tabs: RACE · CONTROLS · GARAGE · SETTINGS) listing every binding — W A S D / arrows drive-steer, SPACE nitro, SHIFT drift / air barrel roll, S / ↓ brake-reverse, C camera, P / ESC pause, Q E G Z Xenothyr abilities, drag to rotate the garage — plus a note that there is no auto-steer and that bridge edges are open. The RACE tab carries a compact control strip, and a new in-race `#ctrlHint` bar appears under the HUD for the first 12 s of every race (touch layout shows `◀ ▶ STEER · GAS / BRAKE · DRIFT · NOS`).

### Changed

- Title reads `VOLT RUSH — WORLD TOUR 14.2`; menu subtitle `WORLD TOUR / 14.2`.
- Test autopilot (`VRDebug.autopilot`) now steers through the same rack as player input: the rack update was moved after the autopilot block, and the autopilot feeds road-rotation feed-forward plus yaw feedback through the steering map. Test-only; player physics untouched.
- `VRDebug.status()` adds `steer`, `lat`, `fall`; new `VRDebug.bridges()`, `elevatedAt(s)`, `deckAt(s)`.
- `tools/apply-volt-rush-14-2.js` — reproducible, idempotent patch (guard `VR_MANUAL_STEER`) from 14.1 → 14.2.
- `tools/xenothyr-v14-regression.json` updated for manual steering (idle waits use `speed(0)`, fold traction check settles the autopilot before measuring drift).

### Verified

- `tools/check-xenothyr.cjs` and `tools/check-skybound.cjs` pass.
- `tools/xenothyr-v14-regression.json` — all 21 steps pass with zero console errors (Xenothyr autopilot lap 136.77 s, 18/18 checkpoints, hull 100, 0 reconstructions; boost clamp 179 m/s, standard 145 m/s; Skybound 02:02.583, Neon Metropolitan 04:29.216; GP/Elimination/Infected/Knockdown all boot).
- 14.2 feature probe (`marketing-research/_cine/probe_142.mjs`) — ALL PASS: no-input test on the Circuit 01 sky hairpin drifts 0.001 rad in world heading, reaches the deck edge and falls (`FELL OFF THE BRIDGE · RECOVERED TO TRACK`); manual steering turns the car and it does not self-straighten; grip probe on a hairpin accelerates 45.9 → 50.2 m/s with no `GRIP LIMIT` notice; bridge falls verified on Circuits 01, 04 and 06 (free-fall to −11.94 m, recovery at the same station ±90 m); city barrier intact (`BARRIER CONTACT`, not elevated); Xenothyr fall → `MATTER RECONSTRUCTED · +3.0 SEC`; UI has 4 tabs, 9-row controls pane, quick strip and visible race hint.

## [14.1.0] — 2026-12-17

**WORLD TOUR 14.1 — NO SLOPE SPEED LIMIT, AND THE PUBLISHED SITE CATCHES UP TO 14.0.** Two player-reported issues fixed: the Circuit 01 start grid countdown was blocked by scenery on the published GitHub Pages build (which still served the pre-v11 `sky-high` snapshot), and climbing the Sky High towers (and every other slope on any circuit) bled speed because sky physics capped drive by tyre load and pulled the car back with tangent gravity.

### Fixed

- **Circuit 01 start grid obstruction (published build).** GitHub Pages served `f49cf75` ("sky-high", pre-v11), whose start-grid countdown camera (FRONT LOW / GRID SIDE / CRANE SWEEP) framed the car through a legacy 27k-vertex concrete structure 6–17 m from the lens. v11–v14 already rebuilt the Circuit 01 sky district and moved the start gantry legs outside the viaduct parapets, so publishing them removes the obstruction: the countdown sight ray from camera to car now hits nothing (0 hits vs. a 27,486-vertex mesh at 6.4 m on `f49cf75`).
- **Slope speed limit removed globally (`VR_NO_SLOPE_LIMIT`).** On Sky High (Circuit 01 sky viaduct), Skybound (Circuit 13) and Xenothyr (Circuit 14) the sky physics no longer caps drive by tyre load (`gripLimit`), no longer adds slope drag or gravity along the ribbon tangent (`vrSkyGravity()` now returns 0), and no longer scrubs overspeed only off-sky. Coast drag applies on every surface. Rivals lose the grade-based drive penalty (`skyG`), the sky grade target reduction and the Xenothyr grade target reduction; they accelerate at the flat rate on all circuits. Lateral forces (banked-ring load, Xenothyr helix lateral force) are unchanged, and so are circuits 02–12.

### Changed

- Title reads `VOLT RUSH — WORLD TOUR 14.1`.
- `tools/apply-volt-rush-14-1.js` — reproducible, idempotent patch (guard `VR_NO_SLOPE_LIMIT`) from 14.0 → 14.1.

### Verified

- Speed probe (real key events, headless Chrome): tower climb from 78 m/s holds 82.0 m/s (295 km/h) instead of bleeding to 45 m/s; climb from 30 m/s accelerates freely 30 → 62.2 m/s in 2.4 s; tower descent holds 81.6 m/s instead of scrubbing to 49.7; boost 107.0 m/s; Xenothyr reactor climb 82.0 m/s (was 73.8); flat city ceiling unchanged at 82.0 m/s.
- 100 m climb buckets s 4700–5100: 82–87 / 78–84 / 66–77 / 67–78 / 54–79 m/s (before: 78–85 / 74–84 / 44–71 / 45–47).
- `node tools/check-xenothyr.cjs` all PASS; `node tools/check-skybound.cjs` PASS; `tools/xenothyr-v14-regression.json` 21 steps pass with zero console errors (boost clamp 179 m/s, standard ceiling 145 m/s, autopilot lap 136.7 s 18/18 checkpoints, Skybound 02:01.333, Neon Metropolitan 04:20.166 / 316 km/h).
- Start-grid probe on 14.1 (1280×720 and 1080×520): sight ray 0 hits across all countdown frames, car unobstructed.

## [14.0.0] — 2026-12-17

**WORLD TOUR 14.0 — XENOTHYR: THE ETERNAL MACHINE WORLD (CIRCUIT 14).** Batch 04 ships as a first-class 14th circuit: an 11.59 km point-to-point expedition across six connected districts of the Aethryn planetary machine on a true 3D frame-table route, with a 420 m 360° road-frame inversion, an exact 170 m / 165 m helical ascent around a reactor core, real 4D tesseract projections, the Aethryn AXIOM-01 (16th vehicle), a shared capacitor powering quantum boost and four active abilities, and a bespoke HUD. Circuits 01–13 are untouched.

### Added

- **Circuit 14 — Xenothyr** (`trackIndex` 13, `length` 11591 m, 14th entry in `vrExtraTracks`, `base:4`, grip 0.97, pace 1.16, description "Eternal Machine World · 6 districts · 360° fold · reactor helix · 5 abilities"). Unlocks when Circuit 13 is cleared; players with `completed[12]` are promoted to `unlocked = 13` on load, and `UNLOCK ALL TRACKS` covers all 14.
- **3D frame-table route** (`tools/snippets/xenothyr/route.js`, `vrXnBuildRoute`) — centripetal Catmull-Rom spline (districts 01–04 and the reactor approach) joined to an exact analytic helix (district 05) and a spline exit (district 06). Every 1 m sample stores a full orthonormal frame (F/R/U), heading, grade, curvature, bank and roll; `point()`, `vrSurfaceFrame()`, physics, camera, road ribbons, gates, gear and the minimap all read the same table. Frames orthonormal to 1.4e-7, 1 m spacing error 0.0029 m, min radius 122.0 m, grade −7.0%..+15.4%, bank ≤ 0.34 rad, self-separation ≥ 148.9 m.
- **Six districts** — 01 Arrival Expanse (0–1264 m: crystal fields, floating shards, energy pools, mesas, causeway over a ringed gas giant), 02 Endless Megacity (1264–3124 m: city deck, 120 spires, overhead skybridges, Colossal Ascendant Spire with rotating halo rings, 28 sky traffic hoppers), 03 Dimensional Complex (3124–4751 m: rotating 4D tesseract projections, 51-ring fold tube, frame gates, holo data slabs, phase gateway pylons), 04 Celestial Ocean (4751–6549 m: GLSL reflective alien ocean with bioluminescent currents, suspended glass highway shell, 16 levitation tethers, floating crystal islands), 05 Planetary Machine Core (6549–9366 m: plasma reactor sphere with additive halos, armillary containment rings, gears, fabricator platform, 136 helix struts, 4 molecular fabricator arms, 70 reactor drones), 06 Galactic Observatory (9366–11591 m: orbital rings, axial spire, six observatory dishes, stellar collector avenue, halo beacons, golden finish portal). Six-palette deep-space sky shader blended over the 240 m before each district boundary.
- **Dimensional Fold** — s 3807–4227 (420 m) rolls the road frame a full 360.00° around the tangent (`uy` sweeps −1..+1) while a magnetic hold (`lerp(1, .26, rollWeight)`) keeps the car planted on the ribbon; every camera inherits the frame-relative up, so the chase view rolls with the road.
- **Reactor helix** — s 7686–8766, exact circle R = 170 m centred (−280, 307.5, −5750), one full turn climbing 165 m (measured 164.9 m), with a helical support rail, radial struts and an exit gateway.
- **18 checkpoint gates + 5 Phase gateways** — ordered checkpoints with holographic banners, +14 energy and +4% hull each; gateways at 2000→2200, 3450→3630, 4600→4810, 6850→7020, 9850→10080 (skip 170–230 m), each placed at least 120 m before the next checkpoint and exiting at least 24 m before it, so a jump can never skip a checkpoint.
- **AETHRYN AXIOM-01** — 16th vehicle (class X, owned from the start, auto-equipped when Xenothyr is selected): 145 m/s (522 km/h) standard ceiling, 179 m/s (644.4 km/h) quantum boost ceiling, acceleration 31, grip 1.26; halo wing with swept endplates and light blades, cyan energy strips, twin halo hoops per side, hover pods, quad thrusters and antimatter spine.
- **Capacitor + four abilities** — the 100-point capacitor (NOS bar) pays for boost and abilities: **Q Phase Shift** (22 energy, 3.2 s, 9 s cd) warps through the nearest gateway within 150 m (otherwise a phase window with +8% grip); **E Energy Shield** (25, 5 s, 14 s cd) absorbs wall impacts with a 5% speed scrub; **G Gravity Override** (18, 6 s, 11 s cd) only fires inside a gravity field (helix, fold, curvature > 0.0032 or bank > 0.16) and adds +42% grip plus a ribbon lock in the fold; **Z Spatial Echo** (12, 3.5 s, 7 s cd) projects five real delayed transforms along the travelled path and pulls the camera into a chronal view.
- **Hull + matter reconstruction** — 100% hull, wall impacts deal 5–24% scaled by impact speed, nanites repair 0.45%/s after 4 s clear; hull at 0 rebuilds the car at the last checkpoint (+3.0 s penalty, hull 65%).
- **Predictive corner envelope** — backward-pass 3.0 g profile with 0.84 safety factor and 10.5 m/s² braking; yields 235 km/h on the helix and 426.6 km/h at the start; HUD shows TARGET km/h with ON TARGET / EASE OFF / BRAKE NOW and a speed-vs-target bar.
- **Persisted 18-split timing** — cumulative checkpoint splits against the personal best in `localStorage` key `voltXenoSectorSplits1`, delta in the checkpoint toast and LAST SPLIT row, `★ NEW SECTOR RECORD` on the results screen.
- **Bespoke HUD** — `#xenoHud` panel (district + checkpoint, live sector, last split, hull bar, capacitor bar, gravity load, target speed + cue, 4-button ability dock with key, state and cooldown), `#xnBanner` district banner, `#xnPrompt` phase-gate prompt, scaled `#notice.xeno` announcements, and a schematic anisotropic expedition minimap with district colour bands, checkpoint ticks, gateways, rival dots and a heading arrow. Compact mobile rules at ≤ 800 px wide and ≤ 510 px tall.
- **Fourth orbital camera + preview** — ARCHITECTURAL tracking camera for Xenothyr; the track-select cinematic tour frames the route with frame-relative up and shows Xenothyr facts (length, districts, checkpoints, 360° frame inversion, +165 m helix, abilities, grid).
- **Envelope-aware rival AI** — rivals on Xenothyr look ahead up to min(1100 m, v²/14 + 140) along the corner-speed profile and brake for the helix and fold, and lose drive on steep grades.
- **Track gear** — boost pads, energy cells, barriers and sentinels oriented to the 3D frame along all 11.59 km.
- **Debug hooks** — `VRDebug.xenothyr()`, `xenothyrValidate()`, `xenothyrSeat()`, `xenothyrActivate(name)`, `xenothyrImpact(v, side)`, `xenothyrHide(name, on)`, `xenothyrClearance()`, `xenothyrReconstruct()`, `xenothyrTick(n)`.
- **Reproducible patch + suites** — `tools/apply-volt-rush-14.js` (verified anchors, idempotent guard `VR_XN_SYS_VERSION`) with `tools/snippets/xenothyr/{route,systems,world,hud}.js`; analytic check `tools/check-xenothyr.cjs`; browser regression `tools/xenothyr-v14-regression.json` (21 steps); screenshot suite `tools/xenothyr-v14-shots.json` (18 shots `screenshots/xn14-*.png`, plus `xn14-mobile-800x450.png` and `xn14-mobile-390x844.png`).

### Changed

- Title reads `VOLT RUSH — WORLD TOUR 14.0`; menu subtitle reads `WORLD TOUR / 14.0`.
- Save schema: `VR_VEHICLE_COUNT` 15 → 16, new and migrated saves own index 15 (AXIOM-01), `unlocked` clamps to 13, and a save with `completed[12]` is promoted to `unlocked = 13`.
- In-race help text adds `XENOTHYR: Q PHASE · E SHIELD · G GRAVITY · Z SPATIAL ECHO`.
- Selecting Xenothyr auto-equips the AXIOM-01 when it is owned.
- Shared sky accessors (`vrSky*`) extended to serve the Circuit 14 frame table; all Xenothyr physics hooks are guarded by `trackIndex === VR_XENO_INDEX`.

### Fixed

- Rival speed envelope on Xenothyr: the envelope clamp ran after the rival speed update and never governed rivals (they lapped at roughly twice the player's pace); it now gates the target speed before braking, so a 9-rival Grand Prix finishes with rivals spread 164 m at 40 s.
- Echo projections were invisible at speed with fixed 0.115 s delays; they now sample the travelled path by distance (4.2 + 3.4·i m back, interpolated position and quaternion) with a 0.5 s chronal camera pull-back.
- Ability auras were clipped at the bottom of the frame; each aura now has a vertical offset and wobble, and the echo aura has its own pink/cyan ring pair.
- `#notice` announcements no longer overlap the district banner on Xenothyr (`#notice.xeno` sizes/positions per breakpoint), and the 800×450 HUD no longer collides with POSITION/LAP.

### Verified

- `node tools/check-xenothyr.cjs`: `Xenothyr route OK: L=11591 m, climb 402.01 m, 6 districts, 18 checkpoints, 5 gateways` — length band, frames orthonormal (< 2e-3), 1 m spacing, fold 420 m / 360.00°, helix R 170 / length 2πR / climb 164.9 m, contiguous zones/regions, gate skip ≥ 120 m and exit ≤ next CP − 24 m, self-separation, envelope bounds, max curvature/bank/grade, seat < 0.06, monotonic altitude; inline JS syntax passes.
- `node tools/vr-shot.mjs ... --steps=tools/xenothyr-v14-regression.json` (headless Chrome, zero console errors): build 11,591 m / 6 regions / 5 gates / clearance 0 / seat 0.012 / roll 360° / helix R 170; HUD 306×254 with 4-slot dock; helix envelope 234.8 km/h BRAKE NOW + ON TARGET; Phase jump 1992.4 → 2203.3 with `RECHARGING 9s` lockout; shield absorb → expiry → impact chain 61.1 → 42.8 → 24.5 → 6.2 → 0 → reconstruction (+3.0 s, hull 65%, respawn 7735.3); gravity `GRAVITY FIELD NOT DETECTED` outside a field, fold drift −0.023 m; echo 5 projections, chronal camera 27.7 m, 40 history samples; boost 155.65 m/s after 1 s from 150 and clamp 179 m/s (644 km/h); standard clamp 144.84 m/s (521 km/h); autopilot full lap 149.12 s, 18/18 checkpoints, 14 loops, top 399 km/h, peak G 3.15, splits persisted; Grand Prix 9 rivals 2833–2997 m at 40 s; Elimination 7 rivals + player, first drop at 30 s; Infected carrier spawned; Knockdown 18 traffic, finished with KNOCKDOWNS results; Skybound (02:05.6) and Neon Metropolitan (04:28.7) regressions still finish with the Xenothyr HUD hidden.
- `node tools/vr-shot.mjs ... --steps=tools/xenothyr-v14-shots.json`: 18 screenshots across all six districts, Phase prompt, fold, gravity, shield, boost (554 km/h), echo on the helix, core exterior free-cam, results and Grand Prix; mobile 800×450 and 390×844 HUD captures clean.
- Render cost: 129–577 draw calls / 0.45–0.65 M tris (Megacity 577 / 0.65 M, helix 129 / 0.45 M, fold 155 / 0.49 M, ocean 330 / 0.58 M) vs Neon Metropolitan 471 / 0.67 M and Skybound 148 / 0.67 M; headless build ~9.4 s vs Skybound ~24 s.
- Save migration: a v13 save with `completed[12]` loads with `unlocked: 13`, 16 owned vehicles (AXIOM-01 owned), option text `14 · Xenothyr`, subtitle `WORLD TOUR / 14.0`, credits preserved.

## [13.0.0] — 2026-12-16

**WORLD TOUR 13.0 — SKYBOUND DEEP SYSTEMS: CIRCUIT 13 OVERENGINEERED.** Completes the Batch 03 engineering layer that v12 left out and adds an orbital megastructure pass. Circuit 13 (Skybound Circuit) now runs a full pressure-containment simulation, mag-lock stability, ERS regenerative braking, a predictive 2.8 g corner-speed envelope, persisted sector split timing and a much denser orbital crown, all surfaced through an expanded Skybound telemetry HUD. Circuits 01–12 are untouched.

### Added

- **12-sector pressure containment grid** — sectors align to checkpoints (643.7 m each), each tracking `integrity`, `pressure` (kPa), `temperature` (°C), `breaches` and `isolated`. Vessel-wall contact above 2.4 m/s lateral impact now enters the containment branch (it was previously dead code on Circuit 13) and calls `vrSkyboundWallImpact()`: scaled sector + hull damage, pressure drop, temperature spike, mag-lock shock, sparks + vapour burst, camera shake, alert banner and breach chime.
- **Emergency sector isolation** — sector integrity below 50% triggers an automatic seal: +3.0 s added to race time, integrity reset to 85%, pressure to 101.3 kPa, temperature clamped to 28°C, 1.6 s red strip flash, isolation counter and double-tone alarm. Hull at 0 triggers an emergency patch (+2.5 s, hull 48%). Healthy sectors self-repair at 0.28%/s; hull nanites repair at 1.1/s after 3 s clear of impacts.
- **Cabin thermal loop** — sector temperature relaxes toward `22 + 3·boost + 1.6·speed/120` °C at 0.42/s; pressure relaxes to 101.3 kPa at 0.5/s. HUD shows the live `SECTOR` line (`S03 · 100% · 101.3 kPa`) and `THERMAL` line (`22.0°C · ERS 0.0`).
- **ERS regenerative braking** — braking above 6 m/s with NOS headroom recovers `4.2 + 7.4·min(v/45, 1.4)` NOS per second (4.2–11.6/s), accumulating in the ERS counter, glowing the nitro bar (`.regen`) and showing `▲` on the thermal line. Only on Circuit 13.
- **Mag-lock stability reserve** — 0–100 stability driven by excess corner load above 2.8 g, lateral slide and boost heat, recovering exponentially at 1.8/s; scales lateral grip by `0.78 + 0.22·stability/100` on Circuit 13. Shown as a HUD bar + percentage.
- **Live + peak G telemetry** — combined planar G from cornering + longitudinal acceleration, smoothed live value and session peak, shown as `G-LOAD 1.24 G · PK 2.81`.
- **Predictive corner-speed envelope** — 1 m backward-pass speed profile built from the 2.8 g corner target and 8.2 m/s² braking. Yields 273.4 km/h on the 210 m helix ring and 165.4 km/h in the 76.87 m tower core. HUD shows `TARGET nnn KM/H` with `ON TARGET` / `EASE OFF` / `BRAKE NOW` cue and a speed-vs-target bar; exposed via `VRDebug.skyboundEnvelope(s, v)`.
- **Persisted sector splits** — 12 cumulative checkpoint splits compared against the personal-best run stored in `localStorage` key `voltSkySectorSplits1`. Checkpoint toast and `LAST SPLIT` HUD row show the delta (`-0.42s` / `+0.35s`); a new best total saves all 12 splits at the finish and adds `★ SECTOR RECORD` to results.
- **Expanded Skybound HUD** — wider 286 px panel with ROTATION/CHECKPOINT dual row, LAST SPLIT, G-LOAD, MAG-LOCK bar, HULL bar, SECTOR, THERMAL/ERS, TARGET/brake bar, an 84-sample speed/G/stability trace canvas and a 12-cell sector strip (done/current/warn/bad). New pulsing `#skyAlert` banner for breaches, isolations and hull emergencies. Mobile hides optional rows (split, thermal, trace) and uses compact short-screen alert rules.
- **Circuit 13 results telemetry** — results dialog adds peak G, mag-lock/hull, isolation count and time penalty, ERS recovered and the sector-record badge (compacted to two extra lines so the dialog still fits at 720p).
- **Orbital megastructure layer** (`vrSkyboundBuildOrbital`, `tools/snippets/skybound/orbital.js`) — 3 tilted halo rings (R 152 / 196 / 236 m at y 672 / 716 / 642) with 48 coloured node pods, 8 solar collector wings on the crown shoulders, 4 external service elevators with moving pods, a 22-drone maintenance swarm, 300 additive crystal dust motes, 6 altitude holo-markers (20–70 km), emergency vessel glow lines, pulsing core-corridor ceiling strips and a cloud-sea storm flash sprite. Halo rings, elevators, drones, dust, storm and emergency glow animate in `vrSkyboundAnimateSystems()`.
- **Debug hooks** — `VRDebug.skybound()` now includes `systems` (hull, stability, G/peak, ERS, penalty, sectors, envelope), `splits` (run/deltas/best) and `orbital` stats; added `VRDebug.skyboundImpact(v, side)` and `VRDebug.skyboundEnvelope(s, v)`.
- **Reproducible patch + suites** — `tools/apply-volt-rush-13.js` (verified anchors, refuses twice) with `tools/snippets/skybound/{systems,orbital}.js`; `tools/skybound-v13-regression.json` and `tools/skybound-v13-shots.json`; screenshots `screenshots/sb13-*.png`.

### Changed

- Circuit 13 track description now reads `72.4 km megatower · 6 rotations · 2 core transits · deep systems`; the tour facts panel adds `SYSTEMS CONTAINMENT · ERS · MAG-LOCK`.
- Title reads `VOLT RUSH — WORLD TOUR 13.0`.
- Circuit 13 wall handling now uses the forgiving vessel-wall branch (soft lateral bounce, 13 m/s² scrub) on every wall contact, not just inside stunt ribbons.
- Skybound HUD moved to a 286 px panel at the same anchor; mobile layout drops optional rows and clears the top-left HUD boxes, map and timer at 800×450.

### Fixed

- `VESSEL WALL` containment handling on Circuit 13 was unreachable in v12 because it sat inside the generic `rolledZone` branch (Circuit 13 has no generic stunt zones). Wall contact now genuinely drives containment breaches, isolation penalties and the alert banner.
- Results telemetry no longer runs into the `FASTEST LAP` line; compacted lines keep the full results dialog inside a 720p viewport.
- Alert banner no longer overlaps the timer, notice toast or top-left HUD boxes on 800×450 landscape; portrait offset added.

### Verified

- `node volt-rush/tools/check-skybound.cjs`: route unchanged — 7,724 m, 6.0000 rotations, 12.0 → 72.4 km, 2 penetrations, 12 checkpoints, 11 zones; inline JS syntax passes.
- `node tools/vr-shot.mjs ... --steps=tools/skybound-v13-regression.json` (headless Chrome, zero console errors): envelope 273.4 km/h ring / 165.4 km/h core with `BRAKE NOW`; two 16 m/s impacts → breach then `SECTOR 02 ISOLATED · +3.0s PENALTY`, hull 78%, stability 15%, alert banner shown; recovery to stability 99.5% / hull 81.3%; ERS +10.1 NOS in 0.75 s braking (12.6 NOS/s); real wall contact → breach; autopilot full lap finishes in 149.58 s (checkpoint 11 at 136.82 s), 12/12 checkpoints, 12 saved splits, peak 3.32 G, hull 100%; 9-rival Grand Prix finishes; corridor sweep 1,260 hits all overhead; seat scan 644 samples worst gap −0.021 m; modes 3/4/5 run; circuits 01 and 12 unchanged. Second identical lap shows 12 split deltas of 0.00 s.
- `node tools/vr-shot.mjs ... --steps=tools/skybound-regression.json`: all 18 v12 regression steps still pass on the v13 build.
- Render cost: 141 calls / 0.66 M tris at the helix view, 204 calls / 0.68 M tris at the crown exterior; build time unchanged vs v12 in the same headless environment (~15.6 s baseline, ~16.3 s v13).
- Screenshots: `screenshots/sb13-01-grid.png` … `sb13-11-results.png`, plus `sb13-12-alt-marker.png`, `sb13-13-realtime.png`, `sb13-14-regen.png`, `sb13-mobile-800.png`.

## [12.0.0] — 2026-12-16

**WORLD TOUR 12.0 — SKYBOUND CIRCUIT, CIRCUIT 13: THE 72.4 KM MEGATOWER.** A brand-new 13th circuit built from the Batch 03 Skybound specification: a 7.72 km point-to-point ascent that spirals six full rotations around a central megatower axis, starting on a launch deck at 12.0 km (lower stratosphere) and finishing on the orbital crown at 72.4 km (near-space). Two of the six rotations leave the 210 m helix ring and thread an S-bend straight through the megatower core, so the road genuinely penetrates the tower twice. Circuits 01–12 are untouched; the 13th slot sits after Eclipse Protocol and unlocks when circuit 12 is cleared (or with UNLOCK ALL TRACKS).

### Added

- **Circuit 13 — Skybound Circuit** (`trackIndex` 12, `length` 7724 m, 13th entry in `vrExtraTracks`, `base:4`, grip 0.92, pace 1.16, description "72.4 km megatower · 6 rotations · 2 core transits"). The full circuit list, level badge, track select, tour facts, results and world-tour completion pick it up automatically (ROUND 13 / 13).
- **Authored megatower route** (`tools/snippets/skybound/route.js`) — exact arcs baked to a 1 m table with continuous heading, grade and bank: 6 ascending rotations (net heading +2160°), each ring a 210 m-radius right-hand arc, and two identical tower passages made of three equal-radius arcs (`R/(1+sqrt3)` = 76.87 m: 150° right entry → 120° left core → 150° right exit) that cross the tower axis at (0.20, 120.4, 0) and (0.32, 422.4, 0) — 93 m and 94 m of road inside the 46 m shaft at 24.04 km and 54.24 km. World geometry is compressed 1:100 against altitude: `y = 0` is 12 km, `y = 604` is 72.4 km (`altitude_km = 12 + y × 0.1`). Climb is a sinusoidal grade profile 5.47%–10.17% (mean 7.82%) that integrates to exactly 604 m. Bank is ±11.9° (0.207 rad), sign following curvature with a 72 m Hann ease through the two S-bends inside each passage — 0.207 rad is the exact bank at which the sky grip model (`14 + 65 × bank`) yields the 2.8 G corner target, so a 210 m ring corners at 273 km/h and the 76.87 m core arcs at 165 km/h.
- **Point-to-point route support** — `vrSkyAt / vrSkyQ / vrSkyIdx / vrSkyHeading / vrSkyHeight / vrSkyGrade / vrSkyCurvature / vrSkyBank / vrSkyZoneName / vrSkyRing` now serve both authored routes (`vrSkyCur()`, `vrSkyCut()`); Circuit 13 clamps `s` to [0, L] instead of wrapping (it is not a loop), and `point()` / `vrBasePointAt()` evaluate the route table directly via `vrSkyboundPoint()` with the banked road frame.
- **The megatower** — facade shaft r 50 → 38 m from y = −900 (sunk into the cloud sea) to the crown at 604 m, split by two open transit galleries (floor/ceiling slabs with concentric light rings, 8 buttress columns each) so the road threads through without clipping; 840 instanced armour panels, 1,882 window strips, neon seams, 9 mega-column backbones, observation collars every 54 m, and a flared orbital crown (89 m deck, 20 radial struts, beacon masts, hub, 222 m comms mast with a red beacon at 830 m).
- **Segmented transparent pressure containment vessel** — dual swept shells (outer glass r 10.65 m, inner ceramic r 10.43 m) over 18 m of road, 627 structural ribs every 12 m, 157 heavy isolation frames every 48 m, 314 alternating cyan/violet glow seals every 24 m, road-edge energy conduits, edge seals, roof stringers, outer shoulder light lines and side clamps — all skipped inside the two tower corridors.
- **Two opaque ribbed transit corridors** — a 12.2 m inner arch + 12.75 m hull with ribs every 4 m, ceiling light bars, cyan/violet wall rails, amber kerb lines, portal flange rings at both shaft apertures and an overhead "MEGATOWER TRANSIT · CORE 1/2" banner before each entry.
- **Suspended maglev network** — 4 independent guideways (y 78 / 238 / 398 / 556 m, radius 247–260 m), each a guideway ring plus upper suspension rail (+11 m) and lower stabiliser rail (−44 m) joined by 24 pylon pairs, with 4 nine-car trains (instanced hull + emissive livery, 36 cars total) running in alternating directions.
- **Radial support arms** — 56 cantilever trusses (main chord + secondary chord + 3 hangers + saddle post + glow line) tying every helix deck back to the tower, placed clear of the galleries and portals.
- **Checkpoints, start gantry, summit station** — 12 checkpoint gates (arch + glow arch + twin pylons + per-gate banner showing number, altitude and zone) evenly spaced at 643.7 m (17.0, 22.1, 27.1, 32.1, 37.2, 42.2, 47.2, 52.3, 57.3, 62.3, 67.4 and 72.4 km); the 12th is the gold-rimmed finish gate at the summit, backed by a terminal bulkhead, platform ring and sky bridge to the crown. Start gantry banner "SKYBOUND CIRCUIT".
- **Orbital sky + environment** — custom sky-dome shader (Earth ray-sphere with fbm continents and clouds, horizon haze, altitude-thinned atmosphere, star field that appears above ~30% altitude, sun disc and bloom), equirect PMREM environment for PBR reflections, altitude-driven fog / hemisphere / sun / rim / exposure, and a three-layer cloud sea at −64 / −100 / −142 m that fades out as the car climbs.
- **Skybound HUD + coil minimap** — dedicated panel (altitude in km with progress bar, zone, rotation n/6, checkpoint n/12, lateral G) shown only on Circuit 13; the live-sector line reads `ZONE · 24.1 KM · +8%`; the minimap draws the route as a six-loop coil around a tower silhouette with 12 checkpoint ticks, rival markers and a player arrow.
- **4th camera — ARCHITECTURAL** — available on Circuit 13 (`C` cycles chase → sport → hood → architectural → chase): an exterior three-quarter tracking shot from 17.8 m outside the vessel at +7.4 m looking through the glass at the car with the megatower behind; inside a tower corridor it switches to a low interior shot on the left wall so the hull never occludes the car.
- **Circuit 13 pickups** — 15 boost pads (2 per rotation + one after each tower exit), 12 nitro cells, 4 smashable roadblocks, 3 sliding magnetic barriers.
- **Physics hooks** — `vrSkyboundStep()` fires the 12 checkpoint gates (+14 NOS each, flash + chime), announces megatower transit, and resets on every race start; vessel wall contact scrubs 13 m/s² and triggers a `VESSEL WALL` hit above 2.4 m/s lateral impact; autopilot corner grip 0.86 × 2.8 g and rival corner grip 0.80 × 2.8 g on this circuit.
- **Debug hooks** — `VRDebug.skybound()` (route, passages, checkpoints, zones, world stats, checkpoint times), `skyboundClearance()` (corridor + overhead sweep), `skyboundHide(layer, on)` (toggle road/tower/vessel/trains/arms/checkpoints/clouds/gear), `skyboundRayAt(...)`, `skyboundRayCam(nx, ny)`.
- **Reproducible patch** — `tools/apply-volt-rush-12.js` (verified string anchors, refuses to run twice) + `tools/snippets/skybound/{route,world}.js`; browser step files `tools/skybound-tour.json`, `tools/skybound-regression.json`.

### Changed

- Save migration now accepts `unlocked` up to 12 (was 11); completing circuit 12 unlocks circuit 13.
- `switchCamera()` cycles 4 modes on Circuit 13 (3 elsewhere); `updateCamera()` routes camera mode 3 to `vrSkyboundArchCamera()` on Circuit 13 only.
- `vrPlanStuntZones / vrPlanSplitRoute / vrPlanTunnels / vrPlanBridges` return empty on Circuit 13 (no generic stunt zones, split, tunnel, Earth Core or sky bridges — the megatower is the set piece); `WTbuild`, `WTmakeSky`, `vrUpdateLighting`, `WTupdate`, `WTnightLights`, `drawMap`, `buildSamples` and `resetPlayer` have Circuit 13 branches.
- Tour facts on Circuit 13 read LENGTH 7.72 KM · ALTITUDE 12.0 → 72.4 KM · ROTATIONS 6 · CORE TRANSITS 2 · CHECKPOINTS 12; results add `ALTITUDE 72.4 KM · 12/12 CHECKPOINTS`.
- Title, subtitle and export filename read WORLD TOUR 12.0 / Volt-Rush-World-Tour-12.0.html.

### Verified

- `node volt-rush/tools/check-skybound.cjs` (analytic, no browser): closure on (210, 0) after 6.0000 rotations; altitude 12.00 → 72.40 km with 42.20 km at half distance; grade 5.47%–10.17% (max step 0.00011/m); curvature +1/210 ring and ±1/76.87 core; bank −11.9°…+11.9° (max 0.0115 rad/m); 1.0000 m horizontal spacing; 2 penetrations at 24.04 / 54.24 km with core offsets 0.20 / 0.32 m; 12 checkpoints; stacked decks never closer than 91 m vertically; 11 contiguous zones.
- Browser (headless Chrome via `tools/vr-shot.mjs`, zero console errors): Circuit 13 builds in ~6 s; autopilot Time Trial finishes the 7,724 m lap in 136.8 s with 12/12 checkpoints; 9-rival Grand Prix finishes (all rivals complete the lap); unpowered rollback −2.01 m/s after 3 s on an 8.7% climb; throttle 65.7 m in 2.5 s; banked helix lane hold |x| ≤ 0.43 m at 34 m/s; over-speed tower entry scrubbed 62 → 39.6 m/s; both core crossings pass the tower axis; vessel wall contact bounded; modes 3/4/5 run; circuits 01 and 12 smoke tests unchanged.
- Corridor sweep: 1,260 hits, all overhead (checkpoint arches, ribs, banners) above 9.6 m — zero lateral obstructions. Seat scan over 644 samples across all 7.72 km: worst gap −0.021 m, zero overhead hits. Render: 124–133 draw calls, 0.66 M triangles.
- Screenshots: `screenshots/sb-01-grid.png` … `sb-12-finish.png`, `sb-13-ext-tower.png` … `sb-18-ext-helix.png`, `sb-t1` … `sb-t9` (tour, camera modes, corridor architectural view).

## [11.0.0] — 2026-12-16

**WORLD TOUR 11.0 — SKY HIGH PROTOCOL REBUILT FOR CIRCUIT 01.** Circuit 01 (Neon Metropolitan) keeps its 4 km downtown loop and replaces the unfinished sky extension with a 6.1 km elevated sky district built over the bay: a steep zigzag switchback ladder that climbs through twelve supertall neon towers wrapped by 360-degree helix rings, reaches a 306 m (90-storey) cloud summit, then descends a second ladder of helix rings and sweeps back around the city to land on the start/finish line. Total lap: 9,983 m.

### Added

- **New Sky High Protocol route** — authored as exact line/arc moves with smoothstep grade transitions: a 12% launch sweep out of downtown, 4 staggered ascent legs (12% climb) joined by tower hairpins and full 360-degree helix rings, a crown ring at 305.7 m (90 storeys, 2.5x the 50-storey minimum), a second descent ladder (up to -15%) and a city return that lands on the start/finish line from the west. Max climb 12.0%, max descent 15.0%.
- **Twelve helix towers (7 full 360-degree rings + 5 tower hairpins)** — every ring is a 42 m-radius circle wrapped around a supertall tower whose facade stands ~2 m inside the inner parapet, so the track visibly spirals around the buildings. Radial outrigger struts cantilever each ring deck off the tower core. Every tower rises at least 176 m (52 storeys); the crown tower tops out at ~390 m plus a 64 m spire, halo rings and a beacon.
- **Five gate megastructures** — SKY GATE (launch), ZENITH SPIRE (230 m), HELIX GATE (272 m), ZENITH ARCH (286 m) and DOWNTOWN PORTAL (65 m): twin facade piers + lintel form a 23.4 m x 11 m portal the road threads straight through, with neon jambs, ceiling ribs, approach sign and crown strips.
- **Front-row towers and bay skyline** — 3-6 m outside the parapet of every straight leg (placed only when a full 3D corridor test passes), plus background towers filling the bay around the ladder.
- **Banked helix rings** — rings carry a baked 14-degree bank profile (9.7-degree on hairpins) with 28 m ease-in/out; physics adds lateral gravity along the bank, a line-holding force, and corner grip limited by the bank angle, so a 360-degree ring is a real velodrome turn: arrive too fast and the front tyres scrub speed.
- **Megacolumn viaduct bents** — twin columns, cap beams, cross ties and X-bracing from bay floor to deck under every straight and return sweep, with neon accent strips; cable-stayed pylons on the longest legs (clearance-checked against rings and gates).
- **Cloud sea and summit banks** — four patchy, noise-masked cloud layers (176-240 m) that part around the road and the crown tower, plus sea, summit-ring and high-wisp cloud banks and drifting cloud sprites. The summit sits above the cloud deck.
- **Sky pickups** — 8 boost pads, 12 nitro cells inside the rings and 2 smash barriers on the descent and return.
- **Night neon identity for Circuit 01** — the automatic time-of-day cycle for Neon Metropolitan now runs 1800 s and starts at night (phase 0.62), so the whole city + sky lap keeps the neon night look; altitude fog thins to 16% and the sky route is drawn in violet on the minimap.
- **Debug hooks** — VRDebug.skyRoute() reports legs, rings, gates and zones; skyClearance() casts a corridor sweep plus low-overhead rays; groundClearance() reports the surface hit; env()/renderInfo() expose lighting and render cost.

### Changed

- **Real slope physics on the sky route** — gravity acts along the 3D tangent (cars roll back on climbs, gain speed on descents), drive is power- and grip-limited, braking is tyre-limited, rolling/aerodynamic drag apply, rivals lose drive on steep grades, and autopilot/AI corner speeds account for ring bank.
- **Grade integration corrected** — the transition altitude curve now integrates the smoothstep grade exactly (it previously overshot by up to half the grade step), so chassis pitch matches the road slope everywhere.
- **Seam fixes** — the city loop is always sampled with city formulas while the sky route is appended (no stale sky heading leaking into the downtown loop on rebuilds), point()/vrSurfaceFrame() normalise s at the track seam, and city heading/elevation/curvature are periodic. This removes the parapet quad that used to cut across the landing merge.
- **Boost pads** follow the real road surface frame (pitch + bank) and sit in their own lane instead of the centreline.
- **Sky bridges** no longer use the generic cloud deck; the sky district owns its clouds.
- **Terrain** no longer dips under the old approach straight; the launch climbs above it.
- **Title, subtitle and export filename** read WORLD TOUR 11.0 / Volt-Rush-World-Tour-11.0.html.

### Fixed

- Buildings, towers, pylons and megacolumns no longer intersect the sky road: corridor sweep over all 6.1 km finds zero obstructions (only the five gate lintels at ~10.5 m above the road).
- The car no longer sinks into the high-altitude road: a seat scan over 765 samples of the sky route measures a gap of -0.042 m (pad decal) to +0.062 m, with the tyres on the surface on 12% climbs, 15% descents and 14-degree banked rings.
- The landing merge no longer has a concrete parapet across the road.
- Rivals and the autopilot complete the full 12-tower lap; a 9-rival Grand Prix finishes with zero console errors.

### Verified

- `node volt-rush/tools/check-sky.cjs`: closure 0.0000 m, summit 305.7 m (90 storeys), 12 towers (7 rings + 5 hairpins), min tower spacing 101 m, continuous heading/grade/altitude/bank, zero self-conflicts, 5 gates clear of rings, frictionless climb conserves energy (3449.2 vs 3449.1 J/kg), unpowered rollback -2.05 m/s after 2 s.
- Browser (headless Chrome, file://): zero console errors. Autopilot Time Trial finishes (9,983 m); 9-rival Grand Prix finishes. Rollback on a 10.5% climb (-2.11 m/s after 2.5 s), real throttle uphill (52.6 m in 2 s), gravity gain on -15% descent (40 -> 46.2 m/s in 1.5 s), over-speed ring entry scrubs 55 -> 35 m/s, banked ring R3 holds the lane at 30 m/s.
- Corridor sweep: 10 hits, all gate portal ceilings at 10.3-10.9 m. Render cost 187-522 draw calls and 0.63-0.67 M triangles per sampled view.
- Screenshots: `screenshots/sky-01-launch.png` ... `screenshots/sky-20-landing.png`, `sky-a1` ... `sky-a6`, `sky-summit.png`, `sky-climb.png`, `sky-descent.png`.

## [10.0.0] — 2026-12-16

**WORLD TOUR 10.0 — SKY HIGHWAY & EARTH CORE ENGINE WIRED INTO ALL 12 CIRCUITS.** Ports the standalone Batch 01 rendering prototype into the existing game's ribbon system. Every existing circuit keeps its route, stunts, modes and physics, and gains a cable-stayed sky highway layer plus a playable volcanic Earth Core descent after its concrete tunnel.

### Added

- **Cable-stayed sky bridges** — every sky bridge now carries 2–3 pairs of 46 m pylons with crossbeams, cyan edge lighting, red aircraft beacons and fan cables anchored along the deck. Parapets get a continuous illuminated light strip.
- **Cloud sea and cloud puffs** — high bridge spans (lift ≥ 16 m) get two translucent procedural cloud ribbons 15 m / 23 m below the deck plus drifting cloud sprites around the towers.
- **Horizon spires** — instanced cone peaks with snow caps on scenic circuits (skipped on Neon, Midnight and Eclipse where the skyline already fills the horizon).
- **Earth Core cavern on every circuit** — starts at the exit of the existing tunnel and runs through the free stretch that follows, stopping before the next stunt/split. Includes a 1 m-baked road descent (`depth * sin²(πu)`, 5.8–16 m deep), a BackSide volcanic rock shell expanding from an 18 m throat to 34–62 m radius, reinforced portal rings with glowing arcs and hazard chevrons, industrial support rings, steel underground arch bridges with suspension cables, volcanic rock formations, a rising-ember particle field, and three flickering magma point lights.
- **Animated GLSL lava shader** — custom 5-octave fbm shader with domain warping, crust/red/orange/yellow palette and molten cracks, driven by a per-frame `uTime` uniform.
- **Automatic environment transition** — inside the core, fog shifts to dark ember red and thickens, hemisphere/sun/rim lights dim, exposure lifts slightly, embers/lava/lights activate, and the ambient sea/desert/lava floor plane is hidden so it cannot cut through the cavern. Everything restores on exit. Entering the cavern announces `EARTH CORE`.
- **Earth Core scenery purge** — all environment props within the cavern footprint (shell radius + 46 m) are removed, and terrain rows that sweep into the cavern from other circuit sections are sunk below the lava, keeping the chamber free of floating buildings, trees or green hillsides.

### Changed

- `buildSamples()` now plans the Earth Core after tunnels and before bridges, excludes bridges from the core span, and bakes the descent after bridge lift.
- Terrain generation sinks 56 m inside the core footprint on both Circuit 01 and Circuits 02–12.
- Debug API `VRDebug.status()` exposes `core` (s0, s1, depth, radius) and `engine` (lava, embers, coreLights, cloudSprites).
- Title, subtitle and export filename read `WORLD TOUR 10.0` / `Volt-Rush-World-Tour-10.0.html`.

### Verified

- Headless Chrome (file://): zero console/script errors; boot + layout checked on all 12 circuits (core spans 68–260 m, 3–4 bridges each, lava/embers/3 lights/28 cloud sprites per circuit).
- Autopilot finishes one-lap Time Trial and 9-rival Grand Prix on all 12 circuits with unchanged lap times; Elimination, Infected and Knockdown finish on sampled circuits; tunnel-roof bounce/drive/fall test still passes.
- Live transition test: fog `#c8c0ce → #5b4e52 → #ceb9c3`, density `0.00237 → 0.00493 → 0.00244`, hemi `1.91 → 1.13 → 1.87`, sun `3.22 → 0.64 → 3.13` entering and leaving the core.
- Render cost: +18–40 draw calls and +4–18 k triangles at sampled bridge/core positions (e.g. track 1 bridge 173→191 calls, track 6 core 135→160 calls).

## [9.0.0] — 2026-12-16

**WORLD TOUR 9.0 — GLOBAL ROAD, PHYSICS, COLLISION AND CLEARANCE PASS.** Fixes the recurring issues across all 12 circuits: lane paint and high-altitude road edges, the vertical-wall loop, 2D split dividers, scenery merging with the track, the car sinking on slopes, jumping through tunnel roofs, cars passing through concrete, and tight steering.

### Added

- **3D corridor clearance purge (`vrPurgeRoadObstacles`)** — after every circuit's environment is built, all small meshes and instanced props are tested against a dense 3D sampling of the real drivable ribbon (following bank, corkscrew sweep, loop inversion and bridge lift, plus a 2.35 m shoulder and 0.9 m safety pad). Any building, tree, rock, dune prop or concrete slab that touches the corridor is removed. Verified zero environment instances remain inside the corridor on all 12 circuits.
- **Drivable tunnel roofs** — tunnel roof is now a 6.4 m concrete slab with low parapets. Airborne cars that reach it from above land on the roof, bounce with restitution + horizontal friction + sparks, can settle and drive along it, then fall off the far edge under gravity. Cars inside the tunnel still hit the underside as a ceiling.
- **Concrete bridge parapets** — every sky bridge gets solid outer parapets and a pale concrete cap so high-altitude spans read as engineered roads rather than thin ribbons.
- **Side trusses on the apex loop** — twin tubular rails and struts follow both edges of the loop ribbon.

### Changed

- **Lane markings** — edge lines, lane dividers, centre dashes and double-amber lines now use a soft-edged, weathered paint texture with feathered alpha edges, wear nicks and 16× anisotropy instead of razor-sharp solid ribbons.
- **Apex loop shape** — span lengthened to 66–92 m with a 0.70 vertical compression and exact tangent frame, easing the entry into the climb; the loop skin is lighter and the ribbon carries coaster-style side trusses.
- **Split median** — replaced the two flat strips with an extruded concrete island: base plinth, sloped kerb walls, flat crown, inlaid cyan light strip and amber reflector studs. Median collision now accounts for island base width plus car half-width so bodywork clears the kerb.
- **Steering feel** — slower build/release smoothing (3.25 / 4.9 s⁻¹, 5.4 / 6.4 in drift), more linear input (|steer|^1.24), higher high-speed lock (0.58 → 0.68 rad/s), softer caster (4.4 → 3.6) and slightly lower grip (8.8 → 8.2). A 0.3 s tap at 60 m/s now moves 1.44 m vs 1.04 m in 8.0; a 1 s hold reaches 4.79 m vs 3.39 m.
- **Surface tracking** — grounded cars always rebuild their pose from the exact surface frame at the interpolated `s`; slope pitch and bank are no longer lagged or overridden by stale state. Air pitch is applied separately as an arc.
- **Chase camera** — added road-surface clearance on crests and steep grades so the camera cannot dip under the asphalt and hide the car.
- **Barrier contact** — the collision yaw kick now turns the nose away from the wall instead of into it, eliminating pinned/sideways cars after scrapes.
- **Terrain around stunts** — loop, corkscrew and wall-ride zones flatten the terrain to the base road elevation with a smooth rim; clearance decisions now use base road elevation (`by`) while bridge checks retain lifted ribbon height (`topY`).
- **Airborne containment** — lateral clamp while airborne tightened from `w + 1.6 m` to `w + 0.55 m`, keeping landings inside the guardrails.
- Title, subtitle and export filename read `WORLD TOUR 9.0` / `Volt-Rush-World-Tour-9.0.html`.

### Fixed

- Roads at high altitude no longer show razor-cut, aliased lane-line edges.
- The apex loop no longer reads as a flat vertical wall from the approach; it is a longer, stretched clothoid with visible truss structure.
- Buildings and terrain no longer merge with the banked / rotated / corkscrew road on any circuit (including Circuit 01's corkscrew building collision).
- Scenery on circuits 02–12 no longer sits on the track or blocks the view ahead.
- Cars can no longer leave the corridor and pass through poles, trees, buildings or other concrete; split medians are solid.
- Cars follow the road's up/down pitch and banking instead of sinking into slopes, and the chase camera stays above crests.
- Jumping onto a tunnel no longer teleports the car inside; it lands, bounces and drives on the concrete roof with gravity-driven motion.

### Verified

- Headless Chrome: zero console errors; autopilot finishes one-lap Time Trial and 9-rival Grand Prix on all 12 circuits; Elimination, Infected and Knockdown finish on sampled circuits.
- Tunnel roof jump test: lands at s≈2033 after two bounces, drives on the 6.4 m roof to the far edge, falls and lands 6.4 m lower.
- Steep-grade test: chassis pitch matches `atan(grade)` within 0.01 rad once settled, ground offset constant 0.012 m, camera stays 4–7 m above the car.

## [8.0.0] — 2026-12-15

**WORLD TOUR 8.0 — ENVIRONMENT OVERHAUL FOR CIRCUITS 02–12.** Every circuit after Neon Metropolitan now has a dense, biome-specific world outside the barriers: full street walls of architecture, layered forests, ground dressing, signature set pieces and sky life — all batched into the existing instanced pools. Circuit 01 keeps its original legacy city generator untouched.

### Added

- **Dense biome towns on circuits 02–12** — instanced architecture with real massing, roofs, cornices, storefronts, awnings, balconies, flower boxes, chimneys, neon signs and rooftop gear. Styles include Mediterranean villas and resort hotels (Azure Coast, World Tour coast), stepped adobe and western outposts (Crimson Canyon, World Tour canyon), snow-roofed chalets, alpine lodges and churches (Alpine Pass, World Tour Alps), Japanese machiya, multi-tier pagodas and shrine halls (Sakura Heights), domed oasis houses with wind towers (Solar Mirage), stilted polar research stations and geodesic domes (Arctic Pulse), monsoon stilt houses and tiered jungle temples (Emerald Monsoon), volcanic forges and dark towers (Obsidian Rift), and neon street walls, megatowers and monoliths (Midnight District, Eclipse Protocol).
- **New procedural facade materials** — plaster/stucco with shuttered windows and flower boxes, alpine timber with geranium boxes, machiya shoji lattice, and modular sci-fi/polar panels, plus extra glass facade variants and a neutral mottled foliage texture so per-instance colours stay saturated.
- **Layered vegetation and ground scatter** — broadleaf, cherry blossom, snow-laden pine, palm, bamboo, kapok, saguaro, dead tree, bush, flower, grass, rock, ice crystal, spire and igloo planters, with cheap distant variants for hillside forests.
- **Signature set pieces** — roadside sandstone arches and sculpted mesas/buttes, organised heliostat fields with glowing receiver towers, glowing lava falls, beach clubs and promenades, hillside pagodas, polar dome clusters and neon street planters.
- **Sky life** — striped hot-air balloons over scenic circuits, airships over city circuits, and flocks of birds/drones.
- **Terrain detail pass** — 17 radial columns (up from 12), smooth normals, neutral PBR detail maps (grass, sand, rock, ice, urban) and blended vertex colours instead of hard contour bands.
- **Embedded scenery sources** — `tools/apply-volt-rush-8.js` is self-contained with `tools/snippets/v8/` and reproduces `index.html` from the 7.0 build via 37 anchor-checked patches.

### Changed

- Front-row buildings keep a camera-safe setback (≥ 6.6 m from the road edge) so the cinematic trackside shot and chase camera stay outside facades.
- Existing landmark layers were trimmed or replaced where they overlapped the new towns: legacy Azure hotel boxes, Crimson stacked-cylinder mesas/hoodoos/arch/outpost, Alpine A-frames, Sakura shrine boxes, the entire legacy Solar Mirage prop loop, Arctic ice-cave arches and dome boxes, Monsoon ruin boxes, and World Tour canyon barrels.
- Legacy Sakura blossom trees and Monsoon kapok trees were thinned by half and low-poly sphere LODs introduced to keep vertex load down; Eclipse orbital rings are thinner and lighter.
- Title, subtitle and export filename read `WORLD TOUR 8.0` / `Volt-Rush-World-Tour-8.0.html`.

### Fixed

- **Terrain clipping across roads** — terrain vertices that land near a different section of the circuit are now clamped below that road, and prop/building grounding follows the same clamped height. This removes the green hillsides that previously cut across tight corners (most visibly on Sakura Heights).
- **Overlapping / floating legacy props** — broken canyon arches, solar receiver columns beside the road, ice-cave arches that filled the camera, and barrel-like World Tour canyon cylinders are gone; mesa and arch formations are embedded into sloped ground.
- **Floating foundation slabs** — building plinths now use biome-matched stone/earth/snow colours and follow terrain height.

### Performance

- Scenery is 100% instanced through the existing geometry/material pools: 103–362 draw calls per circuit (Circuit 01 baseline: 251) and 0.52–0.94 M triangles per circuit (Circuit 01 baseline: 0.43 M).
- Typical scene build is 2–6 s in headless Chrome (v7 baseline 1–2 s). GPU frame-rate spot checks on heavy circuits stayed within roughly 5–15% of the v7 baseline.
- No per-frame scenery updates, no new dynamic lights, no extra shadow casters and no new render passes.

### Verified

- Headless Chrome (hardware GPU), zero console errors on all 12 circuits.
- Autopilot one-lap finish on all 12 circuits in Time Trial and 9-rival Grand Prix (same finishing behaviour as 7.0).
- Six-shot cinematic tour and in-race chase-camera captures reviewed for every circuit 02–12; Circuit 01 generator path left untouched.
- `node tools/apply-volt-rush-8.js --dry` matches 37 anchors and reproduces byte-identical output (md5 `0e1be76819ade6276481acccb920f0b7` across `volt-rush/index.html`, root `index.html` and `Volt-Rush-World-Tour-8.0.html`).

## [7.0.0] — 2026-12-15

**WORLD TOUR 7.0 — PLANTED ROAD-HOLDING PHYSICS + CALMER STEERING + LOOP REBUILD.** Steering is progressive and speed-sensitive, grip assist keeps the car glued to curved roads and 360° stunts, the loop has real gravity and a new interior/exit camera, and collision spin-outs recover cleanly instead of leaving the car facing backwards.

### Added

- **Road-holding grip assist** — a self-aligning yaw torque near forward/backward alignment cancels ribbon rotation and damps small steering inputs. With no steering the car tracks any curve (and the corkscrew helix) at exactly the racing line; short taps change lane and self-centre.
- **World-relative steering model** — steering rotates the car in world space, road-frame rotation is subtracted, and tyre grip turns the velocity vector with the car's heading. Holding a small steering angle no longer throws the car sideways off curved roads.
- **Loop gravity** — inside the 360° loop gravity acts along the ribbon tangent (slows on the climb, accelerates on the descent) with a small momentum floor so a rolling car cannot stall inverted.
- **Stunt guide rails** — loop, corkscrew and banked wall-ride barriers now glide the car along the ribbon with a light speed scrub instead of a crash and yaw kick.
- **Loop interior / exit camera** — the camera orbits at the open centre of the loop through the inversion, then cuts to a front camera on the exit straight looking back up at the car descending. The loop ribbon can no longer block its own car.
- **Collision recovery** — after a rival takedown the player is steered back to face forward; chain hits during a wreck are suppressed and a single impulse is applied per contact window, so pile-ups cannot pump velocities or leave the car driving backwards.
- **Debug hooks** — `VRDebug.freeze()`, `hud()`, `curveAt(s)` and `probe()` for deterministic headless verification.

### Changed

- Steering smoothing is 4.5/s (6.5/s drifting), response is progressive (`|steer|^1.35`) and max yaw rate falls from 1.5 rad/s at low speed to 0.58 rad/s at high speed (drift ×1.28).
- Airborne jumps align the car with the road, bleed sideways drift and keep a gentle landing-line nudge; a slightly angled take-off lands straight.
- Barrier crashes only trigger when the car is actually moving into the wall; resting against a barrier no longer spins the car.
- Rival aggression is calmer (3.8–8 s cooldown, closer trigger range) and hard takedowns require a bigger impact.
- Title, subtitle and export filename read `WORLD TOUR 7.0` / `Volt-Rush-World-Tour-7.0.html`.

### Fixed

- **Car sliding off curved roads** — velocity no longer drifts outward on bends; a 4 s no-steer run through the Skyline Bay curves and the corkscrew stayed at lateral offset 0.00 m with 0 rad yaw error.
- **Over-sensitive steering** — at 60 m/s a 0.1 s tap now produces 0.012 rad yaw (0.04 m offset), a 0.25 s tap 0.046 rad (0.62 m), and a 0.35 s tap settles into a 3.4 m lane change with yaw returning to 0.
- **Loop upside-down / blocked view** — the car stays on the ribbon through the inversion with loop gravity and is always visible to the camera (verified at 25%, 45%, 62%, 70% and 80% of the loop).
- **Post-takedown spin-out** — rivals can still take the player down, but the player recovers facing forward and continues instead of being stuck at a barrier or driving backwards.
- **Collision pile-up explosions** — per-enemy hit cooldown, capped impulses and low-grip wreck behaviour keep lateral velocity bounded.

### Verified

- Headless Chrome + SwiftShader, zero console errors.
- Autopilot one-lap finish on all 12 circuits in Time Trial (max yaw 0 on every circuit) and in a 9-rival Grand Prix.
- All 12 circuits: ramp jumps 19.4 m apex / 2.22 s airtime, no unwanted air rotation, clean landing, curves aligned afterwards (up/forward dot ≥ 0.999, road clearance 0.012 m).
- Steering tests: 180° U-turn at yaw 3.12 rad, then 43 m/s backwards with lateral offset 3.85 m; driving backwards along 5 s of curves stays at lateral offset 0.00 m.
- Loop with full steering held: completes with max road fraction 0.57 and no air; banked wall ride with steering held completes; corkscrew and bank with no steering stay at offset 0.00 m.
- Elimination, Infected and Knockdown finish cleanly on circuits 01 and 02; track tour, skip and 3-shot countdown flow unchanged and passing.

## [6.0.0] — 2026-12-15

**WORLD TOUR 6.0 — CINEMATIC TOUR + FREE ROTATION + TAKEDOWNS.** Every race is now a single flying lap, civilian street traffic is gone from normal races, the track you pick gets an auto-playing cinematic tour, the grid gets a 3-second multi-shot countdown, cars rotate freely and can be driven backwards, mega ramps launch ~19 m high, and rivals can be shoved, spun out and wrecked — and they hit back.

### Added

- **Cinematic track tour** — choosing a circuit (or pressing START ENGINE) auto-plays a full-lap flythrough with six camera setups: aerial chase, trackside, heli orbit, low front, high sweep and chase plane. The overlay shows circuit name, description, length, turns, mega ramp count, grid size, live sector, progress bar and a `SKIP TO RACE` button. `ESC` returns to the garage; if left alone it rolls straight into the grid countdown.
- **3-second cinematic countdown** — three one-second shots (front-low hero, grid side dolly, crane drop behind the car) with letterbox bars, track/round title, live grid-cam label, progressive red start lights, and the 3-2-1 digits styled inside the frame beside the cars.
- **Free rotation and reverse** — heading is now a free yaw angle relative to the road. The car pivots at low speed, steers with real reverse geometry, can U-turn 180° at speed and then drive backwards down the circuit while the chase camera swings around behind its nose. Holding `S` at low speed engages reverse (`R` on the gear display).
- **Mega launch ramps** — two per circuit where the layout allows (one guaranteed), rising 5.2–6.2 m with trestle piers and a launch velocity of up to 26 m/s. At full speed the car reaches ~19.4 m above the road and stays airborne for ~2.2 s; `MEGA AIR` landing bonus added.
- **Car-to-car pushing, takedowns and retaliation** — oriented-box collision between the player and every rival, momentum transfer, side shoves, rear-end spins, rival-on-rival shunts, spark bursts, rival wreck states with tumble/spin and barrier bounces. Ramming a rival hard triggers `TAKEDOWN +9 NOS` and a results-screen takedown counter. On Sport/Expert rivals lean on the player and ram back; a hard hit triggers `TAKEN DOWN!`, spins the player, cuts speed and briefly reduces steering control.
- **Air barrel roll** — hold `Shift` in the air to roll a full 360°; the car completes the roll and lands upright. Steering in the air only nudges the landing line and never flips the car.

### Changed

- **One lap only** — Grand Prix, Elimination and Infected are now single-lap races; Sprint and Time Trial were already one lap. HUD lap counter, menu track info, next-circuit distance and reward text follow the one-lap rule.
- **Civilian traffic removed** — no basic street cars spawn in Grand Prix, Sprint, Time Trial, Elimination or Infected. The `TRAFFIC` settings toggle is gone. Knockdown keeps its 18 marked target vehicles because they are the mode objective, and the menu labels it `Knockdown · Traffic`.
- **Camera follows the car** — the chase camera now tracks the car's own heading through rotations and reverse driving, with a minimum-radius clamp so fast U-turns never cut through the car.
- Title, menu subtitle and export filename read `WORLD TOUR 6.0` / `Volt-Rush-World-Tour-6.0.html`.

### Fixed

- **Jump flip bug** — steering in the air no longer accumulates flat spins; a normal ramp jump holds the car's heading and lands straight. `airSpin` is reset on every landing and is no longer passed twice into the pose.
- **Post-jump rotation / sinking bug** — every car pose is rebuilt from a fresh surface frame (tangent + grade + bank, or stunt frame) through a quaternion basis, with no Euler-order or accumulated rotation state. After a jump, loop or spin-out, cars keep hugging road curves with zero stale rotation and never sink through the ribbon. Verified on all 12 circuits: worst up-vector dot 0.999+, worst forward dot 0.999+, minimum road clearance 0.012 m.
- **Speed mutations now respect the 2D velocity model** — barrier hits, hazards, gates, split median, roadblock smashes, boost pads and crashes scale the actual velocity vector, not just a display variable.
- **Reverse HUD** — speed readout uses absolute speed, tach/RPM and audio handle negative forward speed, and the gear box shows `R`.

### Verified

- Headless Chrome + SwiftShader, zero console errors throughout.
- Track tour auto-plays on circuit selection; `SKIP TO RACE` and natural roll-over both reach the countdown; `ESC` returns to the garage.
- Countdown captures show 3, 2 and 1 inside the frame beside the cars, progressive start lights, and `GO!` into the race.
- Free rotation + backwards driving: yaw 3.2 rad, then 35+ m/s with `s` decreasing from 204.6 m to 168.5 m; reverse gear reaches −22 m/s with `R` on the HUD.
- All 12 circuits: ramp jump apex 19.4 m, 2.22 s airtime, 0 rad unwanted yaw/roll with a mid-air steering pulse, clean landing, aligned curves after landing.
- All 12 circuits finish an autopilot one-lap race in Time Trial and in a 9-rival Grand Prix; rival takedowns and one rival-on-player takedown + recovery occurred during the runs.
- Elimination, Infected and Knockdown finish cleanly on circuits 01 and 02 under the one-lap rule; normal modes spawn 0 traffic, Knockdown spawns 18 targets.
- Desktop (1280×720) and mobile portrait (430×900) layouts checked for tour, countdown and menu.

## [5.0.0] — 2026-12-15

**WORLD TOUR 5.0 — STUNT REBUILD + LANE CHALLENGE + ALTITUDE UPDATE.** The rotated-lane geometry that produced the wedge-shaped loop and funnel corkscrew is gone, replaced by a compact clothoid loop and an elevated 360° helix. Six more vehicles, slalom gate sequences on every circuit, and 3–4 long sky bridges per circuit with roughly doubled altitude.

### Added

- **Six more vehicles (15 total)** — each with its own body shape and hardware, available in the garage and used by opponents:
  - **KITSUNE GT** (B, 2,600 CR) — tuner coupe, tall rear wing, hood vent, side canards.
  - **MONSOON RX** (B, 2,900 CR) — rally hatch, roof scoop, four-lamp light pod, mud flaps.
  - **DUNE RAPTOR** (C, 1,800 CR) — exposed-cage buggy, big tyres, roof light bar, tall wing.
  - **ORBIT GT3** (A, 4,400 CR) — GT racer, swan-neck wing, splitter endplates, dive planes, hood vents, diffuser.
  - **SOLSTICE SPYDER** (A, 5,400 CR) — open roadster, low screen, twin roll hoops, speedster fairings.
  - **AETHER X** (S+, 24,000 CR) — prototype hypercar, full-width wing, shark fin, splitter, canards, centre exhausts.
- **Slalom gate sequences (all 12 circuits)** — 3-gate zig-zags (lane A → neighbour B → lane A again, 27 m apart) spread around the lap, plus standalone gates between them. 13–22 gates per circuit. Overhead `SLALOM · THREAD THE OPEN LANE` gantries mark each sequence; gates now carry warning cones and a beacon strip.
- **Real lane markings** — lane dividers are drawn at the actual lane boundaries for 3-, 4- and 5-lane widths, and circuits 05–12 run a solid double-amber centre line for two-way traffic.
- **Sky-bridge deck gear** — boost pads, nitro and slalom gates now appear on bridge decks, so elevated spans are part of the racing line.
- **Longer, taller bridge programme** — 3 spans per circuit (4 on circuits of 6 km+), up to 640 m long, with lifts up to ~36 m. Longest two spans get suspension towers. Bridges now have twin under-deck steel girders, cross beams every 16 m and glowing fascia edge lines.
- **Higher, deeper altitude** — segment-circuit elevation multipliers raised to 1.9–2.15×; circuit 01 gains an elevated skyline ridge profile (about 0 m to +38 m above the bay, flat at the start). Total vertical range is now roughly 60–150 m per circuit before bridges.
- **Debug hooks for testing** — `VRDebug.setQuality()`, `setAutoRender()`, `autopilot()`, `draw()`, `canvas()`, `frameAt()`, and camera/hero/altitude fields in `VRDebug.status()`.

### Fixed

- **Loop geometry (the wedge in the screenshot).** The old loop added a small R=11 m circle to a 130 m base straight, which smeared the ribbon into a giant wedge and blocked the view. The new loop integrates a clothoid in the vertical plane of the straight, starts and exits exactly on the base centreline, narrows to 46% inside the loop, and carries steel cross-ties. Loop length is now 54–66 m.
- **Corkscrew geometry (the funnel).** The rolled ribbon was replaced by a true 360° elevated helix: the road turns a full circle in plan, sweeps out sideways, climbs a smooth 12 m arch and rejoins the same straight. It is banked up to 24° into the turn, supported by twin piers, and never rolls the car upside down.
- **Rotated-lane physics.** Gravity on the helix uses a softened bank gain and a light centring force; the loop applies no lateral curvature force; barrier and shoulder penalties on stunt ribbons stay muted.
- **Loop chase camera.** The camera now rides the ribbon 7 m behind the car and 2.8 m off the deck, with a world-up horizon and a target aimed along the loop's own up vector. It stays inside the loop on the climb, shows the inverted car at the top, and frames the descent instead of drifting ahead or sitting under the overhang.
- **Oncoming traffic respawn.** Respawned traffic keeps to its own side of the road instead of reappearing in the player's lanes facing the wrong way.
- **Gate collision at speed.** Gate hits now use segment crossing between physics steps, so they cannot tunnel at high speed.
- **AI and traffic gate avoidance.** Both pick the open lane that clears the whole slalom ahead; traffic lane changes stay on their side of the road.
- **Save migration.** `VR_VEHICLE_COUNT` is 15 and existing saves are padded to 15 owned entries; the new cars do not silently lock.
- **Garage numbering.** `PERFORMANCE DIVISION / 15` now pads correctly past 9.
- **Car disposal.** Wheel geometries on the chassis group are disposed when a car is removed.
- **Favicon 404** — added an inline empty icon; a clean load now has zero failed requests.
- **Export / download.** `DOWNLOAD GAME` now produces `Volt-Rush-World-Tour-5.0.html` (verified: ~2.09 MB self-contained blob).

### Changed

- Bridge lift ramps use a gentler constant grade (about 12.5–13.5%) while still reaching ~36 m on the 640 m spans.
- Gates may sit on bridges; tunnel, split, loop, helix, bank and ramp zones still stay clear.
- Title, menu subtitle and export filename read `WORLD TOUR 5.0`.

### Verified

- Headless CDP + SwiftShader: all 12 circuits build and finish an autopilot Sprint with traffic on, zero console errors, all four signature stunts completed on every circuit.
- All 15 vehicles selectable; six new cars visually checked in the garage.
- Elimination, Infected and Knockdown finish cleanly with autopilot on circuit 04.
- Export button click captured a 2,093,965-byte `text/html` blob named `Volt-Rush-World-Tour-5.0.html`.

## [4.0.0] — 2026-12-14

**ELEVATION UPDATE.** Rotated-lane physics rebuilt, sky bridges on every circuit, six new vehicles, and lanes that have to be read.

### Added

- **Sky bridges (all 12 circuits)** — two or three long elevated spans per circuit (260–540 m, 12–34 m above the terrain), planned on the calmest stretches that are clear of every other set piece. Each span has a deck slab, edge fascia and twin piers down to the ground; the tallest span on every circuit gets **suspension towers, main cables and hangers**. Spans may pass over another piece of road, but only with real deck clearance (>= 9 m). Overhead `SKY BRIDGE` gantry.
- **Six new vehicles** (9 total), each a genuinely different body archetype lofted from its own shape function:
  - **KURO RS** (C, 900 CR) — hot hatch, roof rails and spoiler.
  - **TITAN HAULER** (C, 1200 CR) — pickup with an open bed and roll bar.
  - **NOMAD 4X4** (B, 1500 CR) — off-roader with bull bar, roof rack, light bar and tailgate spare.
  - **STRATOS V8** (B, 2200 CR) — muscle car with hood scoop, side pipes and ducktail.
  - **APEX F1** (S, 12000 CR) — open-wheel formula with front/rear wings, side pods, halo and exposed wheels.
  - **SPECTRE EV** (S+, 16000 CR) — low hypercar with tail fin, active wing and canards.
  - Opponents now draw from the whole roster instead of the first three models.
- **Lane system** — traffic holds real lanes (`vrLaneCount` / `vrLaneX`), signals with a blinker before moving over, runs faster in the outer lanes, and gets out of the player's way when caught from behind. Traffic never drives into a closed lane.
- **Oncoming traffic** on circuits 05–12 (Grand Prix / Sprint) — left-hand lanes run against the player. Head-on contact costs speed instead of paying out; an oncoming near miss pays double (`+6 NOS`). An `ONCOMING TRAFFIC` warning fires when a car closes inside 95 m.
- **Lane gates** — 2–10 solid striped barriers per circuit that close a lane, in staggered pairs the player has to read and thread. AI steer around them.
- **Bigger altitude** — segment-circuit elevation is scaled per circuit (x1.30–x1.50), so peaks and valleys are deeper and grades steeper over long distances. Circuit 01 keeps its frozen 2.0 profile.

### Fixed

- **Rotated-lane physics.** The 360° corkscrew was rolling a 17 m ribbon around its own centreline, which renders as a giant funnel rather than a corkscrew, and the camera aimed at a road surface that had already rotated away. The ribbon is now **narrowed to 50% inside the zone**, the roll is **eased in and out**, and the chase camera aims along the car's own tangent.
- **Gravity on rolled surfaces.** Lateral gravity is now projected onto the rolled road plane with a per-zone gain: the 58° wall ride balances near 180 km/h instead of pinning the car to the inside barrier and grinding it to a halt, and the corkscrew pulls gently instead of not at all. Barrier contact and shoulder friction are muted on rotated surfaces.
- **Export / download.** `DOWNLOAD GAME` now always hands over the complete current game as one self-contained HTML file. Previously the button only worked on builds that still had to inline Three.js and otherwise just displayed `OFFLINE`.
- **Save migration** — `owned` is padded to the full vehicle roster, so an existing save does not silently lock the new cars.

### Changed

- Traffic count raised from 8–12 to 14 (18 in Knockdown).
- Menu stat bars scale with the faster cars instead of overflowing.
- Title and menu version read `WORLD TOUR 4.0`.

### Tooling

- `tools/apply-volt-rush-4.js` — the patch set, with anchor assertions and CRLF-safe matching.
- `tools/vr-shot.mjs` — headless CDP driver (screenshots, input, state polling, console-error capture).
- `VRDebug.load(track, opts)`, `VRDebug.garage(car)`, `VRDebug.unlock()` and `VRDebug.status().bridges` for automated playtests.

## [3.2.0] — 2026-12-14

**LIVING TRACK UPDATE.** Split routes, civilian traffic, tunnels, moving hazards and three new race modes.

### Added

- **Split routes (all 12 circuits)** — one per circuit, placed on the longest clean corner. The road widens up to 4.6 m around a raised median with a glowing top edge, and the inside lane is **physically shorter**: an `s`-advance lane scale (`1 − x·curvature`) converts lateral position into real distance, so the inside line has genuine lap-time value. Touching the median at speed costs a crash. AI commit to a side for the duration of the split. Overhead `SPLIT ROUTE · INSIDE = SHORTER` gantry.
- **Civilian traffic** — 8–12 procedurally coloured cars on every circuit (12 in Knockdown), cruising at 15–26 m/s in weaving lanes, lapping with the player and respawning ahead when far behind. They take launch ramps, fade out with distance, and appear as grey squares on the minimap.
  - **Traffic Down** — rear-end a slower car at ≥8 m/s for `+10 NOS`, `+5 CR` and a counted knockdown.
  - **Near Miss** — pass within 1.5 m at >25 m/s for `+3 NOS`.
  - Toggleable in Settings (`TRAFFIC: ON/OFF`), automatically disabled in Time Trial, Elimination and Infected.
- **Tunnels (all 12 circuits)** — a 88–126 m portal structure with concrete side walls, a roof, dark portal frames every 10 m, a lit ceiling strip and two腔 point lights. Airborne cars are clamped under the 5.05 m ceiling, so you cannot ramp through the roof.
- **Moving hazards** — two sliding striped barriers per circuit that sweep across the road on a sine timer with flashing beacons; contact triggers a crash and a 28% speed loss.
- **Three new race modes** in the mode selector, driven by a single `director` state machine:
  - **Elimination** — 3 laps, 8 cars, last place drops every 15 s. First wave is delayed to 20 s and a grace window protects the player from being dropped on the opening wave (the grid starts at the back). HUD shows the countdown and cars remaining; results show survivors.
  - **Infected** — 8 cars, one carrier. The rear-most rival is tagged first (never the player off the line), infection spreads on contact within 4.2 m, the carrier gains +9 speed and infinite nitro, a 30 s carrier timer wrecks the car and re-tags the field, and the player wins by surviving.
  - **Knockdown** — 12 traffic cars, 120 s, 10 knockdowns to win. Ends on target or timeout, pays per knockdown, and locks lap-based finishing off.
- **Mode-specific HUD** — `#modeStatus` line under the lap timer showing elimination countdown/cars left, infection carrier or countdown, and knockdown progress. Turns red while you are the carrier.
- **Director debug surface** — `VRDebug.status().director`, `splits`, `tunnels` and `nearestTraffic()`.

### Changed

- **Enemies commit to a split side**, so both lanes are used and the median is not a wall across the field.
- **Enemies and traffic use the same lane-scale `s` advance** as the player, so inside lines are faster for everyone.
- **Eliminated cars** are skipped by AI separation, ranking, minimap dots and results; `player.rank` ignores them.
- **`finishRace(reason)`** now takes a reason so Elimination/Infected can distinguish victory from elimination.
- **Mode-aware menu** — the circuit card shows the correct distance and format per mode (laps, Time Trial, or 2 MIN KNOCKDOWN).

### Fixed

- **Mode fairness on the opening wave** — the player always starts last on the grid, which made Elimination instantly eliminate them and Infected instantly tag them. Both now stage a delayed first wave and protect the player's first wave.
- **Results layout** — the knockdown line no longer collides with the reward row.
- **`gamepad`/traffic cleanup** — traffic meshes are removed with the enemy set on race restart and garage return.

### Known issues

- Split routes are a widened single corridor with a median rather than two independent splines; the length advantage comes from the lane scale, not a separate centreline.
- Traffic does not avoid the player or each other, so it can bunch at a shared lane target.
- Tunnels are procedurally placed and may visually overlap a distant flyover on the longest circuits.

## [3.1.0] — 2026-12-14

**STUNT TRACK UPDATE.** Asphalt 8-inspired set-piece geometry on all 12 circuits, with airborne stunts, pickups and destructibles. Applied directly to `index.html`.

### Added

- **Four signature stunt zones on every circuit**, planned deterministically on clean straights/corners:
  - **Apex Loop** — a full 360° inversion (a stretched vertical loop) with a dedicated point light and cyan edge glow.
  - **Corkscrew** — the road rotates a full 360° around the racing line; violet edge glow.
  - **225° Wall Ride** — a long corner lifted up to 7.2 m and banked to 58°, producing a steep banked curve; amber edge glow.
  - **Big Air** — a 2.9 m launch kicker that throws the car into a ballistic arc.
- **Airborne vehicle physics** — takeoff from ramps, gravity arc, reduced air steering, flat spins (steer) and barrel rolls (drift), clean landing detection.
- **Stunt scoring and HUD** — AIR timer panel, `LOOP COMPLETE`, `CORKSCREW`, `WALL RIDE`, `BIG AIR`, `360 SPIN` and `BARREL ROLL` awards paid in credits and nitro; stunt total added to the results screen.
- **Track pickups and hazards** — glowing blue nitro bottles (+38 nitrous), cyan boost pads (+30 nitro and a speed kick), and striped `ROADBLOCK` barriers that smash for +15 CR and nitro.
- **Stunt gantries** — readable `APEX LOOP`, `CORKSCREW`, `BIG AIR` and `BANKED CURVE` overhead signs before every set-piece.
- **`UNLOCK ALL TRACKS`** control in Settings, and the first three circuits are now open on a fresh save.

### Changed

- **Loop-aware chase camera** — uses the road's full 3D frame, a height that adapts to the inversion, and a tangent-relative target so the car stays in frame through the loop.
- **AI vehicles** take the same launch ramps with a short airborne hop and smash roadblocks, so they never teleport off the lip.
- **`placeCar()`** now builds its orientation from the road frame in stunt zones, so player, AI and ghost cars all invert correctly.
- **Camera, terrain and scenery** use the base centreline (`vrBasePointAt`) so hillsides do not grow through a loop; a 55 m clearing is blended around each loop.

### Fixed

- **Circuit 03 / circuit 08 race freeze** — `WTupdate()` unconditionally read `WTwater.material.uniforms.time`; Crimson Canyon and Solar Mirage use a sand `MeshStandardMaterial` with no uniforms, so the animation loop threw every frame and the race never began. Guarded.
- **Water shader compile failure** — the `tonemapping_fragment` / `colorspace_fragment` includes were emitted mid-line and rejected by the shader preprocessor. Now emitted on their own lines.
- **Shared stunt textures disposed on circuit change** — pad, sign, hazard and glow textures are registered in `vrGlobalTextures` and survive `disposeWorld()`.
- **Locked circuit feedback** — selecting or starting a locked circuit now shows `FINISH CIRCUIT NN TO UNLOCK` instead of silently doing nothing.

### Known issues

- The loop camera uses a high top-down framing on the descending side of the inversion; functional, but a future pass could blend it into a smoother roll.
- The 225° Wall Ride is a floating banked ribbon with no support structure underneath.
- Split routes / true shortcut branches and traffic are researched but not yet implemented.

## [3.0.0] — 2026-12-14

World Tour 3.0 upgrade applied via `tools/apply-volt-rush-3.js` (47 verified anchor/range patches against commit `91e1d8a`), preserving single-file offline `index.html`, embedded Three.js r160 `LIB`, Circuit 01 (`Neon Metropolitan`), and all 2.0 vehicles, modes, and features.

### Added

- **Segment-based C¹ track engine (circuits 02–12)** — explicit `straight`, `corner`, and `chicane` segments integrated into closed Suzuka-style single-crossing figure-8 loops (11.5–15.0 m flyover clearance) with `C^1` curvature continuity, Hermite elevation splines (`±8.0 m` on 02 → `±38.0 m` on 12), corner banking (`2.3°` on 02 → `8.0°` on 12), monotonic minimum corner radius (`120.0 m → 28.5 m`), monotonic corner density (`1.82 → 5.87 /km`), `±0.00%` signed curvature balance, `maxRun <= 2`, and variable road width (`17–18 m` straights narrowing to `11–12 m` tight corners).
- **Post-race progression & `#nextCircuit` flow** — primary `NEXT CIRCUIT` button on `#finish` (`Enter` advances, `Esc` returns to garage), optional auto-advance countdown ring after 1.5 s delay (cancelled on pointer/key input, default off in Settings), progressive circuit unlock (`completed` + `bestPos` in save `version: 3`), and a `WORLD TOUR COMPLETE` finale screen + one-time `25,000 CR` Winner's Circle bonus on Circuit 12.
- **Bespoke environments & shared procedural PBR textures (circuits 02–12)** — per-circuit terrain landforms, sky horizon silhouettes (including aurora on Arctic Pulse and solar corona on Eclipse Protocol), 3D mountain profiles, custom animated floor shaders (water, Sahara sand/mirage, Obsidian Rift molten lava, Eclipse Protocol neon cyber-grid), cached global canvas `map`/`bumpMap` textures, enhanced windowed/storefront facades, and >=6 exclusive instanced prop types per circuit (`02..12`) placed with flyover-aware road clearance and terrain grounding.
- **Performance overlay (`#vrPerf`)** — toggleable in Settings showing rolling-median/p95 frame time, FPS, physics substeps/alpha, DPR scale, shadow state, draw calls, and triangle count.

### Changed

- **Smoothness & camera pipeline** — 120 Hz physics-to-render `alpha` interpolation for player and AI (`prevS`/`prevX`/`prevYaw`/`prevWheel`), 1 m Catmull-Rom curve lookup (`STEP = 1.5` render road + Catmull-Rom `point()`), analytic spline `grade(s)` with damped pitch smoothing, `dt`-normalized low-frequency camera shake applied jointly to camera position and target, shadow camera light-space texel snapping (`52/1536`) with tight frustum (`near = 12, far = 96`), rolling-median adaptive quality governor with hysteresis (`>19.0 ms` step-down, `<14.2 ms` recovery), explicit `dt <= 0.05` & excess-accumulator drop policy, `camera.near = 0.22`, and `polygonOffset` on coplanar road decals.
- **Chassis & camera roll** — vehicle body roll combines road banking and smoothed lateral load; camera roll derives from the same source.
- **Curvature-adaptive look-ahead & enemy LOD/fade** — camera target clamps inside variable road bounds and pulls toward tight corners; opponents fade cleanly over `-55 m` to `+380 m` instead of popping in/out.
- **Per-frame HUD numerics & throttled minimap** — speed/nitro/gear/rank/timer update every rendered frame while minimap redraw stays throttled (~22 Hz).
- **Explicit save migration (`version: 3`)** — forwards 2.0 saves safely and unlocks through `max(existing record index + 1)`.

### Fixed

- **Ghost `localStorage` key mismatch** — `loadGhost()` now reads `voltWorldTourGhost-...` matching `finishRace()` (with fallback read from legacy `voltGhost-...`).
- **Countdown sector label** — `#wtSector` initializes during `startRace()` and refreshes cleanly during countdown.
- **`visibilitychange` pause hygiene** — resets held keys, suspends WebAudio, resets `previous`/`accumulator`, and pauses cleanly on background tab hide.
- **Ghost cloned materials disposal** — `removeCar()` disposes cloned ghost materials without disposing shared geometries/textures.

## [2.0.0] — 2026-12-13

World Tour 2.0. Sculpted vehicles, a tabbed garage, six new circuits, and a dynamic time-of-day system. Applied by `tools/apply-world-tour-2.js` across 37 verified patches.

### Added

- **Six new circuits**, bringing the total to 12. Each has its own route profile, elevation model, sector names, grip and AI-pace modifiers, and reward scaling:
  - Sakura Heights (5160 m) — blossom avenues, torii gates
  - Solar Mirage (5520 m) — solar reflector fields, desert towers
  - Arctic Pulse (5880 m) — ice spires, illuminated glacier arches
  - Emerald Monsoon (6240 m) — rainforest, rain
  - Obsidian Rift (6720 m) — volcanic canyon, lava glow
  - Eclipse Protocol (7320 m) — neon megastructures
- **Instanced landmark scenery** for the new circuits, batched by material and drawn as `InstancedMesh`.
- **Sculpted parametric bodywork** replacing the flat polygon panels — continuous lofted surfaces for the body, fenders, wheel arches, fascia, glass canopy, and roof. Distinct profiles for all three vehicles.
- **Vehicle detail pass** — LED daytime running blades, rear light signatures, carbon splitter, diffuser fins, side inlets, hood vents, mirrors, titanium exhausts, door seams.
- **Tabbed garage** — RACE / GARAGE / SETTINGS panes replace the single scrolling panel. Removes the scrollbar and duplicated car name.
- **Dynamic time of day** — Auto (dynamic cycle), Day, Sunset / Evening, Night. A three-phase sky shader blends day, evening and night cubemaps in a single pass instead of swapping textures.
- **Round progress indicator** with a six-bar difficulty readout.
- **FPS counter** toggle, persisted.
- **Higher rewards** on advanced circuits (+7.5% per circuit beyond the original six).

### Changed

- Sky generation now builds three sky textures at once and blends them on the GPU; fog, ambient, sun, rim light and tone-mapping exposure all interpolate between the three palettes.
- Night lighting is no longer hardcoded to Midnight District — it applies to any circuit at night.
- Garage camera pulled back and raised, with slower auto-rotation.
- Wheel tessellation and spoke count increased.
- Biome and terrain selection now maps extended circuits onto a compatible base environment instead of falling through.

### Fixed

- Bounded the fixed-size district name table so circuits beyond index 5 cannot index out of range.
- Sky texture disposal now disposes all three phase textures rather than one.

### Known issues

- The side inlet and front intake panels are flat quads on the body surface and read as black stickers rather than recessed ducts.
- The front grille assembly protrudes noticeably ahead of the nose.
- Rear wheel arches sit slightly proud of the tyres.
- The rear wing reads as a thin plank on minimal supports.
- Sector label shows the World Tour default during the countdown, until racing begins.

## [1.0.0] — 2026-12-13

First versioned release. The complete game is a single self-contained `index.html`.

### Added

- **Six circuits** — Neon Metropolitan (4000 m), Azure Coast (4400 m), Crimson Canyon (4650 m), Alpine Pass (4800 m), Midnight District (4200 m), and the 6500 m World Tour.
- **Three vehicles** with distinct handling profiles — AERON GT (Class A, starter), VORTEX R (Class S, 3500 cr), ZENITH X (Class S+, 8500 cr).
- **Three race modes** — Grand Prix (3 laps, 10-car grid), Sprint (1 lap), Time Trial (solo, ghost replay).
- **Nine AI opponents** with difficulty scaling, overlap separation, and rubber-banding.
- **Driving model** — steering, grip, drift with slip angle, nitro boost, slipstream draft, and a damage system.
- **Ghost replay** — lap telemetry recorded and replayed as a translucent car.
- **Garage** — buy and unlock cars, eight body paints, persistent credits.
- **Race economy** — earnings scaled by mode, finishing position, and difficulty.
- **Three camera modes** — chase, close chase, hood.
- **Full UI** — loading screen, main menu, garage, race HUD with speed/gear/lap/position/nitro/damage/minimap, pause, results, settings.
- **Mobile support** — on-screen touch controls, responsive layout, safe-area handling.
- **Adaptive performance** — device-pixel-ratio clamping and two quality tiers.
- **Procedural world** — buildings, roads, terrain, vegetation, and props generated at runtime; no external models or textures.
- **Synthesised audio** — engine and effect sound generated with WebAudio; no audio files.
- **Save migration** — credits and owned cars imported from the earlier `voltRushApexSave1` save.
- **Offline by design** — Three.js r160 embedded as a base64 module; zero network requests at runtime.

### Notes

- Requires a WebGL 2 capable browser.
- Progress is stored in `localStorage` and is per-browser, per-device.

## Circuit 03 · Crimson Canyon expansion

- Lap extended from 4.65 km to 10.17 km. The original lap is unchanged up to 4.33 km, then forks into two new districts and rejoins the home straight.
- Devil's Throat Deep: zigzag dive into a new chasm (about -112 m), turquoise river, Copper Ghost Mine.
- Thunderbird Skyway: stacked switchback highways, summit at about +216 m, Eagle's Nest spiral with a split route, corkscrew, three extra ramps and four half-road barrel-roll ramps.
- Decorative highways with moving trucks, mine railway with steam train, natural arches, balloons and condors.
- Canyon records and ghosts are keyed `-v2` because the lap length changed.
- Source: `tools/snippets/crimson-expansion.js`; re-inject with `node tools/apply-crimson-expansion.mjs`.
