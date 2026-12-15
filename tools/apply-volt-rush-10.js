#!/usr/bin/env node
/* VOLT RUSH 10.0 — Sky Highway & Earth Core engine wired into all 12 circuits.
   Usage: node tools/apply-volt-rush-10.js [input.html] [output.html] [--dry]
*/
const fs = require("fs");
const path = require("path");
const positional = process.argv.slice(2).filter(a => !a.startsWith("-"));
const input = positional[0] ? path.resolve(positional[0]) : path.join(__dirname, "..", "index.html");
const output = positional[1] ? path.resolve(positional[1]) : input;
const dry = process.argv.includes("--dry");
let source = fs.readFileSync(input, "utf8");
const CRLF = source.includes("\r\n");
const nl = s => (CRLF ? s.replace(/\r?\n/g, "\r\n") : s.replace(/\r\n/g, "\n"));
const applied = [];
function patch(name, find, replace) {
  find = nl(find); replace = nl(replace);
  const count = source.split(find).length - 1;
  if (count !== 1) { console.error(`ANCHOR FAILURE [${name}]: expected 1 occurrence, found ${count}`); process.exit(1); }
  source = source.replace(find, () => replace);
  applied.push(name);
}

/* ============================ version ============================ */
patch("title", `<title>VOLT RUSH — WORLD TOUR 9.0</title>`, `<title>VOLT RUSH — WORLD TOUR 10.0</title>`);
patch("subtitle", ` subtitle.textContent="WORLD TOUR / 9.0";`, ` subtitle.textContent="WORLD TOUR / 10.0";`);
patch("export", `  a.download="Volt-Rush-World-Tour-9.0.html";`, `  a.download="Volt-Rush-World-Tour-10.0.html";`);

/* ============================ GLOBALS ============================ */
patch("globals",
`let vrSplits=[];
let vrTunnels=[];`,
`let vrSplits=[];
let vrTunnels=[];
let vrCore=null;
let vrWorldFx=null;
let vrCoreInside=false;
let vrFxTime=0;`);

/* ============================ EARTH CORE PLANNING ============================ */
patch("core-planning",
`function vrPlanBridges(){
 vrBridges=[];`,
`/* ======================= EARTH CORE ENGINE (v10) ======================= */

/* Smooth weight for the volcanic core zone. 1 inside the cavern, fading to 0
   over a 20 m rim so terrain, scenery clearance and lighting blend cleanly. */
function vrCoreWeight(s){
 if(!vrCore)return 0;
 const L=track.length;
 const q=mod(s,L);
 const rim=20;
 let d=0;
 if(q<vrCore.s0) d=Math.min(vrCore.s0-q,L-q+vrCore.s0);
 else if(q>vrCore.s1) d=Math.min(q-vrCore.s1,q+L-vrCore.s1);
 else d=0;
 return d>=rim?0:1-vrSmoothstep(d/rim);
}

/* Plan one Earth Core cavern per circuit: it starts at the exit of the
   existing concrete tunnel and extends through the free stretch that follows,
   stopping short of the next stunt, split or circuit feature. */
function vrPlanEarthCore(){
 vrCore=null;
 if(!vrTunnels.length)return;
 const L=track.length;
 const t=vrTunnels[0];
 let end=Math.min(t.s1+260,L-105);
 for(const z of vrZones) if(z.s0>t.s1) end=Math.min(end,z.s0-20);
 for(const z of vrSplits) if(z.s0>t.s1) end=Math.min(end,z.s0-20);
 end=Math.max(end,t.s1+68);
 const len=end-t.s1;
 vrCore={
  kind:"core",
  s0:t.s1,s1:end,
  cavernS0:t.s1,cavernS1:end,
  tunnelS0:t.s0,tunnelS1:t.s1,
  len,
  depth:clamp(len*.085,5,16),
  riseLen:clamp(len*.34,14,52),
  radius:clamp(len*.5,34,62)
 };
}

/* Bake the seamless descent into the 1 m centreline. The road drops by
   depth*sin^2(pi*u) inside the core span and climbs back to grade by the
   exit, so the car physically drives down into the cavern and back out. */
let vrCoreFoot=[];
function vrApplyCoreGeometry(df){
 vrCoreFoot=[];
 if(!vrCore)return;
 const i0=clamp(Math.round(vrCore.s0/df),0,fineCount-1);
 const i1=clamp(Math.round(vrCore.s1/df),i0+2,fineCount);
 for(let i=i0;i<=i1;i++){
  const u=(i-i0)/(i1-i0);
  const sn=Math.sin(PI*u);
  fineSamples[i%fineCount].y-=vrCore.depth*sn*sn;
 }
 // Coarse centreline footprint for lowering terrain rows that sweep into the
 // cavern from other parts of the circuit.
 for(let i=i0;i<=i1;i+=5){
  const p=fineSamples[i%fineCount];
  vrCoreFoot.push(p.x,p.z);
 }
}

/* 1 when a world point lies inside the cavern footprint, fading over 26 m. */
function vrCoreFootWeight(x,z){
 if(!vrCore||!vrCoreFoot.length)return 0;
 const R=vrCore.radius+12;
 let best=1e9;
 for(let i=0;i<vrCoreFoot.length;i+=2){
  const dx=x-vrCoreFoot[i],dz=z-vrCoreFoot[i+1];
  const d=dx*dx+dz*dz;
  if(d<best)best=d;
 }
 const d=Math.sqrt(best);
 if(d<=R)return 1;
 if(d>=R+26)return 0;
 return 1-vrSmoothstep((d-R)/26);
}

/* Radius of the cavern shell at s (tunnel-exit throat -> huge chamber). */
function vrCoreShellRadius(s){
 if(!vrCore)return 0;
 const c0=vrCore.cavernS0,c1=vrCore.cavernS1;
 if(s<=c0||s>=c1)return 18;
 const rl=vrCore.riseLen;
 const a=vrSmoothstep(clamp((s-c0)/rl,0,1));
 const b=1-vrSmoothstep(clamp((s-(c1-rl))/rl,0,1));
 return 18+Math.min(a,b)*(vrCore.radius-18);
}

function vrPlanBridges(){
 vrBridges=[];`);

patch("bridge-avoid-core",
`  if(vrTunnels.some(z=>s+len>z.s0-pad&&s<z.s1+pad))return null;
  if(vrBridges.some(z=>s+len>z.s0-spacing&&s<z.s1+spacing))return null;`,
`  if(vrTunnels.some(z=>s+len>z.s0-pad&&s<z.s1+pad))return null;
  if(vrCore&&s+len>vrCore.s0-24&&s<vrCore.s1+24)return null;
  if(vrBridges.some(z=>s+len>z.s0-spacing&&s<z.s1+spacing))return null;`);

patch("buildsamples-core-plan",
` vrPlanStuntZones();
 vrPlanSplitRoute();
 vrPlanTunnels();
`,
` vrPlanStuntZones();
 vrPlanSplitRoute();
 vrPlanTunnels();
 vrPlanEarthCore();
`);

patch("buildsamples-core-apply",
` vrPlanBridges();
 vrApplyBridgeGeometry(df);
}`,
` vrPlanBridges();
 vrApplyBridgeGeometry(df);
 vrApplyCoreGeometry(df);
}`);

/* ============================ TERRAIN SINKING UNDER CORE ============================ */
patch("terrain-core-c1",
`     c.multiplyScalar(.91+random()*.115+n*.055);
     positions.push(p.x,p.y+h,p.z);
     colors.push(c.r,c.g,c.b);`,
`     c.multiplyScalar(.91+random()*.115+n*.055);
     // v10: sink terrain below the Earth Core cavern so its shell and lava
     // river sit inside a volcanic rift instead of clipping through the floor.
     positions.push(p.x,p.y+h-vrCoreWeight(s)*56-vrCoreFootWeight(p.x,p.z)*56,p.z);
     colors.push(c.r,c.g,c.b);`);

patch("terrain-core-env",
`    c.multiplyScalar(.96+random()*.06+n*.03);
    positions.push(p.x,worldY,p.z);
    colors.push(c.r,c.g,c.b);
    uvs.push(p.x*.032,p.z*.032);`,
`    // v10: sink terrain below the Earth Core cavern (shell + lava hide it).
    worldY-=vrCoreWeight(s)*56;
    worldY-=vrCoreFootWeight(p.x,p.z)*56;
    c.multiplyScalar(.96+random()*.06+n*.03);
    positions.push(p.x,worldY,p.z);
    colors.push(c.r,c.g,c.b);
    uvs.push(p.x*.032,p.z*.032);`);

/* ============================ PURGE CORE CORRIDOR ============================ */
patch("purge-core-probes",
`   }
  }
 }
 const mat4=new T.Matrix4(),inv=new T.Matrix4(),v=new T.Vector3(),box=new T.Box3();`,
`   }
  }
 }
 // v10: clear the entire Earth Core cavern footprint of scenery so nothing
 // floats over the sunken terrain or pokes through the cavern shell.
 if(vrCore){
  for(let s=vrCore.s0-18;s<=vrCore.s1+18;s+=4){
   for(let li=0;li<=16;li++){
    const lat=(li/8-1)*260;
    for(const h of [-50,-36,-22,-8,6,20,34,48,62]){
     const p=point(s,lat,h);
     const idx=probes.length/3;
     probes.push(p.x,p.y,p.z);
     const key=Math.floor(p.x/CS)+"_"+Math.floor(p.z/CS);
     let cell=grid.get(key);
     if(!cell){cell=[];grid.set(key,cell);}
     cell.push(idx);
    }
   }
  }
 }
 const mat4=new T.Matrix4(),inv=new T.Matrix4(),v=new T.Vector3(),box=new T.Box3();`);

/* ============================ CORE SCENERY PURGE ============================ */
patch("purge-core-scenery-fn",
`function vrBuildTrackGear(){
 vrGearBuilt=false;`,
`/* v10: remove every environment prop inside the Earth Core footprint. The
   probe purge is exact for the road corridor, but the cavern is a 60 m wide
   volume with sunken terrain; anything left floating inside would break the
   illusion, so clear all scenery within the shell radius + a rock margin. */
let vrCorePurgeStats={removed:0,meshes:0};
function vrPurgeCoreScenery(startIdx=0){
 if(!vrCore)return vrCorePurgeStats;
 const c=vrCore;
 const pts=[];
 for(let s=c.s0-4;s<=c.s1+4;s+=4){
  const p=point(s,0,0);
  pts.push(p.x,p.z);
 }
 const R=c.radius+46;
 const mat4=new T.Matrix4(),v=new T.Vector3();
 let removed=0,meshes=0;
 world.updateMatrixWorld(true);
 const roots=world.children.slice(startIdx);
 for(const root of roots){
  const list=[];
  root.traverse(o=>{if(o.isMesh&&o.geometry&&!(o.userData&&o.userData.vrKeep))list.push(o);});
  for(const o of list){
   const g=o.geometry;
   if(!g.boundingBox)g.computeBoundingBox();
   const bb=g.boundingBox;
   if(!bb)continue;
   const tri=(g.index?g.index.count:g.attributes.position.count)/3;
   if(tri>2500)continue;
   const count=o.isInstancedMesh?o.count:1;
   let killed=0;
   for(let k=0;k<count;k++){
    if(o.isInstancedMesh){o.getMatrixAt(k,mat4);mat4.premultiply(o.matrixWorld);}
    else mat4.copy(o.matrixWorld);
    v.set((bb.min.x+bb.max.x)*.5,(bb.min.y+bb.max.y)*.5,(bb.min.z+bb.max.z)*.5).applyMatrix4(mat4);
    let near=false;
    for(let i=0;i<pts.length;i+=2){
     const dx=v.x-pts[i],dz=v.z-pts[i+1];
     if(dx*dx+dz*dz<R*R){near=true;break;}
    }
    if(near){
     killed++;
     if(o.isInstancedMesh){
      mat4.makeScale(0,0,0);
      mat4.setPosition(0,-9999,0);
      o.setMatrixAt(k,mat4);
     }
    }
   }
   if(killed){
    if(o.isInstancedMesh){o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();}
    else o.visible=false;
    removed+=killed;
    meshes++;
   }
  }
 }
 vrCorePurgeStats={removed,meshes};
 return vrCorePurgeStats;
}

function vrBuildTrackGear(){
 vrGearBuilt=false;`);

patch("wtbuild-core-purge",
` vrPurgeRoadObstacles(vrEnvStart);

 WTnightLights();`,
` vrPurgeRoadObstacles(vrEnvStart);
 vrPurgeCoreScenery(vrEnvStart);

 WTnightLights();`);

/* ============================ SKY ENGINE + EARTH CORE BUILDERS ============================ */
patch("builders-insert",
`function vrBuildTrackGear(){
 vrGearBuilt=false;`,
`/* ======================= SKY HIGHWAY ENGINE (v10) ======================= */

const _vrFxUp=new T.Vector3(0,1,0);
let vrCloudTexCache=null;
let vrEmberTexCache=null;

function vrFxBeam(group,mat,a,b,thick,thickZ=thick){
 const dir=new T.Vector3().subVectors(b,a);
 const len=dir.length();
 if(len<.01)return null;
 dir.normalize();
 const m=new T.Mesh(unitBox,mat);
 m.position.copy(a).addScaledVector(dir,len*.5);
 m.quaternion.setFromUnitVectors(_vrFxUp,dir);
 m.scale.set(thick,len,thickZ);
 group.add(m);
 return m;
}

function vrCloudTexture(){
 if(vrCloudTexCache)return vrCloudTexCache;
 const rnd=seeded(51021);
 const tex=canvasTexture(256,256,(g,w,h)=>{
  g.clearRect(0,0,w,h);
  for(let i=0;i<64;i++){
   const x=40+rnd()*176,y=70+rnd()*116,r=16+rnd()*46;
   const gr=g.createRadialGradient(x,y,0,x,y,r);
   gr.addColorStop(0,"rgba(255,255,255,.30)");
   gr.addColorStop(.5,"rgba(246,251,255,.16)");
   gr.addColorStop(1,"rgba(255,255,255,0)");
   g.fillStyle=gr;
   g.fillRect(x-r,y-r,r*2,r*2);
  }
 });
 tex.wrapS=T.RepeatWrapping;
 tex.wrapT=T.RepeatWrapping;
 vrGlobalTextures.add(tex);
 vrCloudTexCache=tex;
 return tex;
}

function vrEmberTexture(){
 if(vrEmberTexCache)return vrEmberTexCache;
 const tex=canvasTexture(64,64,(g,w,h)=>{
  const gr=g.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,"rgba(255,255,205,1)");
  gr.addColorStop(.18,"rgba(255,180,30,.95)");
  gr.addColorStop(.5,"rgba(255,60,0,.5)");
  gr.addColorStop(1,"rgba(255,20,0,0)");
  g.fillStyle=gr;
  g.fillRect(0,0,w,h);
 });
 vrGlobalTextures.add(tex);
 vrEmberTexCache=tex;
 return tex;
}

/* Cable-stayed sky pylon pair with fan cables, crossbeams and beacons. */
function vrBuildSkyTowerAt(group,b,s,sA,sB,mats){
 const w=roadHalfWidth(s);
 const H=46;
 const span=Math.max(1,sB-sA);
 const step=clamp(span/16,14,34);
 const a=-heading(s);

 for(const side of [-1,1]){
  const base=point(s,side*(w+3.9),-3);
  const top=point(s,side*(w+2.5),H);
  vrFxBeam(group,mats.steel,base,top,1.55,1.15);
  vrFxBeam(group,mats.dark,point(s,side*(w+4.55),-3),point(s,side*(w+3.1),H),.62,.62);
  vrFxBeam(group,mats.glow,point(s,side*(w+2.25),H*.42),point(s,side*(w+1.95),H-.8),.15,.15);

  const bp=point(s,side*(w+2.5),H+.55);
  const bc=box(group,mats.beacon,bp.x,bp.y,bp.z,.55,.75,.55);
  bc.rotation.y=a;

  for(const dir of [-1,1]){
   for(let i=1;i<=7;i++){
    const ts=s+dir*i*step;
    if(ts<sA+2||ts>sB-2)continue;
    const anchor=point(s,side*(w+2.35),H-2.2-i*3.6);
    const deck=point(ts,side*(w+1.35),.28);
    vrFxBeam(group,mats.cable,anchor,deck,.085,.085);
   }
  }
 }

 for(const yy of [H-3.4,H*.5]){
  const c=point(s,0,yy);
  const bm=box(group,mats.steel,c.x,c.y,c.z,(w+2.9)*2+2.4,1.35,1.25);
  bm.rotation.y=a;
 }
 const lc=point(s,0,H-5.2);
 const line=box(group,mats.glow,lc.x,lc.y,lc.z,(w+2.6)*2-1.2,.22,.24);
 line.rotation.y=a;
}

/* Cloud sea ribbons + drifting cloud sprites under the high bridge spans. */
function vrBuildCloudDeck(b,matA,matB,matSprite,fx){
 const sA=b.s0+b.ramp*b.len;
 const sB=b.s1-b.ramp*b.len;
 let c0=sA,c1=sB;
 while(c0<c1&&vrBridgeLift(c0,b)<15)c0+=6;
 while(c1>c0&&vrBridgeLift(c1,b)<15)c1-=6;
 if(c1-c0<50)return;

 const layer=(hOff,mat,seedOff)=>{
  const rows=Math.max(5,Math.ceil((c1-c0)/10));
  const cols=6;
  const width=150;
  const pos=[],uv=[],idx=[];
  for(let i=0;i<=rows;i++){
   const s=lerp(c0,c1,i/rows);
   for(let j=0;j<=cols;j++){
    const lat=(j/cols-.5)*2*width;
    const p=point(s,lat,hOff+Math.sin(i*.7+j*.9+seedOff)*1.2);
    pos.push(p.x,p.y,p.z);
    uv.push(j/cols*2.2,i/rows*3.2+seedOff);
   }
  }
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
   const a=i*(cols+1)+j,b2=a+1,c=a+cols+1,d=c+1;
   idx.push(a,b2,c,b2,d,c);
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m=new T.Mesh(g,mat);
  m.renderOrder=2;
  world.add(m);
 };
 layer(-15,matA,0);
 layer(-23,matB,1.7);

 const rnd=seeded(771+trackIndex*13+Math.round(b.s0));
 for(let i=0;i<14;i++){
  const s=lerp(c0,c1,rnd());
  const w=roadHalfWidth(s);
  const side=rnd()<.5?-1:1;
  const lat=side*(w+34+rnd()*95);
  const hOff=-4+rnd()*26;
  const p=point(s,lat,hOff);
  const sp=new T.Sprite(matSprite);
  sp.position.copy(p);
  const size=34+rnd()*52;
  sp.scale.set(size*1.7,size*.62,1);
  sp.renderOrder=1;
  world.add(sp);
  fx.cloudSprites.push({sprite:sp,x:p.x,z:p.z,phase:rnd()*TAU,amp:4+rnd()*8});
 }
}

/* Far horizon spires: instanced cone peaks + snow caps, biome-coloured. */
function vrBuildCloudlinePeaks(){
 // Urban circuits already have a dense skyline; extra cones behind towers read
 // as flat pyramids, so peaks are reserved for the scenic biomes.
 if(trackIndex===0||trackIndex===4||trackIndex===11)return;
 const rnd=seeded(5510+trackIndex*37);
 const cx=mapBounds.x,cz=mapBounds.z;
 const radius=max(...samples.map(p=>Math.hypot(p.x-cx,p.z-cz)));
 const minY=min(...fineSamples.map(p=>p.y));
 const palettes=[
  [0x4b5470,0x3f4862,0x5a6480],
  [0x5d8b96,0x4f7c88,0x6d9aa3],
  [0xac6243,0x96503a,0xc27a58],
  [0x667c8c,0x556b7d,0x7a90a0],
  [0x26324d,0x1e2940,0x303e5c],
  [0x605875,0x504a68,0x706887],
  [0x585c7a,0x494d6a,0x6a6f8c],
  [0xc59a5c,0xb08448,0xd4ad72],
  [0x79b6d4,0x639fbe,0x93cbe4],
  [0x335d49,0x2a4f3e,0x417058],
  [0x452222,0x2f1d22,0x5a2c28],
  [0x232046,0x1a1738,0x302b5e]
 ];
 const pal=palettes[trackIndex]||palettes[0];
 const list=[],caps=[];
 for(let i=0;i<52;i++){
  const a=rnd()*TAU;
  const r=radius+300+rnd()*300;
  const h=130+rnd()*210;
  const w=68+rnd()*92;
  const x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;
  list.push({x,y:minY-46+h*.5,z,w,h,d:w*(.8+rnd()*.3),ry:rnd()*TAU,color:pal[(rnd()*pal.length)|0]});
  if(rnd()<.45)caps.push({x,y:minY-46+h*.84,z,w:w*.3,h:h*.32,d:w*.3,ry:rnd()*TAU,color:0xf2f8ff});
 }
 const mat=new T.MeshStandardMaterial({color:0xffffff,roughness:.96,metalness:.01});
 instances(new T.ConeGeometry(1,1,7),mat,list,false);
 if(caps.length){
  const capMat=new T.MeshStandardMaterial({color:0xffffff,roughness:.9,metalness:.01});
  instances(new T.ConeGeometry(1,1,7),capMat,caps,false);
 }
}

function vrBuildSkyEngine(){
 const fx=vrWorldFx||(vrWorldFx={coreLights:[],cloudSprites:[],lavaMat:null,embers:null});
 fx.cloudSprites=[];

 const mats={
  steel:standard(0x9db2c9,.32,.8),
  dark:standard(0x31435b,.42,.72),
  cable:standard(0xd7e4f2,.28,.86),
  glow:new T.MeshBasicMaterial({color:track.rail,toneMapped:false}),
  beacon:new T.MeshBasicMaterial({color:0xff3b4e,toneMapped:false})
 };

 if(vrBridges.length){
  const cloudTex=vrCloudTexture();
  const cloudMatA=new T.MeshBasicMaterial({map:cloudTex,transparent:true,opacity:.5,depthWrite:false,side:T.DoubleSide,color:0xffffff,fog:true});
  const cloudMatB=new T.MeshBasicMaterial({map:cloudTex,transparent:true,opacity:.34,depthWrite:false,side:T.DoubleSide,color:0xe9f4ff,fog:true});
  const cloudMatSprite=new T.SpriteMaterial({map:cloudTex,transparent:true,opacity:.44,depthWrite:false,fog:true,color:0xffffff});

  for(const b of vrBridges){
   const inBridge=i=>{const s=i*STEP;return s>=b.s0&&s<=b.s1;};

   // Illuminated parapet light strips.
   for(const side of [-1,1]){
    strip(
     s=>min(side*(roadHalfWidth(s)+1.43),side*(roadHalfWidth(s)+1.56)),
     s=>max(side*(roadHalfWidth(s)+1.43),side*(roadHalfWidth(s)+1.56)),
     .905,mats.glow,inBridge,2
    );
   }

   // Cable-stayed pylon pairs along the central span.
   const sA=b.s0+b.ramp*b.len;
   const sB=b.s1-b.ramp*b.len;
   const span=sB-sA;
   if(span>110){
    const g=new T.Group();
    const fracs=span>360?[.26,.5,.74]:[.32,.68];
    for(const f of fracs)vrBuildSkyTowerAt(g,b,lerp(sA,sB,f),sA,sB,mats);
    mergeParts(g);
    world.add(g);
   }

   // Cloud sea + drifting puffs under high spans.
   if(b.lift>=16)vrBuildCloudDeck(b,cloudMatA,cloudMatB,cloudMatSprite,fx);
  }
 }

 vrBuildCloudlinePeaks();
}

/* ======================= EARTH CORE ENGINE (v10) ======================= */

function vrBuildEarthCore(){
 if(!vrCore)return;
 const fx=vrWorldFx||(vrWorldFx={coreLights:[],cloudSprites:[],lavaMat:null,embers:null});
 fx.coreLights=[];
 fx.lavaMat=null;
 fx.embers=null;

 const c=vrCore;
 const c0=c.cavernS0,c1=c.cavernS1;
 const len=c1-c0;
 const Rmax=c.radius;
 const rise=c.riseLen;

 // BackSide: the shell is only visible from inside the cavern. Aerial / tour
 // cameras outside see through it to the road and lava instead of a black dome.
 const rockMat=new T.MeshStandardMaterial({vertexColors:true,side:T.BackSide,roughness:.93,metalness:.06});
 const basaltMat=new T.MeshStandardMaterial({color:0xffffff,roughness:.95,metalness:.04});
 const steel=standard(0x5b6c82,.38,.76);
 const darkSteel=standard(0x222c39,.5,.68);
 const glowOrange=new T.MeshBasicMaterial({color:0xff6a22,toneMapped:false});
 const glowWarm=new T.MeshBasicMaterial({color:0xfff0d8,toneMapped:false});

 /* 1. Volcanic cavern shell: throat at tunnel exit, expanding to a huge
       rock chamber, contracting to a reinforced surface portal. */
 const rows=Math.max(20,Math.ceil(len/4));
 const rad=34;
 const pos=[],col=[],idx=[];
 const cA=new T.Color(0x3c2f2d),cB=new T.Color(0x5a3a2c),cGlow=new T.Color(0x8a3a18);
 for(let i=0;i<=rows;i++){
  const s=lerp(c0,c1,i/rows);
  const r=vrCoreShellRadius(s);
  const amt=clamp((r-18)/(Rmax-18),0,1);
  for(let j=0;j<=rad;j++){
   const a=TAU*j/rad;
   const rough=(sin(a*5+s*.08)*.055+sin(a*11-s*.05)*.04+sin(a*19+s*.11)*.025)*amt*r;
   const rr=r-1.6+rough;
   const p=point(s,cos(a)*rr,sin(a)*rr+3);
   pos.push(p.x,p.y,p.z);
   const cc=cA.clone().lerp(cB,clamp(amt*.7+sin(a*3+s*.03)*.2,0,1));
   const bottom=clamp(-sin(a),0,1);
   cc.lerp(cGlow,bottom*.38*amt);
   cc.multiplyScalar(.7+amt*.22+sin(s*.07+a*7)*.08);
   col.push(cc.r,cc.g,cc.b);
   if(i<rows&&j<rad){
    const a0=i*(rad+1)+j,b0=a0+rad+1;
    idx.push(a0,b0,a0+1,b0,b0+1,a0+1);
   }
  }
 }
 const sg=new T.BufferGeometry();
 sg.setAttribute("position",new T.Float32BufferAttribute(pos,3));
 sg.setAttribute("color",new T.Float32BufferAttribute(col,3));
 sg.setIndex(idx);
 sg.computeVertexNormals();
 const shell=new T.Mesh(sg,rockMat);
 world.add(shell);

 /* 2. Reinforced portal rings at both cavern mouths + glow arcs. */
 for(const s of [c0,c1]){
  const fr=vrSurfaceFrame(s);
  const axis=new T.Vector3(fr.F.x,fr.F.y,fr.F.z).normalize();
  const ring=new T.Mesh(new T.TorusGeometry(18.4,2.1,10,40),darkSteel);
  ring.position.copy(point(s,0,3));
  ring.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),axis);
  world.add(ring);
  const arc=new T.Mesh(new T.TorusGeometry(17.1,.18,6,40,PI*1.2),glowOrange);
  arc.position.copy(ring.position);
  arc.quaternion.copy(ring.quaternion);
  arc.rotateZ(-PI*.1);
  world.add(arc);
  // hazard chevrons on both flanks of the portal
  for(const side of [-1,1]){
   for(let k=0;k<5;k++){
    const a=-PI*.18+k*.16;
    const hp=point(s,side*(17.6*Math.cos(a)),17.6*Math.sin(a)+3);
    const hz=box(world,glowWarm,hp.x,hp.y,hp.z,.24,.9,.3);
    hz.rotation.y=-heading(s);
   }
  }
 }

 /* 3. Animated GLSL lava river deep in the chamber. */
 const lavaS0=c0+rise*.32,lavaS1=c1-rise*.32;
 if(lavaS1-lavaS0>16){
  const lr=Math.max(22,Math.ceil((lavaS1-lavaS0)/3.5));
  const lc=16;
  const lp=[],luv=[],li=[];
  for(let i=0;i<=lr;i++){
   const s=lerp(lavaS0,lavaS1,i/lr);
   const hw=Math.max(14,vrCoreShellRadius(s)*1.35);
   for(let j=0;j<=lc;j++){
    const x=(j/lc-.5)*2*hw;
    const p=point(s,x,-30);
    lp.push(p.x,p.y,p.z);
    luv.push(j/lc,i/lr);
    if(i<lr&&j<lc){
     const a=i*(lc+1)+j,b=a+lc+1;
     li.push(a,a+1,b,a+1,b+1,b);
    }
   }
  }
  const lg=new T.BufferGeometry();
  lg.setAttribute("position",new T.Float32BufferAttribute(lp,3));
  lg.setAttribute("uv",new T.Float32BufferAttribute(luv,2));
  lg.setIndex(li);
  lg.computeBoundingSphere();

  const lavaMat=new T.ShaderMaterial({
   side:T.DoubleSide,
   uniforms:{uTime:{value:0}},
   vertexShader:[
    "uniform float uTime;",
    "varying vec2 vUv;",
    "varying float vHeat;",
    "void main(){",
    " vUv=uv;",
    " vec3 p=position;",
    " float wave=sin(p.x*.23+uTime*1.7)*.38+cos(p.z*.14-uTime*1.3)*.29+sin((p.x+p.z)*.31+uTime)*.16;",
    " p.y+=wave;",
    " vHeat=wave;",
    " gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);",
    "}"
   ].join("\\n"),
   fragmentShader:[
    "uniform float uTime;",
    "varying vec2 vUv;",
    "varying float vHeat;",
    "float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }",
    "float noise(vec2 p){ vec2 i=floor(p); vec2 f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y); }",
    "float fbm(vec2 p){ float v=0.0; float a=.5; for(int i=0;i<5;i++){ v+=a*noise(p); p=p*2.03+vec2(4.2,9.1); a*=.5; } return v; }",
    "void main(){",
    " vec2 p=vUv*vec2(12.0,85.0);",
    " float t=uTime*.14;",
    " vec2 warp=vec2(fbm(p*.65+vec2(t,-t)),fbm(p*.71+vec2(-t,t)));",
    " float n=fbm(p+warp*3.2+vec2(t,t*.4));",
    " float cracks=1.0-smoothstep(.015,.095,abs(n-.49));",
    " float heat=smoothstep(.32,.72,n);",
    " vec3 crust=vec3(.045,.008,.004);",
    " vec3 red=vec3(.65,.027,.002);",
    " vec3 orange=vec3(2.4,.24,.008);",
    " vec3 yellow=vec3(4.6,1.35,.12);",
    " vec3 color=mix(crust,red,smoothstep(.22,.52,n));",
    " color=mix(color,orange,heat);",
    " color+=yellow*cracks*1.15;",
    " color*=1.0+vHeat*.08;",
    " gl_FragColor=vec4(color,1.0);",
    " #include <tonemapping_fragment>",
    " #include <colorspace_fragment>",
    "}"
   ].join("\\n")
  });
  const lava=new T.Mesh(lg,lavaMat);
  lava.frustumCulled=false;
  world.add(lava);
  fx.lavaMat=lavaMat;
 }

 /* 4. Rising magma embers. */
 if(lavaS1-lavaS0>16){
  const EN=1100;
  const ePos=new Float32Array(EN*3),eBase=new Float32Array(EN*3),eSpeed=new Float32Array(EN),ePhase=new Float32Array(EN);
  const ernd=seeded(9911+trackIndex*53);
  for(let i=0;i<EN;i++){
   const s=lerp(lavaS0,lavaS1,ernd());
   const hw=Math.max(12,vrCoreShellRadius(s)*1.2);
   const lat=(ernd()*2-1)*hw*.85;
   const p=point(s,lat,-31);
   eBase[i*3]=p.x;eBase[i*3+1]=p.y;eBase[i*3+2]=p.z;
   eSpeed[i]=1.5+ernd()*5.5;
   ePhase[i]=ernd()*52;
  }
  const eg=new T.BufferGeometry();
  const attr=new T.BufferAttribute(ePos,3);
  attr.setUsage(T.DynamicDrawUsage);
  eg.setAttribute("position",attr);
  const embers=new T.Points(eg,new T.PointsMaterial({
   size:.95,
   map:vrEmberTexture(),
   transparent:true,
   opacity:.95,
   depthWrite:false,
   blending:T.AdditiveBlending,
   color:0xff8a3a,
   sizeAttenuation:true
  }));
  embers.frustumCulled=false;
  embers.visible=false;
  world.add(embers);
  fx.embers=embers;
  fx.emberAttr=attr;
  fx.emberBase=eBase;
  fx.emberSpeed=eSpeed;
  fx.emberPhase=ePhase;
  fx.emberPos=ePos;
  fx.emberCount=EN;
 }

 /* 5. Industrial tunnel support rings in the throat sections. */
 const rg=new T.Group();
 const ringAt=(s,heavy)=>{
  const r=Math.max(19,vrCoreShellRadius(s)-1.4);
  const n=22;
  for(let j=0;j<n;j++){
   const a=TAU*j/n,b=TAU*(j+1)/n;
   const A=point(s,cos(a)*r,sin(a)*r+3);
   const B=point(s,cos(b)*r,sin(b)*r+3);
   vrFxBeam(rg,heavy?steel:darkSteel,A,B,heavy?1.05:.45,.8);
   if(sin(a)>.3&&sin(b)>.3){
    const C=point(s,cos(a)*(r-1.1),sin(a)*(r-1.1)+3);
    const D=point(s,cos(b)*(r-1.1),sin(b)*(r-1.1)+3);
    vrFxBeam(rg,heavy?glowOrange:glowWarm,C,D,heavy?.22:.13,.13);
   }
  }
 };
 const ringStep=Math.max(8,Math.min(11,rise/5));
 let ringIdx=0;
 for(let s=c0+4;s<=c0+rise+2;s+=ringStep,ringIdx++)ringAt(s,ringIdx%3===0);
 ringIdx=0;
 for(let s=c1-rise-2;s<=c1-4;s+=ringStep,ringIdx++)ringAt(s,ringIdx%3===0);
 if(rg.children.length){mergeParts(rg);world.add(rg);}

 /* 6. Underground arch bridges over the lava. */
 const ag=new T.Group();
 const archS0=lavaS0+6,archS1=lavaS1-6;
 if(archS1-archS0>36){
  const count=clamp(Math.round((archS1-archS0)/66),1,5);
  for(let k=0;k<count;k++){
   const s=lerp(archS0,archS1,count===1?.5:k/(count-1));
   if(vrCoreShellRadius(s)<40)continue;
   const ar=22,seg=18;
   for(let i=0;i<seg;i++){
    const a=PI*i/seg,b=PI*(i+1)/seg;
    const A=point(s,cos(a)*ar,sin(a)*ar+1);
    const B=point(s,cos(b)*ar,sin(b)*ar+1);
    vrFxBeam(ag,darkSteel,A,B,1.15,.95);
    const C=point(s,cos(a)*(ar-.85),sin(a)*(ar-.85)+1);
    const D=point(s,cos(b)*(ar-.85),sin(b)*(ar-.85)+1);
    vrFxBeam(ag,glowOrange,C,D,.18,.18);
   }
   const w=roadHalfWidth(s);
   for(const side of [-1,1]){
    vrFxBeam(ag,darkSteel,point(s,side*ar,1),point(s,side*ar,-34),1.7,1.5);
    vrFxBeam(ag,steel,point(s,side*(ar-.5),-8),point(s,side*(w+1.2),-1),.85,.85);
    for(let i=0;i<5;i++){
     const x=side*(w+1.2+i*.35);
     const yy=Math.sqrt(Math.max(1,ar*ar-x*x))+1;
     vrFxBeam(ag,steel,point(s,x,yy),point(s+i*3.2,x,.2),.11,.11);
    }
   }
  }
 }
 if(ag.children.length){mergeParts(ag);world.add(ag);}

 /* 7. Volcanic rock formations clinging to the cavern walls. */
 const rockRnd=seeded(7711+trackIndex*29);
 const rocks=[];
 for(let i=0;i<130;i++){
  const s=lerp(lavaS0,lavaS1,rockRnd());
  const rr=vrCoreShellRadius(s);
  if(rr<34)continue;
  const a=rockRnd()*TAU;
  const r=rr-1.2-rockRnd()*4.2;
  const p=point(s,cos(a)*r,sin(a)*r+3);
  const sz=2.0+rockRnd()*4.0;
  rocks.push({
   x:p.x,y:p.y,z:p.z,
   w:sz,h:sz*(.7+rockRnd()*1.3),d:sz*(.8+rockRnd()*.8),
   rx:rockRnd()*PI,ry:rockRnd()*TAU,rz:rockRnd()*PI,
   color:rockRnd()>.45?0x2f2423:0x44291f
  });
 }
 if(rocks.length)instances(new T.DodecahedronGeometry(1,0),basaltMat,rocks,false);

 /* 8. Dynamic magma lights (flicker + intensity driven per frame). */
 if(lavaS1-lavaS0>16){
  for(const f of [.25,.5,.75]){
   const s=lerp(lavaS0,lavaS1,f);
   const l=new T.PointLight(0xff5a1c,0,150,1.7);
   l.position.copy(point(s,0,-6));
   world.add(l);
   fx.coreLights.push({light:l,base:460,phase:f*6.3});
  }
 }
}

const vrCoreFog=new T.Color(0x2a0f0a);
const vrCoreHemi=new T.Color(0xff6a2e);

/* Per-frame Sky & Core environment update: automatic fog/light transition,
   lava shader time, embers, flickering magma lights and drifting clouds. */
function vrWorldEngineUpdate(dt){
 const fx=vrWorldFx;
 const step=dt>0?dt:1/60;
 vrFxTime+=step;

 let coreT=0;
 if(vrCore){
  const q=mod((state==="preview"?preview.s:renderPlayer.s),track.length);
  if(q>=vrCore.s0&&q<=vrCore.s1)coreT=1;
  else if(q<vrCore.s0)coreT=1-vrSmoothstep(clamp((vrCore.s0-q)/26,0,1));
  else coreT=1-vrSmoothstep(clamp((q-vrCore.s1)/26,0,1));
  if(q<vrCore.s0-26||q>vrCore.s1+26)coreT=0;

  if(state==="race"){
   const inCavern=q>=vrCore.tunnelS1-2&&q<=vrCore.s1;
   if(inCavern&&!vrCoreInside){
    announce("EARTH CORE",1.05,"#ff7a2e");
    beep(110,.28,.2,"sawtooth");
   }
   vrCoreInside=inCavern;
  }else if(state==="garage"||state==="finished"){
   vrCoreInside=false;
  }
 }

 // The ambient sea / desert / lava floor plane sits at a fixed world height
 // and would cut straight through the lower cavern on low-altitude circuits.
 // Hide it while inside the core; the cavern's own lava river takes over.
 if(WTwater)WTwater.visible=coreT<0.55;

 if(coreT>0.001){
  if(scene.fog){
   scene.fog.color.lerp(vrCoreFog,coreT*.86);
   scene.fog.density*=1+coreT*1.05;
  }
  hemi.color.lerp(vrCoreHemi,coreT*.72);
  hemi.intensity*=1-coreT*.4;
  sun.intensity*=1-coreT*.8;
  rimLight.intensity*=1-coreT*.5;
  renderer.toneMappingExposure*=1+coreT*.1;
 }

 if(fx){
  if(fx.coreLights){
   for(const cl of fx.coreLights){
    const fl=1+sin(vrFxTime*7.3+cl.phase)*.07+cos(vrFxTime*13.2+cl.phase)*.045;
    cl.light.intensity=coreT*cl.base*fl;
   }
  }
  if(fx.lavaMat)fx.lavaMat.uniforms.uTime.value=vrFxTime;
  if(fx.embers){
   const vis=coreT>.02;
   fx.embers.visible=vis;
   if(vis){
    const p=fx.emberPos,b=fx.emberBase,sp=fx.emberSpeed,ph=fx.emberPhase,n=fx.emberCount;
    for(let i=0;i<n;i++){
     const k=i*3;
     const rise=(vrFxTime*sp[i]+ph[i])%52;
     p[k]=b[k]+sin(vrFxTime*.7+i)*1.6;
     p[k+1]=b[k+1]+rise;
     p[k+2]=b[k+2]+cos(vrFxTime*.52+i)*1.8;
    }
    fx.emberAttr.needsUpdate=true;
   }
  }
  if(fx.cloudSprites){
   for(const cs of fx.cloudSprites){
    cs.sprite.position.x=cs.x+sin(vrFxTime*.035+cs.phase)*cs.amp;
    cs.sprite.position.z=cs.z+cos(vrFxTime*.028+cs.phase*1.3)*cs.amp*.7;
   }
  }
 }
}

function vrBuildTrackGear(){
 vrGearBuilt=false;`);

/* ============================ BUILD ORDER ============================ */
patch("wtbuild-reset",
` WTmoving=[];
 WTwater=null;
 WTsector=-1;

 disposeWorld();

 track=tracks[trackIndex];`,
` WTmoving=[];
 WTwater=null;
 WTsector=-1;

 disposeWorld();
 vrCore=null;
 vrWorldFx=null;
 vrCoreInside=false;
 vrFxTime=0;

 track=tracks[trackIndex];`);

patch("wtbuild-sky",
` makeRoad();
 vrBuildBridges();
 vrBuildStuntSupports();`,
` makeRoad();
 vrBuildBridges();
 vrBuildSkyEngine();
 vrBuildStuntSupports();`);

patch("wtbuild-core",
` makeRain();
 vrBuildTunnels();
 vrBuildTrackGear();`,
` makeRain();
 vrBuildTunnels();
 vrBuildEarthCore();
 vrBuildTrackGear();`);

/* ============================ UPDATE HOOKS ============================ */
patch("frame-engine-update",
` vrUpdateLighting(dt);
 WTupdate(dt);
 if(!vrNoAutoRender)renderer.render(scene,camera);`,
` vrUpdateLighting(dt);
 WTupdate(dt);
 vrWorldEngineUpdate(dt);
 if(!vrNoAutoRender)renderer.render(scene,camera);`);

patch("debug-draw-engine",
`  else updateModels(1);
  updateCamera(1/60);
  sky.position.copy(camera.position);
  renderer.render(scene,camera);
  return true;`,
`  else updateModels(1);
  updateCamera(1/60);
  sky.position.copy(camera.position);
  vrWorldEngineUpdate(1/60);
  renderer.render(scene,camera);
  return true;`);

patch("debug-status-engine",
`  airH:player.airH,
  roof:!!player.roof,
  purge:vrPurgeStats,`,
`  airH:player.airH,
  roof:!!player.roof,
  purge:vrPurgeStats,
  core:vrCore?{
   s0:Number(vrCore.s0.toFixed(1)),
   s1:Number(vrCore.s1.toFixed(1)),
   depth:Number(vrCore.depth.toFixed(1)),
   radius:vrCore.radius
  }:null,
  engine:{
   lava:!!(vrWorldFx&&vrWorldFx.lavaMat),
   embers:!!(vrWorldFx&&vrWorldFx.embers),
   coreLights:vrWorldFx&&vrWorldFx.coreLights?vrWorldFx.coreLights.length:0,
   cloudSprites:vrWorldFx&&vrWorldFx.cloudSprites?vrWorldFx.cloudSprites.length:0
  },`);

if (dry) {
  console.log("DRY OK — " + applied.length + " patches matched");
  process.exit(0);
}
fs.writeFileSync(output, source, "utf8");
console.log("VOLT RUSH 10.0 built: " + output + " (" + applied.length + " patches, " + source.length + " chars)");
