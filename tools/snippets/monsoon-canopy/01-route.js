/* ================ CENOTE & CANOPY PROTOCOL — CIRCUIT 10 EXPANSION ================
   The original Emerald Monsoon lap is untouched up to VR_MC_A. There the road
   peels off the home straight and rejoins it at VR_MC_B:
     SERPENT RUN          rain-soaked viaduct zig-zags through the jungle
     TEMPLE TRIDENT       three stacked highways (ledge / causeway / riverbed)
     THE CENOTE           open-sky spiral down a flooded limestone sinkhole (-82 m)
     UNDERWORLD RIVER     glowing cave zig-zags with a drive-through waterfall
     ROOT CLIMB           strangler-root trench back to daylight
     STORM SWITCHBACKS    four stacked legs and hairpins up the karst (+196 m)
     WORLD TREE           540-degree spiral around a colossal kapok (+244 m)
     CLOUD CANOPY         twin-deck skyway above the cloud sea
     MONSOON FLYOVER      kilometre-long zig-zag descent over everything, merge home
   Everything wraps engine functions and is guarded by trackIndex 9. */
const VR_MC_INDEX=9,VR_MC_A=5760,VR_MC_B=6100,VR_MC_BASE=6240,VR_MC_RAMP=110,VR_MC_PIT=150;
let VR_MC=null,vrMc=null,vrMcLane=null,vrMcBaseMode=false;

function vrMcRouteCmds(){
 const c=[],S=(n,len,y)=>c.push({n,len,a:0,r:0,y}),R=(n,r,deg,y)=>c.push({n,r,len:r*Math.abs(deg)*Math.PI/180,a:deg*Math.PI/180,y});
 const zig=(n,r,d,y0,y1)=>{R(n+"1",r,-d,y0+(y1-y0)*.17);R(n+"2",r,2*d,y0+(y1-y0)*.5);R(n+"3",r,-2*d,y0+(y1-y0)*.83);R(n+"4",r,d,y1);};
 S("fork",60,1);R("peel",100,90,9);
 zig("serp",75,38,9,-4);
 S("temple",480,-6);
 R("cenoteIn",110,90,-16);R("cenote",110,360,-82);
 zig("river",80,34,-84,-86);
 S("cave",260,-86);
 R("rootTurn",110,-90,-72);S("roots",430,2);R("storm",80,-90,8);
 S("legA0",60,14);zig("legA",90,24,14,44);S("legA5",60,48);
 R("hp1",48,180,58);
 S("b1",40,62);zig("legB",90,26,62,104);S("b2",40,108);
 R("hp2",48,-180,118);
 S("legC0",60,124);zig("legC",90,24,124,158);S("legC5",60,164);
 R("hp3",48,180,174);
 S("legD",330,196);
 R("tree",98,-540,244);
 S("sky",700,250);
 R("turnW",120,-90,236);
 S("cross0",150,214);zig("xa",130,30,214,166);S("cross",700,92);zig("xb",130,28,92,54);S("cross1",200,26);
 R("turnN",80,90,14);
 R("merge1",200,14,5);R("merge2",200,-14,0);
 return c;
}
function vrMcTrace(cmds){
 let x=0,f=0,h=0;
 for(const c of cmds){const n=Math.max(1,Math.ceil(c.len));for(let i=0;i<n;i++){const m=h+c.a*(i+.5)/n,d=c.len/n;x+=Math.sin(m)*d;f+=Math.cos(m)*d;}h+=c.a;}
 return{x,f,h};
}
/* Turtle route in local metres (x = away from the circuit, f = forward). */
function vrMcSolveRoute(){
 const cmds=vrMcRouteCmds(),cross=cmds.find(c=>c.n==="cross"),sky=cmds.find(c=>c.n==="sky");
 for(let pass=0;pass<3;pass++){
  const e=vrMcTrace(cmds);
  cross.len=Math.max(60,cross.len+e.x);
  sky.len=Math.max(420,sky.len-(e.f-(VR_MC_B-VR_MC_A)));
 }
 let total=0;for(const c of cmds){c.s0=total;total+=c.len;c.s1=total;}
 const E=Math.round(total),k=E/total;for(const c of cmds){c.s0*=k;c.s1*=k;}
 /* monotone cubic altitude through the command ends */
 const K=[[0,0]];for(const c of cmds)K.push([c.s1,c.y]);
 const n=K.length,d=[],m=[];
 for(let i=0;i<n-1;i++)d.push((K[i+1][1]-K[i][1])/(K[i+1][0]-K[i][0]));
 for(let i=0;i<n;i++){
  if(i===0||i===n-1){m.push(0);continue;}
  const a=d[i-1],b=d[i];
  if(a*b<=0){m.push(0);continue;}
  const h0=K[i][0]-K[i-1][0],h1=K[i+1][0]-K[i][0],w1=2*h1+h0,w2=h1+2*h0;
  m.push((w1+w2)/(w1/a+w2/b));
 }
 const pts=[];let x=0,f=0,seg=0,ci=0,th0=0;
 for(let s=0;s<=E;s++){
  while(ci<cmds.length-1&&s>cmds[ci].s1){th0+=cmds[ci].a;ci++;}
  const c=cmds[ci],u=Math.max(0,Math.min(1,(s-c.s0)/(c.s1-c.s0))),th=th0+c.a*u;
  while(seg<n-2&&s>K[seg+1][0])seg++;
  const h=K[seg+1][0]-K[seg][0],t=Math.max(0,Math.min(1,(s-K[seg][0])/h)),t2=t*t,t3=t2*t;
  const y=(2*t3-3*t2+1)*K[seg][1]+(t3-2*t2+t)*h*m[seg]+(-2*t3+3*t2)*K[seg+1][1]+(t3-t2)*h*m[seg+1];
  pts.push({x,f,th,y,k:c.r?Math.sign(c.a)/c.r:0});
  if(s<E){
   const nx=(s+.5>c.s1&&ci<cmds.length-1),cj=nx?cmds[ci+1]:c,uj=Math.max(0,Math.min(1,(s+.5-cj.s0)/(cj.s1-cj.s0)));
   const tm=(nx?th0+c.a:th0)+cj.a*uj;
   x+=Math.sin(tm);f+=Math.cos(tm);
  }
 }
 const ex=pts[E].x,ef=pts[E].f-(VR_MC_B-VR_MC_A);
 for(let s=0;s<=E;s++){pts[s].x-=ex*s/E;pts[s].f-=ef*s/E;}
 return{cmds,E,pts};
}

function vrMcOn(){return trackIndex===VR_MC_INDEX&&!!VR_MC&&!vrMcBaseMode;}
function vrMcD(s){
 if(!vrMcOn())return -1;
 const d=mod(s,track.length)-VR_MC_A;
 return d>=0&&d<VR_MC.E?d:-1;
}
function vrMcOrig(s){const q=mod(s,track.length);return q<VR_MC_A?q:q-VR_MC.E+(VR_MC_B-VR_MC_A);}
function vrMcShift(s){return s>=VR_MC_B?s+VR_MC.E-(VR_MC_B-VR_MC_A):s;}
function vrMcVal(d,key){
 const i=Math.floor(d),t=d-i,a=VR_MC.tab[i],b=VR_MC.tab[i+1]||a;
 return a[key]+(b[key]-a[key])*t;
}
function vrMcRange(name,name2){
 const a=VR_MC.cmds.find(c=>c.n===name),b=name2?VR_MC.cmds.find(c=>c.n===name2):a;
 return{s0:VR_MC_A+a.s0,s1:VR_MC_A+b.s1};
}
const vrMcAt=(name,f)=>{const r=vrMcRange(name);return lerp(r.s0,r.s1,f);};
const VR_MC_DISTRICTS=[
 ["fork","CANOPY INTERCHANGE","#7dffb0"],["temple","TEMPLE TRIDENT","#ffd36a"],["cenoteIn","THE CENOTE","#5fe8ff"],
 ["river1","UNDERWORLD RIVER","#4dffd8"],["rootTurn","ROOT CLIMB","#b6ff7a"],["storm","STORM SWITCHBACKS","#c9b6ff"],
 ["tree","THE WORLD TREE","#8dffa0"],["sky","CLOUD CANOPY SKYWAY","#d5f6ff"],["turnW","MONSOON FLYOVER","#ffb36a"]
];
function vrMcDistrict(s){
 const d=vrMcD(s);if(d<0)return null;
 let cur=VR_MC_DISTRICTS[0];
 for(const e of VR_MC_DISTRICTS){const c=VR_MC.cmds.find(q=>q.n===e[0]);if(d>=c.s0)cur=e;}
 return cur;
}

/* ------------------------------- FORKS --------------------------------- */
function vrMcForkAt(s){
 if(!vrMcOn())return null;
 const q=mod(s,track.length);
 for(const f of VR_MC.forks)if(q>f.s0&&q<f.s1)return f;
 return null;
}
function vrMcBell(s,f){
 const q=mod(s,track.length),u=clamp(min(q-f.s0,f.s1-q)/VR_MC_RAMP,0,1);
 return u*u*u*(u*(u*6-15)+10);
}
function vrMcLaneOf(f,x){for(let i=0;i<f.lanes.length-1;i++)if(x<f.lanes[i].x1)return i;return f.lanes.length-1;}

/* ------------------------------ SPLICING ------------------------------- */
function vrMcSplice(){
 const R=vrMcSolveRoute(),E=R.E,baseFine=fineSamples,A=VR_MC_A,B=VR_MC_B;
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
 VR_MC={A,E,cmds:R.cmds,tab,forks:[],barrels:[],bed:null,bedY:-40};
 const mk=(name,lead,len,lanes)=>{const s0=vrMcRange(name).s0+lead;VR_MC.forks.push({s0,s1:s0+len,lanes});};
 mk("temple",30,430,[
  {x0:-13.6,x1:-4.5,off:-12,h:11,label:"CANOPY LEDGE"},
  {x0:-4.5,x1:4.5,off:0,h:0,label:"TEMPLE CAUSEWAY"},
  {x0:4.5,x1:13.6,off:12,h:-5.5,label:"SERPENT RIVERBED"}]);
 mk("sky",20,min(440,vrMcRange("sky").s1-vrMcRange("sky").s0-40),[
  {x0:-11.6,x1:0,off:-8,h:10,label:"STORM DECK"},
  {x0:0,x1:11.6,off:8,h:-6,label:"ROOT DECK"}]);
 for(const f of VR_MC.forks){
  const wide=f.lanes[f.lanes.length-1].x1;
  for(let s=Math.floor(f.s0)-50;s<f.s1+50;s++){const t=tab[Math.round(s-A)];if(t)t.w=lerp(t.w,wide,vrSmoothstep(clamp((min(s-f.s0,f.s1-s)+50)/70,0,1)));}
 }

 const oldL=track.length,L=oldL-span+E,fine=[];
 for(let s=0;s<L;s++){
  if(s<A||s>=A+E){const o=baseFine[s<A?s:s-E+span];fine.push({...o,s});}
  else{const t=tab[s-A];fine.push({x:t.x,y:t.y,z:t.z,bx:t.x,by:t.y,bz:t.z,angle:t.h,bank:t.b,width:t.w,s});}
 }
 /* base set pieces keep their stations (shifted if past the rejoin) */
 const keep=z=>z.s1<A-20||z.s0>B+20;
 const shift=z=>{if(z.s0<B)return z;const o={...z,s0:vrMcShift(z.s0),s1:vrMcShift(z.s1)};if(z.land!==undefined)o.land=vrMcShift(z.land);return o;};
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
 {const r=vrMcRange("legD");ramp(r.s0+50,4.2,90,r.s1);}
 {const r=vrMcRange("cross");mine.push({kind:"corkscrew",s0:r.s0+50,s1:r.s0+210,len:160,dir:-1,helixA:-1,lift:12,maxBank:24,narrow:1,narrowSpan:24});
  ramp(r.s0+330,5.2,150,r.s1);}
 {const r=vrMcRange("roots");ramp(r.s0+150,4.4,110,r.s1);}
 {const r=vrMcRange("cross1");mine.push({kind:"loop",s0:r.s0+55,s1:r.s0+145,len:90});}
 vrZones=mine;
 vrApplyStuntGeometry(1);
 vrZones=baseZones.concat(mine).sort((a,b)=>a.s0-b.s0);

 sampleCount=Math.round(L/STEP);samples=[];
 for(let i=0;i<sampleCount;i++){const p=fineSamples[(i*STEP)%fineCount];samples.push({x:p.x,y:p.y,z:p.z,by:p.by,angle:p.angle,s:p.s});}
 const xs=samples.map(p=>p.x),zs=samples.map(p=>p.z);
 mapBounds={x:(min(...xs)+max(...xs))/2,z:(min(...zs)+max(...zs))/2,scale:303/max(max(...xs)-min(...xs),max(...zs)-min(...zs))};
 vrTrackGrid=new Map();
 for(const p of samples){const key=Math.floor(p.x/VR_GRID_CELL)+"_"+Math.floor(p.z/VR_GRID_CELL);if(!vrTrackGrid.has(key))vrTrackGrid.set(key,[]);vrTrackGrid.get(key).push(p);}

 /* curved barrel-roll ramps (half-road wedges), on both the old lap and the new */
 const barrel=(s0,side)=>VR_MC.barrels.push({s0,s1:s0+14,side});
 barrel(1330,1);barrel(2480,-1);barrel(3900,1);barrel(4600,-1);
 barrel(vrMcAt("serp4",.7),1);barrel(vrMcAt("cave",.45),-1);barrel(vrMcAt("legA5",0),1);
 barrel(vrMcAt("legC0",.2),-1);barrel(vrMcAt("cross0",.25),1);barrel(vrMcAt("cross",.82),-1);
 /* the spiral sinkhole's daredevil shortcut */
 VR_MC.leap={from:vrMcAt("cenote",.04),to:vrMcAt("cenote",.9)};
}

/* --------------------------- ENGINE WRAPPERS --------------------------- */
{
 const _buildSamples=buildSamples;
 buildSamples=function(){
  VR_MC=null;vrMc=null;vrMcLane=null;
  if(trackIndex!==VR_MC_INDEX){_buildSamples();return;}
  track.length=VR_MC_BASE;
  _buildSamples();
  const base={fineSamples,samples,fineCount,sampleCount,vrTrackGrid,mapBounds,vrZones,vrSplits,vrBridges,vrTunnels,length:VR_MC_BASE};
  vrMcSplice();
  VR_MC.base=base;
 };
 /* base functions see the original 6.24 km lap while we forward to them */
 const viaBase=fn=>function(s){
  const q=vrMcOrig(s),L=track.length;
  vrMcBaseMode=true;track.length=VR_MC_BASE;
  try{return fn(q);}finally{vrMcBaseMode=false;track.length=L;}
 };
 const wrap=(fn,key)=>{const b=viaBase(fn);return function(s){if(vrMcOn()){const d=vrMcD(s);if(d>=0)return vrMcVal(d,key);return b(s);}return fn(s);};};
 heading=wrap(heading,"h");
 elevation=wrap(elevation,"y");
 curvature=wrap(curvature,"k");
 grade=wrap(grade,"g");
 roadBank=wrap(roadBank,"b");
 {const _w=roadHalfWidth,b=viaBase(_w);
  roadHalfWidth=function(s){
   if(!vrMcOn())return _w(s);
   const d=vrMcD(s);return d>=0?vrMcVal(d,"w"):b(s);
  };}
 const _point=point;
 point=function(s,lateral=0,height=0){
  const p=_point(s,lateral,height);
  const f=vrMcForkAt(s);
  if(!f||(vrMcLane===null&&!lateral))return p;
  const ln=f.lanes[vrMcLane===null?vrMcLaneOf(f,lateral):vrMcLane];
  const k=vrMcBell(s,f),a=heading(s);
  p.x+=cos(a)*ln.off*k;p.z+=sin(a)*ln.off*k;p.y+=ln.h*k;
  return p;
 };
 const _placeCar=placeCar;
 placeCar=function(car,s,x,...rest){
  const f=vrMcForkAt(s),prev=vrMcLane;vrMcLane=f?vrMcLaneOf(f,x):null;
  try{return _placeCar(car,s,x,...rest);}finally{vrMcLane=prev;}
 };
 const _camera=updateCamera;
 updateCamera=function(dt){
  const f=vrMcOn()&&player?vrMcForkAt(player.s):null;
  vrMcLane=f?vrMcLaneOf(f,player.x):null;
  try{_camera(dt);if(vrMcOn())vrMcLeapPose();}finally{vrMcLane=null;}
 };
 const _gear=vrPlanStuntGear;
 vrPlanStuntGear=function(){
  if(!vrMcOn()){_gear();return;}
  const L=track.length;
  vrMcBaseMode=true;track.length=VR_MC_A-60;
  try{_gear();}finally{vrMcBaseMode=false;track.length=L;}
  vrMcPlanGear();
 };
 const _strip=strip;
 strip=function(left,right,height,mat,condition=null,sub=1){
  if(!vrMcOn())return _strip(left,right,height,mat,condition,sub);
  if(height===0)VR_MC.asphalt=mat;
  return _strip(left,right,height,mat,i=>!vrMcForkAt(i*STEP)&&!vrMcForkAt(i*STEP+STEP)&&(!condition||condition(i)),sub);
 };
 const _alpine=alpineBuild;
 alpineBuild=function(){
  if(!vrMcOn()){_alpine();return;}
  const b=VR_MC.base,now={fineSamples,samples,fineCount,sampleCount,vrTrackGrid,mapBounds,vrZones,vrSplits,vrBridges,vrTunnels,length:track.length};
  const use=o=>{({fineSamples,samples,fineCount,sampleCount,vrTrackGrid,mapBounds,vrZones,vrSplits,vrBridges,vrTunnels}=o);track.length=o.length;};
  const start=world.children.length,gearFn=vrBuildTrackGear;
  vrMcBaseMode=true;use(b);vrBuildTrackGear=()=>{};
  try{_alpine();}finally{use(now);vrMcBaseMode=false;vrBuildTrackGear=gearFn;}
  vrMcCutWorld(start);
  vrBuildTrackGear();
  vrMcBuildWorld();
  vrMcBuildItems();
 };
 const _name=WTsectorName;
 WTsectorName=function(s){const d=vrMcDistrict(s);return d?d[1]:_name(s);};
 const _record=recordKey;
 recordKey=function(){return _record()+(trackIndex===VR_MC_INDEX?"-canopy":"");};
 const _light=vrUpdateLighting;
 vrUpdateLighting=function(dt){_light(dt);vrMcLighting(dt);};
 const _rain=updateRain;
 updateRain=function(dt){_rain(dt);if(vrMcOn()&&vrMc&&vrMc.inCave&&rain)rain.visible=false;};
 const _update=updateModels;
 updateModels=function(alpha){_update(alpha);vrMcAnimate();};
 const _physics=physics;
 physics=function(dt){
  if(trackIndex!==VR_MC_INDEX||!VR_MC){_physics(dt);return;}
  vrMcBefore();
  const wasAir=player.air,prevS=player.s;
  _physics(dt);
  vrMcAfter(dt,wasAir,prevS);
 };
}
tracks[VR_MC_INDEX].description="Rainforest · Cenote underworld · Canopy skyway";
