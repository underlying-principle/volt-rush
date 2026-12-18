/* Analytic regression checks for Circuit 14's Xenothyr route (VOLT RUSH 14.0).
   Run from volt-rush/:  node tools/check-xenothyr.cjs [--src]
     --src  test tools/snippets/xenothyr/route.js directly
     (default) extract the Xenothyr route block from index.html and also
     syntax-check every inline <script> in the built page. */
const fs = require('fs'), vm = require('vm'), assert = require('assert'), path = require('path');
const root = path.join(__dirname, '..');
const useSrc = process.argv.includes('--src');
const file = useSrc ? path.join(__dirname, 'snippets', 'xenothyr', 'route.js') : path.join(root, 'index.html');
let code;
if (useSrc) code = fs.readFileSync(file, 'utf8');
else {
  const h = fs.readFileSync(file, 'utf8');
  for (const m of h.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)) new vm.Script('(async()=>{' + m[1] + '})');
  console.log('PASS: inline JavaScript syntax');
  const a = h.indexOf('/* ======================= XENOTHYR — ROUTE (v14)');
  const b = h.indexOf('/* ======================= XENOTHYR — SYSTEMS (v14)', a);
  assert(a > 0 && b > a, 'xenothyr route block not found');
  code = h.slice(a, b);
}
const ctx = {
  TAU: 2 * Math.PI, PI: Math.PI,
  clamp: (v, a, b) => Math.max(a, Math.min(b, v)), max: Math.max, min: Math.min, abs: Math.abs,
  cos: Math.cos, sin: Math.sin, sqrt: Math.sqrt, hypot: Math.hypot, Math, console,
  V: (x, y, z) => ({ x, y, z })
};
vm.createContext(ctx); vm.runInContext(code, ctx);
const R = vm.runInContext('vrXnRoute()', ctx);
const tab = R.tab, L = R.L, DEG = Math.PI / 180;

console.log('route length L =', L, ' m  | regions', R.regions.length, '| zones', R.zones.length, '| checkpoints', R.checkpoints.length, '| gates', R.phaseGates.length);
assert(L > 11000 && L < 12500, 'length band ' + L);
assert.equal(R.regions.length, 6, 'six districts');
assert.equal(R.checkpoints.length, 18, '18 checkpoints');
assert(R.checkpoints[17].finish, 'checkpoint 18 is the finish');
assert(Math.abs(R.checkpoints[17].s - L) < 2, 'finish sits on the end of the route: ' + R.checkpoints[17].s);

/* ---- frames: orthonormal + 1 m spacing ---- */
let orthoErr = 0, maxStep = 0, stepErr = 0;
for (let m = 0; m <= L; m++) {
  const p = tab[m];
  orthoErr = Math.max(orthoErr,
    Math.abs(p.rx * p.fx + p.ry * p.fy + p.rz * p.fz), Math.abs(p.rx * p.ux + p.ry * p.uy + p.rz * p.uz), Math.abs(p.fx * p.ux + p.fy * p.uy + p.fz * p.uz),
    Math.abs(Math.hypot(p.rx, p.ry, p.rz) - 1), Math.abs(Math.hypot(p.ux, p.uy, p.uz) - 1), Math.abs(Math.hypot(p.fx, p.fy, p.fz) - 1));
  if (m > 0) {
   const q = tab[m - 1]; const d = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
   // v14.3: launch-ramp take-off lips are intentional cliffs (same as circuits 01-12)
   const lip = (R.ramps || []).some(r => m >= r.s0 - 1 && m <= r.s1 + 1) || (R.inv && m >= R.inv.s0 - 2 && m <= R.inv.s1 + 2);
   if (!lip) { maxStep = Math.max(maxStep, d); stepErr = Math.max(stepErr, Math.abs(d - 1)); }
  }
}
assert(orthoErr < 2e-3, 'frame orthonormality ' + orthoErr);
assert(stepErr < 0.01, '3D step error ' + stepErr);
console.log('PASS: frames orthonormal (max err ' + orthoErr.toExponential(2) + '), 3D spacing per metre max ' + maxStep.toFixed(4) + ' m (err ' + stepErr.toFixed(4) + ')');

/* ---- Dimensional Fold: one full 360-degree road-frame inversion ---- */
let uMin = 1, uMax = -1;
for (let s = Math.round(R.roll.s0); s <= Math.round(R.roll.s1); s++) { uMin = Math.min(uMin, tab[s].uy); uMax = Math.max(uMax, tab[s].uy); }
const turn = (tab[Math.round(R.roll.s1)].roll - tab[Math.round(R.roll.s0)].roll) / DEG;
assert(R.roll.len === 420, 'fold length ' + R.roll.len);
assert(uMin < -0.9 && uMax > 0.9, 'fold must pass through full inversion: uy ' + uMin + ' .. ' + uMax);
assert(Math.abs(turn - 360) < 3, 'fold turn ' + turn);
console.log('PASS: Dimensional Fold s ' + R.roll.s0.toFixed(0) + '..' + R.roll.s1.toFixed(0) + ' (' + R.roll.len + ' m) turns ' + turn.toFixed(2) + ' deg, frame up.y ' + uMin.toFixed(3) + ' .. ' + uMax.toFixed(3));

/* ---- v14.3: second 180°+180° full inversion + two mega launch ramps ---- */
let iMin = 1, iMax = -1;
for (let s = Math.round(R.inv.s0); s <= Math.round(R.inv.s1); s++) { iMin = Math.min(iMin, tab[s].uy); iMax = Math.max(iMax, tab[s].uy); }
assert(R.inv.len >= 180 && R.inv.len <= 260, 'inversion length ' + R.inv.len);
assert(iMin < -0.9 && iMax > 0.9, 'inversion must pass through full upside-down: uy ' + iMin + ' .. ' + iMax);
assert((R.ramps || []).length === 2, 'two launch ramps');
console.log('PASS: full inversion s ' + R.inv.s0 + '..' + R.inv.s1 + ' (' + R.inv.len + ' m, 180+180 deg non-linear), frame up.y ' + iMin.toFixed(3) + ' .. ' + iMax.toFixed(3) + ', ramps ' + R.ramps.map(r => r.s0 + '-' + r.s1 + ' h' + r.height).join(', '));

/* ---- Planetary Machine Core: exact helix around the reactor ---- */
let rmin = 1e9, rmax = 0;
const h0 = Math.round(R.core.s0), h1 = Math.round(R.core.s1);
const y0 = tab[h0].y, y1 = tab[h1].y;
for (let s = h0 + 4; s <= h1 - 4; s++) {
  const p = tab[s], r = Math.hypot(p.x - R.core.cx, p.z - R.core.cz);
  rmin = Math.min(rmin, r); rmax = Math.max(rmax, r);
}
const helixLen = R.core.s1 - R.core.s0;
assert(Math.abs(rmin - 170) < 0.05 && Math.abs(rmax - 170) < 0.05, 'helix radius ' + rmin + ' ' + rmax);
assert(Math.abs(helixLen - 2 * Math.PI * 170) < 12, 'helix length ' + helixLen);
assert(Math.abs((y1 - y0) - 165) < 0.5, 'helix climb ' + (y1 - y0));
console.log('PASS: reactor helix s ' + R.core.s0.toFixed(1) + '..' + R.core.s1.toFixed(1) + ' (' + helixLen.toFixed(1) + ' m) radius ' + rmin.toFixed(3) + '..' + rmax.toFixed(3) + ' m, climb ' + (y1 - y0).toFixed(1) + ' m around (' + R.core.cx + ', ' + R.core.cz + ')');

/* ---- districts + zones contiguous ---- */
let zc = 0;
for (let i = 0; i < R.zones.length; i++) { assert(Math.abs(R.zones[i].s0 - zc) < 1e-6, 'zone gap at ' + i + ' ' + R.zones[i].name); zc = R.zones[i].s1; }
assert(Math.abs(zc - L) < 1e-6, 'zones cover the route');
let rc = 0;
for (let i = 0; i < R.regions.length; i++) { assert(Math.abs(R.regions[i].s0 - rc) < 1e-6, 'region gap at ' + i); rc = R.regions[i].s1; }
assert(Math.abs(rc - L) < 1e-6, 'regions cover the route');
console.log('PASS: districts', R.regions.map(r => r.name + '@' + Math.round(r.s0) + '-' + Math.round(r.s1)).join(' | '));

/* ---- phase gateways never skip a checkpoint ---- */
assert.equal(R.phaseGates.length, 5, '5 phase gateways');
for (const g of R.phaseGates) {
  const next = R.checkpoints.find(c => c.s > g.s + 40);
  assert(next && g.exitS <= next.s - 24 && g.exitS > g.s + 40, 'gateway ' + g.id + ' exit ' + g.exitS + ' vs next checkpoint ' + (next && next.s));
  assert(g.skip >= 120, 'gateway ' + g.id + ' skip too short: ' + g.skip);
}
console.log('PASS: phase gateways', R.phaseGates.map(g => g.id + ': ' + g.s + ' -> ' + g.exitS + ' (+' + g.skip + ' m)').join(' | '));

/* ---- self separation: overlapping passes must be stacked vertically ---- */
let conflicts = 0, minDy = 1e9;
for (let i = 0; i <= L; i += 6) for (let j = i + 170; j <= L; j += 6) {
  const a = tab[i], b = tab[j], d = Math.hypot(a.x - b.x, a.z - b.z);
  if (d < 34) { const dy = Math.abs(a.y - b.y); if (dy < minDy) minDy = dy; if (dy < 18) conflicts++; }
}
assert.equal(conflicts, 0, 'self proximity conflicts ' + conflicts);
console.log('PASS: no self-proximity conflicts; nearest stacked pass differs by', minDy.toFixed(1), 'm vertically');

/* ---- envelope + route bounds ---- */
let eMin = 1e9, eMax = 0;
for (let s = 0; s <= L; s++) { const e = R.envelope[s]; eMin = Math.min(eMin, e); eMax = Math.max(eMax, e); }
assert(eMin > 18 && eMax <= 179.01, 'envelope band ' + eMin + ' .. ' + eMax);
assert(R.maxK < 0.011, 'min corner radius ' + (1 / R.maxK));
assert(R.maxBank <= 0.3401, 'bank ' + R.maxBank);
assert(R.maxGrade < 0.165 && R.minGrade > -0.09, 'grade ' + R.minGrade + ' .. ' + R.maxGrade);
console.log('PASS: envelope ' + (eMin * 3.6).toFixed(0) + '..' + (eMax * 3.6).toFixed(0) + ' km/h; min radius ' + (1 / R.maxK).toFixed(1) + ' m; bank max ' + (R.maxBank / DEG).toFixed(1) + ' deg; grade ' + (R.minGrade * 100).toFixed(1) + '%..' + (R.maxGrade * 100).toFixed(1) + '%');

/* ---- frame-table seat: vrXnPoint must agree with the baked centreline ---- */
let worst = 0, worstS = 0;
for (let s = 4; s < L - 4; s += 12) {
  const p = ctx.vrXnPoint(s, 0, 0.012), q = tab[Math.round(s)];
  const d = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
  if (d > worst) { worst = d; worstS = s; }
}
assert(worst < 0.06, 'seat error ' + worst + ' at s=' + worstS);
console.log('PASS: vrXnPoint seat vs frame table worst', worst.toFixed(4), 'm at s=' + worstS);

/* ---- altitude readout monotonic ---- */
let altPrev = -1;
for (let s = 0; s <= L; s += 250) { const a = ctx.vrXnAltKm(s); assert(a > altPrev, 'altitude readout not monotonic at ' + s); altPrev = a; }
console.log('PASS: altitude readout 0.0 -> ' + ctx.vrXnAltKm(L).toFixed(1) + ' km');

console.log('Xenothyr route OK: L=' + L + ' m, climb ' + R.climb + ' m, ' + R.regions.length + ' districts, ' + R.checkpoints.length + ' checkpoints, ' + R.phaseGates.length + ' gateways');
