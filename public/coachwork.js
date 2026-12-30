// Ferrari 458 Italia mesh by vicent091036, via three.js. See model-credits.txt.
// Second base body: Khronos "CarConcept" (CC BY 4.0), converted by tools/build_concept_car.cjs.
export async function loadGT(T,lite=false){
 const [gt,concept]=await Promise.all([
  loadMesh(T,lite==="rift"?"gt-rift":lite?"gt-lite":"gt"),
  loadMesh(T,lite?"concept-lite":"concept")
 ]);
 gt.concept=concept;
 return gt;
}
async function loadMesh(T,path){
 const [parts,data]=await (parent.voltLoadCar?.(path)??Promise.all([
  fetch(path+'.json').then(r=>r.json()),
  fetch(path+'.bin').then(res=>new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
 ]));
 let at=0;
 return parts.map(([name,axle,count,n])=>{
  const packed=new Int16Array(data,at,count*6),xyz=new Float32Array(count*3),normal=new Int16Array(count*3);
  for(let i=0;i<count;i++)for(let j=0;j<3;j++){
   xyz[i*3+j]=packed[i*6+j]/12000;normal[i*3+j]=packed[i*6+j+3];
  }
  at+=count*12;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(xyz,3));g.setAttribute('normal',new T.BufferAttribute(normal,3,true));
  g.setIndex(new T.BufferAttribute(new Uint32Array(data,at,n),1));at+=n*4;
  g.userData.sharedGT=true;
  return {name,axle,g};
 });
}
// Individual body envelopes: width, length, greenhouse rise, tail lift, wheel finish.
const shapes={
 0:[1.045,1,0,0,0x35363b],
 1:[1.036,1.014,-.056,.044,0xa9aeb6],
 2:[1.117,1.118,-.144,.032,0x2a2d31],
 8:[1.083,1.06,-.104,-.041,0x9cbacb],
 12:[1.073,1.042,.012,.029,0xba7640],
 16:[1,1,0,0,0x8c939b],
 17:[1.105,1.065,-.059,0,0xd7a464]
};
// Race builds for the rest of the garage. Every one is a full scanned-quality body
// (doors, glass, cabin, brakes) reshaped and fitted with its own aero package.
// w/l: width & length, rise: greenhouse, lift: tail, nose: front height,
// deck: rear-deck volume, ride: ride height, wheel: wheel diameter.
const builds={
 3: {base:'concept',w:.99,l:.91,rise:.045,deck:.1,rim:0xd9dde2,wing:'roof',splitter:1,stripe:0x101216,number:'27'},
 4: {base:'concept',w:1.08,l:1.06,rise:.06,nose:.09,ride:.035,wheel:1.07,rim:0x1b1d22,wing:'duck',splitter:1,hoodScoop:1,stripe:0xf4f4f0,wide:1,number:'88'},
 5: {base:'gt',w:1.09,l:.99,rise:.04,ride:.11,wheel:1.14,rim:0xc9a15a,wing:'duck',lightPod:1,roofScoop:1,flaps:1,stripe:0xffffff,number:'42'},
 6: {base:'concept',w:1.04,l:1.09,rise:-.03,nose:.04,lift:.03,rim:0x8b9098,wing:'duck',splitter:1,hoodScoop:1,stripe:0xf4f4f0,wide:1,number:'68'},
 7: {base:'concept',w:.99,l:1.1,rise:-.1,nose:-.05,rim:0x17181c,wing:'formula',fin:1,stripe:0xf4f4f0,number:'1'},
 9: {base:'gt',w:1.02,l:.98,rise:-.025,lift:.02,rim:0xe8eaee,wing:'gt',splitter:1,canards:1,stripe:0x14161a,number:'86'},
 10:{base:'concept',w:1.03,l:.98,rise:.025,ride:.075,wheel:1.08,rim:0xf1f1ee,wing:'gt',lightPod:1,roofScoop:1,flaps:1,stripe:0xffd21f,number:'5'},
 11:{base:'gt',w:1.1,l:.95,rise:.075,ride:.17,wheel:1.22,rim:0x25272c,wing:'none',lightBar:1,hoodScoop:1,flaps:1,stripe:0x14161a,number:'311'},
 13:{base:'gt',w:1.03,l:1.02,rise:-.13,nose:-.02,rim:0xd8bd8a,wing:'none',splitter:1,stripe:0xf4f4f0,number:'9'},
 14:{base:'concept',w:1.11,l:1.13,rise:-.125,nose:-.065,rim:0x101114,wing:'swan',splitter:1,canards:1,fin:1,stripe:0x25e6ff,number:'99'},
 15:{base:'concept',w:1.11,l:1.15,rise:-.11,nose:-.07,deck:.035,rim:0x8ff3ff,wing:'swan',splitter:1,fin:1,glow:0x35f4ff,number:'01'},
 18:{base:'concept',w:1.09,l:1.0,rise:.055,ride:.13,wheel:1.17,rim:0xe2b04a,wing:'gt',lightPod:1,flaps:1,stripe:0xffffff,number:'74'},
 19:{base:'concept',w:1.13,l:1.12,rise:-.085,nose:-.045,lift:.025,rim:0xd7a464,wing:'swan',splitter:1,canards:1,stripe:0xd7a464,number:'12'}
};
// Merged rival panels are identical for every car of one slot, so share them.
const rivalMeshes=new WeakMap();
export function supportsGT(slot){return Object.hasOwn(shapes,slot)||Object.hasOwn(builds,slot)}
export function installGT(c,parts,T,index,material,envMap,addMesh,box,mergeParts,opts){
 const {body,paint,chassis,wheels,lights,flames,plateMat}=c;
 const build=builds[index],concept=build?.base==='concept';
 if(concept)parts=parts.concept;
 const sprint=index===16, evo=index===17;
 const [width,length,rise,lift,rimColor]=build?[build.w,build.l,build.rise||0,build.lift||0,build.rim]:shapes[index];
 const nose=build?.nose||0,deck=build?.deck||0,ride=build?.ride||0,wheelScale=build?.wheel||1;
 const vortex=index===1,zenith=index===2,electric=index===8,club=index===12;
 body.scale.set(width,1,length);
 // Warp every panel and its trim together, preserving tire radius and axle height.
 function profile(x,y,z){
  const roof=T.MathUtils.smoothstep(y,.82,1.25);
  const tail=T.MathUtils.smoothstep(z,1.39,2.26)*T.MathUtils.smoothstep(y,.45,.9);
  const front=1-T.MathUtils.smoothstep(z,-2.0,-.75);
  const hatch=Math.exp(-Math.pow((z-1.25)/.55,2))*T.MathUtils.smoothstep(y,.6,1);
  return y+rise*roof+lift*tail+nose*front*T.MathUtils.smoothstep(y,.3,.7)+deck*hatch+ride;
 }
 function sculpt(base){
  if(!rise&&!lift&&!nose&&!deck&&!ride)return base;
  const geom=base.clone(),v=geom.attributes.position;
  geom.userData={sharedGT:false};
  for(let i=0;i<v.count;i++)v.setY(i,profile(v.getX(i),v.getY(i),v.getZ(i)));
  if(Math.abs(nose)+Math.abs(rise)+Math.abs(deck)>.05)geom.computeVertexNormals();
  return geom;
 }
 for(const child of [...body.children]){body.remove(child);child.geometry.dispose()}
 for(const w of wheels)chassis.remove(w.pivot);
 wheels.length=0;
 const extras=[];
 const finish=(color,metalness,roughness,opts={})=>{
  const mat=new T.MeshStandardMaterial({color,metalness,roughness,envMap,...opts});extras.push(mat);return mat;
 };
 const trim=finish(0x14161a,.36,.37),chrome=finish(0xc8d1dd,.95,.18),rubber=finish(0x131314,.02,.8),
 lens=finish(0x780002,.28,.17,{emissive:0xff0501,emissiveIntensity:.75}),
 glass=finish(0x253640,.22,.075,{transparent:true,opacity:.26,depthWrite:false}),
 rim=finish(rimColor,.84,.22),
 rotor=finish(0x52545a,.75,.45), gold=finish(0xffb401,.31,.22);
 // Procedural titanium mesh grille (position-space shader — no UVs required, anti-aliased at distance).
 const grille=new T.MeshStandardMaterial({color:0x3d434d,metalness:.68,roughness:.36,envMap});
 extras.push(grille);
 grille.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader
   .replace('#include <common>','#include <common>\nvarying vec3 vGPos;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvGPos=position;');
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>','#include <common>\nvarying vec3 vGPos;')
   .replace('#include <map_fragment>',`#include <map_fragment>
    float gx=vGPos.x*52.,gy=vGPos.y*52.;
    float gw=fwidth(gx)+fwidth(gy);
    float gm=max(abs(fract(gx)-.5),abs(fract(gy)-.5));
    float bar=mix(smoothstep(.28,.46,gm),0.55,clamp(gw*.9,0.,1.));
    diffuseColor.rgb*=(0.42+1.15*bar);`);
 };
 const mats={body:paint,chrome,metal:chrome,lights_red:lens,brakes:lens,glass,lights:material.head,leds:material.head,interior_light:grille,interior_dark:rubber,leather:rubber,grills:grille,yellow_trim:gold,centre:gold,tire:rubber,brake:rotor,nuts:chrome,wheel:rim};
 const rival=!!(opts&&opts.rival);
 const pivots=new Map();
 // The steering centre and seat back are part of the imported geometry.
 c.gtSeat=concept
  // The concept cabin has a central driving position.
  ?{eye:new T.Vector3(0,.94+rise+ride,.05*length),hub:new T.Vector3(0,.66+ride,-.62*length),rise,panels:[]}
  :{eye:new T.Vector3(-.346*width,1.016+rise+ride,.107*length),
  hub:new T.Vector3(-.346*width,.799+ride,-.35*length),rise,panels:[]};
 const paint2=finish(0x0c0d10,.55,.28),rimDark=finish(0x121316,.7,.35);
 Object.assign(mats,{paint2,rim_dark:rimDark,rim,caliper:material.caliper,
  interior_dark:rubber,carpet:rubber});
 const buckets=new Map();
 for(const {name,axle,g} of parts){
  let target=body;
  if(axle){
   const [x,y,z]=axle,key=Math.sign(x)+':'+Math.sign(z);
   if(!pivots.has(key)){
    const pivot=new T.Group(),wheel=new T.Group();pivot.position.set(x*width,y*wheelScale,z*length);pivot.scale.x=width;
    wheel.scale.set(1,wheelScale,wheelScale);
    chassis.add(pivot);pivot.add(wheel);pivots.set(key,wheel);wheels.push({pivot,wheel,front:z<0});
    if(!concept){
     const caliper=addMesh(pivot,new T.CapsuleGeometry(.045,.105,5,12),material.caliper,Math.sign(x)*.06,0,z<0?.17:-.17);
     caliper.scale.x=.6;
    }
   }
   target=pivots.get(key);
  }
  const mat=name.startsWith('rim')?rim:mats[name]||trim;
  if(!rival){
   const mesh=addMesh(target,axle?g:sculpt(g),mat);
   if(!axle) c.gtSeat.panels.push({name,mesh});
   mesh.castShadow=name==='body'||name==='tire';mesh.receiveShadow=true;
  }else{
   const geom=axle?g:sculpt(g);
   const bkey=target.uuid+'|'+mat.uuid+'|'+(name==='body');
   if(!buckets.has(bkey))buckets.set(bkey,{target,mat,cast:name==='body',items:[]});
   buckets.get(bkey).items.push({geom,source:g,name});
  }
 }
 // Rivals: merge static & wheel meshes by material to cut draw calls while keeping every part intact.
 // Exact indexed merge (positions/normals unchanged 1:1 — no decimation artifacts).
 if(!rivalMeshes.has(parts))rivalMeshes.set(parts,new Map());
 const shared=rivalMeshes.get(parts);
 let bucketAt=0;
 for(const b of buckets.values()){
  const sharedKey=index+':'+bucketAt++,hit=shared.get(sharedKey);
  if(hit){
   for(const it of b.items)if(it.geom!==it.source)it.geom.dispose();
   const mesh=new T.Mesh(hit,b.mat);mesh.castShadow=b.cast;mesh.receiveShadow=true;b.target.add(mesh);continue;
  }
  let vCount=0,idxCount=0;
  for(const it of b.items){vCount+=it.geom.attributes.position.count;idxCount+=it.geom.index?it.geom.index.count:it.geom.attributes.position.count;}
  const pos=new Float32Array(vCount*3),nor=new Float32Array(vCount*3),idx=new Uint32Array(idxCount);
  let vo=0,io=0;
  for(const it of b.items){
   const gg=it.geom,p=gg.attributes.position,n=gg.attributes.normal,ix=gg.index;
   for(let i=0;i<p.count;i++){pos[(vo+i)*3]=p.getX(i);pos[(vo+i)*3+1]=p.getY(i);pos[(vo+i)*3+2]=p.getZ(i);nor[(vo+i)*3]=n.getX(i);nor[(vo+i)*3+1]=n.getY(i);nor[(vo+i)*3+2]=n.getZ(i);}
   if(ix){for(let i=0;i<ix.count;i++)idx[io+i]=ix.getX(i)+vo;}else{for(let i=0;i<p.count;i++)idx[io+i]=vo+i;}
   vo+=p.count;io+=ix?ix.count:p.count;
   if(gg!==it.source)gg.dispose();
  }
  const mg=new T.BufferGeometry();
  mg.setAttribute('position',new T.BufferAttribute(pos,3));
  mg.setAttribute('normal',new T.BufferAttribute(nor,3));
  mg.setIndex(new T.BufferAttribute(idx,1));
  mg.userData.sharedGT=true;shared.set(sharedKey,mg);
  const mesh=new T.Mesh(mg,b.mat);mesh.castShadow=b.cast;mesh.receiveShadow=true;b.target.add(mesh);
 }
 const aero=new T.Group(),carbon=material.carbon;
 if(build){fitBuild(T,c,build,buckets,aero,{body,paint,carbon,trim,lens,gold,chrome,rubber,finish,addMesh,box});}
 const rail=(points,r,mat)=>{
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  addMesh(aero,new T.TubeGeometry(curve,44,r,8,false),mat);
 };
 if(!sprint&&!build){
  const y=evo?1.32:club?1.37:zenith?1.165:vortex?1.06:electric?1.01:1.22,w=evo?1.08:club?1.14:vortex?.855:electric?.785:1.015;
  for(const s of [-1,1]){
   box(aero,carbon,s*.44,(y+.88)/2,1.97,.038,y-.84,.145).rotation.x=.38;
   if(!electric&&!vortex)box(aero,club?paint:carbon,s*w,y,2.04,.02,club?.222:.147,.36).rotation.x=-.16;
   if(zenith||club){
    for(let j=0;j<3;j++)box(aero,carbon,s*.863,.79-j*.014,-1.065+j*.071,.13,.024,.036).rotation.z=-s*.19;
    box(aero,carbon,s*.724,.163,-1.91,.32,.047,.34).rotation.y=-s*.51;
   }
   if(electric){
    for(const [x,z] of [[.97,1.496],[.978,-1.155]]){
     const cover=addMesh(aero,new T.CylinderGeometry(.208,.222,.01,48),trim,s*x,.359,z);
     cover.rotation.z=Math.PI/2;
     addMesh(aero,new T.TorusGeometry(.217,.006,6,60),material.cyan,s*(x+.008),.359,z).rotation.y=Math.PI/2;
    }
   }
   box(aero,carbon,s*.933,.157,.12,.112,.047,1.99);
   box(aero,evo?gold:paint,s*.982,.163,.12,.02,.015,1.99);
   for(let j=0;j<3;j++)box(aero,carbon,s*(.39+j*.135),.182,1.995,.018,.11,.35).rotation.x=-.07;
  }
  box(aero,carbon,0,.138,1.94,1.32,.016,.26).rotation.x=-.05;
  box(aero,vortex?paint:carbon,0,y,2.032,w*2,.039,.275).rotation.x=-.115;
  box(aero,evo?gold:paint,0,y+.024,2.168,w*2,.013,.016);
  if(evo||club)box(aero,carbon,0,y-.083,2.052,w*2,.02,.2).rotation.x=-.22;
  if(!vortex&&!electric)for(let i=0;i<(evo?8:4);i++){
   const z=.71+.13*i;
   box(aero,carbon,0,profile(0,1.15-.026*i,z),z,.96-.028*i,.022,.096).rotation.x=.12;
  }
  if(electric||zenith||club){
   const h=profile(0,.864,2.16);
   const path=[[-.762,h,2.16],[-.547,h+.016,2.213],[0,h+.018,2.243],[.547,h+.016,2.213],[.762,h,2.16]];
   rail(path,.031,trim);rail(path.map(([x,y,z])=>[x,y,z+.025]),.012,lens);
   if(zenith)rail(path.map(([x,y,z])=>[x,y-.041,z+.015]),.008,lens);
  }
  if(zenith){
   const fin=addMesh(aero,new T.SphereGeometry(1,36,18),paint,0,.974,1.27);
   fin.scale.set(.024,.136,.846);fin.rotation.x=.061;
  }
  if(club){
   const scoop=addMesh(aero,new T.SphereGeometry(1,32,14),carbon,0,1.24,.308);
   scoop.scale.set(.224,.087,.423);
  }
 }
 mergeParts(aero);while(aero.children.length)body.add(aero.children[0]);
 const tailZ=c.tailZ??2.258/length;
 const plateZ=c.tailZ!==undefined?tailZ+.008:2.258;
 addMesh(body,new T.BoxGeometry(.41,.128,.012),chrome,0,(concept?.53:.494)+ride,plateZ);
 addMesh(body,new T.PlaneGeometry(.386,.11),plateMat,0,(concept?.53:.494)+ride,plateZ+.014);
 for(let i=0;i<lights.length;i++){
  const s=i?1:-1;
  if(concept)lights[i].position.set(s*.52*width,profile(0,.93,1.82),1.84*length);
  else lights[i].position.set(s*.761*width,profile(0,.867,2.162),2.162*length);
  flames[i].position.set(s*.137*width,.26+ride,(concept?2.12:2.27)*length);
 }
 c.extras=extras;c.lens=lens;
}

// Highest painted / glazed surface near (x,z), in body space. Lets every aero part
// sit on the actual bodywork of whichever base shell and proportions it uses.
function surfaceProbe(meshes){
 const cell=.09,grid=new Map();
 let zMin=1e9,zMax=-1e9,half=0;
 for(const g of meshes){
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=Math.round(x/cell)+','+Math.round(z/cell);
   if(!(grid.get(k)>=y))grid.set(k,y);
   zMin=Math.min(zMin,z);zMax=Math.max(zMax,z);if(y<.75)half=Math.max(half,Math.abs(x));
  }
 }
 const top=(x,z)=>{
  let y=-1;
  for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const v=grid.get((Math.round(x/cell)+i)+','+(Math.round(z/cell)+j));if(v>y)y=v;}
  return y<0?.6:y;
 };
 return {top,zMin,zMax,half};
}
// Cut the body triangles that fall inside a slab and lift them off the paint, so
// stripes and number panels follow every crease of the real panel.
function decal(T,geoms,planes,keep,uvOf){
 const pos=[],nor=[],uv=[];
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3(),e=new T.Vector3();
 for(const g of geoms){
  const p=g.attributes.position,ix=g.index;
  for(let t=0;t<ix.count;t+=3){
   a.fromBufferAttribute(p,ix.getX(t));b.fromBufferAttribute(p,ix.getX(t+1));c.fromBufferAttribute(p,ix.getX(t+2));
   n.subVectors(c,b).cross(e.subVectors(a,b)).normalize();
   if(!keep(n,a))continue;
   let poly=[a.toArray(),b.toArray(),c.toArray()];
   for(const [axis,limit,sign] of planes){
    const next=[];
    for(let i=0;i<poly.length;i++){
     const u=poly[i],v=poly[(i+1)%poly.length],du=(u[axis]-limit)*sign,dv=(v[axis]-limit)*sign;
     if(du>=0)next.push(u);
     if(du*dv<0){const k=du/(du-dv);next.push(u.map((q,j)=>q+(v[j]-q)*k));}
    }
    poly=next;if(!poly.length)break;
   }
   for(let i=1;i+1<poly.length;i++)for(const q of [poly[0],poly[i],poly[i+1]]){
    pos.push(q[0]+n.x*.004,q[1]+n.y*.004,q[2]+n.z*.004);nor.push(n.x,n.y,n.z);
    if(uvOf)uv.push(...uvOf(q));else uv.push(0,0);
   }
  }
 }
 const out=new T.BufferGeometry();
 out.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 out.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
 out.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 return out;
}
const numberMaps=new Map();
function numberMap(T,number){
 if(!numberMaps.has(number)){
  const cv=document.createElement('canvas');cv.width=cv.height=256;
  const g=cv.getContext('2d');
  g.fillStyle='#f6f6f2';g.beginPath();g.arc(128,128,124,0,Math.PI*2);g.fill();
  g.fillStyle='#0b0d10';g.textAlign='center';g.textBaseline='middle';
  g.font=`italic 900 ${number.length>2?104:number.length>1?142:176}px Arial Narrow, Arial`;
  g.fillText(number,122,124);
  g.font='900 25px Arial';g.fillText('VOLT RUSH',128,218);
  const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;numberMaps.set(number,t);
 }
 return numberMaps.get(number);
}
function fitBuild(T,c,build,buckets,aero,o){
 const {body,paint,carbon,trim,lens,chrome,rubber,finish,addMesh,box}=o;
 // Body-space geometry, from the live meshes (player) or pending rival buckets.
 const collect=()=>{
  const list=[];
  if(buckets.size)for(const b of buckets.values()){if(b.target===body)for(const it of b.items)list.push({g:it.geom,name:it.name});}
  else for(const {name,mesh} of c.gtSeat.panels)list.push({g:mesh.geometry,name});
  return list;
 };
 const all=collect();
 const shell=all.filter(p=>p.name==='body'||p.name==='paint2').map(p=>p.g);
 const probe=surfaceProbe(all.filter(p=>['body','paint2','glass'].includes(p.name)).map(p=>p.g));
 const {top,zMin,zMax,half}=probe;
 const sx=body.scale.x,sz=body.scale.z;
 c.tailZ=zMax;
 const decals=(geom,mat)=>{const m=addMesh(body,geom,mat);m.renderOrder=1;return m;};
 const offset={polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:T.DoubleSide};
 if(build.stripe!==undefined){
  const mat=finish(build.stripe,.3,.25,offset);
  const [inner,outer]=build.wide?[.07,.34]:[.09,.2];
  for(const s of [-1,1]){
   const lo=Math.min(s*inner,s*outer),hi=Math.max(s*inner,s*outer);
   decals(decal(T,shell,[[0,lo,1],[0,hi,-1]],(n,a)=>n.y>.35&&a.y>.4),mat);
  }
 }
 // Door numbers on both flanks.
 const nm=finish(0xffffff,0,.42,{map:numberMap(T,build.number),transparent:false,alphaTest:.5,...offset});
 const ny=.54+(build.ride||0),nz=.12,r=.2;
 for(const s of [-1,1]){
  decals(decal(T,shell,[[2,nz-r/sz,1],[2,nz+r/sz,-1],[1,ny-r,1],[1,ny+r,-1]],(n,a)=>n.x*s>.55&&a.x*s>.6,
   q=>[.5-s*(q[2]-nz)*sz/(2*r),.5+(q[1]-ny)/(2*r)]),nm);
 }
 const lamp=finish(0xfff6d8,.1,.2,{emissive:0xfff0c0,emissiveIntensity:1.6});
 const ride=build.ride||0;
 const rail=(points,radius,mat)=>addMesh(aero,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),24,radius,8,false),mat);
 // A wing element drawn as a true aerofoil section rather than a flat plank.
 const foil=(span,chord,mat,y,z,tilt=-.12)=>{
  const s=new T.Shape();
  s.moveTo(-chord/2,0);s.quadraticCurveTo(-chord*.3,chord*.14,chord/2,chord*.02);s.quadraticCurveTo(-chord*.2,-chord*.03,-chord/2,0);
  const g=new T.ExtrudeGeometry(s,{depth:span,bevelEnabled:false,curveSegments:10});
  g.rotateY(-Math.PI/2);g.translate(span/2,0,0);
  const m=addMesh(aero,g,mat,0,y,z);m.rotation.x=tilt;return m;
 };
 const W=half||.9,rear=zMax-.2,deckY=top(.45,rear);
 if(build.wing==='duck'){
  foil(W*1.55,.3,paint,top(0,zMax-.16)+.045,zMax-.15,-.3);
 }else if(build.wing==='roof'){
  let zr=zMax-.9;const roofY=top(0,.55);
  while(zr>.5&&top(0,zr)<roofY-.09)zr-=.05;
  foil(W*1.25,.36,paint,top(0,zr)+.07,zr+.08,-.18);
  for(const s of [-1,1])box(aero,carbon,s*W*.45,top(s*W*.45,zr)+.025,zr,.035,.09,.16);
 }else if(build.wing==='gt'||build.wing==='swan'||build.wing==='formula'){
  const swan=build.wing==='swan',formula=build.wing==='formula';
  const y=deckY+(formula?.36:swan?.3:.27),span=W*(formula?1.7:2.02),z=zMax-.08;
  foil(span,.34,carbon,y,z);
  if(formula)foil(span,.2,paint,y+.11,z+.13,-.34);
  for(const s of [-1,1]){
   box(aero,carbon,s*span/2,y+(formula?.02:0),z+.02,.022,formula?.34:.2,.46);
   box(aero,paint,s*span/2+s*.012,y+(formula?.14:.07),z+.04,.008,.035,.4);
   const x=s*.46,base=top(x,rear-.08);
   if(swan)rail([[x,base-.03,rear-.2],[x,y+.11,rear-.04],[x,y+.1,z-.02],[x,y+.035,z]],.022,carbon);
   else box(aero,carbon,x,(base+y)/2,z-.08,.038,Math.max(.08,y-base+.06),.13).rotation.x=.3;
  }
  box(aero,lens,0,y+.005,z+.18,.5,.018,.016);
 }
 if(build.splitter){
  box(aero,carbon,0,.14+ride,zMin+.17,W*1.78,.028,.42);
  for(const s of [-1,1])box(aero,carbon,s*W*.87,.18+ride,zMin+.25,.02,.1,.24);
 }
 if(build.wing==='formula'){
  foil(W*2.12,.34,carbon,.17,zMin+.04,.1);
  foil(W*2.12,.18,paint,.25,zMin+.17,.3);
  for(const s of [-1,1]){
   box(aero,paint,s*W*1.06,.24,zMin+.1,.025,.22,.48);
   box(aero,carbon,s*.2,.21,zMin+.12,.035,.1,.3);
  }
 }
 if(build.canards)for(const s of [-1,1])for(const [dy,dz] of [[0,0],[.13,.1]]){
  const fin=box(aero,carbon,s*(W*.92),.34+dy+ride,zMin+.42+dz,.24,.018,.2);fin.rotation.set(.22,s*.45,-s*.2);
 }
 // Side skirts and rear diffuser fins, common to every race build.
 for(const s of [-1,1]){
  box(aero,carbon,s*(W-.02),.15+ride,.14,.11,.05,1.75);
  for(let j=0;j<3;j++)box(aero,carbon,s*(.2+j*.17),.2+ride,zMax-.2,.016,.13,.32);
 }
 if(build.hoodScoop){
  const z=zMin+1.05,y=top(0,z);
  const sc=addMesh(aero,new T.CylinderGeometry(.16,.25,.46,20,1,false,Math.PI/2,Math.PI),paint,0,y-.012,z);
  sc.rotation.x=Math.PI/2;sc.scale.z=.48;
  box(aero,rubber,0,y+.028,z-.232,.25,.052,.012);
 }
 if(build.roofScoop){
  const z=.42,y=top(0,z);
  const sc=addMesh(aero,new T.SphereGeometry(1,24,14),carbon,0,y+.035,z);sc.scale.set(.2,.095,.34);
  box(aero,rubber,0,y+.055,z-.3,.24,.06,.06);
 }
 if(build.lightPod){
  const z=zMin+.5,y=Math.max(top(.25,z),top(0,z))+.085;
  box(aero,carbon,0,y-.06,z+.04,1.02,.045,.08);
  for(const x of [-.39,-.13,.13,.39]){
   const h=addMesh(aero,new T.CylinderGeometry(.11,.095,.11,22),rubber,x,y+.015,z+.02);h.rotation.x=Math.PI/2;
   const l=addMesh(aero,new T.CircleGeometry(.092,22),lamp,x,y+.015,z-.038);l.rotation.y=Math.PI;
  }
 }
 if(build.lightBar){
  const z=-.1,y=top(.4,z)+.06;
  box(aero,carbon,0,y,z,1.08,.075,.1);
  for(let i=-4;i<=4;i++)box(aero,lamp,i*.118,y,z-.055,.082,.047,.012);
  for(const s of [-1,1]){
   rail([[s*.56,top(s*.56,-.55),-.55],[s*.58,y,-.08],[s*.58,y+.02,.55],[s*.56,top(s*.56,1.15),1.15]],.03,carbon);
  }
  rail([[-.58,y+.02,.55],[0,y+.05,.55],[.58,y+.02,.55]],.03,carbon);
 }
 if(build.flaps)for(const s of [-1,1])for(const z of [-.82,1.86]){
  box(aero,rubber,s*(W-.1),.24+ride*.4,z,.27,.3,.022);
  box(aero,chrome,s*(W-.1),.2+ride*.4,z+.014,.17,.035,.008);
 }
 if(build.fin){
  const z0=.45,z1=zMax-.12,s=new T.Shape();
  s.moveTo(z0,top(0,z0)-.03);s.lineTo(z1,top(0,z1)-.03);s.lineTo(z1-.02,top(0,z1)+.29);s.quadraticCurveTo((z0+z1)/2,top(0,z0)+.02,z0,top(0,z0)-.03);
  const g=new T.ExtrudeGeometry(s,{depth:.024,bevelEnabled:false});g.rotateY(-Math.PI/2);g.translate(.012,0,0);
  addMesh(aero,g,paint);
 }
 if(build.glow){
  const mat=finish(build.glow,.2,.2,{emissive:build.glow,emissiveIntensity:2.2});
  for(const s of [-1,1])box(aero,mat,s*(W+.035),.185,.14,.014,.022,1.7);
  box(aero,mat,0,.155,zMin+.02,W*1.5,.016,.016);
 }
}
