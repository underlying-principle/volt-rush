// Run with node --test tests/racing.test.mjs. Exercise the actual embedded
// simulation routines in isolation from the WebGL scene and sound system.
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { test } from "node:test";
import assert from "node:assert/strict";
const source = readFileSync(
  new URL("../public/engine.html", import.meta.url),
  "utf8",
);
function block(start, end) {
  const a = source.indexOf(start),
    b = source.indexOf(end, a + 1);
  assert.ok(a >= 0 && b > a, start);
  return source.slice(a, b);
}
const routines =
  block("function recordKey()", "/* Progression model") +
  block("function vrCompleteCircuit()", "function vrNextCircuit()") +
  block("function finishRace(reason)", "function aliveEnemies()") +
  block("const paceSplits=", "function loadGhost()") +
  block("function updateGhost()", "function startRace()");
function run(body) {
  const no = () => {};
  const env = {
    assert,
    tracks: Array(14).fill({}),
    track: { length: 5600 },
    trackIndex: 13,
    mode: 2,
    eventDay: 13,
    difficulty: 1,
    carIndex: 0,
    enemies: [], namedRivals: [], driverIndex: 0, rosterNames: ['Maya'],
    vehicles: [{name: 'GT'}],
    hero: {userData:{car:{index:0,paint:{color:{getHex:()=>0}}}}},
    T: {}, scene: {environment:{}}, vrResultsStill: false, VR_CARD_NAMES: [],
    victory: null, preloadVictory: no, playVictory: () => null,
    player: { s: 0, x: 0, rank: 1 },
    save: { records: {}, credits: 0, completed: {}, trophies: {} },
    elapsed: 90,
    lapStart: 0,
    bestLap: Infinity,
    state: "race",
    vrAutoPilot: false,
    VR_XENO_INDEX: 13,
    VR_SKYBOUND_INDEX: 12,
    earnings: 0,
    maxSpeed: 220,
    vrStuntScore: 0,
    takedowns: 0,
    ghostData: [],
    ghostRecord: null,
    nextGhostSample: 0,
    vrV15GapCause: false,
    localStorage: { setItem: no },
    document: { querySelector: () => ({textContent:""}) },
    $: () => ({ style: {},classList:{toggle:no,add:no,remove:no} }),
    min: Math.min,
    max: Math.max,
    clamp: (n, a, b) => Math.min(b, Math.max(n, a)),
    director: { infect: { player: false } },
    aliveEnemies: () => [],
  };
  for (const name of "notify resetKeys beep show formatTime ordinal vrXnFinishRecord vrXnResultLines persist vrRefreshNextButton vrStartAutoNext vrCancelAutoNext setTimeout".split(
    " ",
  ))
    env[name] = no;
  runInNewContext(routines + "\n" + body, env);
}
test("daily reward, medal and record pay once; last track alone does not win the tour", () =>
  run(`
 // Circuit 14 pays 850 × 1.60 base plus 500 record + 1050 medal + 3000 daily.
 finishRace();assert.equal(save.credits,5910);assert.equal(save.dailyDay,13);assert.equal(save.worldTourDone,undefined);
 finishRace();assert.equal(save.credits,5910);
 state='race';finishRace();assert.equal(save.credits,7270);assert.equal(vrNextTrackIndex(),0);
`));
test("out-of-order final clear pays exactly one championship bonus", () =>
  run(`
 trackIndex=0;for(let i=1;i<14;i++)save.completed[i]=true;
 finishRace();assert.equal(save.credits,27400);assert.equal(save.worldTourDone,true);
 state='race';finishRace();assert.equal(save.credits,28250);
`));
for (const [mode, reason] of [
  [3, "ELIMINATED"],
  [4, "INFECTED"],
  [2, "FELL"],
])
  test(reason + " cannot set a record or clear the circuit", () =>
    run(`
 mode=${mode};finishRace('${reason}');assert.equal(Object.keys(save.completed).length,0);assert.equal(Object.keys(save.records).length,0);assert.equal(save.dailyDay,undefined);
 if(mode===2)assert.equal(save.credits,0);
`),
  );
test("pace split uses interpolated first crossing even after reversing", () =>
  run(`
 preparePace([[0],[200],[360],[100],[350]]);elapsed=.2;player.s=285;updateGhost();assert.equal(paceIndex,1);assert.ok(Math.abs(paceDelta-.05)<1e-6);
 player.s=150;updateGhost();player.s=300;elapsed=1;updateGhost();assert.ok(Math.abs(paceDelta-.05)<1e-6);
 preparePace(null);elapsed=4;updateGhost();assert.equal(paceDelta,-1);
`));
