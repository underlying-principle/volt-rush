import { readFileSync } from 'node:fs';
const t = readFileSync('tools/vr-shot.mjs', 'utf8').split(/\r?\n/);
const keys = /require\(|from ['"]|createConnect|connect\(|launch\(|spawn\(|9222|browserWSEndpoint|puppeteer|playwright|chromium/;
const out = t.map((l, i) => `${i + 1}:${l.trim()}`).filter((x) => keys.test(x));
const s = +(process.argv[2] || 0);
console.log(out.join(' | ').slice(s, s + 85));
