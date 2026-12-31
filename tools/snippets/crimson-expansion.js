/* ================= CRIMSON CANYON EXPANSION — CIRCUIT 03 =================
   The original canyon lap is untouched up to VR_CC.A. There the road forks off
   the home straight into two new districts and rejoins it at VR_CC.B:
     DEVIL'S THROAT DEEP  zigzag dive into a chasm, turquoise river, ghost mine
     THUNDERBIRD SKYWAY   stacked switchback highways, mesa spiral, condor jumps
   Every system reads the road through heading/elevation/grade/curvature/bank/
   width, so physics, AI, minimap and gear follow the new route automatically. */
const VR_CC_A=4330,VR_CC_B=4590,VR_CC_BASE=4650;
const VR_CC_FLOOR=-52,VR_CC_DEEP=-142;
const VR_CC_PIT={x0:150,x1:1262,z0:-452,z1:422};
let VR_CC=null,vrCc=null;

function vrCcOn(){return trackIndex===2&&!!VR_CC;}
/* Distance along the NEW lap -> excursion table offset, or -1. */
function vrCcD(s){
 if(!vrCcOn())return -1;
 const d=mod(s,track.length)-VR_CC_A;
 return d>=0&&d<VR_CC.E?d:-1;
}
function vrCcIn(s){return vrCcD(s)>=0;}
/* New-lap distance -> distance on the original compiled lap. */
function vrCcOrig(s){
 const q=mod(s,track.length);
 return q<VR_CC_A?q:q-VR_CC.E+(VR_CC_B-VR_CC_A);
}
function vrCcVal(d,key){
 const i=Math.floor(d),t=d-i,a=VR_CC.tab[i],b=VR_CC.tab[i+1]||a;
 return a[key]+(b[key]-a[key])*t;
}

/* Turtle commands: [name, length] straight, [name, length, degrees] arc
   (positive = right). Heading is relative to the home straight. */
function vrCcBuild(){
 VR_CC=null;
 const S=(n,len)=>({n,len,a:0}),R=(n,r,deg)=>({n,len:r*Math.abs(deg)*PI/180,a:deg*PI/180});
 const zig=(n,r,deg)=>[R(n,r,-deg),R(n,r,deg),R(n,r,deg),R(n,r,-deg)];
 const leg=(n,dir)=>[S(n+"a",130),...zig(n+"z",130,22*dir),S(n+"b",170)];
 const cmds=[
  R("fork",90,90),S("rim",50),
  ...zig("dive1",120,30),S("gorge",180),...zig("dive2",120,30),
  S("mine",220),R("minex",90,-90),
  ...leg("leg1",1),R("hp1",48,180),
  ...leg("leg2",-1),R("hp2",48,-180),
  ...leg("leg3",1),R("hp3",48,180),
  S("leg4",0),R("crown",70,90),
  S("summit",320),R("spiral",105,360),
  S("devil",290),...zig("sky",130,25),S("home",0),
  R("merge",90,90)
 ];
 const trace=()=>{
  let x=0,f=0,h=0;
  for(const c of cmds){
   const n=Math.max(1,Math.ceil(c.len));
   for(let i=0;i<n;i++){
    const m=h+c.a*(i+.5)/n,ds=c.len/n;
    x+=sin(m)*ds;f+=cos(m)*ds;
   }
   h+=c.a;
  }
  return{x,f};
 };
 /* Close the excursion: it must advance exactly B-A along the home straight.
    "home" runs sideways (heading -90), "leg4" runs backwards (heading 180). */
 const home=cmds.find(c=>c.n==="home"),leg4=cmds.find(c=>c.n==="leg4");
 const e=trace();
 home.len=Math.max(40,e.x);
 leg4.len=Math.max(40,e.f-(VR_CC_B-VR_CC_A));
 let total=0;
 const marks={};
 for(const c of cmds){
  c.s0=total;total+=c.len;c.s1=total;
  const m=marks[c.n];
  if(m){m.s1=c.s1;}else marks[c.n]={s0:c.s0,s1:c.s1};
 }
 const E=Math.round(total),k=total/E;
 for(const n in marks){marks[n].s0/=k;marks[n].s1/=k;}

 /* Altitude keys (metres relative to the home straight). */
 const keys=[[0,0]];
 const key=(n,y)=>keys.push([marks[n].s1,y]);
 key("fork",0);key("rim",-8);key("dive1",-55);key("gorge",-68);key("dive2",-108);
 keys.push([marks.mine.s1,-112]);
 key("minex",-106);key("leg1a",-92);key("leg1b",-52);key("hp1",-42);
 key("leg2b",30);key("hp2",42);key("leg3b",112);key("hp3",124);
 key("leg4",188);key("crown",200);key("summit",216);key("spiral",158);
 keys.push([marks.merge.s0,2]);
 keys.push([E,0]);
 const raw=new Float32Array(E+1);
 for(let m=0,i=0;m<=E;m++){
  while(i<keys.length-2&&m>keys[i+1][0])i++;
  const a=keys[i],b=keys[i+1];
  raw[m]=lerp(a[1],b[1],clamp((m-a[0])/(b[0]-a[0]),0,1));
 }
 const smoothArr=(src,w)=>{
  const out=new Float32Array(src.length),n=src.length-1;
  let sum=0;
  const at=i=>src[clamp(i,0,n)];
  for(let i=-w;i<=w;i++)sum+=at(i);
  for(let m=0;m<=n;m++){out[m]=sum/(2*w+1);sum+=at(m+w+1)-at(m-w);}
  return out;
 };
 const ys=smoothArr(smoothArr(raw,28),28);

 const hA=heading(VR_CC_A);
 const rawH=new Float32Array(E+1),rawK=new Float32Array(E+1);
 let ci=0,hBefore=0;
 for(let m=0;m<=E;m++){
  const s=m*k;
  while(ci<cmds.length-1&&s>cmds[ci].s1){hBefore+=cmds[ci].a;ci++;}
  const c=cmds[ci],u=c.len?clamp((s-c.s0)/c.len,0,1):0;
  rawH[m]=hA+hBefore+c.a*u;
  rawK[m]=c.len?c.a/c.len:0;
 }
 /* Ease corner entries so steering never snaps. */
 const hs=smoothArr(rawH,9),ks=smoothArr(rawK,9);
 const tab=[];
 for(let m=0;m<=E;m++){
  const end=min(m,E-m),ramp=vrSmoothstep(clamp(end/60,0,1));
  const mine=m>marks.mine.s0-30&&m<marks.mine.s1+30;
  tab.push({
   h:lerp(rawH[m],hs[m],vrSmoothstep(clamp(end/14,0,1))),
   k:ks[m],
   y:ys[m]*vrSmoothstep(clamp(end/40,0,1)),
   g:0,
   b:clamp(ks[m]*9,-.15,.15)*ramp,
   w:lerp(9,mine?10:11.2,ramp)
  });
 }
 for(let m=0;m<=E;m++){
  const a=tab[Math.max(0,m-1)],b=tab[Math.min(E,m+1)];
  tab[m].g=(b.y-a.y)/((m>0&&m<E)?2:1);
 }
 VR_CC={E,tab,marks,cmds,total:VR_CC_BASE-(VR_CC_B-VR_CC_A)+E};
 track.length=VR_CC.total;
}

function vrCcRange(name,pad0=0,pad1=0){
 const m=VR_CC.marks[name];
 return{s0:VR_CC_A+m.s0+pad0,s1:VR_CC_A+m.s1-pad1};
}
function vrCcZoneName(s){
 const d=vrCcD(s),M=VR_CC.marks;
 if(d<M.rim.s1)return "DEVIL'S FORK";
 if(d<M.gorge.s1)return "DEVIL'S THROAT";
 if(d<M.dive2.s1)return "TURQUOISE NARROWS";
 if(d<M.minex.s1)return "COPPER GHOST MINE";
 if(d<M.hp3.s1)return "THUNDERBIRD SWITCHBACKS";
 if(d<M.summit.s1)return "CONDOR SUMMIT";
 if(d<M.spiral.s1)return "EAGLE'S NEST SPIRAL";
 return "SKYFALL MESA RUN";
}

/* Stunts: full-width launch ramps, Asphalt-style half-road barrel ramps and
   one barrel-roll corkscrew deck. */
function vrCcPlanStunts(){
 const ramp=(name,lead,height,roomEnd,top=150)=>{
  const r=vrCcRange(name),s0=r.s0+lead,s1=s0+44,room=(roomEnd??r.s1)-s1-12;
  const t=room/top,vy=Math.min(24,13*t-height/t);
  if(vy<8)return;
  const tf=(vy+Math.sqrt(vy*vy+52*height))/26;
  vrZones.push({kind:"ramp",s0,s1,len:44,height,vyMax:vy,land:s1+top*tf+10});
 };
 const barrel=(name,lead,side)=>{
  const s0=vrCcRange(name).s0+lead;
  vrZones.push({kind:"barrel",s0,s1:s0+14,len:14,side,land:s0+110});
 };
 ramp("gorge",6,2.6,undefined,110);
 ramp("summit",24,6.2);
 const home=vrCcRange("home");
 const c0=vrCcRange("devil",40).s0;
 vrZones.push({kind:"corkscrew",s0:c0,s1:c0+150,len:150,dir:1,helixA:-1,lift:12,maxBank:24,narrow:.86,narrowSpan:24});
 ramp("home",70,5.4,home.s1);
 barrel("leg1b",55,1);
 barrel("leg2b",55,-1);
 barrel("leg3b",55,1);
 barrel("mine",-110,-1);
}
function vrCcPlanSplit(){
 const r=vrCcRange("spiral",170,170);
 vrSplits.push({kind:"split",s0:r.s0,s1:r.s1,len:r.s1-r.s0,extra:4.2,side:1,shortcut:true});
}
function vrCcPlanGear(){
 const push=(type,s,x,extra)=>vrGear.push({type,s,x,cd:0,active:true,alive:true,timer:0,...extra});
 const at=(name,f)=>{const r=vrCcRange(name);return lerp(r.s0,r.s1,f);};
 const free=s=>!vrZoneAt(s)&&!vrSplitAt(s);
 for(const [n,f,x] of [["rim",.5,0],["gorge",.86,3],["mine",.2,0],["leg1a",.3,-4],["leg2a",.3,4],["leg3a",.3,-4],["leg4",.35,0],["crown",.9,0],["home",.93,-3]]){
  const s=at(n,f);if(free(s))push("pad",s,x,{w:6.4});
 }
 for(const [n,f,x] of [["dive1",.5,3],["dive2",.5,-3],["mine",.6,2.5],["hp1",.5,-3],["hp2",.5,3],["hp3",.5,-3],["spiral",.15,-3],["spiral",.85,3],["sky",.5,0]]){
  const s=at(n,f);if(free(s))push("nitro",s,x,{});
 }
 for(const [n,f,x] of [["leg4",.75,3],["home",.9,3]]){
  const s=at(n,f);if(free(s))push("smash",s,x,{w:3.5});
 }
}

/* ------------------------------ SCENERY ------------------------------ */

function vrCcBuildWorld(kit){
 const{mesa,rock,earth,sand}=kit;
 const rng=seeded(90331),E=VR_CC.E,M=VR_CC.marks,low=quality===1;
 const group=new T.Group();world.add(group);
 const fx=vrCc={group,trucks:[],balloons:[],condors:[],train:[],river:null,district:"",time:0};

 /* Route samples for clearance tests. */
 const road=[];
 for(let s=0;s<track.length;s+=5){
  const p=point(s,0,0);road.push({x:p.x,y:p.y,z:p.z,s});
 }
 const hits=(x,z,r,lowY=-1e9,highY=1e9)=>road.some(p=>p.y>lowY&&p.y<highY&&(p.x-x)**2+(p.z-z)**2<r*r);
 const groundAt=(x,z)=>x>VR_CC_PIT.x0&&x<VR_CC_PIT.x1&&z>VR_CC_PIT.z0&&z<VR_CC_PIT.z1?VR_CC_DEEP:VR_CC_FLOOR;

 /* Geometry batcher with vertex colour + metric UVs. */
 const batch=()=>({p:[],uv:[],c:[],idx:[]});
 const vert=(g,v,u,w,col)=>{g.p.push(v.x,v.y,v.z);g.uv.push(u,w);g.c.push(col[0],col[1],col[2]);return g.p.length/3-1;};
 const quad=(g,a,b,c,d,col,uv=8)=>{
  const i=vert(g,a,0,0,col);vert(g,b,a.distanceTo(b)/uv,0,col);
  vert(g,c,a.distanceTo(b)/uv,b.distanceTo(c)/uv,col);vert(g,d,0,a.distanceTo(d)/uv,col);
  g.idx.push(i,i+1,i+2,i,i+2,i+3);
 };
 const flush=(g,mat,cast=false)=>{
  if(!g.idx.length)return null;
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(g.p,3));
  geo.setAttribute("uv",new T.Float32BufferAttribute(g.uv,2));
  geo.setAttribute("color",new T.Float32BufferAttribute(g.c,3));
  geo.setIndex(g.idx);geo.computeVertexNormals();
  const mesh=addMesh(group,geo,mat);mesh.receiveShadow=true;mesh.castShadow=cast;return mesh;
 };
 const cube=new T.BoxGeometry();
 const flat=(color,rough=.85,metal=.08)=>standard(color,rough,metal);
 const boxes=(mat,list,cast=false)=>{
  if(!list.length)return null;
  const mesh=instances(cube,mat,list,cast);group.add(mesh);return mesh;
 };
 const beam=(list,a,b,w,color)=>{
  const d=b.clone().sub(a),h=d.length();if(h<.1)return;
  const e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),"YXZ");
  list.push({x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:(a.z+b.z)/2,rx:e.x,ry:e.y,rz:e.z,w,h,d:w,color});
 };
 const timber=[],steel=[],paint=[];

 /* ---- Fork plateau: the ground under the split from the home straight ---- */
 {
  const g=batch(),N=56,cx=20,cz=196,ring=[];
  for(let i=0;i<=N;i++){
   const t=TAU*i/N,j=1+.09*sin(5*t)+.05*sin(11*t+2);
   ring.push({x:cx+cos(t)*118*j,z:cz+sin(t)*150*j});
  }
  for(let i=0;i<N;i++){
   const a=ring[i],b=ring[i+1],top=-9.5;
   const mid=V(cx,top,cz),A=V(a.x,top,a.z),B=V(b.x,top,b.z);
   quad(g,mid,B,A,mid,[.86,.66,.52],14);
   const rows=[[top,1,.95],[-20,1.03,.7],[-23,1.08,.9],[-38,1.1,.62],[VR_CC_FLOOR-1,1.2,.8]];
   for(let r=0;r<rows.length-1;r++){
    const [y0,k0,f]=rows[r],[y1,k1]=rows[r+1];
    const q=(p,y,k)=>V(cx+(p.x-cx)*k,y,cz+(p.z-cz)*k);
    quad(g,q(a,y0,k0),q(b,y0,k0),q(b,y1,k1),q(a,y1,k1),[f,f*.72,f*.58]);
   }
  }
  flush(g,rock,true);
 }

 /* ---- The great chasm: strata walls, sand bed and turquoise river ---- */
 {
  const P=VR_CC_PIT,wall=batch(),per=[];
  const side=(ax,az,bx,bz,nx,nz)=>{
   const len=Math.hypot(bx-ax,bz-az),n=Math.ceil(len/(low?26:15));
   for(let i=0;i<n;i++){const u=i/n;per.push({x:lerp(ax,bx,u),z:lerp(az,bz,u),nx,nz});}
  };
  side(P.x0,P.z0,P.x1,P.z0,0,1);side(P.x1,P.z0,P.x1,P.z1,-1,0);
  side(P.x1,P.z1,P.x0,P.z1,0,-1);side(P.x0,P.z1,P.x0,P.z0,1,0);
  /* profile rows: [height, inward step, tint] */
  const rows=[[VR_CC_FLOOR+.2,0,1],[-60,5,.9],[-64,2,.62],[-82,8,.98],[-86,5,.68],[-104,13,.86],[-110,9,1.05],[-126,17,.7],[-132,14,.92],[VR_CC_DEEP-1,28,.66]];
  const at=(i,r)=>{
   const p=per[i%per.length],[y,inset,f]=rows[r];
   const n=r?inset+5*sin(i*1.7+r*.6)+3.5*sin(i*.53+r*2.1)+2*sin(i*4.1):0;
   return{v:V(p.x+p.nx*n,y+(r&&r<rows.length-1?1.6*sin(i*.37):0),p.z+p.nz*n),f:f*(.9+.1*sin(i*2.3+r))};
  };
  for(let i=0;i<per.length;i++)for(let r=0;r<rows.length-1;r++){
   const a=at(i,r),b=at(i+1,r),c=at(i+1,r+1),d=at(i,r+1);
   quad(wall,a.v,b.v,c.v,d.v,[a.f,a.f*.7,a.f*.55],12);
  }
  flush(wall,rock,true);
  const bed=addMesh(group,new T.PlaneGeometry(P.x1-P.x0,P.z1-P.z0),new T.MeshStandardMaterial({map:sand,color:0xc08a68,roughness:1}),(P.x0+P.x1)/2,VR_CC_DEEP,(P.z0+P.z1)/2);
  bed.rotation.x=-PI/2;
  /* river ripples */
  const tex=canvasTexture(128,512,(c,w,h)=>{
   c.fillStyle="#119c9a";c.fillRect(0,0,w,h);
   for(let i=0;i<260;i++){
    c.fillStyle=i%3?"rgba(150,255,235,.35)":"rgba(0,70,90,.35)";
    c.fillRect(rng()*w,rng()*h,4+rng()*26,2);
   }
  });
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  const water=new T.MeshStandardMaterial({map:tex,roughness:.16,metalness:.35,emissive:0x06423f,emissiveIntensity:.55});
  const flow=(pts,w)=>{
   const curve=new T.CatmullRomCurve3(pts.map(([x,z])=>V(x,VR_CC_DEEP+.8,z))),g=batch(),n=160,len=curve.getLength();
   const edge=batch();
   for(let i=0;i<=n;i++){
    const u=i/n,p=curve.getPointAt(u),t=curve.getTangentAt(u),r=V(-t.z,0,t.x).normalize(),hw=w*(1+.3*sin(u*23));
    for(const k of [-1,1]){vert(g,p.clone().addScaledVector(r,k*hw),k<0?0:1,u*len/60,[1,1,1]);vert(edge,p.clone().addScaledVector(r,k*(hw+4)).setY(VR_CC_DEEP+.4),0,u*len/9,[1.25,1.02,.8]);}
    if(i){const j=i*2;g.idx.push(j-2,j-1,j,j-1,j+1,j);edge.idx.push(j-2,j-1,j,j-1,j+1,j);}
   }
   flush(edge,earth);const m=flush(g,water);if(m)m.material.side=T.DoubleSide;
  };
  flow([[P.x0+20,300],[330,190],[500,292],[700,180],[880,262],[1000,120],[1070,-90],[1150,-220],[1110,-340],[1180,P.z0+30]],19);
  flow([[520,P.z0+30],[600,-260],[500,-90],[760,30],[1000,120]],10);
  fx.river=tex;
  /* hoodoos and buttes rising from the bed */
  const rocks=batch();
  let placed=0;
  for(let i=0;i<900&&placed<(low?18:40);i++){
   const r=9+rng()*24,x=lerp(P.x0+40,P.x1-40,rng()),z=lerp(P.z0+40,P.z1-40,rng());
   const h=r*(1.2+rng()*2.2),top=VR_CC_DEEP+h;
   /* may stand below a deck with clear air, never through one */
   if(road.some(p=>(p.x-x)**2+(p.z-z)**2<(r*1.45+15)**2&&p.y<top+14))continue;
   mesa(rocks,{x,y:VR_CC_DEEP+h*.34+3,z},r,h,rng()*TAU);placed++;
  }
  flush(rocks,rock,true);
  /* cottonwood-green river brush */
  const bush=[],bg=new T.IcosahedronGeometry(1,0);
  for(let i=0;i<(low?150:420);i++){
   const x=lerp(P.x0+25,P.x1-25,rng()),z=lerp(P.z0+25,P.z1-25,rng()),s=1+rng()*3.4;
   bush.push({x,y:VR_CC_DEEP+s*.5,z,w:s,h:s*.8,d:s,ry:rng()*TAU,color:rng()<.6?0x6f8f3e:0x9a8a3c});
  }
  group.add(instances(bg,flat(0xffffff,1,0),bush));
 }

 /* ---- Skyway deck, fascia, hazard lips and timber/steel trestles ---- */
 {
  const deck=batch(),glow=batch(),n=3;
  for(let d=0;d<E;d+=n){
   const s=VR_CC_A+d,s2=VR_CC_A+min(E,d+n);
   const w=roadHalfWidth(s)+1.7,w2=roadHalfWidth(s2)+1.7;
   const L0=point(s,-w,-.75),R0=point(s,w,-.75),L1=point(s2,-w2,-.75),R1=point(s2,w2,-.75);
   const Lb=point(s,-w+1,-2.5),Rb=point(s,w-1,-2.5),Lb1=point(s2,-w2+1,-2.5),Rb1=point(s2,w2-1,-2.5);
   const band=d%24<12?[.95,.62,.45]:[.82,.5,.37];
   quad(deck,L0,R0,R1,L1,[.7,.52,.42]);
   quad(deck,L0,L1,Lb1,Lb,band);quad(deck,R1,R0,Rb,Rb1,band);
   quad(deck,Lb,Lb1,Rb1,Rb,[.5,.34,.28]);
   for(const k of [-1,1]){
    const a=point(s,k*(w+.03),-.9),b=point(s2,k*(w2+.03),-.9),c=point(s2,k*(w2+.03),-1.3),e=point(s,k*(w+.03),-1.3);
    quad(glow,a,b,c,e,d%18<9?[1,.62,.2]:[.1,.75,.72]);
   }
  }
  flush(deck,rock,true);
  const gm=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  flush(glow,gm);

  for(let d=40;d<E-40;d+=low?52:40){
   const s=VR_CC_A+d;
   if(d>M.mine.s0-20&&d<M.mine.s1+20)continue;
   if(vrZoneAt(s)?.kind==="corkscrew")continue;
   const w=roadHalfWidth(s)-.5,top=point(s,0,-2.4),base=groundAt(top.x,top.z);
   const h=top.y-base;if(h<5)continue;
   /* a lower highway passing underneath keeps its full clearance */
   const spread=w+h*.06;
   if(road.some(p=>abs(p.s-s)>60&&p.y<top.y-3&&(p.x-top.x)**2+(p.z-top.z)**2<(spread+14)**2))continue;
   const a=heading(s),rx=cos(a),rz=sin(a),list=h>70?steel:timber,col=h>70?0xb4532f:0x8a5a3a;
   const leg=(k,y)=>{const o=lerp(w,spread,clamp((top.y-y)/h,0,1))*k;return V(top.x+rx*o,y,top.z+rz*o);};
   for(const k of [-1,1])beam(list,leg(k,top.y),leg(k,base),h>70?1.5:1,col);
   for(let y=top.y;y>base+2;y-=18){
    const y2=max(base,y-18);
    beam(list,leg(-1,y),leg(1,y),.7,col);
    beam(list,leg(-1,y),leg(1,y2),.45,col);beam(list,leg(1,y),leg(-1,y2),.45,col);
   }
  }
  /* chevron boards on the outside of every hairpin */
  for(const n of ["fork","hp1","hp2","hp3","crown","merge","minex"]){
   const r=vrCcRange(n);
   for(let s=r.s0+4;s<r.s1;s+=11){
    const side=curvature(s)>0?-1:1,w=roadHalfWidth(s),p=point(s,side*(w+1.45),1.9),a=-heading(s);
    paint.push({x:p.x,y:p.y,z:p.z,ry:a,w:.3,h:1.5,d:5,color:0xff8a1f});
    paint.push({x:p.x-side*.05*cos(a),y:p.y,z:p.z+side*.05*sin(a),ry:a,w:.34,h:.5,d:3.4,color:0xfff3d8});
    const q=point(s,side*(w+1.45),.6);
    timber.push({x:q.x,y:q.y,z:q.z,ry:a,w:.3,h:1.6,d:.3,color:0x5d3d29});
   }
  }
 }

 /* ---- Drive-through natural arches ---- */
 {
  const arches=batch();
  const arch=(s,thick,span)=>{
   const w=roadHalfWidth(s)+span,a=heading(s),c=point(s,0,0),rx=cos(a),rz=sin(a),N=34,K=9,base=arches.p.length/3;
   for(let i=0;i<=N;i++){
    const t=PI*i/N,cx=-cos(t),cy=sin(t);
    for(let j=0;j<=K;j++){
     const u=TAU*j/K,r=thick*(1+.28*sin(i*1.9+j)+.18*sin(i*.7+j*3)+.55*abs(cos(t))**3);
     const out=w+thick*.9+cos(u)*r,x=cx*out,y=cy*(out*1.02)-3+(i===0||i===N?-9:0),z=sin(u)*r*1.15;
     const f=.95-.3*(Math.floor((y+40)/3.2)%2)*.6+.08*sin(i+j);
     vert(arches,V(c.x+rx*x+sin(a)*z,c.y+y,c.z+rz*x-cos(a)*z),i*.4,y/10,[f,f*.68,f*.52]);
     if(i&&j){const k=base+i*(K+1)+j;arches.idx.push(k-K-2,k-K-1,k,k-K-2,k,k-1);}
    }
   }
  };
  const at=(n,f)=>{const r=vrCcRange(n);return lerp(r.s0,r.s1,f);};
  arch(at("rim",.6),3.6,4);arch(at("dive1",.95),3,5);
  arch(at("leg2a",.55),3.4,4.5);arch(at("leg4",.55),3.8,5);
  arch(at("crown",.5),2.8,5);arch(at("sky",.9),3.4,4.5);
  flush(arches,rock,true);
 }

 /* ---- Copper Ghost Mine: a rock spur bored through above the river ---- */
 {
  const r=vrCcRange("mine",6,6),shell=batch(),crystals=[],lamps=[],K=14;
  const ring=(s,rad,rough,seed)=>{
   const a=heading(s),c=point(s,0,0),out=[];
   for(let j=0;j<=K;j++){
    const t=PI*(-.04+1.08*j/K),n=1+rough*(sin(j*2.7+seed)+.6*sin(j*5.3+seed*1.7));
    const x=-cos(t)*rad*n,y=sin(t)*rad*n*.84-.9;
    out.push(V(c.x+cos(a)*x,c.y+y,c.z+sin(a)*x));
   }
   return out;
  };
  const steps=Math.ceil((r.s1-r.s0)/9);
  let pi=null,po=null;
  for(let i=0;i<=steps;i++){
   const s=lerp(r.s0,r.s1,i/steps),end=i===0||i===steps;
   const inner=ring(s,15.5,.035,i*1.3),outer=ring(s,end?24:28+9*sin(PI*i/steps),end?.05:.14,i*.9);
   for(let j=0;j<K;j++){
    if(pi){
     const f=.5+.14*sin(i*2+j*1.7);
     quad(shell,pi[j],inner[j],inner[j+1],pi[j+1],[f,f*.66,f*.52]);
     const g=.92-.28*((j>>1)%2)+.08*sin(i+j);
     quad(shell,po[j],po[j+1],outer[j+1],outer[j],[g,g*.69,g*.54],12);
    }
    if(end)quad(shell,inner[j],inner[j+1],outer[j+1],outer[j],[.85,.55,.4]);
   }
   pi=inner;po=outer;
  }
  flush(shell,rock,true);
  /* the spur stands on a solid pedestal down to the river bed */
  const ped=batch();
  for(let i=0;i<steps;i++){
   const s=lerp(r.s0,r.s1,i/steps),s2=lerp(r.s0,r.s1,(i+1)/steps);
   for(const k of [-1,1]){
    const a=point(s,k*24,-.9),b=point(s2,k*24,-.9),c=point(s2,k*36,0),d=point(s,k*36,0);
    c.y=d.y=VR_CC_DEEP;quad(ped,a,b,c,d,[.74,.5,.38],12);
    quad(ped,point(s,0,-2.6),point(s2,0,-2.6),b,a,[.6,.42,.32]);
   }
  }
  flush(ped,rock,true);
  for(let s=r.s0+4;s<r.s1-3;s+=13){
   const w=roadHalfWidth(s)+2.3,a=-heading(s);
   for(const k of [-1,1])beam(timber,point(s,k*w,-.6),point(s,k*(w-.7),8.6),.75,0x7a4b2c);
   beam(timber,point(s,-w+.4,8.6),point(s,w-.4,8.6),.85,0x8c5a34);
   const l=point(s,0,7.7);
   lamps.push({x:l.x,y:l.y,z:l.z,ry:a,w:.7,h:.55,d:.7,color:0xffc46b});
   for(const k of [-1,1]){
    const q=point(s+6,k*(w+1.1),.4+rng()*5);
    for(let j=0;j<4;j++)crystals.push({x:q.x+(rng()-.5)*2,y:q.y+(rng()-.5)*2,z:q.z+(rng()-.5)*2,w:.3+rng()*.35,h:.9+rng()*1.5,d:.3+rng()*.35,rz:(rng()-.5)*1.6,rx:(rng()-.5)*1.6,color:j%3?0x35f2d2:0xffa84a});
   }
  }
  group.add(instances(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffffff}),crystals));
  boxes(new T.MeshBasicMaterial({color:0xffffff}),lamps);
  for(const f of [.2,.5,.8]){
   const light=new T.PointLight(f===.5?0x4fe8d0:0xffa352,320,70,2);
   light.position.copy(point(lerp(r.s0,r.s1,f),0,7));group.add(light);
  }
 }

 /* ---- Eagle's Nest: the colossal butte the summit spiral wraps around ---- */
 {
  const r=vrCcRange("spiral"),c={x:0,z:0};
  let n=0;
  for(let s=r.s0;s<r.s1;s+=10){const p=point(s);c.x+=p.x;c.z+=p.z;n++;}
  c.x/=n;c.z/=n;
  const g=batch(),base=groundAt(c.x,c.z),h=232-base;
  mesa(g,{x:c.x,y:base+h*.34+3,z:c.z},54,h,1.7);
  flush(g,rock,true);
  const top=base+h;
  for(const k of [-1,1])beam(steel,V(c.x+k*7,top-8,c.z),V(c.x,top+22,c.z),1.3,0xb4532f);
  paint.push({x:c.x,y:top+23,z:c.z,w:2.4,h:2.4,d:2.4,color:0xff5a2a});
 }

 /* ---- Outer monuments east of the chasm ---- */
 {
  const g=batch();
  let placed=0;
  for(let i=0;i<700&&placed<(low?16:34);i++){
   const x=lerp(1340,2050,rng()),z=lerp(-1000,900,rng()),r=24+rng()*52,h=r*(1.1+rng()*2.1);
   if(hits(x,z,r*1.4+90))continue;
   mesa(g,{x,y:VR_CC_FLOOR+h*.34+2,z},r,h,rng()*TAU);placed++;
  }
  for(const [x,z] of [[300,-700],[560,-820],[900,-690],[380,720],[800,650],[1180,760]]){
   if(!hits(x,z,100))mesa(g,{x,y:VR_CC_FLOOR+40,z},38+rng()*24,90+rng()*80,rng()*TAU);
  }
  flush(g,rock,true);
 }

 /* ---- Multiple highways, all visible from the racing line ---- */
 {
  const hwDeck=batch(),hwPaint=batch(),piers=[];
  const colors=[0xd8422b,0xf2b134,0x1fa6a0,0xf4ead8,0x2f5fb8,0x7b3f98];
  const highway=(pts,width,trucks,speed,every=8)=>{
   const curve=new T.CatmullRomCurve3(pts.map(p=>V(p[0],p[1],p[2])),false,"centripetal");
   const len=curve.getLength(),n=Math.ceil(len/9);
   let prev=null;
   for(let i=0;i<=n;i++){
    const u=i/n,p=curve.getPointAt(u),t=curve.getTangentAt(u),r=V(-t.z,0,t.x).normalize();
    const at=(k,dy=0)=>p.clone().addScaledVector(r,k).add(V(0,dy,0));
    const cur=[at(-width),at(width),at(-width,-2.2),at(width,-2.2),at(-width,1.1),at(width,1.1),at(-.25,.06),at(.25,.06)];
    if(prev){
     quad(hwDeck,prev[0],prev[1],cur[1],cur[0],[.3,.26,.25]);
     quad(hwDeck,prev[0],cur[0],cur[2],prev[2],[.88,.6,.45]);quad(hwDeck,prev[1],cur[1],cur[3],prev[3],[.88,.6,.45]);
     quad(hwDeck,prev[2],cur[2],cur[3],prev[3],[.55,.38,.3]);
     quad(hwPaint,prev[0],cur[0],cur[4],prev[4],[.93,.86,.74]);quad(hwPaint,prev[1],cur[1],cur[5],prev[5],[.93,.86,.74]);
     if(i%3)quad(hwPaint,prev[6],prev[7],cur[7],cur[6],[1,.75,.15]);
    }
    prev=cur;
    if(i%every===2){
     const base=groundAt(p.x,p.z),h=p.y-base-2;
     if(h>3&&!hits(p.x,p.z,19,-1e9,p.y+6))piers.push({x:p.x,y:base+h/2,z:p.z,ry:Math.atan2(t.x,t.z),w:width*1.05,h,d:6,color:0x9c5c41});
     if(h>3&&!hits(p.x,p.z,19,-1e9,p.y+6))piers.push({x:p.x,y:p.y-3.2,z:p.z,ry:Math.atan2(t.x,t.z),w:width*2.3,h:2.2,d:8,color:0xb87352});
    }
   }
   for(let i=0;i<trucks;i++){
    const dir=i%2?1:-1;
    fx.trucks.push({curve,len,u:rng(),v:dir*speed*(.85+rng()*.3),lane:dir*width*.5,color:colors[(fx.trucks.length*5)%colors.length]});
   }
  };
  /* north interstate high above the floor, running past the hairpins */
  highway([[120,44,-1800],[180,44,-900],[240,52,-540],[620,66,-520],[1060,60,-540],[1420,40,-440],[1600,30,-80],[1850,22,300],[2500,18,1100]],8,18,30);
  /* east flyover that stacks above and below the switchbacks */
  highway([[1750,118,-760],[1480,108,-430],[1452,96,-120],[1470,104,220],[1330,130,520],[900,150,640],[420,125,800],[200,110,1800]],7,14,36);
  /* south river freeway hugging the chasm wall */
  highway([[P0x(),-92,392],[420,-96,378],[720,-90,398],[1040,-94,380],[VR_CC_PIT.x1-4,-90,388]],6.5,8,24);
  /* canyon rim road out on the flats */
  highway([[2300,VR_CC_FLOOR+3,-1900],[2100,VR_CC_FLOOR+3,-900],[1560,VR_CC_FLOOR+3,-500],[1640,VR_CC_FLOOR+3,100],[1420,VR_CC_FLOOR+3,560],[700,VR_CC_FLOOR+3,800],[100,VR_CC_FLOOR+3,900],[-200,VR_CC_FLOOR+3,1900]],9,18,27);
  /* stratosphere causeway crossing over the whole district */
  highway([[700,300,-2400],[820,285,-1100],[1050,272,-460],[1500,262,40],[2000,250,520],[2800,240,1200]],7.5,14,42,28);
  function P0x(){return VR_CC_PIT.x0+4;}
  flush(hwDeck,rock,true);
  flush(hwPaint,new T.MeshStandardMaterial({vertexColors:true,roughness:.8,side:T.DoubleSide}));
  boxes(flat(0xffffff,.95,.02),piers,true);
  const parts=fx.trucks.length;
  fx.truckBody=instances(cube,flat(0xffffff,.5,.3),fx.trucks.map(t=>({color:t.color})),false);
  fx.truckCab=instances(cube,flat(0x222830,.35,.55),fx.trucks.map(()=>({color:0xffffff})),false);
  for(const m of [fx.truckBody,fx.truckCab]){m.frustumCulled=false;group.add(m);}
  fx.parts=parts;
 }

 /* ---- Mine railway: timber trestle over the chasm with a steam train ---- */
 {
  const z=-135,y=-84,x0=VR_CC_PIT.x0+2,x1=VR_CC_PIT.x1-2;
  for(let x=x0;x<x1;x+=14){
   timber.push({x:x+7,y:y-.6,z,w:14.2,h:.9,d:7,color:0x6b442b});
   if(hits(x,z,20,-1e9,y+8))continue;
   for(const k of [-1,1])beam(timber,V(x,y-1,z+k*2.6),V(x,VR_CC_DEEP,z+k*8),.9,0x7a4b2c);
   beam(timber,V(x,y-20,z-5),V(x,y-20,z+5),.6,0x7a4b2c);
  }
  for(const k of [-1,1])steel.push({x:(x0+x1)/2,y:y+.1,z:z+k*1.6,w:x1-x0,h:.3,d:.25,color:0x8f8f96});
  const car=(len,color,loco)=>{
   const g=new T.Group(),m=flat(color,.6,.35),dark=flat(0x1d1a1a,.6,.5);
   const add=(geo,mat,x,y2,z2)=>addMesh(g,geo,mat,x,y2,z2);
   add(new T.BoxGeometry(len,1,4.4),dark,0,1,0);
   if(loco){
    const boiler=add(new T.CylinderGeometry(1.8,1.8,len*.62,12),dark,len*.16,3.1,0);boiler.rotation.z=PI/2;
    add(new T.BoxGeometry(len*.34,5,4.2),m,-len*.31,3.9,0);
    add(new T.CylinderGeometry(.85,.55,2.4,10),dark,len*.36,5.6,0);
    add(new T.ConeGeometry(2.2,2.6,4),m,len*.55,1.4,0).rotation.z=-PI/2;
   }else add(new T.BoxGeometry(len*.92,3.4,4.2),m,0,3.2,0);
   group.add(g);return g;
  };
  fx.train=[car(14,0x9a2d20,true),car(12,0x3d5a46),car(12,0x8a5a32),car(12,0x8a5a32),car(12,0x9a2d20)].map((g,i)=>({g,offset:i*14.6}));
  fx.rail={x0:x0+8,x1:x1-8,y:y+.3,z,smoke:[]};
  const sm=new T.MeshLambertMaterial({color:0xe8e2da,transparent:true,opacity:.6,depthWrite:false});
  const puff=new T.IcosahedronGeometry(1,1);
  for(let i=0;i<12;i++){const s=addMesh(group,puff,sm);fx.rail.smoke.push(s);}
 }

 /* ---- Sky life: hot-air balloons, condors and summit cloud wisps ---- */
 {
  const bg=new T.SphereGeometry(1,20,14),cone=new T.CylinderGeometry(.55,.16,1,20,1,true);
  const tones=[0xd8422b,0xf2b134,0x1fa6a0,0xe66a2c,0x2f5fb8,0xf4ead8];
  [[330,120,-240],[760,250,-660],[1560,190,-200],[640,95,560],[1360,240,620],[80,200,-420]].forEach((p,i)=>{
   if(hits(p[0],p[2],36,p[1]-40,p[1]+30))return;
   const g=new T.Group(),m=flat(tones[i],.7,.05),stripe=flat(tones[(i+1)%6],.7,.05);
   const env=addMesh(g,bg,m,0,0,0);env.scale.set(13,15,13);
   const band=addMesh(g,new T.TorusGeometry(12.8,1.4,8,32),stripe,0,0,0);band.rotation.x=PI/2;
   const skirt=addMesh(g,cone,stripe,0,-17,0);skirt.scale.set(14,9,14);skirt.material.side=T.DoubleSide;
   addMesh(g,new T.BoxGeometry(4,3,4),flat(0x6b442b),0,-25,0);
   g.position.set(p[0],p[1],p[2]);group.add(g);
   fx.balloons.push({g,y:p[1],phase:i*1.9});
  });
  const wing=new T.BufferGeometry();
  wing.setAttribute("position",new T.Float32BufferAttribute([0,0,-.5, -3.2,.7,.5, 0,0,.5, 0,0,-.5, 0,0,.5, 3.2,.7,.5],3));
  wing.computeVertexNormals();
  const feather=new T.MeshBasicMaterial({color:0x221a17,side:T.DoubleSide});
  for(let i=0;i<14;i++){
   const g=addMesh(group,wing,feather);
   fx.condors.push({g,cx:420+rng()*850,cz:-320+rng()*600,cy:235+rng()*60,r:40+rng()*110,w:(.12+rng()*.12)*(i%2?1:-1),p:rng()*TAU});
  }
  const cloud=new T.SpriteMaterial({map:vrGlowTexture(),color:0xfff0df,transparent:true,opacity:.22,depthWrite:false});
  for(let i=0;i<(low?14:34);i++){
   const s=new T.Sprite(cloud),x=250+rng()*1400,z=-700+rng()*1300;
   if(hits(x,z,90,110))continue;
   s.position.set(x,135+rng()*40,z);s.scale.set(90+rng()*130,18+rng()*22,1);group.add(s);
  }
 }

 boxes(flat(0xffffff,.92,.02),timber,true);
 boxes(flat(0xffffff,.55,.45),steel,true);
 boxes(new T.MeshBasicMaterial({color:0xffffff}),paint);

 /* ---- Half-road barrel ramps: a twisted copper wedge ---- */
 for(const z of vrZones){
  if(z.kind!=="barrel")continue;
  const g=batch(),stripes=batch(),n=10;
  let prev=null;
  for(let i=0;i<=n;i++){
   const u=i/n,s=z.s0+z.len*u,w=roadHalfWidth(s),h=2.5*u*u;
   const inner=point(s,z.side*1,.06+h*.12),outer=point(s,z.side*(w-.8),.06+h);
   const ib=point(s,z.side*1,0),ob=point(s,z.side*(w-.8),0);
   if(prev){
    quad(stripes,prev.inner,prev.outer,outer,inner,i%2?[1,.56,.1]:[.08,.7,.68]);
    quad(g,prev.ob,prev.outer,outer,ob,[.8,.45,.3]);quad(g,prev.ib,prev.inner,inner,ib,[.8,.45,.3]);
   }
   prev={inner,outer,ib,ob};
  }
  quad(g,prev.ib,prev.inner,prev.outer,prev.ob,[.6,.34,.24]);
  flush(g,rock);
  flush(stripes,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
 }

 vrCcUpdate(0);
}

function vrCcSigns(){
 vrAddStuntSign({s0:VR_CC_A+10},"DEVIL'S THROAT DEEP","ZIGZAG DIVE  /  GHOST MINE","#43f0d0");
 vrAddStuntSign({s0:vrCcRange("leg1a",60).s0},"THUNDERBIRD SKYWAY","STACKED HIGHWAYS  /  +215 M SUMMIT","#ffb14d");
 for(const z of vrZones)if(z.kind==="barrel")vrAddStuntSign({s0:z.s0-30},"BARREL ROLL",z.side>0?"HIT THE RIGHT RAMP  >>":"<<  HIT THE LEFT RAMP","#43f0d0");
}

const vrCcDummy=new T.Object3D();
function vrCcUpdate(dt){
 const fx=vrCc;
 if(!fx||trackIndex!==2)return;
 fx.time+=dt;
 const t=fx.time;
 if(fx.river)fx.river.offset.y=(t*.09)%1;
 fx.trucks.forEach((tr,i)=>{
  tr.u=mod(tr.u+dt*tr.v/tr.len,1);
  const u=clamp(tr.u,.001,.999),p=tr.curve.getPointAt(u),d=tr.curve.getTangentAt(u);
  const sgn=tr.v<0?-1:1,yaw=Math.atan2(d.x*sgn,d.z*sgn),rx=-d.z*tr.lane,rz=d.x*tr.lane;
  vrCcDummy.rotation.set(-Math.asin(clamp(d.y*sgn,-1,1)),yaw,0,"YXZ");
  vrCcDummy.position.set(p.x+rx,p.y+2.6,p.z+rz);vrCcDummy.scale.set(3.4,3.8,11);vrCcDummy.updateMatrix();
  fx.truckBody.setMatrixAt(i,vrCcDummy.matrix);
  vrCcDummy.position.set(p.x+rx+d.x*sgn*7.4,p.y+2+d.y*sgn*7.4,p.z+rz+d.z*sgn*7.4);vrCcDummy.scale.set(3.2,2.8,3.2);vrCcDummy.updateMatrix();
  fx.truckCab.setMatrixAt(i,vrCcDummy.matrix);
 });
 fx.truckBody.instanceMatrix.needsUpdate=true;fx.truckCab.instanceMatrix.needsUpdate=true;
 const R=fx.rail,span=R.x1-R.x0,head=R.x0+mod(420+t*19,span);
 for(const c of fx.train){
  c.g.position.set(R.x0+mod(head-R.x0-c.offset,span),R.y,R.z);
 }
 R.smoke.forEach((s,i)=>{
  const age=mod(t*1.5+i/R.smoke.length*5,5);
  s.position.set(head+5-age*17,R.y+8+age*4.5,R.z+sin(i*2.3)*age);
  s.scale.setScalar(1.1+age*1.3);
  s.visible=s.position.x>R.x0;
 });
 for(const b of fx.balloons)b.g.position.y=b.y+sin(t*.35+b.phase)*7;
 for(const c of fx.condors){
  const a=c.p+t*c.w;
  c.g.position.set(c.cx+cos(a)*c.r,c.cy+sin(a*2)*6,c.cz+sin(a)*c.r);
  c.g.rotation.set(0,-a+(c.w>0?PI:0),sin(t*2+c.p)*.18,"YXZ");
 }
 /* district call-outs */
 if(state==="race"&&player){
  const name=vrCcIn(player.s)?vrCcZoneName(player.s):"";
  if(name!==fx.district){
   fx.district=name;
   if(name)announce(name,1.6,name.includes("MINE")||name.includes("THROAT")||name.includes("NARROWS")?"#43f0d0":"#ffb14d");
  }
 }
}

/* Player launch off a half-road barrel ramp (Asphalt-style auto barrel roll). */
function vrCcBarrelLaunch(prevS,vf){
 if(player.air||vf<=14)return;
 for(const z of vrZones){
  if(z.kind!=="barrel")continue;
  if(prevS<z.s1&&player.s>=z.s1&&player.x*z.side>.6&&cos(player.yaw)>.35){
   player.air=true;player.airH=2.2;player.vy=clamp(vf*.2+5,10,15);
   player.airTime=0;player.airSpin=0;player.airRoll=0;player.airPitch=0;
   player.barrel=z.side;
   announce("BARREL ROLL!",.8,"#43f0d0");beep(240,.2,.2,"sawtooth");
   return;
  }
 }
}
