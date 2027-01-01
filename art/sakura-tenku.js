/* VR_TK_BEGIN */
/* ================ TENKU PROTOCOL — CIRCUIT 07 (Sakura Heights) ================
   The original 5.16 km blossom lap is untouched up to VR_TK_A. There the road
   peels off the home straight and rejoins it at VR_TK_B:
     SENBON TORII        a thousand vermilion gates diving to the river
     KOI RIVER GORGE     zigzags under swinging temple bells
     YOMI CAVERNS        lantern-lit rose-quartz caverns, -40 m, rolling daruma
     GOSHINBOKU SPIRAL   two full turns round a colossal sacred cherry tree
     RYU DRAGON SPINE    stacked switchback highways under a jade dragon, +166 m
     TENKU SHRINE ISLES  floating temples, waterfalls, sky lanterns
     PAGODA INTERCHANGE  multi-level expressways back down to the valley
   Source of truth: art/sakura-tenku.js — re-apply with
   `node tools/apply-sakura-tenku.cjs`. */
const VR_TK_A=4860,VR_TK_B=5100,VR_TK_BASE=5160;
let VR_TK=null,vrTk=null,vrTkLegacy=false,vrTkRaw=null,vrTkBase=null;
const vrTkState={ride:null,used:{}};
const vrTkTex={};

function vrTkOn(){return trackIndex===6&&!!VR_TK&&!vrTkLegacy;}
function vrTkD(s){
 if(!vrTkOn())return -1;
 const d=mod(s,track.length)-VR_TK_A;
 return d>=0&&d<VR_TK.E?d:-1;
}
function vrTkIn(s){return vrTkD(s)>=0;}
function vrTkOrig(s){
 const q=mod(s,track.length);
 return q<VR_TK_A?q:vrTkIn(q)?VR_TK_A:q-VR_TK.E+(VR_TK_B-VR_TK_A);
}
function vrTkVal(d,key){
 const i=Math.floor(d),t=d-i,a=VR_TK.tab[i],b=VR_TK.tab[i+1]||a;
 return a[key]+(b[key]-a[key])*t;
}

/* Turtle route. Arc degrees: positive = right. */
function vrTkCommands(){
 const S=(n,len)=>({n,len,a:0}),R=(n,r,deg)=>({n,len:r*Math.abs(deg)*PI/180,a:deg*PI/180});
 const zig=(n,r,d)=>[R(n,r,-d),R(n,r,d),R(n,r,d),R(n,r,-d)];
 return [
  R("fork",80,90),S("senbon",230),...zig("gorge",105,34),
  R("yr",90,90),S("drop",60),...zig("yomi",100,36),...zig("yomi",100,-36),R("yl",95,-90),S("lake",300),R("ln",100,-90),
  S("root",300),R("tree",100,-720),S("link",840),
  S("sp1",230),R("h1",58,180),S("sp2",230),R("h2",58,-180),S("sp3",230),
  R("tw",110,-90),S("tenku",230),S("isles",380),...zig("sky",120,30),R("il",100,-90),S("pagoda",383),...zig("fall",100,32),R("hw",90,90),S("home",132),R("merge",80,90)
 ];
}
const VR_TK_HEIGHT=[["fork",0],["senbon",-12],["gorge",-28],["yr",-34],["drop",-38],["yomi",-40],["yl",-40],["lake",-40],["ln",-36],["root",-18],["tree",96],["link",106],["sp1",118],["h1",126],["sp2",138],["h2",146],["sp3",158],["tw",168],["tenku",172],["isles",178],["sky",150],["il",122],["pagoda",74],["fall",32],["hw",14],["home",4],["merge",0]];

function vrTkBuild(){
 VR_TK=null;
 const cmds=vrTkCommands();
 const trace=()=>{
  let x=0,f=0,h=0;
  for(const c of cmds){
   const n=Math.max(1,Math.ceil(c.len));
   for(let i=0;i<n;i++){const m=h+c.a*(i+.5)/n,ds=c.len/n;x+=sin(m)*ds;f+=cos(m)*ds;}
   h+=c.a;
  }
  return{x,f};
 };
 /* Exact closure: "home" runs west, "pagoda" runs south. */
 const home=cmds.find(c=>c.n==="home"),south=cmds.find(c=>c.n==="pagoda");
 const need=elevationFreeForward();
 for(let pass=0;pass<4;pass++){
  const e=trace();
  home.len=Math.max(40,home.len+e.x);
  south.len=Math.max(120,south.len+(e.f-need));
 }
 let total=0;
 const marks={};
 for(const c of cmds){
  c.s0=total;total+=c.len;c.s1=total;
  if(marks[c.n])marks[c.n].s1=c.s1;else marks[c.n]={s0:c.s0,s1:c.s1};
 }
 const E=Math.round(total),k=total/E;
 for(const n in marks){marks[n].s0/=k;marks[n].s1/=k;}
 const keys=[[0,0]];
 for(const [n,y] of VR_TK_HEIGHT)keys.push([marks[n].s1,y]);
 keys[keys.length-1]=[E,0];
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
 const ys=smoothArr(smoothArr(raw,30),30);
 const hA=heading(VR_TK_A),yA=elevation(VR_TK_A),yB=elevation(VR_TK_B);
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
 const within=(m,n)=>m>marks[n].s0&&m<marks[n].s1;
 for(let m=0;m<=E;m++){
  const end=min(m,E-m),ramp=vrSmoothstep(clamp(end/60,0,1));
  const wide=["lake","link","tenku","isles","pagoda"].some(n=>within(m,n));
  tab.push({
   h:lerp(rawH[m],hs[m],vrSmoothstep(clamp(end/14,0,1))),
   k:ks[m],
   y:ys[m]*vrSmoothstep(clamp(end/40,0,1))+lerp(yA,yB,m/E),
   g:0,
   b:clamp(ks[m]*13,-.22,.22)*ramp,
   w:lerp(8.6,wide?11.6:10.2,ramp)
  });
 }
 for(let m=0;m<=E;m++){
  const a=tab[Math.max(0,m-1)],b=tab[Math.min(E,m+1)];
  tab[m].g=(b.y-a.y)/((m>0&&m<E)?2:1);
 }
 VR_TK={E,tab,marks,total:VR_TK_BASE-(VR_TK_B-VR_TK_A)+E};
 track.length=VR_TK.total;
}
/* Northward distance covered by the original road between A and B. */
function elevationFreeForward(){
 if(!vrTkRaw)return VR_TK_B-VR_TK_A;
 const n=vrTkRaw.length;
 return vrTkRaw[VR_TK_A%n].z-vrTkRaw[VR_TK_B%n].z;
}

function vrTkSnapshot(){
 return{fineSamples,fineCount,samples,sampleCount,mapBounds,vrTrackGrid,vrZones,vrSplits,vrTunnels,vrBridges,len:track.length};
}
function vrTkRestore(s){
 fineSamples=s.fineSamples;fineCount=s.fineCount;samples=s.samples;sampleCount=s.sampleCount;mapBounds=s.mapBounds;
 vrTrackGrid=s.vrTrackGrid;vrZones=s.vrZones;vrSplits=s.vrSplits;vrTunnels=s.vrTunnels;vrBridges=s.vrBridges;track.length=s.len;
}
function vrTkBuildSamples(){
 VR_TK=null;vrTk=null;vrTkRaw=null;vrTkLegacy=true;
 try{buildSamples();vrTkBase=vrTkSnapshot();vrTkRaw=fineSamples.map(p=>({x:p.x,z:p.z}));}finally{vrTkLegacy=false;}
 buildSamples();
}
/* Original stations are pinned to their original coordinates; the new district
   is hung between A and B. */
function vrTkPin(){
 if(trackIndex!==6||vrTkLegacy||!VR_TK||!vrTkRaw)return;
 const A=VR_TK_A,E=VR_TK.E,n=vrTkRaw.length;
 const first=fineSamples[A],last=fineSamples[A+E];
 const ra=vrTkRaw[A],rb=vrTkRaw[VR_TK_B%n];
 const ex=(rb.x-ra.x)-(last.x-first.x),ez=(rb.z-ra.z)-(last.z-first.z),fx=first.x,fz=first.z;
 const moved=[];
 for(let i=A;i<A+E;i++){const t=(i-A)/E,p=fineSamples[i];moved.push({x:ra.x+(p.x-fx)+ex*t,z:ra.z+(p.z-fz)+ez*t});}
 for(let i=0;i<fineSamples.length;i++){
  const p=fineSamples[i],q=i<A?vrTkRaw[i%n]:i<A+E?moved[i-A]:vrTkRaw[(i-E+VR_TK_B-A)%n];
  p.x=p.bx=q.x;p.z=p.bz=q.z;p.by=p.y;
 }
}

function vrTkRange(name,pad0=0,pad1=0){
 const m=VR_TK.marks[name];
 return{s0:VR_TK_A+m.s0+pad0,s1:VR_TK_A+m.s1-pad1};
}
function vrTkAt(name,f){const r=vrTkRange(name);return lerp(r.s0,r.s1,f);}
const VR_TK_DISTRICTS=[
 ["fork","SENBON GATE","#ff6a4a"],["senbon","THOUSAND TORII DESCENT","#ff6a4a"],["gorge","KOI RIVER GORGE","#6fd8ff"],["drop","YOMI DESCENT","#ff9ad5"],
 ["yl","YOMI LANTERN CAVERNS · -40 M","#ff9ad5"],["lake","MIRROR LAKE GROTTO","#8fe8ff"],["root","ROOTS OF THE WORLD TREE","#d9b48a"],["tree","GOSHINBOKU SPIRAL","#ffb7d5"],
 ["link","HEAVEN'S STAIR","#ffe08a"],["sp3","RYU DRAGON SPINE","#5fe0a8"],["isles","TENKU SHRINE ISLES · +178 M","#ffe08a"],["il","LANTERN SKYWAY","#ffa75a"],
 ["fall","PAGODA INTERCHANGE","#ff7a8a"],["merge","TAIKO BRIDGE HOME","#ff6a4a"]];
function vrTkDistrict(s){
 const d=vrTkD(s);
 if(d<0)return null;
 return VR_TK_DISTRICTS.find(x=>d<VR_TK.marks[x[0]].s1)||VR_TK_DISTRICTS[VR_TK_DISTRICTS.length-1];
}
function vrTkZoneName(s){return vrTkDistrict(s)[1];}
/* Cavern roof span, in district metres. */
function vrTkCave(){const M=VR_TK.marks;return[M.yr.s0+40,M.ln.s1+30];}
function vrTkInCave(s){const d=vrTkD(s);if(d<0)return false;const c=vrTkCave();return d>c[0]&&d<c[1];}

/* ------------------------------ SET PIECES ------------------------------ */
function vrTkPlanStunts(){
 const barrel=(name,f,side)=>{const s0=vrTkAt(name,f);vrZones.push({kind:"barrel",s0,s1:s0+16,len:16,side,land:s0+110});};
 const ramp=(name,lead,height,top=150)=>{
  const r=vrTkRange(name),s0=r.s0+lead,s1=s0+44,room=r.s1-s1-12,t=room/top,vy=Math.min(24,13*t-height/t);
  if(vy<7)return;
  const tf=(vy+Math.sqrt(vy*vy+52*height))/26;
  vrZones.push({kind:"ramp",s0,s1,len:44,height,vyMax:vy,land:s1+top*tf+10});
 };
 ramp("lake",36,4.6,140);
 ramp("link",70,6.8,160);
 ramp("pagoda",60,6,150);
 barrel("link",.52,1);barrel("link",.7,-1);
 barrel("isles",.22,1);barrel("isles",.6,-1);
 barrel("sp2",.35,1);
 const c=vrTkRange("tenku",24);
 vrZones.push({kind:"corkscrew",s0:c.s0,s1:c.s0+170,len:170,dir:1,helixA:-1,lift:12,maxBank:24,narrow:.86,narrowSpan:24});
 for(const [n,sign] of [["h1",1],["h2",-1]]){
  const w=vrTkRange(n,4,4);
  vrZones.push({kind:"bank",s0:w.s0,s1:w.s1,len:w.s1-w.s0,maxBank:38,lift:4.5,bankSign:sign});
 }
}
/* Curved barrel-roll ramps on the original blossom lap as well. */
function vrTkOriginalBarrels(){
 const ok=(a,b)=>{
  for(let q=a-30;q<b;q+=6)if(abs(curvature(q))>.0025||vrZoneAt(q)||vrTunnelAt(q)||vrSplitAt(q))return false;
  return !vrZones.some(z=>b>z.s0-50&&a<(z.land!==undefined?z.land:z.s1)+50);
 };
 let side=1,placed=0,last=-1000;
 for(let s0=120;s0<VR_TK_A-220&&placed<4;s0+=10)if(s0-last>800&&ok(s0,s0+105)){
  vrZones.push({kind:"barrel",s0,s1:s0+16,len:16,side,land:s0+105});side=-side;placed++;last=s0;
 }
 vrZones.sort((a,b)=>a.s0-b.s0);
}
function vrTkPlanGear(){
 vrTkOriginalBarrels();
 const free=s=>!vrZoneAt(s);
 const push=(type,list,extra)=>{for(const [n,f,x] of list){const s=vrTkAt(n,f);if(free(s))vrGear.push({type,s,x,cd:0,active:true,alive:true,timer:0,...extra});}};
 push("pad",[["senbon",.3,0],["drop",.5,0],["lake",.08,0],["root",.5,0],["tree",.3,0],["tree",.72,0],["link",.04,0],["link",.9,0],["sp1",.2,0],["sp3",.3,0],["isles",.05,0],["pagoda",.04,0],["home",.3,0]],{w:6.4});
 push("nitro",[["senbon",.75,-3],["gorge",.3,3],["yomi",.2,-3],["yomi",.7,3],["lake",.8,-3],["tree",.12,3],["tree",.55,-3],["tree",.9,3],["link",.35,0],["sp1",.7,3],["sp2",.7,-3],["sp3",.75,3],["isles",.45,3],["sky",.5,-3],["pagoda",.75,3],["fall",.5,-3]],{});
}

/* ------------------------------ SHORTCUTS -------------------------------- */
function vrTkShortcuts(){
 const make=(name,label,from,to,side,arc,color,bulge)=>{
  const w=roadHalfWidth(from);
  const A=point(from,side*w*.62,.05),B=point(to,0,.05);
  const fa=point(from+8,side*w*.62,.05).sub(A).setY(0).normalize(),fb=point(to+8,0,.05).sub(B).setY(0).normalize();
  const reach=max(40,A.distanceTo(B)*.38);
  const P1=A.clone().addScaledVector(fa,reach),P2=B.clone().addScaledVector(fb,-reach);
  P1.y=A.y+arc;P2.y=B.y+arc;
  for(const [P,h] of [[P1,from],[P2,to]]){const a=heading(h);P.x+=cos(a)*side*bulge;P.z+=sin(a)*side*bulge;}
  const curve=new T.CubicBezierCurve3(A,P1,P2,B);
  return{name,label,from,to,side,curve,color,len:curve.getLength(),skip:mod(to-from,track.length)};
 };
 return [
  make("koi","KOI FALLS LEAP",vrTkAt("gorge",.35),vrTkAt("yomi",.22),1,6,0x6fd8ff,6),
  make("crane","ORIGAMI CRANE GLIDE",vrTkAt("sp1",.5),vrTkAt("sp2",.5),1,16,0xff8ac0,0),
  make("dragon","DRAGON'S LEAP",vrTkAt("sp3",.62),vrTkAt("isles",.1),-1,24,0x5fe0a8,4)
 ];
}

/* ------------------------------- WORLD ----------------------------------- */
function vrTkMap(name,rx=1,ry=1){
 const key=name+rx+"x"+ry;
 if(vrTkTex[key])return vrTkTex[key];
 const t=new T.TextureLoader().load("maps/sk-"+name+".jpg");
 t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);
 t.anisotropy=quality===1?4:8;
 vrGlobalTextures.add(t);
 return vrTkTex[key]=t;
}
/* lit = self-illumination so interiors and shadowed faces keep their detail */
function vrTkMat(name,{rough=.75,metal=.05,lit=.1,bump=.4,color=0xffffff,rx=1,ry=1,glow=0xffd8c0}={}){
 const map=vrTkMap(name,rx,ry);
 return new T.MeshStandardMaterial({color,map,bumpMap:quality===1?null:map,bumpScale:bump,roughness:rough,metalness:metal,
  emissive:glow,emissiveMap:map,emissiveIntensity:lit,side:T.DoubleSide,envMap:material.glass.envMap,envMapIntensity:.4});
}

function vrTkBuildEnv(){
 const full=vrTkSnapshot(),start=world.children.length;
 const roadSet=new Set(world.children.map(o=>o.material));
 /* Original blossom scenery is built on the original survey, but it sees the
    full road grid so trees and banks keep clear of the new carriageway. */
 vrTkRestore(vrTkBase);vrTrackGrid=full.vrTrackGrid;vrTkLegacy=true;
 try{sakuraBuild();tourChunks();}finally{vrTkLegacy=false;vrTkRestore(full);}
 vrTkPurge(start);
 vrBuildTrackGear();
 vrTkBuildWorld(start,roadSet);
}
function vrTkPurge(start){
 const cells=new Map(),key=(x,z)=>Math.floor(x/48)+"_"+Math.floor(z/48);
 for(let s=VR_TK_A+20;s<VR_TK_A+VR_TK.E-20;s+=4){
  const p=point(s,0,0),k=key(p.x,p.z);
  if(!cells.has(k))cells.set(k,[]);
  cells.get(k).push(p);
 }
 const m=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),sc=new T.Vector3(),zero=new T.Matrix4().makeScale(0,0,0);
 for(const o of world.children.slice(start)){
  if(!o.isInstancedMesh)continue;
  let hit=0;
  for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,m);m.decompose(p,q,sc);
   const r=max(abs(sc.x),abs(sc.z))*.55+13,gx=Math.floor(p.x/48),gz=Math.floor(p.z/48),n=Math.ceil(r/48);
   let on=false;
   for(let a=-n;a<=n&&!on;a++)for(let b=-n;b<=n&&!on;b++)for(const c of cells.get((gx+a)+"_"+(gz+b))||[])
    if((c.x-p.x)**2+(c.z-p.z)**2<r*r&&p.y-abs(sc.y)*.5<c.y+12&&p.y+abs(sc.y)*.5>c.y-6){on=true;break;}
   if(on){o.setMatrixAt(i,zero);hit++;}
  }
  if(hit){o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();}
 }
}

function vrTkBuildWorld(envStart,roadMats){
 const rng=seeded(70707),E=VR_TK.E,M=VR_TK.marks,low=quality===1||softwareGL,A=VR_TK_A;
 const group=new T.Group();group.name="tenku-protocol";world.add(group);
 const fx=vrTk={group,time:0,cars:[],roads:[],bells:[],daruma:[],barrels:[],haulers:[],gold:[],lanterns:[],falls:[],clouds:[],shells:[],branches:vrTkShortcuts(),ring:null,burst:[],district:""};
 const col=new T.Color();

 /* road lookup for clearance */
 const road=[];
 for(let s=0;s<track.length;s+=4){const p=point(s,0,0);road.push({x:p.x,y:p.y,z:p.z,s});}
 const grid=new Map();
 for(const p of road){const k=Math.floor(p.x/64)+"_"+Math.floor(p.z/64);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(p);}
 const near=(x,z,r,fn)=>{
  const gx=Math.floor(x/64),gz=Math.floor(z/64),n=Math.ceil(r/64);
  for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++)for(const p of grid.get((gx+i)+"_"+(gz+j))||[])
   if((p.x-x)**2+(p.z-z)**2<r*r&&fn(p))return true;
  return false;
 };
 /* true when no racing line comes within r (plan view) between lowY and highY */
 const clear=(x,z,r,lowY=-1e9,highY=1e9)=>!near(x,z,r,p=>p.y>lowY&&p.y<highY);

 /* ---- ground: lower the original valley under the new road ---- */
 const vx=vrTkBase.mapBounds.x,vz=vrTkBase.mapBounds.z;
 const valleyY=(x,z)=>-54+12*sin((x-vx)*.021)*cos((z-vz)*.018)+8*sin((x-vx)*.035+(z-vz)*.028);
 for(const o of world.children.slice(envStart)){
  if(!o.geometry||o.geometry.parameters?.width!==3600)continue;
  const a=o.geometry.attributes.position;
  for(let i=0;i<a.count;i++){
   const x=a.getX(i)+o.position.x,z=a.getZ(i)+o.position.z;
   let cap=1e9;
   near(x,z,52,p=>{if(p.s>A-60&&p.s<A+E+60)cap=min(cap,p.y-11);return false;});
   if(a.getY(i)+o.position.y>cap)a.setY(i,cap-o.position.y);
  }
  a.needsUpdate=true;o.geometry.computeVertexNormals();
 }

 /* original hillsides, banks and rocks must never bury the new carriageway */
 /* tourChunks re-adds split road meshes after envStart: never touch those */
 for(const o of world.children.slice(envStart)){
  if(!o.isMesh||o.isInstancedMesh||roadMats.has(o.material)||o.geometry.parameters?.width===3600)continue;
  const a=o.geometry.attributes.position;
  if(!a||a.count<60)continue;
  let hit=false;
  for(let i=0;i<a.count;i++){
   const x=a.getX(i)+o.position.x,y=a.getY(i)+o.position.y,z=a.getZ(i)+o.position.z;
   let cap=1e9;
   near(x,z,40,p=>{if(p.s>A+30&&p.s<A+E-30&&y>p.y-1.6&&y<p.y+55)cap=min(cap,p.y-1.6+max(0,Math.hypot(p.x-x,p.z-z)-19)*.75);return false;});
   if(y>cap){a.setY(i,cap-o.position.y);hit=true;}
  }
  if(hit){a.needsUpdate=true;o.geometry.computeVertexNormals();o.geometry.computeBoundingSphere();}
 }

 const mat={
  lacquer:vrTkMat("lacquer",{rough:.34,metal:.08,lit:.16,bump:.2}),
  cavern:vrTkMat("cavern",{rough:.62,metal:.1,lit:.62,bump:1.2,glow:0xffc4ee}),
  bark:vrTkMat("bark",{rough:.95,lit:.18,bump:1.6}),
  temple:vrTkMat("temple",{rough:.72,lit:.42,bump:.3}),
  cliff:vrTkMat("cliff",{rough:.93,lit:.12,bump:1.4}),
  scales:vrTkMat("scales",{rough:.24,metal:.42,lit:.24,bump:.9}),
  kawara:vrTkMat("kawara",{rough:.42,metal:.3,lit:.08,bump:1,color:0xb9c0d4}),
  stone:vrTkMat("ishigaki",{rough:.92,lit:.1,bump:1.2}),
  koi:vrTkMat("koi",{rough:.08,metal:.35,lit:.36,bump:0,glow:0xbfe8ff}),
  lantern:new T.MeshBasicMaterial({map:vrTkMap("lantern"),color:0xffd9b0,toneMapped:false}),
  gold:standard(0xe0ac45,.28,.86),
  black:standard(0x17141a,.48,.25),
  glow:new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}),
  asphalt:new T.MeshStandardMaterial({map:vrGetTex("asphaltHi"),color:0x7b7880,roughness:.5,metalness:.18,side:T.DoubleSide,envMap:material.glass.envMap,envMapIntensity:.6})
 };

 /* textured triangle batches, flushed per stretch so culling stays effective */
 const batch=()=>({p:[],uv:[],c:[],idx:[]});
 const quad=(g,a,b,c,d,uv,color=0xffffff)=>{
  const i=g.p.length/3;col.set(color);
  for(const v of [a,b,c,d]){g.p.push(v.x,v.y,v.z);g.c.push(col.r,col.g,col.b);}
  g.uv.push(...(uv||[0,0,1,0,1,1,0,1]));g.idx.push(i,i+1,i+2,i,i+2,i+3);
 };
 const flush=(g,m)=>{
  if(!g.idx.length)return null;
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(g.p,3));
  geo.setAttribute("uv",new T.Float32BufferAttribute(g.uv,2));
  if(m.vertexColors)geo.setAttribute("color",new T.Float32BufferAttribute(g.c,3));
  geo.setIndex(g.idx);geo.computeVertexNormals();
  const mesh=addMesh(group,geo,m);g.p=[];g.uv=[];g.c=[];g.idx=[];return mesh;
 };
 const right=s=>{const a=heading(s);return V(cos(a),0,sin(a));};

 /* instanced buckets: one draw call per material per 400 m cell */
 const cube=new T.BoxGeometry(),pole=new T.CylinderGeometry(.5,.56,1,10),stoneG=new T.IcosahedronGeometry(.5,1),
  lanternG=new T.CylinderGeometry(.36,.36,1,14,4),crystalG=new T.OctahedronGeometry(.5,0),roofG=new T.ConeGeometry(.72,1,4,1),puffG=new T.IcosahedronGeometry(.5,2);
 {const a=lanternG.attributes.position;for(let i=0;i<a.count;i++){const k=1+.42*cos(a.getY(i)*PI);a.setX(i,a.getX(i)*k);a.setZ(i,a.getZ(i)*k);}lanternG.computeVertexNormals();}
 roofG.rotateY(PI/4);
 const buckets=new Map();
 const inst=(geo,m,o)=>{
  const key=geo.uuid+m.uuid+Math.floor(o.x/620)+"_"+Math.floor(o.z/620);
  let b=buckets.get(key);if(!b)buckets.set(key,b={geo,m,list:[]});
  b.list.push(o);
 };
 const P=(geo,m,p,w,h,d,ry=0,rz=0,rx=0,color)=>inst(geo,m,{x:p.x,y:p.y,z:p.z,w,h,d,ry,rz,rx,color});
 const beam=(m,a,b,w)=>{
  const dir=b.clone().sub(a),h=dir.length();if(h<.2)return;
  const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.normalize()),e=new T.Euler().setFromQuaternion(q,"YXZ");
  inst(pole,m,{x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:(a.z+b.z)/2,w,h,d:w,rx:e.x,ry:e.y,rz:e.z});
 };
 const glowP=(p,w,h,d,color,ry=0)=>P(cube,mat.glowSolid||(mat.glowSolid=new T.MeshBasicMaterial({toneMapped:false})),p,w,h,d,ry,0,0,color);
 const lant=(p,size,ry=0)=>{
  P(lanternG,mat.lantern,p,size,size*1.35,size,ry);
  P(cube,mat.black,V(p.x,p.y+size*.74,p.z),size*.62,size*.13,size*.62,ry);
  P(cube,mat.black,V(p.x,p.y-size*.74,p.z),size*.62,size*.13,size*.62,ry);
 };

 const zoneBusy=(s,pad)=>vrZones.some(z=>s>z.s0-pad&&s<z.s1+pad&&z.kind!=="ramp"&&z.kind!=="barrel");
 const cave=vrTkCave(),inCave=d=>d>cave[0]-10&&d<cave[1]+10;

 /* ---- forest floor filling the valley far below the sky roads ---- */
 {
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
  for(let d=0;d<E;d+=40){const p=point(A+d,0,0);x0=min(x0,p.x);x1=max(x1,p.x);z0=min(z0,p.z);z1=max(z1,p.z);}
  const W=x1-x0+1300,H=z1-z0+1300,src=vrTexCache.forest||vrTexCache.v8_t_grass,map=src.clone();
  map.wrapS=map.wrapT=T.MirroredRepeatWrapping;map.repeat.set(W/190,H/190);map.needsUpdate=true;
  const geo=new T.PlaneGeometry(W,H);geo.rotateX(-PI/2);
  const floor=addMesh(group,geo,new T.MeshLambertMaterial({map,color:0xc9b4bc}),(x0+x1)/2,-77,(z0+z1)/2);
  floor.renderOrder=-10;
 }

 /* ---- expressway structure: lacquer edge beam, tiled soffit, shrine piers ---- */
 {
  const under=batch(),edge=batch(),glow=batch();
  for(let d=0,n=0;d<E;d+=4,n++){
   const s=A+d,s2=A+min(E,d+4),w=roadHalfWidth(s)+1.5,w2=roadHalfWidth(s2)+1.5,u=d/9,u2=(d+4)/9;
   const tint=parseInt(vrTkDistrict(s)[2].slice(1),16);
   for(const k of [-1,1]){
    quad(edge,point(s,k*w,.04),point(s2,k*w2,.04),point(s2,k*w2,-1.1),point(s,k*w,-1.1),[u,.62,u2,.62,u2,.5,u,.5]);
    quad(under,point(s,k*w,-1.1),point(s2,k*w2,-1.1),point(s2,k*(w2-2.8),-2.9),point(s,k*(w-2.8),-2.9),[u,0,u2,0,u2,.4,u,.4]);
    quad(glow,point(s,k*(w+.07),-.5),point(s2,k*(w2+.07),-.5),point(s2,k*(w2+.07),-.66),point(s,k*(w+.07),-.66),null,tint);
    /* vermilion kouran railing along the open spans */
    if(!inCave(d)&&!zoneBusy(s,8)){
     const a=point(s,k*(w-.15),1.35),b=point(s2,k*(w2-.15),1.35);
     beam(mat.lacquer,a,b,.22);
     beam(mat.lacquer,point(s,k*(w-.15),0),a,.3);
     if(n%4===0)P(stoneG,mat.gold,V(a.x,a.y+.28,a.z),.5,.62,.5);
    }
   }
   quad(under,point(s,-w+2.8,-2.9),point(s2,-w2+2.8,-2.9),point(s2,w2-2.8,-2.9),point(s,w-2.8,-2.9),[u,0,u2,0,u2,1,u,1]);
   if(n%100===99){flush(edge,mat.lacquer);flush(under,mat.kawara);flush(glow,mat.glow);}
  }
  flush(edge,mat.lacquer);flush(under,mat.kawara);flush(glow,mat.glow);
  for(let d=46;d<E-30;d+=44){
   const s=A+d;
   if(zoneBusy(s,16)||inCave(d))continue;
   const top=point(s,0,-2.9),base=valleyY(top.x,top.z)-14,h=top.y-base;
   if(h<6)continue;
   const w=roadHalfWidth(s),r=right(s),ry=-heading(s);
   const legs=[-1,1].map(k=>top.clone().addScaledVector(r,k*w*.72));
   if(legs.some(q=>!clear(q.x,q.z,11,base-1,top.y-5)))continue;
   for(const q of legs){
    const stoneH=min(h*.42,34);
    P(cube,mat.stone,V(q.x,base+stoneH/2,q.z),4.6,stoneH,4.6,ry);
    P(pole,mat.lacquer,V(q.x,(base+stoneH+top.y)/2,q.z),2.1,max(1,h-stoneH),2.1,ry);
    P(cube,mat.gold,V(q.x,base+stoneH,q.z),5,.6,5,ry);
   }
   for(let y=top.y-1;y>base+min(h*.42,34);y-=18)P(cube,mat.lacquer,V(top.x,y,top.z),w*1.9,1.2,1.3,ry);
  }
 }

 /* ---- district portals: two-tier myojin gates with name boards ---- */
 const torii=(s,half,height,thick,withRoof)=>{
  const c=point(s,0,0),r=right(s),ry=-heading(s),y=c.y;
  for(const k of [-1,1]){
   const q=c.clone().addScaledVector(r,k*half);
   P(pole,mat.lacquer,V(q.x,y+height/2-.6,q.z),thick,height+1.2,thick);
   P(pole,mat.black,V(q.x,y+.35,q.z),thick*1.3,1.5,thick*1.3);
  }
  P(cube,mat.lacquer,V(c.x,y+height*.78,c.z),half*2+thick*2,thick*.7,thick*.6,ry);
  P(cube,mat.lacquer,V(c.x,y+height,c.z),half*2+thick*4,thick*.8,thick*1.1,ry);
  if(withRoof){
   P(cube,mat.black,V(c.x,y+height+thick*.65,c.z),half*2+thick*5,thick*.55,thick*1.5,ry);
   for(const k of [-1,1]){const q=c.clone().addScaledVector(r,k*(half+thick*3));P(cube,mat.black,V(q.x,y+height+thick*.95,q.z),thick*2,thick*.55,thick*1.5,ry,k*.28);}
  }
 };
 const gate=(s,title,sub,accent)=>{
  const w=roadHalfWidth(s),c=point(s,0,0),r=right(s);
  torii(s,w+2.6,13.5,1.5,true);
  const sign=addMesh(group,new T.PlaneGeometry(min(17,w*1.6),3.4),new T.MeshBasicMaterial({map:vrAlTextSign(title,sub,accent),side:T.DoubleSide,toneMapped:false}),c.x,c.y+8.6,c.z);
  sign.rotation.y=-heading(s);
  for(const k of [-1,1]){const q=c.clone().addScaledVector(r,k*(w+1));lant(V(q.x,c.y+7.4,q.z),1.5,-heading(s));}
 };
 gate(A+34,"TENKU PROTOCOL","CAVERNS · WORLD TREE · SKY SHRINES","#ff6a4a");
 gate(vrTkAt("gorge",.02),"KOI RIVER","GORGE ZIGZAG","#6fd8ff");
 gate(vrTkAt("yr",.2),"YOMI","LANTERN CAVERNS  -40 M","#ff9ad5");
 gate(vrTkAt("tree",.01),"GOSHINBOKU","DOUBLE SPIRAL ASCENT","#ffb7d5");
 gate(vrTkAt("sp1",.04),"RYU NO SENAKA","DRAGON SPINE SWITCHBACKS","#5fe0a8");
 gate(vrTkAt("isles",.02),"TENKU","SHRINE ISLES  +178 M","#ffe08a");
 gate(vrTkAt("pagoda",.02),"PAGODA","STACKED INTERCHANGE","#ff7a8a");

 /* ---- SENBON TORII: a thousand gates down to the river ---- */
 for(let s=vrTkAt("senbon",.04);s<vrTkAt("senbon",.97);s+=low?4.6:3.4){
  torii(s,roadHalfWidth(s)+1.9,8.6,.72,false);
 }
 for(let s=vrTkAt("fall",.1);s<vrTkAt("fall",.9);s+=11)torii(s,roadHalfWidth(s)+2.1,10,.9,true);
 for(let s=vrTkAt("home",0);s<vrTkAt("merge",.6);s+=16)torii(s,roadHalfWidth(s)+2.1,10,.9,true);

 /* ---- lantern avenues ---- */
 for(let d=20,i=0;d<E;d+=22,i++){
  const s=A+d;
  if(zoneBusy(s,10)||inCave(d))continue;
  const k=i%2?1:-1,w=roadHalfWidth(s),p=point(s,k*(w+2.4),0);
  if(!clear(p.x,p.z,w+1,p.y-4,p.y+9))continue;
  beam(mat.black,V(p.x,p.y-1,p.z),V(p.x,p.y+4,p.z),.28);
  P(cube,mat.stone,V(p.x,p.y+4.2,p.z),1.2,.35,1.2,-heading(s));
  lant(V(p.x,p.y+5,p.z),1,-heading(s));
  P(roofG,mat.kawara,V(p.x,p.y+6.2,p.z),1.7,.7,1.7,-heading(s));
 }

 /* ---- YOMI CAVERNS: rose-quartz vault, black koi lake, roots ---- */
 {
  const tunnelPts=fx.branches[0].curve.getSpacedPoints(110);
  const rock=batch(),water=batch(),vein=batch();
  const N=low?12:16,step=low?7:5;
  const ring=(d,i)=>{
   const s=A+d,w=roadHalfWidth(s),th=-.16+(PI+.32)*i/N;
   const n=1+.16*sin(d*.063+i*1.7)+.11*sin(d*.171-i*2.9)+.07*sin(d*.37+i*5.1);
   const end=min(d-cave[0],cave[1]-d),flare=1+.35*(1-vrSmoothstep(clamp(end/40,0,1)));
   return point(s,-cos(th)*(w+9)*n*flare,-2+sin(th)*19*n*flare);
  };
  let n=0;
  for(let d=cave[0];d<cave[1]-step;d+=step,n++){
   for(let i=0;i<N;i++){
    const a=ring(d,i),b=ring(d+step,i),c=ring(d+step,i+1),e=ring(d,i+1);
    /* leave skylight windows so the sky shines into the grotto */
    if(i>=N/2-1&&i<=N/2&&Math.floor(d/70)%3===1)continue;
    const mx=(a.x+c.x)/2,my=(a.y+c.y)/2,mz=(a.z+c.z)/2;
    if(tunnelPts.some(q=>(q.x-mx)**2+(q.z-mz)**2<64&&abs(q.y+2-my)<6))continue;
    quad(rock,a,b,c,e,[d/22,i/4,(d+step)/22,i/4,(d+step)/22,(i+1)/4,d/22,(i+1)/4]);
   }
   const s=A+d,s2=A+d+step;
   for(const k of [-1,1]){
    const w=roadHalfWidth(s)+1.4,w2=roadHalfWidth(s2)+1.4;
    quad(water,point(s,k*w,-3.1),point(s2,k*w2,-3.1),point(s2,k*(w2+10),-3.1),point(s,k*(w+10),-3.1),[d/18,0,(d+step)/18,0,(d+step)/18,.6,d/18,.6]);
    quad(vein,point(s,k*(w+.4),-2.9),point(s2,k*(w2+.4),-2.9),point(s2,k*(w2+.8),-2.9),point(s,k*(w+.8),-2.9),null,0xff77cc);
   }
   if(n%40===39){flush(rock,mat.cavern);flush(water,mat.koi);flush(vein,mat.glow);}
  }
  flush(rock,mat.cavern);flush(water,mat.koi);flush(vein,mat.glow);
  /* rock collars closing both portals */
  for(const d of [cave[0],cave[1]]){
   const s=A+d,w=roadHalfWidth(s);
   for(let i=0;i<=22;i++){
    const th=PI*i/22,p=point(s,-cos(th)*(w+14),-2+sin(th)*25);
    P(stoneG,mat.cliff,p,11+rng()*7,10+rng()*7,11+rng()*6,rng()*6,rng(),rng());
   }
   torii(s,w+3,14,1.7,true);
  }
  const crystal=new T.MeshStandardMaterial({color:0xffc2e6,emissive:0xff4fae,emissiveIntensity:1.25,roughness:.18,metalness:.25,transparent:true,opacity:.9});
  const jade=new T.MeshStandardMaterial({color:0xc2fff0,emissive:0x1fd6b0,emissiveIntensity:1.1,roughness:.18,metalness:.25});
  for(let d=cave[0]+14,i=0;d<cave[1]-14;d+=9,i++){
   const s=A+d,w=roadHalfWidth(s),k=i%2?1:-1,ry=-heading(s);
   const base=point(s,k*(w+4.6+rng()*3.4),-2.6);
   for(let j=0;j<4;j++){
    const h=1.6+rng()*(j?3:6.5);
    P(crystalG,i%5===0?jade:crystal,V(base.x+(rng()-.5)*3,base.y+h*.3,base.z+(rng()-.5)*3),.7+h*.12,h,.7+h*.12,rng()*3,(rng()-.5)*.9,(rng()-.5)*.9);
   }
   /* hanging chochin strings */
   if(i%2===0)for(const x of [-.72,-.24,.24,.72]){
    const q=point(s,x*w,10.6+abs(x)*1.4);
    beam(mat.black,q,V(q.x,q.y+5.5,q.z),.06);
    lant(V(q.x,q.y-.7,q.z),1.15,ry);
   }
   if(i%3===1)for(const side of [-1,1]){const q=point(s,side*(w+2.6),3.4);lant(q,1.5,ry);beam(mat.black,V(q.x,q.y-5.6,q.z),V(q.x,q.y-1,q.z),.24);}
   /* World Tree roots clawing down the vault */
   if(i%4===2){
    const pts=[],side=rng()<.5?-1:1;
    for(let j=0;j<=6;j++){const th=PI*(.5-side*.5*(j/6))+(rng()-.5)*.08;pts.push(point(s+j*2.2*(rng()-.3),-cos(th)*(w+7.4),-2.4+sin(th)*15.6));}
    addMesh(group,new T.TubeGeometry(new T.CatmullRomCurve3(pts),24,.55+rng()*.7,7,false),mat.bark);
   }
   /* cascades pouring through the rock */
   if(i%11===5){
    const q=point(s,k*(w+7.8),5);
    const m=new T.MeshBasicMaterial({map:vrTkFallTexture(),transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,color:0xd8f4ff});
    const sheet=addMesh(group,new T.PlaneGeometry(5,16),m,q.x,q.y,q.z);sheet.rotation.y=ry+PI/2;
    fx.falls.push(m.map);
   }
  }
 }

 /* ---- KOI RIVER: water ribbon and cliffs under the gorge ---- */
 {
  const water=batch();
  for(let s=vrTkAt("senbon",.4);s<vrTkAt("yr",.35);s+=8){
   const p=point(s,0,0),q=point(s+8,0,0),y=-46,r=right(s),r2=right(s+8);
   quad(water,V(p.x,y,p.z).addScaledVector(r,-38),V(q.x,y,q.z).addScaledVector(r2,-38),V(q.x,y,q.z).addScaledVector(r2,38),V(p.x,y,p.z).addScaledVector(r,38),[s/30,0,(s+8)/30,0,(s+8)/30,2.4,s/30,2.4]);
  }
  flush(water,mat.koi);
  for(let s=vrTkAt("senbon",.35),i=0;s<vrTkAt("yr",.2);s+=7,i++){
   for(const k of [-1,1]){
    const w=roadHalfWidth(s),p=point(s,k*(w+15+rng()*8),0);
    const h=16+rng()*24+(p.y+50)*.6;
    if(!clear(p.x,p.z,w+12,p.y-50,p.y+30))continue;
    P(stoneG,mat.cliff,V(p.x,-52+h*.42,p.z),13+rng()*10,h,13+rng()*10,rng()*6,(rng()-.5)*.25);
    if(i%2===0)vrTkBlossom(group,fx,V(p.x,-52+h*.86,p.z),7+rng()*6);
   }
  }
  /* great temple bells swinging over the zigzag */
  const bronze=standard(0x6d5a33,.36,.82);
  for(const [f,ph] of [[.3,0],[.58,2.1],[.84,4.2]]){
   const s=vrTkAt("gorge",f),w=roadHalfWidth(s),g=new T.Group();group.add(g);
   const body=addMesh(g,new T.LatheGeometry([[0,3.3],[1.1,3.1],[1.5,2.4],[1.55,.7],[1.95,0],[1.6,-.1]].map(p=>new T.Vector2(...p)),22),bronze,0,0,0);body.material.side=T.DoubleSide;
   for(const y of [.6,1.7])addMesh(g,new T.TorusGeometry(1.6,.11,8,28),mat.gold,0,y,0).rotation.x=PI/2;
   const rope=addMesh(g,new T.CylinderGeometry(.12,.12,11,8),mat.black,0,8.8,0);rope.castShadow=false;
   torii(s,w+3.4,15.4,1.2,true);
   fx.bells.push({o:g,s,ph,x:0});
  }
 }

 /* ---- GOSHINBOKU: the sacred tree inside the double spiral ---- */
 {
  const c=V(0,0,0);let n=0;
  const r=vrTkRange("tree");
  for(let s=r.s0;s<r.s0+(r.s1-r.s0)/2;s+=4){const p=point(s,0,0);c.x+=p.x;c.z+=p.z;n++;}
  c.x/=n;c.z/=n;
  const base=valleyY(c.x,c.z)-16,top=142;
  const trunk=new T.CylinderGeometry(30,56,top-base,56,48,true),a=trunk.attributes.position,uv=trunk.attributes.uv;
  for(let i=0;i<a.count;i++){
   const x=a.getX(i),y=a.getY(i),z=a.getZ(i),th=Math.atan2(z,x),u=(y/(top-base))+.5;
   const k=1+.15*sin(th*7+u*9)+.08*sin(th*17-u*23)+.5*Math.pow(1-u,7)*(1+sin(th*6));
   a.setX(i,x*k);a.setZ(i,z*k);uv.setXY(i,uv.getX(i)*6,u*6);
  }
  trunk.computeVertexNormals();
  addMesh(group,trunk,mat.bark,c.x,(base+top)/2,c.z);
  /* sacred shimenawa ropes with paper shide */
  const straw=standard(0xd9bd78,.9,0),paper=basic(0xfff6ec);
  for(const y of [12,66]){
   const rad=lerp(56,30,(y-base)/(top-base))*1.2+1;
   addMesh(group,new T.TorusGeometry(rad,1.7,10,72),straw,c.x,y,c.z).rotation.x=PI/2;
   for(let i=0;i<24;i++){const th=TAU*i/24;for(let j=0;j<3;j++)P(cube,paper,V(c.x+cos(th)*(rad+1.8)+(j%2?.5:-.5),y-2-j*1.5,c.z+sin(th)*(rad+1.8)),1.1,1.6,.12,-th+PI/2);}
  }
  /* limbs and canopy above the highest deck */
  const canopy=[];
  for(let i=0;i<14;i++){
   const th=TAU*i/14+rng()*.3,reach=70+rng()*85,y0=112+rng()*26;
   const pts=[V(c.x+cos(th)*12,y0-14,c.z+sin(th)*12),V(c.x+cos(th)*reach*.38,y0+24,c.z+sin(th)*reach*.38),V(c.x+cos(th+.2)*reach*.72,y0+36+rng()*14,c.z+sin(th+.2)*reach*.72),V(c.x+cos(th+.34)*reach,y0+30+rng()*18,c.z+sin(th+.34)*reach)];
   const curve=new T.CatmullRomCurve3(pts);
   for(let q=0;q<3;q++){
    const seg=new T.CatmullRomCurve3([curve.getPoint(q/3),curve.getPoint((q+.5)/3),curve.getPoint((q+1)/3)]);
    addMesh(group,new T.TubeGeometry(seg,12,6.4-q*2,9,false),mat.bark);
   }
   for(let q=.38;q<=1.01;q+=.155)canopy.push(curve.getPoint(min(1,q)));
  }
  for(let i=0;i<22;i++){const th=rng()*TAU,d=rng()*58;canopy.push(V(c.x+cos(th)*d,160+rng()*40,c.z+sin(th)*d));}
  for(const p of canopy){if(clear(p.x,p.z,30,p.y-40,p.y+12))vrTkBlossom(group,fx,V(p.x,p.y+rng()*8,p.z),30+rng()*18);}
  /* living boughs that arch out over both turns of the spiral */
  for(let s=r.s0+30,i=0;s<r.s1-30;s+=46,i++){
   const p=point(s,0,0),dir=V(p.x-c.x,0,p.z-c.z).normalize(),tan=V(-dir.z,0,dir.x);
   const at=(d,y,side=0)=>V(c.x+dir.x*d+tan.x*side,y,c.z+dir.z*d+tan.z*side),R=Math.hypot(p.x-c.x,p.z-c.z);
   const curve=new T.CatmullRomCurve3([at(30,p.y+2),at(R*.58,p.y+14,5),at(R-12,p.y+22,-2),at(R+3,p.y+24,2),at(R+24,p.y+17,8)]);
   addMesh(group,new T.TubeGeometry(curve,20,2.1,8,false),mat.bark);
   for(const u of [.56,.72,.86,1]){const q=curve.getPoint(u);vrTkBlossom(group,fx,V(q.x,q.y+3.5,q.z),11+rng()*6);}
   for(const x of [-6,6]){const q=point(s,x,14.5);lant(q,1.5,-heading(s));beam(mat.black,V(q.x,q.y+1,q.z),V(q.x,q.y+8,q.z),.07);}
  }
  /* lantern rings floating round the trunk */
  for(const [y,rad,count] of [[-6,84,34],[34,76,32],[84,66,30]])for(let i=0;i<count;i++){
   const th=TAU*i/count,p=V(c.x+cos(th)*rad,y+2*sin(th*5),c.z+sin(th)*rad);
   lant(p,2.2,-th);
  }
  /* mountain shrine village at its roots */
  for(let i=0;i<40;i++){
   const th=TAU*i/40+rng()*.1,d=138+rng()*70,x=c.x+cos(th)*d,z=c.z+sin(th)*d,y=valleyY(x,z);
   if(!clear(x,z,19,y-30,y+36))continue;
   vrTkTemple(P,{cube,roofG,pole},mat,V(x,y,z),12+rng()*8,1+(rng()*2|0),-th+PI/2);
  }
  fx.tree=c;
 }

 /* ---- RYU: jade dragon coiling across the stacked switchbacks ---- */
 {
  const a=point(vrTkAt("sp1",.5),0,0),b=point(vrTkAt("sp3",.5),0,0),mid=a.clone().add(b).multiplyScalar(.5);
  const along=right(vrTkAt("sp1",.5)),fwd=V(along.z,0,-along.x),half=a.distanceTo(b)*.5;
  const at=(u,f,y)=>mid.clone().addScaledVector(along,u).addScaledVector(fwd,f).setY(y);
  const y=mid.y;
  const path=new T.CatmullRomCurve3([
   at(half+64,-150,y-60),at(half+26,-92,y+6),at(half-8,-68,y+30),at(8,-56,y+6),at(-half+6,-30,y+36),
   at(-half-34,4,y+2),at(-half+2,40,y+34),at(-6,52,y+8),at(half+2,66,y+38),at(half+30,104,y+18),at(half-30,158,y+44),at(2,176,y+56)
  ]);
  const N=low?360:620,R=12,geo=new T.TubeGeometry(path,N,5.2,R,false),pos=geo.attributes.position,uv=geo.attributes.uv;
  for(let i=0;i<=N;i++){
   const u=i/N,c=path.getPointAt(u),k=.16+.84*vrSmoothstep(clamp(u/.42,0,1));
   for(let j=0;j<=R;j++){const v=i*(R+1)+j;pos.setXYZ(v,c.x+(pos.getX(v)-c.x)*k,c.y+(pos.getY(v)-c.y)*k,c.z+(pos.getZ(v)-c.z)*k);uv.setXY(v,u*74,j/R*3);}
  }
  geo.computeVertexNormals();
  addMesh(group,geo,mat.scales);
  /* dorsal flames */
  const flame=standard(0xd8582a,.4,.35);
  for(let u=.03;u<.97;u+=.0085){const p=path.getPointAt(u),k=.16+.84*vrSmoothstep(clamp(u/.42,0,1)),t=path.getTangentAt(u);P(roofG,flame,V(p.x,p.y+6.4*k,p.z),1.5*k,4.6*k,2.4*k,Math.atan2(t.x,t.z),0,-.5);}
  /* head */
  const head=new T.Group(),end=path.getPointAt(1),dir=path.getTangentAt(1);
  head.position.copy(end);head.rotation.y=Math.atan2(dir.x,dir.z);group.add(head);
  const part=(g,m,x,yy,z,w,h,d,rx=0,rz=0)=>{const o=addMesh(head,g,m,x,yy,z);o.scale.set(w,h,d);o.rotation.set(rx,0,rz);return o;};
  part(puffG,mat.scales,0,1,4,17,14,20);part(puffG,mat.scales,0,.5,14,11,8,17);part(puffG,mat.scales,0,-5,11,9,4,17,.34);
  const ivory=standard(0xf0e2c4,.46,.12),ember=new T.MeshBasicMaterial({color:0xffc233,toneMapped:false});
  for(const k of [-1,1]){
   part(puffG,ember,k*6,4.4,10,3,3,3);
   part(roofG,mat.gold,k*5,12,-3,3,17,3,-.8,-k*.32);
   part(roofG,ivory,k*3.4,-1.8,18,1.2,4,1.2,PI);
   const whisker=new T.CatmullRomCurve3([V(k*3,0,21),V(k*11,3,18),V(k*19,-1,8),V(k*23,5,-8)]);
   addMesh(head,new T.TubeGeometry(whisker,28,.5,6,false),mat.gold);
   for(let i=0;i<7;i++)part(roofG,flame,k*(8-i*.4),6-i*2,-2-i,2.4,9,2.4,-1.4,-k*(.6+i*.18));
  }
  const orb=addMesh(group,new T.SphereGeometry(5,24,16),new T.MeshBasicMaterial({color:0xfff0b8,toneMapped:false}),end.x+dir.x*38,end.y-1,end.z+dir.z*38);
  fx.orb=orb;
 }

 /* ---- TENKU: floating shrine isles, waterfalls and cloud sea ---- */
 {
  const isle=(x,y,z,rad)=>{
   const g=new T.ConeGeometry(rad,rad*1.7,18,6,true),a=g.attributes.position,uv=g.attributes.uv;
   for(let i=0;i<a.count;i++){
    const px=a.getX(i),py=a.getY(i),pz=a.getZ(i),th=Math.atan2(pz,px),u=py/(rad*1.7)+.5;
    const k=1+.2*sin(th*5+u*11)+.12*sin(th*11-u*17);
    a.setX(i,px*k);a.setZ(i,pz*k);uv.setXY(i,uv.getX(i)*4,u*2);
   }
   g.computeVertexNormals();
   const m=addMesh(group,g,mat.cliff,x,y-rad*.85,z);m.rotation.x=PI;
   addMesh(group,new T.CylinderGeometry(rad*1.04,rad*1.02,2.6,18),mat.stone,x,y,z);
   vrTkTemple(P,{cube,roofG,pole},mat,V(x,y+1.3,z),rad*.78,rad>26?3:2,rng()*6);
   for(let i=0;i<7;i++){const th=rng()*TAU;vrTkBlossom(group,fx,V(x+cos(th)*rad*.76,y+6,z+sin(th)*rad*.76),8+rng()*7);}
   const fm=new T.MeshBasicMaterial({map:vrTkFallTexture(),transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false});
   const fall=addMesh(group,new T.PlaneGeometry(rad*.28,90),fm,x+rad*.98,y-46,z);fall.rotation.y=PI/2;fx.falls.push(fm.map);
  };
  for(const [n,from,to,count] of [["tw",0,1,2],["tenku",0,1,3],["isles",.1,.95,5],["sky",.1,.9,3]]){
   for(let i=0;i<count;i++){
    const s=vrTkAt(n,lerp(from,to,(i+.5)/count)),k=(i%2?1:-1),rad=18+rng()*18;
    for(let tries=0;tries<6;tries++){
     const p=point(s,k*(rad+34+rng()*50+tries*16),0);
     if(!clear(p.x,p.z,rad+17,p.y-70,p.y+60))continue;
     isle(p.x,p.y-10+rng()*26,p.z,rad);break;
    }
   }
  }
  const cm=new T.MeshBasicMaterial({map:vrTkCloudTexture(),transparent:true,depthWrite:false,opacity:.62,side:T.DoubleSide,fog:false});
  const cg=new T.PlaneGeometry(1,1);cg.rotateX(-PI/2);
  for(let i=0,m=0;i<260&&m<(low?34:70);i++){
   const s=vrTkAt("sp1",0)+rng()*(vrTkAt("sky",1)-vrTkAt("sp1",0)),p=point(s,(rng()-.5)*520,0),y=54+rng()*26;
   if(!clear(p.x,p.z,40,y-10,y+10))continue;
   const o=addMesh(group,cg,cm,p.x,y,p.z);o.scale.set(110+rng()*150,1,70+rng()*90);o.rotation.y=rng()*6;o.renderOrder=2;fx.clouds.push({o,x:p.x,ph:rng()*6});m++;
  }
  /* rising sky lanterns */
  const n=low?130:320,geo=lanternG,mesh=new T.InstancedMesh(geo,mat.lantern,n);mesh.frustumCulled=false;group.add(mesh);
  for(let i=0;i<n;i++){
   const s=vrTkAt("link",.4)+rng()*(vrTkAt("il",1)-vrTkAt("link",.4)),p=point(s,(rng()<.5?-1:1)*(22+rng()*130),0);
   fx.lanterns.push({x:p.x,z:p.z,y:p.y-30+rng()*80,ph:rng()*6,k:1.1+rng()*1.3});
  }
  fx.sky=mesh;
 }

 /* ---- PAGODA INTERCHANGE: five-storey towers between the decks ---- */
 for(const [n,f,k] of [["link",.15,1],["link",.45,-1],["link",.82,1],["il",.5,1],["pagoda",.2,-1],["pagoda",.55,1],["pagoda",.9,-1],["fall",.4,1],["fall",.8,-1],["root",.4,1],["root",.7,-1]]){
  const s=vrTkAt(n,f);
  for(let t=0;t<6;t++){
   const p=point(s,k*(44+t*20),0),y=valleyY(p.x,p.z)-4;
   if(!clear(p.x,p.z,26))continue;
   const floors=6,h=clamp(p.y-y+18,50,190)/floors;
   let w=24;
   for(let i=0;i<floors;i++){
    P(cube,mat.temple,V(p.x,y+i*h+h*.36,p.z),w*.62,h*.74,w*.62,.4);
    P(roofG,mat.kawara,V(p.x,y+i*h+h*.86,p.z),w,h*.34,w,.4);
    for(const [a,b] of [[1,1],[-1,1],[1,-1],[-1,-1]])lant(V(p.x+a*w*.34,y+i*h+h*.64,p.z+b*w*.34),1.6);
    w*=.9;
   }
   P(pole,mat.gold,V(p.x,y+floors*h+7,p.z),1.1,14,1.1);
   for(let j=0;j<5;j++)P(cube,mat.gold,V(p.x,y+floors*h+4+j*2,p.z),4-j*.6,.35,4-j*.6,.4);
   break;
  }
 }

 /* ---- valley forest and village beneath every new span ---- */
 for(let d=0,i=0;d<E;d+=low?17:11,i++){
  if(inCave(d))continue;
  for(const k of [-1,1]){
   const p=point(A+d,k*(24+rng()*120),0),y=valleyY(p.x,p.z);
   if(!clear(p.x,p.z,19,y-30,y+40))continue;
   if(rng()<.13)vrTkTemple(P,{cube,roofG,pole},mat,V(p.x,y,p.z),9+rng()*7,1+(rng()*2|0),rng()*6);
   else{
    const size=11+rng()*11;
    beam(mat.bark,V(p.x,y-3,p.z),V(p.x,y+size*.5,p.z),1);
    vrTkBlossom(group,fx,V(p.x,y+size*.62,p.z),size);
   }
  }
 }

 /* ---- MULTIPLE HIGHWAYS: stacked, zigzagging carriageways with traffic ---- */
 {
  const routes=[];
  const beside=(a,f0,b,f1,off,dh,zig=0,wave=150)=>{
   const s0=vrTkAt(a,f0),s1=vrTkAt(b,f1),pts=[];
   for(let q=s0,i=0;q<s1;q+=26,i++){
    const taper=vrSmoothstep(clamp(min(q-s0,s1-q)/120,0,1));
    const p=point(q,off+zig*sin(q/wave*TAU),0);
    pts.push([p.x,p.y+dh*(.4+.6*taper),p.z]);
   }
   if(pts.length>3)routes.push(pts);
  };
  beside("senbon",0,"gorge",1,66,24,22,190);
  beside("senbon",.2,"gorge",1,-72,38,18,160);
  beside("root",0,"root",1,-46,26,12,120);
  beside("link",0,"link",1,46,-24,16,170);
  beside("link",0,"link",1,-54,18,24,240);
  beside("link",.1,"link",.95,84,14,30,300);
  beside("sp1",0,"sp1",1,-48,-22,10,100);
  beside("sp3",0,"sp3",1,50,-30,10,100);
  beside("sp3",0,"sp3",1,88,14,18,130);
  beside("tw",0,"sky",1,-70,-46,30,220);
  beside("tenku",0,"isles",1,96,-58,24,260);
  beside("il",0,"fall",1,48,-14,14,130);
  beside("il",0,"fall",1,-50,20,20,150);
  beside("pagoda",0,"hw",1,90,34,26,170);
  beside("fall",0,"merge",1,-58,-18,12,110);
  /* crossing viaducts sweeping overhead and underneath the racing line */
  for(const [n,f,dy,len] of [["senbon",.62,26,210],["root",.55,30,200],["link",.3,-26,260],["link",.62,30,260],["link",.9,-38,240],["isles",.5,-52,260],["pagoda",.35,28,230],["pagoda",.7,-22,230],["fall",.5,34,200]]){
   const s=vrTkAt(n,f),p=point(s,0,0),r=right(s),fw=V(r.z,0,-r.x),pts=[];
   for(let i=-6;i<=6;i++){const u=i/6,q=p.clone().addScaledVector(r,u*len).addScaledVector(fw,32*sin(u*PI*2));pts.push([q.x,p.y+dy+u*u*10,q.z]);}
   routes.push(pts);
  }
  const arch=pts=>{
   const base=new T.CatmullRomCurve3(pts.map(p=>V(...p))),N=Math.ceil(base.getLength()/10),Q=base.getSpacedPoints(N);
   for(let pass=0;pass<2;pass++){
    const need=Q.map(p=>{let lift=0;near(p.x,p.z,25,q=>{if(p.y>q.y-12&&p.y<q.y+15)lift=max(lift,q.y+17-p.y);return false;});return lift;});
    const wide=need.map((_,i)=>{let m=0;for(let k=-9;k<=9;k++)m=max(m,(need[i+k]||0)*(abs(k)<5?1:1-(abs(k)-4)/6));return m;});
    wide.forEach((v,i)=>{Q[i].y+=v;});
   }
   return new T.CatmullRomCurve3(Q.filter((_,i)=>i%3===0||i===Q.length-1));
  };
  const ribbon=batch(),side=batch(),glow=batch();
  routes.forEach((pts,ri)=>{
   const curve=arch(pts),len=curve.getLength(),N=Math.ceil(len/8),open=[];
   let prev=null;
   for(let i=0;i<=N;i++){
    const u=i/N,p=curve.getPointAt(u),t=curve.getTangentAt(u),r=V(-t.z,0,t.x).normalize();
    const ok=clear(p.x,p.z,19,p.y-9,p.y+12)&&!near(p.x,p.z,30,q=>{const d=q.s-A;return inCave(d)&&p.y<q.y+24;});open.push(ok);
    const cur={l:p.clone().addScaledVector(r,-6.5),r:p.clone().addScaledVector(r,6.5),p,rv:r};
    if(prev&&ok&&open[i-1]){
     const v=i*8/14,v0=(i-1)*8/14;
     quad(ribbon,prev.l,prev.r,cur.r,cur.l,[0,v0,1,v0,1,v,0,v]);
     for(const k of ["l","r"]){
      const up=q=>q.clone().add(V(0,1,0)),dn=q=>q.clone().add(V(0,-1.9,0));
      quad(side,up(prev[k]),up(cur[k]),dn(cur[k]),dn(prev[k]),[v0,.6,v,.6,v,.35,v0,.35]);
      quad(glow,up(prev[k]),up(cur[k]),up(cur[k]).add(V(0,.3,0)),up(prev[k]).add(V(0,.3,0)),null,[0xffb35c,0xff77b0,0xffe9a8][ri%3]);
     }
     if(i%2){const m=(q,x)=>q.p.clone().addScaledVector(q.rv,x).add(V(0,.07,0));quad(glow,m(prev,-.16),m(prev,.16),m(cur,.16),m(cur,-.16),null,0xf4f0ff);}
    }
    if(ok&&i%9===0){
     const base=valleyY(p.x,p.z)-14,h=p.y-1.9-base;
     if(h>5&&clear(p.x,p.z,13,base-1,p.y-4)){
      P(pole,mat.lacquer,V(p.x,base+h/2,p.z),2,h,2);
      P(cube,mat.stone,V(p.x,base+7,p.z),4,14,4);
      P(cube,mat.lacquer,V(p.x,p.y-2.5,p.z),13,1.2,1.8,Math.atan2(t.x,t.z));
     }
    }
    if(ok&&i%6===0){const q=cur[i%12?"l":"r"];lant(V(q.x,q.y+2,q.z),.9);}
    prev=cur;
   }
   flush(ribbon,mat.asphalt);flush(side,mat.lacquer);flush(glow,mat.glow);
   fx.roads.push({curve,len,open});
   const count=low?3:6;
   for(let i=0;i<count;i++)fx.cars.push({road:ri,u:i/count+rng()*.05,v:24+rng()*20,dir:i%2?1:-1,long:4+rng()*2,color:[0xf2eee8,0xd23b2a,0x1d2740,0xf08fb4,0x22242c,0xe2b04a][(i+ri)%6]});
  });
  const count=fx.cars.length,make=m=>{const o=new T.InstancedMesh(cube,m,count);o.frustumCulled=false;group.add(o);return o;};
  fx.body=make(new T.MeshStandardMaterial({roughness:.22,metalness:.68,envMap:material.glass.envMap}));
  fx.cab=make(standard(0x10131c,.08,.8));
  fx.head=make(basic(0xfff0cf));fx.tail=make(basic(0xff2a1a));
  fx.cars.forEach((c,i)=>fx.body.setColorAt(i,col.set(c.color)));
 }

 /* ---- barrel-roll ramps: curved lacquer wedges on one half of the road ---- */
 {
  const wedge=batch(),skirt=batch(),mark=batch();
  for(const z of vrZones){
   if(z.kind!=="barrel")continue;
   const k=z.side,at=(s,f)=>{const u=clamp((s-(z.s0-4))/(z.s1-z.s0+4),0,1),w=roadHalfWidth(s);return point(s,k*lerp(.8,w-.35,f),.05+Math.pow(u,1.4)*f*f*2.4);};
   for(let s=z.s0-4;s<z.s1-.1;s+=2){
    const s2=min(z.s1,s+2);
    for(let i=0;i<5;i++)quad(wedge,at(s,i/5),at(s2,i/5),at(s2,(i+1)/5),at(s,(i+1)/5),[i/5,s/6,i/5,s2/6,(i+1)/5,s2/6,(i+1)/5,s/6],0xffffff);
    const w=roadHalfWidth(s)-.35,w2=roadHalfWidth(s2)-.35;
    quad(skirt,at(s,1),at(s2,1),point(s2,k*w2,0),point(s,k*w,0),[s/6,.5,s2/6,.5,s2/6,0,s/6,0]);
    const lift=p=>p.add(V(0,.04,0));
    quad(mark,lift(at(s,.94)),lift(at(s2,.94)),lift(at(s2,1)),lift(at(s,1)),null,0xffd45e);
    if(Math.round((s-z.s0)/2)%2===0)quad(mark,lift(at(s,.1)),lift(at(s+.7,.1)),lift(at(s+2,.55)),lift(at(s+1.3,.55)),null,0xfff1d0);
   }
   flush(wedge,mat.lacquer);flush(skirt,mat.kawara);flush(mark,mat.glow);
  }
 }

 /* ---- shortcut ribbons with lantern-lit rails ---- */
 {
  const ribbon=batch(),side=batch(),glow=batch();
  for(const b of fx.branches){
   const N=Math.ceil(b.len/5);let prev=null;
   for(let i=0;i<=N;i++){
    const u=i/N,p=b.curve.getPointAt(u),t=b.curve.getTangentAt(u),r=V(-t.z,0,t.x).normalize();
    p.y-=.12;
    const wd=lerp(2.9,4.4,sin(PI*u));
    const cur={l:p.clone().addScaledVector(r,-wd),r:p.clone().addScaledVector(r,wd),p};
    if(prev&&u>.035&&u<.975){
     quad(ribbon,prev.l,prev.r,cur.r,cur.l,[0,(i-1)/2,1,(i-1)/2,1,i/2,0,i/2]);
     if(u>.12&&u<.84)for(const k of ["l","r"]){
      const up=q=>q.clone().add(V(0,.8,0));
      quad(side,prev[k],cur[k],cur[k].clone().add(V(0,-1,0)),prev[k].clone().add(V(0,-1,0)),[i/3,.6,(i+1)/3,.6,(i+1)/3,.4,i/3,.4]);
      quad(glow,up(prev[k]),up(cur[k]),up(cur[k]).add(V(0,.1,0)),up(prev[k]).add(V(0,.1,0)),null,b.color);
      if(i%4===0){beam(mat.lacquer,cur[k],up(cur[k]),.22);if(i%8===0)lant(up(cur[k]).add(V(0,.8,0)),.9);}
     }
    }
    prev=cur;
   }
   flush(ribbon,mat.asphalt);flush(side,mat.lacquer);flush(glow,mat.glow);
   const s=b.from-18,c=point(s,0,0),x=b.side*roadHalfWidth(s)*.62,q=point(s,x,0);
   const sign=addMesh(group,new T.PlaneGeometry(9,2.4),new T.MeshBasicMaterial({map:vrAlTextSign(b.label,b.side>0?"KEEP RIGHT  ▶▶":"◀◀  KEEP LEFT","#"+b.color.toString(16).padStart(6,"0")),side:T.DoubleSide,toneMapped:false}),q.x,c.y+6.6,q.z);
   sign.rotation.y=-heading(s);
   for(let j=0;j<5;j++){const p=point(b.from-14+j*5,x,.09);glowP(p,1.8,.05,.5,b.color,-heading(b.from-14+j*5));}
  }
 }

 /* ---- SAKE BARRELS: breakable roadside stacks on the whole lap ---- */
 {
  const geo=new T.CylinderGeometry(.62,.62,1.35,16),skin=new T.MeshStandardMaterial({map:vrTkMap("lantern",2,1),roughness:.55,emissive:0x4a2a12});
  const band=standard(0x6b3a1c,.6,.2),lid=standard(0xcaa066,.7,0);
  const spots=[];
  for(let s=150,i=0;s<track.length-80;s+=low?310:230,i++){
   if(vrZoneAt(s)||vrZoneAt(s+25)||vrZoneAt(s-25)||abs(curvature(s))>.004||vrTkInCave(s)&&i%2)continue;
   spots.push([s,(i%2?1:-1)]);
  }
  for(const [s,k] of spots){
   const w=roadHalfWidth(s),g=new T.Group(),x=k*(w-1.7);
   for(const [dx,dy,dz] of [[-.65,.68,0],[.65,.68,0],[0,2.05,0]]){
    addMesh(g,geo,skin,dx,dy,dz);
    for(const y of [-.5,.5])addMesh(g,new T.TorusGeometry(.64,.06,6,18),band,dx,dy+y,dz).rotation.x=PI/2;
    addMesh(g,new T.CylinderGeometry(.58,.58,.06,16),lid,dx,dy+.69,dz);
   }
   g.position.copy(point(s,x,0));g.rotation.y=-heading(s);group.add(g);
   fx.barrels.push({o:g,s,x,alive:true});
  }
 }

 /* ---- YELLOW NITRO: big golden bottles on risky lines ---- */
 {
  const gm=new T.MeshStandardMaterial({color:0xffc21a,emissive:0xffa800,emissiveIntensity:1.5,roughness:.2,metalness:.4});
  const spot=(s,x)=>{
   if(vrZoneAt(s))return;
   const g=new T.Group();
   addMesh(g,new T.CylinderGeometry(.42,.42,1.25,14),gm,0,0,0);
   addMesh(g,new T.CylinderGeometry(.18,.28,.35,10),mat.gold,0,.78,0);
   addMesh(g,new T.TorusGeometry(.95,.07,8,28),gm,0,0,0);
   const p=point(s,x,1.25);g.position.copy(p);group.add(g);
   fx.gold.push({o:g,s,x,t:0,y:p.y});
  };
  for(const [n,f,x] of [["senbon",.55,0],["yomi",.45,0],["lake",.62,3.5],["tree",.4,6],["tree",.8,-6],["sp2",.15,6],["isles",.8,-6],["pagoda",.6,6]])spot(vrTkAt(n,f),x);
  for(const s of [610,1690,2560,3890,4450])spot(s,(s%2?1:-1)*4.5);
 }

 /* ---- DARUMA: giant dolls tumbling across the cavern road ---- */
 {
  const red=vrTkMat("lacquer",{rough:.3,lit:.3,bump:0}),face=basic(0xfff1e2),ink=basic(0x15100f);
  for(const [n,f,ph] of [["yomi",.34,0],["yomi",.8,2.4],["lake",.86,1.1],["root",.25,3.6]]){
   const s=vrTkAt(n,f),o=new T.Group(),spin=new T.Group();o.add(spin);group.add(o);
   const b=addMesh(spin,new T.SphereGeometry(1.7,24,18),red,0,0,0);b.scale.y=1.06;
   const fc=addMesh(spin,new T.SphereGeometry(1.1,18,12),face,0,.3,.86);fc.scale.set(1,.82,.72);
   for(const k of [-1,1]){addMesh(spin,new T.SphereGeometry(.24,10,8),ink,k*.42,.5,1.62);addMesh(spin,new T.TorusGeometry(.42,.09,6,16,PI),ink,k*.45,.78,1.58);}
   for(const y of [-.9,-.6])addMesh(spin,new T.TorusGeometry(1.5,.08,6,28),mat.gold,0,y,0).rotation.x=PI/2;
   fx.daruma.push({o,spin,s,ph,x:0,cd:0});
  }
 }

 /* ---- slow delivery trucks (traffic to dodge or smash) ---- */
 {
  const cream=standard(0xf4eee2,.4,.25);
  for(const [n,f,x,v] of [["link",.18,-4,17],["link",.62,4,20],["pagoda",.3,-4,16],["isles",.35,4,18],["tree",.25,-4,14]]){
   const g=new T.Group();group.add(g);
   box(g,mat.lacquer,0,1.75,-.7,2.35,1.8,4.2);box(g,cream,0,1.45,2.35,2.25,1.75,1.7);box(g,mat.gold,0,1.75,-.7,2.4,.14,4.26);
   box(g,mat.black,0,1.9,3.22,1.95,.7,.08);box(g,mat.kawara,0,2.78,-.7,2.55,.26,4.5);
   for(const k of [-1,1]){box(g,basic(0xff3322),k*.85,1,-2.83,.4,.22,.08);box(g,basic(0xfff3d0),k*.8,.95,3.23,.4,.25,.08);for(const zz of [-2,2.2])addMesh(g,new T.CylinderGeometry(.55,.55,.45,14),mat.black,k*1.15,.55,zz).rotation.z=PI/2;}
   const s=vrTkAt(n,f);fx.haulers.push({o:g,s,home:s,x,v,span:170,half:4,cd:0,near:0});
  }
 }

 /* ---- hanabi fireworks over the shrine isles ---- */
 for(let i=0;i<5;i++){
  const n=130,arr=new Float32Array(n*3),dirs=[];
  for(let j=0;j<n;j++){const u=rng()*2-1,th=rng()*TAU,r=Math.sqrt(1-u*u);dirs.push([r*cos(th),u,r*sin(th)]);}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(arr,3));
  const pts=new T.Points(g,new T.PointsMaterial({color:[0xff6fae,0xffd45e,0x7fe9ff,0xff8a4a,0xc8a0ff][i],size:3.4,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,toneMapped:false}));
  pts.frustumCulled=false;pts.visible=false;group.add(pts);
  const c=point(vrTkAt(["tenku","isles","isles","sky","tw"][i],(i*.37)%1),(i%2?1:-1)*(130+i*22),70+i*9);
  fx.shells.push({o:pts,dirs,c,ph:i*.83});
 }

 /* shockwave ring */
 fx.ring=addMesh(group,new T.TorusGeometry(1,.06,8,48),new T.MeshBasicMaterial({color:0xff9ad5,transparent:true,depthWrite:false,toneMapped:false}));
 fx.ring.rotation.x=PI/2;fx.ring.visible=false;

 for(const b of buckets.values()){
  const mesh=instances(b.geo,b.m,b.list);
  if(mesh){mesh.computeBoundingSphere();group.add(mesh);}
 }
 vrTkFlushBlossom(fx);
}

/* Soft blossom crown made of crossed cards from the circuit's own tree art. */
function vrTkBlossom(group,fx,p,size){
 if(!fx.cards){
  const make=key=>{
   const map=vrTexCache[key]||vrTexCache.conifers;
   const m=new T.MeshBasicMaterial({map,alphaTest:.34,side:T.DoubleSide,color:0xe8bccb});
   const a=new T.PlaneGeometry(1,.86),b=a.clone().rotateY(PI/3),c=a.clone().rotateY(-PI/3);
   const g=new T.BufferGeometry(),pos=[],uv=[],idx=[];
   [a,b,c].forEach((q,i)=>{pos.push(...q.attributes.position.array);uv.push(...q.attributes.uv.array);for(const j of q.index.array)idx.push(j+i*4);});
   g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
   return{g,m,cells:new Map()};
  };
  fx.cards=[make("bloom"),make("somei")];
 }
 const n=fx.cardCount=(fx.cardCount||0)+1,card=fx.cards[n%2],key=Math.floor(p.x/300)+"_"+Math.floor(p.z/300);
 let list=card.cells.get(key);
 if(!list){list=[];card.cells.set(key,list);fx.pending=fx.pending||[];fx.pending.push({card,list});}
 list.push({x:p.x,y:p.y,z:p.z,w:size,h:size,d:size,ry:(n*2.39)%TAU,color:n%3?0xfff2f6:0xffc2d8});
}
function vrTkFlushBlossom(fx){
 for(const {card,list} of fx.pending||[]){
  const mesh=instances(card.g,card.m,list);
  if(mesh){mesh.computeBoundingSphere();fx.group.add(mesh);}
 }
 fx.pending=null;
}
function vrTkTemple(P,g,mat,p,w,floors,ry){
 let y=p.y,size=w;
 P(g.cube,mat.stone,V(p.x,y-2,p.z),size*1.18,7,size*1.18,ry);
 y+=1.5;
 for(let i=0;i<floors;i++){
  const h=size*.46;
  P(g.cube,mat.temple,V(p.x,y+h/2,p.z),size,h,size*.82,ry);
  P(g.roofG,mat.kawara,V(p.x,y+h+size*.13,p.z),size*1.55,size*.3,size*1.3,ry);
  P(g.cube,mat.gold,V(p.x,y+h,p.z),size*1.06,.28,size*.88,ry);
  y+=h+size*.18;size*=.76;
 }
 P(g.pole,mat.gold,V(p.x,y+size*.25,p.z),.5,size*.5,.5);
}
let vrTkFallTex=null,vrTkCloudTex=null;
function vrTkFallTexture(){
 if(!vrTkFallTex){
  const r=seeded(99);
  vrTkFallTex=canvasTexture(128,256,(g,w,h)=>{
   g.clearRect(0,0,w,h);
   for(let i=0;i<240;i++){
    const x=w*(.5+(r()-.5)*.86),y=r()*h,len=20+r()*70,a=.12+r()*.45*(1-abs(x/w-.5)*1.8);
    g.strokeStyle=`rgba(232,248,255,${max(.04,a)})`;g.lineWidth=1+r()*4;
    for(const o of [0,-h]){g.beginPath();g.moveTo(x,y+o);g.lineTo(x+(r()-.5)*3,y+o+len);g.stroke();}
   }
  });
  vrTkFallTex.wrapT=T.RepeatWrapping;vrGlobalTextures.add(vrTkFallTex);
 }
 return vrTkFallTex;
}
function vrTkCloudTexture(){
 if(!vrTkCloudTex){
  const r=seeded(123);
  vrTkCloudTex=canvasTexture(256,256,(g,w,h)=>{
   g.clearRect(0,0,w,h);
   for(let i=0;i<70;i++){
    const a=r()*TAU,d=r()*70,x=w/2+cos(a)*d*1.3,y=h/2+sin(a)*d*.8,rad=16+r()*36;
    const q=g.createRadialGradient(x,y,0,x,y,rad);
    q.addColorStop(0,"rgba(255,240,244,.3)");q.addColorStop(1,"rgba(255,240,244,0)");
    g.fillStyle=q;g.fillRect(x-rad,y-rad,rad*2,rad*2);
   }
  });
  vrGlobalTextures.add(vrTkCloudTex);
 }
 return vrTkCloudTex;
}

/* ------------------------------- RUNTIME --------------------------------- */
function vrTkReset(){
 Object.assign(vrTkState,{ride:null,used:{}});
 if(!vrTk)return;
 for(const h of vrTk.haulers){h.s=h.home;h.cd=0;h.near=0;}
 for(const b of vrTk.barrels){b.alive=true;b.o.visible=true;}
 for(const g of vrTk.gold){g.t=0;g.o.visible=true;}
 for(const h of [...vrTk.daruma,...vrTk.bells])h.cd=0;
}
function vrTkBarrelLaunch(prevS,vf){
 if(player.air||vf<=14||vrTkState.ride)return;
 for(const z of vrZones){
  if(z.kind!=="barrel")continue;
  const s=mod(player.s,track.length);
  if(mod(prevS,track.length)<z.s1&&s>=z.s1&&player.x*z.side>.6&&cos(player.yaw)>.35){
   player.air=true;player.airH=2.2;player.vy=clamp(vf*.2+5,10,15);
   player.airTime=0;player.airSpin=0;player.airRoll=0;player.airPitch=0;
   player.barrel=z.side;vrAlState.flat=0;
   announce("BARREL ROLL!",.8,"#ff9ad5");beep(240,.2,.2,"sawtooth");
   return;
  }
 }
}
/* Runs after each physics step: shortcuts, hazards, havoc, air takedowns. */
function vrTkAfter(dt){
 if(!vrTkOn()||!vrTk||state!=="race")return;
 const st=vrTkState,L=track.length,lap=Math.floor(player.s/L),lapS=mod(player.s,L);
 if(st.ride){
  const r=st.ride,b=r.b;
  r.u=min(1,r.u+max(34,player.v)*dt/b.len);
  player.s=r.base+b.skip*r.u;player.prevS=player.s;
  r.x=clamp(player.x,-2.6,2.6);player.x=r.x;player.prevX=r.x;
  player.air=false;player.fall=false;player.airH=0;player.vy=0;player.barrel=0;player.wreck=0;player.yaw=clamp(player.yaw,-.25,.25);
  if(r.u>=1){
   st.ride=null;player.x=0;player.prevX=0;player.yaw=0;snapCamera=true;
   vrAwardStunt(b.label,350,"#"+b.color.toString(16).padStart(6,"0"));
  }
  return;
 }
 if(!player.air&&!player.fall&&player.v>20){
  for(const b of vrTk.branches){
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
 const smash=vrAlState.shock>0||player.boost;
 const hit=(h,label,smashed)=>{
  h.cd=2.5;
  if(vrAlState.shock>0){player.nitro=min(100,player.nitro+6);vrBurstAt(mod(h.s,L),h.x,0xff9ad5,18,9);announce(smashed,.7,"#ff9ad5");return true;}
  crash(.55);vrScalePlayerSpeed(.72);announce(label,.8,"#ff5b3a");beep(90,.26,.22,"square");
  return false;
 };
 for(const h of vrTk.haulers){
  h.cd=max(0,h.cd-dt);h.near=max(0,h.near-dt);
  const ds=vrWrapDelta(h.s,player.s,L),dx=abs(h.x-player.x);
  if(!h.cd&&abs(ds)<h.half+2&&dx<2.4&&player.airH<2.6){
   if(hit(h,"TRAFFIC HIT!","TRUCK SMASHED"))h.s=h.home+h.span*.7;
  }else if(!h.near&&!h.cd&&abs(ds)<h.half+1.5&&dx>=2.4&&dx<4.4&&player.v>28){
   h.near=3;player.nitro=min(100,player.nitro+8);earnings+=10;vrRunStats.nearMisses++;
   announce("NEAR MISS  +NOS",.6,"#ffd45e");beep(700,.08,.07,"triangle");
  }
 }
 for(const h of [...vrTk.bells,...vrTk.daruma]){
  h.cd=max(0,h.cd-dt);
  if(!h.cd&&abs(vrWrapDelta(h.s,player.s,L))<2.8&&abs(h.x-player.x)<2.7&&player.airH<2.8)
   hit(h,h.spin?"DARUMA HIT!":"TEMPLE BELL!",h.spin?"DARUMA SMASHED":"BELL SMASHED");
 }
 for(const b of vrTk.barrels){
  if(!b.alive||player.airH>2||abs(vrWrapDelta(b.s,player.s,L))>2.6||abs(b.x-player.x)>2.2)continue;
  b.alive=false;b.o.visible=false;
  vrBurstAt(mod(b.s,L),b.x,0xffd9a0,30,13);
  player.nitro=min(100,player.nitro+9);earnings+=25;
  if(!smash)vrScalePlayerSpeed(.96);
  announce("SAKE HAVOC  +25 CR",.8,"#ffd45e");beep(170,.16,.18,"square");mix?.play('crash');
 }
 for(const g of vrTk.gold){
  if(g.t>0){g.t-=dt;if(g.t<=0)g.o.visible=true;continue;}
  if(player.airH<3.2&&abs(vrWrapDelta(g.s,player.s,L))<2.8&&abs(g.x-player.x)<2.2){
   g.t=12;g.o.visible=false;player.nitro=min(100,player.nitro+45);
   announce("YELLOW NITRO  +45",.8,"#ffd21a");beep(880,.16,.14,"triangle");mix?.play('prize');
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
function vrTkPose(){
 const r=vrTkState.ride;
 if(!r||!vrTkOn()||!hero)return;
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

const vrTkDummy=new T.Object3D();
function vrTkUpdate(dt){
 const fx=vrTk;
 if(!fx||!vrTkOn()||!player)return;
 fx.time+=dt;
 const t=fx.time,s=state==="preview"?preview.s:player.s,d=vrTkD(s);
 /* long sight lines inside the new district, original budget elsewhere */
 if(state!=="garage"){
  const q=mod(s,track.length),k=d>=0?1:vrSmoothstep(1-min(abs(q-VR_TK_A),abs(q-VR_TK_A-VR_TK.E))/220);
  const far=Math.round(lerp(880,quality===1||softwareGL?1700:2900,vrTkInCave(s)?.25:k)/20)*20;
  if(camera.far!==far){camera.far=far;camera.updateProjectionMatrix();sky.scale.setScalar(.74*far/880);}
 }
 if(sakuraDrift)sakuraDrift.visible=!vrTkInCave(s);
 const put=(mesh,i,p,yaw,pitch,w,h,l)=>{
  vrTkDummy.rotation.set(pitch,yaw,0,"YXZ");vrTkDummy.position.copy(p);vrTkDummy.scale.set(w,h,l);vrTkDummy.updateMatrix();mesh.setMatrixAt(i,vrTkDummy.matrix);
 };
 fx.cars.forEach((c,i)=>{
  const rd=fx.roads[c.road];
  c.u=mod(c.u+dt*c.v*c.dir/rd.len,1);
  const u=clamp(c.u,.002,.998),p=rd.curve.getPointAt(u),dir=rd.curve.getTangentAt(u).multiplyScalar(c.dir);
  p.x+=-dir.z*3;p.z+=dir.x*3;p.y+=.75;
  const yaw=Math.atan2(dir.x,dir.z),pitch=-Math.asin(clamp(dir.y,-1,1));
  const k=rd.open[Math.round(u*(rd.open.length-1))]?1:0;
  put(fx.body,i,p,yaw,pitch,2.2*k,.95*k,c.long*k);
  const h=p.clone().addScaledVector(dir,c.long*.5+.04),b=p.clone().addScaledVector(dir,-c.long*.5-.04);
  put(fx.head,i,h,yaw,pitch,1.8*k,.2*k,.1);
  put(fx.tail,i,b,yaw,pitch,2*k,.22*k,.1);
  p.y+=.75;put(fx.cab,i,p.addScaledVector(dir,-.35),yaw,pitch,1.8*k,.62*k,c.long*.48*k);
 });
 for(const m of [fx.body,fx.cab,fx.head,fx.tail])m.instanceMatrix.needsUpdate=true;
 for(const tex of new Set(fx.falls))tex.offset.y=(t*.9)%1;
 for(const h of fx.bells){
  const w=roadHalfWidth(h.s);
  h.x=sin(t*1.05+h.ph)*(w-2.4);
  h.o.position.copy(point(h.s,h.x,.5+abs(h.x)*.08));
  h.o.rotation.set(0,-heading(h.s),-h.x*.022,"YXZ");
 }
 for(const h of fx.daruma){
  const w=roadHalfWidth(h.s);
  h.x=sin(t*.7+h.ph)*(w-1.6);
  h.o.position.copy(point(h.s,h.x,1.75));
  h.o.rotation.set(0,-heading(h.s),0);
  h.spin.rotation.z=-h.x/1.7;
 }
 for(const h of fx.haulers){
  if(state==="race")h.s=h.home+mod(h.s-h.home+h.v*dt,h.span);
  const p=point(h.s,h.x,0),a=point(h.s+2,h.x,0).sub(p);
  h.o.position.copy(p);
  /* models face +z, the road runs towards heading = atan2(x,-z) */
  h.o.rotation.set(-Math.asin(clamp(a.y/max(.1,a.length()),-1,1)),Math.atan2(a.x,a.z),0,"YXZ");
 }
 fx.gold.forEach((g,i)=>{g.o.rotation.y=t*2.2+i;g.o.position.y=g.y+sin(t*3+i)*.18;});
 if(fx.sky){
  fx.lanterns.forEach((l,i)=>{
   vrTkDummy.rotation.set(0,l.ph,sin(t*.6+l.ph)*.06);
   vrTkDummy.position.set(l.x+sin(t*.21+l.ph)*5,l.y+mod(t*1.6+l.ph*13,60)-30,l.z+cos(t*.17+l.ph)*5);
   vrTkDummy.scale.set(l.k,l.k*1.3,l.k);vrTkDummy.updateMatrix();fx.sky.setMatrixAt(i,vrTkDummy.matrix);
  });
  fx.sky.instanceMatrix.needsUpdate=true;
 }
 for(const c of fx.clouds)c.o.position.x=c.x+sin(t*.03+c.ph)*38;
 if(fx.orb)fx.orb.scale.setScalar(1+.08*sin(t*4));
 const skyNow=d>=0&&d>VR_TK.marks.link.s0&&d<VR_TK.marks.pagoda.s1;
 for(const f of fx.shells){
  const u=mod(t*.34+f.ph,1.6);
  f.o.visible=skyNow&&u<1;
  if(!f.o.visible)continue;
  const a=f.o.geometry.attributes.position,r=46*(1-Math.pow(1-u,3)),drop=u*u*16;
  f.dirs.forEach((v,i)=>a.setXYZ(i,f.c.x+v[0]*r,f.c.y+v[1]*r-drop,f.c.z+v[2]*r));
  a.needsUpdate=true;f.o.material.opacity=1-u*u;
 }
 /* small multi-part props only draw when they are near enough to read */
 {
  const L=track.length,seen=h=>{const ds=vrWrapDelta(h.s,s,L);return ds>-60&&ds<420;};
  for(const h of fx.barrels)h.o.visible=h.alive&&seen(h);
  for(const h of fx.gold)h.o.visible=h.t<=0&&seen(h);
  for(const h of [...fx.daruma,...fx.haulers,...fx.bells])h.o.visible=seen(h);
 }
 if(vrAlState.shock>0&&hero){
  fx.ring.visible=true;
  const k=(t*2.6)%1;
  fx.ring.position.copy(hero.position);fx.ring.position.y+=.5;fx.ring.scale.setScalar(2+k*11);fx.ring.material.opacity=.85*(1-k);
 }else fx.ring.visible=false;
 const district=state==="race"?vrTkDistrict(s):null;
 if(district&&district[1]!==fx.district){fx.district=district[1];announce(district[1],1.6,district[2]);}
 else if(!district)fx.district="";
}
/* Rose dusk air in the caverns, clear high-altitude haze above. */
function vrTkFog(){
 if(!vrTkOn()||!scene.fog||state==='garage'||!player)return;
 const s=state==='preview'?preview.s:player.s,d=vrTkD(s);
 if(d<0)return;
 const c=vrTkCave(),k=vrSmoothstep(clamp(min(d-c[0],c[1]-d)/60+.4,0,1));
 if(k>0){
  scene.fog.color.lerp(vrTkCaveColor,k);
  scene.fog.density=lerp(scene.fog.density*.6,.0046,k);
 }else scene.fog.density*=.42;
}
const vrTkCaveColor=new T.Color(.085,.034,.07);
/* VR_TK_END */
