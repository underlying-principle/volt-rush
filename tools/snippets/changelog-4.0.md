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
