import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync(new URL('../public/engine.html', import.meta.url), 'utf8');
const a = src.indexOf('function vrFallClassify(');
const b = src.indexOf('/* Build a static OBB index', a);
assert.ok(a > 0 && b > a);
const box = {};
vm.runInNewContext(src.slice(a, b) + '\nthis.f = vrFallClassify;', box);
const classify = box.f;

test('impact classification responds to surface type, speed and car orientation', () => {
  assert.equal(classify(45, 0.1, 1, true, false), 'water', 'water impact has splashdown type');
  assert.equal(classify(25, 0.8, 0.15, false, true), 'wall', 'vertical facade hit is wall type');
  assert.equal(classify(25, 0.8, 0.2, false, false), 'wall', 'steep low-normal slope treated as wall');
  assert.equal(classify(3.5, 0.9, 1, false, false), 'light', 'gentle drop below 7 m/s is light');
  assert.equal(classify(22, 0.92, 1, false, false), 'wheels', 'upright car landing wheels-first');
  assert.equal(classify(30, -0.85, 1, false, false), 'roof', 'inverted car landing roof-first');
  assert.equal(classify(35, 0.15, 1, false, false, 0.96), 'nose', 'steep nose-down dive gives nose slam');
  assert.equal(classify(25, 0.35, 1, false, false, 0.2), 'belly', 'broadside flat impact is belly/side slam');
});
