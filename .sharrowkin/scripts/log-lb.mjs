import { readFileSync, writeFileSync, appendFileSync, renameSync } from 'node:fs';
appendFileSync('.sharrowkin/goal.md',
`- Playgama leaderboards (season best) — src/leaderboards.ts (board vr-best, score=1e6-ms, setScore/getEntries fail-soft), shell wiring in src/App.tsx (launch snapshots racedRef; message handler submits new personal bests on home/advance; Tour panel shows season best + platform leader), public/playgama-bridge-config.json leaderboards mapping via .sharrowkin/scripts/add-lb-config.mjs. Experiment: npm run build pass; npx tsc --noEmit clean; node tools/check-audio-settings.mjs AUDIO_SETTINGS_SCORE=12/12 held; browser: shell + CAREER panel render, api.playgama.com blocked only in isolated browser (bridge fails soft locally by design). -> kept\n`, 'utf8');
const p = '.sharrowkin/goal.json';
const j = JSON.parse(readFileSync(p, 'utf8'));
j.experiments = j.experiments || [];
if (!j.experiments.some((e) => (e.idea || '').includes('leaderboard')))
  j.experiments.push({ idea: 'Playgama leaderboards: season-best board vr-best wired into shell', result: 12, kept: true });
j.current = 'Next: measured rendering/loading/frame-time bottlenecks (plan item 6)';
const tmp = p + '.tmp';
writeFileSync(tmp, JSON.stringify(j, null, 2) + '\n');
renameSync(tmp, p);
console.log('journal appended; goal.json experiments:', j.experiments.length);
