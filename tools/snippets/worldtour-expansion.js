/* ============== GOLDEN MERIDIAN — CIRCUIT 06 (World Tour) EXPANSION =============
   The original 6.5 km lap is untouched up to VR_GM_A. There the road peels off
   the home straight, runs out over the western bay and rejoins at VR_GM_B:
     TIDEBREAK DRYDOCK      cofferdam shipyard below sea level, swinging cargo
     ANCHORAGE VAULTS       cable anchorage halls under the bay
     WORLD LINE METRO       Paris / Tokyo / London / Rio platforms, ghost train
     FIVE CONTINENTS        zigzag interchange with stacked highways
     MERIDIAN TOWER         double helix round a 260 m suspension tower
     GOLDEN SKYWAY          mega suspension bridge, ride-the-cable shortcut
     STRATOPORT             airship terminal, rocket pad, low-flying airliner
     SUNSET SWITCHBACKS / BASCULE LEAP
   The original scenery is built from the ORIGINAL sample tables, so the four
   existing World Tour biomes are placed exactly as before. */
const VR_GM_A=6030,VR_GM_B=6370,VR_GM_BASE=6500,VR_GM_SEA=-5.5;
let VR_GM=null,vrGm=null,vrGmLegacy=false,vrGmRaw=null;

function vrGmOn(){return trackIndex===5&&!!VR_GM&&!vrGmLegacy;}
function vrGmD(s){
 if(!vrGmOn())return -1;
 const d=mod(s,track.length)-VR_GM_A;
 return d>=0&&d<VR_GM.E?d:-1;
}
function vrGmIn(s){return vrGmD(s)>=0;}
function vrGmOrig(s){
 const q=mod(s,track.length);
 return q<VR_GM_A?q:vrGmIn(q)?VR_GM_A:q-VR_GM.E+(VR_GM_B-VR_GM_A);
}
function vrGmVal(d,key){
 const i=Math.floor(d),t=d-i,a=VR_GM.tab[i],b=VR_GM.tab[i+1]||a;
 return a[key]+(b[key]-a[key])*t;
}

/* Turtle route. Arc degrees: positive = right. */
function vrGmCommands(){
 const S=(n,len)=>({n,len,a:0}),R=(n,r,deg)=>({n,len:r*Math.abs(deg)*PI/180,a:deg*PI/180});
 const zig=(n,r,deg)=>[R(n,r,-deg),R(n,r,deg),R(n,r,deg),R(n,r,-deg)];
 return [
  R("fork",90,-90),S("gate",300),R("gl",90,90),S("descent",220),...zig("dock",110,30),S("drydock",220),
  R("dl",100,-90),S("anchor",280),R("al",100,-90),S("metro",360),...zig("mzig",120,35),S("rise",260),
  R("br",100,90),S("break",180),R("bl",90,90),...zig("inter",95,38),...zig("inter",95,-38),
  R("tower",95,-720),S("link",120),S("sky",640),R("sl",130,-90),S("port",260),R("sr",130,-90),
  S("sky2",280),...zig("switch",110,40),S("run",300),R("rl",110,-90),S("bascule",1000),
  R("el",100,-90),S("home",400),R("mk",80,90),S("inn",150),R("merge",90,-90)
 ];
}
function vrGmBuild(){
 VR_GM=null;
 const cmds=vrGmCommands();
 const trace=()=>{
  let x=0,f=0,h=0;
  for(const c of cmds){
   const n=Math.max(1,Math.ceil(c.len));
   for(let i=0;i<n;i++){const m=h+c.a*(i+.5)/n,ds=c.len/n;x+=sin(m)*ds;f+=cos(m)*ds;}
   h+=c.a;
  }
  return{x,f};
 };
 /* Exact closure: "bascule" runs east, "home" runs north. */
 const home=cmds.find(c=>c.n==="home"),bas=cmds.find(c=>c.n==="bascule");
 for(let pass=0;pass<3;pass++){
  const e=trace();
  bas.len=Math.max(120,bas.len-e.x);
  home.len=Math.max(80,home.len+((VR_GM_B-VR_GM_A)-e.f));
 }
 let total=0;
 const marks={};
 for(const c of cmds){
  c.s0=total;total+=c.len;c.s1=total;
  if(marks[c.n])marks[c.n].s1=c.s1;else marks[c.n]={s0:c.s0,s1:c.s1};
 }
 const E=Math.round(total),k=total/E;
 for(const n in marks){marks[n].s0/=k;marks[n].s1/=k;}

 /* Altitude story, metres relative to the home straight (sea is -5.5). */
 const keys=[[0,0]],at=(n,f,y)=>keys.push([lerp(marks[n].s0,marks[n].s1,f),y]);
 for(const [n,y] of [["fork",-1],["gate",-4],["gl",-10],["descent",-36],["dock",-44],["drydock",-44],["dl",-50],
   ["anchor",-64],["al",-66],["metro",-66],["mzig",-60],["rise",-22],["br",-6],["break",6],["bl",14],["inter",46],
   ["tower",124],["link",128]])at(n,1,y);
 at("sky",.24,172);at("sky",.5,146);at("sky",.76,184);at("sky",1,166);
 for(const [n,y] of [["sl",172],["port",190],["sr",188],["sky2",158],["switch",66],["run",36],["rl",28],["bascule",12],
   ["el",9],["home",6],["mk",3],["inn",1]])at(n,1,y);
 keys.push([E,0]);
 const raw=new Float32Array(E+1);
 for(let m=0,i=0;m<=E;m++){
  while(i<keys.length-2&&m>keys[i+1][0])i++;
  const a=keys[i],b=keys[i+1];
  raw[m]=lerp(a[1],b[1],clamp((m-a[0])/max(1,b[0]-a[0]),0,1));
 }
 const smoothArr=(src,w)=>{
  const out=new Float32Array(src.length),n=src.length-1,at2=i=>src[clamp(i,0,n)];
  let sum=0;
  for(let i=-w;i<=w;i++)sum+=at2(i);
  for(let m=0;m<=n;m++){out[m]=sum/(2*w+1);sum+=at2(m+w+1)-at2(m-w);}
  return out;
 };
 const ys=smoothArr(smoothArr(raw,26),26);
 const hA=heading(VR_GM_A),yA=elevation(VR_GM_A),yB=elevation(VR_GM_B);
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
 const wideIn=(m,n)=>m>marks[n].s0&&m<marks[n].s1;
 for(let m=0;m<=E;m++){
  const end=min(m,E-m),ramp=vrSmoothstep(clamp(end/60,0,1));
  const wide=["metro","sky","port","drydock","home"].some(n=>wideIn(m,n));
  tab.push({
   h:lerp(rawH[m],hs[m],vrSmoothstep(clamp(end/14,0,1))),
   k:ks[m],
   y:ys[m]*vrSmoothstep(clamp(end/40,0,1))+lerp(yA,yB,m/E),
   g:0,
   b:clamp(ks[m]*12,-.2,.2)*ramp,
   w:lerp(8.8,wide?11.8:10.6,ramp)
  });
 }
 for(let m=0;m<=E;m++){
  const a=tab[Math.max(0,m-1)],b=tab[Math.min(E,m+1)];
  tab[m].g=(b.y-a.y)/((m>0&&m<E)?2:1);
 }
 VR_GM={E,tab,marks,total:VR_GM_BASE-(VR_GM_B-VR_GM_A)+E};
 track.length=VR_GM.total;
}

/* Build the original tables first, then the extended route, and keep both. */
function vrGmSnapshot(){
 return{fineSamples,fineCount,samples,sampleCount,mapBounds,vrTrackGrid,vrZones,vrSplits,vrTunnels,vrBridges,len:track.length};
}
function vrGmRestore(s){
 fineSamples=s.fineSamples;fineCount=s.fineCount;samples=s.samples;sampleCount=s.sampleCount;mapBounds=s.mapBounds;
 vrTrackGrid=s.vrTrackGrid;vrZones=s.vrZones;vrSplits=s.vrSplits;vrTunnels=s.vrTunnels;vrBridges=s.vrBridges;track.length=s.len;
}
let vrGmBase=null;
function vrGmBuildSamples(){
 VR_GM=null;vrGm=null;vrGmRaw=null;vrGmLegacy=true;
 try{buildSamples();vrGmBase=vrGmSnapshot();}finally{vrGmLegacy=false;}
 buildSamples();
}
/* Called while the 1 m centreline is integrated (before stunt geometry). The
   original stations are pinned to their original coordinates so nothing in
   the existing four biomes shifts; the new district is hung between them. */
function vrGmPin(){
 if(trackIndex!==5)return;
 if(vrGmLegacy){vrGmRaw=fineSamples.map(p=>({x:p.x,z:p.z}));return;}
 if(!VR_GM||!vrGmRaw)return;
 const A=VR_GM_A,E=VR_GM.E,n=vrGmRaw.length;
 const first=fineSamples[A],last=fineSamples[A+E];
 const ra=vrGmRaw[A],rb=vrGmRaw[VR_GM_B];
 const ex=(rb.x-ra.x)-(last.x-first.x),ez=(rb.z-ra.z)-(last.z-first.z),fx=first.x,fz=first.z;
 const moved=[];
 for(let i=A;i<A+E;i++){const t=(i-A)/E,p=fineSamples[i];moved.push({x:ra.x+(p.x-fx)+ex*t,z:ra.z+(p.z-fz)+ez*t});}
 for(let i=0;i<fineSamples.length;i++){
  const p=fineSamples[i],q=i<A?vrGmRaw[i%n]:i<A+E?moved[i-A]:vrGmRaw[(i-E+VR_GM_B-A)%n];
  p.x=p.bx=q.x;p.z=p.bz=q.z;p.by=p.y;
 }
}

function vrGmRange(name,pad0=0,pad1=0){
 const m=VR_GM.marks[name];
 return{s0:VR_GM_A+m.s0+pad0,s1:VR_GM_A+m.s1-pad1};
}
function vrGmAt(name,f){const r=vrGmRange(name);return lerp(r.s0,r.s1,f);}
const VR_GM_DISTRICTS=[
 ["gl","MERIDIAN GATE","#ff8a2a"],["drydock","TIDEBREAK DRYDOCK","#ffb347"],["al","ANCHORAGE VAULTS","#ffc66b"],
 ["mzig","WORLD LINE METRO","#52e0c4"],["br","LOCK CANAL ASCENT","#ffb347"],["inter","FIVE CONTINENTS INTERCHANGE","#ff8a2a"],
 ["tower","MERIDIAN TOWER HELIX","#ff5a2a"],["sl","GOLDEN SKYWAY · +180 M","#ff7a30"],["sr","STRATOPORT","#8fd8ff"],
 ["switch","SUNSET SWITCHBACKS","#ffb347"],["el","BASCULE LEAP","#ff5a2a"],["merge","HOMEBOUND","#ffd48a"]];
function vrGmDistrict(s){
 const d=vrGmD(s);
 if(d<0)return null;
 return VR_GM_DISTRICTS.find(x=>d<VR_GM.marks[x[0]].s1)||VR_GM_DISTRICTS[VR_GM_DISTRICTS.length-1];
}
function vrGmZoneName(s){return vrGmDistrict(s)[1];}

/* ------------------------------ SET PIECES ------------------------------ */
function vrGmPlanStunts(){
 const barrel=(name,f,side)=>{
  const s0=vrGmAt(name,f);
  vrZones.push({kind:"barrel",s0,s1:s0+14,len:14,side,land:s0+110});
 };
 const ramp=(name,lead,height,top=150)=>{
  const r=vrGmRange(name),s0=r.s0+lead,s1=s0+44,room=r.s1-s1-12,t=room/top,vy=Math.min(24,13*t-height/t);
  if(vy<8)return;
  const tf=(vy+Math.sqrt(vy*vy+52*height))/26;
  vrZones.push({kind:"ramp",s0,s1,len:44,height,vyMax:vy,land:s1+top*tf+10});
 };
 barrel("drydock",.5,1);
 barrel("metro",.56,-1);
 barrel("sky",.36,1);
 barrel("sky",.66,-1);
 barrel("run",.22,1);
 ramp("break",6,4.6,120);
 ramp("port",20,6.4,150);
 ramp("bascule",220,7,150);
 const c=vrGmRange("sky2",40);
 vrZones.push({kind:"corkscrew",s0:c.s0,s1:c.s0+170,len:170,dir:1,helixA:-1,lift:12,maxBank:24,narrow:.86,narrowSpan:24});
 const w=vrGmRange("sl",8,8);
 vrZones.push({kind:"bank",s0:w.s0,s1:w.s1,len:w.s1-w.s0,maxBank:46,lift:6,bankSign:-1});
}
function vrGmOriginalBarrels(){
 const ok=(a,b)=>{
  for(let q=a-30;q<b;q+=6)if(abs(curvature(q))>.0025||vrZoneAt(q)||vrTunnelAt(q)||vrSplitAt(q))return false;
  return !vrZones.some(z=>b>z.s0-60&&a<(z.land!==undefined?z.land:z.s1)+60);
 };
 let side=1,placed=0;
 for(const from of [760,2300,3250,4200,5000,5500]){
  if(placed>=3)break;
  for(let s0=from;s0<from+600&&s0<VR_GM_A-200;s0+=10)if(ok(s0,s0+100)){
   vrZones.push({kind:"barrel",s0,s1:s0+14,len:14,side,land:s0+100});side=-side;placed++;break;
  }
 }
 vrZones.sort((a,b)=>a.s0-b.s0);
}
function vrGmPlanGear(){
 vrGmOriginalBarrels();
 const free=s=>!vrZoneAt(s)&&!vrSplitAt(s);
 const push=(type,list,extra)=>{for(const [n,f,x] of list){const s=vrGmAt(n,f);if(free(s))vrGear.push({type,s,x,cd:0,active:true,alive:true,timer:0,...extra});}};
 push("pad",[["gate",.5,0],["drydock",.15,0],["metro",.18,0],["rise",.4,0],["break",.9,0],["link",.5,0],["sky",.08,0],["sky",.9,0],["sky2",.04,0],["run",.8,0],["bascule",.16,0],["home",.4,0]],{w:6.4});
 push("nitro",[["gate",.8,-3],["descent",.5,3],["dock",.25,3],["dock",.75,-3],["anchor",.3,-3],["anchor",.75,3],["metro",.35,5],["metro",.85,-5],["mzig",.5,0],["rise",.75,3],["inter",.2,3],["inter",.7,-3],["tower",.15,-3],["tower",.38,3],["tower",.62,-3],["tower",.86,3],["sky",.18,5],["sky",.52,-5],["port",.5,0],["switch",.3,3],["switch",.7,-3],["bascule",.7,0],["home",.75,3]],{});
 push("smash",[["gate",.3,3.5],["drydock",.8,-4],["port",.75,3.5],["run",.6,-3],["bascule",.08,3],["home",.15,-3]],{w:3.5});
}

/* ------------------------------ MATERIALS -------------------------------- */
const vrGmTex={};
function vrGmMap(name){
 if(vrGmTex[name])return vrGmTex[name];
 const t=new T.TextureLoader().load("maps/wt-"+name+".jpg");
 t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.MirroredRepeatWrapping;
 t.anisotropy=quality===1?2:8;
 return vrGmTex[name]=t;
}
/* lit = self-illumination so interiors and shadowed faces keep their detail */
function vrGmMat(name,{rough=.7,metal=.15,lit=.1,bump=.25,color=0xffffff}={}){
 const map=vrGmMap(name);
 return new T.MeshStandardMaterial({color,map,bumpMap:quality===1?null:map,bumpScale:bump,roughness:rough,metalness:metal,
  emissive:0xffd2a8,emissiveMap:map,emissiveIntensity:lit,side:T.DoubleSide,envMap:material.glass.envMap,envMapIntensity:.6});
}

/* ------------------------------ SHORTCUTS -------------------------------- */
function vrGmShortcuts(){
 const make=(name,label,from,to,side,arc,color,bulge=10)=>{
  const w=roadHalfWidth(from);
  const A=point(from,side*w*.62,.05),B=point(to,0,.05);
  const fa=point(from+8,side*w*.62,.05).sub(A).setY(0).normalize(),fb=point(to+8,0,.05).sub(B).setY(0).normalize();
  const reach=max(40,A.distanceTo(B)*.4);
  const P1=A.clone().addScaledVector(fa,reach),P2=B.clone().addScaledVector(fb,-reach);
  P1.y=A.y+arc;P2.y=B.y+arc;
  for(const [P,h] of [[P1,from],[P2,to]]){const a=heading(h);P.x+=cos(a)*side*bulge;P.z+=sin(a)*side*bulge;}
  const curve=new T.CubicBezierCurve3(A,P1,P2,B);
  return{name,label,from,to,side,curve,color,len:curve.getLength(),skip:mod(to-from,track.length)};
 };
 return [
  make("crane","CRANE LIFT CUT",vrGmAt("descent",.5),vrGmAt("drydock",.3),1,14,0xffb347),
  make("cable","CABLE RUNNER",vrGmAt("sky",.04),vrGmAt("sky",.3),-1,34,0xff5a2a,34),
  make("hop","ZEPPELIN BAY HOP",vrGmAt("switch",.04),vrGmAt("run",.08),1,20,0x8fd8ff)
 ];
}

/* ------------------------------- WORLD ----------------------------------- */
/* The existing World Tour scenery, built against the original tables. */
function vrGmBuildEnv(){
 const full=vrGmSnapshot(),start=world.children.length;
 vrGmRestore(vrGmBase);vrGmLegacy=true;
 try{midnightBuild();}finally{vrGmLegacy=false;vrGmRestore(full);}
 vrGmPurge(start);
 vrBuildTrackGear();
 vrGmBuildWorld();
}
/* Remove any original instance that now stands on the new carriageway. */
function vrGmPurge(start){
 const cells=new Map(),key=(x,z)=>Math.floor(x/48)+"_"+Math.floor(z/48);
 for(let s=VR_GM_A+24;s<VR_GM_A+VR_GM.E-24;s+=4){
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
   const r=max(abs(sc.x),abs(sc.z))*.6+15,gx=Math.floor(p.x/48),gz=Math.floor(p.z/48),n=Math.ceil(r/48);
   let on=false;
   for(let a=-n;a<=n&&!on;a++)for(let b=-n;b<=n&&!on;b++)for(const c of cells.get((gx+a)+"_"+(gz+b))||[])
    if((c.x-p.x)**2+(c.z-p.z)**2<r*r&&p.y-abs(sc.y)*.5<c.y+14&&p.y+abs(sc.y)*.5>c.y-8){on=true;break;}
   if(on){o.setMatrixAt(i,zero);hit++;}
  }
  if(hit){o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();}
 }
}

function vrGmBuildWorld(){
 const rng=seeded(60606),E=VR_GM.E,M=VR_GM.marks,low=quality===1||softwareGL;
 const FLOOR=-76,SEA=VR_GM_SEA;
 const group=new T.Group();group.name="golden-meridian";world.add(group);
 const fx=vrGm={group,time:0,cars:[],roads:[],train:[],haulers:[],swing:[],falls:[],ships:[],branches:vrGmShortcuts(),rocket:null,plane:null,ring:null};

 const road=[];
 for(let s=0;s<track.length;s+=5){const p=point(s,0,0);road.push({x:p.x,y:p.y,z:p.z,s});}
 for(const b of fx.branches)for(let i=0;i<=40;i++){const p=b.curve.getPointAt(i/40);road.push({x:p.x,y:p.y,z:p.z,s:-1});}
 const grid=new Map();
 for(const p of road){const k=Math.floor(p.x/64)+"_"+Math.floor(p.z/64);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(p);}
 /* true when no racing line comes within r (plan view) between lowY and highY */
 const clear=(x,z,r,lowY=-1e9,highY=1e9)=>{
  const gx=Math.floor(x/64),gz=Math.floor(z/64),n=Math.ceil(r/64);
  for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++)for(const p of grid.get((gx+i)+"_"+(gz+j))||[])
   if(p.y>lowY&&p.y<highY&&(p.x-x)**2+(p.z-z)**2<r*r)return false;
  return true;
 };

 const mat={
  steel:vrGmMat("steel",{rough:.5,metal:.35,lit:.14,bump:.5}),
  pile:vrGmMat("pile",{rough:.6,metal:.45,lit:.2,bump:.9}),
  vault:vrGmMat("vault",{rough:.86,metal:.05,lit:.42,bump:.8}),
  metro:vrGmMat("metro",{rough:.24,metal:.08,lit:.36,bump:.16}),
  concrete:vrGmMat("concrete",{rough:.88,metal:.04,lit:.08,bump:.4,color:0xd9c8b8}),
  box:vrGmMat("containers",{rough:.62,metal:.3,lit:.14,bump:.6}),
  skin:vrGmMat("zeppelin",{rough:.38,metal:.5,lit:.14,bump:.3}),
  poster:new T.MeshBasicMaterial({map:vrGmMap("posters"),side:T.DoubleSide,toneMapped:false}),
  glow:new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}),
  deckDark:standard(0x2a2d38,.6,.4)
 };

 /* textured triangle batches */
 const batch=()=>({p:[],uv:[],c:[],idx:[]});
 const col=new T.Color();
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
 /* a box whose texture repeats at a fixed world size */
 const solid=(m,x,y,z,w,h,d,ry=0,tile=12,rz=0)=>{
  const geo=new T.BoxGeometry(w,h,d),uv=geo.attributes.uv,n=geo.attributes.normal;
  for(let i=0;i<uv.count;i++){
   const nx=abs(n.getX(i))>.5,ny=abs(n.getY(i))>.5;
   uv.setXY(i,uv.getX(i)*(nx?d:w)/tile,uv.getY(i)*(ny?d:h)/tile);
  }
  const mesh=addMesh(group,geo,m,x,y,z);mesh.rotation.set(0,ry,rz,"YXZ");return mesh;
 };
 const beam=(m,a,b,w,tile=10)=>{
  const dir=b.clone().sub(a),h=dir.length();if(h<.2)return null;
  const geo=new T.BoxGeometry(w,h,w),uv=geo.attributes.uv,n=geo.attributes.normal;
  for(let i=0;i<uv.count;i++){const cap=abs(n.getY(i))>.5;uv.setXY(i,uv.getX(i)*w/tile,uv.getY(i)*(cap?w:h)/tile);}
  const mesh=addMesh(group,geo,m,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);
  mesh.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());return mesh;
 };
 const right=s=>{const a=heading(s);return V(cos(a),0,sin(a));};
 const glowBoxes=[],cube=new T.BoxGeometry();
 const lamp=(p,w,h,d,color,ry=0)=>glowBoxes.push({x:p.x,y:p.y,z:p.z,w,h,d,ry,color});
 const onZone=(s,pad=0)=>vrZones.some(z=>(z.kind==="loop"||z.kind==="corkscrew"||z.kind==="bank")&&s>z.s0-pad&&s<z.s1+pad);
 const covered=d=>d>M.dl.s0+10&&d<M.mzig.s1-6;

 /* ---- expressway structure: concrete box girder, orange edge beam, piers ---- */
 {
  const under=batch(),edge=batch(),glow=batch();
  for(let d=0;d<E;d+=4){
   const s=VR_GM_A+d,s2=VR_GM_A+min(E,d+4),w=roadHalfWidth(s)+1.5,w2=roadHalfWidth(s2)+1.5,u=d/12,u2=(d+4)/12;
   const tint=parseInt(vrGmDistrict(s)[2].slice(1),16);
   for(const k of [-1,1]){
    quad(edge,point(s,k*w,.06),point(s2,k*w2,.06),point(s2,k*w2,-1),point(s,k*w,-1),[u,1,u2,1,u2,.86,u,.86]);
    quad(under,point(s,k*w,-1),point(s2,k*w2,-1),point(s2,k*(w2-2.6),-3),point(s,k*(w-2.6),-3),[u,0,u2,0,u2,.3,u,.3]);
    quad(glow,point(s,k*(w+.06),-.55),point(s2,k*(w2+.06),-.55),point(s2,k*(w2+.06),-.72),point(s,k*(w+.06),-.72),null,tint);
   }
   quad(under,point(s,-w+2.6,-3),point(s2,-w2+2.6,-3),point(s2,w2-2.6,-3),point(s,w-2.6,-3),[u,0,u2,0,u2,1,u,1]);
  }
  flush(edge,mat.steel);flush(under,mat.concrete);flush(glow,mat.glow);
  for(let d=40;d<E-30;d+=56){
   const s=VR_GM_A+d;
   if(onZone(s,20)||covered(d))continue;
   const top=point(s,0,-3),base=top.y<SEA?FLOOR:SEA-8,h=top.y-base;
   if(h<6||!clear(top.x,top.z,9,base-1,top.y-6))continue;
   solid(mat.concrete,top.x,base+h/2,top.z,h>90?7:4.2,h,h>90?4.5:3,-heading(s),12);
   solid(mat.concrete,top.x,top.y-.7,top.z,roadHalfWidth(s)*1.8,1.4,3.6,-heading(s),10);
   solid(mat.concrete,top.x,base+1.5,top.z,11,3,9,-heading(s),10);
  }
 }

 /* ---- district portals ---- */
 const gate=(s,title,sub,accent)=>{
  const w=roadHalfWidth(s),c=point(s,0,0),r=right(s),a=-heading(s);
  for(const k of [-1,1]){
   const p=c.clone().addScaledVector(r,k*(w+2.8));
   solid(mat.steel,p.x,c.y+6,p.z,2.2,18,2.8,a,8);
   lamp(V(p.x,c.y+15.6,p.z),1,.9,1,0xff3b20);
   lamp(V(p.x-r.x*k*1.2,c.y+5.5,p.z-r.z*k*1.2),.16,9,.16,0xffc77a,a);
  }
  solid(mat.steel,c.x,c.y+13.6,c.z,w*2+8,2.4,1.6,a,8);
  const sign=addMesh(group,new T.PlaneGeometry(min(20,w*1.7),4.2),new T.MeshBasicMaterial({map:vrAlTextSign(title,sub,accent),side:T.DoubleSide,toneMapped:false}),c.x,c.y+10,c.z);
  sign.rotation.y=a;
 };
 gate(VR_GM_A+46,"GOLDEN MERIDIAN","DRYDOCK · METRO · SKYWAY","#ff8a2a");
 gate(vrGmAt("descent",.04),"TIDEBREAK","DRYDOCK  -44 M","#ffb347");
 gate(vrGmAt("anchor",.03),"ANCHORAGE","CABLE VAULTS  -66 M","#ffc66b");
 gate(vrGmAt("metro",.02),"WORLD LINE","PARIS · TOKYO · LONDON · RIO","#52e0c4");
 gate(vrGmAt("inter",.03),"FIVE CONTINENTS","STACKED INTERCHANGE","#ff8a2a");
 gate(vrGmAt("link",.55),"GOLDEN SKYWAY","+180 M","#ff5a2a");
 gate(vrGmAt("port",.04),"STRATOPORT","AIRSHIP TERMINAL","#8fd8ff");
 gate(vrGmAt("home",.55),"WORLD TOUR","HOMEBOUND","#ffd48a");
 for(const z of vrZones)if(z.kind==="barrel")vrAddStuntSign({s0:z.s0-32},"BARREL ROLL",z.side>0?"HIT THE RIGHT RAMP  >>":"<<  HIT THE LEFT RAMP","#ffb347");

 /* ---- the cofferdam pits: holes in the bay with sheet-pile walls ---- */
 const pits=[];
 {
  const pit=(from,to,pad)=>{
   let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
   for(let d=from;d<to;d+=4){const p=point(VR_GM_A+d,0,0);if(p.y>SEA+1.5)continue;x0=min(x0,p.x);x1=max(x1,p.x);z0=min(z0,p.z);z1=max(z1,p.z);}
   if(x1>x0-1)pits.push({x0:x0-pad,x1:x1+pad,z0:z0-6,z1:z1+6});
  };
  pit(M.gate.s0,M.drydock.s1,52);
  pit(M.rise.s0,M.br.s1,58);
  const g=batch();
  for(const P of pits){
   const side=(ax,az,bx,bz)=>{
    const len=Math.hypot(bx-ax,bz-az),n=Math.ceil(len/16);
    for(let i=0;i<n;i++){
     const a=V(lerp(ax,bx,i/n),0,lerp(az,bz,i/n)),b=V(lerp(ax,bx,(i+1)/n),0,lerp(az,bz,(i+1)/n));
     for(let y=FLOOR;y<SEA+3;y+=16){
      const y2=min(SEA+3,y+16),mx=(a.x+b.x)/2,mz=(a.z+b.z)/2;
      if(!clear(mx,mz,18,y-9,y2+7))continue;
      quad(g,a.clone().setY(y),b.clone().setY(y),b.clone().setY(y2),a.clone().setY(y2),[i,y/16,i+1,y/16,i+1,y2/16,i,y2/16]);
      if(i%3===0){const tx=(b.x-a.x)/len*n,tz=(b.z-a.z)/len*n;lamp(V(mx,y+9,mz),abs(tx)*7+.5,.35,abs(tz)*7+.5,0xffc27a);}
     }
     if(clear(a.x,a.z,18,SEA-9,SEA+9)){lamp(V(a.x,SEA+3.4,a.z),.9,.5,.9,i%2?0xffb347:0xff5a2a);}
    }
   };
   side(P.x0,P.z0,P.x1,P.z0);side(P.x1,P.z0,P.x1,P.z1);side(P.x1,P.z1,P.x0,P.z1);side(P.x0,P.z1,P.x0,P.z0);
   const bed=addMesh(group,new T.PlaneGeometry(P.x1-P.x0,P.z1-P.z0),vrGmMat("concrete",{rough:.34,metal:.25,lit:.05,color:0x8d8178}),(P.x0+P.x1)/2,FLOOR+.4,(P.z0+P.z1)/2);
   bed.rotation.x=-PI/2;
   const uv=bed.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(P.x1-P.x0)/22,uv.getY(i)*(P.z1-P.z0)/22);
  }
  flush(g,mat.pile);
  /* a darker, reflective evening bay for the district, cut at the cofferdams.
     The original coast sea is left untouched and swapped back outside. */
  const shape=new T.Shape([new T.Vector2(-4600,-4200),new T.Vector2(4200,-4200),new T.Vector2(4200,4200),new T.Vector2(-4600,4200)]);
  for(const P of pits)shape.holes.push(new T.Path([new T.Vector2(P.x0,-P.z0),new T.Vector2(P.x1,-P.z0),new T.Vector2(P.x1,-P.z1),new T.Vector2(P.x0,-P.z1)]));
  const waves=canvasTexture(256,256,(c,w,h)=>{
   const img=c.createImageData(w,h),H=(x,y)=>{const u=x/w*TAU,v=y/h*TAU;return sin(u*3+v*2)*.5+sin(u*7-v*5+1.7)*.28+sin(u*13+v*11+.6)*.14+sin(-u*19+v*23)*.08;};
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const dx=(H(x+1,y)-H(x-1,y))*3.4,dy=(H(x,y+1)-H(x,y-1))*3.4,l=Math.hypot(dx,dy,1),i=(y*w+x)*4;
    img.data[i]=128-dx/l*127;img.data[i+1]=128+dy/l*127;img.data[i+2]=128+127/l;img.data[i+3]=255;
   }
   c.putImageData(img,0,0);
  });
  waves.colorSpace=T.NoColorSpace;waves.wrapS=waves.wrapT=T.RepeatWrapping;waves.repeat.set(1/46,1/46);
  const bay=addMesh(group,new T.ShapeGeometry(shape),new T.MeshStandardMaterial({color:0x0b2638,roughness:.31,metalness:.34,normalMap:waves,normalScale:new T.Vector2(.8,.8),envMap:material.glass.envMap,envMapIntensity:.34}),0,SEA,0);
  bay.rotation.x=-PI/2;bay.visible=false;
  fx.bay=bay;fx.waves=waves;
 }

 /* ---- TIDEBREAK DRYDOCK: hulls on keel blocks, gantries, cargo, leaks ---- */
 {
  const hullMat=new T.MeshStandardMaterial({color:0x8a2d20,map:vrGmMap("steel"),roughness:.52,metalness:.42,emissive:0x2a0c06});
  const keel=new T.MeshStandardMaterial({color:0x14161d,map:vrGmMap("pile"),roughness:.6,metalness:.5});
  const ship=(x,y,z,ry,len,beamW,high)=>{
   const g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry;group.add(g);
   const outline=new T.Shape();
   outline.moveTo(-beamW/2,-len/2);outline.lineTo(beamW/2,-len/2);outline.lineTo(beamW/2,len*.22);
   outline.quadraticCurveTo(beamW*.46,len*.42,0,len/2);outline.quadraticCurveTo(-beamW*.46,len*.42,-beamW/2,len*.22);
   const hull=(h,y0,m,scale)=>{
    const geo=new T.ExtrudeGeometry(outline,{depth:h,bevelEnabled:false});
    const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/14,uv.getY(i)/14);
    const mesh=addMesh(g,geo,m,0,y0,0);mesh.rotation.x=-PI/2;mesh.scale.set(scale,scale,1);return mesh;
   };
   hull(high*.4,0,keel,.9);hull(high*.6,high*.4,hullMat,1);
   box(g,mat.skin,0,high+3,len*.3,beamW*.8,6,len*.16);
   box(g,mat.skin,0,high+8,len*.3,beamW*.62,4,len*.11);
   box(g,basic(0xffd7a0),0,high+8.6,len*.3-len*.056,beamW*.56,1,.1);
   for(let i=0;i<12;i++)for(const k of [-1,1])box(g,basic(0xffc36b),k*beamW*.505,high*.72,-len*.42+i*len*.052,.1,.7,1.5);
  };
  for(let d=M.descent.s0+30,i=0;d<M.drydock.s1-40;d+=115,i++){
   const s=VR_GM_A+d,k=i%2?1:-1,p=point(s,k*(roadHalfWidth(s)+17),0);
   if(!clear(p.x,p.z,21,FLOOR,p.y+30))continue;
   ship(p.x,FLOOR+5,p.z,-heading(s),70,14,p.y-FLOOR-2);
   for(let j=-3;j<=3;j++){const q=point(s+j*9,k*(roadHalfWidth(s)+17),0);solid(mat.concrete,q.x,FLOOR+2.5,q.z,7,5,3,-heading(s),6);}
  }
  /* container walls flanking the lane */
  for(let d=M.gl.s1,i=0;d<M.drydock.s1;d+=13,i++){
   const s=VR_GM_A+d;
   for(const k of [-1,1]){
    const p=point(s,k*(roadHalfWidth(s)+36+(i%3)*3),0);
    if(!clear(p.x,p.z,16,FLOOR,p.y+14)||!pits.some(P=>p.x>P.x0+4&&p.x<P.x1-4&&p.z>P.z0&&p.z<P.z1))continue;
    const h=12+((i*7+k+9)%5)*6;
    solid(mat.box,p.x,FLOOR+h/2,p.z,8,h,12,-heading(s),12);
   }
  }
  /* travelling gantry cranes spanning the road, some swinging a container */
  for(const [n,f,hazard] of [["descent",.72,false],["drydock",.14,true],["drydock",.78,true],["dock",.5,false]]){
   const s=vrGmAt(n,f),c=point(s,0,0),r=right(s),w=roadHalfWidth(s),a=-heading(s),top=c.y+21;
   for(const k of [-1,1]){
    const p=c.clone().addScaledVector(r,k*(w+8));
    for(const j of [-4,4]){const t=point(s+j,0,0).sub(c);beam(mat.steel,V(p.x+t.x,FLOOR,p.z+t.z),V(p.x+t.x*.25,top,p.z+t.z*.25),1.7);}
    lamp(V(p.x,top+2.6,p.z),1.1,.8,1.1,0xff3b20);
   }
   solid(mat.steel,c.x,top,c.z,w*2+22,2.6,3.4,a,8);
   solid(mat.skin,c.x,top+2.4,c.z,6,2.6,5,a,8);
   if(hazard){
    const g=new T.Group();group.add(g);
    const body=addMesh(g,new T.BoxGeometry(3.2,2.6,3),mat.box,0,1.5,0);body.castShadow=true;
    for(const k of [-1,1])box(g,basic(0xffd23a),0,2.9,k*1.52,3.3,.22,.08);
    const cables=[];for(const k of [-1,1])cables.push(box(g,mat.deckDark,k*1.2,11.5,0,.12,17,.12));
    fx.swing.push({o:g,s,phase:fx.swing.length*2.3,x:0,cd:0});
   }else{
    solid(mat.box,c.x,top-5,c.z,8,3.4,3.4,a,8);
    for(const k of [-1,1])beam(mat.deckDark,V(c.x+r.x*k*3,top,c.z+r.z*k*3),V(c.x+r.x*k*3,top-3.3,c.z+r.z*k*3),.14);
   }
  }
  /* sea water forcing through the cofferdam */
  const fallTex=canvasTexture(64,256,(c,w,h)=>{
   c.clearRect(0,0,w,h);
   for(let i=0;i<90;i++){const x=rng()*w,y=rng()*h,l=20+rng()*70;c.strokeStyle="rgba(255,226,196,"+(.12+rng()*.45)+")";c.lineWidth=1+rng()*2.5;c.beginPath();c.moveTo(x,y);c.lineTo(x,y+l);c.stroke();c.beginPath();c.moveTo(x,y-h);c.lineTo(x,y-h+l);c.stroke();}
  });
  fallTex.wrapS=fallTex.wrapT=T.RepeatWrapping;fallTex.repeat.set(2,3);
  fx.falls.push(fallTex);
  const fallMat=new T.MeshBasicMaterial({map:fallTex,transparent:true,opacity:.75,depthWrite:false,side:T.DoubleSide});
  for(const P of pits)for(let i=0;i<5;i++){
   const west=i%2===0,x=west?P.x0+.8:P.x1-.8,z=lerp(P.z0,P.z1,.12+i*.18);
   if(!clear(x,z,14,FLOOR,SEA+5))continue;
   const m=addMesh(group,new T.PlaneGeometry(12,SEA-FLOOR+2),fallMat,x,(SEA+FLOOR)/2+1,z);m.rotation.y=PI/2;
  }
 }

 /* ---- enclosed halls: anchorage vault + world line metro ---- */
 const right2=s=>right(s);
 const vault=(from,to,extra,tall,m,tile,rib,ribColor)=>{
  const shell=batch(),ribs=batch(),glow=batch(),K=12,step=6;
  const ring=(s,i,grow=0)=>{
   const t=PI*i/K,w=roadHalfWidth(s)+extra+grow,c=point(s,0,0);
   return c.addScaledVector(right2(s),-cos(t)*w).setY(c.y-3+Math.pow(sin(t),.55)*(tall+grow));
  };
  for(let s=from;s<to;s+=step){
   const s2=min(to,s+step),u=(s-from)/tile,u2=(s2-from)/tile,n=Math.round((s-from)/step);
   for(let i=0;i<K;i++)quad(shell,ring(s,i),ring(s,i+1),ring(s2,i+1),ring(s2,i),[u,i*3/K,u,(i+1)*3/K,u2,(i+1)*3/K,u2,i*3/K]);
   if(n%4===0)for(let i=0;i<K;i++){
    quad(ribs,ring(s,i,-.6),ring(s,i+1,-.6),ring(s+1.4,i+1,-.6),ring(s+1.4,i,-.6),[i/3,0,(i+1)/3,0,(i+1)/3,.2,i/3,.2]);
    if(i>1&&i<K-2)quad(glow,ring(s+1.5,i,-.7),ring(s+1.5,i+1,-.7),ring(s+1.85,i+1,-.7),ring(s+1.85,i,-.7),null,ribColor);
   }
   for(const k of [1,K-2]){quad(glow,ring(s,k+.4,-.3),ring(s2,k+.4,-.3),ring(s2,k+.52,-.3),ring(s,k+.52,-.3),null,ribColor);}
  }
  /* floor aprons between the carriageway and the walls */
  for(let s=from;s<to;s+=step){
   const s2=min(to,s+step),u=(s-from)/10,u2=(s2-from)/10;
   for(const k of [-1,1])quad(shell,point(s,k*(roadHalfWidth(s)+1.4),-.9),point(s2,k*(roadHalfWidth(s2)+1.4),-.9),point(s2,k*(roadHalfWidth(s2)+extra),-2),point(s,k*(roadHalfWidth(s)+extra),-2),[u,0,u2,0,u2,.5,u,.5]);
  }
  flush(shell,m);flush(ribs,rib);flush(glow,mat.glow);
 };
 const portal=(s,extra,tall)=>{
  const c=point(s,0,0),r=right(s),a=-heading(s),w=roadHalfWidth(s)+extra;
  for(const k of [-1,1]){const p=c.clone().addScaledVector(r,k*(w+1.6));solid(mat.vault,p.x,c.y+tall*.4,p.z,5,tall+7,4,a,14);}
  solid(mat.vault,c.x,c.y+tall+1,c.z,w*2+9,7,4,a,14);
  solid(mat.steel,c.x,c.y+tall-2.6,c.z,w*2,1.2,4.4,a,8);
 };
 {
  const a0=VR_GM_A+M.dl.s0+10,a1=VR_GM_A+M.al.s1,b0=a1,b1=VR_GM_A+M.mzig.s1-6;
  vault(a0,a1,11,21,mat.vault,18,mat.steel,0xffb35c);
  vault(b0,b1,8,14,mat.metro,12,mat.steel,0x6fffe0);
  portal(a0,11,21);portal(b1,8,14);
  {
   const wall=batch(),at=(i,extra,tall,lift=0)=>{
    const t=PI*i/12,w=roadHalfWidth(a1)+extra,c=point(a1,0,0);
    return c.addScaledVector(right(a1),-cos(t)*w).setY(c.y-3+Math.pow(sin(t),.55)*tall+lift);
   };
   for(let i=0;i<12;i++)quad(wall,at(i,8,14),at(i+1,8,14),at(i+1,11.6,22),at(i,11.6,22),[i/4,0,(i+1)/4,0,(i+1)/4,.6,i/4,.6]);
   flush(wall,mat.vault);
   portal(a1+1,8,14);
  }
  /* suspension cable strands splaying into the anchor blocks */
  const cableMat=new T.MeshStandardMaterial({color:0xd9571f,roughness:.34,metalness:.62,emissive:0x5a1c06});
  for(let s=vrGmAt("anchor",.08),i=0;s<vrGmAt("anchor",.95);s+=34,i++){
   for(const k of [-1,1]){
    const w=roadHalfWidth(s),head=point(s-16,k*(w+2.5),16),foot=point(s+12,k*(w+7.5),.5);
    for(let j=-2;j<=2;j++){
     const f=foot.clone().add(V(0,0,0)),off=right(s).multiplyScalar(j*.75);
     beam(cableMat,head.clone().addScaledVector(off,.25),f.add(off).add(V(0,2.4,0)),.3);
    }
    const blockAt=point(s+13,k*(w+7.5),0);
    solid(mat.vault,blockAt.x,blockAt.y+.6,blockAt.z,6,4,7,-heading(s),7);
    lamp(point(s+8,k*(w+5),.3),.6,.2,.6,0xffb35c);
   }
  }
  /* platforms, backlit landmark posters and city name boards */
  const cities=[["PARIS","LIGNE 1 · CHAMPS","#52e0c4",0,.5],["TOKYO","MARUNOUCHI · TOWER","#ff5a5a",.5,.5],["LONDON","BANKSIDE · BRIDGE","#ffc66b",0,0],["RIO","COPACABANA · BAY","#8fd8ff",.5,0]];
  cities.forEach(([city,sub,accent,u0,v0],ci)=>{
   const s0=vrGmAt("metro",.05+ci*.235),sign=new T.MeshBasicMaterial({map:vrAlTextSign(city,sub,accent),side:T.DoubleSide,toneMapped:false});
   for(let j=0;j<7;j++){
    const s=s0+j*11;
    for(const k of [-1,1]){
     const w=roadHalfWidth(s);
     const deck=point(s,k*(w+4.6),0);
     solid(mat.concrete,deck.x,deck.y-.2,deck.z,4.4,1.4,11.2,-heading(s),7);
     lamp(point(s,k*(w+2.45),.55),.16,.14,11,0xffd23a,-heading(s));
     const pos=point(s,k*(w+5.5),4),face=-heading(s)+(k>0?-PI/2+.62:PI/2-.62);
     const frame=addMesh(group,new T.PlaneGeometry(j%2?7.4:8,j%2?2.4:5.8),mat.deckDark,pos.x+right(s).x*k*.12,pos.y+(j%2?.6:0),pos.z+right(s).z*k*.12);
     frame.rotation.y=face;
     if(j%2===0){
      const geo=new T.PlaneGeometry(7.4,5.3),uv=geo.attributes.uv;
      for(let q=0;q<uv.count;q++)uv.setXY(q,u0+.004+uv.getX(q)*.492,v0+.004+uv.getY(q)*.492);
      addMesh(group,geo,mat.poster,pos.x,pos.y,pos.z).rotation.y=face;
     }else addMesh(group,new T.PlaneGeometry(7,1.75),sign,pos.x,pos.y+.6,pos.z).rotation.y=face;
     if(j%2===1){const c=point(s,k*(w+2.9),0);solid(mat.steel,c.x,c.y+5,c.z,.55,11,.55,-heading(s),4);}
    }
   }
  });
  /* the ghost train on the outside track */
  for(let i=0;i<5;i++){
   const g=new T.Group();group.add(g);
   addMesh(g,new T.BoxGeometry(2.6,3,12),mat.skin,0,2.2,0);
   for(const k of [-1,1]){box(g,basic(0xffe3b0),k*1.32,2.8,0,.04,.9,10.4);box(g,basic(0xff5a2a),k*1.33,1.6,0,.04,.24,11.8);}
   g.visible=false;fx.train.push(g);
  }
 }

 /* ---- MERIDIAN TOWER: the helix wraps a 260 m art-deco bridge tower ---- */
 const bridgeTower=(c,r,half,baseY,deckY,topY,yaw,size)=>{
  for(const k of [-1,1]){
   const x=c.x+r.x*k*half,z=c.z+r.z*k*half;
   for(let i=0,y=baseY;i<4;i++){
    const h=(topY-baseY)/4,w=size*(1-i*.14);
    solid(mat.steel,x,y+h/2,z,w,h,w*1.5,yaw,9);
    solid(mat.steel,x,y+h,z,w+.9,1.4,w*1.5+.9,yaw,6);
    lamp(V(x,y+h*.5,z),w+.15,.5,.5,0xffb35c,yaw);
    y+=h;
   }
   lamp(V(x,topY+2,z),1.8,2.2,1.8,0xff2a1a);
  }
  for(let y=deckY+19;y<=topY-2;y+=Math.max(16,(topY-deckY-21)/3)){
   solid(mat.steel,c.x,y,c.z,half*2,4.2,size*.9,yaw,9);
  }
 };
 {
  const r=vrGmRange("tower"),c=V(0,0,0);let n=0;
  for(let s=r.s0;s<r.s1-1;s+=5){const p=point(s,0,0);c.x+=p.x;c.z+=p.z;n++;}
  c.x/=n;c.z/=n;
  const axis=V(1,0,0),topY=262;
  bridgeTower(c,axis,24,SEA-6,30,topY,0,12);
  for(let y=34;y<topY-20;y+=36){
   const t=addMesh(group,new T.TorusGeometry(44,.45,6,64),basic(0xff8a2a),c.x,y,c.z);t.rotation.x=PI/2;
  }
  solid(mat.concrete,c.x,SEA-1,c.z,90,9,54,0,18);
 }

 /* ---- suspension bridges along the skyway and switch approach ---- */
 const cableMat=new T.MeshStandardMaterial({color:0xe2531b,roughness:.36,metalness:.55,emissive:0x54180a});
 const suspension=(name,fracs,height)=>{
  const R=vrGmRange(name),towers=fracs.map(f=>lerp(R.s0,R.s1,f));
  for(const s of towers){
   const c=point(s,0,0),w=roadHalfWidth(s);
   bridgeTower(c,right(s),w+5.5,SEA-6,c.y,c.y+height,-heading(s),5.4);
  }
  const ends=[towers[0]-80,...towers,towers[towers.length-1]+80];
  for(const k of [-1,1]){
   const pts=[];
   for(let i=0;i<ends.length-1;i++){
    const a=ends[i],b=ends[i+1],n=18;
    for(let j=i?1:0;j<=n;j++){
     const u=j/n,s=lerp(a,b,u),edge=i===0||i===ends.length-2;
     const lift=edge?1.5+(height-1.5)*Math.pow(i===0?u:1-u,1.7):5+(height-5)*Math.pow(2*u-1,2);
     const p=point(s,k*(roadHalfWidth(s)+5.5),0);p.y+=lift;pts.push(p);
     if(j%2===0&&lift>4)beam(cableMat,p,point(s,k*(roadHalfWidth(s)+1.6),-.4),.16);
    }
   }
   addMesh(group,new T.TubeGeometry(new T.CatmullRomCurve3(pts),pts.length*3,.75,8),cableMat);
  }
 };
 suspension("sky",[.2,.55,.9],72);
 suspension("bascule",[.5],46);

 /* ---- STRATOPORT: docked airships, mooring masts and the terminal deck ---- */
 const airship=(x,y,z,ry,L)=>{
  const g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry;group.add(g);
  const pts=[];for(let i=0;i<=28;i++){const u=i/28;pts.push(new T.Vector2(Math.max(.01,Math.pow(Math.sin(PI*Math.pow(u,.82)),.72)*L*.14),(u-.5)*L));}
  const hull=addMesh(g,new T.LatheGeometry(pts,40),mat.skin);hull.rotation.x=PI/2;
  for(let i=0;i<4;i++){const fin=new T.Group();fin.rotation.z=i*PI/2+PI/4;g.add(fin);box(fin,cableMat,0,L*.13,L*.38,.5,L*.12,L*.14);}
  box(g,mat.deckDark,0,-L*.15,-L*.05,L*.07,L*.04,L*.2);
  box(g,basic(0xffd7a0),0,-L*.148,-L*.05,L*.072,L*.012,L*.18);
  lamp(V(x,y+L*.145,z),1,1,1,0xff2a1a);
  return g;
 };
 {
  const r=vrGmRange("port");
  for(const [f,k,off,up,len] of [[.18,-1,62,22,84],[.62,1,66,10,96],[.9,-1,90,44,70]]){
   const s=lerp(r.s0,r.s1,f),p=point(s,k*off,up);
   if(!clear(p.x,p.z,len*.55,p.y-16,p.y+16))continue;
   airship(p.x,p.y,p.z,-heading(s),len);
   const nose=point(s+len*.55,k*off,up);
   beam(mat.steel,V(nose.x,SEA-6,nose.z),V(nose.x,nose.y+2,nose.z),2.4);
   lamp(V(nose.x,nose.y+3,nose.z),1.6,1,1.6,0x8fd8ff);
  }
  for(let s=r.s0,i=0;s<r.s1;s+=12,i++){
   const w=roadHalfWidth(s);
   for(const k of [-1,1]){
    const deck=point(s,k*(w+9),-1.6);
    solid(mat.concrete,deck.x,deck.y,deck.z,14,1,12.2,-heading(s),8);
    lamp(point(s,k*(w+2.6),.2),.5,.2,.5,i%2?0x8fd8ff:0xffc66b);
    if(i%3===0){const m=point(s,k*(w+15.6),0);solid(mat.steel,m.x,m.y+8,m.z,1,18,1,-heading(s),5);lamp(V(m.x,m.y+17.4,m.z),2.2,.7,2.2,0xffe6c0);
     const hoop=point(s,k*(w+10),16.6);solid(mat.skin,hoop.x,hoop.y,hoop.z,12,.5,3,-heading(s),8,k*.14);}
   }
  }
  /* hangar ribs sweeping over the carriageway */
  for(let q=r.s0+18,i=0;q<r.s1-10;q+=30,i++){
   if(vrZoneAt(q))continue;
   const w=roadHalfWidth(q)+5,pts=[];
   for(let j=0;j<=16;j++){const a=PI*j/16;pts.push(point(q,-cos(a)*w,-1+sin(a)*17));}
   addMesh(group,new T.TubeGeometry(new T.CatmullRomCurve3(pts),40,.85,8),i%2?cableMat:mat.skin);
   for(const j of [4,8,12])lamp(pts[j].clone().add(V(0,-1.1,0)),2.4,.25,.6,j===8?0x8fd8ff:0xffd9a0,-heading(q));
   if(i%2===0&&q+30<r.s1)for(const j of [3,8,13]){const a=PI*j/16;beam(mat.steel,pts[j],point(q+30,-cos(a)*w,-1+sin(a)*17),.5);}
  }
  {const q=lerp(r.s0,r.s1,.86),p=point(q,6,52);airship(p.x,p.y,p.z,-heading(q)+1.15,88);}
  /* offshore launch pad + rocket (launches as you arrive) */
  const s=lerp(r.s0,r.s1,.5),base=point(s,0,0).addScaledVector(right(s),330);base.y=SEA;
  solid(mat.concrete,base.x,SEA+3,base.z,60,8,60,0,16);
  for(const k of [-1,1])beam(mat.steel,V(base.x+k*13,SEA+6,base.z),V(base.x+k*11,SEA+94,base.z),3.4);
  for(let y=16;y<94;y+=13)solid(mat.steel,base.x,SEA+y,base.z-4,26,1.1,1.1,0,8);
  const rocket=new T.Group();rocket.position.set(base.x,SEA+7,base.z);group.add(rocket);
  addMesh(rocket,new T.CylinderGeometry(4.2,4.2,54,24),mat.skin,0,29,0);
  addMesh(rocket,new T.ConeGeometry(4.2,14,24),cableMat,0,63,0);
  for(let i=0;i<4;i++){const fin=new T.Group();fin.rotation.y=i*PI/2;rocket.add(fin);box(fin,cableMat,5.4,8,0,3,13,.6);}
  const flame=addMesh(rocket,new T.ConeGeometry(4,30,18,1,true),new T.MeshBasicMaterial({color:0xffb347,transparent:true,opacity:.85,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false}),0,-14,0);
  flame.rotation.x=PI;flame.visible=false;
  fx.rocket={o:rocket,flame,y0:SEA+7,t:0};
 }
 /* low-flying airliner that skims the skyway */
 {
  const g=new T.Group();group.add(g);
  const body=addMesh(g,new T.CylinderGeometry(3,3,40,20),mat.skin);body.rotation.x=PI/2;
  addMesh(g,new T.SphereGeometry(3,18,12),mat.skin,0,0,-20);
  const tail=addMesh(g,new T.ConeGeometry(3,10,20),mat.skin,0,0,25);tail.rotation.x=PI/2;
  box(g,mat.skin,0,-.8,0,48,.5,7);box(g,mat.skin,0,.4,22,17,.4,4);box(g,cableMat,0,5.6,23,.5,8,5);
  for(const k of [-1,1]){const e=addMesh(g,new T.CylinderGeometry(1.5,1.3,6,14),mat.deckDark,k*11,-2.4,-1);e.rotation.x=PI/2;box(g,basic(k<0?0xff2a1a:0x52ff9a),k*24,-.5,1,.5,.5,.5);}
  for(const k of [-1,1])box(g,basic(0xffd7a0),k*3.02,.7,-1,.05,.5,30);
  g.visible=false;fx.plane={o:g,t:-1};
 }

 /* ---- SWITCHBACKS: landmark billboards and parked airship over the zigzags ---- */
 {
  for(let i=0;i<8;i++){
   const s=vrGmAt("switch",.06+i*.125),k=i%2?1:-1,p=point(s,k*(roadHalfWidth(s)+9),8);
   if(!clear(p.x,p.z,12,p.y-14,p.y+10))continue;
   const geo=new T.PlaneGeometry(13,9),uv=geo.attributes.uv,q=(i*3)%4;
   for(let j=0;j<uv.count;j++)uv.setXY(j,(q%2)*.5+.004+uv.getX(j)*.492,(q<2?.5:0)+.004+uv.getY(j)*.492);
   addMesh(group,geo,mat.poster,p.x,p.y,p.z).rotation.y=-heading(s);
   solid(mat.steel,p.x,p.y+4.8,p.z,13.8,.7,.8,-heading(s),6);solid(mat.steel,p.x,p.y-4.8,p.z,13.8,.7,.8,-heading(s),6);
   beam(mat.steel,V(p.x,SEA-6,p.z),V(p.x,p.y-4.8,p.z),1.4);
  }
  const s=vrGmAt("switch",.5),p=point(s,85,30);
  if(clear(p.x,p.z,48,p.y-15,p.y+15))airship(p.x,p.y,p.z,-heading(s)+.5,80);
 }

 /* ---- BASCULE LEAP: lifting-bridge houses at the drawbridge ramp ---- */
 for(const z of vrZones){
  if(z.kind!=="ramp"||!vrGmIn(z.s0))continue;
  const drawbridge=z.s0>vrGmAt("bascule",0)&&z.s0<vrGmAt("bascule",1);
  if(!drawbridge)continue;
  const s=z.s1,c=point(s,0,0),w=roadHalfWidth(s),r=right(s),a=-heading(s);
  for(const k of [-1,1]){
   const p=c.clone().addScaledVector(r,k*(w+6));
   solid(mat.vault,p.x,(c.y+12+SEA-6)/2,p.z,7,c.y+12-SEA+6,10,a,12);
   solid(mat.steel,p.x,c.y+15,p.z,8,6,11,a,8);
   lamp(V(p.x,c.y+20,p.z),1.6,1.6,1.6,0xffb35c);
   /* raised bascule leaf beyond the gap */
   const q=point(s+40,k*(w+3.4),0),q2=point(s+18,k*(w+3.4),18);
   beam(mat.steel,q,q2,1.8);beam(mat.steel,p.clone().setY(c.y+16),q2,.3);
  }
 }

 /* ---- stacked highways weaving through the whole district ---- */
 {
  let cx=0,cz=0,n=0,x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
  for(let d=0;d<E;d+=20){const p=point(VR_GM_A+d,0,0);cx+=p.x;cz+=p.z;n++;x0=min(x0,p.x);x1=max(x1,p.x);z0=min(z0,p.z);z1=max(z1,p.z);}
  cx/=n;cz/=n;
  const W=x0-150,H=z1-z0,Z=t=>z0+H*t,X=t=>lerp(W,-190,t);
  const routes=[
   [[X(.95),18,Z(1.15)],[X(.55),30,Z(.78)],[X(.86),24,Z(.55)],[X(.42),34,Z(.34)],[X(.7),22,Z(.1)],[X(.25),20,Z(-.2)]],
   [[X(-.1),64,Z(.9)],[X(.28),56,Z(.74)],[X(.44),70,Z(.52)],[X(.25),62,Z(.3)],[X(.62),74,Z(.12)],[X(1.02),58,Z(-.08)]],
   [[X(-.2),98,Z(.18)],[X(.2),108,Z(.42)],[X(.6),92,Z(.46)],[X(.92),104,Z(.7)],[X(1.1),96,Z(1.1)]],
   [[X(1.05),44,Z(.86)],[X(.66),48,Z(.66)],[X(.3),40,Z(.9)],[X(-.15),46,Z(1.12)]],
   [[X(-.15),136,Z(.62)],[X(.3),128,Z(.62)],[X(.56),142,Z(.86)],[X(.88),134,Z(.96)],[X(1.15),146,Z(.7)]]
  ];
  /* companion carriageways that run alongside the racing line */
  const beside=(a,f0,b,f1,off,dh)=>{
   const s0=vrGmAt(a,f0),s1=vrGmAt(b,f1),pts=[];
   for(let q=s0;q<s1;q+=34){const p=point(q,off,0);pts.push([p.x,max(SEA+7,p.y+dh),p.z]);}
   return pts;
  };
  routes.push(
   beside("gate",.25,"gl",1,36,9),beside("rise",0,"break",1,-34,11),beside("inter",0,"inter",1,33,8),
   beside("sky",0,"sky",1,44,-19),beside("sky",0,"sky",1,-52,17),beside("sky2",0,"switch",1,38,-12),
   beside("switch",0,"run",1,-46,13),beside("bascule",0,"bascule",1,-31,10),beside("bascule",0,"home",1,38,18)
  );
  /* arch each highway over anything it would otherwise run into */
  const arch=pts=>{
   const base=new T.CatmullRomCurve3(pts.map(p=>V(...p))),N=Math.ceil(base.getLength()/10),P=base.getSpacedPoints(N);
   for(let pass=0;pass<3;pass++){
    const need=P.map(p=>{
     let lift=0;const gx=Math.floor(p.x/64),gz=Math.floor(p.z/64);
     for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const q of grid.get((gx+i)+"_"+(gz+j))||[])
      if((q.x-p.x)**2+(q.z-p.z)**2<24*24&&p.y>q.y-12&&p.y<q.y+15)lift=max(lift,q.y+16-p.y);
     return lift;
    });
    const wide=need.map((_,i)=>{let m=0;for(let k=-9;k<=9;k++)m=max(m,(need[i+k]||0)*(abs(k)<5?1:1-(abs(k)-4)/6));return m;});
    wide.forEach((v,i)=>{P[i].y+=v;});
   }
   return new T.CatmullRomCurve3(P.filter((_,i)=>i%3===0||i===P.length-1));
  };
  const ribbon=batch(),side=batch(),glow=batch(),lane=batch();
  routes.forEach((pts,ri)=>{
   const curve=arch(pts),len=curve.getLength(),N=Math.ceil(len/10),open=[];
   let prev=null;
   for(let i=0;i<=N;i++){
    const u=i/N,p=curve.getPointAt(u),t=curve.getTangentAt(u),r=V(-t.z,0,t.x).normalize();
    const ok=clear(p.x,p.z,17,p.y-9,p.y+9);open.push(ok);
    const cur={l:p.clone().addScaledVector(r,-8),r:p.clone().addScaledVector(r,8),p,rv:r};
    if(prev&&ok&&open[i-1]){
     const v=i*10/16,v0=(i-1)*10/16;
     quad(ribbon,prev.l,prev.r,cur.r,cur.l,[v0,0,v0,1,v,1,v,0]);
     const dn=q=>q.clone().add(V(0,-2.6,0)),up=q=>q.clone().add(V(0,1.1,0));
     for(const k of ["l","r"]){
      quad(side,up(prev[k]),up(cur[k]),dn(cur[k]),dn(prev[k]),[v0,.4,v,.4,v,0,v0,0]);
      quad(glow,up(prev[k]),up(cur[k]),up(cur[k]).add(V(0,.35,0)),up(prev[k]).add(V(0,.35,0)),null,ri%2?0xffb35c:0xff6a2a);
     }
     if(i%2)quad(lane,prev.p.clone().add(V(-.0,.08,0)).addScaledVector(prev.rv,-.18),prev.p.clone().add(V(0,.08,0)).addScaledVector(prev.rv,.18),cur.p.clone().add(V(0,.08,0)).addScaledVector(cur.rv,.18),cur.p.clone().add(V(0,.08,0)).addScaledVector(cur.rv,-.18),null,0xffe2b0);
    }
    if(ok&&i%11===0&&clear(p.x,p.z,16,-1e9,p.y))solid(mat.concrete,p.x,(p.y-2.6+SEA-8)/2,p.z,4,p.y-2.6-SEA+8,3,-Math.atan2(t.x,-t.z),12);
    prev=cur;
   }
   fx.roads.push({curve,len,open});
   const count=ri<5?(low?7:14):(low?3:6);
   for(let i=0;i<count;i++)fx.cars.push({road:fx.roads.length-1,u:i/count+rng()*.04,v:26+rng()*16,dir:i%2?1:-1,long:4+rng()*5,color:[0xd8641f,0x1f3a63,0xe9e4da,0x8e1f1a,0x22262e,0x2d8a80][i%6]});
  });
  flush(ribbon,vrGmMat("concrete",{rough:.42,metal:.3,lit:.02,color:0x4a4650}));flush(side,mat.steel);flush(glow,mat.glow);flush(lane,mat.glow);
  const n2=fx.cars.length;
  const make=m=>{const o=new T.InstancedMesh(cube,m,n2);o.frustumCulled=false;group.add(o);return o;};
  fx.body=make(new T.MeshStandardMaterial({roughness:.25,metalness:.65,envMap:material.glass.envMap}));
  fx.head=make(basic(0xfff0cf));fx.tail=make(basic(0xff2a1a));
  fx.cars.forEach((c,i)=>fx.body.setColorAt(i,col.set(c.color)));

  /* sunset skyline rising from the bay on the far side */
  const towers=[[],[]];
  for(let i=0,m=0;i<2400&&m<(low?90:230);i++){
   const x=lerp(W-950,-170,rng()),z=lerp(z0-700,z1+700,rng()),w=24+rng()*30,dep=24+rng()*30;
   const far=x<W-40||z<z0-130||z>z1+130;
   if(!far&&rng()<.9)continue;
   if(!clear(x,z,Math.hypot(w,dep)*.5+60))continue;
   if(fx.roads.some(rd=>{for(let j=0;j<=24;j++){const q=rd.curve.getPointAt(j/24);if(Math.hypot(q.x-x,q.z-z)<w+30)return true;}return false;}))continue;
   const h=34+rng()*rng()*(far?250:120);
   const ry=rng()*.6;
   towers[m%2].push({x,y:SEA+h/2,z,ry,w,h,d:dep});
   if(h>60){towers[m%2].push({x,y:SEA+h+h*.09,z,ry,w:w*.66,h:h*.18,d:dep*.66});towers[m%2].push({x,y:SEA+h+h*.22,z,ry,w:w*.34,h:h*.09,d:dep*.34});}
   m++;
   if(m%3===0&&h<=60)lamp(V(x,SEA+h+1,z),w+.6,1.2,dep+.6,m%2?0xffb35c:0xff7a3a);
   if(h>170)lamp(V(x,SEA+h*1.27+7,z),1.4,16,1.4,0xff2a1a);
  }
  const glass=vrTexCache.glass;
  towers.forEach((list,i)=>{
   if(!list.length)return;
   const m=new T.MeshStandardMaterial({map:glass,color:i?0xffc9a0:0xb9c6e6,roughness:.22,metalness:.55,emissive:0xffb572,emissiveMap:glass,emissiveIntensity:.42,envMap:material.glass.envMap});
   m.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
    float faceWidth=abs(normal.x)>.5?length(instanceMatrix[2].xyz):length(instanceMatrix[0].xyz);
    vMapUv=uv*vec2(faceWidth/34.,length(instanceMatrix[1].xyz)/39.);
    vEmissiveMapUv=vMapUv;`);};
   const mesh=instances(cube,m,list);group.add(mesh);
  });
 }

 /* ---- cargo ships working the bay ---- */
 for(let i=0;i<4;i++){
  const g=new T.Group();group.add(g);
  box(g,standard(0x6d2419,.5,.4),0,3,0,16,7,90);box(g,standard(0x171b26,.6,.4),0,.5,0,16.4,2,92);
  for(let j=0;j<6;j++){const b=addMesh(g,new T.BoxGeometry(13,5+(j*7%3)*3,11),mat.box,0,9+(j*7%3)*1.5,-34+j*12);b.castShadow=false;}
  box(g,mat.skin,0,13,38,12,13,9);box(g,basic(0xffd7a0),0,17,33.4,11,1.4,.1);
  fx.ships.push({o:g,x:-420-i*480,z:i%2?-1550:1500,v:(i%2?1:-1)*(5+i)});
 }

 /* ---- street lamps, paddle flags and verge along the open road ---- */
 for(let d=30,i=0;d<E-30;d+=30,i++){
  const s=VR_GM_A+d;
  if(covered(d)||vrZoneAt(s)||onZone(s,10))continue;
  const w=roadHalfWidth(s),a=heading(s),k=i%2?1:-1,p=point(s,k*(w+1.5),0);
  if(!clear(p.x,p.z,w,p.y-3,p.y+10))continue;
  beam(mat.deckDark,p,V(p.x,p.y+8,p.z),.2);
  beam(mat.deckDark,V(p.x,p.y+8,p.z),V(p.x-cos(a)*k*2,p.y+8.4,p.z-sin(a)*k*2),.16);
  lamp(V(p.x-cos(a)*k*2,p.y+8.25,p.z-sin(a)*k*2),1.1,.16,.45,0xffd9a0,-a);
 }

 /* ---- barrel ramps: orange steel wedges over half the road ---- */
 {
  const g=batch(),glow=batch();
  for(const z of vrZones){
   if(z.kind!=="barrel")continue;
   const at=(u,v,lift=0)=>{const q=z.s0+u*14,w=roadHalfWidth(q),x=z.side*lerp(.8,w-.25,v);return point(q,x,.04+u*u*lerp(.35,2.7,v)+lift);};
   for(let i=0;i<8;i++){
    const a=i/8,b=(i+1)/8;
    for(let j=0;j<4;j++)quad(g,at(a,j/4),at(a,(j+1)/4),at(b,(j+1)/4),at(b,j/4),[a,j/4,a,(j+1)/4,b,(j+1)/4,b,j/4]);
    for(const v of [0,1]){
     quad(g,at(a,v),at(b,v),point(z.s0+b*14,z.side*lerp(.8,roadHalfWidth(z.s0+b*14)-.25,v),.02),point(z.s0+a*14,z.side*lerp(.8,roadHalfWidth(z.s0+a*14)-.25,v),.02),[a,0,b,0,b,.2,a,.2]);
     quad(glow,at(a,v,.05),at(b,v,.05),at(b,v,.3),at(a,v,.3),null,0xffd23a);
    }
   }
   for(let j=0;j<4;j++)quad(glow,at(1,j/4,.05),at(1,(j+1)/4,.05),at(1,(j+1)/4,.28),at(1,j/4,.28),null,j%2?0xffffff:0xff5a1a);
  }
  flush(g,mat.steel);flush(glow,mat.glow);
 }

 /* ---- shortcut decks ---- */
 for(const b of fx.branches){
  const deck=batch(),glow=batch(),girder=batch(),N=Math.ceil(b.len/5);
  let prev=null;
  for(let i=0;i<=N;i++){
   const u=i/N,p=b.curve.getPointAt(u),t=b.curve.getTangentAt(u),r=V(-t.z,0,t.x).normalize();
   const cur={l:p.clone().addScaledVector(r,-4),r:p.clone().addScaledVector(r,4)};
   if(prev&&i>2&&i<N-1){
    quad(deck,prev.l,prev.r,cur.r,cur.l,[(i-1)/2,0,(i-1)/2,1,i/2,1,i/2,0]);
    for(const k of ["l","r"]){
     quad(glow,prev[k],cur[k],cur[k].clone().add(V(0,.5,0)),prev[k].clone().add(V(0,.5,0)),null,b.color);
     quad(girder,prev[k],cur[k],cur[k].clone().add(V(0,-1.5,0)),prev[k].clone().add(V(0,-1.5,0)),[(i-1)/2,.2,i/2,.2,i/2,0,(i-1)/2,0]);
    }
    if(i%4===0){const dn=V(0,-1.5,0);beam(mat.deckDark,prev.l.clone().add(dn),cur.r.clone().add(dn),.35);beam(mat.deckDark,prev.r.clone().add(dn),cur.l.clone().add(dn),.35);}
   }
   prev=cur;
  }
  flush(deck,b.name==="cable"?mat.steel:mat.concrete);flush(girder,mat.steel);flush(glow,mat.glow);
  /* lit chevron gate marking the entry */
  const s=b.from-2,w=roadHalfWidth(s),c=point(s,b.side*w*.62,0),a=-heading(s),r=right(s);
  for(const k of [-1,1]){const p=c.clone().addScaledVector(r,k*3.6);lamp(V(p.x,p.y+3,p.z),.3,6,.3,b.color,a);}
  const sign=addMesh(group,new T.PlaneGeometry(9,2.25),new T.MeshBasicMaterial({map:vrAlTextSign("SHORTCUT",b.label,"#"+b.color.toString(16).padStart(6,"0")),side:T.DoubleSide,toneMapped:false}),c.x,c.y+7,c.z);
  sign.rotation.y=a;
 }

 /* ---- slow haulers to thread past for near-miss nitro ---- */
 {
  const bodyMat=[0xc25a1c,0x1f3a63,0x8e1f1a,0x2d6f68].map(c=>standard(c,.3,.6)),head=basic(0xfff2d0),tail=basic(0xff2a1a);
  [["gate",.6,-4],["dock",.2,3],["anchor",.45,4],["metro",.3,-3.5],["rise",.3,4],["inter",.5,-3],["sky",.44,-4],["sky",.78,4],["port",.6,-4],["switch",.5,3],["bascule",.3,-4],["home",.6,3.5]].forEach(([n,f,x],i)=>{
   const g=new T.Group();group.add(g);
   const long=i%3===0?8:4.8;
   box(g,bodyMat[i%4],0,1.15,0,2.4,1.5,long);
   const cargo=addMesh(g,new T.BoxGeometry(2.3,1.3,long*.6),mat.box,0,2.5,long*.12);cargo.castShadow=false;
   for(const k of [-1,1])box(g,standard(0x07090f,.9,0),k*1.12,.45,0,.42,.9,long*.72);
   for(const k of [-1,1]){box(g,head,k*.75,1.05,-long/2-.03,.45,.25,.08);box(g,tail,k*.75,1.05,long/2+.03,.55,.28,.08);}
   const home=vrGmAt(n,f),blocked=q=>vrZones.some(z=>q>z.s0-25&&q<(z.land!==undefined?z.land:z.s1)+10);
   let start=home,span=0;
   for(let q=home;q<home+240&&span<30;q+=10){if(blocked(q)){start=q+10;span=0;}else span=q-start;}
   while(span<150&&!blocked(start+span+10))span+=10;
   if(span<30){g.visible=false;return;}
   fx.haulers.push({o:g,home:start,s:start,span,x,v:16+i%4*2,cd:0,near:0,half:long*.5});
  });
 }

 fx.ring=addMesh(group,new T.TorusGeometry(1,.06,8,48),new T.MeshBasicMaterial({color:0xffb35c,transparent:true,opacity:.8,toneMapped:false,depthWrite:false}));
 fx.ring.rotation.x=PI/2;fx.ring.visible=false;
 if(glowBoxes.length){const m=instances(cube,new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}),glowBoxes);group.add(m);}
}

/* ------------------------------- RUNTIME --------------------------------- */
const vrGmState={ride:null,used:{}};
function vrGmReset(){
 Object.assign(vrGmState,{ride:null,used:{}});
 if(!vrGm)return;
 for(const h of vrGm.haulers){h.s=h.home;h.cd=0;h.near=0;}
 for(const h of vrGm.swing)h.cd=0;
 if(vrGm.rocket)vrGm.rocket.t=0;
 if(vrGm.plane)vrGm.plane.t=-1;
}
function vrGmBarrelLaunch(prevS,vf){
 if(player.air||vf<=14||vrGmState.ride)return;
 for(const z of vrZones){
  if(z.kind!=="barrel")continue;
  const s=mod(player.s,track.length);
  if(mod(prevS,track.length)<z.s1&&s>=z.s1&&player.x*z.side>.6&&cos(player.yaw)>.35){
   player.air=true;player.airH=2.2;player.vy=clamp(vf*.2+5,10,15);
   player.airTime=0;player.airSpin=0;player.airRoll=0;player.airPitch=0;
   player.barrel=z.side;vrAlState.flat=0;
   announce("BARREL ROLL!",.8,"#ffb347");beep(240,.2,.2,"sawtooth");
   return;
  }
 }
}
/* Runs after each physics step: shortcuts, cargo, traffic, air takedowns. */
function vrGmAfter(dt){
 if(!vrGmOn()||!vrGm||state!=="race")return;
 const st=vrGmState,L=track.length,lap=Math.floor(player.s/L),lapS=mod(player.s,L);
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
  for(const b of vrGm.branches){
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
 const hit=(h,label,smashed)=>{
  h.cd=2.5;
  if(vrAlState.shock>0){player.nitro=min(100,player.nitro+6);vrBurstAt(mod(h.s,L),h.x,0xffb35c,18,9);announce(smashed,.7,"#ffb35c");return true;}
  crash(.55);vrScalePlayerSpeed(.72);announce(label,.8,"#ff5b3a");beep(90,.26,.22,"square");
  return false;
 };
 for(const h of vrGm.haulers){
  h.cd=max(0,h.cd-dt);h.near=max(0,h.near-dt);
  const ds=vrWrapDelta(h.s,player.s,L),dx=abs(h.x-player.x);
  if(!h.cd&&abs(ds)<h.half+2&&dx<2.3&&player.airH<2.4){
   if(hit(h,"TRAFFIC HIT!","HAULER SMASHED"))h.s=h.home+h.span*.7;
  }else if(!h.near&&!h.cd&&abs(ds)<h.half+1.5&&dx>=2.3&&dx<4.4&&player.v>28){
   h.near=3;player.nitro=min(100,player.nitro+8);earnings+=10;vrRunStats.nearMisses++;
   announce("NEAR MISS  +NOS",.6,"#ffd45e");beep(700,.08,.07,"triangle");
  }
 }
 for(const h of vrGm.swing){
  h.cd=max(0,h.cd-dt);
  if(!h.cd&&abs(vrWrapDelta(h.s,player.s,L))<3&&abs(h.x-player.x)<2.5&&player.airH<2.8)hit(h,"SWINGING CARGO!","CARGO SMASHED");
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
function vrGmPose(){
 const r=vrGmState.ride;
 if(!r||!vrGmOn()||!hero)return;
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

const vrGmDummy=new T.Object3D();
function vrGmUpdate(dt){
 const fx=vrGm;
 if(!fx||!vrGmOn()||!player)return;
 fx.time+=dt;
 const t=fx.time,s=state==="preview"?preview.s:player.s,d=vrGmD(s);
 {
  const q=mod(s,track.length),on=state!=="garage"&&(d>=0||abs(q-VR_GM_A)<90||abs(q-VR_GM_A-VR_GM.E)<90);
  fx.bay.visible=on;if(WTwater)WTwater.visible=!on;
  fx.waves.offset.set(t*.012,t*.007);
 }
 /* long sight lines inside the new district, original budget elsewhere */
 if(state!=="garage"){
  const q=mod(s,track.length),near=d>=0?1:vrSmoothstep(1-min(abs(q-VR_GM_A),abs(q-VR_GM_A-VR_GM.E))/260);
  const far=Math.round(lerp(softwareGL?480:820,quality===1||softwareGL?1900:3200,near)/20)*20;
  if(camera.far!==far){camera.far=far;camera.updateProjectionMatrix();sky.scale.setScalar(min(far*.86/1100,2.6));}
 }
 const put=(mesh,i,p,yaw,pitch,w,h,l)=>{
  vrGmDummy.rotation.set(pitch,yaw,0,"YXZ");vrGmDummy.position.copy(p);vrGmDummy.scale.set(w,h,l);vrGmDummy.updateMatrix();mesh.setMatrixAt(i,vrGmDummy.matrix);
 };
 fx.cars.forEach((c,i)=>{
  const rd=fx.roads[c.road];
  c.u=mod(c.u+dt*c.v*c.dir/rd.len,1);
  const u=clamp(c.u,.002,.998),p=rd.curve.getPointAt(u),dir=rd.curve.getTangentAt(u).multiplyScalar(c.dir);
  p.x+=-dir.z*3.8;p.z+=dir.x*3.8;p.y+=.9;
  const yaw=Math.atan2(dir.x,dir.z),pitch=-Math.asin(clamp(dir.y,-1,1));
  const k=rd.open[Math.round(u*(rd.open.length-1))]?1:0;
  put(fx.body,i,p,yaw,pitch,2.4*k,1.5*k,c.long*k);
  const h=p.clone().addScaledVector(dir,c.long*.5+.05),b=p.clone().addScaledVector(dir,-c.long*.5-.05);
  put(fx.head,i,h,yaw,pitch,2*k,.35*k,.12);
  put(fx.tail,i,b,yaw,pitch,2.1*k,.35*k,.12);
 });
 for(const m of [fx.body,fx.head,fx.tail])m.instanceMatrix.needsUpdate=true;
 for(const tex of fx.falls)tex.offset.y=(t*1.5)%1;
 for(const h of fx.swing){
  h.x=sin(t*.95+h.phase)*6.4;
  const p=point(h.s,h.x,abs(h.x)*.07);
  h.o.position.copy(p);h.o.rotation.set(0,-heading(h.s),-h.x*.018,"YXZ");
 }
 const ms=vrGmRange("metro");
 fx.train.forEach((g,i)=>{
  const q=ms.s0+mod(t*23-i*13,ms.s1-ms.s0);
  g.visible=true;g.position.copy(point(q,-(roadHalfWidth(q)+4.8),.5));g.rotation.y=-heading(q);
 });
 for(const sh of fx.ships){
  sh.x+=sh.v*dt;if(sh.x>-220)sh.x=-2200;if(sh.x<-2200)sh.x=-220;
  sh.o.position.set(sh.x,VR_GM_SEA,sh.z);sh.o.rotation.y=sh.v>0?-PI/2:PI/2;
 }
 for(const h of fx.haulers){
  if(state==="race")h.s=h.home+mod(h.s-h.home+h.v*dt,h.span);
  const p=point(h.s,h.x,0);
  h.o.position.copy(p);
  const a=point(h.s+2,h.x,0).sub(p);
  h.o.rotation.set(Math.asin(clamp(a.y/max(.1,a.length()),-1,1)),-heading(h.s),0,"YXZ");
 }
 const name=d>=0?vrGmDistrict(s)[0]:"";
 /* rocket lift-off as the Stratoport comes into view */
 const rk=fx.rocket;
 if(rk){
  if(rk.t===0&&(name==="sl"||name==="sr"))rk.t=.001;
  if(rk.t>0){rk.t+=dt;const k=max(0,rk.t-2.5);rk.o.position.y=rk.y0+k*k*3.2;rk.flame.visible=rk.t>1;rk.flame.scale.set(1,1+sin(t*38)*.16,1);if(rk.t>22){rk.t=0;rk.flame.visible=false;rk.o.position.y=rk.y0;}}
 }
 /* airliner skimming the Golden Skyway */
 const pl=fx.plane;
 if(pl){
  if(name==="tower"&&pl.t<0)pl.t=0;
  if(pl.t>=0){
   pl.t+=dt;
   const mid=vrGmAt("sky",.6),c=point(mid,0,0),a=heading(mid),x=-620+pl.t*78;
   pl.o.visible=true;pl.o.position.set(c.x+cos(a)*x,c.y+105,c.z+sin(a)*x);pl.o.rotation.y=-a-PI/2;
   if(x>650){pl.o.visible=false;if(d<0)pl.t=-1;}
  }
 }
 if(vrAlState.shock>0&&hero){
  fx.ring.visible=true;
  const k=(t*3)%1;
  fx.ring.position.copy(hero.position);fx.ring.position.y+=.5;fx.ring.scale.setScalar(2+k*11);fx.ring.material.opacity=.85*(1-k);
 }else fx.ring.visible=false;
}
/* Golden-hour haze outside, warm dim air in the halls below the bay. */
function vrGmFog(){
 if(!vrGmOn()||!scene.fog||state==='garage'||!player)return;
 const d=vrGmD(state==='preview'?preview.s:player.s);
 if(d<0)return;
 const M=VR_GM.marks;
 if(d>M.dl.s0&&d<M.mzig.s1){scene.fog.color.setRGB(.09,.058,.042);scene.fog.density=.0032;}
 else scene.fog.density*=.36;
}
