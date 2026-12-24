/* ---------------- Part 4: Cinematic VFX Systems (Instanced Volumetric Billboards, Sparks, Shards, Water, Decals) ---------------- */

const vrUltVfx={init:false,billboards:[],sparks:null,shardBatches:[],concBatches:[],glass:null,droplets:null,crowns:[],foam:[],decals:[],skid:null,wheels:[],flashLight:null};

function vrUltSceneSunInfo(){
 // Estimate scene key light direction & ambient intensity from track palette & scene lights
 let sunCol=new T.Color(1,0.95,0.88),amb=0.85;
 if(typeof track!=='undefined'&&track){
  if(track.light!==undefined)sunCol.setHex(track.light);
  const n=typeof vrNightAmount!=='undefined'?vrNightAmount:0;
  amb=1.0-n*0.68;
  // Tint at night toward moonlight blue
  if(n>0.3){sunCol.lerp(new T.Color(0.55,0.66,1.0),n*0.6);}
 }
 return {col:sunCol,amb};
}

function vrUltMakeBillboardPool(opts){
 const max=opts.max,kind=opts.kind;
 const g=new T.InstancedBufferGeometry();
 const base=new T.PlaneGeometry(1,1);
 g.index=base.index;g.attributes.position=base.attributes.position;g.attributes.uv=base.attributes.uv;
 const aPos=new T.InstancedBufferAttribute(new Float32Array(max*3),3).setUsage(T.DynamicDrawUsage);
 const aScaleRot=new T.InstancedBufferAttribute(new Float32Array(max*2),2).setUsage(T.DynamicDrawUsage);
 const aFrameA=new T.InstancedBufferAttribute(new Float32Array(max*2),2).setUsage(T.DynamicDrawUsage);
 const aColor=new T.InstancedBufferAttribute(new Float32Array(max*3),3).setUsage(T.DynamicDrawUsage);
 const aGlow=new T.InstancedBufferAttribute(new Float32Array(max*3),3).setUsage(T.DynamicDrawUsage);
 g.setAttribute('aPos',aPos);g.setAttribute('aScaleRot',aScaleRot);g.setAttribute('aFrameA',aFrameA);
 g.setAttribute('aColor',aColor);g.setAttribute('aGlow',aGlow);
 g.instanceCount=0;g.setDrawRange(0,6);g.boundingSphere=new T.Sphere(new T.Vector3(),1e7);
 const tex=opts.tex||vrUlt.smokeTex;
 const mat=new T.ShaderMaterial({
  uniforms:{map:{value:tex},uBoost:{value:opts.boost||1}},
  vertexShader:`
   attribute vec3 aPos; attribute vec2 aScaleRot; attribute vec2 aFrameA; attribute vec3 aColor; attribute vec3 aGlow;
   varying vec2 vUv; varying float vFrame; varying float vAlpha; varying vec3 vCol; varying vec3 vGlow;
   void main(){
    vUv=uv; vFrame=aFrameA.x; vAlpha=aFrameA.y; vCol=aColor; vGlow=aGlow;
    vec2 p=position.xy;
    float c=cos(aScaleRot.y),s=sin(aScaleRot.y);
    p=vec2(p.x*c-p.y*s,p.x*s+p.y*c)*aScaleRot.x;
    vec4 mv=modelViewMatrix*vec4(aPos,1.0);
    mv.xy+=p;${kind==='fire'?'mv.y+=aScaleRot.x*0.28;':''}
    gl_Position=projectionMatrix*mv;
   }`,
  fragmentShader:kind==='fire'?`
   uniform sampler2D map; uniform float uBoost;
   varying vec2 vUv; varying float vFrame; varying float vAlpha; varying vec3 vCol; varying vec3 vGlow;
   vec2 tileUv(float f, vec2 uv){
    float ff=clamp(floor(f+0.001),0.0,15.0);
    float col=mod(ff,4.0), row=floor(ff/4.0);
    // Row 0 in PNG is top of image; with flipY=true top row corresponds to uv.y in [0.75,1]; inset half-texel to prevent bleed
    vec2 uvc=clamp(uv,vec2(0.004),vec2(0.996));
    return vec2((col+uvc.x)*0.25, (3.0-row+uvc.y)*0.25);
   }
   void main(){
    float fa=clamp(vFrame,0.0,15.0),fb=min(15.0,fa+1.0);
    vec3 a=texture2D(map,tileUv(fa,vUv)).rgb;
    vec3 b=texture2D(map,tileUv(fb,vUv)).rgb;
    vec3 c=mix(a,b,fract(fa))*vCol*vAlpha*uBoost;
    gl_FragColor=vec4(c,0.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`:`
   uniform sampler2D map; uniform float uBoost;
   varying vec2 vUv; varying float vFrame; varying float vAlpha; varying vec3 vCol; varying vec3 vGlow;
   vec2 tileUv(float f, vec2 uv){
    float ff=clamp(floor(f+0.001),0.0,15.0);
    float col=mod(ff,4.0), row=floor(ff/4.0);
    vec2 uvc=clamp(uv,vec2(0.004),vec2(0.996));
    return vec2((col+uvc.x)*0.25, (3.0-row+uvc.y)*0.25);
   }
   void main(){
    float fa=clamp(vFrame,0.0,15.0),fb=min(15.0,fa+1.0);
    vec4 a=texture2D(map,tileUv(fa,vUv));
    vec4 b=texture2D(map,tileUv(fb,vUv));
    vec4 t=mix(a,b,fract(fa));
    // Straight-alpha texture: premultiply RGB by density t.a so wispy edges fade smoothly with no hard quad borders
    vec3 lit=(t.rgb*vCol+vGlow*0.35)*t.a;
    gl_FragColor=vec4(lit*vAlpha,t.a*vAlpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
  transparent:true,depthTest:true,depthWrite:false,toneMapped:true,
 });
 if(kind==='fire'){
  mat.blending=T.CustomBlending;mat.blendSrc=T.OneFactor;mat.blendDst=T.OneFactor;mat.blendEquation=T.AddEquation;
 }else{
  mat.blending=T.CustomBlending;mat.blendSrc=T.OneFactor;mat.blendDst=T.OneMinusSrcAlphaFactor;mat.blendEquation=T.AddEquation;
 }
 const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;mesh.renderOrder=opts.order||2;mesh.visible=true;
 scene.add(mesh);
 const items=[];
 for(let i=0;i<max;i++)items.push({on:false,life:0,max:1,x:0,y:0,z:0,vx:0,vy:0,vz:0,s0:1,s1:2,rot:0,rotV:0,r:1,g:1,b:1,peak:0.6,buoy:0,drag:1.5,gy:-1e9,hug:false,seed:Math.random()*100,groundT:0});
 const pool={max,kind,mesh,g,mat,aPos,aScaleRot,aFrameA,aColor,aGlow,items,idx:0};
 vrUltVfx.billboards.push(pool);
 return pool;
}

function vrUltSpawnBillboard(kind,x,y,z,vx,vy,vz,s0,s1,life,color,peak,opts){
 const pool=vrUltVfx[kind==='fire'?'firePool':kind==='mist'?'mistPool':'smokePool'];
 if(!pool)return;
 const p=pool.items[pool.idx++%pool.max];
 p.on=true;p.life=p.max=Math.max(0.05,life);
 p.x=x;p.y=y;p.z=z;p.vx=vx;p.vy=vy;p.vz=vz;
 p.s0=s0;p.s1=s1;
 // Fire tongues must point upward (tiny tilt only); smoke billboards rotate freely
 if(kind==='fire'){p.rot=vrUltR(-0.20,0.20);p.rotV=vrUltR(-0.30,0.30);}
 else{p.rot=vrUltR(0,TAU);p.rotV=vrUltR(-0.9,0.9)*(opts&&opts.rotSpeed||1);}
 p.r=(color>>16&255)/255;p.g=(color>>8&255)/255;p.b=(color&255)/255;
 // Convert sRGB tint to linear approx (Three.js lights are linear — keeps dark tints from washing out)
 p.r=Math.pow(p.r,2.2);p.g=Math.pow(p.g,2.2);p.b=Math.pow(p.b,2.2);
 p.peak=peak;p.buoy=(opts&&opts.buoy!==undefined)?opts.buoy:0.6;
 p.drag=(opts&&opts.drag!==undefined)?opts.drag:1.4;
 p.gy=(opts&&opts.groundY!==undefined)?opts.groundY:-1e9;
 p.hug=!!(opts&&opts.hug);p.groundT=vrUltR(0,0.3);
}

function vrUltInitVfx(){
 if(vrUltVfx.init)return;
 vrUltEnsureMaterials();
 vrUltVfx.smokePool=vrUltMakeBillboardPool({max:360,kind:'smoke',tex:vrUlt.smokeTex,order:2});
 vrUltVfx.mistPool=vrUltMakeBillboardPool({max:260,kind:'mist',tex:vrUlt.mistTex||vrUlt.smokeTex,order:2});
 vrUltVfx.firePool=vrUltMakeBillboardPool({max:220,kind:'fire',tex:vrUlt.fireTex||vrUlt.smokeTex,order:3,boost:1.0});

 // HDR ribbon-quad spark system (instanced camera-facing streaks — NOT 1px lines)
 const MAXS=1200;
 const sg=new T.InstancedBufferGeometry();
 const pb=new T.PlaneGeometry(1,1);
 sg.index=pb.index;sg.attributes.position=pb.attributes.position;sg.attributes.uv=pb.attributes.uv;
 const sA=new T.InstancedBufferAttribute(new Float32Array(MAXS*3),3).setUsage(T.DynamicDrawUsage);
 const sB=new T.InstancedBufferAttribute(new Float32Array(MAXS*3),3).setUsage(T.DynamicDrawUsage);
 const sC=new T.InstancedBufferAttribute(new Float32Array(MAXS*3),3).setUsage(T.DynamicDrawUsage);
 const sW=new T.InstancedBufferAttribute(new Float32Array(MAXS),1).setUsage(T.DynamicDrawUsage);
 sg.setAttribute('aA',sA);sg.setAttribute('aB',sB);sg.setAttribute('aCol',sC);sg.setAttribute('aW',sW);
 sg.instanceCount=0;sg.setDrawRange(0,6);sg.boundingSphere=new T.Sphere(new T.Vector3(),1e7);
 const smat=new T.ShaderMaterial({
  vertexShader:`attribute vec3 aA; attribute vec3 aB; attribute vec3 aCol; attribute float aW;
   varying vec2 vUv; varying vec3 vCol;
   void main(){vUv=uv;vCol=aCol;float y=position.y+0.5;vec3 p=mix(aB,aA,y);
    vec3 ax=aA-aB;float al=length(ax);ax=al>1e-4?ax/al:vec3(0.,1.,0.);
    vec3 vd=normalize(cameraPosition-p);vec3 sd=cross(ax,vd);float sl=length(sd);sd=sl>1e-4?sd/sl:vec3(1.,0.,0.);
    float taper=mix(0.15,1.0,y);p+=sd*position.x*aW*taper;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.0);}`,
  fragmentShader:`varying vec2 vUv; varying vec3 vCol;
   void main(){float core=exp(-pow((vUv.x-0.5)*3.2,2.0));gl_FragColor=vec4(vCol*core,0.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
  transparent:true,depthTest:true,depthWrite:false,toneMapped:true,blending:T.CustomBlending
 });
 smat.blendSrc=T.OneFactor;smat.blendDst=T.OneFactor;smat.blendEquation=T.AddEquation;
 const smesh=new T.Mesh(sg,smat);smesh.frustumCulled=false;smesh.renderOrder=4;scene.add(smesh);
 vrUltVfx.sparks={mesh:smesh,g:sg,max:MAXS,sA,sB,sC,sW,items:Array.from({length:MAXS},()=>({on:false,life:0,max:1,x:0,y:0,z:0,vx:0,vy:0,vz:0,w:0.03,gy:-1e9,gyT:0,bounces:0})),idx:0};

 // Shard InstancedMeshes: 3 materials (painted, bare steel, dark trim) x 2 geometry variants = 6 draw calls for 480 shards
 vrUltVfx.shardBatches=[];
 const shardGeoIds=[0,5,9,14,18,22];
 for(let b=0;b<6;b++){
  const geom=vrUlt.shardGeos[shardGeoIds[b%shardGeoIds.length]]||vrUlt.shardGeos[b%Math.max(1,vrUlt.shardGeos.length)]||null;
  if(!geom)continue;
  const mat=vrUlt.shardMats[b%3];
  const im=new T.InstancedMesh(geom,mat,80);
  im.instanceMatrix.setUsage(T.DynamicDrawUsage);im.count=0;im.frustumCulled=false;im.castShadow=true;im.receiveShadow=true;
  scene.add(im);
  const items=Array.from({length:80},()=>({on:false,x:0,y:0,z:0,vx:0,vy:0,vz:0,rx:0,ry:0,rz:0,wx:0,wy:0,wz:0,s:1,gy:-1e9,gyT:0,restT:0,sleep:false}));
  vrUltVfx.shardBatches.push({im,items});
 }

 // Concrete spall chunks (2 batches of irregular chunky masonry fragments, NOT flat sheet triangles)
 vrUltVfx.concBatches=[];
 for(let b=0;b<2;b++){
  // Detail 0 = crisp flat-faceted angular concrete masonry chunks (detail 1 looked like round crumpled paper wads)
  const geom=new T.DodecahedronGeometry(0.11,0);
  const pa=geom.attributes.position;
  for(let vi=0;vi<pa.count;vi++){
   const vx=pa.getX(vi),vy=pa.getY(vi),vz=pa.getZ(vi);
   const j=0.74+0.52*vrUltHash2(Math.round(vx*100)*13+b*7,Math.round(vz*100)*5+Math.round(vy*100));
   pa.setXYZ(vi,vx*j*(b?1.3:0.92),vy*j*0.68,vz*j*(b?0.88:1.24));
  }
  geom.computeVertexNormals();
  const im=new T.InstancedMesh(geom,vrUlt.concreteMat,110);
  im.instanceMatrix.setUsage(T.DynamicDrawUsage);im.count=0;im.frustumCulled=false;im.castShadow=true;
  scene.add(im);
  const items=Array.from({length:110},()=>({on:false,x:0,y:0,z:0,vx:0,vy:0,vz:0,rx:0,ry:0,rz:0,wx:0,wy:0,wz:0,s:1,gy:-1e9,gyT:0,restT:0,sleep:false}));
  vrUltVfx.concBatches.push({im,items});
 }

 // Glass shards (thin irregular triangles with thickness)
 const MAXG=1500;
 const gg=new T.BufferGeometry();
 gg.setAttribute('position',new T.Float32BufferAttribute([
  -0.55,0,-0.3, 0.6,0.12,-0.15, -0.05,-0.05,0.62,
  -0.55,0.05,-0.3, -0.05,0.0,0.62, 0.6,0.17,-0.15,
  -0.55,0,-0.3, 0.6,0.05,-0.15, 0.6,0.12,-0.15,
  0.6,0.12,-0.15, 0.6,0.05,-0.15, -0.05,-0.05,0.62
 ],3));
 gg.computeVertexNormals();
 const gInst=new T.InstancedMesh(gg,vrUlt.glassMat,MAXG);
 gInst.instanceMatrix.setUsage(T.DynamicDrawUsage);gInst.count=0;gInst.frustumCulled=false;gInst.renderOrder=3;
 scene.add(gInst);
 vrUltVfx.glass={im:gInst,max:MAXG,idx:0,items:Array.from({length:MAXG},()=>({on:false,x:0,y:0,z:0,vx:0,vy:0,vz:0,rx:0,ry:0,rz:0,wx:0,wy:0,wz:0,sx:0.05,sz:0.05,gy:-1e9,gyT:0,sleep:false}))};

 // Water droplets InstancedMesh
 const MAXD=1200;
 const dropG=new T.SphereGeometry(1,6,5);
 const dropI=new T.InstancedMesh(dropG,vrUlt.dropMat,MAXD);
 dropI.instanceMatrix.setUsage(T.DynamicDrawUsage);dropI.count=0;dropI.frustumCulled=false;
 scene.add(dropI);
 vrUltVfx.droplets={im:dropI,max:MAXD,idx:0,items:Array.from({length:MAXD},()=>({on:false,x:0,y:0,z:0,vx:0,vy:0,vz:0,s:0.05,wy:0}))};

 // 3D water crown meshes pool
 vrUltVfx.crowns=[];
 for(let i=0;i<6;i++){
  const baseG=vrUlt.crownGeos[i%Math.max(1,vrUlt.crownGeos.length)]||new T.ConeGeometry(1,0.8,32,1,true);
  const cg=baseG.clone();
  // Sculpt ragged water-jet crown rims: high-frequency angular spikes on upper vertices so crown reads as violent sheet splash, not a smooth lathe bowl
  const cp=cg.attributes.position;
  let maxY=0.001;for(let vi=0;vi<cp.count;vi++)maxY=Math.max(maxY,Math.abs(cp.getY(vi)));
  for(let vi=0;vi<cp.count;vi++){
   const vx=cp.getX(vi),vy=cp.getY(vi),vz=cp.getZ(vi),ang=Math.atan2(vz,vx);
   const hN=clamp((vy+maxY)/(2*maxY),0,1);
   const spike=Math.pow(Math.max(0,Math.sin(ang*13+i*2.1)*0.55+Math.sin(ang*29+i)*0.3+Math.sin(ang*47)*0.15),2.0)*hN;
   const rScale=1+0.16*hN*Math.sin(ang*11+i*3.7)+0.10*hN*Math.cos(ang*23+i);
   cp.setXYZ(vi,vx*rScale,vy*(1+1.35*spike),vz*rScale);
  }
  cg.computeVertexNormals();
  const mat=vrUlt.crownMat.clone();
  const m=new T.Mesh(cg,mat);m.visible=false;m.renderOrder=3;scene.add(m);
  vrUltVfx.crowns.push({m,on:false,life:0,max:1,s0:1,s1:3,rot:0,tiltX:0,tiltZ:0});
 }

 // Foam ring horizontal quads on water surface (decals tile 3)
 for(let i=0;i<14;i++){
  const g=new T.PlaneGeometry(1,1);
  const mat=new T.MeshBasicMaterial({map:vrUlt.decalTex||null,color:0xeaffff,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide});
  if(vrUlt.decalTex){
   const t=vrUlt.decalTex.clone();t.needsUpdate=true;t.repeat.set(0.5,0.5);t.offset.set(0.5,0);mat.map=t;
  }
  const m=new T.Mesh(g,mat);m.rotation.x=-PI/2;m.visible=false;m.renderOrder=1;scene.add(m);
  vrUltVfx.foam.push({m,on:false,life:0,max:1,s0:1,s1:10,peak:0.8});
 }

 // Ground/wall decals: 4 types (crater=0, oil=1, gouge=2) x pool of 14 each
 const typeOff=[[0,0.5],[0.5,0.5],[0,0]];
 vrUltVfx.decalMats=[];
 for(let t=0;t<3;t++){
  let tex=null;
  if(vrUlt.decalTex){tex=vrUlt.decalTex.clone();tex.needsUpdate=true;tex.repeat.set(0.5,0.5);tex.offset.set(typeOff[t][0],typeOff[t][1]);tex.colorSpace=T.SRGBColorSpace;}
  const m=new T.MeshStandardMaterial({map:tex,color:0xffffff,transparent:true,opacity:0.85,depthWrite:false,roughness:t===1?0.12:0.92,metalness:t===1?0.25:0.05,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
  vrUltVfx.decalMats.push(m);
 }
 vrUltVfx.decalPools=[[],[],[]];
 for(let t=0;t<3;t++){
  for(let i=0;i<14;i++){
   const m=new T.Mesh(new T.PlaneGeometry(1,1),vrUltVfx.decalMats[t].clone());
   m.visible=false;m.renderOrder=1;scene.add(m);
   vrUltVfx.decalPools[t].push({m,on:false,life:0,grow:0,s:1});
  }
 }

 // Skid / gouge ribbon buffer (1 draw call, vertex alpha)
 const MQ=vrUlt.skidMax;
 const skP=new Float32Array(MQ*12),skC=new Float32Array(MQ*16);
 for(let i=0;i<MQ*12;i+=3)skP[i+1]=-9000;
 const skIdx=new Uint32Array(MQ*6);
 for(let q=0;q<MQ;q++){const b=q*4,o=q*6;skIdx[o]=b;skIdx[o+1]=b+1;skIdx[o+2]=b+2;skIdx[o+3]=b;skIdx[o+4]=b+2;skIdx[o+5]=b+3;}
 const kg=new T.BufferGeometry();
 kg.setAttribute('position',new T.BufferAttribute(skP,3).setUsage(T.DynamicDrawUsage));
 kg.setAttribute('color',new T.BufferAttribute(skC,4).setUsage(T.DynamicDrawUsage));
 kg.setIndex(new T.BufferAttribute(skIdx,1));
 const km=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-5});
 const kmesh=new T.Mesh(kg,km);kmesh.frustumCulled=false;kmesh.renderOrder=1;scene.add(kmesh);
 vrUltVfx.skid={mesh:kmesh,kg,P:skP,C:skC,last:new Map(),q:0};

 // Detached wheel pool (6 detailed wheel groups)
 vrUltVfx.wheels=[];
 for(let i=0;i<6;i++){
  const w=vrCrBuildWheelGroup();w.visible=false;scene.add(w);
  vrUltVfx.wheels.push({g:w,spin:w.userData.spin,on:false,body:null,roll:0,yaw:0,lean:0,gY:0,gyT:0,sleep:false,restT:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,wx:0,wy:0,wz:0});
 }

 vrUltVfx.init=true;
}

/* ---------------- Emitters ---------------- */
function vrUltEmitSparks(x,y,z,vx,vy,vz,count,power,groundY){
 if(!vrUltVfx.init)return;
 const sp=vrUltVfx.sparks;
 // Tangent bias: spray backwards & sideways in a fan rather than uniform firework ball
 const hv=Math.hypot(vx,vz);
 const dirX=hv>1?vx/hv:0,dirZ=hv>1?vz/hv:1;
 for(let i=0;i<count;i++){
  const s=sp.items[sp.idx++%sp.max];
  s.on=true;s.max=s.life=vrUltR(0.28,1.05);
  s.x=x+vrUltR(-0.4,0.4);s.y=y+vrUltR(0.05,0.4);s.z=z+vrUltR(-0.4,0.4);
  const side=vrUltR(-1,1),along=-vrUltR(0.15,0.85);
  const spread=power*vrUltR(0.5,1.25);
  s.vx=vx*0.42+(dirX*along - dirZ*side)*spread;
  s.vz=vz*0.42+(dirZ*along + dirX*side)*spread;
  s.vy=Math.abs(vy)*0.2+vrUltR(1.2,2.5+power*0.55);
  s.w=vrUltR(0.009,0.019);
  s.gy=groundY!==undefined?groundY:y-1;s.gyT=vrUltR(0,0.15);s.bounces=0;
 }
}

function vrUltEmitGlassShard(x,y,z,vx,vy,vz){
 if(!vrUltVfx.init||!vrUltVfx.glass)return;
 const G=vrUltVfx.glass,g=G.items[G.idx++%G.max];
 g.on=true;g.x=x;g.y=y;g.z=z;
 g.vx=vx;g.vy=vy;g.vz=vz;
 g.rx=vrUltR(0,6.28);g.ry=vrUltR(0,6.28);g.rz=vrUltR(0,6.28);
 g.wx=vrUltR(-26,26);g.wy=vrUltR(-26,26);g.wz=vrUltR(-26,26);
 const sc=vrUltR(0.035,0.115);g.sx=sc;g.sz=sc*vrUltR(0.5,1.4);
 g.gy=y-2;g.gyT=vrUltR(0,0.3);g.sleep=false;
}

function vrUltEmitShards(x,y,z,vx,vy,vz,count,spread,groundY){
 if(!vrUltVfx.init||!vrUltVfx.shardBatches.length)return;
 for(let i=0;i<count;i++){
  const bi=i%vrUltVfx.shardBatches.length;
  const batch=vrUltVfx.shardBatches[bi];
  // Find a dead slot or overwrite oldest random slot
  let item=null;
  for(let k=0;k<batch.items.length;k++){const cand=batch.items[(i*13+k)%batch.items.length];if(!cand.on){item=cand;break;}}
  if(!item)item=batch.items[Math.floor(vrUltRand()*batch.items.length)];
  item.on=true;item.sleep=false;item.restT=0;
  item.x=x+vrUltR(-1.2,1.2);item.y=y+vrUltR(0,0.8);item.z=z+vrUltR(-1.2,1.2);
  // Debris sprays mostly outward & low with modest hop, not high fireworks arcs
  item.vx=vx*0.35+vrUltR(-spread,spread)*0.62;
  item.vy=Math.max(vy*0.15,0)+vrUltR(0.8,4.2);
  item.vz=vz*0.35+vrUltR(-spread,spread)*0.62;
  item.rx=vrUltR(0,6);item.ry=vrUltR(0,6);item.rz=vrUltR(0,6);
  item.wx=vrUltR(-11,11);item.wy=vrUltR(-11,11);item.wz=vrUltR(-11,11);
  item.s=vrUltR(0.32,0.95); // 9-27cm stamped metal scraps (base geo ~0.28m)
  item.gy=groundY!==undefined?groundY:y-2;item.gyT=vrUltR(0,0.25);
 }
}

function vrUltEmitConcrete(x,y,z,nx,ny,nz,vn,count){
 if(!vrUltVfx.init||!vrUltVfx.concBatches.length)return;
 for(let i=0;i<count;i++){
  const batch=vrUltVfx.concBatches[i%vrUltVfx.concBatches.length];
  const item=batch.items[i%batch.items.length];
  item.on=true;item.sleep=false;item.restT=0;
  item.x=x+vrUltR(-1.2,1.2)+nx*0.4;item.y=y+vrUltR(-1.2,1.2);item.z=z+vrUltR(-1.2,1.2)+nz*0.4;
  const out=vrUltR(2,3+vn*0.26);
  item.vx=nx*out+vrUltR(-4.5,4.5);item.vy=vrUltR(-4.5,3.5);item.vz=nz*out+vrUltR(-4.5,4.5);
  item.rx=vrUltR(0,6);item.ry=vrUltR(0,6);item.rz=vrUltR(0,6);
  item.wx=vrUltR(-12,12);item.wy=vrUltR(-12,12);item.wz=vrUltR(-12,12);
  item.s=vrUltR(0.65,1.85);
  item.gy=y-vn*1.5;item.gyT=vrUltR(0,0.2);
 }
}

function vrUltEmitDroplets(x,y,z,vn,count){
 if(!vrUltVfx.init||!vrUltVfx.droplets)return;
 const D=vrUltVfx.droplets;
 for(let i=0;i<count;i++){
  const d=D.items[D.idx++%D.max];
  d.on=true;d.bubble=false;
  // Organic continuous azimuth (clumped into irregular fingers, not a uniform 24-spoke ring)
  const ang=(i%3===0)?((i/3)*2.399963+vrUltR(-0.3,0.3)):vrUltR(0,TAU);
  const radial=vrUltR(3.0,15.5)*(0.55+vn*0.018);
  const r0=vrUltR(0.7,3.6);
  d.x=x+Math.cos(ang)*r0;d.y=y+vrUltR(0.15,1.5);d.z=z+Math.sin(ang)*r0;
  d.vx=Math.cos(ang)*radial;d.vz=Math.sin(ang)*radial;
  d.vy=vrUltR(6.5,20.5)*(0.7+vn*0.011);
  d.s=vrUltR(0.013,0.034);d.wy=y;
 }
}

function vrUltEmitMistBurst(x,y,z,count,power){
 for(let i=0;i<count;i++){
  const a=vrUltR(0,TAU),sp=vrUltR(2,5.5)*power*0.5;
  vrUltSpawnBillboard('mist',x+vrUltR(-1.6,1.6),y+vrUltR(0.2,1.8),z+vrUltR(-1.6,1.6),Math.cos(a)*sp,vrUltR(1.2,3.6),Math.sin(a)*sp,2.4,7.2+power*0.9,vrUltR(2.2,3.8),0xdaf0f8,0.30,{buoy:0.45,drag:1.6});
 }
}
function vrUltEmitSteam(x,y,z,count){
 for(let i=0;i<count;i++){
  vrUltSpawnBillboard('mist',x+vrUltR(-0.6,0.6),y+vrUltR(0,0.35),z+vrUltR(-0.6,0.6),vrUltR(-1.1,1.1),vrUltR(1.8,3.4),vrUltR(-1.1,1.1),1.0,4.4,vrUltR(1.4,2.4),0xeef8ff,0.26,{buoy:1.4,drag:1.2});
 }
}
function vrUltEmitBubbles(x,y,z,wy){
 if(!vrUltVfx.init||!vrUltVfx.droplets)return;
 const D=vrUltVfx.droplets;
 for(let i=0;i<8;i++){
  const d=D.items[D.idx++%D.max];
  d.on=true;d.x=x+vrUltR(-1.2,1.2);d.y=y+vrUltR(-0.5,0.5);d.z=z+vrUltR(-1.2,1.2);
  d.vx=vrUltR(-0.4,0.4);d.vy=vrUltR(2.2,4.5);d.vz=vrUltR(-0.4,0.4);
  d.s=vrUltR(0.03,0.09);d.wy=wy+0.05;d.bubble=true;
 }
}

function vrUltSpawnFoamRingAt(x,y,z,r0,life,growBig){
 if(!vrUltVfx.init)return;
 const f=vrUltVfx.foam.find(q=>!q.on)||vrUltVfx.foam[0];
 f.on=true;f.life=f.max=life;f.s0=r0;f.s1=r0+(growBig?14:9);
 f.m.position.set(x,y+0.06,z);f.m.scale.setScalar(r0);f.m.material.opacity=0.75;f.m.visible=true;
 f.peak=growBig?0.42:0.85;
}

function vrUltSpawnDecal(type,x,y,z,nx,ny,nz,size,alpha,rotAngle,growTo){
 if(!vrUltVfx.init||!vrUltVfx.decalPools)return;
 const pool=vrUltVfx.decalPools[type];
 if(!pool||!pool.length)return;
 const d=pool.find(q=>!q.on)||pool[0];
 d.on=true;d.life=240;d.s=size;d.grow=growTo?((growTo-size)/3.5):0;
 d.m.scale.set(type===2?size*0.38:size,size,1);
 d.m.material.opacity=alpha;
 const n=new T.Vector3(nx,ny,nz).normalize();
 const target=new T.Vector3(x,y,z).addScaledVector(n,0.035);
 d.m.position.copy(target);
 d.m.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),n);
 if(rotAngle!==undefined)d.m.rotateZ(rotAngle);
 d.m.visible=true;
}

function vrUltSpawnCrown(x,y,z,scale){
 if(!vrUltVfx.init)return;
 for(let k=0;k<2;k++){
  const c=vrUltVfx.crowns.find(q=>!q.on);if(!c)break;
  c.on=true;c.life=c.max=k===0?1.45:1.05;
  c.s0=k===0?scale*0.72:scale*0.52;
  c.rot=vrUltR(0,TAU);c.tiltX=vrUltR(-0.05,0.05);c.tiltZ=vrUltR(-0.05,0.05);
  c.m.position.set(x+vrUltR(-0.4,0.4)*(k),y-0.05,z+vrUltR(-0.4,0.4)*(k));
  c.m.rotation.set(c.tiltX,c.rot,c.tiltZ);
  c.m.scale.set(c.s0*0.7,0.15,c.s0*0.7);c.m.material.opacity=0.16;c.m.visible=true;
 }
}

function vrUltWaterEntry(px,wy,pz,vn){
 vrUltInitVfx();
 vrUltEnsureMaterials();
 const s=vrFallSim;
 // 1. 3D rising & collapsing splash crowns (scaled to real car-length radius ~5-7m)
 const crownScale=clamp(2.8+vn*0.085,3.2,5.6);
 vrUltSpawnCrown(px,wy,pz,crownScale);
 // 2. Ballistic spray droplets (fine spray jets)
 vrUltEmitDroplets(px,wy,pz,vn,clamp(Math.round(430+vn*16),430,980));
 // 3. Fine translucent water mist (keeps car & droplets clearly visible through spray)
 vrUltEmitMistBurst(px,wy+0.35,pz,clamp(Math.round(10+vn*0.26),10,20),1+vn*0.03);
 // 4. Expanding lacy foam rings scheduled on simulation clock (deterministic under step testing)
 vrUlt.foamQueue=vrUlt.foamQueue||[];
 vrUlt.foamQueue.push({t:0,delay:0.0,fn:()=>vrUltSpawnFoamRingAt(px,wy,pz,crownScale*1.5,5.2,false)});
 for(let k=0;k<3;k++)vrUlt.foamQueue.push({t:0,delay:0.24*(k+1),fn:()=>vrUltSpawnFoamRingAt(px,wy,pz,4.5+k*2.4,4.2+k*0.8,k<2)});
 vrUltSpawnFoamRingAt(px,wy,pz,crownScale*1.3,5.5,false);
 // 5. Light high spray veil around impact point (subtle, short-lived)
 for(let i=0;i<6;i++){
  const a=vrUltR(0,TAU);
  vrUltSpawnBillboard('smoke',px+Math.cos(a)*vrUltR(0,3),wy+vrUltR(0.6,2.6),pz+Math.sin(a)*vrUltR(0,3),Math.cos(a)*vrUltR(3,8),vrUltR(1,3),Math.sin(a)*vrUltR(3,8),3,8.5,vrUltR(1.6,2.8),0xdaf2fa,0.26,{buoy:0.35,drag:2.4});
 }
 // 6. Light, audio, camera & lens impact feel
 vrCrFlashLight&&(vrCrFlashLight.position.set(px,wy+3,pz),vrCrFlashPower=clamp(vn*22,150,900));
 vrFallSim.trauma=clamp((vrFallSim.trauma||0)+clamp(vn/48,0.3,0.85),0,1);
 vrUlt.trauma=vrFallSim.trauma;
 vrUlt.lensFlash=Math.min(0.4,vn*0.008);
 vrUlt.lensShockR=0.02;vrUlt.lensShockStr=clamp(vn*0.02,0.25,0.85);
 if(!vrReducedMotion){vrUlt.slowHold=0.12;vrUlt.slowEase=0.45;vrUlt.slowCount++;}
 vrUltAudioImpactEvent(vn,'water',false,true,new T.Vector3(px,wy,pz),false);
}

/* ---------------- Continuous Ground / Wall Scrape ---------------- */
function vrUltContinuousScrape(dt,groundContact,slideSpeed,px,py,pz,nx,ny,nz,kind,wall,carUp,carRight){
 const s=vrFallSim;
 const activeSlide=groundContact&&slideSpeed>2.0&&!s.waterLanding;
 const upDot=carUp.y;
 const onWheels=upDot>0.5&&(vrUlt._frameBodyContacts||0)<4;
 const metalScrape=activeSlide?(onWheels?0.22:1.0):0;
 if(activeSlide){
  vrUlt.scrapeLevel=clamp(slideSpeed/40,0,0.85)*(0.35+0.65*metalScrape)*(kind==='snow'?0.3:1);
  vrUlt.scrapeSlip=slideSpeed;
  // 1. Continuous sparks from actual scraping hull contact points
  const rate=clamp(slideSpeed*11,24,340)*metalScrape*(kind==='dirt'?0.45:kind==='snow'?0.2:1);
  vrUlt._sparkAcc=(vrUlt._sparkAcc||0)+rate*dt;
  const emitN=Math.floor(vrUlt._sparkAcc);vrUlt._sparkAcc-=emitN;
  if(emitN>0){
   // Use lowest active contacts as emission sites
   let used=0;
   for(let i=0;i<VR_ULT_MAX_CONTACTS&&used<Math.min(emitN,48);i++){
    const c=_uContacts[i];
    if(c.nImp<=0.05)continue;
    if(i%2===0||used<4){vrUltEmitSparks(c.px,c.py,c.pz,s.vel.x*0.5,s.vel.y,s.vel.z,Math.max(1,Math.ceil(emitN/6)),clamp(slideSpeed*0.32,4,18),py);}
    used++;
   }
   if(emitN>48)vrUltEmitSparks(px,py,pz,s.vel.x*0.5,s.vel.y,s.vel.z,emitN-48,clamp(slideSpeed*0.32,4,18),py);
  }
  // 2. Skid marks & metal gouges projected onto ground surface
  vrUltEmitGroundSkids(dt,onWheels,metalScrape,kind);
  // 3. Progressive scratch stamping & drag wear on panels
  vrUlt._scrapeDist=(vrUlt._scrapeDist||0)+slideSpeed*dt;
  if(vrUlt._scrapeDist>0.55){
   vrUlt._scrapeDist=0;
   const localP=new T.Vector3(px,py,pz).sub(s.pos).applyQuaternion(s._qInv);
   const sdirLocal=new T.Vector3(s.vel.x,s.vel.y,s.vel.z).applyQuaternion(s._qInv).normalize();
   vrUltStampPaint(localP,clamp(0.55+slideSpeed*0.01,0.55,1.1),sdirLocal,clamp(slideSpeed/38,0.25,0.9));
   for(const p of (vrUlt.panels||[])){
    if(p.broken)continue;
    if(vrUltPanelVolumeContains(p,localP.x,localP.y,localP.z,1.25)){p.health+=slideSpeed*0.0035;}
   }
   const dragBreaks=(vrUlt.panels||[]).filter(p=>!p.broken&&p.health>=1.0);
   if(dragBreaks.length){const fp=new T.Vector3(px,py,pz);vrUltDetachPanel(dragBreaks[0],{vn:Math.max(10,slideSpeed*0.6),px,py,pz,wall:false});}
  }
  // Dust trail when scraping along ground fast
  vrUlt._dustAcc=(vrUlt._dustAcc||0)+dt*clamp(slideSpeed*0.4,2,18);
  if(vrUlt._dustAcc>1){
   vrUlt._dustAcc-=1;
   const dustCol=kind==='dirt'?0x8f7d67:kind==='snow'?0xdce8f2:0x6b6a68;
   vrUltSpawnBillboard('smoke',px+vrUltR(-0.8,0.8),py+0.4,pz+vrUltR(-0.8,0.8),vrUltR(-2,2),vrUltR(1,3),vrUltR(-2,2),1.8,6.5,vrUltR(1.2,2.4),dustCol,0.42,{buoy:0.4,drag:1.8});
  }
 }else{
  vrUlt.scrapeLevel*=Math.exp(-14*dt);
  vrUlt.scrapeSlip=0;
  if(vrUlt.skid)for(const [k,v] of vrUltVfx.skid.last){v.age=(v.age||0)+dt;if(v.age>0.35)vrUltVfx.skid.last.delete(k);}
 }
}

function vrUltGroundPointY(x,z,refY){
 // Project point onto local ground surface (BVH ray + planes + terrain) so skid marks hug asphalt & curbs
 const rh=vrUltRayCast(x,refY+2.2,z,0,-1,0,6.0,_uRayHit,{skipWater:true,bvhOnly:false});
 return rh>=0?_uRayHit.y:refY;
}

function vrUltEmitGroundSkids(dt,onWheels,metalScrape,kind){
 if(!vrUltVfx.init||!vrUltVfx.skid)return;
 const s=vrFallSim,sk=vrUltVfx.skid;
 const width=onWheels?0.34:0.46;
 const baseCol=onWheels?[0.025,0.025,0.028]:[0.12,0.12,0.13];
 const alpha=onWheels?0.72:(0.38+0.28*metalScrape);
 // Emit twin tracks (left/right side of car projected down onto ground)
 for(const side of [-1,1]){
  const lp=_vA.set(side*0.82,0.05,0.0).applyQuaternion(s.quat).add(s.pos);
  const gy=vrUltGroundPointY(lp.x,lp.z,lp.y);
  if(s.pos.y-lp.y>6&&Math.abs(gy-lp.y)>2.5)continue;
  const key=side<0?'L':'R';
  const prev=sk.last.get(key);
  if(prev){
   const dx=lp.x-prev.x,dz=lp.z-prev.z,l=Math.hypot(dx,dz);
   if(l>0.14&&l<8){
    const nxv=-dz/l*width*0.5,nzv=dx/l*width*0.5;
    const q=sk.q*12,qc=sk.q*16,P=sk.P,C=sk.C;
    const yA=prev.y+0.035,yB=gy+0.035;
    P[q]=prev.x-nxv;P[q+1]=yA;P[q+2]=prev.z-nzv;
    P[q+3]=prev.x+nxv;P[q+4]=yA;P[q+5]=prev.z+nzv;
    P[q+6]=lp.x+nxv;P[q+7]=yB;P[q+8]=lp.z+nzv;
    P[q+9]=lp.x-nxv;P[q+10]=yB;P[q+11]=lp.z-nzv;
    for(let k=0;k<4;k++){C[qc+k*4]=baseCol[0];C[qc+k*4+1]=baseCol[1];C[qc+k*4+2]=baseCol[2];C[qc+k*4+3]=alpha;}
    sk.q=(sk.q+1)%vrUlt.skidMax;
    sk.kg.attributes.position.needsUpdate=true;sk.kg.attributes.color.needsUpdate=true;
    prev.x=lp.x;prev.y=gy;prev.z=lp.z;prev.age=0;
   }else if(l>=8){sk.last.set(key,{x:lp.x,y:gy,z:lp.z,age:0});}
  }else sk.last.set(key,{x:lp.x,y:gy,z:lp.z,age:0});
 }
}

/* ---------------- Localized Engine Fire & Smoke ---------------- */
function vrUltEngineFireSmoke(dt,speedNow,carUp){
 const s=vrFallSim;
 vrUltInitVfx();
 // Fire target evolves from crash ruptures; water extinguishes flames when engine is below surface
 const ep=vrUltEngineWorldPos();
 const wy=s.waterY;
 const submerged=wy!==null&&ep.y<wy+0.08&&s.waterLanding;
 if(submerged)vrUlt.fireTarget=0;
 else vrUlt.fireTarget=Math.max(0,(vrUlt.fireTarget||0)*Math.exp(-0.025*dt));
 vrUlt.fireLevel=vrUlt.fireLevel+((vrUlt.fireTarget||0)-vrUlt.fireLevel)*Math.min(1,dt*2.4);
 if(vrUlt.fireLevel<0.004)vrUlt.fireLevel=0;

 const hoodGone=(vrUlt.panels||[]).some(p=>p.broken&&p.name.startsWith('hood'));
 const mul=(hoodGone?1.35:1.0)*vrUlt.fireLevel;

 if(mul>0.03){
  vrUlt.fireEmitT=(vrUlt.fireEmitT||0)-dt;
  if(vrUlt.fireEmitT<=0){
   vrUlt.fireEmitT=0.062/Math.max(0.6,mul);
   // Two staggered flame tongues across engine bay width so fuel-fed fire reads as broad licking flames, not a thin jet
   for(let k=0;k<2;k++){
    const sideOff=(k===0?-1:1)*vrUltR(0.08,0.36)*Math.max(0.4,mul);
    const ox=carUp.x*0.30,oy=carUp.y*0.30,oz=carUp.z*0.30;
    vrUltSpawnBillboard('fire',ep.x+ox+vrUltR(-0.2,0.2)+sideOff,ep.y+oy+vrUltR(-0.06,0.14),ep.z+oz+vrUltR(-0.2,0.2),
     carUp.x*2.2+vrUltR(-0.6,0.6),carUp.y*2.6+vrUltR(0.8,1.8),carUp.z*2.2+vrUltR(-0.6,0.6),
     0.85*mul+0.35,2.1*mul+0.65,vrUltR(0.32,0.58),0xffc27d,Math.min(1.0,0.62*mul+0.35),{buoy:1.05,drag:1.5,rotSpeed:0.35});
   }
  }
  vrUlt.smokeEmitT=(vrUlt.smokeEmitT||0)-dt;
  if(vrUlt.smokeEmitT<=0){
   vrUlt.smokeEmitT=0.115/Math.max(0.35,mul);
   // Sooty smoke originates above flame base so bright flame tongues remain clearly visible below rising dark plume
   vrUltSpawnBillboard('smoke',ep.x+carUp.x*0.9+vrUltR(-0.35,0.35),ep.y+carUp.y*1.05+0.35,ep.z+carUp.z*0.9+vrUltR(-0.35,0.35),vrUltR(-1,1)-0.7,carUp.y*vrUltR(3.0,5.0)+0.8,vrUltR(-1,1)+0.4,1.3+mul*0.8,5.6+mul*3.6,vrUltR(2.8,4.6),0x3b3835,0.34,{buoy:1.8,drag:0.72,rotSpeed:0.4});
  }
 }
 if(vrCrFireLight){
  if(vrUlt.fireLevel>0.05&&!submerged){
   vrCrFireLight.position.set(ep.x,ep.y+0.45,ep.z);
   const tm=performance.now()*0.001;
   vrCrFireLight.intensity=vrUlt.fireLevel*(6.5+1.8*Math.sin(tm*31)+1.4*Math.sin(tm*53));
  }else vrCrFireLight.intensity=0;
 }
}

/* ---------------- Per-Frame VFX Simulation (runs once per render frame) ---------------- */
const _imM=new T.Matrix4(),_imQ=new T.Quaternion(),_imP=new T.Vector3(),_imS=new T.Vector3(),_imE=new T.Euler();

function vrUltRefreshVfxTextures(){
 if(vrUlt.smokeTex&&vrUltVfx.smokePool&&vrUltVfx.smokePool.mat.uniforms.map.value!==vrUlt.smokeTex)vrUltVfx.smokePool.mat.uniforms.map.value=vrUlt.smokeTex;
 if(vrUlt.mistTex&&vrUltVfx.mistPool&&vrUltVfx.mistPool.mat.uniforms.map.value!==vrUlt.mistTex)vrUltVfx.mistPool.mat.uniforms.map.value=vrUlt.mistTex;
 if(vrUlt.fireTex&&vrUltVfx.firePool&&vrUltVfx.firePool.mat.uniforms.map.value!==vrUlt.fireTex)vrUltVfx.firePool.mat.uniforms.map.value=vrUlt.fireTex;
 if(vrUlt.decalTex){
  if(vrUlt.decalPools)for(let t=0;t<vrUlt.decalPools.length;t++){
   const mat=vrUlt.decalPools[t][0]&&vrUlt.decalPools[t][0].m.material;
   if(mat&&!mat.map){
    const offs=[[0,0.5],[0.5,0.5],[0,0]][t];
    const tx=vrUlt.decalTex.clone();tx.needsUpdate=true;tx.repeat.set(0.5,0.5);tx.offset.set(offs[0],offs[1]);tx.colorSpace=T.SRGBColorSpace;
    for(const d of vrUlt.decalPools[t])d.m.material.map=tx,d.m.material.needsUpdate=true;
   }
  }
  for(const f of vrUltVfx.foam){if(f.m.material.map!==vrUltVfx._foamTex){const tx=vrUlt.decalTex.clone();tx.needsUpdate=true;tx.repeat.set(0.5,0.5);tx.offset.set(0.5,0);f.m.material.map=tx;f.m.material.needsUpdate=true;}vrUltVfx._foamTex=vrUlt.decalTex;}
 }
}

function vrUltFrameVfx(dt){
 if(!vrUltVfx.init)return;
 vrUltRefreshVfxTextures();
 const rdt=Math.min(dt,0.06);
 vrUlt.frameId++;
 vrUltEnsureMaterials();

 // Scene light tint for smoke shading (matches day / sunset / night track lighting)
 const lightInfo=vrUltSceneSunInfo();
 // Ambient floor keeps night concrete dust & smoke readable under city lights instead of pitch-black soot
 const ambFloor=0.46;
 const sunR=Math.max(ambFloor,lightInfo.col.r*lightInfo.amb*1.15),sunG=Math.max(ambFloor,lightInfo.col.g*lightInfo.amb*1.15),sunB=Math.max(ambFloor*1.08,lightInfo.col.b*lightInfo.amb*1.15);

 // Dynamic flash & fire light positions for smoke internal glow
 const flPos=vrCrFlashLight?vrCrFlashLight.position:null,flPow=vrCrFlashLight?vrCrFlashLight.intensity:0;
 if(vrCrFlashLight){vrCrFlashLight.intensity*=Math.exp(-15*rdt);if(vrCrFlashLight.intensity<0.5)vrCrFlashLight.intensity=0;}
 const epFire=vrUltEngineWorldPos();
 const firePow=vrUlt.fireLevel>0.05?(vrCrFireLight?vrCrFireLight.intensity:20):0;
 // Update local copy (EngineFireSmoke positions fireLight when running)
 if(firePow>0)vrUlt._lastFirePos=vrUlt._lastFirePos||new T.Vector3(),vrUlt._lastFirePos.copy(epFire);
 const flp=vrUlt._lastFirePos||epFire;

 for(const pool of vrUltVfx.billboards){
  let n=0;
  const P=pool.aPos.array,SR=pool.aScaleRot.array,FA=pool.aFrameA.array,C=pool.aColor.array,G=pool.aGlow.array;
  for(const p of pool.items){
   if(!p.on)continue;
   p.life-=rdt;if(p.life<=0){p.on=false;continue;}
   const age=1-p.life/p.max;
   // Aerodynamic drag + buoyancy + curl turbulence
   const df=Math.exp(-p.drag*rdt);
   p.vx*=df;p.vz*=df;
   p.vy=p.vy*Math.exp(-p.drag*0.55*rdt)+p.buoy*rdt;
   // Turbulent curl-like drift (smooth sin/cos field)
   const tNow=vrFallSim.realT||vrFallSim.t;
   p.vx+=Math.sin(p.y*0.45+tNow*0.8+p.seed)*0.9*rdt;
   p.vz+=Math.cos(p.x*0.42+tNow*0.7+p.seed)*0.9*rdt;
   p.x+=p.vx*rdt;p.y+=p.vy*rdt;p.z+=p.vz*rdt;
   p.rot+=p.rotV*rdt;
   const sc=p.s0+(p.s1-p.s0)*Math.pow(age,0.46);
   // Ground hugging dust rolls along pavement rather than sinking below road
   if(p.hug){
    p.groundT-=rdt;
    if(p.groundT<=0&&p.gy<-1e8){const g=vrUltGroundBelow(p.x,p.z,p.y+6,40,true);if(g.found)p.gy=g.y;p.groundT=0.5;}
    if(p.gy>-1e8&&p.y< p.gy+sc*0.18){p.y=p.gy+sc*0.18;if(p.vy<0)p.vy=0;}
   }
   let env;
   if(pool.kind==='fire'){
    env=Math.min(1,age/0.05)*Math.pow(Math.max(0,1-age),1.15);
   }else{
    env=Math.min(1,age/0.055)*Math.pow(Math.max(0,1-age),1.5);
   }
   const alpha=p.peak*env;
   const o3=n*3,o2=n*2;
   P[o3]=p.x;P[o3+1]=p.y;P[o3+2]=p.z;
   SR[o2]=sc;SR[o2+1]=p.rot;
   FA[o2]=age*15.0;FA[o2+1]=alpha;
   if(pool.kind==='fire'){
    // Neutral-warm HDR multiplier so baked golden->orange->red texture colors stay faithful & bloom softly
    C[o3]=1.48*alpha;C[o3+1]=1.22*alpha;C[o3+2]=0.95*alpha;
    FA[o2+1]=1.0; // alpha folded into color for additive fire
    G[o3]=G[o3+1]=G[o3+2]=0;
   }else{
    C[o3]=p.r*sunR*1.35;C[o3+1]=p.g*sunG*1.35;C[o3+2]=p.b*sunB*1.35;
    // Fire/flash scattering into smoke (orange glow from inside cloud!)
    let gx=0,gy=0,gz=0;
    if(firePow>1){
     const dx=p.x-flp.x,dy=p.y-flp.y,dz=p.z-flp.z,d2=dx*dx+dy*dy+dz*dz;
     const k=(firePow*0.0022)/(1+d2*0.05);
     gx+=k*1.0;gy+=k*0.38;gz+=k*0.08;
    }
    if(flPow>5&&flPos){
     const dx=p.x-flPos.x,dy=p.y-flPos.y,dz=p.z-flPos.z,d2=dx*dx+dy*dy+dz*dz;
     const k=(flPow*0.0018)/(1+d2*0.025);
     gx+=k*1.0;gy+=k*0.72;gz+=k*0.4;
    }
    G[o3]=gx;G[o3+1]=gy;G[o3+2]=gz;
   }
   n++;
  }
  pool.g.instanceCount=n;pool.g.setDrawRange(0,6);
  pool.aPos.needsUpdate=true;pool.aScaleRot.needsUpdate=true;pool.aFrameA.needsUpdate=true;pool.aColor.needsUpdate=true;pool.aGlow.needsUpdate=true;
 }

 // Bouncing HDR ribbon sparks
 const sp=vrUltVfx.sparks;
 let nS=0;
 for(const s of sp.items){
  if(!s.on)continue;
  s.life-=rdt;if(s.life<=0){s.on=false;continue;}
  s.vy-=13.5*rdt;
  const dr=Math.exp(-1.8*rdt);s.vx*=dr;s.vz*=dr;
  s.x+=s.vx*rdt;s.y+=s.vy*rdt;s.z+=s.vz*rdt;
  // Refresh ground reference periodically for accurate bounces on ledges/streets
  s.gyT-=rdt;
  if(s.gyT<=0){
   s.gyT=0.14;
   const rh=vrUltRayCast(s.x,s.y+0.8,s.z,0,-1,0,60,_uRayHit,{skipWater:true,bvhOnly:true});
   if(rh>=0)s.gy=_uRayHit.y;
  }
  if(s.gy>-1e8&&s.y<s.gy+0.02){
   s.y=s.gy+0.02;
   if(s.vy<0)s.vy=-s.vy*0.44;
   s.vx*=0.7;s.vz*=0.7;s.life-=rdt*1.6;s.bounces++;
  }
  const h=clamp(s.life/s.max,0,1);
  const o=nS*3;
  sp.sA.array[o]=s.x;sp.sA.array[o+1]=s.y;sp.sA.array[o+2]=s.z;
  // Velocity motion-blur trail (short hot streaks, not meter-long needles)
  const tl=0.0115;
  sp.sB.array[o]=s.x-s.vx*tl;sp.sB.array[o+1]=s.y-s.vy*tl;sp.sB.array[o+2]=s.z-s.vz*tl;
  // Blackbody cooling curve: golden-orange hot -> deep amber -> red ember with subtle flicker
  const fl=0.82+0.18*Math.sin((vrFallSim.realT||0)*70+nS*1.7);
  const k=Math.min(1.0,h*1.45)*fl*0.78;
  sp.sC.array[o]=(2.2*h*h+0.22)*k;sp.sC.array[o+1]=(0.98*h*h*h)*k;sp.sC.array[o+2]=(0.14*h*h*h*h)*k;
  sp.sW.array[nS]=s.w;
  nS++;
 }
 sp.g.instanceCount=nS;sp.g.setDrawRange(0,6);
 sp.sA.needsUpdate=true;sp.sB.needsUpdate=true;sp.sC.needsUpdate=true;sp.sW.needsUpdate=true;

 // Metal shards & concrete chunks
 const stepShardBatch=(batch)=>{
  let n=0;
  for(const it of batch.items){
   if(!it.on)continue;
   if(!it.sleep){
    it.vy-=9.81*rdt;
    const dr=Math.exp(-0.32*rdt);it.vx*=dr;it.vz*=dr;it.vy*=Math.exp(-0.15*rdt);
    it.x+=it.vx*rdt;it.y+=it.vy*rdt;it.z+=it.vz*rdt;
    it.gyT-=rdt;
    if(it.gyT<=0){it.gyT=0.35;const rh=vrUltRayCast(it.x,it.y+1.5,it.z,0,-1,0,180,_uRayHit,{skipWater:true});if(rh>=0)it.gy=_uRayHit.y;}
    const half=0.05*it.s;
    if(it.y-half<it.gy){
     it.y=it.gy+half;
     if(it.vy<-2){it.vy=-it.vy*0.3;it.vx*=0.7;it.vz*=0.7;it.wx*=0.6;it.wy*=0.6;it.wz*=0.6;}
     else{it.vy=0;it.vx*=Math.exp(-6*rdt);it.vz*=Math.exp(-6*rdt);it.wx*=0.8;it.wz*=0.8;}
     if(Math.hypot(it.vx,it.vz)<0.35&&Math.hypot(it.wx,it.wz)<0.6){it.restT+=rdt;if(it.restT>0.5)it.sleep=true;}
    }
    it.rx+=it.wx*rdt;it.ry+=it.wy*rdt;it.rz+=it.wz*rdt;
   }
   _imE.set(it.rx,it.ry,it.rz);_imQ.setFromEuler(_imE);_imP.set(it.x,it.y,it.z);_imS.setScalar(it.s);
   _imM.compose(_imP,_imQ,_imS);batch.im.setMatrixAt(n++,_imM);
  }
  batch.im.count=n;batch.im.instanceMatrix.needsUpdate=true;
 };
 for(const b of vrUltVfx.shardBatches)stepShardBatch(b);
 for(const b of vrUltVfx.concBatches)stepShardBatch(b);

 // Glass shards: flutter down with air drag, glitter on ground & settle
 {
  const G=vrUltVfx.glass;let nG=0;
  for(const g of G.items){
   if(!g.on)continue;
   if(!g.sleep){
    g.vy-=9.81*rdt;
    const dr=Math.exp(-2.1*rdt);g.vx*=dr;g.vz*=dr;g.vy*=Math.exp(-0.9*rdt); // flat glass aerodynamic drag
    g.x+=g.vx*rdt;g.y+=g.vy*rdt;g.z+=g.vz*rdt;
    g.gyT-=rdt;if(g.gyT<=0){g.gyT=0.4;const rh=vrUltRayCast(g.x,g.y+1,g.z,0,-1,0,120,_uRayHit,{skipWater:true});if(rh>=0)g.gy=_uRayHit.y;}
    if(g.y<g.gy+0.015){
     g.y=g.gy+0.015;
     if(g.vy<-1.5){g.vy=-g.vy*0.22;g.vx*=0.6;g.vz*=0.6;}
     else{g.vy=0;g.vx*=Math.exp(-8*rdt);g.vz*=Math.exp(-8*rdt);g.wx*=0.7;g.wz*=0.7;if(Math.hypot(g.vx,g.vz)<0.2)g.sleep=true;}
    }
    g.rx+=g.wx*rdt;g.ry+=g.wy*rdt;g.rz+=g.wz*rdt;
   }
   _imE.set(g.rx,g.ry,g.rz);_imQ.setFromEuler(_imE);_imP.set(g.x,g.y,g.z);_imS.set(g.sx,0.022,g.sz);
   _imM.compose(_imP,_imQ,_imS);G.im.setMatrixAt(nG++,_imM);
  }
  G.im.count=nG;G.im.instanceMatrix.needsUpdate=true;
 }

 // Water droplets & bubbles
 {
  const D=vrUltVfx.droplets;let nD=0;
  for(const d of D.items){
   if(!d.on)continue;
   if(d.bubble){
    d.x+=d.vx*rdt;d.y+=d.vy*rdt;d.z+=d.vz*rdt;
    if(d.y>=d.wy){d.on=false;d.bubble=false;continue;}
   }else{
    d.vy-=9.81*rdt;
    d.x+=d.vx*rdt;d.y+=d.vy*rdt;d.z+=d.vz*rdt;
    if(d.y<d.wy){d.on=false;continue;}
   }
   _imQ.identity();
   const stretch=d.bubble?1:clamp(1+Math.abs(d.vy)*0.035,1,2.2);
   _imP.set(d.x,d.y,d.z);_imS.set(d.s,d.s*stretch,d.s);
   _imM.compose(_imP,_imQ,_imS);D.im.setMatrixAt(nD++,_imM);
  }
  D.im.count=nD;D.im.instanceMatrix.needsUpdate=true;
 }

 // 3D water crowns: shoot up rapidly, flare outward, collapse & fade
 for(const c of vrUltVfx.crowns){
  if(!c.on)continue;
  c.life-=rdt;if(c.life<=0){c.on=false;c.m.visible=false;continue;}
  const t=1-c.life/c.max;
  const riseH=t<0.14?Math.sin(t/0.14*Math.PI*0.5):Math.max(0,1-Math.pow((t-0.14)/0.86,0.65));
  const spread=0.65+0.85*Math.pow(t,0.4);
  c.m.scale.set(c.s0*spread,riseH*(c.s0*0.46),c.s0*spread);
  c.m.rotation.y+=rdt*0.35;
  c.m.material.opacity=0.15*Math.pow(1-t,1.3);
 }

 // Expanding foam rings on water
 for(const f of vrUltVfx.foam){
  if(!f.on)continue;
  f.life-=rdt;if(f.life<=0){f.on=false;f.m.visible=false;continue;}
  const t=1-f.life/f.max;
  f.m.scale.setScalar(f.s0+(f.s1-f.s0)*Math.pow(t,0.55));
  f.m.material.opacity=f.peak*Math.pow(1-t,1.5);
 }

 // Decals (oil puddles spread slowly over time)
 for(const pool of vrUltVfx.decalPools){
  for(const d of pool){
   if(!d.on)continue;
   if(d.grow){d.s=Math.min(d.s*1.8,d.s+Math.abs(d.grow)*rdt);d.m.scale.set(d.s,d.s,1);}
   d.life-=rdt;if(d.life<=0){d.on=false;d.m.visible=false;}
  }
 }

 // Detached wheel rigid bodies (gyroscopic upright rolling + tipping when slow)
 for(const w of vrUltVfx.wheels){
  if(!w.on)continue;
  const nSW=Math.max(1,Math.ceil(rdt/(1/120)));
  for(let sI=0;sI<nSW;sI++)vrUltStepBody(w,rdt/nSW);
  w.g.position.set(w.x,w.y,w.z);
  const spH=Math.hypot(w.vx,w.vz);
  if(!w.sleep){
   if(spH>1.4){
    const targetYaw=Math.atan2(w.vx,-w.vz);
    let dy=targetYaw-w.yaw;while(dy>PI)dy-=TAU;while(dy<-PI)dy+=TAU;
    w.yaw+=dy*Math.min(1,rdt*3);w.lean+=(clamp(-dy*1.5,-0.45,0.45)-w.lean)*Math.min(1,rdt*5);
    w.roll+=spH/0.35*rdt;
   }else{
    w.lean+=(Math.sign(w.lean||1)*1.52-w.lean)*Math.min(1,rdt*3);
    w.roll+=Math.hypot(w.vx,w.vz)/0.35*rdt;
   }
  }
  w.g.rotation.set(w.lean,w.yaw,0,'YXZ');
  w.spin.rotation.x=-w.roll;
 }

 // Detached body panels & assemblies (substepped stable rigid body sims against BVH!)
 for(const b of vrUlt.panelBodies){
  const nS=Math.max(1,Math.ceil(rdt/(1/120)));
  for(let sI=0;sI<nS;sI++)vrUltStepBody(b,rdt/nS);
  b.grp.position.set(b.x,b.y,b.z);
  b.grp.quaternion.copy(b.quat);
 }
 // Simulation-clock scheduled water foam rings
 if(vrUlt.foamQueue&&vrUlt.foamQueue.length){
  for(let i=vrUlt.foamQueue.length-1;i>=0;i--){
   const q=vrUlt.foamQueue[i];q.t+=rdt;
   if(q.t>=q.delay){vrUlt.foamQueue.splice(i,1);try{q.fn();}catch(e){}}
  }
 }

 // Secondary wall debris cascade & fire audio
 if(vrUlt.wallCascadeT>0){
  vrUlt.wallCascadeT-=rdt;
  vrUlt._cascadeAcc=(vrUlt._cascadeAcc||0)+rdt*14;
  if(vrUlt._cascadeAcc>=1){
   vrUlt._cascadeAcc-=1;
   const cp=vrUlt._wallCascadePos;
   if(cp){vrUltEmitConcrete(cp.x,cp.y,cp.z,cp.nx,0,cp.nz,4,1);vrUltEmitGlassShard(cp.x,cp.y,cp.z,vrUltR(-2,2),-2,vrUltR(-2,2));}
  }
 }
 vrUltStepDeformVisual(rdt);
 if(hero&&hero.userData.car&&hero.userData.car.paint)vrCrSyncPaintInv();
}
