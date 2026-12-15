#!/usr/bin/env node
/* VOLT RUSH 7.0 — planted, realistic road-holding physics + calmer steering.
   Applies verified patches against the 6.0 index.html.
   Usage: node tools/apply-volt-rush-7.js [input.html] [output.html] [--dry]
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
/* 0. DEBUG FREEZE (deterministic headless verification)              */
/* ================================================================== */

patch("debug-freeze-var",
`let vrNoAutoRender=false;
let vrAutoPilot=false;`,
`let vrNoAutoRender=false;
let vrAutoPilot=false;
let vrFreezeSim=false;`);

patch("debug-freeze-frame",
`function frame(now){
 requestAnimationFrame(frame);

 const realDelta=max(0,(now-previous)/1000);`,
`function frame(now){
 requestAnimationFrame(frame);

 if(vrFreezeSim){
  previous=now;
  if(!vrNoAutoRender)renderer.render(scene,camera);
  return;
 }

 const realDelta=max(0,(now-previous)/1000);`);

patch("debug-freeze-hook",
` snap:()=>{snapCamera=true;return true;},`,
` snap:()=>{snapCamera=true;return true;},
 freeze:(v)=>{
  vrFreezeSim=!!v;
  previous=performance.now();
  accumulator=0;
  return vrFreezeSim;
 },`);

patch("debug-probe",
` freeze:(v)=>{
  vrFreezeSim=!!v;
  previous=performance.now();
  accumulator=0;
  return vrFreezeSim;
 },`,
` freeze:(v)=>{
  vrFreezeSim=!!v;
  previous=performance.now();
  accumulator=0;
  return vrFreezeSim;
 },
 hud:()=>{updateHudFast();drawMap();return true;},
 curveAt:(s)=>{
  const z=vrZoneAt(s);
  return{
   curv:+curvature(s).toFixed(5),
   yaw:+vrSurfaceYaw(s).toFixed(3),
   w:+roadHalfWidth(s).toFixed(2),
   zone:z?z.kind:null,
   grade:+grade(s).toFixed(3)
  };
 },
 probe:()=>{
  const o=new T.Vector3(hero.position.x,hero.position.y+1.4,hero.position.z);
  const rc=new T.Raycaster(o,new T.Vector3(0,-1,0),0,6);
  rc.camera=camera;
  const hits=rc.intersectObject(world,true).slice(0,8).map(h=>({
   y:+h.point.y.toFixed(2),
   dist:+h.distance.toFixed(2),
   verts:h.object.geometry&&h.object.geometry.attributes.position?h.object.geometry.attributes.position.count:0
  }));
  const oc=new T.Vector3(camera.position.x,camera.position.y+2, camera.position.z);
  const rc2=new T.Raycaster(oc,new T.Vector3(0,-1,0),0,10);
  rc2.camera=camera;
  const camHits=rc2.intersectObject(world,true).slice(0,6).map(h=>({y:+h.point.y.toFixed(2),dist:+h.distance.toFixed(2),verts:h.object.geometry&&h.object.geometry.attributes.position?h.object.geometry.attributes.position.count:0}));
  const dir=new T.Vector3().subVectors(hero.position,camera.position);
  const len=dir.length(); dir.normalize();
  const rc3=new T.Raycaster(camera.position.clone(),dir,0.1,len-.3);
  rc3.camera=camera;
  const sight=rc3.intersectObject(world,true).slice(0,5).map(h=>({y:+h.point.y.toFixed(2),dist:+h.distance.toFixed(2),verts:h.object.geometry&&h.object.geometry.attributes.position?h.object.geometry.attributes.position.count:0}));
  return{heroY:+hero.position.y.toFixed(2),hits,camY:+camera.position.y.toFixed(2),camHits,sightDist:+len.toFixed(2),sight};
 },`);

/* ================================================================== */
/* 1. SURFACE YAW HELPERS — real road-frame rotation on every curve    */
/* ================================================================== */

patch("surface-yaw-helpers",
` const p=point(s,x,.012);
 car.position.set(p.x,p.y,p.z);

 if(air&&air.h>0){
  car.position.x+=f.U.x*air.h;
  car.position.y+=f.U.y*air.h;
  car.position.z+=f.U.z*air.h;
 }
}`,
` const p=point(s,x,.012);
 car.position.set(p.x,p.y,p.z);

 if(air&&air.h>0){
  car.position.x+=f.U.x*air.h;
  car.position.y+=f.U.y*air.h;
  car.position.z+=f.U.z*air.h;
 }
}

function vrWrapAngle(a){
 return mod(a+PI,TAU)-PI;
}

/* Horizontal heading of the ribbon at s. This includes normal road curves
   AND the plan rotation of the corkscrew helix, while a vertical loop keeps
   a constant horizontal heading (its rotation happens in the vertical plane). */
function vrSurfaceYaw(s){
 const z=vrZoneAt(s);
 if(z&&z.kind==="loop"){
  const F0=z.loopF||{x:sin(heading(z.s0)),z:-cos(heading(z.s0))};
  return Math.atan2(F0.x,-F0.z);
 }
 const f=vrSurfaceFrame(s);
 return Math.atan2(f.F.x,-f.F.z);
}

/* Signed heading error from the nearest road-aligned direction:
   0 when facing forward, 0 when facing exactly backwards (yaw = ±PI).
   Used by the self-aligning grip assist so curves hold their line. */
function vrYawAlignError(yaw){
 const y=vrWrapAngle(yaw);
 if(y>PI/2)return y-PI;
 if(y<-PI/2)return y+PI;
 return y;
}`);

/* ================================================================== */
/* 2. PHYSICS — progressive steering, road-holding grip, loop gravity  */
/* ================================================================== */

patchRange("physics-v7",
`function physics(dt){`,
`/* ======================= CAMERA SYSTEM ======================= */`,
`function physics(dt){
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

 const boostInput=keys.Space||pad.boost;
 const driftInput=keys.ShiftLeft||keys.ShiftRight||pad.drift;

 const wet=(track.rain?.82:1)*(track.grip||1);

 player.cooldown=max(0,player.cooldown-dt);
 player.takenDown=max(0,player.takenDown-dt);
 player.wreck=max(0,player.wreck-dt);
 player.recover=max(0,(player.recover||0)-dt);

 // Smoothed steering: keyboard taps ramp in and out instead of snapping.
 player.steering=smooth(player.steering,dir,driftInput?6.5:4.5,dt);

 if(vrAutoPilot){
  const open=vrOpenLaneX(player.s,player.x,86);
  const targetX=open?open.x:0;
  const kUp=max(abs(curvature(player.s+18)),abs(curvature(player.s+48)));
  gas=1;braking=0;
  if(player.v>40&&kUp>.011){gas=0;braking=1;}
  const desiredYaw=clamp((targetX-player.x)*.03,-.32,.32);
  const ye=vrYawAlignError(player.yaw);
  dir=clamp((desiredYaw-ye)*3.0-player.w*.03,-1,1);
  if(player.air)dir=0;
 }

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

 const stuntPre=vrStuntFrame(player.s);
 const inLoopPre=!!(stuntPre&&stuntPre.z.kind==="loop");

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

 // Loop physics: gravity acts along the ribbon tangent, so the car slows on
 // the climb and picks speed up on the descent. A small momentum floor keeps
 // a rolling car from stalling at the inverted top.
 if(grounded&&inLoopPre){
  accel+=-16*stuntPre.F.y*cos(player.yaw);
  if(!player.brake&&vf>=0&&vf<24)accel+=(24-vf)*1.9;
 }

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
  (player.drift?2.7:8.8)*wet*spec.grip*(grounded?1:.14)*(wrecked?.08:1);
 let vlat=-player.u*sy+player.w*cy;
 vlat*=Math.exp(-gripRate*dt);
 player.u=vf*cy-vlat*sy;
 player.w=vf*sy+vlat*cy;

 const speedAbs=Math.abs(vf);

 // ---- how much the ribbon frame rotates over this step ----
 const laneScale=clamp(1-player.x*curvature(player.s),.72,1.32);
 const dsTent=player.u*dt/laneScale;
 const dRoad=vrWrapAngle(
  vrSurfaceYaw(player.s+dsTent)-vrSurfaceYaw(player.s)
 );
 const dRoadRate=dRoad/max(dt,1e-4);

 // ---- steering: progressive, speed-sensitive, world-relative ----
 // Steering turns the car in world space; road rotation is subtracted below.
 // Near forward/backward alignment a self-aligning grip assist cancels most
 // of the curve rotation and damps small inputs, so the car stays planted
 // through bends. A sustained hold breaks through the assist and lets the
 // player rotate freely, U-turn, or drive backwards.
 const yawErr=(player.recover>0&&!wrecked)?
  vrWrapAngle(player.yaw):vrYawAlignError(player.yaw);
 const align=clamp(1-abs(yawErr)/.78,0,1);
 let steerRate=0;
 let worldYawRate=0;

 if(grounded){
  const turnScale=player.drift?1.28:1;
  const authority=wrecked?.25:1;
  let maxYaw=lerp(1.5,.58,clamp(speedAbs/55,0,1));
  if(speedAbs>65)maxYaw*=clamp(1-(speedAbs-65)/180,.72,1);
  if(inLoopPre)maxYaw*=.72;

  const sIn=Math.sign(player.steering)*Math.pow(abs(player.steering),1.35);
  steerRate=sIn*maxYaw*turnScale*(.72+.28*spec.grip)*authority;
  if(vf<-.4)steerRate=-steerRate;

  const assist=wrecked?0:align*align;
  const caster=-yawErr*4.4*assist*(1-.35*abs(player.steering));
  worldYawRate=steerRate+caster+assist*(dRoadRate-steerRate*.55);
 }else{
  // In the air the car holds its heading and gently straightens along the
  // road — no runaway flat spins or flips, and a slightly angled take-off
  // does not drift across the whole road. Steering only nudges the line.
  steerRate=0;
  if(abs(dir)>.12&&!wrecked)player.w+=dir*2.6*dt;
  if(wrecked){
   worldYawRate=0;
  }else{
   const aErr=player.recover>0?
    vrWrapAngle(player.yaw):vrYawAlignError(player.yaw);
   const airAlign=clamp(1-abs(aErr)/.78,0,1);
   worldYawRate=dRoadRate*airAlign-aErr*4.5;
  }
 }

 // After a rival takedown, actively steer the car back to face forward so a
 // spin-out never leaves the player driving the wrong way down the circuit.
 if(grounded&&!wrecked&&player.recover>0){
  worldYawRate+=-vrWrapAngle(player.yaw)*1.5*clamp(player.recover/.8,0,1);
 }

 const yawBefore=player.yaw;
 player.yawVel*=Math.exp(-(wrecked?1.35:2.6)*dt);
 player.yaw+=(worldYawRate+player.yawVel-dRoadRate)*dt;
 if(abs(player.yaw)>TAU*4)player.yaw=mod(player.yaw+PI,TAU)-PI;
 const dYaw=player.yaw-yawBefore;
 cy=cos(player.yaw);sy=sin(player.yaw);
 if(wrecked)player.w*=Math.exp(-1.6*dt);

 // On rotated stunt ribbons, gently hold the racing line once aligned.
 const rolledNow=!!(
  stuntPre&&(
   stuntPre.z.kind==="bank"||
   stuntPre.z.kind==="corkscrew"||
   stuntPre.z.kind==="loop"
  )
 );

 if(grounded&&rolledNow&&!wrecked){
  const hold=clamp(1-abs(yawErr)/.6,0,1);
  player.w+=(-player.x*.9-player.w*1.4)*hold*dt;
 }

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

 // Barrier contact. Normal roads bounce and cost speed; stunt ribbons use a
 // forgiving guide rail so the car stays glued to the loop / helix / wall.
 if(grounded&&abs(player.x)>wRoad-.16){
  const sign=Math.sign(player.x)||1;
  player.x=sign*(wRoad-.18);

  if(rolledZone){
   player.w=-sign*min(abs(player.w)*.2,1.0);
   if(player.yawVel*sign<0)player.yawVel*=.4;
   if(speedAbs>8){
    const sp=Math.hypot(player.u,player.w)||1;
    const k=max(0,1-(dt*2.4)/sp);
    player.u*=k;player.w*=k;
   }
  }else{
   // Only a real impact (moving INTO the barrier) bounces and kicks the car.
   // Resting against a wall at low speed must never spin the car around.
   const intoWall=player.w*sign>1.0;
   if(intoWall){
    const hitBarrier=speedAbs>10||abs(player.w)>3.2;
    player.w=-sign*max(1.6,abs(player.w)*.42);
    if(hitBarrier&&player.cooldown<=0){
     crash(rolledZone?.93:.78);
     player.w=-sign*2.8;
     player.yawVel+=sign*1.0;
     announce("BARRIER CONTACT",.64,"#ff6b8e");
    }
   }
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
 player.s+=dsTent;
 player.x+=player.w*dt;
 player.wheel+=vf*dt/.36;

 // Tyre grip turns the velocity vector with the car's heading. When the grip
 // assist keeps the car aligned with the road, dYaw is zero and the velocity
 // rotates with the ribbon automatically — no outward slide on bends.
 if(dYaw){
  const follow=grounded?(wrecked?0:(player.recover>0?.3:(player.drift?.55:.94))):.2;
  const a=dYaw*follow;
  const ca=cos(a),sa=sin(a);
  const u0=player.u,w0=player.w;
  player.u=u0*ca-w0*sa;
  player.w=u0*sa+w0*ca;
 }

 cy=cos(player.yaw);sy=sin(player.yaw);
 vf=player.u*cy+player.w*sy;
 player.v=vf;
 player.vx=player.w;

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
  // aerodynamic stability: bleed sideways drift so the car lands on line
  if(!wrecked)player.w*=Math.exp(-1.1*dt);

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
/* 3. LOOP CAMERA — side-orbit so the loop never blocks the view       */
/* ================================================================== */

patch("camera-loop-side",
` if(inLoop){
  const u=clamp((rs-stunt.z.s0)/stunt.z.len,0,1);
  const rise=vrSmoothstep(clamp((u-.5)/.24,0,1));
  const fade=1-vrSmoothstep(clamp((u-.84)/.16,0,1));
  const lift=rise*fade;

  distance=lerp(7.35,6.5,lift);
  height=lerp(2.93,3.25,lift);
 }`,
` const loopU=inLoop?clamp((rs-stunt.z.s0)/stunt.z.len,0,1):0;
 // 0 at loop entry/exit, 1 through the inversion. Blends the chase camera
 // out to a side-orbit so the ribbon never blocks the car on the descent.
 const loopW=inLoop?
  vrSmoothstep(clamp((loopU-.04)/.16,0,1))*
  (1-vrSmoothstep(clamp((loopU-.90)/.10,0,1))):0;`);

patch("camera-loop-override",
` if(inLoop&&stunt){
  const back=cameraMode===2?0:7.0;
  const lift=cameraMode===2?1.37:2.8;
  desiredCamera.copy(point(rs-back,rx,lift));
  desiredCamera.addScaledVector(right,-rvx*.026);
 }`,
` if(inLoop&&stunt&&loopW>0){
  const a0=heading(stunt.z.s0);
  const R0=V(cos(a0),0,sin(a0));
  const F0=V(sin(a0),0,-cos(a0));
  const side=(trackIndex%2?1:-1);
  const U0=V(stunt.U.x,stunt.U.y,stunt.U.z);

  // Sit at the open centre of the loop and watch the car sweep around it.
  // The loop interior is open air (never inside a building) and every sight
  // line from the centre to the ribbon is clear, so the loop can never block
  // its own car on the climb, inversion or descent.
  const p0=point(stunt.z.s0,0,0);
  const p1=point(stunt.z.s1,0,0);
  const Dloop=Math.hypot(p1.x-p0.x,p1.z-p0.z)||stunt.z.len;
  const WY=V(0,1,0);
  const centre=p0.clone()
   .addScaledVector(F0,Dloop*.42)
   .addScaledVector(WY,stunt.z.loopH*.44);
  const centreCam=centre.clone()
   .addScaledVector(R0,side*lerp(2.0,3.6,loopW))
   .addScaledVector(F0,lerp(-5.2,-4.0,loopW));

  // Near the bottom of the descent, cut to a front camera on the exit
  // straight looking back up at the car coming down the loop.
  const frontW=vrSmoothstep(clamp((loopU-.70)/.10,0,1));
  const frontCam=p1.clone()
   .addScaledVector(F0,lerp(14,11,clamp((loopU-.70)/.25,0,1)))
   .addScaledVector(R0,side*2.6)
   .addScaledVector(WY,2.8);
  const sideCam=centreCam.lerp(frontCam,frontW);

  desiredCamera.lerp(sideCam,loopW);
 }`);

patch("camera-loop-target",
` if(inLoop||inRoll){
  if(inLoop&&stunt){
   desiredTarget.copy(base)
    .addScaledVector(forward,.45)
    .addScaledVector(V(stunt.U.x,stunt.U.y,stunt.U.z),.85);
  }else{`,
` if(inLoop||inRoll){
  if(inLoop&&stunt){
   const carCenter=base.clone()
    .addScaledVector(V(stunt.U.x,stunt.U.y,stunt.U.z),.72)
    .addScaledVector(forward,.5);
   desiredTarget.copy(carCenter);
   if(loopW<1){
    desiredTarget.lerp(
     point(rs+3.2,rx,cameraMode===2?1.22:1.05),
     1-loopW
    );
   }
  }else{`);

patch("camera-loop-fov",
` const targetFOV=
  (cameraMode===0?55:
  cameraMode===1?63:70)+
  speed*5.4+boostEffect*10;`,
` const targetFOV=
  (cameraMode===0?55:
  cameraMode===1?63:70)+
  speed*5.4+boostEffect*10+loopW*11;`);

/* ================================================================== */
/* 4. VERSION / HELP TEXT                                              */
/* ================================================================== */

patch("v7-title",
  `<title>VOLT RUSH — WORLD TOUR 6.0</title>`,
  `<title>VOLT RUSH — WORLD TOUR 7.0</title>`);

patch("v7-subtitle",
  ` subtitle.textContent="WORLD TOUR / 6.0";`,
  ` subtitle.textContent="WORLD TOUR / 7.0";`);

patch("v7-export-name",
  `  a.download="Volt-Rush-World-Tour-6.0.html";`,
  `  a.download="Volt-Rush-World-Tour-7.0.html";`);

patch("v7-help",
`   WASD / ARROWS — DRIVE · SPACE — NITRO<br>
   SHIFT — DRIFT / AIR BARREL ROLL · C — CAMERA · P — PAUSE<br>
   S — BRAKE / REVERSE · STEER TO ROTATE 180° AND DRIVE BACK<br>
   RAM RIVALS TO PUSH &amp; WRECK THEM — THEY WILL HIT BACK<br>
   DRAG THE CAR TO ROTATE THE GARAGE VIEW`,
`   WASD / ARROWS — DRIVE · SPACE — NITRO<br>
   SHIFT — DRIFT / AIR BARREL ROLL · C — CAMERA · P — PAUSE<br>
   GRIP ASSIST HOLDS THE LINE THROUGH BENDS — HOLD STEER TO U-TURN<br>
   S — BRAKE / REVERSE · RAM RIVALS TO PUSH &amp; WRECK THEM<br>
   DRAG THE CAR TO ROTATE THE GARAGE VIEW`);

/* ================================================================== */
/* 5. COLLISION RECOVERY STATE                                         */
/* ================================================================== */

patch("player-recover-field",
` wreck:0,takenDown:0,
 prevS:0,prevX:0,prevYaw:0,prevWheel:0,prevVx:0,`,
` wreck:0,takenDown:0,recover:0,
 prevS:0,prevX:0,prevYaw:0,prevWheel:0,prevVx:0,`);

patch("reset-player-recover",
`  s:0,x:0,v:0,vx:0,u:0,w:0,yaw:0,yawVel:0,wreck:0,takenDown:0,`,
`  s:0,x:0,v:0,vx:0,u:0,w:0,yaw:0,yawVel:0,wreck:0,takenDown:0,recover:0,`);

patch("teleport-recover",
`  player.wreck=0;
  player.takenDown=0;`,
`  player.wreck=0;
  player.takenDown=0;
  player.recover=0;`);

patch("collision-recover-flag",
`   player.takenDown=hard?1.0:.45;
   player.w+=hit.nx*(hard?4.6:2.2);`,
`   player.takenDown=hard?1.0:.45;
   player.recover=hard?2.3:1.0;
   player.w+=hit.nx*(hard?4.6:2.2);`);

patch("collision-impulse-cap",
`   const J=(1+.26)*vn*.5;
   const pk=playerAggro?.3:enemyAggro?1.08:.55;
   const ek=playerAggro?1.28:enemyAggro?.28:.55;
   player.w-=hit.nx*J*pk;
   player.u-=hit.ny*J*pk;
   e.vx=(e.vx||0)+hit.nx*J*ek;
   e.v=max(0,e.v+hit.ny*J*ek);
  }

  const impact=vn;`,
`   // Impulses are capped so multi-car pile-ups can never explode velocities.
   const J=(1+.26)*min(vn,42)*.5;
   const pk=playerAggro?.3:enemyAggro?1.08:.55;
   const ek=playerAggro?1.28:enemyAggro?.28:.55;
   player.w-=hit.nx*J*pk;
   player.u-=hit.ny*J*pk;
   e.vx=clamp((e.vx||0)+hit.nx*J*ek,-28,28);
   e.v=clamp(e.v+hit.ny*J*ek,0,115);
  }

  const impact=min(vn,60);`);

patch("collision-speed-cap",
` const cy=cos(player.yaw),sy=sin(player.yaw);
 player.v=player.u*cy+player.w*sy;
 player.vx=player.w;
}

/* ======================= DRIVING PHYSICS ======================= */`,
` player.w=clamp(player.w,-38,38);
 player.u=clamp(player.u,-45,spec.speed+40);

 const cy=cos(player.yaw),sy=sin(player.yaw);
 player.v=player.u*cy+player.w*sy;
 player.vx=player.w;
}

/* ======================= DRIVING PHYSICS ======================= */`);

patch("collision-hit-cooldown-sep",
`  // positional separation: both cars get pushed apart
  player.x=clamp(player.x-hit.nx*hit.depth*.52,-(wLim-.18),wLim-.18);
  player.s-=hit.ny*hit.depth*.52;
  e.x=clamp(e.x+hit.nx*hit.depth*.52,-(wLim-1.12),wLim-1.12);
  e.s=es+hit.ny*hit.depth*.52;`,
`  // One real impulse per contact window; overlapping cars are gently eased
  // apart in between so a long side-by-side scrape cannot pump velocity.
  const canHit=elapsed-(e.hitAt||-9)>.45&&player.wreck<=0&&(e.wreck||0)<=0;
  player.x=clamp(player.x-hit.nx*hit.depth*.4,-(wLim-.18),wLim-.18);
  player.s-=hit.ny*hit.depth*.4;
  e.x=clamp(e.x+hit.nx*hit.depth*.4,-(wLim-1.12),wLim-1.12);
  e.s=es+hit.ny*hit.depth*.4;`);

patch("collision-hit-cooldown-impulse",
`   // Impulses are capped so multi-car pile-ups can never explode velocities.
   const J=(1+.26)*min(vn,42)*.5;`,
`   // Impulses are capped so multi-car pile-ups can never explode velocities.
   if(canHit)e.hitAt=elapsed;
   const J=canHit?(1+.26)*min(vn,42)*.5:0;`);

patch("collision-hit-cooldown-sparks",
`  const impact=min(vn,60);
  if(impact>3.2){`,
`  const impact=min(vn,60);
  if(impact>3.2&&canHit){`);

patch("collision-hit-cooldown-takedown",
`  if(playerAggro&&impact>6.5&&(e.takedownCd||0)<=0){`,
`  if(playerAggro&&impact>6.5&&(e.takedownCd||0)<=0&&canHit){`);

patch("collision-hit-cooldown-retaliate",
`  if(enemyAggro&&impact>7.5&&player.takenDown<=0&&!player.air){`,
`  if(enemyAggro&&impact>7.5&&player.takenDown<=0&&!player.air&&canHit){`);

patch("wreck-duration",
`   if(hard){
    player.wreck=max(player.wreck,.8);
    announce("TAKEN DOWN!",.86,"#ff5b7a");`,
`   if(hard){
    player.wreck=max(player.wreck,.55);
    announce("TAKEN DOWN!",.86,"#ff5b7a");`);

patch("collision-hit-cooldown-ai",
`   if(hard){
    player.wreck=max(player.wreck,.55);
    announce("TAKEN DOWN!",.86,"#ff5b7a");`,
`   if(hard){
    e.aggroT=0;
    e.aggroCd=1.8;
    player.wreck=max(player.wreck,.55);
    announce("TAKEN DOWN!",.86,"#ff5b7a");`);

patch("retaliation-clamp",
`   player.takenDown=hard?1.0:.45;
   player.recover=hard?2.3:1.0;
   player.w+=hit.nx*(hard?4.6:2.2);
   player.u*=hard?.74:.88;
   player.w*=hard?.8:.9;
   player.yawVel-=sideSign*(hard?4.4:2.0);`,
`   player.takenDown=hard?1.2:.45;
   player.recover=hard?2.3:1.0;
   player.w+=hit.nx*(hard?4.2:2.0);
   player.u*=hard?.74:.88;
   player.w=clamp(player.w*(hard?.7:.85),-10,10);
   player.yawVel=clamp(player.yawVel-sideSign*(hard?3.0:1.3),-3.2,3.2);`);

patch("ai-aggro-calm",
`   if(a.aggroCd<=0&&difficulty>0&&abs(pGap)<12){
    a.aggroCd=1.5+Math.random()*2.2;
    a.aggroT=.55;
    a.aggroDir=Math.sign(player.x-a.x)||(Math.random()<.5?1:-1);
   }`,
`   if(a.aggroCd<=0&&difficulty>0&&abs(pGap)<9&&player.takenDown<=0&&(player.recover||0)<=0){
    a.aggroCd=3.8+Math.random()*4.2;
    a.aggroT=.42;
    a.aggroDir=Math.sign(player.x-a.x)||(Math.random()<.5?1:-1);
   }`);

/* Write */
if (dry) {
  console.log(`DRY OK — ${applied.length} patches matched`);
} else {
  fs.writeFileSync(output, source, "utf8");
  console.log(`PATCHED ${output} — ${applied.length} patches applied`);
}
