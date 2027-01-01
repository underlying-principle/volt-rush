// Injects the Circuit 09 "Arctic Overdrive" modules into public/engine.html.
// Safe to re-run: the block between the markers is replaced in place.
import fs from 'node:fs';

const file = new URL('../public/engine.html', import.meta.url);
let html = fs.readFileSync(file, 'utf8');
const crlf = html.includes('\r\n');
if (crlf) html = html.replaceAll('\r\n', '\n');

const BEGIN = '/* VR_AP_BEGIN */\n', END = '/* VR_AP_END */\n';
const read = name => fs.readFileSync(new URL('./snippets/' + name, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const block = BEGIN + read('arctic-overdrive.js') + read('arctic-overdrive-world.js') + END;

if (html.includes(BEGIN)) {
  html = html.slice(0, html.indexOf(BEGIN)) + block + html.slice(html.indexOf(END) + END.length);
} else {
  const anchor = 'function vrCompileTrack(){';
  if (html.split(anchor).length !== 2) throw new Error('anchor not found exactly once');
  html = html.replace(anchor, () => block + anchor);
}
if (crlf) html = html.replaceAll('\n', '\r\n');
fs.writeFileSync(file, html);
console.log('Arctic Overdrive applied.');
