/* ------------------------------- ART ------------------------------------ */
/* Photo-scanned rock, lava and crystal maps (public/maps/or-*), with the
   relief (normal) and glow (emissive) layers extracted from the same images. */
const vrOrTexCache={};
function vrOrTex(file,data=false,rx=1,ry=1){
 const key=file+"@"+rx+","+ry;
 let t=vrOrTexCache[key];
 if(!t){
  t=vrOrTexCache[key]=new T.TextureLoader().load("maps/"+file);
  if(!data)t.colorSpace=T.SRGBColorSpace;
  t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=quality===1?2:8;
 }
 return t;
}
/* canvas texture composited from a photo once it arrives */
function vrOrComposite(key,file,w,h,draw){
 if(vrOrTexCache[key])return vrOrTexCache[key];
 const t=canvasTexture(w,h,()=>{}),img=new Image();
 img.onload=()=>{const g=t.image.getContext("2d");draw(g,img,w,h);t.needsUpdate=true;};
 img.src="maps/"+file;
 return vrOrTexCache[key]=t;
}
/* eruption photograph feathered into the sky */
function vrOrEruptionTex(){
 return vrOrComposite("eruption","or-eruption.jpg",1024,900,(g,img,w,h)=>{
  g.drawImage(img,0,0,w,h);
  g.globalCompositeOperation="destination-in";
  g.save();g.translate(w/2,h*.58);g.scale(1,h/w*1.1);
  const r=g.createRadialGradient(0,0,w*.12,0,0,w*.5);r.addColorStop(0,"#000");r.addColorStop(.55,"rgba(0,0,0,.88)");r.addColorStop(1,"rgba(0,0,0,0)");
  g.fillStyle=r;g.fillRect(-w,-h*2,w*2,h*4);g.restore();
  g.globalCompositeOperation="source-over";
 });
}
function vrOrPuffTex(){
 if(vrOrTexCache.puff)return vrOrTexCache.puff;
 return vrOrTexCache.puff=canvasTexture(256,256,(g)=>{
  const r=seeded(811);g.clearRect(0,0,256,256);
  for(let i=0;i<190;i++){
   const a=r()*TAU,d=Math.pow(r(),.7)*78,x=128+cos(a)*d*1.15,y=128+sin(a)*d*.62,s=10+r()*34*(1-d/110);
   const v=Math.floor(150+r()*105),grd=g.createRadialGradient(x,y-s*.3,0,x,y,s);
   grd.addColorStop(0,`rgba(${v},${v},${v},.34)`);grd.addColorStop(1,`rgba(${v*.5|0},${v*.5|0},${v*.5|0},0)`);
   g.fillStyle=grd;g.beginPath();g.arc(x,y,s,0,TAU);g.fill();
  }
 });
}
function vrOrFadeTex(){
 if(vrOrTexCache.fade)return vrOrTexCache.fade;
 const t=canvasTexture(64,256,(g)=>{
  g.fillStyle="#000";g.fillRect(0,0,64,256);
  for(let x=0;x<64;x++){const e=Math.pow(sin(PI*(x+.5)/64),.7),grd=g.createLinearGradient(0,0,0,256),v=Math.round(255*e);
   grd.addColorStop(0,"#000");grd.addColorStop(.08,`rgb(${v},${v},${v})`);grd.addColorStop(.85,`rgb(${v},${v},${v})`);grd.addColorStop(1,"#000");g.fillStyle=grd;g.fillRect(x,0,1,256);}
 });
 t.colorSpace=T.NoColorSpace;
 return vrOrTexCache.fade=t;
}

/* ----------------------------- CLEARANCE -------------------------------- */
function vrOrRoadHash(s0,s1){
 const grid=new Map();
 for(let s=s0;s<s1;s+=4){
  const f=vrOrForkAt(s),w=roadHalfWidth(s);
  const lanes=f?f.lanes.map((l,i)=>[i,(l.x0+l.x1)/2,(l.x1-l.x0)/2]):[[null,0,w]];
  for(const [i,mid,half] of lanes){
   vrOrLane=i;const p=point(s,mid,0);vrOrLane=null;
   const q={x:p.x,y:p.y,z:p.z,w:half,s},k=Math.floor(p.x/32)+"_"+Math.floor(p.z/32);
   if(!grid.has(k))grid.set(k,[]);grid.get(k).push(q);
  }
 }
 /* a deck within w+pad of (x,z) whose height q.y satisfies y-above<q.y<y+below */
 return(x,y,z,pad,below=6,above=14)=>{
  const gx=Math.floor(x/32),gz=Math.floor(z/32),R=Math.ceil((pad+16)/32);
  for(let i=-R;i<=R;i++)for(let j=-R;j<=R;j++){
   const cell=grid.get((gx+i)+"_"+(gz+j));if(!cell)continue;
   for(const q of cell){const dx=q.x-x,dz=q.z-z,r=q.w+pad;if(dx*dx+dz*dz<r*r&&y>q.y-below&&y<q.y+above)return q;}
  }
  return null;
 };
}
/* Remove lap scenery that would intrude on the new roads; find the lava bed. */
function vrOrCutWorld(envStart){
 const A=VR_OR.A,hit=vrOrRoadHash(A+12,A+VR_OR.E-12);
 world.updateMatrixWorld(true);
 const v=new T.Vector3(),m=new T.Matrix4(),zero=new T.Matrix4().makeScale(0,0,0);
 for(const root of world.children.slice(envStart))root.traverse(o=>{
  if(!o.isMesh||!o.geometry?.attributes.position)return;
  const g=o.geometry;
  if(g.parameters?.width===5200){VR_OR.bed=o;VR_OR.bedY=o.position.y;return;}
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
}

/* ------------------------------- WORLD ---------------------------------- */
function vrOrBuildWorld(){
 const rng=seeded(11931),low=quality===1||softwareGL,A=VR_OR.A,E=VR_OR.E,L=track.length;
 const root=new T.Group();root.name="vulcan-pyre";world.add(root);
 const fx=vrOr={root,chunks:[],falls:[],clouds:[],movers:[],pistons:[],time:0,district:"",inCave:false,flash:0,nextFlash:5,cave:null};
 const clearHit=vrOrRoadHash(0,L),roadGrid=vrOrRoadHash(A,A+E);
 const std=o=>new T.MeshStandardMaterial({roughness:.84,metalness:.08,side:T.DoubleSide,...o});
 const pbr=(map,nrm,o={},r=1)=>std({map:vrOrTex(map,false,r,r),...(nrm&&!low?{normalMap:vrOrTex(nrm,true,r,r),normalScale:new T.Vector2(1.1,1.1)}:{}),...o});
 const lit=(c)=>new T.MeshBasicMaterial({color:c,toneMapped:false,side:T.DoubleSide});
 const flowE=vrOrTex("or-flow-e.jpg");
 const M={
  road:VR_OR.asphalt||std({color:0x2a2630}),
  columns:pbr("or-columns.jpg","or-columns-n.jpg",{color:0xd8c8cc,emissive:0x1a0d0c,roughness:.86}),
  strata:pbr("or-strata.jpg","or-strata-n.jpg",{color:0xb6a2a8,emissive:0x130a0b}),
  obsidian:pbr("or-obsidian.jpg","or-strata-n.jpg",{color:0xc9b8d8,roughness:.22,metalness:.55,emissive:0x0d0712,envMap:material.glass.envMap}),
  masonry:pbr("or-masonry.jpg","or-masonry-n.jpg",{color:0xb6a4a8,emissive:0x0d0707}),
  cinder:pbr("or-strata.jpg","or-masonry-n.jpg",{color:0x756870,roughness:.97,emissive:0x0d0708}),
  flow:pbr("or-flow.jpg","or-flow-n.jpg",{emissiveMap:flowE,emissive:0xffffff,emissiveIntensity:1.7,roughness:.7}),
  plate:pbr("or-plate.jpg","or-plate-n.jpg",{color:0x8c7a78,roughness:.5,metalness:.65,emissive:0x140a08}),
  geode:pbr("or-geode.jpg","or-geode-n.jpg",{color:0x5c4a58,roughness:.28,metalness:.45,emissiveMap:vrOrTex("or-geode-e.jpg"),emissive:0xffffff,emissiveIntensity:.62}),
  crystal:std({map:vrOrTex("or-geode.jpg"),color:0xe0a0b4,emissiveMap:vrOrTex("or-geode-e.jpg"),emissive:0xff6a80,emissiveIntensity:.8,roughness:.06,metalness:.6,flatShading:true,envMap:material.glass.envMap}),
  amberCrystal:std({color:0x9a5a30,emissive:0x6a2600,emissiveIntensity:1.1,roughness:.1,metalness:.4,flatShading:true}),
  forge:std({map:vrTexCache.forge||vrOrTex("forge.jpg"),emissiveMap:vrTexCache.forge||vrOrTex("forge.jpg"),emissive:0xffa560,emissiveIntensity:.62,roughness:.55,metalness:.35}),
  red:std({color:0xa8231a,roughness:.42,metalness:.55,emissive:0x240402}),
  iron:std({map:vrOrTex("or-plate.jpg"),color:0x6a5a62,roughness:.46,metalness:.72}),
  cable:std({color:0xb9a8a4,roughness:.3,metalness:.8}),
  lava:new T.MeshBasicMaterial({map:vrOrTex("or-lava.jpg"),color:0xffd0b0,toneMapped:false,side:T.DoubleSide}),
  hot:lit(0xff5a16),amber:lit(0xffb153),white:lit(0xffe6c0),violet:lit(0xc47aff),
  fall:new T.MeshBasicMaterial({map:vrOrTex("or-molten.jpg"),alphaMap:vrOrFadeTex(),color:0xffd2a8,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false}),
  glow:new T.MeshBasicMaterial({color:0xff5a10,transparent:true,opacity:.1,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})
 };
 fx.mats=M;

 /* ---- geometry batches per 420 m chunk so far chunks can be culled ---- */
 const chunks=new Map();let cur;
 const chunkAt=(key,mid)=>{
  let c=chunks.get(key);
  if(!c){const group=new T.Group();root.add(group);c={group,mid,batches:new Map()};chunks.set(key,c);fx.chunks.push(c);}
  return c;
 };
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
 const lathe=(mat,x,z,prof,sides,rough,tile=14,skip=null)=>{
  const ph=rng()*9;
  const P=(i,k)=>{
   const [r,y]=prof[i],a=(k%sides)/sides*TAU;
   const n=1+rough*(sin(a*5+ph+y*.09)*.55+sin(a*11-y*.17+ph)*.3+sin(a*23+y*.31)*.15);
   return V(x+cos(a)*r*n,y,z+sin(a)*r*n);
  };
  const reps=max(1,Math.round(TAU*prof[0][0]/tile));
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
 /* hexagonal basalt column with a capped top */
 const hex=(mat,x,z,y0,y1,r,tw=0)=>{
  const P=(k,y)=>V(x+cos(k/6*TAU+tw)*r,y,z+sin(k/6*TAU+tw)*r);
  for(let k=0;k<6;k++){
   quad(mat,P(k,y0),P(k+1,y0),P(k+1,y1),P(k,y1),k*.17,y0/22,(k+1)*.17,y1/22);
   quad(mat,P(k,y1),P(k+1,y1),V(x,y1+r*.12,z),V(x,y1+r*.12,z),0,0,.2,.2);
  }
 };
 const spike=(mat,x,y,z,r,h,lx=0,lz=0)=>{
  const tip=V(x+lx,y+h,z+lz),a0=rng()*TAU;
  const P=k=>V(x+cos(a0+k/5*TAU)*r*(k%2?.75:1),y,z+sin(a0+k/5*TAU)*r*(k%2?.75:1));
  for(let k=0;k<5;k++)quad(mat,P(k),P((k+1)%5),tip,tip,k*.4,0,(k+1)*.4,h/14);
 };

 /* ---- the lie of the land (local metres: lx away from the lap, f forward) ---- */
 const floor=VR_OR.bedY,GND=floor+2.5;
 const p0=point(A),hA=heading(A);
 const W=(lx,f)=>({x:p0.x+sin(hA)*f+cos(hA)*lx,z:p0.z-cos(hA)*f+sin(hA)*lx});
 const centre=(name,r)=>{const c=vrOrRange(name);let x=0,z=0,n=0;for(let s=c.s0;s<min(c.s1,c.s0+TAU*r);s+=3){const p=point(s);x+=p.x;z+=p.z;n++;}return{x:x/n,z:z/n};};
 const pit=centre("throat",104),PIT=130,FLOOR=point(vrOrAt("throat",1)).y-13;
 const spireC=centre("spire",108);
 const noise=(x,z)=>sin(x*.013+z*.007)*.5+sin(x*.031-z*.023)*.3+sin(x*.067+z*.053)*.2;
 const nearRoad=(x,z,r)=>roadGrid(x,0,z,r,1e4,1e4);
 const lowDeck=(x,z,r)=>{
  let y=1e9;
  for(const b of [-48,-34,-20,-6,8,22,40,60,84,112]){const q=roadGrid(x,floor+b,z,r,8,8);if(q)y=min(y,q.y);}
  return y;
 };
 const channel=(x,z)=>abs(sin(x*.017+sin(z*.011)*2.1)+sin(z*.023+sin(x*.009)*1.7)*.8);
 const heightAt=(x,z,cell)=>{
  const n=noise(x,z);
  let h=GND+3+n*5+abs(noise(x*2.7,z*2.3))*4;
  if(!nearRoad(x,z,80))h+=max(0,noise(x*.55+140,z*.55))*52+(nearRoad(x,z,170)?0:10);
  if(channel(x,z)<.19&&!nearRoad(x,z,24))h=floor-1.5;
  const low1=lowDeck(x,z,cell*1.5+5);
  if(low1<h+4&&low1>floor-26)h=min(h,low1-4);
  return h;
 };

 /* ---- cinder terrain cut by lava channels, and a new lava lake ---- */
 {
  const cell=low?24:17,lx0=112,lx1=2760,f0=-1380,f1=660;
  const nx=Math.ceil((lx1-lx0)/cell),nz=Math.ceil((f1-f0)/cell),H=[];
  for(let i=0;i<=nx;i++){H[i]=[];for(let j=0;j<=nz;j++){
   const p=W(lx0+i*cell,f0+j*cell);let h=heightAt(p.x,p.z,cell);
   h=lerp(floor-3,h,vrSmoothstep(i*cell/120));H[i][j]={x:p.x,y:h,z:p.z};
  }}
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
   const a=H[i][j],b=H[i][j+1],c=H[i+1][j+1],d=H[i+1][j],cx=(a.x+c.x)/2,cz=(a.z+c.z)/2;
   if(Math.hypot(cx-pit.x,cz-pit.z)<PIT+cell*.6)continue;
   inXZ(cx,cz);
   const lo=min(a.y,b.y,c.y,d.y),hi=max(a.y,b.y,c.y,d.y);
   const mat=hi-lo>cell*.75?M.columns:hi>floor+30?M.strata:lo<floor+2&&hi>floor-1?M.flow:M.cinder;
   const s=mat===M.flow?46:24;
   quad(mat,V(a.x,a.y,a.z),V(b.x,b.y,b.z),V(c.x,c.y,c.z),V(d.x,d.y,d.z),a.x/s,a.z/s,c.x/s,c.z/s);
   if(rng()<(low?.07:.14)){
    const px=cx+(rng()-.5)*cell,pz=cz+(rng()-.5)*cell,py=(a.y+c.y)/2;
    if(!clearHit(px,py+6,pz,14,26,30)&&!nearRoad(px,pz,13)){
     const kind=rng();
     if(kind<.45)for(let k=0;k<5;k++)hex(M.columns,px+(k%3)*3.4,pz+(k>2?3:0)+(k%2),py-5,py+4+rng()*15,1.9);
     else if(kind<.75)spike(M.obsidian,px,py-2,pz,3+rng()*4,10+rng()*18,(rng()-.5)*8,(rng()-.5)*8);
     else lathe(M.strata,px,pz,[[5+rng()*5,py-2],[3+rng()*3,py+4+rng()*4],[.4,py+9+rng()*5]],7,.45,9);
    }
   }
  }
  const bed=VR_OR.bed;
  if(bed){
   const S=80,mid=W(1300,-380),p=[],uv=[];
   for(let x=mid.x-3700;x<mid.x+4100;x+=S)for(let z=mid.z-3700;z<mid.z+3700;z+=S){
    if(Math.hypot(x+S/2-pit.x,z+S/2-pit.z)<PIT+S*.45)continue;
    if(roadGrid(x+S/2,floor,z+S/2,S*.75,9,12))continue;
    for(const [px,pz] of [[x,z],[x,z+S],[x+S,z+S],[x,z],[x+S,z+S],[x+S,z]]){p.push(px,floor,pz);uv.push(px/150,pz/150);}
   }
   const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
   const lake=new T.MeshBasicMaterial({map:vrOrTex("or-lava.jpg"),color:0x9a6458});
   fx.lake=addMesh(root,g,lake);fx.lake.visible=false;fx.bed=bed;
  }
 }

 /* ---- decks: forge girders, glowing seams, forked highways ---- */
 {
  const span=(s,lane,x0,x1,mat,h0,h1,u=1)=>{
   vrOrLane=lane;const a=point(s,x0,h0),b=point(s,x1,h1),c=point(s+4,x1,h1),d=point(s+4,x0,h0);vrOrLane=null;
   quad(mat,a,b,c,d,0,s/9,u,(s+4)/9);
  };
  for(let s=A+2;s<A+E-4;s+=4){
   inS(s);
   const f=vrOrForkAt(s+2),w=roadHalfWidth(s+2);
   const lanes=f?f.lanes.map((l,i)=>[i,l.x0,l.x1]):[[null,-(w+1.4),w+1.4]];
   for(const [i,x0,x1] of lanes){
    span(s,i,x0,x0+.5,M.iron,-.08,-1.9);span(s,i,x1-.5,x1,M.iron,-1.9,-.08);
    span(s,i,x0+.5,x1-.5,M.plate,-1.9,-1.9,2);
    span(s,i,x0-.06,x0,s%16<8?M.hot:M.amber,-.25,-.45);span(s,i,x1,x1+.06,s%16<8?M.hot:M.amber,-.45,-.25);
    if(s%16<4){span(s,i,x0+.5,x1-.5,M.iron,-2.5,-2.5);}
    if(!f&&!vrZoneAt(s+2)){
     /* a crisp ember kerb carries the lap's orange edge line into the new road */
     span(s,i,-w,-w+.32,s%8<4?M.hot:M.white,.035,.035);span(s,i,w-.32,w,s%8<4?M.hot:M.white,.035,.035);
    }
    if(f){
     vrOrLane=i;const q=[point(s,x0,0),point(s,x1,0),point(s+4,x1,0),point(s+4,x0,0)];vrOrLane=null;
     quad(M.road,q[0],q[1],q[2],q[3],0,s/12,(x1-x0)/12,(s+4)/12);
     const edge=i===0?M.violet:i===1&&f.lanes.length===3?M.amber:M.hot;
     for(const x of [x0+.4,x1-.55])span(s,i,x,x+.15,edge,.03,.03);
     if(s%12<4)span(s,i,(x0+x1)/2-.08,(x0+x1)/2+.08,M.white,.028,.028);
     if(vrOrBell(s,f)>.22)for(const [x,dir] of [[x0,1],[x1,-1]]){
      span(s,i,x,x,M.masonry,0,.85);span(s,i,x,x+.28*dir,M.masonry,.85,.85);span(s,i,x+.06*dir,x+.12*dir,edge,.9,.9);
     }
    }
   }
  }
 }

 /* ---- basalt column piers under every elevated stretch ---- */
 for(let s=A+70;s<A+E-70;s+=low?40:28){
  if(vrZoneAt(s))continue;
  const f=vrOrForkAt(s),lanes=f?f.lanes.map((l,i)=>[i,(l.x0+l.x1)/2]):[[null,0]];
  for(const [i,mid] of lanes){
   vrOrLane=i;const p=point(s,mid,-2.4);vrOrLane=null;
   if(p.y<floor+7||Math.hypot(p.x-pit.x,p.z-pit.z)<PIT+6||Math.hypot(p.x-spireC.x,p.z-spireC.z)<96)continue;
   let blocked=false;
   for(let y=p.y-6;y>floor&&!blocked;y-=5)blocked=!!clearHit(p.x,y,p.z,4.5,2,6);
   if(blocked)continue;
   inS(s);
   const h=p.y-floor;
   if(h<70){for(let k=0;k<3;k++){const a=k/3*TAU+s;hex(M.columns,p.x+cos(a)*2,p.z+sin(a)*2,floor-3,p.y-1.2-k*.8,2.1-min(.8,h*.01),a);}}
   else{
    /* tall spans stand on braced red steel, like the caldera bridges */
    const a=heading(s),ax=cos(a),az=sin(a),spread=5+h*.035;
    for(const k of [-1,1])beam(M.red,V(p.x+ax*k*spread,floor-2,p.z+az*k*spread),V(p.x+ax*k*3.4,p.y-.6,p.z+az*k*3.4),1.15,6);
    for(let y=floor+26;y<p.y-31;y+=30){const u=(y-floor)/h,r=lerp(spread,3.4,u),r2=lerp(spread,3.4,min(1,u+30/h));beam(M.iron,V(p.x-ax*r,y,p.z-az*r),V(p.x+ax*r2,y+26,p.z+az*r2),.35,4);beam(M.red,V(p.x-ax*r,y,p.z-az*r),V(p.x+ax*r,y,p.z+az*r),.55,4);}
    box3(M.iron,p.x,p.y-.4,p.z,8,1.2,4,-a,5);
   }
  }
 }

 /* ---- red cable-stayed pylons over the long spans ---- */
 for(const s of [vrOrAt("shard2",.5),vrOrAt("b1",.5),vrOrAt("legD",.55),vrOrAt("crown",.12),vrOrAt("crown",.88),vrOrAt("cross0",.5),vrOrAt("cross",.62),vrOrAt("cross1",.72)]){
  if(vrZoneAt(s)||vrOrForkAt(s))continue;
  const p=point(s),a=heading(s),w=roadHalfWidth(s)+4,ax=cos(a),az=sin(a),top=p.y+54;
  if([-1,1].some(k=>{for(let y=max(floor,p.y-90);y<top;y+=7)if(clearHit(p.x+ax*w*k,y,p.z+az*w*k,2.5,3,8)&&abs(y-p.y)>12)return true;return false;}))continue;
  inS(s);
  for(const k of [-1,1]){
   const x=p.x+ax*w*k,z=p.z+az*w*k;
   beam(M.red,V(x+ax*k*3,max(floor-3,p.y-90),z+az*k*3),V(x,p.y,z),1.5,8);
   beam(M.red,V(x,p.y,z),V(x-ax*k*3.4,top,z-az*k*3.4),1.25,8);
   box3(M.hot,x-ax*k*3.4,top+1,z-az*k*3.4,1.2,1.2,1.2,-a);
   for(let i=1;i<=6;i++)for(const dir of [-1,1]){const t=s+dir*i*17;if(!vrZoneAt(t))beam(M.red,V(x-ax*k*3,top-i*3.4,z-az*k*3),point(t,k*(roadHalfWidth(t)+1.2),.2),.16,3);}
  }
  beam(M.red,V(p.x-ax*(w-2.6),top-9,p.z-az*(w-2.6)),V(p.x+ax*(w-2.6),top-9,p.z+az*(w-2.6)),.9,6);
 }

 /* ---- district gates ---- */
 const gate=(s,title,sub)=>{
  inS(s);
  const p=point(s),a=heading(s),ry=-a,w=roadHalfWidth(s)+3.4,ax=cos(a),az=sin(a);
  for(const k of [-1,1]){
   const x=p.x+ax*w*k,z=p.z+az*w*k;
   for(let j=0;j<4;j++)hex(M.columns,x+ax*k*(j%2)*2+(j>1?1.6:0),z+az*k*(j%2)*2+(j>1?1.4:0),p.y-4,p.y+15-j*2.2,1.35);
   spike(M.obsidian,x,p.y+14.6,z,1.7,6.5,-ax*k*2.4,-az*k*2.4);
   box3(M.hot,x-ax*k*1.5,p.y+6,z-az*k*1.5,.3,9,.3,ry);
  }
  box3(M.plate,p.x,p.y+12.4,p.z,w*2+1,2.2,1.6,ry,5);box3(M.hot,p.x,p.y+11.2,p.z,w*2-2,.18,1.7,ry);
  const tex=canvasTexture(1024,192,(g,cw,ch)=>{
   const gr=g.createLinearGradient(0,0,0,ch);gr.addColorStop(0,"#231318");gr.addColorStop(1,"#0b0608");g.fillStyle=gr;g.fillRect(0,0,cw,ch);
   g.strokeStyle="#ff5a1a";g.lineWidth=12;g.strokeRect(9,9,cw-18,ch-18);g.textAlign="center";g.textBaseline="middle";
   g.fillStyle="#fff2e6";g.font="italic 900 86px Arial";g.fillText(title,cw/2,76,cw-80);g.fillStyle="#ffb35e";g.font="700 40px Arial";g.fillText(sub,cw/2,148,cw-80);
  });
  const sign=addMesh(cur.group,new T.PlaneGeometry(min(22,w*1.7),4.1),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,toneMapped:false}),p.x,p.y+9,p.z);
  sign.rotation.y=ry;
 };
 gate(vrOrAt("fork",.6),"VULCAN PYRE","OBSIDIAN RIFT EXPANSION");
 gate(vrOrAt("trident",.005),"MAGMA TRIDENT","RIDGE  ·  CAUSEWAY  ·  TRENCH");
 gate(vrOrAt("throatIn",.3),"THE THROAT","NITRO LEFT = THROAT LEAP");
 gate(vrOrAt("legA0",.4),"CINDER SWITCHBACKS","STRATOVOLCANO ASCENT");
 gate(vrOrAt("crown",.008),"ASH CROWN","ASH DECK  ·  EMBER DECK");
 gate(vrOrAt("cross0",.25),"PYROCLAST DESCENT","DIVE HOME");

 /* ---- OBSIDIAN SHARDS: knife blades lining the zig-zags ---- */
 {
  const r=vrOrRange("shard1","blade4");
  for(let s=r.s0;s<r.s1;s+=low?15:9){
   const side=rng()<.5?-1:1,p=point(s,side*(roadHalfWidth(s)+7+rng()*24));
   if(clearHit(p.x,p.y+6,p.z,8,30,30))continue;
   inS(s);
   const h=p.y-floor+4+rng()*20;
   spike(M.obsidian,p.x,floor-3,p.z,3+rng()*4,h,side*cos(heading(s))*rng()*9,side*sin(heading(s))*rng()*9);
   if(rng()<.3)spike(M.obsidian,p.x+4,floor-3,p.z+3,2+rng()*2,h*.6,3,-2);
  }
 }

 /* ---- MAGMA TRIDENT: lava curtain flanks and foundry arches ---- */
 {
  const r=vrOrRange("trident");
  for(let s=r.s0+60;s<r.s1-40;s+=104){
   const p=point(s),a=heading(s),ax=cos(a),az=sin(a),w=31;
   inS(s);
   for(const k of [-1,1]){const x=p.x+ax*w*k,z=p.z+az*w*k;for(let j=0;j<5;j++)hex(M.columns,x+ax*k*(j%3)*3,z+az*k*(j%3)*3+(j>2?3:0),floor-3,p.y+30-j*3,2.4);box3(M.hot,x-ax*k*2.6,p.y+14,z-az*k*2.6,.4,22,.4,-a);}
   const pts=[];for(let i=0;i<=16;i++){const u=PI*i/16;pts.push(V(p.x-ax*cos(u)*w,p.y+27+sin(u)*10,p.z-az*cos(u)*w));}
   for(let i=0;i<16;i++){beam(M.iron,pts[i],pts[i+1],1.1,6);if(i%4===2)box3(M.amber,pts[i].x,pts[i].y-1.4,pts[i].z,1,.6,1,-a);}
  }
  for(let i=0;i<7;i++){
   const s=lerp(r.s0,r.s1,(i+.4)/7),side=i%2?1:-1,p=point(s,side*(58+rng()*50));
   if(clearHit(p.x,p.y,p.z,26,60,80))continue;
   inS(s);
   const h=36+rng()*48;
   box3(M.forge,p.x,floor+h/2,p.z,18,h,18,-heading(s),24);box3(M.iron,p.x,floor+h+1,p.z,21,2,21,-heading(s),6);
   box3(M.forge,p.x,floor+h+12,p.z,10,20,10,-heading(s),18);spike(M.obsidian,p.x,floor+h+22,p.z,5,18);box3(M.hot,p.x,floor+h+2.4,p.z,21.4,.6,21.4,-heading(s));
  }
 }

 /* ---- THE THROAT: an open volcanic vent ---- */
 {
  cur=chunkAt("pit",V(pit.x,0,pit.z));cur.reach=220;
  const skip=(x,y,z)=>!!roadGrid(x,y,z,9,13,16);
  const prof=[];for(let y=FLOOR;y<GND+8;y+=11)prof.push([PIT+3+sin(y*.14)*3,y]);prof.push([PIT+2,GND+8]);
  lathe(M.columns,pit.x,pit.z,prof,low?64:104,.025,34,skip);
  lathe(M.strata,pit.x,pit.z,[[PIT+1,GND+8],[PIT+12,GND+12],[PIT+30,floor-2]],72,.07,18,skip);
  const pool=addMesh(cur.group,new T.CircleGeometry(PIT+8,64),M.lava,pit.x,FLOOR+2,pit.z);pool.rotation.x=-PI/2;
  for(let i=0;i<11;i++){
   const a=i/11*TAU+.2,r=PIT-2.5,x=pit.x+cos(a)*r,z=pit.z+sin(a)*r,h=GND+6-FLOOR;
   if(roadGrid(x,(GND+FLOOR)/2,z,7,h/2+4,h/2+4))continue;
   const m=addMesh(cur.group,new T.PlaneGeometry(9+rng()*12,h),M.fall,x,FLOOR+h/2,z);m.rotation.y=-a-PI/2;
  }
  /* central magma chimney rising out of the pool */
  lathe(M.flow,pit.x,pit.z,[[34,FLOOR],[20,FLOOR+14],[13,FLOOR+34],[9,FLOOR+48],[12,FLOOR+52]],24,.16,30);
  const cap=addMesh(cur.group,new T.CircleGeometry(11,24),M.hot,pit.x,FLOOR+51,pit.z);cap.rotation.x=-PI/2;
  const shaft=addMesh(cur.group,new T.CylinderGeometry(30,9,120,24,1,true),M.glow,pit.x,FLOOR+110,pit.z);shaft.renderOrder=3;
  for(let i=0;i<40;i++){
   const a=i/40*TAU+rng()*.1,x=pit.x+cos(a)*(PIT+9),z=pit.z+sin(a)*(PIT+9);
   if(clearHit(x,GND+12,z,7,20,24))continue;
   hex(M.columns,x,z,GND,GND+13+rng()*17,3.4,a);
   if(i%5===0)box3(M.hot,x-cos(a)*3.6,GND+14,z-sin(a)*3.6,1,5,1,-a);
  }
 }

 /* ---- EARTH CORE: geode cathedral and the Vulcan foundry ---- */
 {
  const outsidePit=(x,z)=>Math.hypot(x-pit.x,z-pit.z)>PIT+1;
  const deep=s=>{const p=point(s);return outsidePit(p.x,p.z)&&p.y<floor-11;};
  const from=vrOrRange("throat").s1-60,to=vrOrRange("chimney").s1;
  const span=[];for(let s=from;s<to;s+=4)if(deep(s))span.push(s);
  fx.cave=span.length?{s0:span[0]-8,s1:span[span.length-1]+8}:null;
  const foundry=vrOrRange("foundry"),geode=vrOrRange("geode","vault4");
  const ring=[[-1,-.22],[-1.06,.2],[-.9,.62],[-.52,.9],[0,1],[.52,.9],[.9,.62],[1.06,.2],[1,-.22]];
  const size=s=>{
   const k=vrSmoothstep(clamp(min(s-foundry.s0+40,foundry.s1-s+40)/50,0,1)),g=vrSmoothstep(clamp(min(s-geode.s0,geode.s1-s)/90,0,1));
   return[lerp(17+g*9,27,k),lerp(15+g*8,21,k)];
  };
  const rp=(s,i)=>{const [w,h]=size(s),j=1+.13*sin(s*.31+i*2.3)+.08*sin(s*.83+i*5.1),[x,y]=ring[i];return point(s,x*w*(x?j:1),y>0?y*h*j:y*h);};
  let n=0;
  for(const s of span){
   inS(s);
   const forgey=s>foundry.s0-40&&s<foundry.s1+40,mat=forgey?M.columns:s<geode.s1?M.geode:M.obsidian;
   for(let i=0;i<ring.length-1;i++)quad(mat,rp(s,i),rp(s,i+1),rp(s+4,i+1),rp(s+4,i),i*.7,s/20,(i+1)*.7,(s+4)/20);
   const [w,h]=size(s+2);
   /* molten channels run beside the road */
   quad(M.lava,point(s,-w,-3),point(s,w,-3),point(s+4,w,-3),point(s+4,-w,-3),0,s/36,1.4,(s+4)/36);
   for(const k of [-1,1])if(n%3===0)quad(M.hot,point(s,k*w*.99,1.6),point(s+7,k*w*.99,1.6),point(s+7,k*w*.98,2),point(s,k*w*.98,2),0,0,1,1);
   if(forgey){
    if(n%7===3){
     const a=heading(s),ry=-a,q=point(s),ax=cos(a),az=sin(a);
     for(const k of [-1,1]){const x=q.x+ax*(w-2.5)*k,z=q.z+az*(w-2.5)*k;box3(M.forge,x,q.y+h*.36,z,4,h*.72,4,ry,14);box3(M.plate,x,q.y+h*.74,z,5,1.4,5,ry,4);
      const piston=addMesh(cur.group,new T.CylinderGeometry(1.2,1.2,8,10),M.iron,x-ax*k*2.8,q.y+6,z-az*k*2.8);fx.pistons.push({m:piston,y:q.y+6,ph:n+k});}
     box3(M.iron,q.x,q.y+h*.82,q.z,w*2-6,1.6,2,ry,5);box3(M.amber,q.x,q.y+h*.82-1,q.z,w*1.4,.3,.4,ry);
    }
    if(n%16===8){const k=n%32<16?1:-1,m=addMesh(cur.group,new T.PlaneGeometry(6,h),M.fall,0,0,0);m.position.copy(point(s,k*(w-3),h*.42));m.rotation.y=-heading(s)+PI/2;}
   }else if(s<geode.s1){
    if(n%5===0)for(let k=0;k<2;k++){
     /* clusters: one master crystal with shards splaying from its root */
     const side=k?1:-1,base=point(s+rng()*8,side*(w-1.4-rng()*2),-2.6),m=rng()<.8?M.crystal:M.amberCrystal;
     const h=3+rng()*(s>geode.s0+60?6:3);
     spike(m,base.x,base.y,base.z,.7+rng()*.8,h,(rng()-.5)*3,(rng()-.5)*3);
     for(let j=0;j<4;j++)spike(m,base.x+(rng()-.5)*2,base.y,base.z+(rng()-.5)*2,.3+rng()*.4,h*(.25+rng()*.4),(rng()-.5)*4,(rng()-.5)*4);
    }
    if(n%3===1){const x=(rng()-.5)*w,p=point(s,x,h*.93),m=rng()<.6?M.crystal:M.amberCrystal;spike(m,p.x,p.y,p.z,.8+rng(),-(3+rng()*6),(rng()-.5)*3,(rng()-.5)*3);}
    if(n%24===12){const q=point(s),a=heading(s);for(const k of [-1,1])box3(M.hot,q.x+cos(a)*(w-1.2)*k,q.y+h*.35,q.z+sin(a)*(w-1.2)*k,.35,h*.7,.35,-a);}
   }else if(n%9===4){
    const p=point(s,(rng()-.5)*16,h*.94);spike(M.obsidian,p.x,p.y,p.z,1.6,-(4+rng()*5),0,0);
   }
   n++;
  }
  /* rock collars hide the portal mouths */
  if(fx.cave)for(const s of [fx.cave.s0+8,fx.cave.s1-8]){
   inS(s);
   const g=i=>{const [w,h]=size(s),[x,y]=ring[i];return point(s,x*w*1.9,y>0?y*h*1.9:y*h-5);};
   for(let i=0;i<ring.length-1;i++)quad(M.columns,rp(s,i),rp(s,i+1),g(i+1),g(i),i*.8,0,(i+1)*.8,1.6);
  }
 }

 /* ---- BASALT CHIMNEY: column walls on the climb out ---- */
 {
  const r=vrOrRange("coreTurn","cinderTurn");
  for(let s=r.s0;s<r.s1;s+=3.6){
   const p=point(s);if(p.y<floor-11||p.y>floor+66)continue;
   inS(s);
   for(const k of [-1,1]){
    const q=point(s,k*(roadHalfWidth(s)+5+rng()*2.5));
    if(!roadGrid(q.x,q.y+4,q.z,2,10,8)&&(p.y<floor+34||Math.floor(s/60)%2===0))hex(M.columns,q.x,q.z,q.y-6,max(floor+8,q.y+9)+rng()*11,2.2,rng());
    if(rng()<.4){const o=point(s,k*(roadHalfWidth(s)+10));if(!clearHit(o.x,o.y+10,o.z,3,16,20))hex(M.columns,o.x,o.z,o.y-6,o.y+14+rng()*15,2.8,rng());}
   }
  }
 }

 /* ---- stratovolcanoes standing behind the switchbacks ---- */
 {
  let made=0;const placed=[];
  for(const [lx,f,R,H] of [[1760,520,330,330],[2060,-200,240,240],[900,-860,300,300],[2750,-420,340,360],[420,760,260,230],[1500,-1500,420,420],[2900,420,380,380],[1240,-420,210,190],[1700,-620,180,170]]){
   const p=W(lx,f);
   if(nearRoad(p.x,p.z,R*.86+14)||placed.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<(R+q.R)*.6))continue;
   placed.push({...p,R});made++;
   cur=chunkAt("v"+made,V(p.x,0,p.z));cur.reach=900;
   const b=floor-4;
   lathe(M.strata,p.x,p.z,[[R,b],[R*.62,b+H*.3],[R*.38,b+H*.58],[R*.22,b+H*.82],[R*.16,b+H]],low?30:52,.13,90);
   const pool=addMesh(cur.group,new T.CircleGeometry(R*.15,30),M.lava,p.x,b+H-3,p.z);pool.rotation.x=-PI/2;
   for(let k=0;k<5;k++){
    let a=rng()*TAU,prev=null;
    const prof=[[.17,1],[.23,.82],[.4,.58],[.65,.3],[1.01,0]];
    for(let i=0;i<prof.length;i++){
     a+=(rng()-.5)*.24;
     const rr=R*prof[i][0]*1.06,wid=2+i*2.4;
     const c={x:p.x+cos(a)*rr,y:b+H*prof[i][1],z:p.z+sin(a)*rr};
     const l=V(c.x-sin(a)*wid,c.y,c.z+cos(a)*wid),rt=V(c.x+sin(a)*wid,c.y,c.z-cos(a)*wid);
     if(prev)quad(M.flow,prev[0],prev[1],rt,l,0,i*.9,.7,i*.9+1.6);
     prev=[l,rt];
    }
   }
   if(made<=4)fx.falls.push({x:p.x,y:b+H,z:p.z,R:R*.16});
  }
 }

 /* ---- THE PYRE SPIRE ---- */
 {
  cur=chunkAt("spire",V(spireC.x,0,spireC.z));cur.reach=900;
  const base=floor-4,top=point(vrOrRange("spire").s1).y+92;
  lathe(M.columns,spireC.x,spireC.z,[[91,base],[83,base+70],[78,floor+180],[76,floor+270],[64,top-36]],low?40:72,.085,34);
  lathe(M.obsidian,spireC.x,spireC.z,[[64,top-36],[46,top-6],[28,top+24],[36,top+30]],40,.18,26);
  const pool=addMesh(cur.group,new T.CircleGeometry(30,30),M.hot,spireC.x,top+27,spireC.z);pool.rotation.x=-PI/2;
  for(let i=0;i<13;i++){
   const a=i/13*TAU+rng()*.3,rad=84+rng()*8;
   spike(M.obsidian,spireC.x+cos(a)*rad,base,spireC.z+sin(a)*rad,8+rng()*6,50+rng()*90,-cos(a)*14,-sin(a)*14);
  }
  /* lava veins pouring down the shaft */
  for(let v=0;v<9;v++){
   let prev=null;
   for(let i=0;i<=34;i++){
    const u=i/34,y=lerp(top-36,base,u),r=(u<.2?lerp(64,76,u/.2):u<.75?lerp(76,81,(u-.2)/.55):lerp(81,91,(u-.75)/.25))*1.075+1,a=v/9*TAU+u*1.4+sin(u*17+v)*.07;
    const w=.7+u*2.4,c=V(spireC.x+cos(a)*r,y,spireC.z+sin(a)*r),l=V(c.x-sin(a)*w,y,c.z+cos(a)*w),rt=V(c.x+sin(a)*w,y,c.z-cos(a)*w);
    if(prev)quad(M.lava,prev[0],prev[1],rt,l,0,i*.25,.3,(i+1)*.25);
    prev=[l,rt];
   }
  }
  /* the ledge road: steel brackets into the spire, obsidian fins outside */
  const sr=vrOrRange("spire");
  for(let s=sr.s0+30,n=0;s<sr.s1-30;s+=13,n++){
   inS(s);
   const w=roadHalfWidth(s),p=point(s),dx=spireC.x-p.x,dz=spireC.z-p.z,d=Math.hypot(dx,dz);
   if(n%2===0&&d<125){const root2=V(spireC.x-dx/d*76,p.y-17,spireC.z-dz/d*76);beam(M.red,point(s,-w-.6,-2),root2,.8,6);beam(M.iron,point(s,w*.4,-2.2),root2,.45,4);}
   const o=point(s,w+6+rng()*7);
   if(!clearHit(o.x,o.y+4,o.z,3,18,14))spike(M.obsidian,o.x,o.y-16,o.z,2+rng()*2.6,22+rng()*14,(rng()-.5)*5,(rng()-.5)*5);
   /* claws of obsidian reaching out of the spire over the road */
   if(n%5===2&&d<125&&!vrZoneAt(s)){
    const rootP=V(spireC.x-dx/d*74,p.y+5,spireC.z-dz/d*74),knee=point(s,-w-2,21),crest=point(s,w*.35,16.5),tip=point(s,w+4,9.5);
    beam(M.obsidian,rootP,knee,3.4,6);beam(M.obsidian,knee,crest,2.1,6);beam(M.obsidian,crest,tip,1.1,5);
    spike(M.obsidian,knee.x,knee.y,knee.z,2.4,13,-dx/d*5,-dz/d*5);
    beam(M.lava,point(s,-w-1.9,18.6),point(s,w*.35,15.1),.35,4);
    box3(M.hot,tip.x,tip.y-.8,tip.z,.8,1.4,.8);
   }
   if(n%7===3){const g=point(s,w+3.2);box3(M.red,g.x,g.y+5,g.z,.7,11,.7);box3(M.hot,g.x,g.y+10.8,g.z,1,1,1);}
  }
  fx.falls.unshift({x:spireC.x,y:top+30,z:spireC.z,R:24});
 }

 /* ---- eruption columns, glow and lightning ---- */
 {
  const puff=vrOrPuffTex();
  const smoke=[0x2b1d22,0x3d2a2e,0x54393a].map(c=>new T.SpriteMaterial({map:puff,color:c,transparent:true,depthWrite:false,opacity:.88}));
  const fire=new T.SpriteMaterial({map:puff,color:0xff6a20,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.85});
  fx.plumes=[];
  for(const v of fx.falls){
   for(let i=0;i<(low?7:13);i++){const sp=new T.Sprite(smoke[i%3]);root.add(sp);fx.plumes.push({sp,v,u:i/(low?7:13),k:1});}
   for(let i=0;i<3;i++){const sp=new T.Sprite(fire);root.add(sp);fx.plumes.push({sp,v,u:i/3,k:0});}
  }
  /* ash cloud sea drifting under the crown */
  const sea=[0x9a6a62,0x6e4a52,0xc08468].map(c=>new T.SpriteMaterial({map:puff,color:c,transparent:true,depthWrite:false,opacity:.62}));
  fx.cloudMats=sea;
  const r=vrOrRange("spire","cross0");
  for(let i=0;i<(low?60:130);i++){
   const s=lerp(r.s0,r.s1,rng()),p=point(s),x=p.x+(rng()-.5)*620,z=p.z+(rng()-.5)*620,y=p.y-55-rng()*70;
   const size=70+rng()*130;
   if(y<floor+70||clearHit(x,y,z,size*.42,size*.22,size*.22))continue;
   const sp=new T.Sprite(sea[i%3]);sp.position.set(x,y,z);sp.scale.set(size,size*.5,1);root.add(sp);fx.clouds.push({sp,x,ph:rng()*9});
  }
  /* photographed eruptions on the horizon of the high road */
  const pano=new T.MeshBasicMaterial({map:vrOrEruptionTex(),color:0xd9a18c,transparent:true,depthWrite:false,fog:false,side:T.DoubleSide});
  fx.pano=pano;
  for(const [lx,f,size] of [[3500,-200,900],[1900,1500,760],[1300,-2300,980]]){
   const p=W(lx,f),m=addMesh(root,new T.PlaneGeometry(size,size*.88),pano,p.x,floor+size*.36,p.z);
   const c=W(1500,-400);m.rotation.y=Math.atan2(c.x-p.x,c.z-p.z);m.renderOrder=-1;
  }
  const bolts=[];
  for(let b=0;b<3;b++){
   const pts=[];let x=0,z=0;
   for(let y=0;y>-150;y-=9){const nx=x+(rng()-.5)*16,nz=z+(rng()-.5)*16;pts.push(V(x,y,z),V(nx,y-9,nz));if(rng()<.18)pts.push(V(nx,y-9,nz),V(nx+(rng()-.5)*38,y-28,nz+(rng()-.5)*38));x=nx;z=nz;}
   const line=new T.LineSegments(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0xffd8ff,transparent:true,blending:T.AdditiveBlending,fog:false}));
   line.visible=false;root.add(line);bolts.push(line);
  }
  fx.bolts=bolts;
 }

 /* ---- the highway network: other roads seen from the racer's seat ---- */
 {
  const ys=p0.y;
  const local=list=>list.map(([lx,f,y])=>{const p=W(lx,f);return new T.Vector3(p.x,ys+y,p.z);});
  const worldPts=list=>list.map(([x,z,y])=>new T.Vector3(x,y,z));
  const roads=[
   /* over and around the original caldera lap */
   worldPts([[-900,-1500,52],[-300,-1290,60],[300,-1330,78],[900,-1420,66],[1600,-1150,54],[1900,-500,62]]),
   worldPts([[-760,700,34],[-200,640,46],[500,420,58],[1100,300,72],[1600,80,64],[2000,300,50]]),
   worldPts([[-820,-1200,88],[-560,-620,94],[-640,0,82],[-610,560,64],[-340,900,48]]),
   worldPts([[300,-560,92],[700,-520,96],[960,-700,104],[760,-1250,90],[200,-1380,76]]),
   /* through the expansion */
   local([[90,-520,40],[330,-240,62],[600,-340,48],[860,-150,70],[1100,-380,54],[1450,-200,74]]),
   local([[140,640,26],[420,380,44],[760,520,28],[1040,330,48],[1400,480,30],[1800,300,52]]),
   local([[240,-1240,118],[640,-940,140],[1050,-1150,126],[1460,-860,152],[1850,-1180,140],[2300,-760,164]]),
   local([[520,690,150],[900,180,168],[1180,-260,148],[1600,-340,176],[2050,-20,160],[2560,-180,190]]),
   local([[100,-900,190],[500,-560,214],[900,-700,196],[1300,-980,228],[1780,-1420,206]]),
   local([[700,-1500,66],[1200,-1260,90],[1700,-1330,72],[2200,-1200,104],[2750,-760,84]]),
   local([[2620,620,96],[2300,260,128],[2120,-330,108],[2500,-700,150],[2820,-1150,130]])
  ];
  /* companion highways: shadow the racing line, and weave zig-zags over it,
     so there is always another road in the driver's windscreen */
  const beside=(s0,s1,lat,rise,swing=0,wave=520)=>{
   const pts=[];
   for(let s=s0;s<=s1;s+=65){
    const p=point(s),a=heading(s),o=lat+swing*sin((s-s0)/wave*TAU),end=1-vrSmoothstep(clamp(min(s-s0,s1-s)/220,0,1));
    pts.push(new T.Vector3(p.x+cos(a)*o,p.y+rise+end*22+sin((s-s0)*.006)*4,p.z+sin(a)*o));
   }
   if(pts.length>3)roads.push(pts);
  };
  const span2=(a,b)=>[vrOrRange(a).s0,vrOrRange(b||a).s1];
  beside(...span2("fork","blade4"),-46,16);
  beside(...span2("shard1","blade4"),0,27,52,430);
  beside(...span2("trident"),-58,26);
  beside(...span2("trident"),56,-2);
  beside(...span2("legA0","legD"),54,24);
  beside(...span2("legB1","legD"),0,29,58,480);
  beside(...span2("crown"),52,28);
  beside(...span2("crown"),-60,-22);
  beside(...span2("cross0","cross1"),-46,18);
  beside(...span2("xa1","xb4"),0,28,56,540);
  beside(260,1450,58,24);
  beside(1900,3400,-56,21);
  beside(3700,4800,0,30,50,560);
  const strip3=(a,b,n,na,nb,x0,x1,y0,y1,mat,v0,v1)=>quad(mat,
   V(a.x+na.x*x0,a.y+y0,a.z+na.z*x0),V(a.x+na.x*x1,a.y+y1,a.z+na.z*x1),V(b.x+nb.x*x1,b.y+y1,b.z+nb.z*x1),V(b.x+nb.x*x0,b.y+y0,b.z+nb.z*x0),0,v0,1,v1);
  const side=d=>{const l=Math.hypot(d.x,d.z)||1;return{x:-d.z/l,z:d.x/l};};
  let ri=0;
  for(const ctrl of roads){
   const curve=new T.CatmullRomCurve3(ctrl,false,"centripetal"),len=curve.getLength(),n=Math.ceil(len/14),ok=[],pts=[],nrm=[];
   for(let i=0;i<=n;i++){pts.push(curve.getPointAt(i/n));nrm.push(side(curve.getTangentAt(i/n)));}
   for(let i=0;i<n;i++){
    const a=pts[i],b=pts[i+1],m=a.clone().lerp(b,.5);
    ok.push(!clearHit(m.x,m.y,m.z,12,21,23)&&Math.hypot(m.x-spireC.x,m.z-spireC.z)>96&&Math.hypot(m.x-pit.x,m.z-pit.z)>(m.y<GND+20?PIT+12:0));
    if(!ok[i])continue;
    inXZ(m.x,m.z);
    const v0=i*1.2,v1=v0+1.2,s=(x0,x1,y0,y1,mat)=>strip3(a,b,n,nrm[i],nrm[i+1],x0,x1,y0,y1,mat,v0,v1);
    s(-7,7,0,0,M.road);s(-7,-7,0,1,M.masonry);s(7,7,1,0,M.masonry);s(-7,7,-1.6,-1.6,M.iron);s(-7,-7,-1.6,0,M.iron);s(7,7,0,-1.6,M.iron);
    const glow=ri%3===0?M.violet:ri%3===1?M.hot:M.amber;
    s(-7.05,-7.05,1,1.28,glow);s(7.05,7.05,1.28,1,glow);
    /* underside lamps so overhead spans read against the dusk sky */
    s(-5.2,-4.95,-1.63,-1.63,glow);s(4.95,5.2,-1.63,-1.63,glow);if(i%3===0)s(-4.9,4.9,-1.62,-1.62,M.masonry);
    if(i%2===0){s(-.16,.16,.04,.04,M.white);}
    if(i%5===2){
     let blocked=false;for(let y=a.y-4;y>floor&&!blocked;y-=8)blocked=!!clearHit(a.x,y,a.z,6,5,8);
     if(!blocked&&Math.hypot(a.x-pit.x,a.z-pit.z)>PIT+8){hex(M.columns,a.x,a.z,floor-3,a.y-1.5,3.1);box3(M.iron,a.x,a.y-2.2,a.z,14,1.2,3,Math.atan2(-nrm[i].z,nrm[i].x),5);}
    }
    if(i%9===4){box3(M.red,a.x+nrm[i].x*8,a.y+5,a.z+nrm[i].z*8,.5,10,.5);box3(M.red,a.x-nrm[i].x*8,a.y+5,a.z-nrm[i].z*8,.5,10,.5);box3(M.red,a.x,a.y+10,a.z,16.5,.5,.5,Math.atan2(-nrm[i].z,nrm[i].x));box3(M.white,a.x,a.y+9.4,a.z,3,.4,.6,Math.atan2(-nrm[i].z,nrm[i].x));}
   }
   for(let i=0;i<(low?5:9);i++)fx.movers.push({curve,len,ok,u:rng(),v:(i%2?1:-1)*(28+rng()*26),lane:(i%2?1:-1)*(2.4+(i%4>1?2.4:0))});
   ri++;
  }
  const count=fx.movers.length;
  const body=new T.InstancedMesh(new T.BoxGeometry(2.4,1.5,6),std({color:0x3a2a30,metalness:.6,roughness:.4}),count);
  const tail=new T.InstancedMesh(new T.BoxGeometry(2.2,.4,.3),lit(0xff2a1a),count);
  const head=new T.InstancedMesh(new T.BoxGeometry(2,.4,.3),lit(0xfff0c8),count);
  for(const m of [body,tail,head]){m.frustumCulled=false;root.add(m);}
  fx.traffic={body,tail,head};
 }

 /* flush the batches */
 for(const c of fx.chunks){
  for(const [mat,d] of c.batches){
   const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(d.p,3));g.setAttribute("uv",new T.Float32BufferAttribute(d.uv,2));g.computeVertexNormals();g.computeBoundingSphere();
   const o=addMesh(c.group,g,mat);
   if(mat===M.road)o.receiveShadow=true;
  }
  c.batches=null;
 }
 /* embers that drift around the camera for the whole expansion */
 {
  const n=low?260:700,pos=new Float32Array(n*3);
  for(let i=0;i<n*3;i++)pos[i]=(rng()-.5)*(i%3===1?46:130);
  const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(pos,3));
  const dot=canvasTexture(32,32,g2=>{const r=g2.createRadialGradient(16,16,0,16,16,15);r.addColorStop(0,"#fff");r.addColorStop(.4,"#ffb060");r.addColorStop(1,"rgba(255,80,0,0)");g2.fillStyle=r;g2.fillRect(0,0,32,32);});
  fx.embers=new T.Points(g,new T.PointsMaterial({map:dot,color:0xff9a4a,size:.42,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  fx.embers.frustumCulled=false;root.add(fx.embers);
 }
}

/* ------------------------- TRACKSIDE OBJECTS ---------------------------- */
function vrOrBuildItems(){
 const root=new T.Group();root.name="pyre-items";world.add(root);
 const items={root,bottles:[],drums:[],columns:[],geysers:[],bombs:[],haulers:[],clock:0,fx:vrOr};vrOrState.items=items;
 const mat=(c,e,o={})=>new T.MeshStandardMaterial({color:c,emissive:e,roughness:.25,metalness:.55,...o});
 const blue=mat(0x2fc9ff,0x0a6fa8),gold=mat(0xffc933,0xa86a00),cap=mat(0xd9e2ea,0x222222,{metalness:.9});
 const aura=c=>new T.SpriteMaterial({map:vrOrPuffTex(),color:c,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 const goldGlow=aura(0xffc940),blueGlow=aura(0x40d8ff);
 const body=new T.CylinderGeometry(.34,.34,1.05,14),neck=new T.CylinderGeometry(.14,.3,.3,12),top=new T.CylinderGeometry(.16,.16,.16,10);
 const L=track.length,rng=seeded(6113);
 const free=s=>!vrZoneAt(s)&&!vrTunnelAt(s);
 let i=0;
 for(let s=170;s<L-90;s+=200+rng()*90,i++){
  if(!free(s))continue;
  const isGold=i%5===4,f=vrOrForkAt(s),w=roadHalfWidth(s);
  let x=(rng()-.5)*(w*1.4);
  if(f){const ln=f.lanes[i%f.lanes.length];x=(ln.x0+ln.x1)/2;}
  const g=new T.Group(),m=isGold?gold:blue;
  addMesh(g,body,m,0,0,0);addMesh(g,neck,m,0,.66,0);addMesh(g,top,cap,0,.9,0);
  const glow=new T.Sprite(isGold?goldGlow:blueGlow);glow.scale.set(3.2,3.2,1);g.add(glow);
  vrOrOnLane(s,x,()=>g.position.copy(point(s,x,1.05)));
  g.rotation.z=.22;g.visible=false;root.add(g);
  items.bottles.push({s,x,g,gold:isGold,y:g.position.y,wait:0});
 }
 /* twisted barrel-roll wedges over one half of the deck */
 const wedge=new T.MeshStandardMaterial({map:vrOrTex("or-masonry.jpg"),color:0xa8909a,emissive:0x140806,roughness:.6,metalness:.25,side:T.DoubleSide});
 const stripe=basic(0xff5a16),warn=basic(0xffd45e);
 for(const b of VR_OR.barrels){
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
 /* destructible fuel drums on the shoulders */
 const drum=mat(0xb8401c,0x1a0600,{map:vrOrTex("or-plate.jpg"),metalness:.5,roughness:.45}),band=mat(0xffc23d,0x402800);
 const can=new T.CylinderGeometry(.46,.46,1.15,14),hoop=new T.CylinderGeometry(.49,.49,.1,14);
 i=0;
 for(let s=110;s<L-70;s+=150+rng()*130,i++){
  if(!free(s)||vrOrForkAt(s)||vrBridgeAt(s))continue;
  const x=(i%2?1:-1)*(roadHalfWidth(s)-1.15),g=new T.Group();
  for(const [dx,dy,dz] of [[0,.58,0],[.1,.58,1.1],[.05,1.74,.5]]){addMesh(g,can,drum,dx,dy,dz);addMesh(g,hoop,band,dx,dy+.22,dz);addMesh(g,hoop,band,dx,dy-.22,dz);}
  vrOrient(g,s,0,x);g.visible=false;root.add(g);
  items.drums.push({s,x,g,wait:0});
 }
 /* basalt columns that topple across half the road */
 const rock=new T.MeshStandardMaterial({map:vrOrTex("or-columns.jpg",false,1,3),normalMap:vrOrTex("or-columns-n.jpg",true,1,3),color:0xd0bcc0,roughness:.9,emissive:0x120807});
 const ember=basic(0xff5a16);
 for(const [s,side] of [[2300,1],[3700,-1],[vrOrAt("shard3",.5),1],[vrOrAt("chimney",.82),-1],[vrOrAt("cross1",.9),1]]){
  if(!free(s))continue;
  const w=roadHalfWidth(s),len=w*1.18,piv=new T.Group(),holder=new T.Group();
  vrOrient(holder,s,0,side*(w+1.5));root.add(holder);holder.add(piv);
  addMesh(piv,new T.CylinderGeometry(.8,.95,len,6),rock,0,len/2,0).castShadow=true;
  addMesh(piv,new T.CylinderGeometry(.86,.86,.25,6),ember,0,len*.22,0);addMesh(piv,new T.CylinderGeometry(1,1,1,6),rock,0,.4,0);
  items.columns.push({s,side,piv,len,w,fall:0,armed:false,hit:-1});
 }
 /* lava geysers venting through cracks in one half of the road */
 const jet=new T.MeshBasicMaterial({map:vrOrTex("or-molten.jpg"),alphaMap:vrOrFadeTex(),color:0xffd0a0,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
 const crack=new T.MeshBasicMaterial({map:vrOrTex("or-lava.jpg"),toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2});
 items.jet=jet;
 [[1120,-1],[2900,1],[4520,-1],[vrOrAt("shard1",.8),1],[vrOrAt("foundry",.8),-1],[vrOrAt("crown",.92),1],[vrOrAt("cross",.78),-1]].forEach(([s,side],k)=>{
  if(!free(s)||vrOrForkAt(s))return;
  const x=side*roadHalfWidth(s)*.45,holder=new T.Group();vrOrient(holder,s,.05,x);root.add(holder);
  const pool=addMesh(holder,new T.CircleGeometry(2.1,20),crack,0,.02,0);pool.rotation.x=-PI/2;
  const plume=new T.Group();holder.add(plume);
  for(let j=0;j<3;j++){const m=addMesh(plume,new T.PlaneGeometry(3.4,9),jet,0,4.5,0);m.rotation.y=j*PI/3;}
  items.geysers.push({s,x,holder,plume,phase:k*1.37,cool:0});
 });
 /* volcanic bombs: warning ring plus falling rock */
 const ringMat=new T.MeshBasicMaterial({color:0xff4a14,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false});
 const bombMat=new T.MeshStandardMaterial({map:vrOrTex("or-flow.jpg"),emissiveMap:vrOrTex("or-flow-e.jpg"),emissive:0xffffff,emissiveIntensity:3,flatShading:true});
 for(let k=0;k<3;k++){
  const g=new T.Group(),mark=new T.Group();root.add(g);g.add(mark);
  for(const [a,b] of [[2.2,2.55],[1.1,1.3]]){const r=addMesh(mark,new T.RingGeometry(a,b,32),ringMat,0,.08,0);r.rotation.x=-PI/2;}
  const ball=addMesh(g,new T.DodecahedronGeometry(1.25,0),bombMat,0,40,0);
  const tail=new T.Sprite(aura(0xff6a1a));tail.scale.set(6,6,1);ball.add(tail);
  g.visible=false;items.bombs.push({g,mark,ball,s:0,x:0,t:-1,placed:-1});
 }
 /* ore haulers: slow civilian traffic */
 const hull=mat(0x8a3f24,0x120400,{map:vrOrTex("or-plate.jpg"),roughness:.55}),dark=mat(0x1c1620,0x000000),lamp=basic(0xffd9a0),red=basic(0xff2a1a);
 const wheel=new T.CylinderGeometry(.5,.5,.4,12),unit=new T.BoxGeometry(1,1,1);
 const part=(g,m,x,y,z,w,h,d)=>{const o=addMesh(g,unit,m,x,y,z);o.scale.set(w,h,d);return o;};
 for(let k=0,s=620;s<L-200&&k<20;s+=760+rng()*160,k++){
  const g=new T.Group();
  part(g,hull,0,1.25,.7,2.1,1.3,3.4);part(g,hull,0,1.55,-1.8,2.1,1.7,1.4);part(g,dark,0,1.9,-2.52,1.8,.6,.08);part(g,dark,0,.75,0,1.9,.4,5);
  for(const x of [-1.05,1.05]){for(const z of [-1.7,.6,1.9])addMesh(g,wheel,dark,x,.5,z).rotation.z=PI/2;part(g,lamp,x*.65,1.1,-2.55,.4,.22,.08);part(g,red,x*.75,1.1,2.45,.35,.2,.08);}
  for(let j=0;j<5;j++)addMesh(g,new T.DodecahedronGeometry(.6,0),bombMat,(j%2?.4:-.4),2,-.4+j*.55);
  g.visible=false;root.add(g);
  const x=(k%2?1:-1)*3.6;
  items.haulers.push({g,s,home:s,x,v:15+rng()*7,near:0,wreck:0});
 }
}

/* ------------------------------ LIVE WORLD ------------------------------ */
function vrOrLighting(dt){
 if(!vrOrOn()||!vrOr||!vrOr.root.parent)return;
 const fx=vrOr,s=state==="preview"?preview.s:player?player.s:0;
 const q=mod(s,track.length),cave=!!fx.cave&&q>fx.cave.s0&&q<fx.cave.s1&&camera.position.y<VR_OR.bedY;
 fx.inCave=cave;
 const inExp=vrOrD(s)>=0,high=inExp&&camera.position.y>80;
 if(camera.far<2600){camera.far=2600;camera.updateProjectionMatrix();}
 if(scene.fog){
  if(cave){scene.fog.color.setHex(0x2a0b10);scene.fog.density=.0052;}
  else if(inExp)scene.fog.density*=high?.34:.6;
  else scene.fog.density*=.9;
 }
 if(cave){hemi.color.setHex(0xffb89a);hemi.groundColor.setHex(0x7a2410);hemi.intensity=1.85;sun.intensity=.35;}
 if(state==="race"&&!cave&&inExp){
  fx.nextFlash-=dt;
  if(fx.nextFlash<=0){
   fx.nextFlash=5+Math.random()*9;fx.flash=.4;beep(46,.7,.13,"sawtooth");
   const v=fx.falls[Math.floor(Math.random()*fx.falls.length)];
   const b=fx.bolts[Math.floor(Math.random()*fx.bolts.length)];
   if(v&&b){b.position.set(v.x+(Math.random()-.5)*180,v.y+210,v.z+(Math.random()-.5)*180);fx.bolt=b;}
  }
 }
 if(fx.flash>0){fx.flash-=dt;const on=fx.flash>.3||(fx.flash<.2&&fx.flash>.1);if(fx.bolt)fx.bolt.visible=on;if(on&&high){hemi.intensity+=1.5;hemi.color.setHex(0xf6e2ff);}}
 else if(fx.bolt)fx.bolt.visible=false;
}
let vrOrLast=0;
const vrOrDummy=new T.Object3D();
function vrOrAnimate(){
 const fx=vrOr;
 if(trackIndex!==VR_OR_INDEX||!fx||!fx.root.parent)return;
 const now=performance.now(),dt=min(.05,(now-vrOrLast)/1000);vrOrLast=now;
 const t=fx.time+=dt,cam=camera.position,R=softwareGL?820:1250;
 for(const c of fx.chunks)c.group.visible=Math.hypot(c.mid.x-cam.x,c.mid.z-cam.z)<R+(c.reach||0);
 /* the original lava floors stay on the original lap; the photo lake takes
    over across the expansion, where the road dives beneath them */
 {
  const q=state==="preview"?preview.s:player?player.s:0,inExp=vrOrD(q)>60&&vrOrD(q)<VR_OR.E-60;
  if(fx.lake){fx.lake.visible=inExp;fx.bed.visible=!inExp;}
  if(WTwater&&WTwater.userData.customFloor)WTwater.visible=!inExp;
 }
 const M=fx.mats;
 M.fall.map.offset.y=(t*.34)%1;
 M.lava.map.offset.set((t*.006)%1,(t*.011)%1);
 M.flow.emissiveIntensity=1.6+sin(t*1.7)*.22;
 for(const p of fx.pistons)p.m.position.y=p.y+Math.max(0,sin(t*2.4+p.ph))*4.5;
 for(const c of fx.clouds)c.sp.position.x=c.x+sin(t*.05+c.ph)*22;
 for(const p of fx.plumes){
  const u=(p.u+t*(p.k?.035:.35))%1,v=p.v;
  if(p.k){const size=v.R*2.2+u*v.R*9;p.sp.position.set(v.x+u*u*v.R*6+sin(u*11+v.x)*v.R*.5,v.y+u*v.R*13,v.z+sin(u*7)*v.R*.6);p.sp.scale.set(size,size*.86,1);p.sp.material.rotation=0;}
  else{const size=v.R*(2.6-u);p.sp.position.set(v.x+sin(u*23)*v.R*.4,v.y+u*v.R*2.4,v.z+cos(u*19)*v.R*.4);p.sp.scale.set(size,size*1.3,1);}
 }
 /* moving traffic on the highway network */
 const tr=fx.traffic;
 fx.movers.forEach((m,i)=>{
  m.u=mod(m.u+m.v*dt/m.len,1);
  const p=m.curve.getPointAt(m.u),d=m.curve.getTangentAt(m.u),sg=Math.sign(m.v),k=Math.min(m.ok.length-1,Math.floor(m.u*m.ok.length));
  const l=Math.hypot(d.x,d.z)||1,x=p.x-d.z/l*m.lane,z=p.z+d.x/l*m.lane;
  vrOrDummy.scale.setScalar(m.ok[k]?1:0);
  vrOrDummy.position.set(x,p.y+1,z);vrOrDummy.lookAt(x+d.x*sg,p.y+1+d.y*sg,z+d.z*sg);vrOrDummy.updateMatrix();tr.body.setMatrixAt(i,vrOrDummy.matrix);
  for(const [mesh,o] of [[tr.head,3.15],[tr.tail,-3.15]]){vrOrDummy.position.set(x+d.x*sg*o,p.y+.9+d.y*sg*o,z+d.z*sg*o);vrOrDummy.updateMatrix();mesh.setMatrixAt(i,vrOrDummy.matrix);}
 });
 for(const m of [tr.body,tr.tail,tr.head])m.instanceMatrix.needsUpdate=true;
 /* embers rise and wrap around the camera */
 {
  const e=fx.embers,a=e.geometry.attributes.position,arr=a.array;
  for(let i=0;i<arr.length;i+=3){arr[i+1]+=dt*(1.4+(i%7)*.5);if(arr[i+1]>23)arr[i+1]-=46;arr[i]+=sin(t+i)*dt*.7;}
  a.needsUpdate=true;e.position.copy(cam);
 }
 const items=vrOrState.items;
 if(items){
  items.clock+=dt;
  const near=(o,r)=>o.wait<=0&&o.g.position.distanceToSquared(cam)<r*r;
  for(const b of items.bottles){b.g.visible=near(b,260);if(b.g.visible){b.g.rotation.y+=dt*2.4;b.g.position.y=b.y+sin(items.clock*3+b.s)*.14;}}
  for(const c of items.drums)c.g.visible=near(c,230);
  for(const c of items.columns)c.piv.rotation.z=c.side*c.fall*c.fall*1.46;
  items.jet.map.offset.y=(-t*1.6)%1;
  const clock=state==="race"?elapsed:t;
  for(const g of items.geysers){
   const c=(clock+g.phase)%5,live=c<1.6;
   g.plume.visible=live||c>4.4;
   g.plume.scale.y=live?min(1,c*5,(1.6-c)*3+.2):.08;
  }
  for(const b of items.bombs){
   if(b.t<0){b.g.visible=false;continue;}
   b.g.visible=true;
   if(b.placed!==b.s+b.x){b.placed=b.s+b.x;vrOrient(b.g,b.s,0,b.x);}
   const u=min(1,b.t/2.1);
   b.ball.visible=u<1;b.ball.position.set(0,lerp(70,1,u*u),lerp(-16,0,u));b.ball.rotation.x+=dt*4;b.ball.rotation.z+=dt*3;
   b.mark.visible=u<1;b.mark.scale.setScalar(1.35-u*.35+sin(b.t*22)*.05);
  }
  const s=state==="preview"?preview.s:player?player.s:0;
  for(const h of items.haulers){
   const d=vrWrapDelta(h.s,s,track.length);
   h.g.visible=!h.wreck&&d>-60&&d<330&&!vrZoneAt(h.s)&&!vrOrForkAt(h.s);
   if(h.g.visible)vrOrient(h.g,h.s,0,h.x);
  }
 }
 const d=state==="race"&&player?vrOrDistrict(player.s):null;
 if(d&&d[1]!==fx.district){fx.district=d[1];announce(d[1],1.6,d[2]);}
 else if(!d)fx.district="";
}
