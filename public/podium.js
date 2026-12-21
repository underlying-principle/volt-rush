import {fitHelmet} from './helmet.js';

// Quaternius Universal Animation Library. Bind pose and authored tracks are
// packed together, so there is no second Three.js instance or runtime retargeting.
let rig;
function loadRig(){
 return rig??=fetch('podium.bin').then(r=>new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json());
}
function racer(T,data,entry){
 const root=new T.Group();
 const bones=data.nodes.map(n=>{
  const b=new T.Bone();b.name=n.name;
  if(n.translation)b.position.fromArray(n.translation);
  if(n.rotation)b.quaternion.fromArray(n.rotation);
  if(n.scale)b.scale.fromArray(n.scale);
  return b;
 });
 data.nodes.forEach((n,i)=>n.children?.forEach(c=>bones[i].add(bones[c])));
 root.add(bones[64]);root.updateMatrixWorld(true);
 const skeleton=new T.Skeleton(data.order.map(i=>bones[i]));
 const trim=new T.Color(entry.color), dark=new T.Color(0x171b26),white=new T.Color(0xe7ebf1);
 data.parts.forEach(([p,n,j,w,idx],part)=>{
  const geo=new T.BufferGeometry(),colors=[];
  for(let i=0;i<p.length;i+=3){
   const x=Math.abs(p[i]),y=p[i+1];
   const stripe=(y>1.27&&y<1.31)||(x>.41&&x<.45)||(y>.23&&y<.26);
   const panel=y>1.32||(x>.24&&x<.69)||(y>.29&&y<.51)||(x>.135&&y>.56&&y<1.1);
   colors.push(...(part?dark:stripe?white:panel?trim:dark).toArray());
  }
  for(const [key,array,width] of [['position',p,3],['normal',n,3],['color',colors,3],['skinWeight',w,4]])geo.setAttribute(key,new T.Float32BufferAttribute(array,width));
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(j,4));geo.setIndex(idx);
  const suit=new T.SkinnedMesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.54,side:T.DoubleSide}));
  suit.frustumCulled=false;root.add(suit);suit.bind(skeleton);
 });
 // Team patch follows the upper spine rather than sliding over the suit.
 const badge=document.createElement('canvas');badge.width=256;badge.height=100;
 const ink=badge.getContext('2d');ink.fillStyle='#0b101a';ink.fillRect(0,0,256,100);
 ink.fillStyle='#ffdc18';ink.font='italic 900 63px sans-serif';ink.fillText('VR',9,73);
 ink.fillStyle='#fff';ink.fillText(entry.number,140,73);
 const patch=new T.CanvasTexture(badge);patch.colorSpace=T.SRGBColorSpace;
 const chest=new T.Mesh(new T.PlaneGeometry(.245,.096),new T.MeshStandardMaterial({map:patch,roughness:.65}));
 root.updateMatrixWorld(true);chest.position.set(0,1.375,.131);root.add(chest);bones[50].attach(chest);
 const helmet=new T.Group();bones[0].add(helmet);
 helmet.position.set(0,.132,.036);helmet.rotation.y=Math.PI;
 fitHelmet(T,helmet,entry.number,entry.color,1.14,0x161b25);
 const mixer=new T.AnimationMixer(root);
 const actions={};
 for(const [name,tracks] of Object.entries(data.clips)){
  const keys=tracks.map(([id,q,t,v])=>q?new T.QuaternionKeyframeTrack(bones[id].name+'.quaternion',t,v):new T.VectorKeyframeTrack(bones[id].name+'.position',t,v));
  actions[name]=mixer.clipAction(new T.AnimationClip(name,-1,keys));
 }
 const sequence=[['Celebration','Idle_Loop','Dance_Loop'],['Dance_Loop','Idle_LookAround_Loop','Celebration'],['Idle_LookAround_Loop','Celebration','Idle_Loop']][entry.rank-1];
 let index=0,action=actions[sequence[0]].play(),time=0;
 return {root,update(dt){
  time+=dt;
  if(time>action.getClip().duration*(sequence[index]==='Dance_Loop'?4:1)-.22){
   index=(index+1)%sequence.length;
   const next=actions[sequence[index]].reset().play();action.crossFadeTo(next,.22,false);action=next;time=0;
  }
  mixer.update(dt);
 },dispose(){mixer.stopAllAction();mixer.uncacheRoot(root);skeleton.dispose()}};
}

// Use the actual finisher's surfaces without copying cyclic car metadata,
// race-only effects, or opacity fades. Geometry stays owned by the grid.
function displayCar(T,entry,borrowed){
 const {chassis,body,flames,wheels}=entry.model.userData.car;
 const cache=new Map();
 function copy(src){
  if(src.isSprite||flames.includes(src)||src===entry.model.userData.racer?.mount)return;
  let dst;
  if(src.isMesh){
   const m=src.material;
   if(!cache.has(m)){
    const fresh=m.clone();
    if(m.userData.keepAlpha)fresh.opacity=m.userData.baseAlpha;
    else if(!entry.own){fresh.opacity=1;fresh.transparent=false;fresh.depthWrite=true;}
    cache.set(m,fresh);
   }
   dst=new T.Mesh(src.geometry,cache.get(m));borrowed.add(src.geometry);
  }else dst=new T.Group();
  dst.position.copy(src.position);dst.scale.copy(src.scale);
  if(src!==chassis&&src!==body&&!wheels.some(w=>w.pivot===src))dst.quaternion.copy(src.quaternion);
  for(const child of src.children){const c=copy(child);if(c)dst.add(c)}
  return dst;
 }
 return copy(chassis);
}
export function createPodium(T,environment,entries){
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-8,8,5,-5,.1,100);
 const borrowed=new Set(),drivers=[],textures=[],groups=[];
 scene.environment=environment;scene.background=new T.Color(0x090b10);
 scene.add(new T.HemisphereLight(0xe3ecff,0xa6a3ac,1.35));
 for(const [x,y,z,col,power] of [[-5,8,5,0xfff3dd,2.7],[6,3,-4,0x9fbfff,3.7],[-4,2,-3,0xff7733,2.3]]){
  const light=new T.DirectionalLight(col,power);light.position.set(x,y,z);scene.add(light);
 }
 const box=new T.BoxGeometry();
 const slab=(parent,x,y,z,w,h,d,color,lit=false)=>{
  const mat=lit?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.35,metalness:.48});
  const obj=new T.Mesh(box,mat);obj.scale.set(w,h,d);obj.position.set(x,y,z);parent.add(obj);return obj;
 };
 const gradient=document.createElement('canvas');gradient.width=gradient.height=128;
 const g=gradient.getContext('2d'),spot=g.createRadialGradient(64,64,0,64,64,64);
 spot.addColorStop(0,'#fff');spot.addColorStop(.54,'#ffffffb0');spot.addColorStop(1,'#ffffff00');g.fillStyle=spot;g.fillRect(0,0,128,128);
 const soft=new T.CanvasTexture(gradient);textures.push(soft);
 function glow(parent,x,y,z,w,h,color,opacity,flat=false){
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:soft,color,opacity,transparent:true,depthWrite:false}));
  if(flat)mesh.rotation.x=-Math.PI/2;
  parent.add(mesh);mesh.position.set(x,y,z);return mesh;
 }
 const solo=entries.length===1;
 for(const entry of entries){
  const group=new T.Group(),side=[0,-1,1][entry.rank-1],accent=[0xffb22f,0xc7daf8,0xf08350][entry.rank-1];
  groups.push(group);scene.add(group);
  group.position.set(side*5.4,solo?0:[.45,.12,0][entry.rank-1],0);
  slab(group,0,-.55,0,5.35,1.1,6.4,0x222836);
  slab(group,0,-.07,3.21,5.32,.044,.022,accent,true);
  slab(group,0,-.18,3.21,5.32,.017,.02,0x485061,true);
  slab(group,0,1.4,-3.22,5.36,5,.09,0x141822);
  glow(group,0,1.1,-3.12,6,5,accent,.3);
  for(const dir of [-1,1]){
   slab(group,dir*2.52,1.8,-3.03,.048,4.5,.04,accent,true);
   slab(group,dir*2.52,.005,0,.048,.01,6.2,accent,true);
   glow(group,dir*2.52,1.9,-3,1.1,6,accent,.4);
  }
  const car=displayCar(T,entry,borrowed);
  const mirror=side===1?-1:1;
  car.rotation.y=Math.PI-mirror*.58;car.position.set(.42*mirror,.018,-.26);car.scale.multiplyScalar(.93);group.add(car);
  const shadow=glow(group,.42*mirror,.008,-.26,3.2,6.4,0x000000,.96,true);shadow.rotation.z=mirror*.58;
  glow(group,-1.37*mirror,.012,2.12,1.3,.9,0x000000,.85,true);
 }
 let stopped=false;
 loadRig().then(data=>{
  if(stopped)return;
  entries.forEach((entry,i)=>{
   const pilot=racer(T,data,entry);drivers.push(pilot);
   const mirror=i===2?-1:1;
   pilot.root.scale.set(1.065,1.03,1.035);pilot.root.position.set(-1.37*mirror,.01,2.12);pilot.root.rotation.y=.12*mirror;
   groups[i].add(pilot.root);
  });
 }).catch(err=>console.error('Podium driver load failed',err));
 const foil=new T.InstancedMesh(new T.PlaneGeometry(.045,.106),new T.MeshBasicMaterial({side:T.DoubleSide}),220);
 const bits=Array.from({length:foil.count},(_,i)=>{
  foil.setColorAt(i,new T.Color([0xff7a30,0xfafaff,0xffcf61][i%3]));
  return [Math.random()*17-8.5,Math.random()*6,Math.random()*6-3,.55+Math.random()];
 });scene.add(foil);foil.frustumCulled=false;
 const dummy=new T.Object3D(),stage=document.getElementById('stage');let clock=0;
 return {draw(renderer,dt){
  clock+=dt;drivers.forEach(p=>p.update(dt));
  const rect=stage.getBoundingClientRect(),aspect=innerWidth/innerHeight;
  const width=Math.max(solo?6:16.4,innerWidth*3.95/Math.max(rect.height,1));
  const height=width/aspect;
  cam.left=-width/2;cam.right=width/2;cam.top=height/2;cam.bottom=-height/2;
  const center=1.05+height*((rect.top+rect.height/2)/innerHeight-.5);
  cam.position.set(0,center+4.1,26);cam.lookAt(0,center,0);cam.updateProjectionMatrix();
  bits.forEach(([x,y,z,v],i)=>{
   dummy.position.set(x+.32*Math.cos(clock*v+y),5-(clock*v+y)%6,z);
   dummy.rotation.set(x+clock*3,y+clock*4,z+clock*2);dummy.updateMatrix();foil.setMatrixAt(i,dummy.matrix);
  });foil.instanceMatrix.needsUpdate=true;
  renderer.render(scene,cam);
 },dispose(){
  stopped=true;drivers.forEach(p=>p.dispose());foil.dispose();
  scene.traverse(o=>{if(!o.isMesh)return;
   if(!borrowed.has(o.geometry)){o.geometry.dispose();if(o.material.map)textures.push(o.material.map)}
   o.material.dispose();
  });new Set(textures).forEach(t=>t.dispose());
 }};
}
