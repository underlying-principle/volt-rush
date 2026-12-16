#!/usr/bin/env node
/* VOLT RUSH 12.0 — Skybound Circuit (Circuit 13).
   Applies the Circuit 13 patch to volt-rush/index.html:
     - appends the 13th circuit to vrExtraTracks
     - generalises the authored-route accessors (vrSky*) so they serve both
       Circuit 01's sky extension and the whole of Circuit 13
     - routes trackIndex 12 through its own sample table, world builder, sky,
       physics step, HUD, minimap and 4th architectural camera
     - splices the Skybound route + world blocks from tools/snippets/skybound/
   Idempotent guard: refuses to run twice. Run from the workspace root:
       node volt-rush/tools/apply-volt-rush-12.js
*/
const fs = require('fs'), path = require('path');
const file = path.join(__dirname, '..', 'index.html');
let h = fs.readFileSync(file, 'utf8');

if (h.includes('VR_SKYBOUND_INDEX')) { console.log('already applied — nothing to do'); process.exit(0); }

function rep(find, repl, label, expect = 1) {
  let count = 0, idx = 0;
  while ((idx = h.indexOf(find, idx)) !== -1) { count++; idx += find.length; }
  if (count !== expect) throw new Error(`anchor [${label}] expected ${expect} got ${count}`);
  h = h.replace(find, () => repl);
}
function ins(after, add, label) { rep(after, after + add, label); }

const routeSrc = fs.readFileSync(path.join(__dirname, 'snippets', 'skybound', 'route.js'), 'utf8');
const worldSrc = fs.readFileSync(path.join(__dirname, 'snippets', 'skybound', 'world.js'), 'utf8');

/* ---------------- 1. circuit list ---------------- */
rep(
`   "HYPERION PASS",
   "FINAL PROTOCOL"
  ]
 }

];`,
`   "HYPERION PASS",
   "FINAL PROTOCOL"
  ]
 },

 {
  name:"Skybound Circuit",
  length:7724,
  base:4,
  fog:0x6f9cc4,
  sky:["#06132b","#194477","#c6e9ff","#4679a3"],
  sun:0xfff1dc,
  light:0xfff6ea,
  ambient:0xd8ebff,
  asphalt:0x26364a,
  rail:0x63efff,
  rain:false,
  description:"72.4 km megatower · 6 rotations · 2 core transits",
  grip:.92,
  pace:1.16,
  sectors:[
   "STRATOSPHERE · LAUNCH DECK",
   "MEGATOWER TRANSIT · CORE 1",
   "MESOSPHERE · ENTRY SPIRAL",
   "ORBITAL CROWN · SUMMIT"
  ]
 }

];`, 'circuit 13 entry');

/* ---------------- 2. save migration unlocks circuit 13 ---------------- */
rep(
`  Math.max(2,Number(save.unlocked)||0),
  0,11
 );`,
`  Math.max(2,Number(save.unlocked)||0),
  0,12
 );`, 'unlocked clamp 1');
rep(`save.unlocked=max(save.unlocked,min(11,idx+1));`, `save.unlocked=max(save.unlocked,min(12,idx+1));`, 'unlocked clamp 2');
rep(`save.unlocked=clamp(save.unlocked,0,11);`, `save.unlocked=clamp(save.unlocked,0,12);`, 'unlocked clamp 3');

/* ---------------- 3. route accessors serve both authored routes ---------------- */
rep(
`function vrSkyTotal(){return VR_SKY_ROUTE?VR_SKY_CUT+VR_SKY_ROUTE.L:VR_CITY_LENGTH;}
function vrSkyQ(s){const T=vrSkyTotal();return ((s%T)+T)%T;}
function vrSkyAt(s){return trackIndex===0&&!vrSkyOff&&!!VR_SKY_ROUTE&&vrSkyQ(s)>=VR_SKY_CUT;}
function vrSkyDist(s){return vrSkyQ(s)-VR_SKY_CUT;}
function vrSkyIdx(s){
 const R=VR_SKY_ROUTE,d=clamp(vrSkyQ(s)-VR_SKY_CUT,0,R.L),i=Math.floor(d);
 return{i,t:d-i};
}
function vrSkyHeading(s){const R=VR_SKY_ROUTE,{i,t}=vrSkyIdx(s),a=R.tab[i],b=R.tab[i+1]||a;return a.h+(b.h-a.h)*t;}
function vrSkyHeight(s){const R=VR_SKY_ROUTE,{i,t}=vrSkyIdx(s),a=R.tab[i],b=R.tab[i+1]||a;return a.y+(b.y-a.y)*t;}
function vrSkyGrade(s){const R=VR_SKY_ROUTE,{i,t}=vrSkyIdx(s),a=R.tab[i],b=R.tab[i+1]||a;return a.g+(b.g-a.g)*t;}
function vrSkyCurvature(s){const R=VR_SKY_ROUTE,{i,t}=vrSkyIdx(s),a=R.tab[i],b=R.tab[i+1]||a;return a.k+(b.k-a.k)*t;}
function vrSkyMetric(s){return vrSkyAt(s)?Math.hypot(1,vrSkyGrade(s)):1;}
function vrSkyGravity(s){const g=vrSkyAt(s)?vrSkyGrade(s):0;return -9.81*g/Math.hypot(1,g);}
function vrSkyBank(s){
 if(!vrSkyAt(s))return 0;
 const R=VR_SKY_ROUTE,{i,t}=vrSkyIdx(s),a=R.tab[i],b=R.tab[i+1]||a;
 return (a.b||0)+((b.b||0)-(a.b||0))*t;
}`,
`/* v12: two authored routes share these accessors — Circuit 01's sky extension
   (after VR_SKY_CUT) and Circuit 13's whole point-to-point Skybound ascent. */
function vrSkyCur(){return trackIndex===VR_SKYBOUND_INDEX?VR_SKYBOUND_ROUTE:VR_SKY_ROUTE;}
function vrSkyCut(){return trackIndex===VR_SKYBOUND_INDEX?0:VR_SKY_CUT;}
function vrSkyTotal(){
 if(trackIndex===VR_SKYBOUND_INDEX)return VR_SKYBOUND_ROUTE?VR_SKYBOUND_ROUTE.L:1;
 return VR_SKY_ROUTE?VR_SKY_CUT+VR_SKY_ROUTE.L:VR_CITY_LENGTH;
}
function vrSkyQ(s){
 if(trackIndex===VR_SKYBOUND_INDEX)return clamp(s,0,vrSkyTotal());
 const T=vrSkyTotal();return ((s%T)+T)%T;
}
function vrSkyAt(s){
 if(vrSkyOff)return false;
 if(trackIndex===VR_SKYBOUND_INDEX)return !!VR_SKYBOUND_ROUTE;
 return trackIndex===0&&!!VR_SKY_ROUTE&&vrSkyQ(s)>=VR_SKY_CUT;
}
function vrSkyDist(s){return vrSkyQ(s)-vrSkyCut();}
function vrSkyIdx(s){
 const R=vrSkyCur(),d=clamp(vrSkyQ(s)-vrSkyCut(),0,R.L),i=Math.floor(d);
 return{i,t:d-i};
}
function vrSkyHeading(s){const R=vrSkyCur(),{i,t}=vrSkyIdx(s),a=R.tab[i],b=R.tab[i+1]||a;return a.h+(b.h-a.h)*t;}
function vrSkyHeight(s){const R=vrSkyCur(),{i,t}=vrSkyIdx(s),a=R.tab[i],b=R.tab[i+1]||a;return a.y+(b.y-a.y)*t;}
function vrSkyGrade(s){const R=vrSkyCur(),{i,t}=vrSkyIdx(s),a=R.tab[i],b=R.tab[i+1]||a;return a.g+(b.g-a.g)*t;}
function vrSkyCurvature(s){const R=vrSkyCur(),{i,t}=vrSkyIdx(s),a=R.tab[i],b=R.tab[i+1]||a;return a.k+(b.k-a.k)*t;}
function vrSkyMetric(s){return vrSkyAt(s)?Math.hypot(1,vrSkyGrade(s)):1;}
function vrSkyGravity(s){const g=vrSkyAt(s)?vrSkyGrade(s):0;return -9.81*g/Math.hypot(1,g);}
function vrSkyBank(s){
 if(!vrSkyAt(s))return 0;
 const R=vrSkyCur(),{i,t}=vrSkyIdx(s),a=R.tab[i],b=R.tab[i+1]||a;
 return (a.b||0)+((b.b||0)-(a.b||0))*t;
}`, 'sky accessors');

rep(
` const R=VR_SKY_ROUTE;if(!R||!vrSkyAt(s))return null;
 const d=vrSkyQ(s)-VR_SKY_CUT;`,
` const R=vrSkyCur();if(!R||!vrSkyAt(s))return null;
 const d=vrSkyQ(s)-vrSkyCut();`, 'vrSkyRing');

rep(
` const R=VR_SKY_ROUTE,d=vrSkyDist(s);
 for(const z of R.zones)if(d>=z.s0&&d<z.s1)return z.name;`,
` const R=vrSkyCur(),d=vrSkyDist(s);
 for(const z of R.zones)if(d>=z.s0&&d<z.s1)return z.name;`, 'vrSkyZoneName');

/* ---------------- 4. route evaluation ---------------- */
rep(
`function vrBasePointAt(s,lateral=0,height=0){
 const L=track.length;s=mod(s,L);`,
`function vrBasePointAt(s,lateral=0,height=0){
 if(trackIndex===VR_SKYBOUND_INDEX&&VR_SKYBOUND_ROUTE)return vrSkyboundPoint(s,lateral,height);
 const L=track.length;s=mod(s,L);`, 'vrBasePointAt');

rep(
`function point(s,lateral=0,height=0){
 const L=track.length;s=mod(s,L);`,
`function point(s,lateral=0,height=0){
 if(trackIndex===VR_SKYBOUND_INDEX&&VR_SKYBOUND_ROUTE)return vrSkyboundPoint(s,lateral,height);
 const L=track.length;s=mod(s,L);`, 'point');

rep(
`function vrSurfaceFrame(s,pitchOverride=null){
 s=mod(s,track.length);`,
`function vrSurfaceFrame(s,pitchOverride=null){
 s=trackIndex===VR_SKYBOUND_INDEX?clamp(s,0,track.length):mod(s,track.length);`, 'vrSurfaceFrame');

rep(
` if(!vrCompiled)return vrSplitWiden(s,ROAD);`,
` if(!vrCompiled)return vrSplitWiden(s,trackIndex===VR_SKYBOUND_INDEX?VR_SKYBOUND.halfWidth:ROAD);`, 'roadHalfWidth');

/* ---------------- 5. planning functions stay empty on Circuit 13 ---------------- */
rep(
`function vrPlanStuntZones(){
 vrZones=[];
 const L=track.length;`,
`function vrPlanStuntZones(){
 vrZones=[];
 if(trackIndex===VR_SKYBOUND_INDEX)return;
 const L=track.length;`, 'planStuntZones');

rep(
`function vrPlanSplitRoute(){
 vrSplits=[];

 const L=track.length;`,
`function vrPlanSplitRoute(){
 vrSplits=[];
 if(trackIndex===VR_SKYBOUND_INDEX)return;

 const L=track.length;`, 'planSplitRoute');

rep(
`function vrPlanTunnels(){
 vrTunnels=[];

 const L=track.length;`,
`function vrPlanTunnels(){
 vrTunnels=[];
 if(trackIndex===VR_SKYBOUND_INDEX)return;

 const L=track.length;`, 'planTunnels');

rep(
`function vrPlanBridges(){
 vrBridges=[];

 const L=track.length;
 if(!fineSamples.length)return;`,
`function vrPlanBridges(){
 vrBridges=[];
 if(trackIndex===VR_SKYBOUND_INDEX)return;

 const L=track.length;
 if(!fineSamples.length)return;`, 'planBridges');

/* ---------------- 6. sample build ---------------- */
rep(
` if(trackIndex===0){track.length=VR_CITY_LENGTH;vrSkyOff=true;}
 vrCompileTrack();`,
` if(trackIndex===0){track.length=VR_CITY_LENGTH;vrSkyOff=true;}
 if(trackIndex===VR_SKYBOUND_INDEX){
  vrCompileTrack();vrPlanStuntZones();vrPlanSplitRoute();vrPlanTunnels();vrPlanEarthCore();
  vrSkyboundSamples();
  return;
 }
 vrCompileTrack();`, 'buildSamples');

/* ---------------- 7. world build / sky / lighting / update ---------------- */
rep(
` track=tracks[trackIndex];

 buildSamples();`,
` track=tracks[trackIndex];

 if(trackIndex===VR_SKYBOUND_INDEX){vrSkyboundBuildWorld();return;}

 buildSamples();`, 'WTbuild');

rep(
`function WTmakeSky(){
 if(sky){`,
`function WTmakeSky(){
 if(trackIndex===VR_SKYBOUND_INDEX&&VR_SKYBOUND_ROUTE){vrSkyboundMakeSky();return;}
 if(sky){`, 'WTmakeSky');

rep(
`function vrUpdateLighting(dt){

 if(vrTimeMode==="auto"&&`,
`function vrUpdateLighting(dt){

 if(trackIndex===VR_SKYBOUND_INDEX&&VR_SKYBOUND_ROUTE){vrNightAmount=.32;return;}

 if(vrTimeMode==="auto"&&`, 'vrUpdateLighting');

rep(
`function WTupdate(dt){

 if(state!=="paused")WTclock+=dt;`,
`function WTupdate(dt){

 if(trackIndex===VR_SKYBOUND_INDEX&&VR_SKYBOUND_ROUTE){vrSkyboundUpdate(dt);return;}

 if(state!=="paused")WTclock+=dt;`, 'WTupdate');

rep(
`function WTnightLights(){

 for(const item of WTlights){`,
`function WTnightLights(){
 if(trackIndex===VR_SKYBOUND_INDEX)return;

 for(const item of WTlights){`, 'WTnightLights');

/* ---------------- 8. HUD + minimap ---------------- */
rep(
`function drawMap(){
 mc.clearRect(0,0,380,380);`,
`function drawMap(){
 if(trackIndex===VR_SKYBOUND_INDEX&&VR_SKYBOUND_ROUTE){vrSkyboundDrawMap();return;}
 mc.clearRect(0,0,380,380);`, 'drawMap');

rep(
` show("stuntHud",airborne);
 if(airborne)vrSetText("airTime",player.airTime.toFixed(2));

 updateModeHud();
}`,
` show("stuntHud",airborne);
 if(airborne)vrSetText("airTime",player.airTime.toFixed(2));

 vrSkyboundHud();
 updateModeHud();
}`, 'updateHudFast');

/* ---------------- 9. cameras ---------------- */
rep(
`function switchCamera(){
 cameraMode=(cameraMode+1)%3;
 snapCamera=true;

 announce(
  ["CHASE CAMERA","SPORT CAMERA","HOOD CAMERA"][cameraMode],
  .8,"#bbfaff"
 );
}`,
`function switchCamera(){
 const skyCam=trackIndex===VR_SKYBOUND_INDEX;
 cameraMode=(cameraMode+1)%(skyCam?4:3);
 snapCamera=true;

 announce(
  ["CHASE CAMERA","SPORT CAMERA","HOOD CAMERA","ARCHITECTURAL CAMERA"][cameraMode],
  .8,"#bbfaff"
 );
}`, 'switchCamera');

rep(
` if(state==="countdown"){
  updateCountdownCamera(dt);
  return;
 }

 camera.clearViewOffset();`,
` if(state==="countdown"){
  updateCountdownCamera(dt);
  return;
 }

 if(cameraMode===3&&trackIndex===VR_SKYBOUND_INDEX&&VR_SKYBOUND_ROUTE){vrSkyboundArchCamera(dt);return;}

 camera.clearViewOffset();`, 'updateCamera');

/* ---------------- 10. physics hooks ---------------- */
rep(
`  if(rolledZone){
   player.w=-sign*min(abs(player.w)*.2,1.0);
   if(player.yawVel*sign<0)player.yawVel*=.4;
   if(speedAbs>8){
    const sp=Math.hypot(player.u,player.w)||1;
    const k=max(0,1-(dt*2.4)/sp);
    player.u*=k;player.w*=k;
   }
  }else{`,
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
  }else{`, 'wall response');

rep(
` vrUpdateTrackGear(prevS,player.s,dt);

 updateEnemies(dt);`,
` vrUpdateTrackGear(prevS,player.s,dt);
 vrSkyboundStep(prevS,player.s,dt);

 updateEnemies(dt);`, 'skybound step');

rep(
`  const aLat=vrSkyAt(ss)?10.6+9.81*Math.abs(vrSkyBank(ss)):17;`,
`  const aLat=vrSkyAt(ss)?(trackIndex===VR_SKYBOUND_INDEX?9.81*VR_SKYBOUND.cornerG*.86:10.6+9.81*Math.abs(vrSkyBank(ss))):17;`, 'autopilot grip');

rep(
`    const vc=Math.sqrt((9.3+9.81*Math.abs(vrSkyBank(a.s+d)))/c);`,
`    const vc=Math.sqrt((trackIndex===VR_SKYBOUND_INDEX?9.81*VR_SKYBOUND.cornerG*.80:9.3+9.81*Math.abs(vrSkyBank(a.s+d)))/c);`, 'rival grip');

rep(
` particlePositions.fill(-10000);
 for(const p of particleData)p.life=0;

 resetKeys();
}`,
` particlePositions.fill(-10000);
 for(const p of particleData)p.life=0;

 vrSkyboundReset();
 resetKeys();
}`, 'resetPlayer');

/* ---------------- 11. tour facts + results ---------------- */
rep(
` $("tpFacts").innerHTML=
  "<span>LENGTH <b>"+(track.length/1000).toFixed(2)+" KM</b></span>"+
  "<span>LAPS <b>1</b></span>"+
  "<span>TURNS <b>"+(corners||"FLOW")+"</b></span>"+
  "<span>MEGA RAMPS <b>"+rampCount+"</b></span>"+
  "<span>GRID <b>"+modeCarCount()+" CARS</b></span>";`,
` $("tpFacts").innerHTML=trackIndex===VR_SKYBOUND_INDEX&&VR_SKYBOUND_ROUTE?
  "<span>LENGTH <b>"+(track.length/1000).toFixed(2)+" KM</b></span>"+
  "<span>ALTITUDE <b>12.0 → 72.4 KM</b></span>"+
  "<span>ROTATIONS <b>6</b></span>"+
  "<span>CORE TRANSITS <b>2</b></span>"+
  "<span>CHECKPOINTS <b>12</b></span>"+
  "<span>GRID <b>"+modeCarCount()+" CARS</b></span>":
  "<span>LENGTH <b>"+(track.length/1000).toFixed(2)+" KM</b></span>"+
  "<span>LAPS <b>1</b></span>"+
  "<span>TURNS <b>"+(corners||"FLOW")+"</b></span>"+
  "<span>MEGA RAMPS <b>"+rampCount+"</b></span>"+
  "<span>GRID <b>"+modeCarCount()+" CARS</b></span>";`, 'tpFacts');

rep(
` $("results").innerHTML=
  "RACE TIME &nbsp; <b>"+formatTime(elapsed)+"</b><br>"+
  "FASTEST LAP &nbsp; <b>"+formatTime(bestLap)+"</b><br>"+`,
` $("results").innerHTML=
  "RACE TIME &nbsp; <b>"+formatTime(elapsed)+"</b><br>"+
  (trackIndex===VR_SKYBOUND_INDEX?"ALTITUDE &nbsp; <b>72.4 KM · "+vrSb.cp+"/12 CHECKPOINTS</b><br>":"")+
  "FASTEST LAP &nbsp; <b>"+formatTime(bestLap)+"</b><br>"+`, 'finishRace');

/* ---------------- 12. HUD markup + styles ---------------- */
rep(
` <div id="timerBox">
  <div id="timer">00:00.000</div>
  <div id="lapTime">LAP 00:00.000</div>
  <div id="modeStatus" class="hide"></div>
 </div>`,
` <div id="timerBox">
  <div id="timer">00:00.000</div>
  <div id="lapTime">LAP 00:00.000</div>
  <div id="modeStatus" class="hide"></div>
 </div>

 <div id="skyHud" class="hide">
  <div class="skyAltRow"><small>ALTITUDE</small><b id="skyAlt">12.0</b><span>KM</span></div>
  <div id="skyAltBar"><i id="skyAltFill"></i></div>
  <div class="skyRow"><small>ZONE</small><b id="skyZone">STRATOSPHERE · LAUNCH DECK</b></div>
  <div class="skyRow"><small>ROTATION</small><b id="skyRot">ROT 1 / 6</b></div>
  <div class="skyRow"><small>CHECKPOINT</small><b id="skyCp">00 / 12</b></div>
  <div class="skyRow"><small>LATERAL G</small><b id="skyG">0.00</b></div>
 </div>`, 'skyHud markup');

rep(
`#wtDistrict{
 position:absolute;
 left:50%;
 bottom:39px;`,
`#skyHud{
 position:absolute;
 left:27px;
 bottom:228px;
 width:238px;
 padding:11px 13px 10px;
 background:linear-gradient(150deg,#071327e0,#0a1730b8);
 border:1px solid #7fd8ff33;
 border-left:3px solid var(--cyan);
 border-radius:6px;
 backdrop-filter:blur(7px);
 text-shadow:0 2px 7px #000;
 pointer-events:none
}
#skyHud.hide{display:none}
.skyAltRow{display:flex;align-items:baseline;gap:5px}
.skyAltRow small{font-size:8px;font-weight:900;letter-spacing:2px;color:#9fd8ff;margin-right:auto}
#skyAlt{font-size:30px;font-weight:1000;font-style:italic;line-height:1;color:#eaf8ff;font-variant-numeric:tabular-nums}
.skyAltRow span{font-size:10px;font-weight:900;letter-spacing:1px;color:var(--cyan)}
#skyAltBar{height:3px;margin:6px 0 8px;background:#ffffff22;overflow:hidden}
#skyAltFill{display:block;height:100%;width:0;background:linear-gradient(90deg,#2d6bff,#5ff2ff,#bd89ff);box-shadow:0 0 9px #5ff2ff}
.skyRow{display:flex;justify-content:space-between;gap:8px;font-size:8px;font-weight:900;letter-spacing:1px;line-height:18px;color:#8fb6d6}
.skyRow b{color:var(--cyan);font-size:8px;letter-spacing:.4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:178px}
@media(max-width:800px){
 #skyHud{left:12px;bottom:206px;width:176px;padding:7px 9px}
 #skyAlt{font-size:22px}
 .skyRow{line-height:14px}
 .skyRow b{max-width:118px;font-size:8px}
}
#wtDistrict{
 position:absolute;
 left:50%;
 bottom:39px;`, 'skyHud css');

/* ---------------- 13. debug hooks ---------------- */
rep(
` skyRoute:()=>{
  const R=VR_SKY_ROUTE;`,
` skybound:()=>vrSkyboundInfo(),
 skyboundHide:(n,on)=>vrSkyboundHide(n,on),
 skyboundRayAt:(s,x0,h0,x1,h1)=>vrSkyboundRayAt(s,x0,h0,x1,h1),
 skyboundRayCam:(nx,ny)=>vrSkyboundRayCam(nx,ny),
 skyboundClearance:()=>vrSkyboundClearance(),
 skyRoute:()=>{
  const R=VR_SKY_ROUTE;`, 'VRDebug hooks');

/* ---------------- 14. version strings ---------------- */
rep('<title>VOLT RUSH — WORLD TOUR 11.0</title>', '<title>VOLT RUSH — WORLD TOUR 12.0</title>', 'title');
rep('subtitle.textContent="WORLD TOUR / 11.0";', 'subtitle.textContent="WORLD TOUR / 12.0";', 'subtitle');
rep('a.download="Volt-Rush-World-Tour-11.0.html";', 'a.download="Volt-Rush-World-Tour-12.0.html";', 'download');

/* ---------------- 15. splice the Skybound route + world blocks ---------------- */
rep(
`const ROAD=8;
const STEP=4;`,
routeSrc + '\n' + worldSrc + '\n' + `const ROAD=8;
const STEP=4;`, 'splice skybound blocks');

fs.writeFileSync(file, h);
console.log('VOLT RUSH 12.0 applied — index.html', h.length, 'chars');
