import { readFileSync } from 'node:fs';
const t = readFileSync('tools/vr-shot.mjs', 'utf8').split(/\r?\n/);
const seg = t.slice(198, 216).map((l, i) => `${i + 199}:${l.trim()}`).join(' | ');
const s = +(process.argv[2] || 0);
console.log(seg.slice(s, s + 85));
