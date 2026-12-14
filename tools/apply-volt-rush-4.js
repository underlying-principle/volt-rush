#!/usr/bin/env node
/* VOLT RUSH 4.0 — patch application against VOLT RUSH 3.2 (commit f376091).
   Every anchor is asserted to occur exactly once before any change is written.
   Usage: node tools/apply-volt-rush-4.js [--dry] [path/to/index.html]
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
/* 1. DEV HOOK — track/mode loading for automated playtests            */
/* ------------------------------------------------------------------ */

patch(
  "devhook-load",
  ` start:()=>{
  if(state==="countdown"||state==="race"){`,
  ` load:(idx,opts={})=>{
  save.unlocked=max(save.unlocked||0,tracks.length-1);
  trackIndex=clamp(idx|0,0,tracks.length-1);
  if(opts.mode!==undefined)mode=opts.mode|0;
  if(opts.car!==undefined){
   carIndex=clamp(opts.car|0,0,vehicles.length-1);
   save.owned[carIndex]=true;
  }
  if(opts.difficulty!==undefined)difficulty=opts.difficulty|0;
  if(opts.traffic!==undefined)save.traffic=!!opts.traffic;
  buildTrack();
  createHero();
  startRace();
  return VRDebug.status().state;
 },
 unlock:()=>{
  save.unlocked=tracks.length-1;
  for(let i=0;i<vehicles.length;i++)save.owned[i]=true;
  persist();
  return true;
 },
 garage:(idx)=>{
  carIndex=clamp(idx|0,0,vehicles.length-1);
  save.owned[carIndex]=true;
  createHero();
  updateMenu();
  return vehicles[carIndex].name;
 },
 orbit:(a)=>{orbit=a;return orbit;},
 start:()=>{
  if(state==="countdown"||state==="race"){`
);

patch(
  "devhook-status-bridges",
  `  tunnels:vrTunnels.map(z=>({
   s0:Number(z.s0.toFixed(1)),
   s1:Number(z.s1.toFixed(1))
  })),`,
  `  tunnels:vrTunnels.map(z=>({
   s0:Number(z.s0.toFixed(1)),
   s1:Number(z.s1.toFixed(1))
  })),
  bridges:vrBridges.map(b=>({
   s0:Number(b.s0.toFixed(1)),
   s1:Number(b.s1.toFixed(1)),
   lift:Number(b.lift.toFixed(1)),
   tower:!!b.tower
  })),`
);

/* ------------------------------------------------------------------ */
/* 2. ROTATED-LANE PHYSICS + CORKSCREW GEOMETRY                        */
/* ------------------------------------------------------------------ */

/* 2.1 — a 17 m ribbon rolled 360° around its own centreline is a funnel, not a
   corkscrew. Narrow the ribbon inside the zone so the twist reads correctly
   and the car has room to hold a line. */
patch(
  "road-width-raw",
  `function roadHalfWidth(s){
 if(!vrCompiled)return vrSplitWiden(s,ROAD);`,
  `function vrRoadHalfWidthRaw(s){
 if(!vrCompiled)return vrSplitWiden(s,ROAD);`
);

patch(
  "road-width-narrow",
  ` return vrSplitWiden(s,w);
}

/* ======================= STUNT TRACK LAYER ======================= */`,
  ` return vrSplitWiden(s,w);
}

/* Rotated stunt zones narrow the ribbon so a full 360° roll reads as a
   corkscrew instead of a funnel, and so the wall ride has a usable lane. */
function vrZoneNarrow(s){
 const z=vrZoneAt(s);
 if(!z||!z.narrow)return 1;
 const q=mod(s,track.length);
 const d=min(q-z.s0,z.s1-q);
 return lerp(1,z.narrow,vrSmoothstep(clamp(d/30,0,1)));
}

function roadHalfWidth(s){
 return vrRoadHalfWidthRaw(s)*vrZoneNarrow(s);
}

/* ======================= STUNT TRACK LAYER ======================= */`
);

patch(
  "corkscrew-plan-a",
  `  const len=clamp(seg.length-26,78,118);
  const mid=(seg.s0+seg.s1)/2;
  pushZone("corkscrew",mid-len/2,mid+len/2,{dir:trackIndex%2?1:-1});`,
  `  const len=clamp(seg.length-26,104,150);
  const mid=(seg.s0+seg.s1)/2;
  pushZone("corkscrew",mid-len/2,mid+len/2,{
   dir:trackIndex%2?1:-1,
   narrow:.5
  });`
);

patch(
  "corkscrew-plan-b",
  `  const wins=vrLowCurvWindows(108,200,L-160);
  const w=wins.find(item=>!vrZoneOverlap(item.s0,item.s1,82));
  if(w)pushZone("corkscrew",w.s0,w.s1,{dir:trackIndex%2?1:-1});`,
  `  const wins=vrLowCurvWindows(132,200,L-160);
  const w=wins.find(item=>!vrZoneOverlap(item.s0,item.s1,82));
  if(w)pushZone("corkscrew",w.s0,w.s1,{
   dir:trackIndex%2?1:-1,
   narrow:.5
  });`
);

/* 2.2 — ease the roll so the twist starts and ends gently instead of snapping
   the whole ribbon sideways on the first metre. */
patch(
  "corkscrew-roll-ease",
  `  const r=roadBank(s)+z.dir*TAU*u;
  const cr=cos(r),sr=sin(r);`,
  `  const ue=.5*u+.5*vrSmoothstep(u);
  const r=roadBank(s)+z.dir*TAU*ue;
  const cr=cos(r),sr=sin(r);`
);

/* 2.3 — gravity projected on the rolled road plane, tuned per zone, and a
   softer barrier on rotated surfaces. */
patch(
  "rotated-gravity",
  ` const bankFrame=vrStuntFrame(player.s);
 const bank=
  bankFrame&&bankFrame.z.kind==="bank"?
   bankFrame.roll:
   roadBank(player.s);
 const bankAssist=sin(bank)*11.5;
 const outwardForce=
  bend*player.v*player.v*(player.drift?.145:.23)-bankAssist;`,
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
  bend*player.v*player.v*(player.drift?.145:.23)-bankAssist;`
);

patch(
  "rotated-barrier",
  ` // Off-road shoulder friction
 if(!player.air&&abs(player.x)>wRoad-.97){
  player.v-=dt*(5+player.v*.16);
 }

 // Barrier collisions
 if(!player.air&&abs(player.x)>wRoad-.16){
  const sign=Math.sign(player.x);

  player.x=sign*(wRoad-.18);

  if(player.v>12){
   crash(.75);`,
  ` // Off-road shoulder friction (muted on rotated stunt surfaces, where the
 // barrier is a racing line rather than a mistake)
 if(!player.air&&abs(player.x)>wRoad-.97){
  player.v-=dt*(5+player.v*.16)*(rolledZone?.2:1);
 }

 // Barrier collisions
 if(!player.air&&abs(player.x)>wRoad-.16){
  const sign=Math.sign(player.x);

  player.x=sign*(wRoad-.18);

  if(player.v>12){
   crash(rolledZone?.93:.75);`
);

/* 2.4 — aim the chase camera along the car's own tangent inside a roll, so the
   camera does not stare at a road surface that has already rotated away. */
patch(
  "camera-roll-target",
  ` const inLoop=!!(stunt&&stunt.z.kind==="loop");`,
  ` const inLoop=!!(stunt&&stunt.z.kind==="loop");
 const inRoll=!!(stunt&&stunt.z.kind==="corkscrew");`
);

patch(
  "camera-roll-aim",
  ` if(inLoop){
  desiredTarget.copy(base)
   .addScaledVector(forward,6.5)
   .addScaledVector(upv,cameraMode===2?1.22:.2);
 }`,
  ` if(inLoop||inRoll){
  const ahead=inLoop?6.5:max(9,lookAhead*.85);

  desiredTarget.copy(base)
   .addScaledVector(forward,ahead)
   .addScaledVector(upv,cameraMode===2?1.22:.2);
 }`
);

/* ------------------------------------------------------------------ */
/* 3. ELEVATED BRIDGES + BIGGER ALTITUDE                               */
/* ------------------------------------------------------------------ */

/* 3.1 — deeper valleys and higher peaks on the segment circuits. The specs
   already sum to zero, so scaling keeps the loop closed. */
patch(
  "elevation-scale",
  `  Y.push(Y[Y.length-1]+(s.elevation||0));`,
  `  Y.push(Y[Y.length-1]+(s.elevation||0)*vrElevScale());`
);

patch(
  "elevation-scale-fn",
  `function vrCompileTrack(){`,
  `/* Per-circuit altitude multiplier. Circuit 01 keeps its frozen 2.0 profile. */
const vrElevScaleTable=[1,1.45,1.5,1.5,1.45,1.35,1.45,1.45,1.4,1.4,1.35,1.3];

function vrElevScale(){
 return vrElevScaleTable[trackIndex]||1;
}

function vrCompileTrack(){`
);

/* 3.2 — the bridge layer itself. */
patch(
  "bridge-code",
  `/* ======================= STUNT PLANNING ======================= */`,
  `/* ======================= ELEVATED BRIDGES ======================= */

let vrBridges=[];

/* Trapezoid with rounded corners: constant grade through the middle of each
   ramp and an eased start/finish. Peak slope is 1/(1-e) times the average. */
function vrSoftLinear(t){
 const e=.18,k=1/(1-e);
 t=clamp(t,0,1);
 if(t<e)return k*t*t/(2*e);
 if(t>1-e){const w=1-t;return 1-k*w*w/(2*e);}
 return k*(t-e*.5);
}

function vrBridgeAt(s){
 if(!vrBridges.length)return null;
 const q=mod(s,track.length);
 for(let i=0;i<vrBridges.length;i++){
  const b=vrBridges[i];
  if(q>=b.s0&&q<=b.s1)return b;
 }
 return null;
}

function vrBridgeLift(s,b){
 const u=(s-b.s0)/b.len;
 if(u<=0||u>=1)return 0;
 return b.lift*vrSoftLinear(min(u,1-u)/b.ramp);
}

/* Two or three long elevated spans per circuit, on the calmest stretches that
   are clear of every other set piece. A span may pass over another piece of
   road, but only with real deck clearance. */
function vrPlanBridges(){
 vrBridges=[];

 const L=track.length;
 if(!fineSamples.length)return;

 const clear=(a,b,pad)=>{
  if(vrZones.some(z=>b>z.s0-pad&&a<z.s1+pad))return false;
  if(vrSplits.some(z=>b>z.s0-pad&&a<z.s1+pad))return false;
  if(vrTunnels.some(z=>b>z.s0-pad&&a<z.s1+pad))return false;
  if(vrBridges.some(z=>b>z.s0-pad&&a<z.s1+pad))return false;
  if(vrCompiled&&
     abs(mod((a+b)*.5-vrCompiled.sFly+L*.5,L)-L*.5)<(b-a)*.5+120)return false;
  return true;
 };

 const windows=[];

 for(const len of [260,340,440,540]){
  for(let s=230;s+len<=L-165;s+=20){
   if(!clear(s,s+len,55))continue;

   let m=0;
   for(let d=0;d<=len;d+=10)m=max(m,abs(curvature(s+d)));
   if(m>.03)continue;

   const flat=70;
   const rampLen=(len-flat)*.5;

   const cand={
    kind:"bridge",
    s0:s,s1:s+len,len,
    lift:clamp(rampLen/7.6,10,34),
    ramp:rampLen/len,
    tower:false
   };

   let blocked=false;

   for(let d=0;d<=len&&!blocked;d+=12){
    const p=vrBasePointAt(s+d,0,0);
    const near=vrNearestOtherTrack(p.x,p.z,s+d,240);
    if(!near||near.dist>30)continue;

    const deck=p.y+vrBridgeLift(s+d,cand);
    if(abs(deck-near.y)<9)blocked=true;
   }

   if(blocked)continue;

   windows.push({cand,m});
  }
 }

 windows.sort((a,b)=>a.m-b.m||b.cand.len-a.cand.len);

 const want=L>=6000?3:2;
 const picked=[];

 for(const w of windows){
  if(picked.length>=want)break;
  if(picked.some(p=>w.cand.s0<p.s1+240&&w.cand.s1>p.s0-240))continue;
  picked.push(w.cand);
 }

 if(picked.length){
  let best=picked[0];
  for(const b of picked)if(b.lift>best.lift)best=b;
  best.tower=true;
 }

 vrBridges=picked.sort((a,b)=>a.s0-b.s0);
}

function vrApplyBridgeGeometry(df){
 for(const b of vrBridges){
  const i0=clamp(Math.round(b.s0/df),0,fineCount-1);
  const i1=clamp(Math.round(b.s1/df),i0+2,fineCount);

  for(let i=i0;i<=i1;i++){
   fineSamples[i%fineCount].y+=vrBridgeLift(i*df,b);
  }
 }
}

/* Scenery must not grow through an elevated deck. */
function vrClearOfBridge(x,z,margin=3){
 if(!vrBridges.length)return true;

 for(const b of vrBridges){
  for(let s=b.s0;s<=b.s1;s+=8){
   const p=vrBasePointAt(s,0,0);
   if(Math.hypot(p.x-x,p.z-z)<roadHalfWidth(s)+1.6+margin)return false;
  }
 }

 return true;
}

function vrBuildBridgeTowers(b,steelMat,cableMat){
 const sA=b.s0+b.ramp*b.len;
 const sB=b.s1-b.ramp*b.len;
 const w=roadHalfWidth((sA+sB)*.5);
 const rise=max(16,b.lift*.85);

 for(const s of [sA,sB]){
  const top=point(s,0,0);
  const a=heading(s);

  for(const side of [-1,1]){
   const lat=side*(w+1.95);

   const leg=box(
    world,steelMat,
    top.x+cos(a)*lat,top.y+rise*.5-1,top.z+sin(a)*lat,
    1.5,rise+2,1.9
   );
   leg.rotation.y=-a;
  }

  const upper=box(world,steelMat,top.x,top.y+rise*.74,top.z,w*2+5.4,1.3,1.5);
  upper.rotation.y=-a;

  const lower=box(world,steelMat,top.x,top.y+rise*.34,top.z,w*2+5.4,1.0,1.3);
  lower.rotation.y=-a;
 }

 const sag=u=>rise*(.3+.7*(2*u-1)*(2*u-1));

 for(const side of [-1,1]){
  const lat=side*(w+1.95);

  const main=[];
  for(let i=0;i<=24;i++){
   const u=i/24;
   main.push(point(lerp(sA,sB,u),lat,sag(u)));
  }

  const anchors=[
   point(b.s0+6,side*(w+1.2),.9),
   point(sA,lat,rise),
   ...main,
   point(sB,lat,rise),
   point(b.s1-6,side*(w+1.2),.9)
  ];

  const cable=new T.TubeGeometry(
   new T.CatmullRomCurve3(anchors),
   64,.16,6,false
  );

  addMesh(world,cable,cableMat);

  for(let s=sA+16;s<sB-10;s+=16){
   const u=(s-sA)/(sB-sA);
   const y=sag(u);
   if(y<1.6)continue;

   const top=point(s,lat,y);
   box(world,cableMat,top.x,top.y-y*.5,top.z,.14,y,.14);
  }
 }
}

function vrBuildBridges(){
 if(!vrBridges.length)return;

 const deckMat=standard(0x3a475b,.86,.12);
 const pierMat=standard(0x313b4b,.9,.08);
 const steelMat=standard(0x8fa3bd,.34,.78);
 const cableMat=standard(0xc9d6e6,.3,.82);

 for(const b of vrBridges){
  const inBridge=i=>{
   const s=i*STEP;
   return s>=b.s0&&s<=b.s1;
  };

  // Deck slab under the asphalt.
  strip(
   s=>-roadHalfWidth(s)-1.6,
   s=>roadHalfWidth(s)+1.6,
   -.62,deckMat,inBridge,2
  );

  // Fascia on both edges.
  for(const side of [-1,1]){
   const p=[];

   for(let i=0;i<sampleCount;i++){
    const s=i*STEP;
    if(s<b.s0||s>b.s1)continue;

    const s2=(i+1)*STEP;
    const e1=side*(roadHalfWidth(s)+1.55);
    const e2=side*(roadHalfWidth(s2)+1.55);

    const A=point(s,e1,-.66),B=point(s2,e2,-.66);
    const C=point(s2,e2,.05),D=point(s,e1,.05);

    for(const q of [A,B,C,A,C,D])p.push(q.x,q.y,q.z);
   }

   if(!p.length)continue;

   const g=new T.BufferGeometry();
   g.setAttribute("position",new T.Float32BufferAttribute(p,3));
   g.computeVertexNormals();
   deckMat.side=T.DoubleSide;
   addMesh(world,g,deckMat);
  }

  // Twin piers down to the terrain the span is crossing.
  for(let s=b.s0+16;s<=b.s1-16;s+=34){
   const lift=vrBridgeLift(s,b);
   if(lift<3.4)continue;

   const w=roadHalfWidth(s);
   const ground=vrBasePointAt(s,0,0);

   for(const side of [-1,1]){
    const top=point(s,side*w*.6,-.66);
    const h=top.y-(ground.y-3);
    if(h<2)continue;

    const pier=box(world,pierMat,top.x,top.y-h*.5,top.z,2.2,h,2.8);
    pier.rotation.y=-heading(s);
   }

   const mid=point(s,0,-.95);
   const beam=box(world,pierMat,mid.x,mid.y,mid.z,w*1.5,.9,3.1);
   beam.rotation.y=-heading(s);
  }

  if(b.tower)vrBuildBridgeTowers(b,steelMat,cableMat);
 }
}

/* ======================= STUNT PLANNING ======================= */`
);

patch(
  "bridge-plan-call",
  `  cell.push(p);
 }
}`,
  `  cell.push(p);
 }

 // Elevated spans are planned last: they need the base centreline to check
 // that a span never crosses another part of the circuit.
 vrPlanBridges();
 vrApplyBridgeGeometry(df);
}`
);

patch(
  "bridge-build-call",
  ` makeRoad();
 vrBuildSplitRoutes();`,
  ` makeRoad();
 vrBuildBridges();
 vrBuildSplitRoutes();`
);

patch(
  "bridge-gear-avoid",
  ` const usable=s=>
  s>120&&s<L-88&&
  !vrZoneAt(s)&&
  !vrSplitAt(s)&&
  !vrTunnelAt(s);`,
  ` const usable=s=>
  s>120&&s<L-88&&
  !vrZoneAt(s)&&
  !vrSplitAt(s)&&
  !vrTunnelAt(s)&&
  !vrBridgeAt(s);`
);

patch(
  "bridge-signs",
  ` for(const z of vrTunnels){
  vrAddStuntSign(z,"TUNNEL","LIGHTS ON","#bfe9ff");
 }`,
  ` for(const z of vrTunnels){
  vrAddStuntSign(z,"TUNNEL","LIGHTS ON","#bfe9ff");
 }

 for(const b of vrBridges){
  vrAddStuntSign(
   b,"SKY BRIDGE",
   b.tower?"SUSPENSION SPAN":"ELEVATED DECK",
   "#9fd8ff"
  );
 }`
);

patch(
  "bridge-scenery-tower",
  `  const width=footprint;
  const depth=footprint*(.7+random()*.47);`,
  `  const width=footprint;
  const depth=footprint*(.7+random()*.47);

  // Keep towers out of the deck corridor of an elevated bridge.
  if(!vrClearOfBridge(base.x,base.z,max(width,depth)*.5+2))return;`
);

patch(
  "bridge-scenery-props",
  `  const p=point(s,lat);
  if(abs(lat)>roadHalfWidth(s)+1.5){
   if(!vrClearOfRoad(p.x,p.z,margin))return null;`,
  `  const p=point(s,lat);
  if(abs(lat)>roadHalfWidth(s)+1.5){
   if(!vrClearOfRoad(p.x,p.z,margin))return null;
   if(!vrClearOfBridge(p.x,p.z,margin))return null;`
);

/* ------------------------------------------------------------------ */
/* 4. MORE VEHICLES                                                    */
/* ------------------------------------------------------------------ */

patch(
  "vehicle-count",
  `const saveKey="voltRushWorldTourSave1";`,
  `const VR_VEHICLE_COUNT=9;

const saveKey="voltRushWorldTourSave1";`
);

patch(
  "save-owned-default",
  ` owned:[true,false,false],`,
  ` owned:[true,false,false,false,false,false,false,false,false],`
);

patch(
  "save-migrate-owned",
  ` if(!Array.isArray(save.owned)||save.owned.length<3){
  save.owned=[true,false,false];
 }else{
  save.owned[0]=true;
 }`,
  ` if(!Array.isArray(save.owned))save.owned=[];
 while(save.owned.length<VR_VEHICLE_COUNT)save.owned.push(false);
 save.owned[0]=true;`
);

patch(
  "save-car-clamp",
  ` save.car=clamp(Number(save.car)||0,0,2);`,
  ` save.car=clamp(Number(save.car)||0,0,VR_VEHICLE_COUNT-1);`
);

patch(
  "carindex-clamp",
  `let carIndex=clamp(save.car|0,0,2);`,
  `let carIndex=clamp(save.car|0,0,VR_VEHICLE_COUNT-1);`
);

patch(
  "vehicles-append",
  ` {
  name:"ZENITH X",
  class:"S+",
  price:8500,
  speed:99,
  acceleration:24,
  grip:1.12,
  width:1.045,
  height:.86,
  length:1.09,
  spoiler:3
 }
];`,
  ` {
  name:"ZENITH X",
  class:"S+",
  price:8500,
  speed:99,
  acceleration:24,
  grip:1.12,
  width:1.045,
  height:.86,
  length:1.09,
  spoiler:3
 },
 {
  name:"KURO RS",
  class:"C",
  price:900,
  speed:78,
  acceleration:17,
  grip:1.10,
  width:.98,
  height:1.02,
  length:.92,
  spoiler:1,
  kit:{
   kind:"hatch",
   halfLen:1.98,halfW:.95,bodyTop:.80,crown:.12,ride:.19,
   noseDrop:.20,tailDrop:.03,noseTaper:.24,tailTaper:.06,
   cabinZ0:-.50,cabinZ1:1.72,cabinH:1.34,cabinW:.82,cabinBase:.82,
   cabinRise:.22,cabinFall:.20,
   wheelZ:1.26,wheelR:.34,track:.95
  }
 },
 {
  name:"TITAN HAULER",
  class:"C",
  price:1200,
  speed:76,
  acceleration:16.5,
  grip:1.06,
  width:1.06,
  height:1.10,
  length:1.08,
  spoiler:0,
  kit:{
   kind:"pickup",
   halfLen:2.42,halfW:1.05,bodyTop:.96,crown:.10,ride:.32,
   noseDrop:.12,tailDrop:.02,noseTaper:.16,tailTaper:.05,
   cabinZ0:-.55,cabinZ1:.62,cabinH:1.56,cabinW:.90,cabinBase:.98,
   cabinRise:.16,cabinFall:.14,
   wheelZ:1.50,wheelR:.44,track:1.05
  }
 },
 {
  name:"NOMAD 4X4",
  class:"B",
  price:1500,
  speed:80,
  acceleration:17.5,
  grip:1.16,
  width:1.06,
  height:1.12,
  length:1.02,
  spoiler:0,
  kit:{
   kind:"offroad",
   halfLen:2.20,halfW:1.04,bodyTop:.98,crown:.10,ride:.34,
   noseDrop:.10,tailDrop:.03,noseTaper:.14,tailTaper:.08,
   cabinZ0:-.60,cabinZ1:1.72,cabinH:1.62,cabinW:.92,cabinBase:1.00,
   cabinRise:.14,cabinFall:.16,
   wheelZ:1.36,wheelR:.46,track:1.04
  }
 },
 {
  name:"STRATOS V8",
  class:"B",
  price:2200,
  speed:88,
  acceleration:20.5,
  grip:1.00,
  width:1.02,
  height:1,
  length:1.06,
  spoiler:1,
  kit:{
   kind:"muscle",
   halfLen:2.34,halfW:1.00,bodyTop:.82,crown:.13,ride:.20,
   noseDrop:.24,tailDrop:.08,noseTaper:.26,tailTaper:.14,
   cabinZ0:-.42,cabinZ1:1.02,cabinH:1.26,cabinW:.78,cabinBase:.80,
   cabinRise:.24,cabinFall:.30,
   wheelZ:1.42,wheelR:.38,track:1.00
  }
 },
 {
  name:"APEX F1",
  class:"S",
  price:12000,
  speed:104,
  acceleration:26,
  grip:1.22,
  width:.95,
  height:.90,
  length:1.10,
  spoiler:3,
  kit:{
   kind:"formula",
   halfLen:2.50,halfW:.62,bodyTop:.62,crown:.16,ride:.14,
   noseDrop:.30,tailDrop:.02,noseTaper:.55,tailTaper:.20,
   cabinZ0:-.35,cabinZ1:.70,cabinH:.98,cabinW:.40,cabinBase:.62,
   cabinRise:.30,cabinFall:.40,
   wheelZ:1.52,wheelR:.36,track:1.05
  }
 },
 {
  name:"SPECTRE EV",
  class:"S+",
  price:16000,
  speed:108,
  acceleration:27,
  grip:1.16,
  width:1.06,
  height:.84,
  length:1.10,
  spoiler:3,
  kit:{
   kind:"hyper",
   halfLen:2.38,halfW:1.07,bodyTop:.70,crown:.16,ride:.15,
   noseDrop:.26,tailDrop:.06,noseTaper:.34,tailTaper:.20,
   cabinZ0:-.95,cabinZ1:.75,cabinH:1.08,cabinW:.70,cabinBase:.68,
   cabinRise:.30,cabinFall:.42,
   wheelZ:1.42,wheelR:.37,track:1.06
  }
 }
];`
);

patch(
  "makecar-dispatch",
  `function makeCar(index,color,detailed=false){
 const carSpec=vehicles[index];`,
  `function makeCar(index,color,detailed=false){
 const carSpec=vehicles[index];

 if(carSpec&&carSpec.kit)return makeKitCar(index,color,detailed);`
);

patch(
  "kitcar-code",
  `function animateCar(car,data,own=false){`,
  snippet("kit-car.js") + `
function animateCar(car,data,own=false){`
);

patch(
  "enemy-variety",
  `  const model=makeCar(
   i%3,enemyColors[i],false
  );`,
  `  const model=makeCar(
   i%vehicles.length,enemyColors[i],false
  );`
);

patch(
  "menu-bars",
  ` $("topBar").style.width=spec.speed+"%";
 $("accBar").style.width=spec.acceleration/25*100+"%";
 $("gripBar").style.width=spec.grip*80+"%";`,
  ` $("topBar").style.width=spec.speed/110*100+"%";
 $("accBar").style.width=spec.acceleration/28*100+"%";
 $("gripBar").style.width=min(100,spec.grip*80)+"%";`
);

/* ------------------------------------------------------------------ */
/* 5. LANES — lane discipline, oncoming traffic, lane gates             */
/* ------------------------------------------------------------------ */

patchRange(
  "traffic-lanes",
  `function createTraffic(){`,
  `function createEnemies(){`,
  snippet("traffic.js")
);

patch(
  "traffic-signal-material",
  `  head:basic(0xf4f9ff),
  tail:basic(0xff3d45)
 };`,
  `  head:basic(0xf4f9ff),
  tail:basic(0xff3d45),
  signal:basic(0xffa21f)
 };`
);

patch(
  "traffic-blinkers",
  `  const tail=new T.Mesh(a.geo,a.tail);
  tail.scale.set(.42,.11,.08);
  tail.position.set(side*.55,.58,1.78);
  group.add(tail);
 }

 return group;
}`,
  `  const tail=new T.Mesh(a.geo,a.tail);
  tail.scale.set(.42,.11,.08);
  tail.position.set(side*.55,.58,1.78);
  group.add(tail);
 }

 const blink=[];

 for(const side of [-1,1]){
  const lamp=new T.Mesh(a.geo,a.signal);
  lamp.scale.set(.16,.13,.08);
  lamp.position.set(side*.9,.58,1.76);
  lamp.visible=false;
  group.add(lamp);
  blink.push(lamp);
 }

 group.userData.blink=blink;

 return group;
}`
);

patch(
  "gate-plan",
  ` vrGear.sort((a,b)=>a.s-b.s);`,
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

 vrGear.sort((a,b)=>a.s-b.s);`
);

patch(
  "gate-build",
  `   g.mesh=mesh;
   g.lamp=lamp;
   g.baseY=p.y;
  }
 }

 vrGearBuilt=true;`,
  `   g.mesh=mesh;
   g.lamp=lamp;
   g.baseY=p.y;
  }else if(g.type==="gate"){
   const mat=new T.MeshStandardMaterial({
    map:vrHazardTexture(),
    roughness:.5,
    metalness:.16,
    emissive:0xff7a1c,
    emissiveIntensity:.26
   });

   const mesh=addMesh(
    world,
    new T.BoxGeometry(g.w||3,1.2,.42),
    mat
   );

   const p=point(g.s,g.x,.62);
   mesh.position.copy(p);
   mesh.rotation.y=-heading(g.s);

   const lamp=new T.Mesh(
    new T.BoxGeometry(g.w||3,.1,.48),
    basic(0xff5a2a)
   );
   lamp.position.y=.6;
   mesh.add(lamp);

   g.mesh=mesh;
   g.baseY=p.y;
  }
 }

 vrGearBuilt=true;`
);

patch(
  "gate-update",
  `    announce("MOVING HAZARD",.72,"#ffab3d");
   }
  }
 }
}`,
  `    announce("MOVING HAZARD",.72,"#ffab3d");
   }
  }else if(g.type==="gate"){
   g.cd=max(0,g.cd-dt);

   if(g.cd<=0&&
      abs(vrWrapDelta(s,g.s,L))<1.7&&
      abs(x-g.x)<(g.w||3)*.5+.55){
    g.cd=1.6;
    crash(.78);
    player.v*=.72;
    announce("LANE GATE",.72,"#ff7a3d");
   }
  }
 }
}`
);

patch(
  "gate-ai",
  `  const wLim=roadHalfWidth(a.s);
  const laneMax=max(2.2,wLim-1.65);`,
  `  // Steer around closed lanes.
  for(const g of vrGear){
   if(g.type!=="gate")continue;
   const d=vrWrapDelta(g.s,a.s,track.length);
   if(d>0&&d<36&&abs(a.x-g.x)<(g.w||3)*.5+1.4){
    lane+=a.x>=g.x?3.6:-3.6;
   }
  }

  const wLim=roadHalfWidth(a.s);
  const laneMax=max(2.2,wLim-1.65);`
);

/* ------------------------------------------------------------------ */
/* 6. PACKAGING — version, download-by-click                           */
/* ------------------------------------------------------------------ */

patch(
  "title",
  `<title>VOLT RUSH — WORLD TOUR 3.2</title>`,
  `<title>VOLT RUSH — WORLD TOUR 4.0</title>`
);

patch(
  "menu-version",
  ` subtitle.textContent="WORLD TOUR / 3.2";`,
  ` subtitle.textContent="WORLD TOUR / 4.0";`
);

patch(
  "export-button-label",
  `<button class="smallBtn" id="export">↓ OFFLINE</button>`,
  `<button class="smallBtn" id="export">↓ DOWNLOAD GAME</button>`
);

/* The export button now always hands over the complete, current game as one
   self-contained HTML file — not only when the build still has to inline
   Three.js. */
patchRange(
  "export-download",
  `$("export").onclick=async()=>{`,
  `/* ======================= KEYBOARD + TOUCH ======================= */`,
  `$("export").onclick=async()=>{
 const button=$("export");

 try{
  button.textContent="PACKING…";

  let html=originalHTML;

  if(!LIB.startsWith("data:")){
   const response=await fetch(LIB);

   if(!response.ok)throw new Error("Download failed");

   const source=await response.text();

   // Preserve the dependency's original source and license notice.
   const bytes=new TextEncoder().encode(source);

   let binary="";

   for(let i=0;i<bytes.length;i+=16384){
    binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
   }

   const dataURL="data:text/javascript;base64,"+btoa(binary);

   html=originalHTML.replace(LIB,()=>dataURL);
  }

  const blob=new Blob([html],{type:"text/html;charset=utf-8"});
  const url=URL.createObjectURL(blob);

  const a=document.createElement("a");
  a.href=url;
  a.download="Volt-Rush-World-Tour-4.0.html";

  document.body.appendChild(a);
  a.click();
  a.remove();

  setTimeout(()=>URL.revokeObjectURL(url),30000);

  button.textContent="✓ DOWNLOADED";

 }catch(e){
  console.error(e);
  button.textContent="RETRY DOWNLOAD";
 }
};

`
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
