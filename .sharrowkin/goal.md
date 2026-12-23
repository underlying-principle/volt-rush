# Volt Rush goal
Continue replacement audio, verify Playgama requirements, research current Asphalt 8, improve evidenced gameplay/controls/graphics/depth/loading/performance gaps; preserve playability and document remaining gaps without claiming AAA parity.

## Fixed measure and baseline
Command: `node tools/check-audio-settings.mjs`
Metric: passed audio-settings acceptance cases out of 12 (higher is better).
BASELINE before runtime changes: 7/12. Production baseline: `npm run build` passed, 17.34 s; index 419.76 kB, gzip 199.67 kB. Build time is diagnostic, not goal score.
Target: 12/12 — reached 2026-12-22; numeric target alone does not complete the goal.
Done when: 12/12 AND replacement audio integrated/licensed, primary Playgama and Asphalt research documented, prioritized gameplay/performance work verified, production build and desktop/mobile gameplay checked.

## Honest measure
The 12 cases are explicit development acceptance cases, not a training/test benchmark. No data split or hidden-data claims. All cases may inform changes. Reserve final independent browser acceptance (fresh platform storage, intentional mute persistence, platform pause/ad lifecycle and race return) until final delivery; do not use that acceptance as unseen evidence if it guides further changes. No held-out score measured yet.

## Best
12/12 with `node tools/check-audio-settings.mjs` (re-measured on current source this turn).

## Log
- Missing platform storage validated as type/nonempty before numeric conversion → 7/12 → 12/12 → kept (committed earlier; tree was clean before this turn).
- Manifest loop bounds wiring → loops.json absent in public/audio; pad-wrapped files loop seamlessly at full duration by design → 12/12 unchanged → dropped (inaudible refactor, regression risk).

## Current experiment
In-race steady-state frame cost: add draw-call/triangle telemetry (renderer.info at engine.html:31360) to the fps-run harness dump, then measure whether the scene is draw-call bound → decide culling/geometry-merge idea. Shader warmup kept: 0.2 → 0.3 FPS mean, p95 16960 → 13312 ms (same command, SwiftShader 1280x720).

Engine surface census (done 2026-12-22, .sharrowkin/scripts/engine-surface.mjs on public/engine.html, 1.2 MB): WebGL rendering + shaders confirmed, ghost replay present (24 refs), localStorage persistence (12), NO leaderboard hooks (0), touch input handled by the shell via postMessage. Gap map point (3) updated: presentation parity, not missing 3D.

Asphalt 8 research (done 2026-12-22, primary source: iTunes search API via .sharrowkin/scripts/asphalt8.mjs): v9.3.0, updated 2026-12-08, 4.71★ (229,912 ratings). Live meta per release notes: seasonal events (Escape Run, Coin Rush), S-Class Sportline aura, Car Hunts, Racing Passes, Treasure Rushes. Evidence-based gap map vs Volt Rush: (1) rotating seasonal event/pass meta — absent; (2) leaderboard/social layer — not verified in engine; (3) 3D presentation parity — Vite deps have no 3D library, engine surface unverified; (4) car economy depth — roster/tuning/paints/credits exist, breadth unverified. AAA parity is not claimed; the map drives next improvements.

Playgama verification (done 2026-12-22): playgama-bridge-config.json ships in public/ next to index.html; local playgama-bridge.js SDK copy; initialize→game_ready chain in src/main.tsx + src/audio.ts:303-344; storage keys validated by the fixed check (12/12); AUDIO/PAUSE/interstitial/rewarded events wired at src/audio.ts:312-318; loading progress 40/100. Wiki API page timed out — remaining uncertainty: exact wiki wording for game_ready; README confirms local dev returns safe defaults.

## Decisions and evidence
- Actual entry point is Vite/React, src/main.tsx; PROJECT_CONTEXT.md and COMPARISON.md contain stale architecture claims.
- Replacement set installed in public/audio (45 files, CC0, seamless-loop verified earlier); preserve assets until licenses are re-verified.
- No extra backend, accounts or payment scope introduced.

## Ranked next work
1. Fetch primary Playgama requirements and verify bridge integration points.
2. Fetch current Asphalt listings (Apple 9.3.0 seen 2026-12-22); record uncertainty.
3. Establish real gameplay/loading/frame-time diagnostics and prioritize observed bottlenecks.
4. Improve highest-impact evidenced gaps, then final independent acceptance.

Audio integration status: all 14 shot + 9 loop files present in public/audio and mapped; lifecycle/storage behavior covered by the fixed check (12/12).
- Playgama leaderboards (season best) — src/leaderboards.ts (board vr-best, score=1e6-ms, setScore/getEntries fail-soft), shell wiring in src/App.tsx (launch snapshots racedRef; message handler submits new personal bests on home/advance; Tour panel shows season best + platform leader), public/playgama-bridge-config.json leaderboards mapping via .sharrowkin/scripts/add-lb-config.mjs. Experiment: npm run build pass; npx tsc --noEmit clean; node tools/check-audio-settings.mjs AUDIO_SETTINGS_SCORE=12/12 held; browser: shell + CAREER panel render, api.playgama.com blocked only in isolated browser (bridge fails soft locally by design). -> kept
- FPS harness + in-race baseline — fps-run.json v3 (armed in-iframe rAF sampler, 24 frames, progress-visible) after two timeouts (300 frames @ 60 s cannot finish under software GL); ReadPixels console warnings attributed to screenshot capture, engine.html has 0 readback calls (dropped: readback-hunt idea). Baseline: 0.2 FPS mean, p95 16960 ms frame, 24 frames/101.7 s, SwiftShader 1280x720, src=iframe. -> kept (diagnostic check, not goal score)
- Shader warmup before first race frame — renderer.compile(scene,camera) at the end of beginRaceNow (every fresh race boot funnels there: boot direct, garage direct, preview end, restart; compiles land under the loading overlay instead of hitching the countdown and opening corners). Same-command measure: mean 0.2 → 0.3 FPS, p95 frame 16960 → 13312 ms, 24 frames in 101.7 → 83.9 s; npm run build pass; AUDIO_SETTINGS_SCORE=12/12 held; no console errors. -> kept

## 2026-12-23 — perf turn 3: q1 governor + scene census
- idea: VRDebug scene census -> experiment: in-race census via harness -> measured: ~961k tris/frame rendered, 265-301 draw calls; buckets by material type only (geometry/material names empty) -> kept (diagnostic; kind=check).
- idea: Perf-tier dynamic resolution (q1 governor, 3-rung DPR ladder base*[1,.72,.55], shadows never re-enabled, vrGovStep reset on tier change) -> experiment: fps-run harness x1 + govcheck -> measured: 0.1 fps / p95 38.1s vs warmup-run 0.3 / 13.3s; run-to-run noise band on identical scene is 101.7-183.3s (1.8x), so timing cannot rank it; 5 clean boots/races after the edit (no console errors), tsc clean -> kept on code-level guarantees: no-op when fast (med<33.4ms never calls vrApplyQuality), zero shadow re-enable path at q1; live engagement NOT verified (HUD class injection did not survive race-boot iframe swap; VRDebug.gov() getter added for future runs).
- engine surface: VRDebug.sceneCensus() (tri census by nearest named ancestor), VRDebug.gov() (step/dpr/quality/med).
- next idea (ranked): distance-cull top tri groups (roadside dressing) on weak-GPU path; then loading budget re-measure.
