/* ================= ARCTIC OVERDRIVE EXPANSION — CIRCUIT 09 =================
   The original Arctic Pulse lap is untouched up to VR_AP_A. There the road
   peels off the home straight and rejoins it at VR_AP_B:
     AURORA INTERCHANGE     zigzag highways stacked over and under the racer
     CRYSTAL FORK           two real highways: Skyrail above, Ice Canyon below
     BENEATH THE SHELF      pressure tube dive under the frozen sea (-122 m)
     ICEBREAKER GRAVEYARD   zigzags between ice-locked ships, wreck jump
     POLAR SPACEPORT        stacked switchbacks climbing past a rocket pad
     AURORA TWIN SKYWAY     second fork at +236 m, barrel ramps, aurora rings
     CALVING DESCENT        corkscrew, loop, collapsing ice, merge home
   Everything is done by wrapping engine functions, guarded by trackIndex 8. */
const VR_AP_INDEX=8,VR_AP_A=5560,VR_AP_B=5760,VR_AP_BASE=5880,VR_AP_FORK_RAMP=120;
let VR_AP=null,vrAp=null,vrApSide=0,vrApBaseMode=false;

function vrApRouteCmds(){
 const c=[],S=(n,len,y)=>c.push({n,len,a:0,r:0,y}),R=(n,r,deg,y)=>c.push({n,r,len:r*Math.abs(deg)*Math.PI/180,a:deg*Math.PI/180,y});
 S("fork",60,1);R("peel",110,90,3);
 S("ic0",30,5);R("icz1",90,-40,9);R("icz2",90,40,12);R("icz3",90,40,15);R("icz4",90,-40,18);S("icx",50,18);
 R("down",110,-90,14);S("crystal",500,8);
 R("divein",120,90,-6);S("dive",300,-46);R("abyssA",130,90,-78);
 R("abz1",140,30,-96);R("abz2",140,-30,-110);R("abz3",140,-30,-114);R("abz4",140,30,-114);S("tube",180,-114);
 S("rise",500,-36);R("breach",120,-90,-16);S("surf",60,-6);R("wreckin",120,-90,0);
 R("wz1",80,-42,0);R("wz2",80,42,1);R("wz3",80,42,2);R("wz4",80,-42,3);S("wreckmid",190,3);
 R("wz5",80,-42,4);R("wz6",80,42,5);R("wz7",80,42,6);R("wz8",80,-42,7);S("wreckx",60,8);
 const leg=(n,d,y0,y1)=>{const q=k=>y0+(y1-y0)*k;
  S(n+"a",80,q(.18));R(n+"z1",120,-24*d,q(.32));R(n+"z2",120,24*d,q(.46));R(n+"z3",120,24*d,q(.6));R(n+"z4",120,-24*d,q(.76));S(n+"b",110,y1);};
 leg("leg1",1,8,58);R("hp1",56,180,70);
 leg("leg2",-1,70,126);R("hp2",56,-180,138);
 leg("leg3",1,138,194);R("hp3",56,180,206);
 S("sky",700,236);
 R("turnA",140,90,230);S("cross",900,96);R("turnB",140,90,72);
 S("calve",600,14);R("merge1",200,30,5);R("merge2",200,-30,0);
 return c;
}
function vrApTrace(cmds){
 let x=0,f=0,h=0;
 for(const c of cmds){const n=Math.max(1,Math.ceil(c.len));for(let i=0;i<n;i++){const m=h+c.a*(i+.5)/n,d=c.len/n;x+=Math.sin(m)*d;f+=Math.cos(m)*d;}h+=c.a;}
 return{x,f,h};
}
/* Solved turtle route in local metres (x = away from the circuit, f = forward). */
function vrApSolveRoute(){
 const cmds=vrApRouteCmds(),cross=cmds.find(c=>c.n==="cross"),sky=cmds.find(c=>c.n==="sky");
 for(let pass=0;pass<3;pass++){
  const e=vrApTrace(cmds);
  cross.len=Math.max(40,cross.len+e.x);
  sky.len=Math.max(420,sky.len+(e.f-(VR_AP_B-VR_AP_A)));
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
 const pts=[];let x=0,f=0,seg=0,ci=0;
 for(let s=0;s<=E;s++){
  while(ci<cmds.length-1&&s>cmds[ci].s1)ci++;
  const c=cmds[ci],u=Math.max(0,Math.min(1,(s-c.s0)/(c.s1-c.s0)));
  let th=0;for(let i=0;i<ci;i++)th+=cmds[i].a;th+=c.a*u;
  while(seg<n-2&&s>K[seg+1][0])seg++;
  const h=K[seg+1][0]-K[seg][0],t=Math.max(0,Math.min(1,(s-K[seg][0])/h)),t2=t*t,t3=t2*t;
  const y=(2*t3-3*t2+1)*K[seg][1]+(t3-2*t2+t)*h*m[seg]+(-2*t3+3*t2)*K[seg+1][1]+(t3-t2)*h*m[seg+1];
  pts.push({x,f,th,y,k:c.r?Math.sign(c.a)/c.r:0,n:c.n});
  if(s<E){
   const cj=(s+.5>c.s1&&ci<cmds.length-1)?cmds[ci+1]:c,uj=Math.max(0,Math.min(1,(s+.5-cj.s0)/(cj.s1-cj.s0)));
   let tm=0;for(const q of cmds){if(q===cj)break;tm+=q.a;}tm+=cj.a*uj;
   x+=Math.sin(tm);f+=Math.cos(tm);
  }
 }
 /* pin the exact rejoin point */
 const ex=pts[E].x,ef=pts[E].f-(VR_AP_B-VR_AP_A);
 for(let s=0;s<=E;s++){pts[s].x-=ex*s/E;pts[s].f-=ef*s/E;}
 return{cmds,E,pts};
}

function vrApOn(){return trackIndex===VR_AP_INDEX&&!!VR_AP&&!vrApBaseMode;}
/* distance into the expansion, or -1 */
function vrApD(s){
 if(!vrApOn())return -1;
 const d=mod(s,track.length)-VR_AP_A;
 return d>=0&&d<VR_AP.E?d:-1;
}
function vrApOrig(s){const q=mod(s,track.length);return q<VR_AP_A?q:q-VR_AP.E+(VR_AP_B-VR_AP_A);}
function vrApShift(s){return s>=VR_AP_B?s+VR_AP.E-(VR_AP_B-VR_AP_A):s;}
function vrApVal(d,key){
 const i=Math.floor(d),t=d-i,a=VR_AP.tab[i],b=VR_AP.tab[i+1]||a;
 return a[key]+(b[key]-a[key])*t;
}
function vrApRange(name,name2){
 const a=VR_AP.cmds.find(c=>c.n===name),b=name2?VR_AP.cmds.find(c=>c.n===name2):a;
 return{s0:VR_AP_A+a.s0,s1:VR_AP_A+b.s1};
}
const vrApAt=(name,f)=>{const r=vrApRange(name);return lerp(r.s0,r.s1,f);};
const VR_AP_DISTRICTS=[["fork","AURORA INTERCHANGE"],["crystal","CRYSTAL FORK"],["divein","BENEATH THE SHELF"],["wreckin","ICEBREAKER GRAVEYARD"],["leg1a","POLAR SPACEPORT"],["sky","AURORA TWIN SKYWAY"],["turnA","CALVING DESCENT"]];
function vrApDistrict(s){
 const d=vrApD(s);if(d<0)return null;
 let name=VR_AP_DISTRICTS[0][1];
 for(const [n,label] of VR_AP_DISTRICTS){const c=VR_AP.cmds.find(q=>q.n===n);if(d>=c.s0)name=label;}
 return name;
}

/* ------------------------------- FORKS --------------------------------- */
function vrApForkAt(s){
 if(!vrApOn())return null;
 const q=mod(s,track.length);
 for(const f of VR_AP.forks)if(q>f.s0&&q<f.s1)return f;
 return null;
}
function vrApBell(s,f){
 const q=mod(s,track.length),u=clamp(min(q-f.s0,f.s1-q)/VR_AP_FORK_RAMP,0,1);
 return u*u*u*(u*(u*6-15)+10);
}

/* ------------------------------ SPLICING ------------------------------- */
function vrApSplice(){
 const R=vrApSolveRoute(),E=R.E;
 const baseFine=fineSamples,A=VR_AP_A,B=VR_AP_B;
 const pA=baseFine[A],pB=baseFine[B],hA=pA.angle;
 let cx=0,cz=0;for(const p of baseFine){cx+=p.x;cz+=p.z;}cx/=baseFine.length;cz/=baseFine.length;
 const m=((pA.x-cx)*cos(hA)+(pA.z-cz)*sin(hA))>=0?1:-1;
 /* the straight A..B closes exactly on the base samples */
 const span=B-A,dx=pB.x-pA.x,dz=pB.z-pA.z,ex=dx-sin(hA)*span,ez=dz+cos(hA)*span;
 const tab=[];
 for(let i=0;i<=E;i++){
  const p=R.pts[i],u=i/E,lx=p.x*m;
  const prev=R.pts[max(0,i-1)],next=R.pts[min(E,i+1)];
  let k=0;for(let j=-10;j<=10;j++)k+=R.pts[clamp(i+j,0,E)].k;k=k/21*m;
  const edge=vrSmoothstep(clamp(min(i,E-i)/90,0,1));
  tab.push({
   x:pA.x+sin(hA)*p.f+cos(hA)*lx+ex*u,
   z:pA.z-cos(hA)*p.f+sin(hA)*lx+ez*u,
   y:lerp(pA.y,pB.y,u)+p.y,
   h:hA+m*p.th,k,
   g:(next.y-prev.y)/max(1,min(E,i+1)-max(0,i-1)),
   b:clamp(k*17,-.17,.17)*edge,
   w:lerp(9,10.5,edge),n:p.n
  });
 }
 VR_AP={A,E,m,cmds:R.cmds,tab,forks:[],barrels:[],bed:null,bedY:-53};
 const mk=(name,lead,len,sep,hL,hR,labels)=>{const s0=vrApRange(name).s0+lead;VR_AP.forks.push({s0,s1:s0+len,len,sep,hL,hR,labels});};
 mk("crystal",20,480,16,-6,15,["ICE CANYON","SKYRAIL"]);
 mk("sky",20,390,19,11,-10,["ZENITH DECK","SHELF DECK"]);
 for(const f of VR_AP.forks)for(let s=f.s0;s<f.s1;s++){const t=tab[Math.round(s-A)];if(t)t.w=lerp(t.w,11.4,vrSmoothstep(clamp(min(s-f.s0,f.s1-s)/50,0,1)));}

 const oldL=track.length,L=oldL-span+E;
 const fine=[];
 for(let s=0;s<L;s++){
  if(s<A||s>=A+E){const o=baseFine[s<A?s:s-E+span];fine.push({...o,s});}
  else{const t=tab[s-A];fine.push({x:t.x,y:t.y,z:t.z,bx:t.x,by:t.y,bz:t.z,angle:t.h,bank:t.b,width:t.w,s});}
 }
 /* base set pieces keep their stations (shifted if past the rejoin) */
 const keep=z=>z.s1<A-20||z.s0>B+20;
 const shift=z=>{if(z.s0<B)return z;const o={...z,s0:vrApShift(z.s0),s1:vrApShift(z.s1)};if(z.land!==undefined)o.land=vrApShift(z.land);return o;};
 const baseZones=vrZones.filter(keep).map(shift);
 vrSplits=vrSplits.filter(keep).map(shift);
 vrBridges=vrBridges.filter(keep).map(shift);
 track.length=L;
 fineSamples=fine;fineCount=L;

 const mine=[];
 const ramp=(name,lead,height,top=150)=>{
  const r=vrApRange(name),s0=r.s0+lead,s1=s0+44,room=r.s1-s1-12,t=room/top,vy=min(24,13*t-height/t);
  if(vy<8)return;
  const tf=(vy+Math.sqrt(vy*vy+52*height))/26;
  mine.push({kind:"ramp",s0,s1,len:44,height,vyMax:vy,land:s1+top*tf+10});
 };
 ramp("wreckmid",18,4.4,90);
 {const s0=vrApAt("sky",0)+470;if(vrApRange("sky").s1-s0>200)ramp("sky",470,5.6,150);}
 {const c=vrApRange("cross");if(c.s1-c.s0>260)mine.push({kind:"corkscrew",s0:c.s0+60,s1:c.s0+220,len:160,dir:-1,helixA:-1,lift:12,maxBank:24,narrow:1,narrowSpan:24});
  if(c.s1-c.s0>640)ramp("cross",440,5,150);}
 {const c=vrApRange("calve");mine.push({kind:"loop",s0:c.s0+90,s1:c.s0+180,len:90});ramp("calve",460,5.8,150);}
 vrZones=mine;
 vrApplyStuntGeometry(1);
 vrZones=baseZones.concat(mine).sort((a,b)=>a.s0-b.s0);

 sampleCount=Math.round(L/STEP);samples=[];
 for(let i=0;i<sampleCount;i++){const p=fineSamples[(i*STEP)%fineCount];samples.push({x:p.x,y:p.y,z:p.z,by:p.by,angle:p.angle,s:p.s});}
 const xs=samples.map(p=>p.x),zs=samples.map(p=>p.z);
 mapBounds={x:(min(...xs)+max(...xs))/2,z:(min(...zs)+max(...zs))/2,scale:303/max(max(...xs)-min(...xs),max(...zs)-min(...zs))};
 vrTrackGrid=new Map();
 for(const p of samples){const key=Math.floor(p.x/VR_GRID_CELL)+"_"+Math.floor(p.z/VR_GRID_CELL);if(!vrTrackGrid.has(key))vrTrackGrid.set(key,[]);vrTrackGrid.get(key).push(p);}

 /* barrel-roll ramps (half-road wedges) */
 const barrel=(s0,side)=>VR_AP.barrels.push({s0,s1:s0+14,side});
 barrel(1480,1);barrel(3395,-1);
 barrel(vrApAt("tube",.1),-1);barrel(vrApAt("leg1b",.15),1);barrel(vrApAt("leg3b",.15),-1);
 barrel(vrApAt("sky",0)+420,1);barrel(vrApAt("calve",0)+330,-1);
}

/* --------------------------- ENGINE WRAPPERS --------------------------- */
{
 const _buildSamples=buildSamples;
 buildSamples=function(){
  VR_AP=null;vrAp=null;vrApSide=0;
  if(trackIndex!==VR_AP_INDEX){_buildSamples();return;}
  track.length=VR_AP_BASE;
  _buildSamples();
  const base={fineSamples,samples,fineCount,sampleCount,vrTrackGrid,mapBounds,vrZones,vrSplits,vrBridges,vrTunnels,length:VR_AP_BASE};
  vrApSplice();
  VR_AP.base=base;
 };
 const accessor=(fn,key)=>function(s){
  if(vrApOn()){const d=vrApD(s);if(d>=0)return vrApVal(d,key);s=vrApOrig(s);}
  return fn(s);
 };
 /* base functions see the original 5.88 km lap while we forward to them */
 const viaBase=fn=>function(s){
  if(!vrApOn())return fn(s);
  const q=vrApOrig(s),L=track.length;
  vrApBaseMode=true;track.length=VR_AP_BASE;
  try{return fn(q);}finally{vrApBaseMode=false;track.length=L;}
 };
 const wrap=(fn,key)=>{const b=viaBase(fn);return function(s){if(vrApOn()){const d=vrApD(s);if(d>=0)return vrApVal(d,key);return b(s);}return fn(s);};};
 heading=wrap(heading,"h");
 elevation=wrap(elevation,"y");
 curvature=wrap(curvature,"k");
 grade=wrap(grade,"g");
 roadBank=wrap(roadBank,"b");
 {const _w=roadHalfWidth,b=viaBase(_w);
  roadHalfWidth=function(s){
   if(!vrApOn())return _w(s);
   const d=vrApD(s);return d>=0?vrSplitWiden(s,vrApVal(d,"w")):b(s);
  };}

 const _point=point;
 point=function(s,lateral=0,height=0){
  const p=_point(s,lateral,height);
  const f=vrApForkAt(s);
  if(!f)return p;
  const side=vrApSide||Math.sign(lateral);
  if(!side)return p;
  const k=vrApBell(s,f),a=heading(s);
  p.x+=cos(a)*side*f.sep*k;p.z+=sin(a)*side*f.sep*k;p.y+=(side>0?f.hR:f.hL)*k;
  return p;
 };
 const _placeCar=placeCar;
 placeCar=function(car,s,x,...rest){
  vrApSide=vrApForkAt(s)?(x<0?-1:1):0;
  try{return _placeCar(car,s,x,...rest);}finally{vrApSide=0;}
 };
 const _camera=updateCamera;
 updateCamera=function(dt){
  vrApSide=vrApOn()&&player&&vrApForkAt(player.s)?(player.x<0?-1:1):0;
  try{_camera(dt);}finally{vrApSide=0;}
 };

 const _gear=vrPlanStuntGear;
 vrPlanStuntGear=function(){
  if(!vrApOn()){_gear();return;}
  const L=track.length;
  vrApBaseMode=true;track.length=VR_AP_A-60;
  try{_gear();}finally{vrApBaseMode=false;track.length=L;}
  vrApPlanGear();
 };
 const _strip=strip;
 strip=function(left,right,height,mat,condition=null,sub=1){
  if(!vrApOn())return _strip(left,right,height,mat,condition,sub);
  if(height===0)VR_AP.asphalt=mat;
  return _strip(left,right,height,mat,i=>!vrApForkAt(i*STEP)&&!vrApForkAt(i*STEP+STEP)&&(!condition||condition(i)),sub);
 };
 const _alpine=alpineBuild;
 alpineBuild=function(){
  if(!vrApOn()){_alpine();return;}
  const b=VR_AP.base,now={fineSamples,samples,fineCount,sampleCount,vrTrackGrid,mapBounds,vrZones,vrSplits,vrBridges,vrTunnels,length:track.length};
  const use=o=>{({fineSamples,samples,fineCount,sampleCount,vrTrackGrid,mapBounds,vrZones,vrSplits,vrBridges,vrTunnels}=o);track.length=o.length;};
  const start=world.children.length;
  vrApBaseMode=true;use(b);
  try{_alpine();}finally{use(now);vrApBaseMode=false;}
  vrApCutWorld(start);
  vrApBuildWorld();
 };
 const _name=WTsectorName;
 WTsectorName=function(s){return vrApDistrict(s)||_name(s);};
 const _record=recordKey;
 recordKey=function(){return _record()+(trackIndex===VR_AP_INDEX?"-v2":"");};
 const _light=vrUpdateLighting;
 vrUpdateLighting=function(dt){_light(dt);vrApLighting(dt);};
 const _update=updateModels;
 updateModels=function(alpha){_update(alpha);vrApAnimate();};
 const _physics=physics;
 physics=function(dt){
  if(trackIndex!==VR_AP_INDEX||!VR_AP){_physics(dt);return;}
  vrApBefore();
  const wasAir=player.air,prevS=player.s;
  _physics(dt);
  vrApAfter(dt,wasAir,prevS);
 };
}
tracks[VR_AP_INDEX].description="Frozen ridge · Sub-ice abyss · Aurora twin skyway";

/* ------------------------------- GEAR ---------------------------------- */
function vrApPlanGear(){
 const push=(type,list,extra)=>{for(const [n,f,x] of list){const s=vrApAt(n,f);if(!vrZoneAt(s))vrGear.push({type,s,x,cd:0,active:true,alive:true,timer:0,...extra});}};
 push("pad",[["ic0",.5,0],["surf",.5,0],["crystal",.5,6],["crystal",.5,-6],["dive",.35,0],["tube",.4,0],["rise",.6,3],["wreckx",.5,0],["leg1a",.5,-3],["leg2a",.5,3],["leg3a",.5,-3],["cross",.8,0],["calve",.05,0]],{w:6.4});
 push("nitro",[["icz2",.5,3],["crystal",.3,5.5],["crystal",.7,-5.5],["crystal",.6,6],["divein",.5,-3],["abz2",.5,3],["tube",.75,-4],["wz2",.5,3],["wz6",.5,-3],["hp1",.5,-3],["leg2z2",.5,3],["hp2",.5,3],["leg3z2",.5,-3],["hp3",.5,-3],["sky",.2,6],["sky",.34,-6],["turnA",.5,0],["cross",.6,3],["merge1",.5,0]],{});
 push("smash",[["icx",.5,4],["tube",.2,-4],["wreckmid",.8,-4],["leg1b",.6,3.5],["turnB",.5,-3.5],["calve",.85,3]],{w:3.5});
}

/* ------------------------------ MECHANICS ------------------------------ */
const vrApState={taps:[],full:false,shock:0,flat:0,flatA:0,press:false,side:0,eside:new Map()};
function vrApBefore(){
 const st=vrApState;
 st.side=0;
 const f=vrApForkAt(player.s);
 if(f&&vrApBell(player.s,f)>.015)st.side=player.x<0?-1:1;
}
function vrApAfter(dt,wasAir,prevS){
 if(state!=="race")return;
 const st=vrApState,L=track.length;
 /* forked highways: once committed, a car stays on its own deck */
 const f=vrApForkAt(player.s);
 if(f&&vrApBell(player.s,f)>.015){
  const side=st.side||(player.x<0?-1:1),lim=roadHalfWidth(player.s)-1.1;
  player.x=side*clamp(player.x*side,1.5,lim);
 }
 for(const e of enemies){
  const ef=vrApForkAt(e.s);
  if(ef&&vrApBell(e.s,ef)>.015){
   let side=st.eside.get(e);if(!side){side=e.x<0?-1:1;st.eside.set(e,side);}
   e.x=side*clamp(e.x*side,1.8,roadHalfWidth(e.s)-1.2);
  }else st.eside.delete(e);
 }
 /* curved barrel-roll ramps */
 const s=mod(player.s,L),p=mod(prevS,L);
 if(!player.air&&player.v>14)for(const b of VR_AP.barrels){
  if(p<b.s1&&s>=b.s1&&s-b.s1<20&&player.x*b.side>.6&&cos(player.yaw)>.35){
   player.air=true;player.airH=2.2;player.vy=clamp(player.v*.2+5,10,15);
   player.airTime=0;player.airSpin=0;player.airRoll=0;player.airPitch=0;player.barrel=b.side;st.flat=0;
   announce("BARREL ROLL!",.8,"#5fe8ff");beep(240,.2);
  }
 }
 /* drift off a flat ramp = flat spin */
 const drifting=player.drift||keys.ShiftLeft||keys.ShiftRight;
 if(!wasAir&&player.air&&!player.fall&&!player.barrel&&drifting){
  st.flat=(keys.KeyA||keys.ArrowLeft)?-1:1;st.flatA=0;announce("FLAT SPIN!",.8,"#ffd45e");
 }
 if(!player.air||player.fall)st.flat=0;
 else if(st.flat){st.flatA=min(TAU,st.flatA+TAU/.95*dt);player.airSpin=st.flat*st.flatA;}
 /* shockwave nitro: three quick taps with a nearly full bar */
 const press=!!(keys[vrKeyMap.nitro]||keys.Space);
 if(press&&!st.press&&st.shock<=0){
  st.taps=st.taps.filter(t=>elapsed-t<.9&&t<=elapsed);
  if(!st.taps.length)st.full=player.nitro>=80;
  st.taps.push(elapsed);
  if(st.taps.length>=3&&st.full){st.shock=3.4;st.taps=[];shake=max(shake,.8);announce("SHOCKWAVE NITRO!",1.2,"#7dfcff");beep(130,.4);}
 }
 st.press=press;
 if(st.shock>0){
  st.shock-=dt;player.boost=true;player.wreck=0;player.nitro=max(.3,player.nitro-27*dt);
  if(player.v<spec.speed+30)vrAddPlayerSpeed(15*dt);
  for(const e of enemies){
   if(e.eliminated||(e.wreck||0)>0)continue;
   if(abs(vrWrapDelta(e.s,player.s,L))<13&&abs(e.x-player.x)<7.5){
    const side=Math.sign(e.x-player.x)||1;
    e.wreck=1.9;e.vx=side*17;e.spinVel=side*6;e.v*=.55;e.hopY=.02;e.hopVy=5;takedowns++;earnings+=40;
    announce("SHOCKWAVE TAKEDOWN  +40 CR",.9,"#7dfcff");vrBurstAt(mod(e.s,L),e.x,0x7dfcff,22,11);
   }
  }
 }
 /* calving ice that has landed on the deck */
 if(vrAp&&!player.air&&st.shock<=0)for(const c of vrAp.calving){
  if(c.down&&elapsed-c.hit>4&&abs(vrWrapDelta(c.s,player.s,L))<3&&abs(c.x-player.x)<2.8){
   c.hit=elapsed;crash(.6);vrScalePlayerSpeed(.72);announce("ICE STRIKE!",.9,"#9fe8ff");
  }
 }
}
