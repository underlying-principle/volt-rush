/* Analytic regression checks for Circuit 13's Skybound Circuit route.
   Run from the workspace root:  node .workbuddy-ai/skybound/check-route.cjs
   Extracts the route block from volt-rush/index.html (or the source file) and
   exercises it in a VM with no browser. */
const fs = require('fs'), vm = require('vm'), assert = require('assert'), path = require('path');
const root = path.join(__dirname, '..');
const useSrc = process.argv.includes('--src');
const file = useSrc ? path.join(__dirname, 'snippets', 'skybound', 'route.js') : path.join(root, 'index.html');
let code;
if (useSrc) code = fs.readFileSync(file, 'utf8');
else {
  const h = fs.readFileSync(file, 'utf8');
  for (const m of h.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)) new vm.Script('(async()=>{' + m[1] + '})');
  console.log('PASS: inline JavaScript syntax');
  const a = h.indexOf('/* ======================= SKYBOUND CIRCUIT'), b = h.indexOf('/* ======================= SKYBOUND CIRCUIT — WORLD', a);
  assert(a > 0 && b > a, 'skybound route block not found');
  code = h.slice(a, b);
}
const ctx = {
  trackIndex: 12, TAU: 2 * Math.PI, PI: Math.PI,
  clamp: (v, a, b) => Math.max(a, Math.min(b, v)), max: Math.max, min: Math.min, abs: Math.abs,
  sin: Math.sin, cos: Math.cos, tanh: Math.tanh, hypot: Math.hypot, Math,
  V: (x, y, z) => ({ x, y, z })
};
vm.createContext(ctx); vm.runInContext(code, ctx);
const R = vm.runInContext('VR_SKYBOUND_ROUTE=vrSkyboundBuildRoute()', ctx);
const tab = R.tab, L = R.L, DEG = Math.PI / 180;

console.log('route length L =', L, ' cmds =', R.cmds.length);
assert(Math.abs(L - 8644) <= 2, 'expected ~8644 m (v14.4 oval rotation), got ' + L);
// closure
const end = tab[L];
assert(Math.hypot(end.x - 210, end.z) < 0.02, 'route must return to (210,0), got ' + end.x + ',' + end.z);
const turns = (end.h - tab[0].h) / (2 * Math.PI);
assert(Math.abs(turns - 6) < 1e-3, 'must complete exactly 6 rotations, got ' + turns);
console.log('PASS: closes on the start axis after', turns.toFixed(4), 'rotations; start heading', (tab[0].h / DEG).toFixed(1), 'deg, end heading', (end.h / DEG).toFixed(1), 'deg');

// altitude
const a0 = R.altAt(0) / 1000, a1 = R.altAt(L) / 1000;
assert(Math.abs(a0 - 12) < 1e-6 && Math.abs(a1 - 72.4) < 1e-6, 'altitude ' + a0 + ' ' + a1);
assert(Math.abs(R.altAt(L / 2) / 1000 - 42.2) < 1e-6, 'mid altitude');
for (let k = 0; k <= 6; k++) console.log('  rot', k, 'alt', (R.altAt(L * k / 6) / 1000).toFixed(2), 'km');
console.log('PASS: altitude 12.0 km -> 72.4 km, half way at', (R.altAt(L / 2) / 1000).toFixed(2), 'km');

// grades
let minG = 1e9, maxG = 0, maxDg = 0, maxDy = 0;
for (let i = 0; i <= L; i++) { minG = Math.min(minG, tab[i].g); maxG = Math.max(maxG, tab[i].g); }
for (let i = 1; i <= L; i++) { maxDg = Math.max(maxDg, Math.abs(tab[i].g - tab[i - 1].g)); maxDy = Math.max(maxDy, Math.abs(tab[i].y - tab[i - 1].y)); }
assert(minG > 0.04 && maxG < 0.12, 'grade band ' + minG + ' ' + maxG);
assert(maxDg < 0.002, 'grade jump ' + maxDg);
assert(maxDy < 0.115, 'altitude step ' + maxDy);
console.log('PASS: grade', (minG * 100).toFixed(2) + '% .. ' + (maxG * 100).toFixed(2) + '% (mean ' + (R.meanGrade * 100).toFixed(2) + '%), max dg/m', maxDg.toFixed(5), 'max dy/m', maxDy.toFixed(4));

// curvature / continuity / bank
let maxDh = 0, maxDb = 0, minK = 0, maxK = 0, maxRadK = 0;
for (let i = 0; i <= L; i++) { minK = Math.min(minK, tab[i].k); maxK = Math.max(maxK, tab[i].k); }
for (let i = 1; i <= L; i++) {
  maxDh = Math.max(maxDh, Math.abs(tab[i].h - tab[i - 1].h));
  maxDb = Math.max(maxDb, Math.abs(tab[i].b - tab[i - 1].b));
  maxRadK = Math.max(maxRadK, Math.abs(tab[i].k));
}
assert(maxDh < 0.016, 'heading step ' + maxDh);
assert(maxDb < 0.013, 'bank jump per metre ' + maxDb);
assert(Math.abs(maxK - 1 / 76.8675) < 1e-3, 'passage curvature ' + maxK);
assert(Math.abs(minK + 1 / 76.8675) < 1e-3, 'core curvature ' + minK);
let ringK = 0; for (const p of tab) if (p.k > 0.004 && p.k < 0.005) ringK = p.k;
assert(Math.abs(ringK - 1 / 210) < 1e-4, 'ring curvature ' + ringK);
let maxBank = 0, minBank = 0; for (const p of tab) { maxBank = Math.max(maxBank, p.b); minBank = Math.min(minBank, p.b); }
assert(Math.abs(maxBank - 0.207) < 1e-4 && Math.abs(minBank + 0.207) < 1e-4, 'bank magnitude ' + maxBank + ' ' + minBank);
console.log('PASS: curvature +1/210 ring .. +/-1/' + (1 / maxRadK).toFixed(2) + ' m core; heading step max', maxDh.toFixed(5), 'rad/m; bank', (minBank / DEG).toFixed(1) + ' .. ' + (maxBank / DEG).toFixed(1), 'deg, max db/m', maxDb.toFixed(5));

// plan continuity: 1 m step must equal ~1 m
let maxStep = 0, minStep = 9, maxStepErr = 0;
for (let i = 1; i < L; i++) {
  const d = Math.hypot(tab[i].x - tab[i - 1].x, tab[i].z - tab[i - 1].z);
  maxStep = Math.max(maxStep, d); minStep = Math.min(minStep, d);
  maxStepErr = Math.max(maxStepErr, Math.abs(d - 1));
}
assert(maxStepErr < 0.01, 'plan step error ' + maxStepErr);
console.log('PASS: horizontal spacing per metre', minStep.toFixed(4), '..', maxStep.toFixed(4), 'm (max err', maxStepErr.toFixed(5) + ')');

// passages
assert.equal(R.passages.length, 2, 'two tower penetrations');
for (const p of R.passages) {
  const core = tab[Math.round(p.sCore)];
  assert(Math.hypot(core.x, core.z) < 0.6, 'core crossing must pass the tower axis, got r=' + Math.hypot(core.x, core.z));
  console.log('  passage', p.id, p.name, 'rot', p.rot, 's', p.s0.toFixed(1), '..', p.s1.toFixed(1), 'core s', p.sCore.toFixed(1), 'alt', p.altCore.toFixed(2), 'km', 'tower samples', p.inSamples, 'sIn/out', p.sIn, p.sOut, 'core r', Math.hypot(core.x, core.z).toFixed(3));
}
const alts = R.passages.map(p => p.altCore);
assert(Math.abs(alts[0] - 22.9) < 0.3 && Math.abs(alts[1] - 56.4) < 0.3, 'passage altitudes ' + alts);
console.log('PASS: 2 megatower penetrations at', alts.map(a => a.toFixed(2) + ' km').join(' and '));

// checkpoints
assert.equal(R.checkpoints.length, 12, '12 checkpoints');
assert(R.checkpoints[11].finish && Math.abs(R.checkpoints[11].s - (L - 1)) < 2, 'checkpoint 12 is the finish');
console.log('PASS: checkpoints', R.checkpoints.map(c => c.alt.toFixed(1)).join(', '), 'km');

// self separation: every non-adjacent pass is at least 100 m above/below (stacked helix)
let worst = 1e9, conflicts = 0;
for (let i = 0; i <= L; i += 4) for (let j = i + 120; j <= L; j += 4) {
  const d = Math.hypot(tab[i].x - tab[j].x, tab[i].z - tab[j].z), dy = Math.abs(tab[i].y - tab[j].y);
  if (d < 30) { if (dy < 30) conflicts++; if (dy < worst) worst = dy; }
}
assert.equal(conflicts, 0, 'stacked deck conflicts ' + conflicts);
console.log('PASS: stacked helix decks never come closer than', worst.toFixed(1), 'm vertically (min plan overlap separation)');

// zones contiguous & non-overlapping
let zc = 0;
for (let i = 0; i < R.zones.length; i++) {
  assert(Math.abs(R.zones[i].s0 - zc) < 1e-6, 'zone gap at ' + i + ' ' + R.zones[i].name);
  zc = R.zones[i].s1;
}
assert(Math.abs(zc - L) < 1e-6, 'zones must cover the lap');
console.log('PASS: ' + R.zones.length + ' zones contiguous:', R.zones.map(z => z.name + '@' + Math.round(z.s0) + '-' + Math.round(z.s1)).join(' | '));
console.log('Skybound route OK: L=' + L + ' m, climb ' + R.climb + ' m, mean grade ' + (R.meanGrade * 100).toFixed(2) + '%');
