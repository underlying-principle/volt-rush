// Splices tools/snippets/obsidian-forge/*.js (Circuit 11 expansion) into
// public/engine.html. Safe to re-run: the marked block is replaced in place.
//   node tools/apply-obsidian-forge.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const file = new URL('../public/engine.html', import.meta.url);
const dir = new URL('./snippets/obsidian-forge/', import.meta.url);
const BEGIN = '/* VR_OR_BEGIN */';
const END = '/* VR_OR_END */';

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
console.log('obsidian forge applied', body.length, 'chars');
