// Merge this turn's goal records into goal.json/goal.md without dropping history.
import { readFileSync, writeFileSync, renameSync, appendFileSync, statSync } from 'node:fs';

const jp = '.sharrowkin/goal.json';
const mp = '.sharrowkin/goal.md';
const g = JSON.parse(readFileSync(jp, 'utf8'));
g.experiments = Array.isArray(g.experiments) ? g.experiments : [];

const add = (e) => {
  if (!g.experiments.some(x => (x.idea || '').slice(0, 40) === e.idea.slice(0, 40))) g.experiments.push(e);
};

// kind=check entries: diagnostic numbers, never counted as the goal's best.
add({ idea: 'census: ~961k tris/frame, 265-301 draw calls at 1280x720 q1', result: 0.3, kept: false, kind: 'check' });
add({ idea: 'q1 dynamic-res governor (3-rung, shadows-safe) — SwiftShader timing noise-bound', result: 0.1, kept: true, kind: 'check' });

g.current = 'next perf idea: distance-cull roadside dressing by measured tri groups';
g.best = Math.max(typeof g.best === 'number' ? g.best : 0, 0.3);

writeFileSync('.sharrowkin/goal.next.json', JSON.stringify(g, null, 2));
renameSync('.sharrowkin/goal.next.json', jp);

const log = `
## 2026-12-23 — perf turn 3: q1 governor + scene census
- idea: VRDebug scene census -> experiment: in-race census via harness -> measured: ~961k tris/frame rendered, 265-301 draw calls; buckets by material type only (geometry/material names empty) -> kept (diagnostic; kind=check).
- idea: Perf-tier dynamic resolution (q1 governor, 3-rung DPR ladder base*[1,.72,.55], shadows never re-enabled, vrGovStep reset on tier change) -> experiment: fps-run harness x1 + govcheck -> measured: 0.1 fps / p95 38.1s vs warmup-run 0.3 / 13.3s; run-to-run noise band on identical scene is 101.7-183.3s (1.8x), so timing cannot rank it; 5 clean boots/races after the edit (no console errors), tsc clean -> kept on code-level guarantees: no-op when fast (med<33.4ms never calls vrApplyQuality), zero shadow re-enable path at q1; live engagement NOT verified (HUD class injection did not survive race-boot iframe swap; VRDebug.gov() getter added for future runs).
- engine surface: VRDebug.sceneCensus() (tri census by nearest named ancestor), VRDebug.gov() (step/dpr/quality/med).
- next idea (ranked): distance-cull top tri groups (roadside dressing) on weak-GPU path; then loading budget re-measure.
`;
appendFileSync(mp, log);
console.log('goal.json experiments:', g.experiments.length, '| best:', g.best, '| current:', g.current);
console.log('goal.md bytes:', statSync(mp).size);
