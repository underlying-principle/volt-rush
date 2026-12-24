import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { test } from "node:test";
import assert from "node:assert/strict";

const source = readFileSync(new URL("../public/engine.html", import.meta.url), "utf8");
function between(a, b) {
  const i = source.indexOf(a), j = source.indexOf(b, i + 1);
  assert.ok(i >= 0 && j > i, a);
  return source.slice(i, j);
}
const code = between("function vrXnMaxSpeed(", "function vrXnLateralForce(");
const sandbox = {
  Math, min: Math.min, max: Math.max, abs: Math.abs,
  trackIndex: 4, VR_XENO_INDEX: 13, VR_SKYBOUND_INDEX: 12, VR_XENO: { maxSpeed: 145, boostSpeed: 165, cornerG: 1.4 }, VR_SKYBOUND: { cornerG: 1.3 },
  spec: { speed: 100, grip: 1.1 },
  track: { rain: false, grip: 1 },
  grade: (s) => (s > 500 ? -0.06 : 0.06),
  vrNitroPerfectT: 0, vrNitroTier: 1,
  vrSkyboundGripFactor: () => 1, vrXnGripFactor: () => 1,
};
runInNewContext(code, sandbox);

test("nitro tiers scale top speed and passive recharge is conservative", () => {
  assert.equal(runInNewContext("vrXnMaxSpeed(false,false)", sandbox), 100);
  runInNewContext("vrNitroTier=1;vrNitroPerfectT=0;", sandbox);
  assert.equal(runInNewContext("vrXnMaxSpeed(true,false)", sandbox), 118);
  runInNewContext("vrNitroTier=2;", sandbox);
  assert.equal(runInNewContext("vrXnMaxSpeed(true,false)", sandbox), 125);
  runInNewContext("vrNitroTier=3;", sandbox);
  assert.equal(runInNewContext("vrXnMaxSpeed(true,false)", sandbox), 132);
  runInNewContext("vrNitroPerfectT=1.5;", sandbox);
  assert.equal(runInNewContext("vrXnMaxSpeed(true,false)", sandbox), 142);
  const passive = runInNewContext("vrXnPassiveRecharge()", sandbox);
  assert.ok(passive < 1.5, `passive ${passive} should be far below old 3.45%/s`);
});

test("tyre lateral cap rises with aero speed and drops in rain", () => {
  const dryFast = runInNewContext("vrTyreLateralCap(0,60)", sandbox);
  const drySlow = runInNewContext("vrTyreLateralCap(0,10)", sandbox);
  sandbox.track.rain = true;
  const wetFast = runInNewContext("vrTyreLateralCap(0,60)", sandbox);
  assert.ok(dryFast > drySlow);
  assert.ok(wetFast < dryFast * 0.86);
});

test("slope gravity slows climbs and accelerates descents", () => {
  const up = runInNewContext("vrSlopeAccel(100)", sandbox);
  const down = runInNewContext("vrSlopeAccel(600)", sandbox);
  assert.ok(up < -0.5 && up > -1);
  assert.ok(down > 0.5 && down < 1);
});
