import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { test } from "node:test";
import assert from "node:assert/strict";
import { dailyMissionDefs, TRACK_BONUS_LABELS, DAILY_MISSION_REWARD } from "../src/daily.ts";

const source = readFileSync(new URL("../public/engine.html", import.meta.url), "utf8");
const start = source.indexOf("const VR_MISSION_POOL=");
const end = source.indexOf("function finishRace(reason){");
assert.ok(start >= 0 && end > start);
const engineBlock = source.slice(start, end);

function runWith(save, body, extra = {}) {
  const sandbox = {
    Math, Object, Array, Number,
    save, eventDay: 20000, mode: 0, clamp: (n, a, b) => Math.min(b, Math.max(n, a)),
    persist: () => {}, ...extra,
  };
  return runInNewContext(engineBlock + "\n" + body, sandbox);
}

test("engine and shell daily mission pools and pickers stay identical", () => {
  const labels = runWith({}, "VR_TRACK_BONUS_LABELS");
  assert.deepEqual(JSON.parse(JSON.stringify(labels)), TRACK_BONUS_LABELS);
  for (let day = 0; day < 400; day++) {
    const fromEngine = runWith({}, `vrDailyMissionDefs(${day})`);
    assert.deepEqual(JSON.parse(JSON.stringify(fromEngine)), dailyMissionDefs(day), `day ${day}`);
  }
  for (let day = 0; day < 50; day++) {
    const defs = dailyMissionDefs(day);
    assert.equal(defs.length, 3);
    assert.equal(new Set(defs.map((d) => d.label)).size, 3);
  }
});

test("bonus stars persist, pay once and award full-set bonus once", () => {
  const save = { bonusStars: {}, dailyMissions: { day: 20000, progress: [999, 999, 999], claimed: [true, true, true] } };
  const call = (patch = {}) => runWith(save, `vrAwardProgression(Object.assign({cleared:true,medal:3,rank:1,elapsed:90,topSpeed:320,driftSec:10,landings:3,perfectNitros:3,nearMisses:6,overtakes:10,takedowns:0,trackIndex:0}, ${JSON.stringify(patch)}))`);
  const r1 = call();
  assert.equal(r1.newStars, 3);
  assert.equal(r1.stars, 7);
  assert.equal(r1.bonusCR, 3 * 750 + 1500);
  const r2 = call();
  assert.equal(r2.newStars, 0);
  assert.equal(r2.stars, 7);
  assert.equal(r2.bonusCR, 0);
});

test("daily mission progress accumulates and pays exactly once per mission", () => {
  const save = { bonusStars: { 0: 7 }, dailyMissions: { day: 20000, progress: [0, 0, 0], claimed: [false, false, false] } };
  const stats = { cleared: true, medal: 2, rank: 1, elapsed: 60, topSpeed: 200, driftSec: 50, landings: 15, perfectNitros: 10, nearMisses: 25, overtakes: 0, takedowns: 15, trackIndex: 0 };
  let totalBonus = 0;
  for (let i = 0; i < 5; i++) totalBonus += runWith(save, `vrAwardProgression(${JSON.stringify(stats)})`).bonusCR;
  assert.deepEqual(Array.from(save.dailyMissions.claimed), [true, true, true]);
  assert.equal(totalBonus, 3 * DAILY_MISSION_REWARD);
  const after = runWith(save, `vrAwardProgression(${JSON.stringify(stats)})`).bonusCR;
  assert.equal(after, 0);
});

test("clean run awards track 2 drift/landing objectives when met", () => {
  const save = { bonusStars: {}, dailyMissions: { day: 20000, progress: [999, 999, 999], claimed: [true, true, true] } };
  const r = runWith(save, `vrAwardProgression({cleared:true,medal:2,rank:2,elapsed:120,topSpeed:240,driftSec:8.5,landings:2,perfectNitros:0,nearMisses:0,overtakes:1,takedowns:0,trackIndex:2})`);
  assert.equal(r.stars, 7);
  assert.deepEqual(Array.from(r.goalResults), [true, true, true]);
});
