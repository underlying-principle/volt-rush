#!/usr/bin/env node
/* VOLT RUSH 13.0 — Skybound Circuit Deep Systems.
   Completes the Batch 03 engineering layer on top of v12's Circuit 13:
     - predictive corner-speed envelope + HUD target/brake cue
     - 12-sector containment grid: integrity, pressure, temperature, isolation
     - wall-breach damage, +3 s isolation penalty, emergency hull patch
     - mag-lock stability reserve wired into lateral grip
     - ERS regenerative braking into NOS
     - persisted checkpoint split deltas and results telemetry
     - orbital halo rings, solar wings, service elevators, drone swarm, dust,
       altitude holo-markers, emergency vessel glow, corridor pulse strips
     - expanded HUD: telemetry trace, sector strip, alert banner
   Idempotent guard: refuses to run twice. Run from the workspace root:
       node volt-rush/tools/apply-volt-rush-13.js
*/
const fs = require('fs'), path = require('path');
const file = path.join(__dirname, '..', 'index.html');
let h = fs.readFileSync(file, 'utf8');

if (h.includes('VR_SB_SYS_VERSION')) { console.log('already applied — nothing to do'); process.exit(0); }

function rep(find, repl, label, expect = 1) {
  let count = 0, idx = 0;
  while ((idx = h.indexOf(find, idx)) !== -1) { count++; idx += find.length; }
  if (count !== expect) throw new Error(`anchor [${label}] expected ${expect} got ${count}`);
  h = h.replace(find, () => repl);
}
function ins(after, add, label) { rep(after, after + add, label); }

const systemsSrc = fs.readFileSync(path.join(__dirname, 'snippets', 'skybound', 'systems.js'), 'utf8');
const orbitalSrc = fs.readFileSync(path.join(__dirname, 'snippets', 'skybound', 'orbital.js'), 'utf8');

/* ---------------- 1. version + circuit blurb ---------------- */
rep('<title>VOLT RUSH — WORLD TOUR 12.0</title>', '<title>VOLT RUSH — WORLD TOUR 13.0</title>', 'title');
rep(
  '  description:"72.4 km megatower · 6 rotations · 2 core transits",',
  '  description:"72.4 km megatower · 6 rotations · 2 core transits · deep systems",',
  'circuit 13 description'
);

/* ---------------- 2. HUD CSS ---------------- */
ins(
`@media(max-width:800px){
 #skyHud{left:12px;bottom:206px;width:176px;padding:7px 9px}
 #skyAlt{font-size:22px}
 .skyRow{line-height:14px}
 .skyRow b{max-width:118px;font-size:8px}
}
`,
`/* ===== v13 Skybound deep-systems HUD ===== */
#skyHud{
 left:24px;bottom:228px;width:286px;padding:10px 13px 9px;
 border-left:3px solid var(--cyan);border-radius:7px
}
#skyHud .skyDual{display:flex;gap:10px;margin:1px 0 2px}
#skyHud .skyDual>div{flex:1;min-width:0}
#skyHud .skyDual small{display:block;font-size:7px;font-weight:900;letter-spacing:1.4px;color:#7fa7c9;line-height:11px}
#skyHud .skyDual b{display:block;font-size:9px;letter-spacing:.3px;color:var(--cyan);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#skyHud .skyMeter{margin:3px 0 1px}
#skyHud .skyMeter>small{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-size:8px;font-weight:900;letter-spacing:1px;color:#8fb6d6;line-height:13px}
#skyHud .skyMeter>small b{font-size:8px;color:var(--cyan);letter-spacing:.4px;white-space:nowrap}
#skyHud .skyMeter>i{display:block;height:3px;background:#ffffff1c;overflow:hidden;border-radius:2px}
#skyHud .skyMeter>i>em{display:block;height:100%;width:100%;background:linear-gradient(90deg,#2d6bff,#5ff2ff)}
#skyStabFill{background:linear-gradient(90deg,#6b4dff,#bd89ff)!important}
#skyHullFill{background:linear-gradient(90deg,#1fc8a6,#63efff)!important}
#skyBrakeFill{background:linear-gradient(90deg,#5ff2ff,#ffd45e)!important}
#skyHud .skyRow{line-height:16px}
#skyHud .skyRow b{max-width:214px}
#skyTrace{display:block;width:100%;height:36px;margin:7px 0 5px;border:1px solid #7fd8ff22;border-radius:3px;background:#030b18cc}
#skyStrip{display:flex;gap:3px;margin-top:2px}
#skyStrip i{flex:1;height:5px;border-radius:2px;background:#20344c}
#skyStrip i.done{background:#2bd9c2}
#skyStrip i.cur{background:#63efff;box-shadow:0 0 8px #63efff}
#skyStrip i.warn{background:#ffb14d;box-shadow:0 0 7px #ffb14d}
#skyStrip i.bad{background:#ff3b4e;box-shadow:0 0 9px #ff3b4e}
#skyAlert{
 position:absolute;left:50%;top:104px;transform:translateX(-50%);
 min-width:min(430px,78vw);padding:8px 18px 9px;text-align:center;
 background:linear-gradient(180deg,#160912e6,#0a0714d9);
 border:1px solid #ff5b6e;border-radius:5px;
 box-shadow:0 0 34px #ff3b4e44,inset 0 0 22px #ff3b4e1c;
 pointer-events:none;z-index:12;
 animation:skyAlertPulse .55s ease-in-out infinite alternate;
}
#skyAlert.hide{display:none}
#skyAlert small{display:block;font-size:8px;font-weight:900;letter-spacing:4px;color:#ffb7c0;line-height:12px}
#skyAlert b{display:block;font-size:16px;font-weight:1000;letter-spacing:1.6px;color:#fff1f3;text-shadow:0 0 14px #ff5b6e88}
@keyframes skyAlertPulse{from{filter:brightness(.9)}to{filter:brightness(1.25)}}
#boostBar.regen{box-shadow:0 0 12px #63efff,inset 0 0 6px #63efff}
@media(max-width:800px){
 #skyHud{left:10px;bottom:226px;width:202px;padding:7px 9px}
 #skyHud .skyOpt{display:none}
 #skyAlt{font-size:22px}
 #skyHud .skyRow{line-height:14px}
 #skyHud .skyRow b{max-width:128px;font-size:8px}
 #skyHud .skyDual b{font-size:8px}
 #skyHud .skyMeter{margin:2px 0 0}
 #skyAlert{top:82px;padding:6px 12px;width:min(320px,62vw);min-width:0;max-width:none}
 #skyAlert b{font-size:13px}
}
@media(max-height:600px){
 #skyHud .skyOpt{display:none}
 #skyTrace{height:26px}
}
@media(max-height:510px){
 #skyHud{bottom:194px}
 #skyAlert{top:64px;padding:4px 12px;display:flex;gap:8px;align-items:baseline;justify-content:center}
 #skyAlert small{display:none}
 #skyAlert b{font-size:12px}
}
@media(max-width:600px) and (orientation:portrait){
 #skyAlert{top:124px}
}
`,
  'HUD CSS'
);

/* ---------------- 3. HUD markup ---------------- */
rep(
` <div id="skyHud" class="hide">
  <div class="skyAltRow"><small>ALTITUDE</small><b id="skyAlt">12.0</b><span>KM</span></div>
  <div id="skyAltBar"><i id="skyAltFill"></i></div>
  <div class="skyRow"><small>ZONE</small><b id="skyZone">STRATOSPHERE · LAUNCH DECK</b></div>
  <div class="skyRow"><small>ROTATION</small><b id="skyRot">ROT 1 / 6</b></div>
  <div class="skyRow"><small>CHECKPOINT</small><b id="skyCp">00 / 12</b></div>
  <div class="skyRow"><small>LATERAL G</small><b id="skyG">0.00</b></div>
 </div>`,
` <div id="skyHud" class="hide">
  <div class="skyAltRow"><small>ALTITUDE</small><b id="skyAlt">12.0</b><span>KM</span></div>
  <div id="skyAltBar"><i id="skyAltFill"></i></div>
  <div class="skyRow"><small>ZONE</small><b id="skyZone">STRATOSPHERE · LAUNCH DECK</b></div>
  <div class="skyDual">
   <div><small>ROTATION</small><b id="skyRot">ROT 1 / 6</b></div>
   <div><small>CHECKPOINT</small><b id="skyCp">00 / 12</b></div>
  </div>
  <div class="skyRow skyOpt"><small>LAST SPLIT</small><b id="skySplit">—</b></div>
  <div class="skyRow"><small>G-LOAD</small><b id="skyG">0.00 G · PK 0.00</b></div>
  <div class="skyMeter"><small>MAG-LOCK <b id="skyStab">100%</b></small><i><em id="skyStabFill"></em></i></div>
  <div class="skyMeter"><small>HULL <b id="skyHull">100%</b></small><i><em id="skyHullFill"></em></i></div>
  <div class="skyRow"><small>SECTOR</small><b id="skySector">S01 · 100% · 101.3 kPa</b></div>
  <div class="skyRow skyOpt"><small>THERMAL</small><b id="skyTemp">22.0°C · ERS 0.0</b></div>
  <div class="skyMeter"><small><span id="skyLimit">TARGET 273 KM/H</span><b id="skyBrakeCue">ON TARGET</b></small><i><em id="skyBrakeFill"></em></i></div>
  <canvas id="skyTrace" class="skyOpt" width="250" height="36"></canvas>
  <div id="skyStrip"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
 </div>
 <div id="skyAlert" class="hide"><small id="skyAlertKicker">CONTAINMENT</small><b id="skyAlertText">VESSEL BREACH</b></div>`,
  'HUD markup'
);

/* ---------------- 4. vrSb state ---------------- */
rep(
`let vrSb={
 ready:false,hudOn:false,cp:0,cpTimes:[],cpFlash:0,insideTower:false,insideCorridor:false,
 skyMat:null,sky:null,trains:[],cloudMat:null,cloudGroup:null,beaconMat:null,gateGlowMat:null,
 towers:null,tex:null,stat:{parts:0,ribs:0,frames:0,trains:0,arms:0,panels:0,checks:0}
};`,
`let vrSb={
 ready:false,hudOn:false,cp:0,cpTimes:[],cpFlash:0,insideTower:false,insideCorridor:false,
 skyMat:null,sky:null,trains:[],cloudMat:null,cloudGroup:null,beaconMat:null,gateGlowMat:null,
 towers:null,tex:null,stat:{parts:0,ribs:0,frames:0,trains:0,arms:0,panels:0,checks:0},
 /* v13 deep systems */
 hull:100,stability:100,g:0,peakG:0,cornerG:0,ers:0,regenRate:0,regenPulse:0,
 penalty:0,isolations:0,collisions:0,breaches:0,prevV:0,lastHitAt:-99,
 sectors:null,sectorIdx:0,isoFlash:0,isoFlashSector:-1,alert:null,alertT:0,
 temperature:22,pressure:101.3,runSplits:[],splitDeltas:[],lastDelta:null,
 bestSplits:null,finishRecorded:false,finishRecordSaved:false,trace:null,traceCtx:null,
 orbitals:null,elevators:null,elevatorPods:null,drones:null,dust:null,stormMat:null,
 emergencyMat:null,emergencyMeshes:null,corePulseMat:null,orbitalStat:null
};`,
  'vrSb state'
);

/* ---------------- 5. envelope built with samples ---------------- */
rep(
`function vrSkyboundSamples(){
 if(!VR_SKYBOUND_ROUTE)VR_SKYBOUND_ROUTE=vrSkyboundBuildRoute();
 const R=VR_SKYBOUND_ROUTE;`,
`function vrSkyboundSamples(){
 if(!VR_SKYBOUND_ROUTE)VR_SKYBOUND_ROUTE=vrSkyboundBuildRoute();
 const R=VR_SKYBOUND_ROUTE;
 vrSkyboundBuildEnvelope(R);`,
  'samples envelope'
);

/* ---------------- 6. insert systems + orbital sources ---------------- */
ins(
`/* ---------- world orchestration ---------- */
`,
systemsSrc + '\n\n' + orbitalSrc + '\n',
  'systems + orbital sources'
);

/* ---------------- 7. build orbital layer ---------------- */
rep(
` vrSkyboundBuildCheckpoints();step("checkpoints");
 vrSkyboundBuildClouds();step("clouds");
 vrBuildTrackGear();step("gear");`,
` vrSkyboundBuildCheckpoints();step("checkpoints");
 vrSkyboundBuildClouds();step("clouds");
 vrSkyboundBuildOrbital();step("orbital");
 vrBuildTrackGear();step("gear");`,
  'build orbital'
);

/* ---------------- 8. animate systems ---------------- */
rep(
` vrSkyboundLightingAt(alt);
 vrSkyboundMoveTrains(t);
 if(vrSb.cloudMat)vrSb.cloudMat.opacity=lerp(.88,.10,clamp(alt*1.7,0,1));`,
` vrSkyboundLightingAt(alt);
 vrSkyboundMoveTrains(t);
 vrSkyboundAnimateSystems(dt,t,alt);
 if(vrSb.cloudMat)vrSb.cloudMat.opacity=lerp(.88,.10,clamp(alt*1.7,0,1));`,
  'update animate'
);

/* ---------------- 9. reset / step / HUD ---------------- */
rep(
`function vrSkyboundReset(){
 vrSb.cp=0;vrSb.cpTimes=[];vrSb.cpFlash=0;vrSb.insideTower=false;vrSb.insideCorridor=false;
}
function vrSkyboundStep(prevS,s,dt){
 const R=VR_SKYBOUND_ROUTE;
 if(!R||trackIndex!==VR_SKYBOUND_INDEX)return;
 // ordered checkpoint gates
 while(vrSb.cp<R.checkpoints.length){
  const cp=R.checkpoints[vrSb.cp];
  if(s<cp.s)break;
  vrSb.cp++;
  if(cp.finish)break;
  vrSb.cpTimes.push(elapsed);
  player.nitro=min(100,player.nitro+14);
  vrSb.cpFlash=1;
  announce("CHECKPOINT "+String(vrSb.cp).padStart(2,"0")+" / 12 · +14 NOS",1.1,"#7dfcff");
  beep(880,.09,.07,"triangle");
 }
 // tower transit state (for the HUD + subtle camera/tunnel hint)
 const p=R.tab[clamp(Math.round(s),0,R.L)];
 const corridor=p.rad<VR_SKYBOUND.towerRadius+1.5;
 if(corridor&&!vrSb.insideCorridor&&elapsed>1.5){
  announce("MEGATOWER TRANSIT · CORE "+(p.pass===0?"1":"2"),1.15,"#b58cff");
  beep(140,.2,.12,"sawtooth");
 }
 vrSb.insideCorridor=corridor;
 vrSb.insideTower=p.inTower;
}

/* ---------- HUD panel ---------- */
function vrSkyboundHud(){
 const on=trackIndex===VR_SKYBOUND_INDEX&&!!VR_SKYBOUND_ROUTE;
 if(on!==vrSb.hudOn){
  vrSb.hudOn=on;
  const el=$("skyHud");if(el)el.classList.toggle("hide",!on);
 }
 if(!on)return;
 const R=VR_SKYBOUND_ROUTE;
 const s=clamp(player.s,0,R.L);
 const alt=vrSkyboundAltKm(s);
 vrSetText("skyAlt",alt.toFixed(1));
 const fill=$("skyAltFill");
 if(fill)fill.style.width=clamp((alt-12)/60.4*100,0,100)+"%";
 vrSetText("skyZone",vrSkyboundZoneName(s));
 vrSetText("skyCp",String(vrSb.cp).padStart(2,"0")+" / 12");
 vrSetText("skyRot","ROT "+String(clamp(Math.floor(s/(R.L/6))+1,1,6))+" / 6");
 const g=abs(player.v)*abs(player.v)*abs(curvature(s))/9.81;
 vrSetText("skyG",g.toFixed(2));
 const ge=$("skyG");
 if(ge)ge.style.color=g>2.8?"#ffad54":"#63efff";
}`,
`function vrSkyboundReset(){
 vrSb.cp=0;vrSb.cpTimes=[];vrSb.cpFlash=0;vrSb.insideTower=false;vrSb.insideCorridor=false;
 vrSkyboundResetSystems();
}
function vrSkyboundStep(prevS,s,dt){
 const R=VR_SKYBOUND_ROUTE;
 if(!R||trackIndex!==VR_SKYBOUND_INDEX)return;
 // ordered checkpoint gates, with persisted split deltas
 while(vrSb.cp<R.checkpoints.length){
  const cp=R.checkpoints[vrSb.cp];
  if(s<cp.s)break;
  vrSb.cp++;
  const isFinish=!!cp.finish;
  if(!isFinish)vrSb.cpTimes.push(elapsed);
  vrSb.runSplits.push(elapsed);
  let delta=null;
  if(vrSb.bestSplits&&Number.isFinite(vrSb.bestSplits.splits[vrSb.cp-1])){
   delta=elapsed-vrSb.bestSplits.splits[vrSb.cp-1];
   vrSb.lastDelta=delta;
   vrSb.splitDeltas.push(delta);
  }else{
   vrSb.lastDelta=null;
   vrSb.splitDeltas.push(null);
  }
  if(isFinish)break;
  player.nitro=min(100,player.nitro+14);
  vrSb.cpFlash=1;
  const dTxt=delta===null?"":" · "+(delta<=0?"-":"+")+abs(delta).toFixed(2)+"s";
  announce("CHECKPOINT "+String(vrSb.cp).padStart(2,"0")+" / 12"+dTxt+" · +14 NOS",1.2,"#7dfcff");
  beep(880,.09,.07,"triangle");
  if(delta!==null)beep(delta<=0?1320:620,.07,.05,"triangle");
 }
 // tower transit state (for the HUD + subtle camera/tunnel hint)
 const p=R.tab[clamp(Math.round(s),0,R.L)];
 const corridor=p.rad<VR_SKYBOUND.towerRadius+1.5;
 if(corridor&&!vrSb.insideCorridor&&elapsed>1.5){
  announce("MEGATOWER TRANSIT · CORE "+(p.pass===0?"1":"2"),1.15,"#b58cff");
  beep(140,.2,.12,"sawtooth");
 }
 vrSb.insideCorridor=corridor;
 vrSb.insideTower=p.inTower;
}

/* ---------- HUD panel ---------- */
function vrSkyboundHud(){
 const on=trackIndex===VR_SKYBOUND_INDEX&&!!VR_SKYBOUND_ROUTE;
 if(on!==vrSb.hudOn){
  vrSb.hudOn=on;
  const el=$("skyHud");if(el)el.classList.toggle("hide",!on);
 }
 if(!on)return;
 const R=VR_SKYBOUND_ROUTE;
 if(!vrSb.sectors||vrSb.sectors.length!==VR_SB_SECTOR_COUNT)vrSkyboundSectorsInit();
 const s=clamp(player.s,0,R.L);
 const alt=vrSkyboundAltKm(s);
 vrSetText("skyAlt",alt.toFixed(1));
 const fill=$("skyAltFill");
 if(fill)fill.style.width=clamp((alt-12)/60.4*100,0,100)+"%";
 vrSetText("skyZone",vrSkyboundZoneName(s));
 vrSetText("skyRot","ROT "+String(clamp(Math.floor(s/(R.L/6))+1,1,6))+" / 6");
 vrSetText("skyCp",String(vrSb.cp).padStart(2,"0")+" / 12");
 // last checkpoint split delta
 const ld=vrSb.lastDelta;
 vrSetText("skySplit",ld===null||ld===undefined?"—":(ld<=0?"-":"+")+abs(ld).toFixed(2)+"s");
 const spe=$("skySplit");
 if(spe)spe.style.color=ld===null||ld===undefined?"#8fb6d6":ld<=0?"#c8ff45":"#ff8a8a";
 // combined G + peak
 vrSetText("skyG",vrSb.g.toFixed(2)+" G · PK "+vrSb.peakG.toFixed(2));
 const ge=$("skyG");
 if(ge)ge.style.color=vrSb.g>VR_SKYBOUND.cornerG?"#ffad54":"#63efff";
 // mag-lock stability + hull
 const st=clamp(vrSb.stability,0,100),hu=clamp(vrSb.hull,0,100);
 vrSetText("skyStab",Math.round(st)+"%");
 const sfe=$("skyStabFill");
 if(sfe)sfe.style.width=st+"%";
 const ste=$("skyStab");
 if(ste)ste.style.color=st<45?"#ff5b6e":st<70?"#ffb14d":"#bd89ff";
 vrSetText("skyHull",Math.round(hu)+"%");
 const hfe=$("skyHullFill");
 if(hfe)hfe.style.width=hu+"%";
 const hue=$("skyHull");
 if(hue)hue.style.color=hu<45?"#ff5b6e":hu<70?"#ffb14d":"#63efff";
 // containment sector + life support
 const idx=vrSkyboundSectorIndexAt(s);
 const sec=vrSb.sectors[idx]||{integrity:100,pressure:101.3,temperature:22};
 vrSetText("skySector","S"+String(idx+1).padStart(2,"0")+" · "+Math.round(sec.integrity)+"% · "+sec.pressure.toFixed(1)+" kPa");
 const sece=$("skySector");
 if(sece)sece.style.color=sec.integrity<50?"#ff5b6e":sec.integrity<72?"#ffb14d":"#63efff";
 const regen=vrSb.regenPulse>0&&vrSb.regenRate>0;
 vrSetText("skyTemp",sec.temperature.toFixed(1)+"°C · ERS "+vrSb.ers.toFixed(1)+(regen?" ▲":""));
 const tmpe=$("skyTemp");
 if(tmpe)tmpe.style.color=regen?"#c8ff45":"#63efff";
 // predictive corner-speed envelope
 const env=vrSkyboundEnvelopeQuery(s,abs(player.v));
 if(env){
  vrSetText("skyLimit","TARGET "+Math.round(env.targetKmh)+" KM/H");
  vrSetText("skyBrakeCue",env.cue);
  const bfe=$("skyBrakeFill");
  if(bfe)bfe.style.width=clamp(abs(player.v)/max(1,env.target)*100,0,100)+"%";
  const cue=$("skyBrakeCue");
  if(cue)cue.style.color=env.cue==="BRAKE NOW"?"#ff5b6e":env.cue==="EASE OFF"?"#ffb14d":"#63efff";
 }
 // 12-cell sector strip
 const strip=$("skyStrip");
 if(strip){
  const cells=strip.children;
  for(let i=0;i<cells.length;i++){
   const q=vrSb.sectors[i];
   let cls="";
   if((vrSb.isoFlash>0&&vrSb.isoFlashSector===i)||q.integrity<50)cls="bad";
   else if(q.integrity<72)cls="warn";
   else if(i===idx)cls="cur";
   else if(i<idx)cls="done";
   if(cells[i].className!==cls)cells[i].className=cls;
  }
 }
 // alert banner + trace
 const al=$("skyAlert");
 if(al)al.classList.toggle("hide",!(vrSb.alertT>0&&vrSb.alert));
 vrSkyboundTraceDraw();
}`,
  'reset/step/HUD'
);

/* ---------------- 10. debug info ---------------- */
rep(
`  summit:{s:R.summit.s,x:+R.summit.x.toFixed(2),y:+R.summit.y.toFixed(2),z:+R.summit.z.toFixed(2)},
  stat:vrSb.stat,cp:vrSb.cp,cpTimes:vrSb.cpTimes.map(t=>+t.toFixed(2))
 };
}`,
`  summit:{s:R.summit.s,x:+R.summit.x.toFixed(2),y:+R.summit.y.toFixed(2),z:+R.summit.z.toFixed(2)},
  stat:vrSb.stat,cp:vrSb.cp,cpTimes:vrSb.cpTimes.map(t=>+t.toFixed(2)),
  systems:{
   hull:+vrSb.hull.toFixed(1),stability:+vrSb.stability.toFixed(1),
   g:+vrSb.g.toFixed(2),peakG:+vrSb.peakG.toFixed(2),cornerG:+vrSb.cornerG.toFixed(2),
   ers:+vrSb.ers.toFixed(2),regenRate:+vrSb.regenRate.toFixed(2),penalty:+vrSb.penalty.toFixed(1),
   collisions:vrSb.collisions,breaches:vrSb.breaches,isolations:vrSb.isolations,
   sector:vrSkyboundSectorIndexAt(player.s),
   temperature:+vrSb.temperature.toFixed(1),pressure:+vrSb.pressure.toFixed(1),
   sectors:vrSb.sectors?vrSb.sectors.map(q=>({
    i:q.i+1,integrity:+q.integrity.toFixed(1),pressure:+q.pressure.toFixed(1),
    temperature:+q.temperature.toFixed(1),breaches:q.breaches,isolated:!!q.isolated
   })):[],
   envelope:vrSkyboundEnvelopeQuery(player.s,abs(player.v))
  },
  splits:{
   run:vrSb.runSplits.map(t=>+t.toFixed(2)),
   deltas:vrSb.splitDeltas.map(t=>t===null?null:+t.toFixed(2)),
   best:vrSb.bestSplits?{total:+vrSb.bestSplits.total.toFixed(2),splits:vrSb.bestSplits.splits.map(t=>+t.toFixed(2))}:null
  },
  orbital:vrSb.orbitalStat
 };
}`,
  'info'
);

/* ---------------- 11. physics hooks ---------------- */
rep(
` if(player.brake){
  accel-=braking*(38*wet+7);
 }else if(braking>.12&&gas<.05&&vf<=.5){`,
` if(player.brake){
  accel-=braking*(38*wet+7);
  vrSkyboundRegen(dt,braking,vf,grounded,wrecked);
 }else if(braking>.12&&gas<.05&&vf<=.5){`,
  'regen hook'
);
rep(
` const gripRate=
  (player.drift?2.5:8.2)*wet*spec.grip*(grounded?1:.14)*(wrecked?.08:1);`,
` const gripRate=
  (player.drift?2.5:8.2)*wet*spec.grip*(grounded?1:.14)*(wrecked?.08:1)*
  (trackIndex===VR_SKYBOUND_INDEX?vrSkyboundGripFactor():1);`,
  'grip factor'
);
rep(
`  if(rolledZone){
   const sbImpact=abs(player.w);
   player.w=-sign*min(abs(player.w)*.2,1.0);
   if(player.yawVel*sign<0)player.yawVel*=.4;
   if(speedAbs>8){
    const sp=Math.hypot(player.u,player.w)||1;
    const k=max(0,1-(dt*(trackIndex===VR_SKYBOUND_INDEX?13:2.4))/sp);
    player.u*=k;player.w*=k;
   }
   if(trackIndex===VR_SKYBOUND_INDEX&&sbImpact>2.4&&player.cooldown<=0){
    player.cooldown=.55;crash(.9);player.u*=.9;announce("VESSEL WALL",.6,"#ff6b8e");
   }
  }else{`,
`  if(rolledZone||trackIndex===VR_SKYBOUND_INDEX){
   const sbImpact=abs(player.w);
   player.w=-sign*min(abs(player.w)*.2,1.0);
   if(player.yawVel*sign<0)player.yawVel*=.4;
   if(speedAbs>8){
    const sp=Math.hypot(player.u,player.w)||1;
    const k=max(0,1-(dt*(trackIndex===VR_SKYBOUND_INDEX?13:2.4))/sp);
    player.u*=k;player.w*=k;
   }
   if(trackIndex===VR_SKYBOUND_INDEX&&sbImpact>2.4&&player.cooldown<=0){
    player.cooldown=.55;crash(.9);player.u*=.9;
    vrSkyboundWallImpact(sign,sbImpact,player.s);
   }
  }else{`,
  'vessel wall branch'
);
rep(
` vrUpdateTrackGear(prevS,player.s,dt);
 vrSkyboundStep(prevS,player.s,dt);`,
` vrUpdateTrackGear(prevS,player.s,dt);
 vrSkyboundSystems(dt);
 vrSkyboundStep(prevS,player.s,dt);`,
  'systems step'
);

/* ---------------- 12. HUD regen glow ---------------- */
rep(
` $("boostFill").style.width=player.nitro+"%";`,
` $("boostFill").style.width=player.nitro+"%";
 $("boostBar").classList.toggle("regen",trackIndex===VR_SKYBOUND_INDEX&&vrSb.regenPulse>0&&vrSb.regenRate>0);`,
  'boost regen class'
);

/* ---------------- 13. results lines ---------------- */
rep(
`  (trackIndex===VR_SKYBOUND_INDEX?"ALTITUDE &nbsp; <b>72.4 KM · "+vrSb.cp+"/12 CHECKPOINTS</b><br>":"")+`,
`  (trackIndex===VR_SKYBOUND_INDEX?vrSkyboundResultLines():"")+`,
  'results lines'
);

/* ---------------- 14. tour facts ---------------- */
rep(
`  "<span>CHECKPOINTS <b>12</b></span>"+
  "<span>GRID <b>"+modeCarCount()+" CARS</b></span>":`,
`  "<span>CHECKPOINTS <b>12</b></span>"+
  "<span>SYSTEMS <b>CONTAINMENT · ERS · MAG-LOCK</b></span>"+
  "<span>GRID <b>"+modeCarCount()+" CARS</b></span>":`,
  'tour facts'
);

/* ---------------- 15. debug API ---------------- */
rep(
` skybound:()=>vrSkyboundInfo(),
 skyboundHide:(n,on)=>vrSkyboundHide(n,on),`,
` skybound:()=>vrSkyboundInfo(),
 skyboundImpact:(v=10,side=1)=>vrSkyboundWallImpact(Number(side)||1,Number(v),player.s),
 skyboundEnvelope:(s,v)=>vrSkyboundEnvelopeQuery(s===undefined?player.s:s,v===undefined?abs(player.v):Number(v)),
 skyboundHide:(n,on)=>vrSkyboundHide(n,on),`,
  'debug API'
);

fs.writeFileSync(file, h);
console.log('VOLT RUSH 13.0 applied: ' + file + ' (' + h.length + ' bytes)');
