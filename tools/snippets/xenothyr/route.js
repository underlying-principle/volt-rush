/* ======================= XENOTHYR — ROUTE (v14) =======================
   Circuit 14: XENOTHYR — THE ETERNAL MACHINE WORLD.
   A 11.6 km point-to-point interdimensional expedition across six connected
   districts of the Aethryn planetary machine:

     01 ARRIVAL EXPANSE         crystal plains under a ringed gas giant
     02 ENDLESS MEGACITY        ascendant spires and aerial traffic
     03 DIMENSIONAL COMPLEX     real 4D tesseract projections + 360-degree
                                road-frame inversion (Dimensional Fold)
     04 CELESTIAL OCEAN         suspended glass highway over an alien sea
     05 PLANETARY MACHINE CORE  full helical ascent around a gravity reactor
     06 GALACTIC OBSERVATORY    orbital rings and the expedition finish

   Unlike the 2D ribbon circuits, every 1 m sample stores a complete orthonormal
   3D frame (R, U, F). Banking follows curvature; the Dimensional Fold adds a
   full 2*pi roll around the tangent; the reactor helix is an exact circle of
   radius 170 m climbing 165 m over one full turn. point(), vrSurfaceFrame(),
   physics, camera, road ribbons, gates, gear and the minimap all consume the
   same baked frame table. */
const VR_XENO_INDEX=13;
const VR_XENO={
 index:13,
 name:"XENOTHYR",
 roadWidth:19,
 halfWidth:9.5,
 regions:6,
 checkpoints:18,
 climb:165,
 helixR:170,
 helixY0:225,
 helixClimb:165,
 maxSpeed:145,        // 522 km/h standard ceiling (Axiom-01)
 boostSpeed:179,      // 644.4 km/h quantum boost ceiling
 cornerG:3.0,         // predictive corner target before the 0.84 safety factor
 brake:10.5,          // envelope braking deceleration (m/s2)
 rollLen:420,         // Dimensional Fold length (one full 360-degree roll)
 phaseCost:22, shieldCost:25, gravityCost:18, echoCost:12,
 phaseDur:3.2, shieldDur:5, gravityDur:6, echoDur:3.5,
 phaseCd:9, shieldCd:14, gravityCd:11, echoCd:7,
 baseSpeedKmh:522, boostSpeedKmh:644.4,
 splitKey:"voltXenoSectorSplits1"
};
let VR_XENO_ROUTE=null;
const VR_XN_DEG=PI/180;

/* Region names + short subtitles for the district banner and HUD. */
const VR_XN_REGION_META=[
 {name:"ARRIVAL EXPANSE",short:"ARRIVAL EXPANSE",sub:"CRYSTAL PLAINS · RINGED GIANT",color:"#6fd8ff"},
 {name:"ENDLESS MEGACITY",short:"ENDLESS MEGACITY",sub:"ASCENDANT SPIRES · AETHRYN CIVILIZATION",color:"#ff7ad9"},
 {name:"DIMENSIONAL COMPLEX",short:"DIMENSIONAL COMPLEX",sub:"TESSERACT PROJECTIONS · DIMENSIONAL FOLD",color:"#b58cff"},
 {name:"CELESTIAL OCEAN",short:"CELESTIAL OCEAN",sub:"SUSPENDED HIGHWAY · RING HORIZON",color:"#45f2ff"},
 {name:"PLANETARY MACHINE CORE",short:"MACHINE CORE",sub:"GRAVITATIONAL REACTOR · HELICAL ASCENT",color:"#ffb45c"},
 {name:"GALACTIC OBSERVATORY",short:"GALACTIC OBSERVATORY",sub:"ORBITAL RINGS · EXPEDITION TERMINUS",color:"#ffe08a"}
];

/* Centripetal Catmull-Rom (open, extrapolated end tangents) sampled densely.
   Pure math so the same builder can be unit-tested outside the browser. */
function vrXnSplineDense(pts,step=2){
 const n=pts.length;
 const ext0=[2*pts[0][0]-pts[1][0],2*pts[0][1]-pts[1][1],2*pts[0][2]-pts[1][2]];
 const extN=[2*pts[n-1][0]-pts[n-2][0],2*pts[n-1][1]-pts[n-2][1],2*pts[n-1][2]-pts[n-2][2]];
 const P=[ext0,...pts,extN];
 const out=[];
 const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
 const lerp3=(a,b,wa,wb)=>[a[0]*wa+b[0]*wb,a[1]*wa+b[1]*wb,a[2]*wa+b[2]*wb];
 function evalSeg(p0,p1,p2,p3,u){
  const t0=0;
  const t1=t0+Math.sqrt(d(p0,p1));
  const t2=t1+Math.sqrt(d(p1,p2));
  const t3=t2+Math.sqrt(d(p2,p3));
  const t=t1+(t2-t1)*u;
  const A1=lerp3(p0,p1,(t1-t)/(t1-t0),(t-t0)/(t1-t0));
  const A2=lerp3(p1,p2,(t2-t)/(t2-t1),(t-t1)/(t2-t1));
  const A3=lerp3(p2,p3,(t3-t)/(t3-t2),(t-t2)/(t3-t2));
  const B1=lerp3(A1,A2,(t2-t)/(t2-t0),(t-t0)/(t2-t0));
  const B2=lerp3(A2,A3,(t3-t)/(t3-t1),(t-t1)/(t3-t1));
  return lerp3(B1,B2,(t2-t)/(t2-t1),(t-t1)/(t2-t1));
 }
 for(let i=0;i<n-1;i++){
  const p0=P[i],p1=P[i+1],p2=P[i+2],p3=P[i+3];
  const chord=d(p1,p2);
  const m=Math.max(8,Math.ceil(chord/step));
  for(let j=0;j<m;j++)out.push(evalSeg(p0,p1,p2,p3,j/m));
 }
 out.push(pts[n-1].slice());
 return out;
}

function vrXnBuildRoute(){
 const DEG=VR_XN_DEG;
 const cx=-280,cz=-5750,R=VR_XENO.helixR,hy0=VR_XENO.helixY0,hy1=VR_XENO.helixClimb;
 // ---- authored spline A: Arrival -> Megacity -> Dimensional -> Ocean -> Core approach
 const A=[
  [0,60,0],[0,64,-180],[-35,80,-380],[-125,104,-590],[-95,128,-820],[30,144,-980],[200,156,-1100],
  [350,174,-1220],[420,194,-1440],[330,212,-1680],[140,212,-1800],[-50,204,-1940],[-170,210,-2140],[-150,228,-2380],[30,242,-2510],
  [200,256,-2620],[350,268,-2820],[320,276,-3060],[150,280,-3210],[-30,274,-3370],[-75,260,-3600],[60,246,-3760],
  [240,232,-3890],[380,220,-4140],[310,208,-4400],[115,202,-4570],[-90,202,-4730],[-275,204,-4910],[-420,208,-5090],
  // Core approach: sweep west, then a 230 m radius arc from -Z to +X at the reactor north gate.
  [-550,210,-5280],[-625,213,-5480],[-632,216,-5620],
  [-630,217,-5690],[-622.2,218,-5749.5],[-599.2,219.5,-5805],[-562.6,221,-5852.6],[-515,222.5,-5889.2],[-459.5,224,-5912.2],[-400,224.7,-5920],[-345,224.9,-5920],
  // final straight into the reactor north gate, tangent +X
  [-280,225,-5920]
 ];
 // ---- authored spline B: reactor exit -> Galactic Observatory finish
 const B=[
  [-280,390,-5920],[-160,396,-5920],[-30,405,-5960],[90,416,-6060],[180,426,-6220],
  [180,442,-6450],[20,458,-6640],[-150,472,-6850],[-120,486,-7110],[60,496,-7270],[240,492,-7400],[360,480,-7620],[330,470,-7860],[170,462,-8030]
 ];
 const dA=vrXnSplineDense(A,2);
 const dB=vrXnSplineDense(B,2);
 const dH=[];
 const HN=720;
 for(let k=0;k<=HN;k++){
  const t=k/HN,a=(-90+360*t)*DEG;
  dH.push([cx+R*Math.cos(a),hy0+hy1*t,cz+R*Math.sin(a)]);
 }
 // stitch dense polyline
 const dense=[];
 const pushDense=p=>{
  if(!dense.length||Math.hypot(p[0]-dense[dense.length-1][0],p[1]-dense[dense.length-1][1],p[2]-dense[dense.length-1][2])>1e-4)dense.push(p);
 };
 for(const p of dA)pushDense(p);
 for(const p of dH)pushDense(p);
 for(const p of dB)pushDense(p);
 // integrate arc length
 let cum=0;
 const arc=[];
 for(let i=0;i<dense.length;i++){
  if(i>0)cum+=Math.hypot(dense[i][0]-dense[i-1][0],dense[i][1]-dense[i-1][1],dense[i][2]-dense[i-1][2]);
  arc.push(cum);
 }
 const L=Math.floor(cum);
 // resample at 1 m
 const pos=new Array(L+1);
 let di=0;
 for(let m=0;m<=L;m++){
  const s=m;
  while(di<arc.length-2&&arc[di+1]<s)di++;
  const a=dense[di],b=dense[Math.min(dense.length-1,di+1)];
  const den=arc[di+1]-arc[di];
  const t=den>1e-9?clamp((s-arc[di])/den,0,1):0;
  pos[m]=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
 }
 // tangent frame (central difference +/-2 m)
 const Fx=new Float32Array(L+1),Fy=new Float32Array(L+1),Fz=new Float32Array(L+1);
 const H=new Float32Array(L+1),G=new Float32Array(L+1);
 for(let m=0;m<=L;m++){
  const a=pos[Math.max(0,m-2)],b=pos[Math.min(L,m+2)];
  let x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
  const len=Math.hypot(x,y,z)||1;
  x/=len;y/=len;z/=len;
  Fx[m]=x;Fy[m]=y;Fz[m]=z;
  H[m]=Math.atan2(x,-z);
  G[m]=y/Math.max(1e-5,Math.hypot(x,z));
 }
 // curvature (unwrapped heading derivative over +/-3 m), then gentle smoothing
 const Kraw=new Float32Array(L+1),Ks=new Float32Array(L+1),Ktmp=new Float32Array(L+1);
 for(let m=0;m<=L;m++){
  const i0=Math.max(0,m-3),i1=Math.min(L,m+3);
  let dh=H[i1]-H[i0];
  while(dh>PI)dh-=TAU;
  while(dh<-PI)dh+=TAU;
  Kraw[m]=dh/Math.max(1,i1-i0);
 }
 for(let pass=0;pass<2;pass++){
  for(let m=0;m<=L;m++){
   let sum=0,wsum=0;
   for(let d=-2;d<=2;d++){const j=clamp(m+d,0,L),w=1-Math.abs(d)*.22;sum+=Kraw[j]*w;wsum+=w;}
   Ktmp[m]=sum/wsum;
  }
  Kraw.set(Ktmp);
 }
 Ks.set(Kraw);
 // metadata: region boundaries from the authored landmark points
 const findNear=(x,y,z)=>{
  let best=0,bd=1e18;
  for(let m=0;m<=L;m++){
   const p=pos[m],d=(p[0]-x)*(p[0]-x)+(p[1]-y)*(p[1]-y)+(p[2]-z)*(p[2]-z);
   if(d<bd){bd=d;best=m;}
  }
  return best;
 };
 const regionEnds=[
  findNear(200,156,-1100),
  findNear(30,242,-2510),
  findNear(60,246,-3760),
  findNear(-420,208,-5090),
  findNear(180,426,-6220),
  L
 ];
 const regions=[];
 let rs0=0;
 for(let r=0;r<6;r++){
  const s1=clamp(regionEnds[r],rs0+40,L);
  regions.push({i:r,name:VR_XN_REGION_META[r].name,short:VR_XN_REGION_META[r].short||VR_XN_REGION_META[r].name,sub:VR_XN_REGION_META[r].sub,color:VR_XN_REGION_META[r].color,s0:rs0,s1:r===5?L:s1});
  rs0=s1;
 }
 regions[5].s1=L;
 const r3=regions[2];
 const rollS0=Math.round(r3.s0+(r3.s1-r3.s0)*.42);
 const rollS1=Math.min(r3.s1-40,rollS0+VR_XENO.rollLen);
 const helixS0=findNear(cx,hy0,cz-R);
 const helixS1=findNear(cx,hy0+hy1,cz-R);
 // bank: curvature following with Hann smoothing (zero-lag, sign-correct)
 const bankRaw=new Float32Array(L+1),bank=new Float32Array(L+1);
 for(let m=0;m<=L;m++)bankRaw[m]=clamp(Ks[m]*78,-.34,.34);
 {
  const HW=36;
  for(let m=0;m<=L;m++){
   let sum=0,wsum=0;
   for(let d=-HW;d<=HW;d++){
    const j=clamp(m+d,0,L),w=.5*(1+cos(PI*d/HW));
    sum+=bankRaw[j]*w;wsum+=w;
   }
   bank[m]=sum/wsum;
  }
 }
 const rollExtra=new Float32Array(L+1);
 for(let m=0;m<=L;m++){
  if(m<=rollS0)rollExtra[m]=0;
  else if(m>=rollS1)rollExtra[m]=TAU;
  else{
   const u=clamp((m-rollS0)/(rollS1-rollS0),0,1);
   rollExtra[m]=TAU*u*u*u*(u*(u*6-15)+10);
  }
 }
 // complete frames
 const tab=new Array(L+1);
 for(let m=0;m<=L;m++){
  const p=pos[m],h=H[m],g=G[m],k=Ks[m],b=bank[m],ro=rollExtra[m];
  const ch=cos(h),sh=sin(h);
  const r0x=ch,r0y=0,r0z=sh;
  const fx=Fx[m],fy=Fy[m],fz=Fz[m];
  // U0 = R0 x F
  const u0x=-sh*fy,u0y=sh*fx-ch*fz,u0z=ch*fy;
  const tot=b+ro,cb=cos(tot),sb=sin(tot);
  tab[m]={
   x:p[0],y:p[1],z:p[2],h,g,k,b,roll:ro,bt:tot,
   fx,fy,fz,
   rx:r0x*cb-u0x*sb,ry:r0y*cb-u0y*sb,rz:r0z*cb-u0z*sb,
   ux:u0x*cb+r0x*sb,uy:u0y*cb+r0y*sb,uz:u0z*cb+r0z*sb,
   region:0,zone:0
  };
 }
 // zones: live-sector granularity inside each district
 const zoneDefs=[];
 const addZ=(region,name,a,b)=>{if(b>a+.5)zoneDefs.push({region,name,s0:a,s1:b});};
 const r1=regions[0],r2=regions[1],r4=regions[3],r5=regions[4],r6=regions[5];
 addZ(0,"COSMIC TWILIGHT",r1.s0,r1.s0+(r1.s1-r1.s0)*.52);
 addZ(0,"CRYSTAL EXPANSE",r1.s0+(r1.s1-r1.s0)*.52,r1.s1);
 addZ(1,"AETHRYN MEGACITY",r2.s0,r2.s0+(r2.s1-r2.s0)*.55);
 addZ(1,"ASCENDANT SPIRES",r2.s0+(r2.s1-r2.s0)*.55,r2.s1);
 addZ(2,"QUANTUM DISTRICT",r3.s0,rollS0);
 addZ(2,"DIMENSIONAL FOLD",rollS0,rollS1);
 addZ(2,"FRACTAL GATES",rollS1,r3.s1);
 addZ(3,"RING HORIZON",r4.s0,r4.s0+(r4.s1-r4.s0)*.45);
 addZ(3,"CELESTIAL OCEAN",r4.s0+(r4.s1-r4.s0)*.45,r4.s1);
 addZ(4,"GRAVITY APPROACH",r5.s0,max(r5.s0+10,helixS0-120));
 addZ(4,"THE CELESTIAL ENGINE",max(r5.s0+10,helixS0-120),min(r5.s1-10,helixS1+120));
 addZ(4,"REACTOR EXIT",min(r5.s1-10,helixS1+120),r5.s1);
 addZ(5,"ORBITAL TRANSFER NEXUS",r6.s0,r6.s0+(r6.s1-r6.s0)*.42);
 addZ(5,"GALACTIC OBSERVATORY",r6.s0+(r6.s1-r6.s0)*.42,r6.s1);
 // make zones strictly contiguous
 let zc=0;
 for(let i=0;i<zoneDefs.length;i++){
  zoneDefs[i].s0=zc;
  zoneDefs[i].s1=i===zoneDefs.length-1?L:clamp(zoneDefs[i].s1,zoneDefs[i].s0+1,L);
  zc=zoneDefs[i].s1;
 }
 zoneDefs[zoneDefs.length-1].s1=L;
 const regionAt=s=>{
  const d=clamp(s,0,L);
  for(let i=0;i<regions.length;i++)if(d<regions[i].s1||i===regions.length-1)return i;
  return 5;
 };
 const zoneAt=s=>{
  const d=clamp(s,0,L);
  for(let i=0;i<zoneDefs.length;i++)if(d<zoneDefs[i].s1||i===zoneDefs.length-1)return i;
  return zoneDefs.length-1;
 };
 for(let m=0;m<=L;m++){tab[m].region=regionAt(m);tab[m].zone=zoneAt(m);}
 // checkpoints: 18 evenly spaced gates, the 18th is the finish line
 const checkpoints=[];
 for(let i=1;i<=VR_XENO.checkpoints;i++){
  const s=min(L-1.2,L*i/VR_XENO.checkpoints),m=clamp(Math.round(s),0,L),p=tab[m];
  checkpoints.push({
   i,s,m,x:p.x,y:p.y,z:p.z,h:p.h,
   region:p.region,zone:zoneDefs[p.zone].name,
   finish:i===VR_XENO.checkpoints
  });
 }
 // phase gateways: placed before a mandatory checkpoint, exit always lands before it
 const phaseDefs=[[2000,200],[3450,180],[4600,210],[6850,170],[9850,230]];
 const phaseGates=phaseDefs.map((q,id)=>{
  const s=q[0];let skip=q[1];
  const nextCp=checkpoints.find(c=>c.s>s+40);
  const limitS=nextCp?nextCp.s-32:L-30;
  if(s+skip>limitS)skip=max(60,limitS-s);
  const exitS=min(L-8,s+skip);
  const p=tab[clamp(Math.round(s),0,L)];
  return {id,s,skip,exitS,x:p.x,y:p.y,z:p.z,h:p.h,region:p.region,zone:zoneDefs[p.zone].name,used:false};
 });
 // predictive corner-speed envelope (backward pass)
 const env=new Float32Array(L+1);
 const aLat=9.81*VR_XENO.cornerG*.84;
 for(let m=0;m<=L;m++){
  const kk=Math.abs(Ks[m]);
  const vmax=kk>2e-4?Math.sqrt(aLat/kk):VR_XENO.boostSpeed;
  env[m]=min(VR_XENO.boostSpeed,vmax);
 }
 for(let m=L-1;m>=0;m--){
  const nxt=Math.sqrt(env[m+1]*env[m+1]+2*VR_XENO.brake);
  if(nxt<env[m])env[m]=nxt;
 }
 // statistics
 let maxGrade=-9,minGrade=9,maxK=0,minK=0,maxBank=0;
 for(let m=0;m<=L;m++){
  maxGrade=max(maxGrade,tab[m].g);minGrade=min(minGrade,tab[m].g);
  maxK=max(maxK,tab[m].k);minK=min(minK,tab[m].k);
  maxBank=max(maxBank,abs(tab[m].b));
 }
 const core={cx,cy:(hy0+hy0+hy1)*.5,cz,R,y0:hy0,y1:hy0+hy1,s0:helixS0,s1:helixS1,climb:hy1};
 const roll={s0:rollS0,s1:rollS1,len:rollS1-rollS0,turns:1};
 return {
  index:VR_XENO_INDEX,L,tab,regions,zones:zoneDefs,checkpoints,phaseGates,core,roll,
  climb:tab[L].y-tab[0].y,meanGrade:(tab[L].y-tab[0].y)/L,maxGrade,minGrade,maxK,minK,maxBank,
  envelope:env,regionAt,zoneAt,
  end:{x:tab[L].x,y:tab[L].y,z:tab[L].z,h:tab[L].h}
 };
}

/* ---------- accessors ---------- */
function vrXnRoute(){if(!VR_XENO_ROUTE)VR_XENO_ROUTE=vrXnBuildRoute();return VR_XENO_ROUTE;}
function vrXnRegionIndexAt(s){return vrXnRoute().regionAt(s);}
function vrXnZoneIndexAt(s){return vrXnRoute().zoneAt(s);}
function vrXnRegionName(s){return vrXnRoute().regions[vrXnRegionIndexAt(s)].name;}
function vrXnZoneName(s){const R=vrXnRoute();return R.zones[R.zoneAt(s)].name;}
function vrXnCoreAt(s){return s>=vrXnRoute().core.s0-15&&s<=vrXnRoute().core.s1+15;}
function vrXnHelixAt(s){const R=vrXnRoute();return s>=R.core.s0&&s<=R.core.s1;}
function vrXnRollAt(s){const R=vrXnRoute();return s>=R.roll.s0&&s<=R.roll.s1;}
function vrXnRollWeight(s){
 const R=vrXnRoute();
 if(s<=R.roll.s0-6||s>=R.roll.s1+6)return 0;
 const a=clamp((s-(R.roll.s0-6))/12,0,1),b=clamp(((R.roll.s1+6)-s)/12,0,1);
 return a*b;
}
function vrXnEnvelopeAt(s){const R=vrXnRoute();return R.envelope[clamp(Math.round(s),0,R.L)];}
function vrXnEnvelopeQuery(s,v){
 const R=vrXnRoute();
 const i=clamp(Math.round(s),0,R.L);
 const target=R.envelope[i];
 const kmh=target*3.6;
 let cue="ON TARGET";
 if(v>target*1.14)cue="BRAKE NOW";
 else if(v>target*1.035)cue="EASE OFF";
 return{target,kmh,cue,index:i};
}

/* Direct frame-table evaluation. s clamps to [0,L] (point-to-point expedition). */
function vrXnPoint(s,lateral=0,height=0){
 const R=VR_XENO_ROUTE;
 if(!R)return V(0,0,0);
 s=clamp(s,0,R.L);
 const i=min(R.L-1,Math.floor(s)),t=s-i,a=R.tab[i],b=R.tab[i+1]||a;
 const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,z=a.z+(b.z-a.z)*t;
 // interpolate the full frame, then re-orthonormalise (cheap, exact enough at 1 m)
 let fx=a.fx+(b.fx-a.fx)*t,fy=a.fy+(b.fy-a.fy)*t,fz=a.fz+(b.fz-a.fz)*t;
 let fl=Math.hypot(fx,fy,fz)||1;fx/=fl;fy/=fl;fz/=fl;
 let rx=a.rx+(b.rx-a.rx)*t,ry=a.ry+(b.ry-a.ry)*t,rz=a.rz+(b.rz-a.rz)*t;
 const rd=rx*fx+ry*fy+rz*fz;rx-=fx*rd;ry-=fy*rd;rz-=fz*rd;
 let rl=Math.hypot(rx,ry,rz)||1;rx/=rl;ry/=rl;rz/=rl;
 // U = R x F
 const ux=ry*fz-rz*fy,uy=rz*fx-rx*fz,uz=rx*fy-ry*fx;
 return V(x+rx*lateral+ux*height,y+ry*lateral+uy*height,z+rz*lateral+uz*height);
}
function vrXnFrame(s){
 const R=VR_XENO_ROUTE;
 if(!R)return{F:V(0,0,-1),R:V(1,0,0),U:V(0,1,0),pitch:0,roll:0,heading:0,grade:0,bank:0};
 s=clamp(s,0,R.L);
 const i=min(R.L-1,Math.floor(s)),t=s-i,a=R.tab[i],b=R.tab[i+1]||a;
 const F=V(a.fx+(b.fx-a.fx)*t,a.fy+(b.fy-a.fy)*t,a.fz+(b.fz-a.fz)*t).normalize();
 const Rv=V(a.rx+(b.rx-a.rx)*t,a.ry+(b.ry-a.ry)*t,a.rz+(b.rz-a.rz)*t);
 Rv.addScaledVector(F,-Rv.dot(F)).normalize();
 const U=new T.Vector3().crossVectors(Rv,F).normalize();
 return{F,R:Rv,U,pitch:Math.atan(a.g+(b.g-a.g)*t),roll:a.bt+(b.bt-a.bt)*t,heading:a.h+(b.h-a.h)*t,grade:a.g+(b.g-a.g)*t,bank:a.b+(b.b-a.b)*t};
}
/* Neutral (unbanked, unrolled) frame for the circular Dimensional Fold tube. */
function vrXnNeutralFrame(s){
 const R=VR_XENO_ROUTE;
 if(!R)return{F:V(0,0,-1),R:V(1,0,0),U:V(0,1,0),h:0,g:0};
 s=clamp(s,0,R.L);
 const i=min(R.L-1,Math.floor(s)),t=s-i,a=R.tab[i],b=R.tab[i+1]||a;
 const h=a.h+(b.h-a.h)*t,g=a.g+(b.g-a.g)*t,ch=cos(h),sh=sin(h),cp=cos(Math.atan(g)),sp=sin(Math.atan(g));
 const F=V(sh*cp,sp,-ch*cp),Rv=V(ch,0,sh),U=new T.Vector3().crossVectors(Rv,F).normalize();
 return{F,R:Rv,U,h,g};
}
function vrXnNeutralPoint(s,lateral=0,height=0){
 const f=vrXnNeutralFrame(s),p=vrXnPoint(s,0,0);
 return V(p.x+f.R.x*lateral+f.U.x*height,p.y+f.R.y*lateral+f.U.y*height,p.z+f.R.z*lateral+f.U.z*height);
}
function vrXnNeutralMatrix(s,lateral=0,height=0){
 const f=vrXnNeutralFrame(s),p=vrXnNeutralPoint(s,lateral,height);
 const m=new T.Matrix4().makeBasis(f.R.clone(),f.U.clone(),f.F.clone().negate());
 m.setPosition(p);
 return m;
}
function vrXnAltKm(s){
 const R=vrXnRoute();
 const p=R.tab[clamp(Math.round(s),0,R.L)];
 // theatrical Aethryn altitude readout: arrival plain 0.0 km -> observatory 128.4 km
 return 128.4*clamp(s/R.L,0,1)+(p.y-60)*.018;
}
