/* ================= SOLAR MIRAGE · HELIOS PROTOCOL — CIRCUIT 08 =================
   The original 5.52 km solar lap is untouched up to VR_SM_A. There the road
   forks west off the home straight, runs an underground world, climbs two
   solar towers and rejoins at VR_SM_B:
     HELIOSTAT CUT    zigzag dive into the dunes
     PHARAOH VAULT    buried sun temple
     MOLTEN SALT CORE thermal-storage cavern
     AQUIFER OASIS    turquoise underground lake
     SCARAB GEODE     crystal switchbacks back to daylight
     UPDRAFT SPIRAL   360 degrees round the solar chimney
     SUN GATE STRATOWAY / MIRAGE SKYBRIDGE  (+260 m)
     HELIOS BEACON / DUNEFALL / SOLAR CITY EXPRESS
   Heading, elevation, grade, curvature, bank and width all come from VR_SM.tab,
   so physics, AI, minimap and gear follow the new road automatically.
   Textures: public/maps/sm-*.jpg (generated art). */
const VR_SM_A=5060,VR_SM_B=5420,VR_SM_BASE=5520;
const VR_SM_ROOF=-19;
let VR_SM=null,vrSm=null;
const vrSmTex={};
const vrSmState={ride:null,used:{}};

function vrSmOn(){return trackIndex===7&&!!VR_SM;}
function vrSmD(s){
 if(!vrSmOn())return -1;
 const d=mod(s,track.length)-VR_SM_A;
 return d>=0&&d<VR_SM.E?d:-1;
}
function vrSmIn(s){return vrSmD(s)>=0;}
function vrSmOrig(s){
 const q=mod(s,track.length);
 return q<VR_SM_A?q:q-VR_SM.E+(VR_SM_B-VR_SM_A);
}
function vrSmVal(d,key){
 const i=Math.floor(d),t=d-i,a=VR_SM.tab[i],b=VR_SM.tab[i+1]||a;
 return a[key]+(b[key]-a[key])*t;
}

/*ROUTE*/

function vrSmBuild(){
 VR_SM=null;
 const cmds=vrSmCommands();
 const trace=()=>{
  let x=0,f=0,h=0;
  for(const c of cmds){
   const n=Math.max(1,Math.ceil(c.len));
   for(let i=0;i<n;i++){const m=h+c.a*(i+.5)/n,ds=c.len/n;x+=sin(m)*ds;f+=cos(m)*ds;}
   h+=c.a;
  }
  return{x,f};
 };
 /* Close exactly onto the home straight: "home" runs east, "return" runs north. */
 const home=cmds.find(c=>c.n==="home"),ret=cmds.find(c=>c.n==="return");
 const e=trace();
 home.len=Math.max(20,-e.x);
 ret.len=Math.max(40,(VR_SM_B-VR_SM_A)-e.f);
 let total=0;const marks={};
 for(const c of cmds){
  c.s0=total;total+=c.len;c.s1=total;
  if(marks[c.n])marks[c.n].s1=c.s1;else marks[c.n]={s0:c.s0,s1:c.s1};
 }
 const E=Math.round(total),k=total/E;
 for(const n in marks){marks[n].s0/=k;marks[n].s1/=k;}
 const keys=[[0,0]];
 for(const [n,y] of VR_SM_ALT)keys.push([marks[n].s1,y]);
 const raw=new Float32Array(E+1);
 for(let m=0,i=0;m<=E;m++){
  while(i<keys.length-2&&m>keys[i+1][0])i++;
  const a=keys[i],b=keys[i+1];
  raw[m]=lerp(a[1],b[1],clamp((m-a[0])/(b[0]-a[0]),0,1));
 }
 const smooth=(src,w)=>{
  const out=new Float32Array(src.length),n=src.length-1,at=i=>src[clamp(i,0,n)];
  let sum=0;for(let i=-w;i<=w;i++)sum+=at(i);
  for(let m=0;m<=n;m++){out[m]=sum/(2*w+1);sum+=at(m+w+1)-at(m-w);}
  return out;
 };
 const ys=smooth(smooth(raw,26),26);
 const hA=heading(VR_SM_A);
 const rawH=new Float32Array(E+1),rawK=new Float32Array(E+1);
 let ci=0,hb=0;
 for(let m=0;m<=E;m++){
  const s=m*k;
  while(ci<cmds.length-1&&s>cmds[ci].s1){hb+=cmds[ci].a;ci++;}
  const c=cmds[ci],u=c.len?clamp((s-c.s0)/c.len,0,1):0;
  rawH[m]=hA+hb+c.a*u;rawK[m]=c.len?c.a/c.len:0;
 }
 const hs=smooth(rawH,8),ks=smooth(rawK,12),tab=[];
 for(let m=0;m<=E;m++){
  const end=min(m,E-m),ramp=vrSmoothstep(clamp(end/60,0,1));
  const wide=m>marks.mirage.s0&&m<marks.mirage.s1||m>marks["return"].s0&&m<marks["return"].s1;
  tab.push({
   h:lerp(rawH[m],hs[m],vrSmoothstep(clamp(end/14,0,1))),
   k:ks[m],
   y:ys[m]*vrSmoothstep(clamp(end/40,0,1)),
   g:0,
   b:clamp(ks[m]*11,-.2,.2)*ramp,
   w:lerp(9,wide?11.6:10.4,ramp)
  });
 }
 for(let m=0;m<=E;m++){
  const a=tab[Math.max(0,m-1)],b=tab[Math.min(E,m+1)];
  tab[m].g=(b.y-a.y)/((m>0&&m<E)?2:1);
 }
 /* the single roofed run under the desert */
 let r0=-1,r1=-1;
 for(let m=0;m<=E;m++)if(tab[m].y<VR_SM_ROOF){if(r0<0)r0=m;r1=m;}
 VR_SM={E,tab,marks,roof:[r0,r1]};
 track.length=VR_SM_BASE-(VR_SM_B-VR_SM_A)+E;
}

function vrSmRange(name,pad0=0,pad1=0){
 const m=VR_SM.marks[name];
 return{s0:VR_SM_A+m.s0+pad0,s1:VR_SM_A+m.s1-pad1};
}
function vrSmAt(name,f){const r=vrSmRange(name);return lerp(r.s0,r.s1,f);}
/* [first mark, HUD name, edge colour, announce colour] */
const VR_SM_DISTRICTS=[
 ["fork","HELIOSTAT CUT",0x35d9ff],["vault","PHARAOH SUN VAULT",0xffc14d],["salt","MOLTEN SALT CORE",0xff6a1f],
 ["aquifer","AQUIFER OASIS",0x2fffd8],["scarab1","SCARAB GEODE CLIMB",0xc58bff],["spiral","UPDRAFT TOWER SPIRAL",0xfff0c0],
 ["strato","SUN GATE STRATOWAY",0xffc14d],["mirage","MIRAGE SKYBRIDGE",0x6fe6ff],["zephyr","HELIOS BEACON",0xff8a2a],
 ["dunez","DUNEFALL DIVE",0xffb347],["return","SOLAR CITY EXPRESS",0x35d9ff]
];
function vrSmDistrictD(d){
 let out=VR_SM_DISTRICTS[0];
 for(const x of VR_SM_DISTRICTS)if(d>=VR_SM.marks[x[0]].s0)out=x;
 return out;
}
function vrSmZoneName(s){return vrSmDistrictD(vrSmD(s))[1];}

/* ------------------------------ RACE PLANNING ----------------------------- */
function vrSmPlanStunts(){
 const barrel=(s0,side)=>vrZones.push({kind:"barrel",s0,s1:s0+16,len:16,side,land:s0+110});
 const ramp=(name,lead,height,top=150)=>{
  const r=vrSmRange(name),s0=r.s0+lead,s1=s0+44,room=r.s1-s1-8,t=room/top,vy=Math.min(24,13*t-height/t);
  if(vy<7)return;
  const tf=(vy+Math.sqrt(vy*vy+52*height))/26;
  vrZones.push({kind:"ramp",s0,s1,len:44,height,vyMax:vy,land:s1+top*tf+10});
 };
 ramp("aquifer",70,4.6,130);
 ramp("strato",60,6.4);
 ramp("mirage",90,7.5);
 ramp("return",470,6.8);
 barrel(vrSmAt("core",.15),1);
 barrel(vrSmAt("sungate",.1),-1);
 barrel(vrSmAt("mirage",.62),1);
 barrel(vrSmAt("mirage",.8),-1);
 barrel(vrSmAt("return",.2),1);
 barrel(vrSmAt("return",.34),-1);
 const c=vrSmRange("return",810);
 vrZones.push({kind:"flip180",s0:c.s0,s1:c.s0+150,len:150,dir:1,lift:10});
 for(const [n,sign] of [["hp1",1],["hp2",-1],["hp3",1],["hp4",-1]]){
  const w=vrSmRange(n,4,4);
  vrZones.push({kind:"bank",s0:w.s0,s1:w.s1,len:w.s1-w.s0,maxBank:34,lift:3.6,bankSign:sign});
 }
 /* Asphalt-style half-road barrel wedges on the original desert lap too. */
 let side=1,placed=0,last=-1000;
 const calm=(a,b)=>{
  for(let q=a-30;q<b;q+=6)if(abs(curvature(q))>.0022||vrZoneAt(q))return false;
  return !vrZones.some(z=>b>z.s0-50&&a<(z.land!==undefined?z.land:z.s1)+50);
 };
 for(let s0=150;s0<VR_SM_A-220&&placed<3;s0+=10)if(s0-last>1200&&calm(s0,s0+105)){barrel(s0,side);side=-side;placed++;last=s0;}
 vrZones.sort((a,b)=>a.s0-b.s0);
}
function vrSmPlanSplit(){
 for(const [n,pad,side] of [["spiral",200,1],["zephyr",170,-1]]){
  const r=vrSmRange(n,pad,pad);
  if(r.s1-r.s0>80)vrSplits.push({kind:"split",s0:r.s0,s1:r.s1,len:r.s1-r.s0,extra:4.4,side,shortcut:true});
 }
}
function vrSmPlanGear(){
 const push=(type,list,extra)=>{for(const [n,f,x] of list){const s=vrSmAt(n,f);if(!vrZoneAt(s)&&!vrSplitAt(s))vrGear.push({type,s,x,cd:0,active:true,alive:true,timer:0,...extra});}};
 push("pad",[["helio",.3,0],["vault",.08,0],["salt",.2,0],["core",.8,0],["aquifer",.08,0],["scarab1",.2,0],["scarab2",.4,0],["spiral",.04,0],["strato",.06,0],["sunx",.5,0],["mirage",.04,0],["mirage",.45,0],["dune",.4,0],["return",.08,0],["return",.62,0],["home",.4,0]],{w:6.4});
 push("nitro",[["dive",.5,3],["vault",.75,-3],["vx",.5,3],["core",.6,-3],["aquifer",.75,3],["hp2",.5,-3],["scarab1",.7,3],["spiral",.3,-3],["spiral",.75,3],["sungate",.7,3],["skyz",.5,0],["mirage",.34,-3],["zephyr",.5,3],["dunez",.5,-3],["return",.46,3]],{});
 push("smash",[["salt",.7,3.4],["scarab2",.8,-3.4],["dune",.7,3.4]],{w:3.5});
}

/* ------------------------------ DESERT FLOOR ------------------------------ */
/* Cut open trenches where the road dips, keep a solid roof over the cavern. */
function vrSmCarve(h,X,Z,W,H,step){
 if(!vrSmOn())return;
 const stamp=(x,z,r,fn)=>{
  const u=(x-X)/step,v=(z-Z)/step,b=Math.ceil(r/step);
  for(let j=max(0,Math.floor(v)-b);j<=min(H-1,Math.floor(v)+b);j++)
   for(let i=max(0,Math.floor(u)-b);i<=min(W-1,Math.floor(u)+b);i++){
    const d=Math.hypot(i-u,j-v)*step;
    if(d<r)fn(i+j*W,d);
   }
 };
 for(let m=0;m<=VR_SM.E;m+=4){
  const y=VR_SM.tab[m].y;
  if(y>=VR_SM_ROOF-1)continue;
  const p=point(VR_SM_A+m,0,0);
  stamp(p.x,p.z,62,(k,d)=>{h[k]=max(h[k],-2-max(0,d-38)*.9);});
 }
 for(let m=0;m<=VR_SM.E;m+=3){
  const y=VR_SM.tab[m].y;
  if(y<VR_SM_ROOF-1||y>30)continue;
  const s=VR_SM_A+m,p=point(s,0,0),half=VR_SM.tab[m].w+7;
  stamp(p.x,p.z,half+46,(k,d)=>{h[k]=min(h[k],y-1.7+max(0,d-half)*1.25);});
 }
}

/* Desert triangles that would slice through the roofed bore are left out. */
function vrSmBore(vs,ids){
 if(!vrSmOn())return false;
 if(!VR_SM.bore){
  const map=VR_SM.bore=new Map();
  for(let m=VR_SM.roof[0]-6;m<=VR_SM.roof[1]+6;m+=5){
   if(m<0||m>VR_SM.E)continue;
   const p=point(VR_SM_A+m,0,0),k=Math.floor(p.x/40)+","+Math.floor(p.z/40);
   if(!map.has(k))map.set(k,[]);
   map.get(k).push(p.x,p.y,p.z);
  }
 }
 for(const id of ids){
  const x=vs[id*3],y=vs[id*3+1],z=vs[id*3+2],cx=Math.floor(x/40),cz=Math.floor(z/40);
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const a=VR_SM.bore.get((cx+i)+","+(cz+j));
   if(a)for(let n=0;n<a.length;n+=3)if((a[n]-x)**2+(a[n+2]-z)**2<36*36&&y>a[n+1]-.8&&y<a[n+1]+36)return true;
  }
 }
 return false;
}

/* -------------------------------- MATERIALS ------------------------------- */
function vrSmMap(name){
 if(vrSmTex[name])return vrSmTex[name];
 const t=new T.TextureLoader().load("maps/sm-"+name+".jpg");
 t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;
 t.anisotropy=quality===1?4:8;
 vrGlobalTextures.add(t);
 return vrSmTex[name]=t;
}
/* lit = self-illumination from the same art, so interiors keep their detail */
function vrSmMat(name,{rough=.78,metal=.04,lit=.08,color=0xffffff,glow=0xffd2a0,bump=.5}={}){
 const map=vrSmMap(name);
 return new T.MeshStandardMaterial({map,color,roughness:rough,metalness:metal,emissive:glow,emissiveMap:map,emissiveIntensity:lit,bumpMap:quality===1||!bump?null:map,bumpScale:bump,side:T.DoubleSide});
}

/* --------------------------------- WORLD ---------------------------------- */
function vrSmBuildWorld(kit){
 const{ground}=kit;
 const rng=seeded(80808),E=VR_SM.E,M=VR_SM.marks,low=quality===1,L=track.length;
 const group=new T.Group();world.add(group);
 const fx=vrSm={group,time:0,cull:[],haulers:[],pots:[],swing:[],gold:[],flows:[],spin:[],bob:[],roads:[],cars:[],embers:null,district:"",branches:[]};
 const[r0,r1]=VR_SM.roof;
 const yAt=m=>VR_SM.tab[clamp(Math.round(m),0,E)].y;

 /* samples of the whole lap for clearance tests */
 const road=[];
 for(let s=0;s<L;s+=6){const p=point(s,0,0);road.push({x:p.x,y:p.y,z:p.z,s});}
 const grid=new Map(),cell=64;
 for(const p of road){const k=Math.floor(p.x/cell)+","+Math.floor(p.z/cell);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(p);}
 const near=(x,z,r,test)=>{
  const b=Math.ceil(r/cell),cx=Math.floor(x/cell),cz=Math.floor(z/cell);
  for(let i=-b;i<=b;i++)for(let j=-b;j<=b;j++)for(const p of grid.get((cx+i)+","+(cz+j))||[])
   if((p.x-x)**2+(p.z-z)**2<r*r&&(!test||test(p)))return true;
  return false;
 };

 /* ---- materials ---- */
 const stone=vrSmMat("sandstone",{lit:.07,color:0xc59a6c,glow:0xffa24a,bump:1.4});
 const stoneOut=vrSmMat("sandstone",{lit:.05});
 const salt=vrSmMat("salt",{rough:.5,lit:.3,glow:0xffa266});
 const saltBlue=vrSmMat("salt",{rough:.35,lit:.34,color:0x8fd9e8,glow:0x2fb6c8});
 const geode=vrSmMat("salt",{rough:.35,lit:.3,color:0xc9a8ff,glow:0x8d55ff});
 const concrete=vrSmMat("concrete",{rough:.88,lit:.05,bump:.25});
 const strata=vrSmMat("strata",{rough:.94,lit:.06,bump:1.2});
 const tower=vrSmMat("tower",{rough:.38,metal:.25,lit:.16,bump:.3});
 const facade=vrSmMat("facade",{rough:.3,metal:.35,lit:.24,bump:.2});
 const gold=vrSmMat("gold",{rough:.24,metal:.82,lit:.26,glow:0xffb347,bump:.3});
 const molten=new T.MeshBasicMaterial({map:vrSmMap("molten"),toneMapped:false,color:0xffe0c0,side:T.DoubleSide});
 const water=new T.MeshStandardMaterial({map:vrSmMap("mosaic"),emissiveMap:vrSmMap("mosaic"),emissive:0x35ffe0,emissiveIntensity:.5,roughness:.08,metalness:.3,transparent:true,opacity:.93,side:T.DoubleSide});
 const poster=new T.MeshBasicMaterial({map:vrSmMap("billboard"),side:T.DoubleSide});
 const solid=(c,r=.6,m=.3,em=0,ei=0)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,emissive:em,emissiveIntensity:ei});
 const glowMat=c=>new T.MeshBasicMaterial({color:c,toneMapped:false,side:T.DoubleSide});
 const steel=solid(0x8c7a66,.35,.75),dark=solid(0x2b2522,.6,.5);

 /* ---- geometry batches: one mesh per material and 220 m cell ---- */
 const batches=new Map();
 const batch=(mat,key)=>{
  const id=mat.uuid+"|"+key;
  let g=batches.get(id);
  if(!g){g={mat,p:[],uv:[],i:[]};batches.set(id,g);}
  return g;
 };
 const cellOf=v=>Math.floor(v.x/480)+":"+Math.floor(v.z/480);
 const quad=(mat,a,b,c,d,ua,ub,uc,ud)=>{
  const g=batch(mat,cellOf(a)),n=g.p.length/3;
  g.p.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z,d.x,d.y,d.z);
  if(!ua){const w=a.distanceTo(b)/10,h=a.distanceTo(d)/10;ua=[0,0];ub=[w,0];uc=[w,h];ud=[0,h];}
  g.uv.push(...ua,...ub,...uc,...ud);
  g.i.push(n,n+1,n+2,n,n+2,n+3);
 };
 const addGeo=(mat,geo,matrix,uvx=1,uvy=1)=>{
  const src=geo.index?geo.toNonIndexed():geo,pos=src.attributes.position,uv=src.attributes.uv;
  const v=V(0,0,0),first=V(0,0,0).applyMatrix4(matrix),g=batch(mat,cellOf(first)),n=g.p.length/3;
  for(let i=0;i<pos.count;i++){
   v.fromBufferAttribute(pos,i).applyMatrix4(matrix);g.p.push(v.x,v.y,v.z);
   g.uv.push(uv?uv.getX(i)*uvx:0,uv?uv.getY(i)*uvy:0);g.i.push(n+i);
  }
 };
 const dummy=new T.Object3D();
 const place=(x,y,z,ry=0,rx=0,rz=0,sx=1,sy=1,sz=1)=>{
  dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz,"YXZ");dummy.scale.set(sx,sy,sz);dummy.updateMatrix();return dummy.matrix.clone();
 };
 const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(.5,.5,1,14),cone=new T.CylinderGeometry(0,.5,1,10),octa=new T.OctahedronGeometry(.5,0);
 const box=(mat,x,y,z,w,h,d,ry=0,rx=0,rz=0)=>addGeo(mat,cube,place(x,y,z,ry,rx,rz,w,h,d),max(w,d)/8,h/8);
 const beam=(mat,a,b,w)=>{
  const dir=b.clone().sub(a),len=dir.length();if(len<.2)return;
  dummy.position.copy(a).add(b).multiplyScalar(.5);
  dummy.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());dummy.scale.set(w,len,w);dummy.updateMatrix();
  addGeo(mat,cyl,dummy.matrix,1,len/10);
 };
 /* local road frame helper: lateral / height / forward offset at station s */
 const P=(s,x,h)=>point(s,x,h).clone();
 const yaw=s=>-heading(s);

 /* ====================== DECK, KERBS, PIERS ====================== */
 const edge={};
 const edgeFor=c=>edge[c]||(edge[c]=glowMat(c));
 for(let d=0;d<E;d+=4){
  const s=VR_SM_A+d,s2=VR_SM_A+min(E,d+4);
  const w=roadHalfWidth(s)+1.75,w2=roadHalfWidth(s2)+1.75;
  const col=vrSmDistrictD(d)[2];
  if(!vrZoneAt(s)||vrZoneAt(s).kind!=="corkscrew"){
   const u=d/9,u2=(d+4)/9;
   for(const k of [-1,1]){
    quad(concrete,P(s,k*w,-.6),P(s2,k*w2,-.6),P(s2,k*(w2-1.1),-3),P(s,k*(w-1.1),-3),[u,1],[u2,1],[u2,.65],[u,.65]);
    quad(edgeFor(col),P(s,k*(w+.06),-.72),P(s2,k*(w2+.06),-.72),P(s2,k*(w2+.06),-1.05),P(s,k*(w+.06),-1.05));
    /* parapet light rail */
    if(d%12===0){const q=P(s,k*(w+.1),.9);box(steel,q.x,q.y-.5,q.z,.16,1.4,.16,yaw(s));box(edgeFor(col),q.x,q.y+.24,q.z,.22,.16,1.6,yaw(s));}
   }
   quad(concrete,P(s,-w+1.1,-3),P(s2,-w2+1.1,-3),P(s2,w2-1.1,-3),P(s,w-1.1,-3),[u,0],[u2,0],[u2,1],[u,1]);
  }
 }
 /* piers with flared caps wherever the deck flies */
 for(let d=30;d<E-30;d+=low?60:44){
  const s=VR_SM_A+d,top=P(s,0,-3),base=ground(top.x,top.z),h=top.y-base;
  if(h<5||(d>=r0&&d<=r1)||vrZones.some(z=>z.kind==="flip180"&&s>z.s0-14&&s<z.s1+14))continue;
  if(near(top.x,top.z,17,p=>abs(p.s-s)>70&&p.y<top.y-2))continue;
  const rad=clamp(2.4+h*.018,2.4,6.5),m=place(top.x,base+h/2-1,top.z,yaw(s),0,0,rad,h+2,rad*.72);
  addGeo(concrete,cyl,m,3,h/12);
  box(concrete,top.x,top.y-1,top.z,roadHalfWidth(s)*1.9,2,3.4,yaw(s));
  box(gold,top.x,top.y-2.4,top.z,rad*1.35,.9,rad,yaw(s));
 }

 /* ====================== OPEN CUTTINGS ====================== */
 for(let d=20;d<E-20;d+=5){
  if((d>r0-2&&d<r1-3)||yAt(d)>-2.5||yAt(d)<VR_SM_ROOF-2)continue;
  const s=VR_SM_A+d,s2=s+5;
  for(const k of [-1,1]){
   const a=P(s,k*(roadHalfWidth(s)+5),-1.6),b=P(s2,k*(roadHalfWidth(s2)+5),-1.6);
   const ta=P(s,k*(roadHalfWidth(s)+15),0),tb=P(s2,k*(roadHalfWidth(s2)+15),0);
   ta.y=max(a.y+2,min(ground(ta.x,ta.z)+1.2,a.y+24));tb.y=max(b.y+2,min(ground(tb.x,tb.z)+1.2,b.y+24));
   const ha=(ta.y-a.y)/9,hb=(tb.y-b.y)/9;
   quad(strata,a,b,tb,ta,[d/14,0],[(d+5)/14,0],[(d+5)/14,hb],[d/14,ha]);
   quad(gold,ta,tb,tb.clone().setY(tb.y+.6),ta.clone().setY(ta.y+.6));
   const pa=P(s,k*(roadHalfWidth(s)+2),-1.4),pb=P(s2,k*(roadHalfWidth(s2)+2),-1.4);
   quad(stoneOut,pa,pb,b,a);
  }
 }

 /* ====================== THE UNDERWORLD SHELL ====================== */
 const K=22;
 const vaultProfile=()=>{
  const pts=[[-1,-2.2],[-17,-2.2],[-17,3],[-17,8],[-16,11.5]];
  for(let i=0;i<=11;i++){const t=PI-PI*i/11;pts.push([cos(t)*15,12+sin(t)*7]);}
  pts.push([16,11.5],[17,8],[17,3],[17,-2.2],[1,-2.2]);
  return pts;
 };
 const caveProfile=(R,m,seed)=>{
  const pts=[];
  for(let i=0;i<K;i++){
   const t=PI*(1.28-1.56*i/(K-1));
   const n=1+.17*sin(i*2.1+m*.061+seed)+.1*sin(i*4.7-m*.113)+.07*sin(i*1.3+m*.29);
   let y=5+sin(t)*R*.78*n,x=cos(t)*R*n;
   if(i===0||i===K-1)y=-12;
   pts.push([x,max(-12,y)]);
  }
  return pts;
 };
 const vaultEnd=M.salt.s0,saltEnd=M.aquifer.s0,aqEnd=M.scarab1.s0;
 const caveAt=m=>{
  const R=m<saltEnd?29:m<aqEnd?31:25;
  const p=caveProfile(R,m,m<saltEnd?1:m<aqEnd?3:5);
  const open=1-vrSmoothstep(clamp((m-vaultEnd+40)/80,0,1));
  if(open<=0)return p;
  const v=vaultProfile();
  return p.map((q,i)=>{const j=i/(K-1)*(v.length-1),a=v[Math.floor(j)],b=v[Math.min(v.length-1,Math.floor(j)+1)],t=j-Math.floor(j);return[lerp(q[0],lerp(a[0],b[0],t),open),lerp(q[1],lerp(a[1],b[1],t),open)];});
 };
 const shellMat=m=>m<vaultEnd?stone:m<saltEnd?salt:m<aqEnd?saltBlue:geode;
 const ringAt=m=>{const s=VR_SM_A+m;return caveAt(m).map(q=>P(s,q[0],q[1]));};
 const step=low?8:5;
 let prev=ringAt(r0),pa=caveAt(r0);
 for(let m=r0+step;m<=r1;m+=step){
  const cur=ringAt(m),pc=caveAt(m),mat=shellMat(m);
  let u=0;
  for(let i=0;i<K-1;i++){
   const len=Math.hypot(pc[i+1][0]-pc[i][0],pc[i+1][1]-pc[i][1])/(m<vaultEnd?11:16),v0=(m-step)/(m<vaultEnd?11:16),v1=m/(m<vaultEnd?11:16);
   quad(mat,prev[i],cur[i],cur[i+1],prev[i+1],[v0,u],[v1,u],[v1,u+len],[v0,u+len]);
   u+=len;
  }
  if(m<vaultEnd)quad(stone,prev[0],prev[K-1],cur[K-1],cur[0]);
  prev=cur;pa=pc;
 }

 /* cavern portals: pylon gateway with a gilded sun disc */
 const portal=(m,mat)=>{
  const s=VR_SM_A+m,a=yaw(s),w=roadHalfWidth(s);
  const ring=ringAt(m),outer=ring.map((v,i)=>{const q=caveAt(m)[i];return P(s,q[0]*1.75,q[1]<0?q[1]:q[1]*1.7+7);});
  for(let i=0;i<K-1;i++)quad(mat,ring[i],ring[i+1],outer[i+1],outer[i]);
  for(const k of [-1,1]){
   const q=P(s,k*(w+10),9);box(stoneOut,q.x,q.y,q.z,6,23,5,a);
   const c=P(s,k*(w+10),22);box(gold,c.x,c.y,c.z,7.4,2.6,6.2,a);
  }
  const t=P(s,0,23);box(gold,t.x,t.y,t.z,2*w+26,2.4,3,a);
  addGeo(gold,new T.TorusGeometry(7,1.1,8,40),place(t.x,t.y+9,t.z,a));
  addGeo(glowMat(0xffd27a),new T.CircleGeometry(4.6,32),place(t.x,t.y+9,t.z,a));
  for(let i=0;i<16;i++){const g=TAU*i/16,r=11;addGeo(gold,cone,place(t.x+cos(a)*cos(g)*r,t.y+9+sin(g)*r,t.z-sin(a)*cos(g)*r,a,0,g-PI/2,1.5,5,1));}
 };
 portal(r0,stoneOut);portal(r1,strata);

 /* ---- PHARAOH SUN VAULT ---- */
 const flame=glowMat(0xffb13d),shaft=new T.MeshBasicMaterial({color:0xffd28a,transparent:true,opacity:.085,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
 for(let m=r0+14,n=0;m<vaultEnd-24;m+=16,n++){
  const s=VR_SM_A+m,a=yaw(s),w=roadHalfWidth(s);
  for(const k of [-1,1]){
   const c=P(s,k*(w+3.9),5);addGeo(stone,cyl,place(c.x,c.y,c.z,a,0,0,2.6,14.4,2.6),2,2);
   for(const [h,sz] of [[-1.5,3.6],[12,3.4],[13,4.2]]){const q=P(s,k*(w+3.9),h);box(gold,q.x,q.y,q.z,sz,.9,sz,a);}
   if(n%2===0){
    const b=P(s+8,k*(w+3),.4);box(dark,b.x,b.y,b.z,.7,2.6,.7,a);box(gold,b.x,b.y+1.6,b.z,1.8,.5,1.8,a);
    addGeo(flame,cone,place(b.x,b.y+3,b.z,0,0,0,1.3,2.6,1.3));
   }
  }
  /* carved lintel across the nave */
  const l=P(s,0,14);box(stone,l.x,l.y,l.z,2*w+10,2,2.2,a);box(gold,l.x,l.y-1.2,l.z,2*w+6,.24,2.4,a);
  if(n%3===1){
   const q=P(s+8,0,10);addGeo(shaft,new T.CylinderGeometry(1.4,5.5,18,16,1,true),place(q.x,q.y,q.z));
   const o=P(s+8,0,18.7);addGeo(glowMat(0xfff0c8),new T.CircleGeometry(2,24),place(o.x,o.y,o.z,0,PI/2));
  }
  /* seated guardian colossi */
  if(n%4===2)for(const k of [-1,1]){
   const at=(h,f=0)=>P(s+8+f,k*(w+8),h),face=a-k*PI/2;
   const put=(mat,h,wd,ht,dp)=>{const q=at(h);box(mat,q.x,q.y,q.z,wd,ht,dp,face);};
   put(stone,-.4,6,3.6,6);put(stone,3.4,4.6,4,3.4);put(gold,5.6,5.4,.8,3.8);put(stone,7.2,2.5,2.6,2.5);
   put(gold,8.9,4,1.1,2.8);put(gold,7.3,4.4,2.8,1.1);
   const t=at(10.4);addGeo(gold,cone,place(t.x,t.y,t.z,face,0,0,2.4,2.4,2.4));
  }
 }
 /* swinging sun-disc pendulums */
 for(const f of [.3,.72]){
  const s=vrSmAt("vault",f),pivot=new T.Group();
  const p=P(s,0,15);pivot.position.copy(p);pivot.rotation.y=yaw(s);
  addMesh(pivot,new T.CylinderGeometry(.18,.18,11,8),steel,0,-5.5,0);
  const disc=addMesh(pivot,new T.CylinderGeometry(1.8,1.8,.6,32),gold,0,-12.4,0);disc.rotation.x=PI/2;
  addMesh(pivot,new T.TorusGeometry(1.85,.14,8,40),glowMat(0xffd27a),0,-12.4,0);
  group.add(pivot);fx.swing.push({o:pivot,s,x:0,ph:f*9,cd:0});
 }

 /* ---- MOLTEN SALT CORE + AQUIFER ---- */
 const ribbon=(mat,m0,m1,half,h,tile)=>{
  for(let m=m0;m<m1;m+=8){
   const s=VR_SM_A+m,s2=VR_SM_A+min(m1,m+8);
   quad(mat,P(s,-half,h),P(s2,-half,h),P(s2,half,h),P(s,half,h),[0,m/tile],[0,(m+8)/tile],[2*half/tile,(m+8)/tile],[2*half/tile,m/tile]);
  }
 };
 ribbon(molten,Math.round(vaultEnd),Math.round(saltEnd),25,-8.5,26);
 /* molten salt pouring from wall spillways, above eye level so it lights the drive */
 const pour=vrSmMap("molten").clone();pour.needsUpdate=true;fx.flows.push({t:pour,v:.22});
 const pourMat=new T.MeshBasicMaterial({map:pour,color:0xffc890,toneMapped:false,side:T.DoubleSide});
 for(let m=Math.round(M.salt.s0)+16,n=0;m<saltEnd-20;m+=34,n++){
  const s=VR_SM_A+m,k=n%2?-1:1,w=roadHalfWidth(s),a=yaw(s);
  const q=P(s,k*(w+8.6),3.5);addGeo(pourMat,new T.PlaneGeometry(4.6,23,1,6),place(q.x,q.y,q.z,a-k*PI/2),1,3);
  const lip=P(s,k*(w+9.2),15.6);box(dark,lip.x,lip.y,lip.z,6.4,1.6,3,a-k*PI/2);box(gold,lip.x,lip.y+1,lip.z,7,.5,3.4,a-k*PI/2);
 }
 /* glowing thermal channels riding both kerbs */
 for(let m=Math.round(M.salt.s0);m<saltEnd;m+=6)for(const k of [-1,1]){
  const s=VR_SM_A+m,s2=s+6,w=roadHalfWidth(s)+2,w2=roadHalfWidth(s2)+2;
  quad(molten,P(s,k*(w+1.4),2.1),P(s2,k*(w2+1.4),2.1),P(s2,k*(w2+1.9),3.3),P(s,k*(w+1.9),3.3),[0,m/9],[0,(m+6)/9],[.2,(m+6)/9],[.2,m/9]);
 }
 ribbon(water,Math.round(saltEnd),Math.round(aqEnd),27,-7,18);
 fx.flows.push({t:vrSmMap("molten"),v:.035},{t:vrSmMap("mosaic"),v:.02});
 const crystal=c=>solid(c,.15,.25,c,.75);
 const amber=crystal(0xff9a3d),pink=crystal(0xff6f8f),teal=crystal(0x34e6d0),violet=crystal(0xa56bff);
 const cluster=(s,k,lat,h,mats,size)=>{
  const c=P(s,k*lat,h);
  for(let i=0;i<5;i++){
   const len=size*(.6+rng()*1.6);
   addGeo(mats[i%mats.length],octa,place(c.x+(rng()-.5)*size,c.y+len*.25,c.z+(rng()-.5)*size,rng()*TAU,(rng()-.5)*.9,k*(.2+rng()*.6),size*.38,len*1.7,size*.38));
  }
 };
 for(let m=Math.round(vaultEnd)+10,n=0;m<r1-8;m+=low?22:13,n++){
  const s=VR_SM_A+m,w=roadHalfWidth(s),k=n%2?1:-1;
  const mats=m<saltEnd?[amber,pink]:m<aqEnd?[teal,teal,violet]:[violet,pink,amber];
  cluster(s,k,w+7+rng()*8,m<aqEnd?-7:-3,mats,1.7+rng()*2.2);
  cluster(s+6,-k,w+13+rng()*5,8+rng()*7,mats,1.2+rng()*1.6);
  /* hanging stalactites well above the driving envelope */
  const c=P(s,(rng()-.5)*30,15+rng()*6),len=3+rng()*6;
  addGeo(m<saltEnd?salt:m<aqEnd?saltBlue:geode,cone,place(c.x,c.y+(m<aqEnd?3:1),c.z,0,PI,0,2+rng()*2,len,2+rng()*2),2,1);
 }
 /* insulated salt storage tanks, ring-lit, and transfer pipes */
 for(let m=Math.round(M.salt.s0)+30,n=0;m<M.hp1.s0-20;m+=58,n++){
  const s=VR_SM_A+m,k=n%2?1:-1,w=roadHalfWidth(s),c=P(s,k*(w+11),0);
  addGeo(tower,cyl,place(c.x,c.y-1,c.z,0,0,0,10,18,10),4,2);
  for(const h of [-6,1,8.2])addGeo(glowMat(0xff7a1f),new T.TorusGeometry(5.15,.18,6,40),place(c.x,c.y+h,c.z,0,PI/2));
  addGeo(gold,new T.SphereGeometry(5,24,10,0,TAU,0,PI/2),place(c.x,c.y+8,c.z,0,0,0,1,.55,1),4,1);
  beam(steel,P(s,k*(w+11),11),P(s+54,-k*(w+3),17.5),1);
 }
 for(let d=Math.round(M.salt.s0);d<M.hp1.s0;d+=10)for(const k of [-1,1]){
  const s=VR_SM_A+d;beam(steel,P(s,k*(roadHalfWidth(s)+3.4),-2),P(s+10,k*(roadHalfWidth(s+10)+3.4),-2),.9);
 }
 /* oasis palms on salt islands, waterfalls */
 const palmMap=vrTexCache.palm;
 const palmMat=new T.MeshLambertMaterial({map:palmMap,alphaTest:.4,side:T.DoubleSide,emissive:0x2a5040,emissiveMap:palmMap});
 const fallTex=canvasTexture(64,256,(c,w,h)=>{
  c.clearRect(0,0,w,h);
  for(let i=0;i<170;i++){c.fillStyle=`rgba(${150+rng()*105|0},255,245,${.12+rng()*.5})`;c.fillRect(rng()*w,rng()*h,1+rng()*3,18+rng()*60);}
 });
 fallTex.wrapS=fallTex.wrapT=T.RepeatWrapping;fx.flows.push({t:fallTex,v:-.7});
 const fallMat=new T.MeshBasicMaterial({map:fallTex,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
 for(let m=Math.round(saltEnd)+20,n=0;m<aqEnd-15;m+=26,n++){
  const s=VR_SM_A+m,k=n%2?1:-1,w=roadHalfWidth(s),c=P(s,k*(w+8+rng()*5),-6.6);
  addGeo(salt,new T.CylinderGeometry(3,4.4,1.8,12),place(c.x,c.y,c.z),3,1);
  if(palmMap)for(let i=0;i<3;i++)addGeo(palmMat,new T.PlaneGeometry(9,11),place(c.x,c.y+5.8,c.z,i*PI/3));
  if(n%3===0){const q=P(s,-k*(w+15),5);addGeo(fallMat,new T.PlaneGeometry(7,25),place(q.x,q.y,q.z,yaw(s)+PI/2),1,2);}
 }
 /* rising embers / spores */
 {
  const n=low?200:650,pos=new Float32Array(n*3);
  for(let i=0;i<n;i++){const s=VR_SM_A+lerp(vaultEnd,saltEnd,rng()),q=P(s,(rng()-.5)*40,-8+rng()*22);pos.set([q.x,q.y,q.z],i*3);}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(pos,3));
  const pts=new T.Points(g,new T.PointsMaterial({color:0xffa23c,size:.28,transparent:true,opacity:.9,depthWrite:false,blending:T.AdditiveBlending}));
  group.add(pts);fx.embers={pos,base:pos.slice(),g};
 }
 for(const [n,f,color] of [["vault",.5,0xff9a3a],["core",.4,0xff4a08],["aquifer",.5,0x30ffd8],["scarab2",.5,0x9b6bff]]){
  const light=new T.PointLight(color,n==="vault"?60:380,120,1.6);light.position.copy(P(vrSmAt(n,f),0,9));group.add(light);
 }

 /* ====================== SOLAR UPDRAFT TOWER ====================== */
 const spiralCentre=(name,lat)=>{const s=vrSmRange(name).s0+6,a=heading(s),p=P(s,0,0);return{x:p.x+cos(a)*lat,z:p.z+sin(a)*lat};};
 const chimney=(C,radius,top,bands)=>{
  const base=ground(C.x,C.z)-4,h=top-base;
  addGeo(tower,new T.CylinderGeometry(radius*.74,radius,h,low?32:56,1,true),place(C.x,base+h/2,C.z),Math.round(TAU*radius/34),h/34);
  for(let i=1;i<=bands;i++){
   const y=base+h*i/(bands+.35),r=lerp(radius,radius*.74,i/(bands+.35));
   addGeo(gold,new T.TorusGeometry(r+1,1.5,8,64),place(C.x,y,C.z,0,PI/2),24,1);
   addGeo(glowMat(0xffc463),new T.TorusGeometry(r+2.6,.35,6,80),place(C.x,y-2.4,C.z,0,PI/2));
  }
  addGeo(gold,new T.CylinderGeometry(radius*.95,radius*.72,12,40,1,true),place(C.x,top+5,C.z),12,1);
  for(let i=0;i<20;i++){const a=TAU*i/20;addGeo(steel,cone,place(C.x+cos(a)*radius*.84,top+24,C.z+sin(a)*radius*.84,0,0,0,3,28,3));}
  return base;
 };
 {
  const C=spiralCentre("spiral",-125);
  const base=chimney(C,52,330,6);
  /* greenhouse collector skirt and air-intake struts */
  const glass=new T.MeshStandardMaterial({color:0x9fd8ff,roughness:.05,metalness:.8,transparent:true,opacity:.4,side:T.DoubleSide,depthWrite:false});
  addGeo(glass,new T.CylinderGeometry(54,104,9,64,1,true),place(C.x,base+15,C.z));
  for(let i=0;i<36;i++){const a=TAU*i/36;beam(steel,V(C.x+cos(a)*104,base+2,C.z+sin(a)*104),V(C.x+cos(a)*52,base+20,C.z+sin(a)*52),.9);}
  /* cantilever arms carry the helix deck */
  for(let s=vrSmRange("spiral").s0+15;s<vrSmRange("spiral").s1-10;s+=46){
   const q=P(s,0,-3),a=Math.atan2(q.z-C.z,q.x-C.x);
   beam(steel,V(C.x+cos(a)*48,q.y-1,C.z+sin(a)*48),q,2.1);
   beam(gold,V(C.x+cos(a)*48,q.y-26,C.z+sin(a)*48),V(lerp(C.x,q.x,.93),q.y-1.5,lerp(C.z,q.z,.93)),1.1);
  }
  const turbine=new T.Group();turbine.position.set(C.x,345,C.z);
  for(let i=0;i<9;i++){const blade=new T.Mesh(new T.BoxGeometry(36,.8,6),steel);blade.position.set(cos(TAU*i/9)*19,0,sin(TAU*i/9)*19);blade.rotation.set(.35,-TAU*i/9,0,"YXZ");turbine.add(blade);}
  group.add(turbine);fx.spin.push({o:turbine,v:.5});
 }
 /* ====================== HELIOS BEACON (second spiral) ====================== */
 {
  const C=spiralCentre("zephyr",105);
  chimney(C,34,292,5);
  const core=addMesh(group,new T.SphereGeometry(17,32,20),new T.MeshBasicMaterial({color:0xffd58a,toneMapped:false}),C.x,345,C.z);
  const halo=new T.Group();halo.position.copy(core.position);
  for(const [r,tilt] of [[30,.25],[42,-.4],[55,.1]]){const o=new T.Mesh(new T.TorusGeometry(r,1,8,80),gold);o.rotation.set(PI/2+tilt,0,0);halo.add(o);}
  group.add(halo);fx.spin.push({o:halo,v:.22});
  for(let s=vrSmRange("zephyr").s0+15;s<vrSmRange("zephyr").s1-10;s+=46){
   const q=P(s,0,-3),a=Math.atan2(q.z-C.z,q.x-C.x);
   beam(steel,V(C.x+cos(a)*31,q.y-1,C.z+sin(a)*31),q,2);
  }
 }

 /* ====================== SUN GATES ====================== */
 const sunGate=(s,r)=>{
  const a=yaw(s),c=P(s,0,2.5),w=roadHalfWidth(s);
  addGeo(gold,new T.TorusGeometry(w+r,1.15,10,56),place(c.x,c.y,c.z,a),18,1);
  addGeo(glowMat(0xffd47a),new T.TorusGeometry(w+r-1.4,.18,6,64),place(c.x,c.y,c.z,a));
  for(let i=0;i<=12;i++){
   const g=-.25+(PI+.5)*i/12,R=w+r+3.6;
   addGeo(gold,cone,place(c.x+cos(a)*cos(g)*R,c.y+sin(g)*R,c.z-sin(a)*cos(g)*R,a,0,g-PI/2,1.7,i%2?4:6.5,.8));
  }
 };
 for(let s=vrSmRange("strato").s0+30;s<vrSmRange("sunx").s1;s+=82)if(!vrZoneAt(s))sunGate(s,4.6);
 sunGate(vrSmRange("fork").s1+6,3.4);sunGate(vrSmRange("return").s0+14,4);

 /* ====================== MIRAGE SKYBRIDGE PYLONS ====================== */
 {
  const r=vrSmRange("mirage",30,30);
  const tops=[];
  for(let s=r.s0;s<=r.s1;s+=145){
   const a=yaw(s),w=roadHalfWidth(s)+4,row=[];
   for(const k of [-1,1]){
    const deck=P(s,k*w,0),g=ground(deck.x,deck.z),crown=deck.y+58;
    addGeo(tower,cyl,place(deck.x,(g+crown)/2,deck.z,a,0,0,3.4,crown-g,3.4),2,(crown-g)/16);
    box(gold,deck.x,crown+2,deck.z,4.6,4,4.6,a);addGeo(glowMat(0x6fe6ff),octa,place(deck.x,crown+8,deck.z,0,0,0,3.4,7,3.4));
    row.push(V(deck.x,crown,deck.z));
   }
   const h=P(s,0,26);box(gold,h.x,h.y,h.z,2*w,2.2,2,a);
   const h2=P(s,0,-6);box(concrete,h2.x,h2.y,h2.z,2*w+4,3,3,a);
   tops.push({s,row});
  }
  for(const t of tops)for(const dir of [-1,1])for(let i=1;i<=5;i++){
   const s=t.s+dir*i*12.5;if(s<r.s0-26||s>r.s1+26)continue;
   for(let j=0;j<2;j++){const k=j?1:-1;beam(steel,t.row[j],P(s,k*(roadHalfWidth(s)+1.9),-.6),.22);}
  }
 }

 /* ====================== DECORATIVE HIGHWAY NETWORK ====================== */
 const lane=canvasTexture(256,256,(c,w,h)=>{
  c.fillStyle="#474340";c.fillRect(0,0,w,h);
  for(let i=0;i<2600;i++){const v=55+rng()*45|0;c.fillStyle=`rgb(${v+5},${v},${v-4})`;c.fillRect(rng()*w,rng()*h,2,2);}
  c.fillStyle="#f4d58a";c.fillRect(8,0,5,h);c.fillRect(w-13,0,5,h);
  c.fillStyle="#f2eee4";for(const x of [w*.33,w*.66])for(let y=0;y<h;y+=64)c.fillRect(x,y,4,34);
 });
 lane.wrapS=lane.wrapT=T.RepeatWrapping;
 const laneMat=new T.MeshStandardMaterial({map:lane,roughness:.75,metalness:.1,side:T.DoubleSide,emissive:0x2a1c10,emissiveIntensity:.35});
 const highway=(pts,{half=6.5,cars=8,color=0xffb347,speed=24}={})=>{
  const curve=new T.CatmullRomCurve3(pts,false,"centripetal"),len=curve.getLength(),n=Math.max(8,Math.ceil(len/9));
  let last=null,dist=0;
  for(let i=0;i<=n;i++){
   const u=i/n,p=curve.getPointAt(u),t=curve.getTangentAt(u),side=V(-t.z,0,t.x).normalize();
   const blocked=near(p.x,p.z,half+13,q=>q.y-p.y>-9&&q.y-p.y<11);
   const cur=blocked?null:{l:p.clone().addScaledVector(side,-half),r:p.clone().addScaledVector(side,half),p};
   if(cur&&last){
    const v0=dist/14,v1=(dist+len/n)/14;
    quad(laneMat,last.l,cur.l,cur.r,last.r,[0,v0],[0,v1],[1,v1],[1,v0]);
    for(const k of ["l","r"]){
     const a=last[k],b=cur[k],a1=a.clone().setY(a.y-1.9),b1=b.clone().setY(b.y-1.9);
     quad(concrete,a,b,b1,a1,[v0,1],[v1,1],[v1,.75],[v0,.75]);
     quad(edgeFor(color),a.clone().setY(a.y+.75),b.clone().setY(b.y+.75),b.clone().setY(b.y+.98),a.clone().setY(a.y+.98));
     quad(concrete,a,b,b.clone().setY(b.y+.72),a.clone().setY(a.y+.72));
    }
    quad(concrete,last.l.clone().setY(last.l.y-1.9),cur.l.clone().setY(cur.l.y-1.9),cur.r.clone().setY(cur.r.y-1.9),last.r.clone().setY(last.r.y-1.9));
    if(i%5===0){
     const g=ground(p.x,p.z),h=p.y-g;
     if(h>5&&!near(p.x,p.z,half+8,q=>q.y<p.y)){
      addGeo(concrete,cyl,place(p.x,g+h/2-1.5,p.z,0,0,0,2.6,h,2.6),2,h/10);
      box(concrete,p.x,p.y-2.5,p.z,half*1.7,1.4,2.4,Math.atan2(t.x,t.z));
     }
    }
   }
   last=cur;dist+=len/n;
  }
  fx.roads.push({curve,len,half,speed});
  for(let i=0;i<cars;i++)fx.cars.push({road:fx.roads.length-1,u:(i+rng()*.6)/cars,dir:i%2?1:-1,lane:half*.48,color:[0xe8e2d6,0x2ad9ff,0xffb02e,0xe0503a,0x2f3440][i%5]});
 };
 const companion=(from,to,lat,lift,opt)=>{
  const pts=[];
  for(let s=from;s<=to;s+=42){
   const a=heading(s),p=P(s,0,0),fade=vrSmoothstep(clamp(min(s-from,to-s)/150,0,1));
   pts.push(V(p.x+cos(a)*lat,max(ground(p.x+cos(a)*lat,p.z+sin(a)*lat)+4,p.y+lift*(.35+.65*fade)+3*sin(s*.011)),p.z+sin(a)*lat));
  }
  if(pts.length>2)highway(pts,opt);
 };
 const R=n=>vrSmRange(n);
 companion(R("strato").s0,R("sunx").s1,-40,-26,{color:0x35d9ff});
 companion(R("strato").s0,R("sunx").s1,34,17,{color:0xffb347,half:5.5});
 companion(R("mirage").s0,R("mirage").s1,-36,-20,{cars:12});
 companion(R("mirage").s0,R("mirage").s1,40,16,{color:0x35d9ff,cars:12});
 companion(R("mirage").s0,R("mirage").s1,66,-48,{color:0xff6a4a});
 companion(R("return").s0,R("return").s1,34,14,{cars:14});
 companion(R("return").s0,R("return").s1,-38,28,{color:0x35d9ff,cars:14});
 companion(R("return").s0+150,R("return").s1,-70,12,{color:0xff8ac0});
 companion(R("scarabz").s1,R("spiral").s0+60,40,22,{color:0xc58bff,half:5});
 companion(R("helio").s0,R("dive").s0+120,36,18,{half:5,cars:4});
 companion(R("sunx").s0-520,R("sunx").s0-260,-72,30,{half:5,cars:5,color:0xff8ac0});
 /* stacked expressways beside the original home straight: seen from the grid */
 for(const [lat,h,col] of [[-36,21,0x35d9ff],[-60,38,0xffb347]]){
  const pts=[];
  for(let s=L-620;s<=L+640;s+=60){const q=mod(s,L);if(vrSmIn(q))continue;const a=heading(q),p=P(q,0,0);pts.push(V(p.x+cos(a)*lat,h,p.z+sin(a)*lat));}
  /* the fork hides part of the original stationing, so bridge it in order */
  highway(pts,{color:col,cars:12});
 }
 /* overpasses and interchanges sweeping across the original lap, square in the racer's sightline */
 for(const [q,h,skew,col,span] of [[330,27,.18,0xffb347,210],[1480,29,-.3,0x35d9ff,190],[2480,33,.35,0xff8ac0,200],[3960,28,-.22,0xffb347,180],[4720,36,.25,0x35d9ff,200],[vrSmAt("helio",.5),24,.1,0xffb347,150],[vrSmAt("mirage",.5),34,.4,0xff8ac0,190],[vrSmAt("return",.28),30,-.35,0xffb347,180],[vrSmAt("return",.72),27,.3,0x35d9ff,180]]){
  const a=heading(q)+skew,c=P(q,0,0),pts=[];
  for(let i=-3;i<=3;i++){
   const t=i/3,off=t*span,bend=t*t*42*Math.sign(skew);
   pts.push(V(c.x+cos(a)*off+sin(a)*bend,c.y+h-7*t*t+(i%2)*1.5,c.z+sin(a)*off-cos(a)*bend));
  }
  highway(pts,{color:col,cars:7,half:6,speed:28});
 }
 /* outer ring expressways paralleling the original desert lap */
 for(const [from,to,lat,lift,col] of [[700,1900,-66,30,0xffb347],[2100,3300,-62,24,0x35d9ff],[3500,4600,-74,34,0xff8ac0]])companion(from,to,lat,lift,{color:col,cars:10,half:6});
 /* long diagonal expressways and a zigzag flyover over the whole district */
 const bb={x0:1e9,x1:-1e9,z0:1e9,z1:-1e9};
 for(let m=0;m<=E;m+=40){const p=point(VR_SM_A+m,0,0);bb.x0=min(bb.x0,p.x);bb.x1=max(bb.x1,p.x);bb.z0=min(bb.z0,p.z);bb.z1=max(bb.z1,p.z);}
 const at=(u,v,y)=>V(lerp(bb.x0,bb.x1,u),y,lerp(bb.z0,bb.z1,v));
 highway([at(-.25,.1,52),at(.15,.28,58),at(.45,.22,70),at(.7,.38,60),at(1.0,.3,52)],{half:8,cars:16,speed:30});
 highway([at(.05,1.15,120),at(.2,.8,132),at(.1,.55,146),at(.3,.3,138),at(.22,-.15,126)],{color:0x35d9ff,half:8,cars:14,speed:34});
 highway([at(-.2,.72,196),at(.2,.62,204),at(.4,.74,190),at(.6,.6,206),at(.8,.74,188),at(1.1,.64,196)],{color:0xff8ac0,cars:14,speed:38});

 /* ====================== SOLAR CITY SKYLINE ====================== */
 const roof=solid(0x8a6a4a,.5,.5),windowGlow=glowMat(0x7fe6ff);
 const building=(x,z,w,d,h,ry)=>{
  const g=ground(x,z)-3;
  let y=g,ww=w,dd=d;
  for(const part of [.56,.3,.14]){
   const ph=h*part;
   addGeo(facade,new T.BoxGeometry(ww,ph,dd),place(x,y+ph/2,z,ry),ww/30,ph/30);
   y+=ph;box(gold,x,y+.5,z,ww+1.4,1,dd+1.4,ry);
   ww*=.78;dd*=.78;
  }
  box(roof,x,y+2,z,ww,3,dd,ry);
  beam(steel,V(x,y+3,z),V(x,y+18,z),.8);box(windowGlow,x,y+18,z,1.4,1.4,1.4);
 };
 const towns=[];
 const tryTower=(x,z,h)=>{
  const w=16+rng()*18,d=16+rng()*18,r=Math.hypot(w,d)/2;
  if(near(x,z,r+26)||towns.some(t=>Math.hypot(t.x-x,t.z-z)<t.r+r+8))return false;
  if(fx.roads.some(rd=>{for(let i=0;i<=60;i++){const p=rd.curve.getPointAt(i/60);if((p.x-x)**2+(p.z-z)**2<(r+rd.half+6)**2)return true;}return false;}))return false;
  towns.push({x,z,r});building(x,z,w,d,h,rng()<.5?0:PI/7);return true;
 };
 {
  const want=low?40:96;
  for(const [name,count,lo,hi,near0,near1] of [["return",26,50,170,62,170],["mirage",18,90,230,90,210],["strato",8,90,190,85,180],["fork",8,30,80,60,160],["dune",10,40,130,60,150]]){
   let made=0;const r=vrSmRange(name);
   for(let i=0;i<320&&made<count&&towns.length<want;i++){
    const s=lerp(r.s0,r.s1,rng()),a=heading(s),p=P(s,0,0),lat=(rng()<.5?-1:1)*lerp(near0,near1,rng());
    if(tryTower(p.x+cos(a)*lat,p.z+sin(a)*lat,lerp(lo,hi,rng())))made++;
   }
  }
 }
 /* billboards with the event mural */
 for(const [n,f,k] of [["helio",.6,1],["strato",.4,-1],["mirage",.22,1],["mirage",.72,-1],["dune",.4,1],["return",.12,-1],["return",.42,1],["return",.7,-1],["home",.6,1]]){
  const s=vrSmAt(n,f),q=P(s,k*(roadHalfWidth(s)+14),9),a=yaw(s)-k*.45;
  addGeo(poster,new T.PlaneGeometry(20,11.25),place(q.x,q.y,q.z,a));
  box(gold,q.x-sin(a)*.4,q.y,q.z-cos(a)*.4,21.4,12.6,.5,a);
  const g=ground(q.x,q.z);beam(steel,V(q.x-sin(a),g,q.z-cos(a)),V(q.x-sin(a),q.y-5,q.z-cos(a)),1.4);
 }
 /* mesas, buttes and drive-through sandstone arches */
 {
  const mesa=new T.CylinderGeometry(.34,.55,1,18,10),mp=mesa.attributes.position;
  for(let i=0;i<mp.count;i++){
   const x=mp.getX(i),z=mp.getZ(i),y=mp.getY(i),a=Math.atan2(z,x),k=1+.16*cos(3*a)+.1*sin(7*a+y)+.07*sin(y*31);
   mp.setXYZ(i,x*k,y,z*k);
  }
  mesa.computeVertexNormals();
  let placed=0;
  for(let i=0;i<700&&placed<(low?20:52);i++){
   const x=lerp(bb.x0-260,bb.x1-60,rng()),z=lerp(bb.z0-240,bb.z1+240,rng()),r=22+rng()*46,h=30+rng()*80;
   if(near(x,z,r*1.4+18)||towns.some(t=>Math.hypot(t.x-x,t.z-z)<t.r+r))continue;
   addGeo(strata,mesa,place(x,ground(x,z)+h*.4,z,rng()*TAU,0,0,r*1.5,h,r*1.5),r/9,h/30);placed++;
  }
  const arch=(s,span)=>{
   const c=P(s,0,0),w=roadHalfWidth(s)+span,a=yaw(s),g=new T.TorusGeometry(w,3.6,12,32,PI),gp=g.attributes.position;
   for(let i=0;i<gp.count;i++){const x=gp.getX(i),y=gp.getY(i),z=gp.getZ(i),n=1+.07*sin(x*.9+y*.7)+.05*sin(z*2.3+x);gp.setXYZ(i,x*n,y*n,z*n*1.5);}
   g.computeVertexNormals();addGeo(strata,g,place(c.x,c.y-2,c.z,a),7,2);
  };
  arch(vrSmAt("helio",.4),4);arch(vrSmAt("scarab3",.5),4.5);arch(vrSmAt("dune",.8),4);
 }
 /* heliostat mirrors lining the cut, all turned to the updraft tower */
 {
  const pv=solid(0x3f6fd0,.12,.9,0x12285a,.35),frame=solid(0xd8d2c4,.4,.7);
  for(const n of ["fork","helio","dive","home"]){
   const r=vrSmRange(n);
   for(let s=r.s0+8;s<r.s1;s+=13)for(const k of [-1,1])for(let row=0;row<3;row++){
    const p=P(s,k*(roadHalfWidth(s)+20+row*11),0);
    if(near(p.x,p.z,15))continue;
    const g=ground(p.x,p.z),a=yaw(s)+PI/2;
    beam(steel,V(p.x,g,p.z),V(p.x,g+3,p.z),.35);
    box(pv,p.x,g+3.4,p.z,7,.16,4.6,a,.55*k);box(frame,p.x,g+3.26,p.z,7.3,.1,4.9,a,.55*k);
   }
  }
 }
 /* floating solar sails, airships and high cloud veils */
 {
  const sail=new T.MeshStandardMaterial({color:0x5c8fe8,roughness:.14,metalness:.85,emissive:0x16306a,emissiveIntensity:.5,side:T.DoubleSide});
  for(let i=0;i<(low?10:26);i++){
   const s=lerp(R("strato").s0,R("mirage").s1,rng()),a=heading(s),p=P(s,0,0),lat=(rng()<.5?-1:1)*(85+rng()*130);
   const o=new T.Group();o.position.set(p.x+cos(a)*lat,p.y+18+rng()*70,p.z+sin(a)*lat);
   const panel=new T.Mesh(new T.PlaneGeometry(22,13),sail);panel.rotation.set(-.9,rng()*TAU,0,"YXZ");o.add(panel);
   const rim=new T.Mesh(new T.TorusGeometry(12.8,.35,6,4),gold);rim.rotation.copy(panel.rotation);rim.scale.set(1.22,.72,1);rim.rotateZ(PI/4);o.add(rim);
   group.add(o);fx.bob.push({o,y:o.position.y,ph:rng()*TAU});
  }
  const puff=canvasTexture(128,64,(c,w,h)=>{
   for(let i=0;i<22;i++){const x=20+rng()*88,y=22+rng()*22,r=9+rng()*15,g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,"rgba(255,226,196,.34)");g.addColorStop(1,"rgba(255,226,196,0)");c.fillStyle=g;c.fillRect(0,0,w,h);}
  });
  const cm=new T.SpriteMaterial({map:puff,transparent:true,depthWrite:false,opacity:.7});
  for(let i=0;i<(low?20:60);i++){
   const o=new T.Sprite(cm);o.position.copy(at(rng()*1.3-.15,rng()*1.3-.15,125+rng()*35));
   if(near(o.position.x,o.position.z,60,q=>abs(q.y-o.position.y)<30))continue;
   o.scale.set(90+rng()*110,30+rng()*30,1);group.add(o);
  }
 }

 /* ====================== ASPHALT-STYLE TRACK OBJECTS ====================== */
 /* half-road barrel wedges */
 const wedge=glowMat(0x2fe6d0),wedge2=glowMat(0xff8a1f);
 for(const z of vrZones){
  if(z.kind!=="barrel")continue;
  let last=null;
  for(let i=0;i<=10;i++){
   const u=i/10,s=z.s0+z.len*u,w=roadHalfWidth(s),h=2.5*u*u;
   const c={i:P(s,z.side*1,.08+h*.12),o:P(s,z.side*(w-.8),.08+h),ib:P(s,z.side*1,0),ob:P(s,z.side*(w-.8),0)};
   if(last){quad(i%2?wedge:wedge2,last.i,last.o,c.o,c.i);quad(gold,last.ob,last.o,c.o,c.ob);quad(gold,last.ib,last.i,c.i,c.ib);}
   last=c;
  }
  quad(gold,last.ib,last.i,last.o,last.ob);
 }
 const fuse=root=>{
  const by=new Map();
  for(const m of root.children.slice()){
   m.updateMatrix();
   const g=(m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()).applyMatrix4(m.matrix);
   if(!by.has(m.material))by.set(m.material,[]);
   by.get(m.material).push(g);root.remove(m);
  }
  for(const [mat,list] of by){
   const g=new T.BufferGeometry();
   for(const [name,n] of [["position",3],["normal",3],["uv",2]]){
    const data=new Float32Array(list.reduce((a,x)=>a+x.attributes.position.count*n,0));
    let at=0;for(const x of list){data.set(x.attributes[name].array,at);at+=x.attributes.position.count*n;}
    g.setAttribute(name,new T.BufferAttribute(data,n));
   }
   addMesh(root,g,mat);
  }
 };
 /* solar haulers: slow traffic to weave through, near-miss for nitro */
 const hull=solid(0xe9e0cd,.35,.6),tank=vrSmMat("gold",{rough:.25,metal:.85,lit:.2}),glassM=solid(0x1d3550,.1,.9),tyre=solid(0x141414,.9,.1),lamp=glowMat(0xff3a2a);
 const hauler=(s,x,home,span)=>{
  const o=new T.Group();
  addMesh(o,new T.BoxGeometry(2.4,2.2,2.6),hull,0,1.85,-3.4);
  addMesh(o,new T.BoxGeometry(2.46,.8,.1),glassM,0,2.4,-4.72);
  const t=addMesh(o,new T.CylinderGeometry(1.25,1.25,6,20),tank,0,2.05,1.1);t.rotation.x=PI/2;
  addMesh(o,new T.BoxGeometry(2.2,.35,9),tyre,0,.85,0);
  for(const z of [-3.6,.4,2.2,3.8])for(const k of [-1,1]){const wh=addMesh(o,new T.CylinderGeometry(.56,.56,.45,14),tyre,k*1.15,.56,z);wh.rotation.z=PI/2;}
  for(const k of [-1,1])addMesh(o,new T.BoxGeometry(.42,.2,.08),lamp,k*.8,1.15,4.52);
  fuse(o);group.add(o);fx.haulers.push({o,s,x,home,span,half:4.6,cd:0,near:0,v:13+rng()*6});
 };
 for(const [a,b,x] of [[300,700,-4],[1700,2000,4],[3400,3850,-3.8],[vrSmAt("vault",0),vrSmAt("vault",1),4.4],[vrSmAt("aquifer",.5),vrSmAt("hp2",0),-4.4],[vrSmAt("strato",.5),vrSmAt("strato",1),-4.6],[vrSmAt("mirage",.25),vrSmAt("mirage",.6),4.6],[vrSmAt("mirage",.45),vrSmAt("mirage",.95),-4.6],[vrSmAt("return",.4),vrSmAt("return",.62),4.6],[vrSmAt("return",.08),vrSmAt("return",.3),-4.6]])
  hauler(a+(b-a)*.5,x,a,b-a);
 /* clay amphora stacks: smash for credits and nitro */
 const clay=vrSmMat("sandstone",{rough:.55,color:0xc2582c,lit:.18,glow:0xff7a3a,bump:.8}),potGeo=new T.LatheGeometry([[0,0],[.3,0],[.52,.4],[.55,.75],[.38,1.05],[.18,1.2],[.28,1.4]].map(([x,y])=>new T.Vector2(x,y)),14);
 for(const [n,f,x] of [["helio",.75,4],["vault",.52,-4.5],["core",.5,4.2],["aquifer",.4,-4],["sungate",.5,-4],["sunx",.8,4],["dune",.2,-4],["return",.55,0],["home",.75,3]]){
  const s=vrSmAt(n,f);if(vrZoneAt(s))continue;
  const o=new T.Group();
  for(const [px,py] of [[-1.1,0],[0,0],[1.1,0],[-.55,1.35],[.55,1.35],[0,2.7]]){addMesh(o,potGeo,clay,px,py,0);const band=addMesh(o,new T.TorusGeometry(.54,.05,6,20),gold,px,py+.72,0);band.rotation.x=PI/2;}
  fuse(o);o.position.copy(P(s,x,.05));o.rotation.y=yaw(s);group.add(o);fx.pots.push({o,s,x,alive:true});
 }
 /* yellow nitro canisters on risky lines */
 const nitroMat=glowMat(0xffd21a);
 for(const [n,f,x] of [["saltz",.5,-5.5],["scarabz",.5,5.5],["spiral",.55,-5.5],["mirage",.54,0],["zephyr",.72,5.5],["return",.93,-5.5]]){
  const s=vrSmAt(n,f),o=new T.Group();
  addMesh(o,new T.CylinderGeometry(.48,.48,1.5,18),nitroMat);addMesh(o,new T.TorusGeometry(.9,.08,8,32),nitroMat);
  o.position.copy(P(s,x,1.3));group.add(o);fx.gold.push({o,s,x,t:0});
 }

 /* ====================== SHORTCUTS ====================== */
 const make=(name,label,from,to,side,arc,color,bulge)=>{
  const w=roadHalfWidth(from),A=P(from,side*w*.62,.05),B=P(to,0,.05);
  const fa=P(from+8,side*w*.62,.05).sub(A).setY(0).normalize(),fb=P(to+8,0,.05).sub(B).setY(0).normalize();
  const reach=max(40,A.distanceTo(B)*.38),P1=A.clone().addScaledVector(fa,reach),P2=B.clone().addScaledVector(fb,-reach);
  P1.y=A.y+arc;P2.y=B.y+arc;
  for(const [q,h] of [[P1,from],[P2,to]]){const a=heading(h);q.x+=cos(a)*side*bulge;q.z+=sin(a)*side*bulge;}
  const curve=new T.CubicBezierCurve3(A,P1,P2,B);
  return{name,label,from,to,side,curve,color,len:curve.getLength(),skip:mod(to-from,track.length)};
 };
 fx.branches=[
  make("pipe","SALT PIPE CUT",vrSmAt("core",.72),vrSmAt("aquifer",.18),-1,6,0xff8a2a,0),
  make("sail","SUN-SAIL GLIDE",vrSmAt("sunx",.2),vrSmAt("mirage",.14),-1,18,0x6fe6ff,0),
  make("falcon","FALCON DIVE",vrSmAt("dune",.15),vrSmAt("return",.06),1,14,0xffd21a,0)
 ];
 for(const b of fx.branches){
  const glass=new T.MeshBasicMaterial({color:b.color,transparent:true,opacity:.26,side:T.DoubleSide,depthWrite:false});
  let last=null;
  for(let i=0;i<=56;i++){
   const u=i/56,p=b.curve.getPointAt(u),t=b.curve.getTangentAt(u),r=V(-t.z,0,t.x).normalize();
   const c={l:p.clone().addScaledVector(r,-3.2).add(V(0,-.12,0)),r:p.clone().addScaledVector(r,3.2).add(V(0,-.12,0))};
   if(last){
    quad(glass,last.l,c.l,c.r,last.r);
    for(const k of ["l","r"])quad(edgeFor(b.color),last[k],c[k],c[k].clone().setY(c[k].y+.3),last[k].clone().setY(last[k].y+.3));
   }
   if(i%8===4&&u>.1&&u<.9)addGeo(edgeFor(b.color),new T.TorusGeometry(5.4,.14,6,32),place(p.x,p.y+2.2,p.z,Math.atan2(t.x,t.z)));
   last=c;
  }
 }

 /* ---- flush every batch ---- */
 for(const g of batches.values()){
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(g.p,3));
  geo.setAttribute("uv",new T.Float32BufferAttribute(g.uv,2));
  geo.setIndex(g.i);geo.computeVertexNormals();geo.computeBoundingSphere();
  const mesh=addMesh(group,geo,g.mat);
  mesh.receiveShadow=!!g.mat.isMeshStandardMaterial;
  fx.cull.push({o:mesh,c:geo.boundingSphere.center,r:geo.boundingSphere.radius,far:g.mat.transparent?700:1250});
 }
 /* highway traffic, instanced */
 const carBody=new T.InstancedMesh(new T.BoxGeometry(2.2,1,4.6),solid(0xffffff,.3,.6),fx.cars.length);
 const carTop=new T.InstancedMesh(new T.BoxGeometry(1.8,.75,2.2),solid(0x1d2c40,.12,.9),fx.cars.length);
 const carLight=new T.InstancedMesh(new T.BoxGeometry(1.9,.18,4.72),glowMat(0xffe2a8),fx.cars.length);
 const color=new T.Color();
 fx.cars.forEach((c,i)=>carBody.setColorAt(i,color.set(c.color)));
 for(const m of [carBody,carTop,carLight]){m.frustumCulled=false;group.add(m);}
 fx.carMesh=[carBody,carTop,carLight];

 for(const z of vrZones)if(z.kind==="barrel")vrAddStuntSign({s0:z.s0-32},"BARREL ROLL",z.side>0?"HIT THE RIGHT RAMP  >>":"<<  HIT THE LEFT RAMP","#ffc14d");
 for(const b of fx.branches)vrAddStuntSign({s0:b.from-42},b.label,(b.side>0?"KEEP RIGHT  >>":"<<  KEEP LEFT")+"  ·  SHORTCUT","#"+b.color.toString(16).padStart(6,"0"));
 vrAddStuntSign({s0:VR_SM_A+14},"HELIOS PROTOCOL","SUNKEN TEMPLE  /  +260 M SKYWAY","#ffd27a");
 vrSmReset();
 vrSmUpdate(0);
}

/* --------------------------------- RUNTIME -------------------------------- */
function vrSmReset(){
 vrSmState.ride=null;vrSmState.used={};
 if(!vrSm)return;
 for(const p of vrSm.pots){p.alive=true;p.o.visible=true;}
 for(const g of vrSm.gold){g.t=0;g.o.visible=true;}
 for(const h of vrSm.haulers){h.s=h.home+h.span*.5;h.cd=0;h.near=0;}
}

function vrSmUpdate(dt){
 const fx=vrSm;
 if(!fx||!vrSmOn())return;
 fx.time+=dt;
 const t=fx.time,L=track.length;
 for(const f of fx.flows)f.t.offset.y=(t*f.v)%1;
 for(const o of fx.spin)o.o.rotation.y=t*o.v;
 for(const o of fx.bob)o.o.position.y=o.y+sin(t*.5+o.ph)*3;
 for(const h of fx.swing){h.x=sin(t*1.35+h.ph)*6.4;h.o.children.length&&(h.o.rotation.z=Math.asin(h.x/12.4));}
 for(const g of fx.gold)g.o.rotation.y=t*2.4;
 for(const h of fx.haulers){
  h.s+=h.v*dt;if(h.s>h.home+h.span)h.s=h.home;
  h.o.position.copy(point(h.s,h.x,.02));
  const p=point(h.s+2,h.x,.02);
  h.o.lookAt(2*h.o.position.x-p.x,2*h.o.position.y-p.y,2*h.o.position.z-p.z);
 }
 const[body,top,light]=fx.carMesh;
 fx.cars.forEach((c,i)=>{
  const r=fx.roads[c.road],u=mod(c.u+c.dir*t*r.speed/r.len,1),p=r.curve.getPointAt(u),tan=r.curve.getTangentAt(u);
  vrSmDummy.position.set(p.x-tan.z*c.lane*c.dir,p.y+.8,p.z+tan.x*c.lane*c.dir);
  vrSmDummy.rotation.set(-Math.asin(clamp(tan.y,-1,1)),Math.atan2(tan.x,tan.z),0,"YXZ");
  vrSmDummy.updateMatrix();body.setMatrixAt(i,vrSmDummy.matrix);
  vrSmDummy.position.y-=.22;vrSmDummy.updateMatrix();light.setMatrixAt(i,vrSmDummy.matrix);
  vrSmDummy.position.y+=1.05;vrSmDummy.updateMatrix();top.setMatrixAt(i,vrSmDummy.matrix);
 });
 for(const m of fx.carMesh)m.instanceMatrix.needsUpdate=true;
 if(fx.embers){
  const{pos,base,g}=fx.embers;
  for(let i=1;i<pos.length;i+=3)pos[i]=base[i]+mod(t*2.2+i*.37,16);
  g.attributes.position.needsUpdate=true;
 }
 /* distance culling keeps the draw budget close to the original lap */
 const eye=camera.position,seen=(p,far)=>(p.x-eye.x)**2+(p.z-eye.z)**2<far*far;
 for(const c of fx.cull)c.o.visible=seen(c.c,c.far+c.r);
 for(const h of fx.haulers)h.o.visible=seen(h.o.position,420);
 for(const p of fx.pots)p.o.visible=p.alive&&seen(p.o.position,380);
 for(const h of fx.swing)h.o.visible=seen(h.o.position,420);
 for(const o of fx.bob)o.o.visible=seen(o.o.position,800);
 if(!player)return;
 const s=state==="preview"?preview.s:player.s,d=vrSmD(s);
 /* long sight lines on the sky roads, tight ones in the cavern */
 const far=d>=0&&d>VR_SM.roof[0]+80&&d<VR_SM.roof[1]-80?600:1600;
 if(camera.far!==far){camera.far=far;camera.updateProjectionMatrix();}
 const name=d>=0?vrSmDistrictD(d):null;
 if(name&&state==="race"&&name[1]!==fx.district)announce(name[1],1.4,"#"+name[2].toString(16).padStart(6,"0"));
 fx.district=name?name[1]:"";
}
const vrSmDummy=new T.Object3D();

function vrSmFog(){
 if(!vrSmOn()||!scene.fog)return;
 const d=state!=="garage"&&player?vrSmD(state==="preview"?preview.s:player.s):-1;
 if(d<0){scene.fog.density*=.55;return;}
 const[r0,r1]=VR_SM.roof,under=vrSmoothstep(clamp(min(d-r0,r1-d)/90,0,1));
 const M=VR_SM.marks,col=d<M.salt.s0?0x1c0f06:d<M.aquifer.s0?0x5a1e08:d<M.scarab1.s0?0x063b3a:0x22103f;
 scene.fog.color.lerp(vrSmFogColor.setHex(col),under);
 scene.fog.density*=lerp(.24,d<M.salt.s0?.55:1.1,under);
}
const vrSmFogColor=new T.Color();

function vrSmBarrelLaunch(prevS,vf){
 if(player.air||vf<=14)return;
 for(const z of vrZones){
  if(z.kind!=="barrel")continue;
  const s=mod(player.s,track.length);
  if(mod(prevS,track.length)<z.s1&&s>=z.s1&&s<z.s1+12&&player.x*z.side>.6&&cos(player.yaw)>.35){
   player.air=true;player.airH=2.2;player.vy=clamp(vf*.2+5,10,15);
   player.airTime=0;player.airSpin=0;player.airRoll=0;player.airPitch=0;
   player.barrel=z.side;vrAlState.flat=0;
   announce("BARREL ROLL!",.8,"#ffc14d");beep(240,.2,.2,"sawtooth");
   return;
  }
 }
}

function vrSmAfter(dt){
 if(!vrSmOn()||!vrSm||state!=="race")return;
 const st=vrSmState,L=track.length,lap=Math.floor(player.s/L),lapS=mod(player.s,L);
 if(st.ride){
  const r=st.ride,b=r.b;
  r.u=min(1,r.u+max(34,player.v)*dt/b.len);
  player.s=r.base+b.skip*r.u;player.prevS=player.s;
  player.x=clamp(player.x,-2.6,2.6);player.prevX=player.x;r.x=player.x;
  player.air=false;player.fall=false;player.airH=0;player.vy=0;player.barrel=0;player.wreck=0;player.yaw=clamp(player.yaw,-.25,.25);
  if(r.u>=1){
   st.ride=null;player.x=0;player.prevX=0;player.yaw=0;snapCamera=true;
   vrAwardStunt(b.label,350,"#"+b.color.toString(16).padStart(6,"0"));
  }
  return;
 }
 if(!player.air&&!player.fall&&player.v>20){
  for(const b of vrSm.branches){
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
  if(vrAlState.shock>0){player.nitro=min(100,player.nitro+6);vrBurstAt(mod(h.s,L),h.x,0xffc14d,18,9);announce(smashed,.7,"#ffc14d");return true;}
  crash(.55);vrScalePlayerSpeed(.72);announce(label,.8,"#ff5b3a");beep(90,.26,.22,"square");
  return false;
 };
 for(const h of vrSm.haulers){
  h.cd=max(0,h.cd-dt);h.near=max(0,h.near-dt);
  const ds=vrWrapDelta(h.s,player.s,L),dx=abs(h.x-player.x);
  if(!h.cd&&abs(ds)<h.half+2&&dx<2.4&&player.airH<2.6){
   if(hit(h,"HAULER HIT!","HAULER SMASHED"))h.s=h.home;
  }else if(!h.near&&!h.cd&&abs(ds)<h.half+1.5&&dx>=2.4&&dx<4.4&&player.v>28){
   h.near=3;player.nitro=min(100,player.nitro+8);earnings+=10;vrRunStats.nearMisses++;
   announce("NEAR MISS  +NOS",.6,"#ffd45e");beep(700,.08,.07,"triangle");
  }
 }
 for(const h of vrSm.swing){
  h.cd=max(0,h.cd-dt);
  if(!h.cd&&abs(vrWrapDelta(h.s,player.s,L))<2.4&&abs(h.x-player.x)<2.4&&player.airH<2.8)hit(h,"SUN DISC HIT!","SUN DISC SHATTERED");
 }
 for(const p of vrSm.pots){
  if(!p.alive||player.airH>2||abs(vrWrapDelta(p.s,player.s,L))>2.6||abs(p.x-player.x)>2.4)continue;
  p.alive=false;p.o.visible=false;
  vrBurstAt(mod(p.s,L),p.x,0xe88a52,30,13);
  player.nitro=min(100,player.nitro+9);earnings+=25;
  if(!player.boost&&vrAlState.shock<=0)vrScalePlayerSpeed(.96);
  announce("AMPHORA HAVOC  +25 CR",.8,"#ffd45e");beep(170,.16,.18,"square");mix?.play('crash');
 }
 for(const g of vrSm.gold){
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
function vrSmPose(){
 const r=vrSmState.ride;
 if(!r||!vrSmOn()||!hero)return;
 const u=clamp(r.u,0,1),p=r.b.curve.getPointAt(u),t=r.b.curve.getTangentAt(u);
 p.addScaledVector(V(-t.z,0,t.x).normalize(),r.x||0);
 const base=point(player.s,r.x||0,0).clone(),f0=point(player.s+2,r.x||0,0).clone().sub(base).normalize();
 const rideY=hero.position.y-base.y;
 hero.position.copy(p).y+=clamp(rideY,-.2,.6);
 hero.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(f0,t));
 const flat=t.clone().setY(0).normalize();
 camera.position.copy(p).addScaledVector(flat,-8.4).add(V(0,3.3-t.y*5,0));
 camera.up.set(0,1,0);camera.lookAt(p.x+t.x*9,p.y+1+t.y*9,p.z+t.z*9);
}
