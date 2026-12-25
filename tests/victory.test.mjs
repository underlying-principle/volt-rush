import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {rigs} from '../public/victory/rig.js';

const names = ['maya', 'dante', 'elena', 'luca', 'amara', 'priya', 'tane', 'erik'];
const file = p => new URL('../public/' + p, import.meta.url);

test('all eight drivers ship ceremony layers, rig points and portraits', () => {
  assert.deepEqual(Object.keys(rigs), names);
  for (const name of names) {
    for (const path of [`victory/${name}-fg.webp`, `victory/${name}-bg.webp`, `drivers/${name}.webp`, `drivers/${name}-card.webp`, `grip-${name}.webp`])
      assert.ok(existsSync(file(path)), path);
    const r = rigs[name];
    assert.ok(r.top[1] < r.eyeL[1][1] && r.eyeL[1][1] < r.mouth[1][1] && r.mouth[1][1] < r.chin[1], `${name} face order`);
  }
});

test('choreography stays finite and within natural limits', async () => {
  const {choreography} = await import('../public/victory.js');
  for (const name of names) for (let t = 0; t < 20; t += 1 / 30) {
    const p = choreography(name, t);
    assert.ok(Object.values(p).every(Number.isFinite));
    assert.ok(Math.abs(p.tilt) < .12 && Math.abs(p.lift) < 35 && p.blinkL >= 0 && p.blinkL <= 1);
  }
});

test('the ceremony goes to the best-placed roster driver, not a filler rival', () => {
  const engine = readFileSync(file('engine.html'), 'utf8');
  assert.match(engine, /standings\.findIndex\(a=>a\.id<8\)/);
  assert.match(engine, /playVictory\(\{id:champ\.id/);
});
