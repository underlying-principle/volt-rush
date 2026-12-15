#!/usr/bin/env node
/* VOLT RUSH 6.0 — cinematic tour, free-rotation physics, takedowns.
   Applies a verified set of patches against a pristine 5.0 index.html.
   Usage: node tools/apply-volt-rush-6.js [input.html] [output.html] [--dry]
*/
const fs = require("fs");
const path = require("path");

const positional = process.argv.slice(2).filter(a => !a.startsWith("-"));
const input = positional[0] ? path.resolve(positional[0]) : path.join(__dirname, "..", "index.html");
const output = positional[1] ? path.resolve(positional[1]) : input;
const dry = process.argv.includes("--dry");

let source = fs.readFileSync(input, "utf8");
const CRLF = source.includes("\r\n");
const nl = s => (CRLF ? s.replace(/\r?\n/g, "\r\n") : s.replace(/\r\n/g, "\n"));
const applied = [];

function patch(name, find, replace) {
  find = nl(find);
  replace = nl(replace);
  const count = source.split(find).length - 1;
  if (count !== 1) {
    console.error(`ANCHOR FAILURE [${name}]: expected 1 occurrence, found ${count}`);
    process.exit(1);
  }
  source = source.replace(find, () => replace);
  applied.push(name);
}

function patchRange(name, startAnchor, endAnchor, replace) {
  startAnchor = nl(startAnchor);
  endAnchor = nl(endAnchor);
  replace = nl(replace);
  const c1 = source.split(startAnchor).length - 1;
  const c2 = source.split(endAnchor).length - 1;
  if (c1 !== 1 || c2 !== 1) {
    console.error(`RANGE ANCHOR FAILURE [${name}]: start=${c1}, end=${c2}`);
    process.exit(1);
  }
  const i = source.indexOf(startAnchor);
  const j = source.indexOf(endAnchor, i + startAnchor.length);
  if (j <= i) {
    console.error(`RANGE ORDER FAILURE [${name}]`);
    process.exit(1);
  }
  source = source.slice(0, i) + replace + source.slice(j);
  applied.push(name);
}

/* ================================================================== */
/* 1. UI SHELL — version, cinematic overlays, track tour              */
/* ================================================================== */

patch("title-version",
  `<title>VOLT RUSH — WORLD TOUR 5.0</title>`,
  `<title>VOLT RUSH — WORLD TOUR 6.0</title>`);

patch("css-cinematics",
`</style>
</head>`,
`/* ======================= VOLT RUSH 6.0 — CINEMATICS ======================= */
#count{display:none!important}
#cineBars{position:absolute;inset:0;pointer-events:none;z-index:5;opacity:0;transition:opacity .28s}
#cineBars.on{opacity:1}
#cineBars i{position:absolute;left:0;right:0;height:8.5vh;background:#02050d}
#cineBars i:first-child{top:0;box-shadow:0 2px 0 #ffffff10}
#cineBars i:last-child{bottom:0;box-shadow:0 -2px 0 #ffffff10}
#countWrap{position:absolute;inset:0;pointer-events:none;z-index:6;opacity:0;transition:opacity .22s}
#countWrap.on{opacity:1}
#countMeta{position:absolute;left:4.4vw;top:11vh;max-width:64vw}
#countMeta small{display:block;font-size:10px;font-weight:900;letter-spacing:4px;color:var(--cyan);text-shadow:0 2px 10px #000}
#countMeta strong{display:block;margin-top:7px;font-size:clamp(24px,3.4vw,50px);font-weight:1000;font-style:italic;letter-spacing:-1.4px;line-height:.94;text-transform:uppercase;text-shadow:0 5px 0 #071427,0 10px 34px #000}
#countHero{position:absolute;left:4.4vw;bottom:12vh;display:flex;align-items:flex-end;gap:24px}
#countNum{display:block;font-size:clamp(132px,19vw,280px);font-weight:1000;font-style:italic;line-height:.73;letter-spacing:-.07em;margin-right:10px;color:#fff;text-shadow:0 0 52px #16e9ff99,0 9px 0 #071a33,0 22px 44px #000c;transform:skew(-6deg);transform-origin:left bottom}
#countNum.pop{animation:countPop .44s cubic-bezier(.2,1.5,.4,1)}
@keyframes countPop{
 0%{transform:skew(-6deg) scale(1.18);opacity:.8;color:var(--cyan)}
 55%{opacity:1}
 100%{transform:skew(-6deg) scale(1);opacity:1}
}
#countCopy{padding-bottom:clamp(8px,1.7vw,24px);padding-left:38px}
#countCopy b{display:block;font-size:clamp(15px,1.9vw,28px);font-weight:1000;font-style:italic;letter-spacing:2px;color:var(--lime);text-shadow:0 3px 14px #000}
#countCopy small{display:block;margin-top:6px;font-size:10px;font-weight:900;letter-spacing:3px;color:#cfe3f7;text-shadow:0 2px 8px #000}
#countShot{position:absolute;right:4.4vw;bottom:12.4vh;text-align:right;text-shadow:0 2px 8px #000}
#countShot small{display:block;font-size:9px;font-weight:900;letter-spacing:3px;color:#a9bdd8}
#countShot b{display:block;margin-top:5px;font-size:12px;font-weight:900;letter-spacing:2px;color:var(--cyan)}
body.vrCounting #hud .hudTop,
body.vrCounting #hud #speedBox,
body.vrCounting #hud #mapWrap,
body.vrCounting #hud #wtDistrict,
body.vrCounting #hud #timerBox,
body.vrCounting #hud #progress,
body.vrCounting #hud #stuntHud{opacity:0!important;transition:opacity .25s}
@media(max-width:700px){
 #countMeta{top:9.5vh}
 #countHero{bottom:10vh;gap:8px}
 #countCopy b{font-size:14px}
 #countCopy small,#countShot{display:none}
}
/* ---- cinematic track tour ---- */
#trackPreview{position:fixed;inset:0;z-index:20;pointer-events:none;background:radial-gradient(ellipse at 50% 45%,transparent 44%,#02050dcc 100%);opacity:0;transition:opacity .35s}
#trackPreview.on{opacity:1}
#trackPreview .tpBar{position:absolute;left:0;right:0;height:7vh;background:#02050d}
#trackPreview .tpBar.top{top:0;border-bottom:1px solid #ffffff14}
#trackPreview .tpBar.bot{bottom:0;border-top:1px solid #ffffff14}
#tpTop{position:absolute;top:0;left:4vw;right:4vw;height:7vh;display:flex;align-items:center;justify-content:space-between;z-index:2}
#tpKicker{font-size:10px;font-weight:900;letter-spacing:4px;color:var(--cyan);text-shadow:0 2px 8px #000}
#tpKicker b{color:#fff}
#tpBack{pointer-events:auto;background:#ffffff0d;border:1px solid #ffffff2b;border-radius:8px;padding:9px 14px;font-size:10px;font-weight:900;letter-spacing:2px;color:#dbe9fa}
#tpBack:hover{background:#ffffff1c}
#tpMain{position:absolute;left:4.5vw;bottom:11.5vh;max-width:min(780px,70vw);z-index:2}
#tpRound{font-size:11px;font-weight:900;letter-spacing:4px;color:var(--lime);text-shadow:0 2px 8px #000}
#tpName{font-size:clamp(38px,6.2vw,96px);font-weight:1000;font-style:italic;line-height:.86;letter-spacing:-.045em;text-transform:uppercase;text-shadow:0 7px 0 #071427,0 14px 44px #000;margin:9px 0 12px}
#tpDesc{font-size:13px;font-weight:700;letter-spacing:1.2px;color:#cfe0f2;text-shadow:0 2px 8px #000;line-height:1.55}
#tpFacts{display:flex;flex-wrap:wrap;gap:8px;margin-top:15px}
#tpFacts span{padding:7px 11px;border:1px solid #ffffff22;border-radius:6px;background:#071226c4;font-size:10px;font-weight:900;letter-spacing:1.6px;color:#dcecff}
#tpFacts span b{color:var(--cyan)}
#tpShot{position:absolute;right:4.5vw;bottom:11.8vh;text-align:right;z-index:2;text-shadow:0 2px 10px #000}
#tpShot small{display:block;font-size:10px;font-weight:900;letter-spacing:3px;color:#a9bdd8}
#tpShot strong{display:block;margin-top:5px;font-size:clamp(15px,1.8vw,26px);font-weight:1000;font-style:italic;letter-spacing:1px;color:var(--cyan)}
#tpBottom{position:absolute;left:4.5vw;right:4.5vw;bottom:0;height:7vh;display:flex;align-items:center;gap:16px;z-index:2}
#tpTrack{flex:1;height:4px;background:#ffffff26;border-radius:4px;overflow:hidden}
#tpTrack i{display:block;height:100%;width:0%;background:linear-gradient(90deg,#18e8ff,#c6ff48);box-shadow:0 0 14px #18e8ff}
#tpSector{font-size:10px;font-weight:900;letter-spacing:2.4px;color:#e7f4ff;min-width:168px;text-shadow:0 2px 8px #000}
#tpSkip{pointer-events:auto;padding:12px 22px;border-radius:9px;background:linear-gradient(105deg,#00eaff,#9fffff);color:#041826;font-weight:1000;font-size:12px;letter-spacing:1.8px;box-shadow:0 0 26px #00eaff55}
#tpSkip:hover{transform:translateY(-1px)}
@media(max-width:700px){
 #tpShot,#tpSector{display:none}
 #tpDesc{font-size:11px}
 #tpMain{bottom:10vh;max-width:88vw}
 #tpBottom{gap:8px}
 #tpSkip{padding:10px 14px;font-size:10px}
}
</style>
</head>`);

patch("hud-cinematic-markup",
` <div id="notice"></div>
 <div id="count"></div>
</div>`,
` <div id="notice"></div>
 <div id="count"></div>
 <div id="cineBars"><i></i><i></i></div>
 <div id="countWrap">
  <div id="countMeta">
   <small id="countRound">ROUND 01 · GRAND PRIX</small>
   <strong id="countTrack">NEON METROPOLIS</strong>
  </div>
  <div id="countHero">
   <span id="countNum">3</span>
   <div id="countCopy">
    <b id="countLabel">GET READY</b>
    <small id="countHint">LIGHTS OUT IN 3</small>
   </div>
  </div>
  <div id="countShot"><small>LIVE GRID CAM</small><b id="countShotName">FRONT LOW</b></div>
 </div>
</div>`);

patch("track-preview-markup",
`<div id="fps"></div>
<div id="vrPerf"></div>`,
`<div id="trackPreview" class="hide">
 <div class="tpBar top"></div>
 <div class="tpBar bot"></div>
 <div id="tpTop">
  <div id="tpKicker">CINEMATIC TRACK TOUR · <b id="tpKickRound">ROUND 01</b></div>
  <button id="tpBack">ESC · BACK TO GARAGE</button>
 </div>
 <div id="tpMain">
  <div id="tpRound">CIRCUIT 01 / 12</div>
  <div id="tpName">NEON METROPOLIS</div>
  <div id="tpDesc"></div>
  <div id="tpFacts"></div>
 </div>
 <div id="tpShot"><small>CAMERA</small><strong id="tpShotName">AERIAL CHASE</strong></div>
 <div id="tpBottom">
  <div id="tpSector">SECTOR 01</div>
  <div id="tpTrack"><i id="tpTrackFill"></i></div>
  <button id="tpSkip">SKIP TO RACE ⏭</button>
 </div>
</div>

<div id="fps"></div>
<div id="vrPerf"></div>`);

patch("menu-subtitle",
  ` subtitle.textContent="WORLD TOUR / 5.0";`,
  ` subtitle.textContent="WORLD TOUR / 6.0";`);

patch("menu-help",
`   WASD / ARROWS — DRIVE · SPACE — NITRO<br>
   SHIFT — DRIFT · C — CAMERA · P — PAUSE<br>
   IN AIR — STEER: FLAT SPIN · SHIFT: BARREL ROLL<br>
   DRAG THE CAR TO ROTATE THE GARAGE VIEW`,
`   WASD / ARROWS — DRIVE · SPACE — NITRO<br>
   SHIFT — DRIFT / AIR BARREL ROLL · C — CAMERA · P — PAUSE<br>
   S — BRAKE / REVERSE · STEER TO ROTATE 180° AND DRIVE BACK<br>
   RAM RIVALS TO PUSH &amp; WRECK THEM — THEY WILL HIT BACK<br>
   DRAG THE CAR TO ROTATE THE GARAGE VIEW`);

patch("export-filename",
  `  a.download="Volt-Rush-World-Tour-5.0.html";`,
  `  a.download="Volt-Rush-World-Tour-6.0.html";`);

/* ================================================================== */
/* 2. RULES — one lap, no civilian street traffic                      */
/* ================================================================== */

patch("one-lap-rule",
`function modeLaps(){
 if(mode===0||mode===3||mode===4)return 3;
 return 1;
}`,
`function modeLaps(){
 // VOLT RUSH 6.0: every circuit is a single flying lap in every mode.
 return 1;
}`);

patch("next-button-km",
`  const km=(item.length*(mode===0?3:1)/1000).toFixed(2);`,
`  const km=(item.length/1000).toFixed(2);`);

patch("menu-track-info-laps",
`  (mode===2?"TIME TRIAL":
   mode===5?"2 MIN KNOCKDOWN":menuLaps+" LAPS");`,
`  (mode===2?"1 LAP · TIME TRIAL":
   mode===5?"2 MIN KNOCKDOWN":menuLaps+" LAP");`);

patch("knockdown-option-label",
`      <option value="5">Knockdown</option>`,
`      <option value="5">Knockdown · Traffic</option>`);

patch("traffic-disabled",
` if(mode===2||mode===3||mode===4)return;
 if(!save.traffic&&mode!==5)return;`,
` // VOLT RUSH 6.0: civilian street traffic is removed from every race.
 // Knockdown (mode 5) is the one exception — those cars are its targets.
 if(mode!==5)return;`);

patch("settings-traffic-toggle",
` const trafficButton=document.createElement("button");
 trafficButton.textContent=save.traffic?"TRAFFIC: ON":"TRAFFIC: OFF";

 trafficButton.onclick=()=>{
  save.traffic=!save.traffic;
  trafficButton.textContent=save.traffic?"TRAFFIC: ON":"TRAFFIC: OFF";
  persist();
 };

 actions.append(soundButton,fullscreenButton,controls,fpsButton,perfButton,autoNextButton,trafficButton,unlockButton);`,
` actions.append(soundButton,fullscreenButton,controls,fpsButton,perfButton,autoNextButton,unlockButton);`);

/* ================================================================== */
/* 3. SURFACE FRAME + ROBUST CAR ORIENTATION                           */
/* ================================================================== */

patch("surface-frame-and-placecar",
`function placeCar(car,s,x,yaw=0,pitchOverride=null,air=null){
 const stunt=vrStuntFrame(s);

 if(stunt){
  const m=new T.Matrix4().makeBasis(
   new T.Vector3(stunt.R.x,stunt.R.y,stunt.R.z),
   new T.Vector3(stunt.U.x,stunt.U.y,stunt.U.z),
   new T.Vector3(-stunt.F.x,-stunt.F.y,-stunt.F.z)
  );

  car.quaternion.setFromRotationMatrix(m);

  if(yaw)car.rotateY(-yaw);

  if(air){
   if(air.roll)car.rotateZ(air.roll);
   if(air.spin)car.rotateY(-air.spin);
  }

  car.position.copy(point(s,x,.012));

  if(air&&air.h>0){
   car.position.x+=stunt.U.x*air.h;
   car.position.y+=stunt.U.y*air.h;
   car.position.z+=stunt.U.z*air.h;
  }

  return;
 }

 car.position.copy(point(s,x,.012));

 const a=heading(s);
 const pitch=Math.atan(pitchOverride!==null?pitchOverride:grade(s));
 const bank=roadBank(s);

 car.rotation.order="YXZ";
 car.rotation.y=-a-yaw;
 car.rotation.x=pitch;
 car.rotation.z=-bank;

 if(air){
  if(air.roll)car.rotateZ(air.roll);
  if(air.spin)car.rotateY(-air.spin);
  if(air.h>0)car.position.y+=air.h;
 }
}`,
`/* Complete road-surface frame at s. Stunt ribbons use their own 3D frame;
   normal roads get tangent + grade + banking. Every car pose is rebuilt from
   this frame from scratch, so no stale Euler/quaternion state can survive a
   jump, a spin-out or a switch between road and stunt ribbon. */
function vrSurfaceFrame(s,pitchOverride=null){
 const stunt=vrStuntFrame(s);
 if(stunt)return stunt;

 const a=heading(s);
 const p=Math.atan(pitchOverride!==null?pitchOverride:grade(s));
 const b=vrCompiled?roadBank(s):0;
 const cp=cos(p),sp=sin(p);

 const F0={x:sin(a)*cp,y:sp,z:-cos(a)*cp};
 const R0={x:cos(a),y:0,z:sin(a)};
 const U0={x:-sin(a)*sp,y:cp,z:cos(a)*sp};

 const cb=cos(b),sb=sin(b);
 return{
  F:F0,
  R:{x:R0.x*cb-U0.x*sb,y:R0.y*cb-U0.y*sb,z:R0.z*cb-U0.z*sb},
  U:{x:U0.x*cb+R0.x*sb,y:U0.y*cb+R0.y*sb,z:U0.z*cb+R0.z*sb},
  pitch:p,roll:b
 };
}

/* Place a car on the ribbon. yaw is now a completely free heading offset
   relative to the road tangent: 0 = forward, PI = turned around, any value
   in between is valid. air.pitch = nose-up arc, air.roll = barrel roll,
   air.spin = wreck spin around the car's own up axis. */
function placeCar(car,s,x,yaw=0,pitchOverride=null,air=null){
 const f=vrSurfaceFrame(s);
 const cy=cos(yaw),sy=sin(yaw);

 // Rotate the car's heading around the surface normal.
 const Fx=f.F.x*cy+f.R.x*sy;
 const Fy=f.F.y*cy+f.R.y*sy;
 const Fz=f.F.z*cy+f.R.z*sy;
 const Rx=f.R.x*cy-f.F.x*sy;
 const Ry=f.R.y*cy-f.F.y*sy;
 const Rz=f.R.z*cy-f.F.z*sy;

 const m=new T.Matrix4().makeBasis(
  new T.Vector3(Rx,Ry,Rz),
  new T.Vector3(f.U.x,f.U.y,f.U.z),
  new T.Vector3(-Fx,-Fy,-Fz)
 );

 car.quaternion.setFromRotationMatrix(m);

 if(air){
  if(air.pitch)car.rotateX(air.pitch);
  if(air.roll)car.rotateZ(air.roll);
  if(air.spin)car.rotateY(-air.spin);
 }

 const p=point(s,x,.012);
 car.position.set(p.x,p.y,p.z);

 if(air&&air.h>0){
  car.position.x+=f.U.x*air.h;
  car.position.y+=f.U.y*air.h;
  car.position.z+=f.U.z*air.h;
 }
}`);

/* ================================================================== */
/* 4. HIGHER MEGA RAMPS + SUPPORTS                                     */
/* ================================================================== */

patch("ramp-plan-heights",
` // 3) Launch ramp — a kicker that throws the car into a long airborne arc.
 seg=takeStraight(62,62);
 if(seg){
  const mid=(seg.s0+seg.s1)/2;
  pushZone("ramp",mid-16,mid+16,{height:2.9});
 }else{
  const wins=vrLowCurvWindows(34,190,L-155);
  const w=wins.find(item=>!vrZoneOverlap(item.s0,item.s1,70));
  if(w)pushZone("ramp",w.s0,w.s1,{height:2.9});
 }`,
` // 3) Mega launch ramps — Asphalt-style kickers that throw the car high and
 // far. Two are planned where the circuit has room, with a low-curvature
 // fallback so every circuit gets at least one huge jump.
 seg=takeStraight(66,62);
 if(seg){
  const mid=(seg.s0+seg.s1)/2;
  pushZone("ramp",mid-22,mid+22,{height:6.2});
 }else{
  const wins=vrLowCurvWindows(46,190,L-165);
  const w=wins.find(item=>!vrZoneOverlap(item.s0,item.s1,70));
  if(w)pushZone("ramp",w.s0,w.s0+44,{height:6.2});
 }
 seg=takeStraight(60,48);
 if(seg){
  const mid=(seg.s0+seg.s1)/2;
  pushZone("ramp",mid-19,mid+19,{height:5.2});
 }else{
  const wins=vrLowCurvWindows(40,190,L-165);
  const w=wins.find(item=>!vrZoneOverlap(item.s0,item.s1,58));
  if(w)pushZone("ramp",w.s0,w.s0+38,{height:5.2});
 }`);

patch("ramp-support-geometry",
`  if(z.kind!=="corkscrew")continue;

  const w=roadHalfWidth((z.s0+z.s1)*.5);`,
`  // Mega ramp: trestle piers under the rising deck so the huge kicker reads
  // as engineered structure instead of a floating ribbon.
  if(z.kind==="ramp"){
   for(const u of [.28,.5,.72,.9]){
    const s=z.s0+z.len*u;
    const top=point(s,0,-.55);
    const ground=vrBasePointAt(s,0,0);
    const h=max(1.4,top.y-(ground.y-2.4));
    const pier=box(world,pierMat,top.x,top.y-h*.5,top.z,3.2,h,2.2);
    pier.rotation.y=-heading(s);
   }
   continue;
  }

  if(z.kind!=="corkscrew")continue;

  const w=roadHalfWidth((z.s0+z.s1)*.5);`);

/* ================================================================== */
/* 5. PLAYER STATE + RESET                                             */
/* ================================================================== */

patch("race-state-vars",
`let traffic=[];
let trafficDownCount=0;
let hero=null;`,
`let traffic=[];
let trafficDownCount=0;
let takedowns=0;
let countdownShot=-1;
let preview={active:false,s:0,t:0,dur:12,shot:-1,autoStart:true};
let hero=null;`);

patch("player-state-fields",
`const player={
 s:0,x:0,v:0,vx:0,
 prevS:0,prevX:0,prevYaw:0,prevWheel:0,prevVx:0,
 pitch:0,roll:0,bodyRoll:0,
 steering:0,nitro:100,
 lap:1,rank:10,
 drift:false,boost:false,
 brake:false,cooldown:0,
 yaw:0,wheel:0
};`,
`const player={
 s:0,x:0,v:0,vx:0,
 u:0,w:0,yaw:0,yawVel:0,
 wreck:0,takenDown:0,
 prevS:0,prevX:0,prevYaw:0,prevWheel:0,prevVx:0,
 pitch:0,roll:0,bodyRoll:0,
 steering:0,nitro:100,
 lap:1,rank:10,
 drift:false,boost:false,
 brake:false,cooldown:0,
 wheel:0,
 air:false,airH:0,vy:0,airTime:0,
 airPitch:0,airSpin:0,airRoll:0
};`);

patch("countdown-initial",
`let countdown=3.5;`,
`let countdown=3.0;`);

patch("reset-player",
`function resetPlayer(){
 Object.assign(player,{
  s:0,x:0,v:0,vx:0,
  prevS:0,prevX:0,prevYaw:0,prevWheel:0,prevVx:0,
  pitch:grade(0),roll:0,bodyRoll:0,
  steering:0,nitro:100,
  lap:1,rank:mode===2?1:10,
  drift:false,boost:false,
  brake:false,cooldown:0,
  yaw:0,wheel:0,
  air:false,airH:0,vy:0,airTime:0,airSpin:0,airRoll:0,
  zoneArmed:null,
  splitHint:false,tunnelHint:false
 });
 renderPlayer.s=0;renderPlayer.x=0;renderPlayer.yaw=0;
 renderPlayer.wheel=0;renderPlayer.vx=0;renderPlayer.pitch=player.pitch;renderPlayer.bodyRoll=0;
 renderPlayer.airH=0;renderPlayer.airSpin=0;renderPlayer.airRoll=0;renderPlayer.air=false;

 vrStuntScore=0;
 trafficDownCount=0;`,
`function resetPlayer(){
 Object.assign(player,{
  s:0,x:0,v:0,vx:0,u:0,w:0,yaw:0,yawVel:0,wreck:0,takenDown:0,
  prevS:0,prevX:0,prevYaw:0,prevWheel:0,prevVx:0,
  pitch:grade(0),roll:0,bodyRoll:0,
  steering:0,nitro:100,
  lap:1,rank:mode===2?1:10,
  drift:false,boost:false,
  brake:false,cooldown:0,
  yaw:0,wheel:0,
  air:false,airH:0,vy:0,airTime:0,airPitch:0,airSpin:0,airRoll:0,
  zoneArmed:null,
  splitHint:false,tunnelHint:false
 });
 renderPlayer.s=0;renderPlayer.x=0;renderPlayer.yaw=0;
 renderPlayer.wheel=0;renderPlayer.vx=0;renderPlayer.pitch=player.pitch;renderPlayer.bodyRoll=0;
 renderPlayer.airH=0;renderPlayer.airSpin=0;renderPlayer.airRoll=0;renderPlayer.air=false;

 vrStuntScore=0;
 trafficDownCount=0;
 takedowns=0;`);

patch("reset-player-countdown",
` countdown=3.5;
 lastCount=-1;`,
` countdown=3.0;
 lastCount=-1;
 countdownShot=-1;`);

/* ================================================================== */
/* 6. ENEMY + TRAFFIC TUNING FOR MEGA RAMPS                            */
/* ================================================================== */

patch("enemy-fields",
`   cooldown:0,
   air:false,airH:0,vy:0,
   splitSide:i%2?1:-1,
   eliminated:false,
   infected:false,infectTimer:0,
   virus
  };`,
`   cooldown:0,
   air:false,airH:0,vy:0,
   yaw:0,spin:0,spinVel:0,wreck:0,takedownCd:0,
   hopY:0,hopVy:0,
   aggroCd:1.2+random()*2.4,aggroT:0,aggroDir:1,
   splitSide:i%2?1:-1,
   eliminated:false,
   infected:false,infectTimer:0,
   virus
  };`);

patch("traffic-ramp-launch",
`     t.air=true;
     t.airH=z.height;
     t.vy=clamp(t.v*.28,0,9);`,
`     t.air=true;
     t.airH=z.height;
     t.vy=clamp(t.v*.34+2,0,14);`);

/* ================================================================== */
/* 7. STUNT LANDING + GEAR SPEED MUTATIONS                             */
/* ================================================================== */

patch("land-stunt",
`function vrLandStunt(){
 const t=player.airTime;

 if(t<.32){
  player.airH=0;
  player.airSpin=0;
  player.airRoll=0;
  return;
 }

 let label="AIR "+t.toFixed(2)+"s";
 let pts=Math.round(55+t*130);

 if(t>1.05)label="BIG AIR "+t.toFixed(2)+"s";

 const spins=Math.floor(abs(player.airSpin)/TAU);
 const rolls=Math.floor(abs(player.airRoll)/TAU);

 if(spins>0){
  pts+=190*spins;
  label=(spins*360)+" SPIN";
 }
 if(rolls>0){
  pts+=230*rolls;
  label=rolls===1?"BARREL ROLL":rolls+"x BARREL ROLL";
 }

 player.nitro=min(100,player.nitro+(t>1?24:12));
 player.airH=0;
 player.vy=0;
 player.airSpin=0;
 player.airRoll=0;
 shake=max(shake,.42);

 vrAwardStunt(label,min(pts,950),"#ffd45e");
 beep(520,.16,.12,"triangle");
}`,
`function vrLandStunt(){
 const t=player.airTime;
 const rolls=Math.floor(abs(player.airRoll)/TAU);

 player.airH=0;
 player.vy=0;
 player.airSpin=0;
 player.airRoll=0;
 player.airPitch=0;

 if(t<.32)return;

 let label="AIR "+t.toFixed(2)+"s";
 let pts=Math.round(55+t*130);

 if(t>1.8)label="MEGA AIR "+t.toFixed(2)+"s";
 else if(t>1.05)label="BIG AIR "+t.toFixed(2)+"s";

 if(rolls>0){
  pts+=230*rolls;
  label=rolls===1?"BARREL ROLL":rolls+"x BARREL ROLL";
 }

 player.nitro=min(100,player.nitro+(t>1.8?34:t>1?24:12));
 shake=max(shake,.42);

 vrAwardStunt(label,min(pts,1250),"#ffd45e");
 beep(520,.16,.12,"triangle");
}`);

patch("gear-pad-speed",
`    player.v=min(spec.speed+25,player.v+7.5);
    announce("BOOST PAD",.62,"#7dfcff");`,
`    vrAddPlayerSpeed(7.5);
    player.v=min(spec.speed+25,player.v);
    announce("BOOST PAD",.62,"#7dfcff");`);

patch("gear-smash-speed",
`    player.v=max(0,player.v*.945);
    player.nitro=min(100,player.nitro+12);`,
`    vrScalePlayerSpeed(.945);
    player.nitro=min(100,player.nitro+12);`);

patch("gear-hazard-speed",
`    crash(.78);
    player.v*=.72;
    announce("MOVING HAZARD",.72,"#ffab3d");`,
`    crash(.78);
    vrScalePlayerSpeed(.72);
    announce("MOVING HAZARD",.72,"#ffab3d");`);

patch("gear-gate-speed",
`    crash(.78);
    player.v*=.72;
    announce(g.seqStart?"SLALOM GATE":"LANE GATE",.72,"#ff7a3d");`,
`    crash(.78);
    vrScalePlayerSpeed(.72);
    announce(g.seqStart?"SLALOM GATE":"LANE GATE",.72,"#ff7a3d");`);

/* ================================================================== */
/* 8. ENEMY AI — WRECK STATES, MEGA RAMPS, AGGRESSION                  */
/* ================================================================== */

patchRange("update-enemies",
`function updateEnemies(dt){`,
`/* ======================= AUDIO ======================= */`,
`function updateEnemies(dt){
 for(const a of enemies){
  if(a.eliminated){
   a.model.visible=false;
   continue;
  }

  a.prevS=a.s;
  a.prevX=a.x;
  a.prevVx=a.vx;
  a.prevWheel=a.wheel;
  a.prevSteering=a.steering;

  a.takedownCd=max(0,(a.takedownCd||0)-dt);
  a.aggroCd=max(0,(a.aggroCd||0)-dt);
  if(a.aggroT>0)a.aggroT-=dt;

  // Wreck state: spun-out rivals tumble, slide and lose speed before recovering.
  if(a.hopY>0||a.hopVy>0){
   a.hopY+=a.hopVy*dt;
   a.hopVy-=26*dt;
   if(a.hopY<=0){a.hopY=0;a.hopVy=0;}
  }
  if(a.wreck>0){
   a.wreck-=dt;
   a.spin+=(a.spinVel||0)*dt;
   a.spinVel*=(1-1.15*dt);
   if(a.wreck<=0){
    a.spin=mod(a.spin+PI,TAU)-PI;
    a.spinVel=0;
    a.aggroT=0;
   }
  }else if(a.spin){
   a.spin=smooth(a.spin,0,7,dt);
   if(abs(a.spin)<.01)a.spin=0;
  }
  const wrecked=a.wreck>0;

  if(a.virus)a.virus.visible=!!(a.infected&&mode===4);

  const upcoming=max(
   abs(curvature(a.s+18)),
   abs(curvature(a.s+45)),
   abs(curvature(a.s+76)),
   abs(curvature(a.s+112))
  );

  const gap=a.s-player.s;
  const assist=clamp(-gap*.009,-2.6,4.5);

  // Realistic corner deceleration on tight hairpins (R down to 28m)
  let target=(82*a.skill+assist)*
   (1-clamp(upcoming*22,0,.58));

  if(track.rain)target*=.935;
  if(a.infected&&mode===4)target+=9;

  a.boost=!wrecked&&sin(elapsed*.59+a.phase)>.953&&upcoming<.0028;
  if(a.boost)target+=9;
  if(wrecked)target=min(target,14);

  let lane=a.lane+sin(a.s*.012+a.phase)*1.35;
  lane+=clamp(curvature(a.s+29)*270,-1.9,1.9);

  const splitNow=vrSplitAt(a.s);
  if(splitNow){
   lane=(a.splitSide||1)*max(2.4,roadHalfWidth(a.s)*.48);
  }

  for(const b of enemies){
   if(a===b||b.eliminated)continue;
   const d=b.s-a.s;
   if(d>0&&d<19&&abs(b.x-a.x)<2.45){
    lane+=a.x>=b.x?3.2:-3.2;
    if(d<6&&abs(b.x-a.x)<2.06){
     target=min(target,b.v*.97);
    }
   }
  }

  // Rival aggression: on Sport/Expert rivals lean on the player, swipe from
  // the side and bump from behind. Rookie keeps its distance.
  const pGap=player.s-a.s;
  if(!wrecked&&abs(pGap)<16&&abs(player.x-a.x)<3.2&&!player.air){
   if(a.aggroCd<=0&&difficulty>0&&abs(pGap)<12){
    a.aggroCd=1.5+Math.random()*2.2;
    a.aggroT=.55;
    a.aggroDir=Math.sign(player.x-a.x)||(Math.random()<.5?1:-1);
   }
   if(a.aggroT>0){
    lane=player.x+a.aggroDir*.35;
   }else if(pGap>0){
    lane+=a.x>player.x?3.1:-3.1;
   }
  }

  // Steer for the lane that clears the whole slalom ahead.
  const openLane=wrecked?null:vrOpenLaneX(a.s,a.x,88);
  if(openLane)lane=openLane.x;

  const wLim=roadHalfWidth(a.s);
  const laneMax=max(2.2,wLim-1.65);
  const xMax=max(2.5,wLim-1.35);

  lane=clamp(lane,-laneMax,laneMax);

  a.brake=a.v>target+3;

  if(a.v<target){
   a.v=min(target,a.v+dt*(15.2+a.skill*2.2));
  }else{
   a.v=max(target,a.v-(wrecked?18:36)*dt);
  }

  const desired=clamp((lane-a.x)*1.45,-5.2,5.2);
  if(wrecked){
   // Keep sliding on the knock-back impulse; only light tyre recovery.
   a.vx*=Math.exp(-1.6*dt);
  }else{
   a.vx=smooth(a.vx,desired,4.7,dt);
  }

  const rawX=a.x+a.vx*dt;
  a.x=clamp(rawX,-xMax,xMax);

  // Wrecked cars can be shoved into the barrier for an extra spin-out.
  if(wrecked&&a.x!==rawX&&abs(a.x)>=xMax-.001){
   a.vx=-a.vx*.45;
   a.spinVel=(a.spinVel||0)*1.15+(Math.sign(a.x)||1)*1.6;
   a.v*=.86;
   if(a.takedownCd<=0){
    a.takedownCd=.5;
    vrBurstAt(mod(a.s,track.length),a.x,0xffb347,14,8);
   }
  }

  a.yaw=smooth(a.yaw||0,clamp(a.vx*.055,-.3,.3),6,dt);
  a.steering=clamp(a.vx*.15,-1,1);
  a.pitch=smooth(a.pitch,grade(a.s),18,dt);
  a.bodyRoll=smooth(a.bodyRoll,clamp(-a.vx*.0065,-.06,.06),10,dt);

  a.s+=a.v*dt/clamp(1-a.x*curvature(a.s),.72,1.32);
  a.wheel+=a.v*dt/.36;

  // AI take the same mega ramps with the same launch energy as the player.
  if(!a.air){
   for(const z of vrZones){
    if(z.kind!=="ramp")continue;
    if(a.prevS<z.s1&&a.s>=z.s1&&a.v>6){
     a.air=true;
     a.airH=z.height;
     a.vy=vrRampLaunch(a.v);
     break;
    }
   }
  }

  if(a.air){
   a.airH+=a.vy*dt;
   a.vy-=VR_GRAVITY*dt;
   if(a.airH<=0){a.air=false;a.airH=0;a.vy=0;}
  }

  // AI smash roadblocks too, then they reset for the player.
  for(const g of vrGear){
   if(g.type!=="smash"||!g.alive)continue;
   if(abs(vrWrapDelta(a.s,g.s,track.length))<1.6&&abs(a.x-g.x)<(g.w||3.5)*.5+.4){
    g.alive=false;
    g.timer=4;
    g.mesh.visible=false;
    vrGearSparks(g.s,g.x);
   }
  }
 }

 // Rival-on-rival contact: fast rear-end shunts can spin the car ahead out.
 for(let i=0;i<enemies.length;i++){
  for(let j=i+1;j<enemies.length;j++){
   const a=enemies[i],b=enemies[j];
   if(a.eliminated||b.eliminated)continue;
   const ds=b.s-a.s,dx=b.x-a.x;
   if(abs(ds)>4.3||abs(dx)>2.1)continue;
   if(abs((a.airH||0)-(b.airH||0))>2.2)continue;
   const rear=ds>0?a:b;
   const front=rear===a?b:a;
   const closing=rear.v-front.v;
   if(closing>9&&rear.takedownCd<=0&&front.wreck<=0){
    rear.takedownCd=1.1;
    const dir=Math.sign(dx)||(Math.random()<.5?1:-1);
    front.wreck=.95;
    front.spinVel=dir*(4.4+min(2,closing*.08));
    front.vx+=dir*3.6;
    front.v=max(8,front.v*.8);
    front.aggroT=0;
    rear.v=min(rear.v,front.v*.95);
    const cs=mod((a.s+b.s)*.5,track.length);
    vrBurstAt(cs,clamp((a.x+b.x)*.5,-roadHalfWidth(cs)+1,roadHalfWidth(cs)-1),0xffc554,14,7);
    if(abs(cs-player.s)<70)announce("RIVAL TAKEDOWN",.72,"#ffd45e");
   }else{
    rear.s=min(rear.s,front.s-4.28);
    rear.v=min(rear.v,front.v*.99);
    if(abs(dx)<2.1){
     const push=(2.1-abs(dx))*.25*(dx>=0?1:-1);
     const lim=roadHalfWidth(a.s);
     a.x=clamp(a.x+push,-(lim-1.2),lim-1.2);
     b.x=clamp(b.x-push,-(lim-1.2),lim-1.2);
    }
   }
  }
 }
}

`);

/* ================================================================== */
/* 9. PHYSICS — FREE ROTATION, REVERSE, MEGA JUMPS, TAKEDOWNS          */
/* ================================================================== */

patchRange("physics-rewrite",
`function physics(dt){`,
`/* ======================= CAMERA SYSTEM ======================= */`,
`/* ======================= CAR-TO-CAR CONTACT (6.0) ======================= */

const VR_CAR_HALF_W=1.02;
const VR_CAR_HALF_L=2.18;
const VR_GRAVITY=26;

function vrRampLaunch(v){
 return clamp(v*.44+4,8,26);
}

function vrScalePlayerSpeed(k){
 player.u*=k;
 player.w*=k;
 player.v*=k;
}

function vrAddPlayerSpeed(dv){
 const cy=cos(player.yaw),sy=sin(player.yaw);
 player.u+=dv*cy;
 player.w+=dv*sy;
 player.v+=dv;
}

function vrBurstAt(s,x,color=0xffc554,count=16,power=9){
 const p=point(s,x,.58);
 for(let i=0;i<count;i++){
  emitParticle(
   p,
   Math.random()>.42?color:0xfff1b8,
   V((Math.random()-.5)*power,Math.random()*power*.6,(Math.random()-.5)*power),
   .24+Math.random()*.44
  );
 }
}

function vrCarOBB(x,s,yaw){
 const c=cos(yaw),n=sin(yaw);
 // x = lateral right, y = along the track tangent
 return{x,s,ax:{x:c,y:-n},ay:{x:n,y:c}};
}

function vrObbHit(a,b){
 const dx=b.x-a.x,ds=b.s-a.s;
 const axes=[a.ax,a.ay,b.ax,b.ay];
 let best=1e9,bx=0,by=0;
 for(const ax of axes){
  const rA=VR_CAR_HALF_W*abs(a.ax.x*ax.x+a.ax.y*ax.y)+
           VR_CAR_HALF_L*abs(a.ay.x*ax.x+a.ay.y*ax.y);
  const rB=VR_CAR_HALF_W*abs(b.ax.x*ax.x+b.ax.y*ax.y)+
           VR_CAR_HALF_L*abs(b.ay.x*ax.x+b.ay.y*ax.y);
  const dist=dx*ax.x+ds*ax.y;
  const overlap=rA+rB-abs(dist);
  if(overlap<=0)return null;
  if(overlap<best){
   best=overlap;
   if(dist<0){bx=-ax.x;by=-ax.y;}else{bx=ax.x;by=ax.y;}
  }
 }
 return{nx:bx,ny:by,depth:best};
}

function vrResolvePlayerHits(){
 if(state!=="race")return;
 const L=track.length;

 for(const e of enemies){
  if(e.eliminated)continue;

  const eY=max(0,e.airH||0)+(e.hopY||0);
  if(abs((player.airH||0)-eY)>2.3)continue;

  const es=player.s+vrWrapDelta(e.s,player.s,L);
  const A=vrCarOBB(player.x,player.s,player.yaw);
  const B=vrCarOBB(e.x,es,e.yaw||0);
  const hit=vrObbHit(A,B);
  if(!hit)continue;

  const wLim=roadHalfWidth(player.s);
  const contactS=mod((player.s+es)*.5,L);
  const contactX=clamp((player.x+e.x)*.5,-wLim+1.2,wLim-1.2);

  // positional separation: both cars get pushed apart
  player.x=clamp(player.x-hit.nx*hit.depth*.52,-(wLim-.18),wLim-.18);
  player.s-=hit.ny*hit.depth*.52;
  e.x=clamp(e.x+hit.nx*hit.depth*.52,-(wLim-1.12),wLim-1.12);
  e.s=es+hit.ny*hit.depth*.52;

  // momentum exchange in (lateral, along-track) space
  const va={x:player.w,y:player.u};
  const vb={x:e.vx||0,y:e.v};
  const vn=(va.x-vb.x)*hit.nx+(va.y-vb.y)*hit.ny;
  const pPush=max(0,va.x*hit.nx+va.y*hit.ny);
  const ePush=max(0,-(vb.x*hit.nx+vb.y*hit.ny));
  const playerAggro=pPush>ePush+2.2;
  const enemyAggro=ePush>pPush+2.2;

  if(vn>0){
   // Arcade momentum split: the aggressor keeps most of its speed while the
   // victim gets launched; being on the receiving end hurts a lot more.
   const J=(1+.26)*vn*.5;
   const pk=playerAggro?.3:enemyAggro?1.08:.55;
   const ek=playerAggro?1.28:enemyAggro?.28:.55;
   player.w-=hit.nx*J*pk;
   player.u-=hit.ny*J*pk;
   e.vx=(e.vx||0)+hit.nx*J*ek;
   e.v=max(0,e.v+hit.ny*J*ek);
  }

  const impact=vn;
  if(impact>3.2){
   vrBurstAt(
    contactS,contactX,
    pPush>ePush?0xffc554:0xff5b7a,
    min(26,8+Math.round(impact*.8)),
    8+min(8,impact*.25)
   );
  }

  // PLAYER RAMS RIVAL — shove, spin out, takedown bonus
  if(playerAggro&&impact>6.5&&(e.takedownCd||0)<=0){
   const hard=impact>10.5||player.boost||player.drift;
   e.takedownCd=.85;
   e.aggroT=0;
   if(hard){
    const dir=abs(hit.nx)>.18?Math.sign(hit.nx):(player.x>=e.x?1:-1);
    e.wreck=max(e.wreck||0,1.25+min(.65,impact*.02));
    e.spinVel=dir*(5.6+min(3.2,impact*.12));
    e.vx=(e.vx||0)+dir*2.4;
    e.v=max(6,e.v*.55);
    e.hopY=.02;
    e.hopVy=3.4;
    vrScalePlayerSpeed(.965);
    takedowns++;
    player.nitro=min(100,player.nitro+9);
    shake=max(shake,.42);
    announce("TAKEDOWN  +9 NOS",.82,"#ffd45e");
    beep(170,.16,.16,"square");
   }
  }

  // RIVAL RAMS PLAYER — vice versa: spun, slowed, control briefly reduced
  if(enemyAggro&&impact>7.5&&player.takenDown<=0&&!player.air){
   const hard=impact>11.5||e.boost||e.wreck>0;
   const sideSign=abs(hit.nx)>.16?Math.sign(hit.nx):(player.x>=e.x?1:-1);
   player.takenDown=hard?1.0:.45;
   player.w+=hit.nx*(hard?4.6:2.2);
   player.u*=hard?.74:.88;
   player.w*=hard?.8:.9;
   player.yawVel-=sideSign*(hard?4.4:2.0);
   damage=max(damage,hard?.82:.42);
   shake=max(shake,hard?1.15:.55);
   sparks();
   if(hard){
    player.wreck=max(player.wreck,.8);
    announce("TAKEN DOWN!",.86,"#ff5b7a");
    beep(72,.26,.22,"sawtooth");
   }else{
    announce("SIDE-SWIPED",.62,"#ffb14d");
   }
  }
 }

 const cy=cos(player.yaw),sy=sin(player.yaw);
 player.v=player.u*cy+player.w*sy;
 player.vx=player.w;
}

/* ======================= DRIVING PHYSICS ======================= */

function physics(dt){
 player.prevS=player.s;
 player.prevX=player.x;
 player.prevYaw=player.yaw;
 player.prevWheel=player.wheel;
 player.prevVx=player.vx;

 elapsed+=dt;

 let gas=max(
  keys.ArrowUp||keys.KeyW?1:0,pad.gas
 );

 let braking=max(
  keys.ArrowDown||keys.KeyS?1:0,pad.brake
 );

 let dir=clamp(
  (keys.ArrowRight||keys.KeyD?1:0)-
  (keys.ArrowLeft||keys.KeyA?1:0)+pad.steer,
  -1,1
 );

 if(vrAutoPilot){
  const open=vrOpenLaneX(player.s,player.x,86);
  const targetX=open?open.x:0;
  const kUp=max(abs(curvature(player.s+18)),abs(curvature(player.s+48)));
  gas=1;braking=0;
  if(player.v>40&&kUp>.011){gas=0;braking=1;}
  const desiredYaw=clamp((targetX-player.x)*.036,-.5,.5);
  dir=clamp((desiredYaw-player.yaw)*3.4-player.w*.035,-1,1);
 }

 const boostInput=keys.Space||pad.boost;
 const driftInput=keys.ShiftLeft||keys.ShiftRight||pad.drift;

 const wet=(track.rain?.82:1)*(track.grip||1);

 player.cooldown=max(0,player.cooldown-dt);
 player.takenDown=max(0,player.takenDown-dt);
 player.wreck=max(0,player.wreck-dt);

 player.steering=smooth(player.steering,dir,driftInput?7.5:11.5,dt);

 let cy=cos(player.yaw),sy=sin(player.yaw);
 let vf=player.u*cy+player.w*sy;
 const grounded=!player.air;
 const wrecked=player.wreck>0;
 const oldBoost=player.boost;

 player.brake=braking>.12&&vf>.5;
 player.boost=!!(
  boostInput&&
  player.nitro>.2&&
  vf>10&&
  !player.brake
 );
 player.drift=!!(
  driftInput&&
  abs(player.steering)>.27&&
  abs(vf)>19&&
  grounded&&
  !wrecked
 );

 // ---- longitudinal forces along the car's nose ----
 let accel=0;

 if(player.brake){
  accel-=braking*(38*wet+7);
 }else if(braking>.12&&gas<.05&&vf<=.5){
  // Reverse gear: holding S at low speed backs the car up.
  const revMax=spec.speed*.42;
  if(vf>-revMax){
   accel-=braking*(12+spec.acceleration*.36)*(1-clamp(-vf/revMax,0,1)*.62);
  }
 }else if(player.boost){
  accel+=30;
  player.nitro=max(0,player.nitro-24*dt);
 }else if(gas>.01){
  const ratio=max(0,vf)/spec.speed;
  const force=spec.acceleration*(1-.67*ratio*ratio);
  accel+=max(0,force)*gas;
 }else{
  accel-=(3.4+.052*abs(vf))*Math.sign(vf||0);
 }

 if(!grounded)accel*=.1;
 if(wrecked)accel*=.25;

 player.u+=accel*cy*dt;
 player.w+=accel*sy*dt;

 if(player.boost&&!oldBoost){
  beep(305,.3,.16,"triangle");
 }

 const infectedNow=mode===4&&director.infect.player;
 const maxV=spec.speed+25+(infectedNow?10:0);
 const revMax=spec.speed*.42;
 vf=player.u*cy+player.w*sy;

 if(vf>maxV){
  const ex=vf-maxV;
  player.u-=ex*cy;player.w-=ex*sy;vf=maxV;
 }
 if(vf<-revMax){
  const ex=vf+revMax;
  player.u-=ex*cy;player.w-=ex*sy;vf=-revMax;
 }

 if(!player.boost){
  if(vf>spec.speed){
   const ex=min(vf-spec.speed,21*dt);
   player.u-=ex*cy;player.w-=ex*sy;vf-=ex;
  }
  player.nitro=min(100,player.nitro+3.45*dt);
 }

 if(infectedNow)player.nitro=100;

 // ---- tyre grip: damp sideways velocity in the car's own frame ----
 const gripRate=
  (player.drift?2.7:8.8)*wet*spec.grip*(grounded?1:.14)*(wrecked?.42:1);
 let vlat=-player.u*sy+player.w*cy;
 vlat*=Math.exp(-gripRate*dt);
 player.u=vf*cy-vlat*sy;
 player.w=vf*sy+vlat*cy;

 // ---- steering: free rotation, real reverse geometry, pivot assist ----
 const speedAbs=Math.abs(vf);
 let steerRate=0;

 if(grounded){
  const turnScale=player.drift?1.38:1;
  const authority=wrecked?.28:1;
  let baseRate=lerp(2.25,1.9,clamp(speedAbs/30,0,1));
  if(speedAbs<2.6)baseRate=2.2;
  if(speedAbs>55)baseRate*=clamp(1-(speedAbs-55)/160,.65,1);
  steerRate=dir*baseRate*turnScale*(.62+.38*spec.grip)*authority;
  if(vf<-.4)steerRate=-steerRate;
 }else{
  // In the air the car holds its heading — no runaway flat spins or flips.
  // Steering only nudges the landing line a little.
  steerRate=0;
  if(abs(dir)>.12&&!wrecked)player.w+=dir*2.8*dt;
 }

 player.yawVel*=Math.exp(-(wrecked?1.35:2.6)*dt);
 player.yaw+=(steerRate+player.yawVel)*dt;
 if(abs(player.yaw)>TAU*4)player.yaw=mod(player.yaw+PI,TAU)-PI;
 cy=cos(player.yaw);sy=sin(player.yaw);

 if(player.drift){
  const sp=Math.hypot(player.u,player.w)||1;
  const k=max(0,1-(dt*5.3)/sp);
  player.u*=k;player.w*=k;
  player.nitro=min(100,player.nitro+9.7*dt);
  driftTime+=dt;
  if(driftTime>1.0){
   earnings+=25;
   driftTime=0;
   announce("DRIFT  +25 CR",.72,"#ffdc61");
  }
 }else{
  driftTime=0;
 }

 const stuntNow=vrStuntFrame(player.s);
 const groundPitch=stuntNow?stuntNow.pitch:grade(player.s);
 const targetAirPitch=player.air?
  clamp(Math.atan2(player.vy,max(14,speedAbs)),-.55,.55)*.72:0;
 player.airPitch=smooth(player.airPitch,targetAirPitch,7,dt);
 player.pitch=smooth(
  player.pitch,
  groundPitch+(player.air?player.airPitch:0),
  player.air?12:(stuntNow?26:18),
  dt
 );
 player.bodyRoll=smooth(player.bodyRoll,clamp(-player.w*.007,-.07,.07),12,dt);

 // Excessive corner speed costs grip.
 const bend=curvature(player.s+7);
 const stuntKind=stuntNow?stuntNow.z.kind:null;
 const bank=stuntKind==="bank"||stuntKind==="corkscrew"?stuntNow.roll:roadBank(player.s);
 const cornerStress=max(0,abs(bend)*vf*vf-abs(bank)*65);

 if(grounded&&cornerStress>25&&!player.drift){
  const dec=min(11,(cornerStress-25)*.32)*dt;
  const sp=Math.hypot(player.u,player.w)||1;
  const k=max(0,1-dec/sp);
  player.u*=k;player.w*=k;
 }

 const rolledZone=stuntKind==="bank"||stuntKind==="corkscrew"||stuntKind==="loop";
 const wRoad=roadHalfWidth(player.s);

 // Off-road shoulder friction (muted on rotated stunt ribbons)
 if(grounded&&abs(player.x)>wRoad-.97){
  const dec=dt*(5+speedAbs*.16)*(rolledZone?.2:1);
  const sp=Math.hypot(player.u,player.w)||1;
  if(sp>.02){
   const k=max(0,1-dec/sp);
   player.u*=k;player.w*=k;
  }
 }

 // Barrier collisions: bounce + yaw kick, never a hard snap.
 if(grounded&&abs(player.x)>wRoad-.16){
  const sign=Math.sign(player.x)||1;
  player.x=sign*(wRoad-.18);
  const hitBarrier=abs(player.w)>1.2||speedAbs>12;
  player.w=-sign*max(1.8,abs(player.w)*.42);
  if(hitBarrier&&player.cooldown<=0){
   crash(rolledZone?.93:.78);
   player.w=-sign*3.1;
   player.yawVel+=sign*1.15;
   announce("BARRIER CONTACT",.64,"#ff6b8e");
  }
 }

 if(player.air){
  const wAir=wRoad+1.6;
  player.x=clamp(player.x,-wAir,wAir);
 }

 // ---- integrate on the ribbon ----
 vf=player.u*cy+player.w*sy;
 player.v=vf;
 player.vx=player.w;

 const prevS=player.s;
 const laneScale=clamp(1-player.x*curvature(player.s),.72,1.32);
 player.s+=player.u*dt/laneScale;
 player.x+=player.w*dt;
 player.wheel+=vf*dt/.36;

 /* --- Split routes: median collision + inside-line hint --- */
 const splitNow=vrSplitAt(player.s);

 if(splitNow){
  const bell=vrSplitBell(player.s,splitNow);
  const half=.9*bell;

  if(abs(player.x)<half+.18){
   const side=player.x>=0?1:-1;
   player.x=side*(half+.2);

   if(player.v>18){
    crash(.84);
    announce("SPLIT MEDIAN",.62,"#ffb14d");
   }
  }

  if(!player.splitHint){
   announce("SPLIT ROUTE · INSIDE IS SHORTER",1.15,"#7dfcff");
   player.splitHint=true;
  }
 }else{
  player.splitHint=false;
 }

 /* --- Tunnels: ceiling clearance + entrance notice --- */
 if(vrTunnelAt(player.s)){
  if(!player.tunnelHint){
   announce("TUNNEL",.72,"#bfe9ff");
   player.tunnelHint=true;
  }

  if(player.airH>5.05){
   player.airH=5.05;
   player.vy=min(player.vy,0);
  }
 }else{
  player.tunnelHint=false;
 }

 /* --- Stunt zones: loop / corkscrew completions --- */
 const zoneNow=vrZoneAt(player.s);

 if(zoneNow&&zoneNow.kind!=="ramp"){
  if(!player.zoneArmed&&prevS<zoneNow.s0&&player.s>=zoneNow.s0){
   player.zoneArmed=zoneNow;
  }
 }

 if(player.zoneArmed&&player.s>=player.zoneArmed.s1){
  const kind=player.zoneArmed.kind;
  if(kind==="loop"){
   vrAwardStunt("LOOP COMPLETE",420,"#ffd45e");
   beep(620,.18,.12,"triangle");
  }else if(kind==="bank"){
   vrAwardStunt("WALL RIDE",300,"#ffcf5c");
   beep(560,.16,.11,"triangle");
  }else{
   vrAwardStunt("CORKSCREW",340,"#a98bff");
   beep(580,.16,.11,"triangle");
  }
  player.zoneArmed=null;
 }

 /* --- Mega launch ramps --- */
 if(!player.air){
  for(const z of vrZones){
   if(z.kind!=="ramp")continue;

   if(prevS<z.s1&&player.s>=z.s1&&vf>6&&cos(player.yaw)>.35){
    player.air=true;
    player.airH=z.height;
    player.vy=vrRampLaunch(vf);
    player.airTime=0;
    player.airSpin=0;
    player.airRoll=0;
    player.airPitch=clamp(Math.atan2(player.vy,max(14,abs(vf)))*.72,-.55,.55);

    announce("MEGA LAUNCH!",.82,"#ff9d4d");
    beep(190,.22,.2,"sawtooth");
    break;
   }
  }
 }

 /* --- Airborne arc + barrel roll (Shift), gentle air steering --- */
 if(player.air){
  player.airTime+=dt;
  player.airH+=player.vy*dt;
  player.vy-=VR_GRAVITY*dt;

  if(driftInput&&speedAbs>4){
   const rollDir=abs(dir)>.12?Math.sign(dir):1;
   player.airRoll+=rollDir*(TAU/.72)*dt;
   player.airSpin=player.airRoll;
  }else{
   const full=TAU*Math.round(player.airRoll/TAU);
   player.airRoll=smooth(player.airRoll,full,9,dt);
   player.airSpin=player.airRoll;
  }

  const sp=Math.hypot(player.u,player.w);
  if(sp>1){
   const k=max(0,1-(dt*(.3+sp*.004))/sp);
   player.u*=k;player.w*=k;
  }

  if(player.airH<=0){
   player.airH=0;
   player.air=false;
   player.vy=0;
   player.airPitch=0;
   vrLandStunt();
  }
 }

 vrUpdateTrackGear(prevS,player.s,dt);

 updateEnemies(dt);
 updateTraffic(dt);
 vrResolvePlayerHits();

 // Slipstream
 let drafting=false;

 for(const enemy of enemies){
  const gap=mod(
   enemy.s-player.s+track.length*.5,
   track.length
  )-track.length*.5;

  const dx=player.x-enemy.x;

  if(gap>5&&gap<25&&abs(dx)<1.48&&player.v>32){
   drafting=true;
  }
 }

 if(drafting&&!player.boost&&grounded&&vf>0){
  player.nitro=min(100,player.nitro+10.8*dt);
  const add=min(spec.speed+2-player.v,1.9*dt);
  if(add>0){player.u+=add*cy;player.w+=add*sy;player.v+=add;}
  draftTime+=dt;

  if(draftTime>1.05&&messageTime<=0){
   announce("SLIPSTREAM",.74,"#58faff");
   draftTime=0;
  }
 }else{
  draftTime=0;
 }

 const oldRank=player.rank;

 player.rank=1+enemies.filter(a=>!a.eliminated&&a.s>player.s).length;

 updateDirector(dt);
 if(state!=="race")return;

 if(player.rank<oldRank&&elapsed>2){
  player.nitro=min(100,player.nitro+6);
  announce("OVERTAKE  +6 NOS",.95,"#c8ff45");
  beep(740,.1,.075);
 }

 const newLap=min(
  raceLaps,
  Math.floor(player.s/track.length)+1
 );

 if(newLap!==player.lap&&player.s>=0){
  player.lap=newLap;

  bestLap=min(bestLap,elapsed-lapStart);
  lapStart=elapsed;

  player.nitro=min(100,player.nitro+32);

  announce(
   newLap===raceLaps?"FINAL LAP":"LAP "+newLap,
   1.8,"#ccff4d"
  );

  beep(550,.3);
  setTimeout(()=>beep(820,.32),130);
 }

 maxSpeed=max(maxSpeed,Math.round(Math.abs(player.v)*3.6));

 boostEffect=smooth(boostEffect,player.boost?1:0,6,dt);

 damage=max(0,damage-dt*2.8);

 if(messageTime>0){
  messageTime-=dt;

  if(messageTime<=0)$("notice").style.opacity=0;
 }

 updateGhost();

 // Knockdown runs on its own 2-minute clock; every other mode is 1 lap.
 if(mode!==5&&player.s>=track.length*raceLaps){
  finishRace();
 }
}

`);

/* ================================================================== */
/* 10. CRASH HELPER + COUNTDOWN CINEMATIC                              */
/* ================================================================== */

patch("crash-helper",
`function crash(multiplier){
 if(player.cooldown>0)return;

 player.cooldown=.68;
 player.v*=multiplier;

 damage=.71;
 shake=1;`,
`function crash(multiplier){
 if(player.cooldown>0)return;

 player.cooldown=.68;
 vrScalePlayerSpeed(multiplier);

 damage=.71;
 shake=1;`);

patchRange("countdown-cinematic",
`function updateCountdown(dt){`,
`/* ======================= DRIVING PHYSICS ======================= */

let pad={steer:0,gas:0,brake:0,boost:false,drift:false};`,
`function vrSetStartLights(count,go=false){
 let n=0;
 world.traverse(o=>{
  if(o.userData.startLight){
   if(go)o.material.color.setHex(0x46ff88);
   else o.material.color.setHex(n<count?0xff2a3d:0x2a0c12);
   n++;
  }
 });
}

const VR_COUNT_SHOTS=[
 {name:"FRONT LOW",hint:"LIGHTS OUT IN 3"},
 {name:"GRID SIDE",hint:"HOLD YOUR LINE"},
 {name:"CRANE SWEEP",hint:"SEND IT"}
];

function vrShowCountDigit(n){
 const num=$("countNum");
 num.textContent=String(n);
 num.classList.remove("pop");
 void num.offsetWidth;
 num.classList.add("pop");
 $("countLabel").textContent=n===3?"GET READY":n===2?"HOLD YOUR LINE":"SEND IT";
 $("countHint").textContent="LIGHTS OUT IN "+n;
}

function vrBeginCountdownCinematic(){
 countdown=3.0;
 lastCount=-1;
 countdownShot=-1;
 document.body.classList.add("vrCounting");
 const bars=$("cineBars"),wrap=$("countWrap");
 show("cineBars");show("countWrap");
 bars.classList.add("on");wrap.classList.add("on");
 $("countRound").textContent="ROUND "+String(trackIndex+1).padStart(2,"0")+" · "+modeNames[mode];
 $("countTrack").textContent=track.name;
 $("countShotName").textContent=VR_COUNT_SHOTS[0].name;
 $("countNum").textContent="";
 $("countLabel").textContent="GET READY";
 $("countHint").textContent="LIGHTS OUT IN 3";
 vrSetStartLights(0,false);
}

function updateCountdown(dt){
 countdown-=dt;

 const n=Math.ceil(countdown);

 if(n!==lastCount&&n>0&&n<=3){
  lastCount=n;
  vrShowCountDigit(n);
  vrSetStartLights(4-n,false);
  beep(450+(3-n)*70,.22,.19);
 }

 if(countdown<=0){
  state="race";
  countdown=0;

  document.body.classList.remove("vrCounting");
  $("cineBars").classList.remove("on");
  $("countWrap").classList.remove("on");
  show("cineBars",false);
  show("countWrap",false);
  show("touch");
  snapCamera=true;

  announce("GO!",1.05,"#c6ff48");
  beep(880,.45,.25);
  vrSetStartLights(5,true);
 }
}

/* Three-shot, three-second grid cinematic. Each shot keeps the player's car
   and the grid in frame while the 3-2-1 overlay sits beside them. */
function updateCountdownCamera(dt){
 const t=clamp(3-countdown,0,3);
 const idx=clamp(Math.floor(t),0,2);
 const lt=clamp(t-idx,0,1);

 if(idx!==countdownShot){
  countdownShot=idx;
  const el=$("countShotName");
  if(el)el.textContent=VR_COUNT_SHOTS[idx].name;
 }

 const a=heading(0);
 const F=V(sin(a),0,-cos(a));
 const R=V(cos(a),0,sin(a));
 const WY=V(0,1,0);
 const base=point(0,0,0);
 let pos,look,fov;

 if(idx===0){
  // Front three-quarter hero shot: car right of centre, grid stretching behind.
  const ds=lerp(7.8,6.5,lt),lat=lerp(3.0,2.2,lt),h=lerp(.98,.8,lt);
  pos=base.clone().addScaledVector(F,ds).addScaledVector(R,lat).addScaledVector(WY,h);
  look=base.clone().addScaledVector(F,.25).addScaledVector(R,.28).addScaledVector(WY,.68);
  fov=44;
 }else if(idx===1){
  // Side dolly across the grid.
  const ds=lerp(4.8,1.4,lt),lat=lerp(-5.7,-4.3,lt),h=lerp(1.6,1.18,lt);
  pos=base.clone().addScaledVector(F,ds).addScaledVector(R,lat).addScaledVector(WY,h);
  look=base.clone().addScaledVector(F,lerp(1.8,3.4,lt)).addScaledVector(WY,.74);
  fov=42;
 }else{
  // Crane drop that lands right behind the car, ready for the chase camera.
  const e=vrSmoothstep(lt);
  const ds=lerp(-17,-8.4,e),lat=lerp(5.2,0,e),h=lerp(7.8,3.0,e);
  pos=base.clone().addScaledVector(F,ds).addScaledVector(R,lat).addScaledVector(WY,h);
  look=base.clone().addScaledVector(F,lerp(2,12,lt)).addScaledVector(WY,.92);
  fov=lerp(52,55,lt);
 }

 pos.y=max(pos.y,base.y+.55);

 camera.clearViewOffset();
 camera.position.copy(pos);
 camera.up.copy(WY);
 camera.lookAt(look);
 camera.rotateZ(sin(clock*1.3+idx)*.006);
 camera.fov=fov;
 camera.updateProjectionMatrix();
 hero.visible=true;
}
`);

/* ================================================================== */
/* 11. CAMERA — FOLLOWS CAR HEADING THROUGH ANY ROTATION               */
/* ================================================================== */

patchRange("camera-rewrite",
`function updateCamera(dt){`,
`function switchCamera(){`,
`function updateCamera(dt){
 vrCamTick++;
 if(state==="garage"){
  camera.up.set(0,1,0);
  garageCamera(dt);
  return;
 }
 if(state==="preview")return;
 if(state==="countdown"){
  updateCountdownCamera(dt);
  return;
 }

 camera.clearViewOffset();

 const rs=renderPlayer.s;
 const rx=renderPlayer.x;
 const rvx=renderPlayer.vx;
 const yaw=renderPlayer.yaw||0;
 const stunt=vrStuntFrame(rs);
 const a=heading(rs);

 let forward,right;
 if(stunt){
  const cy=cos(yaw),sy=sin(yaw);
  forward=V(
   stunt.F.x*cy+stunt.R.x*sy,
   stunt.F.y*cy+stunt.R.y*sy,
   stunt.F.z*cy+stunt.R.z*sy
  ).normalize();
  right=V(
   stunt.R.x*cy-stunt.F.x*sy,
   stunt.R.y*cy-stunt.F.y*sy,
   stunt.R.z*cy-stunt.F.z*sy
  ).normalize();
 }else{
  const ca=a+yaw;
  forward=V(sin(ca),sin(Math.atan(grade(rs)))*cos(yaw),-cos(ca)).normalize();
  right=V(cos(ca),0,sin(ca));
 }

 const upv=stunt&&stunt.z.kind!=="loop"?
  V(stunt.U.x,stunt.U.y,stunt.U.z):
  V(0,1,0);

 const base=point(rs,rx);

 if(renderPlayer.airH>0){
  base.addScaledVector(upv,renderPlayer.airH);
 }

 const speed=Math.abs(player.v)/spec.speed;
 const inLoop=!!(stunt&&stunt.z.kind==="loop");
 const inRoll=!!(stunt&&stunt.z.kind==="corkscrew");

 let distance=cameraMode===0?7.35:
  cameraMode===1?5.7:-.30;

 let height=cameraMode===0?2.93:
  cameraMode===1?2.22:1.37;

 if(inLoop){
  const u=clamp((rs-stunt.z.s0)/stunt.z.len,0,1);
  const rise=vrSmoothstep(clamp((u-.5)/.24,0,1));
  const fade=1-vrSmoothstep(clamp((u-.84)/.16,0,1));
  const lift=rise*fade;

  distance=lerp(7.35,6.5,lift);
  height=lerp(2.93,3.25,lift);
 }

 // Keep the chase camera under a tunnel roof instead of clipping through it.
 const tunnelHere=vrTunnelAt(rs);

 if(tunnelHere&&!inLoop&&cameraMode!==2){
  distance=min(distance,6.2);
  height=min(height,2.15);
 }

 distance+=cameraMode===2?0:boostEffect*.88;

 desiredCamera.copy(base)
  .addScaledVector(forward,-distance)
  .addScaledVector(right,-rvx*.026)
  .addScaledVector(upv,height);

 if(inLoop&&stunt){
  const back=cameraMode===2?0:7.0;
  const lift=cameraMode===2?1.37:2.8;
  desiredCamera.copy(point(rs-back,rx,lift));
  desiredCamera.addScaledVector(right,-rvx*.026);
 }

 // Curvature-adaptive look-ahead. Once the car is rotated far from the road
 // tangent, the target switches to the car's own nose so the camera turns
 // with the car instead of fighting the rotation.
 const bendAhead=curvature(rs+14);
 const kMax=abs(bendAhead);
 const rawLook=cameraMode===2?22:12+speed*6;
 const lookAhead=inLoop?
  3.4:
  cameraMode===2?
   max(11,rawLook/(1+kMax*30)):
   max(7,rawLook/(1+kMax*45));

 const aligned=abs(yaw)<.8&&renderPlayer.airH<.6;

 if(inLoop||inRoll){
  if(inLoop&&stunt){
   desiredTarget.copy(base)
    .addScaledVector(forward,.45)
    .addScaledVector(V(stunt.U.x,stunt.U.y,stunt.U.z),.85);
  }else{
   const ahead=max(9,lookAhead*.85);
   desiredTarget.copy(base)
    .addScaledVector(forward,ahead)
    .addScaledVector(upv,cameraMode===2?1.22:.2);
  }
 }else if(aligned){
  const targetW=roadHalfWidth(rs+lookAhead);
  const apexPull=-Math.sign(bendAhead)*min(1.6,kMax*60)*clamp(cos(yaw),0,1);
  const targetLat=clamp(rx*.84+apexPull,-(targetW-.95),targetW-.95);

  desiredTarget.copy(
   point(
    rs+lookAhead*clamp(cos(yaw),.2,1),
    targetLat,
    cameraMode===2?1.22:1.05
   )
  );
 }else{
  desiredTarget.copy(base)
   .addScaledVector(forward,lookAhead*.9)
   .addScaledVector(upv,cameraMode===2?1.22:.95)
   .addScaledVector(right,clamp(rx*.25,-1.6,1.6));
 }

 camera.up.copy(upv);

 if(snapCamera||cameraMode===2||stunt){
  camera.position.copy(desiredCamera);
  cameraTarget.copy(desiredTarget);
  snapCamera=false;
 }else{
  camera.position.lerp(
   desiredCamera,1-Math.exp(-dt*16)
  );

  cameraTarget.lerp(
   desiredTarget,1-Math.exp(-dt*11)
  );

  // Never let the smoothed camera cut through the car during a fast U-turn.
  if(cameraMode!==2){
   const rel=camera.position.clone().sub(base);
   const horiz=Math.hypot(rel.x,rel.z);
   if(horiz<2.3){
    const k=2.3/max(horiz,.02);
    camera.position.x=base.x+rel.x*k;
    camera.position.z=base.z+rel.z*k;
   }
  }
 }

 // dt-normalised, smoothed low-frequency camera shake applied to position and target together
 shake*=Math.exp(-dt*4.5);
 if(shake<.02)shake=0;
 if(shake>0&&state==="race"){
  const amp=min(.14,shake*shake*.14);
  const sx=(sin(clock*23.1)*.65+sin(clock*37.7)*.35)*amp;
  const sy=(cos(clock*19.3)*.65+sin(clock*31.9)*.35)*amp*.75;
  _camRight.setFromMatrixColumn(camera.matrixWorld,0);
  _camUp.setFromMatrixColumn(camera.matrixWorld,1);
  camera.position.addScaledVector(_camRight,sx).addScaledVector(_camUp,sy);
  cameraTarget.addScaledVector(_camRight,sx*.6).addScaledVector(_camUp,sy*.6);
 }

 camera.lookAt(cameraTarget);

 // Derive camera roll from the same bank + lateral load source as the car body.
 if(!stunt){
  const bankRoll=-roadBank(rs)*.65*cos(yaw);
  const loadRoll=renderPlayer.bodyRoll*.45;
  camera.rotateZ(
   clamp(bankRoll+loadRoll,-.09,.09)
  );
 }

 const targetFOV=
  (cameraMode===0?55:
  cameraMode===1?63:70)+
  speed*5.4+boostEffect*10;

 camera.fov=smooth(camera.fov,targetFOV,5.4,dt);
 camera.updateProjectionMatrix();

 hero.visible=cameraMode!==2;
}

/* ======================= CINEMATIC TRACK TOUR (6.0) ======================= */

const VR_PREVIEW_SHOTS=[
 "AERIAL CHASE",
 "TRACKSIDE",
 "HELI ORBIT",
 "LOW FRONT",
 "HIGH SWEEP",
 "CHASE PLANE"
];

function startTrackPreview(autoStart=true){
 if(state!=="garage")return false;
 if(!vrIsTrackUnlocked(trackIndex))return false;

 preview.active=true;
 preview.autoStart=autoStart;
 preview.t=0;
 preview.s=0;
 preview.shot=-1;
 preview.dur=clamp(track.length/390,10.5,17);

 state="preview";
 resetKeys();
 vrCancelAutoNext();
 document.body.classList.remove("vrCounting");
 show("cineBars",false);
 show("countWrap",false);

 show("menu",false);
 show("pause",false);
 show("finish",false);
 show("hud",false);
 show("touch",false);

 const tp=$("trackPreview");
 tp.classList.remove("hide");
 requestAnimationFrame(()=>tp.classList.add("on"));

 garageGroup.visible=false;
 hero.visible=true;
 camera.clearViewOffset();

 const corners=vrCompiled?vrCompiled.comp.filter(c=>c.type==="corner").length:0;
 const rampCount=vrZones.filter(z=>z.kind==="ramp").length;

 $("tpKickRound").textContent="ROUND "+String(trackIndex+1).padStart(2,"0");
 $("tpRound").textContent=
  "CIRCUIT "+String(trackIndex+1).padStart(2,"0")+" / "+
  String(tracks.length).padStart(2,"0")+" · "+modeNames[mode];
 $("tpName").textContent=track.name;
 $("tpDesc").textContent=track.description;
 $("tpFacts").innerHTML=
  "<span>LENGTH <b>"+(track.length/1000).toFixed(2)+" KM</b></span>"+
  "<span>LAPS <b>1</b></span>"+
  "<span>TURNS <b>"+(corners||"FLOW")+"</b></span>"+
  "<span>MEGA RAMPS <b>"+rampCount+"</b></span>"+
  "<span>GRID <b>"+modeCarCount()+" CARS</b></span>";
 $("tpTrackFill").style.width="0%";
 $("tpShotName").textContent=VR_PREVIEW_SHOTS[0];
 $("tpSector").textContent=WTsectorName(0);

 placeCar(hero,0,0,0);
 animateCar(hero,{wheel:0,steering:0,vx:0,bodyRoll:0,brake:false,boost:false},true);
 previewCamera(0,0,0,0);

 return true;
}

function finishTrackPreview(goRace){
 if(!preview.active)return;
 preview.active=false;

 const tp=$("trackPreview");
 tp.classList.remove("on");
 tp.classList.add("hide");

 state="garage";

 if(goRace){
  beginRaceNow();
 }else{
  garageGroup.visible=true;
  hero.visible=true;
  camera.clearViewOffset();
  show("menu");
  updateMenu();
  requestAnimationFrame(vrFitMenu);
 }
}

function previewCamera(s,x,idx,lt){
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
}

function updatePreview(dt){
 preview.t+=dt;

 const L=track.length;
 const p=clamp(preview.t/preview.dur,0,1);
 const shotN=VR_PREVIEW_SHOTS.length;
 const idx=clamp(Math.floor(p*shotN),0,shotN-1);
 const lt=clamp(p*shotN-idx,0,1);

 preview.s=p*L;

 if(idx!==preview.shot){
  preview.shot=idx;
  const el=$("tpShotName");
  if(el)el.textContent=VR_PREVIEW_SHOTS[idx];
 }

 const s=preview.s;
 const x=clamp(-curvature(s+14)*110,-roadHalfWidth(s)*.45,roadHalfWidth(s)*.45);

 placeCar(hero,s,x,0,null,null);
 animateCar(hero,{
  wheel:s/.36,
  steering:clamp(curvature(s+8)*160,-.8,.8),
  vx:0,
  bodyRoll:clamp(curvature(s)*2.2,-.06,.06),
  brake:false,
  boost:idx===shotN-1
 },true);

 previewCamera(s,x,idx,lt);

 $("tpTrackFill").style.width=(p*100).toFixed(1)+"%";
 const sec=WTsectorName(s);
 const secEl=$("tpSector");
 if(secEl&&secEl.textContent!==sec)secEl.textContent=sec;

 if(preview.t>=preview.dur){
  finishTrackPreview(preview.autoStart);
 }
}

`);

/* ================================================================== */
/* 12. MODEL UPDATES — FREE YAW, AIR PITCH, WRECK SPIN                 */
/* ================================================================== */

patch("player-model-air",
` placeCar(hero,renderPlayer.s,renderPlayer.x,renderPlayer.yaw,renderPlayer.pitch,{
  h:renderPlayer.airH,
  spin:renderPlayer.airSpin,
  roll:renderPlayer.airRoll
 });`,
` placeCar(hero,renderPlayer.s,renderPlayer.x,renderPlayer.yaw,renderPlayer.pitch,{
  h:renderPlayer.airH,
  spin:0,
  roll:renderPlayer.airRoll||0
 });`);

patch("enemy-model-air",
`  placeCar(
   enemy.model,es,ex,
   clamp(evx/max(25,enemy.v),-.12,.12),
   enemy.pitch,
   {h:enemy.airH||0,spin:0,roll:0}
  );`,
`  const eAirPitch=enemy.air?
   clamp(Math.atan2(enemy.vy,max(14,enemy.v))*.72,-.55,.55):0;

  placeCar(
   enemy.model,es,ex,
   enemy.yaw||0,
   enemy.pitch,
   {
    h:(enemy.airH||0)+(enemy.hopY||0),
    spin:enemy.spin||0,
    roll:enemy.wreck>0?sin(elapsed*19+enemy.phase)*.12:0,
    pitch:eAirPitch
   }
  );`);

/* ================================================================== */
/* 13. HUD / AUDIO / GEAR WITH SIGNED SPEED                            */
/* ================================================================== */

patch("current-gear-reverse",
`function currentGear(){
 return clamp(Math.floor(player.v/(spec.speed/6))+1,1,7);
}`,
`function currentGear(){
 if(player.v<-.5)return "R";
 return clamp(Math.floor(Math.abs(player.v)/(spec.speed/6))+1,1,7);
}`);

patch("hud-speed-abs",
` const spd=String(Math.round(player.v*3.6)).padStart(3,"0");
 vrSetText("speed",spd);`,
` const spd=String(Math.round(Math.abs(player.v)*3.6)).padStart(3,"0");
 vrSetText("speed",spd);`);

patch("hud-rpm-abs",
` const rpm=player.v>=spec.speed?
  1:mod(player.v,gearWidth)/gearWidth;`,
` const rpm=Math.abs(player.v)>=spec.speed?
  1:mod(Math.abs(player.v),gearWidth)/gearWidth;`);

patch("audio-abs-speed",
` const rpm=mod(player.v,spec.speed/6)/(spec.speed/6);

 const frequency=42+gear*8+rpm*73+
  (player.boost?26:0)+sin(clock*28)*1.7;`,
` const rpm=mod(Math.abs(player.v),spec.speed/6)/(spec.speed/6);

 const frequency=42+gear*8+rpm*73+
  (player.boost?26:0)+sin(clock*28)*1.7;`);

patch("audio-abs-volume",
` engineFilter.frequency.setTargetAtTime(
  240+player.v*11+(player.boost?660:0),t,.08
 );

 engineVolume.gain.setTargetAtTime(
  active?.069+player.v*.00075:0,t,.08
 );

 windVolume.gain.setTargetAtTime(
  active?player.v*.0013+`,
` engineFilter.frequency.setTargetAtTime(
  240+Math.abs(player.v)*11+(player.boost?660:0),t,.08
 );

 engineVolume.gain.setTargetAtTime(
  active?.069+Math.abs(player.v)*.00075:0,t,.08
 );

 windVolume.gain.setTargetAtTime(
  active?Math.abs(player.v)*.0013+`);

patch("audio-gear-string",
` const gear=currentGear();

 const rpm=mod(Math.abs(player.v),spec.speed/6)/(spec.speed/6);

 const frequency=42+gear*8+rpm*73+`,
` const gear=currentGear();
 const gearNum=typeof gear==="number"?gear:1;

 const rpm=mod(Math.abs(player.v),spec.speed/6)/(spec.speed/6);

 const frequency=42+gearNum*8+rpm*73+`);

/* ================================================================== */
/* 14. RACE FLOW — TRACK TOUR THEN CINEMATIC COUNTDOWN                 */
/* ================================================================== */

patchRange("race-flow",
`function startRace(){`,
`function returnGarage(){`,
`function startRace(){
 if(!vrIsTrackUnlocked(trackIndex)){
  $("record").textContent=
   "FINISH CIRCUIT "+String(trackIndex).padStart(2,"0")+" TO UNLOCK";
  beep(150,.22,.13,"square");
  return;
 }

 if(!save.owned[carIndex]){
  if(save.credits<spec.price){
   $("record").textContent=
    "NEED "+(spec.price-save.credits).toLocaleString()+" MORE CR";
   return;
  }

  save.credits-=spec.price;
  save.owned[carIndex]=true;
  save.car=carIndex;
  persist();

  updateMenu();
  beep(830,.3);
  return;
 }

 if(state!=="garage")return;

 // Auto-play the full-circuit cinematic tour, then launch the race.
 if(!startTrackPreview(true))beginRaceNow();
}

function beginRaceNow(){
 startAudio();

 raceLaps=modeLaps();
 resetDirector();

 save.car=carIndex;
 save.paint=selected;
 persist();

 resetPlayer();
 player.rank=modeCarCount();
 createEnemies();
 createTraffic();
 loadGhost();

 garageGroup.visible=false;

 hero.visible=true;
 placeCar(hero,0,0);
 animateCar(hero,player,true);

 state="countdown";
 camera.clearViewOffset();

 const tp=$("trackPreview");
 if(tp){tp.classList.remove("on");tp.classList.add("hide");}

 show("menu",false);
 show("pause",false);
 show("finish",false);
 show("hud");
 show("touch",false);
 show("stuntHud",false);
 show("modeStatus",false);

 cameraMode=0;
 snapCamera=true;

 vrCancelAutoNext();
 $("gridCount").textContent="/ "+modeCarCount();
 $("lapCount").textContent="/ "+raceLaps;

 const secEl=$("wtSector");
 if(secEl)secEl.textContent=WTsectorName(0);
 WTsector=WTsectorName(0);

 vrBeginCountdownCinematic();

 if(mode===3){
  announce("ELIMINATION · LAST PLACE DROPS EVERY 15s",2.2,"#ff8a5c");
 }else if(mode===4){
  announce("INFECTED · LAST PLACE CARRIES",2.2,"#ff4d6d");
 }else if(mode===5){
  announce("KNOCKDOWN · 10 TRAFFIC TARGETS",2.2,"#ffd45e");
 }

 updateHudFast();
 drawMap();
}

`);

patch("next-circuit-direct",
` buildTrack();
 updateMenu();
 startRace();
}`,
` buildTrack();
 updateMenu();
 beginRaceNow();
}`);

patch("return-garage-preview",
`function returnGarage(){
requestAnimationFrame(vrFitMenu);
 clearEnemies();
 resetPlayer();

 state="garage";`,
`function returnGarage(){
 requestAnimationFrame(vrFitMenu);
 vrCancelAutoNext();
 if(preview.active){
  preview.active=false;
  const tp=$("trackPreview");
  if(tp){tp.classList.remove("on");tp.classList.add("hide");}
 }
 document.body.classList.remove("vrCounting");
 show("cineBars",false);
 show("countWrap",false);
 clearEnemies();
 resetPlayer();

 state="garage";`);

/* ================================================================== */
/* 15. INPUT WIRING — SKIP / BACK, PREVIEW AUTO-PLAY, RESTART          */
/* ================================================================== */

patch("bindings",
`$("start").onclick=startRace;
$("nextCircuit").onclick=vrNextCircuit;
$("pauseBtn").onclick=pauseToggle;
$("resume").onclick=pauseToggle;
$("restart").onclick=startRace;
$("again").onclick=startRace;`,
`$("start").onclick=startRace;
$("nextCircuit").onclick=vrNextCircuit;
$("pauseBtn").onclick=pauseToggle;
$("resume").onclick=pauseToggle;
$("restart").onclick=()=>beginRaceNow();
$("again").onclick=()=>beginRaceNow();
$("tpSkip").onclick=()=>{if(state==="preview")finishTrackPreview(true);};
$("tpBack").onclick=()=>{if(state==="preview")finishTrackPreview(false);};`);

patch("track-select-preview",
` trackIndex=nextIdx;
 buildTrack();
 updateMenu();
};`,
` trackIndex=nextIdx;
 buildTrack();
 updateMenu();
 // Choosing a circuit auto-plays its cinematic track tour; SKIP jumps
 // straight into the race, ESC returns to the garage.
 startTrackPreview(true);
};`);

patch("keydown-preview",
` switch(e.code){
  case "Enter":
   if(state==="garage")startRace();
   else if(state==="finished"){
    if($("nextCircuit")&&!$("nextCircuit").classList.contains("hide"))vrNextCircuit();
    else startRace();
   }
   break;

  case "Escape":
   if(state==="finished")returnGarage();
   else pauseToggle();
   break;`,
` switch(e.code){
  case "Enter":
   if(state==="preview")finishTrackPreview(true);
   else if(state==="garage")startRace();
   else if(state==="finished"){
    if($("nextCircuit")&&!$("nextCircuit").classList.contains("hide"))vrNextCircuit();
    else beginRaceNow();
   }
   break;

  case "Escape":
   if(state==="preview")finishTrackPreview(false);
   else if(state==="finished")returnGarage();
   else pauseToggle();
   break;`);

patch("keydown-restart",
`  case "KeyR":
   if(state!=="garage")startRace();
   break;`,
`  case "KeyR":
   if(state==="preview")finishTrackPreview(true);
   else if(state!=="garage")beginRaceNow();
   break;`);

/* ================================================================== */
/* 16. MAIN LOOP — PREVIEW, COUNTDOWN, HUD GATING                      */
/* ================================================================== */

patch("frame-loop",
` if(state!=="paused"){
  updateModels(renderAlpha);
  updateCamera(dt);
  updateRain(dt);
  updateParticles(dt);
 }

 const focus=state==="garage"?
  hero.position:point(renderPlayer.s,renderPlayer.x);`,
` if(state!=="paused"){
  if(state==="preview")updatePreview(dt);
  else updateModels(renderAlpha);
  updateCamera(dt);
  updateRain(dt);
  updateParticles(dt);
 }

 const focus=state==="garage"||state==="preview"?
  hero.position:point(renderPlayer.s,renderPlayer.x);`);

patch("frame-hud-gating",
` if(state!=="garage")updateHudFast();
 hudTimer+=dt;
 if(hudTimer>.045&&state!=="garage"){
  drawMap();
  hudTimer=0;
 }`,
` if(state!=="garage"&&state!=="preview")updateHudFast();
 hudTimer+=dt;
 if(hudTimer>.045&&state!=="garage"&&state!=="preview"){
  drawMap();
  hudTimer=0;
 }`);

/* ================================================================== */
/* 17. RESULTS + DEBUG HOOKS                                           */
/* ================================================================== */

patch("results-takedowns",
`  (vrStuntScore>0?
   "STUNTS &nbsp; <b>+"+vrStuntScore.toLocaleString()+" CR</b><br>":"")+
  modeLine+`,
`  (vrStuntScore>0?
   "STUNTS &nbsp; <b>+"+vrStuntScore.toLocaleString()+" CR</b><br>":"")+
  (takedowns>0?
   "TAKEDOWNS &nbsp; <b>"+takedowns+"</b><br>":"")+
  modeLine+`);

patch("debug-status-fields",
`  air:player.air,
  airH:player.airH,
  stuntScore:vrStuntScore,
  traffic:traffic.length,
  trafficDown:trafficDownCount,`,
`  air:player.air,
  airH:player.airH,
  airTime:Number(player.airTime.toFixed(2)),
  airRoll:Number(player.airRoll.toFixed(3)),
  airPitch:Number(player.airPitch.toFixed(3)),
  yaw:Number(player.yaw.toFixed(3)),
  yawVel:Number(player.yawVel.toFixed(3)),
  u:Number(player.u.toFixed(2)),
  w:Number(player.w.toFixed(2)),
  wreck:Number(player.wreck.toFixed(2)),
  takedowns,
  raceLaps,
  countdown:Number(countdown.toFixed(2)),
  preview:{active:preview.active,t:Number(preview.t.toFixed(2)),shot:preview.shot},
  stuntScore:vrStuntScore,
  traffic:traffic.length,
  trafficDown:trafficDownCount,
  enemiesState:enemies.map(a=>({
   s:Number(a.s.toFixed(1)),
   x:Number(a.x.toFixed(2)),
   v:Number(a.v.toFixed(1)),
   wreck:Number((a.wreck||0).toFixed(2)),
   spin:Number((a.spin||0).toFixed(2)),
   airH:Number((a.airH||0).toFixed(2))
  })),`);

patch("debug-teleport",
` teleport:(s,x=0)=>{
  if(state!=="race"&&state!=="countdown")return false;
  player.s=mod(s,track.length);
  player.prevS=player.s;
  player.x=x;
  player.prevX=x;
  player.air=false;
  player.airH=0;

  renderPlayer.s=player.s;
  renderPlayer.x=x;
  renderPlayer.yaw=player.yaw;
  renderPlayer.pitch=player.pitch;
  renderPlayer.airH=0;

  placeCar(hero,player.s,x,player.yaw,player.pitch);

  snapCamera=true;
  return true;
 },`,
` teleport:(s,x=0,yaw=0)=>{
  if(state!=="race"&&state!=="countdown")return false;
  player.s=mod(s,track.length);
  player.prevS=player.s;
  player.x=x;
  player.prevX=x;
  player.yaw=yaw;
  player.prevYaw=yaw;
  player.yawVel=0;
  player.wreck=0;
  player.takenDown=0;
  player.air=false;
  player.airH=0;
  player.vy=0;
  player.airPitch=0;
  player.airRoll=0;
  player.airSpin=0;
  player.airTime=0;
  const cy=cos(yaw),sy=sin(yaw);
  const sp=Math.abs(player.v);
  player.u=sp*cy;
  player.w=sp*sy;

  renderPlayer.s=player.s;
  renderPlayer.x=x;
  renderPlayer.yaw=yaw;
  renderPlayer.pitch=grade(player.s);
  renderPlayer.airH=0;
  renderPlayer.airRoll=0;
  renderPlayer.airSpin=0;

  placeCar(hero,player.s,x,yaw,renderPlayer.pitch);

  snapCamera=true;
  return true;
 },`);

patch("debug-load-direct",
`  buildTrack();
  createHero();
  startRace();
  return VRDebug.status().state;`,
`  buildTrack();
  createHero();
  beginRaceNow();
  return VRDebug.status().state;`);

patch("debug-draw-states",
` draw:()=>{
  updateModels(1);
  updateCamera(1/60);
  sky.position.copy(camera.position);
  renderer.render(scene,camera);
  return true;
 },`,
` draw:()=>{
  if(state==="preview")updatePreview(0);
  else updateModels(1);
  updateCamera(1/60);
  sky.position.copy(camera.position);
  renderer.render(scene,camera);
  return true;
 },
 snap:()=>{snapCamera=true;return true;},
 previewAt:(t)=>{
  if(state!=="preview")return false;
  preview.t=clamp(t,0,Math.max(0,preview.dur-.02));
  updatePreview(0);
  return true;
 },
 countdownAt:(c)=>{
  if(state!=="countdown")return false;
  countdown=clamp(c,0.01,3);
  lastCount=-1;
  countdownShot=-1;
  updateCountdown(0);
  updateCountdownCamera(0);
  return true;
 },`);

patch("debug-speed-sync",
` speed:v=>{player.v=v;return true;},`,
` speed:v=>{
  player.v=v;
  const cy=cos(player.yaw),sy=sin(player.yaw);
  player.u=v*cy;
  player.w=v*sy;
  return true;
 },`);

patch("debug-pose-enemy-helpers",
` start:()=>{
  if(state==="countdown"||state==="race"){`,
` pose:()=>{
  const q=hero.quaternion;
  const up=V(0,1,0).applyQuaternion(q);
  const fwd=V(0,0,-1).applyQuaternion(q);
  const right=V(1,0,0).applyQuaternion(q);
  const f=vrSurfaceFrame(renderPlayer.s,renderPlayer.pitch);
  return{
   up:{x:+up.x.toFixed(3),y:+up.y.toFixed(3),z:+up.z.toFixed(3)},
   fwd:{x:+fwd.x.toFixed(3),y:+fwd.y.toFixed(3),z:+fwd.z.toFixed(3)},
   right:{x:+right.x.toFixed(3),y:+right.y.toFixed(3),z:+right.z.toFixed(3)},
   frameU:{x:+f.U.x.toFixed(3),y:+f.U.y.toFixed(3),z:+f.U.z.toFixed(3)},
   frameF:{x:+f.F.x.toFixed(3),y:+f.F.y.toFixed(3),z:+f.F.z.toFixed(3)},
   y:+hero.position.y.toFixed(3),
   roadY:+point(renderPlayer.s,renderPlayer.x,0).y.toFixed(3),
   airH:+player.airH.toFixed(3),
   yaw:+player.yaw.toFixed(3),
   pitch:+player.pitch.toFixed(3),
   airPitch:+player.airPitch.toFixed(3)
  };
 },
 enemyAt:(i,s,x,v=60)=>{
  const e=enemies[i|0];
  if(!e)return false;
  e.s=mod(s,track.length);
  e.prevS=e.s;
  e.x=x;
  e.prevX=x;
  e.v=v;
  e.vx=0;
  e.wreck=0;
  e.spin=0;
  e.spinVel=0;
  e.takedownCd=0;
  e.aggroCd=0;
  e.aggroT=.7;
  e.aggroDir=0;
  return true;
 },
 start:()=>{
  if(state==="countdown"||state==="race"){`);

patch("debug-start-skip-cine",
` start:()=>{
  if(state==="countdown"||state==="race"){
   state="race";
   countdown=0;
   previous=performance.now();
   accumulator=0;
   return true;
  }
  return false;
 },`,
` start:()=>{
  if(state==="preview"){
   finishTrackPreview(true);
   state="race";
   countdown=0;
   previous=performance.now();
   accumulator=0;
   return true;
  }
  if(state==="countdown"||state==="race"){
   state="race";
   countdown=0;
   document.body.classList.remove("vrCounting");
   show("cineBars",false);
   show("countWrap",false);
   show("touch");
   vrSetStartLights(5,true);
   previous=performance.now();
   accumulator=0;
   return true;
  }
  return false;
 },
 skipPreview:()=>{
  if(state==="preview"){finishTrackPreview(true);return true;}
  return false;
 },
 tour:()=>{
  if(state==="garage")return startTrackPreview(true);
  return false;
 },`);

/* Write */
if (dry) {
  console.log(`DRY OK — ${applied.length} patches matched`);
} else {
  fs.writeFileSync(output, source, "utf8");
  console.log(`PATCHED ${output} — ${applied.length} patches applied`);
}
