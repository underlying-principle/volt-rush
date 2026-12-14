#!/usr/bin/env node
/* VOLT RUSH 3.0 — verified patch application against World Tour 2.0 (commit 91e1d8a).
   Every anchor and slice boundary is asserted to occur exactly once before any change is written.
   Usage: node tools/apply-volt-rush-3.js [--dry] [path/to/index.html]
*/
const fs = require("fs");
const path = require("path");

const argTarget = process.argv.slice(2).find(a => !a.startsWith("-"));
const target = argTarget ? path.resolve(argTarget) : path.join(__dirname, "..", "index.html");
const dry = process.argv.includes("--dry");

let source = fs.readFileSync(target, "utf8");
const patches = [];

function patch(name, find, replace) {
  const count = source.split(find).length - 1;
  if (count !== 1) {
    console.error(`ANCHOR FAILURE [${name}]: expected 1 occurrence, found ${count}`);
    process.exit(1);
  }
  source = source.replace(find, () => replace);
  patches.push(name);
}

function patchRange(name, startAnchor, endAnchor, replace) {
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
/* 1. TITLE, CSS, FINISH & PERF MARKUP                                */
/* ------------------------------------------------------------------ */

patch(
  "title",
  "<title>VOLT RUSH — WORLD TOUR 2.0</title>",
  "<title>VOLT RUSH — WORLD TOUR 3.0</title>"
);

patch(
  "finish + perf css",
  `#fps{
 display:none!important
}`,
  `#finish .primary#nextCircuit{
 position:relative;
 overflow:hidden;
 background:linear-gradient(90deg,#00e5ff,#7bffab);
 color:#02121c;
 font-weight:900;
 letter-spacing:1.2px;
 box-shadow:0 0 22px #00e5ff55
}

#finish .primary#nextCircuit.hide{
 display:none
}

#nextRing{
 position:absolute;
 left:0;
 bottom:0;
 height:4px;
 width:0%;
 background:#02121c99;
 transition:none
}

#vrPerf{
 position:fixed;
 left:12px;
 bottom:12px;
 z-index:90;
 display:none;
 padding:8px 10px;
 font:10px/1.55 ui-monospace,Menlo,Consolas,monospace;
 color:#bdf5ff;
 background:#04101ccc;
 border:1px solid #1de9ff44;
 border-radius:8px;
 white-space:pre;
 pointer-events:none
}

body.vrShowPerf #vrPerf{
 display:block
}

#fps{
 display:none!important
}`
);

patch(
  "finish actions markup",
  `  <div id="results"></div>
  <button class="primary" id="again">RACE AGAIN</button>
  <button class="secondary" id="garage">GARAGE</button>`,
  `  <div id="results"></div>
  <button class="primary" id="nextCircuit">NEXT CIRCUIT<span id="nextRing"></span></button>
  <button class="primary" id="again">RACE AGAIN</button>
  <button class="secondary" id="garage">GARAGE</button>`
);

patch(
  "perf markup",
  `<div id="fps"></div>`,
  `<div id="fps"></div>
<div id="vrPerf"></div>`
);

/* ------------------------------------------------------------------ */
/* 2. SAVE SCHEMA V3 & MIGRATION                                      */
/* ------------------------------------------------------------------ */

patch(
  "save schema",
  `let save={
 credits:0,
 owned:[true,false,false],
 paint:"#08d9ef",
 car:0,
 records:{}
};

try{
 const stored=JSON.parse(localStorage.getItem(saveKey)||"null");
 if(stored)save={...save,...stored};
}catch(e){}`,
  `let save={
 credits:0,
 owned:[true,false,false],
 paint:"#08d9ef",
 car:0,
 records:{},
 completed:{},
 bestPos:{},
 unlocked:0,
 worldTourDone:false,
 autoNext:false,
 showPerf:false,
 version:3
};

/* Save schema 3.0: explicit version + forward migration from 1.0/2.0. */
function vrMigrateSave(stored){
 if(!stored||typeof stored!=="object")return;
 const prevVer=Number(stored.version)||2;
 save={...save,...stored};
 if(!save.records||typeof save.records!=="object")save.records={};
 if(!save.completed||typeof save.completed!=="object")save.completed={};
 if(!save.bestPos||typeof save.bestPos!=="object")save.bestPos={};
 if(!Array.isArray(save.owned)||save.owned.length<3){
  save.owned=[true,false,false];
 }else{
  save.owned[0]=true;
 }
 save.credits=max(0,Number(save.credits)||0);
 save.car=clamp(Number(save.car)||0,0,2);
 save.unlocked=Number(save.unlocked)||0;
 save.worldTourDone=!!save.worldTourDone;
 save.autoNext=!!save.autoNext;
 save.showPerf=!!save.showPerf;
 if(prevVer<3){
  // Preserve progression for returning 2.0 players who already hold records
  for(const k of Object.keys(save.records)){
   const idx=Number(k.split("-")[0]);
   if(Number.isInteger(idx)&&idx>=0&&idx<12){
    save.completed[idx]=true;
    save.unlocked=max(save.unlocked,min(11,idx+1));
   }
  }
 }
 save.unlocked=clamp(save.unlocked,0,11);
 save.version=3;
 persist();
}

try{
 const stored=JSON.parse(localStorage.getItem(saveKey)||"null");
 vrMigrateSave(stored);
}catch(e){}`
);

/* ------------------------------------------------------------------ */
/* 3. PLAYER STATE, CAMERA NEAR, SHADOW BOX, GOVERNOR STATE           */
/* ------------------------------------------------------------------ */

patch(
  "player interpolation fields",
  `const player={
 s:0,x:0,v:0,vx:0,
 steering:0,nitro:100,
 lap:1,rank:10,
 drift:false,boost:false,
 brake:false,cooldown:0,
 yaw:0,wheel:0
};`,
  `const player={
 s:0,x:0,v:0,vx:0,
 prevS:0,prevX:0,prevYaw:0,prevWheel:0,prevVx:0,
 pitch:0,roll:0,bodyRoll:0,
 steering:0,nitro:100,
 lap:1,rank:10,
 drift:false,boost:false,
 brake:false,cooldown:0,
 yaw:0,wheel:0
};`
);

patch(
  "camera near and shadow frustum",
  `const camera=new T.PerspectiveCamera(58,1,.075,1500);
const world=new T.Group();
const garageGroup=new T.Group();

scene.add(world,garageGroup);

const hemi=new T.HemisphereLight(0xbad7ff,0x423349,1.75);
scene.add(hemi);

const sun=new T.DirectionalLight(0xffddbb,3);
sun.castShadow=true;
sun.shadow.mapSize.set(1536,1536);

Object.assign(sun.shadow.camera,{
 left:-26,right:26,
 top:26,bottom:-26,
 near:1,far:145
});`,
  `const camera=new T.PerspectiveCamera(58,1,.22,1500);
const world=new T.Group();
const garageGroup=new T.Group();

scene.add(world,garageGroup);

const hemi=new T.HemisphereLight(0xbad7ff,0x423349,1.75);
scene.add(hemi);

const sun=new T.DirectionalLight(0xffddbb,3);
sun.castShadow=true;
sun.shadow.mapSize.set(1536,1536);

Object.assign(sun.shadow.camera,{
 left:-26,right:26,
 top:26,bottom:-26,
 near:12,far:96
});`
);

patch(
  "resize with governor",
  `let dpr=1;
let W=innerWidth,H=innerHeight;

function resize(){
 W=innerWidth;
 H=innerHeight;
 camera.aspect=W/H;
 camera.updateProjectionMatrix();

 const target=quality===1?.82:
  quality===2?min(devicePixelRatio||1,1.85):
  min(devicePixelRatio||1,1.4);

 dpr=target;
 renderer.setPixelRatio(dpr);
 renderer.setSize(W,H,false);
 renderer.shadowMap.enabled=quality!==1;
}`,
  `let dpr=1;
let W=innerWidth,H=innerHeight;
const vrDprLadder=[1.4,1.2,1.0,.85,.72];
let vrGovStep=0;
let vrAdaptiveShadows=true;

function vrApplyQuality(){
 const maxDpr=min(devicePixelRatio||1,1.4);
 if(quality===1){
  dpr=.82;
  renderer.shadowMap.enabled=false;
 }else if(quality===2){
  dpr=min(devicePixelRatio||1,1.85);
  renderer.shadowMap.enabled=true;
 }else{
  const stepDpr=vrDprLadder[clamp(vrGovStep,0,vrDprLadder.length-1)];
  dpr=min(maxDpr,stepDpr);
  renderer.shadowMap.enabled=vrAdaptiveShadows;
 }
 renderer.setPixelRatio(dpr);
 renderer.setSize(W,H,false);
}

function resize(){
 W=innerWidth;
 H=innerHeight;
 camera.aspect=W/H;
 camera.updateProjectionMatrix();
 vrApplyQuality();
}`
);

/* ------------------------------------------------------------------ */
/* 4. ANIMATE CAR + REMOVE CAR (BODY ROLL & CLONED MATERIAL DISPOSAL) */
/* ------------------------------------------------------------------ */

patch(
  "animateCar and removeCar",
  `function animateCar(car,data,own=false){
 const c=car.userData.car;

 for(const w of c.wheels){
  w.wheel.rotation.x=-data.wheel;
  w.pivot.rotation.y=w.front?
   -(data.steering||0)*.31:0;
 }

 c.body.rotation.z=own?
  clamp(-data.vx*.007,-.07,.07):0;

 c.body.rotation.x=own?
  (data.brake?-.024:data.boost?.018:0):0;`,
  `function animateCar(car,data,own=false){
 const c=car.userData.car;
 const wAng=mod(data.wheel,TAU);

 for(const w of c.wheels){
  w.wheel.rotation.x=-wAng;
  w.pivot.rotation.y=w.front?
   -(data.steering||0)*.31:0;
 }

 const bRoll=data.bodyRoll!==undefined?data.bodyRoll:clamp(-(data.vx||0)*.007,-.07,.07);
 c.body.rotation.z=bRoll;

 c.body.rotation.x=own?
  (data.brake?-.024:data.boost?.018:0):0;`
);

patch(
  "removeCar clonedMats disposal",
  ` for(const flame of c.flames){
  flame.traverse(o=>{
   if(o.geometry)o.geometry.dispose();
   if(o.material&&o.material!==material.white)o.material.dispose();
  });
 }
}`,
  ` for(const flame of c.flames){
  flame.traverse(o=>{
   if(o.geometry)o.geometry.dispose();
   if(o.material&&o.material!==material.white)o.material.dispose();
  });
 }

 if(car.userData.clonedMats){
  for(const m of car.userData.clonedMats)m.dispose();
 }
}`
);

/* ------------------------------------------------------------------ */
/* 5. TRACK GEOMETRY, VARIABLE ROAD, SIGNS, DISPOSEWORLD              */
/* ------------------------------------------------------------------ */

patchRange(
  "track geometry and road",
  "const ROAD=8;",
  "function makeSigns(){",
  "const ROAD=8;\nconst STEP=4;\nconst FINE_STEP=1;\nlet samples=[];\nlet sampleCount=0;\nlet fineSamples=[];\nlet fineCount=0;\nlet mapBounds;\nlet rain=null;\n\n/* VOLT RUSH 3.0 — explicit segment specifications for circuits 02..12.\n   Circuit 01 (Neon Metropolitan) keeps its frozen sinusoidal layout. */\nconst vrSegmentSpecs=[{\"idx\":1,\"flyoverSegIdx\":10,\"segs\":[{\"type\":\"straight\",\"length\":55,\"elevation\":0,\"bank\":0,\"width\":9},{\"type\":\"straight\",\"length\":122.498,\"elevation\":6.33,\"bank\":0,\"width\":9},{\"type\":\"corner\",\"length\":309.241,\"elevation\":0.08,\"bank\":1.61,\"width\":8.33,\"direction\":\"left\",\"radius\":140.24},{\"type\":\"straight\",\"length\":137.093,\"elevation\":-2.45,\"bank\":0,\"width\":9},{\"type\":\"corner\",\"length\":110.716,\"elevation\":-1.74,\"bank\":1.49,\"width\":8.71,\"direction\":\"right\",\"radius\":155.202},{\"type\":\"straight\",\"length\":110.283,\"elevation\":-1.04,\"bank\":0,\"width\":9},{\"type\":\"corner\",\"length\":389.357,\"elevation\":-0.98,\"bank\":1.53,\"width\":8.58,\"direction\":\"left\",\"radius\":149.992},{\"type\":\"straight\",\"length\":194.806,\"elevation\":-2.95,\"bank\":0,\"width\":9},{\"type\":\"corner\",\"length\":277.421,\"elevation\":-5.25,\"bank\":2.26,\"width\":7.82,\"direction\":\"left\",\"radius\":119.993},{\"type\":\"straight\",\"length\":618.663,\"elevation\":19.5,\"bank\":0,\"width\":9},{\"type\":\"straight\",\"length\":95.022,\"elevation\":-8.53,\"bank\":0,\"width\":9},{\"type\":\"corner\",\"length\":273.508,\"elevation\":-6.14,\"bank\":2.23,\"width\":7.89,\"direction\":\"right\",\"radius\":122.849},{\"type\":\"straight\",\"length\":121.685,\"elevation\":-1.72,\"bank\":0,\"width\":9},{\"type\":\"corner\",\"length\":98.917,\"elevation\":-1.54,\"bank\":1.47,\"width\":8.79,\"direction\":\"left\",\"radius\":158.515},{\"type\":\"straight\",\"length\":140.498,\"elevation\":-1.24,\"bank\":0,\"width\":9},{\"type\":\"corner\",\"length\":414.416,\"elevation\":10.59,\"bank\":1.43,\"width\":8.92,\"direction\":\"right\",\"radius\":163.411},{\"type\":\"straight\",\"length\":97.604,\"elevation\":3.92,\"bank\":0,\"width\":9},{\"type\":\"corner\",\"length\":295.596,\"elevation\":1.16,\"bank\":1.68,\"width\":8.09,\"direction\":\"right\",\"radius\":130.729},{\"type\":\"straight\",\"length\":537.677,\"elevation\":-8,\"bank\":0,\"width\":9}]},{\"idx\":2,\"flyoverSegIdx\":12,\"segs\":[{\"type\":\"straight\",\"length\":55,\"elevation\":0,\"bank\":0,\"width\":8.9},{\"type\":\"straight\",\"length\":65.254,\"elevation\":1.4,\"bank\":0,\"width\":8.9},{\"type\":\"corner\",\"length\":306.058,\"elevation\":8.45,\"bank\":1.4,\"width\":8.9,\"direction\":\"left\",\"radius\":186.999},{\"type\":\"straight\",\"length\":302.95,\"elevation\":-6.68,\"bank\":0,\"width\":8.9},{\"type\":\"corner\",\"length\":294.884,\"elevation\":-2.02,\"bank\":1.83,\"width\":8.06,\"direction\":\"left\",\"radius\":149.599},{\"type\":\"straight\",\"length\":16.607,\"elevation\":0,\"bank\":0,\"width\":8.9},{\"type\":\"corner\",\"length\":68.202,\"elevation\":-0.03,\"bank\":3.1,\"width\":6.9,\"direction\":\"right\",\"radius\":104.309},{\"type\":\"straight\",\"length\":15.15,\"elevation\":-0.03,\"bank\":0,\"width\":8.9},{\"type\":\"corner\",\"length\":364.148,\"elevation\":-6.61,\"bank\":1.4,\"width\":8.9,\"direction\":\"left\",\"radius\":192.225},{\"type\":\"straight\",\"length\":15.191,\"elevation\":-0.48,\"bank\":0,\"width\":8.9},{\"type\":\"corner\",\"length\":259.186,\"elevation\":-5.99,\"bank\":1.78,\"width\":8.16,\"direction\":\"left\",\"radius\":153.78},{\"type\":\"straight\",\"length\":575.483,\"elevation\":24,\"bank\":0,\"width\":8.9},{\"type\":\"straight\",\"length\":37.288,\"elevation\":-2.11,\"bank\":0,\"width\":8.9},{\"type\":\"corner\",\"length\":348.299,\"elevation\":-14.11,\"bank\":1.4,\"width\":8.9,\"direction\":\"right\",\"radius\":199.947},{\"type\":\"straight\",\"length\":324.096,\"elevation\":-5.92,\"bank\":0,\"width\":8.9},{\"type\":\"corner\",\"length\":306.611,\"elevation\":2.11,\"bank\":1.7,\"width\":8.32,\"direction\":\"right\",\"radius\":159.958},{\"type\":\"straight\",\"length\":11.87,\"elevation\":0.39,\"bank\":0,\"width\":8.9},{\"type\":\"corner\",\"length\":70.143,\"elevation\":2.74,\"bank\":3.1,\"width\":6.9,\"direction\":\"left\",\"radius\":104.309},{\"type\":\"straight\",\"length\":16.891,\"elevation\":0.76,\"bank\":0,\"width\":8.9},{\"type\":\"corner\",\"length\":322.759,\"elevation\":15.55,\"bank\":1.4,\"width\":8.9,\"direction\":\"right\",\"radius\":185.468},{\"type\":\"straight\",\"length\":12.721,\"elevation\":0.44,\"bank\":0,\"width\":8.9},{\"type\":\"corner\",\"length\":268.146,\"elevation\":0.14,\"bank\":1.85,\"width\":8.03,\"direction\":\"right\",\"radius\":148.374},{\"type\":\"straight\",\"length\":593.065,\"elevation\":-12,\"bank\":0,\"width\":8.9}]},{\"idx\":3,\"flyoverSegIdx\":14,\"segs\":[{\"type\":\"straight\",\"length\":55,\"elevation\":0,\"bank\":0,\"width\":8.8},{\"type\":\"straight\",\"length\":49.88,\"elevation\":0.38,\"bank\":0,\"width\":8.8},{\"type\":\"corner\",\"length\":306.882,\"elevation\":12.55,\"bank\":1.4,\"width\":8.8,\"direction\":\"left\",\"radius\":168.327},{\"type\":\"straight\",\"length\":397.665,\"elevation\":-10.86,\"bank\":0,\"width\":8.8},{\"type\":\"corner\",\"length\":248.331,\"elevation\":-0.61,\"bank\":1.94,\"width\":8.01,\"direction\":\"left\",\"radius\":134.662},{\"type\":\"straight\",\"length\":13.542,\"elevation\":-0.05,\"bank\":0,\"width\":8.18},{\"type\":\"corner\",\"length\":79.49,\"elevation\":-0.68,\"bank\":1.4,\"width\":8.8,\"direction\":\"right\",\"radius\":167.247},{\"type\":\"straight\",\"length\":9.04,\"elevation\":-0.13,\"bank\":0,\"width\":8.18},{\"type\":\"corner\",\"length\":176.27,\"elevation\":-5.02,\"bank\":3.7,\"width\":6.6,\"direction\":\"left\",\"radius\":91.019},{\"type\":\"straight\",\"length\":9.369,\"elevation\":-0.38,\"bank\":0,\"width\":8.18},{\"type\":\"corner\",\"length\":59.617,\"elevation\":-2.6,\"bank\":1.66,\"width\":8.42,\"direction\":\"right\",\"radius\":147.512},{\"type\":\"straight\",\"length\":7.16,\"elevation\":-0.32,\"bank\":0,\"width\":8.18},{\"type\":\"corner\",\"length\":228.735,\"elevation\":-8.27,\"bank\":1.97,\"width\":7.95,\"direction\":\"left\",\"radius\":132.996},{\"type\":\"straight\",\"length\":570.433,\"elevation\":28.5,\"bank\":0,\"width\":8.8},{\"type\":\"straight\",\"length\":28.503,\"elevation\":-1.39,\"bank\":0,\"width\":8.8},{\"type\":\"corner\",\"length\":328.998,\"elevation\":-15.87,\"bank\":1.4,\"width\":8.8,\"direction\":\"right\",\"radius\":170.41},{\"type\":\"straight\",\"length\":610.396,\"elevation\":-10.12,\"bank\":0,\"width\":8.8},{\"type\":\"corner\",\"length\":231.147,\"elevation\":6.65,\"bank\":1.9,\"width\":8.06,\"direction\":\"right\",\"radius\":136.328},{\"type\":\"straight\",\"length\":9.427,\"elevation\":0.47,\"bank\":0,\"width\":8.18},{\"type\":\"corner\",\"length\":79.584,\"elevation\":4.4,\"bank\":1.4,\"width\":8.8,\"direction\":\"left\",\"radius\":159.652},{\"type\":\"straight\",\"length\":7.134,\"elevation\":0.43,\"bank\":0,\"width\":8.18},{\"type\":\"corner\",\"length\":157.261,\"elevation\":9.74,\"bank\":3.7,\"width\":6.6,\"direction\":\"right\",\"radius\":91.019},{\"type\":\"straight\",\"length\":7.186,\"elevation\":0.44,\"bank\":0,\"width\":8.18},{\"type\":\"corner\",\"length\":82.872,\"elevation\":4.73,\"bank\":1.4,\"width\":8.8,\"direction\":\"left\",\"radius\":160.814},{\"type\":\"straight\",\"length\":7.651,\"elevation\":0.4,\"bank\":0,\"width\":8.18},{\"type\":\"corner\",\"length\":259.201,\"elevation\":3.62,\"bank\":2.19,\"width\":7.64,\"direction\":\"right\",\"radius\":123.184},{\"type\":\"straight\",\"length\":779.228,\"elevation\":-16,\"bank\":0,\"width\":8.8}]},{\"idx\":4,\"flyoverSegIdx\":16,\"segs\":[{\"type\":\"straight\",\"length\":55,\"elevation\":0,\"bank\":0,\"width\":8.75},{\"type\":\"straight\",\"length\":54.312,\"elevation\":0.87,\"bank\":0,\"width\":8.75},{\"type\":\"corner\",\"length\":230.291,\"elevation\":15.79,\"bank\":1.4,\"width\":8.75,\"direction\":\"left\",\"radius\":158.981},{\"type\":\"straight\",\"length\":346.205,\"elevation\":-12.16,\"bank\":0,\"width\":8.75},{\"type\":\"corner\",\"length\":176.13,\"elevation\":-2.62,\"bank\":1.78,\"width\":8.28,\"direction\":\"left\",\"radius\":127.185},{\"type\":\"straight\",\"length\":8.089,\"elevation\":-0.02,\"bank\":0,\"width\":8.06},{\"type\":\"corner\",\"length\":64.607,\"elevation\":-0.04,\"bank\":1.4,\"width\":8.75,\"direction\":\"right\",\"radius\":140.231},{\"type\":\"straight\",\"length\":10.025,\"elevation\":0.01,\"bank\":0,\"width\":8.06},{\"type\":\"corner\",\"length\":233.3,\"elevation\":-2.37,\"bank\":1.4,\"width\":8.75,\"direction\":\"left\",\"radius\":148.857},{\"type\":\"straight\",\"length\":14.335,\"elevation\":-0.43,\"bank\":0,\"width\":8.06},{\"type\":\"corner\",\"length\":183.865,\"elevation\":-8.37,\"bank\":2.05,\"width\":7.94,\"direction\":\"left\",\"radius\":119.086},{\"type\":\"straight\",\"length\":10.256,\"elevation\":-0.56,\"bank\":0,\"width\":8.06},{\"type\":\"corner\",\"length\":74.334,\"elevation\":-3.9,\"bank\":1.71,\"width\":8.37,\"direction\":\"right\",\"radius\":129.366},{\"type\":\"straight\",\"length\":11.736,\"elevation\":-0.57,\"bank\":0,\"width\":8.06},{\"type\":\"corner\",\"length\":165.867,\"elevation\":-4.62,\"bank\":2.07,\"width\":7.92,\"direction\":\"left\",\"radius\":118.415},{\"type\":\"straight\",\"length\":504.142,\"elevation\":31,\"bank\":0,\"width\":8.75},{\"type\":\"straight\",\"length\":31.035,\"elevation\":-1.66,\"bank\":0,\"width\":8.75},{\"type\":\"corner\",\"length\":253.809,\"elevation\":-15.85,\"bank\":1.4,\"width\":8.75,\"direction\":\"right\",\"radius\":151.946},{\"type\":\"straight\",\"length\":469.231,\"elevation\":-11.8,\"bank\":0,\"width\":8.75},{\"type\":\"corner\",\"length\":227.378,\"elevation\":9.93,\"bank\":1.96,\"width\":8.05,\"direction\":\"right\",\"radius\":121.557},{\"type\":\"straight\",\"length\":9.276,\"elevation\":0.74,\"bank\":0,\"width\":8.06},{\"type\":\"corner\",\"length\":53.602,\"elevation\":4.58,\"bank\":1.59,\"width\":8.51,\"direction\":\"left\",\"radius\":132.837},{\"type\":\"straight\",\"length\":11.301,\"elevation\":1.02,\"bank\":0,\"width\":8.06},{\"type\":\"corner\",\"length\":154.014,\"elevation\":13.95,\"bank\":4.3,\"width\":6.3,\"direction\":\"right\",\"radius\":79.226},{\"type\":\"straight\",\"length\":8.001,\"elevation\":0.65,\"bank\":0,\"width\":8.06},{\"type\":\"corner\",\"length\":75.221,\"elevation\":5.33,\"bank\":1.4,\"width\":8.75,\"direction\":\"left\",\"radius\":139.684},{\"type\":\"straight\",\"length\":14.137,\"elevation\":0.12,\"bank\":0,\"width\":8.06},{\"type\":\"corner\",\"length\":225.472,\"elevation\":0,\"bank\":1.77,\"width\":8.29,\"direction\":\"right\",\"radius\":127.591},{\"type\":\"straight\",\"length\":525.031,\"elevation\":-19,\"bank\":0,\"width\":8.75}]},{\"idx\":5,\"flyoverSegIdx\":24,\"segs\":[{\"type\":\"straight\",\"length\":55,\"elevation\":0,\"bank\":0,\"width\":8.8},{\"type\":\"straight\",\"length\":217.823,\"elevation\":16.75,\"bank\":0,\"width\":8.8},{\"type\":\"corner\",\"length\":39.622,\"elevation\":1.1,\"bank\":4.53,\"width\":6.33,\"direction\":\"right\",\"radius\":76.549},{\"type\":\"straight\",\"length\":115.151,\"elevation\":1.72,\"bank\":0,\"width\":7.92},{\"type\":\"corner\",\"length\":240.347,\"elevation\":-2.78,\"bank\":1.95,\"width\":8.16,\"direction\":\"left\",\"radius\":113.162},{\"type\":\"straight\",\"length\":116.978,\"elevation\":-3.35,\"bank\":0,\"width\":7.92},{\"type\":\"corner\",\"length\":94.313,\"elevation\":-2.96,\"bank\":2.72,\"width\":7.28,\"direction\":\"right\",\"radius\":95.549},{\"type\":\"straight\",\"length\":134.872,\"elevation\":-3.87,\"bank\":0,\"width\":7.92},{\"type\":\"corner\",\"length\":235.818,\"elevation\":-3.94,\"bank\":1.4,\"width\":8.8,\"direction\":\"left\",\"radius\":148.89},{\"type\":\"straight\",\"length\":99.643,\"elevation\":-0.5,\"bank\":0,\"width\":7.92},{\"type\":\"corner\",\"length\":158.743,\"elevation\":-0.06,\"bank\":2.08,\"width\":8.02,\"direction\":\"left\",\"radius\":110.289},{\"type\":\"straight\",\"length\":155.507,\"elevation\":-0.35,\"bank\":0,\"width\":8.8},{\"type\":\"corner\",\"length\":55.032,\"elevation\":-0.44,\"bank\":4.9,\"width\":6,\"direction\":\"right\",\"radius\":69.936},{\"type\":\"straight\",\"length\":156.826,\"elevation\":-2.62,\"bank\":0,\"width\":8.8},{\"type\":\"corner\",\"length\":226.913,\"elevation\":-7.38,\"bank\":1.4,\"width\":8.8,\"direction\":\"left\",\"radius\":164.933},{\"type\":\"straight\",\"length\":87.252,\"elevation\":-3.47,\"bank\":0,\"width\":7.92},{\"type\":\"corner\",\"length\":192.1,\"elevation\":-6.88,\"bank\":1.56,\"width\":8.61,\"direction\":\"left\",\"radius\":122.173},{\"type\":\"straight\",\"length\":180.025,\"elevation\":-2.96,\"bank\":0,\"width\":8.8},{\"type\":\"corner\",\"length\":80.859,\"elevation\":0.37,\"bank\":4.29,\"width\":6.55,\"direction\":\"right\",\"radius\":80.986},{\"type\":\"straight\",\"length\":134.129,\"elevation\":3.19,\"bank\":0,\"width\":7.92},{\"type\":\"corner\",\"length\":214.725,\"elevation\":10.82,\"bank\":2.57,\"width\":7.45,\"direction\":\"left\",\"radius\":98.819},{\"type\":\"straight\",\"length\":125.884,\"elevation\":8.14,\"bank\":0,\"width\":7.92},{\"type\":\"corner\",\"length\":58.095,\"elevation\":3.92,\"bank\":3.61,\"width\":7.16,\"direction\":\"right\",\"radius\":93.191},{\"type\":\"straight\",\"length\":182.169,\"elevation\":8.56,\"bank\":0,\"width\":8.8},{\"type\":\"straight\",\"length\":178.082,\"elevation\":-17.52,\"bank\":0,\"width\":8.8},{\"type\":\"corner\",\"length\":68.435,\"elevation\":-0.63,\"bank\":1.56,\"width\":8.62,\"direction\":\"left\",\"radius\":122.313},{\"type\":\"straight\",\"length\":106.905,\"elevation\":-0.49,\"bank\":0,\"width\":7.92},{\"type\":\"corner\",\"length\":247.96,\"elevation\":-3.58,\"bank\":1.76,\"width\":8.39,\"direction\":\"right\",\"radius\":117.695},{\"type\":\"straight\",\"length\":121.107,\"elevation\":-3.04,\"bank\":0,\"width\":7.92},{\"type\":\"corner\",\"length\":76.827,\"elevation\":-2.12,\"bank\":4.46,\"width\":6.4,\"direction\":\"left\",\"radius\":77.882},{\"type\":\"straight\",\"length\":111.95,\"elevation\":-2.92,\"bank\":0,\"width\":7.92},{\"type\":\"corner\",\"length\":243.929,\"elevation\":-2.73,\"bank\":2.37,\"width\":7.69,\"direction\":\"right\",\"radius\":103.629},{\"type\":\"straight\",\"length\":105.35,\"elevation\":1.45,\"bank\":0,\"width\":7.92},{\"type\":\"corner\",\"length\":97.832,\"elevation\":3.04,\"bank\":1.77,\"width\":8.37,\"direction\":\"left\",\"radius\":117.363},{\"type\":\"straight\",\"length\":174.7,\"elevation\":9.1,\"bank\":0,\"width\":8.8},{\"type\":\"corner\",\"length\":155.529,\"elevation\":10.6,\"bank\":2.06,\"width\":8.05,\"direction\":\"right\",\"radius\":110.813},{\"type\":\"straight\",\"length\":157.369,\"elevation\":10.71,\"bank\":0,\"width\":8.8},{\"type\":\"corner\",\"length\":125.008,\"elevation\":6.85,\"bank\":4.23,\"width\":6.61,\"direction\":\"right\",\"radius\":82.083},{\"type\":\"straight\",\"length\":196.131,\"elevation\":0.3,\"bank\":0,\"width\":8.8},{\"type\":\"corner\",\"length\":61.578,\"elevation\":0,\"bank\":4.43,\"width\":6.43,\"direction\":\"left\",\"radius\":78.509},{\"type\":\"straight\",\"length\":131.727,\"elevation\":0,\"bank\":0,\"width\":7.92},{\"type\":\"corner\",\"length\":200.494,\"elevation\":-6.38,\"bank\":4.34,\"width\":6.5,\"direction\":\"right\",\"radius\":80.025},{\"type\":\"straight\",\"length\":89.473,\"elevation\":-5.03,\"bank\":0,\"width\":7.92},{\"type\":\"corner\",\"length\":88.171,\"elevation\":-5.01,\"bank\":2.63,\"width\":7.38,\"direction\":\"left\",\"radius\":97.417},{\"type\":\"straight\",\"length\":213.719,\"elevation\":-10.2,\"bank\":0,\"width\":8.8},{\"type\":\"corner\",\"length\":65.648,\"elevation\":-2.71,\"bank\":1.5,\"width\":8.68,\"direction\":\"right\",\"radius\":123.58},{\"type\":\"straight\",\"length\":124.251,\"elevation\":7.32,\"bank\":0,\"width\":8.8}]},{\"idx\":6,\"flyoverSegIdx\":22,\"segs\":[{\"type\":\"straight\",\"length\":55,\"elevation\":0,\"bank\":0,\"width\":8.65},{\"type\":\"straight\",\"length\":178.834,\"elevation\":19.64,\"bank\":0,\"width\":8.65},{\"type\":\"corner\",\"length\":37.42,\"elevation\":1.28,\"bank\":2.1,\"width\":7.99,\"direction\":\"right\",\"radius\":96.315},{\"type\":\"straight\",\"length\":114.445,\"elevation\":1.38,\"bank\":0,\"width\":7.61},{\"type\":\"corner\",\"length\":203.224,\"elevation\":-5.25,\"bank\":2.25,\"width\":7.85,\"direction\":\"left\",\"radius\":93.823},{\"type\":\"straight\",\"length\":112.554,\"elevation\":-4.93,\"bank\":0,\"width\":7.61},{\"type\":\"corner\",\"length\":82.885,\"elevation\":-3.48,\"bank\":2.59,\"width\":7.52,\"direction\":\"right\",\"radius\":88.167},{\"type\":\"straight\",\"length\":154.699,\"elevation\":-4.61,\"bank\":0,\"width\":8.65},{\"type\":\"corner\",\"length\":137.057,\"elevation\":-1.54,\"bank\":3.88,\"width\":7.1,\"direction\":\"left\",\"radius\":80.859},{\"type\":\"straight\",\"length\":153.191,\"elevation\":-0.1,\"bank\":0,\"width\":8.65},{\"type\":\"corner\",\"length\":89.378,\"elevation\":-0.26,\"bank\":5.5,\"width\":5.9,\"direction\":\"left\",\"radius\":59.895},{\"type\":\"straight\",\"length\":195.179,\"elevation\":-3.85,\"bank\":0,\"width\":8.65},{\"type\":\"corner\",\"length\":54.478,\"elevation\":-2.12,\"bank\":4.98,\"width\":6.28,\"direction\":\"right\",\"radius\":66.577},{\"type\":\"straight\",\"length\":111.938,\"elevation\":-5.54,\"bank\":0,\"width\":7.61},{\"type\":\"corner\",\"length\":209.185,\"elevation\":-11.23,\"bank\":2.76,\"width\":7.35,\"direction\":\"left\",\"radius\":85.228},{\"type\":\"straight\",\"length\":103.029,\"elevation\":-3.54,\"bank\":0,\"width\":7.61},{\"type\":\"corner\",\"length\":61.85,\"elevation\":-0.85,\"bank\":4.79,\"width\":6.43,\"direction\":\"right\",\"radius\":69.075},{\"type\":\"straight\",\"length\":146.224,\"elevation\":2.62,\"bank\":0,\"width\":7.61},{\"type\":\"corner\",\"length\":155.074,\"elevation\":9.65,\"bank\":4.39,\"width\":6.73,\"direction\":\"left\",\"radius\":74.303},{\"type\":\"straight\",\"length\":152.949,\"elevation\":13.83,\"bank\":0,\"width\":7.61},{\"type\":\"corner\",\"length\":31.711,\"elevation\":3.2,\"bank\":4.72,\"width\":6.48,\"direction\":\"right\",\"radius\":70.01},{\"type\":\"straight\",\"length\":157.827,\"elevation\":8.7,\"bank\":0,\"width\":8.65},{\"type\":\"straight\",\"length\":160.644,\"elevation\":-17.77,\"bank\":0,\"width\":8.65},{\"type\":\"corner\",\"length\":24.784,\"elevation\":-0.69,\"bank\":5.05,\"width\":6.24,\"direction\":\"left\",\"radius\":65.734},{\"type\":\"straight\",\"length\":138.036,\"elevation\":-1.52,\"bank\":0,\"width\":7.61},{\"type\":\"corner\",\"length\":203.205,\"elevation\":-5.45,\"bank\":2.6,\"width\":7.51,\"direction\":\"right\",\"radius\":88.006},{\"type\":\"straight\",\"length\":147.257,\"elevation\":-5.8,\"bank\":0,\"width\":7.61},{\"type\":\"corner\",\"length\":67.267,\"elevation\":-2.33,\"bank\":4.81,\"width\":6.41,\"direction\":\"left\",\"radius\":68.781},{\"type\":\"straight\",\"length\":147.153,\"elevation\":-2.31,\"bank\":0,\"width\":7.61},{\"type\":\"corner\",\"length\":191.921,\"elevation\":6.13,\"bank\":4.47,\"width\":6.66,\"direction\":\"right\",\"radius\":73.212},{\"type\":\"straight\",\"length\":148.081,\"elevation\":11.95,\"bank\":0,\"width\":7.61},{\"type\":\"corner\",\"length\":47.183,\"elevation\":4.66,\"bank\":5.5,\"width\":5.9,\"direction\":\"left\",\"radius\":59.895},{\"type\":\"straight\",\"length\":135.947,\"elevation\":13.73,\"bank\":0,\"width\":7.61},{\"type\":\"corner\",\"length\":210.562,\"elevation\":11.39,\"bank\":3.93,\"width\":7.07,\"direction\":\"right\",\"radius\":80.202},{\"type\":\"straight\",\"length\":127.897,\"elevation\":0,\"bank\":0,\"width\":7.61},{\"type\":\"corner\",\"length\":64.273,\"elevation\":0,\"bank\":4.69,\"width\":6.5,\"direction\":\"left\",\"radius\":70.367},{\"type\":\"straight\",\"length\":145.835,\"elevation\":-3.73,\"bank\":0,\"width\":7.61},{\"type\":\"corner\",\"length\":211.598,\"elevation\":-16.99,\"bank\":2.29,\"width\":7.8,\"direction\":\"right\",\"radius\":93.053},{\"type\":\"straight\",\"length\":159.386,\"elevation\":-10.45,\"bank\":0,\"width\":7.61},{\"type\":\"corner\",\"length\":25.465,\"elevation\":-0.31,\"bank\":4.87,\"width\":6.37,\"direction\":\"left\",\"radius\":68.073},{\"type\":\"straight\",\"length\":105.372,\"elevation\":6.47,\"bank\":0,\"width\":8.65}]},{\"idx\":7,\"flyoverSegIdx\":26,\"segs\":[{\"type\":\"straight\",\"length\":55,\"elevation\":0,\"bank\":0,\"width\":8.6},{\"type\":\"straight\",\"length\":175.842,\"elevation\":21.09,\"bank\":0,\"width\":8.6},{\"type\":\"corner\",\"length\":61.702,\"elevation\":2.37,\"bank\":1.73,\"width\":8.32,\"direction\":\"right\",\"radius\":88.493},{\"type\":\"straight\",\"length\":83.949,\"elevation\":1.48,\"bank\":0,\"width\":7.36},{\"type\":\"corner\",\"length\":202.403,\"elevation\":-3.67,\"bank\":1.4,\"width\":8.6,\"direction\":\"left\",\"radius\":98.41},{\"type\":\"straight\",\"length\":83.184,\"elevation\":-3.47,\"bank\":0,\"width\":7.36},{\"type\":\"corner\",\"length\":64.134,\"elevation\":-2.96,\"bank\":2.09,\"width\":8.01,\"direction\":\"right\",\"radius\":83.95},{\"type\":\"straight\",\"length\":145.528,\"elevation\":-6.3,\"bank\":0,\"width\":7.36},{\"type\":\"corner\",\"length\":95.606,\"elevation\":-3.06,\"bank\":2.76,\"width\":7.44,\"direction\":\"left\",\"radius\":75.589},{\"type\":\"straight\",\"length\":144.213,\"elevation\":-2.42,\"bank\":0,\"width\":7.36},{\"type\":\"corner\",\"length\":83.676,\"elevation\":-0.38,\"bank\":5.53,\"width\":6.11,\"direction\":\"left\",\"radius\":55.992},{\"type\":\"straight\",\"length\":161.075,\"elevation\":-0.04,\"bank\":0,\"width\":8.6},{\"type\":\"corner\",\"length\":48.01,\"elevation\":-0.18,\"bank\":6,\"width\":5.8,\"direction\":\"right\",\"radius\":51.436},{\"type\":\"straight\",\"length\":116.926,\"elevation\":-1.44,\"bank\":0,\"width\":7.36},{\"type\":\"corner\",\"length\":170.473,\"elevation\":-5.62,\"bank\":2.42,\"width\":7.73,\"direction\":\"left\",\"radius\":79.787},{\"type\":\"straight\",\"length\":98.541,\"elevation\":-5.05,\"bank\":0,\"width\":7.36},{\"type\":\"corner\",\"length\":82.278,\"elevation\":-4.77,\"bank\":1.4,\"width\":8.6,\"direction\":\"right\",\"radius\":96.669},{\"type\":\"straight\",\"length\":126.026,\"elevation\":-7.11,\"bank\":0,\"width\":7.36},{\"type\":\"corner\",\"length\":118.136,\"elevation\":-4.86,\"bank\":5.61,\"width\":6.06,\"direction\":\"left\",\"radius\":55.271},{\"type\":\"straight\",\"length\":118.912,\"elevation\":-1.61,\"bank\":0,\"width\":7.36},{\"type\":\"corner\",\"length\":88.752,\"elevation\":1.5,\"bank\":1.4,\"width\":8.6,\"direction\":\"right\",\"radius\":97.596},{\"type\":\"straight\",\"length\":95.834,\"elevation\":4.3,\"bank\":0,\"width\":7.36},{\"type\":\"corner\",\"length\":163.195,\"elevation\":12.57,\"bank\":2.63,\"width\":7.55,\"direction\":\"left\",\"radius\":77.17},{\"type\":\"straight\",\"length\":98.623,\"elevation\":9.44,\"bank\":0,\"width\":7.36},{\"type\":\"corner\",\"length\":67.494,\"elevation\":6.86,\"bank\":1.92,\"width\":8.16,\"direction\":\"right\",\"radius\":86.055},{\"type\":\"straight\",\"length\":149.17,\"elevation\":6.82,\"bank\":0,\"width\":8.6},{\"type\":\"straight\",\"length\":162.74,\"elevation\":-18.94,\"bank\":0,\"width\":8.6},{\"type\":\"corner\",\"length\":35.143,\"elevation\":-0.86,\"bank\":3,\"width\":7.24,\"direction\":\"left\",\"radius\":72.539},{\"type\":\"straight\",\"length\":190.619,\"elevation\":-2.31,\"bank\":0,\"width\":8.6},{\"type\":\"corner\",\"length\":174.16,\"elevation\":-5.37,\"bank\":2.71,\"width\":7.49,\"direction\":\"right\",\"radius\":76.222},{\"type\":\"straight\",\"length\":160.787,\"elevation\":-6.65,\"bank\":0,\"width\":8.6},{\"type\":\"corner\",\"length\":85.662,\"elevation\":-2.98,\"bank\":1.4,\"width\":8.6,\"direction\":\"left\",\"radius\":100.151},{\"type\":\"straight\",\"length\":177.243,\"elevation\":-1.64,\"bank\":0,\"width\":8.6},{\"type\":\"corner\",\"length\":169.503,\"elevation\":6.89,\"bank\":1.4,\"width\":8.6,\"direction\":\"right\",\"radius\":98.61},{\"type\":\"straight\",\"length\":174.071,\"elevation\":15.26,\"bank\":0,\"width\":8.6},{\"type\":\"corner\",\"length\":94.475,\"elevation\":10.07,\"bank\":6,\"width\":5.8,\"direction\":\"right\",\"radius\":51.436},{\"type\":\"straight\",\"length\":70.814,\"elevation\":7.49,\"bank\":0,\"width\":7.36},{\"type\":\"chicane\",\"length\":90.003,\"elevation\":8.56,\"bank\":3.3,\"width\":7.2,\"direction\":\"left\",\"radius\":59.151},{\"type\":\"straight\",\"length\":70.814,\"elevation\":4.98,\"bank\":0,\"width\":7.36},{\"type\":\"corner\",\"length\":89.18,\"elevation\":0,\"bank\":1.61,\"width\":8.42,\"direction\":\"left\",\"radius\":89.986},{\"type\":\"straight\",\"length\":144.931,\"elevation\":0,\"bank\":0,\"width\":7.36},{\"type\":\"corner\",\"length\":163.067,\"elevation\":-1.72,\"bank\":5.59,\"width\":6.08,\"direction\":\"right\",\"radius\":55.486},{\"type\":\"straight\",\"length\":104.692,\"elevation\":-8.2,\"bank\":0,\"width\":7.36},{\"type\":\"corner\",\"length\":62.361,\"elevation\":-5.4,\"bank\":3.06,\"width\":7.19,\"direction\":\"left\",\"radius\":71.804},{\"type\":\"straight\",\"length\":239.624,\"elevation\":-18.37,\"bank\":0,\"width\":8.6},{\"type\":\"corner\",\"length\":66.743,\"elevation\":-0.72,\"bank\":1.4,\"width\":8.6,\"direction\":\"right\",\"radius\":97.416},{\"type\":\"straight\",\"length\":94.688,\"elevation\":6.42,\"bank\":0,\"width\":8.6}]},{\"idx\":8,\"flyoverSegIdx\":30,\"segs\":[{\"type\":\"straight\",\"length\":55,\"elevation\":0,\"bank\":0,\"width\":8.55},{\"type\":\"straight\",\"length\":184,\"elevation\":23.18,\"bank\":0,\"width\":8.55},{\"type\":\"corner\",\"length\":41.345,\"elevation\":1.85,\"bank\":2.84,\"width\":7.44,\"direction\":\"right\",\"radius\":65.102},{\"type\":\"straight\",\"length\":116.274,\"elevation\":2.6,\"bank\":0,\"width\":7.1},{\"type\":\"corner\",\"length\":97.663,\"elevation\":-0.67,\"bank\":5.39,\"width\":6.37,\"direction\":\"left\",\"radius\":52.064},{\"type\":\"straight\",\"length\":106.339,\"elevation\":-3.12,\"bank\":0,\"width\":7.1},{\"type\":\"corner\",\"length\":59.891,\"elevation\":-2.51,\"bank\":1.4,\"width\":8.55,\"direction\":\"right\",\"radius\":78.837},{\"type\":\"straight\",\"length\":127.011,\"elevation\":-6.1,\"bank\":0,\"width\":7.1},{\"type\":\"corner\",\"length\":128.693,\"elevation\":-5.79,\"bank\":1.4,\"width\":8.55,\"direction\":\"left\",\"radius\":106.655},{\"type\":\"straight\",\"length\":80.328,\"elevation\":-2.81,\"bank\":0,\"width\":7.1},{\"type\":\"corner\",\"length\":97.121,\"elevation\":-2.29,\"bank\":1.4,\"width\":8.55,\"direction\":\"left\",\"radius\":79.004},{\"type\":\"straight\",\"length\":119.446,\"elevation\":-1.24,\"bank\":0,\"width\":7.1},{\"type\":\"corner\",\"length\":72.412,\"elevation\":-0.16,\"bank\":1.8,\"width\":8.25,\"direction\":\"right\",\"radius\":75.054},{\"type\":\"straight\",\"length\":98.383,\"elevation\":0.03,\"bank\":0,\"width\":7.1},{\"type\":\"corner\",\"length\":144.521,\"elevation\":-0.71,\"bank\":1.4,\"width\":8.55,\"direction\":\"left\",\"radius\":111.386},{\"type\":\"straight\",\"length\":79.87,\"elevation\":-1.36,\"bank\":0,\"width\":7.1},{\"type\":\"corner\",\"length\":103.085,\"elevation\":-3.16,\"bank\":1.4,\"width\":8.55,\"direction\":\"left\",\"radius\":82.508},{\"type\":\"straight\",\"length\":122.078,\"elevation\":-5.77,\"bank\":0,\"width\":7.1},{\"type\":\"corner\",\"length\":55.217,\"elevation\":-3.17,\"bank\":2.12,\"width\":7.99,\"direction\":\"right\",\"radius\":71.966},{\"type\":\"straight\",\"length\":114.033,\"elevation\":-7.03,\"bank\":0,\"width\":7.1},{\"type\":\"corner\",\"length\":124.389,\"elevation\":-7.1,\"bank\":1.4,\"width\":8.55,\"direction\":\"left\",\"radius\":115.048},{\"type\":\"straight\",\"length\":71.732,\"elevation\":-3.12,\"bank\":0,\"width\":7.1},{\"type\":\"corner\",\"length\":116.069,\"elevation\":-2.55,\"bank\":1.4,\"width\":8.55,\"direction\":\"left\",\"radius\":85.221},{\"type\":\"straight\",\"length\":142.328,\"elevation\":2.19,\"bank\":0,\"width\":7.1},{\"type\":\"corner\",\"length\":65.089,\"elevation\":3.06,\"bank\":2.39,\"width\":7.78,\"direction\":\"right\",\"radius\":69.376},{\"type\":\"straight\",\"length\":107.227,\"elevation\":7.55,\"bank\":0,\"width\":7.1},{\"type\":\"corner\",\"length\":104.139,\"elevation\":9.55,\"bank\":5.13,\"width\":6.53,\"direction\":\"left\",\"radius\":53.983},{\"type\":\"straight\",\"length\":109.462,\"elevation\":11.19,\"bank\":0,\"width\":7.1},{\"type\":\"corner\",\"length\":41.052,\"elevation\":4.34,\"bank\":4.74,\"width\":6.77,\"direction\":\"right\",\"radius\":56.89},{\"type\":\"straight\",\"length\":159.921,\"elevation\":7.13,\"bank\":0,\"width\":8.55},{\"type\":\"straight\",\"length\":160.988,\"elevation\":-19.97,\"bank\":0,\"width\":8.55},{\"type\":\"corner\",\"length\":38.973,\"elevation\":-1.01,\"bank\":1.6,\"width\":8.4,\"direction\":\"left\",\"radius\":76.926},{\"type\":\"straight\",\"length\":120.148,\"elevation\":-1,\"bank\":0,\"width\":7.1},{\"type\":\"corner\",\"length\":163.858,\"elevation\":-3.17,\"bank\":1.4,\"width\":8.55,\"direction\":\"right\",\"radius\":79.377},{\"type\":\"straight\",\"length\":139.428,\"elevation\":-4.97,\"bank\":0,\"width\":7.1},{\"type\":\"corner\",\"length\":47.808,\"elevation\":-2.02,\"bank\":5.55,\"width\":6.28,\"direction\":\"left\",\"radius\":50.842},{\"type\":\"straight\",\"length\":150.04,\"elevation\":-6.25,\"bank\":0,\"width\":7.1},{\"type\":\"corner\",\"length\":160.975,\"elevation\":-3.89,\"bank\":1.4,\"width\":8.55,\"direction\":\"right\",\"radius\":101.845},{\"type\":\"straight\",\"length\":119.915,\"elevation\":0.96,\"bank\":0,\"width\":7.1},{\"type\":\"corner\",\"length\":110.52,\"elevation\":4.57,\"bank\":1.75,\"width\":8.28,\"direction\":\"right\",\"radius\":75.441},{\"type\":\"straight\",\"length\":55.8,\"elevation\":3.65,\"bank\":0,\"width\":7.1},{\"type\":\"chicane\",\"length\":76.595,\"elevation\":6.32,\"bank\":3.58,\"width\":7.13,\"direction\":\"left\",\"radius\":50.34},{\"type\":\"straight\",\"length\":55.8,\"elevation\":5.39,\"bank\":0,\"width\":7.1},{\"type\":\"corner\",\"length\":39.912,\"elevation\":4.15,\"bank\":6.5,\"width\":5.7,\"direction\":\"left\",\"radius\":43.774},{\"type\":\"straight\",\"length\":156.945,\"elevation\":17.13,\"bank\":0,\"width\":7.64},{\"type\":\"corner\",\"length\":163.959,\"elevation\":15.42,\"bank\":1.4,\"width\":8.55,\"direction\":\"right\",\"radius\":105.486},{\"type\":\"straight\",\"length\":120.136,\"elevation\":1.68,\"bank\":0,\"width\":7.1},{\"type\":\"corner\",\"length\":110.839,\"elevation\":0,\"bank\":1.47,\"width\":8.5,\"direction\":\"right\",\"radius\":78.138},{\"type\":\"straight\",\"length\":169.26,\"elevation\":0,\"bank\":0,\"width\":7.64},{\"type\":\"corner\",\"length\":47.816,\"elevation\":-1.09,\"bank\":3.36,\"width\":7.03,\"direction\":\"left\",\"radius\":60.128},{\"type\":\"straight\",\"length\":159.142,\"elevation\":-12.91,\"bank\":0,\"width\":7.1},{\"type\":\"corner\",\"length\":154.39,\"elevation\":-13.48,\"bank\":1.75,\"width\":8.28,\"direction\":\"right\",\"radius\":75.449},{\"type\":\"straight\",\"length\":163.867,\"elevation\":-11.28,\"bank\":0,\"width\":7.1},{\"type\":\"corner\",\"length\":45.384,\"elevation\":-0.69,\"bank\":1.4,\"width\":8.55,\"direction\":\"left\",\"radius\":85.518},{\"type\":\"straight\",\"length\":103.381,\"elevation\":8.46,\"bank\":0,\"width\":8.55}]},{\"idx\":9,\"flyoverSegIdx\":32,\"segs\":[{\"type\":\"straight\",\"length\":55,\"elevation\":0,\"bank\":0,\"width\":8.55},{\"type\":\"straight\",\"length\":203.877,\"elevation\":25.93,\"bank\":0,\"width\":8.55},{\"type\":\"corner\",\"length\":39.125,\"elevation\":1.76,\"bank\":3.32,\"width\":7.15,\"direction\":\"right\",\"radius\":54.535},{\"type\":\"straight\",\"length\":124.037,\"elevation\":2.66,\"bank\":0,\"width\":6.86},{\"type\":\"corner\",\"length\":124.591,\"elevation\":-1.5,\"bank\":2.07,\"width\":8.06,\"direction\":\"left\",\"radius\":63.987},{\"type\":\"straight\",\"length\":112.082,\"elevation\":-4.07,\"bank\":0,\"width\":6.86},{\"type\":\"corner\",\"length\":49.751,\"elevation\":-2.33,\"bank\":2.58,\"width\":7.69,\"direction\":\"right\",\"radius\":60.149},{\"type\":\"straight\",\"length\":136.416,\"elevation\":-6.95,\"bank\":0,\"width\":6.86},{\"type\":\"corner\",\"length\":87.639,\"elevation\":-4.17,\"bank\":1.4,\"width\":8.55,\"direction\":\"left\",\"radius\":73.399},{\"type\":\"straight\",\"length\":138.887,\"elevation\":-5.01,\"bank\":0,\"width\":6.86},{\"type\":\"corner\",\"length\":53.851,\"elevation\":-1.27,\"bank\":6.04,\"width\":6.15,\"direction\":\"left\",\"radius\":44.046},{\"type\":\"straight\",\"length\":51.468,\"elevation\":-0.87,\"bank\":0,\"width\":6.86},{\"type\":\"chicane\",\"length\":67.131,\"elevation\":-0.67,\"bank\":3.85,\"width\":7.08,\"direction\":\"right\",\"radius\":44.119},{\"type\":\"straight\",\"length\":51.468,\"elevation\":-0.23,\"bank\":0,\"width\":6.86},{\"type\":\"corner\",\"length\":48.684,\"elevation\":-0.06,\"bank\":3.03,\"width\":7.37,\"direction\":\"right\",\"radius\":56.74},{\"type\":\"straight\",\"length\":151.282,\"elevation\":-0.04,\"bank\":0,\"width\":7.61},{\"type\":\"corner\",\"length\":74.004,\"elevation\":-0.44,\"bank\":7,\"width\":5.6,\"direction\":\"left\",\"radius\":38.365},{\"type\":\"straight\",\"length\":157.508,\"elevation\":-3.13,\"bank\":0,\"width\":7.61},{\"type\":\"corner\",\"length\":46.343,\"elevation\":-1.63,\"bank\":2.45,\"width\":7.79,\"direction\":\"right\",\"radius\":61.166},{\"type\":\"straight\",\"length\":145.722,\"elevation\":-7.18,\"bank\":0,\"width\":6.86},{\"type\":\"corner\",\"length\":102.755,\"elevation\":-6.41,\"bank\":1.4,\"width\":8.55,\"direction\":\"left\",\"radius\":88.81},{\"type\":\"straight\",\"length\":121.402,\"elevation\":-7.82,\"bank\":0,\"width\":6.86},{\"type\":\"corner\",\"length\":85.144,\"elevation\":-4.82,\"bank\":1.84,\"width\":8.24,\"direction\":\"left\",\"radius\":65.785},{\"type\":\"straight\",\"length\":141.924,\"elevation\":-5.11,\"bank\":0,\"width\":6.86},{\"type\":\"corner\",\"length\":58.461,\"elevation\":-0.62,\"bank\":2.14,\"width\":8.01,\"direction\":\"right\",\"radius\":63.484},{\"type\":\"straight\",\"length\":90.215,\"elevation\":1.05,\"bank\":0,\"width\":6.86},{\"type\":\"corner\",\"length\":160.246,\"elevation\":7.99,\"bank\":1.4,\"width\":8.55,\"direction\":\"left\",\"radius\":69.88},{\"type\":\"straight\",\"length\":68.378,\"elevation\":5.51,\"bank\":0,\"width\":6.86},{\"type\":\"corner\",\"length\":58.636,\"elevation\":5.48,\"bank\":1.4,\"width\":8.55,\"direction\":\"right\",\"radius\":70.614},{\"type\":\"straight\",\"length\":168.53,\"elevation\":17.78,\"bank\":0,\"width\":7.61},{\"type\":\"corner\",\"length\":10.072,\"elevation\":1.1,\"bank\":6.05,\"width\":6.14,\"direction\":\"left\",\"radius\":43.963},{\"type\":\"straight\",\"length\":189.46,\"elevation\":9.08,\"bank\":0,\"width\":8.55},{\"type\":\"straight\",\"length\":170.856,\"elevation\":-20.95,\"bank\":0,\"width\":8.55},{\"type\":\"corner\",\"length\":55.254,\"elevation\":-0.91,\"bank\":1.4,\"width\":8.55,\"direction\":\"left\",\"radius\":74.12},{\"type\":\"straight\",\"length\":122.563,\"elevation\":-0.9,\"bank\":0,\"width\":6.86},{\"type\":\"corner\",\"length\":139.085,\"elevation\":-2.48,\"bank\":1.5,\"width\":8.48,\"direction\":\"right\",\"radius\":68.357},{\"type\":\"straight\",\"length\":124.442,\"elevation\":-3.94,\"bank\":0,\"width\":6.86},{\"type\":\"corner\",\"length\":59.033,\"elevation\":-2.34,\"bank\":2.17,\"width\":7.99,\"direction\":\"left\",\"radius\":63.243},{\"type\":\"straight\",\"length\":110.532,\"elevation\":-4.79,\"bank\":0,\"width\":6.86},{\"type\":\"corner\",\"length\":160.539,\"elevation\":-6.23,\"bank\":1.4,\"width\":8.55,\"direction\":\"right\",\"radius\":74.589},{\"type\":\"straight\",\"length\":127.403,\"elevation\":-2.45,\"bank\":0,\"width\":6.86},{\"type\":\"corner\",\"length\":41.583,\"elevation\":-0.05,\"bank\":6.56,\"width\":5.85,\"direction\":\"left\",\"radius\":40.956},{\"type\":\"straight\",\"length\":170.131,\"elevation\":4.54,\"bank\":0,\"width\":7.61},{\"type\":\"corner\",\"length\":99.159,\"elevation\":6.3,\"bank\":5.4,\"width\":6.51,\"direction\":\"right\",\"radius\":47.789},{\"type\":\"straight\",\"length\":156.251,\"elevation\":14.44,\"bank\":0,\"width\":7.61},{\"type\":\"corner\",\"length\":31.234,\"elevation\":3.35,\"bank\":7,\"width\":5.6,\"direction\":\"left\",\"radius\":38.365},{\"type\":\"straight\",\"length\":52.161,\"elevation\":5.75,\"bank\":0,\"width\":6.86},{\"type\":\"chicane\",\"length\":67.131,\"elevation\":7.5,\"bank\":3.85,\"width\":7.08,\"direction\":\"right\",\"radius\":44.119},{\"type\":\"straight\",\"length\":52.161,\"elevation\":5.72,\"bank\":0,\"width\":6.86},{\"type\":\"corner\",\"length\":99.521,\"elevation\":10.03,\"bank\":5.29,\"width\":6.57,\"direction\":\"right\",\"radius\":48.478},{\"type\":\"straight\",\"length\":157.336,\"elevation\":7.41,\"bank\":0,\"width\":7.61},{\"type\":\"corner\",\"length\":48.882,\"elevation\":0,\"bank\":3.34,\"width\":7.14,\"direction\":\"left\",\"radius\":54.396},{\"type\":\"straight\",\"length\":141.559,\"elevation\":0,\"bank\":0,\"width\":6.86},{\"type\":\"corner\",\"length\":128.636,\"elevation\":0,\"bank\":2.42,\"width\":7.81,\"direction\":\"right\",\"radius\":61.359},{\"type\":\"straight\",\"length\":139.84,\"elevation\":-6.21,\"bank\":0,\"width\":6.86},{\"type\":\"corner\",\"length\":43.516,\"elevation\":-3.64,\"bank\":5.88,\"width\":6.23,\"direction\":\"left\",\"radius\":44.968},{\"type\":\"straight\",\"length\":128.975,\"elevation\":-11.55,\"bank\":0,\"width\":6.86},{\"type\":\"corner\",\"length\":149.097,\"elevation\":-12.63,\"bank\":1.4,\"width\":8.55,\"direction\":\"right\",\"radius\":70.767},{\"type\":\"straight\",\"length\":123.792,\"elevation\":-8.22,\"bank\":0,\"width\":6.86},{\"type\":\"corner\",\"length\":45.432,\"elevation\":-2.79,\"bank\":2.92,\"width\":7.45,\"direction\":\"left\",\"radius\":57.604},{\"type\":\"straight\",\"length\":119.812,\"elevation\":11.05,\"bank\":0,\"width\":8.55}]},{\"idx\":10,\"flyoverSegIdx\":36,\"segs\":[{\"type\":\"straight\",\"length\":55,\"elevation\":0,\"bank\":0,\"width\":8.5},{\"type\":\"straight\",\"length\":205.875,\"elevation\":26.49,\"bank\":0,\"width\":8.5},{\"type\":\"corner\",\"length\":50.713,\"elevation\":2.43,\"bank\":3.21,\"width\":7.3,\"direction\":\"right\",\"radius\":48.485},{\"type\":\"straight\",\"length\":139.548,\"elevation\":3.2,\"bank\":0,\"width\":6.62},{\"type\":\"corner\",\"length\":105.36,\"elevation\":-0.81,\"bank\":2.64,\"width\":7.68,\"direction\":\"left\",\"radius\":51.831},{\"type\":\"straight\",\"length\":109.429,\"elevation\":-3.22,\"bank\":0,\"width\":6.62},{\"type\":\"corner\",\"length\":46.784,\"elevation\":-1.92,\"bank\":1.4,\"width\":8.5,\"direction\":\"right\",\"radius\":60.938},{\"type\":\"straight\",\"length\":128.069,\"elevation\":-6.17,\"bank\":0,\"width\":6.62},{\"type\":\"corner\",\"length\":82.559,\"elevation\":-4.14,\"bank\":1.4,\"width\":8.5,\"direction\":\"left\",\"radius\":75.114},{\"type\":\"straight\",\"length\":113.421,\"elevation\":-5.12,\"bank\":0,\"width\":6.62},{\"type\":\"corner\",\"length\":62.143,\"elevation\":-2.3,\"bank\":2,\"width\":8.11,\"direction\":\"left\",\"radius\":55.64},{\"type\":\"straight\",\"length\":141.679,\"elevation\":-3.56,\"bank\":0,\"width\":6.62},{\"type\":\"corner\",\"length\":44.878,\"elevation\":-0.64,\"bank\":2.06,\"width\":8.07,\"direction\":\"right\",\"radius\":55.291},{\"type\":\"straight\",\"length\":145.586,\"elevation\":-0.81,\"bank\":0,\"width\":6.62},{\"type\":\"corner\",\"length\":53.679,\"elevation\":0,\"bank\":2.33,\"width\":7.89,\"direction\":\"left\",\"radius\":53.688},{\"type\":\"straight\",\"length\":145.266,\"elevation\":-0.1,\"bank\":0,\"width\":6.62},{\"type\":\"corner\",\"length\":39.648,\"elevation\":-0.21,\"bank\":7.5,\"width\":5.55,\"direction\":\"left\",\"radius\":32.86},{\"type\":\"straight\",\"length\":50.161,\"elevation\":-0.47,\"bank\":0,\"width\":6.62},{\"type\":\"chicane\",\"length\":57.498,\"elevation\":-0.89,\"bank\":4.13,\"width\":7.03,\"direction\":\"right\",\"radius\":37.789},{\"type\":\"straight\",\"length\":50.161,\"elevation\":-1.12,\"bank\":0,\"width\":6.62},{\"type\":\"corner\",\"length\":56.013,\"elevation\":-1.67,\"bank\":1.4,\"width\":8.5,\"direction\":\"right\",\"radius\":64.118},{\"type\":\"straight\",\"length\":138.955,\"elevation\":-6.04,\"bank\":0,\"width\":6.62},{\"type\":\"corner\",\"length\":73.017,\"elevation\":-4.1,\"bank\":1.4,\"width\":8.5,\"direction\":\"left\",\"radius\":61.523},{\"type\":\"straight\",\"length\":129.3,\"elevation\":-8.13,\"bank\":0,\"width\":6.62},{\"type\":\"corner\",\"length\":50.851,\"elevation\":-3.24,\"bank\":3.7,\"width\":6.98,\"direction\":\"left\",\"radius\":45.572},{\"type\":\"straight\",\"length\":151.372,\"elevation\":-8.49,\"bank\":0,\"width\":6.62},{\"type\":\"corner\",\"length\":57.694,\"elevation\":-2.37,\"bank\":1.4,\"width\":8.5,\"direction\":\"right\",\"radius\":59.149},{\"type\":\"straight\",\"length\":116.663,\"elevation\":-2.57,\"bank\":0,\"width\":6.62},{\"type\":\"corner\",\"length\":94.815,\"elevation\":0.52,\"bank\":2.68,\"width\":7.65,\"direction\":\"left\",\"radius\":51.587},{\"type\":\"straight\",\"length\":120.814,\"elevation\":4.34,\"bank\":0,\"width\":6.62},{\"type\":\"corner\",\"length\":30.646,\"elevation\":1.73,\"bank\":6.28,\"width\":6.18,\"direction\":\"right\",\"radius\":38.498},{\"type\":\"straight\",\"length\":106.326,\"elevation\":7.77,\"bank\":0,\"width\":6.62},{\"type\":\"corner\",\"length\":120.75,\"elevation\":11.36,\"bank\":1.4,\"width\":8.5,\"direction\":\"left\",\"radius\":61.439},{\"type\":\"straight\",\"length\":113.746,\"elevation\":11.9,\"bank\":0,\"width\":6.62},{\"type\":\"corner\",\"length\":65.386,\"elevation\":6.89,\"bank\":1.4,\"width\":8.5,\"direction\":\"right\",\"radius\":61.094},{\"type\":\"straight\",\"length\":172.343,\"elevation\":5.99,\"bank\":0,\"width\":8.5},{\"type\":\"straight\",\"length\":171.522,\"elevation\":-21.87,\"bank\":0,\"width\":8.5},{\"type\":\"corner\",\"length\":67.362,\"elevation\":-0.99,\"bank\":1.4,\"width\":8.5,\"direction\":\"left\",\"radius\":63.178},{\"type\":\"straight\",\"length\":124.313,\"elevation\":-0.81,\"bank\":0,\"width\":6.62},{\"type\":\"corner\",\"length\":85.327,\"elevation\":-1.15,\"bank\":5.24,\"width\":6.72,\"direction\":\"right\",\"radius\":43.305},{\"type\":\"straight\",\"length\":120.1,\"elevation\":-2.8,\"bank\":0,\"width\":6.62},{\"type\":\"corner\",\"length\":51.073,\"elevation\":-1.62,\"bank\":1.4,\"width\":8.5,\"direction\":\"left\",\"radius\":60.71},{\"type\":\"straight\",\"length\":144.467,\"elevation\":-5.65,\"bank\":0,\"width\":6.62},{\"type\":\"corner\",\"length\":67.982,\"elevation\":-2.94,\"bank\":6.36,\"width\":6.14,\"direction\":\"right\",\"radius\":38.106},{\"type\":\"straight\",\"length\":141.203,\"elevation\":-5.68,\"bank\":0,\"width\":6.62},{\"type\":\"corner\",\"length\":31.615,\"elevation\":-1.05,\"bank\":5.63,\"width\":6.52,\"direction\":\"left\",\"radius\":41.497},{\"type\":\"straight\",\"length\":127.08,\"elevation\":-2.7,\"bank\":0,\"width\":6.62},{\"type\":\"corner\",\"length\":98.836,\"elevation\":0.11,\"bank\":1.85,\"width\":8.2,\"direction\":\"right\",\"radius\":56.487},{\"type\":\"straight\",\"length\":134.12,\"elevation\":3.96,\"bank\":0,\"width\":6.62},{\"type\":\"corner\",\"length\":31.695,\"elevation\":1.61,\"bank\":6.78,\"width\":5.92,\"direction\":\"left\",\"radius\":36.197},{\"type\":\"straight\",\"length\":49.656,\"elevation\":3.02,\"bank\":0,\"width\":6.62},{\"type\":\"chicane\",\"length\":57.498,\"elevation\":4.22,\"bank\":4.13,\"width\":7.03,\"direction\":\"right\",\"radius\":37.789},{\"type\":\"straight\",\"length\":49.656,\"elevation\":4.21,\"bank\":0,\"width\":6.62},{\"type\":\"corner\",\"length\":59.707,\"elevation\":5.66,\"bank\":7.5,\"width\":5.55,\"direction\":\"right\",\"radius\":32.86},{\"type\":\"straight\",\"length\":150.657,\"elevation\":16.07,\"bank\":0,\"width\":7.56},{\"type\":\"corner\",\"length\":30.934,\"elevation\":3.41,\"bank\":6.42,\"width\":6.11,\"direction\":\"left\",\"radius\":37.828},{\"type\":\"straight\",\"length\":151.14,\"elevation\":15.85,\"bank\":0,\"width\":7.56},{\"type\":\"corner\",\"length\":67.102,\"elevation\":6.05,\"bank\":1.4,\"width\":8.5,\"direction\":\"right\",\"radius\":64.783},{\"type\":\"straight\",\"length\":131.183,\"elevation\":4.59,\"bank\":0,\"width\":6.62},{\"type\":\"corner\",\"length\":61.545,\"elevation\":0,\"bank\":3.29,\"width\":7.25,\"direction\":\"right\",\"radius\":47.987},{\"type\":\"straight\",\"length\":147.042,\"elevation\":0,\"bank\":0,\"width\":6.62},{\"type\":\"corner\",\"length\":44.566,\"elevation\":0,\"bank\":3.42,\"width\":7.16,\"direction\":\"left\",\"radius\":47.211},{\"type\":\"straight\",\"length\":137.917,\"elevation\":0,\"bank\":0,\"width\":6.62},{\"type\":\"corner\",\"length\":74.947,\"elevation\":-4.43,\"bank\":5.57,\"width\":6.55,\"direction\":\"right\",\"radius\":41.749},{\"type\":\"straight\",\"length\":124.689,\"elevation\":-10.38,\"bank\":0,\"width\":6.62},{\"type\":\"corner\",\"length\":44.222,\"elevation\":-3.94,\"bank\":2.7,\"width\":7.64,\"direction\":\"left\",\"radius\":51.478},{\"type\":\"straight\",\"length\":116.633,\"elevation\":-10.27,\"bank\":0,\"width\":6.62},{\"type\":\"corner\",\"length\":86.953,\"elevation\":-7,\"bank\":5.22,\"width\":6.73,\"direction\":\"right\",\"radius\":43.367},{\"type\":\"straight\",\"length\":130.767,\"elevation\":-8.61,\"bank\":0,\"width\":6.62},{\"type\":\"corner\",\"length\":61.159,\"elevation\":-3.46,\"bank\":1.59,\"width\":8.38,\"direction\":\"left\",\"radius\":58.056},{\"type\":\"straight\",\"length\":119.181,\"elevation\":12.08,\"bank\":0,\"width\":8.5}]},{\"idx\":11,\"flyoverSegIdx\":44,\"segs\":[{\"type\":\"straight\",\"length\":55,\"elevation\":0,\"bank\":0,\"width\":8.5},{\"type\":\"straight\",\"length\":227.759,\"elevation\":27.94,\"bank\":0,\"width\":8.5},{\"type\":\"corner\",\"length\":46.745,\"elevation\":2.22,\"bank\":3.09,\"width\":7.46,\"direction\":\"right\",\"radius\":43.326},{\"type\":\"straight\",\"length\":133.106,\"elevation\":3.53,\"bank\":0,\"width\":6.4},{\"type\":\"corner\",\"length\":88.284,\"elevation\":0.09,\"bank\":2.63,\"width\":7.74,\"direction\":\"left\",\"radius\":45.449},{\"type\":\"straight\",\"length\":93.988,\"elevation\":-1.65,\"bank\":0,\"width\":6.4},{\"type\":\"corner\",\"length\":34.656,\"elevation\":-1,\"bank\":3.98,\"width\":6.9,\"direction\":\"right\",\"radius\":39.116},{\"type\":\"straight\",\"length\":106.195,\"elevation\":-4.04,\"bank\":0,\"width\":6.4},{\"type\":\"corner\",\"length\":75.328,\"elevation\":-3.48,\"bank\":1.4,\"width\":8.5,\"direction\":\"left\",\"radius\":74.132},{\"type\":\"straight\",\"length\":95.542,\"elevation\":-4.68,\"bank\":0,\"width\":6.4},{\"type\":\"corner\",\"length\":54.388,\"elevation\":-2.62,\"bank\":1.4,\"width\":8.5,\"direction\":\"left\",\"radius\":54.913},{\"type\":\"straight\",\"length\":123.581,\"elevation\":-5.34,\"bank\":0,\"width\":6.4},{\"type\":\"corner\",\"length\":34.155,\"elevation\":-1.26,\"bank\":3.68,\"width\":7.09,\"direction\":\"right\",\"radius\":40.532},{\"type\":\"straight\",\"length\":136.509,\"elevation\":-3.81,\"bank\":0,\"width\":6.4},{\"type\":\"corner\",\"length\":58.188,\"elevation\":-1.02,\"bank\":4.06,\"width\":6.85,\"direction\":\"left\",\"radius\":38.74},{\"type\":\"straight\",\"length\":127.392,\"elevation\":-1.13,\"bank\":0,\"width\":6.4},{\"type\":\"corner\",\"length\":24.967,\"elevation\":-0.08,\"bank\":7.2,\"width\":5.89,\"direction\":\"right\",\"radius\":31.399},{\"type\":\"straight\",\"length\":111.998,\"elevation\":-0.06,\"bank\":0,\"width\":6.4},{\"type\":\"corner\",\"length\":89.02,\"elevation\":0.01,\"bank\":1.4,\"width\":8.5,\"direction\":\"left\",\"radius\":52.709},{\"type\":\"straight\",\"length\":110.965,\"elevation\":-0.46,\"bank\":0,\"width\":6.4},{\"type\":\"corner\",\"length\":26.489,\"elevation\":-0.25,\"bank\":8,\"width\":5.5,\"direction\":\"right\",\"radius\":28.469},{\"type\":\"straight\",\"length\":44.144,\"elevation\":-0.56,\"bank\":0,\"width\":6.4},{\"type\":\"chicane\",\"length\":49.815,\"elevation\":-0.89,\"bank\":4.4,\"width\":7,\"direction\":\"left\",\"radius\":32.739},{\"type\":\"straight\",\"length\":44.144,\"elevation\":-1.03,\"bank\":0,\"width\":6.4},{\"type\":\"corner\",\"length\":44.499,\"elevation\":-1.29,\"bank\":1.74,\"width\":8.29,\"direction\":\"left\",\"radius\":49.681},{\"type\":\"straight\",\"length\":124.076,\"elevation\":-4.94,\"bank\":0,\"width\":6.4},{\"type\":\"corner\",\"length\":41.219,\"elevation\":-2.04,\"bank\":5.73,\"width\":6.6,\"direction\":\"left\",\"radius\":36.801},{\"type\":\"straight\",\"length\":132.41,\"elevation\":-7.56,\"bank\":0,\"width\":6.4},{\"type\":\"corner\",\"length\":40.207,\"elevation\":-2.49,\"bank\":3.36,\"width\":7.29,\"direction\":\"right\",\"radius\":42.042},{\"type\":\"straight\",\"length\":113.184,\"elevation\":-7.01,\"bank\":0,\"width\":6.4},{\"type\":\"corner\",\"length\":78.771,\"elevation\":-4.52,\"bank\":2.33,\"width\":7.93,\"direction\":\"left\",\"radius\":46.88},{\"type\":\"straight\",\"length\":101.083,\"elevation\":-4.77,\"bank\":0,\"width\":6.4},{\"type\":\"corner\",\"length\":55.608,\"elevation\":-1.92,\"bank\":1.4,\"width\":8.5,\"direction\":\"right\",\"radius\":55.75},{\"type\":\"straight\",\"length\":104.065,\"elevation\":-1.89,\"bank\":0,\"width\":6.4},{\"type\":\"corner\",\"length\":71.564,\"elevation\":0.17,\"bank\":3.51,\"width\":7.19,\"direction\":\"left\",\"radius\":41.307},{\"type\":\"straight\",\"length\":110.061,\"elevation\":2.79,\"bank\":0,\"width\":6.4},{\"type\":\"corner\",\"length\":40.512,\"elevation\":1.79,\"bank\":3.49,\"width\":7.21,\"direction\":\"right\",\"radius\":41.431},{\"type\":\"straight\",\"length\":91.309,\"elevation\":5.46,\"bank\":0,\"width\":6.4},{\"type\":\"corner\",\"length\":97.793,\"elevation\":7.73,\"bank\":2.86,\"width\":7.59,\"direction\":\"left\",\"radius\":44.371},{\"type\":\"straight\",\"length\":74.842,\"elevation\":6.91,\"bank\":0,\"width\":6.4},{\"type\":\"corner\",\"length\":57.72,\"elevation\":5.72,\"bank\":1.4,\"width\":8.5,\"direction\":\"right\",\"radius\":72.791},{\"type\":\"straight\",\"length\":122.965,\"elevation\":12.55,\"bank\":0,\"width\":6.4},{\"type\":\"corner\",\"length\":11.038,\"elevation\":1.12,\"bank\":1.4,\"width\":8.5,\"direction\":\"right\",\"radius\":53.92},{\"type\":\"straight\",\"length\":213.432,\"elevation\":8.77,\"bank\":0,\"width\":8.5},{\"type\":\"straight\",\"length\":195.182,\"elevation\":-23.34,\"bank\":0,\"width\":8.5},{\"type\":\"corner\",\"length\":53.824,\"elevation\":-0.46,\"bank\":1.4,\"width\":8.5,\"direction\":\"left\",\"radius\":52.117},{\"type\":\"straight\",\"length\":148.888,\"elevation\":-0.89,\"bank\":0,\"width\":6.4},{\"type\":\"corner\",\"length\":79.956,\"elevation\":-1.01,\"bank\":3.74,\"width\":7.05,\"direction\":\"right\",\"radius\":40.219},{\"type\":\"straight\",\"length\":125.613,\"elevation\":-2.66,\"bank\":0,\"width\":6.4},{\"type\":\"corner\",\"length\":48.257,\"elevation\":-1.39,\"bank\":1.4,\"width\":8.5,\"direction\":\"left\",\"radius\":55.091},{\"type\":\"straight\",\"length\":130.572,\"elevation\":-4.63,\"bank\":0,\"width\":6.4},{\"type\":\"corner\",\"length\":83.022,\"elevation\":-3.39,\"bank\":1.4,\"width\":8.5,\"direction\":\"right\",\"radius\":74.95},{\"type\":\"straight\",\"length\":121.778,\"elevation\":-5.02,\"bank\":0,\"width\":6.4},{\"type\":\"corner\",\"length\":60.306,\"elevation\":-2.26,\"bank\":1.4,\"width\":8.5,\"direction\":\"right\",\"radius\":55.518},{\"type\":\"straight\",\"length\":158.007,\"elevation\":-4.13,\"bank\":0,\"width\":7.54},{\"type\":\"corner\",\"length\":36.481,\"elevation\":-0.43,\"bank\":5.57,\"width\":6.68,\"direction\":\"left\",\"radius\":37.394},{\"type\":\"straight\",\"length\":159.367,\"elevation\":1.17,\"bank\":0,\"width\":7.54},{\"type\":\"corner\",\"length\":56.026,\"elevation\":1.72,\"bank\":2.63,\"width\":7.74,\"direction\":\"right\",\"radius\":45.487},{\"type\":\"straight\",\"length\":149.92,\"elevation\":8.06,\"bank\":0,\"width\":6.4},{\"type\":\"corner\",\"length\":36.133,\"elevation\":2.65,\"bank\":6.58,\"width\":6.19,\"direction\":\"right\",\"radius\":33.694},{\"type\":\"straight\",\"length\":63.529,\"elevation\":5.24,\"bank\":0,\"width\":6.4},{\"type\":\"chicane\",\"length\":49.815,\"elevation\":4.56,\"bank\":4.4,\"width\":7,\"direction\":\"left\",\"radius\":32.739},{\"type\":\"straight\",\"length\":63.529,\"elevation\":6.27,\"bank\":0,\"width\":6.4},{\"type\":\"corner\",\"length\":24.742,\"elevation\":2.55,\"bank\":8,\"width\":5.5,\"direction\":\"left\",\"radius\":28.469},{\"type\":\"straight\",\"length\":57.071,\"elevation\":6,\"bank\":0,\"width\":6.4},{\"type\":\"chicane\",\"length\":49.815,\"elevation\":5.3,\"bank\":4.4,\"width\":7,\"direction\":\"right\",\"radius\":32.739},{\"type\":\"straight\",\"length\":57.071,\"elevation\":6.03,\"bank\":0,\"width\":6.4},{\"type\":\"corner\",\"length\":66.43,\"elevation\":6.79,\"bank\":1.4,\"width\":8.5,\"direction\":\"right\",\"radius\":60.161},{\"type\":\"straight\",\"length\":140.444,\"elevation\":12.58,\"bank\":0,\"width\":6.4},{\"type\":\"corner\",\"length\":48.71,\"elevation\":3.54,\"bank\":2.82,\"width\":7.62,\"direction\":\"right\",\"radius\":44.564},{\"type\":\"straight\",\"length\":153.943,\"elevation\":0.13,\"bank\":0,\"width\":7.54},{\"type\":\"corner\",\"length\":40.32,\"elevation\":0,\"bank\":2.6,\"width\":7.76,\"direction\":\"left\",\"radius\":45.616},{\"type\":\"straight\",\"length\":141.314,\"elevation\":0,\"bank\":0,\"width\":6.4},{\"type\":\"corner\",\"length\":85.054,\"elevation\":0,\"bank\":1.4,\"width\":8.5,\"direction\":\"right\",\"radius\":73.776},{\"type\":\"straight\",\"length\":116.605,\"elevation\":-1.05,\"bank\":0,\"width\":6.4},{\"type\":\"corner\",\"length\":57.409,\"elevation\":-4.01,\"bank\":1.4,\"width\":8.5,\"direction\":\"right\",\"radius\":54.649},{\"type\":\"straight\",\"length\":145.262,\"elevation\":-11.78,\"bank\":0,\"width\":6.4},{\"type\":\"corner\",\"length\":50.831,\"elevation\":-4.38,\"bank\":1.41,\"width\":8.5,\"direction\":\"left\",\"radius\":51.217},{\"type\":\"straight\",\"length\":117.279,\"elevation\":-9.92,\"bank\":0,\"width\":6.4},{\"type\":\"corner\",\"length\":100,\"elevation\":-7.68,\"bank\":2.25,\"width\":7.98,\"direction\":\"right\",\"radius\":47.283},{\"type\":\"straight\",\"length\":133.608,\"elevation\":-8.37,\"bank\":0,\"width\":6.4},{\"type\":\"corner\",\"length\":55.964,\"elevation\":-3.91,\"bank\":1.4,\"width\":8.5,\"direction\":\"left\",\"radius\":52.708},{\"type\":\"straight\",\"length\":139.203,\"elevation\":13.11,\"bank\":0,\"width\":8.5}]}];\nfor(const spec of vrSegmentSpecs){\n if(tracks[spec.idx]){\n  tracks[spec.idx].segments=spec.segs;\n  tracks[spec.idx].flyoverSegIdx=spec.flyoverSegIdx;\n }\n}\n\nconst VR_TR=0.22;\nlet vrCompiled=null;\nlet vrTrackGrid=null;\nconst VR_GRID_CELL=28;\n\nfunction vrSmoothstep(t){\n t=clamp(t,0,1);\n return t*t*(3-2*t);\n}\n\nfunction vrCornerEnv(u){\n if(u<=0||u>=1)return 0;\n if(u<VR_TR)return .5*(1-cos(PI*u/VR_TR));\n if(u>1-VR_TR)return .5*(1-cos(PI*(1-u)/VR_TR));\n return 1;\n}\n\nfunction vrCornerInt(u){\n if(u<=0)return 0;\n if(u>=1)return 1-VR_TR;\n if(u<VR_TR)return .5*(u-(VR_TR/PI)*sin(PI*u/VR_TR));\n if(u<=1-VR_TR)return .5*VR_TR+(u-VR_TR);\n const w=u-(1-VR_TR);\n return (1-1.5*VR_TR)+.5*(w+(VR_TR/PI)*sin(PI*w/VR_TR));\n}\n\nfunction vrChicaneEnv(u){\n if(u<=0||u>=1)return 0;\n return u<.5?vrCornerEnv(u*2):-vrCornerEnv((u-.5)*2);\n}\n\nfunction vrChicaneInt(u){\n if(u<=0||u>=1)return 0;\n return u<.5?.5*vrCornerInt(u*2):.5*vrCornerInt(1)-.5*vrCornerInt((u-.5)*2);\n}\n\nfunction vrCompileTrack(){\n if(!track.segments){\n  vrCompiled=null;\n  return;\n }\n const segs=track.segments;\n const totalRaw=segs.reduce((a,s)=>a+s.length,0);\n const L=track.length;\n const scale=L/totalRaw;\n let sCur=0,hCur=0;\n const Y=[0];\n const comp=segs.map((s,idx)=>{\n  const len=s.length*scale;\n  const rad=s.radius?s.radius*scale:0;\n  const s0=sCur,s1=sCur+len;\n  sCur=s1;\n  const h0=hCur;\n  if(s.type===\"corner\")hCur+=(s.direction===\"right\"?1:-1)*(len/rad)*(1-VR_TR);\n  Y.push(Y[Y.length-1]+(s.elevation||0));\n  return{...s,length:len,radius:rad,s0,s1,h0,idx};\n });\n Y[Y.length-1]=0;\n const N=comp.length;\n const m=new Array(N+1).fill(0);\n const flyIdx=track.flyoverSegIdx||Math.floor(N/2);\n for(let k=0;k<N;k++){\n  if(k===0||k===1||k===flyIdx){m[k]=0;continue;}\n  const prev=(k-1+N)%N;\n  const dPrev=(Y[prev===N-1?N:prev+1]-Y[prev])/comp[prev].length;\n  const dNext=(Y[k+1]-Y[k])/comp[k].length;\n  if(dPrev*dNext<=0)m[k]=0;\n  else{\n   const w1=2*comp[k].length+comp[prev].length;\n   const w2=comp[k].length+2*comp[prev].length;\n   m[k]=clamp((w1+w2)/(w1/dPrev+w2/dNext),-.16,.16);\n  }\n }\n m[N]=m[0];\n vrCompiled={L,N,comp,Y,m,hErr:hCur,flyIdx,sFly:comp[flyIdx]?comp[flyIdx].s0:L*.5};\n}\n\nfunction vrFindSeg(s){\n const c=vrCompiled;\n const sw=mod(s,c.L);\n let lo=0,hi=c.N-1;\n while(lo<hi){\n  const mid=(lo+hi+1)>>1;\n  if(c.comp[mid].s0<=sw)lo=mid;\n  else hi=mid-1;\n }\n return{seg:c.comp[lo],sw};\n}\n\nfunction heading(s){\n if(vrCompiled){\n  const {seg,sw}=vrFindSeg(s);\n  const u=clamp((sw-seg.s0)/seg.length,0,1);\n  let h=seg.h0;\n  if(seg.type===\"corner\"){\n   h+=(seg.direction===\"right\"?1:-1)*(seg.length/seg.radius)*vrCornerInt(u);\n  }else if(seg.type===\"chicane\"){\n   h+=(seg.direction===\"right\"?1:-1)*(seg.length/seg.radius)*vrChicaneInt(u);\n  }\n  return h-vrCompiled.hErr*(sw/vrCompiled.L);\n }\n const a=TAU*s/track.length;\n const profiles=[\n  [-.42,-.23,-.09,.055],\n  [-.34,.19,-.12,.081],\n  [.41,-.27,.14,-.078],\n  [-.37,-.25,.13,.064],\n  [-.47,.21,-.11,.087],\n  [-.43,-.26,.12,.082]\n ];\n const p=track.route||profiles[trackIndex];\n return a+\n  p[0]*sin(2*a)+\n  p[1]*sin(4*a)+\n  p[2]*sin(6*a)+\n  p[3]*sin(10*a)+(p[4]||0)*sin(14*a);\n}\n\nfunction elevation(s){\n if(vrCompiled){\n  const {seg,sw}=vrFindSeg(s);\n  const k=seg.idx,len=seg.length;\n  const t=clamp((sw-seg.s0)/len,0,1),t2=t*t,t3=t2*t;\n  const Y=vrCompiled.Y,m=vrCompiled.m;\n  return (2*t3-3*t2+1)*Y[k]+(t3-2*t2+t)*len*m[k]+\n   (-2*t3+3*t2)*Y[k+1]+(t3-t2)*len*m[k+1];\n }\n const a=TAU*s/track.length;\n const nearest=min(\n  mod(s,track.length),\n  track.length-mod(s,track.length)\n );\n const t=clamp((nearest-65)/123,0,1);\n const blend=t*t*(3-2*t);\n if(track.hills){\n  const h=track.hills;\n  return (\n   h[0]*sin(2*a)+\n   h[1]*sin(6*a)+\n   h[2]*sin(10*a)+\n   (trackIndex-5)*.27*sin(14*a)\n  )*blend;\n }\n let h;\n switch(trackIndex){\n  case 0:h=5*sin(2*a)+3*sin(6*a)+1.2*sin(10*a);break;\n  case 1:h=2.3*sin(2*a)+1.4*sin(6*a)-.3;break;\n  case 2:h=13*sin(2*a)+7*sin(4*a)+3.6*sin(8*a);break;\n  case 3:h=17*sin(2*a)+7*sin(6*a)+3*sin(10*a);break;\n  case 4:h=5*sin(2*a)-3*sin(6*a)+1.5*sin(10*a);break;\n  default:h=4.8*sin(2*a)+3*sin(6*a)+2*sin(8*a)+1.3*sin(14*a);\n }\n return h*blend;\n}\n\nfunction curvature(s){\n if(vrCompiled){\n  const {seg,sw}=vrFindSeg(s);\n  const u=clamp((sw-seg.s0)/seg.length,0,1);\n  if(seg.type===\"corner\"){\n   return (seg.direction===\"right\"?1:-1)*vrCornerEnv(u)/seg.radius;\n  }\n  if(seg.type===\"chicane\"){\n   return (seg.direction===\"right\"?1:-1)*vrChicaneEnv(u)/seg.radius;\n  }\n  return 0;\n }\n // Exact analytic curvature for sinusoidal tracks (Circuit 01)\n const a=TAU*s/track.length;\n const profiles=[\n  [-.42,-.23,-.09,.055],\n  [-.34,.19,-.12,.081],\n  [.41,-.27,.14,-.078],\n  [-.37,-.25,.13,.064],\n  [-.47,.21,-.11,.087],\n  [-.43,-.26,.12,.082]\n ];\n const p=track.route||profiles[trackIndex];\n const dhda=1+2*p[0]*cos(2*a)+4*p[1]*cos(4*a)+\n  6*p[2]*cos(6*a)+10*p[3]*cos(10*a)+14*(p[4]||0)*cos(14*a);\n return dhda*TAU/track.length;\n}\n\nfunction grade(s){\n if(vrCompiled){\n  const {seg,sw}=vrFindSeg(s);\n  const k=seg.idx,len=seg.length;\n  const t=clamp((sw-seg.s0)/len,0,1),t2=t*t;\n  const Y=vrCompiled.Y,m=vrCompiled.m;\n  return ((6*t2-6*t)*Y[k]+(3*t2-4*t+1)*len*m[k]+\n   (-6*t2+6*t)*Y[k+1]+(3*t2-2*t)*len*m[k+1])/len;\n }\n // Exact analytic derivative of elevation(s) for Circuit 01 (no finite-diff jitter)\n const L=track.length;\n const sw=mod(s,L);\n const a=TAU*sw/L;\n const nearLow=sw<L-sw;\n const nearest=nearLow?sw:L-sw;\n const t=clamp((nearest-65)/123,0,1);\n const blend=t*t*(3-2*t);\n const dBlend=(nearest>65&&nearest<188)?(6*t*(1-t)/123)*(nearLow?1:-1):0;\n let h=0,dhda=0;\n if(trackIndex===0){\n  h=5*sin(2*a)+3*sin(6*a)+1.2*sin(10*a);\n  dhda=10*cos(2*a)+18*cos(6*a)+12*cos(10*a);\n }else{\n  return (elevation(s+3)-elevation(s-3))/6;\n }\n return dhda*(TAU/L)*blend+h*dBlend;\n}\n\nfunction roadBank(s){\n if(!vrCompiled)return 0;\n const {seg,sw}=vrFindSeg(s);\n if(!seg.bank)return 0;\n const u=clamp((sw-seg.s0)/seg.length,0,1);\n const rad=seg.bank*PI/180;\n const sign=seg.direction===\"right\"?1:-1;\n if(seg.type===\"corner\")return sign*rad*vrCornerEnv(u);\n if(seg.type===\"chicane\")return sign*rad*vrChicaneEnv(u);\n return 0;\n}\n\nfunction roadHalfWidth(s){\n if(!vrCompiled)return ROAD;\n const {seg,sw}=vrFindSeg(s);\n const w=seg.width||ROAD;\n const c=vrCompiled,k=seg.idx,N=c.N;\n const edgeZone=min(10,seg.length*.35);\n const d0=sw-seg.s0,d1=seg.s1-sw;\n if(d0<edgeZone){\n  const prev=c.comp[(k-1+N)%N];\n  const wp=prev.width||ROAD;\n  const f=vrSmoothstep(.5+.5*d0/edgeZone);\n  return lerp(wp,w,f);\n }\n if(d1<edgeZone){\n  const next=c.comp[(k+1)%N];\n  const wn=next.width||ROAD;\n  const f=vrSmoothstep(.5+.5*d1/edgeZone);\n  return lerp(wn,w,f);\n }\n return w;\n}\n\nfunction buildSamples(){\n vrCompileTrack();\n\n // High-density 1m curve table for smooth Catmull-Rom point() evaluation\n fineCount=Math.round(track.length/FINE_STEP);\n const df=track.length/fineCount;\n let fx=0,fz=0;\n fineSamples=[];\n for(let i=0;i<fineCount;i++){\n  const s=i*df;\n  fineSamples.push({\n   x:fx,y:elevation(s),z:fz,\n   angle:heading(s),\n   bank:roadBank(s),\n   width:roadHalfWidth(s),\n   s\n  });\n  const mid=heading(s+df*.5);\n  fx+=sin(mid)*df;\n  fz-=cos(mid)*df;\n }\n for(let i=0;i<fineCount;i++){\n  const f=i/fineCount;\n  fineSamples[i].x-=fx*f;\n  fineSamples[i].z-=fz*f;\n }\n\n // Preserve 4m samples array for Circuit 01 scenery/dash grid and minimap\n sampleCount=Math.round(track.length/STEP);\n samples=[];\n for(let i=0;i<sampleCount;i++){\n  const fi=Math.round(i*STEP/df)%fineCount;\n  const fp=fineSamples[fi];\n  samples.push({\n   x:fp.x,y:fp.y,z:fp.z,\n   angle:fp.angle,s:fp.s\n  });\n }\n\n const xs=samples.map(p=>p.x);\n const zs=samples.map(p=>p.z);\n\n mapBounds={\n  x:(min(...xs)+max(...xs))/2,\n  z:(min(...zs)+max(...zs))/2,\n  scale:303/max(max(...xs)-min(...xs),max(...zs)-min(...zs))\n };\n\n // Spatial hash of centerline points for crossing/terrain/scenery clearance\n vrTrackGrid=new Map();\n for(let i=0;i<samples.length;i++){\n  const p=samples[i];\n  const gx=Math.floor(p.x/VR_GRID_CELL);\n  const gz=Math.floor(p.z/VR_GRID_CELL);\n  const key=gx+\"_\"+gz;\n  let cell=vrTrackGrid.get(key);\n  if(!cell){cell=[];vrTrackGrid.set(key,cell);}\n  cell.push(p);\n }\n}\n\nfunction vrNearestOtherTrack(x,z,excludeS=-1,minDeltaS=95){\n if(!vrTrackGrid)return null;\n const gx=Math.floor(x/VR_GRID_CELL);\n const gz=Math.floor(z/VR_GRID_CELL);\n const L=track.length;\n let bestD=1e9,bestP=null;\n for(let dx=-1;dx<=1;dx++){\n  for(let dz=-1;dz<=1;dz++){\n   const cell=vrTrackGrid.get((gx+dx)+\"_\"+(gz+dz));\n   if(!cell)continue;\n   for(let i=0;i<cell.length;i++){\n    const p=cell[i];\n    if(excludeS>=0){\n     const ds=abs(mod(p.s-excludeS+L*.5,L)-L*.5);\n     if(ds<minDeltaS)continue;\n    }\n    const d=Math.hypot(p.x-x,p.z-z);\n    if(d<bestD){bestD=d;bestP=p;}\n   }\n  }\n }\n return bestP?{dist:bestD,y:bestP.y,s:bestP.s}:null;\n}\n\nfunction vrClearOfRoad(x,z,margin=4){\n if(!vrTrackGrid)return true;\n const gx=Math.floor(x/VR_GRID_CELL);\n const gz=Math.floor(z/VR_GRID_CELL);\n for(let dx=-1;dx<=1;dx++){\n  for(let dz=-1;dz<=1;dz++){\n   const cell=vrTrackGrid.get((gx+dx)+\"_\"+(gz+dz));\n   if(!cell)continue;\n   for(let i=0;i<cell.length;i++){\n    const p=cell[i];\n    const w=roadHalfWidth(p.s);\n    if(Math.hypot(p.x-x,p.z-z)<w+margin)return false;\n   }\n  }\n }\n return true;\n}\n\nfunction vrCatmull(p0,p1,p2,p3,t){\n const t2=t*t,t3=t2*t;\n return .5*(\n  (2*p1)+\n  (-p0+p2)*t+\n  (2*p0-5*p1+4*p2-p3)*t2+\n  (-p0+3*p1-3*p2+p3)*t3\n );\n}\n\nfunction point(s,lateral=0,height=0){\n const L=track.length;\n const f=mod(s,L)/L*fineCount;\n const i=Math.floor(f);\n const t=f-i;\n\n const p0=fineSamples[(i-1+fineCount)%fineCount];\n const p1=fineSamples[i%fineCount];\n const p2=fineSamples[(i+1)%fineCount];\n const p3=fineSamples[(i+2)%fineCount];\n\n const cx=vrCatmull(p0.x,p1.x,p2.x,p3.x,t);\n const cy=vrCatmull(p0.y,p1.y,p2.y,p3.y,t);\n const cz=vrCatmull(p0.z,p1.z,p2.z,p3.z,t);\n\n const a=heading(s);\n const b=vrCompiled?roadBank(s):0;\n if(!b){\n  return V(cx+cos(a)*lateral,cy+height,cz+sin(a)*lateral);\n }\n const w=roadHalfWidth(s);\n const al=abs(lateral);\n const corridor=w+2.4;\n let bankArm=lateral;\n if(al>corridor){\n  const fade=1-vrSmoothstep((al-corridor)/11.5);\n  bankArm=Math.sign(lateral)*corridor*fade;\n }\n const cb=cos(b),sb=sin(b);\n const latX=al<=corridor?lateral*cb:lateral;\n return V(\n  cx+cos(a)*latX-cos(a)*sb*height,\n  cy+height*cb-bankArm*sb,\n  cz+sin(a)*latX-sin(a)*sb*height\n );\n}\n\nfunction placeCar(car,s,x,yaw=0,pitchOverride=null){\n car.position.copy(point(s,x,.012));\n\n const a=heading(s);\n const pitch=Math.atan(pitchOverride!==null?pitchOverride:grade(s));\n const bank=roadBank(s);\n\n car.rotation.order=\"YXZ\";\n car.rotation.y=-a-yaw;\n car.rotation.x=pitch;\n car.rotation.z=-bank;\n}\n\nfunction strip(left,right,height,mat,condition=null,sub=1){\n const positions=[];\n const uvs=[];\n const indices=[];\n const leftFn=typeof left===\"function\"?left:()=>left;\n const rightFn=typeof right===\"function\"?right:()=>right;\n\n for(let i=0;i<sampleCount;i++){\n  if(condition&&!condition(i))continue;\n\n  const s0=i*track.length/sampleCount;\n  const s1=(i+1)*track.length/sampleCount;\n\n  for(let k=0;k<sub;k++){\n   const sa=lerp(s0,s1,k/sub);\n   const sb=lerp(s0,s1,(k+1)/sub);\n   const la=leftFn(sa),ra=rightFn(sa);\n   const lb=leftFn(sb),rb=rightFn(sb);\n\n   const a=point(sa,la,height);\n   const b=point(sa,ra,height);\n   const c=point(sb,rb,height);\n   const d=point(sb,lb,height);\n\n   const start=positions.length/3;\n   for(const p of [a,b,c,d])positions.push(p.x,p.y,p.z);\n   uvs.push(0,sa/8,1,sa/8,1,sb/8,0,sb/8);\n   indices.push(start,start+1,start+2,start,start+2,start+3);\n  }\n }\n\n const g=new T.BufferGeometry();\n g.setAttribute(\"position\",new T.Float32BufferAttribute(positions,3));\n g.setAttribute(\"uv\",new T.Float32BufferAttribute(uvs,2));\n g.setIndex(indices);\n g.computeVertexNormals();\n\n mat.side=T.DoubleSide;\n const mesh=addMesh(world,g,mat);\n mesh.receiveShadow=true;\n return mesh;\n}\n\nfunction makeRoad(){\n const asphaltTexture=trackIndex===0?\n  canvasTexture(512,512,(g,w,h)=>{\n   const random=seeded(82);\n   const img=g.createImageData(w,h);\n   for(let i=0;i<img.data.length;i+=4){\n    const n=clamp(181+random()*65+random()*15,0,255);\n    img.data[i]=n;img.data[i+1]=n;img.data[i+2]=n;img.data[i+3]=255;\n   }\n   g.putImageData(img,0,0);\n   for(let i=0;i<4500;i++){\n    g.fillStyle=`rgba(0,0,0,${random()*.18})`;\n    g.fillRect(random()*w,random()*h,random()*1.4,random()*3.3);\n   }\n   for(let i=0;i<8;i++){\n    const x=(i+.5)*w/8;\n    const grad=g.createLinearGradient(x-10,0,x+10,0);\n    grad.addColorStop(0,\"#11111100\");\n    grad.addColorStop(.5,\"#11111120\");\n    grad.addColorStop(1,\"#11111100\");\n    g.fillStyle=grad;\n    g.fillRect(x-10,0,20,h);\n   }\n  }):\n  vrGetTex(\"asphaltHi\");\n\n asphaltTexture.wrapS=T.RepeatWrapping;\n asphaltTexture.wrapT=T.RepeatWrapping;\n\n const asphalt=new T.MeshStandardMaterial({\n  color:track.asphalt,\n  map:asphaltTexture,\n  bumpMap:trackIndex===0?null:vrGetTex(\"asphaltBump\"),\n  bumpScale:trackIndex===0?0:.04,\n  roughness:track.rain?.28:.86,\n  metalness:track.rain?.29:.03,\n  envMapIntensity:track.rain?1.25:.26\n });\n\n const decalOpts={polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2};\n const white=new T.MeshStandardMaterial({\n  color:trackIndex===0?0xe7edf2:0xf5f9ff,\n  roughness:.52,metalness:.03,...decalOpts\n });\n const red=new T.MeshStandardMaterial({\n  color:trackIndex===0?0xf23950:0xff334e,\n  roughness:.50,metalness:.06,...decalOpts\n });\n const shoulder=standard(0x4b4859,.79,.05);\n\n const sub=2;\n const wL=s=>-roadHalfWidth(s);\n const wR=s=>roadHalfWidth(s);\n\n strip(s=>-roadHalfWidth(s)-2,s=>roadHalfWidth(s)+2,-.045,shoulder,null,sub);\n strip(wL,wR,0,asphalt,null,sub);\n\n for(const side of [-1,1]){\n  strip(\n   s=>side*roadHalfWidth(s)-.095,\n   s=>side*roadHalfWidth(s)+.095,\n   .016,white,null,sub\n  );\n  const kerbA=s=>{\n   const e=side*roadHalfWidth(s);\n   return min(e+side*.13,e+side*.68);\n  };\n  const kerbB=s=>{\n   const e=side*roadHalfWidth(s);\n   return max(e+side*.13,e+side*.68);\n  };\n  strip(kerbA,kerbB,.018,red,i=>i%4<2,sub);\n  strip(kerbA,kerbB,.018,white,i=>i%4>=2,sub);\n }\n\n if(trackIndex===0){\n  for(const x of [-4,0,4]){\n   strip(x-.065,x+.065,.019,white,i=>i%5<2,sub);\n  }\n }else{\n  // Crisp speed-scaled lane lines that narrow cleanly in tight technical sections\n  strip(s=>-.075,s=>.075,.019,white,i=>i%4<2,sub);\n  for(const side of [-1,1]){\n   strip(\n    s=>side*roadHalfWidth(s)*.52-.06,\n    s=>side*roadHalfWidth(s)*.52+.06,\n    .019,white,\n    i=>i%5<2&&roadHalfWidth(i*STEP)>=6.4,\n    sub\n   );\n  }\n }\n\n const startWhite=new T.MeshBasicMaterial({\n  color:0xeaeefa,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3\n });\n const startBlack=new T.MeshStandardMaterial({\n  color:0x121723,roughness:.74,metalness:.02,\n  polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3\n });\n\n const startW=roadHalfWidth(0);\n for(let i=0;i<24;i++){\n  for(let j=0;j<3;j++){\n   const x=-startW+(i+.5)*(startW*2/24);\n   const p=point(j*.56+.27,x,.033);\n   const tile=box(world,(i+j)%2?startWhite:startBlack,\n    p.x,p.y,p.z,startW*2/24,.018,.56);\n   tile.rotation.y=-heading(j*.56);\n  }\n }\n\n // Continuous rails following variable road width and banking\n const railMaterial=standard(0x29374c,.42,.57);\n const railLight=basic(track.rail);\n\n for(const side of [-1,1]){\n  strip(\n   s=>min(side*(roadHalfWidth(s)+1.02),side*(roadHalfWidth(s)+1.24)),\n   s=>max(side*(roadHalfWidth(s)+1.02),side*(roadHalfWidth(s)+1.24)),\n   .73,railLight,null,sub\n  );\n\n  const p=[];\n  const totalSteps=sampleCount*sub;\n  for(let i=0;i<totalSteps;i++){\n   const s=i*track.length/totalSteps;\n   const s2=(i+1)*track.length/totalSteps;\n   const e1=side*(roadHalfWidth(s)+1.13);\n   const e2=side*(roadHalfWidth(s2)+1.13);\n\n   const A=point(s,e1,-.1);\n   const B=point(s2,e2,-.1);\n   const C=point(s2,e2,.73);\n   const D=point(s,e1,.73);\n\n   for(const q of [A,B,C,A,C,D])p.push(q.x,q.y,q.z);\n  }\n\n  const g=new T.BufferGeometry();\n  g.setAttribute(\"position\",new T.Float32BufferAttribute(p,3));\n  g.computeVertexNormals();\n  railMaterial.side=T.DoubleSide;\n  const rail=addMesh(world,g,railMaterial);\n  rail.receiveShadow=true;\n }\n\n // Concrete flyover bridge deck underside & piers for figure-8 crossing (02..12)\n if(vrCompiled){\n  const sFly=vrCompiled.sFly;\n  const deckMat=standard(0x3a4659,.85,.12);\n  const flyCond=i=>{\n   const s=i*STEP;\n   return abs(s-sFly)<58;\n  };\n  strip(s=>-roadHalfWidth(s)-1.5,s=>roadHalfWidth(s)+1.5,-.72,deckMat,flyCond,2);\n  // Side deck fascias\n  for(const side of [-1,1]){\n   const p=[];\n   for(let i=0;i<sampleCount;i++){\n    const s=i*STEP;\n    if(abs(s-sFly)>=58)continue;\n    const s2=(i+1)*STEP;\n    const e1=side*(roadHalfWidth(s)+1.45),e2=side*(roadHalfWidth(s2)+1.45);\n    const A=point(s,e1,-.74),B=point(s2,e2,-.74);\n    const C=point(s2,e2,-.04),D=point(s,e1,-.04);\n    for(const q of [A,B,C,A,C,D])p.push(q.x,q.y,q.z);\n   }\n   if(p.length){\n    const g=new T.BufferGeometry();\n    g.setAttribute(\"position\",new T.Float32BufferAttribute(p,3));\n    g.computeVertexNormals();\n    deckMat.side=T.DoubleSide;\n    addMesh(world,g,deckMat);\n   }\n  }\n  // Twin flyover piers placed safely outside the lower road clearance (+-20m along flyover)\n  for(const ds of [-22,22]){\n   const sp=sFly+ds;\n   const w=roadHalfWidth(sp);\n   for(const side of [-1,1]){\n    const topP=point(sp,side*(w*.72),-.5);\n    const pierH=max(4,topP.y+4);\n    const pier=box(world,deckMat,topP.x,topP.y-pierH*.5,topP.z,1.8,pierH,2.2);\n    pier.rotation.y=-heading(sp);\n   }\n  }\n }\n}\n\n/* ======================= INSTANCED ENVIRONMENT ======================= */\n\nfunction instances(geometry,mat,list,cast=false){\n if(!list.length)return null;\n\n const mesh=new T.InstancedMesh(geometry,mat,list.length);\n const dummy=new T.Object3D();\n const color=new T.Color();\n\n for(let i=0;i<list.length;i++){\n  const p=list[i];\n\n  dummy.position.set(p.x,p.y,p.z);\n\n  dummy.rotation.set(\n   p.rx||0,p.ry||0,p.rz||0,\"YXZ\"\n  );\n\n  dummy.scale.set(p.w||1,p.h||1,p.d||1);\n\n  dummy.updateMatrix();\n\n  mesh.setMatrixAt(i,dummy.matrix);\n\n  if(p.color!==undefined){\n   mesh.setColorAt(i,color.set(p.color));\n  }\n }\n\n mesh.castShadow=cast;\n mesh.receiveShadow=true;\n mesh.computeBoundingSphere();\n\n world.add(mesh);\n return mesh;\n}\n\nfunction addItem(list,s,x,y,w,h,d,color,rot=0){\n const p=point(s,x,y);\n\n list.push({\n  x:p.x,y:p.y,z:p.z,\n  w,h,d,\n  ry:-heading(s)+rot,\n  color\n });\n}\n\n"
);

patchRange(
  "makeSigns variable width + sightline",
  "function makeSigns(){",
  "/* ======================= WEATHER ======================= */",
  `function makeSigns(){
 const gantry=standard(0x16253c,.38,.64);

 const signTexture=canvasTexture(1024,160,(g,w,h)=>{
  const bg=g.createLinearGradient(0,0,w,0);
  bg.addColorStop(0,"#09142b");
  bg.addColorStop(.5,"#192d49");
  bg.addColorStop(1,"#081429");

  g.fillStyle=bg;
  g.fillRect(0,0,w,h);

  g.fillStyle="#14f7ff";
  g.fillRect(0,0,w,7);

  g.fillStyle="#ff3867";
  g.fillRect(0,h-7,w,7);

  g.fillStyle="#f5ffff";
  g.font="italic 1000 87px Arial";
  g.textAlign="center";
  g.fillText("VOLT  RUSH",w/2,111);
 });

 const signMat=new T.MeshBasicMaterial({
  map:signTexture,
  side:T.DoubleSide
 });

 for(let i=0;i<3;i++){
  const s=i*track.length/3;
  const w=roadHalfWidth(s);
  const frame=new T.Group();

  frame.position.copy(point(s));
  frame.rotation.y=-heading(s);

  world.add(frame);

  for(const side of [-1,1]){
   box(frame,gantry,side*(w+1.49),3.57,0,
    .37,7.14,.45);

   box(frame,material.cyan,side*(w+1.275),3.57,.07,
    .046,6.95,.18);
  }

  box(frame,gantry,0,6.62,0,
   w*2+3.3,1.87,.43);

  addMesh(frame,new T.PlaneGeometry(w*2+1.9,1.68),
   signMat,0,6.61,.231);

  if(i===0){
   for(let j=-2;j<=2;j++){
    const led=addMesh(frame,
     new T.SphereGeometry(.133,12,8),
     basic(0x42ff99),j*.56,5.37,.10);

    led.userData.startLight=true;
   }
  }
 }

 const arrowTex=canvasTexture(256,128,(g,w,h)=>{
  g.fillStyle="#121c31";
  g.fillRect(0,0,w,h);

  g.strokeStyle="#ffdb49";
  g.lineWidth=19;

  for(let i=0;i<3;i++){
   g.beginPath();
   g.moveTo(18+i*79,12);
   g.lineTo(65+i*79,64);
   g.lineTo(18+i*79,116);
   g.stroke();
  }
 });

 const arrowMat=new T.MeshBasicMaterial({
  map:arrowTex,side:T.DoubleSide
 });

 if(trackIndex===0){
  for(let i=0;i<sampleCount;i+=8){
   const s=samples[i].s;
   const bend=curvature(s);
   if(abs(bend)<.0042)continue;
   const side=bend>0?-1:1;
   const sign=addMesh(world,new T.PlaneGeometry(4.3,2.15),arrowMat);
   sign.position.copy(point(s,side*11.55,2.18));
   sign.rotation.y=-heading(s)-side*.3;
   if(bend<0)sign.scale.x=-1;
  }
 }else{
  // Place curve chevrons + advance braking cue signs on sharp corners
  const stepM=16;
  for(let s=stepM;s<track.length;s+=stepM){
   const bend=curvature(s);
   const bendAhead=curvature(s+36);
   const useBend=abs(bend)>=.0055?bend:(abs(bendAhead)>=.011?bendAhead:0);
   if(!useBend)continue;
   const side=useBend>0?-1:1;
   const w=roadHalfWidth(s);
   const p=point(s,side*(w+2.85),2.35);
   if(!vrClearOfRoad(p.x,p.z,1.2))continue;
   const sign=addMesh(world,new T.PlaneGeometry(4.6,2.25),arrowMat);
   sign.position.copy(p);
   sign.rotation.y=-heading(s)-side*.28;
   if(useBend<0)sign.scale.x=-1;
  }
 }
}

`
);

patch(
  "disposeWorld global texture guard",
  ` for(const mat of mats){
  if(mat.map)mat.map.dispose();
  mat.dispose();
 }`,
  ` for(const mat of mats){
  for(const k of ["map","bumpMap","roughnessMap","emissiveMap"]){
   if(mat[k]&&!vrGlobalTextures.has(mat[k]))mat[k].dispose();
  }
  mat.dispose();
 }`
);

/* ------------------------------------------------------------------ */
/* 6. ENVIRONMENTS (01 FROZEN, 02..12 BESPOKE TERRAIN/SKY/PROPS)      */
/* ------------------------------------------------------------------ */

patch(
  "vrUpdateLighting customFloor & per-circuit water",
  ` if(WTwater&&WTwater.material.uniforms){

  const uniforms=WTwater.material.uniforms;

  if(uniforms.horizonColor&&scene.fog){
   uniforms.horizonColor.value.copy(scene.fog.color);
  }

  if(uniforms.deepColor){
   uniforms.deepColor.value.setHex(
    vrBase()===1?0x075f81:0x173a56
   ).multiplyScalar(1-n*.77);
  }

  if(uniforms.lightColor){
   uniforms.lightColor.value.setHex(
    vrBase()===1?0x46cbd5:0x6b94ad
   ).multiplyScalar(1-n*.69);
  }
 }`,
  ` if(WTwater&&WTwater.material.uniforms){

  const uniforms=WTwater.material.uniforms;

  if(uniforms.horizonColor&&scene.fog){
   uniforms.horizonColor.value.copy(scene.fog.color);
  }

  if(!WTwater.userData.customFloor){
   const wp={
    1:[0x075f81,0x46cbd5],
    3:[0x113a4e,0x558ca4],
    4:[0x071934,0x365987],
    5:[0x0a4f74,0x49b6c7],
    6:[0x163957,0x698eb2],
    8:[0x072642,0x3d88ad],
    9:[0x0d4638,0x37856b]
   }[trackIndex]||[0x173a56,0x6b94ad];

   if(uniforms.deepColor){
    uniforms.deepColor.value.setHex(wp[0]).multiplyScalar(1-n*.77);
   }

   if(uniforms.lightColor){
    uniforms.lightColor.value.setHex(wp[1]).multiplyScalar(1-n*.69);
   }
  }
 }`
);

patchRange(
  "sky, terrain, mountains, water",
  "function WTmakeSky(){",
  "/* ======================= FACADE TEXTURES ======================= */",
  "// VOLT RUSH 3.0 — Shared Procedural PBR Texture Cache + Sky + Terrain + Mountains + Water + Bespoke Scenery\n//Note: Circuit 01 (trackIndex === 0) is strictly gated to its exact 2.0 implementation.\n\nconst vrGlobalTextures=new Set();\nconst vrTexCache={};\n\nfunction vrMakeTex(key,w,h,draw,rx=1,ry=1){\n if(vrTexCache[key])return vrTexCache[key];\n const tex=canvasTexture(w,h,draw);\n tex.wrapS=T.RepeatWrapping;\n tex.wrapT=T.RepeatWrapping;\n tex.repeat.set(rx,ry);\n vrGlobalTextures.add(tex);\n vrTexCache[key]=tex;\n return tex;\n}\n\nfunction vrGetTex(key){\n if(vrTexCache[key])return vrTexCache[key];\n if(key===\"asphaltHi\"||key===\"asphaltBump\"){\n  vrMakeTex(\"asphaltHi\",512,512,(g,w,h)=>{\n   const rnd=seeded(1082);\n   const img=g.createImageData(w,h);\n   for(let i=0;i<img.data.length;i+=4){\n    const v=clamp(172+rnd()*70+rnd()*14,0,255);\n    img.data[i]=v;img.data[i+1]=v;img.data[i+2]=v;img.data[i+3]=255;\n   }\n   g.putImageData(img,0,0);\n   for(let i=0;i<5500;i++){\n    g.fillStyle=rnd()>.3?\"rgba(0,0,0,.22)\":\"rgba(255,255,255,.10)\";\n    g.fillRect(rnd()*w,rnd()*h,rnd()*1.8,rnd()*3.6);\n   }\n   for(const lx of [.27,.73]){\n    const gr=g.createLinearGradient(w*(lx-.09),0,w*(lx+.09),0);\n    gr.addColorStop(0,\"#00000000\");gr.addColorStop(.5,\"#0a0f1830\");gr.addColorStop(1,\"#00000000\");\n    g.fillStyle=gr;g.fillRect(w*(lx-.09),0,w*.18,h);\n   }\n  });\n  vrMakeTex(\"asphaltBump\",256,256,(g,w,h)=>{\n   const rnd=seeded(2082);\n   const img=g.createImageData(w,h);\n   for(let i=0;i<img.data.length;i+=4){\n    const v=clamp(100+rnd()*155,0,255);\n    img.data[i]=v;img.data[i+1]=v;img.data[i+2]=v;img.data[i+3]=255;\n   }\n   g.putImageData(img,0,0);\n  });\n  return vrTexCache[key];\n }\n if(key===\"rock\"||key===\"rockBump\"){\n  vrMakeTex(\"rock\",256,256,(g,w,h)=>{\n   const rnd=seeded(3101);\n   g.fillStyle=\"#8a827c\";g.fillRect(0,0,w,h);\n   for(let y=0;y<h;y+=4){\n    const s=115+Math.sin(y*.16)*28+rnd()*36;\n    g.fillStyle=`rgb(${s},${s*.93},${s*.88})`;\n    g.fillRect(0,y,w,4);\n   }\n   for(let i=0;i<320;i++){\n    g.fillStyle=rnd()>.5?\"rgba(20,16,14,.20)\":\"rgba(245,235,220,.14)\";\n    g.fillRect(rnd()*w,rnd()*h,4+rnd()*26,1.5+rnd()*4);\n   }\n  });\n  vrMakeTex(\"rockBump\",256,256,(g,w,h)=>{\n   const rnd=seeded(3102);\n   g.fillStyle=\"#808080\";g.fillRect(0,0,w,h);\n   for(let y=0;y<h;y+=3){\n    const s=clamp(95+Math.sin(y*.22)*45+rnd()*55,0,255);\n    g.fillStyle=`rgb(${s},${s},${s})`;g.fillRect(0,y,w,3);\n   }\n  });\n  return vrTexCache[key];\n }\n if(key===\"concrete\"||key===\"concreteBump\"){\n  vrMakeTex(\"concrete\",256,256,(g,w,h)=>{\n   const rnd=seeded(4101);\n   g.fillStyle=\"#c9cfd6\";g.fillRect(0,0,w,h);\n   for(let i=0;i<1800;i++){\n    const v=160+rnd()*70;\n    g.fillStyle=`rgba(${v},${v},${v},.18)`;\n    g.fillRect(rnd()*w,rnd()*h,2+rnd()*6,2+rnd()*6);\n   }\n   g.strokeStyle=\"rgba(25,35,48,.32)\";g.lineWidth=2;\n   for(let y=0;y<h;y+=64){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}\n   for(let x=0;x<w;x+=64){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}\n   const ao=g.createLinearGradient(0,h*.75,0,h);\n   ao.addColorStop(0,\"rgba(0,0,0,0)\");ao.addColorStop(1,\"rgba(0,0,0,.22)\");\n   g.fillStyle=ao;g.fillRect(0,0,w,h);\n  });\n  vrMakeTex(\"concreteBump\",256,256,(g,w,h)=>{\n   g.fillStyle=\"#909090\";g.fillRect(0,0,w,h);\n   g.strokeStyle=\"#353535\";g.lineWidth=3;\n   for(let y=0;y<h;y+=64){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}\n   for(let x=0;x<w;x+=64){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}\n  });\n  return vrTexCache[key];\n }\n if(key===\"metal\"||key===\"metalBump\"){\n  vrMakeTex(\"metal\",256,256,(g,w,h)=>{\n   const rnd=seeded(5101);\n   g.fillStyle=\"#b8c3cf\";g.fillRect(0,0,w,h);\n   for(let y=0;y<h;y+=2){\n    const s=160+rnd()*45;\n    g.fillStyle=`rgba(${s},${s+6},${s+12},.28)`;\n    g.fillRect(0,y,w,1.5);\n   }\n   g.strokeStyle=\"rgba(18,28,42,.38)\";g.lineWidth=2;\n   for(let y=0;y<h;y+=42){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}\n   for(let x=0;x<w;x+=85){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}\n  });\n  vrMakeTex(\"metalBump\",256,256,(g,w,h)=>{\n   g.fillStyle=\"#8a8a8a\";g.fillRect(0,0,w,h);\n   g.strokeStyle=\"#303030\";g.lineWidth=2;\n   for(let y=0;y<h;y+=42){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}\n  });\n  return vrTexCache[key];\n }\n if(key===\"wood\"||key===\"woodBump\"){\n  vrMakeTex(\"wood\",256,256,(g,w,h)=>{\n   const rnd=seeded(6101);\n   g.fillStyle=\"#a67c5b\";g.fillRect(0,0,w,h);\n   for(let x=0;x<w;x+=3){\n    const v=125+Math.sin(x*.22)*22+rnd()*30;\n    g.fillStyle=`rgb(${v},${v*.73},${v*.54})`;\n    g.fillRect(x,0,3,h);\n   }\n   g.strokeStyle=\"rgba(40,22,12,.35)\";g.lineWidth=2;\n   for(let x=0;x<w;x+=32){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}\n  });\n  vrMakeTex(\"woodBump\",256,256,(g,w,h)=>{\n   const rnd=seeded(6102);\n   g.fillStyle=\"#888888\";g.fillRect(0,0,w,h);\n   for(let x=0;x<w;x+=3){\n    const v=clamp(110+Math.sin(x*.24)*35+rnd()*45,0,255);\n    g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(x,0,3,h);\n   }\n  });\n  return vrTexCache[key];\n }\n if(key===\"foliage\"||key===\"foliageBump\"){\n  vrMakeTex(\"foliage\",256,256,(g,w,h)=>{\n   const rnd=seeded(7101);\n   g.fillStyle=\"#9fb89f\";g.fillRect(0,0,w,h);\n   for(let i=0;i<900;i++){\n    const v=120+rnd()*125;\n    g.fillStyle=`rgba(${v},${clamp(v+18,0,255)},${v*.9},.45)`;\n    g.beginPath();g.arc(rnd()*w,rnd()*h,3+rnd()*10,0,TAU);g.fill();\n   }\n  });\n  vrMakeTex(\"foliageBump\",256,256,(g,w,h)=>{\n   const rnd=seeded(7102);\n   g.fillStyle=\"#787878\";g.fillRect(0,0,w,h);\n   for(let i=0;i<700;i++){\n    const v=80+rnd()*170;\n    g.fillStyle=`rgba(${v},${v},${v},.5)`;\n    g.beginPath();g.arc(rnd()*w,rnd()*h,3+rnd()*9,0,TAU);g.fill();\n   }\n  });\n  return vrTexCache[key];\n }\n if(key===\"ice\"||key===\"iceBump\"){\n  vrMakeTex(\"ice\",256,256,(g,w,h)=>{\n   const rnd=seeded(8101);\n   g.fillStyle=\"#d6f4ff\";g.fillRect(0,0,w,h);\n   for(let i=0;i<160;i++){\n    g.strokeStyle=rnd()>.45?\"rgba(120,210,255,.35)\":\"rgba(255,255,255,.55)\";\n    g.lineWidth=1+rnd()*2.4;\n    const x=rnd()*w,y=rnd()*h;\n    g.beginPath();g.moveTo(x,y);g.lineTo(x+(rnd()-.5)*70,y+(rnd()-.5)*70);g.stroke();\n   }\n  });\n  vrMakeTex(\"iceBump\",256,256,(g,w,h)=>{\n   const rnd=seeded(8102);\n   g.fillStyle=\"#909090\";g.fillRect(0,0,w,h);\n   for(let i=0;i<140;i++){\n    g.strokeStyle=rnd()>.5?\"#ffffff\":\"#404040\";g.lineWidth=1.5+rnd()*2;\n    const x=rnd()*w,y=rnd()*h;\n    g.beginPath();g.moveTo(x,y);g.lineTo(x+(rnd()-.5)*65,y+(rnd()-.5)*65);g.stroke();\n   }\n  });\n  return vrTexCache[key];\n }\n if(key===\"sand\"||key===\"sandBump\"){\n  vrMakeTex(\"sand\",256,256,(g,w,h)=>{\n   const rnd=seeded(9101);\n   g.fillStyle=\"#d9be92\";g.fillRect(0,0,w,h);\n   for(let y=0;y<h;y+=3){\n    const s=185+Math.sin(y*.36)*18+rnd()*20;\n    g.fillStyle=`rgb(${s},${s*.90},${s*.74})`;\n    g.fillRect(0,y,w,3);\n   }\n  });\n  vrMakeTex(\"sandBump\",256,256,(g,w,h)=>{\n   g.fillStyle=\"#808080\";g.fillRect(0,0,w,h);\n   for(let y=0;y<h;y+=2){\n    const s=Math.round(128+Math.sin(y*.38)*65);\n    g.fillStyle=`rgb(${s},${s},${s})`;g.fillRect(0,y,w,2);\n   }\n  });\n  return vrTexCache[key];\n }\n if(key===\"solar\"||key===\"solarBump\"){\n  vrMakeTex(\"solar\",256,256,(g,w,h)=>{\n   g.fillStyle=\"#123a63\";g.fillRect(0,0,w,h);\n   g.strokeStyle=\"#6cbbe8\";g.lineWidth=2;\n   for(let y=0;y<h;y+=32){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}\n   for(let x=0;x<w;x+=32){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}\n   g.strokeStyle=\"#a8e2ff55\";g.lineWidth=1;\n   for(let x=16;x<w;x+=32){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}\n  });\n  vrMakeTex(\"solarBump\",256,256,(g,w,h)=>{\n   g.fillStyle=\"#909090\";g.fillRect(0,0,w,h);\n   g.strokeStyle=\"#353535\";g.lineWidth=3;\n   for(let y=0;y<h;y+=32){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}\n   for(let x=0;x<w;x+=32){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}\n  });\n  return vrTexCache[key];\n }\n return null;\n}\n\nfunction vrDrawCircuitHorizon(g,w,h,phase,random){\n const night=phase===2,sunset=phase===1;\n // Aurora curtains for 09 Arctic Pulse\n if(trackIndex===8){\n  const cols=night?[\"#22ffaa55\",\"#2be8ff44\",\"#9e6eff40\"]:[\"#38ffb82a\",\"#3ce2ff24\",\"#a478ff20\"];\n  for(let k=0;k<3;k++){\n   g.beginPath();\n   for(let x=0;x<=w;x+=8){\n    const a=x/w*TAU;\n    const y=h*(.18+k*.035+.04*sin(a*3+k)+.025*cos(a*7-k));\n    if(x===0)g.moveTo(x,y);else g.lineTo(x,y);\n   }\n   for(let x=w;x>=0;x-=8){\n    const a=x/w*TAU;\n    const y=h*(.34+k*.03+.03*sin(a*4+k));\n    g.lineTo(x,y);\n   }\n   g.closePath();\n   const ag=g.createLinearGradient(0,h*.14,0,h*.38);\n   ag.addColorStop(0,\"rgba(0,0,0,0)\");\n   ag.addColorStop(.45,cols[k]);\n   ag.addColorStop(1,\"rgba(0,0,0,0)\");\n   g.fillStyle=ag;g.fill();\n  }\n }\n // Solar Eclipse Corona for 12 Eclipse Protocol\n if(trackIndex===11){\n  const ex=w*.742,ey=h*(night?.363:phase===0?.31:.421);\n  const er=night?30:44;\n  const cor=g.createRadialGradient(ex,ey,er*.8,ex,ey,er*4.2);\n  cor.addColorStop(0,\"#e4b8ffff\");\n  cor.addColorStop(.18,\"#7c48ffaa\");\n  cor.addColorStop(.55,\"#25186633\");\n  cor.addColorStop(1,\"#00000000\");\n  g.fillStyle=cor;g.fillRect(ex-er*5,ey-er*5,er*10,er*10);\n  g.beginPath();g.arc(ex,ey,er*.88,0,TAU);\n  g.fillStyle=\"#070618\";g.fill();\n }\n // Circuit-specific 5-layer horizon silhouette\n for(let layer=0;layer<5;layer++){\n  const base=h*(.495+layer*.008);\n  const palettes=[\n   [\"#8fc2cc\",\"#6ea9b9\",\"#5891a4\",\"#447c94\",\"#306582\"], // 02 coast headlands\n   [\"#c48163\",\"#b57052\",\"#9b5a42\",\"#854938\",\"#6b3c30\"], // 03 flat mesas\n   [\"#cedde8\",\"#adc2d4\",\"#90a9c1\",\"#708da9\",\"#526d88\"], // 04 alpine peaks\n   [\"#1d2c4a\",\"#182640\",\"#132037\",\"#0e192d\",\"#0a1222\"], // 05 metro skyline\n   [\"#a79db8\",\"#8d85a3\",\"#757191\",\"#636182\",\"#4d5170\"], // 06 world tour\n   [\"#8f85ac\",\"#756c94\",\"#5d567c\",\"#4a4468\",\"#353252\"], // 07 sakura indigo hills & pagoda\n   [\"#d7b072\",\"#c79b5c\",\"#b08448\",\"#976f3b\",\"#7c5b31\"], // 08 golden desert dunes\n   [\"#bfe5f7\",\"#9bcde6\",\"#7ab2d1\",\"#5c94b5\",\"#427594\"], // 09 glacial icebergs\n   [\"#638d86\",\"#4e7872\",\"#3d645f\",\"#2e514d\",\"#213f3c\"], // 10 karst pinnacles\n   [\"#5e3438\",\"#4b262c\",\"#3a1d23\",\"#2b151c\",\"#1d0f15\"], // 11 volcanic caldera\n   [\"#2e2758\",\"#231d47\",\"#1a1638\",\"#13102b\",\"#0d0b20\"]  // 12 megastructures\n  ];\n  const nightTint=[\"#1c2a46\",\"#17243d\",\"#121d33\",\"#0e172a\",\"#0a1120\"];\n  const col=night?(trackIndex===10?\"#35171c\":trackIndex===11?\"#161233\":nightTint[layer]):\n   sunset&&trackIndex!==10&&trackIndex!==11?\n   [\"#a46e8e\",\"#87597a\",\"#704b6c\",\"#5d4061\",\"#483454\"][layer]:\n   palettes[clamp(trackIndex-1,0,10)][layer];\n\n  g.beginPath();\n  g.moveTo(0,h);\n  for(let x=0;x<=w;x+=4){\n   const a=x/w*TAU;\n   let hh=0;\n   switch(trackIndex){\n    case 1: // Coast headlands & islands\n     hh=max(0,sin(a*3+layer)*.55+sin(a*8+layer*2)*.3+cos(a*17)*.14)*24;\n     break;\n    case 2: // Flat-topped stepped canyon mesas\n     hh=clamp(sin(a*6+layer*1.3)*.7+cos(a*11)*.4,-.1,.58)*48;\n     break;\n    case 3: // Sharp alpine peaks\n     hh=abs(sin(a*5+layer)*.52+sin(a*13+layer*2)*.32+cos(a*27)*.16)*56;\n     break;\n    case 4: // Skyscraper skyline\n     hh=(Math.floor(abs(sin(a*23+layer*2)+cos(a*41)) * 4)/4)*52;\n     break;\n    case 6: // Layered sakura ridges + distant pagoda steps\n     hh=(.35+.35*sin(a*4+layer)+.2*cos(a*9+layer))*42+(abs(sin(a*3-1))<.04?18:0);\n     break;\n    case 7: // Erg dunes + solar receiver spire\n     hh=(.3+.4*sin(a*5+layer)+.18*sin(a*12))*28+(abs(sin(a*2+.4))<.018?44:0);\n     break;\n    case 8: // Jagged polar icebergs\n     hh=abs(sin(a*9+layer*2)*.55+cos(a*19)*.35+sin(a*37)*.15)*46;\n     break;\n    case 9: // Sheer karst limestone pinnacles\n     hh=Math.pow(abs(sin(a*11+layer*1.5)*.65+cos(a*23)*.35),.42)*54;\n     break;\n    case 10: // Volcanic caldera + cones\n     hh=(.35+.35*abs(sin(a*4+layer))+.25*cos(a*13))*44+(abs(sin(a*3+.9))<.08?26:0);\n     break;\n    case 11: // Pyramidal arcologies + orbital horizon towers\n     hh=(Math.floor(abs(sin(a*14+layer)+.5*cos(a*29))*5)/5)*58;\n     break;\n    default: // 06 World Tour composite\n     hh=(.45+.28*sin(a*7+layer)+.18*cos(a*17))*42;\n   }\n   g.lineTo(x,base-hh*(1-layer*.12));\n  }\n  g.lineTo(w,h);g.closePath();\n  g.fillStyle=col;g.fill();\n }\n}\n\nfunction WTmakeSky(){\n if(sky){\n  for(const texture of vrSkyTextures)texture.dispose();\n  vrSkyTextures=[];\n  sky.geometry.dispose();\n  sky.material.dispose();\n  scene.remove(sky);\n }\n\n const vrCreateSkyTexture=(phase)=>\n  canvasTexture(2048,1024,(g,w,h)=>{\n   const random=seeded(2701+trackIndex);\n   const colors=vrPalettes[phase].sky.map((color,i)=>{\n    const mixed=new T.Color(color);\n    mixed.lerp(new T.Color(track.sky[i]),trackIndex>=6?.24:.12);\n    return \"#\"+mixed.getHexString();\n   });\n\n   const gradient=g.createLinearGradient(0,0,0,h);\n   gradient.addColorStop(0,colors[0]);\n   gradient.addColorStop(.285,colors[1]);\n   gradient.addColorStop(.44,colors[2]);\n   gradient.addColorStop(.505,colors[3]);\n   gradient.addColorStop(.575,trackIndex===10?\"#3a2024\":trackIndex===11?\"#1c1836\":\"#566178\");\n   gradient.addColorStop(1,trackIndex===10?\"#140a0e\":trackIndex===11?\"#070718\":\"#101828\");\n\n   g.fillStyle=gradient;\n   g.fillRect(0,0,w,h);\n\n   const night=phase===2;\n   if(night||phase===1){\n    const count=night?4200:950;\n    for(let i=0;i<count;i++){\n     const x=random()*w,y=random()*h*.435;\n     const r=random()**3*1.6+.24;\n     g.fillStyle=\"rgba(226,240,255,\"+(random()*(night?.85:.45))+\")\";\n     g.beginPath();g.arc(x,y,r,0,TAU);g.fill();\n    }\n   }\n\n   const sx=w*.742;\n   const sy=h*(phase===2?.363:phase===0?.31:.421);\n   const sr=night?24:46;\n\n   if(trackIndex!==11){\n    const glow=g.createRadialGradient(sx,sy,0,sx,sy,sr*5.3);\n    glow.addColorStop(0,night?\"#cceaffbd\":\"#ffdf9bed\");\n    glow.addColorStop(.28,night?\"#8cb8ff40\":\"#ffc57c59\");\n    glow.addColorStop(1,\"#ffffff00\");\n    g.fillStyle=glow;\n    g.fillRect(sx-sr*6,sy-sr*6,sr*12,sr*12);\n    g.beginPath();g.arc(sx,sy,sr,0,TAU);\n    g.fillStyle=night?\"#e0efff\":\"#fff5cb\";g.fill();\n   }\n\n   const cloudCount=night?90:120;\n   for(let i=0;i<cloudCount;i++){\n    const startX=random()*w,startY=h*(.16+random()*.28);\n    const length=35+random()*215,scale=.4+random()*1.6;\n    for(let j=0;j<18;j++){\n     const x=startX+(random()-.5)*length;\n     const y=startY+(random()-.5)*23*scale;\n     const size=(7+random()*32)*scale;\n     const cloud=g.createRadialGradient(x,y,0,x,y,size);\n     const alpha=night?.037:.025+random()*.036;\n     const cc=trackIndex===6&&!night?\"255,222,235\":trackIndex===10?\"220,165,145\":\"255,244,229\";\n     cloud.addColorStop(0,\"rgba(\"+cc+\",\"+alpha+\")\");\n     cloud.addColorStop(1,\"rgba(255,255,255,0)\");\n     g.save();g.translate(x,y);g.scale(1,.25+random()*.27);g.translate(-x,-y);\n     g.fillStyle=cloud;g.fillRect(x-size,y-size,size*2,size*2);\n     g.restore();\n    }\n   }\n\n   if(trackIndex===0){\n    for(let layer=0;layer<5;layer++){\n     const base=h*(.49+layer*.009);\n     const amplitude=16+random()*31;\n     const colorsByRoute=[\n      [\"#a37497\",\"#845f83\",\"#725577\",\"#604c70\",\"#463d61\"],\n      [\"#a2c6cf\",\"#87b5c3\",\"#75a6b6\",\"#6295aa\",\"#427b98\"],\n      [\"#c48368\",\"#b97659\",\"#a36350\",\"#8f5344\",\"#74483d\"],\n      [\"#c3d1dc\",\"#a2b7ca\",\"#889fb8\",\"#6c8ba4\",\"#536f86\"],\n      [\"#253554\",\"#20314f\",\"#182945\",\"#14243e\",\"#101d34\"],\n      [\"#aca6bd\",\"#938ca9\",\"#7b7898\",\"#6d6c8e\",\"#555d7a\"]\n     ];\n     g.beginPath();g.moveTo(0,h);\n     for(let x=0;x<=w;x+=4){\n      const a=x/w*TAU;\n      const height=sin(a*7+layer)*.39+sin(a*13+layer*2)*.24+\n       sin(a*29+layer)*.18+sin(a*51+layer)*.09+sin(a*97)*.05;\n      g.lineTo(x,base-amplitude*(height+.64)-random()*5);\n     }\n     g.lineTo(w,h);g.closePath();\n     g.fillStyle=colorsByRoute[phase===2?4:phase===1?0:Math.min(vrBase(),3)][layer];\n     g.fill();\n    }\n   }else{\n    vrDrawCircuitHorizon(g,w,h,phase,random);\n   }\n  });\n\n vrSkyTextures=[0,1,2].map(vrCreateSkyTexture);\n const initialWeights=vrWeights();\n vrSkyWeights=new T.Vector3(initialWeights[0],initialWeights[1],initialWeights[2]);\n const tex=vrSkyTextures[initialWeights.indexOf(Math.max(...initialWeights))];\n\n const skyMat=new T.ShaderMaterial({\n  uniforms:{\n   dayMap:{value:vrSkyTextures[0]},\n   eveningMap:{value:vrSkyTextures[1]},\n   nightMap:{value:vrSkyTextures[2]},\n   weights:{value:vrSkyWeights}\n  },\n  vertexShader:[\n   \"varying vec2 skyUV;\",\n   \"void main(){\",\n   \"skyUV=uv;\",\n   \"gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);\",\n   \"}\"\n  ].join(\"\\n\"),\n  fragmentShader:[\n   \"uniform sampler2D dayMap;\",\n   \"uniform sampler2D eveningMap;\",\n   \"uniform sampler2D nightMap;\",\n   \"uniform vec3 weights;\",\n   \"varying vec2 skyUV;\",\n   \"void main(){\",\n   \"vec3 c=texture2D(dayMap,skyUV).rgb*weights.x;\",\n   \"c+=texture2D(eveningMap,skyUV).rgb*weights.y;\",\n   \"c+=texture2D(nightMap,skyUV).rgb*weights.z;\",\n   \"gl_FragColor=vec4(c,1.0);\",\n   \"#include <colorspace_fragment>\",\n   \"}\"\n  ].join(\"\\n\"),\n  side:T.BackSide,depthWrite:false,fog:false,toneMapped:false\n });\n\n sky=addMesh(scene,new T.SphereGeometry(1100,64,32),skyMat);\n sky.renderOrder=-100;\n\n if(environmentRT)environmentRT.dispose();\n const env=tex.clone();\n env.mapping=T.EquirectangularReflectionMapping;\n env.needsUpdate=true;\n environmentRT=pmrem.fromEquirectangular(env);\n scene.environment=environmentRT.texture;\n env.dispose();\n\n const density=[\n  .00265,.00215,.0025,.00232,.0042,.00242,\n  .00245,.00225,.00260,.00340,.00285,.00295\n ][trackIndex]||.0025;\n\n scene.fog=new T.FogExp2(track.fog,density);\n hemi.color.setHex(track.ambient);\n hemi.intensity=trackIndex===4?1.62:1.87;\n sun.color.setHex(track.light);\n sun.intensity=trackIndex===4?1.77:trackIndex===1?3.45:3.15;\n rimLight.intensity=trackIndex===4?1.5:1.06;\n renderer.toneMappingExposure=trackIndex===4?1.27:trackIndex===1?1.05:1.13;\n}\n\n/* ======================= TERRAIN ======================= */\n\nfunction WTnoise(x,z){\n return (\n  sin(x*.021+z*.012)*.36+\n  sin(x*.046-z*.031)*.25+\n  cos(x*.082+z*.063)*.15+\n  sin(x*.154-z*.12)*.09+\n  cos(z*.27)*.045\n );\n}\n\nfunction vrTerrainBiomeAt(s){\n if(trackIndex!==5)return trackIndex;\n const f=mod(s,track.length)/track.length;\n if(f<.24)return 4;\n if(f<.47)return 1;\n if(f<.70)return 2;\n return 3;\n}\n\nfunction WTterrain(){\n const random=seeded(810+trackIndex);\n\n if(trackIndex===0){\n  const distances=[9.6,12,16,22,30,43,60,85,115,150,205,275];\n  const stride=3;\n  for(const side of [-1,1]){\n   const positions=[],colors=[],indices=[];\n   let rows=0;\n   for(let i=0;i<=sampleCount;i+=stride){\n    const s=min(i,sampleCount)*track.length/sampleCount;\n    for(let j=0;j<distances.length;j++){\n     const d=distances[j];\n     const p=point(s,side*d);\n     const n=WTnoise(p.x,p.z);\n     let h=-.82+n*.38;\n     if(d>28)h=-1.3+n*.62;\n     const c=new T.Color(0x505c66);\n     c.multiplyScalar(.84+n*.09);\n     if(j===0)h=-.22;\n     c.multiplyScalar(.91+random()*.115+n*.055);\n     positions.push(p.x,p.y+h,p.z);\n     colors.push(c.r,c.g,c.b);\n    }\n    if(rows>0){\n     const count=distances.length;\n     for(let j=0;j<count-1;j++){\n      const a=(rows-1)*count+j,b=a+1,c=a+count,d=c+1;\n      if(side>0)indices.push(a,b,d,a,d,c);\n      else indices.push(a,d,b,a,c,d);\n     }\n    }\n    rows++;\n   }\n   const g=new T.BufferGeometry();\n   g.setAttribute(\"position\",new T.Float32BufferAttribute(positions,3));\n   g.setAttribute(\"color\",new T.Float32BufferAttribute(colors,3));\n   g.setIndex(indices);\n   g.computeVertexNormals();\n   const mat=new T.MeshStandardMaterial({\n    color:0xffffff,vertexColors:true,roughness:.94,metalness:.015,side:T.DoubleSide\n   });\n   const terrain=addMesh(world,g,mat);\n   terrain.receiveShadow=true;\n  }\n  return;\n }\n\n // Circuits 02..12: bespoke landforms, textured PBR surfaces, and crossing clearance\n const offsets=[1.6,4.2,8.5,14,22,33,48,70,100,140,195,260];\n const stride=3;\n const texMap={\n  1:[\"sand\",\"sandBump\"],2:[\"rock\",\"rockBump\"],3:[\"rock\",\"rockBump\"],\n  4:[\"concrete\",\"concreteBump\"],5:[\"rock\",\"rockBump\"],6:[\"foliage\",\"foliageBump\"],\n  7:[\"sand\",\"sandBump\"],8:[\"ice\",\"iceBump\"],9:[\"foliage\",\"foliageBump\"],\n  10:[\"rock\",\"rockBump\"],11:[\"metal\",\"metalBump\"]\n }[trackIndex]||[\"rock\",\"rockBump\"];\n\n const tMap=vrGetTex(texMap[0]);\n const tBump=vrGetTex(texMap[1]);\n\n for(const side of [-1,1]){\n  const positions=[],colors=[],uvs=[],indices=[];\n  let rows=0;\n  for(let i=0;i<=sampleCount;i+=stride){\n   const s=min(i,sampleCount)*track.length/sampleCount;\n   const wRoad=roadHalfWidth(s);\n   const env=vrTerrainBiomeAt(s);\n   const shoreSide=side===1;\n\n   for(let j=0;j<offsets.length;j++){\n    const d=wRoad+offsets[j];\n    const p=point(s,side*d);\n    const n=WTnoise(p.x,p.z);\n    const n2=WTnoise(p.z*.7,p.x*.91);\n    const rise=clamp((offsets[j]-3.5)/95,0,1);\n\n    let h=-.35,c;\n    if(env===1){ // 02 Azure Coast: sandy bay right, terraced coastal cliffs left\n     if(shoreSide){\n      h=-.38-max(0,offsets[j]-2)*.55;\n      c=new T.Color(offsets[j]<10?0xd8c89e:0xc7b382);\n     }else{\n      h=-.3+rise*(11+24*(n+.75))+Math.floor(rise*3)*1.8;\n      c=new T.Color(offsets[j]<14?0x7b9a5b:0x4e794c);\n     }\n    }else if(env===2){ // 03 Crimson Canyon: stepped sandstone strata\n     const shelf=10+abs(n)*28+abs(n2)*24+sin(s*.008)*8;\n     h=-.4+rise*(shelf+max(0,offsets[j]-38)*.22);\n     if(offsets[j]>35)h=Math.floor(h/4.2)*4.2+n*.65;\n     c=new T.Color(j%3===0?0xb76843:j%3===1?0xa45637:0xcb8256);\n    }else if(env===3){ // 04 Alpine Pass: steep V-valley granite & snowline\n     h=-.5+rise*(24+abs(n)*76+abs(n2)*34)+max(0,offsets[j]-80)*.31;\n     const wy=p.y+h;\n     c=new T.Color(wy>48?0xe3edf2:h>36?0x788488:h>14?0x466d50:0x577c52);\n    }else if(env===4){ // 05 Midnight District: sunken rain-slick urban grid\n     h=-1.1+n*.35;\n     if(offsets[j]>20)h=-1.8+n*.55;\n     c=new T.Color(0x223045);\n    }else if(env===6){ // 07 Sakura Heights: terraced hillside steps\n     const rawH=rise*(18+abs(n)*36+abs(n2)*20)+max(0,offsets[j]-75)*.22;\n     h=-.3+Math.floor(rawH/3.2)*3.2+n*.35;\n     c=new T.Color(offsets[j]<16?0x5d8455:h>24?0x43674e:0x537c53);\n    }else if(env===7){ // 08 Solar Mirage: wind-carved sand dunes\n     const dune=Math.pow(abs(sin(p.x*.025+p.z*.018)),1.45)*22;\n     h=-.35+rise*(dune+abs(n)*18+max(0,offsets[j]-65)*.14);\n     c=new T.Color(j%2===0?0xd9ae6e:0xc89855);\n    }else if(env===8){ // 09 Arctic Pulse: fractured glacier valley\n     if(shoreSide&&offsets[j]>18){\n      h=-1.2-max(0,offsets[j]-18)*.42+abs(n)*4;\n      c=new T.Color(0x9bd3ec);\n     }else{\n      h=-.3+rise*(24+abs(n)*60+abs(n2)*28)+max(0,offsets[j]-60)*.26;\n      c=new T.Color(h>28?0xe8f7ff:h>10?0x9ad8f4:0x74b7db);\n     }\n    }else if(env===9){ // 10 Emerald Monsoon: steep tropical karst gorge\n     const tower=Math.pow(max(0,n+.45),.6)*52;\n     h=-.4+rise*(18+tower+abs(n2)*28)+max(0,offsets[j]-70)*.24;\n     c=new T.Color(h>28?0x3a6a43:h>10?0x275b3d:0x366d47);\n    }else if(env===10){ // 11 Obsidian Rift: volcanic caldera & ash slopes\n     const rim=14+abs(n)*42+abs(n2)*28;\n     h=-.45+rise*(rim+max(0,offsets[j]-55)*.25);\n     if(offsets[j]>30)h=Math.floor(h/5.0)*5.0+n*.9;\n     c=new T.Color(h<4?0x262129:h>28?0x382a31:0x2d242c);\n    }else{ // 12 Eclipse Protocol: stepped titanium megastructure grid\n     const step=Math.floor(offsets[j]/18)*3.8;\n     h=-.6-step*.35+rise*(16+abs(n)*18);\n     c=new T.Color(j%3===0?0x1f2544:0x2b3256);\n    }\n\n    if(j===0)h=-.20;\n    let worldY=p.y+h;\n\n    // Prevent terrain from clipping through any crossing road / lower hairpin!\n    if(j>=2){\n     const near=vrNearestOtherTrack(p.x,p.z,s,90);\n     if(near&&near.dist<32){\n      const clear=1-vrSmoothstep((near.dist-12)/20);\n      worldY=min(worldY,lerp(worldY,near.y-1.6,clear));\n     }\n    }\n\n    c.multiplyScalar(.91+random()*.10+n*.05);\n    positions.push(p.x,worldY,p.z);\n    colors.push(c.r,c.g,c.b);\n    uvs.push(p.x*.032,p.z*.032);\n   }\n\n   if(rows>0){\n    const count=offsets.length;\n    for(let j=0;j<count-1;j++){\n     const a=(rows-1)*count+j,b=a+1,c=a+count,d=c+1;\n     if(side>0)indices.push(a,b,d,a,d,c);\n     else indices.push(a,d,b,a,c,d);\n    }\n   }\n   rows++;\n  }\n\n  const g=new T.BufferGeometry();\n  g.setAttribute(\"position\",new T.Float32BufferAttribute(positions,3));\n  g.setAttribute(\"color\",new T.Float32BufferAttribute(colors,3));\n  g.setAttribute(\"uv\",new T.Float32BufferAttribute(uvs,2));\n  g.setIndex(indices);\n  g.computeVertexNormals();\n\n  const mat=new T.MeshStandardMaterial({\n   color:0xffffff,\n   map:tMap,\n   bumpMap:tBump,\n   bumpScale:trackIndex===11?.22:.45,\n   vertexColors:true,\n   roughness:trackIndex===4?.42:trackIndex===8?.36:.88,\n   metalness:trackIndex===11?.48:trackIndex===8?.12:.03,\n   side:T.DoubleSide,\n   flatShading:trackIndex===2||trackIndex===8||trackIndex===10\n  });\n\n  const terrain=addMesh(world,g,mat);\n  terrain.receiveShadow=true;\n }\n}\n\n/* ======================= DISTANT MOUNTAINS ======================= */\n\nfunction WTmountainRange(){\n const random=seeded(920+trackIndex);\n const cx=mapBounds.x,cz=mapBounds.z;\n const radius=max(...samples.map(p=>Math.hypot(p.x-cx,p.z-cz)));\n const minY=trackIndex===0?0:min(...fineSamples.map(p=>p.y));\n\n if(trackIndex===0){\n  for(let layer=0;layer<3;layer++){\n   const positions=[],colors=[],indices=[];\n   const steps=320,layers=12,r0=radius+190+layer*135;\n   for(let i=0;i<=steps;i++){\n    const a=i/steps*TAU;\n    const shape=.54+.18*sin(7*a+layer)+.12*sin(13*a+layer*3)+\n     .1*cos(21*a-layer)+.047*sin(49*a)+.022*cos(83*a);\n    const peak=190*shape+layer*45;\n    for(let j=0;j<=layers;j++){\n     const t=j/layers;\n     const r=r0+t*250+sin(a*18+t*5)*16+sin(a*39)*6;\n     const x=cx+cos(a)*r,z=cz+sin(a)*r;\n     const y=-48+peak*Math.pow(t,.86)+WTnoise(x,z)*24*t;\n     const color=new T.Color(0x615671);\n     color.multiplyScalar(.78+.21*t+random()*.12);\n     positions.push(x,y,z);colors.push(color.r,color.g,color.b);\n     if(i>0&&j>0){\n      const k=i*(layers+1)+j,a0=k,b0=k-1,c0=k-(layers+1),d0=c0-1;\n      indices.push(a0,b0,d0,a0,d0,c0);\n     }\n    }\n   }\n   const geometry=new T.BufferGeometry();\n   geometry.setAttribute(\"position\",new T.Float32BufferAttribute(positions,3));\n   geometry.setAttribute(\"color\",new T.Float32BufferAttribute(colors,3));\n   geometry.setIndex(indices);geometry.computeVertexNormals();\n   addMesh(world,geometry,new T.MeshStandardMaterial({\n    vertexColors:true,side:T.DoubleSide,roughness:1,flatShading:true\n   }));\n  }\n  return;\n }\n\n // Bespoke 3D perimeter horizon silhouettes for Circuits 02..12\n for(let layer=0;layer<3;layer++){\n  const positions=[],colors=[],indices=[];\n  const steps=300,layers=10,r0=radius+200+layer*135;\n  for(let i=0;i<=steps;i++){\n   const a=i/steps*TAU;\n   let shape=.5+.2*sin(7*a+layer)+.12*cos(15*a);\n   let basePeak=190;\n   if(trackIndex===1){basePeak=125;shape=max(.08,.35+.35*sin(a*4+layer)+.2*cos(a*11));}\n   else if(trackIndex===2){basePeak=220;shape=clamp(.45+.35*sin(a*6+layer),.15,.72);}\n   else if(trackIndex===3){basePeak=390;shape=.42+abs(sin(a*5+layer))*.45+abs(cos(a*17))*.18;}\n   else if(trackIndex===4){basePeak=185;shape=.25+Math.floor(abs(sin(a*19+layer))*4)/4*.75;}\n   else if(trackIndex===6){basePeak=260;shape=.48+.24*sin(a*5+layer)+.14*cos(a*11);}\n   else if(trackIndex===7){basePeak=140;shape=.32+.35*abs(sin(a*4+layer))+.15*sin(a*9);}\n   else if(trackIndex===8){basePeak=310;shape=.38+abs(sin(a*9+layer))*.48+abs(cos(a*23))*.2;}\n   else if(trackIndex===9){basePeak=295;shape=Math.pow(abs(sin(a*11+layer)*.7+cos(a*23)*.3),.45)*.92;}\n   else if(trackIndex===10){basePeak=330;shape=.40+.42*abs(sin(a*5+layer))+.22*abs(cos(a*13));}\n   else if(trackIndex===11){basePeak=290;shape=.30+Math.floor(abs(sin(a*13+layer)+.4*cos(a*27))*5)/5*.82;}\n\n   const peak=basePeak*shape+layer*38;\n   for(let j=0;j<=layers;j++){\n    const t=j/layers;\n    const r=r0+t*240+sin(a*18+t*5)*14;\n    const x=cx+cos(a)*r,z=cz+sin(a)*r;\n    const y=minY-56+peak*Math.pow(t,trackIndex===2||trackIndex===11?.65:.86)+WTnoise(x,z)*20*t;\n\n    const snow=(trackIndex===3||trackIndex===5||trackIndex===6||trackIndex===8)&&y>minY+130;\n    const colHex=snow?0xeef7ff:\n     trackIndex===1?0x598996:\n     trackIndex===2?0xac6243:\n     trackIndex===3?0x667c8c:\n     trackIndex===4?0x26324d:\n     trackIndex===6?0x585c7a:\n     trackIndex===7?0xc59a5c:\n     trackIndex===8?0x79b6d4:\n     trackIndex===9?0x335d49:\n     trackIndex===10?(y>minY+190?0x452222:0x2b2129):\n     trackIndex===11?0x232046:0x605875;\n\n    const color=new T.Color(colHex);\n    color.multiplyScalar(.76+.22*t+random()*.11);\n    positions.push(x,y,z);colors.push(color.r,color.g,color.b);\n    if(i>0&&j>0){\n     const k=i*(layers+1)+j,a0=k,b0=k-1,c0=k-(layers+1),d0=c0-1;\n     indices.push(a0,b0,d0,a0,d0,c0);\n    }\n   }\n  }\n  const geometry=new T.BufferGeometry();\n  geometry.setAttribute(\"position\",new T.Float32BufferAttribute(positions,3));\n  geometry.setAttribute(\"color\",new T.Float32BufferAttribute(colors,3));\n  geometry.setIndex(indices);geometry.computeVertexNormals();\n  addMesh(world,geometry,new T.MeshStandardMaterial({\n   vertexColors:true,side:T.DoubleSide,roughness:1,flatShading:true\n  }));\n }\n}\n\n/* ======================= ANIMATED WATER ======================= */\n\nfunction WTmakeWater(){\n if(trackIndex===0){\n  const uniforms={\n   time:{value:0},\n   deepColor:{value:new T.Color(0x173a56)},\n   lightColor:{value:new T.Color(0x638ba3)},\n   horizonColor:{value:new T.Color(track.fog)}\n  };\n  const waterMaterial=new T.ShaderMaterial({\n   uniforms,\n   vertexShader:\"varying vec3 worldPos;void main(){vec4 v=modelMatrix*vec4(position,1.0);worldPos=v.xyz;gl_Position=projectionMatrix*viewMatrix*v;}\",\n   fragmentShader:`\n    varying vec3 worldPos;uniform float time;uniform vec3 deepColor;uniform vec3 lightColor;uniform vec3 horizonColor;\n    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n    float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}\n    float surface(vec2 p){float a=noise(p*vec2(.15,.42)+vec2(time*.25,time*.09));float b=noise(p*vec2(.41,.9)-vec2(time*.16,time*.24));float c=noise(p*vec2(.82,1.7)+time*.12);return a*.58+b*.29+c*.13;}\n    void main(){vec2 p=worldPos.xz;float h=surface(p);vec3 normal=normalize(vec3((surface(p+vec2(.13,0.))-h)*1.9,.31,(surface(p+vec2(0.,.13))-h)*1.9));vec3 viewDir=normalize(cameraPosition-worldPos);vec3 sunDir=normalize(vec3(-.34,.45,-.71));float fresnel=pow(1.0-clamp(dot(normal,viewDir),0.,1.),3.);float spec=pow(max(dot(reflect(-sunDir,normal),viewDir),0.),130.);vec3 color=mix(deepColor,lightColor,.22+h*.47);color=mix(color,horizonColor,fresnel*.58);color+=vec3(1.0,.86,.67)*spec*1.9;float dist=length(cameraPosition-worldPos);float fog=1.0-exp(-dist*.0021);color=mix(color,horizonColor,fog*.79);gl_FragColor=vec4(color,1.0);#include <tonemapping_fragment>\\n#include <colorspace_fragment>}\n   `,\n   side:T.DoubleSide\n  });\n  WTwater=addMesh(world,new T.PlaneGeometry(5000,5000),waterMaterial,mapBounds.x,-7.8,mapBounds.z);\n  WTwater.rotation.x=-PI/2;\n  return;\n }\n\n const minY=min(...fineSamples.map(p=>p.y));\n const floorY=minY-5.5;\n\n // Dry desert canyon floor (03) & salt-pan desert basin (08)\n if(trackIndex===2||trackIndex===7){\n  const tMap=vrGetTex(\"sand\");\n  const tBump=vrGetTex(\"sandBump\");\n  const mat=new T.MeshStandardMaterial({\n   color:trackIndex===2?0x9f593b:0xcfb181,\n   map:tMap,bumpMap:tBump,bumpScale:.35,roughness:.95,metalness:.02\n  });\n  tMap.repeat.set(60,60);\n  WTwater=addMesh(world,new T.PlaneGeometry(5000,5000),mat,mapBounds.x,floorY,mapBounds.z);\n  WTwater.rotation.x=-PI/2;\n  return;\n }\n\n // Molten Lava Floor for 11 Obsidian Rift\n if(trackIndex===10){\n  const uniforms={time:{value:0},horizonColor:{value:new T.Color(track.fog)}};\n  const lavaMat=new T.ShaderMaterial({\n   uniforms,\n   vertexShader:\"varying vec3 worldPos;void main(){vec4 v=modelMatrix*vec4(position,1.0);worldPos=v.xyz;gl_Position=projectionMatrix*viewMatrix*v;}\",\n   fragmentShader:`\n    varying vec3 worldPos;uniform float time;uniform vec3 horizonColor;\n    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n    float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}\n    void main(){\n     vec2 p=worldPos.xz*.045;\n     float n=noise(p+vec2(time*.12,-time*.08))*.65+noise(p*2.6-time*.15)*.35;\n     float crack=smoothstep(.46,.78,n);\n     vec3 crust=vec3(.07,.04,.05);\n     vec3 molten=mix(vec3(1.1,.22,.02),vec3(1.6,.82,.15),smoothstep(.65,.95,n));\n     vec3 color=mix(crust,molten,crack);\n     float dist=length(cameraPosition-worldPos);\n     float fog=1.0-exp(-dist*.0024);\n     color=mix(color,horizonColor,fog*.82);\n     gl_FragColor=vec4(color,1.0);\n     #include <tonemapping_fragment>\n     #include <colorspace_fragment>\n    }\n   `,\n   side:T.DoubleSide\n  });\n  WTwater=addMesh(world,new T.PlaneGeometry(5000,5000),lavaMat,mapBounds.x,floorY,mapBounds.z);\n  WTwater.rotation.x=-PI/2;\n  WTwater.userData.customFloor=true;\n  return;\n }\n\n // Cybernetic Grid Chasm for 12 Eclipse Protocol\n if(trackIndex===11){\n  const uniforms={time:{value:0},horizonColor:{value:new T.Color(track.fog)}};\n  const gridMat=new T.ShaderMaterial({\n   uniforms,\n   vertexShader:\"varying vec3 worldPos;void main(){vec4 v=modelMatrix*vec4(position,1.0);worldPos=v.xyz;gl_Position=projectionMatrix*viewMatrix*v;}\",\n   fragmentShader:`\n    varying vec3 worldPos;uniform float time;uniform vec3 horizonColor;\n    void main(){\n     vec2 p=worldPos.xz*.04;\n     vec2 g=abs(fract(p-.5)-.5)/fwidth(p);\n     float line=1.0-min(min(g.x,g.y),1.0);\n     float pulse=.55+.45*sin(worldPos.x*.02+worldPos.z*.02-time*1.8);\n     vec3 base=vec3(.03,.03,.08);\n     vec3 glow=mix(vec3(.12,.68,.95),vec3(.66,.26,.95),pulse);\n     vec3 color=base+glow*line*.72;\n     float dist=length(cameraPosition-worldPos);\n     float fog=1.0-exp(-dist*.0026);\n     color=mix(color,horizonColor,fog*.86);\n     gl_FragColor=vec4(color,1.0);\n     #include <tonemapping_fragment>\n     #include <colorspace_fragment>\n    }\n   `,\n   side:T.DoubleSide\n  });\n  WTwater=addMesh(world,new T.PlaneGeometry(5000,5000),gridMat,mapBounds.x,floorY,mapBounds.z);\n  WTwater.rotation.x=-PI/2;\n  WTwater.userData.customFloor=true;\n  return;\n }\n\n const waterPal={\n  1:[0x045781,0x42cad5],\n  3:[0x113a4e,0x558ca4],\n  4:[0x071934,0x365987],\n  5:[0x0a4f74,0x49b6c7],\n  6:[0x163957,0x698eb2],\n  8:[0x072642,0x3d88ad],\n  9:[0x0d4638,0x37856b]\n }[trackIndex]||[0x173a56,0x638ba3];\n\n const uniforms={\n  time:{value:0},\n  deepColor:{value:new T.Color(waterPal[0])},\n  lightColor:{value:new T.Color(waterPal[1])},\n  horizonColor:{value:new T.Color(track.fog)}\n };\n const waterMaterial=new T.ShaderMaterial({\n  uniforms,\n  vertexShader:\"varying vec3 worldPos;void main(){vec4 v=modelMatrix*vec4(position,1.0);worldPos=v.xyz;gl_Position=projectionMatrix*viewMatrix*v;}\",\n  fragmentShader:`\n   varying vec3 worldPos;uniform float time;uniform vec3 deepColor;uniform vec3 lightColor;uniform vec3 horizonColor;\n   float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n   float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}\n   float surface(vec2 p){float a=noise(p*vec2(.15,.42)+vec2(time*.25,time*.09));float b=noise(p*vec2(.41,.9)-vec2(time*.16,time*.24));float c=noise(p*vec2(.82,1.7)+time*.12);return a*.58+b*.29+c*.13;}\n   void main(){vec2 p=worldPos.xz;float h=surface(p);vec3 normal=normalize(vec3((surface(p+vec2(.13,0.))-h)*1.9,.31,(surface(p+vec2(0.,.13))-h)*1.9));vec3 viewDir=normalize(cameraPosition-worldPos);vec3 sunDir=normalize(vec3(-.34,.45,-.71));float fresnel=pow(1.0-clamp(dot(normal,viewDir),0.,1.),3.);float spec=pow(max(dot(reflect(-sunDir,normal),viewDir),0.),130.);vec3 color=mix(deepColor,lightColor,.22+h*.47);color=mix(color,horizonColor,fresnel*.58);color+=vec3(1.0,.86,.67)*spec*1.9;float dist=length(cameraPosition-worldPos);float fog=1.0-exp(-dist*.0021);color=mix(color,horizonColor,fog*.79);gl_FragColor=vec4(color,1.0);#include <tonemapping_fragment>\\n#include <colorspace_fragment>}\n  `,\n  side:T.DoubleSide\n });\n WTwater=addMesh(world,new T.PlaneGeometry(5000,5000),waterMaterial,mapBounds.x,floorY,mapBounds.z);\n WTwater.rotation.x=-PI/2;\n}\n"
);

patch(
  "WTfacade bump & storefront enhancement for 02..12",
  ` const night=vrBase()===4;`,
  ` const night=vrBase()===4||trackIndex===11;`
);

patch(
  "WTfacade material bumpMap on 02..12",
  ` return new T.MeshStandardMaterial({
  map:tex,
  color:0xffffff,
  emissiveMap:tex,
  emissive:new T.Color(night?0xb4c9ff:0x637490),
  emissiveIntensity:night?.93:.29,
  metalness:.32,
  roughness:.32,
  envMapIntensity:.76
 });`,
  ` if(trackIndex===0){
  return new T.MeshStandardMaterial({
   map:tex,
   color:0xffffff,
   emissiveMap:tex,
   emissive:new T.Color(night?0xb4c9ff:0x637490),
   emissiveIntensity:night?.93:.29,
   metalness:.32,
   roughness:.32,
   envMapIntensity:.76
  });
 }
 return new T.MeshStandardMaterial({
  map:tex,
  bumpMap:vrGetTex("concreteBump"),
  bumpScale:.16,
  color:0xffffff,
  emissiveMap:tex,
  emissive:new T.Color(night?0xb4c9ff:0x6e809e),
  emissiveIntensity:night?.95:.36,
  metalness:.38,
  roughness:.28,
  envMapIntensity:.85
 });`
);

patch(
  "WTmakeScenery gate for 02..12",
  `function WTmakeScenery(){

 const random=seeded(3700+trackIndex);`,
  `function WTmakeScenery(){
 if(trackIndex>=1){
  makeSigns();
  WTadvertising();
  return;
 }

 const random=seeded(3700+trackIndex);`
);

patch(
  "WTwindmill terrain height support",
  `function WTwindmill(s,offset){

 const p=point(s,offset,-.3);`,
  `function WTwindmill(s,offset,yOff=-.3){

 const p=point(s,offset,yOff);
 if(trackIndex>=1&&!vrClearOfRoad(p.x,p.z,8))return;`
);

patch(
  "WTskyWheel clearance check",
  `function WTskyWheel(s,offset){

 const p=point(s,offset,-.42);`,
  `function WTskyWheel(s,offset,yOff=-.42){

 const p=point(s,offset,yOff);
 if(trackIndex>=1&&!vrClearOfRoad(p.x,p.z,14))return;`
);

patch(
  "WTadvertising variable width + road clearance",
  `  const side=i%2===0?1:-1;
  const height=biome===4?6.8:5.5;
  const x=side*15.8;

  const materialIndex=Math.floor(i/43)%6;

  const p=point(s,x,height);`,
  `  const side=i%2===0?1:-1;
  const height=biome===4?6.8:5.5;
  const x=side*(trackIndex===0?15.8:roadHalfWidth(s)+7.6);

  const materialIndex=Math.floor(i/43)%6;

  const p=point(s,x,height);
  if(trackIndex>=1&&!vrClearOfRoad(p.x,p.z,3.5))continue;`
);

patch(
  "WTroadDetails variable width & polygonOffset",
  `    const p=point(s,side*7.55,.035);

    markings.push({
     x:p.x,y:p.y,z:p.z,
     w:.108,h:.038,d:.185,
     ry:-heading(s),
     color:side===1?0xffb34c:0xd6efff
    });
   }
  }

  if(i%16===0){

   const p=point(s,0,.024);

   humps.push({
    x:p.x,y:p.y,z:p.z,
    w:15.9,h:.014,d:.048,
    ry:-heading(s),
    color:0x242d3b
   });
  }

  if(i%8===0){

   for(const side of [-1,1]){

    const p=point(s,side*8.81,.19);

    lightBlocks.push({
     x:p.x,y:p.y,z:p.z,
     w:.21,h:.11,d:.42,
     ry:-heading(s),
     color:vrBase()===4?
      (side>0?0xff4285:0x45eaff):
      0xffc35a
    });
   }
  }
 }

 instances(
  new T.BoxGeometry(),
  new T.MeshBasicMaterial({
   color:0xffffff,
   toneMapped:false
  }),markings
 );

 instances(
  new T.BoxGeometry(),
  new T.MeshBasicMaterial({
   color:0xffffff,
   toneMapped:false
  }),lightBlocks
 );

 instances(
  new T.BoxGeometry(),
  standard(0xffffff,.91,.04),
  humps
 );`,
  `    const latM=trackIndex===0?7.55:roadHalfWidth(s)-.45;
    const p=point(s,side*latM,.035);

    markings.push({
     x:p.x,y:p.y,z:p.z,
     w:.108,h:.038,d:.185,
     ry:-heading(s),
     color:side===1?0xffb34c:0xd6efff
    });
   }
  }

  if(i%16===0){

   const wH=trackIndex===0?15.9:roadHalfWidth(s)*1.98;
   const p=point(s,0,.024);

   humps.push({
    x:p.x,y:p.y,z:p.z,
    w:wH,h:.014,d:.048,
    ry:-heading(s),
    color:0x242d3b
   });
  }

  if(i%8===0){

   for(const side of [-1,1]){

    const latB=trackIndex===0?8.81:roadHalfWidth(s)+.81;
    const p=point(s,side*latB,.19);

    lightBlocks.push({
     x:p.x,y:p.y,z:p.z,
     w:.21,h:.11,d:.42,
     ry:-heading(s),
     color:vrBase()===4||trackIndex===11?
      (side>0?0xff4285:0x45eaff):
      0xffc35a
    });
   }
  }
 }

 instances(
  new T.BoxGeometry(),
  new T.MeshBasicMaterial({
   color:0xffffff,
   toneMapped:false,
   polygonOffset:true,
   polygonOffsetFactor:-2,
   polygonOffsetUnits:-2
  }),markings
 );

 instances(
  new T.BoxGeometry(),
  new T.MeshBasicMaterial({
   color:0xffffff,
   toneMapped:false
  }),lightBlocks
 );

 const humpMat=standard(0xffffff,.91,.04);
 humpMat.polygonOffset=true;
 humpMat.polygonOffsetFactor=-2;
 humpMat.polygonOffsetUnits=-2;
 instances(
  new T.BoxGeometry(),
  humpMat,
  humps
 );`
);

patch(
  "WTupdate headlights interpolated + sector in countdown",
  `  if(item.type==="head"){

   item.light.position.copy(
    point(
     player.s+2.14,
     player.x+item.side*.64,
     .61
    )
   );

   item.light.target.position.copy(
    point(
     player.s+27,
     player.x*.67+item.side*.79,
     .055
    )
   );

   item.light.target.updateMatrixWorld();

  }else{

   const near=
    Math.floor(player.s/36)*36;

   const s=near+(item.index-1)*36;

   item.light.position.copy(
    point(s,item.side*8.5,5.9)
   );
  }
 }

 if(state==="race"){

  const sector=WTsectorName(player.s);`,
  `  if(item.type==="head"){
   const rs=renderPlayer.s,rx=renderPlayer.x;
   item.light.position.copy(
    point(
     rs+2.14,
     rx+item.side*.64,
     .61
    )
   );

   item.light.target.position.copy(
    point(
     rs+27,
     rx*.67+item.side*.79,
     .055
    )
   );

   item.light.target.updateMatrixWorld();

  }else{

   const near=
    Math.floor(renderPlayer.s/36)*36;

   const s=near+(item.index-1)*36;

   item.light.position.copy(
    point(s,item.side*(roadHalfWidth(s)+.5),5.9)
   );
  }
 }

 if(state==="race"||state==="countdown"){

  const sector=WTsectorName(renderPlayer.s);`
);

patchRange(
  "vrBuildLandmarks and WTbuild",
  "function vrBuildLandmarks(){",
  "function buildTrack(){ WTbuild(); }",
  "// VOLT RUSH 3.0 — Bespoke Scenery, Facades & 6+ Exclusive Props per Circuit (02..12)\n// Circuit 01 (trackIndex === 0) keeps its exact 2.0 scenery untouched.\n\nfunction vrBuildLandmarks(){\n if(trackIndex===0)return;\n\n const random=seeded(64123+trackIndex*97);\n const pools=new Map();\n\n // Reusable unit geometries (created once per world, disposed cleanly in disposeWorld)\n const geoms={\n  box:new T.BoxGeometry(1,1,1),\n  cyl:new T.CylinderGeometry(.92,1,1,10),\n  cyl6:new T.CylinderGeometry(.98,1,1,6),\n  cone:new T.ConeGeometry(1,1,8),\n  sphere:new T.SphereGeometry(1,10,8),\n  crystal:new T.OctahedronGeometry(1,0),\n  ring:new T.TorusGeometry(1,.05,6,28),\n  trough:new T.CylinderGeometry(1,1,1,12,1,true,0,PI),\n  plane:new T.PlaneGeometry(1,1)\n };\n\n const mats={\n  concrete:new T.MeshStandardMaterial({\n   color:0xffffff,map:vrGetTex(\"concrete\"),bumpMap:vrGetTex(\"concreteBump\"),bumpScale:.25,roughness:.84,metalness:.06\n  }),\n  rock:new T.MeshStandardMaterial({\n   color:0xffffff,map:vrGetTex(\"rock\"),bumpMap:vrGetTex(\"rockBump\"),bumpScale:.45,roughness:.91,metalness:.04\n  }),\n  metal:new T.MeshStandardMaterial({\n   color:0xffffff,map:vrGetTex(\"metal\"),bumpMap:vrGetTex(\"metalBump\"),bumpScale:.2,roughness:.36,metalness:.68\n  }),\n  wood:new T.MeshStandardMaterial({\n   color:0xffffff,map:vrGetTex(\"wood\"),bumpMap:vrGetTex(\"woodBump\"),bumpScale:.28,roughness:.84,metalness:.04\n  }),\n  foliage:new T.MeshStandardMaterial({\n   color:0xffffff,map:vrGetTex(\"foliage\"),bumpMap:vrGetTex(\"foliageBump\"),bumpScale:.25,roughness:.86,metalness:.02\n  }),\n  ice:new T.MeshStandardMaterial({\n   color:0xffffff,map:vrGetTex(\"ice\"),bumpMap:vrGetTex(\"iceBump\"),bumpScale:.32,roughness:.24,metalness:.18,transparent:true,opacity:.88\n  }),\n  sand:new T.MeshStandardMaterial({\n   color:0xffffff,map:vrGetTex(\"sand\"),bumpMap:vrGetTex(\"sandBump\"),bumpScale:.3,roughness:.92,metalness:.02\n  }),\n  solar:new T.MeshStandardMaterial({\n   color:0xffffff,map:vrGetTex(\"solar\"),bumpMap:vrGetTex(\"solarBump\"),bumpScale:.18,roughness:.18,metalness:.82\n  }),\n  glass:new T.MeshStandardMaterial({\n   color:0xffffff,roughness:.16,metalness:.75\n  }),\n  lit:new T.MeshBasicMaterial({\n   color:0xffffff,toneMapped:false\n  }),\n  aurora:new T.MeshBasicMaterial({\n   color:0xffffff,transparent:true,opacity:.32,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false\n  }),\n  facade0:WTfacade(0),\n  facade1:WTfacade(1),\n  facade2:WTfacade(2)\n };\n\n const dummy=new T.Object3D();\n const tmpCol=new T.Color();\n\n function add(gKey,mKey,x,y,z,w,h,d,color=0xffffff,rx=0,ry=0,rz=0){\n  const key=gKey+\"|\"+mKey;\n  let pool=pools.get(key);\n  if(!pool){\n   pool={geom:geoms[gKey],mat:mats[mKey],items:[]};\n   pools.set(key,pool);\n  }\n  dummy.position.set(x,y,z);\n  dummy.rotation.set(rx,ry,rz,\"YXZ\");\n  dummy.scale.set(w,h,d);\n  dummy.updateMatrix();\n  pool.items.push({mat:dummy.matrix.clone(),col:color});\n }\n\n // Ground elevation matching WTterrain() so nothing floats!\n function groundOffset(s,lat){\n  const w=roadHalfWidth(s);\n  const side=lat>=0?1:-1;\n  const off=max(0,abs(lat)-w);\n  const env=vrTerrainBiomeAt(s);\n  const p=point(s,lat);\n  const n=WTnoise(p.x,p.z);\n  const n2=WTnoise(p.z*.7,p.x*.91);\n  const rise=clamp((off-3.5)/95,0,1);\n  if(off<2)return -.15;\n  if(env===1)return side===1?-.38-max(0,off-2)*.55:-.3+rise*(11+24*(n+.75))+Math.floor(rise*3)*1.8;\n  if(env===2){\n   let h=-.4+rise*(10+abs(n)*28+abs(n2)*24+sin(s*.008)*8+max(0,off-38)*.22);\n   if(off>35)h=Math.floor(h/4.2)*4.2+n*.65;\n   return h;\n  }\n  if(env===3)return -.5+rise*(24+abs(n)*76+abs(n2)*34)+max(0,off-80)*.31;\n  if(env===4)return off>20?-1.8+n*.55:-1.1+n*.35;\n  if(env===6){const rawH=rise*(18+abs(n)*36+abs(n2)*20)+max(0,off-75)*.22;return -.3+Math.floor(rawH/3.2)*3.2+n*.35;}\n  if(env===7)return -.35+rise*(Math.pow(abs(sin(p.x*.025+p.z*.018)),1.45)*22+abs(n)*18+max(0,off-65)*.14);\n  if(env===8)return side===1&&off>18?-1.2-max(0,off-18)*.42+abs(n)*4:-.3+rise*(24+abs(n)*60+abs(n2)*28)+max(0,off-60)*.26;\n  if(env===9)return -.4+rise*(18+Math.pow(max(0,n+.45),.6)*52+abs(n2)*28)+max(0,off-70)*.24;\n  if(env===10){let h=-.45+rise*(14+abs(n)*42+abs(n2)*28+max(0,off-55)*.25);if(off>30)h=Math.floor(h/5)*5+n*.9;return h;}\n  return -.6-Math.floor(off/18)*3.8*.35+rise*(16+abs(n)*18);\n }\n\n // Place grounded local box/shape relative to road point(s, lat) + terrain height\n function groundedPt(s,lat,extraY=0,margin=3.5){\n  const p=point(s,lat);\n  if(abs(lat)>roadHalfWidth(s)+1.5){\n   if(!vrClearOfRoad(p.x,p.z,margin))return null;\n   const near=vrNearestOtherTrack(p.x,p.z,s,90);\n   if(near&&near.dist<margin+12)return null;\n  }\n  const gh=groundOffset(s,lat);\n  return V(p.x,p.y+gh+extraY,p.z);\n }\n\n function localProp(gKey,mKey,base,a,lx,ly,lz,w,h,d,color=0xffffff,rx=0,ry=0,rz=0){\n  const c=cos(a),sn=sin(a);\n  add(gKey,mKey,\n   base.x+c*lx+sn*lz,\n   base.y+ly,\n   base.z-sn*lx+c*lz,\n   w,h,d,color,rx,a+ry,rz\n  );\n }\n\n const L=track.length;\n const minTrackY=min(...fineSamples.map(p=>p.y));\n const waterY=minTrackY-5.5;\n\n // Shared roadside lamps (placed outside roadHalfWidth on all circuits 02..12)\n for(let i=0;i<sampleCount;i++){\n  const s=samples[i].s;\n  const w=roadHalfWidth(s);\n  const a=-heading(s);\n  if(i%8===0){\n   for(const side of [-1,1]){\n    const p=point(s,side*(w+1.9),0);\n    add(\"cyl\",\"metal\",p.x,p.y+3.2,p.z,.13,6.6,.13,0x495a6d,0,a,0);\n    const arm=point(s,side*(w+1.0),6.45);\n    add(\"box\",\"metal\",arm.x,arm.y,arm.z,1.9,.12,.14,0x667788,0,a,0);\n    const bulb=point(s,side*(w+.35),6.35);\n    add(\"box\",\"lit\",bulb.x,bulb.y,bulb.z,.9,.11,.32,track.rail,0,a,0);\n   }\n  }\n }\n\n /* ==================== 02: AZURE COAST ==================== */\n if(trackIndex===1){\n  // 1. Coastal Lighthouses, 2. Boardwalk Piers, 3. Mediterranean Hotels,\n  // 4. Offshore Sailboats, 5. Beach Cabanas & Parasols, 6. Seawall & Bougainvillea\n  for(let s=40;s<L;s+=28){\n   const w=roadHalfWidth(s),a=-heading(s);\n   // Left: Mediterranean Resort Hotels + Bougainvillea Seawall\n   if(Math.floor(s/28)%4===0){\n    const b=groundedPt(s,-(w+14+random()*9),0,8);\n    if(b){\n     localProp(\"box\",\"concrete\",b,a,0,3.2,0,14,7.6,10,0xf0e6d2);\n     localProp(\"box\",\"facade0\",b,a,0,9.5,0,12,6.2,8.8,0xffffff);\n     localProp(\"box\",\"wood\",b,a,0,13.0,0,13.2,.7,9.6,0xb85e42); // terracotta roof\n     for(const sx of [-4,0,4])localProp(\"box\",\"concrete\",b,a,sx,3.2,5.1,.5,6.4,.5,0xeae0cb);\n    }\n   }\n   // Coastal concrete seawall + magenta bougainvillea planters\n   const sw=groundedPt(s,-(w+2.8),0,1.2);\n   if(sw){\n    localProp(\"box\",\"concrete\",sw,a,0,.45,0,1.2,1.6,18,0xdad4c6);\n    localProp(\"sphere\",\"foliage\",sw,a,0,1.5,random()*4,1.3,.9,1.8,random()>.4?0xe84898:0x429152);\n   }\n   // Right (shore): Boardwalk Piers, Beach Cabanas, Sailboats, Lighthouses\n   if(Math.floor(s/28)%6===0){\n    const pier=point(s,w+14,0);\n    if(vrClearOfRoad(pier.x,pier.z,6)){\n     const py=waterY+1.4;\n     const pb=V(pier.x,py,pier.z);\n     localProp(\"box\",\"wood\",pb,a,10,0,0,22,.35,4.2,0x8f6b4b);\n     for(let px=2;px<=18;px+=4){\n      localProp(\"cyl\",\"wood\",pb,a,px,-2.2,-1.6,.22,4.4,.22,0x5f432e);\n      localProp(\"cyl\",\"wood\",pb,a,px,-2.2,1.6,.22,4.4,.22,0x5f432e);\n     }\n    }\n   }\n   // Beach Cabanas & Striped Parasols\n   const cb=groundedPt(s,w+7.5,0,2.5);\n   if(cb){\n    localProp(\"box\",\"wood\",cb,a,0,.15,0,3.4,.3,3.4,0xb48a62);\n    localProp(\"cyl\",\"wood\",cb,a,0,1.4,0,.08,2.6,.08,0x73523a);\n    localProp(\"cone\",\"lit\",cb,a,0,2.8,0,2.2,.8,2.2,random()>.5?0xff6347:0x2ad9ff);\n   }\n   // Offshore Sailboats (custom mast + triangular sails, not generic yacht)\n   if(Math.floor(s/28)%9===2){\n    const sp=point(s,w+48+random()*55,0);\n    if(vrClearOfRoad(sp.x,sp.z,10)){\n     const sb=V(sp.x,waterY+.35,sp.z);\n     const rot=a+random()*TAU;\n     localProp(\"box\",\"concrete\",sb,rot,0,.35,0,2.2,.8,7.2,0xf6fafc);\n     localProp(\"cyl\",\"metal\",sb,rot,0,4.8,0,.09,9.0,.09,0xd0dae5);\n     localProp(\"cone\",\"lit\",sb,rot,0,5.2,1.3,.12,7.2,2.8,0xffffff); // mainsail\n     localProp(\"cone\",\"concrete\",sb,rot,0,4.4,-1.7,.10,5.4,1.9,0xe6f2ff); // jib\n    }\n   }\n   // Coastal Lighthouses on headlands\n   if(Math.floor(s/28)%22===5){\n    const lh=groundedPt(s,-(w+26),0,7);\n    if(lh){\n     localProp(\"cyl\",\"concrete\",lh,a,0,9,0,2.4,19,2.4,0xffffff);\n     localProp(\"cyl\",\"lit\",lh,a,0,11,0,2.35,4.2,2.35,0xff2b44);\n     localProp(\"cyl\",\"lit\",lh,a,0,19.4,0,1.5,1.8,1.5,0xfff3ad);\n     localProp(\"cone\",\"metal\",lh,a,0,21.2,0,2.0,1.8,2.0,0x1e2c3a);\n    }\n   }\n  }\n }\n\n /* ==================== 03: CRIMSON CANYON ==================== */\n else if(trackIndex===2){\n  // 1. Stratified Mesas, 2. Monument Hoodoo Spires, 3. Natural Sandstone Arches,\n  // 4. Saguaro & Barrel Cacti, 5. Timber Canyon Overlooks, 6. Adobe Outposts\n  for(let s=35;s<L;s+=24){\n   const w=roadHalfWidth(s),a=-heading(s),idx=Math.floor(s/24);\n   for(const side of [-1,1]){\n    // Stratified Mesas\n    if(idx%3===0){\n     const m=groundedPt(s,side*(w+28+random()*32),-3,14);\n     if(m){\n      const mh=18+random()*48,mw=12+random()*14;\n      for(let k=0;k<4;k++){\n       const f=1-k*.16;\n       localProp(\"cyl\",\"rock\",m,a,0,mh*(k+.5)/4,0,mw*f,mh*.28,mw*f,\n        k%2===0?0xb35b39:0xc97b4f,0,random()*TAU);\n      }\n     }\n    }\n    // Monument Hoodoo Spires\n    if(idx%5===1){\n     const hd=groundedPt(s,side*(w+16+random()*18),-1,5);\n     if(hd){\n      const hh=11+random()*16;\n      localProp(\"cyl\",\"rock\",hd,a,0,hh*.45,0,1.6,hh,1.6,0xa44f32);\n      localProp(\"cyl\",\"rock\",hd,a,0,hh*.92,0,2.9,1.8,2.9,0xd48c5e);\n     }\n    }\n    // Saguaro & Barrel Cacti\n    if(idx%2===0){\n     const ct=groundedPt(s,side*(w+5.5+random()*6),-.3,2);\n     if(ct){\n      const ch=2.2+random()*2.5;\n      localProp(\"cyl\",\"foliage\",ct,a,0,ch*.5,0,.22,ch,.22,0x3d7348);\n      localProp(\"box\",\"foliage\",ct,a,.45,ch*.55,0,.9,.18,.18,0x467e51);\n      localProp(\"cyl\",\"foliage\",ct,a,.85,ch*.7,0,.16,ch*.35,.16,0x467e51);\n      localProp(\"sphere\",\"foliage\",ct,a,-1.1,.35,.6,.5,.45,.5,0x588a54);\n     }\n    }\n   }\n   // Natural Sandstone Arch spanning roadside canyon\n   if(idx%19===4){\n    const side=idx%2===0?1:-1;\n    const ar=groundedPt(s,side*(w+15),-2,8);\n    if(ar){\n     localProp(\"cyl\",\"rock\",ar,a,-7,9,0,2.8,20,3.2,0xb45c3b,0,0,.15);\n     localProp(\"cyl\",\"rock\",ar,a,7,9,0,2.8,20,3.2,0xa85235,0,0,-.15);\n     localProp(\"box\",\"rock\",ar,a,0,18.5,0,16.5,3.4,3.8,0xc97b50);\n    }\n   }\n   // Timber Canyon Overlook Deck & Adobe Outpost\n   if(idx%13===7){\n    const ob=groundedPt(s,-(w+11),-.5,6);\n    if(ob){\n     localProp(\"box\",\"concrete\",ob,a,0,2.1,0,9.5,4.6,7.5,0xd19c73);\n     localProp(\"box\",\"wood\",ob,a,0,4.6,0,10.5,.4,8.6,0x7d5338);\n     localProp(\"box\",\"lit\",ob,a,0,2.2,3.82,3.2,1.6,.12,0xffb85c);\n    }\n   }\n  }\n }\n\n /* ==================== 04: ALPINE PASS ==================== */\n else if(trackIndex===3){\n  // 1. Swiss A-Frame Chalets, 2. Ski-Lift Gondola Pylons & Cabins, 3. Avalanche Snow Fences,\n  // 4. Snow-Laden Spruces, 5. Granite Retaining Buttresses, 6. Ridge Wind Turbines\n  for(let s=30;s<L;s+=20){\n   const w=roadHalfWidth(s),a=-heading(s),idx=Math.floor(s/20);\n   for(const side of [-1,1]){\n    // Snow-Laden Spruces\n    const sp=groundedPt(s,side*(w+6+random()*16),-.6,2.5);\n    if(sp){\n     const h=7+random()*10;\n     localProp(\"cyl\",\"wood\",sp,a,0,h*.35,0,.22,h*.7,.22,0x583e2e);\n     for(let lv=0;lv<3;lv++){\n      localProp(\"cone\",\"foliage\",sp,a,0,h*(.35+lv*.26),0,h*(.24-lv*.04),h*.42,h*(.24-lv*.04),0x26523e);\n      localProp(\"cone\",\"concrete\",sp,a,0,h*(.39+lv*.26),0,h*(.19-lv*.03),h*.32,h*(.19-lv*.03),0xeaf4f8);\n     }\n    }\n    // Avalanche Snow Fences on slopes\n    if(idx%4===0){\n     const af=groundedPt(s,side*(w+18+random()*8),-.4,3);\n     if(af){\n      localProp(\"box\",\"wood\",af,a,0,1.4,0,6.5,1.8,.22,0x7d583d,-.28,0,0);\n      localProp(\"cyl\",\"metal\",af,a,-2.2,1.1,0,.1,2.4,.1,0x5b6a7a);\n      localProp(\"cyl\",\"metal\",af,a,2.2,1.1,0,.1,2.4,.1,0x5b6a7a);\n     }\n    }\n    // Granite Retaining Buttresses\n    if(idx%3===0){\n     const rb=groundedPt(s,side*(w+2.8),-.4,1.2);\n     if(rb)localProp(\"box\",\"rock\",rb,a,0,1.4,0,1.4,3.4,4.2,0x737e89);\n    }\n   }\n   // Swiss A-Frame Chalets\n   if(idx%11===2){\n    const ch=groundedPt(s,-(w+12),-.5,6);\n    if(ch){\n     localProp(\"box\",\"wood\",ch,a,0,2.2,0,7.5,4.8,6.5,0x754d34);\n     localProp(\"box\",\"lit\",ch,a,0,2.3,3.3,4.2,1.3,.1,0xffc368);\n     localProp(\"box\",\"concrete\",ch,a,-2.0,5.2,0,5.4,.45,7.4,0xe8f3f8,0,0,.62);\n     localProp(\"box\",\"concrete\",ch,a,2.0,5.2,0,5.4,.45,7.4,0xe8f3f8,0,0,-.62);\n    }\n   }\n   // Ski-Lift Gondola Pylons & Suspended Cabins\n   if(idx%17===5){\n    const gl=groundedPt(s,w+14,-.5,4);\n    if(gl){\n     localProp(\"cyl\",\"metal\",gl,a,0,9,0,.35,19,.35,0x647586);\n     localProp(\"box\",\"metal\",gl,a,0,18.2,0,7.2,.35,.4,0x8899aa);\n     localProp(\"box\",\"lit\",gl,a,3.1,15.5,0,1.8,2.1,2.2,0xff3a4d);\n     localProp(\"box\",\"lit\",gl,a,-3.1,16.1,0,1.8,2.1,2.2,0xffd038);\n    }\n   }\n   // Alpine Wind Turbines\n   if(idx%26===9)WTwindmill(s,38+random()*16);\n  }\n }\n\n /* ==================== 05: MIDNIGHT DISTRICT ==================== */\n else if(trackIndex===4){\n  // 1. Elevated Monorail Viaduct + Moving Train, 2. Neon Skybridges,\n  // 3. Rain-Slick Storefront Arcades, 4. Power Substations, 5. Acoustic Glass Barriers, 6. Neon Rib Tunnels\n  for(let s=28;s<L;s+=20){\n   const w=roadHalfWidth(s),a=-heading(s),idx=Math.floor(s/20);\n   for(const side of [-1,1]){\n    // Skyscrapers with facades + ground storefronts\n    if(idx%2===0){\n     const tw=groundedPt(s,side*(w+21+random()*14),-1.5,11);\n     if(tw){\n      const bh=28+random()*65,bw=12+random()*9,bd=12+random()*9;\n      localProp(\"box\",\"concrete\",tw,a,0,3.2,0,bw*1.12,6.4,bd*1.12,0x273247);\n      localProp(\"box\",\"lit\",tw,a,0,2.8,bd*.57,bw*.85,2.6,.12,side>0?0x2ce8ff:0xff3c8a);\n      localProp(\"box\",idx%3===0?\"facade0\":idx%3===1?\"facade1\":\"facade2\",tw,a,0,6.4+bh*.5,0,bw,bh,bd,0xb8d4f0);\n      localProp(\"box\",\"lit\",tw,a,side*-bw*.51,6.4+bh*.5,0,.18,bh*.92,.3,side>0?0xff2e88:0x22e8ff);\n     }\n    }\n    // Acoustic Glass Sound Barriers on tight segments\n    if(w<7.6){\n     const ab=groundedPt(s,side*(w+1.8),0,1);\n     if(ab){\n      localProp(\"box\",\"glass\",ab,a,0,1.6,0,.18,3.0,16,0x225577);\n      localProp(\"box\",\"lit\",ab,a,0,3.15,0,.2,0.12,16,0x33ebff);\n     }\n    }\n   }\n   // Monorail Viaduct + Animated Light-Rail Car\n   const mr=groundedPt(s,-(w+8.5),0,2.5);\n   if(mr){\n    if(idx%2===0)localProp(\"box\",\"concrete\",mr,a,0,4.5,0,1.4,10,1.4,0x364359);\n    localProp(\"box\",\"metal\",mr,a,0,9.4,0,2.6,.85,20.5,0x49586e);\n   }\n   if(idx%18===3){\n    const tr=groundedPt(s,-(w+8.5),10.4,2.5);\n    if(tr){\n     localProp(\"box\",\"metal\",tr,a,0,0,0,2.2,1.9,16,0xd0e2f7);\n     localProp(\"box\",\"lit\",tr,a,1.12,0,0,.08,.75,14.5,0x28eaff);\n    }\n   }\n   // Cyber-Industrial Transformer Substations\n   if(idx%14===6){\n    const ps=groundedPt(s,w+10,-1,5);\n    if(ps){\n     localProp(\"box\",\"metal\",ps,a,0,3,0,7,6,6,0x354458);\n     localProp(\"cyl\",\"metal\",ps,a,-1.8,7.2,0,.6,2.8,.6,0x67798e);\n     localProp(\"cyl\",\"lit\",ps,a,1.8,7.5,0,.45,.6,.45,0xff2b5e);\n    }\n   }\n   // Neon Sky-Bridges & Light-Rib Tunnels\n   if(idx%16===10){\n    const p0=point(s,0,0);\n    localProp(\"box\",\"glass\",p0,a,0,9.5,0,w*2+20,2.4,3.4,0x224a6e);\n    localProp(\"box\",\"lit\",p0,a,0,8.2,0,w*2+20,.16,3.5,0xff3a92);\n   }\n   if((s/L>.22&&s/L<.29)||(s/L>.66&&s/L<.72)){\n    const p0=point(s,0,0);\n    localProp(\"box\",\"metal\",p0,a,-(w+1.9),3.8,0,.55,7.8,19,0x283449);\n    localProp(\"box\",\"metal\",p0,a,w+1.9,3.8,0,.55,7.8,19,0x283449);\n    localProp(\"box\",\"metal\",p0,a,0,7.7,0,w*2+4.4,.55,19,0x2d3a50);\n    localProp(\"box\",\"lit\",p0,a,0,7.35,0,w*2+1,.12,.35,idx%2?0x26eaff:0xff3388);\n   }\n  }\n }\n\n /* ==================== 06: WORLD TOUR ==================== */\n else if(trackIndex===5){\n  // 1. GP Spectator Grandstands, 2. Ferris SkyWheel, 3. Cable-Stayed Bridge Pylons,\n  // 4. Paddock Pavilions, 5. Continental Triumphal Arches, 6. Flagpole & Telemetry Towers\n  for(let s=40;s<L;s+=28){\n   const w=roadHalfWidth(s),a=-heading(s),idx=Math.floor(s/28),env=vrTerrainBiomeAt(s);\n   // Main straight GP Grandstands & Paddock Pavilions\n   if(s<260||s>L-160){\n    const gs=groundedPt(s,-(w+14),0,8);\n    if(gs){\n     for(let t=0;t<4;t++)localProp(\"box\",\"concrete\",gs,a,-t*2.4,1.2+t*1.4,0,2.6,1.6,22,t%2?0xdbe6f0:0x2d4363);\n     localProp(\"box\",\"metal\",gs,a,-4.5,8.6,0,12,.38,24,0xe8f3ff,0,0,.14);\n     localProp(\"box\",\"lit\",gs,a,1.2,8.4,0,.2,0.3,23,0x37f5ff);\n    }\n    const pv=groundedPt(s,w+12,0,7);\n    if(pv){\n     localProp(\"box\",\"concrete\",pv,a,0,2.2,0,9,4.4,16,0xf2f7fc);\n     localProp(\"cone\",\"lit\",pv,a,0,5.6,0,7.5,2.4,11,0x28eaff);\n    }\n   }\n   // Biome props across the 4 tour zones (using textured PBR materials)\n   for(const side of [-1,1]){\n    if(env===4&&idx%3===0){\n     const b=groundedPt(s,side*(w+22),-1.5,11);\n     if(b)localProp(\"box\",\"facade0\",b,a,0,24,0,14,48,14,0xd6e8ff);\n    }else if(env===1&&idx%2===0){\n     const b=groundedPt(s,side*(w+9),-.4,3);\n     if(b){\n      localProp(\"cyl\",\"wood\",b,a,0,4,0,.22,8,.22,0x73523a);\n      localProp(\"sphere\",\"foliage\",b,a,0,8.2,0,3.2,1.6,3.2,0x2b754e);\n     }\n    }else if(env===2&&idx%3===0){\n     const b=groundedPt(s,side*(w+24),-2,10);\n     if(b)localProp(\"cyl\",\"rock\",b,a,0,16,0,12,34,12,0xb86a44);\n    }else if(env===3&&idx%2===0){\n     const b=groundedPt(s,side*(w+10),-.5,3);\n     if(b){\n      localProp(\"cyl\",\"wood\",b,a,0,3.5,0,.2,7,.2,0x5a4030);\n      localProp(\"cone\",\"foliage\",b,a,0,8.5,0,2.8,7.5,2.8,0x245540);\n     }\n    }\n   }\n   // Flagpoles & Telemetry Dishes\n   if(idx%9===2){\n    const fl=groundedPt(s,w+5,0,2);\n    if(fl){\n     localProp(\"cyl\",\"metal\",fl,a,0,4.5,0,.09,9,.09,0xd5e0ec);\n     localProp(\"box\",\"lit\",fl,a,.9,8.1,0,1.8,1.1,.08,idx%2?0x2ce8ff:0xff3d70);\n    }\n   }\n  }\n  // Continental Triumphal Arches at sector boundaries\n  for(const f of [.24,.47,.70]){\n   const s=L*f,w=roadHalfWidth(s),a=-heading(s),p=point(s,0,0);\n   localProp(\"box\",\"metal\",p,a,-(w+2.4),5.5,0,1.4,11.5,1.8,0xdde8f5);\n   localProp(\"box\",\"metal\",p,a,w+2.4,5.5,0,1.4,11.5,1.8,0xdde8f5);\n   localProp(\"box\",\"concrete\",p,a,0,10.8,0,w*2+6.6,1.6,2.2,0x1d2b44);\n   localProp(\"box\",\"lit\",p,a,0,9.8,0,w*2+4.5,.22,2.3,0x37f5ff);\n  }\n  // Cable-Stayed Bridge Pylons + Ferris SkyWheel\n  for(const delta of [-55,55]){\n   const s=L*.36+delta,w=roadHalfWidth(s),a=-heading(s),p=point(s,0,0);\n   for(const side of [-1,1]){\n    localProp(\"box\",\"concrete\",p,a,side*(w+2.8),18,0,1.6,42,2.2,0xd4e2ee);\n    localProp(\"box\",\"lit\",p,a,side*(w+2.0),19,0,.15,38,.25,0x67f2ff);\n   }\n   localProp(\"box\",\"concrete\",p,a,0,34,0,w*2+6,1.5,2.0,0xbccbd8);\n  }\n  WTskyWheel(L*.12,-58);\n }\n\n /* ==================== 07: SAKURA HEIGHTS ==================== */\n else if(trackIndex===6){\n  // 1. Vermilion Torii Gates, 2. Granite Stone Lanterns (Toro), 3. Shrine Pavilions & Pagodas,\n  // 4. Cherry Blossom Trees, 5. Petal Drifts & Bamboo Groves, 6. Lacquered Taiko Walls\n  for(let s=24;s<L;s+=18){\n   const w=roadHalfWidth(s),a=-heading(s),idx=Math.floor(s/18);\n   for(const side of [-1,1]){\n    // Cherry Blossom (Sakura) Trees\n    const sk=groundedPt(s,side*(w+5.8+random()*8),-.4,2.5);\n    if(sk){\n     const th=4+random()*2.5;\n     localProp(\"cyl\",\"wood\",sk,a,0,th*.45,0,.22,th,.22,0x4d3039,random()*.15,0,side*-.12);\n     for(let k=0;k<4;k++){\n      localProp(\"sphere\",\"foliage\",sk,a,(random()-.5)*2.5,th+.6+random()*1.4,(random()-.5)*2.5,\n       2.1+random()*1.1,1.4+random()*.7,2.1+random()*1.1,\n       [0xffb5d5,0xf284b5,0xffdceb,0xff9cc7][k]);\n     }\n    }\n    // Traditional Stone Lanterns (Toro)\n    if(idx%2===0){\n     const tl=groundedPt(s,side*(w+2.8),-.2,1.2);\n     if(tl){\n      localProp(\"cyl\",\"rock\",tl,a,0,.8,0,.38,1.8,.38,0x8b9298);\n      localProp(\"box\",\"lit\",tl,a,0,1.95,0,.5,.6,.5,0xffcd78);\n      localProp(\"cone\",\"rock\",tl,a,0,2.5,0,.85,.6,.85,0x747b82);\n     }\n    }\n    // Fallen Petal Drifts + Bamboo Groves\n    if(idx%3===1){\n     const pt=groundedPt(s,side*(w+3.5),0,1.2);\n     if(pt)localProp(\"box\",\"foliage\",pt,a,0,.06,0,2.2,.08,7.5,0xffb7d7);\n     const bm=groundedPt(s,side*(w+14+random()*6),-.4,2);\n     if(bm){\n      for(let b=0;b<4;b++)localProp(\"cyl\",\"foliage\",bm,a,(b-1.5)*.6,4.5,random()-.5,.11,9,.11,0x498f55);\n     }\n    }\n   }\n   // Shrine Pavilions & 3-Tiered Pagodas\n   if(idx%15===4){\n    const sh=groundedPt(s,-(w+18),-1,8);\n    if(sh){\n     localProp(\"box\",\"concrete\",sh,a,0,1.2,0,14,3.0,14,0x858a8f);\n     for(let lv=0;lv<3;lv++){\n      const sc=1-lv*.22,ly=2.8+lv*4.2;\n      localProp(\"box\",\"wood\",sh,a,0,ly+1.6,0,9*sc,3.2,9*sc,0xf3ece4);\n      localProp(\"box\",\"wood\",sh,a,0,ly+3.4,0,12.5*sc,.65,12.5*sc,0x2e2330);\n      localProp(\"box\",\"lit\",sh,a,0,ly+1.6,4.6*sc,2.5,1.2,.12,0xffcc70);\n     }\n    }\n   }\n   // Lacquered Red Taiko Terrace Railings\n   if(idx%5===0){\n    const tw=groundedPt(s,-(w+2.0),-.1,1);\n    if(tw)localProp(\"box\",\"wood\",tw,a,0,.7,0,.22,.9,12,0xc42d26);\n   }\n  }\n  // Vermilion Torii Gates spanning the circuit\n  for(let s=140;s<L;s+=520){\n   const w=roadHalfWidth(s),a=-heading(s),p=point(s,0,0);\n   for(const side of [-1,1]){\n    localProp(\"cyl\",\"wood\",p,a,side*(w+1.8),0,0,.65,1.2,.65,0x2a262c); // stone plinth\n    localProp(\"cyl\",\"wood\",p,a,side*(w+1.8),4.5,0,.38,9.2,.38,0xd12c24); // vermilion pillar\n   }\n   localProp(\"box\",\"wood\",p,a,0,7.5,0,w*2+6,.48,.65,0xc82a22); // nuki\n   localProp(\"box\",\"wood\",p,a,0,8.7,0,w*2+8.4,.52,.85,0xd63229); // kasagi\n   localProp(\"box\",\"wood\",p,a,0,9.1,0,w*2+9.0,.28,.95,0x271e26); // dark roof cap\n  }\n }\n\n /* ==================== 08: SOLAR MIRAGE ==================== */\n else if(trackIndex===7){\n  // 1. Solar Receiver Towers, 2. Heliostat Mirror Arrays, 3. Parabolic Thermal Troughs,\n  // 4. Desert Shade Sails, 5. Wooden Sand-Drift Fences, 6. HV Transmission Pylons\n  for(let s=32;s<L;s+=24){\n   const w=roadHalfWidth(s),a=-heading(s),idx=Math.floor(s/24);\n   for(const side of [-1,1]){\n    // Angled Heliostat Mirror Arrays\n    for(let row=0;row<2;row++){\n     const hm=groundedPt(s,side*(w+7+row*8.5),-.3,3);\n     if(hm){\n      localProp(\"cyl\",\"metal\",hm,a,0,1.3,0,.16,2.8,.16,0x7e8a96);\n      localProp(\"box\",\"solar\",hm,a,0,2.8,0,6.0,.18,4.6,0xd0ecff,.36,side*.24,0);\n     }\n    }\n    // Parabolic Solar Troughs on outer dunes\n    if(idx%3===0){\n     const pt=groundedPt(s,side*(w+25),-.4,4);\n     if(pt){\n      localProp(\"trough\",\"metal\",pt,a,0,1.6,0,2.6,10,2.6,0xeaf5ff,PI*.5,0,0);\n      localProp(\"cyl\",\"lit\",pt,a,0,1.8,0,.08,10,.08,0xffdf82,PI*.5,0,0);\n     }\n    }\n    // Sand-Drift Fences + Desert Scrub\n    if(idx%2===1){\n     const sf=groundedPt(s,side*(w+3.5),-.2,1.2);\n     if(sf){\n      localProp(\"box\",\"wood\",sf,a,0,.55,0,.15,1.2,9.5,0x9c7b56);\n      localProp(\"sphere\",\"foliage\",sf,a,side*1.2,.3,0,.8,.6,.8,0x857d47);\n     }\n    }\n   }\n   // Concentrated Solar Receiver Towers (blinding molten-salt core!)\n   if(idx%18===4){\n    const st=groundedPt(s,-(w+34),-2,10);\n    if(st){\n     localProp(\"cyl\",\"concrete\",st,a,0,20,0,2.4,42,2.4,0xe8d9c0);\n     localProp(\"cyl\",\"lit\",st,a,0,41,0,3.2,4.5,3.2,0xfff3a8);\n     localProp(\"sphere\",\"lit\",st,a,0,43.8,0,3.8,2.2,3.8,0xffd666);\n    }\n   }\n   // Desert Shade Sail Hubs\n   if(idx%11===6){\n    const ds=groundedPt(s,w+10,-.3,4);\n    if(ds){\n     localProp(\"cyl\",\"metal\",ds,a,-3,2.2,0,.12,4.6,.12,0x6a7885);\n     localProp(\"cyl\",\"metal\",ds,a,3,2.2,0,.12,4.6,.12,0x6a7885);\n     localProp(\"box\",\"sand\",ds,a,0,4.3,0,7.5,.15,6.5,0xf7ebd4,.18,0,.12);\n    }\n   }\n   // High-Voltage Desert Transmission Pylons\n   if(idx%15===9){\n    const hv=groundedPt(s,w+46,-1,5);\n    if(hv){\n     localProp(\"cyl\",\"metal\",hv,a,0,14,0,1.4,29,1.4,0x738291);\n     localProp(\"box\",\"metal\",hv,a,0,25,0,10,.45,.6,0x8b9aaa);\n     localProp(\"box\",\"metal\",hv,a,0,20,0,7.5,.4,.5,0x8b9aaa);\n    }\n   }\n  }\n }\n\n /* ==================== 09: ARCTIC PULSE ==================== */\n else if(trackIndex===8){\n  // 1. Aurora Curtain Ribbons, 2. Glacial Ice Caves & Spires, 3. Floating Tabular Icebergs,\n  // 4. Geodesic Polar Research Domes, 5. Snow Marker Poles, 6. Cryo-Pipelines & Radar Towers\n  for(let s=20;s<L;s+=16){\n   const w=roadHalfWidth(s),a=-heading(s),idx=Math.floor(s/16);\n   for(const side of [-1,1]){\n    // Glacial Ice Spires\n    const sp=groundedPt(s,side*(w+6.5+random()*12),-.6,3);\n    if(sp){\n     const h=4+random()*11;\n     localProp(\"crystal\",\"ice\",sp,a,0,h*.42,0,1.6+random()*1.8,h,1.6+random()*1.8,\n      random()>.4?0x9be2ff:0xdcf6ff,random()*.25,random(),side*.18);\n    }\n    // High-Visibility Blizzard Snow Marker Poles\n    if(idx%2===0){\n     const mp=groundedPt(s,side*(w+2.5),-.2,1);\n     if(mp){\n      localProp(\"cyl\",\"metal\",mp,a,0,1.8,0,.09,3.8,.09,0xff6a24);\n      localProp(\"sphere\",\"lit\",mp,a,0,3.8,0,.18,.18,.18,0xffca42);\n     }\n    }\n    // Insulated Cryo-Pipeline along left side\n    if(side===-1){\n     const cp=groundedPt(s,-(w+4.2),-.2,1.5);\n     if(cp){\n      localProp(\"box\",\"metal\",cp,a,0,1.4,0,.85,.85,16.5,0xcadbe6);\n      if(idx%2===0)localProp(\"box\",\"metal\",cp,a,0,.6,0,1.2,1.6,.4,0x55687a);\n     }\n    }\n   }\n   // Natural Glacial Ice-Cave Arches over road\n   if(idx%28===8){\n    const p=point(s,0,0);\n    localProp(\"crystal\",\"ice\",p,a,-(w+3.5),5.2,0,3.8,11,5.5,0x8bd8ff,0,0,.22);\n    localProp(\"crystal\",\"ice\",p,a,w+3.5,5.2,0,3.8,11,5.5,0x8bd8ff,0,0,-.22);\n    localProp(\"box\",\"ice\",p,a,0,10.2,0,w*2+8,2.2,6.5,0xbdeeff);\n    localProp(\"box\",\"lit\",p,a,0,8.9,0,w*2+3,.15,.4,0x66efff);\n   }\n   // Floating Tabular Icebergs offshore\n   if(idx%11===3){\n    const ib=point(s,w+48+random()*60,0);\n    if(vrClearOfRoad(ib.x,ib.z,14)){\n     const p=V(ib.x,waterY+2.5,ib.z);\n     localProp(\"cyl6\",\"ice\",p,a+random(),0,0,0,12+random()*12,7+random()*6,10+random()*10,0xdcf6ff);\n    }\n   }\n   // Geodesic Polar Research Domes + Radar Towers\n   if(idx%17===5){\n    const gd=groundedPt(s,-(w+18),-.5,7);\n    if(gd){\n     localProp(\"cyl\",\"metal\",gd,a,0,1.5,0,5.2,3.5,5.2,0x586b7d);\n     localProp(\"sphere\",\"concrete\",gd,a,0,4.2,0,5.6,4.2,5.6,0xff7433);\n     localProp(\"box\",\"lit\",gd,a,0,4.4,5.2,3.2,.9,.15,0xffe296);\n    }\n   }\n   // 3D Overhead Aurora Ribbon Curtains\n   if(idx%14===0){\n    const p=point(s,0,45+sin(idx)*.5);\n    add(\"plane\",\"aurora\",p.x,p.y,p.z,95,28,1,idx%2?0x32ffb5:0x3cd8ff,.1,a+.6,0);\n   }\n  }\n }\n\n /* ==================== 10: EMERALD MONSOON ==================== */\n else if(trackIndex===9){\n  // 1. Karst Limestone Pinnacles, 2. Buttress-Root Kapok Trees, 3. Jungle Suspension Catwalks,\n  // 4. Broadleaf Fern Thickets, 5. Monsoon Cliff Waterfalls, 6. Mossy Stone Temple Ruins\n  for(let s=22;s<L;s+=18){\n   const w=roadHalfWidth(s),a=-heading(s),idx=Math.floor(s/18);\n   for(const side of [-1,1]){\n    // Buttress-Root Kapok Rainforest Trees\n    const kp=groundedPt(s,side*(w+7.5+random()*12),-.6,3);\n    if(kp){\n     const th=8+random()*8;\n     localProp(\"cyl\",\"wood\",kp,a,0,th*.5,0,.38,th,.38,0x493524);\n     localProp(\"cyl\",\"wood\",kp,a,0,1.2,0,1.1,2.6,1.1,0x553f2b); // buttress flare\n     for(let j=0;j<3;j++){\n      localProp(\"sphere\",\"foliage\",kp,a,(random()-.5)*3,th+j*.8,(random()-.5)*3,\n       3.6+random()*1.4,2.0+random()*.8,3.6+random()*1.4,[0x185237,0x2d7f4b,0x246b42][j]);\n     }\n    }\n    // Broadleaf Fern & Banana Thickets along damp curb\n    const fn=groundedPt(s,side*(w+2.8),-.2,1);\n    if(fn){\n     for(let k=0;k<3;k++)localProp(\"box\",\"foliage\",fn,a,0,.9,k*1.5-1.5,1.8,.12,1.1,0x379453,.35,k*1.2,side*.4);\n    }\n    // Karst Limestone Pinnacles\n    if(idx%4===0){\n     const kr=groundedPt(s,side*(w+30+random()*25),-4,12);\n     if(kr){\n      const kh=26+random()*42,kw=9+random()*9;\n      localProp(\"cyl6\",\"rock\",kr,a,0,kh*.5,0,kw,kh,kw,0x67726a,0,random()*TAU);\n      localProp(\"sphere\",\"foliage\",kr,a,0,kh+.8,0,kw*1.05,4.5,kw*1.05,0x286640);\n     }\n    }\n   }\n   // Monsoon Cliff Waterfalls cascading down rock faces\n   if(idx%12===3){\n    const wf=groundedPt(s,-(w+20),-2,6);\n    if(wf){\n     localProp(\"box\",\"rock\",wf,a,0,10,0,11,22,9,0x4d5952);\n     localProp(\"box\",\"lit\",wf,a,0,9.5,4.6,4.2,21,.25,0xc6f6ff);\n     localProp(\"sphere\",\"lit\",wf,a,0,.4,4.8,4.8,1.5,2.4,0xe0fbff);\n    }\n   }\n   // Overgrown Stone Temple Ruins & Suspended Jungle Catwalks\n   if(idx%16===7){\n    const tm=groundedPt(s,w+14,-.5,6);\n    if(tm){\n     localProp(\"box\",\"rock\",tm,a,0,1.4,0,10,3.2,10,0x5a6856);\n     localProp(\"box\",\"rock\",tm,a,0,3.4,0,6.5,2.4,6.5,0x4c5e4b);\n     localProp(\"cyl\",\"rock\",tm,a,-3.5,3.2,3.5,.45,5.5,.45,0x647260);\n     localProp(\"cyl\",\"rock\",tm,a,3.5,3.2,3.5,.45,5.5,.45,0x647260);\n    }\n   }\n   if(idx%25===11){\n    const p=point(s,0,0);\n    localProp(\"box\",\"wood\",p,a,0,7.2,0,w*2+12,.35,2.2,0x684b31);\n    localProp(\"cyl\",\"wood\",p,a,-(w+5),3.6,0,.28,8,.28,0x4d3623);\n    localProp(\"cyl\",\"wood\",p,a,w+5,3.6,0,.28,8,.28,0x4d3623);\n   }\n  }\n }\n\n /* ==================== 11: OBSIDIAN RIFT ==================== */\n else if(trackIndex===10){\n  // 1. Hexagonal Basalt Columns, 2. Glowing Lava Channels, 3. Smoking Cinder Cones,\n  // 4. Charred Scoria & Ash Drifts, 5. Geothermal Steam Vents, 6. Basalt Retaining Barriers\n  for(let s=18;s<L;s+=16){\n   const w=roadHalfWidth(s),a=-heading(s),idx=Math.floor(s/16);\n   for(const side of [-1,1]){\n    // Hexagonal Basalt Column Clusters\n    const bc=groundedPt(s,side*(w+8+random()*14),-.6,3.5);\n    if(bc){\n     for(let c=0;c<3;c++){\n      const ch=3+random()*9;\n      localProp(\"cyl6\",\"rock\",bc,a,(c-1)*1.5,ch*.45,random()*2,1.1+random()*.6,ch,1.1+random()*.6,0x2b242e);\n     }\n    }\n    // Glowing Molten Lava Channels beside road\n    if(idx%2===0){\n     const lv=groundedPt(s,side*(w+4.5),-.1,1.5);\n     if(lv)localProp(\"box\",\"lit\",lv,a,0,.12,0,1.4+random()*1.2,.18,15.5,random()>.4?0xff4d12:0xff9626);\n    }\n    // Basalt Retaining Barriers with ember strips\n    if(idx%3===0){\n     const bb=groundedPt(s,side*(w+2.0),-.2,1);\n     if(bb){\n      localProp(\"box\",\"rock\",bb,a,0,.8,0,.85,1.8,14,0x241d25);\n      localProp(\"box\",\"lit\",bb,a,side*-.44,.95,0,.08,.18,13.5,0xff591c);\n     }\n    }\n   }\n   // Volcanic Cinder Cones with glowing caldera craters\n   if(idx%20===6){\n    const side=idx%2===0?1:-1;\n    const cn=groundedPt(s,side*(w+55),-4,22);\n    if(cn){\n     localProp(\"cone\",\"rock\",cn,a,0,26,0,28,58,28,0x292128);\n     localProp(\"sphere\",\"lit\",cn,a,0,53,0,5.2,1.8,5.2,0xff6a1f);\n    }\n   }\n   // Geothermal Steam Vent Stacks\n   if(idx%14===9){\n    const gv=groundedPt(s,-(w+12),-.4,4);\n    if(gv){\n     localProp(\"cyl\",\"metal\",gv,a,0,3.8,0,.95,8,.95,0x49444c);\n     localProp(\"cyl\",\"metal\",gv,a,1.8,2.5,0,.65,5.5,.65,0x635b66);\n     localProp(\"sphere\",\"concrete\",gv,a,0,8.8,0,2.2,1.8,2.2,0xbab4bc);\n    }\n   }\n   // Charred Scoria Boulders & Ash Drifts\n   if(idx%5===2){\n    const sc=groundedPt(s,w+14+random()*10,-.5,3);\n    if(sc)localProp(\"crystal\",\"rock\",sc,a,0,1.2,0,2.8,2.2,3.4,0x1f1920,random(),random());\n   }\n  }\n }\n\n /* ==================== 12: ECLIPSE PROTOCOL ==================== */\n else if(trackIndex===11){\n  // 1. Megastructure Arcologies, 2. Tilted Orbital Ring Arches, 3. Laser Pylon Obelisks,\n  // 4. Server-Core Cooling Monoliths, 5. Cantilevered Cyber Sky-Gantries, 6. Hex Shield Barriers\n  const neons=[0x28eaff,0xaa5eff,0xff47bd];\n  for(let s=26;s<L;s+=22){\n   const w=roadHalfWidth(s),a=-heading(s),idx=Math.floor(s/22),nc=neons[idx%3];\n   for(const side of [-1,1]){\n    // Monolithic Arcologies & Server-Core Cooling Monoliths\n    const ma=groundedPt(s,side*(w+20+random()*16),-2,12);\n    if(ma){\n     const bh=28+random()*58,bw=9+random()*8,bd=9+random()*8;\n     if(idx%2===0){\n      localProp(\"box\",\"facade2\",ma,a,0,bh*.5,0,bw,bh,bd,0xb5baff);\n      localProp(\"box\",\"metal\",ma,a,0,bh+3.5,0,bw*.6,7,bd*.6,0x1a203c);\n     }else{\n      localProp(\"cyl6\",\"metal\",ma,a,0,bh*.5,0,bw*.65,bh,bd*.65,0x1a213d);\n      localProp(\"box\",\"lit\",ma,a,side*-(bw*.45),bh*.5,0,.22,bh*.88,.4,nc);\n     }\n    }\n    // Hexagonal Carbon/Violet Shield Barriers on curves\n    if(abs(curvature(s))>.008){\n     const hx=groundedPt(s,side*(w+2.0),-.1,1);\n     if(hx){\n      localProp(\"cyl6\",\"metal\",hx,a,0,1.4,0,.7,3.0,3.8,0x1f2544);\n      localProp(\"box\",\"lit\",hx,a,side*-.5,1.8,0,.1,.22,3.6,nc);\n     }\n    }\n   }\n   // Tilted Orbital Ring Arches spanning overhead\n   if(idx%7<3){\n    const p=point(s,0,5.5);\n    add(\"ring\",\"lit\",p.x,p.y,p.z,w+3.5,w+3.5,w+3.5,nc,0,a,(idx%2?1:-1)*.18);\n   }\n   // Laser Pylon Obelisks projecting vertical beams into the sky\n   if(idx%9===4){\n    const lp=groundedPt(s,-(w+9),-.5,3);\n    if(lp){\n     localProp(\"cone\",\"metal\",lp,a,0,7,0,1.8,15,1.8,0x22294a);\n     localProp(\"cyl\",\"lit\",lp,a,0,48,0,.22,85,.22,nc);\n    }\n   }\n   // Cantilevered Cybernetic Sky-Gantries\n   if(idx%11===6){\n    const p=point(s,0,0);\n    const side=idx%2?1:-1;\n    localProp(\"box\",\"metal\",p,a,side*(w+2.4),5.8,0,1.4,12,1.6,0x202745);\n    localProp(\"box\",\"metal\",p,a,side*2.5,11.2,0,w*2+2,1.2,1.8,0x2c345c);\n    localProp(\"box\",\"lit\",p,a,side*2.5,10.5,0,w*2,.18,1.9,nc);\n   }\n  }\n }\n\n // Flush all instanced pools to GPU batches\n for(const pool of pools.values()){\n  if(!pool.items.length)continue;\n  const mesh=new T.InstancedMesh(pool.geom,pool.mat,pool.items.length);\n  for(let i=0;i<pool.items.length;i++){\n   mesh.setMatrixAt(i,pool.items[i].mat);\n   mesh.setColorAt(i,tmpCol.set(pool.items[i].col));\n  }\n  mesh.instanceMatrix.needsUpdate=true;\n  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;\n  mesh.receiveShadow=true;\n  mesh.castShadow=false;\n  mesh.computeBoundingSphere();\n  world.add(mesh);\n }\n}\n\nfunction WTbuild(){\n WTmoving=[];\n WTwater=null;\n WTsector=-1;\n\n disposeWorld();\n\n track=tracks[trackIndex];\n\n buildSamples();\n WTmakeSky();\n\n makeRoad();\n\n WTterrain();\n WTmountainRange();\n WTmakeWater();\n WTmakeScenery();\n WTroadDetails();\n vrBuildLandmarks();\n\n WTnightLights();\n\n makeRain();\n}\n"
);

/* ------------------------------------------------------------------ */
/* 7. AI OPPONENTS: INTERPOLATION, CORNER BRAKING, WIDTH, FADE        */
/* ------------------------------------------------------------------ */

patchRange(
  "createEnemies and updateEnemies",
  "function createEnemies(){",
  "/* ======================= AUDIO ======================= */",
  `function createEnemies(){
 clearEnemies();

 if(mode===2)return;

 const random=seeded(409+trackIndex);

 for(let i=0;i<9;i++){
  const model=makeCar(
   i%3,enemyColors[i],false
  );

  // Clone materials once per enemy so smooth distance fade never mutates shared materials
  const cloned=[];
  const map=new Map();
  model.traverse(o=>{
   if(o.isMesh){
    if(!map.has(o.material)){
     const m=o.material.clone();
     map.set(o.material,m);
     cloned.push(m);
    }
    o.material=map.get(o.material);
   }
  });
  model.userData.clonedMats=cloned;

  scene.add(model);

  const x=i%2===0?-2.65:2.65;
  const s0=11+Math.floor(i/2)*10;

  const enemy={
   model,
   fadeMats:cloned,
   lastAlpha:1,
   s:s0,prevS:s0,
   x,prevX:x,
   v:0,
   vx:0,prevVx:0,
   wheel:0,prevWheel:0,
   steering:0,prevSteering:0,
   pitch:grade(s0),
   bodyRoll:0,
   lane:x,
   skill:(.76+i*.021+random()*.035)*
    [ .90,1,1.075 ][difficulty]*(track.pace||1),
   phase:random()*TAU,
   boost:false,
   brake:false,
   cooldown:0
  };

  placeCar(model,enemy.s,x);
  enemies.push(enemy);
 }
}

function updateEnemies(dt){
 for(const a of enemies){
  a.prevS=a.s;
  a.prevX=a.x;
  a.prevVx=a.vx;
  a.prevWheel=a.wheel;
  a.prevSteering=a.steering;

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

  a.boost=sin(elapsed*.59+a.phase)>.953&&upcoming<.0028;
  if(a.boost)target+=9;

  let lane=a.lane+sin(a.s*.012+a.phase)*1.35;
  lane+=clamp(curvature(a.s+29)*270,-1.9,1.9);

  for(const b of enemies){
   if(a===b)continue;
   const d=b.s-a.s;
   if(d>0&&d<19&&abs(b.x-a.x)<2.45){
    lane+=a.x>=b.x?3.2:-3.2;
    if(d<6&&abs(b.x-a.x)<2.06){
     target=min(target,b.v*.97);
    }
   }
  }

  const pGap=player.s-a.s;
  if(pGap>0&&pGap<17&&abs(player.x-a.x)<2.6){
   lane+=a.x>player.x?3.1:-3.1;
  }

  const wLim=roadHalfWidth(a.s);
  const laneMax=max(2.2,wLim-1.65);
  const xMax=max(2.5,wLim-1.35);

  lane=clamp(lane,-laneMax,laneMax);

  a.brake=a.v>target+3;

  if(a.v<target){
   a.v=min(target,a.v+dt*(15.2+a.skill*2.2));
  }else{
   a.v=max(target,a.v-36*dt);
  }

  const desired=clamp((lane-a.x)*1.45,-5.2,5.2);
  a.vx=smooth(a.vx,desired,4.7,dt);
  a.x=clamp(a.x+a.vx*dt,-xMax,xMax);

  a.steering=clamp(a.vx*.15,-1,1);
  a.pitch=smooth(a.pitch,grade(a.s),18,dt);
  a.bodyRoll=smooth(a.bodyRoll,clamp(-a.vx*.0065,-.06,.06),10,dt);

  a.s+=a.v*dt;
  a.wheel+=a.v*dt/.36;
 }

 for(let i=0;i<enemies.length;i++){
  for(let j=i+1;j<enemies.length;j++){
   const a=enemies[i],b=enemies[j];
   if(abs(a.s-b.s)>4.25||abs(a.x-b.x)>2.1)continue;
   const rear=a.s<b.s?a:b;
   const front=rear===a?b:a;
   rear.s=min(rear.s,front.s-4.28);
   rear.v=min(rear.v,front.v*.99);
  }
 }
}

`
);

/* ------------------------------------------------------------------ */
/* 8. GHOST FIX, PROGRESSION, PHYSICS, CAMERA, HUD, MENU, MAIN LOOP   */
/* ------------------------------------------------------------------ */

patch(
  "resetPlayer prev fields",
  `function resetPlayer(){
 Object.assign(player,{
  s:0,x:0,v:0,vx:0,
  steering:0,nitro:100,
  lap:1,rank:mode===2?1:10,
  drift:false,boost:false,
  brake:false,cooldown:0,
  yaw:0,wheel:0
 });`,
  `function resetPlayer(){
 Object.assign(player,{
  s:0,x:0,v:0,vx:0,
  prevS:0,prevX:0,prevYaw:0,prevWheel:0,prevVx:0,
  pitch:grade(0),roll:0,bodyRoll:0,
  steering:0,nitro:100,
  lap:1,rank:mode===2?1:10,
  drift:false,boost:false,
  brake:false,cooldown:0,
  yaw:0,wheel:0
 });
 renderPlayer.s=0;renderPlayer.x=0;renderPlayer.yaw=0;
 renderPlayer.wheel=0;renderPlayer.vx=0;renderPlayer.pitch=player.pitch;renderPlayer.bodyRoll=0;`
);

patch(
  "progression helpers and ghost key fix",
  `function recordKey(){
 return [trackIndex,mode,carIndex,difficulty].join("-");
}`,
  `function recordKey(){
 return [trackIndex,mode,carIndex,difficulty].join("-");
}

/* Progression model 3.0 */
let vrAutoNextTimer=null;
let vrAutoNextInterval=null;

function vrCancelAutoNext(){
 if(vrAutoNextTimer){clearTimeout(vrAutoNextTimer);vrAutoNextTimer=null;}
 if(vrAutoNextInterval){clearInterval(vrAutoNextInterval);vrAutoNextInterval=null;}
 const ring=$("nextRing");
 if(ring)ring.style.width="0%";
}

function vrStartAutoNext(){
 vrCancelAutoNext();
 if(!save.autoNext||vrNextTrackIndex()<0||state!=="finished")return;
 const ring=$("nextRing");
 vrAutoNextTimer=setTimeout(()=>{
  if(state!=="finished")return;
  const startT=performance.now();
  const dur=3500;
  vrAutoNextInterval=setInterval(()=>{
   if(state!=="finished"){vrCancelAutoNext();return;}
   const f=clamp((performance.now()-startT)/dur,0,1);
   if(ring)ring.style.width=(f*100)+"%";
   if(f>=1){vrCancelAutoNext();vrNextCircuit();}
  },30);
 },1500);
}

function vrIsTrackUnlocked(idx){
 if(idx===0)return true;
 if(save.worldTourDone)return true;
 if(save.completed&&save.completed[idx])return true;
 return idx<=(save.unlocked||0);
}

function vrCompleteCircuit(){
 save.completed=save.completed||{};
 save.bestPos=save.bestPos||{};
 save.completed[trackIndex]=true;
 save.unlocked=max(save.unlocked||0,min(tracks.length-1,trackIndex+1));
 if(mode!==2){
  const key=trackIndex+"-"+mode+"-"+difficulty;
  const previous=Number(save.bestPos[key])||99;
  if(player.rank<previous)save.bestPos[key]=player.rank;
 }
 save.version=3;
 persist();
}

function vrNextTrackIndex(){
 return trackIndex<tracks.length-1?trackIndex+1:-1;
}

function vrNextCircuit(){
 vrCancelAutoNext();
 const next=vrNextTrackIndex();
 if(next<0){
  vrWorldTourComplete();
  return;
 }
 trackIndex=next;
 const sel=$("trackSelect");
 if(sel)sel.value=String(trackIndex);
 buildTrack();
 updateMenu();
 startRace();
}

function vrWorldTourComplete(){
 vrCancelAutoNext();
 save.completed=save.completed||{};
 for(let i=0;i<tracks.length;i++)save.completed[i]=true;
 save.unlocked=tracks.length-1;
 const firstClear=!save.worldTourDone;
 save.worldTourDone=true;
 save.version=3;
 if(firstClear)save.credits+=25000;
 persist();

 $("resultTitle").textContent="WORLD TOUR COMPLETE";
 const lines=tracks.map((item,index)=>
  (save.completed[index]?"✓ ":"· ")+
  String(index+1).padStart(2,"0")+"  "+item.name
 ).join("<br>");

 $("results").innerHTML=
  "<b>ALL "+tracks.length+" CIRCUITS CLEARED · WORLD TOUR CHAMPION</b><br>"+lines+
  (firstClear?"<br>WINNER'S CIRCLE &nbsp; <b>+"+(25000).toLocaleString()+" CR</b>":"");

 $("nextCircuit").classList.add("hide");
 beep(660,.35);
 setTimeout(()=>beep(880,.45),180);
 setTimeout(()=>beep(1100,.6),360);
}

function vrRefreshNextButton(){
 const button=$("nextCircuit");
 if(!button)return;
 const next=vrNextTrackIndex();
 const ring=$("nextRing");
 if(ring)ring.style.width="0%";
 if(next<0){
  button.classList.remove("hide");
  button.firstChild.textContent="WORLD TOUR COMPLETE";
 }else{
  button.classList.remove("hide");
  const item=tracks[next];
  const km=(item.length*(mode===0?3:1)/1000).toFixed(2);
  button.firstChild.textContent=
   "NEXT CIRCUIT · "+String(next+1).padStart(2,"0")+" "+
   item.name.toUpperCase()+" · "+km+" KM";
 }
}`
);

patch(
  "loadGhost fallback + clonedMats",
  `  const raw=localStorage.getItem("voltWorldTourGhost-"+recordKey());

  if(raw){
   const parsed=JSON.parse(raw);

   if(Array.isArray(parsed)&&parsed.length>2){
    ghostRecord=parsed;

    ghostCar=makeCar(carIndex,"#6dffff",false);
    scene.add(ghostCar);

    // Clone materials before changing opacity.
    const clones=new Map();

    ghostCar.traverse(o=>{
     if(o.isMesh){
      if(!clones.has(o.material)){
       const m=o.material.clone();

       m.transparent=true;
       m.opacity=.27;
       m.depthWrite=false;

       clones.set(o.material,m);
      }

      o.material=clones.get(o.material);
      o.castShadow=false;
     }
    });
   }
  }`,
  `  const k=recordKey();
  const raw=localStorage.getItem("voltWorldTourGhost-"+k)||localStorage.getItem("voltGhost-"+k);

  if(raw){
   const parsed=JSON.parse(raw);

   if(Array.isArray(parsed)&&parsed.length>2){
    ghostRecord=parsed;

    ghostCar=makeCar(carIndex,"#6dffff",false);
    scene.add(ghostCar);

    const clones=new Map();
    const clonedList=[];

    ghostCar.traverse(o=>{
     if(o.isMesh){
      if(!clones.has(o.material)){
       const m=o.material.clone();

       m.transparent=true;
       m.opacity=.27;
       m.depthWrite=false;

       clones.set(o.material,m);
       clonedList.push(m);
      }

      o.material=clones.get(o.material);
      o.castShadow=false;
     }
    });
    ghostCar.userData.clonedMats=clonedList;
   }
  }`
);

patch(
  "startRace sector init and cancel autonext",
  ` $("gridCount").textContent=mode===2?"/ 1":"/ 10";
 $("lapCount").textContent="/ "+raceLaps;

 world.traverse(o=>{
  if(o.userData.startLight)o.material.color.setHex(0xff1749);
 });

 updateHud();`,
  ` vrCancelAutoNext();
 $("gridCount").textContent=mode===2?"/ 1":"/ 10";
 $("lapCount").textContent="/ "+raceLaps;

 const secEl=$("wtSector");
 if(secEl)secEl.textContent=WTsectorName(0);
 WTsector=WTsectorName(0);

 world.traverse(o=>{
  if(o.userData.startLight)o.material.color.setHex(0xff1749);
 });

 updateHudFast();
 drawMap();`
);

patch(
  "pauseToggle clean accumulator and audio",
  `function pauseToggle(){
 if(state==="paused"){
  state=beforePause;
  show("pause",false);
  show("touch");
  startAudio();
 }else if(state==="race"||state==="countdown"){
  beforePause=state;
  state="paused";

  resetKeys();

  show("pause");
  show("touch",false);
 }
}`,
  `function pauseToggle(){
 if(state==="paused"){
  state=beforePause;
  previous=performance.now();
  accumulator=0;
  show("pause",false);
  show("touch");
  startAudio();
 }else if(state==="race"||state==="countdown"){
  beforePause=state;
  state="paused";
  accumulator=0;

  resetKeys();

  show("pause");
  show("touch",false);
 }
}`
);

patch(
  "finishRace ghost key + completion + autonext",
  `  if(mode===2){
   try{
    localStorage.setItem(
     "voltGhost-"+key,
     JSON.stringify(ghostData)
    );
   }catch(e){}
  }
 }

 reward+=earnings;
 save.credits+=reward;
 persist();

 $("resultTitle").textContent=mode===2?
  "TIME TRIAL":
  player.rank===1?"VICTORY!":ordinal(player.rank)+" PLACE";

 $("results").innerHTML=
  "RACE TIME &nbsp; <b>"+formatTime(elapsed)+"</b><br>"+
  "FASTEST LAP &nbsp; <b>"+formatTime(bestLap)+"</b><br>"+
  "TOP SPEED &nbsp; <b>"+maxSpeed+" KM/H</b><br>"+
  "REWARD &nbsp; <b>+"+reward.toLocaleString()+" CR</b><br>"+
  (record?"<b>★ NEW PERSONAL RECORD ★</b>":
   "BEST &nbsp; "+formatTime(previous));

 show("finish");
 show("touch",false);`,
  `  if(mode===2){
   try{
    localStorage.setItem(
     "voltWorldTourGhost-"+key,
     JSON.stringify(ghostData)
    );
   }catch(e){}
  }
 }

 reward+=earnings;
 save.credits+=reward;
 vrCompleteCircuit();

 $("resultTitle").textContent=mode===2?
  "TIME TRIAL":
  player.rank===1?"VICTORY!":ordinal(player.rank)+" PLACE";

 $("results").innerHTML=
  "RACE TIME &nbsp; <b>"+formatTime(elapsed)+"</b><br>"+
  "FASTEST LAP &nbsp; <b>"+formatTime(bestLap)+"</b><br>"+
  "TOP SPEED &nbsp; <b>"+maxSpeed+" KM/H</b><br>"+
  "REWARD &nbsp; <b>+"+reward.toLocaleString()+" CR</b><br>"+
  (record?"<b>★ NEW PERSONAL RECORD ★</b>":
   "BEST &nbsp; "+formatTime(previous));

 vrRefreshNextButton();
 show("finish");
 show("touch",false);
 vrStartAutoNext();`
);

patch(
  "physics interpolation snapshot, bank assist, variable width",
  `function physics(dt){
 elapsed+=dt;`,
  `function physics(dt){
 player.prevS=player.s;
 player.prevX=player.x;
 player.prevYaw=player.yaw;
 player.prevWheel=player.wheel;
 player.prevVx=player.vx;

 elapsed+=dt;`
);

patch(
  "physics banking + variable road limits",
  ` const outwardForce=
  bend*player.v*player.v*(player.drift?.145:.23);

 const desiredVelocity=
  player.steering*steeringPower*
  (player.drift?1.24:1)-outwardForce;

 const response=
  (player.drift?3.8:9.5)*wet*spec.grip;

 player.vx=smooth(
  player.vx,desiredVelocity,response,dt
 );

 player.x+=player.vx*dt;

 if(player.drift){
  player.v-=dt*5.3;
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

 const targetYaw=clamp(
  player.vx/max(20,player.v)*
   (player.drift?1.24:.58),
  -.34,.34
 );

 player.yaw=smooth(player.yaw,targetYaw,8,dt);

 // Excessive corner speed costs grip.
 const cornerStress=abs(bend)*player.v*player.v;

 if(cornerStress>25&&!player.drift){
  player.v-=min(11,(cornerStress-25)*.35)*dt;
 }

 // Off-road shoulder friction
 if(abs(player.x)>7.03){
  player.v-=dt*(5+player.v*.16);
 }

 // Barrier collisions
 if(abs(player.x)>7.84){
  const sign=Math.sign(player.x);

  player.x=sign*7.82;

  if(player.v>12){
   crash(.75);
   player.x-=sign*.24;
   player.vx=-sign*3.1;

   announce("BARRIER CONTACT",.64,"#ff6b8e");
  }
 }

 player.v=max(0,player.v);

 player.s+=player.v*dt;
 player.wheel=mod(player.wheel+player.v*dt/.36,TAU);`,
  ` const bank=roadBank(player.s);
 const bankAssist=sin(bank)*11.5;
 const outwardForce=
  bend*player.v*player.v*(player.drift?.145:.23)-bankAssist;

 const desiredVelocity=
  player.steering*steeringPower*
  (player.drift?1.24:1)-outwardForce;

 const response=
  (player.drift?3.8:9.5)*wet*spec.grip;

 player.vx=smooth(
  player.vx,desiredVelocity,response,dt
 );

 player.x+=player.vx*dt;

 if(player.drift){
  player.v-=dt*5.3;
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

 const targetYaw=clamp(
  player.vx/max(20,player.v)*
   (player.drift?1.24:.58),
  -.34,.34
 );

 player.yaw=smooth(player.yaw,targetYaw,8,dt);
 player.pitch=smooth(player.pitch,grade(player.s),18,dt);
 player.bodyRoll=smooth(player.bodyRoll,clamp(-player.vx*.007,-.07,.07),12,dt);

 // Excessive corner speed costs grip.
 const cornerStress=max(0,abs(bend)*player.v*player.v-abs(bank)*65);

 if(cornerStress>25&&!player.drift){
  player.v-=min(11,(cornerStress-25)*.32)*dt;
 }

 const wRoad=roadHalfWidth(player.s);
 // Off-road shoulder friction
 if(abs(player.x)>wRoad-.97){
  player.v-=dt*(5+player.v*.16);
 }

 // Barrier collisions
 if(abs(player.x)>wRoad-.16){
  const sign=Math.sign(player.x);

  player.x=sign*(wRoad-.18);

  if(player.v>12){
   crash(.75);
   player.x-=sign*.24;
   player.vx=-sign*3.1;

   announce("BARRIER CONTACT",.64,"#ff6b8e");
  }
 }

 player.v=max(0,player.v);

 player.s+=player.v*dt;
 player.wheel+=player.v*dt/.36;`
);

patch(
  "physics enemy overlap variable road width",
  `   player.x=clamp(
    player.x+direction*overlap*.56,
    -7.82,7.82
   );

   enemy.x=clamp(
    enemy.x-direction*overlap*.48,
    -6.8,6.8
   );`,
  `   const wLim=roadHalfWidth(player.s);
   player.x=clamp(
    player.x+direction*overlap*.56,
    -(wLim-.18),wLim-.18
   );

   enemy.x=clamp(
    enemy.x-direction*overlap*.48,
    -(wLim-1.2),wLim-1.2
   );`
);

patch(
  "physics remove unnormalized shake decrement",
  ` boostEffect=smooth(boostEffect,player.boost?1:0,6,dt);

 shake=max(0,shake-dt*3.5);
 damage=max(0,damage-dt*2.8);`,
  ` boostEffect=smooth(boostEffect,player.boost?1:0,6,dt);

 damage=max(0,damage-dt*2.8);`
);

patchRange(
  "camera + updateModels interpolation + shake + LOD + roll",
  "function updateCamera(dt){",
  "/* ======================= MINIMAP + HUD ======================= */",
  `const renderPlayer={
 s:0,x:0,yaw:0,wheel:0,vx:0,pitch:0,bodyRoll:0,
 drift:false,boost:false,brake:false,steering:0
};
const _camRight=V(),_camUp=V();

function updateCamera(dt){
 if(state==="garage"){
  garageCamera(dt);
  return;
 }

 camera.clearViewOffset();

 const rs=renderPlayer.s;
 const rx=renderPlayer.x;
 const rvx=renderPlayer.vx;
 const rGrade=renderPlayer.pitch;

 const a=heading(rs);
 const forward=V(sin(a),0,-cos(a));
 const right=V(cos(a),0,sin(a));

 const base=point(rs,rx);
 const speed=player.v/spec.speed;

 let distance=cameraMode===0?7.35:
  cameraMode===1?5.7:-.30;

 let height=cameraMode===0?2.93:
  cameraMode===1?2.22:1.37;

 distance+=cameraMode===2?0:boostEffect*.88;

 desiredCamera.copy(base)
  .addScaledVector(forward,-distance)
  .addScaledVector(right,-rvx*.026);

 desiredCamera.y+=height-rGrade*distance;

 // Curvature-adaptive lookAhead clamped inside the road surface
 const bendHere=curvature(rs);
 const bendAhead=curvature(rs+14);
 const kMax=max(abs(bendHere),abs(bendAhead));
 const rawLook=cameraMode===2?22:12+speed*6;
 const lookAhead=cameraMode===2?
  max(11,rawLook/(1+kMax*30)):
  max(7,rawLook/(1+kMax*45));

 const targetW=roadHalfWidth(rs+lookAhead);
 const apexPull=-Math.sign(bendAhead)*min(1.6,kMax*60);
 const targetLat=clamp(rx*.84+apexPull,-(targetW-.95),targetW-.95);

 desiredTarget.copy(
  point(
   rs+lookAhead,
   targetLat,
   cameraMode===2?1.22:1.05
  )
 );

 if(snapCamera||cameraMode===2){
  camera.position.copy(desiredCamera);
  cameraTarget.copy(desiredTarget);
  snapCamera=false;
 }else{
  camera.position.lerp(
   desiredCamera,1-Math.exp(-dt*18)
  );

  cameraTarget.lerp(
   desiredTarget,1-Math.exp(-dt*10)
  );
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

 // Derive camera roll from the same bank + lateral load source as the car body
 const bankRoll=-roadBank(rs)*.65;
 const loadRoll=renderPlayer.bodyRoll*.45;
 camera.rotateZ(
  clamp(bankRoll+loadRoll,-.09,.09)
 );

 const targetFOV=
  (cameraMode===0?55:
  cameraMode===1?63:70)+
  speed*5.4+boostEffect*10;

 camera.fov=smooth(camera.fov,targetFOV,5.4,dt);
 camera.updateProjectionMatrix();

 hero.visible=cameraMode!==2;
}

function switchCamera(){
 cameraMode=(cameraMode+1)%3;
 snapCamera=true;

 announce(
  ["CHASE CAMERA","SPORT CAMERA","HOOD CAMERA"][cameraMode],
  .8,"#bbfaff"
 );
}

function updateModels(alpha=1){
 if(state==="garage")return;

 renderPlayer.s=lerp(player.prevS,player.s,alpha);
 renderPlayer.x=lerp(player.prevX,player.x,alpha);
 renderPlayer.yaw=lerp(player.prevYaw,player.yaw,alpha);
 renderPlayer.wheel=lerp(player.prevWheel,player.wheel,alpha);
 renderPlayer.vx=lerp(player.prevVx,player.vx,alpha);
 renderPlayer.pitch=player.pitch;
 renderPlayer.bodyRoll=player.bodyRoll;
 renderPlayer.drift=player.drift;
 renderPlayer.boost=player.boost;
 renderPlayer.brake=player.brake;
 renderPlayer.steering=player.steering;

 placeCar(hero,renderPlayer.s,renderPlayer.x,renderPlayer.yaw,renderPlayer.pitch);
 animateCar(hero,renderPlayer,true);

 for(const enemy of enemies){
  const es=lerp(enemy.prevS,enemy.s,alpha);
  const ex=lerp(enemy.prevX,enemy.x,alpha);
  const evx=lerp(enemy.prevVx,enemy.vx,alpha);
  const ew=lerp(enemy.prevWheel,enemy.wheel,alpha);
  const est=lerp(enemy.prevSteering,enemy.steering,alpha);

  const delta=mod(
   es-renderPlayer.s+track.length/2,
   track.length
  )-track.length/2;

  // Smooth distance fade and LOD instead of abrupt pop-in
  let fade=0;
  if(delta>-55&&delta<380){
   fade=1;
   if(delta<-35)fade=clamp((delta+55)/20,0,1);
   else if(delta>300)fade=clamp((380-delta)/80,0,1);
  }

  enemy.model.visible=fade>.02;
  if(!enemy.model.visible)continue;

  if(abs(fade-enemy.lastAlpha)>.025){
   const isTrans=fade<.98;
   for(const m of enemy.fadeMats){
    if(m.transparent!==isTrans){
     m.transparent=isTrans;
     m.depthWrite=!isTrans;
     m.needsUpdate=true;
    }
    m.opacity=fade;
   }
   enemy.lastAlpha=fade;
  }

  placeCar(
   enemy.model,es,ex,
   clamp(evx/max(25,enemy.v),-.12,.12),
   enemy.pitch
  );

  // Skip per-wheel spin updates beyond 160m (LOD tier 1)
  if(delta<160){
   animateCar(enemy.model,{
    wheel:ew,steering:est,vx:evx,
    bodyRoll:enemy.bodyRoll,brake:enemy.brake,boost:enemy.boost
   },false);
  }
 }
}

`
);

patchRange(
  "updateHudFast every-frame numerics + throttled drawMap",
  "function updateHud(){",
  "/* ======================= GARAGE INTERFACE ======================= */",
  `const vrHudPrev={};
function vrSetText(id,val){
 if(vrHudPrev[id]!==val){
  vrHudPrev[id]=val;
  $(id).textContent=val;
 }
}

function updateHudFast(){
 const spd=String(Math.round(player.v*3.6)).padStart(3,"0");
 vrSetText("speed",spd);
 $("speed").style.color=player.boost?"#84ffff":"#fff";

 vrSetText("gear",String(currentGear()));
 vrSetText("pos",String(player.rank));
 vrSetText("lap",String(player.lap));
 vrSetText("timer",formatTime(elapsed));
 vrSetText("lapTime","LAP "+formatTime(elapsed-lapStart));
 vrSetText("nitroText",Math.round(player.nitro)+"%");

 $("boostFill").style.width=player.nitro+"%";
 $("progressBar").style.width=
  clamp(player.s/(track.length*raceLaps)*100,0,100)+"%";

 const gearWidth=spec.speed/6;
 const rpm=player.v>=spec.speed?
  1:mod(player.v,gearWidth)/gearWidth;

 for(let i=0;i<tachBars.length;i++){
  tachBars[i].style.background=i<3+rpm*23?
   i>21?"#ff386c":
   i>17?"#ffcc51":"#29f6ff":
   "#25354f";
 }

 $("damage").style.opacity=damage;
 $("boostFX").style.opacity=boostEffect;
}

function updateHud(){
 updateHudFast();
 drawMap();
}

`
);

/* ------------------------------------------------------------------ */
/* 9. MENU, PROGRESSION OPTIONS, PERF & AUTO-NEXT SETTINGS            */
/* ------------------------------------------------------------------ */

patch(
  "vrInstallMenu settings buttons + subtitle + track locks",
  ` const subtitle=document.createElement("div");
 subtitle.className="vrSub";
 subtitle.textContent="WORLD TOUR / 02";`,
  ` const subtitle=document.createElement("div");
 subtitle.className="vrSub";
 subtitle.textContent="WORLD TOUR / 03";`
);

patch(
  "vrInstallMenu actions + perf + autoNext",
  ` const fpsButton=document.createElement("button");
 fpsButton.textContent="FPS: OFF";

 fpsButton.onclick=()=>{
  const visible=document.body.classList.toggle("vrShowFPS");
  fpsButton.textContent=visible?"FPS: ON":"FPS: OFF";
  save.showFPS=visible;
  persist();
 };

 if(save.showFPS){
  document.body.classList.add("vrShowFPS");
  fpsButton.textContent="FPS: ON";
 }

 const soundButton=document.createElement("button");
 soundButton.textContent="AUDIO";

 soundButton.onclick=()=>{
  toggleAudio();
  soundButton.textContent=sound?"AUDIO: ON":"AUDIO: OFF";
 };

 actions.append(soundButton,fullscreenButton,controls,fpsButton);`,
  ` const fpsButton=document.createElement("button");
 fpsButton.textContent="FPS: OFF";

 fpsButton.onclick=()=>{
  const visible=document.body.classList.toggle("vrShowFPS");
  fpsButton.textContent=visible?"FPS: ON":"FPS: OFF";
  save.showFPS=visible;
  persist();
 };

 if(save.showFPS){
  document.body.classList.add("vrShowFPS");
  fpsButton.textContent="FPS: ON";
 }

 const perfButton=document.createElement("button");
 perfButton.textContent="PERF: OFF";

 perfButton.onclick=()=>{
  const visible=document.body.classList.toggle("vrShowPerf");
  perfButton.textContent=visible?"PERF: ON":"PERF: OFF";
  save.showPerf=visible;
  persist();
 };

 if(save.showPerf){
  document.body.classList.add("vrShowPerf");
  perfButton.textContent="PERF: ON";
 }

 const autoNextButton=document.createElement("button");
 autoNextButton.textContent=save.autoNext?"AUTO-NEXT: ON":"AUTO-NEXT: OFF";

 autoNextButton.onclick=()=>{
  save.autoNext=!save.autoNext;
  autoNextButton.textContent=save.autoNext?"AUTO-NEXT: ON":"AUTO-NEXT: OFF";
  persist();
 };

 const soundButton=document.createElement("button");
 soundButton.textContent="AUDIO";

 soundButton.onclick=()=>{
  toggleAudio();
  soundButton.textContent=sound?"AUDIO: ON":"AUDIO: OFF";
 };

 actions.append(soundButton,fullscreenButton,controls,fpsButton,perfButton,autoNextButton);`
);

patch(
  "vrRefreshTrackList definition",
  `function vrFitMenu(){`,
  `function vrRefreshTrackList(){
 const select=$("trackSelect");
 if(!select)return;
 const completed=save.completed||{};
 const recommended=vrNextTrackIndex();
 for(let i=0;i<select.options.length;i++){
  const option=select.options[i];
  const unlocked=vrIsTrackUnlocked(i);
  option.disabled=!unlocked;
  option.textContent=
   (unlocked?"":"🔒 ")+
   String(i+1).padStart(2,"0")+" · "+tracks[i].name+
   (completed[i]?"  ✓":!unlocked?"  (FINISH "+String(i).padStart(2,"0")+")":
    (i===recommended&&!completed[i]?"  ◀ NEXT":""));
 }
}

function vrFitMenu(){`
);

patch(
  "vrInstallMenu trackSelect initial refresh",
  `  option.textContent=
   String(i+1).padStart(2,"0")+" · "+tracks[i].name;
 }

 $("trackSelect").value=String(trackIndex);`,
  `  option.textContent=
   String(i+1).padStart(2,"0")+" · "+tracks[i].name;
 }

 vrRefreshTrackList();
 $("trackSelect").value=String(trackIndex);`
);

patch(
  "updateMenu refresh track list",
  `function updateMenu(){
vrRefreshLevel();
 spec=vehicles[carIndex];`,
  `function updateMenu(){
vrRefreshLevel();
vrRefreshTrackList();
 spec=vehicles[carIndex];`
);

patch(
  "nextCircuit button wiring + trackSelect lock guard",
  `$("trackSelect").onchange=()=>{
 trackIndex=Number($("trackSelect").value);
 buildTrack();
 updateMenu();
};`,
  `$("trackSelect").onchange=()=>{
 const nextIdx=Number($("trackSelect").value);
 if(!vrIsTrackUnlocked(nextIdx)){
  $("trackSelect").value=String(trackIndex);
  return;
 }
 trackIndex=nextIdx;
 buildTrack();
 updateMenu();
};`
);

patch(
  "start and nextCircuit wiring",
  `$("start").onclick=startRace;
$("pauseBtn").onclick=pauseToggle;`,
  `$("start").onclick=startRace;
$("nextCircuit").onclick=vrNextCircuit;
$("pauseBtn").onclick=pauseToggle;`
);

patch(
  "keyboard Enter nextCircuit + Esc garage + cancel autoNext",
  ` switch(e.code){
  case "Enter":
   if(state==="garage"||state==="finished")startRace();
   break;

  case "KeyP":
  case "Escape":
   pauseToggle();
   break;`,
  ` if(state==="finished")vrCancelAutoNext();

 switch(e.code){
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
   break;

  case "KeyP":
   pauseToggle();
   break;`
);

patch(
  "pointer cancels autoNext on finish",
  `document.addEventListener("visibilitychange",()=>{
 if(document.hidden&&
  (state==="race"||state==="countdown")){
  pauseToggle();
 }
});`,
  `window.addEventListener("pointermove",()=>{if(state==="finished")vrCancelAutoNext();});
window.addEventListener("pointerdown",()=>{if(state==="finished")vrCancelAutoNext();});

document.addEventListener("visibilitychange",()=>{
 if(document.hidden){
  resetKeys();
  if(state==="race"||state==="countdown")pauseToggle();
  if(ac&&ac.state==="running")ac.suspend().catch(()=>{});
 }else{
  previous=performance.now();
  accumulator=0;
  if(state!=="paused"&&ac&&ac.state==="suspended")ac.resume().catch(()=>{});
 }
});`
);

/* ------------------------------------------------------------------ */
/* 10. MAIN LOOP: INTERPOLATION, SHADOW SNAP, GOVERNOR, PERF OVERLAY  */
/* ------------------------------------------------------------------ */

patchRange(
  "main loop interpolation, shadow snap, time policy, frame-time governor, perf",
  "const fixedStep=1/120;",
  "} // initialize",
  `const fixedStep=1/120;
const _shOff=V(),_shLight=V(),_shRight=V(),_shUp=V();
const vrFrameHist=new Float64Array(45);
const vrFrameSort=new Float64Array(45);
let vrHistCount=0,vrHistIdx=0;
let vrOverTime=0,vrUnderTime=0,vrGovCool=0;
let vrPerfTimer=0,vrLastSteps=0,vrLastMed=16.7,vrLastP95=16.7;

function vrSnapShadowCamera(focus,offset){
 sun.target.position.copy(focus);
 sun.position.copy(focus).add(offset);
 sun.target.updateMatrixWorld();
 sun.updateMatrixWorld();
 sun.shadow.camera.updateMatrixWorld();

 const texel=52/sun.shadow.mapSize.x;
 _shLight.copy(focus).applyMatrix4(sun.shadow.camera.matrixWorldInverse);
 const dx=Math.round(_shLight.x/texel)*texel-_shLight.x;
 const dy=Math.round(_shLight.y/texel)*texel-_shLight.y;

 _shRight.setFromMatrixColumn(sun.shadow.camera.matrixWorld,0);
 _shUp.setFromMatrixColumn(sun.shadow.camera.matrixWorld,1);

 sun.target.position.addScaledVector(_shRight,dx).addScaledVector(_shUp,dy);
 sun.position.copy(sun.target.position).add(offset);
 sun.target.updateMatrixWorld();
}

/* Time-dilation & overrun policy (Section 3.7):
   Clamp dt to 50 ms (6 physics substeps at 120 Hz, 20 fps floor).
   If an overrun pushes accumulator past 6 substeps, drop excess simulated time
   immediately rather than letting clamp backlog smear motion over subsequent frames. */
function frame(now){
 requestAnimationFrame(frame);

 const realDelta=max(0,(now-previous)/1000);
 const dt=min(realDelta,.05);
 previous=now;

 if(state!=="paused")clock+=dt;

 updateGamepad();

 if(state==="countdown"){
  updateCountdown(dt);
 }

 let steps=0;
 if(state==="race"){
  accumulator+=dt;
  if(accumulator>fixedStep*6)accumulator=fixedStep*6;

  while(accumulator>=fixedStep&&steps<6&&state==="race"){
   physics(fixedStep);
   accumulator-=fixedStep;
   steps++;
  }
  if(state!=="race")accumulator=0;
  vrLastSteps=steps;
 }else{
  accumulator=0;
  vrLastSteps=0;
 }

 const renderAlpha=state==="race"?clamp(accumulator/fixedStep,0,1):1;

 if(state!=="paused"){
  updateModels(renderAlpha);
  updateCamera(dt);
  updateRain(dt);
  updateParticles(dt);
 }

 const focus=state==="garage"?
  hero.position:point(renderPlayer.s,renderPlayer.x);

 _shOff.set(
  -29+vrNightAmount*6,
  46-vrWeights()[1]*31-vrNightAmount*8,
  -21+vrNightAmount*38
 );
 vrSnapShadowCamera(focus,_shOff);

 sky.position.copy(camera.position);

 audioUpdate();

 if(state!=="garage")updateHudFast();
 hudTimer+=dt;
 if(hudTimer>.045&&state!=="garage"){
  drawMap();
  hudTimer=0;
 }

 vrUpdateLighting(dt);
 WTupdate(dt);
 renderer.render(scene,camera);

 // Record frame time (ignore pause/tab-switch outliers > 120 ms)
 const realMs=realDelta*1000;
 if(realMs>0&&realMs<120&&state!=="paused"){
  vrFrameHist[vrHistIdx]=realMs;
  vrHistIdx=(vrHistIdx+1)%45;
  vrHistCount=min(45,vrHistCount+1);
 }

 frameCounter++;
 performanceTimer+=realDelta;
 vrPerfTimer+=realDelta;
 vrGovCool=max(0,vrGovCool-realDelta);

 if(vrPerfTimer>=.25&&vrHistCount>=10){
  vrPerfTimer=0;
  for(let i=0;i<vrHistCount;i++)vrFrameSort[i]=vrFrameHist[i];
  const slice=vrFrameSort.subarray(0,vrHistCount).sort();
  vrLastMed=slice[Math.floor(vrHistCount*.5)];
  vrLastP95=slice[min(vrHistCount-1,Math.floor(vrHistCount*.95))];

  // Rolling-median adaptive quality governor with hysteresis
  if(quality===0&&state!=="paused"){
   if(vrLastMed>19.0){
    vrOverTime+=.25;
    vrUnderTime=max(0,vrUnderTime-.25);
    if(vrOverTime>=1.5&&vrGovCool<=0){
     if(vrGovStep<3)vrGovStep++;
     else if(vrAdaptiveShadows)vrAdaptiveShadows=false;
     else if(vrGovStep<vrDprLadder.length-1)vrGovStep++;
     vrApplyQuality();
     vrOverTime=0;
     vrGovCool=2.0;
    }
   }else if(vrLastMed<14.2){
    vrUnderTime+=.25;
    vrOverTime=max(0,vrOverTime-.25);
    if(vrUnderTime>=4.5&&vrGovCool<=0){
     if(!vrAdaptiveShadows)vrAdaptiveShadows=true;
     else if(vrGovStep>0)vrGovStep--;
     vrApplyQuality();
     vrUnderTime=0;
     vrGovCool=3.0;
    }
   }else{
    vrOverTime=max(0,vrOverTime-.12);
    vrUnderTime=max(0,vrUnderTime-.12);
   }
  }

  if(document.body.classList.contains("vrShowPerf")){
   const info=renderer.info.render;
   $("vrPerf").textContent=
    "FPS   : "+String(Math.round(1000/max(1,vrLastMed))).padStart(3)+"  ("+vrLastMed.toFixed(1)+" / "+vrLastP95.toFixed(1)+" ms med/p95)\\n"+
    "PHYS  : "+vrLastSteps+" steps/f  (alpha "+renderAlpha.toFixed(2)+")\\n"+
    "SCALE : "+Math.round(dpr*100)+"% DPR · SHAD "+(renderer.shadowMap.enabled?"ON":"OFF")+"\\n"+
    "GPU   : "+info.calls+" calls · "+info.triangles+" tris";
  }
 }

 if(performanceTimer>=1){
  const fps=Math.round(frameCounter/performanceTimer);
  $("fps").textContent=fps+" FPS · "+Math.round(dpr*100)+"%";
  performanceTimer=0;
  frameCounter=0;
 }
}

requestAnimationFrame(frame);

`
);

/* ------------------------------------------------------------------ */
/* Write                                                               */
/* ------------------------------------------------------------------ */

if (dry) {
  console.log(`DRY RUN OK — ${patches.length} patches verified`);
} else {
  fs.writeFileSync(target + ".bak3", fs.readFileSync(target));
  fs.writeFileSync(target, source);
  console.log(`Applied ${patches.length} patches:`);
  for (const name of patches) console.log("  ✓ " + name);
}
