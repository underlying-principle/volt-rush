# Volt Rush goal
Continue replacement audio, verify Playgama requirements, research current Asphalt 8, improve evidenced gameplay/controls/graphics/depth/loading/performance gaps; preserve playability and document remaining gaps without claiming AAA parity.

## Fixed measure and baseline
Command: `node tools/check-audio-settings.mjs`
Metric: passed audio-settings acceptance cases out of 12 (higher is better).
BASELINE before runtime changes: 7/12. Production baseline: `npm run build` passed, 17.34 s; index 419.76 kB, gzip 199.67 kB. Build time is diagnostic, not goal score.
Target: 12/12. This metric is intentionally a narrow correctness gate, not a game-quality score.
Done when: 12/12 AND replacement audio integrated/licensed, primary Playgama and Asphalt research documented, prioritized gameplay/performance work verified, production build and desktop/mobile gameplay checked. Numeric target alone does not complete the goal.

## Honest measure
The 12 cases are explicit development acceptance cases, not a training/test benchmark. No data split or hidden-data claims. All cases may inform changes. Reserve final independent browser acceptance (fresh platform storage, intentional mute persistence, platform pause/ad lifecycle and race return) until final delivery; do not use that acceptance as unseen evidence if it guides further changes. No held-out score measured yet.

## Best
7/12 with `node tools/check-audio-settings.mjs`.

## Current experiment
Missing storage is not intentional silence → validate type and nonempty string before numeric conversion → pending → pending.

## Decisions and evidence
- Actual entry point is Vite/React, src/main.tsx; PROJECT_CONTEXT.md and COMPARISON.md contain stale architecture claims.
- tools/build_audio.py describes the replacement set but public/audio still contains the old set; no loops.json found in indexed workspace. Historical 45-file claims are not current proof.
- Preserve all existing assets until replacement files and licenses are verified.
- No extra backend, accounts or payment scope introduced.

## Ranked next work
1. Locate replacement source/output assets, validate provenance, integrate manifest loop bounds and new event mappings.
2. Verify audio pause/resume, lifecycle resource cleanup and platform storage behavior.
3. Fetch primary Playgama requirements and current Asphalt listings; record date/version uncertainty.
4. Establish real gameplay/loading/frame-time diagnostics and prioritize observed bottlenecks.
5. Improve highest-impact evidenced controls/progression/presentation gaps, then final independent acceptance.
