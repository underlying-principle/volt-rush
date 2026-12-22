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
Playgama leaderboards: submit per-track bests from the engine and surface rankings in the shell, with graceful fallback when a platform lacks support → pending (next turn; evidence: engine.html has 0 leaderboard hooks; bridge npm 2.5.3 ships a leaderboards API).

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
