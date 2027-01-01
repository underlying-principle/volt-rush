// Splices tools/snippets/monsoon-canopy/*.js (Circuit 10 expansion) into
// public/engine.html. Safe to re-run: the marked block is replaced in place.
//   node tools/apply-monsoon-canopy.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const file = new URL('../public/engine.html', import.meta.url);
const dir = new URL('./snippets/monsoon-canopy/', import.meta.url);
const BEGIN = '/* VR_MC_BEGIN */';
const END = '/* VR_MC_END */';

let html = readFileSync(file, 'utf8');
const body = readdirSync(dir).filter((f) => f.endsWith('.js')).sort()
  .map((f) => readFileSync(new URL(f, dir), 'utf8').trimEnd()).join('\n\n');
const block = `${BEGIN}\n${body}\n${END}\n`;

const start = html.indexOf(BEGIN);
if (start >= 0) {
  html = html.slice(0, start) + block + html.slice(html.indexOf(END) + END.length).replace(/^\r?\n/, '');
} else {
  const anchor = 'function vrCompileTrack(';
  const at = html.indexOf(anchor);
  if (at < 0) throw new Error('anchor not found: ' + anchor);
  html = html.slice(0, at) + block + html.slice(at);
}
writeFileSync(file, html);
console.log('monsoon canopy applied', body.length, 'chars');
