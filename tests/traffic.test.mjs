import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync(new URL('../public/engine.html', import.meta.url), 'utf8');
const a = src.indexOf('function vrTrafficEnabled(){');
const b = src.indexOf('function vrTrafficSpotSafe', a);
assert.ok(a > 0 && b > a);

test('ambient civilian traffic disabled everywhere except Knockdown targets', () => {
  for (const mode of [0, 1, 2, 3, 4, 6]) {
    for (const param of [null, 'on', 'off']) {
      const setup = new Map();
      if (param !== null) setup.set('traffic', param);
      const box = { setup, mode, save: { traffic: true } };
      vm.runInNewContext(src.slice(a, b) + '\nthis.enabled = vrTrafficEnabled();', box);
      assert.equal(box.enabled, false, `mode ${mode} traffic param ${param} must be off`);
    }
  }
  const box = { setup: new Map(), mode: 5, save: { traffic: true } };
  vm.runInNewContext(src.slice(a, b) + '\nthis.enabled = vrTrafficEnabled();', box);
  assert.equal(box.enabled, true, 'Knockdown keeps mission target cars');
});
