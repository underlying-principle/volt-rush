// Ferrari 458 Italia mesh by vicent091036, via three.js. See model-credits.txt.
export async function loadGT(T,lite=false){
 const path=lite==="rift"?"gt-rift":lite?"gt-lite":"gt";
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
export function supportsGT(slot){return Object.hasOwn(shapes,slot)}
export function installGT(c,parts,T,index,material,envMap,addMesh,box,mergeParts,opts){
 const {body,paint,chassis,wheels,lights,flames,plateMat}=c;
 const sprint=index===16, evo=index===17;
 const [width,length,rise,lift,rimColor]=shapes[index];
 const vortex=index===1,zenith=index===2,electric=index===8,club=index===12;
 body.scale.set(width,1,length);
 // Warp every panel and its trim together, preserving tire radius and axle height.
 function profile(x,y,z){
  const roof=T.MathUtils.smoothstep(y,.82,1.25);
  const tail=T.MathUtils.smoothstep(z,1.39,2.26)*T.MathUtils.smoothstep(y,.45,.9);
  return y+rise*roof+lift*tail;
 }
 function sculpt(base){
  if(!rise&&!lift)return base;
  const geom=base.clone(),v=geom.attributes.position;
  geom.userData={sharedGT:false};
  for(let i=0;i<v.count;i++)v.setY(i,profile(v.getX(i),v.getY(i),v.getZ(i)));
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
 c.gtSeat={eye:new T.Vector3(-.346*width,1.016+rise,.107*length),
  hub:new T.Vector3(-.346*width,.799,-.35*length),rise,panels:[]};
 const buckets=new Map();
 for(const {name,axle,g} of parts){
  let target=body;
  if(axle){
   const [x,y,z]=axle,key=Math.sign(x)+':'+Math.sign(z);
   if(!pivots.has(key)){
    const pivot=new T.Group(),wheel=new T.Group();pivot.position.set(x*width,y,z*length);pivot.scale.x=width;
    chassis.add(pivot);pivot.add(wheel);pivots.set(key,wheel);wheels.push({pivot,wheel,front:z<0});
    const caliper=addMesh(pivot,new T.CapsuleGeometry(.045,.105,5,12),material.caliper,Math.sign(x)*.06,0,z<0?.17:-.17);
    caliper.scale.x=.6;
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
 for(const b of buckets.values()){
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
  const mesh=new T.Mesh(mg,b.mat);mesh.castShadow=b.cast;mesh.receiveShadow=true;b.target.add(mesh);
 }
 const aero=new T.Group(),carbon=material.carbon;
 const rail=(points,r,mat)=>{
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  addMesh(aero,new T.TubeGeometry(curve,44,r,8,false),mat);
 };
 if(!sprint){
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
 addMesh(body,new T.BoxGeometry(.41,.128,.012),chrome,0,.494,2.258);
 addMesh(body,new T.PlaneGeometry(.386,.11),plateMat,0,.494,2.272);
 for(let i=0;i<lights.length;i++){
  const s=i?1:-1;lights[i].position.set(s*.761*width,profile(0,.867,2.162),2.162*length);
  flames[i].position.set(s*.137*width,.26,2.27*length);
 }
 c.extras=extras;c.lens=lens;
}
