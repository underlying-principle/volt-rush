/* ================ BLACKOUT PROTOCOL — CIRCUIT 05 EXPANSION ================
   The original Midnight District lap is untouched up to VR_MD_A. There the
   road peels off the home straight and rejoins it at VR_MD_B:
     THE SUMP            flooded storm drains, ghost metro, turbine hall (-72 m)
     SPAGHETTI JUNCTION  zigzag weave, self-crossing cloverleaf, stacked highways
     STORMCROWN          rooftop run, Needle double helix, skyline leap (+195 m)
     NEON DIVE           cable corkscrew, zigzag descent, night market
   Route is read through heading/elevation/curvature/grade/bank/width, so
   physics, rivals, minimap and camera follow it automatically. */
const VR_MD_A=4060,VR_MD_B=4170,VR_MD_BASE=4200;
let VR_MD=null,vrMd=null;

function vrMdOn(){return trackIndex===4&&!!VR_MD;}
function vrMdD(s){
 if(!vrMdOn())return -1;
 const d=mod(s,track.length)-VR_MD_A;
 return d>=0&&d<VR_MD.E?d:-1;
}
function vrMdIn(s){return vrMdD(s)>=0;}
function vrMdOrig(s){
 const q=mod(s,track.length);
 return q<VR_MD_A?q:q-VR_MD.E+(VR_MD_B-VR_MD_A);
}
function vrMdVal(d,key){
 const i=Math.floor(d),t=d-i,a=VR_MD.tab[i],b=VR_MD.tab[i+1]||a;
 return a[key]+(b[key]-a[key])*t;
}

/* Turtle route. Arc degrees: positive = right. */
function vrMdBuild(){
 VR_MD=null;
 const S=(n,len)=>({n,len,a:0}),R=(n,r,deg)=>({n,len:r*Math.abs(deg)*PI/180,a:deg*PI/180});
 const zig=(n,r,deg)=>[R(n,r,-deg),R(n,r,deg),R(n,r,deg),R(n,r,-deg)];
 const cmds=[
  R("fork",90,-90),S("gate",250),...zig("drain",120,30),S("sump",80),R("pump",90,90),
  S("station",260),R("stin",90,-90),S("culv",60),R("turbine",80,-90),S("climb",220),R("jin",80,90),
  ...zig("weave",100,35),R("clover",75,-270),S("over",160),R("jtwo",70,-90),S("skin",200),
  R("crown",110,-90),S("roof",360),R("needle",95,-720),S("gap",300),R("skt",110,-90),
  S("cloudline",420),...zig("dive",120,30),R("neon",90,-90),S("market",260),R("mk",80,90),
  S("home",580),R("merge",80,-90)
 ];
 const trace=()=>{
  let x=0,f=0,h=0;
  for(const c of cmds){
   const n=Math.max(1,Math.ceil(c.len));
   for(let i=0;i<n;i++){const m=h+c.a*(i+.5)/n,ds=c.len/n;x+=sin(m)*ds;f+=cos(m)*ds;}
   h+=c.a;
  }
  return{x,f};
 };
 /* Exact closure: "home" runs east, "market" runs north. */
 const home=cmds.find(c=>c.n==="home"),market=cmds.find(c=>c.n==="market");
 for(let pass=0;pass<2;pass++){
  const e=trace();
  home.len=Math.max(60,home.len-e.x);
  market.len=Math.max(60,market.len+((VR_MD_B-VR_MD_A)-e.f));
 }
 let total=0;
 const marks={};
 for(const c of cmds){
  c.s0=total;total+=c.len;c.s1=total;
  if(marks[c.n])marks[c.n].s1=c.s1;else marks[c.n]={s0:c.s0,s1:c.s1};
 }
 const E=Math.round(total),k=total/E;
 for(const n in marks){marks[n].s0/=k;marks[n].s1/=k;}

 /* Altitude story, metres relative to the home straight. */
 const keys=[[0,0]];
 for(const [n,y] of [["fork",-3],["gate",-11],["drain",-55],["sump",-68],["pump",-72],["station",-72],["stin",-70],
  ["culv",-68],["turbine",-62],["climb",-20],["jin",-6],["weave",18],["clover",54],["over",64],["jtwo",74],["skin",112],
  ["crown",138],["roof",150],["needle",196],["gap",184],["skt",172],["cloudline",124],["dive",58],["neon",32],
  ["market",9],["mk",6],["home",4]])keys.push([marks[n].s1,y]);
 keys.push([E,0]);
 const raw=new Float32Array(E+1);
 for(let m=0,i=0;m<=E;m++){
  while(i<keys.length-2&&m>keys[i+1][0])i++;
  const a=keys[i],b=keys[i+1];
  raw[m]=lerp(a[1],b[1],clamp((m-a[0])/max(1,b[0]-a[0]),0,1));
 }
 const smoothArr=(src,w)=>{
  const out=new Float32Array(src.length),n=src.length-1,at=i=>src[clamp(i,0,n)];
  let sum=0;
  for(let i=-w;i<=w;i++)sum+=at(i);
  for(let m=0;m<=n;m++){out[m]=sum/(2*w+1);sum+=at(m+w+1)-at(m-w);}
  return out;
 };
 const ys=smoothArr(smoothArr(raw,24),24);
 const hA=heading(VR_MD_A),yA=elevation(VR_MD_A),yB=elevation(VR_MD_B);
 const rawH=new Float32Array(E+1),rawK=new Float32Array(E+1);
 let ci=0,hBefore=0;
 for(let m=0;m<=E;m++){
  const s=m*k;
  while(ci<cmds.length-1&&s>cmds[ci].s1){hBefore+=cmds[ci].a;ci++;}
  const c=cmds[ci],u=c.len?clamp((s-c.s0)/c.len,0,1):0;
  rawH[m]=hA+hBefore+c.a*u;
  rawK[m]=c.len?c.a/c.len:0;
 }
 const hs=smoothArr(rawH,9),ks=smoothArr(rawK,9),tab=[];
 for(let m=0;m<=E;m++){
  const end=min(m,E-m),ramp=vrSmoothstep(clamp(end/60,0,1));
  const wide=(m>marks.station.s0&&m<marks.station.s1)||(m>marks.roof.s0&&m<marks.roof.s1)||(m>marks.home.s0&&m<marks.home.s1);
  tab.push({
   h:lerp(rawH[m],hs[m],vrSmoothstep(clamp(end/14,0,1))),
   k:ks[m],
   y:ys[m]*vrSmoothstep(clamp(end/40,0,1))+lerp(yA,yB,m/E),
   g:0,
   b:clamp(ks[m]*11,-.2,.2)*ramp,
   w:lerp(9,wide?11.8:10.8,ramp)
  });
 }
 for(let m=0;m<=E;m++){
  const a=tab[Math.max(0,m-1)],b=tab[Math.min(E,m+1)];
  tab[m].g=(b.y-a.y)/((m>0&&m<E)?2:1);
 }
 VR_MD={E,tab,marks,total:VR_MD_BASE-(VR_MD_B-VR_MD_A)+E};
 track.length=VR_MD.total;
}

function vrMdRange(name,pad0=0,pad1=0){
 const m=VR_MD.marks[name];
 return{s0:VR_MD_A+m.s0+pad0,s1:VR_MD_A+m.s1-pad1};
}
function vrMdAt(name,f){const r=vrMdRange(name);return lerp(r.s0,r.s1,f);}
const VR_MD_DISTRICTS=[
 ["gate","BLACKOUT GATE","#ff4fa0"],["sump","THE SUMP · STORM DRAINS","#3dffd2"],["station","GHOST METRO","#ffc14a"],
 ["turbine","TURBINE HALL","#3dffd2"],["climb","SURFACE BREACH","#7dd8ff"],["jtwo","SPAGHETTI JUNCTION","#ff6a3d"],
 ["roof","STORMCROWN ROOFTOPS","#c59bff"],["needle","THE NEEDLE · DOUBLE HELIX","#ff4fa0"],["skt","SKYLINE LEAP","#c59bff"],
 ["cloudline","CABLE CORKSCREW","#7dd8ff"],["neon","NEON DIVE","#ff4fa0"],["mk","NIGHT MARKET","#ffc14a"],["merge","LAST TRAIN HOME","#3dffd2"]];
function vrMdDistrict(s){
 const d=vrMdD(s);
 if(d<0)return null;
 return VR_MD_DISTRICTS.find(x=>d<VR_MD.marks[x[0]].s1)||VR_MD_DISTRICTS[VR_MD_DISTRICTS.length-1];
}
function vrMdZoneName(s){return vrMdDistrict(s)[1];}

/* ------------------------------ SET PIECES ------------------------------ */
function vrMdPlanStunts(){
 const barrel=(name,lead,side)=>{
  const s0=vrMdRange(name).s0+lead;
  vrZones.push({kind:"barrel",s0,s1:s0+14,len:14,side,land:s0+110});
 };
 const ramp=(name,lead,height,top=150)=>{
  const r=vrMdRange(name),s0=r.s0+lead,s1=s0+44,room=r.s1-s1-12,t=room/top,vy=Math.min(24,13*t-height/t);
  if(vy<8)return;
  const tf=(vy+Math.sqrt(vy*vy+52*height))/26;
  vrZones.push({kind:"ramp",s0,s1,len:44,height,vyMax:vy,land:s1+top*tf+10});
 };
 barrel("station",175,-1);
 barrel("skin",70,1);
 barrel("roof",90,1);
 barrel("roof",230,-1);
 barrel("market",60,-1);
 ramp("gap",20,6.2,150);
 ramp("home",40,5.4,150);
 const c=vrMdRange("cloudline",40);
 vrZones.push({kind:"corkscrew",s0:c.s0,s1:c.s0+160,len:160,dir:1,helixA:-1,lift:12,maxBank:24,narrow:.86,narrowSpan:24});
 const w=vrMdRange("skt",8,8);
 vrZones.push({kind:"bank",s0:w.s0,s1:w.s1,len:w.s1-w.s0,maxBank:52,lift:6.5,bankSign:-1});
 const h=vrMdRange("home");
 if(h.s1-h.s0>540)vrZones.push({kind:"loop",s0:h.s0+430,s1:h.s0+520,len:90,dir:1,loopA:-1,loopScale:.7,narrow:.46,narrowSpan:16});
}
function vrMdPlanSplit(){
 for(const [n,f0,f1,side] of [["crown",.08,.92,-1],["cloudline",.48,.82,1]]){
  const r=vrMdRange(n),s0=lerp(r.s0,r.s1,f0),s1=lerp(r.s0,r.s1,f1);
  vrSplits.push({kind:"split",s0,s1,len:s1-s0,extra:4.4,side,shortcut:true});
 }
}
function vrMdPlanGear(){
 const free=s=>!vrZoneAt(s)&&!vrSplitAt(s);
 const push=(type,list,extra)=>{for(const [n,f,x] of list){const s=vrMdAt(n,f);if(free(s))vrGear.push({type,s,x,cd:0,active:true,alive:true,timer:0,...extra});}};
 push("pad",[["gate",.55,0],["sump",.6,-4],["station",.55,-4],["climb",.3,0],["skin",.1,0],["crown",.8,0],["gap",.02,0],["cloudline",.92,0],["neon",.9,0],["home",.02,0]],{w:6.4});
 push("nitro",[["drain",.25,3],["drain",.75,-3],["pump",.5,0],["station",.25,5],["turbine",.5,0],["climb",.65,-3],["weave",.2,3],["weave",.7,-3],["clover",.35,3],["clover",.7,-3],["jtwo",.5,0],["roof",.45,5],["needle",.15,-3],["needle",.4,3],["needle",.65,-3],["needle",.9,3],["skt",.5,0],["dive",.5,3],["market",.8,-4],["home",.65,4]],{});
 push("smash",[["gate",.85,4],["culv",.5,-3.5],["jtwo",.1,3],["market",.45,3.5],["mk",.5,-3]],{w:3.5});
}

/* ----------------------------- UNDERCITY PIT ----------------------------- */
const VR_MD_PIT={x0:-1055,x1:-322,z0:-445,z1:112};
function vrMdInPit(x,z,pad=0){
 const P=VR_MD_PIT;
 return vrMdOn()&&x>P.x0-pad&&x<P.x1+pad&&z>P.z0-pad&&z<P.z1+pad;
}
/* The city floor, with the storm-drain excavation cut out of it. */
function vrMdGround(floorY,cx,cz){
 const P=VR_MD_PIT,shape=new T.Shape([new T.Vector2(cx-2600,-cz-2600),new T.Vector2(cx+2600,-cz-2600),new T.Vector2(cx+2600,-cz+2600),new T.Vector2(cx-2600,-cz+2600)]);
 shape.holes.push(new T.Path([new T.Vector2(P.x0,-P.z0),new T.Vector2(P.x1,-P.z0),new T.Vector2(P.x1,-P.z1),new T.Vector2(P.x0,-P.z1)]));
 const floor=addMesh(world,new T.ShapeGeometry(shape),standard(0x10182b,.68,.16),0,floorY,0);
 floor.rotation.x=-PI/2;
 VR_MD.floorY=floorY;
}

/* ------------------------------ SHORTCUTS -------------------------------- */
function vrMdShortcuts(){
 const make=(name,label,from,to,side,arc,color)=>{
  const w=roadHalfWidth(from);
  const A=point(from,side*w*.62,.05),B=point(to,0,.05);
  const fa=point(from+8,side*w*.62,.05).sub(A).setY(0).normalize(),fb=point(to+8,0,.05).sub(B).setY(0).normalize();
  const reach=max(40,A.distanceTo(B)*.42);
  const P1=A.clone().addScaledVector(fa,reach),P2=B.clone().addScaledVector(fb,-reach);
  P1.y=A.y+arc;P2.y=B.y+arc;
  const curve=new T.CubicBezierCurve3(A,P1,P2,B);
  const L=track.length;
  return{name,label,from,to,side,curve,color,len:curve.getLength(),skip:mod(to-from,L)};
 };
 return [
  make("maint","MAINTENANCE PIPE",vrMdAt("sump",.15),vrMdAt("station",.45),1,1,0x3dffd2),
  make("clover","MAG-LIFT CLOVER CUT",vrMdAt("weave",.82),vrMdAt("over",.08),1,9,0xff6a3d),
  make("billboard","BILLBOARD SMASH LEAP",vrMdAt("cloudline",.88),vrMdAt("market",.12),-1,16,0xff4fa0)
 ];
}

/* ------------------------------- WORLD ----------------------------------- */
function vrMdBuildWorld(){
 const rng=seeded(50505),E=VR_MD.E,M=VR_MD.marks,low=quality===1||softwareGL;
 const floorY=VR_MD.floorY??-16,PIT=-92;
 const group=new T.Group();group.name="blackout-protocol";world.add(group);
 const fx=vrMd={group,time:0,cars:[],trains:[],fans:[],haulers:[],falls:[],paths:[],branches:vrMdShortcuts(),district:"",flash:0,nextBolt:2};

 const road=[];
 for(let s=0;s<track.length;s+=5){const p=point(s,0,0);road.push({x:p.x,y:p.y,z:p.z,s});}
 for(const b of fx.branches)for(let i=0;i<=30;i++){const p=b.curve.getPointAt(i/30);road.push({x:p.x,y:p.y,z:p.z,s:-1});}
 const grid=new Map();
 for(const p of road){const k=Math.floor(p.x/64)+"_"+Math.floor(p.z/64);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(p);}
 /* true when no racing line comes within r (plan view) between lowY and highY */
 const clear=(x,z,r,lowY=-1e9,highY=1e9)=>{
  const gx=Math.floor(x/64),gz=Math.floor(z/64),n=Math.ceil(r/64);
  for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++)for(const p of grid.get((gx+i)+"_"+(gz+j))||[])
   if(p.y>lowY&&p.y<highY&&(p.x-x)**2+(p.z-z)**2<r*r)return false;
  return true;
 };

 /* true when a point sits on / beside the main carriageway or a shortcut */
 const nearMain=(p,margin)=>{
  const gx=Math.floor(p.x/64),gz=Math.floor(p.z/64);
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const q of grid.get((gx+i)+"_"+(gz+j))||[])
   if(q.s>=0&&abs(q.y-p.y)<6&&(q.x-p.x)**2+(q.z-p.z)**2<(roadHalfWidth(q.s)+margin)**2)return true;
  return false;
 };
 const branchPts=fx.branches.flatMap(b=>b.curve.getSpacedPoints(Math.ceil(b.len/4)));
 const nearBranch=p=>branchPts.some(q=>abs(q.y+2-p.y)<9&&(q.x-p.x)**2+(q.z-p.z)**2<49);
 const batch=()=>({p:[],c:[],idx:[]});
 const col=new T.Color();
 const vert=(g,v,c)=>{col.set(c);g.p.push(v.x,v.y,v.z);g.c.push(col.r,col.g,col.b);return g.p.length/3-1;};
 const quad=(g,a,b,c,d,color)=>{const i=vert(g,a,color);vert(g,b,color);vert(g,c,color);vert(g,d,color);g.idx.push(i,i+1,i+2,i,i+2,i+3);};
 const flush=(g,mat)=>{
  if(!g.idx.length)return null;
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(g.p,3));
  geo.setAttribute("color",new T.Float32BufferAttribute(g.c,3));
  geo.setIndex(g.idx);geo.computeVertexNormals();
  const mesh=addMesh(group,geo,mat);g.p=[];g.c=[];g.idx=[];return mesh;
 };
 const wallMat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.82,metalness:.18,emissive:0x0a1020,emissiveIntensity:.9});
 const glowMat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
 const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(.5,.5,1,10);
 const put=(geo,mat,list)=>{if(!list.length)return;const m=instances(geo,mat,list);group.add(m);return m;};
 const beam=(list,a,b,w,color)=>{
  const d=b.clone().sub(a),h=d.length();if(h<.1)return;
  const e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),"YXZ");
  list.push({x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:(a.z+b.z)/2,rx:e.x,ry:e.y,rz:e.z,w,h,d:w,color});
 };
 const right=s=>{const a=heading(s);return V(cos(a),0,sin(a));};
 const steel=[],concrete=[],lamps=[],towers=[],roofs=[],tanks=[],pipes=[];
 const NEON=[0xff2464,0x36ceff,0xff573c,0x936bff,0xffb766,0xf72fce,0x3dffd2];
 const neon=()=>NEON[Math.floor(rng()*NEON.length)];
 const dName=d=>vrMdDistrict(VR_MD_A+d)[0];
 const UNDER=new Set(["sump","station","turbine"]);

 /* ---- expressway deck: fascia, neon under-glow and piers ---- */
 {
  const deck=batch(),glow=batch();
  for(let d=0;d<E;d+=4){
   const s=VR_MD_A+d,s2=VR_MD_A+min(E,d+4),w=roadHalfWidth(s)+1.6,w2=roadHalfWidth(s2)+1.6,tint=vrMdDistrict(s)[2];
   for(const k of [-1,1]){
    quad(deck,point(s,k*w,-.2),point(s2,k*w2,-.2),point(s2,k*(w2-.9),-2.3),point(s,k*(w-.9),-2.3),d%24<12?0x3c4761:0x323c54);
    quad(glow,point(s,k*(w+.05),-.45),point(s2,k*(w2+.05),-.45),point(s2,k*(w2+.02),-.75),point(s,k*(w+.02),-.75),tint);
   }
   quad(deck,point(s,-w+.9,-2.3),point(s2,-w2+.9,-2.3),point(s2,w2-.9,-2.3),point(s,w-.9,-2.3),0x222a3e);
  }
  flush(deck,wallMat);flush(glow,glowMat);
  for(let d=30;d<E-30;d+=48){
   const s=VR_MD_A+d,z=vrZoneAt(s);
   if(z&&(z.kind==="corkscrew"||z.kind==="loop"||z.kind==="bank"))continue;
   const top=point(s,0,-2.3),base=vrMdInPit(top.x,top.z)?PIT:floorY,h=top.y-base;
   if(h<5||h>120)continue;
   if(clear(top.x,top.z,9,base-1,top.y-5)){
    beam(concrete,V(top.x,base,top.z),top,h>60?3.6:2.4,0x2b344b);
    const r=right(s),w=roadHalfWidth(s);
    beam(concrete,top.clone().addScaledVector(r,-w),top.clone().addScaledVector(r,w),1.3,0x333d57);
    lamps.push({x:top.x,y:top.y-3,z:top.z,w:2.8,h:.3,d:2.8,color:neon()});
   }
  }
 }

 /* ---- district gantries: lit portals that name each section ---- */
 const gate=(s,title,sub,accent)=>{
  const w=roadHalfWidth(s),c=point(s,0,0),r=right(s),a=-heading(s),hex=parseInt(accent.slice(1),16);
  for(const k of [-1,1]){
   const p=c.clone().addScaledVector(r,k*(w+2.4));
   beam(steel,p.clone().setY(c.y-3),p.clone().setY(c.y+12.5),1,0x222c48);
   lamps.push({x:p.x-r.x*k*.6,y:c.y+5.5,z:p.z-r.z*k*.6,ry:a,w:.18,h:11,d:.18,color:hex});
  }
  beam(steel,c.clone().addScaledVector(r,-w-2.4).setY(c.y+12.6),c.clone().addScaledVector(r,w+2.4).setY(c.y+12.6),.8,0x222c48);
  const sign=addMesh(group,new T.PlaneGeometry(min(20,w*1.7),4.4),new T.MeshBasicMaterial({map:vrAlTextSign(title,sub,accent),side:T.DoubleSide,toneMapped:false}),c.x,c.y+10.2,c.z);
  sign.rotation.y=a;
 };
 gate(VR_MD_A+22,"BLACKOUT PROTOCOL","SUMP · JUNCTION · STORMCROWN","#ff4fa0");
 gate(vrMdAt("drain",.02),"THE SUMP","STORM DRAINS  -72 M","#3dffd2");
 gate(vrMdAt("climb",.82),"SPAGHETTI JUNCTION","FIVE STACKED EXPRESSWAYS","#ff6a3d");
 gate(vrMdAt("crown",.9),"STORMCROWN","ROOFTOPS  +150 M","#c59bff");
 gate(vrMdAt("needle",.015),"THE NEEDLE","DOUBLE HELIX  /  +196 M","#ff4fa0");
 gate(vrMdAt("neon",.6),"NEON DIVE","DOWN TO THE MARKET","#ff4fa0");
 gate(vrMdAt("home",.01),"LAST TRAIN HOME","BACK TO MIDNIGHT","#3dffd2");
 for(const z of vrZones)if(z.kind==="barrel"&&vrMdIn(z.s0))vrAddStuntSign({s0:z.s0-32},"BARREL ROLL",z.side>0?"HIT THE RIGHT RAMP  >>":"<<  HIT THE LEFT RAMP","#3dffd2");

 /* ---- THE SUMP: excavation walls, flood water, vaults and waterfalls ---- */
 {
  const P=VR_MD_PIT,g=batch(),glow=batch(),per=[];
  const side=(ax,az,bx,bz)=>{const n=Math.ceil(Math.hypot(bx-ax,bz-az)/22);for(let i=0;i<n;i++)per.push([V(lerp(ax,bx,i/n),0,lerp(az,bz,i/n)),V(lerp(ax,bx,(i+1)/n),0,lerp(az,bz,(i+1)/n))]);};
  side(P.x0,P.z0,P.x1,P.z0);side(P.x1,P.z0,P.x1,P.z1);side(P.x1,P.z1,P.x0,P.z1);side(P.x0,P.z1,P.x0,P.z0);
  per.forEach(([a,b],i)=>{
   for(let y=PIT,r=0;y<floorY;r++){
    const y2=min(floorY,y+13),mx=(a.x+b.x)/2,mz=(a.z+b.z)/2;
    if(clear(mx,mz,19,y-9,y2+7)){
     quad(g,a.clone().setY(y),b.clone().setY(y),b.clone().setY(y2),a.clone().setY(y2),(i+r)%2?0x27324a:0x1f2940);
     if(r%2&&i%3===0)quad(glow,a.clone().setY(y+.2),b.clone().setY(y+.2),b.clone().setY(y+.6),a.clone().setY(y+.6),r%4===1?0x3dffd2:0xffc14a);
    }
    y=y2;
   }
  });
  flush(g,wallMat);flush(glow,glowMat);
  const water=addMesh(group,new T.PlaneGeometry(P.x1-P.x0,P.z1-P.z0),new T.MeshStandardMaterial({color:0x0c3a46,roughness:.08,metalness:.85,emissive:0x04262c}),(P.x0+P.x1)/2,PIT+1,(P.z0+P.z1)/2);
  water.rotation.x=-PI/2;

  const shell=batch(),ribs=batch();
  const vault=(from,to,extra,tall,lit,walls=true)=>{
   const K=10,step=6;
   const ring=(s,i,grow=0)=>{
    const t=PI*i/K,w=roadHalfWidth(s)+extra+grow,c=point(s,0,0);
    return c.addScaledVector(right(s),-cos(t)*w).setY(c.y-2+Math.pow(sin(t),.6)*(tall+grow));
   };
   for(let s=from;s<to;s+=step){
    const s2=min(to,s+step),n=Math.round((s-from)/step);
    for(let i=0;i<K;i++){
     if(i>=4&&i<6&&n%6<2)continue;
     if(!walls&&(i<2||i>7))continue;
     if(nearBranch(ring((s+s2)/2,i+.5)))continue;
     quad(shell,ring(s,i),ring(s,i+1),ring(s2,i+1),ring(s2,i),(n+i)%3===0?0x2a3550:(n+i)%3===1?0x222c45:0x313a4e);
    }
    if(n%3===0){
     for(let i=0;i<K;i++)if(!nearBranch(ring(s,i+.5)))quad(ribs,ring(s,i,-.5),ring(s,i+1,-.5),ring(s+.7,i+1,-.5),ring(s+.7,i,-.5),lit);
    }
    for(const i of [1,9]){const a=ring(s,i,-.7),b=ring(s2,i,-.7);beam(pipes,a,b,i===1?1.3:.8,i===1?0x8a4a2c:0x2d7f78);}
   }
  };
  vault(vrMdAt("drain",.05),vrMdAt("sump",1),5,13,0x3dffd2);
  vault(vrMdAt("station",0),vrMdAt("station",1),15,17,0xffc14a);
  vault(vrMdAt("stin",0),vrMdAt("culv",1),5,12,0x36ceff);
  vault(vrMdAt("turbine",0),vrMdAt("turbine",1),12,24,0x3dffd2);
  flush(shell,wallMat);flush(ribs,glowMat);

  /* storm water pouring in from street grates */
  const fallTex=canvasTexture(64,256,(c,w,h)=>{
   c.clearRect(0,0,w,h);
   for(let i=0;i<90;i++){const x=rng()*w,y=rng()*h,l=20+rng()*70;c.strokeStyle="rgba(180,240,255,"+(.15+rng()*.55)+")";c.lineWidth=1+rng()*2.5;c.beginPath();c.moveTo(x,y);c.lineTo(x,y+l);c.stroke();c.beginPath();c.moveTo(x,y-h);c.lineTo(x,y-h+l);c.stroke();}
  });
  fallTex.wrapS=fallTex.wrapT=T.RepeatWrapping;fallTex.repeat.set(1,2);
  const fallMat=new T.MeshBasicMaterial({map:fallTex,transparent:true,opacity:.7,depthWrite:false,side:T.DoubleSide});
  fx.falls.push(fallTex);
  for(const [n,f] of [["drain",.3],["drain",.62],["drain",.9],["sump",.6],["culv",.5],["station",.15],["station",.8]]){
   for(const k of [-1,1]){
    const s=vrMdAt(n,f+k*.03),p=point(s,k*(roadHalfWidth(s)+3.6),0);
    const m=addMesh(group,new T.PlaneGeometry(4.5,16),fallMat,p.x,p.y+4,p.z);m.rotation.y=-heading(s)+PI/2;
   }
  }

  /* ghost metro: platforms, columns and trains running beside the road */
  const M0=vrMdRange("station",8,8);
  for(let s=M0.s0;s<M0.s1;s+=13){
   for(const k of [-1,1]){
    const w=roadHalfWidth(s),p=point(s,k*(w+12.5),0);
    steel.push({x:p.x,y:p.y+5,z:p.z,w:1.2,h:13,d:1.2,color:0x3b4563});
    lamps.push({x:p.x,y:p.y+7,z:p.z,ry:-heading(s),w:1.35,h:.35,d:1.35,color:0xffc14a});
    const q=point(s,k*(w+11),.4);
    concrete.push({x:q.x,y:q.y,z:q.z,ry:-heading(s),w:5,h:1,d:13.2,color:0x454d66});
    lamps.push({x:q.x-right(s).x*k*2.5,y:q.y+.55,z:q.z-right(s).z*k*2.5,ry:-heading(s),w:.25,h:.08,d:13.2,color:0xffd84a});
   }
  }
  const carTex=canvasTexture(256,64,(c,w,h)=>{
   c.fillStyle="#6b7690";c.fillRect(0,0,w,h);c.fillStyle="#ffe9a8";for(let i=0;i<8;i++)c.fillRect(8+i*31,14,22,22);
   c.fillStyle="#ff2464";c.fillRect(0,44,w,7);
  });
  const trainMat=new T.MeshBasicMaterial({map:carTex});
  for(const [k,speed,off] of [[-1,46,0],[1,-38,120]]){
   const cars=[];
   for(let i=0;i<6;i++){const m=addMesh(group,new T.BoxGeometry(2.8,3.4,14),trainMat);cars.push(m);}
   fx.trains.push({cars,k,speed,off,s0:M0.s0,len:M0.s1-M0.s0});
  }

  /* turbine hall: giant pump rotors spinning beside and above the road */
  const hub=standard(0x56627e,.45,.7),ringMat=basic(0x3dffd2);
  for(const [f,k,R] of [[.2,-1,9],[.55,1,11],[.85,-1,8]]){
   const s=vrMdAt("turbine",f),p=point(s,k*(roadHalfWidth(s)+7+R*.25),R*.75);
   const g2=new T.Group();g2.position.copy(p);g2.rotation.y=-heading(s)+PI/2;group.add(g2);
   addMesh(g2,new T.TorusGeometry(R,.55,8,40),ringMat);
   const rotor=new T.Group();g2.add(rotor);
   for(let i=0;i<7;i++){const a=i/7*TAU,b=box(rotor,hub,cos(a)*R*.5,sin(a)*R*.5,0,R*.86,R*.2,.5);b.rotation.z=a;}
   addMesh(rotor,new T.SphereGeometry(R*.16,12,10),ringMat);
   fx.fans.push({o:rotor,v:2.4*k});
  }
 }

 /* ---- shortcut decks, entry chevrons and signs ---- */
 for(const b of fx.branches){
  const g=batch(),glow=batch(),N=Math.ceil(b.len/4);
  const at=(u,x,y=0)=>{
   const p=b.curve.getPointAt(clamp(u,0,1)),t=b.curve.getTangentAt(clamp(u,0,1));
   const r=V(-t.z,0,t.x).normalize();
   return p.addScaledVector(r,x).add(V(0,y,0));
  };
  for(let i=0;i<N;i++){
   const u=i/N,u2=(i+1)/N;
   const mid=at(u,0),merged=nearMain(mid,-3),beside=nearMain(mid,6.5);
   if(!merged)quad(g,at(u,-4.6),at(u,4.6),at(u2,4.6),at(u2,-4.6),i%2?0x1a2136:0x1e263e);
   for(const k of [-1,1]){
    if(!beside)quad(glow,at(u,k*4.6,.05),at(u2,k*4.6,.05),at(u2,k*4.6,.75),at(u,k*4.6,.75),b.color);
    if(!merged)quad(g,at(u,k*4.6),at(u2,k*4.6),at(u2,k*3.6,-1.4),at(u,k*3.6,-1.4),0x323c54);
   }
   if(i%3===0)quad(glow,at(u,-1.2,.06),at(u,0,.06),at(u+.006,0,.06),at(u+.006,-1.2,.06),b.color),quad(glow,at(u,0,.06),at(u,1.2,.06),at(u+.006,1.2,.06),at(u+.006,0,.06),b.color);
   if(i%6===3&&!beside)for(let j=0;j<10;j++){
    const a=PI*j/10,c=PI*(j+1)/10,ring=(q,t,n=0)=>at(q,-cos(t)*(5.4+n),sin(t)*(5.6+n));
    quad(glow,ring(u,a),ring(u,c),ring(u,c,.35),ring(u,a,.35),b.color);
   }
  }
  flush(g,wallMat);flush(glow,glowMat);
  vrAddStuntSign({s0:b.from-52},"SHORTCUT · "+b.label,b.side>0?"KEEP RIGHT  >>":"<<  KEEP LEFT","#"+b.color.toString(16).padStart(6,"0"));
  const ch=batch();
  for(let i=0;i<6;i++){
   const q=b.from-44+i*7,w=roadHalfWidth(q)*b.side;
   quad(ch,point(q,w*.92,.07),point(q+3.5,w*.66,.07),point(q+5,w*.66,.07),point(q+1.5,w*.92,.07),b.color);
   quad(ch,point(q,w*.4,.07),point(q+3.5,w*.66,.07),point(q+5,w*.66,.07),point(q+1.5,w*.4,.07),b.color);
  }
  flush(ch,glowMat);
  if(b.name==="billboard"){
   const p=b.curve.getPointAt(.16),t=b.curve.getTangentAt(.16);
   const board=addMesh(group,new T.PlaneGeometry(14,8),new T.MeshBasicMaterial({map:vrAlTextSign("NOVA ★ COLA","SMASH THROUGH","#ff4fa0"),transparent:true,opacity:.86,side:T.DoubleSide,toneMapped:false}),p.x,p.y+3.6,p.z);
   board.rotation.y=Math.atan2(t.x,t.z)+PI;
   b.board=board;
  }
 }

 /* ---- visible expressway network: stacked decorative highways + traffic ---- */
 {
  const g=batch(),glow=batch();
  const highway=(pts,color,half=7,closed=false)=>{
   const curve=new T.CatmullRomCurve3(pts.map(p=>V(p[0],p[1],p[2])),closed);
   const len=curve.getLength(),N=Math.ceil(len/10),runs=[];
   let prev=null;
   for(let i=0;i<=N;i++){
    const u=i/N,p=curve.getPointAt(u),t=curve.getTangentAt(u),r=V(-t.z,0,t.x).normalize();
    /* never cross the racing line closer than one deck of headroom */
    const ok=clear(p.x,p.z,half+16,p.y-13,p.y+9);
    const e={p,r,ok,u};
    if(ok&&prev&&prev.ok){
     const a=prev.p.clone().addScaledVector(prev.r,-half),b=prev.p.clone().addScaledVector(prev.r,half),c=p.clone().addScaledVector(r,half),d=p.clone().addScaledVector(r,-half);
     quad(g,a,b,c,d,0x1b2237);
     for(const [m,n] of [[a,d],[b,c]]){
      quad(glow,m.clone().add(V(0,.9,0)),n.clone().add(V(0,.9,0)),n.clone().add(V(0,1.25,0)),m.clone().add(V(0,1.25,0)),color);
      quad(g,m,n,n.clone().add(V(0,-1.6,0)),m.clone().add(V(0,-1.6,0)),0x2c3552);
     }
     if(i%3===0)quad(glow,prev.p.clone().add(V(0,.08,0)),p.clone().add(V(0,.08,0)),p.clone().addScaledVector(r,.25).add(V(0,.08,0)),prev.p.clone().addScaledVector(prev.r,.25).add(V(0,.08,0)),0xc9d4ee);
    }
    if(ok&&i%6===0&&p.y>floorY+6&&!vrMdInPit(p.x,p.z,6)&&clear(p.x,p.z,7,floorY-3,p.y+2))beam(concrete,V(p.x,floorY,p.z),p.clone().add(V(0,-1.6,0)),2.2,0x252e47);
    prev=e;
   }
   const open=Array.from({length:200},(_,i)=>{const p=curve.getPointAt(i/199);return clear(p.x,p.z,half+16,p.y-13,p.y+9);});
  fx.paths.push({curve,len,half,open});
  };
  /* around Spaghetti Junction */
  highway([[-720,26,260],[-960,30,60],[-1150,36,-90],[-1340,34,-180],[-1580,40,-150],[-1900,44,-40]],0xff6a3d,8);
  highway([[-900,88,420],[-1120,92,150],[-1180,88,-80],[-1150,96,-330],[-1010,104,-520],[-800,108,-700]],0x36ceff,8);
  highway([[-1900,12,-330],[-1500,16,-240],[-1200,8,-150],[-880,14,-120],[-560,20,-180],[-250,30,-150],[120,36,-210],[420,44,-380]],0xf72fce,7);
  highway([[-1850,66,240],[-1520,70,70],[-1330,78,-40],[-1140,66,-30],[-900,48,20],[-640,44,-20],[-380,52,60],[-120,48,40],[220,40,-60],[640,34,-60]],0xffb766,7);
  highway([[-1360,128,300],[-1280,132,40],[-1380,126,-220],[-1240,140,-430],[-980,150,-420],[-830,136,-180],[-900,130,120],[-1100,134,360]],0x936bff,7,true);
  /* sweeping over and around the original midnight lap */
  highway([[-700,34,560],[-430,30,610],[-120,36,590],[180,32,600],[520,38,520],[660,42,260],[650,34,-120],[600,40,-480],[380,46,-660],[0,38,-640],[-380,42,-640],[-700,50,-520]],0x36ceff,7);
  highway([[-620,27,-140],[-300,31,-60],[-60,29,-150],[140,33,-70],[390,30,-40],[700,26,20]],0xff2464,6);
  highway([[-640,54,640],[-300,60,300],[-80,66,120],[210,62,120],[420,58,330],[760,60,420]],0xffb766,6);
  highway([[-560,3,700],[-480,8,420],[-520,14,150],[-600,10,-80],[-620,18,-420],[-520,24,-760]],0x3dffd2,6);
  flush(g,wallMat);flush(glow,glowMat);

  /* traffic streaming both ways: white headlights, red tail lights */
  const per=low?16:34;
  fx.paths.forEach((path,i)=>{
   for(let j=0;j<per;j++){
    const dir=j%2?1:-1;
    fx.cars.push({path,u:rng(),dir,lane:dir*(path.half*(rng()<.5?.3:.68)),v:18+rng()*24,color:dir>0?[0x2b3a60,0x5a2740,0x1f4a50][j%3]:[0x46506e,0x6b3b22,0x333b4d][j%3],long:rng()<.12?11:4.6});
   }
  });
  const n=fx.cars.length;
  fx.body=new T.InstancedMesh(cube,standard(0xffffff,.35,.6),n);
  fx.head=new T.InstancedMesh(cube,new T.MeshBasicMaterial({color:0xfff2d0,toneMapped:false}),n);
  fx.tail=new T.InstancedMesh(cube,new T.MeshBasicMaterial({color:0xff1f4b,toneMapped:false}),n);
  fx.cars.forEach((c,i)=>fx.body.setColorAt(i,col.set(c.color)));
  for(const m of [fx.body,fx.head,fx.tail]){m.frustumCulled=false;group.add(m);}
 }

 /* ---- STORMCROWN: the road rides the rooftops ---- */
 const rooftop=(s,len)=>{
  const c=point(s,0,0),a=-heading(s),top=c.y-2.6,w=roadHalfWidth(s)*2+17;
  if(!clear(c.x,c.z,w*.5,top-40,c.y-6))return;
  towers.push({x:c.x,y:(floorY+top)/2,z:c.z,ry:a,w,h:top-floorY,d:len,color:[0xa6bfea,0xddd3ff,0x889ddc][Math.floor(rng()*3)]});
  lamps.push({x:c.x,y:top+.12,z:c.z,ry:a,w:w+.3,h:.25,d:len+.2,color:neon()});
  roofs.push({x:c.x,y:top+.3,z:c.z,ry:a,w:w-.4,h:.2,d:len-.4,color:0x222a40});
  for(const k of [-1,1]){
   if(rng()<.55){const p=point(s+(rng()-.5)*len*.5,k*(roadHalfWidth(s)+5.5),0);tanks.push({x:p.x,y:p.y-.4,z:p.z,w:3+rng()*2,h:3+rng()*3,d:3+rng()*2,color:0x55607c});lamps.push({x:p.x,y:p.y+3,z:p.z,w:.4,h:.4,d:.4,color:0xff2440});}
  }
 };
 for(const n of ["crown","roof","gap"]){const r=vrMdRange(n);for(let s=r.s0+14;s<r.s1-8;s+=34)rooftop(s,28);}

 /* the Needle: a radio spire inside the double helix */
 {
  const r=vrMdRange("needle"),c=V(0,0,0);let n=0;
  for(let s=r.s0;s<r.s1-1;s+=6){const p=point(s,0,0);c.x+=p.x;c.z+=p.z;n++;}
  c.x/=n;c.z/=n;
  const top=point(r.s1,0,0).y+95;
  for(let k=0;k<4;k++){const a=k*PI/2+PI/4;beam(steel,V(c.x+cos(a)*30,floorY,c.z+sin(a)*30),V(c.x+cos(a)*3,top,c.z+sin(a)*3),2.6,0x6c3a63);}
  for(let y=floorY+25,i=0;y<top-10;y+=22,i++){
   const R=30-27*(y-floorY)/(top-floorY);
   const t=addMesh(group,new T.TorusGeometry(R+2,.5,6,36),basic(i%2?0xff4fa0:0x36ceff),c.x,y,c.z);t.rotation.x=PI/2;
  }
  beam(steel,V(c.x,top,c.z),V(c.x,top+55,c.z),1.4,0x8794b8);
  lamps.push({x:c.x,y:top+56,z:c.z,w:3,h:3,d:3,color:0xff193d});
  const beacon=new T.Group();beacon.position.set(c.x,top+40,c.z);group.add(beacon);
  for(const k of [-1,1]){
   const m=addMesh(beacon,new T.ConeGeometry(14,170,16,1,true),new T.MeshBasicMaterial({color:0xbcd8ff,transparent:true,opacity:.07,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}),k*85,0,0);
   m.rotation.z=k*PI/2;
  }
  fx.fans.push({o:beacon,v:.7,yaw:true});
 }

 /* cable stays over the corkscrew bridge */
 {
  const r=vrMdRange("cloudline");
  for(const f of [.04,.46,.9]){
   const s=lerp(r.s0,r.s1,f),base=point(s,0,0),rv=right(s),w=roadHalfWidth(s);
   for(const k of [-1,1]){
    const foot=base.clone().addScaledVector(rv,k*(w+9)),head=foot.clone().setY(base.y+62);
    if(!clear(foot.x,foot.z,6,floorY-2,base.y+40))continue;
    beam(steel,foot.clone().setY(floorY),head,2.6,0x3f4b74);
    lamps.push({x:head.x,y:head.y+1,z:head.z,w:1.4,h:1.4,d:1.4,color:0xff2464});
    for(let i=1;i<=6;i++)for(const d of [-1,1]){
     const q=point(s+d*i*11,k*(w+1.6),0);
     if(!vrZoneAt(s+d*i*11))beam(lamps,head.clone().add(V(0,-i*3,0)),q,.12,0x7dd8ff);
    }
   }
  }
 }

 /* ---- night market: stalls, paper lanterns and overhead banners ---- */
 {
  const r=vrMdRange("market",6,6),words=["麺","茶","电","夜","RAMEN","24H","NOODLE","BAR"];
  const mats=words.map((t,i)=>new T.MeshBasicMaterial({map:canvasTexture(128,64,(c,w,h)=>{const col2="#"+NEON[i%NEON.length].toString(16).padStart(6,"0");c.fillStyle="#120d22";c.fillRect(0,0,w,h);c.strokeStyle=col2;c.lineWidth=6;c.strokeRect(3,3,w-6,h-6);c.fillStyle=col2;c.textAlign="center";c.textBaseline="middle";c.font="900 38px Arial";c.fillText(t,w/2,h/2+2,w-16);}),side:T.DoubleSide,toneMapped:false}));
  for(let s=r.s0,i=0;s<r.s1;s+=9,i++){
   const w=roadHalfWidth(s),a=-heading(s);
   for(const k of [-1,1]){
    const p=point(s,k*(w+5),0);
    if(!clear(p.x,p.z,w+3,p.y-6,p.y+6))continue;
    concrete.push({x:p.x,y:p.y+1.2,z:p.z,ry:a,w:4,h:2.4,d:6.5,color:0x2b2036});
    steel.push({x:p.x,y:p.y+3.7,z:p.z,ry:a,w:5,h:.3,d:7.5,rz:k*.18,color:i%2?0xb8324f:0x22708a});
    const sign=addMesh(group,new T.PlaneGeometry(4.4,2.2),mats[(i+(k>0?3:0))%mats.length],p.x,p.y+5.4,p.z);sign.rotation.y=a+k*PI/2;
   }
   if(i%2===0){
    const l=point(s,-w-1,8),m=point(s,w+1,8);
    for(let j=0;j<=10;j++){const q=l.clone().lerp(m,j/10);q.y-=sin(PI*j/10)*1.1;lamps.push({x:q.x,y:q.y,z:q.z,w:.55,h:.75,d:.55,color:j%2?0xff5a3c:0xffc14a});}
   }
  }
 }

 /* ---- sky-rail: an elevated neon monorail threading the district ---- */
 {
  const curve=new T.CatmullRomCurve3([V(-640,30,-120),V(-900,40,-290),V(-1180,62,-260),V(-1420,70,40),V(-1380,100,330),V(-1050,110,470),V(-760,84,330),V(-640,56,120)],true);
  addMesh(group,new T.TubeGeometry(curve,260,1,6,true),standard(0x3d4766,.5,.6));
  addMesh(group,new T.TubeGeometry(curve,260,.18,4,true),basic(0x3dffd2)).position.y=1.15;
  const mat=basic(0xdff3ff),cars=[];
  for(let i=0;i<5;i++)cars.push(addMesh(group,new T.BoxGeometry(3,3,10),mat));
  fx.rail={curve,cars,len:curve.getLength()};
 }

 /* ---- midnight skyline along the new route: same glass-and-neon towers ---- */
 for(let d=20;d<E-20;d+=low?34:17){
  const name=dName(d);
  if(UNDER.has(name))continue;
  const s=VR_MD_A+d,a=heading(s);
  for(const side of [-1,1])for(let row=0;row<2;row++){
   const w=14+rng()*16,D=14+rng()*16;
   const off=side*(roadHalfWidth(s)+w*.7+10+row*55+rng()*30),c=point(s,0,0);
   const x=c.x+cos(a)*off,z=c.z+sin(a)*off,rad=Math.hypot(w,D)*.5;
   if(vrMdInPit(x,z,rad)||rng()<.22)continue;
   const high=name==="roof"||name==="needle"||name==="crown"||name==="skt";
   const topY=high?c.y-14-rng()*60:floorY+22+rng()*rng()*(row?170:90);
   if(topY<floorY+12||!clear(x,z,rad+9,-1e9,topY+6))continue;
   if(fx.paths.some(p=>{for(let i=0;i<=40;i++){const q=p.curve.getPointAt(i/40);if(Math.hypot(q.x-x,q.z-z)<rad+p.half+3&&q.y<topY+4)return true;}return false;}))continue;
   towers.push({x,y:(floorY+topY)/2,z,ry:-a,w,h:topY-floorY,d:D,color:[0xa6bfea,0xddd3ff,0xffdaca,0x889ddc,0xffffff][Math.floor(rng()*5)]});
   const k=neon();
   lamps.push({x,y:topY,z,ry:-a,w:w+.3,h:.45,d:D+.3,color:k});
   if(rng()<.4)lamps.push({x:x-cos(a)*side*(w*.5+.2),y:topY-(topY-floorY)*.3,z:z-sin(a)*side*(w*.5+.2),ry:-a,w:.25,h:(topY-floorY)*.55,d:.5,color:k});
   if(topY-floorY>100)lamps.push({x,y:topY+9,z,w:.6,h:18,d:.6,color:0xff193d});
  }
  /* street lamps */
  if(name!=="needle"&&d%34<17&&!vrZoneAt(s))for(const side of [-1,1]){
   const p=point(s,side*(roadHalfWidth(s)+1.45),0);
   if(!clear(p.x,p.z,roadHalfWidth(s),p.y-3,p.y+9))continue;
   steel.push({x:p.x,y:p.y+3.6,z:p.z,w:.16,h:7.2,d:.16,color:0x42516a});
   lamps.push({x:p.x-cos(a)*side*.7,y:p.y+7.2,z:p.z-sin(a)*side*.7,ry:-a,w:1.6,h:.18,d:.5,color:side<0?0x74deff:0xff94b9});
  }
 }

 /* ---- far skyline so the horizon stays a city from every altitude ---- */
 for(let i=0,n=0;i<2600&&n<(low?170:520);i++){
  const x=lerp(-2500,1100,rng()),z=lerp(-1250,1400,rng()),w=20+rng()*34,D=20+rng()*34,rad=Math.hypot(w,D)*.5;
  if(vrMdInPit(x,z,rad)||!clear(x,z,rad+75))continue;
  if(fx.paths.some(p=>{for(let j=0;j<=30;j++){const q=p.curve.getPointAt(j/30);if(Math.hypot(q.x-x,q.z-z)<rad+p.half+18)return true;}return false;}))continue;
  const topY=floorY+26+rng()*rng()*230;
  towers.push({x,y:(floorY+topY)/2,z,ry:rng()<.5?0:PI/5,w,h:topY-floorY,d:D,color:[0x7f93c4,0x9a8fd0,0xb89aa8,0x6f82b4][n%4]});
  if(n%2===0)lamps.push({x,y:topY,z,ry:n%4?0:PI/5,w:w+.4,h:.8,d:D+.4,color:neon()});
  if(topY-floorY>130)lamps.push({x,y:topY+12,z,w:1.2,h:24,d:1.2,color:0xff193d});
  n++;
 }

 /* ---- barrel ramps: twisted hazard-striped wedges over half the road ---- */
 {
  const g=batch(),glow=batch();
  for(const z of vrZones){
   if(z.kind!=="barrel"||!vrMdIn(z.s0))continue;
   const at=(u,v,lift=0)=>{
    const q=z.s0+u*14,w=roadHalfWidth(q),x=z.side*lerp(.8,w-.25,v);
    return point(q,x,.04+u*u*lerp(.35,2.7,v)+lift);
   };
   for(let i=0;i<8;i++){
    const a=i/8,b=(i+1)/8;
    for(let j=0;j<4;j++)quad(g,at(a,j/4),at(a,(j+1)/4),at(b,(j+1)/4),at(b,j/4),(i+j)%2?0xffc14a:0x1b1f30);
    for(const v of [0,1]){
     quad(g,at(a,v),at(b,v),point(z.s0+b*14,z.side*lerp(.8,roadHalfWidth(z.s0+b*14)-.25,v),.02),point(z.s0+a*14,z.side*lerp(.8,roadHalfWidth(z.s0+a*14)-.25,v),.02),0x2c3552);
     quad(glow,at(a,v,.05),at(b,v,.05),at(b,v,.3),at(a,v,.3),0x3dffd2);
    }
   }
   for(let j=0;j<4;j++)quad(glow,at(1,j/4,.05),at(1,(j+1)/4,.05),at(1,(j+1)/4,.28),at(1,j/4,.28),j%2?0xffffff:0xff2464);
  }
  flush(g,wallMat);flush(glow,glowMat);
 }

 /* ---- district traffic: slow haulers to thread past for near-miss nitro ---- */
 {
  const bodyMat=[0x394a70,0x6d2f49,0x25555b,0x6a5326].map(c=>standard(c,.4,.55)),head=basic(0xfff2d0),tail=basic(0xff1f4b),strip=basic(0x3dffd2);
  [["gate",.45,-4.5],["station",.35,3.8],["climb",.5,4.5],["jtwo",.7,-4],["skin",.55,-4.5],["roof",.62,0],["gap",.8,4.5],["skt",.2,-3],["dive",.3,-4],["mk",.2,3.5],["home",.72,-4.5]].forEach(([n,f,x],i)=>{
   const g=new T.Group();group.add(g);
   const long=i%3===0?8:4.8;
   box(g,bodyMat[i%4],0,1.15,0,2.4,1.5,long);box(g,bodyMat[(i+1)%4],0,2.25,long*.12,2.2,.8,long*.55);
   box(g,strip,0,.55,0,2.46,.12,long*.96);
   box(g,basic(0x8fd4ff),0,2.35,long*.4,1.7,.42,.06);box(g,basic(0xffc14a),0,2.75,long*.12,1.2,.14,.3);
   for(const k of [-1,1])box(g,standard(0x07090f,.9,0),k*1.12,.45,0,.42,.9,long*.72);
   for(const k of [-1,1]){box(g,head,k*.75,1.05,-long/2-.03,.45,.25,.08);box(g,tail,k*.75,1.05,long/2+.03,.55,.28,.08);}
   const home=vrMdAt(n,f),blocked=q=>vrSplitAt(q)||vrZones.some(z=>q>z.s0-25&&q<(z.land!==undefined?z.land:z.s1)+10);
   let start=home,span=0;
   for(let q=home;q<home+320&&span<30;q+=10){if(blocked(q)){start=q+10;span=0;}else span=q-start;}
   while(span<170&&!blocked(start+span+10))span+=10;
   if(span<30){g.visible=false;return;}
   fx.haulers.push({o:g,home:start,s:start,span,x,v:15+i%4*2,cd:0,near:0,half:long*.5});
  });
 }

 /* ---- weather and air traffic ---- */
 {
  const g=new T.Group();group.add(g);
  const hull=standard(0x1a2138,.4,.6);
  box(g,hull,0,0,0,2.6,2,6);box(g,hull,0,.3,4.8,.6,.6,5);box(g,basic(0xff1f4b),0,.9,7.2,.3,1.4,.3);
  const rotor=box(g,standard(0x8f9ab8,.4,.6),0,1.35,0,12,.08,.45);
  const cone=addMesh(g,new T.ConeGeometry(6,26,18,1,true),new T.MeshBasicMaterial({color:0xcfe4ff,transparent:true,opacity:.08,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}),0,-13,0);
  cone.renderOrder=2;g.visible=false;
  fx.heli={g,rotor};
 }
 {
  const mat=new T.LineBasicMaterial({color:0xdff0ff,transparent:true,opacity:.95,toneMapped:false});
  const geo=new T.BufferGeometry();geo.setAttribute("position",new T.BufferAttribute(new Float32Array(24*3),3));
  fx.bolt=new T.Line(geo,mat);fx.bolt.frustumCulled=false;fx.bolt.visible=false;group.add(fx.bolt);
 }
 fx.ring=addMesh(group,new T.TorusGeometry(1,.06,8,48),new T.MeshBasicMaterial({color:0x7dfcff,transparent:true,opacity:.8,toneMapped:false,depthWrite:false}));
 fx.ring.rotation.x=PI/2;fx.ring.visible=false;

 const office=new T.MeshBasicMaterial({map:vrTexCache.nightOffice||vrTexCache.glass});
 office.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
    float faceWidth=abs(normal.x)>.5?length(instanceMatrix[2].xyz):length(instanceMatrix[0].xyz);
    vMapUv=uv*vec2(faceWidth/34.,length(instanceMatrix[1].xyz)/39.)+floor(abs(instanceMatrix[3].xz))/12.;`);
 };
 put(cube,office,towers);
 put(cube,standard(0xffffff,.8,.2),roofs);
 put(cyl,standard(0xffffff,.6,.45),tanks);
 put(cube,standard(0xffffff,.55,.4),steel);
 put(cube,standard(0xffffff,.82,.12),concrete);
 put(cyl,standard(0xffffff,.45,.55),pipes);
 put(cube,new T.MeshBasicMaterial({toneMapped:false}),lamps);
 vrMdReset();
 vrMdUpdate(0);
}

/* --------------------------- RACE MECHANICS ------------------------------ */
const vrMdState={ride:null,used:{}};
function vrMdReset(){
 Object.assign(vrMdState,{ride:null,used:{}});
 if(!vrMd)return;
 for(const h of vrMd.haulers){h.s=h.home;h.cd=0;h.near=0;}
 for(const b of vrMd.branches)if(b.board)b.board.visible=true;
}
function vrMdBarrelLaunch(prevS,vf){
 if(player.air||vf<=14||vrMdState.ride)return;
 for(const z of vrZones){
  if(z.kind!=="barrel"||!vrMdIn(z.s0))continue;
  const s=mod(player.s,track.length);
  if(mod(prevS,track.length)<z.s1&&s>=z.s1&&player.x*z.side>.6&&cos(player.yaw)>.35){
   player.air=true;player.airH=2.2;player.vy=clamp(vf*.2+5,10,15);
   player.airTime=0;player.airSpin=0;player.airRoll=0;player.airPitch=0;
   player.barrel=z.side;vrAlState.flat=0;
   announce("BARREL ROLL!",.8,"#3dffd2");beep(240,.2,.2,"sawtooth");
   return;
  }
 }
}
/* Runs after each physics step: shortcuts, haulers and air takedowns. */
function vrMdAfter(dt){
 if(!vrMdOn()||!vrMd||state!=="race")return;
 const st=vrMdState,L=track.length,lap=Math.floor(player.s/L),lapS=mod(player.s,L);
 if(st.ride){
  const r=st.ride,b=r.b;
  r.u=min(1,r.u+max(32,player.v)*dt/b.len);
  player.s=r.base+b.skip*r.u;player.prevS=player.s;
  r.x=clamp(player.x,-3.4,3.4);player.x=r.x;player.prevX=r.x;
  player.air=false;player.fall=false;player.airH=0;player.vy=0;player.barrel=0;player.wreck=0;player.yaw=clamp(player.yaw,-.25,.25);
  if(b.board&&r.u>.16&&b.board.visible){b.board.visible=false;shake=max(shake,.8);player.nitro=min(100,player.nitro+15);announce("BILLBOARD SMASHED  +15 NOS",.9,"#ff4fa0");beep(110,.3,.22,"square");}
  if(r.u>=1){
   st.ride=null;player.x=0;player.prevX=0;player.yaw=0;snapCamera=true;
   vrAwardStunt(b.label,350,"#"+b.color.toString(16).padStart(6,"0"));
  }
  return;
 }
 if(!player.air&&!player.fall&&player.v>20){
  for(const b of vrMd.branches){
   if(st.used[b.name]===lap)continue;
   if(lapS>=b.from&&lapS<b.from+9&&player.x*b.side>roadHalfWidth(lapS)*.3){
    st.used[b.name]=lap;
    st.ride={b,u:clamp((lapS-b.from)/b.len,0,1),base:lap*L+b.from,x:0};
    player.x=0;player.prevX=0;
    announce("SHORTCUT · "+b.label,1.2,"#"+b.color.toString(16).padStart(6,"0"));beep(520,.2,.16,"sawtooth");mix?.play('boost');
    return;
   }
  }
 }
 for(const h of vrMd.haulers){
  h.cd=max(0,h.cd-dt);h.near=max(0,h.near-dt);
  const ds=vrWrapDelta(h.s,player.s,L),dx=abs(h.x-player.x);
  if(!h.cd&&abs(ds)<h.half+2&&dx<2.3&&player.airH<2.4){
   h.cd=2.5;
   if(vrAlState.shock>0){player.nitro=min(100,player.nitro+6);vrBurstAt(mod(h.s,L),h.x,0x7dfcff,18,9);announce("HAULER SMASHED",.7,"#7dfcff");h.s=h.home+h.span*.7;}
   else{crash(.55);vrScalePlayerSpeed(.72);announce("TRAFFIC HIT!",.8,"#ff5b7a");beep(90,.26,.22,"square");}
  }else if(!h.near&&!h.cd&&abs(ds)<h.half+1.5&&dx>=2.3&&dx<4.4&&player.v>28){
   h.near=3;player.nitro=min(100,player.nitro+8);earnings+=10;vrRunStats.nearMisses++;
   announce("NEAR MISS  +NOS",.6,"#ffd45e");beep(700,.08,.07,"triangle");
  }
 }
 if(player.air&&!player.fall){
  for(const e of enemies){
   if(e.eliminated||(e.wreck||0)>0||!e.air)continue;
   if(abs(vrWrapDelta(e.s,player.s,L))<5&&abs(e.x-player.x)<3.4){
    const side=Math.sign(e.x-player.x)||1;
    e.wreck=1.9;e.vx=side*14;e.spinVel=side*6;e.v*=.6;
    takedowns++;earnings+=75;player.nitro=min(100,player.nitro+25);
    announce("AIR TAKEDOWN  +75 CR",1,"#ff9d4d");vrBurstAt(mod(e.s,L),e.x,0xff9d4d,26,12);
   }
  }
 }
}
/* Put the car and chase camera on the shortcut curve. */
function vrMdPose(){
 const r=vrMdState.ride;
 if(!r||!vrMdOn()||!hero)return;
 const u=clamp(r.u,0,1),p=r.b.curve.getPointAt(u),t=r.b.curve.getTangentAt(u);
 const side=V(-t.z,0,t.x).normalize();
 p.addScaledVector(side,r.x);
 const base=point(player.s,r.x,0),f0=point(player.s+2,r.x,0).sub(base).normalize();
 const rideY=hero.position.y-base.y;
 hero.position.copy(p).y+=clamp(rideY,-.2,.6);
 hero.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(f0,t));
 const flat=t.clone().setY(0).normalize();
 camera.position.copy(p).addScaledVector(flat,-8.4).add(V(0,3.3-t.y*5,0));
 camera.up.set(0,1,0);camera.lookAt(p.x+t.x*9,p.y+1+t.y*9,p.z+t.z*9);
}

const vrMdDummy=new T.Object3D();
function vrMdUpdate(dt){
 const fx=vrMd;
 if(!fx||trackIndex!==4)return;
 fx.time+=dt;
 const t=fx.time,L=track.length,put=(mesh,i,p,yaw,pitch,w,h,l)=>{
  vrMdDummy.rotation.set(pitch,yaw,0,"YXZ");vrMdDummy.position.copy(p);vrMdDummy.scale.set(w,h,l);vrMdDummy.updateMatrix();mesh.setMatrixAt(i,vrMdDummy.matrix);
 };
 fx.cars.forEach((c,i)=>{
  c.u=mod(c.u+dt*c.v*c.dir/c.path.len,1);
  const u=clamp(c.u,.002,.998),p=c.path.curve.getPointAt(u),d=c.path.curve.getTangentAt(u).multiplyScalar(c.dir);
  p.x+=-d.z*abs(c.lane);p.z+=d.x*abs(c.lane);p.y+=.85;
  const yaw=Math.atan2(d.x,d.z),pitch=-Math.asin(clamp(d.y,-1,1));
  /* cars vanish on the culled spans so none float in mid-air */
  const k=c.path.open[Math.round(u*199)]?1:0;
  put(fx.body,i,p,yaw,pitch,2.1*k,1.25*k,c.long*k);
  const h=p.clone().addScaledVector(d,c.long*.5+.04),b=p.clone().addScaledVector(d,-c.long*.5-.04);
  put(fx.head,i,h,yaw,pitch,1.8*k,.28*k,.1);
  put(fx.tail,i,b,yaw,pitch,1.9*k,.3*k,.1);
 });
 for(const m of [fx.body,fx.head,fx.tail])m.instanceMatrix.needsUpdate=true;
 for(const tr of fx.trains)tr.cars.forEach((m,i)=>{
  const q=tr.s0+mod(t*tr.speed+tr.off+i*14.8,tr.len),p=point(q,tr.k*(roadHalfWidth(q)+6),2.2);
  m.position.copy(p);m.rotation.y=-heading(q);
 });
 for(const f of fx.fans){if(f.yaw)f.o.rotation.y=t*f.v;else f.o.rotation.z=t*f.v;}
 for(const tex of fx.falls)tex.offset.y=(t*1.8)%1;
 if(fx.rail)fx.rail.cars.forEach((m,i)=>{
  const u=mod(t*26/fx.rail.len-i*10.6/fx.rail.len,1),p=fx.rail.curve.getPointAt(u),d=fx.rail.curve.getTangentAt(u);
  m.position.copy(p);m.position.y+=2.4;m.rotation.set(-Math.asin(clamp(d.y,-1,1)),Math.atan2(d.x,d.z),0,"YXZ");
 });
 for(const h of fx.haulers){
  if(state==="race")h.s=h.home+mod(h.s-h.home+h.v*dt,h.span);
  const p=point(h.s,h.x,0);
  h.o.position.copy(p);
  const a=point(h.s+2,h.x,0).sub(p);
  h.o.rotation.set(Math.asin(clamp(a.y/max(.1,a.length()),-1,1)),-heading(h.s),0,"YXZ");
 }
 if(!player||!fx.heli)return;
 const s=state==="preview"?preview.s:player.s,dist=vrMdD(s),name=dist>=0?vrMdDistrict(s)[0]:"";
 const under=name==="sump"||name==="station"||name==="turbine";
 if(rain)rain.visible=!under;
 /* police helicopter shadows the leader through the upper city */
 const air=name==="roof"||name==="needle"||name==="skt"||name==="cloudline";
 fx.heli.g.visible=air;
 if(air){
  const p=point(s+46,sin(t*.5)*15,23+sin(t*.8)*2);
  fx.heli.g.position.copy(p);fx.heli.g.rotation.y=-heading(s+46);fx.heli.rotor.rotation.y=t*31;
 }
 /* storm over Stormcrown: forked lightning and thunder */
 const storm=name==="roof"||name==="needle"||name==="skt";
 fx.flash=max(0,fx.flash-dt);
 if(storm){
  fx.nextBolt-=dt;
  if(fx.nextBolt<=0){
   fx.nextBolt=2.5+Math.random()*4;fx.flash=.22;
   const c=point(s+220+Math.random()*160,(Math.random()-.5)*260,0),a=fx.bolt.geometry.attributes.position;
   let x=c.x,z=c.z;
   for(let i=0;i<24;i++){x+=(Math.random()-.5)*12;z+=(Math.random()-.5)*12;a.setXYZ(i,x,c.y+190-i*10,z);}
   a.needsUpdate=true;
   if(state==="race")beep(55,.55,.16,"sawtooth");
  }
 }
 fx.bolt.visible=fx.flash>0&&(fx.flash>.14||fx.flash<.08);
 if(vrAlState.shock>0&&hero){
  fx.ring.visible=true;
  const k=(t*3)%1;
  fx.ring.position.copy(hero.position);fx.ring.position.y+=.5;fx.ring.scale.setScalar(2+k*11);fx.ring.material.opacity=.85*(1-k);
 }else fx.ring.visible=false;
}
