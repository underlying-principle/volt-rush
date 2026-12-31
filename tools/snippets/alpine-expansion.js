/* ================= ALPINE ASCENSION EXPANSION — CIRCUIT 04 =================
   The original Alpine Pass lap is untouched up to VR_AL_A. There the road
   peels off the home straight and rejoins it at VR_AL_B:
     GLACIER HEART     crevasse dive, ice vaults, frozen Mirror Lake, geodes (-90 m)
     EIGER STAIRWAY    stacked zigzag switchbacks up the north face
     SUMMIT CROWN      observatory, ski-jump tower, Matterhorn spiral (+222 m)
     AURORA DESCENT    twin-peak skybridge, avalanche run, bobsleigh, loop
   Everything reads the road through heading/elevation/curvature/grade/bank/
   width, so physics, rivals, minimap and gear follow the route automatically. */
const VR_AL_A=4600,VR_AL_B=4780,VR_AL_BASE=4800;
const VR_AL_PIT_FLOOR=-178;
let VR_AL=null,vrAl=null;

function vrAlOn(){return trackIndex===3&&!!VR_AL;}
function vrAlD(s){
 if(!vrAlOn())return -1;
 const d=mod(s,track.length)-VR_AL_A;
 return d>=0&&d<VR_AL.E?d:-1;
}
function vrAlIn(s){return vrAlD(s)>=0;}
function vrAlOrig(s){
 const q=mod(s,track.length);
 return q<VR_AL_A?q:q-VR_AL.E+(VR_AL_B-VR_AL_A);
}
function vrAlVal(d,key){
 const i=Math.floor(d),t=d-i,a=VR_AL.tab[i],b=VR_AL.tab[i+1]||a;
 return a[key]+(b[key]-a[key])*t;
}

/* Turtle route. Arc degrees: positive = right. */
function vrAlBuild(){
 VR_AL=null;
 const S=(n,len)=>({n,len,a:0}),R=(n,r,deg)=>({n,len:r*Math.abs(deg)*PI/180,a:deg*PI/180});
 const zig=(n,r,deg)=>[R(n,r,-deg),R(n,r,deg),R(n,r,deg),R(n,r,-deg)];
 const leg=(n,dir)=>[S(n+"a",70),...zig(n+"z",130,24*dir),S(n+"b",110)];
 const cmds=[
  R("fork",200,-90),S("vale",60),
  ...zig("dive",120,30),S("crevasse",50),
  R("cavin",110,90),S("lake",150),...zig("lakez",105,32),R("cavturn",90,-90),
  S("icegal",70),R("geode",90,-90),
  ...leg("leg1",1),R("hp1",48,180),
  ...leg("leg2",-1),R("hp2",48,-180),
  ...leg("leg3",1),R("hp3",48,180),
  ...leg("leg4",-1),
  R("crown",90,-90),S("ski",340),R("spiral",118,-360),S("exit",150),
  R("cloudin",90,-90),S("cloud",300),R("cloudout",90,-90),
  S("ava",230),...zig("avaz",150,28),S("bob",260),...zig("bobz",150,26),S("home",0),
  R("merge",80,-90)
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
 /* Exact closure: "home" runs east, "cloud" runs back down the valley. */
 const home=cmds.find(c=>c.n==="home"),cloud=cmds.find(c=>c.n==="cloud");
 for(let pass=0;pass<2;pass++){
  const e=trace();
  home.len=Math.max(0,home.len-e.x);
  cloud.len=Math.max(60,cloud.len+(e.f-(VR_AL_B-VR_AL_A)));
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
 keys.push([marks.fork.s0+130,-6]);
 for(const [n,y] of [["fork",-10],["vale",-20],["dive",-92],["crevasse",-112],["cavin",-126],["lake",-136],["lakez",-136],
  ["cavturn",-136],["icegal",-136],["geode",-130],["leg1a",-112],["leg1b",-52],["hp1",-38],["leg2b",40],["hp2",56],
  ["leg3b",128],["hp3",140],["leg4b",204],["crown",214],["ski",224],["spiral",164],["exit",160],["cloudin",150],
  ["cloud",124],["cloudout",112],["ava",84],["avaz",62],["bob",36],["bobz",22]])keys.push([marks[n].s1,y]);
 /* the homecoming highway flies over the fork before dropping onto the straight */
 keys.push([marks.merge.s0-60,12],[marks.merge.s0+56,11.5],[E,0]);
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
 const ys=smoothArr(smoothArr(raw,26),26);
 const hA=heading(VR_AL_A);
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
  const inside=m>marks.cavin.s0&&m<marks.geode.s1;
  const lake=m>marks.lake.s0&&m<marks.lakez.s1;
  tab.push({
   h:lerp(rawH[m],hs[m],vrSmoothstep(clamp(end/14,0,1))),
   k:ks[m],
   y:ys[m]*vrSmoothstep(clamp(end/40,0,1)),
   g:0,
   b:clamp(ks[m]*10,-.18,.18)*ramp,
   w:lerp(9,lake?12.2:inside?10.6:11.2,ramp)
  });
 }
 for(let m=0;m<=E;m++){
  const a=tab[Math.max(0,m-1)],b=tab[Math.min(E,m+1)];
  tab[m].g=(b.y-a.y)/((m>0&&m<E)?2:1);
 }
 VR_AL={E,tab,marks,total:VR_AL_BASE-(VR_AL_B-VR_AL_A)+E};
 track.length=VR_AL.total;
}

function vrAlRange(name,pad0=0,pad1=0){
 const m=VR_AL.marks[name];
 return{s0:VR_AL_A+m.s0+pad0,s1:VR_AL_A+m.s1-pad1};
}
function vrAlAt(name,f){const r=vrAlRange(name);return lerp(r.s0,r.s1,f);}
const VR_AL_DISTRICTS=[
 ["vale","FROSTFALL FORK","#bfe9ff"],["crevasse","CREVASSE DIVE","#5fe8ff"],["cavin","GLACIER HEART","#5fe8ff"],
 ["lakez","MIRROR LAKE · BLACK ICE","#8ff6ff"],["geode","CRYSTAL GEODE","#b79bff"],["hp3","EIGER STAIRWAY","#ffd45e"],
 ["crown","SUMMIT CROWN","#ffffff"],["ski","OLYMPIA SKI JUMP","#ff6b6b"],["exit","MATTERHORN SPIRAL","#ffd45e"],
 ["cloudout","TWIN PEAKS SKYBRIDGE","#bfe9ff"],["avaz","AVALANCHE ALLEY","#ff9d4d"],["bobz","BOBSLEIGH RUN","#5fe8ff"],
 ["merge","AURORA HOMECOMING","#7dffb8"]];
function vrAlDistrict(s){
 const d=vrAlD(s);
 if(d<0)return null;
 return VR_AL_DISTRICTS.find(x=>d<VR_AL.marks[x[0]].s1)||VR_AL_DISTRICTS[VR_AL_DISTRICTS.length-1];
}
function vrAlZoneName(s){return vrAlDistrict(s)[1];}

/* ------------------------------ SET PIECES ------------------------------ */
function vrAlPlanStunts(){
 const barrel=(name,lead,side)=>{
  const s0=vrAlRange(name).s0+lead;
  vrZones.push({kind:"barrel",s0,s1:s0+14,len:14,side,land:s0+110});
 };
 const ramp=(name,lead,height,top=150,roomEnd)=>{
  const r=vrAlRange(name),s0=r.s0+lead,s1=s0+44,room=(roomEnd??r.s1)-s1-12,t=room/top,vy=Math.min(24,13*t-height/t);
  if(vy<8)return;
  const tf=(vy+Math.sqrt(vy*vy+52*height))/26;
  vrZones.push({kind:"ramp",s0,s1,len:44,height,vyMax:vy,land:s1+top*tf+10});
 };
 barrel("lake",40,1);
 barrel("leg1b",14,-1);
 barrel("leg3b",14,1);
 ramp("ski",70,6.4,140);
 {
  const c=vrAlRange("cloud",30);
  if(c.s1-c.s0>170)vrZones.push({kind:"corkscrew",s0:c.s0,s1:c.s0+150,len:150,dir:-1,helixA:-1,lift:12,maxBank:24,narrow:.86,narrowSpan:24});
 }
 ramp("bob",90,4.6,150);
 {
  const h=vrAlRange("home",60);
  if(h.s1-h.s0>190)vrZones.push({kind:"loop",s0:h.s0,s1:h.s0+90,len:90});
  if(h.s1-h.s0>420)ramp("home",280,5.2,150);
 }
}
function vrAlPlanSplit(){
 const r=vrAlRange("ava",40,70);
 vrSplits.push({kind:"split",s0:r.s0,s1:r.s1,len:r.s1-r.s0,extra:4.2,side:1,shortcut:true});
}
function vrAlPlanGear(){
 const free=s=>!vrZoneAt(s)&&!vrSplitAt(s);
 const push=(type,list,extra)=>{for(const [n,f,x] of list){const s=vrAlAt(n,f);if(free(s))vrGear.push({type,s,x,cd:0,active:true,alive:true,timer:0,...extra});}};
 push("pad",[["vale",.5,0],["crevasse",.5,-3],["icegal",.5,0],["leg2a",.5,4],["leg4a",.5,-4],["crown",.8,0],["ski",.06,0],["cloud",.85,0],["bob",.1,3],["home",.93,-3]],{w:6.4});
 push("nitro",[["dive",.3,3],["dive",.75,-3],["lake",.8,-4],["lakez",.5,4],["geode",.5,0],["hp1",.5,-3],["leg2b",.5,3],["hp2",.5,3],["hp3",.5,-3],["spiral",.2,-3],["spiral",.5,3],["spiral",.8,-3],["ava",.5,6],["bobz",.5,0]],{});
 push("smash",[["icegal",.8,4],["leg3a",.6,-3.5],["exit",.55,3.5],["avaz",.4,-3]],{w:3.5});
}

/* ----------------------- TERRAIN INTEGRATION HOOKS ---------------------- */
/* Original hillsides give way to the new road. */
function vrAlCarve(x,z,y){
 if(!vrAlOn())return y;
 if(!VR_AL.grid){
  const g=VR_AL.grid=new Map();
  for(let d=45;d<VR_AL.E-45;d+=8){
   const p=point(VR_AL_A+d,0,0),key=Math.floor(p.x/100)+"_"+Math.floor(p.z/100);
   if(!g.has(key))g.set(key,[]);
   g.get(key).push(p);
  }
 }
 const gx=Math.floor(x/100),gz=Math.floor(z/100);
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const p of VR_AL.grid.get((gx+i)+"_"+(gz+j))||[]){
  const d=Math.hypot(p.x-x,p.z-z);
  if(d<95)y=min(y,p.y-4+vrSmoothstep(clamp((d-30)/65,0,1))*150);
 }
 return y;
}
/* The glacier pit: the footprint of everything that runs below the valley. */
function vrAlPit(){
 if(VR_AL.pit)return VR_AL.pit;
 const P={x0:1e9,x1:-150,z0:1e9,z1:-1e9};
 for(let d=0;d<VR_AL.E;d+=10){
  const p=point(VR_AL_A+d,0,0);
  if(p.y>-46)continue;
  P.x0=min(P.x0,p.x-75);P.z0=min(P.z0,p.z-75);P.z1=max(P.z1,p.z+75);
 }
 return VR_AL.pit=P;
}
function vrAlInPit(x,z){const P=VR_AL.pit;return x>P.x0&&x<P.x1&&z>P.z0&&z<P.z1;}
/* Cut the pit out of the finished valley: ground triangles, props and floor. */
function vrAlCutWorld(envStart){
 const P=vrAlPit(),v=new T.Vector3(),m=new T.Matrix4(),zero=new T.Matrix4().makeScale(0,0,0);
 world.updateMatrixWorld(true);
 for(const root of world.children.slice(envStart))root.traverse(o=>{
  if(!o.isMesh||o===VR_AL.bed||!o.geometry?.attributes.position)return;
  if(o.isInstancedMesh){
   let hit=false;
   for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,m);v.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld);
    if(vrAlInPit(v.x,v.z)&&v.y<30){o.setMatrixAt(i,zero);hit=true;}
   }
   if(hit){o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();}
   return;
  }
  const g=o.geometry,pos=g.attributes.position;
  g.computeBoundingBox();
  const bb=g.boundingBox.clone().applyMatrix4(o.matrixWorld);
  if(bb.max.x<P.x0||bb.min.x>P.x1||bb.max.z<P.z0||bb.min.z>P.z1||Array.isArray(o.material)||bb.min.y>30)return;
  const src=g.index,n=src?src.count:pos.count,keep=[];
  for(let i=0;i<n;i+=3){
   const a=src?src.getX(i):i,b=src?src.getX(i+1):i+1,c=src?src.getX(i+2):i+2;
   let x=0,z=0;
   for(const k of [a,b,c]){v.fromBufferAttribute(pos,k).applyMatrix4(o.matrixWorld);x+=v.x/3;z+=v.z/3;}
   if(!vrAlInPit(x,z))keep.push(a,b,c);
  }
  if(keep.length!==n){const ng=g.clone();ng.setIndex(keep);o.geometry=ng;}
 });
 /* the valley floor gets a matching opening */
 const bed=VR_AL.bed;
 if(bed){
  const R=2600,shape=new T.Shape([new T.Vector2(-R,-R),new T.Vector2(R,-R),new T.Vector2(R,R),new T.Vector2(-R,R)]);
  shape.holes.push(new T.Path([new T.Vector2(P.x0,-P.z0),new T.Vector2(P.x1,-P.z0),new T.Vector2(P.x1,-P.z1),new T.Vector2(P.x0,-P.z1)]));
  bed.geometry=new T.ShapeGeometry(shape);
 }
}

/* ------------------------------ SCENERY ------------------------------ */
function vrAlTextSign(title,sub,accent){
 return canvasTexture(1024,256,(c,w,h)=>{
  c.fillStyle="#0a2038";c.fillRect(0,0,w,h);
  c.fillStyle=accent;c.fillRect(0,0,w,12);c.fillRect(0,h-12,w,12);
  c.textAlign="center";c.textBaseline="middle";
  c.fillStyle="#fff";c.font="italic 900 104px Arial";c.fillText(title,w/2,100,w-60);
  c.fillStyle=accent;c.font="700 48px Arial";c.fillText(sub,w/2,194,w-60);
 });
}

function vrAlBuildWorld(envStart){
 const rng=seeded(40417),E=VR_AL.E,M=VR_AL.marks,low=quality===1||softwareGL;
 const floorY=VR_AL.bed?VR_AL.bed.position.y:-53;
 vrAlCutWorld(envStart);
 const P=vrAlPit();
 const group=new T.Group();group.name="alpine-ascension";world.add(group);
 const fx=vrAl={group,movers:[],balls:[],spinners:[],time:0,district:"",floorY};

 const road=[];
 for(let s=0;s<track.length;s+=5){const p=point(s,0,0);road.push({x:p.x,y:p.y,z:p.z,s});}
 const grid=new Map();
 for(const p of road){const k=Math.floor(p.x/64)+"_"+Math.floor(p.z/64);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(p);}
 /* true when no racing line comes within r (plan view) between lowY and highY */
 const clear=(x,z,r,lowY=-1e9,highY=1e9)=>{
  const gx=Math.floor(x/64),gz=Math.floor(z/64),n=Math.ceil(r/64);
  for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++)for(const p of grid.get((gx+i)+"_"+(gz+j))||[])
   if(p.y>lowY&&p.y<highY&&(p.x-x)**2+(p.z-z)**2<r*r)return false;
  return true;
 };
 const groundAt=(x,z)=>vrAlInPit(x,z)?VR_AL_PIT_FLOOR:floorY;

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
  const mesh=addMesh(group,geo,mat);mesh.receiveShadow=true;g.p=[];g.c=[];g.idx=[];return mesh;
 };
 const vmat=(extra={})=>new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.9,flatShading:true,...extra});
 const rockMat=vmat(),iceMat=vmat({roughness:.28,metalness:.12,emissive:0x0a3050,emissiveIntensity:.75});
 const glowMat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
 const cube=new T.BoxGeometry(),cone=new T.ConeGeometry(.5,1,7),crystal=new T.OctahedronGeometry(.5,0),ico=new T.IcosahedronGeometry(1,1);
 const put=(geo,mat,list)=>{if(!list.length)return;const m=instances(geo,mat,list);group.add(m);return m;};
 const beam=(list,a,b,w,color)=>{
  const d=b.clone().sub(a),h=d.length();if(h<.1)return;
  const e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),"YXZ");
  list.push({x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:(a.z+b.z)/2,rx:e.x,ry:e.y,rz:e.z,w,h,d:w,color});
 };
 const steel=[],concrete=[],lamps=[],pines=[],snowcaps=[],crystals=[],icicles=[],snow=[];
 const right=s=>{const a=heading(s);return V(cos(a),0,sin(a));};
 const fwd=s=>{const a=heading(s);return V(sin(a),0,-cos(a));};

 /* ---- the racing deck on stilts: fascia, under-glow, piers ---- */
 {
  const deck=batch(),glow=batch();
  for(let d=0;d<E;d+=4){
   const s=VR_AL_A+d,s2=VR_AL_A+min(E,d+4),w=roadHalfWidth(s)+1.6,w2=roadHalfWidth(s2)+1.6;
   const name=vrAlDistrict(s)[0],ice=name==="crevasse"||name==="cavin"||name==="lakez"||name==="geode";
   for(const k of [-1,1]){
    quad(deck,point(s,k*w,-.2),point(s2,k*w2,-.2),point(s2,k*(w2-.9),-2.4),point(s,k*(w-.9),-2.4),d%24<12?0x8797aa:0x76869b);
    quad(glow,point(s,k*(w+.05),-.45),point(s2,k*(w2+.05),-.45),point(s2,k*(w2+.02),-.85),point(s,k*(w+.02),-.85),ice?0x35e8ff:d%32<16?0xff4d4d:0xffffff);
   }
   quad(deck,point(s,-w+.9,-2.4),point(s2,-w2+.9,-2.4),point(s2,w2-.9,-2.4),point(s,w-.9,-2.4),0x46546a);
   quad(deck,point(s,-w,-.6),point(s2,-w2,-.6),point(s2,w2,-.6),point(s,w,-.6),0x66758a);
  }
  flush(deck,rockMat);flush(glow,glowMat);
  for(let d=30;d<E-30;d+=72){
   const s=VR_AL_A+d,z=vrZoneAt(s);
   if(z&&(z.kind==="corkscrew"||z.kind==="loop"))continue;
   const top=point(s,0,-2.3),base=groundAt(top.x,top.z),h=top.y-base;
   if(h<5)continue;
   const w=roadHalfWidth(s)-1,r=right(s);
   for(const k of [-1,1]){
    const a=top.clone().addScaledVector(r,k*w),b=a.clone().setY(base);
    if(clear(a.x,a.z,13,base-1,top.y-4))beam(concrete,a,b,h>100?3.4:2.2,0x4b586e);
   }
   if(h>24&&clear(top.x,top.z,w+6,base-1,top.y-4))for(let y=top.y-14;y>base+6;y-=44){
    beam(steel,V(top.x-r.x*w,y,top.z-r.z*w),V(top.x+r.x*w,y-12,top.z+r.z*w),.55,0xd2483f);
    beam(steel,V(top.x+r.x*w,y,top.z+r.z*w),V(top.x-r.x*w,y-12,top.z-r.z*w),.55,0xd2483f);
   }
  }
 }

 /* ---- district arches: snowflake gate megastructures and banners ---- */
 const gate=(s,title,sub,accent,flake=true)=>{
  const w=roadHalfWidth(s),c=point(s,0,0),r=right(s),a=-heading(s);
  for(const k of [-1,1]){const p=c.clone().addScaledVector(r,k*(w+2.6));beam(steel,p.clone().setY(c.y-3),p.clone().setY(c.y+12),1.1,0x24425f);}
  const sign=addMesh(group,new T.PlaneGeometry(min(20,w*1.7),4.6),new T.MeshBasicMaterial({map:vrAlTextSign(title,sub,accent),side:T.DoubleSide,toneMapped:false}),c.x,c.y+10.4,c.z);
  sign.rotation.y=a;
  if(!flake)return;
  const gl=batch(),R=w+7,f=fwd(s);
  const at=(t,rad,off=0)=>c.clone().addScaledVector(r,cos(t)*rad).addScaledVector(f,off).setY(c.y+3+sin(t)*rad);
  for(let i=0;i<6;i++){
   const t=PI/6+i*PI/3,t2=t+PI/3;
   if(at(t,R).y>c.y-1||at(t2,R).y>c.y-1){
    quad(gl,at(t,R),at(t2,R),at(t2,R+1.2),at(t,R+1.2),accent);
    quad(gl,at(t,R+4,3),at(t2,R+4,3),at(t2,R+4.5,3),at(t,R+4.5,3),0xffffff);
   }
   if(sin(t)>-.2){
    quad(gl,at(t,R),at(t+.012,R),at(t+.008,R+9),at(t-.004,R+9),0xeaffff);
    for(const k of [-1,1])quad(gl,at(t,R+4.6),at(t+k*.13,R+8),at(t+k*.12,R+8.7),at(t,R+5.6),accent);
   }
  }
  flush(gl,glowMat);
 };
 gate(VR_AL_A+18,"ALPINE ASCENSION","GLACIER HEART · SUMMIT CROWN","#5fe8ff");
 gate(vrAlAt("cavin",.05),"GLACIER HEART","UNDER THE ICE  -136 M","#5fe8ff",false);
 gate(vrAlAt("leg1a",.1),"EIGER STAIRWAY","FOUR STACKED SWITCHBACKS","#ffd45e");
 gate(vrAlAt("crown",.9),"SUMMIT CROWN","+224 M ABOVE THE VALLEY","#ffffff");
 gate(vrAlAt("ava",.04),"AVALANCHE ALLEY","DODGE THE SNOWFALL","#ff9d4d");
 gate(vrAlAt("bobz",.92),"HOMECOMING","BACK TO THE PASS","#7dffb8");
 for(const z of vrZones)if(z.kind==="barrel"&&vrAlIn(z.s0))vrAddStuntSign({s0:z.s0-32},"BARREL ROLL",z.side>0?"HIT THE RIGHT RAMP  >>":"<<  HIT THE LEFT RAMP","#5fe8ff");

 /* ---- the glacier: stratified blue ice walls around the pit ---- */
 {
  const g=batch(),per=[];
  const side=(ax,az,bx,bz,nx,nz)=>{const n=Math.ceil(Math.hypot(bx-ax,bz-az)/(low?28:16));for(let i=0;i<n;i++){const u=i/n;per.push({x:lerp(ax,bx,u),z:lerp(az,bz,u),nx,nz});}};
  side(P.x0,P.z0,P.x1,P.z0,0,1);side(P.x1,P.z0,P.x1,P.z1,-1,0);side(P.x1,P.z1,P.x0,P.z1,0,-1);side(P.x0,P.z1,P.x0,P.z0,1,0);
  const rows=[[floorY+.3,0,0xf6fbff],[floorY-9,3,0xcfeeff],[-76,2,0x8fd0ee],[-92,7,0xbfe8fa],[-112,4,0x4d9ecb],[-132,9,0x9fdcf5],[-154,6,0x2f6f9f],[VR_AL_PIT_FLOOR-1,16,0x6fbbe0]];
  const at=(i,r)=>{
   const p=per[i%per.length],[y,inset,c]=rows[r],n=r?inset+3.4*sin(i*1.7+r)+2.6*sin(i*.47+r*2.3):0;
   return{v:V(p.x+p.nx*n,y+(r&&r<rows.length-1?2*sin(i*.39+r):0),p.z+p.nz*n),c};
  };
  for(let i=0;i<per.length;i++)for(let r=0;r<rows.length-1;r++){
   const a=at(i,r),b=at(i+1,r),c=at(i+1,r+1),d=at(i,r+1);
   /* leave the mouth open where the road passes through a wall */
   const mx=(a.v.x+c.v.x)/2,mz=(a.v.z+c.v.z)/2;
   if(!clear(mx,mz,20,c.v.y-9,a.v.y+7))continue;
   quad(g,a.v,b.v,c.v,d.v,i%2?a.c:c.c);
  }
  flush(g,iceMat);
  const bed=addMesh(group,new T.PlaneGeometry(P.x1-P.x0,P.z1-P.z0),new T.MeshStandardMaterial({color:0x5aa9cf,roughness:.12,metalness:.35,emissive:0x07324a}),(P.x0+P.x1)/2,VR_AL_PIT_FLOOR,(P.z0+P.z1)/2);
  bed.rotation.x=-PI/2;
  for(let i=0;i<(low?90:260);i++){
   const x=lerp(P.x0+18,P.x1-18,rng()),z=lerp(P.z0+18,P.z1-18,rng()),h=6+rng()*28;
   if(!clear(x,z,20))continue;
   (rng()<.4?crystals:snowcaps).push({x,y:VR_AL_PIT_FLOOR+h*.4,z,w:h*.35,h,d:h*.35,ry:rng()*TAU,rz:(rng()-.5)*.35,color:rng()<.25?0x9b86ff:rng()<.5?0x6ff4ff:0xdaf6ff});
  }
 }

 /* ---- Glacier Heart: ribbed ice vaults with skylights over the road ---- */
 {
  const shell=batch(),ribs=batch();
  const vault=(from,to,extra,tall,skylight,tint)=>{
   const K=10,step=6;
   const ring=(s,i,grow=0)=>{
    const t=PI*i/K,w=roadHalfWidth(s)+extra,c=point(s,0,0),r=right(s),n=grow+(grow?0:1.3*sin(s*.21+i*2.1)+.8*sin(s*.07+i*5));
    return c.addScaledVector(r,-cos(t)*(w+n)).setY(c.y-2.2+sin(t)*(tall+n));
   };
   for(let s=from;s<to;s+=step){
    const s2=min(to,s+step),n=Math.round((s-from)/step);
    for(let i=0;i<K;i++){
     if(skylight&&i>=4&&i<6&&n%5<3)continue;
     quad(shell,ring(s,i),ring(s,i+1),ring(s2,i+1),ring(s2,i),(n+i)%3===0?tint[0]:(n+i)%3===1?tint[1]:tint[2]);
    }
    if(n%4===0){
     for(let i=0;i<K;i++)quad(ribs,ring(s,i,-.9),ring(s,i+1,-.9),ring(s+1.1,i+1,-.9),ring(s+1.1,i,-.9),tint[3]);
     for(const i of [3,4,6,7]){const p=ring(s+3,i,-1.6);const h=2+rng()*3.5;icicles.push({x:p.x,y:p.y-h/2,z:p.z,w:1.1,h,d:1.1,rx:PI,color:0xd8fbff});}
     for(const k of [-1,1]){const p=point(s+2,k*(roadHalfWidth(s)+extra-2.2),.8);const h=2.5+rng()*4;crystals.push({x:p.x,y:p.y+h*.2,z:p.z,w:h*.45,h,d:h*.45,ry:rng()*TAU,rz:-k*.3,color:tint[3]});}
    }
   }
  };
  vault(vrAlAt("cavin",.1),vrAlAt("cavin",1),5.5,14,true,[0x4aa9d6,0x7fd2ee,0x2d7fb5,0x6ff4ff]);
  vault(vrAlAt("lake",0),vrAlAt("lakez",1),17,30,true,[0x5fb6e0,0xa5e4f7,0x3b8cc2,0x8ff6ff]);
  vault(vrAlAt("cavturn",0),vrAlAt("icegal",1),5,13,false,[0x3f9ccd,0x6cc4e8,0x256ea6,0x6ff4ff]);
  vault(vrAlAt("geode",0),vrAlAt("geode",1),9,19,true,[0x6c63c9,0x9b86ff,0x45469c,0xd68bff]);
  flush(shell,iceMat);flush(ribs,glowMat);
  /* Mirror Lake: a frozen sheet under the road, a wreck locked in the ice */
  const lakeMat=new T.MeshStandardMaterial({color:0x8fdcf2,roughness:.05,metalness:.6,emissive:0x0d4a66,transparent:true,opacity:.82,side:T.DoubleSide});
  const sheet=batch();
  for(let s=vrAlAt("lake",0);s<vrAlAt("lakez",1);s+=6){
   const s2=s+6,q=(u,k)=>point(u,k*(roadHalfWidth(u)+16),-3.4);
   quad(sheet,q(s,-1),q(s2,-1),q(s2,1),q(s,1),0x9fe6fa);
  }
  flush(sheet,lakeMat);
  {
   const s=vrAlAt("lake",.55),p=point(s,-(roadHalfWidth(s)+9),-2),ship=new T.Group();
   ship.position.copy(p);ship.rotation.set(.12,-heading(s)+.5,.28);group.add(ship);
   const wood=standard(0x5a3a26,.9,.05),sail=standard(0xd9e6ee,.8,.02);
   box(ship,wood,0,0,0,5,3,13);box(ship,wood,0,1.8,4.5,5.4,1.6,4);
   for(const z of [-3,2]){box(ship,wood,0,7,z,.35,12,.35);box(ship,sail,0,8,z,5.5,4.2,.12);}
  }
 }

 /* ---- Summit observatory and radio dishes ---- */
 {
  const s=vrAlAt("crown",.5),c=point(s,0,0),r=right(s),p=c.clone().addScaledVector(r,42);
  if(clear(p.x,p.z,26,c.y-30,c.y+40)){
   beam(concrete,V(p.x,floorY,p.z),V(p.x,c.y-2,p.z),16,0x6c7786);
   const ob=new T.Group();ob.position.set(p.x,c.y-2,p.z);group.add(ob);
   const white=standard(0xeef4fa,.4,.3),dark=standard(0x1d3450,.35,.6);
   addMesh(ob,new T.CylinderGeometry(15,17,3,28),dark,0,0,0);
   addMesh(ob,new T.CylinderGeometry(9,9,8,28),white,0,5.5,0);
   addMesh(ob,new T.SphereGeometry(9.4,28,14,0,TAU,0,PI/2),white,0,9.5,0);
   const slit=box(ob,dark,0,14,6.6,2.4,9,1.2);slit.rotation.x=-.75;
   const dish=new T.Group();dish.position.set(12,7,-6);ob.add(dish);
   const bowl=addMesh(dish,new T.SphereGeometry(5,20,8,0,TAU,0,.8),new T.MeshStandardMaterial({color:0xdfe8ef,side:T.DoubleSide,roughness:.4,metalness:.5}),0,5,0);bowl.rotation.x=PI;
   fx.spinners.push({o:dish,v:.35});
  }
 }

 /* ---- Olympia ski-jump tower beside the launch ramp ---- */
 {
  const ramp=vrZones.find(z=>z.kind==="ramp"&&vrAlD(z.s0)>=M.ski.s0&&vrAlD(z.s0)<M.ski.s1);
  const s=ramp?ramp.s0:vrAlAt("ski",.2),w=roadHalfWidth(s),r=right(s),f=fwd(s),c=point(s,0,0);
  for(const k of [1,-1]){
   const base=c.clone().addScaledVector(r,k*(w+20));
   if(!clear(base.x,base.z,12,c.y-20,c.y+50))continue;
   const track2=batch(),at=(u,side)=>{
    const h=44*Math.pow(1-u,1.7)+3*Math.pow(u,3);
    return base.clone().addScaledVector(f,-55+u*110).addScaledVector(r,side*4).setY(c.y+h);
   };
   for(let i=0;i<22;i++){
    const u=i/22,u2=(i+1)/22;
    quad(track2,at(u,-1),at(u2,-1),at(u2,1),at(u,1),0xf4f9ff);
    for(const e of [-1,1]){
     quad(track2,at(u,e),at(u2,e),at(u2,e).add(V(0,1.3,0)),at(u,e).add(V(0,1.3,0)),k>0?0xe23b3b:0x2d6cdf);
     if(i%4===0)beam(steel,at(u,e),at(u,e).setY(floorY),.8,0x34506e);
    }
   }
   flush(track2,rockMat);
   const top=at(0,0);
   concrete.push({x:top.x,y:top.y+4,z:top.z,w:10,h:7,d:8,ry:-heading(s),color:0x1d3450});
   lamps.push({x:top.x,y:top.y+8.2,z:top.z,w:10.4,h:.7,d:8.4,ry:-heading(s),color:0xff4d4d});
  }
 }

 /* ---- The Matterhorn: the horn the summit spiral wraps around ---- */
 {
  const r=vrAlRange("spiral"),c=V(0,0,0);
  let n=0;
  for(let s=r.s0;s<r.s1;s+=20){c.add(point(s,0,0));n++;}
  c.multiplyScalar(1/n);
  const top=430,base=floorY,rows=26,seg=48,g=batch(),hornMat=vmat({emissive:0x25364f,emissiveIntensity:.8});
  /* four hard ridges, broken faces and the hooked summit */
  const ring=(j,i)=>{
   const u=j/rows,n=i%seg,a=TAU*n/seg,y=lerp(base,top,u)+(j&&j<rows?9*sin(n*2.7+j*1.9):0);
   const q=mod(a+.4+u*.35,PI/2)-PI/4,square=Math.cos(PI/4)/Math.cos(q);
   const crag=1+.14*sin(n*5.3+j*3.1)+.1*sin(n*11.7-j*7.3)+.09*sin(j*1.7+n*.8);
   const limit=96+(y<150?40*(1-(y-base)/(150-base)):0);
   const rad=min((150*Math.pow(1-u,.95)+1.5)*square*crag,limit);
   const hook=Math.pow(u,3)*46;
   return V(c.x+cos(a)*rad+hook,y,c.z+sin(a)*rad-hook*.4);
  };
  for(let j=0;j<rows;j++)for(let i=0;i<seg;i++){
   const u=j/rows,snowy=u>.6+.2*sin(i*.8+j*.4)||sin(i*1.9+j*2.6)>.72&&u>.16;
   quad(g,ring(j,i),ring(j,i+1),ring(j+1,i+1),ring(j+1,i),snowy?((i+j)%3?0xf6fbff:0xc9ddf2):[0x4d5869,0x6a768a,0x8a96aa][(i*7+j*5)%3]);
  }
  flush(g,hornMat);
  fx.horn=c;
 }

 /* ---- Twin Peaks skybridge towers and cables ---- */
 {
  const r=vrAlRange("cloud");
  for(const f of [.08,.92]){
   const s=lerp(r.s0,r.s1,f),w=roadHalfWidth(s)+6,c=point(s,0,0),rt=right(s);
   for(const k of [-1,1]){
    const p=c.clone().addScaledVector(rt,k*w);
    if(!clear(p.x,p.z,5,floorY,c.y-6))continue;
    beam(concrete,p.clone().setY(floorY),p.clone().setY(c.y+46),3.2,0xc7483f);
    for(let i=1;i<=7;i++)for(const d of [-1,1]){
     const q=s+d*i*14;
     beam(steel,p.clone().setY(c.y+45),point(q,k*(roadHalfWidth(q)+1.6),0),.3,0xf2f6fa);
    }
    lamps.push({x:p.x,y:c.y+47,z:p.z,w:4,h:2,d:4,color:0xffd45e});
   }
   beam(concrete,c.clone().addScaledVector(rt,-w).setY(c.y+32),c.clone().addScaledVector(rt,w).setY(c.y+32),2,0xc7483f);
  }
 }

 /* ---- Bobsleigh Run: curved ice half-pipe walls ---- */
 {
  const g=batch(),a=vrAlAt("bob",0),b=vrAlAt("bobz",1);
  for(let s=a;s<b;s+=5){
   const z=vrZoneAt(s);if(z&&z.kind!=="ramp")continue;
   for(const k of [-1,1])for(let i=0;i<4;i++){
    const q=(u,j)=>point(u,k*(roadHalfWidth(u)+1.4+4.2*sin(j*PI/8)),5*(1-cos(j*PI/8)));
    quad(g,q(s,i),q(s+5,i),q(s+5,i+1),q(s,i+1),i===3?0xe23b3b:(Math.floor(s/10)+i)%2?0xbfeaff:0x8ed3f4);
   }
  }
  flush(g,iceMat);
 }

 /* ---- companion highways that shadow the race road ---- */
 const vehicles=[];
 const highway=(pts,{width=13,color=0x46566c,edge=0x5fe8ff,cars=5,speed=34,train=false}={})=>{
  if(pts.length<4)return;
  const curve=new T.CatmullRomCurve3(pts),len=curve.getLength(),n=Math.ceil(len/10),deck=batch(),glow=batch();
  let prev=null;
  for(let i=0;i<=n;i++){
   const u=i/n,p=curve.getPointAt(u),t=curve.getTangentAt(u),r=V(-t.z,0,t.x).normalize();
   const cur={L:p.clone().addScaledVector(r,-width/2),R:p.clone().addScaledVector(r,width/2),p};
   if(prev){
    quad(deck,prev.L,prev.R,cur.R,cur.L,color);
    for(const k of ["L","R"]){
     quad(deck,prev[k],cur[k],cur[k].clone().add(V(0,-1.8,0)),prev[k].clone().add(V(0,-1.8,0)),0x2e3b4f);
     quad(glow,prev[k].clone().add(V(0,.15,0)),cur[k].clone().add(V(0,.15,0)),cur[k].clone().add(V(0,1,0)),prev[k].clone().add(V(0,1,0)),edge);
    }
    if(i%2)quad(glow,prev.p.clone().add(V(-.2,.12,0)),prev.p.clone().add(V(.2,.12,0)),cur.p.clone().add(V(.2,.12,0)),cur.p.clone().add(V(-.2,.12,0)),train?0x222222:0xffd45e);
    if(i%11===0){
     const base=groundAt(p.x,p.z);
     if(p.y-base>4&&clear(p.x,p.z,15,-1e9,p.y+4))beam(concrete,V(p.x,p.y-1.5,p.z),V(p.x,base,p.z),3,0x55637a);
    }
   }
   prev=cur;
  }
  flush(deck,rockMat);flush(glow,glowMat);
  for(let i=0;i<cars;i++)vehicles.push({curve,len,u:(i+rng()*.4)/cars,v:(i%2&&!train?-1:1)*speed*(train?1:.8+rng()*.4),lane:train?0:(i%2?-1:1)*width*.24,
   body:train?(i?0xc8312c:0xffd45e):[0xe23b3b,0xf4f7fa,0x2d6cdf,0xffb52e,0x2fbf8f][i%5],size:train?[4,4.2,13]:[3,2.8,i%3?6:11],train,offset:i*14.2});
 };
 /* split a candidate path wherever it would foul the racing line */
 const safeRuns=(cands,opt)=>{
  let run=[];
  for(const p of cands){
   if(clear(p.x,p.z,(opt.width||13)/2+17,p.y-9,p.y+9))run.push(p);
   else{if(run.length>=6)highway(run,opt);run=[];}
  }
  if(run.length>=6)highway(run,opt);
 };
 const shadow=(a,b,lat,dy,opt)=>{
  const pts=[];
  for(let d=a;d<=b;d+=32){const s=VR_AL_A+min(E,d),p=point(s,0,0).addScaledVector(right(s),lat);p.y+=dy+3*sin(d*.011);pts.push(p);}
  safeRuns(pts,opt);
 };
 shadow(M.vale.s0,M.crevasse.s1,58,14,{cars:4});
 shadow(M.leg1a.s0,M.leg1b.s1,-52,30,{edge:0xffd45e,cars:3});
 shadow(M.leg4a.s0,M.leg4b.s1,64,-28,{edge:0xff5a6e,cars:3});
 shadow(M.ski.s0,M.ski.s1,-60,-22,{cars:4,edge:0xffffff});
 shadow(M.cloud.s0,M.cloudout.s1,70,-18,{cars:4,edge:0xb79bff});
 shadow(M.ava.s0,M.home.s1,-46,16,{cars:8,speed:42});
 shadow(M.ava.s0,M.home.s1,66,-12,{cars:8,edge:0xffd45e,speed:38});

 /* ---- valley super-highways, visible from the whole lap ---- */
 {
  const wave=(x0,z0,x1,z1,y,amp,zigs)=>{
   const pts=[],L=Math.hypot(x1-x0,z1-z0),n=Math.ceil(L/55),nx=-(z1-z0)/L,nz=(x1-x0)/L;
   for(let i=0;i<=n;i++){const u=i/n,o=amp*sin(TAU*zigs*u);pts.push(V(lerp(x0,x1,u)+nx*o,y+10*sin(u*9),lerp(z0,z1,u)+nz*o));}
   return pts;
  };
  const xW=P.x0-60,midZ=(P.z0+P.z1)/2;
  safeRuns(wave(xW,P.z1+260,1250,P.z1+170,74,60,3),{width:16,cars:10,speed:46});
  safeRuns(wave(xW,P.z0-260,900,-1280,118,75,3.5),{width:14,cars:8,edge:0xff5a6e});
  safeRuns(wave(1190,380,1260,-1200,62,48,4),{width:14,cars:8,edge:0xffd45e});
  safeRuns(wave(xW-90,midZ+600,xW+20,midZ-620,178,85,2.5),{width:15,cars:7,edge:0xb79bff});
  safeRuns(wave(-90,P.z1+90,-110,P.z0-90,46,36,5),{width:11,cars:6,edge:0x7dffb8});
  /* cogwheel mountain railway with a red train, high across the valley */
  highway(wave(-1500,-560,1300,-430,252,40,1.5),{width:6,color:0x5a4636,edge:0xd7dde4,cars:6,speed:24,train:true});
  /* corkscrewing interchange ring around the Matterhorn */
  const ring=[],h=fx.horn;
  for(let i=0;i<=80;i++){const a=TAU*2*i/80;ring.push(V(h.x+cos(a)*(210+22*sin(a*3)),70+i*2.1,h.z+sin(a)*(210+22*sin(a*3))));}
  safeRuns(ring,{width:12,cars:9,speed:40});
 }
 {
  const mat=new T.MeshStandardMaterial({roughness:.4,metalness:.35});
  fx.body=new T.InstancedMesh(cube,mat,vehicles.length);
  fx.cab=new T.InstancedMesh(cube,new T.MeshBasicMaterial({color:0xfff2c4,toneMapped:false}),vehicles.length);
  vehicles.forEach((v,i)=>fx.body.setColorAt(i,col.set(v.body)));
  fx.body.frustumCulled=fx.cab.frustumCulled=false;
  group.add(fx.body,fx.cab);
  fx.movers=vehicles;
 }

 /* ---- cable cars strung across the new districts ---- */
 fx.cabins=[];
 {
  const lines=[["vale",.5,"leg1b",.5,60],["leg2b",.5,"cloud",.5,80],["crown",.5,"ava",.6,95],["ski",.8,"bob",.5,70]];
  const shellMat=standard(0xd9363f,.35,.4),win=basic(0xbfefff);
  lines.forEach(([a,fa,b,fb,lift],li)=>{
   const A=point(vrAlAt(a,fa),90,0),B=point(vrAlAt(b,fb),-90,0);
   A.y=max(A.y,0)+lift;B.y=max(B.y,0)+lift;
   const sag=u=>A.clone().lerp(B,u).add(V(0,-16*sin(PI*u),0));
   for(let i=0;i<24;i++)beam(steel,sag(i/24),sag((i+1)/24),.35,0x2b3b52);
   for(const q of [A,B])if(clear(q.x,q.z,14,-1e9,q.y))beam(concrete,V(q.x,groundAt(q.x,q.z),q.z),q.clone().add(V(0,2,0)),3,0x8b98aa);
   for(let i=0;i<3;i++){
    const g=new T.Group();group.add(g);
    box(g,shellMat,0,-4,0,4.4,3.6,3.4);box(g,win,0,-3.5,0,4.5,1.3,3.5);box(g,shellMat,0,-1.2,0,.25,2.4,.25);
    fx.cabins.push({g,sag,u:i/3+li*.11});
   }
  });
 }

 /* ---- jagged snow-capped massifs filling the new valleys ---- */
 const peaks=batch();
 const massif=(x,z,R,H,seed)=>{
  const seg=low?11:16,rows=low?4:6;
  const at=(j,i)=>{
   const u=j/rows,a=TAU*(i%seg)/seg;
   const rad=R*Math.pow(1-u,.9)*(1+.22*sin(a*3+seed)+.13*sin(a*7+seed*2.3+u*5))*(j===rows?0:1);
   return V(x+cos(a)*rad+u*u*R*.12*sin(seed),floorY-1+H*u*(1+.07*sin(i*5.1+j*2+seed)*(j<rows)),z+sin(a)*rad);
  };
  for(let j=0;j<rows;j++)for(let i=0;i<seg;i++){
   const u=j/rows,snowy=u>.55+.14*sin(i*2.1+seed)||(j===0&&H<40);
   const c=snowy?((i+j)%2?0xf4f9ff:0xdbe8f6):H<40?((i+j)%2?0xe4eef8:0xcddcec):((i*3+j)%3?0x6d7a8e:0x8592a6);
   quad(peaks,at(j,i),at(j,i+1),at(j+1,i+1),at(j+1,i),c);
  }
 };
 {
  let placed=0;
  for(let i=0;i<2400&&placed<(low?55:110);i++){
   const x=lerp(-2250,-180,rng()),z=lerp(-1050,850,rng()),R=30+rng()*80,H=R*(.35+rng()*1.05);
   if(vrAlInPit(x-R,z)||vrAlInPit(x+R,z)||vrAlInPit(x,z-R)||vrAlInPit(x,z+R)||vrAlInPit(x,z))continue;
   if(!clear(x,z,R*1.45+16,floorY-20,floorY+H*1.1+10))continue;
   if(fx.horn&&Math.hypot(x-fx.horn.x,z-fx.horn.z)<150+R)continue;
   massif(x,z,R,H,i);placed++;
  }
 }

 /* ---- forests, snow drifts and boulders around the new road ---- */
 for(let d=60;d<E-60;d+=low?20:9){
  const s=VR_AL_A+d,name=vrAlDistrict(s)[0];
  if(name==="crevasse"||name==="cavin"||name==="lakez"||name==="geode")continue;
  for(const k of [-1,1]){
   const p=point(s,k*(roadHalfWidth(s)+22+rng()*90),0);
   if(!clear(p.x,p.z,19)||vrAlInPit(p.x,p.z))continue;
   const y=floorY,h=9+rng()*16,hill=max(0,point(s,0,0).y-y);
   /* high roads get granite pinnacles that reach up from the valley */
   if(hill>45&&rng()<.16&&clear(p.x,p.z,30)){
    const th=hill*(.55+rng()*.35),rad=12+rng()*14;
    if(clear(p.x,p.z,rad*1.5+12,y-20,y+th+10))massif(p.x,p.z,rad,th,d+k);
   }else if(hill<45&&rng()<.7){
    pines.push({x:p.x,y:y+h*.5,z:p.z,w:h*.45,h,d:h*.45,color:0x2b5944});
    snowcaps.push({x:p.x,y:y+h*.86,z:p.z,w:h*.2,h:h*.3,d:h*.2,color:0xeef7ff});
   }else if(rng()<.5)snow.push({x:p.x,y:y,z:p.z,w:4+rng()*9,h:1.5+rng()*3,d:4+rng()*9,color:0xf1f7ff});
  }
 }

 flush(peaks,rockMat);

 for(let i=0,n=0;i<6000&&n<(low?350:1100);i++){
  const x=lerp(-2100,-180,rng()),z=lerp(-950,750,rng()),h=8+rng()*15;
  if(vrAlInPit(x,z)||!clear(x,z,20,floorY-20,floorY+h+8))continue;
  pines.push({x,y:floorY+h*.5,z,w:h*.45,h,d:h*.45,color:0x2b5944});
  snowcaps.push({x,y:floorY+h*.86,z,w:h*.2,h:h*.3,d:h*.2,color:0xeef7ff});n++;
 }

 /* ---- barrel ramps: twisted snow-and-ice wedges over half the road ---- */
 {
  const g=batch(),glow=batch();
  for(const z of vrZones){
   if(z.kind!=="barrel"||!vrAlIn(z.s0))continue;
   const at=(u,v,lift=0)=>{
    const q=z.s0+u*14,w=roadHalfWidth(q),x=z.side*lerp(.8,w-.25,v);
    return point(q,x,.04+u*u*lerp(.35,2.7,v)+lift);
   };
   for(let i=0;i<8;i++){
    const a=i/8,b=(i+1)/8;
    for(let j=0;j<4;j++)quad(g,at(a,j/4),at(a,(j+1)/4),at(b,(j+1)/4),at(b,j/4),(i+j)%2?0x8fdcf4:0xe8f8ff);
    for(const v of [0,1]){
     quad(g,at(a,v),at(b,v),point(z.s0+b*14,z.side*lerp(.8,roadHalfWidth(z.s0+b*14)-.25,v),.02),point(z.s0+a*14,z.side*lerp(.8,roadHalfWidth(z.s0+a*14)-.25,v),.02),0x3d6f98);
     quad(glow,at(a,v,.05),at(b,v,.05),at(b,v,.3),at(a,v,.3),0x35e8ff);
    }
   }
   for(let j=0;j<4;j++)quad(glow,at(1,j/4,.05),at(1,(j+1)/4,.05),at(1,(j+1)/4,.28),at(1,j/4,.28),j%2?0xffffff:0xff4d4d);
  }
  flush(g,iceMat);flush(glow,glowMat);
 }

 /* ---- avalanche: giant snowballs rolling across the road ---- */
 {
  const mat=new T.MeshStandardMaterial({color:0xdcecfb,roughness:.95,flatShading:true});
  for(const [n,f,ph] of [["ava",.2,0],["ava",.88,2.1],["avaz",.55,4.2],["avaz",.9,1.2]]){
   const geo=new T.IcosahedronGeometry(2.1,3),q=geo.attributes.position;
   for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i),r=1+.09*sin(x*4+y*3)+.07*sin(z*5-x*2)+.04*sin(y*9+z*7);q.setXYZ(i,x*r,y*r,z*r);}
   geo.computeVertexNormals();
   const s=vrAlAt(n,f),o=addMesh(group,geo,mat);
   fx.balls.push({o,s,ph,x:0,hit:0});
  }
  const cliff=batch();
  for(let s=vrAlAt("ava",0);s<vrAlAt("avaz",1);s+=14){
   const q=(u,l,h)=>point(u,-(roadHalfWidth(u)+l),h),j=3*sin(s*.13);
   quad(cliff,q(s,7,-2),q(s+14,7,-2),q(s+14,17,15+3*sin((s+14)*.13)),q(s,17,15+j),Math.floor(s/14)%2?0xe9f3fc:0xcfe0f0);
   quad(cliff,q(s,17,15+j),q(s+14,17,15+3*sin((s+14)*.13)),q(s+14,27,-4),q(s,27,-4),0x6c778a);
  }
  flush(cliff,rockMat);
 }

 /* ---- chevrons on every tight corner ---- */
 for(const n of ["fork","cavin","cavturn","geode","hp1","hp2","hp3","crown","cloudin","cloudout","merge"]){
  const r=vrAlRange(n);
  for(let s=r.s0+4;s<r.s1;s+=12){
   const side=curvature(s)>0?-1:1,p=point(s,side*(roadHalfWidth(s)+1.4),1.9),a=-heading(s);
   lamps.push({x:p.x,y:p.y,z:p.z,ry:a,w:.3,h:1.5,d:5,color:0xe8343c});
   lamps.push({x:p.x-side*.05*cos(a),y:p.y,z:p.z+side*.05*sin(a),ry:a,w:.34,h:.5,d:3.4,color:0xffffff});
  }
 }

 put(cube,standard(0xffffff,.6,.35),steel);
 put(cube,standard(0xffffff,.85,.1),concrete);
 put(cube,new T.MeshBasicMaterial({toneMapped:false}),lamps);
 put(cone,standard(0xffffff,1,0),pines);
 put(cone,new T.MeshStandardMaterial({roughness:.7,emissive:0x1a2c3c,flatShading:true}),snowcaps);
 put(crystal,new T.MeshBasicMaterial({transparent:true,opacity:.9,toneMapped:false}),crystals);
 put(cone,new T.MeshStandardMaterial({roughness:.15,emissive:0x2a6a8a,transparent:true,opacity:.85}),icicles);
 put(ico,standard(0xffffff,1,0),snow);

 /* ---- sky life: balloons, snowfall around the camera, shockwave ring ---- */
 fx.balloons=[];
 [[-500,150,700,0xff5a4a],[-1700,300,-100,0xffd24a],[-900,330,500,0x2ad9ff],[-200,210,-700,0xff8f3d]].forEach(([x,y,z,c],i)=>{
  const g=new T.Group();g.position.set(x,y,z);group.add(g);
  addMesh(g,new T.SphereGeometry(14,18,14),standard(c,.6,.1));
  addMesh(g,new T.TorusGeometry(13.6,1,8,30),standard(0xffffff,.6,.1)).rotation.x=PI/2;
  box(g,standard(0x6b4a30,.9,0),0,-20,0,5,4,5);
  fx.balloons.push({g,y,ph:i*1.7});
 });
 {
  const n=low?250:800,pos=new Float32Array(n*3);
  for(let i=0;i<n;i++){pos[i*3]=(rng()-.5)*90;pos[i*3+1]=rng()*40;pos[i*3+2]=(rng()-.5)*90;}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(pos,3));
  const dot=canvasTexture(32,32,c=>{const r=c.createRadialGradient(16,16,1,16,16,15);r.addColorStop(0,"#fff");r.addColorStop(1,"rgba(255,255,255,0)");c.fillStyle=r;c.fillRect(0,0,32,32);});
  fx.flakes=new T.Points(g,new T.PointsMaterial({color:0xffffff,map:dot,size:.3,transparent:true,opacity:.9,depthWrite:false}));
  fx.flakes.frustumCulled=false;group.add(fx.flakes);
 }
 fx.ring=addMesh(group,new T.TorusGeometry(1,.06,8,48),new T.MeshBasicMaterial({color:0x7dfcff,transparent:true,opacity:.8,toneMapped:false,depthWrite:false}));
 fx.ring.rotation.x=PI/2;fx.ring.visible=false;
 /* jump shortcut marker on the upper spiral deck */
 {
  const s=vrAlRange("spiral").s0,w=roadHalfWidth(s);
  vrAddStuntSign({s0:s-55},"BASE JUMP SHORTCUT","KEEP LEFT  <<  SKIP THE SPIRAL","#7dffb8");
  const g=batch();
  for(let i=0;i<5;i++){
   const q=s-30+i*7;
   quad(g,point(q,-w+.5,.07),point(q+3,-w*.62,.07),point(q+4.6,-w*.62,.07),point(q+1.6,-w+.5,.07),0x7dffb8);
   quad(g,point(q,-.25*w,.07),point(q+3,-w*.62,.07),point(q+4.6,-w*.62,.07),point(q+1.6,-.25*w,.07),0x7dffb8);
  }
  flush(g,glowMat);
 }
 vrAlReset();
}

/* --------------------- ASPHALT-STYLE RACE MECHANICS --------------------- */
const vrAlState={taps:[],shock:0,shockT:0,flat:0,flatA:0,glide:null,jumped:-1};
function vrAlReset(){Object.assign(vrAlState,{taps:[],shock:0,shockT:0,flat:0,flatA:0,glide:null,jumped:-1});}

/* Shockwave nitro: three quick taps with a nearly full bar. */
function vrAlNitro(pressed,dt){
 const st=vrAlState;
 if(pressed&&st.shock<=0){
  st.taps=st.taps.filter(t=>elapsed-t<.9&&t<=elapsed);
  if(!st.taps.length)st.full=player.nitro>=85;
  st.taps.push(elapsed);
  if(st.taps.length>=3&&st.full){
   st.shock=3.4;st.taps=[];shake=max(shake,.8);
   announce("SHOCKWAVE NITRO!",1.2,"#7dfcff");beep(130,.4,.25,"sawtooth");mix?.play('boost');
  }
 }
 if(st.shock>0){
  st.shock-=dt;player.boost=true;player.wreck=0;
  player.nitro=max(.3,player.nitro-27*dt);
  if(player.v<spec.speed+30)vrAddPlayerSpeed(15*dt);
  const L=track.length;
  for(const e of enemies){
   if(e.eliminated||(e.wreck||0)>0)continue;
   const ds=vrWrapDelta(e.s,player.s,L);
   if(abs(ds)<13&&abs(e.x-player.x)<7.5){
    const side=Math.sign(e.x-player.x)||1;
    e.wreck=1.9;e.vx=side*17;e.spinVel=side*6;e.v*=.55;e.hopY=.02;e.hopVy=5;
    takedowns++;earnings+=40;
    announce("SHOCKWAVE TAKEDOWN  +40 CR",.9,"#7dfcff");vrBurstAt(mod(e.s,L),e.x,0x7dfcff,22,11);
   }
  }
 }
}
/* Flat spin: hold drift as you leave a flat ramp. */
function vrAlTakeoff(wasAir,drift,dir){
 if(!wasAir&&player.air&&!player.fall&&!player.barrel&&drift){
  vrAlState.flat=dir<0?-1:1;vrAlState.flatA=0;
  announce("FLAT SPIN!",.8,"#ffd45e");
 }
}
function vrAlAir(dt){
 const st=vrAlState;
 if(!player.air||player.fall){st.flat=0;return;}
 if(!st.flat)return;
 st.flatA=min(TAU,st.flatA+TAU/.95*dt);
 player.airSpin=st.flat*st.flatA;player.airRoll=0;
}
function vrAlLanded(rolls,spins){
 if(trackIndex!==3||!(rolls||spins))return;
 vrAlState.flat=0;
 if(abs(player.landSpin)<.3&&abs(player.landRoll)<.3){
  player.nitro=min(100,player.nitro+12);vrAddPlayerSpeed(5);
  announce("PERFECT LANDING  +NITRO",1,"#7dffb8");
 }
}
function vrAlBarrelLaunch(prevS,vf){
 if(player.air||vf<=14)return;
 for(const z of vrZones){
  if(z.kind!=="barrel"||!vrAlIn(z.s0))continue;
  const s=mod(player.s,track.length);
  if(mod(prevS,track.length)<z.s1&&s>=z.s1&&player.x*z.side>.6&&cos(player.yaw)>.35){
   player.air=true;player.airH=2.2;player.vy=clamp(vf*.2+5,10,15);
   player.airTime=0;player.airSpin=0;player.airRoll=0;player.airPitch=0;
   player.barrel=z.side;vrAlState.flat=0;
   announce("BARREL ROLL!",.8,"#5fe8ff");beep(240,.2,.2,"sawtooth");
   return;
  }
 }
}
/* Runs after each physics step: BASE JUMP shortcut and rolling snowballs. */
function vrAlAfter(dt){
 if(!vrAlOn()||state!=="race")return;
 const st=vrAlState,L=track.length;
 if(st.glide){
  const g=st.glide;
  g.u+=dt/2.3;
  player.s=g.from;player.prevS=g.from;player.x=g.x;player.air=false;player.airH=0;player.vy=0;player.wreck=0;
  if(g.u>=1){
   player.s=g.to;player.prevS=g.to;player.x=0;player.yaw=0;
   const v=max(55,g.v);player.u=v;player.w=0;player.v=v;
   st.glide=null;shake=max(shake,.9);
   vrAwardStunt("BASE JUMP SHORTCUT",500,"#7dffb8");
  }
  return;
 }
 const lapS=mod(player.s,L),r=vrAlRange("spiral"),lap=Math.floor(player.s/L);
 if(st.jumped!==lap&&!player.air&&player.v>24&&player.x<-2.5&&lapS>=r.s0-4&&lapS<r.s0+8){
  st.jumped=lap;
  st.glide={u:0,from:player.s,to:player.s+(r.s1-lapS)+55,x:player.x,v:player.v};
  announce("BASE JUMP!",1.2,"#7dffb8");beep(300,.4,.2,"sawtooth");
 }
 if(vrAl&&!player.air&&st.shock<=0){
  for(const b of vrAl.balls){
   if(elapsed-b.hit>2.5||elapsed<b.hit){
    if(abs(vrWrapDelta(b.s,player.s,L))<2.8&&abs(b.x-player.x)<2.9){
     b.hit=elapsed;crash(.6);vrScalePlayerSpeed(.7);announce("AVALANCHE HIT!",.9,"#ff9d4d");
    }
   }
  }
 }
}
/* Lift the car and camera along the jump arc after the normal pose is built. */
function vrAlGlidePose(){
 const g=vrAlState.glide;
 if(!g||!vrAlOn())return;
 const u=clamp(g.u,0,1),A=point(g.from,g.x,0),B=point(g.to,0,0);
 const off=A.clone().lerp(B,u);
 off.y=lerp(A.y,B.y,u*u)+13*sin(PI*u);
 off.sub(A);
 hero.position.add(off);camera.position.add(off);
 camera.position.y+=4.5*sin(PI*u);camera.up.set(0,1,0);camera.lookAt(hero.position);
 hero.rotateX(-.28*sin(TAU*u));
}

const vrAlDummy=new T.Object3D();
function vrAlUpdate(dt){
 const fx=vrAl;
 if(!fx||trackIndex!==3)return;
 fx.time+=dt;
 const t=fx.time;
 fx.movers.forEach((m,i)=>{
  if(!m.train)m.u=mod(m.u+dt*m.v/m.len,1);
  const u=m.train?mod(t*m.v/m.len+.2-m.offset/m.len,1):clamp(m.u,.001,.999);
  const p=m.curve.getPointAt(u),d=m.curve.getTangentAt(u),sg=m.v<0?-1:1;
  const rx=-d.z*m.lane,rz=d.x*m.lane,[w,h,l]=m.size;
  vrAlDummy.rotation.set(-Math.asin(clamp(d.y*sg,-1,1)),Math.atan2(d.x*sg,d.z*sg),0,"YXZ");
  vrAlDummy.position.set(p.x+rx,p.y+h/2+.2,p.z+rz);vrAlDummy.scale.set(w,h,l);vrAlDummy.updateMatrix();
  fx.body.setMatrixAt(i,vrAlDummy.matrix);
  vrAlDummy.position.y+=h*.14;vrAlDummy.scale.set(w*1.04,h*.26,l*.92);vrAlDummy.updateMatrix();
  fx.cab.setMatrixAt(i,vrAlDummy.matrix);
 });
 fx.body.instanceMatrix.needsUpdate=true;fx.cab.instanceMatrix.needsUpdate=true;
 for(const c of fx.cabins)c.g.position.copy(c.sag(.5-.5*cos((c.u+t*.012)*TAU)));
 for(const b of fx.balloons)b.g.position.y=b.y+sin(t*.3+b.ph)*8;
 for(const s of fx.spinners)s.o.rotation.y=t*s.v;
 for(const b of fx.balls){
  const w=roadHalfWidth(b.s);
  b.x=sin(t*.9+b.ph)*(w+7);
  b.o.position.copy(point(b.s,b.x,2.1));
  b.o.rotation.set(0,-heading(b.s),-b.x/2.1);
 }
 fx.flakes.position.set(camera.position.x,camera.position.y-14,camera.position.z);
 const fa=fx.flakes.geometry.attributes.position;
 for(let i=0;i<fa.count;i++){
  let y=fa.getY(i)-dt*(3+(i%5)*.6);
  if(y<0)y+=40;
  fa.setY(i,y);
 }
 fa.needsUpdate=true;
 const district=state==="race"&&player?vrAlDistrict(player.s):null;
 /* snow stays outside the ice vaults */
 fx.flakes.visible=!(district&&/GLACIER|MIRROR|GEODE/.test(district[1]));
 const st=vrAlState;
 fx.ring.visible=st.shock>0;
 if(st.shock>0){
  const k=mod(t*2.4,1);
  fx.ring.position.copy(hero.position).y+=.5;
  fx.ring.scale.setScalar(2+k*11);
  fx.ring.material.opacity=.8*(1-k);
 }
 if(district&&district[1]!==fx.district){
  fx.district=district[1];
  announce(district[1],1.6,district[2]);
 }else if(!district)fx.district="";
}
