# Volt Rush — release review

Baseline: underlying-principle/volt-rush at 518b3484e1878b67f82c0ccddae98157051008a1. This workspace carries the playable React frontend, engine and public assets, not the entire repo history. The current implementation is a WebGL game, not a native console build. The older README understates the current engine's vehicle and mode counts.

## Positioning

Start with a free playable web demo and measure demand before setting a premium price. The strongest pitch is **one continuous race from underground lava roads to suspended highways**, backed by vertical, inversion-heavy routes and the off-world finale. Show that traversal in actual gameplay footage, not only menu art. There is no player cohort, sales history, wishlist conversion or hardware performance data here from which to estimate unit sales.

## Benchmark: comparable mechanics, not a sales forecast

- [Forza Horizon 5 — Festival Playlist](https://forza.fandom.com/wiki/Forza_Horizon_5/Festival_Playlist): rotating events, championships and rivals give players repeat goals. This version adds one rotating Sport trial, a daily credit award and 5% ghost pace splits. The schedule and rewards are local; there is no shared leaderboard, server validation, licensed fleet or equivalent live-service scope.
- [Asphalt Legends — Career](https://gameloft.helpshift.com/hc/en/15-asphalt-legends/section/190-career-mode/): race objectives award flags and open new events. Volt Rush keeps tracks open to avoid gating the best routes. Career now displays clears, medals, current-car times and a one-time all-track reward. Its next milestone should be handcrafted multi-objective events that use the signature ramps and environments, not simply more tracks.

## Before charging for it

1. **Rights and provenance.** Check commercial redistribution rights, attribution, derivative-model restrictions, vehicle likeness, fonts, music and texture sources. Start with the adapted Ferrari model identified in `public/model-credits.txt`. Replace any asset that cannot be cleared. Menu illustrations are not gameplay screenshots.
2. **Validate the driving experience.** Blind-test new players on Neon Metropolitan and a shorter route. Log time to first control, voluntary retries, fall segments, camera discomfort, lap completions, and second-session returns with consent. Separate keyboard, gamepad and touch cohorts. Test whether a shorter starter track or optional recovery mode improves completion without taking away the high-risk route.
3. **Profile real devices.** Measure cold load, frame time p50/p95/p99, memory after ten track switches and a 30-minute thermal run. Target 16.7 ms frames for a 60 fps profile and a stable 33.3 ms fallback. Test physical controllers and controller-only menu navigation, low vision, remapping, vibration, reduced motion, safe areas, suspend/resume, storage failure, audio interruption and corrupted saves. No such hardware targets are certified here.
4. **Platform gates.** For a PC store, prepare a distributable, offline and cloud-save tests, build/update pipeline, crash reporting, localized UI and store trailer. Mobile needs real-device touch, thermal and lifecycle QA. Console releases require approved platform SDKs, account integration, certification and platform-specific testing. Do not use browser-local rewards or times as trusted competitive data.

## Verification

Run `node --test tests/racing.test.mjs`, `npx tsc --noEmit` and `npm run build`. The regression file runs the embedded scoring and ghost routines with mocked browser and audio services. It is not a rendering benchmark. Manual acceptance: earn a medal, retry, compare the ghost, buy an upgrade, reload and check persistence. Finish the final track first on a fresh profile; the championship should not be awarded. Clear the remaining tracks in any order and verify the 25,000 CR bonus is awarded once.
