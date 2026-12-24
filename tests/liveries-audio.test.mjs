import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync(new URL('../public/engine.html', import.meta.url), 'utf8');

function slice(a, b) {
  const i = src.indexOf(a), j = src.indexOf(b, i);
  assert.ok(i >= 0 && j > i, `slice ${a}..${b} present`);
  return src.slice(i, j);
}

test('engine and shell audio character mappings and profiles agree', () => {
  const auSrc = fs.readFileSync(new URL('../src/audio.ts', import.meta.url), 'utf8');
  const a0 = auSrc.indexOf('export const AUDIO_CHARACTER_PROFILES');
  const a1 = auSrc.indexOf('function drive(', a0);
  assert.ok(a0 >= 0 && a1 > a0);
  const auBox = {};
  vm.runInNewContext(auSrc.slice(a0, a1).replace('export const', 'const').replace('export function', 'function').replace(' as const', '').replace('(slot: number, kitKind: string | undefined, name: string): number', '(slot, kitKind, name)') + '\nthis.P=AUDIO_CHARACTER_PROFILES; this.audioCharacterFor=audioCharacterFor;', auBox);
  const AUDIO_CHARACTER_PROFILES = auBox.P;
  const audioCharacterFor = auBox.audioCharacterFor;
  const fnSrc = slice('function vrAudioCharacterFor(', 'function audioUpdate(){');
  const ctx = {};
  vm.runInNewContext(fnSrc + '\nthis.f=vrAudioCharacterFor;', ctx);
  const cases = [
    [8, 'hyper', 'SPECTRE EV'], [15, 'axiom', 'AETHRYN AXIOM-01'], [7, 'formula', 'APEX F1'],
    [14, 'prototype', 'AETHER X'], [6, 'muscle', 'STRATOS V8'], [9, 'tuner', 'KITSUNE GT'],
    [19, 'hyper', 'PULSAR V12'], [4, 'pickup', 'TITAN HAULER'], [5, 'offroad', 'NOMAD 4X4'],
    [10, 'rally', 'MONSOON RX'], [11, 'buggy', 'DUNE RAPTOR'], [18, 'buggy', 'BAJA RS'],
    [12, 'gt3', 'ORBIT GT3'], [13, 'roadster', 'SOLSTICE SPYDER'], [0, undefined, 'AERON GT'],
    [16, undefined, 'VELOCE 458'], [3, 'hatch', 'KURO RS'],
  ];
  for (const [slot, kind, name] of cases) {
    assert.equal(ctx.f(slot, kind, name), audioCharacterFor(slot, kind, name), `slot ${slot} (${name})`);
  }
  assert.equal(AUDIO_CHARACTER_PROFILES.length, 6);
});

test('livery definitions are unique and vrApplyLivery restores factory baseline exactly', () => {
  const code = slice('const VR_LIVERIES=[', 'function createHero(){');
  function Color(hex) {
    if (this instanceof Color) {
      const n = typeof hex === 'number' ? hex : parseInt(String(hex).replace('#', ''), 16);
      this.r = (n >> 16) / 255; this.g = ((n >> 8) & 255) / 255; this.b = (n & 255) / 255;
    } else return new Color(hex);
  }
  Color.prototype = {
    clone() { const c = new Color(0); c.r = this.r; c.g = this.g; c.b = this.b; return c; },
    copy(o) { this.r = o.r; this.g = o.g; this.b = o.b; return this; },
    multiply(o) { this.r *= o.r; this.g *= o.g; this.b *= o.b; return this; },
    eq(o) { return Math.abs(this.r - o.r) < 1e-6 && Math.abs(this.g - o.g) < 1e-6 && Math.abs(this.b - o.b) < 1e-6; },
  };
  const ctx = { T: { Color } };
  vm.runInNewContext(code + '\nthis.L=VR_LIVERIES; this.apply=vrApplyLivery;', ctx);
  assert.equal(ctx.L.length, 8);
  assert.equal(new Set(ctx.L.map(l => l.id)).size, 8);

  const carObj = { paint: { color: Color('#c02030'), roughness: .143, metalness: .66, clearcoat: 1, clearcoatRoughness: .047, envMapIntensity: 1.55 } };
  const root = { userData: { car: carObj } };
  ctx.apply(root, 'chrome', true);
  assert.ok(!carObj.paint.color.eq(Color('#c02030')), 'chrome tint modifies color');
  assert.equal(carObj.paint.metalness, 1);
  assert.equal(carObj.paint.roughness, .075);

  ctx.apply(root, 'factory', false);
  assert.ok(carObj.paint.color.eq(Color('#c02030')), 'factory restores exact base color');
  assert.equal(carObj.paint.metalness, .66);
  assert.equal(carObj.paint.roughness, .143);
  assert.equal(carObj.paint.iridescence, 0);

  ctx.apply(root, 'chameleon', false);
  assert.equal(carObj.paint.iridescence, 1);
  ctx.apply(root, 'satin', false);
  assert.equal(carObj.paint.iridescence, 0, 'switching from iridescent back to satin resets iridescence');
});
