#!/usr/bin/env node
/* VOLT RUSH 14.1 — NO SLOPE SPEED LIMIT (all circuits).
   Removes the slope-dependent longitudinal model from the Sky High Protocol
   physics so climbs and descents never slow the car on any circuit (01's sky
   viaduct / helix ascent, 13 Skybound, 14 Xenothyr):
     - player: the sky-only block (power-limited drive, tyre-load cap, slope
       drag, gravity along the 3D tangent) is gone; the arcade drive model now
       applies uphill, downhill and on the flat alike, coast drag and the rated
       top-speed bleed apply on every surface;
     - rivals: no climb drive penalty, no climb target penalty, no tangent
       gravity — they race to the same curvature-limited targets everywhere;
     - vrSkyGravity() is a global no-op so nothing can reintroduce slope pull.
   Kept intact: banked-ring lateral load, helix ring banks, corner grip scrub,
   Skybound / Xenothyr envelopes and ability systems.
   Idempotent guard: refuses to run twice. Run from the workspace root:
       node volt-rush/tools/apply-volt-rush-14-1.js
*/
const fs=require('fs'),path=require('path');
const file=path.join(__dirname,'..','index.html');
let h=fs.readFileSync(file,'utf8');

if(h.includes('VR_NO_SLOPE_LIMIT')){console.log('already applied — nothing to do');process.exit(0);}

function rep(find,repl,label,expect=1){
 let count=0,idx=0;
 while((idx=h.indexOf(find,idx))!==-1){count++;idx+=find.length;}
 if(count!==expect)throw new Error(`anchor [${label}] expected ${expect} got ${count}`);
 h=h.replace(find,()=>repl);
}

/* ---------------- 1. title ---------------- */
rep('<title>VOLT RUSH — WORLD TOUR 14.0</title>','<title>VOLT RUSH — WORLD TOUR 14.1</title>','title');

/* ---------------- 2. route header comment ---------------- */
rep(`   and physics can use the real slope (gravity along the tangent, power-limited
   drive, tyre-limited braking, banked-ring lateral load) instead of arcade
   approximations. Ring sections carry a baked bank profile so the helix lanes
   lean into the turn like a velodrome. */`,
`   and the banked-ring lateral load is real. v14.1 (VR_NO_SLOPE_LIMIT) removed
   the slope-dependent longitudinal model on every circuit: climbs and descents
   no longer slow the car (no tangent gravity, no power-limited drive, no slope
   drag). Ring sections carry a baked bank profile so the helix lanes lean into
   the turn like a velodrome. */`,
'route header comment');

/* ---------------- 3. tangent gravity is a global no-op ---------------- */
rep(`function vrSkyGravity(s){const g=vrSkyAt(s)?vrSkyGrade(s):0;return -9.81*g/Math.hypot(1,g);}`,
`/* VR_NO_SLOPE_LIMIT (v14.1): gravity along the ribbon tangent is disabled on
   every circuit — climbs and descents never slow or speed up the car. */
function vrSkyGravity(s){return 0;}`,
'vrSkyGravity');

/* ---------------- 4. coast drag on every surface ---------------- */
rep(` }else{
  if(!vrSkyAt(player.s))accel-=(3.4+.052*abs(vf))*Math.sign(vf||0);
 }`,
` }else{
  /* VR_NO_SLOPE_LIMIT: coasting drag is the same on city and sky surfaces. */
  accel-=(3.4+.052*abs(vf))*Math.sign(vf||0);
 }`,
'coast drag');

/* ---------------- 5. player: sky block keeps only lateral forces ---------------- */
rep(` if(grounded&&vrSkyAt(player.s)){
  // Sky High Protocol runs a real longitudinal model instead of the arcade curve:
  //  - drive is limited by tyre load on the driven axle and by engine power (P/v),
  //    so the car visibly loses speed on the 11.5% switchback climbs;
  //  - braking is tyre-limited (about 1 g dry), so hairpins must be braked for;
  //  - rolling resistance, aerodynamic drag and engine braking act on their own;
  //  - gravity acts along the 3D tangent, so a stopped car rolls back downhill.
  const g=vrSkyGrade(player.s),normal=9.81/Math.hypot(1,g);
  const gripLimit=normal*wet*spec.grip;
  const v0=spec.speed;
  const power=v0*(.014*normal+.00034*v0*v0);
  if(accel>0){
   let drive=player.boost?26:min(gripLimit,power/max(abs(vf),4.0))*clamp(accel/max(spec.acceleration,1e-3),0,1.35);
   accel=min(drive,gripLimit*1.15);
  }else if(accel<0){
   accel=max(accel,-gripLimit*1.06);
  }
  const resist=(.014*normal+.00034*vf*vf)*Math.sign(vf||0)+(gas<.05&&!player.boost?.04*vf:0);
  accel-=resist;
  player.u+=vrSkyGravity(player.s)*dt;
  // Banked helix rings: gravity pulls toward the low side of the ribbon.
  const skyB=vrSkyBank(player.s);
  if(skyB&&trackIndex!==VR_XENO_INDEX)player.w+=9.81*Math.sin(skyB)*dt;
  if(trackIndex===VR_XENO_INDEX)vrXnLateralForce(dt);
 }`,
` if(grounded&&vrSkyAt(player.s)){
  /* VR_NO_SLOPE_LIMIT (v14.1): Sky High Protocol keeps its banked-ring lateral
     forces, but the slope-dependent longitudinal model is gone on every circuit:
     no power-limited drive, no tyre-load cap, no slope drag, no gravity along
     the tangent. Climbs and descents use the same arcade drive model as the
     city, so the car holds its full rated speed uphill, downhill and on the flat. */
  // Banked helix rings: gravity pulls toward the low side of the ribbon.
  const skyB=vrSkyBank(player.s);
  if(skyB&&trackIndex!==VR_XENO_INDEX)player.w+=9.81*Math.sin(skyB)*dt;
  if(trackIndex===VR_XENO_INDEX)vrXnLateralForce(dt);
 }`,
'sky longitudinal block');

/* ---------------- 6. rated top speed applies on every surface ---------------- */
rep(` if(!player.boost){
  if(vf>spec.speed&&!vrSkyAt(player.s)){`,
` if(!player.boost){
  /* VR_NO_SLOPE_LIMIT: the rated top speed is identical on every surface. */
  if(vf>spec.speed){`,
'overspeed bleed');

/* ---------------- 7. rivals: Xenothyr climb target penalty ---------------- */
rep(`   target=min(target,lim);
   target*=clamp(1-vrSkyGrade(a.s)*1.2,.72,1.1);
  }`,
`   target=min(target,lim);
   /* VR_NO_SLOPE_LIMIT: no climb speed penalty for rivals. */
  }`,
'rival xenothyr target');

/* ---------------- 8. rivals: climb drive penalty ---------------- */
rep(`   // Sky High Protocol: rivals lose drive on steep climbs just like the player's
   // power-limited car, so a 12% switchback is not a free pass for the AI.
   const skyG=vrSkyAt(a.s)?clamp(1-vrSkyGrade(a.s)*6,.34,1.16):1;
   a.v=min(target,a.v+dt*(trackIndex===VR_XENO_INDEX?(24+a.skill*4):(15.2+a.skill*2.2))*skyG);`,
`   // VR_NO_SLOPE_LIMIT: rivals keep full drive on climbs, matching the player's
   // slope-free arcade model on every circuit.
   a.v=min(target,a.v+dt*(trackIndex===VR_XENO_INDEX?(24+a.skill*4):(15.2+a.skill*2.2)));`,
'rival climb drive');

/* ---------------- 9. rivals: sky climb target penalty + tangent gravity ---------------- */
rep(`   target=min(target,lim);
   target*=clamp(1-vrSkyGrade(a.s)*1.45,.6,1.14);
  }
  if(!a.air)a.v=max(0,a.v+vrSkyGravity(a.s)*dt);`,
`   target=min(target,lim);
  }
  /* VR_NO_SLOPE_LIMIT: no climb target penalty and no tangent gravity on rivals. */`,
'rival sky target + gravity');

/* ---------------- 10. menu subtitle ---------------- */
rep('subtitle.textContent="WORLD TOUR / 14.0";','subtitle.textContent="WORLD TOUR / 14.1";','menu subtitle');

fs.writeFileSync(file,h);
console.log('VOLT RUSH 14.1 applied: '+file+' ('+h.length+' bytes)');
