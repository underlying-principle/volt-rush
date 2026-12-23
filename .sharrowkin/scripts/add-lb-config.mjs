import { readFileSync, writeFileSync } from 'node:fs';
const p = 'public/playgama-bridge-config.json';
const j = JSON.parse(readFileSync(p, 'utf8'));
j.leaderboards = [{ id: 'vr-best', isMain: true }];
writeFileSync(p, JSON.stringify(j, null, 2) + '\n');
console.log('leaderboards added:', JSON.stringify(j.leaderboards));
