/* ---------------------- FORKS AND DISTRICTS (circuit 11) ---------------------- */
function vrOrOn(){return trackIndex===VR_OR_INDEX&&!!VR_OR&&!vrOrBaseMode;}
function vrOrD(s){
 if(!vrOrOn())return -1;
 const d=mod(s,track.length)-VR_OR_A;
 return d>=0&&d<VR_OR.E?d:-1;
}
function vrOrOrig(s){const q=mod(s,track.length);return q<VR_OR_A?q:q-VR_OR.E+(VR_OR_B-VR_OR_A);}
function vrOrShift(s){return s>=VR_OR_B?s+VR_OR.E-(VR_OR_B-VR_OR_A):s;}
function vrOrVal(d,key){
 const i=Math.floor(d),t=d-i,a=VR_OR.tab[i],b=VR_OR.tab[i+1]||a;
 return a[key]+(b[key]-a[key])*t;
}
function vrOrRange(name,name2){
 const a=VR_OR.cmds.find(c=>c.n===name),b=name2?VR_OR.cmds.find(c=>c.n===name2):a;
 return{s0:VR_OR_A+a.s0,s1:VR_OR_A+b.s1};
}
const vrOrAt=(name,f)=>{const r=vrOrRange(name);return lerp(r.s0,r.s1,f);};
const VR_OR_DISTRICTS=[
 ["fork","PYRE INTERCHANGE","#ffb35e"],["shard1","OBSIDIAN SHARDS","#d7a8ff"],["trident","MAGMA TRIDENT","#ff7a2f"],
 ["throatIn","THE THROAT","#ff5a2a"],["tube1","GEODE CATHEDRAL","#ff4f7a"],["foundry","VULCAN FOUNDRY","#ffc14d"],
 ["coreTurn","BASALT CHIMNEY","#ffd9a0"],["cinderTurn","CINDER SWITCHBACKS","#ff9857"],["spire","THE PYRE SPIRE","#ff6a3d"],
 ["crown","ASH CROWN","#ffe0c2"],["turnW","PYROCLAST DESCENT","#ff8a3d"]
];
function vrOrDistrict(s){
 const d=vrOrD(s);if(d<0)return null;
 let cur=VR_OR_DISTRICTS[0];
 for(const e of VR_OR_DISTRICTS){const c=VR_OR.cmds.find(q=>q.n===e[0]);if(d>=c.s0)cur=e;}
 return cur;
}
function vrOrForkAt(s){
 if(!vrOrOn())return null;
 const q=mod(s,track.length);
 for(const f of VR_OR.forks)if(q>f.s0&&q<f.s1)return f;
 return null;
}
function vrOrBell(s,f){
 const q=mod(s,track.length),u=clamp(min(q-f.s0,f.s1-q)/VR_OR_RAMP,0,1);
 return u*u*u*(u*(u*6-15)+10);
}
function vrOrLaneOf(f,x){for(let i=0;i<f.lanes.length-1;i++)if(x<f.lanes[i].x1)return i;return f.lanes.length-1;}
/* run fn with the point() lane pinned to whatever deck holds lateral x at s */
function vrOrOnLane(s,x,fn){
 const f=vrOrForkAt(s),prev=vrOrLane;vrOrLane=f?vrOrLaneOf(f,x):null;
 try{return fn();}finally{vrOrLane=prev;}
}

/* ---------------- AIRBORNE-ARCADE SYSTEMS (whole circuit 11) ---------------- */
const vrOrState={};
function vrOrResetState(){
 Object.assign(vrOrState,{taps:[],full:false,shock:0,flat:0,flatA:0,press:false,clean:0,lane:null,laneShown:null,cool:0,
  eside:new Map(),near:new Map(),leap:null,leapLap:-1,lapRef:0,rolled:false,bombT:5});
}
vrOrResetState();

function vrOrPlanGear(){
 for(const [n,f,x] of [["fork",.5,0],["trident",.22,-9],["trident",.45,9],["trident",.68,0],["tube2",.5,0],["foundry",.18,-4],["foundry",.6,4],
  ["chimney",.2,0],["legB2",.5,0],["legD",.06,0],["crown",.3,-6],["cross0",.6,0],["cross1",.85,0],["merge1",.5,0]]){
  const s=vrOrAt(n,f);
  if(!vrZoneAt(s))vrGear.push({type:"pad",s,x,w:6,cd:0,active:true,alive:true,timer:0});
 }
}

function vrOrBurst(s,x,color,n=24,pw=10){vrOrOnLane(s,x,()=>vrBurstAt(mod(s,track.length),x,color,n,pw));}
function vrOrNitro(v){player.nitro=min(100,player.nitro+v);}

function vrOrBefore(){
 const st=vrOrState;st.lane=null;
 const f=vrOrForkAt(player.s);
 if(f&&vrOrBell(player.s,f)>.015)st.lane=vrOrLaneOf(f,player.x);
 st.cool=player.cooldown;
}
function vrOrHit(power,slow,label){
 if(vrOrState.shock>0)return;
 crash(power);vrScalePlayerSpeed(slow);announce(label,.9,"#ff7a4a");
}

function vrOrAfter(dt,wasAir,prevS){
 if(state!=="race"||!vrOrOn())return;
 const st=vrOrState,L=track.length,items=st.items;
 if(elapsed<st.lapRef){
  vrOrResetState();st.items=items;
  if(items){
   for(const t of items.columns){t.fall=0;t.armed=false;t.hit=-1;t.piv.rotation.z=0;}
   for(const c of items.drums)c.wait=0;for(const b of items.bottles)b.wait=0;
   for(const b of items.bombs){b.t=-1;b.g.visible=false;}
   for(const h of items.haulers){h.s=h.home;h.wreck=0;}
  }
 }
 st.lapRef=elapsed;
 /* Throat Leap: nitro off the left lip of the vent flies across to the far side */
 if(st.leap){
  const g=st.leap;g.u+=dt/2.7;
  player.s=g.from;player.prevS=g.from;player.x=g.x;player.air=false;player.airH=0;player.vy=0;player.wreck=0;
  if(g.u>=1){
   player.s=g.to;player.prevS=g.to;player.x=0;player.prevX=0;player.yaw=0;
   const v=max(55,g.v);player.u=v;player.w=0;player.v=v;
   st.leap=null;shake=max(shake,.9);vrOrNitro(30);
   vrAwardStunt("THROAT LEAP SHORTCUT",700,"#ff8a3d");
  }
  return;
 }
 const leap=VR_OR.leap,lapS=mod(player.s,L);
 if(!player.air&&player.v>28&&player.boost&&player.x<-3.5&&lapS>=leap.from-6&&lapS<leap.from+10&&st.leapLap!==(player.lap||0)){
  st.leapLap=player.lap||0;
  st.leap={u:0,from:player.s,to:player.s+(leap.to-lapS),x:player.x,v:player.v};
  announce("THROAT LEAP!",1.4,"#ff8a3d");beep(300,.4,.2,"sawtooth");
 }
 /* forked highways: once committed, a car stays on its own deck */
 const f=vrOrForkAt(player.s);
 if(f&&vrOrBell(player.s,f)>.015){
  const i=st.lane===null?vrOrLaneOf(f,player.x):st.lane,ln=f.lanes[i];
  player.x=clamp(player.x,ln.x0+1.15,ln.x1-1.15);
  if(st.laneShown!==f){st.laneShown=f;announce("ROUTE · "+ln.label,1.3,"#ffd36a");beep(520,.2,.16,"sawtooth");}
 }else st.laneShown=null;
 for(const e of enemies){
  const ef=vrOrForkAt(e.s);
  if(ef&&vrOrBell(e.s,ef)>.015){
   let i=st.eside.get(e);if(i===undefined){i=vrOrLaneOf(ef,e.x);st.eside.set(e,i);}
   const ln=ef.lanes[i];e.x=clamp(e.x,ln.x0+1.3,ln.x1-1.3);
  }else st.eside.delete(e);
 }
 /* twisted basalt wedges = barrel roll */
 const s=mod(player.s,L),p=mod(prevS,L);
 if(!player.air&&player.v>14)for(const b of VR_OR.barrels){
  if(p<b.s1&&s>=b.s1&&s-b.s1<20&&player.x*b.side>.6&&cos(player.yaw)>.35){
   player.air=true;player.airH=2.2;player.vy=clamp(player.v*.2+5,10,15);
   player.airTime=0;player.airSpin=0;player.airRoll=0;player.airPitch=0;player.barrel=b.side;st.flat=0;st.rolled=true;
   announce("BARREL ROLL!",.8,"#ffb35e");beep(240,.2);
  }
 }
 /* drift off a flat ramp = flat spin */
 const drifting=player.drift||keys.ShiftLeft||keys.ShiftRight;
 if(!wasAir&&player.air&&!player.fall&&!player.barrel&&drifting){
  st.flat=(keys.KeyA||keys.ArrowLeft)?-1:1;st.flatA=0;announce("FLAT SPIN!",.8,"#ffd45e");
 }
 if(!player.air||player.fall)st.flat=0;
 else if(st.flat){st.flatA=min(TAU,st.flatA+TAU/.95*dt);player.airSpin=st.flat*st.flatA;}
 if(wasAir&&!player.air&&st.rolled){st.rolled=false;vrOrNitro(17);}
 /* air takedown */
 if(player.air&&player.airH<3.2)for(const e of enemies){
  if(e.eliminated||(e.wreck||0)>0)continue;
  if(abs(vrWrapDelta(e.s,player.s,L))<4&&abs(e.x-player.x)<2.4){
   const side=Math.sign(e.x-player.x)||1;
   e.wreck=2;e.vx=side*15;e.spinVel=side*7;e.v*=.5;e.hopY=.02;e.hopVy=6;takedowns++;earnings+=75;vrOrNitro(25);
   announce("AIR TAKEDOWN  +75 CR",1,"#ff7a5c");vrOrBurst(e.s,e.x,0xff9a3d,28,12);
  }
 }
 /* shockwave nitro: three quick taps with a nearly full bar */
 const press=!!(keys[vrKeyMap.nitro]||keys.Space);
 if(press&&!st.press&&st.shock<=0){
  st.taps=st.taps.filter(t=>elapsed-t<.9&&t<=elapsed);
  if(!st.taps.length)st.full=player.nitro>=80;
  st.taps.push(elapsed);
  if(st.taps.length>=3&&st.full){st.shock=3.4;st.taps=[];shake=max(shake,.8);announce("SHOCKWAVE NITRO!",1.2,"#ff9d4d");beep(130,.4);}
 }
 st.press=press;
 if(st.shock>0){
  st.shock-=dt;player.boost=true;player.wreck=0;player.nitro=max(.3,player.nitro-27*dt);
  if(player.v<spec.speed+30)vrAddPlayerSpeed(15*dt);
  if(Math.random()<.5)vrOrBurst(player.s,player.x,0xff7a2a,5,9);
  for(const e of enemies){
   if(e.eliminated||(e.wreck||0)>0)continue;
   if(abs(vrWrapDelta(e.s,player.s,L))<13&&abs(e.x-player.x)<7.5){
    const side=Math.sign(e.x-player.x)||1;
    e.wreck=1.9;e.vx=side*17;e.spinVel=side*6;e.v*=.55;e.hopY=.02;e.hopVy=5;takedowns++;earnings+=40;
    announce("SHOCKWAVE TAKEDOWN  +40 CR",.9,"#ff9d4d");vrOrBurst(e.s,e.x,0xff9d4d,22,11);
   }
  }
 }
 /* perfect run: 20 clean seconds */
 if((player.cooldown>st.cool+.2)||player.wreck>0)st.clean=0;
 else if(player.v>12)st.clean+=dt;
 if(st.clean>=20){st.clean=0;vrOrNitro(25);earnings+=50;announce("PERFECT RUN  +25 NOS",1.2,"#8dffa0");beep(900,.18,.12,"triangle");}
 if(!items)return;
 const near=(os,r)=>abs(vrWrapDelta(os,player.s,L))<r;
 /* ore haulers: civilian traffic with near misses and knockdowns */
 for(const h of items.haulers){
  h.near=max(0,h.near-dt);
  if(h.wreck>0){h.wreck-=dt;if(h.wreck<=0)h.s=mod(h.s+900,L);continue;}
  h.s=mod(h.s+h.v*dt,L);
  if(vrZoneAt(h.s)||vrOrForkAt(h.s))continue;
  const d=vrWrapDelta(h.s,player.s,L),dx=abs(h.x-player.x);
  if(player.airH<2.4&&abs(d)<4.6&&dx<2.3){
   h.wreck=6;
   if(st.shock>0){earnings+=40;takedowns++;vrOrNitro(15);announce("HAULER SMASHED  +40 CR",.9,"#ffc14d");}
   else vrOrHit(.6,.68,"HAULER HIT!");
   vrOrBurst(h.s,h.x,0xff9d3a,40,13);shake=max(shake,.5);
  }else if(!h.near&&abs(d)<4&&dx>=2.3&&dx<4.4&&player.v>28){
   h.near=3;vrOrNitro(8);earnings+=10;vrRunStats.nearMisses++;announce("NEAR MISS  +NOS",.6,"#ffd45e");beep(700,.08,.07,"triangle");
  }
 }
 for(const b of items.bottles){
  if(b.wait>0){b.wait-=dt;continue;}
  if(player.airH<3&&near(b.s,2.6)&&abs(b.x-player.x)<1.8){
   b.wait=14;b.g.visible=false;vrOrNitro(b.gold?50:25);earnings+=b.gold?25:10;
   announce(b.gold?"GOLD NITRO  +50":"NITRO BOTTLE  +25",.8,b.gold?"#ffd75a":"#66e8ff");beep(b.gold?1180:880,.12,.09);
  }
 }
 for(const c of items.drums){
  if(c.wait>0){c.wait-=dt;continue;}
  if(!player.air&&near(c.s,2.2)&&abs(c.x-player.x)<2){
   c.wait=18;c.g.visible=false;vrScalePlayerSpeed(.965);vrOrNitro(12);earnings+=20;shake=max(shake,.4);
   vrOrBurst(c.s,c.x,0xff6a1a,46,15);vrOrBurst(c.s,c.x,0x553a30,18,8);
   announce("FUEL DRUMS  +20 CR",.7,"#ffbf5a");beep(100,.22,.2,"square");
  }
 }
 /* basalt columns that topple across half the road */
 for(const t of items.columns){
  const d=vrWrapDelta(t.s,player.s,L);
  if(!t.armed&&d>0&&d<105){t.armed=true;announce("ROCKFALL!  KEEP "+(t.side>0?"LEFT":"RIGHT"),1.4,"#ffab3d");beep(90,.5,.2,"square");}
  if(t.armed)t.fall=min(1,t.fall+dt/1.15);
  if(t.fall>.85&&t.hit!==(player.lap||0)&&!player.air&&abs(d)<2.2&&player.x*t.side>.9){
   t.hit=player.lap||0;vrOrHit(.65,.7,"COLUMN STRIKE!");vrOrBurst(t.s,player.x,0x8a6a5a,30,11);
  }
 }
 /* lava geysers: erupt on a 5 s cycle, 1.6 s live */
 for(const g of items.geysers){
  g.cool=max(0,g.cool-dt);
  const live=((elapsed+g.phase)%5)<1.6;
  if(live&&!g.cool&&player.airH<4&&near(g.s,2.8)&&abs(g.x-player.x)<2.6){
   g.cool=3;vrOrHit(.45,.75,"LAVA GEYSER!");vrOrBurst(g.s,g.x,0xff7a1a,36,16);
  }
 }
 /* volcanic bombs: the eruption lobs rock at the road ahead, marked first */
 st.bombT-=dt;
 if(st.bombT<=0){
  const b=items.bombs.find(q=>q.t<0);
  const t=mod(player.s+max(90,player.v*2.3),L),fx=items.fx;
  if(b&&!vrZoneAt(t)&&!vrOrForkAt(t)&&!vrTunnelAt(t)&&!(fx&&fx.cave&&t>fx.cave.s0-60&&t<fx.cave.s1+60)){
   const w=roadHalfWidth(t);b.s=t;b.x=clamp(player.x+(Math.random()-.5)*7,-w+2,w-2);b.t=0;
   announce("VOLCANIC BOMB INCOMING",1,"#ff7a4a");
   st.bombT=7+Math.random()*6;
  }else st.bombT=1;
 }
 for(const b of items.bombs){
  if(b.t<0)continue;
  const before=b.t;b.t+=dt;
  if(before<2.1&&b.t>=2.1){
   vrOrBurst(b.s,b.x,0xff8a2a,60,19);
   const d=abs(vrWrapDelta(b.s,player.s,L));
   if(d<60)shake=max(shake,.7*(1-d/60));
   if(player.airH<2.5&&d<3.6&&abs(b.x-player.x)<2.7)vrOrHit(.7,.65,"DIRECT HIT!");
  }
  if(b.t>3.4){b.t=-1;b.g.visible=false;}
 }
}

/* lift car and camera along the leap arc after the normal pose is built */
function vrOrLeapPose(){
 const g=vrOrState.leap;if(!g||!hero)return;
 const u=clamp(g.u,0,1),A=point(g.from,g.x,0),B=point(g.to,0,0);
 const off=A.clone().lerp(B,u);
 off.y=lerp(A.y,B.y,u*u)+16*sin(PI*u);
 off.sub(A);
 hero.position.add(off);camera.position.add(off);
 camera.position.y+=5*sin(PI*u);camera.up.set(0,1,0);camera.lookAt(hero.position);
 hero.rotateX(-.25*sin(TAU*u));hero.rotateZ(TAU*vrSmoothstep(u));
}

/* ------------------------------ SPLICING ------------------------------- */
function vrOrSplice(){
 const R=vrOrSolveRoute(),E=R.E,baseFine=fineSamples,A=VR_OR_A,B=VR_OR_B;
 const pA=baseFine[A],pB=baseFine[B],hA=pA.angle,span=B-A;
 const ex=pB.x-pA.x-sin(hA)*span,ez=pB.z-pA.z+cos(hA)*span;
 const tab=[];
 for(let i=0;i<=E;i++){
  const p=R.pts[i],u=i/E,lx=p.x;
  const prev=R.pts[max(0,i-1)],next=R.pts[min(E,i+1)];
  let k=0;for(let j=-10;j<=10;j++)k+=R.pts[clamp(i+j,0,E)].k;k/=21;
  const edge=vrSmoothstep(clamp(min(i,E-i)/90,0,1));
  tab.push({
   x:pA.x+sin(hA)*p.f+cos(hA)*lx+ex*u,
   z:pA.z-cos(hA)*p.f+sin(hA)*lx+ez*u,
   y:lerp(pA.y,pB.y,u)+p.y,
   h:hA+p.th,k,
   g:(next.y-prev.y)/max(1,min(E,i+1)-max(0,i-1)),
   b:clamp(k*14,-.15,.15)*edge,
   w:lerp(baseFine[A].width,10.6,edge)
  });
 }
 VR_OR={A,E,cmds:R.cmds,tab,forks:[],barrels:[],bed:null,bedY:-45};
 const mk=(name,lead,len,lanes)=>{const s0=vrOrRange(name).s0+lead;VR_OR.forks.push({s0,s1:s0+len,lanes});};
 mk("trident",25,510,[
  {x0:-13.8,x1:-4.6,off:-13,h:13,label:"OBSIDIAN RIDGE"},
  {x0:-4.6,x1:4.6,off:0,h:0,label:"BASALT CAUSEWAY"},
  {x0:4.6,x1:13.8,off:13,h:-6,label:"LAVA TRENCH"}]);
 mk("foundry",15,350,[
  {x0:-11.4,x1:0,off:-9,h:0,label:"SMELTER LINE"},
  {x0:0,x1:11.4,off:9,h:7,label:"CRUCIBLE GANTRY"}]);
 mk("crown",30,480,[
  {x0:-11.6,x1:0,off:-9,h:11,label:"ASH DECK"},
  {x0:0,x1:11.6,off:9,h:-7,label:"EMBER DECK"}]);
 for(const f of VR_OR.forks){
  const wide=f.lanes[f.lanes.length-1].x1;
  for(let s=Math.floor(f.s0)-50;s<f.s1+50;s++){const t=tab[Math.round(s-A)];if(t)t.w=lerp(t.w,wide,vrSmoothstep(clamp((min(s-f.s0,f.s1-s)+50)/70,0,1)));}
 }

 const oldL=track.length,L=oldL-span+E,fine=[];
 for(let s=0;s<L;s++){
  if(s<A||s>=A+E){const o=baseFine[s<A?s:s-E+span];fine.push({...o,s});}
  else{const t=tab[s-A];fine.push({x:t.x,y:t.y,z:t.z,bx:t.x,by:t.y,bz:t.z,angle:t.h,bank:t.b,width:t.w,s});}
 }
 const keep=z=>z.s1<A-20||z.s0>B+20;
 const shift=z=>{if(z.s0<B)return z;const o={...z,s0:vrOrShift(z.s0),s1:vrOrShift(z.s1)};if(z.land!==undefined)o.land=vrOrShift(z.land);return o;};
 const baseZones=vrZones.filter(keep).map(shift);
 vrSplits=vrSplits.filter(keep).map(shift);
 vrBridges=vrBridges.filter(keep).map(shift);
 vrTunnels=vrTunnels.filter(keep).map(shift);
 track.length=L;fineSamples=fine;fineCount=L;

 const mine=[];
 const ramp=(s0,height,top=140,limit=s0+200)=>{
  const s1=s0+44,room=limit-s1-12,t=room/top,vy=min(24,13*t-height/t);
  if(vy<8)return;
  const tf=(vy+Math.sqrt(vy*vy+52*height))/26;
  mine.push({kind:"ramp",s0,s1,len:44,height,vyMax:vy,land:s1+top*tf+10});
 };
 {const r=vrOrRange("legD");ramp(r.s0+50,4.2,90,r.s1);}
 {const r=vrOrRange("chimney");ramp(r.s0+140,4.4,110,r.s1);}
 {const r=vrOrRange("cross");
  mine.push({kind:"corkscrew",s0:r.s0+60,s1:r.s0+220,len:160,dir:-1,helixA:-1,lift:12,maxBank:24,narrow:1,narrowSpan:24});
  ramp(r.s0+360,5.2,150,r.s1);}
 {const r=vrOrRange("cross1");mine.push({kind:"loop",s0:r.s0+60,s1:r.s0+156,len:96});}
 vrZones=mine;
 vrApplyStuntGeometry(1);
 vrZones=baseZones.concat(mine).sort((a,b)=>a.s0-b.s0);

 sampleCount=Math.round(L/STEP);samples=[];
 for(let i=0;i<sampleCount;i++){const p=fineSamples[(i*STEP)%fineCount];samples.push({x:p.x,y:p.y,z:p.z,by:p.by,angle:p.angle,s:p.s});}
 const xs=samples.map(p=>p.x),zs=samples.map(p=>p.z);
 mapBounds={x:(min(...xs)+max(...xs))/2,z:(min(...zs)+max(...zs))/2,scale:303/max(max(...xs)-min(...xs),max(...zs)-min(...zs))};
 vrTrackGrid=new Map();
 for(const p of samples){const key=Math.floor(p.x/VR_GRID_CELL)+"_"+Math.floor(p.z/VR_GRID_CELL);if(!vrTrackGrid.has(key))vrTrackGrid.set(key,[]);vrTrackGrid.get(key).push(p);}

 const barrel=(s0,side)=>VR_OR.barrels.push({s0,s1:s0+14,side});
 barrel(1180,1);barrel(3350,-1);barrel(4380,1);
 barrel(vrOrAt("blade4",.6),-1);barrel(vrOrAt("geode",.5),1);barrel(vrOrAt("legA5",0),1);
 barrel(vrOrAt("legC0",.2),-1);barrel(vrOrAt("cross0",.25),1);barrel(vrOrAt("cross",.82),-1);
 VR_OR.leap={from:vrOrAt("throat",.04),to:vrOrAt("throat",.9)};
}

/* --------------------------- ENGINE WRAPPERS --------------------------- */
{
 const _buildSamples=buildSamples;
 buildSamples=function(){
  VR_OR=null;vrOr=null;vrOrLane=null;
  if(trackIndex!==VR_OR_INDEX){_buildSamples();return;}
  track.length=VR_OR_BASE;
  _buildSamples();
  const base={fineSamples,samples,fineCount,sampleCount,vrTrackGrid,mapBounds,vrZones,vrSplits,vrBridges,vrTunnels,length:VR_OR_BASE};
  vrOrSplice();
  VR_OR.base=base;
 };
 const viaBase=fn=>function(s){
  const q=vrOrOrig(s),L=track.length;
  vrOrBaseMode=true;track.length=VR_OR_BASE;
  try{return fn(q);}finally{vrOrBaseMode=false;track.length=L;}
 };
 const wrap=(fn,key)=>{const b=viaBase(fn);return function(s){if(vrOrOn()){const d=vrOrD(s);if(d>=0)return vrOrVal(d,key);return b(s);}return fn(s);};};
 heading=wrap(heading,"h");
 elevation=wrap(elevation,"y");
 curvature=wrap(curvature,"k");
 grade=wrap(grade,"g");
 roadBank=wrap(roadBank,"b");
 {const _w=roadHalfWidth,b=viaBase(_w);
  roadHalfWidth=function(s){
   if(!vrOrOn())return _w(s);
   const d=vrOrD(s);return d>=0?vrOrVal(d,"w"):b(s);
  };}
 const _point=point;
 point=function(s,lateral=0,height=0){
  const p=_point(s,lateral,height);
  const f=vrOrForkAt(s);
  if(!f||(vrOrLane===null&&!lateral))return p;
  const ln=f.lanes[vrOrLane===null?vrOrLaneOf(f,lateral):vrOrLane];
  const k=vrOrBell(s,f),a=heading(s);
  p.x+=cos(a)*ln.off*k;p.z+=sin(a)*ln.off*k;p.y+=ln.h*k;
  return p;
 };
 const _placeCar=placeCar;
 placeCar=function(car,s,x,...rest){return vrOrOnLane(s,x,()=>_placeCar(car,s,x,...rest));};
 const _camera=updateCamera;
 updateCamera=function(dt){
  const f=vrOrOn()&&player?vrOrForkAt(player.s):null;
  vrOrLane=f?vrOrLaneOf(f,player.x):null;
  try{_camera(dt);if(vrOrOn())vrOrLeapPose();}finally{vrOrLane=null;}
 };
 const _gear=vrPlanStuntGear;
 vrPlanStuntGear=function(){
  if(!vrOrOn()){_gear();return;}
  const L=track.length;
  vrOrBaseMode=true;track.length=VR_OR_A-60;
  try{_gear();}finally{vrOrBaseMode=false;track.length=L;}
  vrOrPlanGear();
 };
 const _strip=strip;
 strip=function(left,right,height,mat,condition=null,sub=1){
  if(!vrOrOn())return _strip(left,right,height,mat,condition,sub);
  if(height===0)VR_OR.asphalt=mat;
  return _strip(left,right,height,mat,i=>!vrOrForkAt(i*STEP)&&!vrOrForkAt(i*STEP+STEP)&&(!condition||condition(i)),sub);
 };
 /* the original caldera world is built from the original lap, then extended */
 const _rift=riftBuild;
 riftBuild=function(){
  if(!vrOrOn()){_rift();return;}
  const b=VR_OR.base,now={fineSamples,samples,fineCount,sampleCount,vrTrackGrid,mapBounds,vrZones,vrSplits,vrBridges,vrTunnels,length:track.length};
  const use=o=>{({fineSamples,samples,fineCount,sampleCount,vrTrackGrid,mapBounds,vrZones,vrSplits,vrBridges,vrTunnels}=o);track.length=o.length;};
  const start=world.children.length,gearFn=vrBuildTrackGear;
  vrOrBaseMode=true;use(b);vrBuildTrackGear=()=>{};
  try{_rift();}finally{use(now);vrOrBaseMode=false;vrBuildTrackGear=gearFn;}
  vrOrCutWorld(start);
  vrBuildTrackGear();
  vrOrBuildWorld();
  vrOrBuildItems();
 };
 const _name=WTsectorName;
 WTsectorName=function(s){const d=vrOrDistrict(s);return d?d[1]:_name(s);};
 const _record=recordKey;
 recordKey=function(){return _record()+(trackIndex===VR_OR_INDEX?"-pyre":"");};
 const _light=vrUpdateLighting;
 vrUpdateLighting=function(dt){_light(dt);vrOrLighting(dt);};
 const _rain=updateRain;
 updateRain=function(dt){_rain(dt);if(vrOrOn()&&vrOr&&vrOr.inCave&&rain)rain.visible=false;};
 const _update=updateModels;
 updateModels=function(alpha){_update(alpha);vrOrAnimate();};
 const _physics=physics;
 physics=function(dt){
  if(trackIndex!==VR_OR_INDEX||!VR_OR){_physics(dt);return;}
  vrOrBefore();
  const wasAir=player.air,prevS=player.s;
  _physics(dt);
  vrOrAfter(dt,wasAir,prevS);
 };
}
tracks[VR_OR_INDEX].description="Volcanic canyon · Earth core · Ash stratosphere";
