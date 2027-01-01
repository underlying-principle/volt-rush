/* ------------------------------- ART ------------------------------------ */
/* Painted art maps shipped with the game, reused and composited for the
   expansion so its materials share the lap's photographic look. */
const vrMcTexCache={};
function vrMcTex(file,rx=1,ry=1){
 let t=vrMcTexCache[file];
 if(!t){
  t=vrMcTexCache[file]=new T.TextureLoader().load("maps/"+file);
  t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=quality===1?2:8;
 }
 if(rx===1&&ry===1)return t;
 const k=file+"@"+rx+","+ry;
 if(!vrMcTexCache[k]){
  const c=vrMcTexCache[k]=new T.TextureLoader().load("maps/"+file);
  c.colorSpace=T.SRGBColorSpace;c.wrapS=c.wrapT=T.RepeatWrapping;c.repeat.set(rx,ry);c.anisotropy=t.anisotropy;
 }
 return vrMcTexCache[k];
}
/* Temple masonry: the stone scan with carved glyph blocks, moss and rain stains. */
function vrMcTempleTex(){
 if(vrMcTexCache.temple)return vrMcTexCache.temple;
 const cv=document.createElement("canvas");cv.width=cv.height=1024;const g=cv.getContext("2d");
 g.fillStyle="#6d7261";g.fillRect(0,0,1024,1024);
 const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;
 const load=f=>new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src="maps/"+f;});
 Promise.all([load("sk-ishigaki.jpg"),load("humus.jpg")]).then(([stone,moss])=>{
  if(stone)g.drawImage(stone,0,0,1024,1024);
  const r=seeded(77);
  /* carved frieze bands */
  for(const y of [150,660]){
   g.fillStyle="rgba(38,40,30,.55)";g.fillRect(0,y,1024,214);
   for(let x=12;x<1024;x+=170){
    const carve=(dx,dy,col)=>{
     g.strokeStyle=col;g.lineWidth=9;g.strokeRect(x+dx,y+24+dy,146,166);
     g.beginPath();g.arc(x+73+dx,y+88+dy,40,0,TAU);g.stroke();
     g.beginPath();g.arc(x+73+dx,y+88+dy,15,0,TAU);g.stroke();
     g.beginPath();for(let k=0;k<6;k++)g.lineTo(x+22+k*20+dx,y+(k%2?144:174)+dy);g.stroke();
     g.beginPath();g.moveTo(x+20+dx,y+44+dy);g.quadraticCurveTo(x+73+dx,y+20+dy+r()*30,x+126+dx,y+44+dy);g.stroke();
    };
    carve(4,5,"rgba(210,214,180,.45)");carve(0,0,"rgba(18,22,14,.85)");
   }
  }
  if(moss){g.globalAlpha=.85;for(let i=0;i<120;i++){const x=r()*1024,y=r()*1024,s=20+r()*90;g.save();g.beginPath();g.ellipse(x,y,s,s*.4,r(),0,TAU);g.clip();g.drawImage(moss,0,0,1024,1024);g.restore();}g.globalAlpha=1;}
  for(let i=0;i<60;i++){const x=r()*1024,y=r()*800,grd=g.createLinearGradient(0,y,0,y+220);grd.addColorStop(0,"rgba(8,18,10,.5)");grd.addColorStop(1,"rgba(8,18,10,0)");g.fillStyle=grd;g.fillRect(x,y,5+r()*16,220);}
  t.needsUpdate=true;
 });
 return vrMcTexCache.temple=t;
}
/* Bioluminescent fungi: an emissive colony on black. */
function vrMcGlowTex(){
 if(vrMcTexCache.glow)return vrMcTexCache.glow;
 const t=canvasTexture(512,512,(g,w,h)=>{
  g.clearRect(0,0,w,h);const r=seeded(4242);
  for(let c=0;c<34;c++){
   const cx=40+r()*(w-80),cy=40+r()*(h-80),hue=150+r()*50;
   for(let i=0;i<16;i++){
    const x=cx+(r()-.5)*46,y=cy+(r()-.5)*34,s=1+r()*4.4,grd=g.createRadialGradient(x,y,0,x,y,s*2.6);
    grd.addColorStop(0,`hsla(${hue},100%,88%,1)`);grd.addColorStop(.3,`hsla(${hue},100%,58%,.85)`);grd.addColorStop(1,`hsla(${hue},100%,40%,0)`);
    g.fillStyle=grd;g.beginPath();g.arc(x,y,s*2.6,0,TAU);g.fill();
    g.strokeStyle=`hsla(${hue},90%,60%,.35)`;g.lineWidth=1.4;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+(r()-.5)*20,y+14,cx,cy+34);g.stroke();
   }
  }
 });
 return vrMcTexCache.glow=t;
}
function vrMcMistTex(){
 if(vrMcTexCache.mist)return vrMcTexCache.mist;
 const t=canvasTexture(256,256,(g,w,h)=>{
  g.clearRect(0,0,w,h);const r=seeded(99);
  for(let i=0;i<60;i++){const x=128+(r()-.5)*150,y=128+(r()-.5)*60,s=22+r()*44,grd=g.createRadialGradient(x,y,0,x,y,s);grd.addColorStop(0,"rgba(255,255,255,.17)");grd.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=grd;g.fillRect(x-s,y-s,s*2,s*2);}
 });
 return vrMcTexCache.mist=t;
}
/* camera-facing foliage cards, matching the lap's rainforest */
function vrMcLeafMat(key){
 const map=vrTexCache[key];
 if(map){map.wrapS=map.wrapT=T.ClampToEdgeWrapping;map.needsUpdate=true;}
 const mat=new T.MeshLambertMaterial({map,alphaTest:.6,side:T.DoubleSide});
 return mat;
}
function vrMcCardMat(key){
 const mat=vrMcLeafMat(key);
 mat.customProgramCacheKey=()=>"mc-card";
 mat.onBeforeCompile=sh=>{
  sh.vertexShader=sh.vertexShader.replace('#include <project_vertex>',`
   vec3 anchor=instanceMatrix[3].xyz;
   vec3 axis=normalize(cross(vec3(0.,1.,0.),cameraPosition-anchor));
   vec4 mvPosition=modelViewMatrix*vec4(anchor+axis*position.x*instanceMatrix[0].x+vec3(0.,position.y*instanceMatrix[1].y,0.),1.);
   gl_Position=projectionMatrix*mvPosition;`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
   normal=normalize(mat3(viewMatrix)*vec3(.04,1.,.2));`);
 };
 return mat;
}

/* ----------------------------- CLEARANCE -------------------------------- */
function vrMcRoadHash(s0,s1){
 const grid=new Map();
 for(let s=s0;s<s1;s+=4){
  const f=vrMcForkAt(s),w=roadHalfWidth(s);
  const lanes=f?f.lanes.map((l,i)=>[i,(l.x0+l.x1)/2,(l.x1-l.x0)/2]):[[null,0,w]];
  for(const [i,mid,half] of lanes){
   vrMcLane=i;const p=point(s,mid,0);vrMcLane=null;
   const q={x:p.x,y:p.y,z:p.z,w:half,s},k=Math.floor(p.x/32)+"_"+Math.floor(p.z/32);
   if(!grid.has(k))grid.set(k,[]);grid.get(k).push(q);
  }
 }
 /* the nearest deck within w+pad of (x,z) and inside the height band */
 return(x,y,z,pad,below=6,above=14)=>{
  const gx=Math.floor(x/32),gz=Math.floor(z/32),R=Math.ceil((pad+16)/32);
  for(let i=-R;i<=R;i++)for(let j=-R;j<=R;j++){
   const cell=grid.get((gx+i)+"_"+(gz+j));if(!cell)continue;
   for(const q of cell){const dx=q.x-x,dz=q.z-z,r=q.w+pad;if(dx*dx+dz*dz<r*r&&y>q.y-below&&y<q.y+above)return q;}
  }
  return null;
 };
}
/* Remove lap scenery that would intrude on the new roads. */
function vrMcCutWorld(envStart){
 const A=VR_MC.A,hit=vrMcRoadHash(A+12,A+VR_MC.E-12);
 world.updateMatrixWorld(true);
 const v=new T.Vector3(),m=new T.Matrix4(),zero=new T.Matrix4().makeScale(0,0,0);
 let bed=null;
 for(const root of world.children.slice(envStart))root.traverse(o=>{
  if(!o.isMesh||!o.geometry?.attributes.position)return;
  const g=o.geometry;
  if(g.parameters?.width===4500){bed=o;return;}
  if(o.isInstancedMesh){
   let changed=false;
   for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,m);m.premultiply(o.matrixWorld);v.setFromMatrixPosition(m);
    const sc=m.getMaxScaleOnAxis();
    if(hit(v.x,v.y,v.z,3+min(22,sc*.52),sc*.9+6,16)){o.setMatrixAt(i,zero);changed=true;}
   }
   if(changed){o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();}
   return;
  }
  if(Array.isArray(o.material))return;
  const pos=g.attributes.position,src=g.index,n=src?src.count:pos.count,keep=[];
  for(let i=0;i<n;i+=3){
   const ids=[0,1,2].map(j=>src?src.getX(i+j):i+j);
   let x=0,y=0,z=0,blocked=false;
   for(const k of ids){v.fromBufferAttribute(pos,k).applyMatrix4(o.matrixWorld);x+=v.x/3;y+=v.y/3;z+=v.z/3;blocked=blocked||hit(v.x,v.y,v.z,3,3,22);}
   if(!blocked&&!hit(x,y,z,5,4,24))keep.push(...ids);
  }
  if(keep.length!==n){const ng=g.clone();ng.setIndex(keep);ng.clearGroups();o.geometry=ng;}
 });
 if(bed){VR_MC.bedY=bed.position.y;VR_MC.bed=bed;}
}

/* ------------------------------- WORLD ---------------------------------- */
function vrMcBuildWorld(){
 const rng=seeded(77031),low=quality===1||softwareGL,A=VR_MC.A,E=VR_MC.E,L=track.length;
 const root=new T.Group();root.name="cenote-canopy";world.add(root);
 const fx=vrMc={root,chunks:[],movers:[],falls:[],clouds:[],time:0,district:"",inCave:false,flash:0,nextFlash:6};
 const clearHit=vrMcRoadHash(0,L);
 const std=o=>new T.MeshStandardMaterial({roughness:.82,metalness:.06,side:T.DoubleSide,...o});
 const road=VR_MC.asphalt||std({color:0x293e40});
 const M={
  temple:std({map:vrMcTempleTex(),emissive:0x0c120a}),
  stone:std({map:vrMcTex("sk-ishigaki.jpg"),color:0x93a088}),
  cliff:std({map:vrMcTex("sk-cliff.jpg"),color:0xb9d2b8,emissive:0x07120c,flatShading:true}),
  cave:std({map:vrMcTex("sk-cliff.jpg"),color:0x6fa7a4,emissive:0x0d2f30,emissiveMap:vrMcTex("sk-cliff.jpg"),emissiveIntensity:1.4,flatShading:true}),
  bark:std({map:vrMcTex("sk-bark.jpg"),color:0xc3b49a,emissive:0x0b0805,roughness:.93}),
  ground:std({map:vrMcTex("humus.jpg"),color:0xbfe0b0,roughness:.95}),
  moss:std({map:vrMcTex("ravine.jpg"),color:0xd0f0c0,emissive:0x081408}),
  girder:std({map:vrMcTex("sk-ishigaki.jpg"),color:0x7f9088,roughness:.7,metalness:.2,emissive:0x0c1512}),
  red:std({color:0xa63a2a,roughness:.46,metalness:.5,emissive:0x1c0503}),
  cable:std({color:0xc6d4dc,roughness:.3,metalness:.8}),
  gold:std({color:0xd9a441,roughness:.32,metalness:.78,emissive:0x2a1a00}),
  rail:std({color:0x72807a,roughness:.45,metalness:.5}),
  water:new T.MeshStandardMaterial({color:0x0f6a66,emissive:0x043434,roughness:.08,metalness:.55,envMap:material.glass.envMap,transparent:true,opacity:.9,side:T.DoubleSide}),
  glow:new T.MeshBasicMaterial({map:vrMcGlowTex(),transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false}),
  fall:new T.MeshBasicMaterial({map:vrMcTex("spill.jpg"),color:0xbfeef2,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}),
  jade:new T.MeshBasicMaterial({color:0x5dffb0,toneMapped:false,side:T.DoubleSide}),
  amber:new T.MeshBasicMaterial({color:0xffb648,toneMapped:false,side:T.DoubleSide}),
  cyan:new T.MeshBasicMaterial({color:0x66e8ff,toneMapped:false,side:T.DoubleSide}),
  shaft:new T.MeshBasicMaterial({color:0x8fd8c0,transparent:true,opacity:.055,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}),
  road
 };

 /* ---- geometry batches per 420 m chunk so far chunks can be culled ---- */
 const chunks=new Map();
 const chunkAt=(key,mid)=>{
  let c=chunks.get(key);
  if(!c){const group=new T.Group();root.add(group);c={group,mid,batches:new Map(),cards:new Map()};chunks.set(key,c);fx.chunks.push(c);}
  return c;
 };
 let cur=null;
 const inS=s=>{const id=Math.floor((s-A)/420);cur=chunkAt("s"+id,point(mod(A+id*420+210,L),0,0).clone());};
 const inXZ=(x,z)=>{const i=Math.floor(x/300),j=Math.floor(z/300);cur=chunkAt("g"+i+"_"+j,V(i*300+150,0,j*300+150));};
 const quad=(mat,a,b,c,d,u0,v0,u1,v1)=>{
  let t=cur.batches.get(mat);if(!t){t={p:[],uv:[]};cur.batches.set(mat,t);}
  for(const p of [a,b,c,a,c,d])t.p.push(p.x,p.y,p.z);
  t.uv.push(u0,v0,u1,v0,u1,v1,u0,v0,u1,v1,u0,v1);
 };
 const box3=(mat,x,y,z,w,h,d,ry=0,tile=8)=>{
  const c=Math.cos(ry),s=Math.sin(ry),P=(a,b,e)=>V(x+a*w/2*c+e*d/2*s,y+b*h/2,z-a*w/2*s+e*d/2*c);
  const f=(a,b,cc,dd,u,v)=>quad(mat,a,b,cc,dd,0,0,u/tile,v/tile);
  f(P(-1,-1,1),P(1,-1,1),P(1,1,1),P(-1,1,1),w,h);f(P(1,-1,-1),P(-1,-1,-1),P(-1,1,-1),P(1,1,-1),w,h);
  f(P(1,-1,1),P(1,-1,-1),P(1,1,-1),P(1,1,1),d,h);f(P(-1,-1,-1),P(-1,-1,1),P(-1,1,1),P(-1,1,-1),d,h);
  f(P(-1,1,1),P(1,1,1),P(1,1,-1),P(-1,1,-1),w,d);f(P(-1,-1,-1),P(1,-1,-1),P(1,-1,1),P(-1,-1,1),w,d);
 };
 /* noisy lathe: trunks, karst towers, sinkhole walls. prof = [[radius,y],...] */
 const lathe=(mat,x,z,prof,sides,rough,tile=14,skip=null)=>{
  const ph=rng()*9;
  const P=(i,k)=>{
   const [r,y]=prof[i],a=(k%sides)/sides*TAU;
   const n=1+rough*(sin(a*5+ph+y*.09)*.55+sin(a*11-y*.17+ph)*.3+sin(a*23+y*.31)*.15);
   return V(x+cos(a)*r*n,y,z+sin(a)*r*n);
  };
  const circ=TAU*prof[0][0],reps=max(1,Math.round(circ/tile));
  for(let i=0;i<prof.length-1;i++)for(let k=0;k<sides;k++){
   const a=P(i,k),b=P(i,k+1),c=P(i+1,k+1),d=P(i+1,k);
   if(skip&&skip((a.x+c.x)/2,(a.y+c.y)/2,(a.z+c.z)/2))continue;
   quad(mat,a,b,c,d,k/sides*reps,a.y/tile,(k+1)/sides*reps,d.y/tile);
  }
 };
 const beam=(mat,a,b,r,sides=5)=>{
  const d=b.clone().sub(a),len=d.length();if(len<.1)return;d.divideScalar(len);
  const u=new T.Vector3(0,1,0);if(abs(d.y)>.98)u.set(1,0,0);
  const e=u.clone().cross(d).normalize(),f=d.clone().cross(e);
  const P=(base,k)=>base.clone().addScaledVector(e,cos(k/sides*TAU)*r).addScaledVector(f,sin(k/sides*TAU)*r);
  for(let k=0;k<sides;k++)quad(mat,P(a,k),P(a,k+1),P(b,k+1),P(b,k),k/sides,0,(k+1)/sides,len/6);
 };
 const card=(key,x,y,z,w,h,color=0xffffff)=>{
  let c=cur.cards.get(key);if(!c){c=[];cur.cards.set(key,c);}
  c.push({x,y,z,w,h,color});
 };
 const tint=()=>[0xbac99d,0xffffff,0xe1f1bf,0x9ebda2][Math.floor(rng()*4)];

 /* ---- the lie of the land ---- */
 const tide=VR_MC.bedY;
 const cen=VR_MC.cmds.find(c=>c.n==="cenote"),riverR=vrMcRange("river1");
 const cave0=riverR.s0,caveEnd=vrMcRange("roots").s0+150;
 /* sinkhole axis: centroid of the full spiral */
 let pitX=0,pitZ=0,pitN=0;
 {const r=vrMcRange("cenote");for(let s=r.s0;s<r.s0+(r.s1-r.s0)-1;s+=4){const p=point(s);pitX+=p.x;pitZ+=p.z;pitN++;}pitX/=pitN;pitZ/=pitN;}
 const PIT=VR_MC_PIT,FLOOR=-102;
 const tree=vrMcRange("tree");let treeX=0,treeZ=0;
 {let n=0;const len=(tree.s1-tree.s0)/1.5;for(let s=tree.s0;s<tree.s0+len;s+=3){const p=point(s);treeX+=p.x;treeZ+=p.z;n++;}treeX/=n;treeZ/=n;}
 const roadGrid=vrMcRoadHash(A,A+E);
 const noise=(x,z)=>sin(x*.013+z*.007)*.5+sin(x*.031-z*.023)*.3+sin(x*.067+z*.053)*.2;
 const nearRoad=(x,z,r)=>roadGrid(x,0,z,r,1e4,1e4);
 /* lowest deck near a ground column: terrain must stay under it */
 const lowDeck=(x,z,r)=>{
  let y=1e9;
  for(const band of [-100,-75,-50,-30,-14,0,14,30,60,100,140,190,240]){const q=roadGrid(x,band,z,r,8,8);if(q)y=min(y,q.y);}
  return y;
 };

 /* ---- jungle floor heightfield with the cenote punched through it ---- */
 {
  const x0=100,x1=2500,z0=20,z1=1260,cell=low?16:12;
  const nx=Math.ceil((x1-x0)/cell),nz=Math.ceil((z1-z0)/cell),H=[];
  for(let i=0;i<=nx;i++){H[i]=[];for(let j=0;j<=nz;j++){
   const x=x0+i*cell,z=z0+j*cell,n=noise(x,z);
   let h=tide+4+n*7;
   if(!nearRoad(x,z,70))h+=max(0,noise(x*.6+300,z*.6))*46+(nearRoad(x,z,140)?0:12);
   h*=1;h=lerp(tide-6,h,vrSmoothstep((x-100)/130));
   const low1=lowDeck(x,z,cell*1.5+6);
   if(low1<h+3&&low1>tide-24)h=min(h,low1-3.5);
   H[i][j]=h;
  }}
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
   const x=x0+i*cell,z=z0+j*cell,cx=x+cell/2,cz=z+cell/2;
   if(Math.hypot(cx-pitX,cz-pitZ)<PIT)continue;
   inXZ(cx,cz);
   const P=(a,b)=>V(x0+a*cell,H[a][b],z0+b*cell),a=P(i,j),b=P(i,j+1),c=P(i+1,j+1),d=P(i+1,j);
   const mat=max(a.y,b.y,c.y,d.y)-min(a.y,b.y,c.y,d.y)>cell*.8?M.cliff:M.ground;
   quad(mat,a,b,c,d,a.x/22,a.z/22,c.x/22,c.z/22);
   /* canopy: the forest floor is never bare */
   const count=low?1:2;
   for(let k=0;k<count;k++){
    const px=x+rng()*cell,pz=z+rng()*cell,w=9+rng()*13,py=(a.y+b.y+c.y+d.y)/4;
    if(Math.hypot(px-pitX,pz-pitZ)<PIT+8||clearHit(px,py+w*.5,pz,w*.55+2,w+4,w))continue;
    const r=rng(),key=r<.62?"grove":r<.8?"palm":r<.92?"bank":"fern";
    const hh=key==="palm"?w*1.5:key==="grove"?w*(.8+rng()*.5):w*.55;
    card(key,px,py+hh*.4,pz,key==="palm"?hh*.76:w,hh,tint());
   }
  }
  /* water table under the expansion (hides the lap's bed where we dug) */
  const bed=VR_MC.bed;
  if(bed){
   const S=56,bx0=-2250,bz0=-2250,p=[],uv=[];
   for(let x=bx0;x<2900;x+=S)for(let z=bz0;z<2250;z+=S){
    if(Math.hypot(x+S/2-pitX,z+S/2-pitZ)<PIT+S*.5)continue;
    if(roadGrid(x+S/2,tide-8,z+S/2,S*.75,46,10))continue;
    for(const [px,pz] of [[x,z],[x,z+S],[x+S,z+S],[x,z],[x+S,z+S],[x+S,z]]){p.push(px,tide,pz);uv.push((px+2250)/4500,(2250-pz)/4500);}
   }
   const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
   addMesh(root,g,bed.material).receiveShadow=true;bed.visible=false;
  }
 }

 /* ---- decks: girders, planters, three-way and two-way highways ---- */
 {
  const span=(s,lane,x0,x1,mat,h0,h1,u=1)=>{
   const s2=s+4;vrMcLane=lane;
   const a=point(s,x0,h0),b=point(s,x1,h1),c=point(s2,x1,h1),d=point(s2,x0,h0);vrMcLane=null;
   quad(mat,a,b,c,d,0,s/9,u,s2/9);
  };
  for(let s=A+2;s<A+E-4;s+=4){
   inS(s);
   const f=vrMcForkAt(s+2),w=roadHalfWidth(s+2);
   const lanes=f?f.lanes.map((l,i)=>[i,l.x0,l.x1]):[[null,-(w+2),w+2]];
   for(const [i,x0,x1] of lanes){
    const a=f?x0:x0,b=f?x1:x1;
    span(s,i,a,a+.5,M.girder,-.08,-2.1);span(s,i,b-.5,b,M.girder,-2.1,-.08);
    span(s,i,a+.5,b-.5,M.girder,-2.1,-2.1,2);
    span(s,i,a-.06,a,M.jade,-.28,-.42);span(s,i,b,b+.06,M.jade,-.42,-.28);
    if(f){
     /* own surface, lane paint and barriers for each highway */
     vrMcLane=i;const q=[point(s,x0,0),point(s,x1,0),point(s+4,x1,0),point(s+4,x0,0)];vrMcLane=null;
     quad(M.road,q[0],q[1],q[2],q[3],0,s/12,(x1-x0)/12,(s+4)/12);
     for(const x of [x0+.4,x1-.55])span(s,i,x,x+.15,i===1||f.lanes.length===2&&i===1?M.amber:M.cyan,.03,.03);
     if(s%12<4)span(s,i,(x0+x1)/2-.08,(x0+x1)/2+.08,M.cable,.028,.028);
     for(const [x,dir] of [[x0,1],[x1,-1]]){
      if(vrMcBell(s,f)<.22)continue;
      span(s,i,x,x,M.stone,0,.85);span(s,i,x,x+.28*dir,M.stone,.85,.85);span(s,i,x+.06*dir,x+.12*dir,M.jade,.9,.9);
     }
    }
   }
  }
  /* planter ledges: ferns and vines spill off every elevated edge */
  for(let s=A+40;s<A+E-40;s+=low?13:8){
   if(vrZoneAt(s))continue;
   const f=vrMcForkAt(s),w=roadHalfWidth(s);
   for(const side of [-1,1]){
    if(rng()<.3)continue;
    const lane=f?(side<0?0:f.lanes.length-1):null;
    const edge=f?(side<0?f.lanes[0].x0:f.lanes[lane].x1):side*(w+2);
    vrMcLane=lane;const p=point(s,edge+side*1.3,-.5);vrMcLane=null;
    if(clearHit(p.x,p.y,p.z,1.5,3,6))continue;
    inS(s);
    const hh=1.1+rng()*1.6;
    card(rng()<.25?"fern":"bank",p.x,p.y+hh*.2,p.z,hh*1.7,hh,tint());
    if(rng()<.17&&!roadGrid(p.x,p.y-9,p.z,3,8,6)){const v=5+rng()*6;card("grove",p.x,p.y-v*.55,p.z,v*.55,v,tint());}
   }
  }
 }

 /* ---- supports: temple piers, banyan roots and red suspension pylons ---- */
 for(let s=A+70;s<A+E-70;s+=34){
  if(vrZoneAt(s)||vrMcForkAt(s))continue;
  const p=point(s),y=p.y-2.1;
  if(Math.hypot(p.x-pitX,p.z-pitZ)<PIT+6||(s>cave0-40&&s<caveEnd))continue;
  const base=p.x<110?tide-2:tide-1;
  if(y-base<5)continue;
  if(roadGrid(p.x,(y+base)/2,p.z,2,(y-base)/2-5,(y-base)/2-5))continue;
  inS(s);
  const D=vrMcDistrict(s)[0],ry=-heading(s);
  if(D==="storm"||D==="tree"){
   lathe(M.bark,p.x,p.z,[[5.2,base],[2.6,base+(y-base)*.18],[1.9,y-3],[4.4,y]],10,.22,9);
  }else if(D==="sky"||D==="turnW"){
   if(Math.floor((s-A)/34)%4)continue;
   const a=heading(s),w=roadHalfWidth(s)+3.2,ax=cos(a)*w,az=sin(a)*w;
   for(const k of [-1,1]){
    box3(M.red,p.x+ax*k,(base+p.y+34)/2,p.z+az*k,2.2,p.y+34-base,2.2,ry,6);
    box3(M.jade,p.x+ax*k,p.y+35,p.z+az*k,.9,.9,.9,ry);
    for(let c=-3;c<=3;c++){if(!c)continue;const q=point(s+c*19,k*(roadHalfWidth(s+c*19)+2.1),.4);beam(M.cable,V(p.x+ax*k,p.y+33,p.z+az*k),q,.12,4);}
   }
   for(const h of [16,31])box3(M.red,p.x,p.y+h,p.z,w*2,1.6,1.4,ry,6);
  }else{
   box3(M.temple,p.x,(base+y)/2,p.z,4.4,y-base,4.4,ry,9);
   box3(M.stone,p.x,y-.7,p.z,12,1.5,5.4,ry,6);
   box3(M.stone,p.x,base+1.4,p.z,7.5,2.8,7.5,ry,6);
   box3(M.jade,p.x,y-5,p.z,4.55,.28,4.55,ry);
  }
 }

 /* ---- jungle temple: stepped pyramids & jaguar gates beside the trident ---- */
 const pyramid=(x,z,base,size,steps,stepH)=>{
  for(let i=0;i<steps;i++){
   const w=size*(1-i/(steps+1.2));
   box3(i%2?M.stone:M.temple,x,base+i*stepH+stepH/2,z,w,stepH,w,0,11);
   box3(M.moss,x,base+(i+1)*stepH+.1,z,w*.985,.25,w*.985,0,11);
  }
  const top=base+steps*stepH;
  for(const dx of [-1,1])for(const dz of [-1,1])box3(M.temple,x+dx*5,top+4,z+dz*5,2,8,2,0,5);
  box3(M.temple,x,top+9,z,15,2.4,15,0,8);box3(M.gold,x,top+11.2,z,9,2,9,0,6);
  box3(M.jade,x,top+4,z,3,5,3,.6);
 };
 const gate=(s,title,sub)=>{
  inS(s);
  const p=point(s),a=heading(s),ry=-a,w=roadHalfWidth(s)+3.6,ax=cos(a),az=sin(a);
  for(const k of [-1,1]){
   const x=p.x+ax*w*k,z=p.z+az*w*k;
   box3(M.temple,x,p.y+5.5,z,3.4,15,3.4,ry,7);box3(M.stone,x,p.y+13.6,z,4.6,1.4,4.6,ry,5);
   box3(M.jade,x-sin(a)*0,p.y+10.6,z,3.5,.5,3.5,ry);
   box3(M.gold,x,p.y+15.3,z,2,2,2,ry+.78);
  }
  box3(M.temple,p.x,p.y+12.2,p.z,w*2+3,2.6,2.6,ry,7);
  const tex=canvasTexture(1024,192,(g,cw,ch)=>{
   const gr=g.createLinearGradient(0,0,0,ch);gr.addColorStop(0,"#173a2a");gr.addColorStop(1,"#06140e");g.fillStyle=gr;g.fillRect(0,0,cw,ch);
   g.strokeStyle="#d9a441";g.lineWidth=12;g.strokeRect(9,9,cw-18,ch-18);g.textAlign="center";g.textBaseline="middle";
   g.fillStyle="#f4ffe9";g.font="italic 900 86px Arial";g.fillText(title,cw/2,76,cw-80);g.fillStyle="#6dffc8";g.font="700 40px Arial";g.fillText(sub,cw/2,148,cw-80);
  });
  const sign=addMesh(cur.group,new T.PlaneGeometry(min(22,w*1.7),4.1),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,toneMapped:false}),p.x,p.y+8.9,p.z);
  sign.rotation.y=ry;
 };
 gate(vrMcAt("peel",.05),"CENOTE & CANOPY","MONSOON EXPANSION");
 gate(vrMcAt("temple",.02),"TEMPLE TRIDENT","LEDGE  ·  CAUSEWAY  ·  RIVERBED");
 gate(vrMcAt("cenoteIn",.2),"THE CENOTE","NITRO LEFT = CENOTE LEAP");
 gate(vrMcAt("legA0",.5),"STORM SWITCHBACKS","KARST ASCENT");
 gate(vrMcAt("sky",.005),"CLOUD CANOPY","STORM DECK  ·  ROOT DECK");
 gate(vrMcAt("cross0",.4),"MONSOON FLYOVER","DESCENT HOME");
 {
  const r=vrMcRange("temple");
  for(const [f,side,d,size] of [[.18,-1,66,44],[.5,1,72,52],[.82,-1,70,40],[.86,1,60,34]]){
   const s=lerp(r.s0,r.s1,f),a=heading(s),p=point(s),x=p.x+cos(a)*side*d,z=p.z+sin(a)*side*d;
   if(clearHit(x,p.y,z,size*.72,60,80))continue;
   inS(s);pyramid(x,z,tide,size,6,(p.y+12-tide)/6);
  }
 }

 /* ---- THE CENOTE ---- */
 {
  cur=chunkAt("pit",V(pitX,0,pitZ));cur.reach=150;
  const skip=(x,y,z)=>!!roadGrid(x,y,z,9,13,16);
  const prof=[];for(let y=FLOOR;y<tide+10;y+=12)prof.push([PIT+4+sin(y*.14)*5,y]);prof.push([PIT+3,tide+10]);
  lathe(M.cliff,pitX,pitZ,prof,low?56:88,.035,26,skip);
  lathe(M.moss,pitX,pitZ,[[PIT+2,tide+9],[PIT+12,tide+13],[PIT+22,tide+5]],64,.05,18,skip);
  /* flooded floor */
  const pool=addMesh(cur.group,new T.CircleGeometry(PIT+8,64),M.water,pitX,FLOOR+3,pitZ);pool.rotation.x=-PI/2;
  /* drowned temple rising from the pool, light shaft above */
  pyramid(pitX,pitZ,FLOOR,70,7,8.6);
  const shaft=addMesh(cur.group,new T.CylinderGeometry(14,30,tide-FLOOR-6,28,1,true),M.shaft,pitX,(tide+FLOOR-6)/2,pitZ);
  shaft.renderOrder=3;
  for(let i=0;i<(low?90:190);i++){
   const a=rng()*TAU,y=FLOOR+8+rng()*(tide-FLOOR),r=PIT-1-rng()*3,x=pitX+cos(a)*r,z=pitZ+sin(a)*r;
   if(roadGrid(x,y,z,12,14,14))continue;
   const s=7+rng()*16;
   card(rng()<.55?"bank":rng()<.5?"fern":"grove",x,y,z,s*1.35,s*.85,tint());
  }
  for(let i=0;i<34;i++){
   const a=i/34*TAU+rng()*.1,r=PIT-5,y=FLOOR+14+rng()*64,x=pitX+cos(a)*r,z=pitZ+sin(a)*r,tx=-sin(a)*6,tz=cos(a)*6;
   if(roadGrid(x,y,z,12,16,16))continue;
   quad(M.glow,V(x-tx,y-8,z-tz),V(x+tx,y-8,z+tz),V(x+tx,y+8,z+tz),V(x-tx,y+8,z-tz),0,0,1,1);
  }
  for(let i=0;i<9;i++){
   const a=i/9*TAU+.23,r=PIT-2.5,x=pitX+cos(a)*r,z=pitZ+sin(a)*r,h=tide+8-FLOOR-4;
   if(roadGrid(x,(tide+FLOOR)/2,z,6,h/2,h/2+10))continue;
   const m=addMesh(cur.group,new T.PlaneGeometry(12+rng()*10,h),M.fall,x,FLOOR+3+h/2,z);m.rotation.y=-a-PI/2;
   const mist=new T.Sprite(new T.SpriteMaterial({map:vrMcMistTex(),color:0xcdf4ee,transparent:true,depthWrite:false,opacity:.55}));
   mist.position.set(x-cos(a)*7,FLOOR+9,z-sin(a)*7);mist.scale.set(46,20,1);cur.group.add(mist);
  }
  /* rim jungle and stone guardians */
  for(let i=0;i<(low?70:130);i++){
   const a=rng()*TAU,r=PIT+10+rng()*40,x=pitX+cos(a)*r,z=pitZ+sin(a)*r,s=12+rng()*16;
   if(clearHit(x,tide+s*.5,z,s*.6,s+6,s))continue;
   card(rng()<.65?"grove":"palm",x,tide+s*.45+4,z,s,s*1.05,tint());
  }
  for(let i=0;i<8;i++){
   const a=i/8*TAU,x=pitX+cos(a)*(PIT+9),z=pitZ+sin(a)*(PIT+9);
   if(clearHit(x,tide+14,z,8,18,22))continue;
   const ry=-a;
   box3(M.temple,x,tide+14,z,8,22,11,ry,11);box3(M.stone,x,tide+27,z,10,4,13,ry,7);
   for(const k of [-1,1])box3(M.jade,x-cos(a)*4.2-sin(a)*k*2.6,tide+20,z-sin(a)*4.2+cos(a)*k*2.6,.6,1.3,2,ry);
  }
 }

 /* ---- UNDERWORLD RIVER cave ---- */
 {
  const ring=[[-16.5,-4],[-18,3],[-15,10],[-8,14.5],[0,16],[8,14.5],[15,10],[18,3],[16.5,-4]];
  const outsidePit=(x,z)=>Math.hypot(x-pitX,z-pitZ)>PIT+2;
  const inCave=s=>{const p=point(s);return outsidePit(p.x,p.z)&&p.y<tide-9;};
  const span=[];for(let s=vrMcRange("cenote").s0+200;s<caveEnd+200;s+=3)if(s>cave0-120&&inCave(s))span.push(s);
  fx.cave=span.length?{s0:span[0]-10,s1:span[span.length-1]+10}:{s0:0,s1:0};
  const jag=(s,i)=>1+.16*sin(s*.31+i*2.3)+.09*sin(s*.83+i*5.1);
  const rp=(s,i)=>{const [x,h]=ring[i],k=jag(s,i);return point(s,x*(x?k:1),h>0?h*k:h);};
  let n=0;
  for(const s of span){
   inS(s);
   for(let i=0;i<ring.length-1;i++)quad(M.cave,rp(s,i),rp(s,i+1),rp(s+3,i+1),rp(s+3,i),i*.6,s/15,(i+1)*.6,(s+3)/15);
   quad(M.water,point(s,-17.5,-3),point(s,17.5,-3),point(s+3,17.5,-3),point(s+3,-17.5,-3),0,s/20,2,(s+3)/20);
   if(n%5===0){
    const side=(n%10?-1:1),y=2+rng()*7;
    quad(M.glow,point(s,side*15.6,y-3),point(s+7,side*15.6,y-3),point(s+7,side*14.6,y+3),point(s,side*14.6,y+3),0,0,1,1);
   }
   if(n%3===0)for(let k=0;k<2;k++){
    const x=(rng()-.5)*20,len=1.5+rng()*4.5,top=14.6-abs(x)*.28,p=point(s+rng()*3,x,top);
    const h=.5+rng()*.6;
    for(let j=0;j<5;j++){const a0=j/5*TAU,a1=(j+1)/5*TAU;quad(M.cliff,V(p.x+cos(a0)*h,p.y+1,p.z+sin(a0)*h),V(p.x+cos(a1)*h,p.y+1,p.z+sin(a1)*h),V(p.x,p.y-len,p.z),V(p.x,p.y-len,p.z),0,0,1,1);}
   }
   if(n%22===8){
    const q=point(s),a=heading(s),ry=-a,w=roadHalfWidth(s)+2.6;
    for(const k of [-1,1]){const x=q.x+cos(a)*w*k,z=q.z+sin(a)*w*k;box3(M.temple,x,q.y+3.5,z,2.2,13,2.2,ry,5);box3(M.jade,x,q.y+7.5,z,2.35,.4,2.35,ry);box3(M.amber,x,q.y+10.6,z,.9,1.2,.9,ry);}
    box3(M.temple,q.x,q.y+10.6,q.z,w*2-2,1.4,1.4,ry,5);
   }
   n++;
  }
  /* rock collars hide the portal mouths */
  for(const s of [fx.cave.s0+10,fx.cave.s1-10]){
   inS(s);
   for(let i=0;i<ring.length-1;i++){
    const g=(k)=>{const [x,h]=ring[k];return point(s,x*1.75,h>0?h*1.75:h-6);};
    quad(M.cliff,rp(s,i),rp(s,i+1),g(i+1),g(i),i*.7,0,(i+1)*.7,1.4);
   }
  }
  /* waterfall curtain you drive straight through */
  const ws=vrMcAt("cave",.62);inS(ws);
  const curtain=M.fall.clone();curtain.opacity=.5;fx.curtain=curtain;
  const wp=point(ws),w=addMesh(cur.group,new T.PlaneGeometry(30,19),curtain,wp.x,wp.y+6.5,wp.z);w.rotation.y=-heading(ws);
 }

 /* ---- ROOT CLIMB: strangler arches over the trench ---- */
 {
  const r=vrMcRange("roots");
  for(let s=r.s0+60;s<r.s1-10;s+=17){
   if(vrZoneAt(s))continue;
   inS(s);
   const w=roadHalfWidth(s)+3,pts=[];
   const H=9.5+rng()*2.5,skew=(rng()-.5)*10;
   for(let i=0;i<=20;i++){const u=i/20,a=PI*u,p=point(s+(u-.5)*skew,-cos(a)*w,sin(a)*H-1.5+sin(u*17+s)*.25);pts.push(p);}
   for(let i=0;i<20;i++){beam(M.bark,pts[i],pts[i+1],.95-.45*sin(PI*i/20),8);if(i%4===2)card("bank",pts[i].x,pts[i].y+.2,pts[i].z,3.6,2,tint());}
  }
  for(let s=r.s0;s<r.s1;s+=4){
   const p=point(s);if(p.y>tide+5||p.y<tide-9)continue;
   inS(s);
   for(const k of [-1,1]){
    const q=t=>point(t,k*(roadHalfWidth(t)+4.5),0);
    const a=q(s),b=q(s+4);
    quad(M.cliff,V(a.x,a.y-3,a.z),V(b.x,b.y-3,b.z),V(b.x,tide+6,b.z),V(a.x,tide+6,a.z),s/12,0,(s+4)/12,(tide+9-a.y)/12);
    if(s%8<4){const h=3+rng()*4;card("bank",a.x,tide+6+h*.3,a.z,h*1.7,h,tint());}
   }
  }
 }

 /* ---- karst towers standing between the stacked switchbacks ---- */
 {
  let made=0;
  for(let x=380;x<2450&&made<(low?55:90);x+=74)for(let z=110;z<1230;z+=82){
   const px=x+(rng()-.5)*46,pz=z+(rng()-.5)*52,r=9+rng()*15;
   if(Math.hypot(px-pitX,pz-pitZ)<PIT+r+12||Math.hypot(px-treeX,pz-treeZ)<130||nearRoad(px,pz,r*1.35+7))continue;
   if(rng()<.42)continue;
   made++;inXZ(px,pz);
   const H=34+rng()*(nearRoad(px,pz,150)?135:60),b=tide-3;
   lathe(M.cliff,px,pz,[[r*1.35,b],[r,b+H*.16],[r*.82,b+H*.5],[r*.9,b+H*.74],[r*.6,b+H*.93],[r*.08,b+H]],11,.2,18);
   for(let k=0;k<9;k++){
    const a=rng()*TAU,f=.2+rng()*.75,rr=r*(1.02-f*.32),s=5+rng()*8;
    card(rng()<.5?"bank":"grove",px+cos(a)*rr,b+H*f,pz+sin(a)*rr,s*1.3,s,tint());
   }
   card("grove",px,b+H+r*.35,pz,r*2.1,r*1.35,tint());
   if(H>90&&made%3===0){const a=rng()*TAU,m=addMesh(cur.group,new T.PlaneGeometry(9,H*.72),M.fall,px+cos(a)*r*1.03,b+H*.4,pz+sin(a)*r*1.03);m.rotation.y=-a+PI/2;}
  }
 }

 /* ---- THE WORLD TREE ---- */
 {
  cur=chunkAt("tree",V(treeX,0,treeZ));cur.reach=120;
  const base=tide-3,crown=300;
  lathe(M.bark,treeX,treeZ,[[72,base],[50,base+18],[38,base+50],[32,90],[30,170],[33,240],[44,crown-18],[20,crown+8]],low?26:44,.17,30);
  for(let i=0;i<11;i++){
   const a=i/11*TAU+rng()*.3;
   beam(M.bark,V(treeX+cos(a)*30,base+46+rng()*20,treeZ+sin(a)*30),V(treeX+cos(a)*78,base,treeZ+sin(a)*78),4.5+rng()*2,7);
  }
  /* great limbs: clear of the spiral deck, roofing the summit */
  for(let i=0;i<14;i++){
   const a=i/14*TAU+rng()*.2,y=crown-14+rng()*20,r=88+rng()*50;
   const mid=V(treeX+cos(a)*r*.55,y+20,treeZ+sin(a)*r*.55),tip=V(treeX+cos(a)*r,y+24+rng()*16,treeZ+sin(a)*r);
   beam(M.bark,V(treeX+cos(a)*24,y-8,treeZ+sin(a)*24),mid,5.2,8);beam(M.bark,mid,tip,2.8,7);
   for(let k=0;k<7;k++){const s=34+rng()*30;card("grove",tip.x+(rng()-.5)*40,tip.y+rng()*18,tip.z+(rng()-.5)*40,s*1.15,s*.9,tint());}
   for(let k=0;k<3;k++){
    const t=.35+k*.2,x=lerp(treeX,tip.x,t),z=lerp(treeZ,tip.z,t),len=6+rng()*18;
    beam(M.bark,V(x,y+16,z),V(x,y+16-len,z),.22,4);
    box3(M.amber,x,y+15-len,z,1.4,2,1.4,a);
   }
  }
  for(let i=0;i<26;i++){const a=rng()*TAU,r=rng()*55,s=40+rng()*30;card("grove",treeX+cos(a)*r,crown+24+rng()*22,treeZ+sin(a)*r,s,s*.8,tint());}
  /* epiphyte gardens and glowing hollows up the trunk */
  for(let i=0;i<120;i++){
   const a=rng()*TAU,y=tide+20+rng()*230,s=6+rng()*11;
   card(rng()<.5?"bank":"fern",treeX+cos(a)*36,y,treeZ+sin(a)*36,s*1.4,s*.9,tint());
  }
  for(let i=0;i<22;i++){
   const a=i*2.4,y=20+i*11,r=37,x=treeX+cos(a)*r,z=treeZ+sin(a)*r,tx=-sin(a)*7,tz=cos(a)*7;
   quad(M.glow,V(x-tx,y-7,z-tz),V(x+tx,y-7,z+tz),V(x+tx,y+7,z+tz),V(x-tx,y+7,z-tz),0,0,1,1);
  }
 }

 /* ---- cloud sea below the skyway, jade halos above it ---- */
 {
  const mat=new T.SpriteMaterial({map:vrMcMistTex(),color:0xe4f4f2,transparent:true,depthWrite:false,opacity:.62});
  fx.cloudMat=mat;
  for(const name of ["legD","tree","sky","turnW","cross0","xa1","cross"]){
   const r=vrMcRange(name);
   for(let s=r.s0;s<r.s1;s+=low?75:48){
    const p=point(s),a=heading(s),off=(rng()<.5?-1:1)*(45+rng()*130),y=p.y-34-rng()*40;
    if(y<60)continue;
    const w=60+rng()*80,cx=p.x+cos(a)*off,cz=p.z+sin(a)*off;
    if(roadGrid(cx,y,cz,w*.5+6,w*.2+6,w*.2+6))continue;
    const sp=new T.Sprite(mat);sp.position.set(cx,y,cz);sp.scale.set(w,w*.34,1);root.add(sp);fx.clouds.push({sp,x:sp.position.x,ph:rng()*9});
   }
  }
  for(const s of [vrMcAt("legD",.65),vrMcAt("sky",.72),vrMcAt("sky",.82),vrMcAt("sky",.92),vrMcAt("cross0",.7),vrMcAt("xa2",.5)]){
   if(vrZoneAt(s))continue;inS(s);
   const p=point(s),ring=addMesh(cur.group,new T.TorusGeometry(roadHalfWidth(s)+4,.5,8,48),M.jade,p.x,p.y+3,p.z);ring.rotation.y=-heading(s);
   const outer=addMesh(cur.group,new T.TorusGeometry(roadHalfWidth(s)+5.4,1.1,8,48),M.gold,p.x,p.y+3,p.z);outer.rotation.y=-heading(s);
  }
 }

 /* ---- scenic highways: more of the monsoon interchange, alive with traffic ---- */
 {
  const ways=[
   [[70,14,150],[260,22,120],[430,30,190],[640,26,95],[820,44,170],[1040,40,90],[1250,58,200],[1500,52,120],[1800,70,210]],
   [[150,6,760],[420,18,880],[700,34,1100],[980,30,1000],[1220,62,1170],[1500,74,1110],[1760,66,1190],[2050,92,1090],[2300,80,900]],
   [[170,30,30],[330,42,260],[300,48,520],[520,58,640],[430,66,860],[700,70,760],[920,84,900],[1100,92,720],[1150,100,480]],
   [[2260,130,120],[2200,138,400],[2330,150,620],[2180,156,860],[2310,170,1150]]
  ];
  const carGeo=new T.BoxGeometry(2,1.1,4.4),lamp=new T.BoxGeometry(1.8,.22,.18);
  const paint=[0xd8452f,0xf2c14e,0x2f8fd8,0xe9eef2,0x2fae72];
  ways.forEach((pts,w)=>{
   const curve=new T.CatmullRomCurve3(pts.map(p=>V(p[0],p[1],p[2])),false,"centripetal");
   const len=curve.getLength(),n=Math.ceil(len/9);
   const frame=u=>{const p=curve.getPointAt(u),d=curve.getTangentAt(u),l=Math.hypot(d.x,d.z)||1;return{p,rx:-d.z/l,rz:d.x/l};};
   const at=(f,x,h)=>V(f.p.x+f.rx*x,f.p.y+h,f.p.z+f.rz*x);
   const ok=[];
   for(let i=0;i<n;i++){
    const a=frame(i/n),b=frame((i+1)/n);
    const free=!clearHit(a.p.x,a.p.y,a.p.z,15,12,14)&&Math.hypot(a.p.x-treeX,a.p.z-treeZ)>60;
    ok.push(free);if(!free)continue;
    inXZ(a.p.x,a.p.z);
    const q=(mat,x0,h0,x1,h1)=>quad(mat,at(a,x0,h0),at(a,x1,h1),at(b,x1,h1),at(b,x0,h0),0,i*.75,(x1-x0||1)/12,(i+1)*.75);
    q(M.road,-7,0,7,0);q(M.girder,-7.6,-1.8,7.6,-1.8);
    for(const k of [-1,1]){q(M.girder,k*7,.05,k*7.6,-1.8);q(M.stone,k*7,0,k*7,.9);q(k<0?M.cyan:M.amber,k*6.9,.95,k*7.15,.95);}
    q(M.amber,-.12,.04,.12,.04);
    if(i%5===2&&!roadGrid(a.p.x,(a.p.y+tide)/2,a.p.z,6,(a.p.y-tide)/2,(a.p.y-tide)/2))lathe(M.stone,a.p.x,a.p.z,[[3.4,tide-3],[1.8,tide+8],[1.8,a.p.y-4],[4,a.p.y-1.8]],8,.05,8);
    if(i%7===0){const p=at(a,7.4,4);box3(M.rail,p.x,p.y-1.5,p.z,.25,6,.25);box3(M.amber,p.x,p.y+1.6,p.z,.9,.35,.9);}
   }
   for(let c=0;c<7;c++){
    const g=new T.Group(),m=standard(paint[(c+w)%paint.length],.3,.6);
    addMesh(g,carGeo,m,0,.85,0);addMesh(g,new T.BoxGeometry(1.75,.6,2),M.girder,0,1.65,-.2);
    addMesh(g,lamp,basic(0xfff3c4),0,.9,2.25);addMesh(g,lamp,basic(0xff3b30),0,.9,-2.25);
    root.add(g);fx.movers.push({g,curve,len,ok,u:c/7+rng()*.05,v:(c%2?-1:1)*(24+rng()*16),lane:(c%2?-3.4:3.4)});
   }
  });
 }

 /* flush batches */
 const cardGeo=new T.PlaneGeometry(1,1),cardMats={};
 for(const c of chunks.values()){
  for(const [mat,b] of c.batches){
   const g=new T.BufferGeometry();
   g.setAttribute("position",new T.Float32BufferAttribute(b.p,3));g.setAttribute("uv",new T.Float32BufferAttribute(b.uv,2));
   g.computeVertexNormals();g.computeBoundingSphere();
   const o=addMesh(c.group,g,mat);
   if(mat===M.road||mat===M.ground)o.receiveShadow=true;
  }
  const save=world;
  for(const [key,list] of c.cards){
   const mat=cardMats[key]||(cardMats[key]=vrMcCardMat(key));
   const mesh=instances(cardGeo,mat,list);
   if(mesh){c.group.add(mesh);mesh.frustumCulled=false;}
  }
  c.batches=c.cards=null;
 }
 /* a seaplane and a rescue helicopter working the storm */
 {
  const plane=new T.Group(),white=standard(0xe8edf0,.35,.4),red=standard(0xd2402c,.4,.4);
  addMesh(plane,new T.CylinderGeometry(1.4,.5,17,12),white,0,0,0).rotation.x=PI/2;
  addMesh(plane,new T.BoxGeometry(24,.3,3),red,0,1.1,1.5);addMesh(plane,new T.BoxGeometry(8,.25,2),red,0,.4,-7.6);
  addMesh(plane,new T.BoxGeometry(.3,3.4,2.2),red,0,2,-7.6);
  for(const k of [-1,1])addMesh(plane,new T.CylinderGeometry(.6,.6,8,8),white,k*3.4,-2.6,1).rotation.x=PI/2;
  root.add(plane);fx.plane=plane;
 }
 fx.mats=M;
}

/* ------------------------------ LIVE WORLD ------------------------------ */
function vrMcLighting(dt){
 if(!vrMcOn()||!vrMc||!vrMc.root.parent)return;
 const fx=vrMc,s=state==="preview"?preview.s:player?player.s:0;
 const q=mod(s,track.length),cave=!!fx.cave&&q>fx.cave.s0&&q<fx.cave.s1&&camera.position.y<VR_MC.bedY;
 fx.inCave=cave;
 const high=vrMcD(s)>=0&&camera.position.y>70;
 if(camera.far<1700){camera.far=1700;camera.updateProjectionMatrix();}
 if(scene.fog){
  if(cave){scene.fog.color.setHex(0x06282a);scene.fog.density=.0065;}
  else if(vrMcD(s)>=0)scene.fog.density*=high?.55:.72;
 }
 if(cave){hemi.color.setHex(0x9ffff0);hemi.groundColor.setHex(0x12403a);hemi.intensity=1.7;sun.intensity=.5;}
 /* lightning */
 if(state==="race"&&!cave){
  fx.nextFlash-=dt;
  if(fx.nextFlash<=0){fx.nextFlash=7+Math.random()*11;fx.flash=.42;beep(48,.7,.14,"sawtooth");}
 }
 if(fx.flash>0){fx.flash-=dt;if(fx.flash>.3||(fx.flash<.2&&fx.flash>.1)){hemi.intensity+=2.2;hemi.color.setHex(0xe8f4ff);}}
}
let vrMcLast=0;
const vrMcDummy=new T.Vector3();
function vrMcAnimate(){
 const fx=vrMc;
 if(trackIndex!==VR_MC_INDEX||!fx||!fx.root.parent)return;
 const now=performance.now(),dt=min(.05,(now-vrMcLast)/1000);vrMcLast=now;
 const t=fx.time+=dt,cam=camera.position,R=softwareGL?760:1050;
 for(const c of fx.chunks)c.group.visible=Math.hypot(c.mid.x-cam.x,c.mid.z-cam.z)<R+(c.reach||0);
 fx.mats.fall.map.offset.y=(t*.9)%1;
 fx.cloudMat.color.setHex(0xe4f4f2).multiplyScalar(1-.78*vrNightAmount);
 for(const c of fx.clouds)c.sp.position.x=c.x+sin(t*.07+c.ph)*18;
 for(const m of fx.movers){
  m.u=mod(m.u+m.v*dt/m.len,1);
  const p=m.curve.getPointAt(m.u),d=m.curve.getTangentAt(m.u),sg=Math.sign(m.v),i=Math.min(m.ok.length-1,Math.floor(m.u*m.ok.length));
  m.g.visible=m.ok[i];
  const l=Math.hypot(d.x,d.z)||1;
  m.g.position.set(p.x-d.z/l*m.lane,p.y+.02,p.z+d.x/l*m.lane);
  m.g.lookAt(vrMcDummy.set(m.g.position.x+d.x*sg,m.g.position.y+d.y*sg,m.g.position.z+d.z*sg));
 }
 if(fx.plane){
  const a=t*.07;fx.plane.position.set(1000+cos(a)*900,215+sin(t*.23)*20,600+sin(a)*520);
  fx.plane.rotation.set(0,-a,.18);
 }
 const items=vrMcState.items;
 if(items){
  items.clock+=dt;
  /* small props only draw when they are close enough to be seen */
  const near=(o,r)=>o.wait<=0&&o.g.position.distanceToSquared(cam)<r*r;
  for(const b of items.bottles){b.g.visible=near(b,260);if(b.g.visible){b.g.rotation.y+=dt*2.4;b.g.position.y=b.y+sin(items.clock*3+b.s)*.14;}}
  for(const c of items.crates)c.g.visible=near(c,230);
  for(const tr of items.trees)tr.piv.rotation.z=tr.side*tr.fall*tr.fall*1.46;
  if(items.floods[0])items.floods[0].mat.map.offset.y=(items.clock*1.7)%1;
 }
 const d=state==="race"&&player?vrMcDistrict(player.s):null;
 if(d&&d[1]!==fx.district){fx.district=d[1];announce(d[1],1.6,d[2]);}
 else if(!d)fx.district="";
}
