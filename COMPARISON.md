# Volt Rush: World Tour comparison

Imported the runtime, UI and public assets from underlying-principle/volt-rush at 9517e9ab0f6bf55d34ca924c96a274238d11b7de. Counts below use the executable game rather than the older README.

| Area | Asphalt 8 at launch (2013) | Current advertised Asphalt 8 | Volt Rush in this build |
|---|---|---|---|
| Vehicles | 47 cars | 300+ licensed cars and bikes | 20 vehicles; eight paints; acceleration, braking and nitro efficiency tuning, three levels each |
| Courses | Nine locations, reversed routes and alternate paths | 75+ tracks | 14 original circuits, including two point-to-point routes; no new reversed layouts |
| Progression | 180 events | Recurring Cups, World Series and racing passes | 294 medal slots (14 routes × 7 modes × 3 difficulties), not 294 unique authored events. One-time 350 CR per medal tier. |
| Stunts | Flat spins and barrel rolls | Aerial tricks and drifting | Brake in air for flat spins; hold drift for rolls. Combine for bonus credits. Includes road inversions, raised bridges and loops. |
| Competition | Local and online multiplayer | Competitive multiplayer and seasonal rankings | AI, local ghosts and a shared asynchronous top ten for Time Trial. No live multiplayer. Times are client-reported, not competition-verified. |
| Art | Mobile 3D environments, dynamic crashes | Licensed models, customization, varied environments | WebGL, original artwork and geometry, circuit-specific roughness, edge deposits, reflectors, lighting and traction. No claim of measured image-quality or frame-rate parity. |

## What changed

The original single-page launcher is hosted by Next.js. Career, vehicle progress and ghosts remain browser-local per origin. Best Time Trial entries use PostgreSQL and a browser cookie. Changing domains does not transfer local saves. Race setup exposes surface type, quality and day cycle. New Drift Rush places 11–12 targets per circuit away from authored stunts and gaps. Scoring requires active drifting within the turquoise strips. New road finishes layer over the original circuit shaders; Ultra increases the road strip subdivision. The Sakura Heights terrain no longer references an undefined variable.

## Evidence and limits

- [Gameloft retrospective](https://www.gameloft.com/blog/players/eight-years-at-the-top-asphalt-8-airborne): launch cars, events, modes and physics.
- [2013 launch coverage](https://www.macrumors.com/2013/08/22/asphalt-8-airborne-launches-for-ios-with-new-physics-engine-and-47-cars/) and [CNET review](https://www.cnet.com/reviews/asphalt-8-airborne-review/): locations, tricks and routes.
- [Gameloft's Google Play listing](https://play.google.com/store/apps/details?id=com.gameloft.android.ANMP.GloftA8HM&hl=en): current advertised catalog and services. Counts change over time.

This is a feature comparison based on published descriptions, not a side-by-side benchmark or texture audit. Remaining production work includes unique new vehicles and routes, bikes, avatar and livery editing, seasonal events, authoritative multiplayer, stronger result verification and device-specific profiling. No Asphalt assets were imported.
