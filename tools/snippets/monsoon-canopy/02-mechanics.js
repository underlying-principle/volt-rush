/* --------------- STREET-STUNT MECHANICS (whole circuit 10) -------------- */
/* Airborne-arcade systems: nitro bottles, barrel ramps, flat spins, shockwave,
   near misses, perfect runs, air takedowns, destructibles, falling trees,
   flash floods, lightning and the Cenote Leap shortcut. */
const vrMcState={};
function vrMcResetState(){
 Object.assign(vrMcState,{taps:[],full:false,shock:0,flat:0,flatA:0,press:false,clean:0,lane:null,laneShown:null,
  eside:new Map(),near:new Map(),leap:null,leapLap:-1,lapRef:0,rolled:false});
}
vrMcResetState();

function vrMcPlanGear(){
 const push=(type,list,extra)=>{for(const [n,f,x] of list){const s=vrMcAt(n,f);if(!vrZoneAt(s))vrGear.push({type,s,x,cd:0,active:true,alive:true,timer:0,...extra});}};
 push("pad",[["fork",.5,0],["temple",.25,-9],["temple",.4,9],["temple",.65,9],["temple",.5,0],["river2",.5,0],["cave",.15,3],["roots",.15,-3],["legB2",.5,0],["legD",.06,0],["sky",.4,-6],["cross0",.6,0],["cross1",.8,0],["merge1",.5,0]],{w:6});
}

/* bottles, barrel wedges and destructibles get their own meshes */
function vrMcBuildItems(){
 const root=new T.Group();root.name="monsoon-items";world.add(root);
 const items={root,bottles:[],crates:[],trees:[],floods:[],clock:0};vrMcState.items=items;
 const mat=(c,e,o={})=>new T.MeshStandardMaterial({color:c,emissive:e,roughness:.25,metalness:.55,...o});
 const blue=mat(0x2fc9ff,0x0a6fa8),gold=mat(0xffc933,0xa86a00),cap=mat(0xd9e2ea,0x222222,{metalness:.9});
 const aura=c=>new T.SpriteMaterial({map:vrMcMistTex(),color:c,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 const goldGlow=aura(0xffc940),blueGlow=aura(0x40d8ff);
 const body=new T.CylinderGeometry(.34,.34,1.05,14),neck=new T.CylinderGeometry(.14,.3,.3,12),top=new T.CylinderGeometry(.16,.16,.16,10);
 const L=track.length,rng=seeded(5519);
 const free=s=>!vrZoneAt(s)&&!vrTunnelAt(s);
 let i=0;
 for(let s=150;s<L-80;s+=190+rng()*90,i++){
  if(!free(s))continue;
  const isGold=i%5===4,f=vrMcForkAt(s),w=roadHalfWidth(s);
  let x=(rng()-.5)*(w*1.4);
  if(f){const ln=f.lanes[i%f.lanes.length];x=(ln.x0+ln.x1)/2;}
  const g=new T.Group(),m=isGold?gold:blue;
  addMesh(g,body,m,0,0,0);addMesh(g,neck,m,0,.66,0);addMesh(g,top,cap,0,.9,0);
  const glow=new T.Sprite(isGold?goldGlow:blueGlow);glow.scale.set(3.2,3.2,1);g.add(glow);
  vrMcLane=f?vrMcLaneOf(f,x):null;g.position.copy(point(s,x,1.05));vrMcLane=null;
  g.rotation.z=.22;g.visible=false;root.add(g);
  items.bottles.push({s,x,g,gold:isGold,y:g.position.y,wait:0});
 }
 /* curved barrel ramps: a twisted wedge over one half of the deck */
 const wedge=new T.MeshStandardMaterial({map:vrMcTex("sk-ishigaki.jpg"),color:0x56705a,emissive:0x06180e,roughness:.72,metalness:.12,side:T.DoubleSide});
 const stripe=basic(0x6dffc8),warn=basic(0xffc23d);
 for(const b of VR_MC.barrels){
  const side=b.side,w=roadHalfWidth(b.s0),n=14;
  const build=(m,lo,hi,lift)=>{
   const p=[],uv=[];
   for(let j=0;j<n;j++){
    const q=u=>{const s=b.s0+14*u/n,t=u/n;return[point(s,side*lo,.03+lift+t*t*.35),point(s,side*hi,.03+lift+t*t*2.5)];};
    const [a,d]=q(j),[bb,c]=q(j+1);
    for(const v of [a,d,c,a,c,bb])p.push(v.x,v.y,v.z);
    uv.push(0,j/4,1,j/4,1,(j+1)/4,0,j/4,1,(j+1)/4,0,(j+1)/4);
   }
   const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
   addMesh(root,g,m);
  };
  build(wedge,.7,w-.6,0);
  build(stripe,.7,1.05,.04);build(warn,w-1.1,w-.6,.04);build(stripe,(w+.1)/2-.12,(w+.1)/2+.12,.05);
 }
 /* destructible bamboo crates & fruit stalls along the edges */
 const wood=mat(0xa8763c,0x120800,{map:vrMcTex("sk-bark.jpg"),metalness:.05,roughness:.8});
 const fruit=mat(0xff7a1f,0x5a2000),melon=mat(0x3fbf4a,0x0a3008);
 const crate=new T.BoxGeometry(1.1,.9,1.1),ball=new T.IcosahedronGeometry(.24,1),pole=new T.CylinderGeometry(.07,.07,1.7,6);
 i=0;
 for(let s=95;s<L-60;s+=135+rng()*120,i++){
  if(!free(s)||vrMcForkAt(s)||vrBridgeAt(s))continue;
  const x=(i%2?1:-1)*(roadHalfWidth(s)-1.2),g=new T.Group();
  addMesh(g,crate,wood,0,.46,0);addMesh(g,crate,wood,.5,.46,1.2);addMesh(g,crate,wood,.1,1.36,.4);
  for(let k=0;k<9;k++)addMesh(g,ball,k%3?fruit:melon,-.35+(k%3)*.35,1.02+(k>5?.9:0),-.3+Math.floor(k/3)*.25);
  for(const px of [-.65,.65])addMesh(g,pole,wood,px,.85,-.7);
  vrOrient(g,s,0,x);g.visible=false;root.add(g);
  items.crates.push({s,x,g,wait:0});
 }
 /* strangler trees that crash across half the road as you approach */
 const bark=mat(0xffffff,0x0a0703,{map:vrMcTex("sk-bark.jpg",1,5),metalness:0,roughness:.9});
 const leaf=vrMcLeafMat("grove");
 for(const [s,side] of [[2420,1],[3720,-1],[vrMcAt("serp2",.6),1],[vrMcAt("roots",.7),-1],[vrMcAt("cross1",.25),1]]){
  if(!free(s))continue;
  const w=roadHalfWidth(s),len=w*1.15,piv=new T.Group(),holder=new T.Group();
  vrOrient(holder,s,0,side*(w+1.6));root.add(holder);holder.add(piv);
  const trunk=addMesh(piv,new T.CylinderGeometry(.55,.9,len,12),bark,0,len/2,0);trunk.castShadow=true;
  for(let k=0;k<3;k++){const c=addMesh(piv,new T.PlaneGeometry(5,4),leaf,0,len*(.72+k*.12),(k-1)*.6);c.rotation.y=k*1.1;}
  items.trees.push({s,side,piv,len,w,fall:0,armed:false,hit:-1});
 }
 /* flash floods: a surge sheeting across the deck */
 const waterMat=new T.MeshBasicMaterial({map:vrMcTex("spill.jpg",3,1),color:0x9be8e0,transparent:true,opacity:.55,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
 for(const s of [1900,vrMcAt("serp3",.5),vrMcAt("cross0",.8)]){
  const g=new T.Group();vrOrient(g,s,.07,0);root.add(g);
  const pl=addMesh(g,new T.PlaneGeometry(roadHalfWidth(s)*2,11),waterMat,0,0,0);pl.rotation.x=-PI/2;
  items.floods.push({s,g,cool:0,mat:waterMat});
 }
}

function vrMcBefore(){
 const st=vrMcState;st.lane=null;
 const f=vrMcForkAt(player.s);
 if(f&&vrMcBell(player.s,f)>.015)st.lane=vrMcLaneOf(f,player.x);
 st.cool=player.cooldown;
}
function vrMcBurst(s,x,color,n=24,pw=10){
 const f=vrMcForkAt(s),prev=vrMcLane;vrMcLane=f?vrMcLaneOf(f,x):null;
 try{vrBurstAt(mod(s,track.length),x,color,n,pw);}finally{vrMcLane=prev;}
}
function vrMcNitro(v){player.nitro=min(100,player.nitro+v);}

function vrMcAfter(dt,wasAir,prevS){
 if(state!=="race"||!vrMcOn())return;
 const st=vrMcState,L=track.length,items=st.items;
 if(elapsed<st.lapRef){vrMcResetState();st.items=items;if(items){for(const t of items.trees){t.fall=0;t.armed=false;t.piv.rotation.z=0;}for(const c of items.crates)c.wait=0;for(const b of items.bottles)b.wait=0;}}
 st.lapRef=elapsed;
 /* Cenote Leap: nitro off the left lip of the sinkhole */
 if(st.leap){
  const g=st.leap;g.u+=dt/2.6;
  player.s=g.from;player.prevS=g.from;player.x=g.x;player.air=false;player.airH=0;player.vy=0;player.wreck=0;
  if(g.u>=1){
   player.s=g.to;player.prevS=g.to;player.x=0;player.prevX=0;player.yaw=0;
   const v=max(55,g.v);player.u=v;player.w=0;player.v=v;
   st.leap=null;shake=max(shake,.9);vrMcNitro(30);
   vrAwardStunt("CENOTE LEAP SHORTCUT",650,"#5fe8ff");
  }
  return;
 }
 const lapS=mod(player.s,L),leap=VR_MC.leap,lap=Math.floor(elapsed/60)+(player.lap||0)*1000;
 if(!player.air&&player.v>28&&player.boost&&player.x<-3.5&&lapS>=leap.from-6&&lapS<leap.from+10&&st.leapLap!==(player.lap||0)){
  st.leapLap=player.lap||0;
  st.leap={u:0,from:player.s,to:player.s+(leap.to-lapS),x:player.x,v:player.v};
  announce("CENOTE LEAP!",1.4,"#5fe8ff");beep(300,.4,.2,"sawtooth");
 }
 /* forked highways: once committed, a car stays on its own deck */
 const f=vrMcForkAt(player.s);
 if(f&&vrMcBell(player.s,f)>.015){
  const i=st.lane===null?vrMcLaneOf(f,player.x):st.lane,ln=f.lanes[i];
  player.x=clamp(player.x,ln.x0+1.15,ln.x1-1.15);
  if(st.laneShown!==f){st.laneShown=f;announce("ROUTE · "+ln.label,1.3,"#ffd36a");beep(520,.2,.16,"sawtooth");}
 }else st.laneShown=null;
 for(const e of enemies){
  const ef=vrMcForkAt(e.s);
  if(ef&&vrMcBell(e.s,ef)>.015){
   let i=st.eside.get(e);if(i===undefined){i=vrMcLaneOf(ef,e.x);st.eside.set(e,i);}
   const ln=ef.lanes[i];e.x=clamp(e.x,ln.x0+1.3,ln.x1-1.3);
  }else st.eside.delete(e);
 }
 /* curved ramps = barrel roll */
 const s=mod(player.s,L),p=mod(prevS,L);
 if(!player.air&&player.v>14)for(const b of VR_MC.barrels){
  if(p<b.s1&&s>=b.s1&&s-b.s1<20&&player.x*b.side>.6&&cos(player.yaw)>.35){
   player.air=true;player.airH=2.2;player.vy=clamp(player.v*.2+5,10,15);
   player.airTime=0;player.airSpin=0;player.airRoll=0;player.airPitch=0;player.barrel=b.side;st.flat=0;st.rolled=true;
   announce("BARREL ROLL!",.8,"#6dffc8");beep(240,.2);
  }
 }
 /* drift off a flat ramp = flat spin */
 const drifting=player.drift||keys.ShiftLeft||keys.ShiftRight;
 if(!wasAir&&player.air&&!player.fall&&!player.barrel&&drifting){
  st.flat=(keys.KeyA||keys.ArrowLeft)?-1:1;st.flatA=0;announce("FLAT SPIN!",.8,"#ffd45e");
 }
 if(!player.air||player.fall)st.flat=0;
 else if(st.flat){st.flatA=min(TAU,st.flatA+TAU/.95*dt);player.airSpin=st.flat*st.flatA;}
 if(wasAir&&!player.air&&st.rolled){st.rolled=false;vrMcNitro(17);}
 /* air takedown: land on, or fly through, a rival */
 if(player.air&&player.airH<3.2)for(const e of enemies){
  if(e.eliminated||(e.wreck||0)>0)continue;
  if(abs(vrWrapDelta(e.s,player.s,L))<4&&abs(e.x-player.x)<2.4){
   const side=Math.sign(e.x-player.x)||1;
   e.wreck=2;e.vx=side*15;e.spinVel=side*7;e.v*=.5;e.hopY=.02;e.hopVy=6;takedowns++;earnings+=75;vrMcNitro(25);
   announce("AIR TAKEDOWN  +75 CR",1,"#ff7a5c");vrMcBurst(e.s,e.x,0xff9a3d,28,12);
  }
 }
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
    announce("SHOCKWAVE TAKEDOWN  +40 CR",.9,"#7dfcff");vrMcBurst(e.s,e.x,0x7dfcff,22,11);
   }
  }
 }
 /* near miss */
 for(const t of traffic){
  if(t.down>0)continue;
  const d=vrWrapDelta(t.s,player.s,L),dx=abs(t.x-player.x),was=st.near.get(t);
  if(was>0&&d<=0&&was<14&&dx>1.9&&dx<3.8&&player.v>25){vrMcNitro(8);earnings+=10;announce("NEAR MISS  +NOS",.6,"#ffd45e");beep(700,.08,.07,"triangle");}
  st.near.set(t,d);
 }
 /* perfect run: 20 clean seconds */
 if((player.cooldown>st.cool+.2)||player.wreck>0)st.clean=0;
 else if(player.v>12)st.clean+=dt;
 if(st.clean>=20){st.clean=0;vrMcNitro(25);earnings+=50;announce("PERFECT RUN  +25 NOS",1.2,"#8dffa0");beep(900,.18,.12,"triangle");}
 if(!items)return;
 const near=(os,r)=>abs(vrWrapDelta(os,player.s,L))<r;
 for(const b of items.bottles){
  if(b.wait>0){b.wait-=dt;continue;}
  if(player.airH<3&&near(b.s,2.6)&&abs(b.x-player.x)<1.8){
   b.wait=14;b.g.visible=false;vrMcNitro(b.gold?50:25);earnings+=b.gold?25:10;
   announce(b.gold?"GOLD NITRO  +50":"NITRO BOTTLE  +25",.8,b.gold?"#ffd75a":"#66e8ff");beep(b.gold?1180:880,.12,.09);
  }
 }
 for(const c of items.crates){
  if(c.wait>0){c.wait-=dt;continue;}
  if(!player.air&&near(c.s,2.2)&&abs(c.x-player.x)<2){
   c.wait=18;c.g.visible=false;vrScalePlayerSpeed(.965);vrMcNitro(10);earnings+=20;shake=max(shake,.35);
   vrMcBurst(c.s,c.x,0xff8a2a,34,12);vrMcBurst(c.s,c.x,0x8a5a2a,18,8);
   announce("SMASH!  +20 CR",.7,"#ffbf5a");beep(120,.18,.2,"square");
  }
 }
 for(const t of items.trees){
  const d=vrWrapDelta(t.s,player.s,L);
  if(!t.armed&&d>0&&d<95){t.armed=true;announce("TIMBER!  KEEP "+(t.side>0?"LEFT":"RIGHT"),1.4,"#ffab3d");beep(90,.5,.2,"square");}
  if(t.armed)t.fall=min(1,t.fall+dt/1.15);
  if(t.fall>.85&&t.hit!==(player.lap||0)&&!player.air&&abs(d)<2.2&&player.x*t.side>.9){
   t.hit=player.lap||0;if(st.shock<=0){crash(.65);vrScalePlayerSpeed(.7);}
   vrMcBurst(t.s,player.x,0x6a4a2a,30,11);announce("FALLEN TREE!",.9,"#ff9d4d");
  }
 }
 for(const w of items.floods){
  w.cool-=dt;
  if(!player.air&&near(w.s,5.5)){
   vrScalePlayerSpeed(Math.pow(.9,dt));
   if(w.cool<=0){w.cool=3;announce("FLASH FLOOD",.8,"#8fefff");shake=max(shake,.3);}
   if(Math.random()<.5)vrMcBurst(player.s,player.x,0xbdf4ff,6,7);
  }
 }
}

/* lift car and camera along the leap arc after the normal pose is built */
function vrMcLeapPose(){
 const g=vrMcState.leap;if(!g||!hero)return;
 const u=clamp(g.u,0,1),A=point(g.from,g.x,0),B=point(g.to,0,0);
 const off=A.clone().lerp(B,u);
 off.y=lerp(A.y,B.y,u*u)+15*sin(PI*u);
 off.sub(A);
 hero.position.add(off);camera.position.add(off);
 camera.position.y+=5*sin(PI*u);camera.up.set(0,1,0);camera.lookAt(hero.position);
 hero.rotateX(-.25*sin(TAU*u));hero.rotateZ(TAU*vrSmoothstep(u));
}
