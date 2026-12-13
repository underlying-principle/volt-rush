# Changelog

All notable changes to VOLT RUSH are recorded here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions follow [SemVer](https://semver.org/).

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
