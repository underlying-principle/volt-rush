/* ======================= SKYBOUND CIRCUIT — CIRCUIT 13 =======================
   The 72.4 km megatower ascent (VOLT RUSH 12.0). The whole level is one authored
   helix: six ascending 360-degree rotations around a central megatower axis,
   starting at 12 km (lower stratosphere) and finishing on the orbital crown at
   72.4 km. Two of the six rotations leave the 210 m helix ring and thread an
   S-bend straight through the megatower core (150 deg right arc -> 120 deg left
   arc -> 150 deg right arc, all at the same 76.87 m radius), so the road really
   penetrates the tower twice.

   World geometry is compressed 1:100 against altitude: y = 0 is 12 km, y = 604
   is 72.4 km (altitude_km = 12 + y * 0.1). The route is authored as exact arcs
   (constant curvature per segment) and baked to a 1 m table with continuous
   heading, a smooth bank profile that follows the curvature sign, and a
   sinusoidal grade profile (5.5% - 10.2%, mean 7.82%) that integrates to exactly
   604 m of climb over the full lap. Unlike the Circuit 01 sky extension this
   route is point-to-point, not a loop: vrSkyQ clamps to [0, L] instead of
   wrapping, so look-ahead near the summit never falls off the top of the tower. */
const VR_SKYBOUND_INDEX=12;
const VR_SKYBOUND={
 index:12,
 R:210,              // helix ring radius around the megatower axis
 turns:6,            // ascending rotations
 penetrations:[1,4], // rotation indices (0-based) that thread the tower core
 climb:604,          // world metres climbed over the lap (12 km -> 72.4 km)
 baseAltitude:12000, // geographic start altitude (m)
 metresPerAlt:100,   // geographic metres per world metre (1:100 compression)
 halfWidth:9,        // 18 m road
 tubeRadius:10.65,   // containment vessel arch radius
 tubeBase:1.0,       // arch springing height above the road plane
 towerRadius:46,     // megatower shaft radius
 towerFloor:-900,    // lowest modelled tower ring (sinks into the cloud sea)
 bank:0.207,         // 11.9 deg: 2.8 G corner target at the sky stress limit
 gradeWobble:0.30,   // +/-30% grade modulation around the mean climb
 checkpoints:12,
 cornerG:2.8,
 passageRadius:210/(1+Math.sqrt(3)), // 76.8675 m: exact 3-arc tower passage
 passageEntryDeg:150,
 passageCoreDeg:120
};
let VR_SKYBOUND_ROUTE=null;
const VR_SB_DEG=PI/180;

/* Build the 1 m route table + metadata (rotations, passages, zones, checkpoints). */
function vrSkyboundBuildRoute(){
 const R=VR_SKYBOUND.R,rP=VR_SKYBOUND.passageRadius,TURNS=VR_SKYBOUND.turns;
 const A150=VR_SKYBOUND.passageEntryDeg*VR_SB_DEG,A120=VR_SKYBOUND.passageCoreDeg*VR_SB_DEG;
 const cmds=[];
 for(let rot=0;rot<TURNS;rot++){
  const pen=VR_SKYBOUND.penetrations.indexOf(rot)>=0;
  const tag="R"+(rot+1);
  if(pen){
   cmds.push({name:tag+"-entry",r:rP,ang:A150,sgn:1,rot,local0:0,pass:VR_SKYBOUND.penetrations.indexOf(rot)});
   cmds.push({name:tag+"-core",r:rP,ang:-A120,sgn:-1,rot,local0:A150/TAU,pass:VR_SKYBOUND.penetrations.indexOf(rot)});
   cmds.push({name:tag+"-exit",r:rP,ang:A150,sgn:1,rot,local0:(A150-A120)/TAU,pass:VR_SKYBOUND.penetrations.indexOf(rot)});
   cmds.push({name:tag+"-ring",r:R,ang:PI,sgn:1,rot,local0:(A150-A120+A150)/TAU,pass:-1});
  }else{
   cmds.push({name:tag+"-ring",r:R,ang:TAU,sgn:1,rot,local0:0,pass:-1});
  }
 }
 let acc=0;
 for(const c of cmds){c.len=abs(c.ang)*c.r;c.s0=acc;acc+=c.len;c.s1=acc;}
 const L=Math.round(acc);
 // Exact turtle walk: heading starts at PI (+Z at (R,0)) and only ever turns right
 // on the rings; every passage closes back on (-R,0) heading 0 (-Z).
 let px=R,pz=0,ph=PI;
 for(const c of cmds){c.x0=px;c.z0=pz;c.h0=ph;px+=c.sgn*c.r*(cos(ph)-cos(ph+c.ang));pz+=c.sgn*c.r*(sin(ph)-sin(ph+c.ang));ph+=c.ang;c.x1=px;c.z1=pz;c.h1=ph;}
 // dense analytic samples (~0.2 m) then resample at exactly 1 m
 const DS=.2,dense=[];
 for(const c of cmds){
  const n=Math.max(1,Math.ceil(c.len/DS));
  for(let j=0;j<n;j++){
   const d=j*(c.len/n),h=c.h0+c.ang*(d/c.len);
   dense.push({
    s:c.s0+d,
    x:c.x0+c.sgn*c.r*(cos(c.h0)-cos(h)),
    z:c.z0+c.sgn*c.r*(sin(c.h0)-sin(h)),
    h,k:c.sgn/c.r,rot:c.rot,local0:c.local0+d/c.len,pass:c.pass,cmd:c.name
   });
  }
 }
 const endX=px,endZ=pz,endH=ph;
 // altitude profile: y(s) = climb * (s/L - a*sin(12*pi*s/L)/(12*pi)), grade = mean*(1 - a*cos(...))
 const climb=VR_SKYBOUND.climb,a=VR_SKYBOUND.gradeWobble,mean=climb/L;
 const yAt=s=>climb*(s/L-a*sin(TAU*TURNS*s/L)/(TAU*TURNS));
 const gAt=s=>mean*(1-a*cos(TAU*TURNS*s/L));
 const tab=[];
 let di=0;
 for(let m=0;m<=L;m++){
  let p;
  if(m===L){
   p={x:endX,z:endZ,h:endH,k:cmds[cmds.length-1].sgn/cmds[cmds.length-1].r,rot:TURNS-1,local0:1,pass:-1,cmd:"end"};
  }else{
   while(di<dense.length-1&&dense[di+1].s<=m)di++;
   const A=dense[di],B=dense[Math.min(dense.length-1,di+1)];
   const t=B.s>A.s?clamp((m-A.s)/(B.s-A.s),0,1):0;
   p={
    x:A.x+(B.x-A.x)*t,z:A.z+(B.z-A.z)*t,
    h:A.cmd===B.cmd?A.h+(B.h-A.h)*t:A.h,
    k:A.k,rot:A.rot,local0:A.local0+(B.local0-A.local0)*t,pass:A.pass,cmd:A.cmd
   };
  }
  const y=yAt(m),rad=Math.hypot(p.x,p.z);
  tab.push({x:p.x,z:p.z,y,h:p.h,g:gAt(m),k:p.k,b:0,s:m,rad,rot:p.rot,u:p.local0,pass:p.pass,inTower:rad<VR_SKYBOUND.towerRadius+4});
 }
 // bank: the sign follows the curvature and eases through every sign change
 // (the two S-bends inside each tower passage) with a Hann window of half-width
 // 36 m, so the road leans 11.9 deg into every right-hand helix arc and rolls
 // smoothly through flat into the 11.9 deg left-hand lean of the tower core.
 {
  const HW=36,sign=new Float32Array(L+1),buf=new Float32Array(L+1);
  for(let m=0;m<=L;m++)sign[m]=tab[m].k>1e-6?1:tab[m].k<-1e-6?-1:0;
  for(let m=0;m<=L;m++){
   let sum=0,wsum=0;
   for(let d=-HW;d<=HW;d++){
    const j=clamp(m+d,0,L),w=.5*(1+cos(PI*d/HW));
    sum+=sign[j]*w;wsum+=w;
   }
   buf[m]=sum/wsum;
  }
  for(let m=0;m<=L;m++)tab[m].b=VR_SKYBOUND.bank*clamp(buf[m],-1,1);
 }
 // metadata: rotations, passages, zones, checkpoints
 const rotations=[],passages=[];
 for(const c of cmds){
  if(c.name.endsWith("-ring")&&c.pass<0){
   rotations.push({name:"ROT"+(c.rot+1),rot:c.rot,s0:c.s0,s1:c.s1,y0:yAt(c.s0),y1:yAt(c.s1)});
  }
  if(c.pass>=0&&!passages[c.pass])passages[c.pass]={id:c.pass,rot:c.rot,s0:c.s0,s1:c.s1,name:"CORE "+(c.pass+1)};
  if(c.pass>=0){passages[c.pass].s1=Math.max(passages[c.pass].s1,c.s1);}
 }
 for(const p of passages){
  // exact core crossing (the point of the left arc nearest the tower axis)
  const c=cmds.find(q=>q.name==="R"+(p.rot+1)+"-core");
  const sMid=c.s0+c.len*.5;
  p.sCore=sMid;p.xCore=tab[Math.round(sMid)].x;p.zCore=tab[Math.round(sMid)].z;
  p.yCore=yAt(sMid);p.altCore=(VR_SKYBOUND.baseAltitude+p.yCore*VR_SKYBOUND.metresPerAlt)/1000;
  // portal positions: where the centreline crosses the tower shaft radius
  const inT=m=>tab[m].rad<VR_SKYBOUND.towerRadius;
  let m0=Math.round(p.s0);while(m0<Math.round(p.s1)&&!inT(m0))m0++;
  let m1=Math.round(p.s1);while(m1>Math.round(p.s0)&&!inT(m1))m1--;
  p.sIn=m0;p.sOut=m1;p.inSamples=m1-m0+1;
 }
 const rotName=["STRATOSPHERE · LAUNCH DECK","OZONE BELT · APPROACH","STRATOSPHERE · UPPER HELIX","MESOSPHERE · ENTRY SPIRAL","MESOSPHERE · CORE APPROACH","NEAR-SPACE · ORBITAL CROWN"];
 const rotNameB=["STRATOSPHERE · LAUNCH DECK","OZONE BELT · EXIT SPIRAL","STRATOSPHERE · UPPER HELIX","MESOSPHERE · ENTRY SPIRAL","MESOSPHERE · EXIT SPIRAL","NEAR-SPACE · ORBITAL CROWN"];
 const zones=[];
 for(let rot=0;rot<TURNS;rot++){
  const r0=rot*L/TURNS,r1=(rot+1)*L/TURNS;
  const p=passages.find(q=>q.rot===rot);
  if(p){
   const t0=clamp(p.sIn-24,r0,r1),t1=clamp(p.sOut+24,r0,r1);
   zones.push({name:rotName[rot],s0:r0,s1:t0});
   zones.push({name:"MEGATOWER TRANSIT · "+p.name,s0:t0,s1:t1});
   zones.push({name:rotNameB[rot],s0:t1,s1:r1});
  }else zones.push({name:rotName[rot],s0:r0,s1:r1});
 }
 // summit zone: the last 260 m of rotation 6
 zones[zones.length-1].s1=L-260;
 zones.push({name:"ORBITAL CROWN · SUMMIT",s0:L-260,s1:L});
 // 12 checkpoints: evenly spaced, the 12th is the summit finish line
 const checkpoints=[];
 for(let i=1;i<=VR_SKYBOUND.checkpoints;i++){
  const s=L*i/VR_SKYBOUND.checkpoints,m=clamp(Math.round(s),0,L),p=tab[m];
  checkpoints.push({
   i,s:clamp(s,0,L-1),m,alt:(VR_SKYBOUND.baseAltitude+p.y*VR_SKYBOUND.metresPerAlt)/1000,
   x:p.x,y:p.y,z:p.z,h:p.h,finish:i===VR_SKYBOUND.checkpoints
  });
 }
 // summit = last table entry
 const summit={s:L,x:endX,y:tab[L].y,z:endZ};
 let maxG=0,maxK=0,minK=0;
 for(const p of tab){maxG=max(maxG,p.g);maxK=max(maxK,p.k);minK=min(minK,p.k);}
 return {
  index:VR_SKYBOUND_INDEX,L,tab,cmds,rotations,passages,zones,checkpoints,summit,
  climb,meanGrade:mean,maxGrade:maxG,maxK,minK,
  altAt:s=>VR_SKYBOUND.baseAltitude+yAt(clamp(s,0,L))*VR_SKYBOUND.metresPerAlt,
  end:{x:endX,z:endZ,h:endH,y:climb}
 };
}

/* Altitude in km at route distance s (12.0 -> 72.4). */
function vrSkyboundAltKm(s){
 const R=VR_SKYBOUND_ROUTE;if(!R)return 12;
 return R.altAt(s)/1000;
}
/* Zone name for the live-sector readout. */
function vrSkyboundZoneName(s){
 const R=VR_SKYBOUND_ROUTE;if(!R)return "SKYBOUND";
 const d=clamp(s,0,R.L);
 for(let i=0;i<R.zones.length;i++)if(d>=R.zones[i].s0&&d<R.zones[i].s1)return R.zones[i].name;
 return R.zones[R.zones.length-1].name;
}
/* Direct table evaluation with the banked road frame (no periodic wrap: the
   route is point-to-point, so s clamps to [0, L]). */
function vrSkyboundPoint(s,lateral=0,height=0){
 const R=VR_SKYBOUND_ROUTE;
 if(!R)return V(0,0,0);
 s=clamp(s,0,R.L);
 const i=Math.min(R.L-1,Math.floor(s)),t=s-i,a=R.tab[i],b=R.tab[i+1];
 const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=a.y+(b.y-a.y)*t;
 const h=a.h+(b.h-a.h)*t,bk=a.b+(b.b-a.b)*t;
 if(!bk)return V(x+cos(h)*lateral,y+height,z+sin(h)*lateral);
 const cb=cos(bk),sb=sin(bk);
 return V(
  x+cos(h)*lateral*cb-cos(h)*sb*height,
  y+height*cb-lateral*sb,
  z+sin(h)*lateral*cb-sin(h)*sb*height
 );
}
/* Which rotation / passage / checkpoint is at s (used by HUD + builders). */
function vrSkyboundAt(s){
 const R=VR_SKYBOUND_ROUTE;if(!R)return null;
 const d=clamp(s,0,R.L),m=clamp(Math.floor(d),0,R.L),p=R.tab[m];
 return{rot:clamp(Math.floor(d/(R.L/VR_SKYBOUND.turns)),0,VR_SKYBOUND.turns-1),pass:p.pass,rad:p.rad,inTower:p.inTower,altKm:(VR_SKYBOUND.baseAltitude+p.y*VR_SKYBOUND.metresPerAlt)/1000};
}
