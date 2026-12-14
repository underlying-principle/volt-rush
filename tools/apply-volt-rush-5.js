#!/usr/bin/env node
/* VOLT RUSH 5.0 — patch application against VOLT RUSH 4.0 (commit 9dcd484).
   Every anchor is asserted to occur exactly once before any change is written.
   Usage: node tools/apply-volt-rush-5.js [--dry] [path/to/index.html]
*/
const fs = require("fs");
const path = require("path");

const argTarget = process.argv.slice(2).find(a => !a.startsWith("-"));
const target = argTarget ? path.resolve(argTarget) : path.join(__dirname, "..", "index.html");
const dry = process.argv.includes("--dry");

let source = fs.readFileSync(target, "utf8");
const patches = [];
const CRLF = source.includes("\r\n");
const nl = s => (CRLF ? s.replace(/\r?\n/g, "\r\n") : s.replace(/\r\n/g, "\n"));

function patch(name, find, replace) {
  find = nl(find);
  replace = nl(replace);
  const count = source.split(find).length - 1;
  if (count !== 1) {
    console.error(`ANCHOR FAILURE [${name}]: expected 1 occurrence, found ${count}`);
    process.exit(1);
  }
  source = source.replace(find, () => replace);
  patches.push(name);
}

function snippet(name) {
  return fs.readFileSync(path.join(__dirname, "snippets", name), "utf8");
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
  patches.push(name);
}

/* ------------------------------------------------------------------ */
/* 1. ROTATED STUNT LANES — true clothoid loop, elevated 360° helix     */
/* ------------------------------------------------------------------ */

/* 1.1 — loop planning: a compact clothoid inversion with zero-curvature
   entry, a rounded top and a narrowed ribbon so the car holds its line. */
patch(
  "loop-plan-a",
  ` // 1) Apex loop — a full inversion stretched over the longest clean straight.
 let seg=takeStraight(150,72)||takeStraight(92,72);
 if(seg){
  const len=clamp(seg.length-34,92,150);
  const mid=(seg.s0+seg.s1)/2;
  pushZone("loop",mid-len/2,mid+len/2,{R:Math.min(11,len*.122),dir:trackIndex%2?-1:1});
 }else{
  const wins=vrLowCurvWindows(132,180,L-175);
  const w=wins.find(item=>!vrZoneOverlap(item.s0,item.s1,82));
  if(w)pushZone("loop",w.s0,w.s1,{R:Math.min(11,(w.s1-w.s0)*.122),dir:trackIndex%2?-1:1});
 }`,
  ` // 1) Apex loop — a true clothoid inversion: zero-curvature entry, tight
 // rounded top, compact footprint, and a narrowed ribbon so the car can hold
 // the racing line all the way round.
 let seg=takeStraight(114,72)||takeStraight(78,72);
 if(seg){
  const len=clamp(seg.length-48,54,66);
  const mid=(seg.s0+seg.s1)/2;
  pushZone("loop",mid-len/2,mid+len/2,{
   dir:trackIndex%2?-1:1,
   loopA:-1.0,
   narrow:.46,
   narrowSpan:16
  });
 }else{
  const wins=vrLowCurvWindows(60,190,L-165);
  const w=wins.find(item=>!vrZoneOverlap(item.s0,item.s1,82));
  if(w)pushZone("loop",w.s0,w.s1,{
   dir:trackIndex%2?-1:1,
   loopA:-1.0,
   narrow:.46,
   narrowSpan:16
  });
 }`
);

/* 1.2 — corkscrew planning: a 360° elevated helix instead of a rolled ribbon.
   The road turns a full circle in plan, sweeps out to one side and climbs a
   smooth 12 m arch before rejoining the same straight. */
patch(
  "corkscrew-plan-a",
  `  const len=clamp(seg.length-26,104,150);
  const mid=(seg.s0+seg.s1)/2;
  pushZone("corkscrew",mid-len/2,mid+len/2,{
   dir:trackIndex%2?1:-1,
   narrow:.5
  });`,
  `  const len=clamp(seg.length-26,108,146);
  const mid=(seg.s0+seg.s1)/2;
  pushZone("corkscrew",mid-len/2,mid+len/2,{
   dir:trackIndex%2?1:-1,
   helixA:-1.0,
   lift:12,
   maxBank:24,
   narrow:.82,
   narrowSpan:24
  });`
);

patch(
  "corkscrew-plan-b",
  `  const wins=vrLowCurvWindows(132,200,L-160);
  const w=wins.find(item=>!vrZoneOverlap(item.s0,item.s1,82));
  if(w)pushZone("corkscrew",w.s0,w.s1,{
   dir:trackIndex%2?1:-1,
   narrow:.5
  });`,
  `  const wins=vrLowCurvWindows(128,200,L-160);
  const w=wins.find(item=>!vrZoneOverlap(item.s0,item.s1,82));
  if(w)pushZone("corkscrew",w.s0,w.s1,{
   dir:trackIndex%2?1:-1,
   helixA:-1.0,
   lift:12,
   maxBank:24,
   narrow:.82,
   narrowSpan:24
  });`
);

/* 1.3 — narrowing uses a per-zone span so the loop ribbon is slim before the
   inversion tightens. */
patch(
  "zone-narrow-span",
  ` const d=min(q-z.s0,z.s1-q);
 return lerp(1,z.narrow,vrSmoothstep(clamp(d/30,0,1)));`,
  ` const d=min(q-z.s0,z.s1-q);
 const span=z.narrowSpan||30;
 return lerp(1,z.narrow,vrSmoothstep(clamp(d/span,0,1)));`
);

/* 1.4 — geometry + frames. Replaces both functions wholesale so the loop and
   helix share one consistent set of parametric tables. */
patchRange(
  "stunt-geometry-and-frames",
  `/* Lay the actual 3D geometry over the existing 1 m samples. */
function vrApplyStuntGeometry(df){`,
  `function vrPlanStuntGear(){`,
  `/* Lay the actual 3D geometry over the existing 1 m samples. */
function vrApplyStuntGeometry(df){
 for(const z of vrZones){
  const i0=clamp(Math.round(z.s0/df),0,fineCount-1);
  const i1=clamp(Math.round(z.s1/df),i0+2,fineCount);

  if(z.kind==="loop"){
   /* Clothoid loop integrated in the vertical plane of the straight. The
      old code added a tiny R=11 m circle to a 130 m base straight, which
      smeared the loop into a giant wedge. This curve starts and ends on the
      base centreline and is normalized to the span so the ribbon closes. */
   const P0=fineSamples[i0%fineCount];
   const P1=fineSamples[i1%fineCount];
   const x0=P0.x,y0=P0.y,z0=P0.z;
   const dx=P1.x-x0,dz=P1.z-z0;
   const D=Math.hypot(dx,dz)||z.len;
   const a=heading(z.s0);
   const F0x=sin(a),F0z=-cos(a);
   const A=z.loopA!==undefined?z.loopA:-1.0;
   const N=96;
   const X=[0],Y=[0];
   let sx=0,sy=0,ymax=0;
   for(let k=1;k<=N;k++){
    const u=k/N;
    const th=TAU*u+A*sin(TAU*u);
    sx+=cos(th)/N;
    sy+=sin(th)/N;
    X.push(sx);Y.push(sy);
    ymax=max(ymax,sy);
   }
   const Dn=X[N]||1;
   z.loopF={x:F0x,z:F0z};
   z.loopD=D;
   z.loopH=D*ymax/Dn;

   const baseY=[];
   for(let i=i0;i<=i1;i++)baseY.push(fineSamples[i%fineCount].y);

   for(let i=i0;i<=i1;i++){
    const u=(i-i0)/(i1-i0);
    const f=u*N;
    const k=Math.min(N-1,Math.floor(f));
    const t=f-k;
    const xn=lerp(X[k],X[k+1],t)/Dn;
    const yn=lerp(Y[k],Y[k+1],t)/ymax;
    const p=fineSamples[i%fineCount];
    p.x=x0+F0x*D*xn;
    p.z=z0+F0z*D*xn;
    p.y=baseY[i-i0]+z.loopH*yn;
   }
  }else if(z.kind==="ramp"){
   for(let i=i0;i<=i1;i++){
    const u=(i-i0)/(i1-i0);
    fineSamples[i%fineCount].y+=z.height*u*u;
   }
  }else if(z.kind==="bank"){
   for(let i=i0;i<=i1;i++){
    const u=(i-i0)/(i1-i0);
    const h=Math.sin(PI*u);
    fineSamples[i%fineCount].y+=z.lift*h*h;
   }
  }else if(z.kind==="corkscrew"){
   /* 360° helix in plan: tangent angle turns a full circle, the centreline
      sweeps out sideways and returns to the same straight, and the whole
      ribbon climbs a smooth 12 m arch. No ribbon is ever rolled upside down. */
   const P0=fineSamples[i0%fineCount];
   const P1=fineSamples[i1%fineCount];
   const x0=P0.x,z0=P0.z;
   const dx=P1.x-x0,dz=P1.z-z0;
   const D=Math.hypot(dx,dz)||z.len;
   const F0x=dx/D,F0z=dz/D;
   const R0x=-F0z,R0z=F0x;
   const A=z.helixA!==undefined?z.helixA:-1.0;
   const dir=z.dir||1;
   const N=96;
   const X=[0],Z=[0];
   let sx=0,sz=0;
   for(let k=1;k<=N;k++){
    const u=k/N;
    const psi=dir*(TAU*u+A*sin(TAU*u));
    sx+=cos(psi)/N;
    sz+=sin(psi)/N;
    X.push(sx);Z.push(sz);
   }
   const Dn=X[N]||1;
   z.helix={F0x,F0z,R0x,R0z,D,lift:z.lift||12,dir};

   const baseY=[];
   for(let i=i0;i<=i1;i++)baseY.push(fineSamples[i%fineCount].y);

   for(let i=i0;i<=i1;i++){
    const u=(i-i0)/(i1-i0);
    const f=u*N;
    const k=Math.min(N-1,Math.floor(f));
    const t=f-k;
    const xn=lerp(X[k],X[k+1],t)/Dn;
    const zn=lerp(Z[k],Z[k+1],t)/Dn;
    const p=fineSamples[i%fineCount];
    p.x=x0+F0x*D*xn+R0x*D*zn;
    p.z=z0+F0z*D*xn+R0z*D*zn;
    const h=Math.sin(PI*u);
    p.y=baseY[i-i0]+(z.lift||12)*h*h;
   }
  }
 }
}

/* Frame of the road surface at s. Normal circuits use yaw + bank as before;
   stunt zones add inversions / helix turns on top. */
function vrStuntFrame(s){
 const z=vrZoneAt(s);
 if(!z)return null;

 const a=heading(s);

 if(z.kind==="loop"){
  const u=clamp((s-z.s0)/z.len,0,1);
  const A=z.loopA!==undefined?z.loopA:-1.0;
  const th=TAU*u+A*sin(TAU*u);
  const p=Math.atan(grade(s));
  const cf=cos(p),sf=sin(p);
  const F0=z.loopF||{x:sin(a),z:-cos(a)};

  // Tangent of  F0·cos(th)·cos(p) + Up·(sin(th)+cos(th)·sin(p))
  let Fx=F0.x*cos(th)*cf;
  let Fy=sin(th)+cos(th)*sf;
  let Fz=F0.z*cos(th)*cf;
  const fl=Math.hypot(Fx,Fy,Fz)||1;
  Fx/=fl;Fy/=fl;Fz/=fl;

  const Rx=cos(a),Ry=0,Rz=sin(a);

  // U = R × F  (world up at entry, world down at the top)
  const Ux=Ry*Fz-Rz*Fy;
  const Uy=Rz*Fx-Rx*Fz;
  const Uz=Rx*Fy-Ry*Fx;

  return{
   F:{x:Fx,y:Fy,z:Fz},
   R:{x:Rx,y:Ry,z:Rz},
   U:{x:Ux,y:Uy,z:Uz},
   z,pitch:p,roll:0
  };
 }

 if(z.kind==="ramp"){
  const u=clamp((s-z.s0)/z.len,0,1);
  const slope=grade(s)+(u>0&&u<1?z.height*2*u/z.len:0);
  const p=Math.atan(slope);
  const cf=cos(p),sf=sin(p);
  const F={x:sin(a)*cf,y:sf,z:-cos(a)*cf};
  const R0={x:cos(a),y:0,z:sin(a)};
  const U0={x:-sin(a)*sf,y:cf,z:cos(a)*sf};
  const R={x:R0.x,y:R0.y,z:R0.z};
  const U={x:U0.x,y:U0.y,z:U0.z};
  return{F,R,U,z,pitch:p,roll:0};
 }

 if(z.kind==="bank"){
  const u=clamp((s-z.s0)/z.len,0,1);
  const liftSlope=z.lift*PI*Math.sin(TAU*u)/z.len;
  const p=Math.atan(grade(s)+liftSlope);
  const cf=cos(p),sf=sin(p);

  const F={x:sin(a)*cf,y:sf,z:-cos(a)*cf};
  const R0={x:cos(a),y:0,z:sin(a)};
  const U0={x:-sin(a)*sf,y:cf,z:cos(a)*sf};

  const r=roadBank(s)+
   (z.bankSign||1)*(z.maxBank*PI/180)*Math.sin(PI*u);
  const cr=cos(r),sr=sin(r);

  const R={
   x:R0.x*cr-U0.x*sr,
   y:R0.y*cr-U0.y*sr,
   z:R0.z*cr-U0.z*sr
  };
  const U={
   x:U0.x*cr+R0.x*sr,
   y:U0.y*cr+R0.y*sr,
   z:U0.z*cr+R0.z*sr
  };

  return{F,R,U,z,pitch:p,roll:r};
 }

 if(z.kind==="corkscrew"){
  const u=clamp((s-z.s0)/z.len,0,1);
  const A=z.helixA!==undefined?z.helixA:-1.0;
  const dir=z.dir||1;
  const psi=dir*(TAU*u+A*sin(TAU*u));
  const liftSlope=(z.lift||12)*PI*Math.sin(TAU*u)/z.len;
  const p=Math.atan(grade(s)+liftSlope);
  const cf=cos(p),sf=sin(p);

  const H=z.helix;
  const F0x=H?H.F0x:sin(a),F0z=H?H.F0z:-cos(a);
  const R0x=H?H.R0x:cos(a),R0z=H?H.R0z:sin(a);
  const cpsi=cos(psi),spsi=sin(psi);

  // Horizontal tangent and its right vector.
  const Fhx=F0x*cpsi+R0x*spsi,Fhz=F0z*cpsi+R0z*spsi;
  const F={x:Fhx*cf,y:sf,z:Fhz*cf};
  const Rh={x:-F0x*spsi+R0x*cpsi,y:0,z:-F0z*spsi+R0z*cpsi};
  const Up={x:-Fhx*sf,y:cf,z:-Fhz*sf};

  // Bank into the turn, peaking at the middle of the helix.
  const r=dir*(z.maxBank||24)*PI/180*Math.sin(PI*u);
  const cr=cos(r),sr=sin(r);
  const R={
   x:Rh.x*cr-Up.x*sr,
   y:Rh.y*cr-Up.y*sr,
   z:Rh.z*cr-Up.z*sr
  };
  const U={
   x:Up.x*cr+Rh.x*sr,
   y:Up.y*cr+Rh.y*sr,
   z:Up.z*cr+Rh.z*sr
  };

  return{F,R,U,z,pitch:p,roll:r};
 }

 return null;
}

`
);

/* 1.5b — keep the horizon upright inside the loop: the ribbon camera follows
   the inversion, but the camera's up vector stays world-up so the car and the
   descending road read clearly instead of rolling the whole view. */
patch(
  "loop-camera-world-up",
  ` const upv=stunt?
  V(stunt.U.x,stunt.U.y,stunt.U.z):
  V(0,1,0);`,
  ` const upv=stunt&&stunt.z.kind!=="loop"?
  V(stunt.U.x,stunt.U.y,stunt.U.z):
  V(0,1,0);`
);

/* 1.5 — loop camera: stay close to the car on the descending side instead of
   drifting ahead of it, and keep the car framed through the full inversion. */
patch(
  "loop-camera-height",
  `  distance=lerp(7.35,7.0,lift);
  height=lerp(2.93,6.2,lift);`,
  `  distance=lerp(7.35,6.5,lift);
  height=lerp(2.93,3.25,lift);`
);

patch(
  "loop-camera-ahead",
  ` const lookAhead=inLoop?
  6.5:
  cameraMode===2?`,
  ` const lookAhead=inLoop?
  3.4:
  cameraMode===2?`
);

patch(
  "loop-camera-target",
  ` if(inLoop||inRoll){
  const ahead=inLoop?6.5:max(9,lookAhead*.85);

  desiredTarget.copy(base)
   .addScaledVector(forward,ahead)
   .addScaledVector(upv,cameraMode===2?1.22:.2);
 }`,
  ` if(inLoop||inRoll){
  if(inLoop&&stunt){
   // Aim at the car along the loop's own up vector so the target stays on the
   // same side of the ribbon as the car at the top of the inversion.
   desiredTarget.copy(base)
    .addScaledVector(forward,.45)
    .addScaledVector(V(stunt.U.x,stunt.U.y,stunt.U.z),.85);
  }else{
   const ahead=max(9,lookAhead*.85);

   desiredTarget.copy(base)
    .addScaledVector(forward,ahead)
    .addScaledVector(upv,cameraMode===2?1.22:.2);
  }
 }`
);

/* 1.5d — loop chase camera: ride the ribbon itself 7 m back, lifted 2.8 m off
   the deck. This keeps the camera inside the loop (never under the overhang or
   ahead of the car) through the climb, the top and the descent. */
patch(
  "loop-camera-horizontal",
  ` distance+=cameraMode===2?0:boostEffect*.88;

 desiredCamera.copy(base)
  .addScaledVector(forward,-distance)
  .addScaledVector(right,-rvx*.026)
  .addScaledVector(upv,height-rGrade*(stunt?0:distance));`,
  ` distance+=cameraMode===2?0:boostEffect*.88;

 desiredCamera.copy(base)
  .addScaledVector(forward,-distance)
  .addScaledVector(right,-rvx*.026)
  .addScaledVector(upv,height-rGrade*(stunt?0:distance));

 if(inLoop&&stunt){
  const back=cameraMode===2?0:7.0;
  const lift=cameraMode===2?1.37:2.8;
  desiredCamera.copy(point(rs-back,rx,lift));
  desiredCamera.addScaledVector(right,-rvx*.026);
 }`
);

/* 1.6 — the loop's interior practical light follows the new loop height. */
patch(
  "loop-light",
  `  const lamp=new T.PointLight(0xcfe6ff,150,85,2);
   lamp.position.copy(point(mid,0,z.R));`,
  `  const lamp=new T.PointLight(0xd8ecff,260,72,2);
   lamp.position.copy(point(mid,0,z.loopH*.55));`
);

/* 1.7 — a steel-blue outer skin under the loop ribbon so the far side of the
   loop reads as structure instead of an unlit black wall. */
patch(
  "loop-underside",
  ` strip(s=>-.09,s=>.09,.024,stuntGlow,glowIn("loop"),2);`,
  ` strip(s=>-.09,s=>.09,.024,stuntGlow,glowIn("loop"),2);

 const loopSkin=new T.MeshStandardMaterial({
  color:0x24365a,
  emissive:0x0d2f55,
  emissiveIntensity:.75,
  roughness:.46,
  metalness:.55,
  side:T.DoubleSide
 });
 strip(
  s=>-roadHalfWidth(s)-.55,
  s=>roadHalfWidth(s)+.55,
  -.10,loopSkin,glowIn("loop"),2
 );`
);

/* 1.8 — rotated-lane physics: the helix is a banked 360° turn (not an
   inverted ribbon), so gravity is projected gently and the car gets a soft
   centring assist; the loop is treated as a stunt ribbon with no lateral
   curvature force. */
patch(
  "rotated-physics-2",
  ` const bankFrame=vrStuntFrame(player.s);
 const rolledZone=
  bankFrame&&(bankFrame.z.kind==="bank"||bankFrame.z.kind==="corkscrew");
 const bank=rolledZone?bankFrame.roll:roadBank(player.s);

 // Gravity projected onto the road plane. On a rolled surface the car is pulled
 // toward the low edge; the gain is tuned per zone so a 58° wall ride balances
 // near 180 km/h instead of pinning the car to the inside barrier, and a full
 // barrel roll stays drivable.
 const gravityGain=
  bankFrame&&bankFrame.z.kind==="corkscrew"?.2:
  bankFrame&&bankFrame.z.kind==="bank"?.42:1;
 const bankAssist=sin(bank)*11.5*gravityGain;
 const outwardForce=
  bend*player.v*player.v*(player.drift?.145:.23)-bankAssist;

 const desiredVelocity=
  player.steering*steeringPower*
  (player.drift?1.24:1)-outwardForce;`,
  ` const bankFrame=vrStuntFrame(player.s);
 const stuntKind=bankFrame?bankFrame.z.kind:null;
 const rolledZone=
  stuntKind==="bank"||stuntKind==="corkscrew"||stuntKind==="loop";
 const bank=stuntKind==="bank"||stuntKind==="corkscrew"?bankFrame.roll:roadBank(player.s);

 // Gravity projected onto the road plane. The 58° wall ride and the 24° helix
 // use a softened gain so the car holds its line at speed instead of sliding
 // into the low barrier. The loop gets no lateral curvature force.
 const gravityGain=
  stuntKind==="corkscrew"?.34:
  stuntKind==="bank"?.42:1;
 const bankAssist=sin(bank)*11.5*gravityGain;
 const bendForce=
  stuntKind==="loop"?
   0:
   bend*player.v*player.v*(player.drift?.145:.23);
 const outwardForce=bendForce-bankAssist;
 const rollAssist=stuntKind==="corkscrew"?-player.x*.25:0;

 const desiredVelocity=
  player.steering*steeringPower*
  (player.drift?1.24:1)-outwardForce+rollAssist;`
);

/* 1.9 — twin piers under the elevated helix. */
patch(
  "helix-supports-fn",
  `/* ======================= STUNT PLANNING ======================= */`,
  `/* Twin piers down to the ground under each elevated 360° helix. */
function vrBuildStuntSupports(){
 const pierMat=standard(0x33415a,.86,.14);

 for(const z of vrZones){
  // Loop: steel cross-ties under the ribbon every 4 m read as coaster track.
  if(z.kind==="loop"){
   const g=new T.Group();

   for(let s=z.s0+2;s<=z.s1-2;s+=4){
    const fr=vrStuntFrame(s);
    if(!fr)continue;

    const w=roadHalfWidth(s)+.55;
    const c=point(s,0,-.34);
    const beam=addMesh(g,new T.BoxGeometry(w*2,.3,.55),pierMat);
    beam.position.set(c.x,c.y,c.z);
    beam.quaternion.setFromRotationMatrix(
     new T.Matrix4().makeBasis(
      new T.Vector3(fr.R.x,fr.R.y,fr.R.z),
      new T.Vector3(fr.U.x,fr.U.y,fr.U.z),
      new T.Vector3(-fr.F.x,-fr.F.y,-fr.F.z)
     )
    );
   }

   mergeParts(g);
   world.add(g);
   continue;
  }

  if(z.kind!=="corkscrew")continue;

  const w=roadHalfWidth((z.s0+z.s1)*.5);

  for(const u of [.28,.5,.72]){
   const s=z.s0+z.len*u;
   const a=heading(s);
   const ground=vrBasePointAt(s,0,0);

   for(const side of [-1,1]){
    const top=point(s,side*w*.58,-.7);
    const h=max(2,top.y-(ground.y-2.5));
    const pier=box(world,pierMat,top.x,top.y-h*.5,top.z,1.9,h,2.4);
    pier.rotation.y=-a;
   }

   const mid=point(s,0,-.92);
   const beam=box(world,pierMat,mid.x,mid.y,mid.z,w*1.4,.85,2.7);
   beam.rotation.y=-a;
  }
 }
}

/* ======================= STUNT PLANNING ======================= */`
);

patch(
  "helix-supports-call",
  ` makeRoad();
 vrBuildBridges();
 vrBuildSplitRoutes();`,
  ` makeRoad();
 vrBuildBridges();
 vrBuildStuntSupports();
 vrBuildSplitRoutes();`
);

patch(
  "helix-sign-label",
  `  corkscrew:["CORKSCREW","360° BARREL ROLL","#b79bff"],`,
  `  corkscrew:["CORKSCREW","360° ELEVATED HELIX","#b79bff"],`
);

/* ------------------------------------------------------------------ */
/* 2. VEHICLE ROSTER — six new archetypes (15 vehicles total)          */
/* ------------------------------------------------------------------ */

patch(
  "vehicle-count-15",
  `const VR_VEHICLE_COUNT=9;`,
  `const VR_VEHICLE_COUNT=15;`
);

patch(
  "save-owned-15",
  ` owned:[true,false,false,false,false,false,false,false,false],`,
  ` owned:Array.from({length:VR_VEHICLE_COUNT},(_,i)=>i===0),`
);

patch(
  "vehicles-append-15",
  `  kit:{
   kind:"hyper",
   halfLen:2.38,halfW:1.07,bodyTop:.70,crown:.16,ride:.15,
   noseDrop:.26,tailDrop:.06,noseTaper:.34,tailTaper:.20,
   cabinZ0:-.95,cabinZ1:.75,cabinH:1.08,cabinW:.70,cabinBase:.68,
   cabinRise:.30,cabinFall:.42,
   wheelZ:1.42,wheelR:.37,track:1.06
  }
 }
];`,
  `  kit:{
   kind:"hyper",
   halfLen:2.38,halfW:1.07,bodyTop:.70,crown:.16,ride:.15,
   noseDrop:.26,tailDrop:.06,noseTaper:.34,tailTaper:.20,
   cabinZ0:-.95,cabinZ1:.75,cabinH:1.08,cabinW:.70,cabinBase:.68,
   cabinRise:.30,cabinFall:.42,
   wheelZ:1.42,wheelR:.37,track:1.06
  }
 },
 {
  name:"KITSUNE GT",
  class:"B",
  price:2600,
  speed:86,
  acceleration:20,
  grip:1.05,
  width:.99,
  height:.94,
  length:1.04,
  spoiler:2,
  kit:{
   kind:"tuner",
   halfLen:2.26,halfW:.98,bodyTop:.78,crown:.12,ride:.17,
   noseDrop:.22,tailDrop:.05,noseTaper:.24,tailTaper:.08,
   cabinZ0:-.42,cabinZ1:.98,cabinH:1.24,cabinW:.78,cabinBase:.80,
   cabinRise:.26,cabinFall:.34,
   wheelZ:1.38,wheelR:.36,track:1.00
  }
 },
 {
  name:"MONSOON RX",
  class:"B",
  price:2900,
  speed:84,
  acceleration:21.5,
  grip:1.12,
  width:1.00,
  height:1.05,
  length:1.00,
  spoiler:2,
  kit:{
   kind:"rally",
   halfLen:2.08,halfW:.97,bodyTop:.84,crown:.11,ride:.24,
   noseDrop:.18,tailDrop:.03,noseTaper:.20,tailTaper:.06,
   cabinZ0:-.55,cabinZ1:1.35,cabinH:1.46,cabinW:.84,cabinBase:.86,
   cabinRise:.20,cabinFall:.20,
   wheelZ:1.30,wheelR:.39,track:1.00
  }
 },
 {
  name:"DUNE RAPTOR",
  class:"C",
  price:1800,
  speed:79,
  acceleration:18.2,
  grip:1.08,
  width:.98,
  height:1.06,
  length:.96,
  spoiler:2,
  kit:{
   kind:"buggy",
   halfLen:1.86,halfW:.84,bodyTop:.74,crown:.12,ride:.34,
   noseDrop:.18,tailDrop:.02,noseTaper:.30,tailTaper:.08,
   cabinZ0:-.35,cabinZ1:.55,cabinH:1.18,cabinW:.66,cabinBase:.78,
   cabinRise:.30,cabinFall:.30,
   wheelZ:1.30,wheelR:.48,track:1.10
  }
 },
 {
  name:"ORBIT GT3",
  class:"A",
  price:4400,
  speed:96,
  acceleration:23,
  grip:1.14,
  width:1.06,
  height:.90,
  length:1.08,
  spoiler:3,
  kit:{
   kind:"gt3",
   halfLen:2.42,halfW:1.05,bodyTop:.74,crown:.15,ride:.15,
   noseDrop:.28,tailDrop:.04,noseTaper:.30,tailTaper:.12,
   cabinZ0:-.55,cabinZ1:.78,cabinH:1.15,cabinW:.72,cabinBase:.72,
   cabinRise:.30,cabinFall:.40,
   wheelZ:1.46,wheelR:.38,track:1.07
  }
 },
 {
  name:"SOLSTICE SPYDER",
  class:"A",
  price:5400,
  speed:98,
  acceleration:23.5,
  grip:1.10,
  width:1.02,
  height:.86,
  length:1.03,
  spoiler:1,
  kit:{
   kind:"roadster",
   halfLen:2.22,halfW:1.00,bodyTop:.76,crown:.14,ride:.16,
   noseDrop:.22,tailDrop:.05,noseTaper:.28,tailTaper:.10,
   cabinZ0:-.38,cabinZ1:.52,cabinH:.95,cabinW:.68,cabinBase:.76,
   cabinRise:.45,cabinFall:.50,
   wheelZ:1.36,wheelR:.37,track:1.03
  }
 },
 {
  name:"AETHER X",
  class:"S+",
  price:24000,
  speed:112,
  acceleration:29,
  grip:1.24,
  width:1.08,
  height:.82,
  length:1.10,
  spoiler:3,
  kit:{
   kind:"prototype",
   halfLen:2.52,halfW:1.08,bodyTop:.68,crown:.17,ride:.12,
   noseDrop:.30,tailDrop:.04,noseTaper:.38,tailTaper:.22,
   cabinZ0:-.80,cabinZ1:.62,cabinH:1.04,cabinW:.62,cabinBase:.66,
   cabinRise:.32,cabinFall:.45,
   wheelZ:1.52,wheelR:.37,track:1.08
  }
 }
];`
);

/* Six new hardware branches inside makeKitCar. */
patch(
  "kitcar-hardware-6",
  `  // Roof scoop.
  box(body,carbon,0,kit.cabinH+.03,(kit.cabinZ0+kit.cabinZ1)*.5,kit.cabinW*.4,.07,.5);
 }

 mergeParts(body);`,
  `  // Roof scoop.
  box(body,carbon,0,kit.cabinH+.03,(kit.cabinZ0+kit.cabinZ1)*.5,kit.cabinW*.4,.07,.5);
 }else if(kit.kind==="tuner"){
  // Big rear wing on tall struts, endplates, hood vent and side canards.
  const wing=box(body,carbon,0,kit.bodyTop+.52,L-.08,kit.halfW*2.05,.055,.42);
  wing.rotation.x=-.12;

  for(const side of [-1,1]){
   box(body,carbon,side*kit.halfW*.46,kit.bodyTop+.27,L-.1,.06,.5,.12);
   box(body,paint,side*kit.halfW*1.03,kit.bodyTop+.52,L-.08,.035,.26,.46);
   const canard=box(body,carbon,side*kit.halfW*.95,kit.ride+.22,-L+.32,.2,.03,.3);
   canard.rotation.z=side*.22;
   box(body,paint,side*(kit.halfW+.03),kit.ride+.16,0,.06,.1,1.8);
  }

  panel(body,[
   [-kit.halfW*.3,kit.bodyTop+.006,-L*.62],
   [kit.halfW*.3,kit.bodyTop+.006,-L*.62],
   [kit.halfW*.24,kit.bodyTop-kit.noseDrop*.3+.006,-L*.34],
   [-kit.halfW*.24,kit.bodyTop-kit.noseDrop*.3+.006,-L*.34]
  ],black);

  for(const side of [-1,1]){
   const tip=cylinder(body,material.rim,side*kit.halfW*.34,kit.ride+.14,L+.02,.075,.075,.2,12);
   tip.rotation.x=PI/2;
  }
 }else if(kit.kind==="rally"){
  // Roof scoop, four-lamp light pod, mud flaps and a painted rear wing.
  box(body,paint,0,kit.cabinH+.05,(kit.cabinZ0+kit.cabinZ1)*.5+.2,kit.cabinW*.52,.1,.62);
  box(body,carbon,0,kit.cabinH+.11,(kit.cabinZ0+kit.cabinZ1)*.5+.42,kit.cabinW*.36,.03,.16);

  box(body,carbon,0,kit.cabinH+.08,kit.cabinZ0+.1,kit.cabinW*1.45,.06,.12);

  for(let i=0;i<4;i++){
   const lamp=addMesh(
    body,new T.SphereGeometry(.075,10,8),material.head,
    -kit.cabinW*.51+i*kit.cabinW*.34,kit.cabinH+.12,kit.cabinZ0+.04
   );
   lamp.scale.set(1,.8,.5);
  }

  const wing=box(body,paint,0,kit.cabinH+.12,kit.cabinZ1-.02,kit.cabinW*1.85,.06,.38);
  wing.rotation.x=-.16;

  for(const side of [-1,1]){
   box(body,carbon,side*kit.cabinW*.55,kit.cabinH+.02,kit.cabinZ1-.04,.06,.26,.12);
   box(body,carbon,side*kit.cabinW*.94,kit.cabinH+.12,kit.cabinZ1-.02,.04,.22,.42);

   for(const axle of [-1,1]){
    box(
     body,carbon,side*(kit.halfW-.02),kit.wheelR*.62,
     axle*kit.wheelZ+axle*kit.wheelR*1.18,.08,kit.wheelR*1.0,.04
    );
   }
  }

  const guard=box(body,material.rim,0,kit.ride+.02,-L+.1,kit.halfW*1.4,.035,.55);
  guard.rotation.x=-.2;
  box(body,material.orange,0,kit.ride+.24,-L-.06,.12,.07,.08);
 }else if(kit.kind==="buggy"){
  // Exposed roll cage, roof light bar, tall wing and exposed engine.
  for(const zc of [kit.cabinZ0+.1,kit.cabinZ1-.05]){
   addMesh(
    body,new T.TorusGeometry(kit.cabinW*.92,.045,6,18,PI),carbon,
    0,kit.cabinBase+.05,zc
   );
  }

  for(const side of [-1,1]){
   const rail=cylinder(
    body,carbon,side*kit.cabinW*.92,kit.cabinBase+.05,
    (kit.cabinZ0+kit.cabinZ1)*.5,.045,.045,(kit.cabinZ1-kit.cabinZ0),8
   );
   rail.rotation.x=PI/2;
  }

  box(body,carbon,0,kit.cabinH+.02,kit.cabinZ0+.04,kit.cabinW*1.5,.06,.1);

  for(let i=-2;i<=2;i++){
   box(body,material.head,i*kit.cabinW*.3,kit.cabinH+.06,kit.cabinZ0+.02,kit.cabinW*.2,.09,.06);
  }

  const wing=box(body,paint,0,kit.bodyTop+.72,L-.04,kit.halfW*2.2,.06,.46);
  wing.rotation.x=-.14;

  for(const side of [-1,1]){
   box(body,carbon,side*kit.halfW*.5,kit.bodyTop+.38,L-.06,.06,.72,.14);
   box(body,carbon,side*kit.halfW*1.08,kit.bodyTop+.72,L-.04,.04,.3,.5);
  }

  box(body,material.rim,0,kit.bodyTop+.04,L*.55,kit.halfW*1.05,.24,.7);

  for(const side of [-1,1]){
   const pipe=cylinder(body,material.rim,side*kit.halfW*.4,kit.bodyTop+.16,L+.06,.08,.08,.5,10);
   pipe.rotation.x=PI/2;
  }

  box(body,carbon,0,kit.ride+.04,-L+.12,kit.halfW*1.25,.04,.5);
  box(body,carbon,0,kit.ride+.36,-L-.08,kit.halfW*1.35,.06,.07);
 }else if(kit.kind==="gt3"){
  // Swan-neck wing, splitter endplates, dive planes, hood vents, diffuser.
  const wing=box(body,carbon,0,kit.bodyTop+.56,L-.06,kit.halfW*2.25,.06,.5);
  wing.rotation.x=-.14;

  for(const side of [-1,1]){
   box(body,carbon,side*kit.halfW*.4,kit.bodyTop+.3,L-.06,.07,.56,.14);
   box(body,paint,side*kit.halfW*1.13,kit.bodyTop+.56,L-.06,.04,.34,.54);
   box(body,carbon,side*kit.halfW*.96,kit.bodyTop+.18,L-.06,.05,.26,.3);
  }

  box(body,carbon,0,kit.ride+.01,-L-.12,kit.halfW*2.25,.035,.42);

  for(const side of [-1,1]){
   box(body,carbon,side*kit.halfW*1.12,kit.ride+.14,-L-.12,.035,.26,.46);

   const plane=box(body,carbon,side*kit.halfW*.98,kit.ride+.3,-L+.2,.22,.03,.28);
   plane.rotation.z=side*.2;

   panel(body,[
    [side*kit.halfW*.12,kit.bodyTop-kit.noseDrop*.34+.01,-L*.56],
    [side*kit.halfW*.46,kit.bodyTop-kit.noseDrop*.3+.01,-L*.52],
    [side*kit.halfW*.4,kit.bodyTop-kit.noseDrop*.24+.01,-L*.3],
    [side*kit.halfW*.14,kit.bodyTop-kit.noseDrop*.28+.01,-L*.34]
   ],black);
  }

  box(body,carbon,0,kit.cabinH+.04,(kit.cabinZ0+kit.cabinZ1)*.5+.2,kit.cabinW*.34,.08,.42);

  for(let i=-2;i<=2;i++){
   box(body,carbon,i*kit.halfW*.34,kit.ride+.12,L+.04,.05,.2,.34);
  }

  for(const side of [-1,1]){
   const pipe=cylinder(body,material.rim,side*(kit.halfW+.05),kit.ride+.2,.1,.07,.07,.34,12);
   pipe.rotation.z=PI/2;
  }
 }else if(kit.kind==="roadster"){
  // Low wraparound windscreen, twin roll hoops, speedster fairings, side vents.
  const screen=box(body,glass,0,kit.cabinBase+.16,kit.cabinZ0+.05,kit.cabinW*1.55,.42,.05);
  screen.rotation.x=-.42;
  box(body,carbon,0,kit.cabinBase+.36,kit.cabinZ0+.16,kit.cabinW*1.6,.035,.06);

  for(const side of [-1,1]){
   box(body,carbon,side*kit.cabinW*.78,kit.cabinBase+.18,kit.cabinZ0+.08,.045,.36,.06);

   addMesh(
    body,new T.TorusGeometry(.24,.04,6,16,PI),material.rim,
    side*kit.cabinW*.38,kit.bodyTop+.06,kit.cabinZ1-.1
   );

   const fair=box(body,paint,side*kit.cabinW*.38,kit.bodyTop+.12,kit.cabinZ1+.02,kit.cabinW*.32,.28,.62);
   fair.rotation.x=-.14;

   panel(body,[
    [side*(kit.halfW+.03),kit.bodyTop-.22,.2],
    [side*(kit.halfW+.03),kit.bodyTop-.08,.24],
    [side*(kit.halfW+.03),kit.bodyTop-.08,.82],
    [side*(kit.halfW+.03),kit.bodyTop-.22,.86]
   ],black);
  }

  const duck=box(body,paint,0,kit.bodyTop+.06,L-.14,kit.halfW*1.8,.055,.3);
  duck.rotation.x=-.24;

  for(const side of [-1,1]){
   const tip=cylinder(body,material.rim,side*.18,kit.ride+.2,L+.03,.07,.07,.18,12);
   tip.rotation.x=PI/2;
  }
 }else if(kit.kind==="prototype"){
  // Full-width wing, shark fin, splitter endplates, canards, arch louvres.
  const wing=box(body,carbon,0,kit.bodyTop+.52,L-.04,kit.halfW*2.35,.055,.55);
  wing.rotation.x=-.15;

  for(const side of [-1,1]){
   box(body,carbon,side*kit.halfW*.42,kit.bodyTop+.28,L-.05,.07,.52,.16);
   box(body,paint,side*kit.halfW*1.18,kit.bodyTop+.52,L-.04,.04,.4,.6);
  }

  panel(body,[
   [0,kit.cabinH-.02,(kit.cabinZ0+kit.cabinZ1)*.5],
   [0,kit.cabinH+.34,kit.cabinZ1+.3],
   [0,kit.cabinH-.02,kit.cabinZ1+.62]
  ],carbon);

  box(body,carbon,0,kit.ride+.01,-L-.14,kit.halfW*2.3,.035,.46);

  for(const side of [-1,1]){
   box(body,carbon,side*kit.halfW*1.15,kit.ride+.16,-L-.14,.04,.3,.5);

   const canard=box(body,carbon,side*kit.halfW*.98,kit.ride+.3,-L+.26,.24,.03,.32);
   canard.rotation.z=side*.2;

   box(body,carbon,side*(kit.halfW+.02),kit.bodyTop-.04,kit.wheelZ,.08,.04,.9);
  }

  box(body,carbon,0,kit.cabinH+.04,(kit.cabinZ0+kit.cabinZ1)*.5,kit.cabinW*.38,.08,.5);

  for(const side of [-1,1]){
   const tip=cylinder(body,material.rim,side*.16,kit.bodyTop-.06,L+.04,.08,.08,.2,12);
   tip.rotation.x=PI/2;
  }
 }

 mergeParts(body);`
);

patch(
  "enemy-variety-15",
  `  const model=makeCar(
   i%vehicles.length,enemyColors[i],false
  );`,
  `  const model=makeCar(
   (i*4+trackIndex*2+2)%vehicles.length,enemyColors[i],false
  );`
);

patch(
  "menu-bars-15",
  ` $("topBar").style.width=spec.speed/110*100+"%";
 $("accBar").style.width=spec.acceleration/28*100+"%";
 $("gripBar").style.width=min(100,spec.grip*80)+"%";`,
  ` $("topBar").style.width=min(100,spec.speed/112*100)+"%";
 $("accBar").style.width=min(100,spec.acceleration/30*100)+"%";
 $("gripBar").style.width=min(100,spec.grip*80)+"%";`
);

patch(
  "garage-division-number",
  `  "PERFORMANCE DIVISION / 0"+(carIndex+1);`,
  `  "PERFORMANCE DIVISION / "+String(carIndex+1).padStart(2,"0");`
);

/* ------------------------------------------------------------------ */
/* 3. LANES — slalom gates, readable markings, smarter AI/traffic       */
/* ------------------------------------------------------------------ */

/* 3.0 — pads, nitro and slalom gates may sit on sky-bridge decks too, so the
   long elevated spans are part of the racing line instead of dead zones. */
patch(
  "gear-on-bridges",
  ` const usable=s=>
  s>120&&s<L-88&&
  !vrZoneAt(s)&&
  !vrSplitAt(s)&&
  !vrTunnelAt(s)&&
  !vrBridgeAt(s);`,
  ` const usable=s=>
  s>120&&s<L-88&&
  !vrZoneAt(s)&&
  !vrSplitAt(s)&&
  !vrTunnelAt(s);`
);

/* 3.1 — replace the two-gate pairs with zig-zag slalom sequences spread
   around the lap, plus standalone gates between them. */
patch(
  "lane-gate-planner",
  ` // Lane gates — solid barriers that close a lane, in staggered pairs the
 // player has to read and thread.
 for(let i=0;i<5;i++){
  const s=straightNear(L*(.14+i*.15));
  if(!usable(s))continue;
  if(vrGear.some(g=>g.type==="gate"&&abs(vrWrapDelta(g.s,s,L))<70))continue;

  const lanes=vrLaneCount(s);
  if(lanes<3)continue;

  const s2=mod(s+32,L);
  if(!usable(s2))continue;

  const laneA=(i*2+trackIndex)%lanes;
  const laneB=(laneA+1+(i%2))%lanes;

  push("gate",s,vrLaneX(s,laneA),{
   w:2*roadHalfWidth(s)/lanes*.84
  });

  push("gate",s2,vrLaneX(s2,laneB),{
   w:2*roadHalfWidth(s2)/lanes*.84
  });
 }

 vrGear.sort((a,b)=>a.s-b.s);`,
  ` // Lane gates — zig-zag slalom sequences. Each sequence closes lane A, then
 // its neighbour B, then lane A again 27 m apart, so the player has to read
 // the open lane and cross the road twice. Sequences are spread around the lap.
 const gateSlots=[];
 const canGate=s=>{
  if(!usable(s))return false;
  if(vrLaneCount(s)<3)return false;
  if(vrGear.some(g=>
   (g.type==="gate"||g.type==="hazard")&&
   abs(vrWrapDelta(g.s,s,L))<24
  ))return false;
  if(gateSlots.some(q=>abs(vrWrapDelta(q,s,L))<24))return false;
  return true;
 };
 const findGateSpot=target=>{
  for(const off of [0,80,-80,150,-150,220,-220]){
   const s=straightNear(mod(target+off,L));
   if(canGate(s))return s;
  }
  return -1;
 };
 const placeGate=(s,lane,extra)=>{
  const lanes=vrLaneCount(s);
  push("gate",s,vrLaneX(s,lane),{
   w:2*roadHalfWidth(s)/lanes*.80,
   lane,
   ...extra
  });
  gateSlots.push(s);
 };

 const seqCount=clamp(Math.round(L/900),4,7);
 let madeSeq=0;

 for(let q=0;q<seqCount;q++){
  const target=L*(.10+(q+.35)/seqCount*.84);
  const s=findGateSpot(target);
  if(s<0)continue;

  const lanes=vrLaneCount(s);
  const a=(trackIndex+q*2)%lanes;
  let step=q%2?1:-1;
  let b=a+step;
  if(b<0||b>=lanes){step=-step;b=a+step;}
  if(b<0||b>=lanes)continue;

  const gap=27;
  const s1=mod(s+gap,L),s2=mod(s+gap*2,L);
  if(!canGate(s1)||!canGate(s2))continue;
  if(vrLaneCount(s1)!==lanes||vrLaneCount(s2)!==lanes)continue;

  placeGate(s,a,{seqStart:true,seqId:madeSeq});
  placeGate(s1,b,{seqId:madeSeq});
  placeGate(s2,a,{seqId:madeSeq,seqEnd:true});
  madeSeq++;
 }

 // Standalone gates in the gaps between sequences.
 for(let q=0;q<4;q++){
  const s=findGateSpot(L*(.18+q*.22));
  if(s<0)continue;
  const lanes=vrLaneCount(s);
  placeGate(s,(trackIndex+q*3+1)%lanes,{});
 }

 vrGear.sort((a,b)=>a.s-b.s);`
);

/* 3.2 — slalom gantries before each sequence. */
patch(
  "slalom-signs",
  ` for(const b of vrBridges){
  vrAddStuntSign(
   b,"SKY BRIDGE",
   b.tower?"SUSPENSION SPAN":"ELEVATED DECK",
   "#9fd8ff"
  );
 }`,
  ` for(const b of vrBridges){
  vrAddStuntSign(
   b,"SKY BRIDGE",
   b.tower?"SUSPENSION SPAN":"ELEVATED DECK",
   "#9fd8ff"
  );
 }

 for(const g of vrGear){
  if(g.type==="gate"&&g.seqStart){
   vrAddStuntSign(
    {s0:g.s-24,s1:g.s-22},
    "SLALOM","THREAD THE OPEN LANE","#ffb14d"
   );
  }
 }`
);

/* 3.3 — gate build: warning cones and a taller barrier. */
patch(
  "gate-build-cones",
  `   const lamp=new T.Mesh(
    new T.BoxGeometry(g.w||3,.1,.48),
    basic(0xff5a2a)
   );
   lamp.position.y=.6;
   mesh.add(lamp);

   g.mesh=mesh;
   g.baseY=p.y;`,
  `   const lamp=new T.Mesh(
    new T.BoxGeometry(g.w||3,.1,.48),
    basic(0xff5a2a)
   );
   lamp.position.y=.6;
   mesh.add(lamp);

   // Warning cones on both ends of the closed lane.
   const coneMat=standard(0xff7a1c,.5,.08);
   for(const side of [-1,1]){
    addMesh(
     mesh,new T.ConeGeometry(.2,.62,10),coneMat,
     side*((g.w||3)*.5+.26),-.32,-.55
    );
   }

   // Flashing amber beacon strip along the top edge.
   const beacon=box(mesh,basic(0xffd45e),0,.63,-.24,(g.w||3)*.9,.08,.05);

   g.mesh=mesh;
   g.lamp=beacon;
   g.baseY=p.y;`
);

/* 3.4 — gate collision uses segment crossing so it cannot tunnel at speed. */
patch(
  "gate-collision-crossing",
  `  }else if(g.type==="gate"){
   g.cd=max(0,g.cd-dt);

   if(g.cd<=0&&
      abs(vrWrapDelta(s,g.s,L))<1.7&&
      abs(x-g.x)<(g.w||3)*.5+.55){
    g.cd=1.6;
    crash(.78);
    player.v*=.72;
    announce("LANE GATE",.72,"#ff7a3d");
   }
  }`,
  `  }else if(g.type==="gate"){
   g.cd=max(0,g.cd-dt);

   const dNow=vrWrapDelta(g.s,s,L);
   const dPrev=vrWrapDelta(g.s,prevS,L);
   const crossed=(dPrev<0&&dNow>=0)||(dPrev>0&&dNow<=0);

   if(g.cd<=0&&
      (crossed||abs(dNow)<1.7)&&
      abs(x-g.x)<(g.w||3)*.5+.55){
    g.cd=1.6;
    crash(.78);
    player.v*=.72;
    announce(g.seqStart?"SLALOM GATE":"LANE GATE",.72,"#ff7a3d");
   }
  }`
);

/* 3.5 — shared open-lane helper for AI and traffic. */
patch(
  "open-lane-helper",
  `let vrOncomingWarn=0;`,
  `/* Lane centre that clears every gate in the next \`range\` metres. Returns
   null when no gate is close, so ordinary lane wandering is unaffected. */
function vrOpenLaneX(s,currentX,range=80,dir=1,laneMin=0,laneMax=-1){
 const L=track.length;
 const gates=[];

 for(const g of vrGear){
  if(g.type!=="gate")continue;
  const d=vrWrapDelta(g.s,s,L)*dir;
  if(d>2&&d<range)gates.push(g);
 }

 if(!gates.length)return null;

 const lanes=vrLaneCount(s);
 const lo=clamp(laneMin,0,lanes-1);
 const hi=clamp(laneMax<0?lanes-1:laneMax,lo,lanes-1);

 let best=null,bestScore=-1e9;

 for(let i=lo;i<=hi;i++){
  const xi=vrLaneX(s,i);
  let clearance=1e9;

  for(const g of gates){
   clearance=min(clearance,abs(xi-g.x)-(g.w||3)*.5-1.05);
  }

  // Prefer the lane with the most clearance at the nearest gates, with a small
  // pull toward the current line so the car does not cross the whole road.
  const score=clearance*10-abs(xi-currentX)*.22;
  if(score>bestScore){bestScore=score;best={x:xi,index:i};}
 }

 return best;
}

let vrOncomingWarn=0;`
);

/* 3.6 — traffic: oncoming lane discipline, gate-aware lane changes, and a
   respawn that keeps a car on its own side of the road. */
patch(
  "traffic-respawn-lane",
  ` const lanes=vrLaneCount(t.s);
 t.laneIndex=Math.floor(Math.random()*lanes);
 t.x=vrLaneX(t.s,t.laneIndex);`,
  ` const lanes=vrLaneCount(t.s);
 const laneHi=t.dir<0?max(0,Math.ceil(lanes*.5)-1):lanes-1;
 t.laneIndex=Math.floor(Math.random()*(laneHi+1));
 t.x=vrLaneX(t.s,t.laneIndex);`
);

patch(
  "traffic-oncoming-chance",
  ` const random=seeded(1600+trackIndex*7+mode);
 const oncomingOk=mode!==5&&trackIndex>=4;`,
  ` const random=seeded(1600+trackIndex*7+mode);
 const oncomingOk=mode!==5&&trackIndex>=4;
 const oncomingChance=oncomingOk?clamp(.55+(trackIndex-4)*.05,.55,.85):0;`
);

patch(
  "traffic-oncoming-dir",
  `  const dir=
   oncomingOk&&laneIndex<lanes*.5&&random()<.4?-1:1;`,
  `  const dir=
   oncomingOk&&laneIndex<lanes*.5&&random()<oncomingChance?-1:1;`
);

patch(
  "traffic-gate-avoid",
  `  // Never drive into a closed lane.
  for(const g of vrGear){
   if(g.type!=="gate")continue;

   const ahead=vrWrapDelta(g.s,t.s,L)*t.dir;
   if(ahead<=0||ahead>46)continue;
   if(abs(g.x-t.x)>(g.w||3)*.5+1.15)continue;

   const next=clamp(
    t.laneIndex+(g.x>t.x?1:-1),0,lanes-1
   );

   if(next!==t.laneIndex){
    t.signalSide=Math.sign(vrLaneX(t.s,next)-t.x);
    t.laneIndex=next;
    t.signal=1.3;
   }
   break;
  }`,
  `  // Never drive into a closed lane: pick the open lane that clears every
  // gate ahead, staying on this car's side of the road.
  const sideHi=t.dir<0?max(0,Math.ceil(lanes*.5)-1):lanes-1;
  const openLane=vrOpenLaneX(t.s,t.x,72,t.dir,0,sideHi);

  if(openLane&&openLane.index!==t.laneIndex){
   t.signalSide=Math.sign(openLane.x-t.x);
   t.laneIndex=openLane.index;
   t.signal=1.3;
  }`
);

patch(
  "traffic-lane-change-bounds",
  `  if(t.laneTimer<=0||blocking){
   t.laneTimer=blocking?1.5:3+Math.random()*7;

   let next=clamp(
    t.laneIndex+(Math.random()<.5?-1:1),0,lanes-1
   );

   if(blocking){
    next=clamp(
     t.laneIndex+(player.x>=t.x?1:-1),0,lanes-1
    );
   }

   if(next!==t.laneIndex){
    t.signalSide=Math.sign(vrLaneX(t.s,next)-t.x);
    t.laneIndex=next;
    t.signal=1.3;
   }
  }`,
  `  if(t.laneTimer<=0||blocking){
   t.laneTimer=blocking?1.5:3+Math.random()*7;

   const laneHi=t.dir<0?max(0,Math.ceil(lanes*.5)-1):lanes-1;

   let next=clamp(
    t.laneIndex+(Math.random()<.5?-1:1),0,laneHi
   );

   if(blocking){
    next=clamp(
     t.laneIndex+(player.x>=t.x?1:-1),0,laneHi
    );
   }

   if(openLane)next=clamp(openLane.index,0,laneHi);

   if(next!==t.laneIndex){
    t.signalSide=Math.sign(vrLaneX(t.s,next)-t.x);
    t.laneIndex=next;
    t.signal=1.3;
   }
  }`
);

/* 3.7 — AI: use the same open-lane helper and look further ahead. */
patch(
  "ai-gate-avoid",
  `  // Steer around closed lanes.
  for(const g of vrGear){
   if(g.type!=="gate")continue;
   const d=vrWrapDelta(g.s,a.s,track.length);
   if(d>0&&d<36&&abs(a.x-g.x)<(g.w||3)*.5+1.4){
    lane+=a.x>=g.x?3.6:-3.6;
   }
  }`,
  `  // Steer for the lane that clears the whole slalom ahead.
  const openLane=vrOpenLaneX(a.s,a.x,88);
  if(openLane)lane=openLane.x;`
);

/* 3.8 — lane markings at the real lane boundaries on every circuit, and a
   double amber centre line on two-way circuits. */
patch(
  "lane-markings",
  ` if(trackIndex===0){
  for(const x of [-4,0,4]){
   strip(x-.065,x+.065,.019,white,i=>i%5<2,sub);
  }
 }else{
  // Crisp speed-scaled lane lines that narrow cleanly in tight technical sections
  strip(s=>-.075,s=>.075,.019,white,i=>i%4<2,sub);
  for(const side of [-1,1]){
   strip(
    s=>side*roadHalfWidth(s)*.52-.06,
    s=>side*roadHalfWidth(s)*.52+.06,
    .019,white,
    i=>i%5<2&&roadHalfWidth(i*STEP)>=6.4,
    sub
   );
  }
 }`,
  ` const twoWay=trackIndex>=4;

 // Centre line: dashed white on one-way circuits, solid double amber where
 // oncoming traffic runs in the left lanes.
 if(twoWay){
  const amber=new T.MeshStandardMaterial({
   color:0xffc14a,roughness:.5,metalness:.05,...decalOpts
  });
  for(const side of [-1,1]){
   strip(
    s=>side*.19-.055,
    s=>side*.19+.055,
    .02,amber,
    i=>{
     const z=vrZoneAt(i*STEP);
     return !(z&&(z.kind==="loop"||z.kind==="corkscrew"));
    },
    sub
   );
  }
 }else{
  strip(s=>-.075,s=>.075,.019,white,i=>i%4<2,sub);
 }

 // Lane dividers follow the real lane boundaries for 3, 4 and 5 lane widths.
 const laneLineOk=i=>{
  const z=vrZoneAt(i*STEP);
  return !(z&&(z.kind==="loop"||z.kind==="corkscrew"));
 };

 for(const side of [-1,1]){
  // 5 lanes: boundaries at ±0.2w and ±0.6w.
  for(const f of [.2,.6]){
   strip(
    s=>side*roadHalfWidth(s)*f-.055,
    s=>side*roadHalfWidth(s)*f+.055,
    .019,white,
    i=>laneLineOk(i)&&i%5<2&&vrLaneCount(i*STEP)>=5,
    sub
   );
  }
  // 4 lanes: boundaries at ±0.5w.
  strip(
   s=>side*roadHalfWidth(s)*.5-.055,
   s=>side*roadHalfWidth(s)*.5+.055,
   .019,white,
   i=>laneLineOk(i)&&i%5<2&&vrLaneCount(i*STEP)===4,
   sub
  );
  // 3 lanes: boundaries at ±w/3.
  strip(
   s=>side*roadHalfWidth(s)/3-.055,
   s=>side*roadHalfWidth(s)/3+.055,
   .019,white,
   i=>laneLineOk(i)&&i%5<2&&vrLaneCount(i*STEP)===3,
   sub
  );
 }`
);

/* ------------------------------------------------------------------ */
/* 4. ALTITUDE + SKY BRIDGES — bigger climbs, 3–4 tall spans per track  */
/* ------------------------------------------------------------------ */

/* 4.1 — roughly double the segment-circuit altitude range, keeping every
   loop closed because the per-segment elevation sums are scaled uniformly. */
patch(
  "elevation-scale-table",
  `const vrElevScaleTable=[1,1.45,1.5,1.5,1.45,1.35,1.45,1.45,1.4,1.4,1.35,1.3];`,
  `const vrElevScaleTable=[1,1.95,2.05,2.15,2.05,1.9,2.05,2.1,2.05,2.05,2.0,1.95];`
);

/* 4.2 — Circuit 01 gets a long-wavelength mountain profile on top of its
   original hills: about ±25 m instead of ±6 m, flat at the start/finish. */
patch(
  "circuit01-altitude-elev",
  `  case 0:h=5*sin(2*a)+3*sin(6*a)+1.2*sin(10*a);break;`,
  `  case 0:h=5*sin(2*a)+3*sin(6*a)+1.2*sin(10*a)+15*(1-cos(2*a))+6*(1-cos(4*a+.6))+3*(1-cos(6*a+1.2))-3.103;break;`
);

patch(
  "circuit01-altitude-grade",
  ` if(trackIndex===0){
  h=5*sin(2*a)+3*sin(6*a)+1.2*sin(10*a);
  dhda=10*cos(2*a)+18*cos(6*a)+12*cos(10*a);
 }else{`,
  ` if(trackIndex===0){
  const oldH=5*sin(2*a)+3*sin(6*a)+1.2*sin(10*a);
  const oldD=10*cos(2*a)+18*cos(6*a)+12*cos(10*a);
  const macro=15*(1-cos(2*a))+6*(1-cos(4*a+.6))+3*(1-cos(6*a+1.2))-3.103;
  const macroD=30*sin(2*a)+24*sin(4*a+.6)+18*sin(6*a+1.2);
  return oldD*(TAU/L)*blend+oldH*dBlend+macroD*(TAU/L);
 }else{`
);

/* 4.3 — new bridge planner: 3 spans on every circuit (4 on the long ones),
   picked longest-first from 640 m down to 300 m, with a shorter fallback so
   every circuit is guaranteed elevated racing. Lifts now reach 40–50 m. */
patchRange(
  "bridge-planner-3plus",
  `function vrPlanBridges(){`,
  `function vrApplyBridgeGeometry(df){`,
  `function vrPlanBridges(){
 vrBridges=[];

 const L=track.length;
 if(!fineSamples.length)return;

 const trySpan=(s,len,pad,curvMax,spacing,flat,rampDiv)=>{
  if(s<190||s+len>L-125)return null;

  if(vrZones.some(z=>s+len>z.s0-pad&&s<z.s1+pad))return null;
  if(vrSplits.some(z=>s+len>z.s0-pad&&s<z.s1+pad))return null;
  if(vrTunnels.some(z=>s+len>z.s0-pad&&s<z.s1+pad))return null;
  if(vrBridges.some(z=>s+len>z.s0-spacing&&s<z.s1+spacing))return null;
  if(vrCompiled&&
     abs(mod(s+len*.5-vrCompiled.sFly+L*.5,L)-L*.5)<len*.5+110)return null;

  let m=0;
  for(let d=0;d<=len;d+=10)m=max(m,abs(curvature(s+d)));
  if(m>curvMax)return null;

  const rampLen=(len-flat)*.5;

  const cand={
   kind:"bridge",
   s0:s,s1:s+len,len,
   lift:clamp(rampLen/rampDiv,12,42),
   ramp:rampLen/len,
   tower:false
  };

  for(let d=0;d<=len;d+=12){
   const p=vrBasePointAt(s+d,0,0);
   const near=vrNearestOtherTrack(p.x,p.z,s+d,240);
   if(!near||near.dist>30)continue;

   const deck=p.y+vrBridgeLift(s+d,cand);
   if(abs(deck-near.y)<9)return null;
  }

  return cand;
 };

 const want=L>=6000?4:3;

 const pickPass=(lens,pad,curvMax,spacing,flat,rampDiv)=>{
  for(let round=0;round<2&&vrBridges.length<want;round++){
   let best=null;

   for(const len of lens){
    for(let s=200;s+len<=L-125;s+=20){
     const cand=trySpan(s,len,pad,curvMax,spacing,flat,rampDiv);
     if(!cand)continue;
     // Longest span wins; scanning s ascending keeps the pick deterministic.
     if(!best||cand.len>best.len)best=cand;
    }
   }

   if(!best)break;
   vrBridges.push(best);
  }
 };

 // Primary pass: long spans (up to 640 m) on calm stretches, clear of set pieces.
 pickPass([640,560,480,420,360,300],42,.032,170,60,8.0);

 // Fallback pass: shorter spans and gentler clearance if the circuit is dense.
 if(vrBridges.length<want){
  pickPass([300,260,220,180],22,.06,110,46,8.4);
 }

 // Suspension towers on the two longest spans (one on shorter circuits).
 vrBridges.sort((a,b)=>b.len-a.len);
 const towers=L>=5200?2:1;
 for(let i=0;i<min(towers,vrBridges.length);i++)vrBridges[i].tower=true;
 vrBridges.sort((a,b)=>a.s0-b.s0);
}

`
);

/* 4.4 — tower height scales with the taller decks. */
patch(
  "bridge-tower-rise",
  ` const rise=max(16,b.lift*.85);`,
  ` const rise=max(14,b.lift*.62);`
);

/* 4.5 — bridge structure: steel under-girders, cross beams every 16 m and a
   glowing edge line along both fascias. */
patch(
  "bridge-structure",
  ` const deckMat=standard(0x3a475b,.86,.12);
 const pierMat=standard(0x313b4b,.9,.08);
 const steelMat=standard(0x8fa3bd,.34,.78);
 const cableMat=standard(0xc9d6e6,.3,.82);`,
  ` const deckMat=standard(0x3a475b,.86,.12);
 const pierMat=standard(0x313b4b,.9,.08);
 const steelMat=standard(0x8fa3bd,.34,.78);
 const cableMat=standard(0xc9d6e6,.3,.82);
 const girderMat=standard(0x3d4c64,.55,.55);
 const edgeMat=new T.MeshBasicMaterial({color:0x7fe6ff,side:T.DoubleSide});`
);

patch(
  "bridge-girders",
  `  // Twin piers down to the terrain the span is crossing.
  for(let s=b.s0+16;s<=b.s1-16;s+=34){`,
  `  // Twin steel girders under the deck.
  for(const side of [-1,1]){
   const p=[];

   for(let i=0;i<sampleCount;i++){
    const s=i*STEP;
    if(s<b.s0||s>b.s1)continue;
    const s2=(i+1)*STEP;
    if(s2>b.s1)continue;

    const e1=side*(roadHalfWidth(s)+.95);
    const e2=side*(roadHalfWidth(s2)+.95);

    const A=point(s,e1,-1.45),B=point(s2,e2,-1.45);
    const C=point(s2,e2,-.60),D=point(s,e1,-.60);

    for(const q of [A,B,C,A,C,D])p.push(q.x,q.y,q.z);
   }

   if(!p.length)continue;

   const g=new T.BufferGeometry();
   g.setAttribute("position",new T.Float32BufferAttribute(p,3));
   g.computeVertexNormals();
   girderMat.side=T.DoubleSide;
   addMesh(world,g,girderMat);
  }

  // Cross beams under the deck every 16 m.
  for(let s=b.s0+8;s<=b.s1-8;s+=16){
   const mid=point(s,0,-1.15);
   const w=roadHalfWidth(s);
   const beam=box(world,steelMat,mid.x,mid.y,mid.z,w*2+2.2,.55,1.1);
   beam.rotation.y=-heading(s);
  }

  // Glowing edge line along both fascias.
  for(const side of [-1,1]){
   const p=[];

   for(let i=0;i<sampleCount;i++){
    const s=i*STEP;
    if(s<b.s0||s>b.s1)continue;
    const s2=(i+1)*STEP;
    if(s2>b.s1)continue;

    const e1=side*(roadHalfWidth(s)+1.58);
    const e2=side*(roadHalfWidth(s2)+1.58);

    const A=point(s,e1,.02),B=point(s2,e2,.02);
    const C=point(s2,e2,.14),D=point(s,e1,.14);

    for(const q of [A,B,C,A,C,D])p.push(q.x,q.y,q.z);
   }

   if(!p.length)continue;

   const g=new T.BufferGeometry();
   g.setAttribute("position",new T.Float32BufferAttribute(p,3));
   addMesh(world,g,edgeMat);
  }

  // Twin piers down to the terrain the span is crossing.
  for(let s=b.s0+16;s<=b.s1-16;s+=34){`
);

/* ------------------------------------------------------------------ */
/* 8. PACKAGING + SMALL FIXES                                          */
/* ------------------------------------------------------------------ */

patch(
  "title-5",
  `<title>VOLT RUSH — WORLD TOUR 4.0</title>`,
  `<title>VOLT RUSH — WORLD TOUR 5.0</title>
<link rel="icon" href="data:,">`
);

patch(
  "menu-version-5",
  ` subtitle.textContent="WORLD TOUR / 4.0";`,
  ` subtitle.textContent="WORLD TOUR / 5.0";`
);

patch(
  "export-filename-5",
  `  a.download="Volt-Rush-World-Tour-4.0.html";`,
  `  a.download="Volt-Rush-World-Tour-5.0.html";`
);

/* Wheels and wheel pivots live on the chassis group, not the merged body, so
   dispose them too when swapping or rebuilding cars. */
patch(
  "removecar-wheels",
  ` c.contact.geometry.dispose();

 for(const sprite of c.lights)sprite.material.dispose();`,
  ` c.contact.geometry.dispose();

 for(const child of c.chassis.children){
  if(child===c.body)continue;
  child.traverse(o=>{
   if(o.isMesh&&o.geometry&&o.geometry!==unitBox)o.geometry.dispose();
  });
 }

 for(const sprite of c.lights)sprite.material.dispose();`
);

/* ------------------------------------------------------------------ */
/* 9. DEBUG SURFACE — camera/hero probes and geometry stats for tests   */
/* ------------------------------------------------------------------ */

patch(
  "debug-no-auto-render",
  ` vrUpdateLighting(dt);
 WTupdate(dt);
 renderer.render(scene,camera);`,
  ` vrUpdateLighting(dt);
 WTupdate(dt);
 if(!vrNoAutoRender)renderer.render(scene,camera);`
);


patch(
  "debug-probes",
  `  state,
  track:track&&track.name,
  trackIndex,`,
  `  state,
  track:track&&track.name,
  trackIndex,
  camera:{
   x:Number(camera.position.x.toFixed(2)),
   y:Number(camera.position.y.toFixed(2)),
   z:Number(camera.position.z.toFixed(2))
  },
  hero:{
   x:Number(hero.position.x.toFixed(2)),
   y:Number(hero.position.y.toFixed(2)),
   z:Number(hero.position.z.toFixed(2))
  },
  alt:vrAltitudeStats(),
  s:player.s,
  prevS:player.prevS,
  renderS:renderPlayer.s,
  camTick:vrCamTick,
  snap:snapCamera,
  x:player.x,
  mode,
  v:player.v,`
);

patch(
  "debug-cam-tick",
  `function updateCamera(dt){
 if(state==="garage"){`,
  `let vrCamTick=0;
let vrNoAutoRender=false;
let vrAutoPilot=false;

function updateCamera(dt){
 vrCamTick++;
 if(state==="garage"){`
);

patch(
  "debug-frame-helper",
  `window.VRDebug={
 status:()=>({`,
  `function vrAltitudeStats(){
 let minY=1e9,maxY=-1e9,minB=1e9,maxB=-1e9,maxG=0;
 for(let i=0;i<fineCount;i++){
  const p=fineSamples[i];
  minY=min(minY,p.y);maxY=max(maxY,p.y);
  minB=min(minB,p.by);maxB=max(maxB,p.by);
 }
 for(let s=0;s<track.length;s+=5){
  maxG=max(maxG,abs(grade(s)));
 }
 return{
  min:Number(minY.toFixed(1)),
  max:Number(maxY.toFixed(1)),
  baseMin:Number(minB.toFixed(1)),
  baseMax:Number(maxB.toFixed(1)),
  maxGrade:Number(maxG.toFixed(3))
 };
}

window.VRDebug={
 setQuality:(q)=>{quality=clamp(q|0,0,2);resize();return quality;},
 setAutoRender:(v)=>{vrNoAutoRender=!v;return vrNoAutoRender;},
 canvas:()=>{
  renderer.render(scene,camera);
  return renderer.domElement.toDataURL("image/png");
 },
 draw:()=>{
  updateModels(1);
  updateCamera(1/60);
  sky.position.copy(camera.position);
  renderer.render(scene,camera);
  return true;
 },
 frameAt:(s)=>{
  const f=vrStuntFrame(s);
  const p=point(s,0,0);
  return f?{
   kind:f.z.kind,
   p:{x:Number(p.x.toFixed(2)),y:Number(p.y.toFixed(2)),z:Number(p.z.toFixed(2))},
   F:f.F,R:f.R,U:f.U,
   loopH:f.z.loopH?Number(f.z.loopH.toFixed(1)):undefined
  }:{p:{x:Number(p.x.toFixed(2)),y:Number(p.y.toFixed(2)),z:Number(p.z.toFixed(2))}};
 },
 status:()=>({`
);

/* Autopilot: a test-only driver that follows the open lane and lifts for
   corners, so full-lap regressions can run without rendering. */
patch(
  "debug-autopilot-vars",
  ` const gas=max(
  keys.ArrowUp||keys.KeyW?1:0,pad.gas
 );

 const braking=max(
  keys.ArrowDown||keys.KeyS?1:0,pad.brake
 );

 const dir=clamp(
  (keys.ArrowRight||keys.KeyD?1:0)-
  (keys.ArrowLeft||keys.KeyA?1:0)+pad.steer,
  -1,1
 );`,
  ` let gas=max(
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
  dir=clamp((targetX-player.x)*.55-player.vx*.22,-1,1);
 }`
);

patch(
  "debug-autopilot-toggle",
  ` setAutoRender:(v)=>{vrNoAutoRender=!v;return vrNoAutoRender;},`,
  ` setAutoRender:(v)=>{vrNoAutoRender=!v;return vrNoAutoRender;},
 autopilot:(v)=>{vrAutoPilot=!!v;return vrAutoPilot;},`
);

/* ------------------------------------------------------------------ */

if (dry) {
  console.log("DRY RUN — patches that would apply:");
  for (const p of patches) console.log("  - " + p);
  process.exit(0);
}

fs.writeFileSync(target, source);
console.log(`Applied ${patches.length} patches to ${target}:`);
for (const p of patches) console.log("  - " + p);
