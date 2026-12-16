#!/usr/bin/env node
/* VOLT RUSH 14.0 — XENOTHYR: THE ETERNAL MACHINE WORLD (Circuit 14).
   Integrates Batch 04 into the main single-file game as a first-class circuit:
     - new 11.6 km point-to-point route with a full 3D frame table
     - six authored districts, 18 checkpoint gates, 5 phase gateways
     - true 360-degree road-frame inversion (Dimensional Fold)
     - exact 170 m / 165 m helical ascent around a reactor core
     - rotating 4D tesseract projections, deep-space shader, gas giant, ocean
     - 16th vehicle: AETHRYN AXIOM-01 (522 / 644.4 km/h)
     - Phase Shift / Energy Shield / Gravity Override / Spatial Echo
     - bespoke HUD, minimap, fourth orbital camera, persisted sector splits
   Idempotent guard: refuses to run twice. Run from the workspace root:
       node volt-rush/tools/apply-volt-rush-14.js
*/
const fs=require('fs'),path=require('path');
const file=path.join(__dirname,'..','index.html');
let h=fs.readFileSync(file,'utf8');

if(h.includes('VR_XN_SYS_VERSION')){console.log('already applied — nothing to do');process.exit(0);}

function rep(find,repl,label,expect=1){
 let count=0,idx=0;
 while((idx=h.indexOf(find,idx))!==-1){count++;idx+=find.length;}
 if(count!==expect)throw new Error(`anchor [${label}] expected ${expect} got ${count}`);
 h=h.replace(find,()=>repl);
}
function ins(after,add,label){rep(after,after+add,label);}

const routeSrc=fs.readFileSync(path.join(__dirname,'snippets','xenothyr','route.js'),'utf8');
const systemsSrc=fs.readFileSync(path.join(__dirname,'snippets','xenothyr','systems.js'),'utf8');
const worldSrc=fs.readFileSync(path.join(__dirname,'snippets','xenothyr','world.js'),'utf8');
const hudSrc=fs.readFileSync(path.join(__dirname,'snippets','xenothyr','hud.js'),'utf8');

/* ---------------- 1. title ---------------- */
rep('<title>VOLT RUSH — WORLD TOUR 13.0</title>','<title>VOLT RUSH — WORLD TOUR 14.0</title>','title');

/* ---------------- 2. HUD CSS ---------------- */
ins(`@media(max-width:600px) and (orientation:portrait){
 #skyAlert{top:124px}
}
`,
`/* ===== v14 Xenothyr expedition HUD ===== */
#xenoHud{
 position:absolute;left:24px;bottom:228px;width:306px;padding:10px 13px 10px;
 background:linear-gradient(150deg,#071327e8,#0a1730c4 58%,#150b2ad6);
 border:1px solid #9a8cff3d;border-left:3px solid #b58cff;border-radius:8px;
 backdrop-filter:blur(8px);text-shadow:0 2px 7px #000;pointer-events:none;
 box-shadow:0 10px 34px #0006,inset 0 0 26px #6a4cff12
}
#xenoHud.hide{display:none}
.xnTop{display:flex;justify-content:space-between;align-items:flex-start;gap:8px}
.xnTop small,.xnDual small,.xnMeter small,.xnRow small{display:block;font-size:7px;font-weight:900;letter-spacing:1.5px;color:#9a9fd0;line-height:11px}
.xnTop b{display:block;font-size:12px;font-weight:1000;letter-spacing:.5px;color:#f0eaff;line-height:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:214px}
#xnCp{font-size:9px;font-weight:900;letter-spacing:.6px;color:#c9a2ff;background:#1a1040b8;border:1px solid #b58cff55;border-radius:4px;padding:3px 6px;white-space:nowrap}
.xnBar{height:3px;background:#ffffff1a;border-radius:2px;margin:6px 0;overflow:hidden}
.xnBar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#6a4cff,#b58cff,#63efff,#ffd27a);box-shadow:0 0 9px #b58cff}
.xnDual{display:flex;gap:10px;margin-bottom:5px}
.xnDual>div{flex:1;min-width:0}
.xnDual b{display:block;font-size:9px;letter-spacing:.3px;color:#7df6ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:15px}
#xnSplit{color:#8fb6d6}
.xnMeter{margin:4px 0 3px}
.xnMeter>small{display:flex;justify-content:space-between;align-items:baseline;gap:8px;line-height:13px;margin-bottom:2px}
.xnMeter>small b{font-size:8px;color:#63efff;letter-spacing:.4px;white-space:nowrap}
.xnMeter>i{display:block;height:4px;background:#ffffff1a;border-radius:2px;overflow:hidden}
.xnMeter>i>em{display:block;height:100%;width:100%;background:linear-gradient(90deg,#2d6bff,#63efff)}
#xnHullFill{background:linear-gradient(90deg,#1fc8a6,#63efff)!important}
#xnEnergyFill{background:linear-gradient(90deg,#6b4dff,#c9a2ff,#ff8fe6)!important}
#xnCueFill{background:linear-gradient(90deg,#63efff,#ffd27a)!important}
.xnRow{display:flex;justify-content:space-between;gap:8px;font-size:8px;font-weight:900;letter-spacing:1px;line-height:16px;color:#8fb6d6}
.xnRow b{color:#63efff;font-size:8px;letter-spacing:.4px;white-space:nowrap}
.xnAbilities{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin-top:8px;pointer-events:auto}
.xnAb{position:relative;padding:5px 3px 4px;border-radius:6px;background:#0a1230d8;border:1px solid #ffffff1c;color:#c8d4ee;text-align:center;overflow:hidden;cursor:pointer;transition:border-color .15s,background .15s,transform .1s}
.xnAb kbd{display:inline-block;font:900 8px Arial;letter-spacing:.5px;color:#0a1020;background:#c8d4ee;border-radius:3px;padding:1px 4px;margin-right:3px}
.xnAb span{font-size:8px;font-weight:900;letter-spacing:.7px}
.xnAb small{display:block;font-size:7px;font-weight:900;letter-spacing:.8px;color:#7f8fb8;margin-top:2px;line-height:10px}
.xnAb i{display:block;height:2px;background:#ffffff18;margin-top:3px;border-radius:2px;overflow:hidden}
.xnAb i em{display:block;height:100%;width:0;background:#8f7bff}
.xnAb.ready{border-color:#b58cff99;background:linear-gradient(160deg,#1a1450e0,#0c1638d8);box-shadow:0 0 12px #8a6cff33,inset 0 0 12px #8a6cff1c}
.xnAb.ready kbd{background:#c9a2ff}
.xnAb.ready small{color:#c9a2ff}
.xnAb.active{border-color:#63efff;background:linear-gradient(160deg,#0d3a55e0,#151048e0);box-shadow:0 0 16px #63efff55}
.xnAb.active kbd{background:#63efff}
.xnAb.active small{color:#63efff}
.xnAb.active i em{background:#63efff}
.xnAb.locked{opacity:.72}
.xnAb.locked small{color:#ff9b9b}
#xnPrompt{
 position:absolute;left:0;right:0;bottom:calc(100% + 8px);display:flex;align-items:center;justify-content:center;gap:7px;
 padding:6px 10px;border-radius:6px;background:linear-gradient(100deg,#1b0f42ee,#0b1236e6);
 border:1px solid #b58cff66;color:#e7d8ff;font-size:9px;font-weight:900;letter-spacing:1px;
 box-shadow:0 0 20px #8a5cff44;animation:xnPromptPulse .7s ease-in-out infinite alternate;pointer-events:none;white-space:nowrap
}
#xnPrompt.hide{display:none}
#xnPrompt kbd{background:#c9a2ff;color:#120a2e;font:900 9px Arial;padding:2px 6px;border-radius:3px}
#xnPrompt.ready{border-color:#63efff99;color:#eafcff;box-shadow:0 0 22px #63efff44}
#xnPrompt.ready kbd{background:#63efff}
@keyframes xnPromptPulse{from{filter:brightness(.92)}to{filter:brightness(1.18)}}
#xnBanner{
 position:absolute;left:50%;top:92px;transform:translateX(-50%) translateY(-8px);min-width:min(520px,80vw);
 padding:11px 26px 12px;text-align:center;background:linear-gradient(180deg,#070d24ee,#100a2ae4);
 border:1px solid var(--xnb,#b58cff);border-top:3px solid var(--xnb,#b58cff);border-radius:6px;
 box-shadow:0 12px 50px #0009,0 0 34px #6a4cff44;opacity:0;pointer-events:none;z-index:13;
 transition:opacity .35s ease,transform .35s ease
}
#xnBanner.on{opacity:1;transform:translateX(-50%) translateY(0)}
#xnBanner small{display:block;font-size:8px;font-weight:900;letter-spacing:4px;color:var(--xnb,#b58cff);line-height:12px}
#xnBanner b{display:block;font-size:21px;font-weight:1000;font-style:italic;letter-spacing:1.2px;color:#f6f2ff;line-height:26px;text-shadow:0 0 18px #6a4cffaa}
#xnBanner span{display:block;font-size:8px;font-weight:900;letter-spacing:2.4px;color:#aeb9dc;line-height:14px}
#notice.xeno{font-size:clamp(15px,2.05vw,28px);letter-spacing:1.4px;top:25%}
#boostBar.xeno #boostFill{background:linear-gradient(90deg,#4a2dff,#b58cff,#ff8fe6,#63efff);box-shadow:0 0 15px #b58cff}
@media(max-width:800px){
 #xenoHud{left:10px;bottom:226px;width:216px;padding:7px 9px}
 #xenoHud .xnOpt{display:none}
 .xnTop b{font-size:9px;max-width:156px;letter-spacing:.2px}
 .xnDual b{font-size:8px}
 .xnAb{padding:4px 2px 3px}
 .xnAb span{font-size:7px;letter-spacing:.3px}
 .xnAb kbd{font-size:7px;padding:1px 3px;margin-right:1px}
 .xnAbilities{gap:3px;margin-top:5px}
 #xnBanner{top:80px;padding:8px 14px 9px;min-width:min(360px,78vw)}
 #xnBanner b{font-size:15px;line-height:20px}
 #xnBanner span{font-size:7px;letter-spacing:1.5px}
 #xnPrompt{font-size:8px;padding:5px 7px;white-space:normal;text-align:center}
 #notice.xeno{top:30%;font-size:15px;letter-spacing:.8px}
}
@media(max-height:600px){
 #xenoHud .xnOpt{display:none}
}
@media(max-height:510px){
 #xenoHud{bottom:190px;padding:6px 8px 6px}
 #xenoHud .xnBar{margin:4px 0}
 #xenoHud .xnDual{margin-bottom:2px}
 #xenoHud .xnDual b{line-height:12px}
 #xenoHud .xnMeter{margin:2px 0 1px}
 #xenoHud .xnMeter>small{line-height:11px;margin-bottom:1px}
 #xenoHud .xnRow{line-height:12px}
 #xenoHud .xnAbilities{margin-top:4px;gap:3px}
 #xenoHud .xnAb{padding:3px 2px 2px}
 #xenoHud .xnAb small{line-height:9px;margin-top:1px}
 #xenoHud .xnAb i{margin-top:2px}
 #xnBanner{top:62px;padding:5px 12px 6px}
 #xnBanner b{font-size:13px;line-height:17px}
 #xnBanner span{display:none}
 #xnPrompt{bottom:calc(100% + 5px)}
 #notice.xeno{top:27%;font-size:14px;letter-spacing:.6px}
}
@media(max-width:600px) and (orientation:portrait){
 #xnBanner{top:124px}
 #xenoHud{bottom:226px}
 #notice.xeno{top:24%}
}
`,
'HUD CSS');

/* ---------------- 3. HUD markup ---------------- */
rep(` <div id="skyAlert" class="hide"><small id="skyAlertKicker">CONTAINMENT</small><b id="skyAlertText">VESSEL BREACH</b></div>`,
` <div id="skyAlert" class="hide"><small id="skyAlertKicker">CONTAINMENT</small><b id="skyAlertText">VESSEL BREACH</b></div>

 <div id="xenoHud" class="hide">
  <div class="xnTop">
   <div><small>REGION</small><b id="xnRegion">01 · ARRIVAL EXPANSE</b></div>
   <span id="xnCp">CP 00/18</span>
  </div>
  <div class="xnBar"><i id="xnProgress"></i></div>
  <div class="xnDual">
   <div><small>LIVE SECTOR</small><b id="xnZone">COSMIC TWILIGHT</b></div>
   <div><small>LAST SPLIT</small><b id="xnSplit">—</b></div>
  </div>
  <div class="xnMeter"><small>HULL INTEGRITY <b id="xnHull">100%</b></small><i><em id="xnHullFill"></em></i></div>
  <div class="xnMeter"><small>AETHER CAPACITOR <b id="xnEnergy">100%</b></small><i><em id="xnEnergyFill"></em></i></div>
  <div class="xnRow"><small>GRAVITY LOAD</small><b id="xnG">0.00 G · PK 0.00</b></div>
  <div class="xnMeter xnOpt"><small><span id="xnLimit">TARGET 522 KM/H</span><b id="xnCue">ON TARGET</b></small><i><em id="xnCueFill"></em></i></div>
  <div class="xnAbilities" id="xnAbilities">
   <button class="xnAb ready" data-xn="phase"><kbd>Q</kbd><span>PHASE</span><i><em></em></i><small>READY</small></button>
   <button class="xnAb ready" data-xn="shield"><kbd>E</kbd><span>SHIELD</span><i><em></em></i><small>READY</small></button>
   <button class="xnAb ready" data-xn="gravity"><kbd>G</kbd><span>GRAVITY</span><i><em></em></i><small>READY</small></button>
   <button class="xnAb ready" data-xn="echo"><kbd>Z</kbd><span>ECHO</span><i><em></em></i><small>READY</small></button>
  </div>
  <div id="xnPrompt" class="hide"><kbd>Q</kbd><span id="xnPromptText">PHASE JUMP READY</span></div>
 </div>
 <div id="xnBanner"><small id="xnBannerKicker">DISTRICT 01 / 06</small><b id="xnBannerTitle">ARRIVAL EXPANSE</b><span id="xnBannerSub">CRYSTAL PLAINS · RINGED GIANT</span></div>`,
'HUD markup');

rep(' subtitle.textContent="WORLD TOUR / 12.0";',' subtitle.textContent="WORLD TOUR / 14.0";','menu subtitle');

rep(`   GRIP ASSIST HOLDS THE LINE THROUGH BENDS — HOLD STEER TO U-TURN<br>`,
`   GRIP ASSIST HOLDS THE LINE THROUGH BENDS — HOLD STEER TO U-TURN<br>
   XENOTHYR: Q PHASE · E SHIELD · G GRAVITY · Z SPATIAL ECHO<br>`,
'help text');

/* ---------------- 4. save + 16th vehicle ---------------- */
rep('const VR_VEHICLE_COUNT=15;','const VR_VEHICLE_COUNT=16;','vehicle count');
rep(' owned:Array.from({length:VR_VEHICLE_COUNT},(_,i)=>i===0),',' owned:Array.from({length:VR_VEHICLE_COUNT},(_,i)=>i===0||i===15),','initial owned');
rep(` save.owned[0]=true;
 save.credits=max(0,Number(save.credits)||0);`,
` save.owned[0]=true;
 save.owned[15]=true;
 save.credits=max(0,Number(save.credits)||0);`,
'migrate owned');
rep(` save.unlocked=clamp(
  Math.max(2,Number(save.unlocked)||0),
  0,12
 );`,
` save.unlocked=clamp(
  Math.max(2,Number(save.unlocked)||0),
  0,13
 );`,
'migrate unlocked 1');
rep(' save.unlocked=clamp(save.unlocked,0,12);',
` // v14: players who already conquered Circuit 13 keep their progression into Xenothyr.
 if(save.completed&&save.completed[12])save.unlocked=max(save.unlocked,13);
 save.unlocked=clamp(save.unlocked,0,13);`,
'migrate unlocked 2');

rep(`   cabinRise:.32,cabinFall:.45,
   wheelZ:1.52,wheelR:.37,track:1.08
  }
 }
];

const tracks=[`,
`   cabinRise:.32,cabinFall:.45,
   wheelZ:1.52,wheelR:.37,track:1.08
  }
 },
 {
  name:"AETHRYN AXIOM-01",
  class:"X",
  price:0,
  speed:145,
  acceleration:31,
  grip:1.26,
  width:1.08,
  height:.80,
  length:1.12,
  spoiler:3,
  kit:{
   kind:"axiom",
   halfLen:2.56,halfW:1.08,bodyTop:.66,crown:.17,ride:.11,
   noseDrop:.32,tailDrop:.03,noseTaper:.42,tailTaper:.24,
   cabinZ0:-.86,cabinZ1:.58,cabinH:1.02,cabinW:.60,cabinBase:.64,
   cabinRise:.34,cabinFall:.48,
   wheelZ:1.54,wheelR:.37,track:1.08
  }
 }
];

const tracks=[`,
'vehicle list');

/* AXIOM-01 bodywork hardware */
rep(`  for(const side of [-1,1]){
   const tip=cylinder(body,material.rim,side*.16,kit.bodyTop-.06,L+.04,.08,.08,.2,12);
   tip.rotation.x=PI/2;
  }
 }

 mergeParts(body);`,
`  for(const side of [-1,1]){
   const tip=cylinder(body,material.rim,side*.16,kit.bodyTop-.06,L+.04,.08,.08,.2,12);
   tip.rotation.x=PI/2;
  }
 }else if(kit.kind==="axiom"){
  // AETHRYN AXIOM-01: antimatter spine, hover pods, quad thrusters, halo wing.
  const wing=box(body,carbon,0,kit.bodyTop+.50,L-.04,kit.halfW*2.36,.055,.54);
  wing.rotation.x=-.16;
  for(const side of [-1,1]){
   box(body,carbon,side*kit.halfW*.42,kit.bodyTop+.27,L-.05,.07,.52,.16);
   // painted outer blades laid over the carbon plane, each with a cyan energy strip
   const blade=box(body,paint,side*kit.halfW*.88,kit.bodyTop+.535,L-.04,kit.halfW*.64,.024,.5);
   blade.rotation.x=-.16;
   const strip=box(body,material.cyan,side*kit.halfW*.6,kit.bodyTop+.556,L-.04,kit.halfW*.48,.02,.06);
   strip.rotation.x=-.16;
   const tipStrip=box(body,material.cyan,side*kit.halfW*1.1,kit.bodyTop+.556,L-.04,kit.halfW*.2,.02,.05);
   tipStrip.rotation.x=-.16;
   // swept endplates with a light blade on the outer face
   box(body,paint,side*kit.halfW*1.18,kit.bodyTop+.52,L-.04,.04,.46,.62);
   box(body,material.cyan,side*kit.halfW*1.202,kit.bodyTop+.52,L-.04,.018,.24,.54);
   // halo hoops mounted on the wingtips
   const halo=addMesh(body,new T.TorusGeometry(.44,.028,6,22,PI),material.cyan,side*kit.halfW*1.18,kit.bodyTop+.52,L-.04);
   halo.rotation.y=PI/2;
   const halo2=addMesh(body,new T.TorusGeometry(.54,.018,6,22,PI),paint,side*kit.halfW*1.18,kit.bodyTop+.52,L-.04);
   halo2.rotation.y=PI/2;
   box(body,carbon,side*kit.halfW*1.02,kit.ride+.24,-.2,.36,.34,2.1);
   const ring=addMesh(body,new T.TorusGeometry(.3,.055,6,16),material.cyan,side*kit.halfW*1.08,kit.ride+.24,-L*.62);
   ring.rotation.y=PI/2;
   const fin=box(body,paint,side*kit.halfW*.3,kit.bodyTop+.34,L*.62,.07,.42,1.1);
   fin.rotation.x=-.24;
  }
  for(let i=0;i<5;i++){
   box(body,material.cyan,0,kit.bodyTop+.075,-L*.66+i*.78,.22,.035,.46);
  }
  box(body,carbon,0,kit.ride+.01,-L-.16,kit.halfW*2.35,.035,.5);
  for(const side of [-1,1]){
   box(body,carbon,side*kit.halfW*1.16,kit.ride+.16,-L-.16,.04,.32,.52);
  }
  box(body,carbon,0,kit.cabinH+.04,(kit.cabinZ0+kit.cabinZ1)*.5,kit.cabinW*.4,.08,.56);
  for(const side of [-1,1]){
   const tip=cylinder(body,material.rim,side*.34,kit.bodyTop-.02,L+.04,.085,.085,.24,12);
   tip.rotation.x=PI/2;
  }
 }

 mergeParts(body);`,
'axiom bodywork');

/* ---------------- 5. Circuit 14 track entry ---------------- */
rep(`  sectors:[
   "STRATOSPHERE · LAUNCH DECK",
   "MEGATOWER TRANSIT · CORE 1",
   "MESOSPHERE · ENTRY SPIRAL",
   "ORBITAL CROWN · SUMMIT"
  ]
 }

];`,
`  sectors:[
   "STRATOSPHERE · LAUNCH DECK",
   "MEGATOWER TRANSIT · CORE 1",
   "MESOSPHERE · ENTRY SPIRAL",
   "ORBITAL CROWN · SUMMIT"
  ]
 },

 {
  name:"Xenothyr",
  length:11591,
  base:4,
  fog:0x0a1638,
  sky:["#04081e","#1b1552","#6a4cff","#63efff"],
  sun:0xffe8cc,
  light:0xfff0dc,
  ambient:0xc8d8ff,
  asphalt:0x1a2033,
  rail:0x63efff,
  rain:false,
  description:"Eternal Machine World · 6 districts · 360° fold · reactor helix · 5 abilities",
  grip:.97,
  pace:1.16,
  sectors:[
   "ARRIVAL EXPANSE",
   "ENDLESS MEGACITY",
   "DIMENSIONAL COMPLEX",
   "CELESTIAL OCEAN",
   "PLANETARY MACHINE CORE",
   "GALACTIC OBSERVATORY"
  ]
 }

];`,
'track 14 entry');

/* ---------------- 6. sky accessors for the shared 3D route ---------------- */
rep(`function vrSkyCur(){return trackIndex===VR_SKYBOUND_INDEX?VR_SKYBOUND_ROUTE:VR_SKY_ROUTE;}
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
}`,
`function vrSkyCur(){return trackIndex===VR_SKYBOUND_INDEX?VR_SKYBOUND_ROUTE:trackIndex===VR_XENO_INDEX?VR_XENO_ROUTE:VR_SKY_ROUTE;}
function vrSkyCut(){return trackIndex===VR_SKYBOUND_INDEX||trackIndex===VR_XENO_INDEX?0:VR_SKY_CUT;}
function vrSkyTotal(){
 if(trackIndex===VR_SKYBOUND_INDEX)return VR_SKYBOUND_ROUTE?VR_SKYBOUND_ROUTE.L:1;
 if(trackIndex===VR_XENO_INDEX)return VR_XENO_ROUTE?VR_XENO_ROUTE.L:1;
 return VR_SKY_ROUTE?VR_SKY_CUT+VR_SKY_ROUTE.L:VR_CITY_LENGTH;
}
function vrSkyQ(s){
 if(trackIndex===VR_SKYBOUND_INDEX||trackIndex===VR_XENO_INDEX)return clamp(s,0,vrSkyTotal());
 const T=vrSkyTotal();return ((s%T)+T)%T;
}
function vrSkyAt(s){
 if(vrSkyOff)return false;
 if(trackIndex===VR_SKYBOUND_INDEX)return !!VR_SKYBOUND_ROUTE;
 if(trackIndex===VR_XENO_INDEX)return !!VR_XENO_ROUTE;
 return trackIndex===0&&!!VR_SKY_ROUTE&&vrSkyQ(s)>=VR_SKY_CUT;
}`,
'sky accessors');

rep(` const R=vrSkyCur();if(!R||!vrSkyAt(s))return null;
 const d=vrSkyQ(s)-vrSkyCut();
 for(let i=0;i<R.rings.length;i++){const r=R.rings[i];if(d>=r.s0&&d<=r.s1)return r;}`,
` const R=vrSkyCur();if(!R||!R.rings||!vrSkyAt(s))return null;
 const d=vrSkyQ(s)-vrSkyCut();
 for(let i=0;i<R.rings.length;i++){const r=R.rings[i];if(d>=r.s0&&d<=r.s1)return r;}`,
'sky ring guard');

/* ---------------- 7. insert Xenothyr snippets before vrSmoothstep ---------------- */
rep(`function vrSmoothstep(t){`,
`/* ============================================================
   XENOTHYR — CIRCUIT 14 (Batch 04)
   ============================================================ */
`+routeSrc+'\n\n'+systemsSrc+'\n\n'+worldSrc+'\n\n'+hudSrc+'\n\nfunction vrSmoothstep(t){',
'xenothyr snippets');

/* ---------------- 8. width / point / frame hooks ---------------- */
rep(` if(!vrCompiled)return vrSplitWiden(s,trackIndex===VR_SKYBOUND_INDEX?VR_SKYBOUND.halfWidth:ROAD);`,
` if(!vrCompiled)return vrSplitWiden(s,trackIndex===VR_SKYBOUND_INDEX?VR_SKYBOUND.halfWidth:trackIndex===VR_XENO_INDEX?VR_XENO.halfWidth:ROAD);`,
'half width');

rep(`function vrBasePointAt(s,lateral=0,height=0){
 if(trackIndex===VR_SKYBOUND_INDEX&&VR_SKYBOUND_ROUTE)return vrSkyboundPoint(s,lateral,height);`,
`function vrBasePointAt(s,lateral=0,height=0){
 if(trackIndex===VR_XENO_INDEX&&VR_XENO_ROUTE)return vrXnPoint(s,lateral,height);
 if(trackIndex===VR_SKYBOUND_INDEX&&VR_SKYBOUND_ROUTE)return vrSkyboundPoint(s,lateral,height);`,
'vrBasePointAt');

rep(`function point(s,lateral=0,height=0){
 if(trackIndex===VR_SKYBOUND_INDEX&&VR_SKYBOUND_ROUTE)return vrSkyboundPoint(s,lateral,height);`,
`function point(s,lateral=0,height=0){
 if(trackIndex===VR_XENO_INDEX&&VR_XENO_ROUTE)return vrXnPoint(s,lateral,height);
 if(trackIndex===VR_SKYBOUND_INDEX&&VR_SKYBOUND_ROUTE)return vrSkyboundPoint(s,lateral,height);`,
'point');

rep(`function vrSurfaceFrame(s,pitchOverride=null){
 s=trackIndex===VR_SKYBOUND_INDEX?clamp(s,0,track.length):mod(s,track.length);`,
`function vrSurfaceFrame(s,pitchOverride=null){
 if(trackIndex===VR_XENO_INDEX&&VR_XENO_ROUTE){const f=vrXnFrame(s);return{F:f.F,R:f.R,U:f.U,pitch:f.pitch,roll:f.roll};}
 s=trackIndex===VR_SKYBOUND_INDEX?clamp(s,0,track.length):mod(s,track.length);`,
'vrSurfaceFrame');

/* ---------------- 9. build + update hooks ---------------- */
rep(`function buildSamples(){
 // While the downtown loop is sampled, always use the city formulas: the
 // previous build's sky route must not leak into heading() for s >= VR_SKY_CUT.
 if(trackIndex===0){track.length=VR_CITY_LENGTH;vrSkyOff=true;}`,
`function buildSamples(){
 // While the downtown loop is sampled, always use the city formulas: the
 // previous build's sky route must not leak into heading() for s >= VR_SKY_CUT.
 if(trackIndex===VR_XENO_INDEX){vrXnSamples();return;}
 if(trackIndex===0){track.length=VR_CITY_LENGTH;vrSkyOff=true;}`,
'buildSamples xeno');

rep(` if(trackIndex===VR_SKYBOUND_INDEX){vrSkyboundBuildWorld();return;}

 buildSamples();`,
` if(trackIndex===VR_SKYBOUND_INDEX){vrSkyboundBuildWorld();return;}
 if(trackIndex===VR_XENO_INDEX){vrXnBuildWorld();return;}

 buildSamples();`,
'WTbuild xeno');

rep(`function WTupdate(dt){

 if(trackIndex===VR_SKYBOUND_INDEX&&VR_SKYBOUND_ROUTE){vrSkyboundUpdate(dt);return;}`,
`function WTupdate(dt){

 if(trackIndex===VR_SKYBOUND_INDEX&&VR_SKYBOUND_ROUTE){vrSkyboundUpdate(dt);return;}
 if(trackIndex===VR_XENO_INDEX&&VR_XENO_ROUTE){vrXnUpdate(dt);return;}`,
'WTupdate xeno');

rep(`function vrUpdateLighting(dt){

 if(trackIndex===VR_SKYBOUND_INDEX&&VR_SKYBOUND_ROUTE){vrNightAmount=.32;return;}`,
`function vrUpdateLighting(dt){

 if(trackIndex===VR_SKYBOUND_INDEX&&VR_SKYBOUND_ROUTE){vrNightAmount=.32;return;}
 if(trackIndex===VR_XENO_INDEX&&VR_XENO_ROUTE){vrNightAmount=.25;return;}`,
'vrUpdateLighting xeno');

rep(`function WTmakeSky(){
 if(trackIndex===VR_SKYBOUND_INDEX&&VR_SKYBOUND_ROUTE){vrSkyboundMakeSky();return;}`,
`function WTmakeSky(){
 if(trackIndex===VR_SKYBOUND_INDEX&&VR_SKYBOUND_ROUTE){vrSkyboundMakeSky();return;}
 if(trackIndex===VR_XENO_INDEX&&VR_XENO_ROUTE){vrXnMakeSky();return;}`,
'WTmakeSky xeno');

rep(`function WTnightLights(){
 if(trackIndex===VR_SKYBOUND_INDEX)return;`,
`function WTnightLights(){
 if(trackIndex===VR_SKYBOUND_INDEX||trackIndex===VR_XENO_INDEX)return;`,
'WTnightLights xeno');

/* ---------------- 10. gear orientation follows the full 3D frame ---------------- */
rep(`   const p=point(g.s,g.x,1.5);
   group.position.copy(p);
   group.rotation.y=-heading(g.s);

   world.add(group);`,
`   const p=point(g.s,g.x,1.5);
   vrOrient(group,g.s,1.5,g.x);

   world.add(group);`,
'gear nitro orient');

rep(`   const p=point(g.s,g.x,.55);
   mesh.position.copy(p);
   mesh.rotation.y=-heading(g.s);`,
`   const p=point(g.s,g.x,.55);
   vrOrient(mesh,g.s,.55,g.x);`,
'gear smash orient');

rep(`   const p=point(g.s,0,.6);
   mesh.position.copy(p);
   mesh.rotation.y=-heading(g.s);`,
`   const p=point(g.s,0,.6);
   vrOrient(mesh,g.s,.6,g.x);`,
'gear hazard orient');

rep(`   const p=point(g.s,g.x,.62);
   mesh.position.copy(p);
   mesh.rotation.y=-heading(g.s);`,
`   const p=point(g.s,g.x,.62);
   vrOrient(mesh,g.s,.62,g.x);`,
'gear gate orient');

rep(`   g.mesh.position.copy(point(g.s,g.x,.6));
   g.mesh.rotation.y=-heading(g.s);`,
`   vrOrient(g.mesh,g.s,.6,g.x);`,
'gear hazard update orient');

rep(`    player.v=min(spec.speed+25,player.v);
    announce("BOOST PAD",.62,"#7dfcff");`,
`    player.v=min(trackIndex===VR_XENO_INDEX?VR_XENO.boostSpeed:spec.speed+25,player.v);
    announce("BOOST PAD",.62,"#7dfcff");`,
'pad speed cap');

/* ---------------- 11. physics hooks ---------------- */
rep(`function vrAutoSpeedLimit(s,v){
 const L=track.length;
 let lim=spec.speed*.97;`,
`function vrAutoSpeedLimit(s,v){
 const L=track.length;
 if(trackIndex===VR_XENO_INDEX&&VR_XENO_ROUTE){
  const env=vrXnEnvelopeAt(s);
  return min(spec.speed>=VR_XENO.maxSpeed?VR_XENO.boostSpeed:VR_XENO.maxSpeed,env*1.02);
 }
 let lim=spec.speed*.97;`,
'auto speed limit xeno');

rep(`  const skyB=vrSkyBank(player.s);
  if(skyB)player.w+=9.81*Math.sin(skyB)*dt;
 }`,
`  const skyB=vrSkyBank(player.s);
  if(skyB&&trackIndex!==VR_XENO_INDEX)player.w+=9.81*Math.sin(skyB)*dt;
  if(trackIndex===VR_XENO_INDEX)vrXnLateralForce(dt);
 }`,
'lateral force');

rep(` const maxV=spec.speed+25+(infectedNow?10:0);`,
` const maxV=vrXnMaxSpeed(player.boost,infectedNow);`,
'max speed xeno');

rep(`  player.nitro=min(100,player.nitro+3.45*dt);
 }

 if(infectedNow)player.nitro=100;`,
`  player.nitro=min(100,player.nitro+vrXnPassiveRecharge()*dt);
 }

 if(infectedNow)player.nitro=100;`,
'passive recharge xeno');

rep(`  (player.drift?2.5:8.2)*wet*spec.grip*(grounded?1:.14)*(wrecked?.08:1)*
  (trackIndex===VR_SKYBOUND_INDEX?vrSkyboundGripFactor():1);`,
`  (player.drift?2.5:8.2)*wet*spec.grip*(grounded?1:.14)*(wrecked?.08:1)*
  (trackIndex===VR_SKYBOUND_INDEX?vrSkyboundGripFactor():trackIndex===VR_XENO_INDEX?vrXnGripFactor():1);`,
'grip factor xeno');

rep(` )||Math.abs(skyBankNow)>.02;

 if(grounded&&rolledNow&&!wrecked){`,
` )||Math.abs(skyBankNow)>.02||(trackIndex===VR_XENO_INDEX&&vrXnRollWeight(player.s)>.01);

 if(grounded&&rolledNow&&!wrecked){`,
'rolledNow xeno');

rep(` const stressLimit=skyCorner?14:25;`,
` const stressLimit=skyCorner?(trackIndex===VR_XENO_INDEX&&vrXe.gravityT>0?24:14):25;`,
'stress limit xeno');

rep(`  if(rolledZone||trackIndex===VR_SKYBOUND_INDEX){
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
`  if(rolledZone||trackIndex===VR_SKYBOUND_INDEX||trackIndex===VR_XENO_INDEX){
   const sbImpact=abs(player.w);
   player.w=-sign*min(abs(player.w)*.2,1.0);
   if(player.yawVel*sign<0)player.yawVel*=.4;
   if(speedAbs>8){
    const sp=Math.hypot(player.u,player.w)||1;
    const k=max(0,1-(dt*(trackIndex===VR_SKYBOUND_INDEX?13:trackIndex===VR_XENO_INDEX?8:2.4))/sp);
    player.u*=k;player.w*=k;
   }
   if(trackIndex===VR_SKYBOUND_INDEX&&sbImpact>2.4&&player.cooldown<=0){
    player.cooldown=.55;crash(.9);player.u*=.9;
    vrSkyboundWallImpact(sign,sbImpact,player.s);
   }else if(trackIndex===VR_XENO_INDEX&&sbImpact>2.4&&player.cooldown<=0){
    player.cooldown=.55;
    vrXnWallImpact(sign,sbImpact,player.s);
   }
  }else{`,
'wall branch xeno');

rep(` vrUpdateTrackGear(prevS,player.s,dt);
 vrSkyboundSystems(dt);
 vrSkyboundStep(prevS,player.s,dt);`,
` vrUpdateTrackGear(prevS,player.s,dt);
 vrSkyboundSystems(dt);
 vrSkyboundStep(prevS,player.s,dt);
 vrXnSystems(dt);
 vrXnStep(prevS,player.s,dt);`,
'xeno systems step');

/* ---------------- 12. rival AI on Xenothyr ---------------- */
rep(`  // Realistic corner deceleration on tight hairpins (R down to 28m)
  let target=(82*a.skill+assist)*
   (1-clamp(upcoming*22,0,.58));`,
`  // Realistic corner deceleration on tight hairpins (R down to 28m)
  let target=(82*a.skill+assist)*
   (1-clamp(upcoming*22,0,.58));
  if(trackIndex===VR_XENO_INDEX)target=(126+24*a.skill+assist*.6)*(1-clamp(upcoming*50,0,.45));`,
'rival target xeno');

rep(`   const skyG=vrSkyAt(a.s)?clamp(1-vrSkyGrade(a.s)*6,.34,1.16):1;
   a.v=min(target,a.v+dt*(15.2+a.skill*2.2)*skyG);
  }else{
   a.v=max(target,a.v-(wrecked?18:36)*dt);
  }

  if(vrSkyAt(a.s)){
   // Rivals obey the same physics of the climb: plan for the hairpins using
   // real braking distance, and lose speed uphill / gain it downhill.
   let lim=1e9;
   for(let d=0;d<=420;d+=12){
    const c=abs(curvature(a.s+d));
    if(c<2e-4)continue;
    const vc=Math.sqrt((trackIndex===VR_SKYBOUND_INDEX?9.81*VR_SKYBOUND.cornerG*.80:9.3+9.81*Math.abs(vrSkyBank(a.s+d)))/c);
    const vNow=Math.sqrt(vc*vc+2*6.2*d);
    if(vNow<lim)lim=vNow;
   }
   target=min(target,lim);
   target*=clamp(1-vrSkyGrade(a.s)*1.45,.6,1.14);
  }`,
`   const skyG=vrSkyAt(a.s)?clamp(1-vrSkyGrade(a.s)*6,.34,1.16):1;
   a.v=min(target,a.v+dt*(trackIndex===VR_XENO_INDEX?(24+a.skill*4):(15.2+a.skill*2.2))*skyG);
  }else{
   a.v=max(target,a.v-(wrecked?18:36)*dt);
  }

  if(trackIndex===VR_XENO_INDEX){
   // Axiom-class rivals plan with the same backward-pass envelope the player
   // sees on the HUD, over a 1.1 km braking horizon.
   let lim=VR_XENO.boostSpeed;
   const horizon=min(1100,a.v*a.v/14+140);
   for(let d=0;d<=horizon;d+=16){
    const vc=vrXnEnvelopeAt(a.s+d);
    const vNow=Math.sqrt(vc*vc+2*9.2*d);
    if(vNow<lim)lim=vNow;
   }
   target=min(target,lim);
   target*=clamp(1-vrSkyGrade(a.s)*1.2,.72,1.1);
  }else if(vrSkyAt(a.s)){
   // Rivals obey the same physics of the climb: plan for the hairpins using
   // real braking distance, and lose speed uphill / gain it downhill.
   let lim=1e9;
   for(let d=0;d<=420;d+=12){
    const c=abs(curvature(a.s+d));
    if(c<2e-4)continue;
    const vc=Math.sqrt((trackIndex===VR_SKYBOUND_INDEX?9.81*VR_SKYBOUND.cornerG*.80:9.3+9.81*Math.abs(vrSkyBank(a.s+d)))/c);
    const vNow=Math.sqrt(vc*vc+2*6.2*d);
    if(vNow<lim)lim=vNow;
   }
   target=min(target,lim);
   target*=clamp(1-vrSkyGrade(a.s)*1.45,.6,1.14);
  }`,
'rival envelope xeno');

// The envelope must gate the brake/accelerate decision itself: clamp the rival
// target BEFORE a.v is updated (the block above runs after the speed update).
rep(`  if(trackIndex===VR_XENO_INDEX){
   // Axiom-class rivals plan with the same backward-pass envelope the player
   // sees on the HUD, over a 1.1 km braking horizon.
   let lim=VR_XENO.boostSpeed;
   const horizon=min(1100,a.v*a.v/14+140);
   for(let d=0;d<=horizon;d+=16){
    const vc=vrXnEnvelopeAt(a.s+d);
    const vNow=Math.sqrt(vc*vc+2*9.2*d);
    if(vNow<lim)lim=vNow;
   }
   target=min(target,lim);
   target*=clamp(1-vrSkyGrade(a.s)*1.2,.72,1.1);
  }else if(vrSkyAt(a.s)){`,
`  if(vrSkyAt(a.s)){`,
'rival envelope remove late block');

rep(`  a.brake=a.v>target+3;

  if(a.v<target){
   // Sky High Protocol: rivals lose drive on steep climbs just like the player's`,
`  if(trackIndex===VR_XENO_INDEX){
   // Axiom-class rivals plan with the same backward-pass envelope the player
   // sees on the HUD, over a 1.1 km braking horizon, BEFORE deciding to brake
   // or accelerate, so the corner limit actually governs their speed.
   let lim=VR_XENO.boostSpeed;
   const horizon=min(1100,a.v*a.v/14+140);
   for(let d=0;d<=horizon;d+=16){
    const vc=vrXnEnvelopeAt(a.s+d);
    const vNow=Math.sqrt(vc*vc+2*9.2*d);
    if(vNow<lim)lim=vNow;
   }
   target=min(target,lim);
   target*=clamp(1-vrSkyGrade(a.s)*1.2,.72,1.1);
  }

  a.brake=a.v>target+3;

  if(a.v<target){
   // Sky High Protocol: rivals lose drive on steep climbs just like the player's`,
'rival envelope gate speed');

/* ---------------- 13. camera ---------------- */
rep(` if(cameraMode===3&&trackIndex===VR_SKYBOUND_INDEX&&VR_SKYBOUND_ROUTE){vrSkyboundArchCamera(dt);return;}

 camera.clearViewOffset();`,
` if(cameraMode===3&&trackIndex===VR_SKYBOUND_INDEX&&VR_SKYBOUND_ROUTE){vrSkyboundArchCamera(dt);return;}
 if(cameraMode===3&&trackIndex===VR_XENO_INDEX&&VR_XENO_ROUTE){vrXnArchCamera(dt);return;}

 camera.clearViewOffset();`,
'arch camera xeno');

rep(` const stunt=vrStuntFrame(rs);
 const a=heading(rs);

 let forward,right;
 if(stunt){`,
` const stunt=vrStuntFrame(rs);
 const a=heading(rs);
 const xeno=trackIndex===VR_XENO_INDEX&&!!VR_XENO_ROUTE;
 const xf=xeno?vrXnFrame(rs):null;

 let forward,right;
 if(xeno){
  const cy=cos(yaw),sy=sin(yaw);
  forward=V(
   xf.F.x*cy+xf.R.x*sy,
   xf.F.y*cy+xf.R.y*sy,
   xf.F.z*cy+xf.R.z*sy
  ).normalize();
  right=V(
   xf.R.x*cy-xf.F.x*sy,
   xf.R.y*cy-xf.F.y*sy,
   xf.R.z*cy-xf.F.z*sy
  ).normalize();
 }else if(stunt){`,
'camera forward xeno');

rep(` const upv=stunt&&stunt.z.kind!=="loop"?
  V(stunt.U.x,stunt.U.y,stunt.U.z):
  V(0,1,0);`,
` const upv=xeno?
  V(xf.U.x,xf.U.y,xf.U.z):
  stunt&&stunt.z.kind!=="loop"?
  V(stunt.U.x,stunt.U.y,stunt.U.z):
  V(0,1,0);`,
'camera up xeno');

rep(` distance+=cameraMode===2?0:boostEffect*.88;

 desiredCamera.copy(base)`,
` distance+=cameraMode===2?0:boostEffect*.88;

 // Spatial Echo chronal view: ease the camera up and back so all five
 // trailing projections stay in frame while the ability is active.
 if(xeno&&vrXe.echoT>0&&cameraMode!==2){
  const ew=clamp(vrXe.echoT/.5,0,1)*(1-vrXnRollWeight(rs)*.72);
  distance+=19.6*ew;
  height+=3.3*ew;
 }

 desiredCamera.copy(base)`,
'camera echo chronal view');

rep(` if(snapCamera||cameraMode===2||stunt){
  camera.position.copy(desiredCamera);`,
` if(snapCamera||cameraMode===2||stunt||(xeno&&vrXnRollWeight(rs)>.01)){
  camera.position.copy(desiredCamera);`,
'camera snap xeno');

rep(` if(!inLoop&&cameraMode!==2&&!stunt){
  let bestS=rs,bestD=1e9;`,
` if(!inLoop&&cameraMode!==2&&!stunt&&!xeno){
  let bestS=rs,bestD=1e9;`,
'camera clearance skip xeno');

rep(` // Derive camera roll from the same bank + lateral load source as the car body.
 if(!stunt){
  const bankRoll=-roadBank(rs)*.65*cos(yaw);
  const loadRoll=renderPlayer.bodyRoll*.45;
  camera.rotateZ(
   clamp(bankRoll+loadRoll,-.09,.09)
  );
 }`,
` // Derive camera roll from the same bank + lateral load source as the car body.
 if(xeno){
  camera.rotateZ(clamp(renderPlayer.bodyRoll*.42,-.06,.06));
 }else if(!stunt){
  const bankRoll=-roadBank(rs)*.65*cos(yaw);
  const loadRoll=renderPlayer.bodyRoll*.45;
  camera.rotateZ(
   clamp(bankRoll+loadRoll,-.09,.09)
  );
 }`,
'camera roll xeno');

/* previewCamera replacement: frame-relative up for Xenothyr (inherits 360 roll) */
const oldPreview=`function previewCamera(s,x,idx,lt){
 const f=vrSurfaceFrame(s);
 const stunt=vrStuntFrame(s);
 const base=point(s,x,1.0);
 const F=V(f.F.x,f.F.y,f.F.z).normalize();
 const R=V(f.R.x,f.R.y,f.R.z).normalize();
 const U=V(f.U.x,f.U.y,f.U.z).normalize();
 const WY=V(0,1,0);
 const UP=stunt&&(stunt.z.kind==="loop"||stunt.z.kind==="corkscrew")?U:WY;
 const side=idx%2?-1:1;
 let pos,look,fov;

 if(idx===0){
  // AERIAL CHASE — high three-quarter tracking shot of the whole road
  pos=base.clone()
   .addScaledVector(F,-lerp(30,22,lt))
   .addScaledVector(R,lerp(12,8,lt))
   .addScaledVector(WY,lerp(16,13,lt));
  look=base.clone().addScaledVector(F,38).addScaledVector(WY,1.5);
  fov=54;
 }else if(idx===1){
  // TRACKSIDE — camera waits beside the ribbon as the car sweeps past
  const ahead=lerp(34,22,lt);
  pos=point(s+ahead,side*(roadHalfWidth(s+ahead)+4.2),2.3);
  look=base.clone().addScaledVector(WY,.4);
  fov=46;
 }else if(idx===2){
  // HELI ORBIT — circling helicopter view of the corner and scenery
  const ang=lerp(-.7,.5,lt)*side;
  pos=base.clone()
   .addScaledVector(R,sin(ang)*42)
   .addScaledVector(F,cos(ang)*-18)
   .addScaledVector(WY,24);
  look=base.clone().addScaledVector(F,12).addScaledVector(WY,1);
  fov=50;
 }else if(idx===3){
  // LOW FRONT — road-level reverse tracking shot, car charging at camera
  pos=base.clone()
   .addScaledVector(F,lerp(13,9,lt))
   .addScaledVector(R,-2.6*side)
   .addScaledVector(WY,lerp(.8,1.15,lt));
  look=base.clone().addScaledVector(F,-2).addScaledVector(WY,.6);
  fov=60;
 }else if(idx===4){
  // HIGH SWEEP — drone sweep revealing the wider environment
  pos=base.clone()
   .addScaledVector(F,-lerp(52,42,lt))
   .addScaledVector(R,-side*lerp(20,14,lt))
   .addScaledVector(WY,lerp(34,27,lt));
  look=base.clone().addScaledVector(F,50).addScaledVector(WY,1);
  fov=58;
 }else{
  // CHASE PLANE — tight, fast chase shot into the final sector
  pos=base.clone()
   .addScaledVector(F,-lerp(11,8.5,lt))
   .addScaledVector(R,lerp(2.6,1.2,lt))
   .addScaledVector(WY,lerp(4.2,3.2,lt));
  look=base.clone().addScaledVector(F,26).addScaledVector(WY,1.2);
  fov=62;
 }

 const roadY=point(s,x,0).y;
 pos.y=max(pos.y,roadY+1.3);

 camera.position.copy(pos);
 camera.up.copy(UP);
 camera.lookAt(look);
 camera.fov=fov;
 camera.updateProjectionMatrix();
 hero.visible=true;
}`;
const newPreview=`function previewCamera(s,x,idx,lt){
 const f=vrSurfaceFrame(s);
 const stunt=vrStuntFrame(s);
 const xeno=trackIndex===VR_XENO_INDEX&&!!VR_XENO_ROUTE;
 const base=point(s,x,1.0);
 const F=V(f.F.x,f.F.y,f.F.z).normalize();
 const R=V(f.R.x,f.R.y,f.R.z).normalize();
 const U=V(f.U.x,f.U.y,f.U.z).normalize();
 const WY=V(0,1,0);
 const VUP=xeno?U:WY;
 const UP=xeno?U:stunt&&(stunt.z.kind==="loop"||stunt.z.kind==="corkscrew")?U:WY;
 const side=idx%2?-1:1;
 let pos,look,fov;

 if(idx===0){
  // AERIAL CHASE — high three-quarter tracking shot of the whole road
  pos=base.clone()
   .addScaledVector(F,-lerp(30,22,lt))
   .addScaledVector(R,lerp(12,8,lt))
   .addScaledVector(VUP,lerp(16,13,lt));
  look=base.clone().addScaledVector(F,38).addScaledVector(VUP,1.5);
  fov=54;
 }else if(idx===1){
  // TRACKSIDE — camera waits beside the ribbon as the car sweeps past
  const ahead=lerp(34,22,lt);
  pos=point(s+ahead,side*(roadHalfWidth(s+ahead)+4.2),2.3);
  look=base.clone().addScaledVector(VUP,.4);
  fov=46;
 }else if(idx===2){
  // HELI ORBIT — circling helicopter view of the corner and scenery
  const ang=lerp(-.7,.5,lt)*side;
  pos=base.clone()
   .addScaledVector(R,sin(ang)*42)
   .addScaledVector(F,cos(ang)*-18)
   .addScaledVector(VUP,24);
  look=base.clone().addScaledVector(F,12).addScaledVector(VUP,1);
  fov=50;
 }else if(idx===3){
  // LOW FRONT — road-level reverse tracking shot, car charging at camera
  pos=base.clone()
   .addScaledVector(F,lerp(13,9,lt))
   .addScaledVector(R,-2.6*side)
   .addScaledVector(VUP,lerp(.8,1.15,lt));
  look=base.clone().addScaledVector(F,-2).addScaledVector(VUP,.6);
  fov=60;
 }else if(idx===4){
  // HIGH SWEEP — drone sweep revealing the wider environment
  pos=base.clone()
   .addScaledVector(F,-lerp(52,42,lt))
   .addScaledVector(R,-side*lerp(20,14,lt))
   .addScaledVector(VUP,lerp(34,27,lt));
  look=base.clone().addScaledVector(F,50).addScaledVector(VUP,1);
  fov=58;
 }else{
  // CHASE PLANE — tight, fast chase shot into the final sector
  pos=base.clone()
   .addScaledVector(F,-lerp(11,8.5,lt))
   .addScaledVector(R,lerp(2.6,1.2,lt))
   .addScaledVector(VUP,lerp(4.2,3.2,lt));
  look=base.clone().addScaledVector(F,26).addScaledVector(VUP,1.2);
  fov=62;
 }

 if(!xeno){
  const roadY=point(s,x,0).y;
  pos.y=max(pos.y,roadY+1.3);
 }

 camera.position.copy(pos);
 camera.up.copy(UP);
 camera.lookAt(look);
 camera.fov=fov;
 camera.updateProjectionMatrix();
 hero.visible=true;
}`;
rep(oldPreview,newPreview,'previewCamera');

rep(` const skyCam=trackIndex===VR_SKYBOUND_INDEX;
 cameraMode=(cameraMode+1)%(skyCam?4:3);`,
` const skyCam=trackIndex===VR_SKYBOUND_INDEX||trackIndex===VR_XENO_INDEX;
 cameraMode=(cameraMode+1)%(skyCam?4:3);`,
'switchCamera xeno');

/* ---------------- 14. preview facts + reset + finish + HUD ---------------- */
rep(` $("tpFacts").innerHTML=trackIndex===VR_SKYBOUND_INDEX&&VR_SKYBOUND_ROUTE?
  "<span>LENGTH <b>"+(track.length/1000).toFixed(2)+" KM</b></span>"+`,
` $("tpFacts").innerHTML=trackIndex===VR_XENO_INDEX&&VR_XENO_ROUTE?
  "<span>LENGTH <b>"+(track.length/1000).toFixed(2)+" KM</b></span>"+
  "<span>DISTRICTS <b>6</b></span>"+
  "<span>CHECKPOINTS <b>18</b></span>"+
  "<span>FRAME INVERSION <b>360°</b></span>"+
  "<span>REACTOR HELIX <b>+165 M</b></span>"+
  "<span>ABILITIES <b>PHASE · SHIELD · GRAVITY · ECHO</b></span>"+
  "<span>GRID <b>"+modeCarCount()+" CARS</b></span>":
  trackIndex===VR_SKYBOUND_INDEX&&VR_SKYBOUND_ROUTE?
  "<span>LENGTH <b>"+(track.length/1000).toFixed(2)+" KM</b></span>"+`,
'preview facts xeno');

rep(` vrSkyboundReset();
 resetKeys();
}`,
` vrSkyboundReset();
 vrXnReset();
 resetKeys();
}`,
'resetPlayer xeno');

rep(` reward+=earnings;
 save.credits+=reward;
 vrCompleteCircuit();`,
` reward+=earnings;
 save.credits+=reward;
 vrCompleteCircuit();
 if(trackIndex===VR_XENO_INDEX)vrXnFinishRecord();`,
'finish record xeno');

rep(`  (trackIndex===VR_SKYBOUND_INDEX?vrSkyboundResultLines():"")+`,
`  (trackIndex===VR_SKYBOUND_INDEX?vrSkyboundResultLines():trackIndex===VR_XENO_INDEX?vrXnResultLines():"")+`,
'results lines xeno');

rep(` $("boostBar").classList.toggle("regen",trackIndex===VR_SKYBOUND_INDEX&&vrSb.regenPulse>0&&vrSb.regenRate>0);`,
` $("boostBar").classList.toggle("regen",(trackIndex===VR_SKYBOUND_INDEX&&vrSb.regenPulse>0&&vrSb.regenRate>0)||(trackIndex===VR_XENO_INDEX&&(vrXe.phaseT>0||vrXe.shieldT>0||vrXe.gravityT>0||vrXe.echoT>0)));`,
'boost regen xeno');

rep(` vrSkyboundHud();
 updateModeHud();`,
` vrSkyboundHud();
 vrXnHud();
 updateModeHud();`,
'HUD xeno call');

rep(`function drawMap(){
 if(trackIndex===VR_SKYBOUND_INDEX&&VR_SKYBOUND_ROUTE){vrSkyboundDrawMap();return;}`,
`function drawMap(){
 if(trackIndex===VR_SKYBOUND_INDEX&&VR_SKYBOUND_ROUTE){vrSkyboundDrawMap();return;}
 if(trackIndex===VR_XENO_INDEX&&VR_XENO_ROUTE){vrXnDrawMap();return;}`,
'drawMap xeno');

/* ---------------- 15. input: ability keys + track auto-equip ---------------- */
rep(`  case "KeyM":
   toggleAudio();
   break;

  case "KeyF":
   fullscreen();
   break;
 }`,
`  case "KeyM":
   toggleAudio();
   break;

  case "KeyF":
   fullscreen();
   break;

  case "KeyQ":
   if(state==="race"&&trackIndex===VR_XENO_INDEX)vrXnActivate("phase");
   break;

  case "KeyE":
   if(state==="race"&&trackIndex===VR_XENO_INDEX)vrXnActivate("shield");
   break;

  case "KeyG":
   if(state==="race"&&trackIndex===VR_XENO_INDEX)vrXnActivate("gravity");
   break;

  case "KeyZ":
   if(state==="race"&&trackIndex===VR_XENO_INDEX)vrXnActivate("echo");
   break;
 }`,
'ability keys');

rep(` trackIndex=nextIdx;
 buildTrack();
 updateMenu();
 // Choosing a circuit auto-plays its cinematic track tour; SKIP jumps`,
` trackIndex=nextIdx;
 // Circuit 14 is the Aethryn expedition: equip the AXIOM-01 by default.
 if(nextIdx===VR_XENO_INDEX&&save.owned[15]&&carIndex!==15){
  carIndex=15;save.car=carIndex;persist();createHero();
 }
 buildTrack();
 updateMenu();
 // Choosing a circuit auto-plays its cinematic track tour; SKIP jumps`,
'track auto-equip axiom');

rep(`buildTrack();
createHero();
vrInstallMenu();
updateMenu();`,
`buildTrack();
createHero();
vrInstallMenu();
vrXnInstallHud();
updateMenu();`,
'install hud');

/* ---------------- 16. debug API ---------------- */
rep(` skyboundHide:(n,on)=>vrSkyboundHide(n,on),`,
` skyboundHide:(n,on)=>vrSkyboundHide(n,on),
 xenothyr:()=>vrXnInfo(),
 xenothyrValidate:()=>vrXnValidate(),
 xenothyrSeat:()=>vrXnSeatScan(),
 xenothyrActivate:(n)=>vrXnActivate(String(n||"phase")),
 xenothyrImpact:(v=10,side=1)=>vrXnWallImpact(Number(side)||1,Number(v),player.s),
 xenothyrHide:(n,on)=>vrXnHide(n,on),
 xenothyrClearance:()=>vrXnClearance(),
 xenothyrReconstruct:()=>{vrXnReconstruct();return vrXnInfo().systems;},
 xenothyrTick:(n=1)=>{for(let i=0;i<n;i++){clock+=1/60;physics(1/60);updateModels(1);vrXnAuraUpdate(1/60);}return {clock:+clock.toFixed(2),echoVisible:vrXe.echoMeshes.filter(m=>m.visible).length,hist:vrXe.history.length};},`,
'debug API xeno');

fs.writeFileSync(file,h);
console.log('VOLT RUSH 14.0 applied: '+file+' ('+h.length+' bytes)');
