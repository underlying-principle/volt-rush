/* -------------------- ARCTIC OVERDRIVE · SCENERY ----------------------- */
const vrApTexCache={};
function vrApTex(file,rx=1,ry=1){
 let t=vrApTexCache[file];
 if(!t){
  t=vrApTexCache[file]=new T.TextureLoader().load("maps/"+file);
  t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=quality===1?2:8;
 }
 if(rx===1&&ry===1)return t;
 const c=t.clone();c.repeat.set(rx,ry);
 return c;
}

/* Road samples every 4 m with a spatial hash, for clearance tests. */
function vrApRoadHash(s0,s1){
 const grid=new Map();
 for(let s=s0;s<s1;s+=4){
  const f=vrApForkAt(s),w=roadHalfWidth(s);
  for(const side of f?[-1,1]:[0]){
   vrApSide=side;const p=point(s,side*w*.5,0);vrApSide=0;
   const q={x:p.x,y:p.y,z:p.z,w:side?w*.5+1:w,s},k=Math.floor(p.x/32)+"_"+Math.floor(p.z/32);
   if(!grid.has(k))grid.set(k,[]);grid.get(k).push(q);
  }
 }
 /* true when some deck passes within w+pad of (x,z) and inside the height band */
 return(x,y,z,pad=7,below=5,above=26,skipS=-1e9,skipD=0)=>{
  const gx=Math.floor(x/32),gz=Math.floor(z/32),n=Math.ceil((pad+12)/32);
  for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++)for(const q of grid.get((gx+i)+"_"+(gz+j))||[]){
   if(Math.abs(q.s-skipS)<skipD)continue;
   const dx=q.x-x,dz=q.z-z,r=q.w+pad;
   if(dx*dx+dz*dz<r*r&&y>q.y-below&&y<q.y+above)return true;
  }
  return false;
 };
}

/* Carve the original valley out of the way of the new highway and cut the
   frozen sea where the road dives through it. */
function vrApCutWorld(envStart){
 const A=VR_AP.A,hit=vrApRoadHash(A+20,A+VR_AP.E-20);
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
    if(hit(v.x,v.y,v.z,6+min(14,sc*.5),14,28)){o.setMatrixAt(i,zero);changed=true;}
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
   if(!blocked&&!hit(x,y,z,6,4,24))keep.push(...ids);
  }
  if(keep.length!==n){const ng=g.clone();ng.setIndex(keep);ng.clearGroups();o.geometry=ng;}
 });
 if(!bed)return;
 VR_AP.bedY=bed.position.y;
 let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
 for(const p of samples){x0=min(x0,p.x);x1=max(x1,p.x);z0=min(z0,p.z);z1=max(z1,p.z);}
 x0=min(x0-700,-2250);x1=max(x1+700,2250);z0=min(z0-700,-2250);z1=max(z1+700,2250);
 const near=vrApRoadHash(A,A+VR_AP.E),cell=28,y=VR_AP.bedY;
 const sea={p:[],uv:[]},floe={p:[],uv:[]};
 const exp=[];for(let s=A;s<A+VR_AP.E;s+=40)exp.push(point(s,0,0));
 const holes=new Set(),walls={p:[],uv:[]};
 for(let x=x0;x<x1;x+=cell)for(let z=z0;z<z1;z+=cell){
  const cx=x+cell/2,cz=z+cell/2;
  if(near(cx,y,cz,cell*.8,15,15)){holes.add(Math.round((x-x0)/cell)+"_"+Math.round((z-z0)/cell));continue;}
  const packed=exp.some(p=>(p.x-cx)**2+(p.z-cz)**2<330*330),t=packed?floe:sea;
  const vs=[[x,z],[x,z+cell],[x+cell,z+cell],[x,z],[x+cell,z+cell],[x+cell,z]];
  for(const [px,pz] of vs){t.p.push(px,y,pz);t.uv.push(...(packed?[px/190,pz/190]:[(px+2250)/4500,(2250-pz)/4500]));}
 }
 const add=(b,mat)=>{const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(b.p,3));g.setAttribute("uv",new T.Float32BufferAttribute(b.uv,2));g.computeVertexNormals();const o=addMesh(world,g,mat);o.receiveShadow=true;return o;};
 for(const key of holes){
  const [i,j]=key.split("_").map(Number),x=x0+i*cell,z=z0+j*cell;
  for(const [di,dj,ax,az,bx,bz] of [[-1,0,x,z,x,z+cell],[1,0,x+cell,z,x+cell,z+cell],[0,-1,x,z,x+cell,z],[0,1,x,z+cell,x+cell,z+cell]]){
   if(holes.has((i+di)+"_"+(j+dj))||near((ax+bx)/2,y-5,(az+bz)/2,11,9,28))continue;
   walls.p.push(ax,y,az,bx,y,bz,bx,y-11,bz,ax,y,az,bx,y-11,bz,ax,y-11,az);
   walls.uv.push(0,1,.5,1,.5,0,0,1,.5,0,0,0);
  }
 }
 add(walls,new T.MeshStandardMaterial({map:vrApTex("ap-ice.jpg"),roughness:.3,metalness:.1,emissive:0x0b3550,emissiveIntensity:.5,side:T.DoubleSide}));
 const a=add(sea,bed.material),b=add(floe,new T.MeshStandardMaterial({map:vrApTex("ap-floe.jpg"),color:0xd8ecf6,roughness:.5,metalness:.05}));
 bed.visible=false;
 VR_AP.sheets=[a,b];
}

function vrApTextSign(title,sub,accent){
 return canvasTexture(1024,256,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,"#123a5c");g.addColorStop(1,"#061524");
  c.fillStyle=g;c.fillRect(0,0,w,h);
  c.strokeStyle=accent;c.lineWidth=10;c.strokeRect(8,8,w-16,h-16);
  c.textAlign="center";c.textBaseline="middle";
  c.fillStyle="#fff";c.font="italic 900 100px Arial";c.fillText(title,w/2,102,w-70);
  c.fillStyle=accent;c.font="700 48px Arial";c.fillText(sub,w/2,192,w-70);
 });
}

function vrApBuildWorld(){
 const rng=seeded(90917),low=quality===1||softwareGL,A=VR_AP.A,E=VR_AP.E,bedY=VR_AP.bedY;
 const root=new T.Group();root.name="arctic-overdrive";world.add(root);
 const fx=vrAp={root,chunks:[],traffic:[],whales:[],calving:[],rings:[],time:0,district:""};
 const clearHit=vrApRoadHash(0,track.length);
 const std=(o)=>new T.MeshStandardMaterial({roughness:.7,metalness:.1,side:T.DoubleSide,...o});
 const M={
  ice:std({map:vrApTex("ap-ice.jpg"),roughness:.28,metalness:.12,emissive:0x0b3550,emissiveIntensity:.55,flatShading:true}),
  station:std({map:vrApTex("ap-station.jpg"),emissiveMap:vrApTex("ap-station.jpg"),emissive:0x4a3a2c,roughness:.55,metalness:.25}),
  concrete:std({map:vrApTex("wt-concrete.jpg"),color:0xaec6dc,roughness:.82}),
  steel:std({map:vrApTex("wt-concrete.jpg"),color:0x7f9fc8,roughness:.38,metalness:.55,emissive:0x0a1622}),
  hull:std({map:vrApTex("wt-steel.jpg"),color:0xb23a34,roughness:.55,metalness:.45,emissive:0x1a0503}),
  white:std({map:vrApTex("wt-concrete.jpg"),color:0xffffff,roughness:.38,metalness:.2,emissive:0x1c2630}),
  snow:std({map:vrApTex("ap-floe.jpg",.12,.12),color:0xffffff,roughness:.95}),
  glass:new T.MeshStandardMaterial({color:0x9fe8ff,transparent:true,opacity:.13,roughness:.05,metalness:.7,side:T.DoubleSide,depthWrite:false}),
  cyan:new T.MeshBasicMaterial({color:0x5fefff,toneMapped:false,side:T.DoubleSide}),
  amber:new T.MeshBasicMaterial({color:0xffb648,toneMapped:false,side:T.DoubleSide}),
  violet:new T.MeshBasicMaterial({color:0xb48cff,toneMapped:false,side:T.DoubleSide}),
  green:new T.MeshBasicMaterial({color:0x5dffb0,toneMapped:false,side:T.DoubleSide}),
  road:VR_AP.asphalt||std({color:0x565d66})
 };

 /* ---- geometry batches, one set per 360 m chunk so far chunks can be culled ---- */
 const chunks=new Map();
 const chunkAt=s=>{
  const id=Math.floor((s-A)/360);
  let c=chunks.get(id);
  if(!c){
   const group=new T.Group();root.add(group);
   const mid=point(mod(A+id*360+180,track.length),0,0).clone();
   c={group,mid,batches:new Map()};chunks.set(id,c);fx.chunks.push(c);
  }
  return c;
 };
 let cur=chunkAt(A);
 const batch=mat=>{let b=cur.batches.get(mat);if(!b){b={p:[],uv:[]};cur.batches.set(mat,b);}return b;};
 const quad=(mat,a,b,c,d,u=1,v=1,u0=0,v0=0)=>{
  const t=batch(mat);
  for(const p of [a,b,c,a,c,d])t.p.push(p.x,p.y,p.z);
  t.uv.push(u0,v0,u0+u,v0,u0+u,v0+v,u0,v0,u0+u,v0+v,u0,v0+v);
 };
 /* oriented box with texture repeating every `tile` metres */
 const box3=(mat,x,y,z,w,h,d,ry=0,tile=8)=>{
  const c=Math.cos(ry),s=Math.sin(ry);
  const P=(a,b,e)=>V(x+a*w/2*c+e*d/2*s,y+b*h/2,z-a*w/2*s+e*d/2*c);
  quad(mat,P(-1,-1,1),P(1,-1,1),P(1,1,1),P(-1,1,1),w/tile,h/tile);
  quad(mat,P(1,-1,-1),P(-1,-1,-1),P(-1,1,-1),P(1,1,-1),w/tile,h/tile);
  quad(mat,P(1,-1,1),P(1,-1,-1),P(1,1,-1),P(1,1,1),d/tile,h/tile);
  quad(mat,P(-1,-1,-1),P(-1,-1,1),P(-1,1,1),P(-1,1,-1),d/tile,h/tile);
  quad(mat,P(-1,1,1),P(1,1,1),P(1,1,-1),P(-1,1,-1),w/tile,d/tile);
  quad(mat,P(-1,-1,-1),P(1,-1,-1),P(1,-1,1),P(-1,-1,1),w/tile,d/tile);
 };
 const beam=(mat,a,b,w)=>{
  const d=b.clone().sub(a),len=d.length();if(len<.1)return;
  d.normalize();
  const r=V().crossVectors(d,Math.abs(d.y)>.9?V(1,0,0):V(0,1,0)).normalize().multiplyScalar(w/2),u=V().crossVectors(r,d).normalize().multiplyScalar(w/2);
  const ring=p=>[p.clone().add(r).add(u),p.clone().sub(r).add(u),p.clone().sub(r).sub(u),p.clone().add(r).sub(u)];
  const p=ring(a),q=ring(b);
  for(let i=0;i<4;i++){const j=(i+1)%4;quad(mat,p[i],p[j],q[j],q[i],w/4,len/8);}
 };
 const solid=(geo,mat,x,y,z)=>{const o=addMesh(cur.group,geo,mat,x,y,z);return o;};
 const at=(s,lat,h,side=0)=>{vrApSide=side;const p=point(s,lat,h).clone();vrApSide=0;return p;};
 const right=s=>{const a=heading(s);return V(cos(a),0,sin(a));};
 const wet=y=>y<bedY-3;

 /* ---- the racing deck: fascia, soffit, light rails, posts, piers ---- */
 const deckSpan=(s,s2,side)=>{
  const w=roadHalfWidth(s),w2=roadHalfWidth(s2),f=vrApForkAt(s)||vrApForkAt(s2);
  const inner=side?side*.05:-1,outer=side?side:1;
  const L=side?inner:-w,R=side?side*w:w,L2=side?inner:-w2,R2=side?side*w2:w2;
  const P=(q,x,h)=>at(q,x,h,side);
  const edges=side?[[R,R2,side]]:[[-w,-w2,-1],[w,w2,1]];
  if(side){
   quad(M.road,P(s,L,0),P(s,R,0),P(s2,R2,0),P(s2,L2,0),1,(s2-s)/8,0,s/8);
   if(vrApBell(s,f)>.04){edges.push([side*.75,side*.75,-side]);}
  }
  for(const [e,e2,k] of edges){
   quad(M.concrete,P(s,e+k*.25,.05),P(s2,e2+k*.25,.05),P(s2,e2-k*.5,-2.2),P(s,e-k*.5,-2.2),(s2-s)/8,.35,s/8);
   const glow=f&&side?(side>0?M.amber:M.cyan):wet(P(s,0,0).y)?M.green:M.cyan;
   quad(glow,P(s,e+k*.28,-.35),P(s2,e2+k*.28,-.35),P(s2,e2+k*.2,-.65),P(s,e+k*.2,-.65));
   quad(M.steel,P(s,e+k*.2,.62),P(s2,e2+k*.2,.62),P(s2,e2+k*.2,1.02),P(s,e+k*.2,1.02),(s2-s)/4,.2);
   quad(glow,P(s,e+k*.19,1.04),P(s2,e2+k*.19,1.04),P(s2,e2+k*.19,1.14),P(s,e+k*.19,1.14));
   if(Math.round(s/4)%2===0)beam(M.steel,P(s,e+k*.22,0),P(s,e+k*.22,1.05),.18);
  }
  quad(M.steel,P(s,L*.93,-2.2),P(s2,L2*.93,-2.2),P(s2,R2*.93,-2.2),P(s,R*.93,-2.2),1,(s2-s)/8);
 };
 for(let s=A;s<A+E;s+=4){
  cur=chunkAt(s);
  const s2=min(A+E,s+4),fork=vrApForkAt(s+2);
  if(fork){deckSpan(s,s2,-1);deckSpan(s,s2,1);}else deckSpan(s,s2,0);
 }
 for(let s=A+44;s<A+E-44;s+=84){
  cur=chunkAt(s);
  const z=vrZoneAt(s);if(z&&z.kind!=="ramp")continue;
  const f=vrApForkAt(s);
  for(const side of f&&vrApBell(s,f)>.3?[-1,1]:[0]){
   const top=at(s,side*6,-2.2,side),base=top.y>bedY?bedY-2:bedY-75,h=top.y-base;
   if(h<6||clearHit(top.x,top.y-9,top.z,4,h,2,s,60))continue;
   const a=-heading(s);
   box3(M.concrete,top.x,base+h/2,top.z,4.6,h,4.6,a,9);
   box3(M.steel,top.x,top.y-.8,top.z,roadHalfWidth(s)*(side?1:1.8),1.4,3,a,4);
   if(h>40)for(let y=base+24;y<top.y-14;y+=34)box3(M.steel,top.x,y,top.z,6,1.1,6,a,4);
  }
 }

 /* ---- ghost highways: extra decks stacked around the racing line ---- */
 const ghost=(s0,s1,off,dh,glow)=>{
  const run=[];let cut=[];
  for(let s=s0;s<=s1;s+=10){
   const p=at(s,off,dh);
   if(wet(p.y)!==wet(at(s,0,0).y)||clearHit(p.x,p.y,p.z,8,9,9)){if(cut.length>3)run.push(cut);cut=[];continue;}
   cut.push({p,r:right(s),s});
  }
  if(cut.length>3)run.push(cut);
  for(const line of run){
   line.forEach((a,i)=>{
    const b=line[i+1];if(!b)return;
    cur=chunkAt(a.s);
    const E1=(q,x,h)=>q.p.clone().addScaledVector(q.r,x).setY(q.p.y+h);
    quad(M.road,E1(a,-6,0),E1(a,6,0),E1(b,6,0),E1(b,-6,0),1,1.25,0,i*1.25);
    for(const k of [-1,1]){
     quad(M.concrete,E1(a,k*6.2,.7),E1(b,k*6.2,.7),E1(b,k*5.4,-1.6),E1(a,k*5.4,-1.6),1.2,.4);
     quad(glow,E1(a,k*6.25,.72),E1(b,k*6.25,.72),E1(b,k*6.25,.96),E1(a,k*6.25,.96));
    }
    quad(M.steel,E1(a,-5.4,-1.6),E1(b,-5.4,-1.6),E1(b,5.4,-1.6),E1(a,5.4,-1.6),1,1);
    if(i%12===0){
     const base=a.p.y>bedY?bedY-2:bedY-75;
     if(!clearHit(a.p.x,a.p.y-8,a.p.z,3,a.p.y-base,0))box3(M.concrete,a.p.x,(base+a.p.y)/2-.8,a.p.z,3.8,a.p.y-base-1.6,3.8,0,9);
     box3(M.steel,a.p.x,a.p.y-2.2,a.p.z,11,1.2,3,-heading(a.s),4);
    }
   });
   const pts=line.map(q=>q.p);
   for(let n=0;n<max(1,Math.floor(pts.length/(low?16:9)));n++)fx.traffic.push({pts,u:rng()*(pts.length-1),v:(1.6+rng()*2.4)*(rng()<.5?-1:1),lane:rng()<.5?-2.8:2.8,color:[0xff7a3d,0xe9f4ff,0xffd24a,0x4fc8ff,0xd9483f][Math.floor(rng()*5)]});
  }
 };
 const rg=(a,b)=>vrApRange(a,b);
 {let r=rg("ic0","icx");ghost(r.s0-40,r.s1+80,-44,17,M.amber);ghost(r.s0,r.s1,46,-9,M.cyan);ghost(r.s0+60,r.s1+40,-82,34,M.violet);
  r=rg("crystal");ghost(r.s0,r.s1,-52,24,M.violet);ghost(r.s0+40,r.s1-40,58,-4,M.amber);
  r=rg("abz1","tube");ghost(r.s0,r.s1,-40,10,M.cyan);ghost(r.s0+80,r.s1,44,-8,M.green);
  r=rg("wz1","wz8");ghost(r.s0,r.s1,48,18,M.amber);ghost(r.s0+40,r.s1,-50,30,M.cyan);
  r=rg("leg1a","leg1b");ghost(r.s0,r.s1,-48,22,M.violet);
  r=rg("leg3a","leg3b");ghost(r.s0,r.s1,50,20,M.cyan);
  r=rg("sky");ghost(r.s0,r.s1,-54,-16,M.amber);ghost(r.s0+30,r.s1,58,18,M.violet);
  r=rg("cross");ghost(r.s0+230,r.s1,-46,16,M.green);
  r=rg("calve");ghost(r.s0+200,r.s1,46,22,M.cyan);ghost(r.s0+100,r.s1-100,-50,34,M.amber);
 }
 /* crossing flyovers sweeping over the racer */
 const flyover=(s,h,skew,glow)=>{
  cur=chunkAt(s);
  const c=at(s,0,h),r=right(s),f=V(r.z,0,-r.x),dir=r.clone().addScaledVector(f,skew).normalize(),n=V(-dir.z,0,dir.x);
  const pts=[];
  for(let d=-140;d<=140;d+=14){
   const p=c.clone().addScaledVector(dir,d);p.y=c.y-(d/140)**2*6;
   if(Math.abs(d)>20&&clearHit(p.x,p.y,p.z,8,8,9))continue;
   pts.push({p,d});
  }
  pts.forEach((a,i)=>{
   const b=pts[i+1];if(!b||b.d-a.d>15)return;
   const P=(q,x,y)=>q.p.clone().addScaledVector(n,x).setY(q.p.y+y);
   quad(M.road,P(a,-6,0),P(a,6,0),P(b,6,0),P(b,-6,0),1,1.7,0,i*1.7);
   for(const k of [-1,1]){quad(M.concrete,P(a,k*6.2,.9),P(b,k*6.2,.9),P(b,k*5,-1.5),P(a,k*5,-1.5),1.6,.4);quad(glow,P(a,k*6.25,.95),P(b,k*6.25,.95),P(b,k*6.25,1.2),P(a,k*6.25,1.2));}
   quad(glow,P(a,-.4,-1.55),P(b,-.4,-1.55),P(b,.4,-1.55),P(a,.4,-1.55));
   quad(M.steel,P(a,-5,-1.5),P(b,-5,-1.5),P(b,5,-1.5),P(a,5,-1.5),1,1.6);
  });
  for(const d of [-34,34]){
   const p=c.clone().addScaledVector(dir,d),base=p.y>bedY?bedY-2:bedY-75;
   if(!clearHit(p.x,p.y-10,p.z,3,p.y-base,0))box3(M.concrete,p.x,(base+p.y-1.8)/2,p.z,3,p.y-1.8-base,3,-heading(s),9);
  }
  if(pts.length>3)fx.traffic.push({pts:pts.map(q=>q.p),u:rng()*8,v:2.2,lane:2.8,color:0xffd24a},{pts:pts.map(q=>q.p),u:rng()*8,v:-1.9,lane:-2.8,color:0x4fc8ff});
 };
 [["ic0",.5,14,.5],["icz2",.5,19,-.6],["icz4",.6,13,.2],["down",.7,16,-.3],["wz2",.5,15,.4],["wreckmid",.75,17,-.5],["wz7",.3,14,.3],["leg1a",.4,16,0],["leg2z3",.5,15,.5],["cross",.5,18,-.4],["calve",.6,15,.45],["calve",.93,14,-.2]]
  .forEach(([n,f,h,k],i)=>flyover(vrApAt(n,f),h,k,[M.cyan,M.amber,M.violet][i%3]));

 /* ---- gates, signs ---- */
 const gate=(s,title,sub,accent)=>{
  cur=chunkAt(s);
  const w=roadHalfWidth(s),c=at(s,0,0),r=right(s),a=-heading(s);
  for(const k of [-1,1]){
   const p=c.clone().addScaledVector(r,k*(w+2));
   box3(M.steel,p.x,c.y+5,p.z,1.4,14,1.4,a,4);box3(M.cyan,p.x,c.y+12.4,p.z,1.7,.7,1.7,a);
  }
  box3(M.steel,c.x,c.y+12.4,c.z,(w+2)*2,.8,1,a,4);
  const sign=solid(new T.PlaneGeometry(min(19,w*1.7),4.6),new T.MeshBasicMaterial({map:vrApTextSign(title,sub,accent),side:T.DoubleSide,toneMapped:false}),c.x,c.y+9.6,c.z);
  sign.rotation.y=a;
 };
 gate(A+26,"ARCTIC OVERDRIVE","AURORA INTERCHANGE","#5fefff");
 gate(vrApAt("down",.9),"< CANYON   SKYRAIL >","KEEP LEFT OR RIGHT · TWO ROUTES","#ffb648");
 gate(vrApAt("divein",.5),"BENEATH THE SHELF","SUB-ICE PRESSURE TUBE  -122 M","#5dffb0");
 gate(vrApAt("wreckin",.6),"ICEBREAKER GRAVEYARD","JUMP THE WRECK LINE","#ff8a5c");
 gate(vrApAt("leg1a",.05),"POLAR SPACEPORT","LAUNCH COMPLEX · CLIMB +236 M","#ffd45e");
 gate(vrApAt("hp3",.9),"AURORA TWIN SKYWAY","< ZENITH        SHELF >","#b48cff");
 gate(vrApAt("turnA",.3),"CALVING DESCENT","WATCH FOR FALLING ICE","#9fe8ff");
 for(const z of vrZones)if(vrApD(z.s0)>=0&&z.kind==="ramp")vrAddStuntSign(z,"BIG AIR","DRIFT TO FLAT SPIN","#ffd45e");

 /* ---- barrel-roll wedges (also on the original lap) ---- */
 for(const b of VR_AP.barrels){
  cur=chunkAt(b.s0);
  const len=b.s1-b.s0,N=10,k=b.side;
  const P=(i,x,lift)=>{const s=b.s0+len*i/N;return at(s,k*x,.05+lift);};
  const hgt=(i,o)=>(i/N)**2*3.4*o;
  const W=x=>.7+x*(roadHalfWidth(b.s0)-1.4);
  for(let i=0;i<N;i++){
   for(let j=0;j<4;j++)quad(i%2?M.white:M.amber,P(i,W(j/4),hgt(i,j/4)),P(i,W((j+1)/4),hgt(i,(j+1)/4)),P(i+1,W((j+1)/4),hgt(i+1,(j+1)/4)),P(i+1,W(j/4),hgt(i+1,j/4)),.6,.4);
   quad(M.hull,P(i,W(1),0),P(i+1,W(1),0),P(i+1,W(1),hgt(i+1,1)),P(i,W(1),hgt(i,1)),.3,.3);
   quad(M.cyan,P(i,W(1),hgt(i,1)),P(i+1,W(1),hgt(i+1,1)),P(i+1,W(1),hgt(i+1,1)+.2),P(i,W(1),hgt(i,1)+.2));
  }
  quad(M.hull,P(N,W(0),0),P(N,W(1),0),P(N,W(1),3.4),P(N,W(0),.1),1,.4);
 }
 for(const b of VR_AP.barrels){
  const s=b.s0-34;
  if(vrZoneAt(s)||vrApForkAt(s))continue;
  cur=chunkAt(s);
  const w=roadHalfWidth(s),c=at(s,0,0),r=right(s),a=-heading(s),mid=c.clone().addScaledVector(r,b.side*w*.5);
  const p=c.clone().addScaledVector(r,b.side*(w+1.2));box3(M.steel,p.x,c.y+4,p.z,.7,9,.7,a,4);
  const sign=solid(new T.PlaneGeometry(w*.9,2.3),new T.MeshBasicMaterial({map:vrApTextSign("BARREL ROLL",b.side>0?"RIGHT RAMP  >>":"<<  LEFT RAMP","#ffc14d"),side:T.DoubleSide,toneMapped:false}),mid.x,c.y+7.4,mid.z);
  sign.rotation.y=a;
  box3(M.steel,mid.x,c.y+8.7,mid.z,w+2.4,.35,.35,a,4);
 }
 cur=chunkAt(A);

 /* ---- crystal fork: ice canyon walls, ice arches, spires ---- */
 const wall=(s0,s1,off,lo,hi,step=12)=>{
  for(const k of [-1,1]){
   let prev=null;
   for(let s=s0;s<=s1;s+=step){
    cur=chunkAt(s);
    const f=vrApForkAt(s),extra=f?f.sep*vrApBell(s,f):0;
    const x=k*(off+extra+rng()*6),c=at(s,0,0),drop=f?(k<0?f.hL:f.hR)*vrApBell(s,f):0;
    const base=at(s,x,0).setY(c.y+drop-lo),top=at(s,x+k*(3+rng()*9),0).setY(c.y+drop+hi*(.55+rng()*.7));
    const bad=clearHit(base.x,c.y+drop+3,base.z,3,16,16);
    const n={base,top,bad};
    if(prev&&!bad&&!prev.bad)quad(M.ice,prev.base,n.base,n.top,prev.top,step/22,(lo+hi)/22,s/22);
    prev=n;
   }
  }
 };
 {const r=rg("crystal");wall(r.s0+30,r.s1-30,19,9,19);}
 {const r=rg("divein");wall(r.s0,r.s1,17,6,13);}
 {const r=rg("breach");wall(r.s0+30,r.s1,18,8,16);}
 const bergs=[0,1,2,3,4].map(()=>{
  const g=new T.CylinderGeometry(.08,1,1,11,6),p=g.attributes.position,uv=g.attributes.uv;
  const lean=(rng()-.5)*.7,ridge=[];for(let i=0;i<=11;i++)ridge.push(.55+rng()*.85);
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=mod(Math.atan2(z,x),TAU),j=Math.round(a/TAU*11)%11,t=y+.5;
   const k=ridge[j]*(1+.28*sin(t*14+j*2.4))*(1-.18*(j%2));
   p.setXYZ(i,x*k+lean*t*t,y+(t>.1?.09*sin(j*3.1+t*9):0),z*k);
   uv.setXY(i,uv.getX(i)*3,uv.getY(i)*2.2);
  }
  g.computeVertexNormals();return g;
 });
 const spire=(x,y,z,r,h,mat=M.ice)=>{const o=solid(bergs[Math.floor(rng()*5)],mat,x,y+h/2,z);o.scale.set(r*1.25,h,r);o.rotation.y=rng()*6;return o;};
 const arch=(s,R,mat)=>{
  cur=chunkAt(s);
  const c=at(s,0,0),o=solid(new T.TorusGeometry(R,2.2,6,28,PI*1.16),mat,c.x,c.y-R*.18,c.z);
  o.rotation.order="YXZ";o.rotation.y=-heading(s);o.rotation.z=-PI*.08;
 };
 for(const [n,f] of [["crystal",.04],["crystal",.97],["breach",.75],["icx",.4]])arch(vrApAt(n,f),21,M.ice);
 for(const [n,f] of [["crystal",.4],["crystal",.62]])arch(vrApAt(n,f),40,M.ice);
 for(let s=A+70;s<A+E-40;s+=23){
  const p0=at(s,0,0);
  if(wet(p0.y+6))continue;
  cur=chunkAt(s);
  for(const k of [-1,1]){
   if(rng()<.45)continue;
   const p=at(s,k*(70+rng()*120),0),h=22+rng()*max(30,min(150,p0.y-bedY+8));
   if(!clearHit(p.x,p.y,p.z,26,300,300))spire(p.x,bedY-2,p.z,7+rng()*13,h);
  }
 }

 /* ---- beneath the shelf: tube, drowned station, keels, whales ---- */
 {
  const r0=vrApRange("dive"),r1=vrApRange("breach"),s0=r0.s0,s1=r1.s1;
  for(let s=s0;s<s1;s+=14){
   const c=at(s,0,0);if(!wet(c.y+5))continue;
   cur=chunkAt(s);
   const w=roadHalfWidth(s),R=w+3.5,s2=s+14,c2=at(s2,0,0),r=right(s),r2=right(s2);
   const ring=(c,r,a,rad)=>c.clone().addScaledVector(r,Math.cos(a)*rad).setY(c.y+1+Math.sin(a)*rad*.86);
   for(let i=0;i<10;i++){
    const a=-.22+i*(PI+.44)/10,b=a+(PI+.44)/10;
    quad(M.steel,ring(c,r,a,R),ring(c,r,b,R),ring(c,r,b,R+1.1),ring(c,r,a,R+1.1),.5,.25);
    if(wet(c2.y+5))quad(M.glass,ring(c,r,a,R+.5),ring(c,r,b,R+.5),ring(c2,r2,b,R+.5),ring(c2,r2,a,R+.5));
    if(i===2||i===7)quad(Math.round(s/14)%2?M.cyan:M.green,ring(c,r,a,R-.08),ring(c,r,a+.028,R-.08),ring(c2,r2,a+.028,R-.08),ring(c2,r2,a,R-.08));
   }
   const n=Math.round((s-s0)/14);
   if(n%5===2){
    const k=n%2?1:-1,p=at(s,k*(34+rng()*30),0);
    if(!clearHit(p.x,p.y+4,p.z,22,30,30)){
     const a=-heading(s),y=p.y+rng()*12-4;
     box3(M.station,p.x,y,p.z,13,10,30,a,11);box3(M.white,p.x,y+6,p.z,9,2,22,a);
     box3(M.steel,p.x,(y-5+bedY-75)/2,p.z,3,y-5-(bedY-75),3,a,6);
     solid(new T.SphereGeometry(6,16,10,0,TAU,0,PI/2),M.glass,p.x,y+7,p.z);
     box3(M.amber,p.x,y+7.6,p.z,2,1.2,2,a);
    }
   }
   if(n%3===0){
    const k=rng()<.5?-1:1,p=at(s,k*(30+rng()*90),0),h=12+rng()*34;
    if(!clearHit(p.x,bedY-h/2,p.z,24,h,h)){const o=spire(p.x,bedY-h,p.z,8+rng()*12,h);o.rotation.x=PI;}
    const q=at(s,-k*(22+rng()*60),0);
    if(!clearHit(q.x,q.y,q.z,10,40,20))spire(q.x,bedY-75,q.z,3+rng()*6,16+rng()*30,M.ice);
   }
  }
  const skin=std({color:0x2c4a66,roughness:.45,metalness:.2,emissive:0x061826}),belly=std({color:0xbfd6e6,roughness:.6,emissive:0x142838});
  for(const [n,f,lat,h,sc] of [["abz2",.5,30,9,1],["tube",.35,-34,16,1.5],["tube",.8,27,5,.8],["abz4",.6,-28,13,.7]]){
   const s=vrApAt(n,f);cur=chunkAt(s);
   const g=new T.Group(),c=at(s,lat,h);cur.group.add(g);g.position.copy(c);g.scale.setScalar(sc);
   const body=addMesh(g,new T.SphereGeometry(1,20,14),skin);body.scale.set(3,3,11);
   const under=addMesh(g,new T.SphereGeometry(1,16,10),belly,0,-.9,1);under.scale.set(2.5,2.3,8.6);
   const tail=addMesh(g,new T.ConeGeometry(1,8,8),skin,0,0,-12.5);tail.rotation.x=-PI/2;tail.scale.set(1.4,1,1);
   const fluke=addMesh(g,new T.SphereGeometry(1,12,8),skin,0,0,-16.5);fluke.scale.set(4.4,.3,1.4);
   for(const k of [-1,1]){const fin=addMesh(g,new T.SphereGeometry(1,10,8),skin,k*3.6,-1.4,2);fin.scale.set(2.8,.25,1.2);fin.rotation.z=-k*.4;}
   fx.whales.push({g,base:c.clone(),dir:right(s),a:-heading(s),ph:rng()*6,fluke});
  }
  const dome=new T.Mesh(new T.SphereGeometry(480,40,24),new T.MeshBasicMaterial({map:vrApTex("ap-abyss.jpg"),side:T.BackSide,fog:false,toneMapped:false,depthWrite:false}));
  dome.renderOrder=-5;dome.visible=false;dome.frustumCulled=false;root.add(dome);fx.dome=dome;
  const n=low?300:900,pos=new Float32Array(n*3);
  for(let i=0;i<n;i++){pos[i*3]=(rng()-.5)*90;pos[i*3+1]=rng()*40;pos[i*3+2]=(rng()-.5)*90;}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(pos,3));
  const dot=canvasTexture(32,32,c=>{const r=c.createRadialGradient(16,16,1,16,16,15);r.addColorStop(0,"#fff");r.addColorStop(1,"rgba(255,255,255,0)");c.fillStyle=r;c.fillRect(0,0,32,32);});
  fx.motes=new T.Points(g,new T.PointsMaterial({color:0xcdf4ff,map:dot,size:.28,transparent:true,opacity:.85,depthWrite:false}));
  fx.motes.frustumCulled=false;root.add(fx.motes);
 }

 {
  const dive=vrApAt("abyssA",.5),c=point(dive,0,0);
  const seabed=addMesh(root,new T.PlaneGeometry(2200,2200),std({color:0x07202e,map:vrApTex("ap-floe.jpg",9,9),roughness:.95}),c.x,bedY-76,c.z);
  seabed.rotation.x=-PI/2;
 }

 /* ---- icebreaker graveyard ---- */
 const ship=(p,yaw,sc,list)=>{
  const g=new T.Group();cur.group.add(g);g.position.copy(p);g.rotation.set(0,yaw,list,"YXZ");g.scale.setScalar(sc);
  const shape=new T.Shape();shape.moveTo(-9,-34);shape.lineTo(9,-34);shape.lineTo(10,18);shape.quadraticCurveTo(7,34,0,42);shape.quadraticCurveTo(-7,34,-10,18);shape.closePath();
  const hg=new T.ExtrudeGeometry(shape,{depth:13,bevelEnabled:false});hg.rotateX(PI/2);
  const uv=hg.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/14,uv.getY(i)/13);
  addMesh(g,hg,M.hull,0,11,0);
  box(g,M.snow,0,11.3,-4,17,.6,56);
  box(g,M.station,0,17,-18,14,11,17);box(g,M.white,0,24,-18,16,3,12);
  box(g,M.amber,0,24,-11.9,14,1,.2);
  for(const z of [2,20]){box(g,M.steel,0,24,z,.8,26,.8);box(g,M.steel,0,32,z,11,.5,.5);box(g,M.amber,0,37.4,z,.9,.9,.9);}
  box(g,M.hull,0,29,-20,4,8,5);
 };
 for(const [n,f,lat,sc,list] of [["wz2",.5,-52,1,.16],["wz4",.4,44,.85,-.22],["wreckmid",.15,-36,.9,-.12],["wreckmid",.6,48,1.25,.1],["wz6",.5,-58,1.1,.28],["wreckx",.5,40,.8,.18],["leg1a",.6,58,1,-.15]]){
  const s=vrApAt(n,f);cur=chunkAt(s);
  let lx=lat,p=at(s,lx,0);
  for(let i=0;i<6&&clearHit(p.x,p.y,p.z,22*sc,120,60);i++){lx+=Math.sign(lat)*16;p=at(s,lx,0);}
  if(!clearHit(p.x,p.y,p.z,16*sc,120,60)){
   const deck=p.y-9*sc,keel=deck-2;
   const ridge=spire(p.x,bedY-2,p.z,24*sc,(keel-bedY+2)*1.9);
   ridge.geometry=new T.CylinderGeometry(.75,1,1,9,3);ridge.position.y=(keel+bedY-2)/2;ridge.scale.set(19*sc,keel-bedY+2,30*sc);ridge.rotation.y=-heading(s);
   ship(p.setY(keel),-heading(s)+rng()*.5-.25,sc,list);
  }
 }

 /* ---- polar spaceport: rocket stack, gantry, radomes, station blocks ---- */
 {
  const probe=(s,lat)=>{for(let i=0;i<14;i++){const p=at(s,lat+(lat<0?-1:1)*i*12,0);if(!clearHit(p.x,p.y,p.z,30,600,600))return p;}return null;};
  const sr=vrApAt("leg2z2",.5),spot=probe(sr,64)||probe(sr,-64)||probe(vrApAt("leg1z2",.5),-70);
  if(spot){
   cur=chunkAt(sr);
   const x=spot.x,z=spot.z,base=bedY;
   solid(new T.CylinderGeometry(30,34,8,10),M.concrete,x,base+4,z);
   const rocket=new T.Group();root.add(rocket);rocket.position.set(x,base+8,z);
   const cyl=(r0,r1,h,y,mat,px=0,pz=0)=>addMesh(rocket,new T.CylinderGeometry(r0,r1,h,24),mat,px,y,pz);
   const H=170;
   cyl(7,7,H*.62,H*.31,M.white);cyl(5,7,H*.08,H*.66,M.steel);cyl(5,5,H*.18,H*.79,M.white);cyl(0,5,H*.12,H*.94,M.hull);
   for(const k of [0,1,2,3]){const a=k*PI/2+PI/4;cyl(0,3,8,H*.44+3,M.hull,cos(a)*9.6,sin(a)*9.6);cyl(3,3,H*.44,H*.22,M.white,cos(a)*9.6,sin(a)*9.6);}
   const flame=addMesh(rocket,new T.ConeGeometry(8,60,20,1,true),new T.MeshBasicMaterial({color:0xffb347,transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}),0,-30,0);
   flame.rotation.x=PI;flame.visible=false;
   fx.rocket={o:rocket,y:base+8,flame,lift:0,armed:vrApRange("leg2a").s0};
   for(const dx of [-17,-25])for(const dz of [-4,4])beam(M.hull,V(x+dx,base,z+dz),V(x+dx,base+H*.9,z+dz),1.4);
   for(let y=base+10;y<base+H*.9;y+=14){
    for(const dz of [-4,4]){beam(M.steel,V(x-25,y,z+dz),V(x-17,y+14,z+dz),.6);beam(M.steel,V(x-25,y,z+dz),V(x-17,y,z+dz),.8);}
    beam(M.steel,V(x-17,y,z),V(x-7,y,z),1);
    box3(M.amber,x-25,y,z-4,1,1,1);
   }
  }
  for(const [n,f,lat,h,R] of [["leg1a",.3,-60,34,11],["leg1b",.5,46,62,9],["leg2z4",.5,-56,108,12],["hp2",.5,60,150,9],["leg3z2",.4,-52,170,11],["leg3b",.6,55,196,8],["sky",.62,-70,212,13]]){
   const s=vrApAt(n,f);cur=chunkAt(s);
   const p=probe(s,lat);if(!p)continue;
   box3(M.concrete,p.x,(bedY+h)/2,p.z,R*.9,h-bedY,R*.9,0,9);
   box3(M.station,p.x,h+4,p.z,R*2.4,8,R*2.4,0,11);
   solid(new T.IcosahedronGeometry(R,2),M.white,p.x,h+8+R*.7,p.z);
   box3(M.violet,p.x,h+8+R*1.75,p.z,1.2,2.4,1.2);
   const dish=solid(new T.SphereGeometry(R*.9,18,8,0,TAU,0,PI*.32),M.steel,p.x+R*1.1,h+9+R*.5,p.z);
   dish.rotation.set(PI*.75,rng()*6,0,"YXZ");
  }
 }

 /* ---- aurora gates over the skyway ---- */
 {
  const r=rg("sky"),cols=[0x5dffb0,0x5fefff,0xb48cff,0xff7ad9];
  let i=0;
  for(const s of [r.s0+12,r.s0+430,r.s0+540,r.s0+590,r.s0+640,vrApAt("turnA",.7),vrApAt("cross",.2),vrApAt("cross",.62),vrApAt("cross",.9)]){
   if(vrZoneAt(s))continue;
   cur=chunkAt(s);
   const c=at(s,0,0),o=solid(new T.TorusGeometry(roadHalfWidth(s)+7,.55,8,60),new T.MeshBasicMaterial({color:cols[i++%4],transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false}),c.x,c.y+3,c.z);
   o.rotation.y=-heading(s);fx.rings.push(o);
  }
 }

 /* ---- calving descent: collapsing ice over the deck ---- */
 {
  const r=rg("calve");
  wall(r.s0+200,r.s0+420,30,14,34);
  for(const [f,x] of [[.3,-6],[.52,6],[.68,-5],[.8,5]]){
   const s=lerp(r.s0,r.s1,f);if(vrZoneAt(s))continue;
   cur=chunkAt(s);
   const o=solid(new T.DodecahedronGeometry(2.3,0),M.ice,0,0,0);
   const land=at(s,x,1.5),from=at(s,x*6,46);o.position.copy(from);
   fx.calving.push({o,s,x,land,from,t:0,down:false,hit:-9});
  }
 }

 /* ---- high altitude: aurora veils, weather masts with research pods ---- */
 {
  const veil=canvasTexture(256,256,(c,w,h)=>{
   for(let x=0;x<w;x+=2){
    const u=x/w*TAU,top=34+30*Math.sin(u*3)+18*Math.sin(u*7+1),g=c.createLinearGradient(0,top,0,h);
    const a=.28+.5*Math.abs(Math.sin(u*11)*Math.sin(u*5+.7));
    g.addColorStop(0,"rgba(190,110,255,0)");g.addColorStop(.22,"rgba(150,110,255,"+a*.7+")");g.addColorStop(.55,"rgba(40,255,170,"+a+")");g.addColorStop(1,"rgba(40,255,200,0)");
    c.fillStyle=g;c.fillRect(x,0,2,h);
   }
  });
  veil.wrapS=T.RepeatWrapping;
  const vm=new T.MeshBasicMaterial({map:veil,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,fog:false});
  fx.veil=veil;
  for(const [n,lat,h,from,to] of [["sky",-120,30,0,1],["sky",150,55,.25,1],["cross",-140,40,.1,.75]]){
   const s0=vrApAt(n,from),s1=vrApAt(n,to),pos=[],uv=[],steps=40;
   for(let i=0;i<steps;i++){
    const q=(j)=>{const s=lerp(s0,s1,j/steps),p=at(s,lat+24*sin(j*.55),h+8*sin(j*.35));return[p,p.clone().setY(p.y+62)];};
    const [a,at0]=q(i),[b,bt]=q(i+1);
    for(const v of [a,b,bt,a,bt,at0])pos.push(v.x,v.y,v.z);
    const u=i/9,u2=(i+1)/9;uv.push(u,0,u2,0,u2,1,u,0,u2,1,u,1);
   }
   const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
   cur=chunkAt((s0+s1)/2);addMesh(root,g,vm);
  }
  let i=0;
  for(let s=vrApAt("leg2a",0);s<vrApAt("cross",1);s+=170){
   const k=i++%2?1:-1,base=at(s,0,0),p=at(s,k*(27+(i%3)*9),0);
   if(clearHit(p.x,p.y,p.z,12,400,400))continue;
   cur=chunkAt(s);
   const top=base.y+13+(i%4)*5,a=-heading(s);
   box3(M.concrete,p.x,(bedY+top)/2,p.z,4,top-bedY,4,a,9);
   box3(M.station,p.x,top+3,p.z,11,6,11,a,9);box3(M.snow,p.x,top+6.3,p.z,12,.7,12,a);
   box3(M.cyan,p.x,top-.4,p.z,11.4,.5,11.4,a);
   box3(M.steel,p.x,top+14,p.z,.7,15,.7,a,4);box3(M.amber,p.x,top+22,p.z,1.3,1.3,1.3,a);
  }
 }

 /* ---- flush batches ---- */
 for(const c of fx.chunks){
  for(const [mat,b] of c.batches){
   const g=new T.BufferGeometry();
   g.setAttribute("position",new T.Float32BufferAttribute(b.p,3));
   g.setAttribute("uv",new T.Float32BufferAttribute(b.uv,2));
   g.computeVertexNormals();g.computeBoundingSphere();
   const o=addMesh(c.group,g,mat);o.receiveShadow=mat===M.road;
  }
  c.batches=null;
 }
 /* moving traffic on the surrounding highways */
 const count=fx.traffic.length;
 if(count){
  fx.body=new T.InstancedMesh(new T.BoxGeometry(),std({roughness:.35,metalness:.45,emissive:0x101820}),count);
  fx.lamps=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:0xfff2c8,toneMapped:false}),count);
  const col=new T.Color();
  fx.traffic.forEach((m,i)=>fx.body.setColorAt(i,col.set(m.color)));
  fx.body.frustumCulled=false;fx.lamps.frustumCulled=false;root.add(fx.body,fx.lamps);
 }
}

/* ------------------------------ RUNTIME -------------------------------- */
const vrApDummy=new T.Object3D();
let vrApLast=0;
function vrApLighting(){
 if(trackIndex!==VR_AP_INDEX||!VR_AP||!vrAp||!vrAp.root.parent)return;
 const under=camera.position.y<VR_AP.bedY-1.5;
 const s=state==="preview"?preview.s:player?player.s:0;
 const far=vrApD(s)>=0?1:0;
 if(camera.far!==1500){camera.far=1500;camera.updateProjectionMatrix();}
 if(far)scene.fog.density*=.52;
 if(under){
  scene.fog.color.setHex(0x0a4058);scene.fog.density=.0062;
  hemi.color.setHex(0x8fe6ff);hemi.groundColor.setHex(0x123650);hemi.intensity=1.5;
  sun.intensity=.9;sun.color.setHex(0x9fefff);
 }
 if(vrAp.dome){vrAp.dome.visible=under;vrAp.dome.position.copy(camera.position);}
 for(const o of VR_AP.sheets||[])o.visible=!under;
 sky.visible=!under;
}
function vrApAnimate(){
 const fx=vrAp;
 if(trackIndex!==VR_AP_INDEX||!fx||!fx.root.parent)return;
 const now=performance.now(),dt=min(.05,(now-vrApLast)/1000);vrApLast=now;
 const t=fx.time+=dt,cam=camera.position;
 for(const c of fx.chunks)c.group.visible=Math.hypot(c.mid.x-cam.x,c.mid.z-cam.z)<(softwareGL?620:900);
 if(fx.body){
  fx.traffic.forEach((m,i)=>{
   const n=m.pts.length-1;
   m.u=mod(m.u+m.v*dt,n);
   const j=Math.min(n-1,Math.floor(m.u)),a=m.pts[j],b=m.pts[j+1],k=m.u-j;
   const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)||1,sg=m.v<0?-1:1;
   const x=a.x+dx*k-dz/d*m.lane,y=a.y+(b.y-a.y)*k,z=a.z+dz*k+dx/d*m.lane;
   vrApDummy.rotation.set(0,Math.atan2(dx*sg,dz*sg),0);
   vrApDummy.position.set(x,y+1.25,z);vrApDummy.scale.set(2.6,2.2,6.4);vrApDummy.updateMatrix();
   fx.body.setMatrixAt(i,vrApDummy.matrix);
   vrApDummy.position.set(x+dx/d*sg*3.25,y+1,z+dz/d*sg*3.25);vrApDummy.scale.set(2.2,.3,.12);vrApDummy.updateMatrix();
   fx.lamps.setMatrixAt(i,vrApDummy.matrix);
  });
  fx.body.instanceMatrix.needsUpdate=true;fx.lamps.instanceMatrix.needsUpdate=true;
 }
 for(const w of fx.whales){
  const a=t*.12+w.ph;
  w.g.position.copy(w.base).addScaledVector(w.dir,Math.sin(a)*5);w.g.position.y+=Math.sin(a*1.7)*2.5;
  w.g.rotation.y=w.a+Math.sin(a)*.35;w.fluke.position.y=Math.sin(t*1.6+w.ph)*1.1;
 }
 if(fx.veil)fx.veil.offset.x=t*.012;
 fx.rings.forEach((o,i)=>{o.scale.setScalar(1+.035*Math.sin(t*3+i));o.material.opacity=.7+.28*Math.sin(t*2+i*1.4);});
 /* ice breaks loose as the player approaches, then lies on the deck */
 for(const c of fx.calving){
  const ahead=player?vrWrapDelta(c.s,player.s,track.length):1e9;
  if(ahead<170&&ahead>-30)c.t=min(1,c.t+dt/1.3);else if(ahead<-80||ahead>400)c.t=0;
  c.down=c.t>=1;
  c.o.position.lerpVectors(c.from,c.land,c.t*c.t);
  c.o.rotation.set(c.t*5,c.t*3,0);
 }
 const R=fx.rocket;
 if(R&&player){
  const d=vrApD(player.s),start=R.armed-VR_AP.A;
  if(d>start&&d<start+1500)R.lift+=dt;else R.lift=0;
  const up=max(0,R.lift-1.5);
  R.o.position.y=R.y+up*up*2.4;R.flame.visible=R.lift>0;
  R.flame.scale.set(1+.15*Math.sin(t*37),1+.2*Math.sin(t*51),1+.15*Math.sin(t*29));
  R.o.visible=R.o.position.y<R.y+900;
 }
 fx.motes.position.set(cam.x,cam.y-16,cam.z);
 fx.motes.visible=cam.y<VR_AP.bedY-1.5||!!(player&&vrApD(player.s)<0);
 const a=fx.motes.geometry.attributes.position,rise=cam.y<VR_AP.bedY-1.5?1.4:-3;
 for(let i=0;i<a.count;i++){let y=a.getY(i)+dt*rise*(1+(i%5)*.2);if(y<0)y+=40;if(y>40)y-=40;a.setY(i,y);}
 a.needsUpdate=true;
 const district=state==="race"&&player?vrApDistrict(player.s):null;
 if(district&&district!==fx.district)announce(district,1.4,"#9fe8ff");
 fx.district=district;
}
