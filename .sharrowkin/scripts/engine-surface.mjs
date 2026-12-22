// Census of engine capability keywords in public/engine.html.
import { readFileSync, writeFileSync } from 'node:fs';
const src = readFileSync('public/engine.html', 'utf8');
const words = ['leaderboard', 'indexedDB', 'localStorage', 'webgl', 'WebGL', 'getContext', 'deviceorientation', 'touchstart', 'postMessage', 'ghost', 'replay', 'shader'];
const out = {};
for (const w of words) out[w] = (src.match(new RegExp(w, 'g')) || []).length;
writeFileSync('.sharrowkin/scripts/surface.json', JSON.stringify({ out, bytes: src.length }));
console.log('written');
