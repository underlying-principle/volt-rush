// Converts Khronos CarConcept.glb (CC BY 4.0, see public/model-credits.txt) into the
// compact mesh format read by public/coachwork.js (loadGT): concept[-lite].json/.bin
// Usage: npm i meshoptimizer && node tools/build_concept_car.cjs path/to/CarConcept.glb
const fs=require('fs'),path=require('path'),zlib=require('zlib');
const {MeshoptSimplifier}=require(require.resolve('meshoptimizer',{paths:[process.cwd(),__dirname,'/tmp/pw']}));
const b=fs.readFileSync(process.argv[2]);const jl=b.readUInt32LE(12);const j=JSON.parse(b.slice(20,20+jl));const bin=b.slice(28+jl);
const mul=(p,c)=>{const o=Array(16).fill(0);for(let i=0;i<4;i++)for(let k=0;k<4;k++)for(let n=0;n<4;n++)o[i*4+k]+=p[n*4+k]*c[i*4+n];return o};
function local(n){if(n.matrix)return n.matrix;const t=n.translation||[0,0,0],[x,y,z,w]=n.rotation||[0,0,0,1],s=n.scale||[1,1,1];
 return[(1-2*(y*y+z*z))*s[0],2*(x*y+z*w)*s[0],2*(x*z-y*w)*s[0],0,2*(x*y-z*w)*s[1],(1-2*(x*x+z*z))*s[1],2*(y*z+x*w)*s[1],0,2*(x*z+y*w)*s[2],2*(y*z-x*w)*s[2],(1-2*(x*x+y*y))*s[2],0,t[0],t[1],t[2],1]}
const world=[],parent=[];
(function(){const walk=(i,p)=>{world[i]=p?mul(p,local(j.nodes[i])):local(j.nodes[i]);for(const c of j.nodes[i].children||[]){parent[c]=i;walk(c,world[i])}};j.scenes[0].nodes.forEach(i=>walk(i,null))})();
function acc(i){const a=j.accessors[i],v=j.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type];
 const [size,read]={5126:[4,'readFloatLE'],5123:[2,'readUInt16LE'],5125:[4,'readUInt32LE'],5121:[1,'readUInt8']}[a.componentType];
 const stride=v.byteStride||n*size,off=(v.byteOffset||0)+(a.byteOffset||0),out=new Float64Array(a.count*n);
 for(let k=0;k<a.count;k++)for(let c=0;c<n;c++)out[k*n+c]=bin[read](off+k*stride+c*size);return out}
// Game space: front is -Z. Scale/offset chosen so the axles match the GT's.
const SX=.93,S=.96,DZ=.23;
const toGame=(x,y,z)=>[-x*SX,y*S,-z*S+DZ];
function category(mat,node){
 if(/^Paint 1/.test(mat))return 'body';
 if(/^Paint 2/.test(mat))return /Roof|Hood|Mirror|Handle/.test(node)?'body':'paint2';
 return {Glass:'glass',Headlight:'lights',Brakelight:'lights_red',Signallight:'lights_red',Rim1:'rim',Rim2:'rim_dark',
  Tireside:'tire',Tiretread:'tire',Brake:'caliper',Disc:'brake',Mirror:'chrome',Hardware:'metal','Interior 1':'leather',
  'Interior 2':'interior_dark','Interior 3 Carmine':'yellow_trim',Floormat:'carpet',Dashboard:'interior_dark'}[mat]||'trim';
}
const groups=new Map();
j.nodes.forEach((node,i)=>{
 if(node.mesh===undefined||/License|Emblem/.test(node.name||''))return;
 let wheel=null;for(let p=parent[i];p!==undefined;p=parent[p]){const m=/^Wheel(Front|Rear)(L|R)$/.exec(j.nodes[p].name||'');if(m)wheel=m[0]}
 for(const prim of j.meshes[node.mesh].primitives){
  const P=acc(prim.attributes.POSITION),N=acc(prim.attributes.NORMAL),I=acc(prim.indices),m=world[i];
  const name=category(j.materials[prim.material]?.name||'',node.name||'');
  const key=name+'|'+(wheel||'');if(!groups.has(key))groups.set(key,{name,wheel,pos:[],nor:[],idx:[],map:new Map()});
  const g=groups.get(key),remap=[];
  for(let v=0;v<P.length/3;v++){
   const x=P[v*3],y=P[v*3+1],z=P[v*3+2];
   const p=toGame(m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]);
   const a=N[v*3],c=N[v*3+1],d=N[v*3+2];let n=[-(m[0]*a+m[4]*c+m[8]*d),m[1]*a+m[5]*c+m[9]*d,-(m[2]*a+m[6]*c+m[10]*d)];
   const l=Math.hypot(...n)||1;n=n.map(q=>q/l);
   const k=p.map(q=>Math.round(q*2000))+','+n.map(q=>Math.round(q*12));
   let at=g.map.get(k);if(at===undefined){at=g.pos.length/3;g.map.set(k,at);g.pos.push(...p);g.nor.push(...n)}
   remap[v]=at;
  }
  for(let t=0;t<I.length;t+=3){const a=remap[I[t]],c=remap[I[t+1]],d=remap[I[t+2]];if(a!==c&&c!==d&&a!==d)g.idx.push(a,c,d)}
 }
});
const axles={},yaw={};
for(const g of groups.values())if(g.wheel&&g.name==='tire'){
 const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];g.pos.forEach((v,i)=>{lo[i%3]=Math.min(lo[i%3],v);hi[i%3]=Math.max(hi[i%3],v)});
 const c=lo.map((v,i)=>(v+hi[i])/2);axles[g.wheel]=c;
 // The source pose has the front wheels on lock: find the rolling plane and straighten it.
 let xx=0,zz=0,xz=0;
 for(let i=0;i<g.pos.length;i+=3){const x=g.pos[i]-c[0],z=g.pos[i+2]-c[2];xx+=x*x;zz+=z*z;xz+=x*z}
 yaw[g.wheel]=.5*Math.atan2(2*xz,zz-xx);
}
for(const g of groups.values()){
 if(!g.wheel)continue;const c=axles[g.wheel],a=yaw[g.wheel],k=Math.cos(a),q=Math.sin(a);
 for(let i=0;i<g.pos.length;i+=3){
  const x=g.pos[i]-c[0],z=g.pos[i+2]-c[2],nx=g.nor[i],nz=g.nor[i+2];
  g.pos[i]=c[0]+x*k-z*q;g.pos[i+2]=c[2]+x*q+z*k;g.nor[i]=nx*k-nz*q;g.nor[i+2]=nx*q+nz*k;
 }
}
console.log('wheel lock removed (deg)',Object.entries(yaw).map(([n,a])=>n+':'+(a*57.3).toFixed(1)).join(' '));
MeshoptSimplifier.ready.then(()=>{
 for(const [file,ratio,error] of [['concept',.62,.006],['concept-lite',.24,.02]]){
  const parts=[],chunks=[];let tris=0;
  for(const g of groups.values()){
   const pos=new Float32Array(g.pos),axle=g.wheel?axles[g.wheel]:null;
   let idx=new Uint32Array(g.idx);
   const target=Math.max(3,Math.floor(idx.length*ratio/3)*3);
   idx=MeshoptSimplifier.simplify(idx,pos,3,target,error)[0];
   const used=new Map(),verts=[],out=new Uint32Array(idx.length);
   idx.forEach((v,i)=>{if(!used.has(v)){used.set(v,verts.length);verts.push(v)}out[i]=used.get(v)});
   const packed=new Int16Array(verts.length*6);
   verts.forEach((v,i)=>{for(let c=0;c<3;c++){packed[i*6+c]=Math.round((pos[v*3+c]-(axle?axle[c]:0))*12000);packed[i*6+3+c]=Math.round(g.nor[v*3+c]*32767)}});
   parts.push([g.name,axle,verts.length,out.length]);chunks.push(Buffer.from(packed.buffer),Buffer.from(out.buffer));tris+=out.length/3;
  }
  const dir=path.join(__dirname,'..','public');
  fs.writeFileSync(path.join(dir,file+'.json'),JSON.stringify(parts));
  fs.writeFileSync(path.join(dir,file+'.bin'),zlib.gzipSync(Buffer.concat(chunks),{level:9}));
  console.log(file,tris,fs.statSync(path.join(dir,file+'.bin')).size,JSON.stringify(axles));
 }
});
