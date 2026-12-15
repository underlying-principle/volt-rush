#!/usr/bin/env node
/* VOLT RUSH 9.0 — global road, physics, collision and environment clearance pass.
   Usage: node tools/apply-volt-rush-9.js [input.html] [output.html] [--dry]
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
patch("title", `<title>VOLT RUSH — WORLD TOUR 8.0</title>`, `<title>VOLT RUSH — WORLD TOUR 9.0</title>`);
patch("subtitle", ` subtitle.textContent="WORLD TOUR / 8.0";`, ` subtitle.textContent="WORLD TOUR / 9.0";`);
patch("export", `  a.download="Volt-Rush-World-Tour-8.0.html";`, `  a.download="Volt-Rush-World-Tour-9.0.html";`);

/* ============================ ROAD MARKINGS (soft, weathered paint) ============================ */
patch("line-helper",
`function makeRoad(){
 const asphaltTexture=trackIndex===0?`,
`/* v9: soft-edged weathered paint for lane lines. The ribbon keeps its true
   width while the alpha map feathers the edge and wears the paint down, so
   high-altitude roads no longer show razor-cut, stair-stepped lane lines. */
const vrLineTexCache=new Map();
function vrRoadLineTexture(hex,wear=.5){
 const key=hex+"_"+wear;
 if(vrLineTexCache.has(key))return vrLineTexCache.get(key);
 const tex=canvasTexture(64,256,(g,w,h)=>{
  const c=new T.Color(hex);
  const cr=Math.round(c.r*255),cg=Math.round(c.g*255),cb=Math.round(c.b*255);
  const img=g.createImageData(w,h);
  const rnd=seeded((hex|0)+Math.round(wear*100)+17);
  for(let y=0;y<h;y++){
   for(let x=0;x<w;x++){
    const u=(x+.5)/w;
    const edge=Math.min(u,1-u);
    // Feathered outer 20% of the stripe; the paint is opaque in the middle.
    let a=clamp((edge-.035)/.14,0,1);
    a=a*a*(3-2*a);
    const n=rnd();
    // Worn nicks and tyre-rub patches along the lane.
    if(n<.045*wear*(.5+Math.abs(u-.5)*1.4))a*=.18;
    const grain=.84+rnd()*.16;
    const v=228+rnd()*27;
    const i=(y*w+x)*4;
    img.data[i]=clamp(Math.round(cr*v/255*grain+12),0,255);
    img.data[i+1]=clamp(Math.round(cg*v/255*grain+12),0,255);
    img.data[i+2]=clamp(Math.round(cb*v/255*grain+12),0,255);
    img.data[i+3]=Math.round(255*a*(.86+.14*rnd()));
   }
  }
  g.putImageData(img,0,0);
 });
 tex.wrapS=T.ClampToEdgeWrapping;
 tex.wrapT=T.RepeatWrapping;
 tex.anisotropy=min(16,renderer.capabilities.getMaxAnisotropy());
 vrGlobalTextures.add(tex);
 vrLineTexCache.set(key,tex);
 return tex;
}
function vrLineMaterial(hex,wear,decalOpts){
 return new T.MeshStandardMaterial({
  color:0xffffff,
  map:vrRoadLineTexture(hex,wear),
  roughness:.66,metalness:.02,
  transparent:true,depthWrite:false,
  ...decalOpts
 });
}

function makeRoad(){
 const asphaltTexture=trackIndex===0?`);

patch("line-asphalt-aniso",
` asphaltTexture.wrapS=T.RepeatWrapping;
 asphaltTexture.wrapT=T.RepeatWrapping;`,
` asphaltTexture.wrapS=T.RepeatWrapping;
 asphaltTexture.wrapT=T.RepeatWrapping;
 asphaltTexture.anisotropy=min(16,renderer.capabilities.getMaxAnisotropy());`);

patch("line-white-mat",
` const white=new T.MeshStandardMaterial({
  color:trackIndex===0?0xe7edf2:0xf5f9ff,
  roughness:.52,metalness:.03,...decalOpts
 });`,
` const white=vrLineMaterial(trackIndex===0?0xdfe7ee:0xe9f0f8,.55,decalOpts);`);

patch("line-amber-mat",
`  const amber=new T.MeshStandardMaterial({
   color:0xffc14a,roughness:.5,metalness:.05,...decalOpts
  });`,
`  const amber=vrLineMaterial(0xffc14a,.42,decalOpts);`);

/* ============================ 3D SPLIT MEDIAN ============================ */
patch("extrude-helper",
`function vrBuildSplitRoutes(){`,
`/* Sweep a cross-section [{x:lateral,h:height},...] along the ribbon. Each quad
   gets its own vertices so concrete islands and parapets shade with crisp faces. */
function vrExtrudeSection(sectionFn,condition,mat,sub=1){
 const positions=[];
 for(let i=0;i<sampleCount;i++){
  if(condition&&!condition(i))continue;
  const s0=i*track.length/sampleCount;
  const s1=(i+1)*track.length/sampleCount;
  for(let k=0;k<sub;k++){
   const sa=lerp(s0,s1,k/sub),sb=lerp(s0,s1,(k+1)/sub);
   const A=sectionFn(sa),B=sectionFn(sb);
   if(!A||!B||A.length<2)continue;
   for(let p=0;p<A.length-1;p++){
    const a=point(sa,A[p].x,A[p].h);
    const b=point(sa,A[p+1].x,A[p+1].h);
    const c=point(sb,B[p+1].x,B[p+1].h);
    const d=point(sb,B[p].x,B[p].h);
    for(const q of [a,b,c,a,c,d])positions.push(q.x,q.y,q.z);
   }
  }
 }
 if(!positions.length)return null;
 const g=new T.BufferGeometry();
 g.setAttribute("position",new T.Float32BufferAttribute(positions,3));
 g.computeVertexNormals();
 mat.side=T.DoubleSide;
 const mesh=addMesh(world,g,mat);
 mesh.receiveShadow=true;
 mesh.castShadow=true;
 return mesh;
}

function vrBuildSplitRoutes(){`);

patch("split-routes",
` const medianMat=standard(0x9fb0c2,.52,.3);
 const glow=basic(0x7dfcff);

 for(const sp of vrSplits){
  const inSplit=i=>{
   const s=i*STEP;
   return vrSplitAt(s)===sp;
  };

  strip(
   s=>-.9*vrSplitBell(s,sp),
   s=>.9*vrSplitBell(s,sp),
   .40,medianMat,inSplit,2
  );

  strip(
   s=>-.085*vrSplitBell(s,sp),
   s=>.085*vrSplitBell(s,sp),
   .425,glow,inSplit,2
  );
 }
}`,
` const medianMat=standard(0xb7c3d1,.74,.1);
 const medianBase=standard(0x77879a,.86,.06);
 const glow=basic(0x7dfcff);
 const studMat=basic(0xffc14a);

 for(const sp of vrSplits){
  const inSplit=i=>{
   const s=i*STEP;
   return vrSplitAt(s)===sp;
  };

  // Raised concrete island with sloped kerb walls, a flat top cap and a
  // separate base plinth so it reads as a solid 3D divider, not a flat ribbon.
  vrExtrudeSection(s=>{
   const k=vrSplitBell(s,sp);
   if(k<.002)return null;
   const w=k*1.16;
   return [
    {x:-w,h:.02},
    {x:-w*.99,h:.22},
    {x:-w*.86,h:.56},
    {x:-w*.70,h:.68},
    {x:w*.70,h:.68},
    {x:w*.86,h:.56},
    {x:w*.99,h:.22},
    {x:w,h:.02}
   ];
  },inSplit,medianMat,2);

  vrExtrudeSection(s=>{
   const k=vrSplitBell(s,sp);
   if(k<.002)return null;
   const w=k*1.30;
   return [{x:-w,h:-.02},{x:-w,h:.10},{x:w,h:.10},{x:w,h:-.02}];
  },inSplit,medianBase,2);

  // Flush cyan light strip inlaid along the crown of the island.
  strip(
   s=>-.11*vrSplitBell(s,sp),
   s=>.11*vrSplitBell(s,sp),
   .692,glow,inSplit,2
  );

  // Amber reflector studs on both kerb shoulders every 9 m.
  for(let s=sp.s0+6;s<sp.s1-4;s+=9){
   const k=vrSplitBell(s,sp);
   if(k<.25)continue;
   const a=heading(s);
   for(const side of [-1,1]){
    const p=point(s,side*.84*k,.60);
    const stud=box(world,studMat,p.x,p.y,p.z,.16,.12,.42);
    stud.rotation.y=-a;
   }
  }
 }
}`);

patch("grid-base-y",
`  samples.push({
   x:fp.x,y:fp.y,z:fp.z,
   angle:fp.angle,s:fp.s
  });`,
`  samples.push({
   x:fp.x,y:fp.y,z:fp.z,by:fp.by,
   angle:fp.angle,s:fp.s
  });`);

patch("nearest-base-y",
` return bestP?{dist:bestD,y:bestP.y,s:bestP.s}:null;`,
` // v9: clearance decisions use the BASE road elevation, not the lifted
 // loop/corkscrew ribbon height, so nearby hills are cut down below the
 // inverted ribbon instead of stopping at its lifted height. topY keeps the
 // actual (possibly lifted) ribbon height for bridge deck clearance checks.
 return bestP?{dist:bestD,y:(bestP.by!==undefined?bestP.by:bestP.y),topY:bestP.y,s:bestP.s}:null;`);

patch("bridge-clearance-top",
`   const deck=p.y+vrBridgeLift(s+d,cand);
   if(abs(deck-near.y)<9)return null;`,
`   const deck=p.y+vrBridgeLift(s+d,cand);
   if(abs(deck-near.y)<9||abs(deck-near.topY)<9)return null;`);

/* ============================ TERRAIN CLEARANCE FOR STUNTS ============================ */
patch("terrain-weight-stunts",
`function vrLoopTerrainWeight(s){
 for(let i=0;i<vrZones.length;i++){
  const z=vrZones[i];
  if(z.kind!=="loop")continue;
  const d=s<z.s0?z.s0-s:s>z.s1?s-z.s1:0;
  if(d<55)return 1-vrSmoothstep(d/55);
 }
 return 0;
}`,
`function vrLoopTerrainWeight(s){
 // v9: keep hillsides and dunes out of every rotated stunt ribbon. The
 // corkscrew sweeps ~25 m sideways and 12 m up, and the wall ride lifts and
 // banks the road; flattening the terrain around them stops rock walls
 // slicing through the ribbon or swallowing the chase camera.
 for(let i=0;i<vrZones.length;i++){
  const z=vrZones[i];
  if(z.kind!=="loop"&&z.kind!=="corkscrew"&&z.kind!=="bank")continue;
  const rim=z.kind==="loop"?55:46;
  const d=s<z.s0?z.s0-s:s>z.s1?s-z.s1:0;
  if(d<rim)return 1-vrSmoothstep(d/rim);
 }
 return 0;
}`);

patch("terrain-c1-base-anchor",
`    for(let j=0;j<distances.length;j++){
     const d=distances[j];
     const p=point(s,side*d);
     const n=WTnoise(p.x,p.z);`,
`    for(let j=0;j<distances.length;j++){
     const d=distances[j];
     let p=point(s,side*d);
     if(loopFlat>0.001){
      // Anchor the flattened stunt clearing to the base road, not the lifted
      // loop / corkscrew ribbon, or the terrain rises with the stunt itself.
      const bp=vrBasePointAt(s,side*d,0);
      p=V(lerp(p.x,bp.x,loopFlat),lerp(p.y,bp.y,loopFlat),lerp(p.z,bp.z,loopFlat));
     }
     const n=WTnoise(p.x,p.z);`);

patch("terrain-base-anchor",
`   for(let j=0;j<offsets.length;j++){
    const d=wRoad+offsets[j];
    const p=point(s,side*d);
    const n=WTnoise(p.x,p.z);`,
`   for(let j=0;j<offsets.length;j++){
    const d=wRoad+offsets[j];
    let p=point(s,side*d);
    if(loopFlat>0.001){
     // Anchor the flattened stunt clearing to the base road so hillsides do
     // not follow the lifted corkscrew / bank / loop ribbon into the air.
     const bp=vrBasePointAt(s,side*d,0);
     p=V(lerp(p.x,bp.x,loopFlat),lerp(p.y,bp.y,loopFlat),lerp(p.z,bp.z,loopFlat));
    }
    const n=WTnoise(p.x,p.z);`);

/* ============================ LOOP REDESIGN ============================ */
patch("loop-plan-primary",
` if(seg){
  const len=clamp(seg.length-48,54,66);
  const mid=(seg.s0+seg.s1)/2;
  pushZone("loop",mid-len/2,mid+len/2,{
   dir:trackIndex%2?-1:1,
   loopA:-1.0,
   narrow:.46,
   narrowSpan:16
  });
 }else{
  const wins=vrLowCurvWindows(60,190,L-165);
  const w=wins.find(item=>!vrZoneOverlap(item.s0,item.s1,82));
  if(w)pushZone("loop",w.s0,w.s1,{
   dir:trackIndex%2?-1:1,
   loopA:-1.0,
   narrow:.46,
   narrowSpan:16
  });
 }`,
` if(seg){
  // v9: a longer, vertically compressed clothoid. The entry eases into the
  // climb over ~30 m instead of kicking up like a vertical wall, and the
  // loop reads as a stretched coaster inversion rather than a brick face.
  const len=clamp(seg.length-18,66,92);
  const mid=(seg.s0+seg.s1)/2;
  pushZone("loop",mid-len/2,mid+len/2,{
   dir:trackIndex%2?-1:1,
   loopA:-1.0,
   loopScale:.70,
   narrow:.46,
   narrowSpan:16
  });
 }else{
  const wins=vrLowCurvWindows(84,200,L-165);
  const w=wins.find(item=>!vrZoneOverlap(item.s0,item.s1,82));
  if(w)pushZone("loop",w.s0,w.s1,{
   dir:trackIndex%2?-1:1,
   loopA:-1.0,
   loopScale:.70,
   narrow:.46,
   narrowSpan:16
  });
 }`);

patch("loop-height",
`   z.loopF={x:F0x,z:F0z};
   z.loopD=D;
   z.loopH=D*ymax/Dn;`,
`   z.loopF={x:F0x,z:F0z};
   z.loopD=D;
   z.loopH=D*ymax/Dn*(z.loopScale||1);`);

patch("loop-frame",
`  const u=clamp((s-z.s0)/z.len,0,1);
  const A=z.loopA!==undefined?z.loopA:-1.0;
  const th=TAU*u+A*sin(TAU*u);
  const p=Math.atan(grade(s));
  const cf=cos(p),sf=sin(p);
  const F0=z.loopF||{x:sin(a),z:-cos(a)};

  // Tangent of  F0·cos(th)·cos(p) + Up·(sin(th)+cos(th)·sin(p))
  let Fx=F0.x*cos(th)*cf;
  let Fy=sin(th)+cos(th)*sf;
  let Fz=F0.z*cos(th)*cf;
  const fl=Math.hypot(Fx,Fy,Fz)||1;`,
`  const u=clamp((s-z.s0)/z.len,0,1);
  const A=z.loopA!==undefined?z.loopA:-1.0;
  const vscale=z.loopScale||1;
  const th=TAU*u+A*sin(TAU*u);
  const p=Math.atan(grade(s));
  const cf=cos(p),sf=sin(p);
  const F0=z.loopF||{x:sin(a),z:-cos(a)};

  // Exact tangent of the vertically compressed clothoid:
  // d/ds = F0·cos(th)·cos(p) + Up·(sin(th)·vscale + cos(th)·sin(p)).
  let Fx=F0.x*cos(th)*cf;
  let Fy=sin(th)*vscale+cos(th)*sf;
  let Fz=F0.z*cos(th)*cf;
  const fl=Math.hypot(Fx,Fy,Fz)||1;`);

patch("loop-skin-color",
` const loopSkin=new T.MeshStandardMaterial({
  color:0x24365a,
  emissive:0x0d2f55,
  emissiveIntensity:.75,
  roughness:.46,
  metalness:.55,
  side:T.DoubleSide
 });`,
` const loopSkin=new T.MeshStandardMaterial({
  color:0x33496e,
  emissive:0x102f52,
  emissiveIntensity:.55,
  roughness:.58,
  metalness:.42,
  side:T.DoubleSide
 });`);

patch("loop-truss",
`   mergeParts(g);
   world.add(g);
   continue;
  }

  // Mega ramp: trestle piers under the rising deck so the huge kicker reads`,
`   mergeParts(g);
   world.add(g);

   // v9: side trusses along both edges turn the ribbon into an engineered
   // coaster loop instead of a lone wall of asphalt.
   const railMat=standard(0x9fb2c9,.34,.78);
   const strutMat=standard(0x4d5f7a,.56,.5);
   for(const side of [-1,1]){
    const pts=[];
    const steps=56;
    for(let i=0;i<=steps;i++){
     const s=z.s0+z.len*i/steps;
     const fr=vrStuntFrame(s);
     if(!fr)continue;
     const w=roadHalfWidth(s)+.52;
     const c=point(s,side*w,.42);
     pts.push(V(c.x,c.y,c.z));
    }
    if(pts.length>3){
     const tube=new T.TubeGeometry(new T.CatmullRomCurve3(pts),84,.135,6,false);
     addMesh(world,tube,railMat);
    }
    const sg=new T.Group();
    for(let s=z.s0+2.2;s<z.s1-1;s+=4.6){
     const fr=vrStuntFrame(s);
     if(!fr)continue;
     const w=roadHalfWidth(s)+.52;
     const c=point(s,side*w,.08);
     const strut=addMesh(sg,new T.BoxGeometry(.15,1.05,.15),strutMat);
     strut.position.set(c.x,c.y,c.z);
     strut.quaternion.setFromRotationMatrix(
      new T.Matrix4().makeBasis(
       new T.Vector3(fr.R.x,fr.R.y,fr.R.z),
       new T.Vector3(fr.U.x,fr.U.y,fr.U.z),
       new T.Vector3(-fr.F.x,-fr.F.y,-fr.F.z)
      )
     );
    }
    mergeParts(sg);
    world.add(sg);
   }
   continue;
  }

  // Mega ramp: trestle piers under the rising deck so the huge kicker reads`);

/* ============================ TUNNELS (thicker roof + parapet) ============================ */
patch("tunnel-roof-height",
`  // Roof over the full tunnel span.
  strip(s=>-edge(s),s=>edge(s),6.15,concrete,inTunnel,2);

  // Solid side walls.`,
`  // Roof over the full tunnel span (top surface is solid, drivable concrete).
  strip(s=>-edge(s),s=>edge(s),6.40,concrete,inTunnel,2);

  // Low roof parapets keep a car that lands on the concrete roof contained.
  for(const side of [-1,1]){
   vrExtrudeSection(s=>{
    const e=side*(edge(s)-.04),o=side*(edge(s)+.44);
    return [{x:e,h:6.38},{x:e,h:6.86},{x:o,h:6.86},{x:o,h:6.38}];
   },inTunnel,concrete,1);
  }

  // Solid side walls.`);

patch("tunnel-wall-height",
`    const C=point(s2,e2,6.15),D=point(s,e1,6.15);`,
`    const C=point(s2,e2,6.40),D=point(s,e1,6.40);`);

patch("tunnel-portal",
`    const pillar=addMesh(world,new T.BoxGeometry(.48,6.2,.48),dark);
    pillar.position.copy(point(s,side*w,3.1));
    pillar.rotation.y=-a;
   }

   const beam=addMesh(world,new T.BoxGeometry(w*2,.42,.55),dark);
   beam.position.copy(point(s,0,6.04));
   beam.rotation.y=-a;

   const light=addMesh(world,new T.BoxGeometry(w*1.7,.1,.2),lamp);
   light.position.copy(point(s,0,5.78));
   light.rotation.y=-a;`,
`    const pillar=addMesh(world,new T.BoxGeometry(.48,6.46,.48),dark);
    pillar.position.copy(point(s,side*w,3.23));
    pillar.rotation.y=-a;
   }

   const beam=addMesh(world,new T.BoxGeometry(w*2,.42,.55),dark);
   beam.position.copy(point(s,0,6.28));
   beam.rotation.y=-a;

   const light=addMesh(world,new T.BoxGeometry(w*1.7,.1,.2),lamp);
   light.position.copy(point(s,0,6.02));
   light.rotation.y=-a;`);

/* ============================ BRIDGE PARAPETS ============================ */
patch("bridge-parapet",
`  // Twin piers down to the terrain the span is crossing.`,
`  // v9: solid concrete parapets along the outer deck edges. High-altitude
  // spans now read as engineered roads with real shoulders instead of a
  // paper-thin ribbon with razor edges.
  const parapetMat=standard(0xa7b3c2,.84,.08);
  const parapetCap=standard(0xd7dfea,.7,.12);
  for(const side of [-1,1]){
   vrExtrudeSection(s=>{
    const e=side*(roadHalfWidth(s)+1.42),o=side*(roadHalfWidth(s)+1.88);
    return [{x:e,h:-.08},{x:e,h:.84},{x:o,h:.84},{x:o,h:-.55}];
   },inBridge,parapetMat,1);
   strip(
    s=>min(side*(roadHalfWidth(s)+1.40),side*(roadHalfWidth(s)+1.90)),
    s=>max(side*(roadHalfWidth(s)+1.40),side*(roadHalfWidth(s)+1.90)),
    .875,parapetCap,inBridge,2
   );
  }

  // Twin piers down to the terrain the span is crossing.`);

/* ============================ ENVIRONMENT CLEARANCE PURGE ============================ */
patch("clear-of-road-extra",
`function vrClearOfRoad(x,z,margin=4){
 if(!vrTrackGrid)return true;
 const gx=Math.floor(x/VR_GRID_CELL);
 const gz=Math.floor(z/VR_GRID_CELL);
 for(let dx=-1;dx<=1;dx++){
  for(let dz=-1;dz<=1;dz++){
   const cell=vrTrackGrid.get((gx+dx)+"_"+(gz+dz));
   if(!cell)continue;
   for(let i=0;i<cell.length;i++){
    const p=cell[i];
    const w=roadHalfWidth(p.s);
    if(Math.hypot(p.x-x,p.z-z)<w+margin)return false;
   }
  }
 }
 return true;
}`,
`/* v9: extra lateral keep-out around rotated stunt ribbons. A banked or
   corkscrew road swings sideways and upward; buildings need a much wider
   berth there or the lifted ribbon slices straight through them. */
function vrRoadCorridorExtra(s){
 const z=vrZoneAt(s);
 if(!z)return 0;
 if(z.kind==="corkscrew")return 13;
 if(z.kind==="bank")return 9;
 if(z.kind==="loop")return 5;
 if(z.kind==="ramp")return 3;
 return 0;
}

function vrClearOfRoad(x,z,margin=4){
 if(!vrTrackGrid)return true;
 const gx=Math.floor(x/VR_GRID_CELL);
 const gz=Math.floor(z/VR_GRID_CELL);
 for(let dx=-1;dx<=1;dx++){
  for(let dz=-1;dz<=1;dz++){
   const cell=vrTrackGrid.get((gx+dx)+"_"+(gz+dz));
   if(!cell)continue;
   for(let i=0;i<cell.length;i++){
    const p=cell[i];
    const w=roadHalfWidth(p.s)+vrRoadCorridorExtra(p.s);
    if(Math.hypot(p.x-x,p.z-z)<w+margin)return false;
   }
  }
 }
 return true;
}

/* v9: final safety net. After all scenery for a circuit has been emitted, test
   every small mesh / instanced prop against the real 3D road ribbon (following
   bank, corkscrew sweep, loop inversion and bridge lift) and remove anything
   that still touches the drivable corridor. This is what guarantees that no
   building, tree, rock, dune prop or concrete slab can sit on the track. */
let vrPurgeStats={removed:0,meshes:0};
function vrPurgeRoadObstacles(startIdx=0){
 const probes=[];
 const grid=new Map();
 const CS=10;
 const L=track.length;
 // Dense sampling of the drivable corridor volume: every 1.5 m along the
 // ribbon, 13 lateral columns across the full road + 2.35 m shoulder, and
 // 11 height layers up to 9.8 m so even small foliage clumps cannot slip
 // between probes.
 for(let s=0;s<L;s+=1.5){
  const w=roadHalfWidth(s)+2.35;
  for(let li=0;li<=12;li++){
   const lat=(li/6-1)*w;
   for(const h of [.3,1.0,1.8,2.6,3.4,4.3,5.2,6.2,7.3,8.5,9.8]){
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
 const mat4=new T.Matrix4(),inv=new T.Matrix4(),v=new T.Vector3(),box=new T.Box3();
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
   if(tri>2500)continue; // terrain, water, big merged road structures
   const count=o.isInstancedMesh?o.count:1;
   let killed=0;
   for(let k=0;k<count;k++){
    if(o.isInstancedMesh){o.getMatrixAt(k,mat4);mat4.premultiply(o.matrixWorld);}
    else mat4.copy(o.matrixWorld);
    box.makeEmpty();
    for(let c=0;c<8;c++){
     v.set(c&1?bb.max.x:bb.min.x,c&2?bb.max.y:bb.min.y,c&4?bb.max.z:bb.min.z).applyMatrix4(mat4);
     box.expandByPoint(v);
    }
    const x0=Math.floor(box.min.x/CS),x1=Math.floor(box.max.x/CS);
    const z0=Math.floor(box.min.z/CS),z1=Math.floor(box.max.z/CS);
    if(x1-x0>10||z1-z0>10)continue;
    inv.copy(mat4).invert();
    // World-space 0.9 m pad converted to the instance's local axes. Squashed
    // props (thin sign plates, slabs, flattened foliage) need a much larger
    // local pad on their thin axis, otherwise probes step right over them.
    const e=mat4.elements;
    const psx=Math.hypot(e[0],e[1],e[2])||1;
    const psy=Math.hypot(e[4],e[5],e[6])||1;
    const psz=Math.hypot(e[8],e[9],e[10])||1;
    const padX=.9/psx,padY=.9/psy,padZ=.9/psz;
    let hit=false;
    for(let gx=x0;gx<=x1&&!hit;gx++){
     for(let gz=z0;gz<=z1&&!hit;gz++){
      const cell=grid.get(gx+"_"+gz);
      if(!cell)continue;
      for(let n=0;n<cell.length;n++){
       const pi=cell[n]*3;
       const wx=probes[pi],wy=probes[pi+1],wz=probes[pi+2];
       if(wx<box.min.x-.9||wx>box.max.x+.9||wy<box.min.y-.9||wy>box.max.y+.9||wz<box.min.z-.9||wz>box.max.z+.9)continue;
       v.set(wx,wy,wz).applyMatrix4(inv);
       // 0.9 m pad closes the gap between adjacent probes, so small props
       // cannot slip between samples; it also gives the corridor a little
       // extra breathing room for the player's view.
       if(v.x>bb.min.x-padX&&v.x<bb.max.x+padX&&v.y>bb.min.y-padY&&v.y<bb.max.y+padY&&v.z>bb.min.z-padZ&&v.z<bb.max.z+padZ){hit=true;break;}
      }
     }
    }
    if(hit){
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
 vrPurgeStats={removed,meshes};
 return vrPurgeStats;
}`);

patch("wtbuild-purge",
` vrRawPoint=true;
 try{
  WTterrain();
  WTmountainRange();
  WTmakeWater();
  WTmakeScenery();
  WTroadDetails();
  vrBuildLandmarks();
 }finally{
  vrRawPoint=false;
 }`,
` // Everything from terrain to landmark scenery is environment; road decks,
 // bridges, supports and split islands were added before this marker and are
 // never touched by the clearance purge below.
 const vrEnvStart=world.children.length;
 vrRawPoint=true;
 try{
  WTterrain();
  WTmountainRange();
  WTmakeWater();
  WTmakeScenery();
  WTroadDetails();
  vrBuildLandmarks();
 }finally{
  vrRawPoint=false;
 }
 vrPurgeRoadObstacles(vrEnvStart);`);

/* ============================ CAR POSE / PITCH ============================ */
patch("placecar-frame",
`function placeCar(car,s,x,yaw=0,pitchOverride=null,air=null){
 const f=vrSurfaceFrame(s);`,
`function placeCar(car,s,x,yaw=0,pitchOverride=null,air=null){
 // Grounded cars always use the exact surface frame at s; only airborne arcs
 // use the explicit pitch override so slopes never lag behind the chassis.
 const f=vrSurfaceFrame(s,pitchOverride);`);

patch("player-pose-call",
` placeCar(hero,renderPlayer.s,renderPlayer.x,renderPlayer.yaw,renderPlayer.pitch,{
  h:renderPlayer.airH,
  spin:0,
  roll:renderPlayer.airRoll||0
 });`,
` placeCar(hero,renderPlayer.s,renderPlayer.x,renderPlayer.yaw,null,{
  h:renderPlayer.airH,
  spin:0,
  roll:renderPlayer.airRoll||0,
  pitch:player.air?player.airPitch:0
 });`);

patch("enemy-pose-call",
`  placeCar(
   enemy.model,es,ex,
   enemy.yaw||0,
   enemy.pitch,
   {
    h:(enemy.airH||0)+(enemy.hopY||0),
    spin:enemy.spin||0,
    roll:enemy.wreck>0?sin(elapsed*19+enemy.phase)*.12:0,
    pitch:eAirPitch
   }
  );`,
`  placeCar(
   enemy.model,es,ex,
   enemy.yaw||0,
   null,
   {
    h:(enemy.airH||0)+(enemy.hopY||0),
    spin:enemy.spin||0,
    roll:enemy.wreck>0?sin(elapsed*19+enemy.phase)*.12:0,
    pitch:eAirPitch
   }
  );`);

patch("renderplayer-air",
` renderPlayer.air=player.air;
 renderPlayer.airH=player.airH;`,
` renderPlayer.air=player.air;
 renderPlayer.roof=!!player.roof;
 renderPlayer.airH=player.airH;`);

/* ============================ CAMERA GROUND CLEARANCE ============================ */
patch("camera-tunnel-roof",
` if(tunnelHere&&!inLoop&&cameraMode!==2){
  distance=min(distance,6.2);
  height=min(height,2.15);
 }`,
` if(tunnelHere&&!inLoop&&cameraMode!==2&&renderPlayer.airH<3.0){
  distance=min(distance,6.2);
  height=min(height,2.15);
 }`);

patch("camera-crest-clearance",
` camera.lookAt(cameraTarget);

 // Derive camera roll from the same bank + lateral load source as the car body.`,
` // v9: never let the smoothed chase camera dip under the road surface on a
 // steep climb or over a crest. Find the closest road centre behind the car
 // and keep a real clearance above the asphalt.
 if(!inLoop&&cameraMode!==2&&!stunt){
  let bestS=rs,bestD=1e9;
  for(let k=0;k<=6;k++){
   const cs=rs-k*1.7;
   const cp=point(cs,0,0);
   const d=(cp.x-camera.position.x)*(cp.x-camera.position.x)+(cp.z-camera.position.z)*(cp.z-camera.position.z);
   if(d<bestD){bestD=d;bestS=cs;}
  }
  const lw=roadHalfWidth(bestS);
  const gp=point(bestS,clamp(rx,-lw+1,lw-1),0);
  const minCamY=gp.y+.62;
  if(camera.position.y<minCamY)camera.position.y=minCamY;
 }

 camera.lookAt(cameraTarget);

 // Derive camera roll from the same bank + lateral load source as the car body.`);

/* ============================ STEERING: SMOOTHER + LOOSER ============================ */
patch("steer-smoothing",
` // Smoothed steering: keyboard taps ramp in and out instead of snapping.
 player.steering=smooth(player.steering,dir,driftInput?6.5:4.5,dt);`,
` // v9: silkier steering rack. Input builds gently, releases a little faster,
 // and carries a touch more lock so the car feels loose rather than wound-up.
 const steerBuild=abs(dir)>abs(player.steering);
 player.steering=smooth(player.steering,dir,driftInput?(steerBuild?5.4:6.4):(steerBuild?3.25:4.9),dt);`);

patch("steer-grip",
` const gripRate=
  (player.drift?2.7:8.8)*wet*spec.grip*(grounded?1:.14)*(wrecked?.08:1);`,
` const gripRate=
  (player.drift?2.5:8.2)*wet*spec.grip*(grounded?1:.14)*(wrecked?.08:1);`);

patch("steer-authority",
`  const turnScale=player.drift?1.28:1;
  const authority=wrecked?.25:1;
  let maxYaw=lerp(1.5,.58,clamp(speedAbs/55,0,1));
  if(speedAbs>65)maxYaw*=clamp(1-(speedAbs-65)/180,.72,1);
  if(inLoopPre)maxYaw*=.72;

  const sIn=Math.sign(player.steering)*Math.pow(abs(player.steering),1.35);
  steerRate=sIn*maxYaw*turnScale*(.72+.28*spec.grip)*authority;
  if(vf<-.4)steerRate=-steerRate;

  const assist=wrecked?0:align*align;
  const caster=-yawErr*4.4*assist*(1-.35*abs(player.steering));
  worldYawRate=steerRate+caster+assist*(dRoadRate-steerRate*.55);`,
`  const turnScale=player.drift?1.3:1;
  const authority=wrecked?.25:1;
  let maxYaw=lerp(1.52,.68,clamp(speedAbs/55,0,1));
  if(speedAbs>65)maxYaw*=clamp(1-(speedAbs-65)/190,.74,1);
  if(inLoopPre)maxYaw*=.72;

  const sIn=Math.sign(player.steering)*Math.pow(abs(player.steering),1.24);
  steerRate=sIn*maxYaw*turnScale*(.72+.28*spec.grip)*authority;
  if(vf<-.4)steerRate=-steerRate;

  const assist=wrecked?0:align*align;
  const caster=-yawErr*3.6*assist*(1-.42*abs(player.steering));
  worldYawRate=steerRate+caster+assist*(dRoadRate-steerRate*.46);`);

patch("autopilot-tune",
`  const desiredYaw=clamp((targetX-player.x)*.03,-.32,.32);
  const ye=vrYawAlignError(player.yaw);
  dir=clamp((desiredYaw-ye)*3.0-player.w*.03,-1,1);
  if(player.air)dir=0;`,
`  const desiredYaw=clamp((targetX-player.x)*.022-player.w*.035,-.3,.3);
  const ye=vrYawAlignError(player.yaw);
  dir=clamp((desiredYaw-ye)*2.2-player.w*.09-player.yawVel*.06,-1,1);
  if(player.air)dir=0;`);

patch("steer-air",
`  if(abs(dir)>.12&&!wrecked)player.w+=dir*2.6*dt;`,
`  if(abs(dir)>.12&&!wrecked)player.w+=dir*3.1*dt;`);

patch("steer-follow",
`  const follow=grounded?(wrecked?0:(player.recover>0?.3:(player.drift?.55:.94))):.2;`,
`  const follow=grounded?(wrecked?0:(player.recover>0?.3:(player.drift?.55:.94))):.2;`);

patch("air-x-clamp",
` if(player.air){
  const wAir=wRoad+1.6;
  player.x=clamp(player.x,-wAir,wAir);
 }`,
` if(player.air){
  // Keep airborne cars inside the guardrails too, so a landing can never
  // drop the car outside the road corridor among scenery props.
  const wAir=wRoad+.55;
  player.x=clamp(player.x,-wAir,wAir);
 }`);

patch("barrier-kick-away",
`    if(hitBarrier&&player.cooldown<=0){
     crash(rolledZone?.93:.78);
     player.w=-sign*2.8;
     player.yawVel+=sign*1.0;
     announce("BARRIER CONTACT",.64,"#ff6b8e");
    }`,
`    if(hitBarrier&&player.cooldown<=0){
     crash(rolledZone?.93:.78);
     player.w=-sign*2.8;
     // Kick the nose AWAY from the wall; kicking it into the wall used to
     // pin cars at an angle and make them grind along the barrier.
     player.yawVel-=sign*1.0;
     announce("BARRIER CONTACT",.64,"#ff6b8e");
    }`);

/* ============================ TUNNEL ROOF PHYSICS ============================ */
patch("gravity-constants",
`const VR_GRAVITY=26;

function vrRampLaunch(v){`,
`const VR_GRAVITY=26;
const VR_TUNNEL_ROOF=6.40;
const VR_TUNNEL_CEIL=5.05;

function vrRoofSparks(s,x,impact){
 const n=clamp(Math.round(impact*1.15),6,26);
 for(let i=0;i<n;i++){
  const p=point(s,x+(Math.random()-.5)*2.1,.95);
  emitParticle(
   p,
   Math.random()>.4?0xffd45e:0xfff2c0,
   V((Math.random()-.5)*8,1.4+Math.random()*4.4,(Math.random()-.5)*8),
   .2+Math.random()*.32
  );
 }
}

function vrRampLaunch(v){`);

patch("tunnel-ceiling-block",
` /* --- Tunnels: ceiling clearance + entrance notice --- */
 if(vrTunnelAt(player.s)){
  if(!player.tunnelHint){
   announce("TUNNEL",.72,"#bfe9ff");
   player.tunnelHint=true;
  }

  if(player.airH>5.05){
   player.airH=5.05;
   player.vy=min(player.vy,0);
  }
 }else{
  player.tunnelHint=false;
 }`,
` /* --- Tunnels: solid concrete roof, drivable on top; ceiling inside --- */
 const tunnelNow=vrTunnelAt(player.s);
 if(tunnelNow){
  if(!player.tunnelHint){
   announce("TUNNEL",.72,"#bfe9ff");
   player.tunnelHint=true;
  }

  if(player.roof){
   player.airH=VR_TUNNEL_ROOF;
   player.vy=0;
  }
 }else{
  player.tunnelHint=false;
  if(player.roof){
   // The roof ends here: drive off the edge and let gravity take over.
   player.roof=false;
   player.air=true;
   player.airTime=0;
   player.vy=0;
   player.airPitch=0;
  }
 }`);

patch("air-block",
` /* --- Airborne arc + barrel roll (Shift), gentle air steering --- */
 if(player.air){
  player.airTime+=dt;
  player.airH+=player.vy*dt;
  player.vy-=VR_GRAVITY*dt;
`,
` /* --- Airborne arc + barrel roll (Shift), gentle air steering --- */
 if(player.air){
  player.airTime+=dt;
  const prevAirH=player.airH;
  player.airH+=player.vy*dt;
  player.vy-=VR_GRAVITY*dt;

  // v9: the tunnel roof is a solid concrete slab. A car that reaches it from
  // above lands on it and bounces with restitution + friction; a car under
  // the slab still gets a real ceiling hit instead of teleporting through.
  const tunnelAir=vrTunnelAt(player.s);
  if(tunnelAir){
   const roof=VR_TUNNEL_ROOF;
   if(prevAirH>=roof-.08&&player.airH<=roof){
    const impact=Math.abs(player.vy);
    player.airH=roof;
    if(impact>5.2){
     player.vy=impact*.38;
     const damp=clamp(1-.06*impact/10,.74,.95);
     player.u*=damp;player.w*=damp;
     shake=min(1.15,shake+.3+impact*.018);
     vrRoofSparks(player.s,player.x,impact);
     beep(118,.16,.18,"square");
     announce("ROOF BOUNCE",.8,"#ffd45e");
    }else{
     player.airH=roof;
     player.air=false;
     player.roof=true;
     player.vy=0;
     player.airPitch=0;
     player.airRoll=0;
     player.airSpin=0;
     player.airTime=0;
     vrAwardStunt("ROOF LANDING",160,"#ffd45e");
     beep(255,.14,.14,"triangle");
    }
   }else if(player.airH>VR_TUNNEL_CEIL&&prevAirH<=VR_TUNNEL_CEIL+.1){
    // Rising into the underside of the roof from inside the tunnel.
    player.airH=VR_TUNNEL_CEIL;
    if(player.vy>0)player.vy=-player.vy*.24;
   }else if(player.airH>VR_TUNNEL_CEIL&&player.airH<roof&&prevAirH<roof-.08){
    // Entered the portal at slab height: the concrete edge catches the car.
    player.airH=roof;
    player.vy=player.vy<0?-player.vy*.36:0;
    vrRoofSparks(player.s,player.x,8);
    shake=min(1.15,shake+.35);
   }
  }
`);

patch("air-landing-guard",
`  if(player.airH<=0){
   player.airH=0;
   player.air=false;
   player.vy=0;
   player.airPitch=0;
   vrLandStunt();
  }`,
`  if(player.air&&player.airH<=0){
   player.airH=0;
   player.air=false;
   player.vy=0;
   player.airPitch=0;
   vrLandStunt();
  }`);

patch("player-roof-field",
` air:false,airH:0,vy:0,airTime:0,
 airPitch:0,airSpin:0,airRoll:0
};`,
` air:false,airH:0,vy:0,airTime:0,roof:false,
 airPitch:0,airSpin:0,airRoll:0
};`);

patch("player-reset-roof",
`  air:false,airH:0,vy:0,airTime:0,airPitch:0,airSpin:0,airRoll:0,
  zoneArmed:null,`,
`  air:false,airH:0,vy:0,airTime:0,roof:false,airPitch:0,airSpin:0,airRoll:0,
  zoneArmed:null,`);

patch("player-reset-render",
` renderPlayer.airH=0;renderPlayer.airSpin=0;renderPlayer.airRoll=0;renderPlayer.air=false;`,
` renderPlayer.airH=0;renderPlayer.airSpin=0;renderPlayer.airRoll=0;renderPlayer.air=false;renderPlayer.roof=false;`);

patch("teleport-roof",
`  player.air=false;
  player.airH=0;
  player.vy=0;
  player.airPitch=0;
  player.airRoll=0;
  player.airSpin=0;
  player.airTime=0;`,
`  player.air=false;
  player.roof=false;
  player.airH=0;
  player.vy=0;
  player.airPitch=0;
  player.airRoll=0;
  player.airSpin=0;
  player.airTime=0;`);

patch("split-collision",
`  const bell=vrSplitBell(player.s,splitNow);
  const half=.9*bell;

  if(abs(player.x)<half+.18){
   const side=player.x>=0?1:-1;
   player.x=side*(half+.2);`,
`  const bell=vrSplitBell(player.s,splitNow);
  // Island base half-width (1.16 m at full bell) + the car's half-width
  // (1.02 m) keeps the bodywork clear of the raised concrete kerb.
  const half=1.16*bell+.92;

  if(abs(player.x)<half){
   const side=player.x>=0?1:-1;
   player.x=side*(half+.04);`);

patch("debug-fields",
`  airH:player.airH,
  airTime:Number(player.airTime.toFixed(2)),`,
`  airH:player.airH,
  roof:!!player.roof,
  purge:vrPurgeStats,
  airTime:Number(player.airTime.toFixed(2)),`);

if (dry) {
  console.log("DRY OK — " + applied.length + " patches matched");
  process.exit(0);
}
fs.writeFileSync(output, source, "utf8");
console.log("VOLT RUSH 9.0 built: " + output + " (" + applied.length + " patches, " + source.length + " bytes)");
