import { readFileSync } from 'node:fs';
const t = readFileSync('tools/vr-shot.mjs', 'utf8').split(/\r?\n/);
const seg = t.slice(193, 200).map((l, i) => `${i + 194}:${l.trim()}`).join(' | ');
const s = +(process.argv[2] || 0);
console.log(seg.slice(s, s + 85));
