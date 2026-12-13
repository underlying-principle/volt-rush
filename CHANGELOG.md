# Changelog

All notable changes to VOLT RUSH are recorded here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions follow [SemVer](https://semver.org/).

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
