#!/usr/bin/env node
/* VOLT RUSH 3.0 — verified patch application.
   Every anchor is asserted to occur exactly once before any change is written.
   Usage: node tools/apply-volt-rush-3.js [--dry]
*/
const fs = require("fs");
const path = require("path");

const target = path.join(__dirname, "..", "index.html");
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

function patchAll(name, find, replace, expected) {
  const count = source.split(find).length - 1;
  if (count !== expected) {
    console.error(`ANCHOR FAILURE [${name}]: expected ${expected} occurrences, found ${count}`);
    process.exit(1);
  }
  source = source.split(find).join(replace);
  patches.push(name);
}

/* ------------------------------------------------------------------ */
/* 1. SAVE SCHEMA + PROGRESSION                                        */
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
 worldTourDone:false,
 version:3
};

/* Save schema 3.0: explicit version + forward migration.
   Older saves only have credits/owned/paint/car/records; the read-time
   defaults above fill every new field, so a partial save can never leave
   a required field undefined. */
try{
 const stored=JSON.parse(localStorage.getItem(saveKey)||"null");

 if(stored&&typeof stored==="object"){
  save={...save,...stored};

  save.version=Number(stored.version)||2;

  if(!save.completed||typeof save.completed!=="object"){
   save.completed={};
  }

  if(!save.bestPos||typeof save.bestPos!=="object"){
   save.bestPos={};
  }

  if(!Array.isArray(save.owned)){
   save.owned=[true,false,false];
  }

  save.worldTourDone=!!save.worldTourDone;

  if(save.version<3){
   save.version=3;
  }

  persist();
 }
}catch(e){}`
);

/* ------------------------------------------------------------------ */
/* 2. FINISH SCREEN MARKUP                                             */
/* ------------------------------------------------------------------ */

patch(
  "finish actions",
  `  <div id="results"></div>
  <button class="primary" id="again">RACE AGAIN</button>
  <button class="secondary" id="garage">GARAGE</button>`,
  `  <div id="results"></div>
  <button class="primary" id="nextCircuit">NEXT CIRCUIT</button>
  <button class="primary" id="again">RACE AGAIN</button>
  <button class="secondary" id="garage">GARAGE</button>`
);

/* ------------------------------------------------------------------ */
/* 3. PROGRESSION LOGIC                                                */
/* ------------------------------------------------------------------ */

patch(
  "progression helpers",
  `function recordKey(){
 return [trackIndex,mode,carIndex,difficulty].join("-");
}`,
  `function recordKey(){
 return [trackIndex,mode,carIndex,difficulty].join("-");
}

/* Progression model.
   Finishing any circuit marks it complete and records the best finishing
   position. Every circuit stays selectable (2.0 behaviour is preserved);
   the progression model drives the recommended next circuit, the
   completion ticks in the circuit list and the World Tour finale. */
function vrCompleteCircuit(){
 save.completed=save.completed||{};
 save.bestPos=save.bestPos||{};

 save.completed[trackIndex]=true;

 if(mode!==2){
  const key=trackIndex+"-"+mode+"-"+difficulty;
  const previous=Number(save.bestPos[key])||99;

  if(player.rank<previous){
   save.bestPos[key]=player.rank;
  }
 }

 save.version=3;
 persist();
}

function vrNextTrackIndex(){
 return trackIndex<tracks.length-1?trackIndex+1:-1;
}

function vrNextCircuit(){
 const next=vrNextTrackIndex();

 if(next<0){
  vrWorldTourComplete();
  return;
 }

 trackIndex=next;
 mode=mode;
 difficulty=difficulty;

 buildTrack();
 updateMenu();

 startRace();
}

function vrWorldTourComplete(){
 save.completed=save.completed||{};

 for(let i=0;i<tracks.length;i++)save.completed[i]=true;

 save.worldTourDone=true;
 save.version=3;
 persist();

 $("resultTitle").textContent="WORLD TOUR COMPLETE";

 const lines=tracks.map((item,index)=>
  (save.completed[index]?"✓ ":"· ")+
  String(index+1).padStart(2,"0")+"  "+item.name
 ).join("<br>");

 $("results").innerHTML=
  "<b>ALL "+tracks.length+" CIRCUITS CLEARED</b><br>"+lines+
  "<br>WINNER'S CIRCLE &nbsp; <b>+"+
  (25000).toLocaleString()+" CR</b>";

 save.credits+=25000;
 persist();

 $("nextCircuit").classList.add("hide");

 beep(660,.35);
 setTimeout(()=>beep(880,.45),180);
 setTimeout(()=>beep(1100,.6),360);
}

function vrRefreshNextButton(){
 const button=$("nextCircuit");

 if(!button)return;

 const next=vrNextTrackIndex();

 if(next<0){
  button.classList.remove("hide");
  button.textContent="WORLD TOUR COMPLETE";
 }else{
  button.classList.remove("hide");

  const item=tracks[next];
  const km=(item.length*(mode===0?3:1)/1000).toFixed(2);

  button.textContent=
   "NEXT CIRCUIT · "+String(next+1).padStart(2,"0")+" "+
   item.name.toUpperCase()+" · "+km+" KM";
 }
}`
);

/* finishRace: mark completion and refresh the next action */
patch(
  "finish progression",
  ` reward+=earnings;
 save.credits+=reward;
 persist();

 $("resultTitle").textContent=mode===2?`,
  ` reward+=earnings;
 save.credits+=reward;

 vrCompleteCircuit();

 $("resultTitle").textContent=mode===2?`
);

patch(
  "finish show next",
  ` show("finish");
 show("touch",false);

 $("boostFX").style.opacity=0;`,
  ` vrRefreshNextButton();

 show("finish");
 show("touch",false);

 $("boostFX").style.opacity=0;`
);

/* Button wiring */
patch(
  "next button wiring",
  `$("start").onclick=startRace;
$("pauseBtn").onclick=pauseToggle;`,
  `$("start").onclick=startRace;
$("nextCircuit").onclick=vrNextCircuit;
$("pauseBtn").onclick=pauseToggle;`
);

/* Keyboard: Enter next circuit on finish, Esc to garage */
patch(
  "finish keys",
  ` switch(e.code){
  case "Enter":
   if(state==="garage"||state==="finished")startRace();
   break;

  case "KeyP":
  case "Escape":
   pauseToggle();
   break;`,
  ` switch(e.code){
  case "Enter":
   if(state==="garage")startRace();
   else if(state==="finished")vrNextCircuit();
   break;

  case "Escape":
   if(state==="finished")returnGarage();
   else pauseToggle();
   break;

  case "KeyP":
   pauseToggle();
   break;`
);

/* Track list: completion ticks + recommendation */
patch(
  "track list completion",
  `  option.textContent=
   String(i+1).padStart(2,"0")+" · "+tracks[i].name;
 }`,
  `  option.textContent=
   String(i+1).padStart(2,"0")+" · "+tracks[i].name+
   (save.completed&&save.completed[i]?"  ✓":"");
 }

 if(vrRefreshTrackList)vrRefreshTrackList();
`
);

/* Define the list refresher before vrInstallMenu uses it */
patch(
  "track list refresher",
  `function vrFitMenu(){`,
  `function vrRefreshTrackList(){
 const select=$("trackSelect");

 if(!select)return;

 const completed=save.completed||{};
 const recommended=vrNextTrackIndex();

 for(let i=0;i<select.options.length;i++){
  const option=select.options[i];

  option.textContent=
   String(i+1).padStart(2,"0")+" · "+tracks[i].name+
   (completed[i]?"  ✓":"")+
   (i===recommended&&!completed[i]?"  ◀ NEXT":"");
 }
}

function vrFitMenu(){`
);

/* Call the refresher after a race and on menu build */
patch(
  "refresh list on menu",
  `function updateMenu(){
vrRefreshLevel();
 spec=vehicles[carIndex];`,
  `function updateMenu(){
vrRefreshLevel();
vrRefreshTrackList();
 spec=vehicles[carIndex];`
);

/* ------------------------------------------------------------------ */
/* 4. CSS for the new action + completion + perf overlay               */
/* ------------------------------------------------------------------ */

patch(
  "finish css",
  `#fps{
 display:none!important
}`,
  `#finish .primary#nextCircuit{
 background:linear-gradient(90deg,#00e5ff,#7bffab);
 color:#02121c;
 font-weight:900;
 letter-spacing:1.2px;
 box-shadow:0 0 22px #00e5ff55
}

#finish .primary#nextCircuit.hide{
 display:none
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

/* ------------------------------------------------------------------ */
/* 5. PERF OVERLAY MARKUP                                              */
/* ------------------------------------------------------------------ */

patch(
  "perf markup",
  `<div id="fps"></div>`,
  `<div id="fps"></div>
<div id="vrPerf"></div>`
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
