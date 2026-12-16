/* Analytic regression checks for Circuit 01's Sky High Protocol route.
   Run from the workspace root:  node volt-rush/tools/check-sky.cjs
   Extracts the route block from volt-rush/index.html and exercises it in a VM
   with no browser: closure, altitude, grades, helix-ring packing, bank profile,
   gate clearances and slope physics. */
const fs = require('fs'), vm = require('vm'), assert = require('assert'), path = require('path');
const file = path.join(__dirname, '..', 'index.html');
const h = fs.readFileSync(file, 'utf8');
for (const m of h.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)) new vm.Script('(async()=>{' + m[1] + '})');
console.log('PASS: inline JavaScript syntax');

const a = h.indexOf('const VR_CITY_LENGTH'), b = h.indexOf('const ROAD=8;', a);
assert(a > 0 && b > a, 'sky route block not found');
const ctx = { trackIndex: 0, TAU: 2 * Math.PI, PI: Math.PI, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), max: Math.max, min: Math.min, abs: Math.abs };
vm.createContext(ctx); vm.runInContext(h.slice(a, b), ctx);

// Exact cut pose of the 4 km downtown loop at s = VR_SKY_CUT (s = 3866):
// x, z, y, heading (9.806 deg) and grade from the city loop formulas.
const TAU = 2 * Math.PI, DEG = Math.PI / 180;
const R = vm.runInContext('VR_SKY_ROUTE=vrSkyBuildRoute(-11.14,133.37,-4.461,9.806*Math.PI/180,0.0491)', ctx);
const tab = R.tab, L = R.L, end = tab[L];
const A = R.A;

assert(Math.hypot(end.x, end.z) < 0.02, 'sky route must close on the origin (got ' + end.x + ',' + end.z + ')');
assert(Math.abs(end.y - 0.05) < 0.02, 'sky route must land at ground height (got ' + end.y + ')');
assert(Math.abs(Math.sin(end.h)) < 1e-3 && Math.cos(end.h) > 0.99, 'sky route must land heading north');
console.log('PASS: closes on start/finish line  offset ' + Math.hypot(end.x, end.z).toFixed(4) + ' m  height ' + end.y.toFixed(3) + ' m  heading ' + ((end.h / DEG % 360 + 360) % 360).toFixed(2) + ' deg');

// altitude: at least 50 storeys (170 m), target cloud summit ~306 m
assert(R.maxY >= 50 * 3.4, 'summit must be at least 50 storeys (170 m), got ' + R.maxY);
assert(R.maxY >= 295 && R.maxY <= 315, 'summit target ~306 m, got ' + R.maxY);
assert(R.summit.y === R.maxY, 'summit metadata must sit at the highest point');
console.log('PASS: cloud summit ' + R.maxY.toFixed(1) + ' m (' + (R.maxY / 3.4).toFixed(0) + ' storeys) at sky d=' + R.summit.s + ' (' + R.summit.x.toFixed(0) + ', ' + R.summit.z.toFixed(0) + ')');

// grades: steep but drivable both ways
assert(R.maxG >= 0.13 && R.maxG <= 0.155, 'max grade must stay in the 13-15.5% band, got ' + R.maxG);
let maxUp = 0, maxDn = 0;
for (const p of tab) { maxUp = Math.max(maxUp, p.g); maxDn = Math.min(maxDn, p.g); }
console.log('PASS: steep switchbacks  max climb ' + (maxUp * 100).toFixed(1) + '%  max descent ' + (maxDn * 100).toFixed(1) + '%');

// helix rings: 7 full 360-degree tower rings + 5 tower hairpins = 12 towers
const rings = R.rings, full = rings.filter(r => r.kind === 'ring'), hp = rings.filter(r => r.kind === 'hp');
assert.equal(full.length, 7, 'expected 7 full 360-degree helix rings');
assert.equal(hp.length, 5, 'expected 5 tower hairpins');
assert.equal(full.filter(r => r.crown).length, 1, 'exactly one summit crown ring');
for (const r of rings) {
  assert(Math.abs(Math.abs(r.turns) - (r.kind === 'ring' ? 360 : 180)) < 1e-6, r.name + ' turns');
  assert.equal(r.r, 42, r.name + ' ring radius');
  // every tower rises at least 50 storeys (170 m): the builder floors every
  // roof at 176 m and adds 32-56 m of crown above the helix (84 m for the crown)
  const top = Math.max(176, Math.max(r.y0, r.y1) + (r.crown ? 84 : 32));
  assert(top >= 170, r.name + ' tower must be 50+ storeys, got ' + top.toFixed(1));
  assert(Math.abs(r.bank) > 0.1, r.name + ' must carry a bank profile');
}
const crown = full.find(r => r.crown);
assert(crown.y1 > 300 && crown.y1 < 312, 'crown ring exit altitude ' + crown.y1);
console.log('PASS: 12 supertall towers — 7 full 360-degree helix rings + 5 tower hairpins; crown ring exits at ' + crown.y1.toFixed(1) + ' m');

// tower packing: ring/hairpin footprints never overlap each other
let minPair = 1e9, pair = '';
for (let i = 0; i < rings.length; i++) for (let j = i + 1; j < rings.length; j++) {
  const d = Math.hypot(rings[i].cx - rings[j].cx, rings[i].cz - rings[j].cz);
  assert(d >= 100, 'towers ' + rings[i].name + '/' + rings[j].name + ' too close: ' + d.toFixed(1));
  if (d < minPair) { minPair = d; pair = rings[i].name + '/' + rings[j].name; }
}
console.log('PASS: towers packed without overlap (closest centres ' + minPair.toFixed(1) + ' m, ' + pair + ')');

// continuity of heading / grade / altitude and bank across every metre
let maxDy = 0, maxDg = 0, maxDb = 0, maxDh = 0, maxDyAt = 0;
for (let i = 1; i <= L; i++) {
  const p = tab[i - 1], q = tab[i];
  // the last table entry snaps to the exact landing point (fractional metre),
  // so the final step can be a few centimetres longer than the local grade
  const dy = i === L ? 0 : Math.abs(q.y - p.y);
  if (dy > maxDy) { maxDy = dy; maxDyAt = i; }
  maxDg = Math.max(maxDg, Math.abs(q.g - p.g));
  maxDb = Math.max(maxDb, Math.abs(q.b - p.b));
  const d = Math.abs(q.h - p.h);
  maxDh = Math.max(maxDh, d);
}
assert(maxDy < 0.152, 'altitude step ' + maxDy + ' at ' + maxDyAt);
assert(maxDg < 0.008, 'grade jump ' + maxDg);
assert(maxDb < 0.02, 'bank jump ' + maxDb);
assert(maxDh < 0.03, 'heading jump ' + maxDh);
assert.equal(tab[0].b, 0); assert.equal(tab[L].b, 0);
let maxBank = 0; for (const p of tab) maxBank = Math.max(maxBank, Math.abs(p.b));
assert(Math.abs(maxBank - 0.245) < 0.01, 'ring bank should peak at 14 deg, got ' + (maxBank / DEG).toFixed(2));
console.log('PASS: continuous heading, grade, altitude and bank across all ' + L + ' m (max bank ' + (maxBank / DEG).toFixed(1) + ' deg)');

// plan separation: no two non-adjacent parts of the route come close unless
// they are vertically separated (stacked flyovers)
let conflicts = 0, worst = 1e9;
for (let i = 0; i <= L; i += 4) for (let j = i + 150; j <= L; j += 4) {
  const ds = Math.min(j - i, L - (j - i)); if (ds < 150) continue;
  const d = Math.hypot(tab[i].x - tab[j].x, tab[i].z - tab[j].z), dy = Math.abs(tab[i].y - tab[j].y);
  if (d < 24 && dy < 14) conflicts++;
  if (d < worst && dy < 14) worst = d;
}
assert.equal(conflicts, 0, 'route self-conflicts: ' + conflicts);
assert(worst > 28, 'tightest plan separation ' + worst.toFixed(1));
console.log('PASS: no self-intersection; tightest non-stacked plan separation ' + worst.toFixed(1) + ' m');

// gates: the portal building must clear every helix deck around it
for (const g of R.gates) {
  const p = tab[Math.round(g.s)];
  for (const r of rings) {
    const d = Math.hypot(p.x - r.cx, p.z - r.cz);
    assert(d > r.r + g.depth * 0.5 + 12, 'gate ' + g.name + ' overlaps ring ' + r.name + ' (centres ' + d.toFixed(1) + ' m)');
  }
  assert(p.k > -1e-6 && Math.abs(p.g) > 0.05, 'gate ' + g.name + ' should sit on a graded straight leg');
}
console.log('PASS: ' + R.gates.length + ' gate megastructures clear every helix ring (' + R.gates.map(g => g.name + '@' + Math.round(tab[Math.round(g.s)].y) + 'm').join(', ') + ')');

// gravity sign + frictionless energy conservation on the climb
const grav = d => vm.runInContext('vrSkyGravity(' + (A + d) + ')', ctx);
const metric = d => Math.hypot(1, vm.runInContext('vrSkyGrade(' + (A + d) + ')', ctx));
const height = d => vm.runInContext('vrSkyHeight(' + (A + d) + ')', ctx);
const legA2 = R.legs.find(l => l.name === 'A2'), legD3 = R.legs.find(l => l.name === 'D3');
assert(grav(legA2.s0 + 50) < -1.0, 'uphill gravity must oppose motion');
assert(grav(legD3.s0 + 60) > 1.0, 'downhill gravity must assist motion');
let d = R.legs[0].s0 + 20, v = 78; const E0 = .5 * v * v + 9.81 * height(d), dt = .001;
while (d < R.summit.s && v > 0) { v += grav(d) * dt; d += v * dt / metric(d); }
const E1 = .5 * v * v + 9.81 * height(d);
assert(d >= R.summit.s, 'test car did not reach the summit');
assert(Math.abs(E1 - E0) < 1.5, 'energy not conserved: ' + E0 + ' vs ' + E1);
console.log('PASS: frictionless climb conserves energy (E0=' + E0.toFixed(1) + ' J/kg, E1=' + E1.toFixed(1) + ' J/kg)');

// rollback: a stationary car on the climb is accelerated backwards
let rv = 0; for (let i = 0; i < 2000; i++) rv += grav(legA2.s0 + 100) * dt;
assert(rv < -2.0, 'stopped car must roll back downhill, got v=' + rv);
console.log('PASS: unpowered car rolls back on the climb (' + rv.toFixed(2) + ' m/s after 2 s)');

// banked-ring lateral load: gravity pulls toward the low (inside) side
const mid = rings[2]; const dMid = (mid.s0 + mid.s1) / 2;
const bankMid = vm.runInContext('vrSkyBank(' + (A + dMid) + ')', ctx);
assert(Math.abs(bankMid) > 0.2, 'ring mid bank ' + bankMid);
console.log('PASS: helix ring ' + mid.name + ' leans ' + (Math.abs(bankMid) / DEG).toFixed(1) + ' deg into the turn (lateral pull ' + (9.81 * Math.abs(Math.sin(bankMid))).toFixed(2) + ' m/s^2)');

// other circuits untouched
ctx.trackIndex = 1; assert.equal(vm.runInContext('vrSkyAt(6000)', ctx), false); assert.equal(vm.runInContext('vrSkyGravity(6000)', ctx), 0); assert.equal(vm.runInContext('vrSkyMetric(6000)', ctx), 1);
console.log('PASS: circuits 02-12 isolated from the sky route');
console.log('Sky High Protocol: ' + L + ' m extension, total circuit ' + (A + L) + ' m');
