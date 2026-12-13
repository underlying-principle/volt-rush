#!/usr/bin/env node
/**
 * VOLT RUSH — World Tour 2.0 patcher.
 *
 * Applies the World Tour 2.0 upgrade to a World Tour Edition index.html:
 * sculpted vehicle bodywork, a tabbed garage, six new circuits, and a
 * blended dynamic time-of-day system.
 *
 * This is the same transformation as the browser-based "updater" page it
 * replaces, reimplemented as a deterministic script so it can be run,
 * tested, and diffed instead of clicked through by hand.
 *
 *   node tools/apply-world-tour-2.js <input.html> <output.html>
 *
 * Every anchor is verified before use. If any anchor is missing or
 * ambiguous the script aborts without writing output.
 */

'use strict';

const fs = require('fs');
const path = require('path');

const inputPath = process.argv[2];
const outputPath = process.argv[3];

if (!inputPath || !outputPath) {
  console.error('usage: node tools/apply-world-tour-2.js <input.html> <output.html>');
  process.exit(2);
}

let working = fs.readFileSync(inputPath, 'utf8').replace(/\r\n/g, '\n');
const originalSize = Buffer.byteLength(working, 'utf8');

const applied = [];

function replaceOnce(search, replacement, label) {
  const first = working.indexOf(search);
  if (first < 0) throw new Error('Missing source section: ' + label);

  const second = working.indexOf(search, first + search.length);
  if (second >= 0) {
    throw new Error('Ambiguous source section (appears twice): ' + label);
  }

  working =
    working.slice(0, first) + replacement + working.slice(first + search.length);
  applied.push(label);
}

function insertBefore(search, content, label) {
  replaceOnce(search, content + '\n' + search, label);
}

function insertAfter(search, content, label) {
  replaceOnce(search, search + '\n' + content, label);
}

function replaceRange(start, end, content, label) {
  const i = working.indexOf(start);
  const j = working.indexOf(end, i + start.length);

  if (i < 0 || j < 0) throw new Error('Missing source range: ' + label);

  working = working.slice(0, i) + content + '\n' + working.slice(j);
  applied.push(label);
}

function editSection(start, end, editor, label) {
  const i = working.indexOf(start);
  const j = working.indexOf(end, i + start.length);

  if (i < 0 || j < 0) throw new Error('Missing section: ' + label);

  const before = working.slice(i, j);
  const after = editor(before);

  if (after === before) throw new Error('No changes applied: ' + label);

  working = working.slice(0, i) + after + working.slice(j);
  applied.push(label);
}

/* ==========================================================
   INTERFACE
   ========================================================== */

const menuCSS = String.raw`
/* VOLT RUSH WORLD TOUR 2.0 */

:root{
 --vr-accent:#44f5ff;
 --vr-soft:#9aabc2;
 --vr-panel:rgba(10,18,34,.87);
 --vr-border:rgba(195,224,255,.14)
}

#menu{
 padding:0!important;
 overflow:hidden!important;
 align-items:center!important;
 justify-content:flex-start!important;
 background:linear-gradient(
  90deg,
  rgba(3,7,17,.97),
  rgba(5,11,25,.85) 25%,
  rgba(7,13,26,.32) 47%,
  transparent 75%
 )!important
}

#menu .menuBox{
 position:relative!important;
 width:min(390px,41vw)!important;
 min-width:0!important;
 max-width:none!important;
 margin:0 0 0 5vw!important;
 padding:0!important;
 overflow:visible!important;
 max-height:none!important;
 height:auto!important;
 transform-origin:left center;
 display:flex;
 flex-direction:column;
 gap:13px;
 pointer-events:auto
}

#menu .brand,
#menu .edition,
#showcase,
#export{
 display:none!important
}

#menu .logo{
 font-size:clamp(43px,4.7vw,78px)!important;
 line-height:.95!important;
 white-space:nowrap;
 margin:0 0 4px!important;
 letter-spacing:-.085em
}

#menu .logo span{
 display:inline!important;
 margin-left:9px;
 color:var(--vr-accent);
 text-shadow:0 0 24px #18dce635
}

.vrSub{
 font-size:10px;
 color:#b0bfd2;
 font-weight:800;
 letter-spacing:5px;
 margin-bottom:9px
}

.vrShell{
 display:flex;
 flex-direction:column;
 gap:12px
}

#menu .card{
 margin:0!important;
 border-radius:15px!important;
 padding:15px!important;
 background:linear-gradient(
  120deg,
  rgba(19,30,50,.95),
  rgba(10,18,33,.82)
 )!important;
 border:1px solid var(--vr-border)!important;
 box-shadow:0 12px 35px #0002;
 backdrop-filter:blur(14px)
}

#menu .vrVehicle{
 display:flex;
 align-items:center;
 justify-content:space-between;
 gap:12px
}

#menu .navBtn{
 width:39px;
 height:40px;
 display:grid;
 place-items:center;
 padding:0;
 font-size:23px;
 border-radius:9px;
 background:#ffffff08
}

#menu #carName{
 font-size:23px;
 margin:0;
 line-height:1.2;
 letter-spacing:-.8px
}

#menu #carClass{
 padding:6px 10px;
 color:var(--vr-accent);
 background:#34eaff13;
 border-color:#48eeff27
}

.vrTabs{
 display:grid;
 grid-template-columns:repeat(3,1fr);
 background:#081121a8;
 border:1px solid #ffffff13;
 border-radius:11px;
 padding:4px;
 gap:4px
}

.vrTabs button{
 padding:12px 4px;
 font-size:10px;
 letter-spacing:1.3px;
 font-weight:900;
 color:#92a4be;
 background:transparent;
 border-radius:8px
}

.vrTabs button.active{
 color:var(--vr-accent);
 background:#22deff15;
 box-shadow:inset 0 0 0 1px #46efff22
}

.vrPane{
 display:none!important
}

.vrPane.active{
 display:block!important
}

#menu .field{
 min-width:0
}

#menu .field label{
 font-size:10px!important;
 font-weight:800;
 letter-spacing:1.6px;
 color:#a5b7d0;
 margin:0 0 7px
}

#menu select{
 width:100%;
 min-width:0;
 height:42px;
 background:#080f1f;
 border:1px solid #ffffff1c;
 border-radius:8px;
 padding:0 12px;
 font-size:13px;
 color:#eef6ff
}

#menu select:hover{
 border-color:#3cf2ff65
}

#menu .fields{
 display:grid;
 grid-template-columns:1fr;
 gap:12px
}

#menu #trackInfo{
 color:#a2b4cd;
 line-height:1.5;
 font-size:11px;
 min-height:32px;
 margin-top:12px
}

#menu .stats{
 margin:5px 0 20px
}

#menu .stat strong{
 font-size:15px
}

#menu .stat small{
 font-size:8px
}

#menu #paint{
 display:flex;
 justify-content:space-between;
 gap:7px;
 margin:15px 3px 5px
}

#menu .paint{
 width:24px;
 height:24px;
 flex-shrink:0;
 transition:transform .18s
}

#menu .paint:hover{
 transform:scale(1.14)
}

#menu #start{
 padding:17px;
 border-radius:11px;
 font-size:15px;
 margin:0;
 background:linear-gradient(110deg,#20e7fb,#9cffff);
 box-shadow:0 8px 32px #09e8ff20;
 transition:transform .2s,box-shadow .2s
}

#menu #start:hover{
 transform:translateY(-2px);
 box-shadow:0 12px 36px #09e8ff36
}

#menu #record{
 margin:0;
 font-size:10px;
 letter-spacing:1.2px;
 color:#bbff70;
 min-height:14px
}

#garageHeader{
 right:4vw!important;
 top:4vh!important;
 display:flex!important;
 gap:9px!important
}

#garageHeader .credit{
 border-radius:10px;
 background:#091120bd;
 padding:12px 16px;
 font-size:13px
}

.vrIcon{
 display:grid;
 place-items:center;
 min-width:43px;
 height:43px;
 border:1px solid #ffffff26;
 border-radius:10px;
 background:#091120bd;
 color:#e4f3ff;
 font-size:21px
}

.vrSettingsGrid{
 display:grid;
 grid-template-columns:1fr 1fr;
 gap:12px
}

.vrSettingsGrid .wide{
 grid-column:1/-1
}

.vrActions{
 display:grid;
 grid-template-columns:1fr 1fr 1fr;
 gap:8px;
 margin-top:13px
}

.vrActions button{
 padding:11px 4px;
 font-size:10px;
 font-weight:800;
 color:#d9eaff;
 background:#ffffff09;
 border:1px solid #ffffff14;
 border-radius:8px
}

#menu #help{
 display:block;
 font-size:10px;
 line-height:1.6;
 margin:10px 0 0;
 color:#9bb0cc
}

#menu #help[hidden]{
 display:none!important
}

#fps{
 display:none!important
}

body.vrShowFPS #fps{
 display:block!important
}

#vrLevel{
 display:flex;
 justify-content:space-between;
 align-items:center;
 margin:0 0 13px;
 color:#93a9c8;
 font-size:10px;
 font-weight:800;
 letter-spacing:1.6px
}

#vrLevel .vrBars{
 display:flex;
 gap:4px
}

#vrLevel .vrBars i{
 width:13px;
 height:4px;
 background:#ffffff16;
 border-radius:3px
}

#vrLevel .vrBars i.on{
 background:var(--vr-accent)
}

@media(max-width:950px){
 #menu .menuBox{
  width:min(345px,45vw)!important;
  margin-left:3.5vw!important
 }

 #menu .logo{
  font-size:48px!important
 }

 #menu .card{
  padding:12px!important
 }

 #menu #carName{
  font-size:20px
 }
}

@media(max-aspect-ratio:9/10){
 #menu{
  align-items:flex-end!important;
  justify-content:center!important;
  background:linear-gradient(
   0deg,
   #050916fc,
   #070e1ae8 39%,
   #03091633 68%,
   transparent
  )!important
 }

 #menu .menuBox{
  width:min(92vw,420px)!important;
  margin:0 0 max(16px,3vh)!important;
  transform-origin:center bottom;
  gap:9px
 }

 #menu .logo{
  display:none!important
 }

 #menu .vrSub{
  display:none
 }

 #garageHeader{
  top:15px!important;
  right:4vw!important
 }

 #menu .card{
  padding:12px!important
 }

 #menu .vrShell{
  gap:9px
 }

 #menu #trackInfo{
  min-height:0;
  margin-top:9px
 }

 #menu #start{
  padding:14px
 }
}

@media(max-height:550px) and (orientation:landscape){
 #menu .menuBox{
  gap:7px;
  margin-left:3vw!important;
  width:320px!important
 }

 #menu .logo{
  font-size:37px!important
 }

 #menu .vrSub{
  display:none
 }

 #menu .vrShell{
  gap:7px
 }

 #menu .card{
  padding:10px!important
 }

 #menu select{
  height:35px
 }

 #menu .fields{
  grid-template-columns:1fr 1fr;
  gap:8px
 }

 #menu #start{
  padding:13px
 }

 #menu #trackInfo{
  min-height:0;
  margin-top:7px
 }

 .vrTabs button{
  padding:9px 3px
 }
}
`;

/* ==========================================================
   MENU LOGIC
   ========================================================== */

const menuJS = String.raw`
function vrInstallMenu(){

 const container=document.querySelector("#menu .menuBox");

 const cards=container.querySelectorAll(".card");

 const vehicle=cards[0];
 const race=cards[1];

 const row=vehicle.querySelector(".row");
 const stats=vehicle.querySelector(".stats");
 const paint=$("paint");
 const paintLabel=paint.previousElementSibling;
 const help=$("help");

 const difficultyField=$("difficulty").closest(".field");
 const graphicsField=$("quality").closest(".field");

 const title=container.querySelector(".logo");

 const subtitle=document.createElement("div");
 subtitle.className="vrSub";
 subtitle.textContent="WORLD TOUR / 02";

 const shell=document.createElement("div");
 shell.className="vrShell";

 const tabs=document.createElement("div");
 tabs.className="vrTabs";

 tabs.innerHTML=
  '<button data-vrtab="race" class="active">RACE</button>'+
  '<button data-vrtab="garage">GARAGE</button>'+
  '<button data-vrtab="settings">SETTINGS</button>';

 const garage=document.createElement("div");
 garage.className="card vrPane";
 garage.id="vrGarage";

 garage.append(stats,paintLabel,paint);

 row.classList.add("vrVehicle");

 const oldLabel=row.querySelector(".label");
 if(oldLabel)oldLabel.remove();

 vehicle.replaceChildren(row);

 race.classList.add("vrPane","active");
 race.id="vrRace";

 const level=document.createElement("div");
 level.id="vrLevel";
 race.prepend(level);

 const settings=document.createElement("div");
 settings.id="vrSettings";
 settings.className="card vrPane";

 const settingsGrid=document.createElement("div");
 settingsGrid.className="vrSettingsGrid";

 const timeField=document.createElement("div");
 timeField.className="field wide";

 timeField.innerHTML=
 '<label for="vrTime">TIME OF DAY</label>'+
 '<select id="vrTime">'+
 '<option value="auto">Auto · Dynamic cycle</option>'+
 '<option value="day">Day</option>'+
 '<option value="sunset">Sunset / Evening</option>'+
 '<option value="night">Night</option>'+
 '</select>';

 settingsGrid.append(
  difficultyField,
  graphicsField,
  timeField
 );

 const actions=document.createElement("div");
 actions.className="vrActions";

 const audio=$("menuAudio");
 audio.setAttribute("aria-label","Toggle audio");

 const fullscreenButton=document.createElement("button");
 fullscreenButton.textContent="FULLSCREEN";

 fullscreenButton.onclick=()=>fullscreen();

 const controls=document.createElement("button");
 controls.textContent="CONTROLS";

 const fpsButton=document.createElement("button");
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

 actions.append(soundButton,fullscreenButton,controls,fpsButton);

 actions.style.gridTemplateColumns="1fr 1fr";

 help.hidden=true;

 controls.onclick=()=>{
  help.hidden=!help.hidden;
  vrFitMenu();
 };

 settings.append(settingsGrid,actions,help);

 shell.append(vehicle,tabs,race,garage,settings);

 const start=$("start");
 const record=$("record");

 container.replaceChildren(
  title,subtitle,shell,start,record
 );

 const header=$("garageHeader");

 audio.style.display="none";

 const gear=document.createElement("button");
 gear.className="vrIcon";
 gear.textContent="⚙";
 gear.setAttribute("aria-label","Settings");

 header.appendChild(gear);

 const panes={
  race,
  garage,
  settings
 };

 let activeTab="race";

 function openTab(name){
  activeTab=name;

  for(const key of Object.keys(panes)){
   panes[key].classList.toggle("active",key===name);
  }

  tabs.querySelectorAll("button").forEach(button=>{
   button.classList.toggle(
    "active",button.dataset.vrtab===name
   );
  });

  requestAnimationFrame(vrFitMenu);
 }

 tabs.querySelectorAll("button").forEach(button=>{
  button.onclick=()=>openTab(button.dataset.vrtab);
 });

 gear.onclick=()=>openTab(
  activeTab==="settings"?"race":"settings"
 );

 const times=["auto","day","sunset","night"];

 $("vrTime").value=vrTimeMode;

 $("vrTime").onchange=()=>{
  const value=$("vrTime").value;

  vrTimeMode=times.includes(value)?value:"auto";
  save.timeMode=vrTimeMode;
  persist();

  vrDayClock=0;

  WTmakeSky();
  WTnightLights();
  vrUpdateLighting(0);

  requestAnimationFrame(vrFitMenu);
 };

 for(let i=0;i<tracks.length;i++){

  let option=$("trackSelect").options[i];

  if(!option){
   option=document.createElement("option");
   option.value=String(i);
   $("trackSelect").appendChild(option);
  }

  option.textContent=
   String(i+1).padStart(2,"0")+" · "+tracks[i].name;
 }

 $("trackSelect").value=String(trackIndex);

 $("prev").setAttribute("aria-label","Previous vehicle");
 $("next").setAttribute("aria-label","Next vehicle");

 window.addEventListener("resize",vrFitMenu);

 vrRefreshLevel();

 requestAnimationFrame(vrFitMenu);
}

function vrFitMenu(){

 const menu=document.querySelector("#menu .menuBox");

 if(!menu||!menu.offsetHeight)return;

 menu.style.transform="none";

 const portrait=innerWidth/innerHeight<.90;

 const available=portrait?
  Math.max(180,innerHeight*.65):
  innerHeight*.91;

 const scale=Math.min(
  1,
  available/menu.offsetHeight,
  innerWidth*.94/menu.offsetWidth
 );

 menu.style.transform="scale("+scale+")";
}

function vrRefreshLevel(){

 const element=$("vrLevel");

 if(!element)return;

 const grade=Math.min(6,Math.ceil((trackIndex+1)/2));

 let bars="";

 for(let i=0;i<6;i++){
  bars+='<i class="'+(i<grade?"on":"")+'"></i>';
 }

 element.innerHTML=
  '<span>ROUND '+
  String(trackIndex+1).padStart(2,"0")+
  ' / '+String(tracks.length).padStart(2,"0")+
  '</span><span class="vrBars">'+bars+'</span>';

 requestAnimationFrame(vrFitMenu);
}
`;

/* ==========================================================
   ADDITIONAL TRACK CONFIGURATION
   ========================================================== */

const trackJS = String.raw`
const vrExtraTracks=[

 {
  name:"Sakura Heights",
  length:5160,
  base:3,
  fog:0xe6b9cb,
  sky:["#3562a0","#91b8e6","#ffc2d1","#fff1dc"],
  sun:0xffdfb6,
  light:0xffe9dc,
  ambient:0xd9ddff,
  asphalt:0x4b4959,
  rail:0xff83b8,
  rain:false,
  description:"Blossom avenue · Mountain shrine",
  route:[-.39,-.21,.15,.106,.041],
  hills:[10,7,3],
  grip:.986,
  pace:1.025,
  sectors:[
   "BLOSSOM AVENUE",
   "SHRINE ASCENT",
   "PETAL VALLEY",
   "SAKURA SUMMIT"
  ]
 },

 {
  name:"Solar Mirage",
  length:5520,
  base:2,
  fog:0xe0b57b,
  sky:["#15518d","#4ba7d9","#ffd281","#ffebae"],
  sun:0xffdf82,
  light:0xffdda0,
  ambient:0xffebce,
  asphalt:0x5b504b,
  rail:0xffb032,
  rain:false,
  description:"Solar fields · Golden dunes",
  route:[.43,-.24,.16,-.112,.059],
  hills:[15,6,4],
  grip:.97,
  pace:1.05,
  sectors:[
   "SOLAR FARM",
   "MIRAGE STRAIGHT",
   "GOLDEN RIDGE",
   "SUN GATE"
  ]
 },

 {
  name:"Arctic Pulse",
  length:5880,
  base:3,
  fog:0xa6d9ef,
  sky:["#12396c","#548fcc","#a2e4ff","#e2f7ff"],
  sun:0xe8ffff,
  light:0xe4f5ff,
  ambient:0xb5dfff,
  asphalt:0x414f67,
  rail:0x54eaff,
  rain:false,
  description:"Frozen ridge · Crystal switchbacks",
  route:[-.42,.25,-.17,.128,-.064],
  hills:[19,8,5],
  grip:.925,
  pace:1.075,
  sectors:[
   "POLAR STATION",
   "CRYSTAL RIDGE",
   "FROSTBITE PASS",
   "GLACIER RUN"
  ]
 },

 {
  name:"Emerald Monsoon",
  length:6240,
  base:1,
  fog:0x729c91,
  sky:["#133e53","#427f89","#96c2ad","#d8e8c3"],
  sun:0xd0f7e2,
  light:0xd1ead9,
  ambient:0xadd9df,
  asphalt:0x293e40,
  rail:0x48ffad,
  rain:true,
  description:"Rainforest · Tropical storm",
  route:[.45,-.26,-.18,.142,.076],
  hills:[14,10,6],
  grip:.98,
  pace:1.10,
  sectors:[
   "EMERALD HARBOR",
   "JUNGLE DESCENT",
   "MONSOON CROSSING",
   "CANOPY RUN"
  ]
 },

 {
  name:"Obsidian Rift",
  length:6720,
  base:2,
  fog:0x874a49,
  sky:["#160e25","#542537","#d24932","#ff9857"],
  sun:0xff7940,
  light:0xffad79,
  ambient:0xbb92a8,
  asphalt:0x2a2630,
  rail:0xff4b16,
  rain:false,
  description:"Volcanic canyon · Molten ravine",
  route:[-.44,-.29,.195,.151,-.085],
  hills:[22,10,6],
  grip:.91,
  pace:1.125,
  sectors:[
   "ASH VALLEY",
   "MAGMA RIDGE",
   "THE CALDERA",
   "OBSIDIAN GATE"
  ]
 },

 {
  name:"Eclipse Protocol",
  length:7320,
  base:4,
  fog:0x453677,
  sky:["#07071e","#22205b","#7844bd","#e271d0"],
  sun:0xd9c4ff,
  light:0xbcd7ff,
  ambient:0x9aa3f9,
  asphalt:0x24263e,
  rail:0xa764ff,
  rain:false,
  description:"Neon megacity · Final challenge",
  route:[-.47,.31,-.21,.168,.098],
  hills:[18,12,7],
  grip:.89,
  pace:1.155,
  sectors:[
   "ECLIPSE CENTRAL",
   "QUANTUM RING",
   "HYPERION PASS",
   "FINAL PROTOCOL"
  ]
 }

];

tracks.push(...vrExtraTracks);

function vrBase(){
 return track.base===undefined?trackIndex:track.base;
}

let vrTimeMode=
 ["auto","day","sunset","night"].includes(save.timeMode)?
 save.timeMode:"auto";

let vrDayClock=0;

let vrSkyTextures=[];
let vrSkyWeights=null;
let vrNightAmount=0;
`;

/* ==========================================================
   SCULPTED VEHICLE BODY
   ========================================================== */

const vehicleJS = String.raw`
 // VOLT RUSH 2.0 — continuous parametric bodywork.

 paint.roughness=.19;
 paint.metalness=.66;
 paint.clearcoat=1;
 paint.clearcoatRoughness=.08;
 paint.envMapIntensity=1.55;

 const carVariant=index;

 const bodyWidths=[1.02,1.055,1.075];
 const cabinHeights=[1.305,1.219,1.128];

 const bodyWidth=width*bodyWidths[index];
 const cabinHeight=cabinHeights[index];

 const detailSteps=detailed?84:38;
 const arcSteps=detailed?28:14;

 const gaussian=(x,w)=>Math.exp(-(x*x)/(w*w));

 function vrSurface(rows,cols,fn,mat,reverse=false){

  const positions=[];
  const uv=[];
  const indices=[];

  for(let i=0;i<=rows;i++){

   for(let j=0;j<=cols;j++){

    const p=fn(i/rows,j/cols);

    positions.push(p[0],p[1],p[2]);
    uv.push(j/cols,i/rows);

    if(i<rows&&j<cols){

     const a=i*(cols+1)+j;
     const b=a+1;
     const c=a+cols+1;
     const d=c+1;

     if(reverse){
      indices.push(a,c,b,b,c,d);
     }else{
      indices.push(a,b,c,b,d,c);
     }
    }
   }
  }

  const geometry=new T.BufferGeometry();

  geometry.setAttribute(
   "position",
   new T.Float32BufferAttribute(positions,3)
  );

  geometry.setAttribute(
   "uv",
   new T.Float32BufferAttribute(uv,2)
  );

  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  mat.side=T.DoubleSide;

  return addMesh(body,geometry,mat);
 }

 function vrShape(z){

  const a=Math.abs(z);

  const front=gaussian(z+1.38,.48);
  const rear=gaussian(z-1.38,.54);

  const tip=Math.pow(
   clamp((a-1.64)/.57,0,1),1.65
  );

  const w=bodyWidth*(
   .949+
   front*.089+
   rear*(.104+index*.009)-
   .151*tip
  );

  const shoulder=
   .714+
   front*.145+
   rear*.153+
   .041*gaussian(z,.92)-
   .102*tip;

  const center=
   .728+
   .062*gaussian(z,.98)+
   .033*rear-
   .15*tip-
   .022*index;

  const arch=Math.abs(a-1.39);

  const bottom=arch<.438?
   .36+Math.sqrt(
    Math.max(0,.438*.438-arch*arch)
   ):
   .179;

  return{
   w,shoulder,center,bottom
  };
 }

 // Main curved upper body.

 vrSurface(
  detailSteps,arcSteps,
  (u,v)=>{

   const z=-2.205+4.41*u;
   const p=vrShape(z);
   const t=v*2-1;
   const a=Math.abs(t);

   const ridge=
    Math.exp(-Math.pow((a-.755)/.161,2));

   const y=
    p.center+
    (p.shoulder-p.center)*Math.pow(a,1.65)+
    .036*ridge-
    .036*Math.pow(a,8);

   return[
    t*p.w,
    y,
    z*length
   ];
  },
  paint,true
 );

 // Sculpted sides and wheel openings.

 for(const side of [-1,1]){

  vrSurface(
   detailSteps,12,
   (u,v)=>{

    const z=-2.205+4.41*u;
    const p=vrShape(z);

    const high=p.shoulder-.036;
    const low=Math.min(p.bottom,high-.004);

    const cut=
     .056*Math.sin(v*PI)*
     gaussian(z,.76);

    const x=side*(
     p.w+
     .022*Math.sin(v*PI)-
     .059*v-
     cut
    );

    return[
     x,
     high+(low-high)*v,
     z*length
    ];
   },
   paint,
   side<0
  );

  // Smooth wheel arch lips.

  for(const axle of [-1,1]){

   const path=[];

   for(let k=0;k<=32;k++){

    const a=PI*k/32;
    const z=axle*1.39+.433*Math.cos(a);
    const p=vrShape(z);

    path.push(
     new T.Vector3(
      side*(p.w-.023),
      .36+.433*Math.sin(a),
      z*length
     )
    );
   }

   const curve=new T.CatmullRomCurve3(path);

   addMesh(
    body,
    new T.TubeGeometry(
     curve,detailed?34:16,.017,6,false
    ),
    paint
   );
  }

  // Carbon lower sill.

  box(
   body,carbon,
   side*1.006*width,.166,0,
   .112,.081,1.89*length
  );

  // Swept side inlet.

  panel(body,[
   [side*1.024*width,.295,.71*length],
   [side*1.035*width,.624,.77*length],
   [side*1.022*width,.607,.25*length],
   [side*1.016*width,.397,.15*length]
  ],black);

  panel(body,[
   [side*1.042*width,.333,.694*length],
   [side*1.047*width,.602,.737*length],
   [side*1.034*width,.55,.58*length]
  ],carbon);

  // Door seam and handle.

  if(detailed){

   const doorPoints=[
    new T.Vector3(side*.99*width,.69,-.78*length),
    new T.Vector3(side*.967*width,.39,-.71*length),
    new T.Vector3(side*.978*width,.265,-.51*length),
    new T.Vector3(side*.999*width,.27,.47*length),
    new T.Vector3(side*1.012*width,.6,.64*length)
   ];

   addMesh(
    body,
    new T.TubeGeometry(
     new T.CatmullRomCurve3(doorPoints),
     25,.006,4,false
    ),
    carbon
   );

   box(
    body,material.darkRim,
    side*.994*width,.662,.348*length,
    .022,.024,.167
   );
  }
 }

 // Front and rear curved fascia.

 for(const end of [-1,1]){

  vrSurface(
   16,32,
   (u,v)=>{

    const t=v*2-1;
    const z=end*2.205;
    const shape=vrShape(z);

    const high=
     shape.center+
     (shape.shoulder-shape.center)*
     Math.pow(Math.abs(t),1.65)-
     .036*Math.pow(Math.abs(t),8);

    return[
     t*shape.w*(1-.042*u),
     high*(1-u)+.18*u,
     z*length+
     end*.052*Math.sin(u*PI)*
     (1-t*t)
    ];
   },
   paint,
   end>0
  );
 }

 // Glass canopy and aerodynamic roof.

 function vrCabin(u,v){

  const z=-1.12+2.55*u;

  const t=v*2-1;
  const a=Math.abs(t);

  const radius=
   .744*width*
   (1-.096*Math.pow(2*u-1,2));

  const frontRise=clamp(u/.34,0,1);
  const rearFall=clamp((1-u)/.39,0,1);

  const rise=frontRise*frontRise*(3-2*frontRise);
  const fall=rearFall*rearFall*(3-2*rearFall);

  const envelope=Math.min(rise,fall);

  const base=.745;

  const top=
   base+(cabinHeight-base)*envelope;

  const y=
   top-
   (.066+.094*envelope)*
   Math.pow(a,2.8);

  return[
   t*radius*(1-.075*envelope),
   y,
   z*length
  ];
 }

 vrSurface(
  detailed?45:23,
  detailed?28:14,
  vrCabin,
  glass,true
 );

 // Painted roof with rounded edges.

 vrSurface(
  18,18,
  (u,v)=>{

   const p=vrCabin(
    .337+u*.271,
    .055+v*.89
   );

   return[
    p[0],
    p[1]+.017,
    p[2]
   ];
  },
  index===2?carbon:paint,
  true
 );

 // Side glass, pillars and window surround.

 for(const side of [-1,1]){

  const edge=side<0?0:1;

  vrSurface(
   34,8,
   (u,v)=>{

    const p=vrCabin(u,edge);

    return[
     p[0]+side*v*.125*width,
     p[1]*(1-v)+.71*v,
     p[2]
    ];
   },
   glass,
   side>0
  );

  const outline=[];

  for(let k=0;k<=34;k++){

   const p=vrCabin(k/34,edge);

   outline.push(
    new T.Vector3(
     p[0],
     p[1]+.012,
     p[2]
    )
   );
  }

  addMesh(
   body,
   new T.TubeGeometry(
    new T.CatmullRomCurve3(outline),
    34,.025,7,false
   ),
   paint
  );

  for(const u of [.33,.608]){

   const p=vrCabin(u,edge);

   const curve=new T.LineCurve3(
    new T.Vector3(
     p[0],p[1],p[2]
    ),
    new T.Vector3(
     p[0]+side*.13,
     .725,p[2]+.02
    )
   );

   addMesh(
    body,
    new T.TubeGeometry(curve,3,.028,6,false),
    carbon
   );
  }

  // Aerodynamic mirrors.

  const stem=box(
   body,carbon,
   side*.906*width,.821,-.647*length,
   .244,.035,.064
  );

  stem.rotation.z=side*.16;

  const mirror=addMesh(
   body,
   new T.SphereGeometry(
    1,detailed?20:10,detailed?12:7
   ),
   paint,
   side*1.073*width,.864,-.645*length
  );

  mirror.scale.set(.131,.065,.139);

  const reflection=addMesh(
   body,
   new T.SphereGeometry(1,12,8),
   material.rim,
   side*1.078*width,
   .863,
   -.553*length
  );

  reflection.scale.set(.101,.045,.022);

  // Hood vents with angled carbon inserts.

  for(let k=0;k<(index===0?2:4);k++){

   const vent=box(
    body,carbon,
    side*(.37+k*.036)*width,
    .751+k*.009,
    (-1.52+k*.092)*length,
    .205,.017,.042
   );

   vent.rotation.y=side*.21;
   vent.rotation.x=-.08;
  }

  // Dark headlamp housings.

  const housing=addMesh(
   body,
   new T.SphereGeometry(1,20,10),
   black,
   side*.604*width,
   .518,
   zFront-.047
  );

  housing.scale.set(.276,.085,.056);
  housing.rotation.z=side*.14;

  // LED blade signatures.

  const ledPoints=[
   new T.Vector3(
    side*.341*width,.491,zFront-.091
   ),
   new T.Vector3(
    side*.56*width,.531,zFront-.102
   ),
   new T.Vector3(
    side*.798*width,.558,zFront-.08
   ),
   new T.Vector3(
    side*.843*width,.502,zFront-.069
   )
  ];

  addMesh(
   body,
   new T.TubeGeometry(
    new T.CatmullRomCurve3(ledPoints),
    18,.018,7,false
   ),
   material.head
  );

  if(index>0){

   const lowerLED=ledPoints.slice(0,3).map(
    p=>p.clone().add(new T.Vector3(0,-.046,0))
   );

   addMesh(
    body,
    new T.TubeGeometry(
     new T.CatmullRomCurve3(lowerLED),
     12,.009,6,false
    ),
    material.head
   );
  }

  // Front intake cavities.

  panel(body,[
   [side*.252,.215,zFront-.088],
   [side*.813,.219,zFront-.057],
   [side*.813,.416,zFront-.059],
   [side*.346,.402,zFront-.087]
  ],black);

  for(let j=0;j<3;j++){

   const slat=box(
    body,carbon,
    side*.561,
    .247+j*.057,
    zFront-.094,
    .445,.013,.025
   );

   slat.rotation.y=side*.046;
  }

  // Rear lamp housings and distinctive LED profile.

  box(
   body,black,
   side*.564*width,
   .526,
   zRear+.052,
   .612,.115,.049
  );

  const rearPoints=[
   new T.Vector3(side*.24,.535,zRear+.089),
   new T.Vector3(side*.57,.547,zRear+.089),
   new T.Vector3(side*.817,.535,zRear+.075),
   new T.Vector3(side*.846,.472,zRear+.068)
  ];

  addMesh(
   body,
   new T.TubeGeometry(
    new T.CatmullRomCurve3(rearPoints),
    18,.022,7,false
   ),
   material.red
  );

  if(index===2){

   for(let j=0;j<4;j++){

    const lamp=box(
     body,material.red,
     side*(.344+j*.109),
     .487,
     zRear+.092,
     .061,.015,.022
    );

    lamp.rotation.z=side*.18;
   }
  }

  // Titanium exhausts.

  const pipe=cylinder(
   body,material.rim,
   side*.71,.273,zRear+.049,
   .096,.096,.158,24
  );

  pipe.rotation.x=PI/2;

  const opening=cylinder(
   body,black,
   side*.71,.273,zRear+.136,
   .076,.076,.012,24
  );

  opening.rotation.x=PI/2;
 }

 // Front splitter and grille.

 box(
  body,carbon,
  0,.151,zFront-.018,
  1.928*width,.066,.255
 );

 panel(body,[
  [-.311,.194,zFront-.105],
  [.311,.194,zFront-.105],
  [.237,.423,zFront-.105],
  [-.237,.423,zFront-.105]
 ],black);

 if(detailed){

  for(let j=-5;j<=5;j++){

   box(
    body,material.darkRim,
    j*.042,.293,zFront-.112,
    .009,.173,.012
   );
  }
 }

 // Center nose emblem.

 panel(body,[
  [-.044,.513,zFront-.088],
  [.044,.513,zFront-.088],
  [0,.459,zFront-.096]
 ],material.rim);

 // Tail light bridge.

 box(
  body,material.red,
  0,.535,zRear+.086,
  .493,.019,.016
 );

 // Diffuser.

 box(
  body,carbon,
  0,.166,zRear-.016,
  1.88*width,.119,.3
 );

 for(let j=-4;j<=4;j++){

  const fin=box(
   body,carbon,
   j*.145,.193,zRear+.047,
   .021,.143,.285
  );

  fin.rotation.x=.17;
 }
`;

/* ==========================================================
   NEW CIRCUIT LANDMARKS
   ========================================================== */

const sceneryJS = String.raw`
function vrBuildLandmarks(){

 if(trackIndex<6)return;

 const random=seeded(64123+trackIndex*17);

 const groups=new Map();

 function batch(kind,color,lit=false){

  const key=kind+"_"+color+"_"+lit;

  if(!groups.has(key)){

   let geometry;

   if(kind==="sphere"){
    geometry=new T.SphereGeometry(1,10,7);
   }else if(kind==="cone"){
    geometry=new T.ConeGeometry(1,1,7);
   }else if(kind==="crystal"){
    geometry=new T.OctahedronGeometry(1,0);
   }else if(kind==="ring"){
    geometry=new T.TorusGeometry(1,.028,6,32);
   }else if(kind==="cylinder"){
    geometry=new T.CylinderGeometry(1,1,1,8);
   }else{
    geometry=new T.BoxGeometry(1,1,1);
   }

   const mat=lit?
    new T.MeshBasicMaterial({
     color,toneMapped:false
    }):
    new T.MeshStandardMaterial({
     color,
     roughness:.72,
     metalness:.12
    });

   groups.set(key,{
    geometry,mat,items:[]
   });
  }

  return groups.get(key).items;
 }

 function prop(kind,color,s,lateral,y,w,h,d,
               rx=0,ry=0,rz=0,lit=false){

  const pos=point(s,lateral,y);

  const dummy=new T.Object3D();

  dummy.position.copy(pos);

  dummy.rotation.order="YXZ";
  dummy.rotation.set(rx,-heading(s)+ry,rz);

  dummy.scale.set(w,h,d);
  dummy.updateMatrix();

  batch(kind,color,lit).push(dummy.matrix.clone());
 }

 function gate(s,color,height=8){

  for(const side of [-1,1]){

   prop(
    "box",0x263344,s,side*10.5,height*.5,
    .51,height,.61
   );

   prop(
    "box",color,s,side*10.21,height*.5,
    .093,height,.27,
    0,0,0,true
   );
  }

  prop(
   "box",0x253247,s,0,height,
   21.5,.48,.7
  );

  prop(
   "box",color,s,0,height-.28,
   21.2,.095,.26,
   0,0,0,true
  );
 }

 // 07 — Japanese-inspired blossom avenues.

 if(trackIndex===6){

  for(let s=30;s<track.length;s+=21){

   for(const side of [-1,1]){

    const x=side*(11.8+random()*8.3);

    const height=3.2+random()*2.3;

    prop(
     "cylinder",0x5c3842,s,x,height/2,
     .19,height,.19
    );

    for(let k=0;k<4;k++){

     const colors=[
      0xffb4d3,
      0xe982b1,
      0xffd9eb,
      0xff9dc3
     ];

     prop(
      "sphere",colors[k],
      s+random()*2.6-1.3,
      x+random()*2.7-1.35,
      height+random()*1.3,
      1.8+random(),
      1.28+random()*.73,
      1.81+random()
     );
    }
   }
  }

  for(let s=180;s<track.length;s+=690){

   for(const side of [-1,1]){

    prop(
     "cylinder",0xb72d27,
     s,side*10.4,4.1,
     .32,8.2,.32
    );
   }

   prop("box",0xb42b25,s,0,7.1,22,.36,.54);
   prop("box",0x372532,s,0,8.15,25,.43,.75);
   prop("box",0xd94532,s,0,7.87,24,.24,.61);
  }
 }

 // 08 — solar reflector fields and desert towers.

 if(trackIndex===7){

  for(let s=45;s<track.length;s+=26){

   for(const side of [-1,1]){

    for(let row=0;row<2;row++){

     const x=side*(13+row*7);

     prop(
      "cylinder",0x8a9295,s,x,1.1,
      .13,2.2,.13
     );

     prop(
      "box",0x183a5a,s,x,2.37,
      5.7,.12,4.5,
      .34,.18*side,0
     );

     prop(
      "box",0x4c91bc,s,x,2.46,
      5.48,.035,4.28,
      .34,.18*side,0
     );
    }
   }
  }

  for(let s=310;s<track.length;s+=950){

   prop(
    "cylinder",0xc0aa8e,
    s,-32,19,1.65,38,1.65
   );

   prop(
    "sphere",0xffdc7a,
    s,-32,38,3.4,3.4,3.4,
    0,0,0,true
   );
  }
 }

 // 09 — ice spires and illuminated glacier arches.

 if(trackIndex===8){

  for(let s=20;s<track.length;s+=14){

   for(const side of [-1,1]){

    const h=3+random()*10;

    prop(
     "crystal",
     random()>.5?0x8fdbff:0xd0f3ff,
     s,side*(11+random()*13),
     h*.37,
     1.4+random()*2,
     h,
     1.4+random()*2,
     random()*.2,
     random(),
     side*.17
    );
   }
  }

  for(let s=130;s<track.length;s+=490){
   gate(s,0x8cecff,9.2);
  }
 }

 // 10 — rainforest.

 if(trackIndex===9){

  for(let s=20;s<track.length;s+=17){

   for(const side of [-1,1]){

    const x=side*(12.2+random()*13);
    const h=5+random()*8;

    prop(
     "cylinder",0x483829,
     s,x,h*.5,.31,h,.31
    );

    const greens=[
     0x164c35,
     0x307d48,
     0x227447
    ];

    for(let j=0;j<3;j++){

     prop(
      "sphere",greens[j],
      s+random()*3,
      x+random()*3-1.5,
      h+j*.7,
      2.8+random(),
      2.1+random(),
      2.8+random()
     );
    }
   }
  }

  for(let s=200;s<track.length;s+=850){
   gate(s,0x65ffc4,8.6);
  }
 }

 // 11 — volcanic landscape.

 if(trackIndex===10){

  for(let s=16;s<track.length;s+=13){

   for(const side of [-1,1]){

    const h=2+random()*7;

    prop(
     "crystal",0x312832,
     s,side*(12+random()*15),
     h*.35,
     2+random()*2,
     h,
     2+random()*2,
     random()*.3,
     random(),
     random()*.3
    );

    prop(
     "box",random()>.5?0xff4e12:0xff9729,
     s,side*(10.7+random()*1.1),
     .12,
     .13+random()*.25,
     .08,
     4+random()*8,
     0,random()*.095,0,true
    );
   }
  }

  for(let s=330;s<track.length;s+=940){

   const side=random()>.5?1:-1;

   prop(
    "cone",0x342933,
    s,side*78,25,
    34,60,34
   );

   prop(
    "sphere",0xff6c24,
    s,side*78,54,
    4.5,1.4,4.5,
    0,0,0,true
   );
  }
 }

 // 12 — futuristic circuit.

 if(trackIndex===11){

  const neon=[
   0x28eaff,
   0xac61ff,
   0xff47bc
  ];

  for(let s=40,i=0;s<track.length;s+=42,i++){

   if(i%7<4){

    prop(
     "ring",neon[i%3],
     s,0,5.8,
     11.1,11.1,11.1,
     0,0,0,true
    );
   }

   if(i%7===4){
    gate(s,neon[i%3],10);
   }

   for(const side of [-1,1]){

    const h=18+random()*35;

    prop(
     "box",0x17223f,
     s,side*(15+random()*5),h/2,
     2.3,h,3.4
    );

    prop(
     "box",neon[(i+1)%3],
     s,side*14.2,h*.57,
     .12,h*.77,.2,
     0,0,0,true
    );
   }
  }
 }

 for(const group of groups.values()){

  const mesh=new T.InstancedMesh(
   group.geometry,
   group.mat,
   group.items.length
  );

  group.items.forEach((matrix,i)=>{
   mesh.setMatrixAt(i,matrix);
  });

  mesh.instanceMatrix.needsUpdate=true;
  mesh.receiveShadow=true;
  mesh.castShadow=false;

  mesh.computeBoundingSphere();

  world.add(mesh);
 }
}
`;

/* ==========================================================
   DYNAMIC TIME AND SKY
   ========================================================== */

const lightingJS = String.raw`
const vrPalettes=[

 {
  sky:["#145793","#459edb","#a7dcf5","#e1f6ff"],
  fog:0xb6d8ed,
  ambient:0xd8ebff,
  sun:0xfff0d8,
  hemi:2.0,
  power:3.45,
  rim:1.02,
  exposure:1.04,
  density:.00218
 },

 {
  sky:["#251e58","#74488e","#ff846d","#ffdc9e"],
  fog:0xe4a39a,
  ambient:0xd8c4ff,
  sun:0xffb371,
  hemi:1.76,
  power:2.85,
  rim:1.22,
  exposure:1.11,
  density:.00267
 },

 {
  sky:["#020517","#081133","#172c56","#45547b"],
  fog:0x273756,
  ambient:0x899fe6,
  sun:0xb8d3ff,
  hemi:1.13,
  power:1.16,
  rim:1.72,
  exposure:1.23,
  density:.00335
 }

];

function vrWeights(){

 if(vrTimeMode==="day")return [1,0,0];

 if(vrTimeMode==="sunset")return [0,1,0];

 if(vrTimeMode==="night")return [0,0,1];

 const offsets=[
  .29,0,.18,.04,.59,.27,
  .08,.16,.05,.22,.42,.60
 ];

 const phase=mod(
  vrDayClock/150+(offsets[trackIndex]||0),1
 );

 function ease(t){
  t=clamp(t,0,1);
  return t*t*(3-2*t);
 }

 if(phase<.23){
  return [1,0,0];
 }

 if(phase<.38){
  const t=ease((phase-.23)/.15);
  return [1-t,t,0];
 }

 if(phase<.46){
  return [0,1,0];
 }

 if(phase<.59){
  const t=ease((phase-.46)/.13);
  return [0,1-t,t];
 }

 if(phase<.81){
  return [0,0,1];
 }

 if(phase<.90){
  const t=ease((phase-.81)/.09);
  return [0,t,1-t];
 }

 const t=ease((phase-.90)/.10);

 return [t,1-t,0];
}

const vrColorCache=vrPalettes.map(p=>({
 fog:new T.Color(p.fog),
 ambient:new T.Color(p.ambient),
 sun:new T.Color(p.sun)
}));

const vrColorTemp=new T.Color();

function vrUpdateLighting(dt){

 if(vrTimeMode==="auto"&&
    (state==="race"||state==="garage")){
  vrDayClock+=dt;
 }

 const weights=vrWeights();

 const d=weights[0];
 const e=weights[1];
 const n=weights[2];

 vrNightAmount=n;

 if(vrSkyWeights){
  vrSkyWeights.set(d,e,n);
 }

 function value(name){
  return vrPalettes[0][name]*d+
   vrPalettes[1][name]*e+
   vrPalettes[2][name]*n;
 }

 function color(name,target){

  target.copy(vrColorCache[0][name]).multiplyScalar(d);

  vrColorTemp.copy(
   vrColorCache[1][name]
  ).multiplyScalar(e);

  target.add(vrColorTemp);

  vrColorTemp.copy(
   vrColorCache[2][name]
  ).multiplyScalar(n);

  target.add(vrColorTemp);
 }

 if(scene.fog){

  color("fog",scene.fog.color);

  vrColorTemp.setHex(track.fog);

  scene.fog.color.lerp(
   vrColorTemp,
   trackIndex>=6?.22:.10
  );

  scene.fog.density=value("density")*
   (track.rain?1.18:1);
 }

 color("ambient",hemi.color);
 color("sun",sun.color);

 hemi.intensity=value("hemi");
 sun.intensity=value("power");
 rimLight.intensity=value("rim");

 renderer.toneMappingExposure=value("exposure");

 if(WTwater&&WTwater.material.uniforms){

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
 }

 for(const item of WTlights){

  const factor=clamp(n+e*.32,0,1);

  item.light.intensity=
   (item.type==="head"?390:95)*factor;
 }
}
`;

/* ==========================================================
   PATCH APPLICATION
   ========================================================== */

function applyUpgrade() {
  if (
    !working.includes('function makeCar(') ||
    !working.includes('function WTbuild()') ||
    !working.includes('voltRushWorldTourSave1')
  ) {
    throw new Error('This is not the expected Volt Rush World Tour source.');
  }

  if (working.includes('function vrInstallMenu()')) {
    throw new Error('The source already contains the 2.0 upgrade.');
  }

  // --- interface -------------------------------------------------------

  insertBefore('</style>', menuCSS, 'interface stylesheet');

  replaceOnce(
    '<title>VOLT RUSH — WORLD TOUR EDITION</title>',
    '<title>VOLT RUSH — WORLD TOUR 2.0</title>',
    'document title'
  );

  // --- circuits --------------------------------------------------------

  insertBefore('const paints=[', trackJS, 'additional circuit configuration');

  // --- vehicle bodywork ------------------------------------------------

  replaceRange(
    '// Body loft samples around the wheel arches.',
    '// Real number plate',
    vehicleJS,
    'vehicle body geometry'
  );

  replaceOnce(
    'const segments=detailed?36:18;',
    'const segments=detailed?56:22;',
    'wheel tessellation'
  );

  replaceOnce(
    'const spokeCount=detailed?10:5;',
    'const spokeCount=detailed?12:6;',
    'wheel spoke redesign'
  );

  replaceOnce('let orbit=.77;', 'let orbit=2.48;', 'garage starting camera');

  replaceOnce(
    'if(!dragging)orbit+=dt*.105;',
    'if(!dragging)orbit+=dt*.052;',
    'garage rotation speed'
  );

  replaceOnce(
    'const distance=portrait?8.8:7.6;',
    'const distance=portrait?9.3:7.12;',
    'garage camera distance'
  );

  replaceOnce(
    '2.52+sin(clock*.45)*.18,',
    '2.08+sin(clock*.31)*.084,',
    'garage camera elevation'
  );

  // --- road geometry ---------------------------------------------------

  replaceOnce(
    'const p=profiles[trackIndex];',
    'const p=track.route||profiles[trackIndex];',
    'route profile selection'
  );

  replaceOnce(
    'p[3]*sin(10*a);',
    'p[3]*sin(10*a)+(p[4]||0)*sin(14*a);',
    'additional circuit corner variations'
  );

  insertAfter(
    'const blend=t*t*(3-2*t);',
    `
 if(track.hills){
  const h=track.hills;

  return (
   h[0]*sin(2*a)+
   h[1]*sin(6*a)+
   h[2]*sin(10*a)+
   (trackIndex-5)*.27*sin(14*a)
  )*blend;
 }
  `,
    'new elevation profiles'
  );

  insertAfter(
    'function WTbiome(s){',
    `
 if(trackIndex>=6){
  return vrBase();
 }
  `,
    'new circuit biome mapping'
  );

  insertAfter(
    'function WTsectorName(s){',
    `
 if(track.sectors){

  const sector=Math.floor(
   mod(s,track.length)/track.length*4
  );

  return track.sectors[sector%4];
 }
  `,
    'new circuit district names'
  );

  // Guard the fixed-size district table for circuits beyond index 5.
  replaceOnce(
    'return districts[trackIndex][Math.floor(f*4)%4];',
    'return districts[Math.min(trackIndex,5)][Math.floor(f*4)%4];',
    'district table bounds guard'
  );

  editSection(
    'function WTterrain(){',
    'function WTnightLights(){',
    (text) => text.replace(/\btrackIndex(?=\s*(?:===|!==))/g, 'vrBase()'),
    'environment compatibility'
  );

  insertBefore('function WTbuild(){', sceneryJS, 'custom environment landmarks');

  insertAfter('WTroadDetails();', 'vrBuildLandmarks();', 'landmark construction');

  // --- difficulty and rewards -----------------------------------------

  replaceOnce(
    'const wet=track.rain?.82:1;',
    'const wet=(track.rain?.82:1)*(track.grip||1);',
    'progressive vehicle grip'
  );

  replaceOnce(
    '[ .90,1,1.075 ][difficulty],',
    '[ .90,1,1.075 ][difficulty]*(track.pace||1),',
    'progressive AI pace'
  );

  replaceOnce(
    'reward=Math.round(reward*[.86,1,1.3][difficulty]);',
    `reward=Math.round(
   reward*[.86,1,1.3][difficulty]*
   (1+Math.max(0,trackIndex-5)*.075)
  );`,
    'circuit reward scaling'
  );

  // --- dynamic sky -----------------------------------------------------

  insertBefore('function WTmakeSky(){', lightingJS, 'dynamic time system');

  replaceOnce(
    'if(sky.material.map)sky.material.map.dispose();',
    `
  for(const texture of vrSkyTextures){
   texture.dispose();
  }

  vrSkyTextures=[];
  `,
    'sky texture cleanup'
  );

  replaceOnce(
    'const tex=canvasTexture(4096,2048,(g,w,h)=>{',
    `
 const vrCreateSkyTexture=(phase)=>
  canvasTexture(2048,1024,(g,w,h)=>{
  `,
    'multi-phase procedural sky'
  );

  replaceOnce(
    'const colors=track.sky;',
    `
  const colors=vrPalettes[phase].sky.map(
   (color,i)=>{

    const mixed=new T.Color(color);

    mixed.lerp(
     new T.Color(track.sky[i]),
     trackIndex>=6?.24:.12
    );

    return "#"+mixed.getHexString();
   }
  );
  `,
    'time-based sky colors'
  );

  editSection(
    'function WTmakeSky(){',
    'function WTnoise(x,z){',
    (text) => {
      text = text.replace(
        'const night=trackIndex===4;',
        'const night=phase===2;'
      );

      text = text.replace(
        'if(night||trackIndex===0){',
        'if(night||phase===1){'
      );

      text = text.replace(
        /const sy=h\*\([\s\S]*?\);/,
        'const sy=h*(phase===2?.363:phase===0?.31:.421);'
      );

      text = text.replace('const sr=night?47:92;', 'const sr=night?24:46;');

      text = text.replace(
        'const amplitude=32+random()*62;',
        'const amplitude=16+random()*31;'
      );

      text = text.replace(
        'const size=(14+random()*63)*scale;',
        'const size=(7+random()*32)*scale;'
      );

      text = text.replace(
        'const length=70+random()*430;',
        'const length=35+random()*215;'
      );

      text = text.replace(
        'colorsByRoute[trackIndex][layer]',
        'colorsByRoute[phase===2?4:phase===1?0:Math.min(vrBase(),3)][layer]'
      );

      return text;
    },
    'sky sun, moon and horizon'
  );

  replaceRange(
    'const skyMat=new T.MeshBasicMaterial({',
    'sky=addMesh(',
    `
 vrSkyTextures=[0,1,2].map(vrCreateSkyTexture);

 const initialWeights=vrWeights();

 vrSkyWeights=new T.Vector3(
  initialWeights[0],
  initialWeights[1],
  initialWeights[2]
 );

 const tex=vrSkyTextures[
  initialWeights.indexOf(Math.max(...initialWeights))
 ];

 const skyMat=new T.ShaderMaterial({

  uniforms:{
   dayMap:{value:vrSkyTextures[0]},
   eveningMap:{value:vrSkyTextures[1]},
   nightMap:{value:vrSkyTextures[2]},
   weights:{value:vrSkyWeights}
  },

  vertexShader: [
   "varying vec2 skyUV;",
   "void main(){",
   "skyUV=uv;",
   "gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);",
   "}"
  ].join("\\n"),

  fragmentShader: [
   "uniform sampler2D dayMap;",
   "uniform sampler2D eveningMap;",
   "uniform sampler2D nightMap;",
   "uniform vec3 weights;",
   "varying vec2 skyUV;",
   "void main(){",
   "vec3 c=texture2D(dayMap,skyUV).rgb*weights.x;",
   "c+=texture2D(eveningMap,skyUV).rgb*weights.y;",
   "c+=texture2D(nightMap,skyUV).rgb*weights.z;",
   "gl_FragColor=vec4(c,1.0);",
   "#include <colorspace_fragment>",
   "}"
  ].join("\\n"),

  side:T.BackSide,
  depthWrite:false,
  fog:false,
  toneMapped:false
 });
  `,
    'smooth sky blending shader'
  );

  editSection(
    'function WTmakeSky(){',
    'function WTnoise(x,z){',
    (text) => text.replace('][trackIndex];', '][vrBase()];'),
    'extended fog compatibility'
  );

  editSection(
    'function WTnightLights(){',
    'function WTupdate(dt){',
    (text) => text.replace('if(trackIndex!==4)return;', 'if(vrTimeMode==="day")return;'),
    'night lighting on every circuit'
  );

  replaceOnce(
    'const active=state!=="garage";',
    'const active=state!=="garage"&&' + '(vrNightAmount>.015||vrWeights()[1]>.1);',
    'dynamic world lights'
  );

  replaceOnce(
    'trackIndex===4?V(-23,38,17):V(-29,46,-21)',
    `V(
   -29+vrNightAmount*6,
   46-vrWeights()[1]*31-vrNightAmount*8,
   -21+vrNightAmount*38
  )`,
    'sun and moon position'
  );

  insertBefore('WTupdate(dt);', 'vrUpdateLighting(dt);', 'live daylight updates');

  // --- menu ------------------------------------------------------------

  insertBefore('function updateMenu(){', menuJS, 'new garage menu logic');

  insertAfter('function updateMenu(){', 'vrRefreshLevel();', 'level indicator');

  replaceOnce(
    'buildTrack();\ncreateHero();\nupdateMenu();',
    `buildTrack();
createHero();
vrInstallMenu();
updateMenu();
vrUpdateLighting(0);
requestAnimationFrame(vrFitMenu);`,
    'initial menu setup'
  );

  insertAfter(
    'function returnGarage(){',
    'requestAnimationFrame(vrFitMenu);',
    'garage responsive sizing'
  );

  // --- validation ------------------------------------------------------

  const checks = [
    'function vrInstallMenu()',
    'function vrBuildLandmarks()',
    'function vrUpdateLighting(dt)',
    'function vrShape(z)',
    'Eclipse Protocol',
    'Sakura Heights',
    'function startRace()',
    'function animateCar(',
    'function updateEnemies(',
    'function updateGhost(',
    'function physics(',
    'function makeCar(',
    'function WTmakeSky(',
    'function WTbuild()',
    'voltRushWorldTourSave1',
    'data:text/javascript;base64,',
  ];

  for (const check of checks) {
    if (!working.includes(check)) {
      throw new Error('Output validation failed: ' + check);
    }
  }
}

/* ==========================================================
   MAIN
   ========================================================== */

try {
  applyUpgrade();
} catch (error) {
  console.error('\nPATCH FAILED\n' + error.message + '\n');
  process.exit(1);
}

fs.mkdirSync(path.dirname(path.resolve(outputPath)), { recursive: true });
fs.writeFileSync(outputPath, working, 'utf8');

const outputSize = Buffer.byteLength(working, 'utf8');

console.log('Applied ' + applied.length + ' patches:');
for (const label of applied) console.log('  + ' + label);

console.log(
  '\nInput  ' +
    (originalSize / 1024).toFixed(1) +
    ' KB\nOutput ' +
    (outputSize / 1024).toFixed(1) +
    ' KB\n' +
    outputPath
);
