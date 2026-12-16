/* ======================= SKYBOUND CIRCUIT — WORLD (v12) =======================
   Everything that turns the Circuit 13 route into the Skybound megastructure:
   - orbital sky dome shader (Earth limb, fbm continents/clouds, atmosphere,
     star field, sun disc) with an equirect environment map for PBR reflections
   - the megatower: facade shaft with two open transit galleries, armour panels,
     window strips, neon seams, mega-column backbones, observation collars,
     a flared orbital crown and comms mast
   - the segmented transparent pressure containment vessel: dual glass shells,
     644 ribs, 161 heavy isolation frames, glow seals, conduits, roof stringers
   - two opaque ribbed transit corridors threading the tower core (24.0 km/54.2 km)
   - four independent suspended maglev guideways with moving 9-car trains
   - radial support arms tying every helix deck back to the tower
   - 12 checkpoint gates, start gantry, summit station and terminal bulkhead
   - altitude-driven sky/fog/lighting, cloud sea, coil minimap, HUD and the
     fourth architectural camera. */
const VR_SB_COL={cyan:0x5ff2ff,violet:0xa878ff,magenta:0xff4fb0,amber:0xffc24d,gold:0xffd27a,white:0xe9f6ff,ice:0xbfe6ff,red:0xff3b4e};
const VR_SB_UP=new T.Vector3(0,1,0);
let vrSb={
 ready:false,hudOn:false,cp:0,cpTimes:[],cpFlash:0,insideTower:false,insideCorridor:false,
 skyMat:null,sky:null,trains:[],cloudMat:null,cloudGroup:null,beaconMat:null,gateGlowMat:null,
 towers:null,tex:null,stat:{parts:0,ribs:0,frames:0,trains:0,arms:0,panels:0,checks:0}
};
const vrSbFogLow=new T.Color(0x6f9cc4),vrSbFogHigh=new T.Color(0x101d33);
const vrSbHemiLow=new T.Color(0xd8ebff),vrSbHemiHigh=new T.Color(0x7d9bd6),vrSbGroundLow=new T.Color(0x3d5178),vrSbGroundHigh=new T.Color(0x141f38);
const vrSbSunLow=new T.Color(0xfff1dc),vrSbSunHigh=new T.Color(0xfff6ea);

/* ---------- small geometry helpers ---------- */
function vrSbFrameMatrix(s,lateral=0,height=0){
 const f=vrSurfaceFrame(s),p=point(s,lateral,height);
 const m=new T.Matrix4().makeBasis(
  new T.Vector3(f.R.x,f.R.y,f.R.z),
  new T.Vector3(f.U.x,f.U.y,f.U.z),
  new T.Vector3(-f.F.x,-f.F.y,-f.F.z)
 );
 m.setPosition(p);
 return m;
}
function vrSbBeamMatrix(a,b,thick,thickZ=thick){
 const dir=new T.Vector3().subVectors(b,a),len=dir.length();
 if(len<1e-4)return null;
 dir.multiplyScalar(1/len);
 const q=new T.Quaternion().setFromUnitVectors(VR_SB_UP,dir);
 return new T.Matrix4().compose(a.clone().addScaledVector(dir,len*.5),q,new T.Vector3(thick,len,thickZ));
}
function vrSbInstanced(geometry,material,list,cast=false){
 if(!list.length)return null;
 const mesh=new T.InstancedMesh(geometry,material,list.length);
 const c=new T.Color(),dummy=new T.Object3D();
 for(let i=0;i<list.length;i++){
  const it=list[i];let mat;
  if(it.isMatrix4)mat=it;
  else if(it.m)mat=it.m;
  else{
   dummy.position.set(it.x||0,it.y||0,it.z||0);
   dummy.rotation.set(it.rx||0,it.ry||0,it.rz||0,"YXZ");
   dummy.scale.set(it.w===undefined?1:it.w,it.h===undefined?1:it.h,it.d===undefined?1:it.d);
   dummy.updateMatrix();mat=dummy.matrix;
  }
  mesh.setMatrixAt(i,mat);
  if(it.c!==undefined)mesh.setColorAt(i,c.set(it.c));
 }
 mesh.instanceMatrix.needsUpdate=true;
 if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
 mesh.castShadow=cast;mesh.receiveShadow=true;
 mesh.computeBoundingSphere();
 world.add(mesh);
 return mesh;
}
/* Merge arbitrary transformed geometries into one static mesh. */
function vrSbMerge(items){
 const pos=[],nor=[],uv=[];
 const v=new T.Vector3(),n=new T.Vector3(),nm=new T.Matrix3();
 for(const it of items){
  const g=it.geo.index?it.geo.toNonIndexed():it.geo;
  const gp=g.attributes.position,gn=g.attributes.normal,gu=g.attributes.uv;
  if(gn)nm.getNormalMatrix(it.matrix);
  for(let i=0;i<gp.count;i++){
   v.fromBufferAttribute(gp,i).applyMatrix4(it.matrix);pos.push(v.x,v.y,v.z);
   if(gn){n.fromBufferAttribute(gn,i).applyMatrix3(nm).normalize();nor.push(n.x,n.y,n.z);}else nor.push(0,1,0);
   if(gu)uv.push(gu.getX(i),gu.getY(i));else uv.push(0,0);
  }
  if(g!==it.geo)g.dispose();
 }
 const out=new T.BufferGeometry();
 out.setAttribute("position",new T.Float32BufferAttribute(pos,3));
 out.setAttribute("normal",new T.Float32BufferAttribute(nor,3));
 out.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
 out.computeBoundingSphere();
 return out;
}
/* Sweep a [lateral,height] profile along the banked road frame. */
function vrSbSweep(profile,s0,s1,step,material,uvScale=12,skip=null){
 const runs=[];let cur=null;
 for(let s=s0;s<=s1+1e-6;s+=step){
  if(!skip||!skip(s)){if(!cur){cur=[s,s];runs.push(cur);}else cur[1]=s;}
  else cur=null;
 }
 const pos=[],uv=[],idx=[];
 for(const run of runs){
  const a=run[0],b=run[1];
  if(b-a<step*.5)continue;
  const n=Math.max(1,Math.round((b-a)/step)),w=profile.length,base=pos.length/3;
  for(let i=0;i<=n;i++){
   const s=a+(b-a)*i/n;
   for(let j=0;j<w;j++){
    const p=point(s,profile[j][0],profile[j][1]);
    pos.push(p.x,p.y,p.z);uv.push(j/(w-1),s/uvScale);
    if(i<n&&j<w-1){
     const q=base+i*w+j,r=q+w;
     idx.push(q,q+1,r,q+1,r+1,r);
    }
   }
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
 g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
 g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
 const mesh=new T.Mesh(g,material);mesh.frustumCulled=false;world.add(mesh);
 return mesh;
}
function vrSbArchProfile(radius,segments=12,base=1.0){
 const out=[];
 for(let j=0;j<=segments;j++){const a=PI*j/segments;out.push([-cos(a)*radius,sin(a)*radius+base]);}
 return out;
}

/* ---------- procedural textures ---------- */
function vrSkyboundTex(name,make){
 vrSb.tex=vrSb.tex||{};
 if(vrSb.tex[name])return vrSb.tex[name];
 const tex=make();
 vrGlobalTextures.add(tex);
 vrSb.tex[name]=tex;
 return tex;
}
function vrSkyboundFacadeTex(){
 return vrSkyboundTex("facade",()=>{
  const rnd=seeded(130713);
  const tex=canvasTexture(512,1024,(g,w,h)=>{
   const grad=g.createLinearGradient(0,0,0,h);
   grad.addColorStop(0,"#13253f");grad.addColorStop(.5,"#0c1a2e");grad.addColorStop(1,"#081322");
   g.fillStyle=grad;g.fillRect(0,0,w,h);
   const cols=16,rows=40,cw=w/cols,ch=h/rows;
   for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    const v=rnd();
    if(v>.50){
     const col=v>.958?"#ffd9a0":v>.87?"#8fe9ff":v>.75?"#b79cff":"#e2f4ff";
     g.globalAlpha=.28+rnd()*.62;g.fillStyle=col;
     g.fillRect(c*cw+2.5,r*ch+3.2,cw-5,ch-6);g.globalAlpha=1;
    }else if(v>.30){
     g.fillStyle="rgba(52,96,150,.24)";
     g.fillRect(c*cw+2.5,r*ch+3.2,cw-5,ch-6);
    }
   }
   for(let r=0;r<rows;r++){
    g.fillStyle="rgba(3,8,18,.9)";g.fillRect(0,r*ch,w,3.4);
    if(r%8===0){g.fillStyle="rgba(95,242,255,.40)";g.fillRect(0,r*ch+3.4,w,2.2);}
   }
   for(let c=0;c<=cols;c+=4){g.fillStyle="rgba(120,200,255,.46)";g.fillRect(c*cw-1.4,0,2.8,h);}
  });
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  return tex;
 });
}
function vrSkyboundCloudTex(){
 return vrSkyboundTex("cloud",()=>{
  const rnd=seeded(130714);
  const tex=canvasTexture(512,512,(g,w,h)=>{
   g.clearRect(0,0,w,h);
   for(let i=0;i<190;i++){
    const x=rnd()*w,y=rnd()*h,r=30+rnd()*88;
    const gr=g.createRadialGradient(x,y,0,x,y,r);
    const a=.08+rnd()*.20;
    gr.addColorStop(0,"rgba(255,255,255,"+a.toFixed(3)+")");
    gr.addColorStop(.55,"rgba(236,246,255,"+(a*.5).toFixed(3)+")");
    gr.addColorStop(1,"rgba(255,255,255,0)");
    g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);
   }
  });
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  return tex;
 });
}
function vrSkyboundSignTex(title,sub,color){
 const key="sb|"+title+"|"+sub+"|"+color;
 if(vrSignCache.has(key))return vrSignCache.get(key);
 const tex=canvasTexture(1024,144,(g,w,h)=>{
  g.clearRect(0,0,w,h);
  const grad=g.createLinearGradient(0,0,0,h);
  grad.addColorStop(0,"rgba(5,14,28,.95)");grad.addColorStop(1,"rgba(3,9,20,.95)");
  g.fillStyle=grad;g.fillRect(0,0,w,h);
  g.strokeStyle=color;g.lineWidth=5;g.strokeRect(5,5,w-10,h-10);
  g.fillStyle=color;g.fillRect(5,5,14,h-10);g.fillRect(w-19,5,14,h-10);
  g.textAlign="center";g.textBaseline="middle";
  g.fillStyle=color;g.font="900 58px Arial";g.fillText(title,w/2,h*.40);
  g.fillStyle="#d9e9ff";g.font="700 21px Arial";g.fillText(sub,w/2,h*.78);
 });
 vrSignCache.set(key,tex);vrGlobalTextures.add(tex);
 return tex;
}

/* ---------- sky dome + environment ---------- */
function vrSkyboundMakeSky(){
 if(sky){
  for(const t of vrSkyTextures)t.dispose();
  vrSkyTextures=[];
  sky.geometry.dispose();sky.material.dispose();scene.remove(sky);sky=null;
 }
 const sunDir=new T.Vector3(-.72,.24,-.65).normalize();
 const mat=new T.ShaderMaterial({
  uniforms:{altitude:{value:0},time:{value:0},sunDir:{value:sunDir}},
  side:T.BackSide,depthWrite:false,fog:false,
  vertexShader:[
   "varying vec3 vDir;",
   "void main(){",
   " vDir=position;",
   " gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);",
   "}"
  ].join("\n"),
  fragmentShader:[
   "uniform float altitude;",
   "uniform float time;",
   "uniform vec3 sunDir;",
   "varying vec3 vDir;",
   "float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
   "float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}",
   "float fbm(vec2 p){float s=0.0;float a=0.5;for(int i=0;i<5;i++){s+=noise(p)*a;p=p*2.05+vec2(3.9,9.3);a*=0.5;}return s;}",
   "void main(){",
   " vec3 d=normalize(vDir);",
   " float h=altitude;",
   " float earthRadius=6371000.0;",
   " float height=mix(12000.0,72400.0,h);",
   " float dist=earthRadius+height;",
   " float horizon=-sqrt(max(0.0,1.0-earthRadius*earthRadius/(dist*dist)));",
   " float above=d.y-horizon;",
   " float zenith=max(d.y,0.0);",
   " vec3 lowSky=mix(vec3(0.20,0.45,0.78),vec3(0.012,0.07,0.26),pow(zenith,0.47));",
   " vec3 highSky=mix(vec3(0.003,0.011,0.038),vec3(0.0003,0.0007,0.003),smoothstep(-0.13,0.38,d.y));",
   " vec3 sky=mix(lowSky,highSky,smoothstep(0.05,0.86,h));",
   " vec2 suv=vec2(atan(d.z,d.x),asin(clamp(d.y,-1.0,1.0)))*430.0;",
   " vec2 cell=floor(suv);vec2 sf=fract(suv)-0.5;float star=hash(cell);",
   " float sparkle=smoothstep(0.9955,1.0,star)*(1.0-smoothstep(0.0,0.17,length(sf)));",
   " sky+=vec3(0.75,0.86,1.0)*sparkle*smoothstep(0.30,0.9,h)*smoothstep(0.0,0.10,above);",
   " float solar=max(dot(d,sunDir),0.0);",
   " sky+=vec3(1.0,0.61,0.31)*pow(solar,100.0)*0.7;",
   " sky+=vec3(1.0,0.85,0.6)*pow(solar,1500.0)*3.1;",
   " sky+=vec3(1.0,0.97,0.9)*pow(solar,9000.0)*7.0;",
   " float b=dist*d.y;",
   " float disc=b*b-(dist*dist-earthRadius*earthRadius);",
   " float ray=-b-sqrt(max(disc,0.0));",
   " vec3 surface=vec3(0.0,dist,0.0)+d*max(ray,0.0);",
   " vec3 geo=normalize(surface);",
   " vec2 uv=geo.xz*62.0;uv+=vec2(time*0.00065,0.0);",
   " float continents=fbm(uv*0.55);",
   " float terrain=fbm(uv*4.1);",
   " float land=smoothstep(0.48,0.57,continents);",
   " vec3 sea=mix(vec3(0.008,0.036,0.105),vec3(0.025,0.16,0.29),terrain);",
   " vec3 continent=mix(vec3(0.115,0.18,0.14),vec3(0.37,0.34,0.23),terrain);",
   " vec3 planet=mix(sea,continent,land);",
   " float clouds=fbm(uv*3.7+fbm(uv*1.6)*2.1);",
   " float cloudMask=smoothstep(0.41,0.68,clouds);",
   " vec3 cloudColor=mix(vec3(0.34,0.48,0.68),vec3(1.0,0.96,0.89),clouds);",
   " planet=mix(planet,cloudColor,cloudMask*0.91);",
   " float horizonHaze=exp(-abs(above)*12.0);",
   " planet=mix(planet,vec3(0.25,0.49,0.83),horizonHaze*0.65);",
   " float earthMask=1.0-smoothstep(-0.002,0.002,above);",
   " vec3 result=mix(sky,planet,earthMask);",
   " float atmosphere=exp(-abs(above)*mix(16.0,75.0,h));",
   " result+=vec3(0.13,0.46,1.0)*atmosphere*mix(0.38,1.35,h);",
   " result+=vec3(0.76,0.88,1.0)*exp(-abs(above)*150.0)*0.48;",
   " gl_FragColor=vec4(result,1.0);",
   " #include <tonemapping_fragment>",
   " #include <colorspace_fragment>",
   "}"
  ].join("\n")
 });
 mat.toneMapped=true;
 vrSb.skyMat=mat;
 sky=addMesh(scene,new T.SphereGeometry(5600,64,40),mat);
 sky.renderOrder=-100;sky.frustumCulled=false;
 vrSb.sky=sky;
 // environment map for PBR reflections (space above, bright limb, earth below)
 const env=vrSkyboundTex("env",()=>{
  const rnd=seeded(130715);
  const tex=canvasTexture(1024,512,(g,w,h)=>{
   const grad=g.createLinearGradient(0,0,0,h);
   grad.addColorStop(0,"#04091a");grad.addColorStop(.34,"#12305c");
   grad.addColorStop(.46,"#9fd0f6");grad.addColorStop(.50,"#d7efff");
   grad.addColorStop(.54,"#3f74ad");grad.addColorStop(.70,"#173a63");grad.addColorStop(1,"#050c18");
   g.fillStyle=grad;g.fillRect(0,0,w,h);
   for(let i=0;i<40;i++){
    g.fillStyle="rgba(170,220,255,"+(0.05+rnd()*.26).toFixed(3)+")";
    g.fillRect(rnd()*w,150+rnd()*170,4+rnd()*34,2+rnd()*8);
   }
  });
  tex.mapping=T.EquirectangularReflectionMapping;tex.needsUpdate=true;
  return tex;
 });
 if(environmentRT)environmentRT.dispose();
 environmentRT=pmrem.fromEquirectangular(env);
 scene.environment=environmentRT.texture;
 scene.fog=new T.FogExp2(0x6f9cc4,.0012);
 hemi.color.copy(vrSbHemiLow);hemi.groundColor.setHex(0x3d5178);hemi.intensity=2.05;
 sun.color.copy(vrSbSunLow);sun.intensity=3.25;
 rimLight.color.setHex(0x5f8dff);rimLight.intensity=1.25;
 renderer.toneMappingExposure=1.08;
 camera.far=9000;camera.updateProjectionMatrix();
}

/* ---------- centreline samples for the engine ---------- */
function vrSkyboundSamples(){
 if(!VR_SKYBOUND_ROUTE)VR_SKYBOUND_ROUTE=vrSkyboundBuildRoute();
 const R=VR_SKYBOUND_ROUTE;
 track.length=R.L;
 fineCount=R.L;
 fineSamples=new Array(fineCount);
 for(let i=0;i<fineCount;i++){
  const p=R.tab[i];
  fineSamples[i]={x:p.x,y:p.y,z:p.z,bx:p.x,by:p.y,bz:p.z,angle:p.h,bank:p.b,width:VR_SKYBOUND.halfWidth,s:i};
 }
 sampleCount=Math.round(track.length/STEP);
 samples=[];
 for(let i=0;i<sampleCount;i++){
  const s=i*track.length/sampleCount,p=R.tab[Math.min(R.L,Math.round(s))];
  samples.push({x:p.x,y:p.y,z:p.z,by:p.y,angle:p.h,s});
 }
 const xs=samples.map(p=>p.x),zs=samples.map(p=>p.z);
 mapBounds={
  x:(min(...xs)+max(...xs))/2,z:(min(...zs)+max(...zs))/2,
  scale:303/max(max(...xs)-min(...xs),max(...zs)-min(...zs))
 };
 vrTrackGrid=new Map();
 for(const p of samples){
  const key=Math.floor(p.x/VR_GRID_CELL)+"_"+Math.floor(p.z/VR_GRID_CELL);
  if(!vrTrackGrid.has(key))vrTrackGrid.set(key,[]);
  vrTrackGrid.get(key).push(p);
 }
}

/* ---------- megatower ---------- */
function vrSkyboundBuildTower(){
 const R=VR_SKYBOUND_ROUTE,TR=VR_SKYBOUND.towerRadius,floor=VR_SKYBOUND.towerFloor;
 const top=604;
 const rAt=y=>{const yb=clamp(y,-190,top);return 50-(yb+190)*(12/794)+(y<-190?min(14,(-190-y)*.012):0);}; // 50 at the launch deck, flaring below it into the clouds, ~38 at the crown
 const passages=R.passages;
 const inGallery=y=>passages.some(p=>abs(y-p.yCore)<28);
 const facadeTex=vrSkyboundFacadeTex();
 const matFacade=new T.MeshStandardMaterial({map:facadeTex,emissiveMap:facadeTex,emissive:0xbfe2ff,emissiveIntensity:.62,color:0xcfe0f4,roughness:.36,metalness:.42});
 const matDark=standard(0x18283c,.46,.72);
 const matSteel=standard(0x8ea4bd,.3,.82);
 const matTitan=standard(0xb6c8db,.24,.86);
 const matCore=standard(0x0c1626,.52,.66);
 const matGlow=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false});
 const matGlowSoft=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false,transparent:true,opacity:.9});
 vrSb.beaconMat=new T.MeshBasicMaterial({color:0xff3b4e,toneMapped:false});

 // --- shaft sections, split around the two open transit galleries ---
 const segs=[[-190,passages[0].yCore-24],[passages[0].yCore+24,passages[1].yCore-24],[passages[1].yCore+24,top]];
 // deep base pier: runs from the cloud sea up to the launch deck
 {
  const h=-190-floor,g=new T.CylinderGeometry(rAt(-190),rAt(floor),h,48,1,true);
  const uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*5,uv.getY(i)*h/150);
  const m=new T.Mesh(g,matFacade);m.position.y=(floor-190)*.5;world.add(m);
 }
 for(const [y0,y1] of segs){
  const h=y1-y0;
  const g=new T.CylinderGeometry(rAt(y1),rAt(y0),h,56,1,true);
  const uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*5,uv.getY(i)*h/150);
  const m=new T.Mesh(g,matFacade);m.position.y=(y0+y1)*.5;m.receiveShadow=true;world.add(m);
  // inner dark liner so the open gallery edges never show through
  const gl=new T.CylinderGeometry(rAt(y1)-.35,rAt(y0)-.35,h,40,1,true);
  const lm=new T.Mesh(gl,matCore);lm.position.y=(y0+y1)*.5;lm.material.side=T.DoubleSide;world.add(lm);
 }
 vrSb.stat.parts+=6;

 // --- gallery floor / ceiling slabs, buttress columns, rim lights ---
 const slabMats=[],galleryCols=[];
 for(const p of passages){
  for(const dy of [-24.6,24.6]){
   const m=new T.Matrix4().compose(new T.Vector3(0,p.yCore+dy,0),new T.Quaternion(),new T.Vector3(47.4,2.6,47.4));
   slabMats.push(m);
  }
  for(const deg of [58,86,114,142,218,246,274,302]){
   const a=deg*PI/180;
   const q=new T.Quaternion().setFromAxisAngle(VR_SB_UP,PI/2-a);
   const m=new T.Matrix4().compose(new T.Vector3(cos(a)*48.6,p.yCore,sin(a)*48.6),q,new T.Vector3(4.4,48.4,4.8));
   galleryCols.push(m);
  }
 }
 vrSbInstanced(new T.CylinderGeometry(1,1,1,48),matDark,slabMats.map(m=>m),false);
 // slab rim lights merged into one mesh
 {
  const items=[];
  for(const p of passages)for(const dy of [-24.6,24.6])for(const rr of [46.6,28,14]){
   const g=new T.TorusGeometry(rr,.18+rr*.004,6,64);
   items.push({geo:g,matrix:new T.Matrix4().compose(new T.Vector3(0,p.yCore+dy+(dy<0?1.5:-1.5),0),new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),PI/2),new T.Vector3(1,1,1))});
  }
  const merged=vrSbMerge(items);
  const mesh=new T.Mesh(merged,new T.MeshBasicMaterial({color:VR_SB_COL.cyan,toneMapped:false}));
  world.add(mesh);vrSb.stat.parts++;
 }
 vrSbInstanced(unitBox,matSteel,galleryCols,false);

 // --- exterior armour panels, window strips and neon seams (instanced) ---
 const panels=[],wins=[],neons=[];
 const panelCols=[0x22344c,0x1b2b40,0x2a3e58,0x162438];
 const winCols=[0xffe9c4,0xbfeaff,0x9fd4ff,0xfff4dd];
 const rnd=seeded(130716);
 for(let y=-170;y<top-8;y+=18){
  if(inGallery(y)||inGallery(y-9)||inGallery(y+9))continue;
  const r=rAt(y+9)+1.35;
  const w=2*PI*r/24*.9;
  for(let j=0;j<24;j++){
   const a=TAU*j/24,q=new T.Quaternion().setFromAxisAngle(VR_SB_UP,PI/2-a);
   panels.push({x:cos(a)*r,y:y+9,z:sin(a)*r,w,h:17.2,d:2.3,ry:PI/2-a,c:panelCols[(j+((y/18)|0))%4]});
   if(j%4===0)neons.push({x:cos(a)*(r+1.25),y:y+9,z:sin(a)*(r+1.25),w:.2,h:16.4,d:.2,ry:PI/2-a,c:j%8===0?VR_SB_COL.cyan:VR_SB_COL.violet});
   if(j%3!==0){
    for(let k=0;k<3;k++){
     wins.push({x:cos(a)*(r+1.18),y:y+3.2+k*4.1,z:sin(a)*(r+1.18),w:6.2,h:.78,d:.2,ry:PI/2-a,c:winCols[(j+k+((y/18)|0))%4]});
    }
   }
  }
 }
 vrSbInstanced(unitBox,new T.MeshStandardMaterial({color:0xffffff,roughness:.42,metalness:.74}),panels,false);
 vrSbInstanced(unitBox,new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}),neons,false);
 vrSbInstanced(unitBox,new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}),wins,false);
 vrSb.stat.panels=panels.length;

 // --- vertical mega-column backbones (broken at the galleries) ---
 const backs=[];
 for(const deg of [46,76,106,136,206,236,266,296,326]){
  const a=deg*PI/180,q=new T.Quaternion().setFromAxisAngle(VR_SB_UP,PI/2-a);
  for(const [y0,y1] of segs){
   const h=y1-y0;
   backs.push(new T.Matrix4().compose(new T.Vector3(cos(a)*48.6,(y0+y1)*.5,sin(a)*48.6),q,new T.Vector3(3.5,h,3.5)));
  }
 }
 vrSbInstanced(unitBox,matTitan,backs,false);

 // --- observation collars ---
 const collars=[],ringStd=[],ringGlow=[];
 for(let y=-150;y<top-20;y+=54){
  if(inGallery(y)||inGallery(y-4)||inGallery(y+4))continue;
  collars.push(new T.Matrix4().compose(new T.Vector3(0,y,0),new T.Quaternion(),new T.Vector3(51.2,6.2,51.2)));
  const rx=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),PI/2);
  ringStd.push({m:new T.Matrix4().compose(new T.Vector3(0,y+3.4,0),rx,new T.Vector3(52,52,52)),c:0x9fb4ca});
  ringStd.push({m:new T.Matrix4().compose(new T.Vector3(0,y-3.4,0),rx,new T.Vector3(52,52,52)),c:0x3a4c64});
  ringGlow.push({m:new T.Matrix4().compose(new T.Vector3(0,y+2.6,0),rx,new T.Vector3(52.6,52.6,52.6)),c:VR_SB_COL.cyan});
  ringGlow.push({m:new T.Matrix4().compose(new T.Vector3(0,y-2.2,0),rx,new T.Vector3(50.2,50.2,50.2)),c:VR_SB_COL.violet});
 }
 vrSbInstanced(new T.CylinderGeometry(1,1,1,48),matDark,collars,false);
 vrSbInstanced(new T.TorusGeometry(1,.018,6,72),new T.MeshStandardMaterial({color:0xffffff,roughness:.3,metalness:.82}),ringStd,false);
 vrSbInstanced(new T.TorusGeometry(1,.014,5,72),matGlow,ringGlow,false);

 // --- gallery floor glow (soft vertical light sheets at the slab edges) ---
 // --- orbital crown: flared platform, deck rings, struts, hub, comms mast ---
 const crownY=top+4;
 {
  const flare=new T.Mesh(new T.CylinderGeometry(86,39,26,64,1,true),matFacade);
  const fuv=flare.geometry.attributes.uv;for(let i=0;i<fuv.count;i++)fuv.setXY(i,fuv.getX(i)*8,fuv.getY(i)*1.4);
  flare.position.y=crownY+13;world.add(flare);
  const deck=new T.Mesh(new T.CylinderGeometry(89,89,5.2,64),matDark);deck.position.y=crownY+28;world.add(deck);
  const under=new T.Mesh(new T.CylinderGeometry(89,70,3.4,64,1,true),matSteel);under.position.y=crownY+24;world.add(under);
  const hub=new T.Mesh(new T.CylinderGeometry(30,58,24,48),matSteel);hub.position.y=crownY+42.5;world.add(hub);
  const hubTop=new T.Mesh(new T.CylinderGeometry(18,30,8,40),matDark);hubTop.position.y=crownY+58.5;world.add(hubTop);
  vrSb.stat.parts+=5;
  const items=[];
  const rx=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),PI/2);
  for(const [rr,ty,tube] of [[89,crownY+30.4,.9],[89,crownY+25.8,.55],[62,crownY+30.6,.35],[33,crownY+54.5,.5],[20,crownY+62.5,.35],[108,crownY+22,.7]]){
   const g=new T.TorusGeometry(rr,tube,8,96);
   items.push({geo:g,matrix:new T.Matrix4().compose(new T.Vector3(0,ty,0),rx,new T.Vector3(1,1,1))});
  }
  world.add(new T.Mesh(vrSbMerge(items),matTitan));vrSb.stat.parts++;
  const glowItems=[];
  for(const [rr,ty,tube] of [[89.2,crownY+31.6,.22],[89.2,crownY+24.6,.18],[62.4,crownY+30.9,.14],[34,crownY+56.2,.2],[109,crownY+22.8,.2]]){
   glowItems.push({geo:new T.TorusGeometry(rr,tube,6,96),matrix:new T.Matrix4().compose(new T.Vector3(0,ty,0),rx,new T.Vector3(1,1,1))});
  }
  world.add(new T.Mesh(vrSbMerge(glowItems),new T.MeshBasicMaterial({color:VR_SB_COL.cyan,toneMapped:false})));vrSb.stat.parts++;
  // radial struts + beacons on the crown deck
  const struts=[],beacons=[],masts=[];
  for(let j=0;j<20;j++){
   const a=TAU*j/20;
   const q=new T.Quaternion().setFromAxisAngle(VR_SB_UP,PI/2-a);
   struts.push(new T.Matrix4().compose(new T.Vector3(cos(a)*62,crownY+29.5,sin(a)*62),q,new T.Vector3(2.2,1.8,42)));
   masts.push(new T.Matrix4().compose(new T.Vector3(cos(a)*80,crownY+38,sin(a)*80),q,new T.Vector3(2.6,14,2.6)));
   beacons.push(new T.Matrix4().compose(new T.Vector3(cos(a)*80,crownY+46.2,sin(a)*80),new T.Quaternion(),new T.Vector3(1.5,1.5,1.5)));
  }
  vrSbInstanced(unitBox,matTitan,struts,false);
  vrSbInstanced(unitBox,matSteel,masts,false);
  vrSbInstanced(new T.SphereGeometry(1,8,6),vrSb.beaconMat,beacons,false);
  // comms mast
  const mast=new T.Mesh(new T.CylinderGeometry(4.2,15,72,24),matDark);mast.position.y=crownY+62+36;world.add(mast);
  const needle=new T.Mesh(new T.CylinderGeometry(1.1,3.4,86,12),matTitan);needle.position.y=crownY+134+43;world.add(needle);
  const mItems=[],mGlow=[];
  for(const [rr,ty,tube] of [[24,crownY+96,.6],[12,crownY+128,.42],[5,crownY+172,.3],[2.4,crownY+214,.24]]){
   mItems.push({geo:new T.TorusGeometry(rr,tube,8,40),matrix:new T.Matrix4().compose(new T.Vector3(0,ty,0),rx,new T.Vector3(1,1,1))});
   mGlow.push({geo:new T.TorusGeometry(rr+.4,ty<crownY+150?.16:.1,6,40),matrix:new T.Matrix4().compose(new T.Vector3(0,ty,0),rx,new T.Vector3(1,1,1))});
  }
  world.add(new T.Mesh(vrSbMerge(mItems),matTitan));world.add(new T.Mesh(vrSbMerge(mGlow),new T.MeshBasicMaterial({color:VR_SB_COL.violet,toneMapped:false})));
  const tip=new T.Mesh(new T.SphereGeometry(1.8,10,8),vrSb.beaconMat);tip.position.y=crownY+222;world.add(tip);
  vrSb.stat.parts+=8;
  vrSb.crownY=crownY;
 }

 // --- portals: flange rings where the containment vessel meets the tower wall ---
 {
  const flange=[],flangeGlow=[];
  for(const p of passages){
   for(const s of [p.sIn,p.sOut]){
    const m=vrSbFrameMatrix(s,0,VR_SKYBOUND.tubeBase);
    const q=new T.Quaternion().setFromRotationMatrix(m);
    flange.push({m:new T.Matrix4().compose(new T.Vector3().setFromMatrixPosition(m),q,new T.Vector3(12.5,12.5,12.5))});
    flangeGlow.push({m:new T.Matrix4().compose(new T.Vector3().setFromMatrixPosition(m),q,new T.Vector3(13.6,13.6,13.6))});
   }
  }
  vrSbInstanced(new T.TorusGeometry(1,.045,8,48),matTitan,flange,false);
  vrSbInstanced(new T.TorusGeometry(1,.016,6,48),matGlow,flangeGlow,false);
  vrSb.gateGlowMat=matGlow;
 }
 vrSb.stat.parts+=3;
}

/* ---------- containment vessel + transit corridors ---------- */
function vrSkyboundBuildVessel(){
 const R=VR_SKYBOUND_ROUTE,L=R.L,TR=VR_SKYBOUND.towerRadius;
 const inTower=s=>R.tab[clamp(Math.round(s),0,L)].rad<TR+1.5;
 const outer=vrSbArchProfile(VR_SKYBOUND.tubeRadius,10,VR_SKYBOUND.tubeBase);
 const inner=vrSbArchProfile(VR_SKYBOUND.tubeRadius-.22,10,VR_SKYBOUND.tubeBase);
 const glass=new T.MeshPhysicalMaterial({
  color:0x86d2ff,roughness:.1,metalness:.08,clearcoat:.95,clearcoatRoughness:.06,
  transparent:true,opacity:.115,side:T.DoubleSide,depthWrite:false,envMapIntensity:1.1
 });
 const ceramic=new T.MeshPhysicalMaterial({
  color:0xa6c8ff,roughness:.16,metalness:.1,transparent:true,opacity:.05,
  side:T.DoubleSide,depthWrite:false,envMapIntensity:.8
 });
 const matDark=standard(0x142235,.42,.74);
 const matSteel=standard(0x8ea4bd,.3,.82);
 const matTitan=standard(0xb6c8db,.24,.86);
 const matConduit=new T.MeshBasicMaterial({color:VR_SB_COL.cyan,toneMapped:false});
 const matSeal=new T.MeshBasicMaterial({color:0xe9f6ff,toneMapped:false});
 const matViolet=new T.MeshBasicMaterial({color:VR_SB_COL.violet,toneMapped:false});
 const matAmber=new T.MeshBasicMaterial({color:VR_SB_COL.amber,toneMapped:false});

 // dual transparent pressure shells (skip the tower corridors)
 vrSbSweep(outer,0,L,3,glass,14,inTower);
 vrSbSweep(inner,0,L,6,ceramic,14,inTower);
 vrSb.stat.parts+=2;

 // lower pressure side panels closing the gap from road edge to arch base
 for(const side of [-1,1]){
  vrSbSweep([[side*9.0,-.42],[side*10.62,VR_SKYBOUND.tubeBase]],0,L,3,matDark,12,inTower);
  // energy conduit along each road edge
  vrSbSweep([[side*8.66,.80],[side*8.66,.92]],0,L,3,matConduit,12,inTower);
  // edge seal line
  vrSbSweep([[side*8.42,.03],[side*8.28,.03]],0,L,3,matSeal,12,inTower);
  // outer maintenance light line on the vessel shoulder
  vrSbSweep([[side*9.55,5.55],[side*9.68,5.72]],0,L,3,side<0?matViolet:matAmber,12,inTower);
  // roof carbon reinforcement stringers
  for(const ang of [.42,1.05]){
   const a=side*ang,rr=VR_SKYBOUND.tubeRadius-.1;
   const cx=sin(a)*rr,cy=cos(a)*rr+VR_SKYBOUND.tubeBase;
   vrSbSweep([[cx-.07,cy],[cx+.07,cy]],0,L,4,matSteel,12,inTower);
  }
 }
 vrSb.stat.parts+=14;

 // structural ribs every 12 m, heavy isolation frames every 48 m, glow seals every 24 m
 const ribGeo=new T.TorusGeometry(VR_SKYBOUND.tubeRadius-.2,.15,3,10,PI);
 ribGeo.translate(0,VR_SKYBOUND.tubeBase,0);
 const frameGeo=new T.TorusGeometry(VR_SKYBOUND.tubeRadius-.05,.36,4,12,PI);
 frameGeo.translate(0,VR_SKYBOUND.tubeBase,0);
 const sealGeo=new T.TorusGeometry(VR_SKYBOUND.tubeRadius-.55,.07,3,10,PI);
 sealGeo.translate(0,VR_SKYBOUND.tubeBase,0);
 const ribs=[],frames=[],seals=[],brackets=[];
 let ribN=0,frameN=0;
 for(let s=6;s<L-4;s+=12){
  if(inTower(s))continue;
  const m=vrSbFrameMatrix(s,0,0);
  ribs.push(m);ribN++;
  if(Math.round(s)%48===6){
   frames.push(vrSbFrameMatrix(s,0,0));frameN++;
   for(const side of [-1,1]){
    brackets.push(vrSbFrameMatrix(s,side*9.15,.45).multiply(new T.Matrix4().makeScale(.58,1.45,.58)));
    brackets.push(vrSbFrameMatrix(s,side*9.3,1.5).multiply(new T.Matrix4().makeScale(.72,1.2,1.1)));
   }
  }
  if(Math.round(s)%24===6)seals.push({m:vrSbFrameMatrix(s,0,0),c:(Math.round(s/24)%2)?VR_SB_COL.cyan:VR_SB_COL.violet});
 }
 // side clamps on every rib
 for(let s=6;s<L-4;s+=12){
  if(inTower(s))continue;
  for(const side of [-1,1])brackets.push(vrSbFrameMatrix(s,side*9.12,.42).multiply(new T.Matrix4().makeScale(.5,1.3,.5)));
 }
 vrSbInstanced(ribGeo,matTitan,ribs,false);
 vrSbInstanced(frameGeo,matDark,frames,false);
 vrSbInstanced(sealGeo,new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}),seals,false);
 vrSbInstanced(unitBox,matSteel,brackets,false);
 vrSb.stat.ribs=ribN;vrSb.stat.frames=frameN;

 // opaque ribbed transit corridors threading the megatower core
 const corridorGeo=vrSbArchProfile(12.2,14,VR_SKYBOUND.tubeBase);
 const corRibGeo=new T.TorusGeometry(11.85,.42,5,18,PI);
 corRibGeo.translate(0,VR_SKYBOUND.tubeBase,0);
 const corLightGeo=new T.BoxGeometry(4.6,.16,1.05);
 const corLights=[];
 for(const p of R.passages){
  const s0=p.sIn-5,s1=p.sOut+5;
  const cm=new T.MeshStandardMaterial({color:0x0e1a2c,roughness:.52,metalness:.6,side:T.DoubleSide});
  vrSbSweep(corridorGeo,s0,s1,1,cm,8,null);
  // outer hull so the corridor reads as a solid tube from the gallery
  const hullMat=standard(0x1b2c44,.4,.76);
  const hull=vrSbArchProfile(12.75,14,VR_SKYBOUND.tubeBase);
  vrSbSweep(hull,s0,s1,1,hullMat,8,null);
  const cRibs=[],cLights=[],cStrips=[];
  for(let s=s0+1;s<=s1-1;s+=4){
   cRibs.push(vrSbFrameMatrix(s,0,0));
   if(Math.round(s)%8===1)cLights.push(vrSbFrameMatrix(s,0,11.55).multiply(new T.Matrix4().makeScale(1,1,1)));
  }
  for(const side of [-1,1]){
   vrSbSweep([[side*11.7,2.2],[side*11.7,2.52]],s0,s1,1,side<0?matViolet:matConduit,8,null);
   // chevron guide rail along each corridor wall
   vrSbSweep([[side*11.55,4.4],[side*11.55,4.62]],s0,s1,1,side<0?matViolet:matConduit,8,null);
   vrSbSweep([[side*11.2,.62],[side*11.34,.62]],s0,s1,1,matAmber,8,null);
  }
  vrSbInstanced(corRibGeo,matSteel,cRibs,false);
  vrSbInstanced(corLightGeo,new T.MeshBasicMaterial({color:0xd8f4ff,toneMapped:false}),cLights,false);
  // overhead transit banner just before the portal
  {
   const sb=vrSbFrameMatrix(s0-9,0,0);
   const tex=vrSkyboundSignTex("MEGATOWER TRANSIT","CORE "+(p.id+1)+" · "+p.altCore.toFixed(1)+" KM · "+p.inSamples+" M THROUGH THE SHAFT","#b58cff");
   const sign=new T.Mesh(new T.PlaneGeometry(18,2.5),new T.MeshBasicMaterial({map:tex,transparent:true,side:T.DoubleSide,toneMapped:false}));
   const pp=point(s0-9,0,15.4);
   sign.position.copy(pp);sign.rotation.y=-R.tab[clamp(Math.round(s0-9),0,R.L)].h;
   world.add(sign);
  }
  vrSb.stat.parts+=5;
 }
}

/* ---------- suspended maglev network ---------- */
function vrSbCarGeometry(){
 // merged vertex-coloured car body (long axis Z, hangs below the rail at y=0)
 const body=[],glow=[];
 const B=(x,y,z,w,h,d,c)=>body.push({x,y,z,w,h,d,c});
 const G=(x,y,z,w,h,d,c)=>glow.push({x,y,z,w,h,d,c});
 B(0,-3.95,0,4.1,3.4,11.2,0x9fb6cc);          // pressure hull
 B(0,-3.55,0,4.18,1.5,10.6,0x1b2b3f);         // graphite livery band
 B(0,-2.25,0,3.3,.42,10.4,0xcfe0f0);          // roof spine
 B(0,-5.72,0,3.7,.34,10.3,0x24364d);          // underframe
 B(0,-3.95,-5.65,3.6,2.3,.5,0x16233a);        // nose cap
 B(0,-3.95,5.65,3.6,2.3,.5,0x16233a);         // tail cap
 for(const side of [-1,1]){
  for(let j=0;j<6;j++)B(side*2.06,-3.5,-4.2+j*1.68,.08,.82,1.22,0x0c1728);
  B(side*2.1,-4.75,0,.1,.16,10.5,0x2a3d55);
  G(side*2.13,-4.9,0,.06,.08,10.2,VR_SB_COL.cyan);
  G(side*2.13,-2.5,0,.05,.05,9.6,VR_SB_COL.ice);
 }
 for(const z of [-3.5,3.5]){
  B(0,-1.45,z,1.08,2.25,1.12,0x8ea4bd);       // bogie arm to the rail
  B(0,-.5,z,2.7,.66,1.95,0x22344a);           // magnetic bogie
  G(0,-.13,z,2.45,.14,1.8,VR_SB_COL.cyan);    // maglev shoe
  G(0,-2.5,z,1.5,.12,.3,VR_SB_COL.ice);
 }
 G(0,-5.95,0,2.6,.1,8.6,0x2f7dff);             // underglow
 return {body:vrSbBoxCloud(body),glow:vrSbBoxCloud(glow)};
}
function vrSbBoxCloud(parts){
 const pos=[],nor=[],col=[],c=new T.Color();
 const faces=[
  [[1,0,0],[0,0,-1],[0,1,0]],[[-1,0,0],[0,0,1],[0,1,0]],
  [[0,1,0],[1,0,0],[0,0,-1]],[[0,-1,0],[1,0,0],[0,0,1]],
  [[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[-1,0,0],[0,1,0]]
 ];
 for(const p of parts){
  c.set(p.c);
  const hx=p.w*.5,hy=p.h*.5,hz=p.d*.5;
  for(const [n,u,v] of faces){
   const cx=p.x+n[0]*hx,cy=p.y+n[1]*hy,cz=p.z+n[2]*hz;
   const ux=u[0]*hx,uy=u[1]*hy,uz=u[2]*hz;
   const vx=v[0]*hx,vy=v[1]*hy,vz=v[2]*hz;
   const quad=[[-1,-1],[1,-1],[1,1],[-1,1]];
   const idx=[0,1,2,0,2,3];
   for(const k of idx){
    const [a,b]=quad[k];
    pos.push(cx+ux*a+vx*b,cy+uy*a+vy*b,cz+uz*a+vz*b);
    nor.push(n[0],n[1],n[2]);
    col.push(c.r,c.g,c.b);
   }
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
 g.setAttribute("normal",new T.Float32BufferAttribute(nor,3));
 g.setAttribute("color",new T.Float32BufferAttribute(col,3));
 g.computeBoundingSphere();
 return g;
}
function vrSkyboundBuildTrains(){
 const R=VR_SKYBOUND_ROUTE;
 const matTitan=standard(0x8ea4bd,.3,.82);
 const matDark=standard(0x1a2a40,.42,.74);
 const matGlow=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false});
 const matBody=new T.MeshStandardMaterial({vertexColors:true,roughness:.34,metalness:.72,envMapIntensity:1.1});
 const matLamp=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
 const car=vrSbCarGeometry();
 const guides=[
  {radius:249,y:78,speed:.205,phase:.6,dir:1},
  {radius:258,y:238,speed:-.225,phase:2.1,dir:-1},
  {radius:247,y:398,speed:.195,phase:4.2,dir:1},
  {radius:260,y:556,speed:-.24,phase:.1,dir:-1}
 ];
 const railStd=[],railGlow=[],pylons=[];
 const rx=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),PI/2);
 for(const gd of guides){
  const rad=gd.radius,y=gd.y;
  // three concentric rails: guideway, upper suspension rail, lower stabiliser rail
  for(const [rr,ty,tube,c] of [[rad,y,.92,0x8ea4bd],[rad-1.3,y,.2,0x22344a],[rad+1.3,y,.2,0x22344a],[rad+16,y+11,.8,0x8ea4bd],[rad+16,y-44,.72,0x5f7894]]){
   railStd.push({m:new T.Matrix4().compose(new T.Vector3(0,ty,0),rx,new T.Vector3(rr,rr,rr)),c});
  }
  railGlow.push({m:new T.Matrix4().compose(new T.Vector3(0,y-.7,0),rx,new T.Vector3(rad,rad,rad)),c:VR_SB_COL.cyan});
  railGlow.push({m:new T.Matrix4().compose(new T.Vector3(0,y-43.6,0),rx,new T.Vector3(rad+16,rad+16,rad+16)),c:VR_SB_COL.violet});
  for(let i=0;i<24;i++){
   const a=TAU*i/24;
   const p=new T.Vector3(cos(a)*rad,y,sin(a)*rad);
   const up=new T.Vector3(cos(a)*(rad+16),y+11,sin(a)*(rad+16));
   const lo=new T.Vector3(cos(a)*(rad+16),y-44,sin(a)*(rad+16));
   const mid=new T.Vector3(cos(a)*(rad+8),y-16,sin(a)*(rad+8));
   pylons.push(vrSbBeamMatrix(p,up,1.15));
   pylons.push(vrSbBeamMatrix(up,lo,1.3));
   pylons.push(vrSbBeamMatrix(p,lo,.62));
   pylons.push(vrSbBeamMatrix(p,mid,.8));
  }
  // 9-car train: two instanced meshes (hull + emissive)
  const bodyMesh=new T.InstancedMesh(car.body,matBody,9);
  const glowMesh=new T.InstancedMesh(car.glow,matLamp,9);
  bodyMesh.frustumCulled=false;glowMesh.frustumCulled=false;
  world.add(bodyMesh,glowMesh);
  vrSb.trains.push({radius:rad,y,speed:gd.speed,phase:gd.phase,dir:gd.dir,body:bodyMesh,glow:glowMesh,n:9});
 }
 vrSbInstanced(new T.TorusGeometry(1,.0037,5,120),new T.MeshStandardMaterial({color:0xffffff,roughness:.3,metalness:.82}),railStd,false);
 vrSbInstanced(new T.TorusGeometry(1,.0011,4,96),matGlow,railGlow,false);
 vrSbInstanced(unitBox,matTitan,pylons.filter(Boolean),false);
 vrSb.stat.trains=vrSb.trains.length;
 // place trains at t=0 so the first rendered frame is already correct
 vrSkyboundMoveTrains(0);
}
const vrSbTmpP=new T.Vector3(),vrSbTmpD=new T.Vector3(),vrSbTmpF=new T.Vector3(0,0,-1),vrSbTmpQ=new T.Quaternion(),vrSbTmpM=new T.Matrix4(),vrSbTmpS=new T.Vector3(1,1,1);
function vrSkyboundMoveTrains(t){
 for(const tr of vrSb.trains){
  for(let i=0;i<tr.n;i++){
   const a=tr.phase+t*tr.speed-tr.dir*i*11.7/tr.radius;
   vrSbTmpP.set(cos(a)*tr.radius,tr.y,sin(a)*tr.radius);
   vrSbTmpD.set(-sin(a)*tr.dir,0,cos(a)*tr.dir);
   vrSbTmpQ.setFromUnitVectors(vrSbTmpF,vrSbTmpD);
   vrSbTmpM.compose(vrSbTmpP,vrSbTmpQ,vrSbTmpS);
   tr.body.setMatrixAt(i,vrSbTmpM);tr.glow.setMatrixAt(i,vrSbTmpM);
  }
  tr.body.instanceMatrix.needsUpdate=true;tr.glow.instanceMatrix.needsUpdate=true;
 }
}

/* ---------- support arms, checkpoints, gates, summit station ---------- */
function vrSkyboundBuildArms(){
 const R=VR_SKYBOUND_ROUTE,L=R.L,TURNS=VR_SKYBOUND.turns;
 const matSteel=standard(0x5f7894,.36,.8);
 const matTitan=standard(0x9fb4ca,.28,.84);
 const matGlow=new T.MeshBasicMaterial({color:VR_SB_COL.cyan,toneMapped:false});
 const main=[],brace=[],glow=[],saddles=[];
 let count=0;
 for(let rot=0;rot<TURNS;rot++){
  for(let k=0;k<12;k++){
   const u=(k+.5)/12,s=(rot+u)*L/TURNS,m=clamp(Math.round(s),0,L),p=R.tab[m];
   if(p.rad<170)continue;
   if(R.passages.some(q=>abs(q.yCore-(p.y-6))<33))continue;
   const az=Math.atan2(p.z,p.x),ca=cos(az),sa=sin(az);
   // main cantilever chord: tower root -> saddle just inside the ring, clear of the vessel
   const A=new T.Vector3(ca*47.5,p.y-17.5,sa*47.5);
   const B=new T.Vector3(ca*206.5,p.y-5.2,sa*206.5);
   main.push(vrSbBeamMatrix(A,B,2.6,2.2));
   // secondary chord under it (open truss look)
   const A2=new T.Vector3(ca*47.5,p.y-27.5,sa*47.5);
   const B2=new T.Vector3(ca*150,p.y-9.6,sa*150);
   brace.push(vrSbBeamMatrix(A2,B2,1.3,1.3));
   // vertical hangers between the two chords
   for(const rr of [78,112,146]){
    const y1=p.y-17.5+(rr-47.5)*0.0774,y2=p.y-27.5+(rr-47.5)*0.1757;
    brace.push(vrSbBeamMatrix(new T.Vector3(ca*rr,y1-1.2,sa*rr),new T.Vector3(ca*rr,y2+1.2,sa*rr),.8,.8));
   }
   // saddle post carrying the road deck
   saddles.push(new T.Matrix4().compose(new T.Vector3(ca*206.5,p.y-3.6,sa*206.5),new T.Quaternion().setFromAxisAngle(VR_SB_UP,PI/2-az),new T.Vector3(3.6,4.2,3.4)));
   // glow line riding the top of the main chord
   const E=new T.Vector3(ca*84,p.y-17.5+36.5*.0774+1.35,sa*84);
   const F=new T.Vector3(ca*204,p.y-17.5+156.5*.0774+1.35,sa*204);
   glow.push(vrSbBeamMatrix(E,F,.14,.14));
   count++;
  }
 }
 vrSbInstanced(unitBox,matSteel,main.filter(Boolean),false);
 vrSbInstanced(unitBox,matTitan,brace.filter(Boolean),false);
 vrSbInstanced(unitBox,matTitan,saddles,false);
 vrSbInstanced(unitBox,matGlow,glow.filter(Boolean),false);
 vrSb.stat.arms=count;
}
function vrSkyboundBuildCheckpoints(){
 const R=VR_SKYBOUND_ROUTE,L=R.L;
 const matTitan=standard(0xb6c8db,.24,.86);
 const matDark=standard(0x17273c,.44,.72);
 const gateArch=[],gateGlow=[],pylons=[];
 const archGeo=new T.TorusGeometry(12.55,.44,8,44,PI);
 const archGlowGeo=new T.TorusGeometry(12.1,.12,6,44,PI);
 archGeo.translate(0,VR_SKYBOUND.tubeBase,0);archGlowGeo.translate(0,VR_SKYBOUND.tubeBase,0);
 const finArchGeo=new T.TorusGeometry(13.3,.7,8,48,PI);finArchGeo.translate(0,VR_SKYBOUND.tubeBase,0);
 const finGlowGeo=new T.TorusGeometry(12.7,.16,6,48,PI);finGlowGeo.translate(0,VR_SKYBOUND.tubeBase,0);
 for(const cp of R.checkpoints){
  const s=clamp(cp.s,1,L-1.6);
  const m=vrSbFrameMatrix(s,0,0);
  if(cp.finish){
   gateArch.push({geo:finArchGeo,matrix:m});
   gateGlow.push({geo:finGlowGeo,matrix:m});
   const m2=vrSbFrameMatrix(s,0,0).multiply(new T.Matrix4().makeTranslation(0,0,.55));
   gateGlow.push({geo:new T.TorusGeometry(13.9,.2,6,48,PI).translate(0,VR_SKYBOUND.tubeBase,0),matrix:m2});
  }else{
   gateArch.push({geo:archGeo,matrix:m});
   gateGlow.push({geo:archGlowGeo,matrix:m});
  }
  for(const side of [-1,1]){
   const pm=vrSbFrameMatrix(s,side*12.55,.9).multiply(new T.Matrix4().makeScale(1.35,2.6,1.9));
   pylons.push(pm);
  }
  // banner above the arch, facing the approaching car
  if(!cp.finish){
   const zone=R.zones.find(z=>s>=z.s0&&s<z.s1)||R.zones[R.zones.length-1];
   const tex=vrSkyboundSignTex("CHECKPOINT "+String(cp.i).padStart(2,"0"),cp.alt.toFixed(1)+" KM · "+zone.name,"#7dfcff");
   const mat=new T.MeshBasicMaterial({map:tex,transparent:true,side:T.DoubleSide,toneMapped:false});
   const sign=new T.Mesh(new T.PlaneGeometry(17.5,2.45),mat);
   const p=point(s,0,15.9);
   sign.position.copy(p);sign.rotation.y=-cp.h;
   world.add(sign);
  }
 }
 // merge the arch rings (titanium frame + glow line) into two meshes
 {
  const parts=[];
  for(const g of gateArch){parts.push(g);}
  const merged=vrSbMerge(parts);
  const mesh=new T.Mesh(merged,matTitan);world.add(mesh);
  const glowParts=[];
  for(const g of gateGlow)glowParts.push(g);
  const gm=new T.Mesh(vrSbMerge(glowParts),new T.MeshBasicMaterial({color:VR_SB_COL.cyan,toneMapped:false}));
  world.add(gm);vrSb.gateGlowMat=gm.material;
 }
 vrSbInstanced(unitBox,matDark,pylons,false);
 // start gantry banner
 {
  const s=7;
  const tex=vrSkyboundSignTex("SKYBOUND CIRCUIT","72.4 KM MEGATOWER · 6 ROTATIONS · 2 CORE TRANSITS","#ffd27a");
  const sign=new T.Mesh(new T.PlaneGeometry(19,2.6),new T.MeshBasicMaterial({map:tex,transparent:true,side:T.DoubleSide,toneMapped:false}));
  sign.position.copy(point(s,0,15.9));sign.rotation.y=-heading(s);world.add(sign);
 }
 // finish / summit station: platform ring, gantry banner and terminal bulkhead
 {
  const s=L-1.2;
  const tex=vrSkyboundSignTex("ORBITAL CROWN","72.4 KM · SUMMIT STATION · 6 ROTATIONS COMPLETE","#ffd27a");
  const sign=new T.Mesh(new T.PlaneGeometry(19.5,2.6),new T.MeshBasicMaterial({map:tex,transparent:true,side:T.DoubleSide,toneMapped:false}));
  sign.position.copy(point(s,0,16.4));sign.rotation.y=-heading(s);world.add(sign);
  const m=vrSbFrameMatrix(L-2.4,0,0);
  const wall=new T.Mesh(new T.BoxGeometry(30,17,1.3),matDark);
  wall.applyMatrix4(m);wall.translateZ(-2.4);world.add(wall);
  const ringM=vrSbFrameMatrix(L-2.0,0,VR_SKYBOUND.tubeBase);
  const ring=new T.Mesh(new T.TorusGeometry(12.9,.5,8,44),new T.MeshBasicMaterial({color:VR_SB_COL.gold,toneMapped:false}));
  ring.applyMatrix4(ringM);world.add(ring);
  const deck=new T.Mesh(new T.CylinderGeometry(24,20,2.4,36),matDark);
  deck.position.copy(point(L-1.2,0,-3.2));world.add(deck);
  const deckGlow=new T.Mesh(new T.TorusGeometry(23.6,.22,6,48),new T.MeshBasicMaterial({color:VR_SB_COL.gold,toneMapped:false}));
  deckGlow.position.copy(point(L-1.2,0,-1.9));deckGlow.rotation.x=PI/2;world.add(deckGlow);
  // sky bridge linking the tower shaft to the summit station
  const p0=point(L-1.2,0,-2.6);
  const beam=vrSbBeamMatrix(new T.Vector3(40,602.6,0),new T.Vector3(p0.x*.94,602.2,p0.z*.94),2.8,1.9);
  if(beam)vrSbInstanced(unitBox,matTitan,[beam],false);
 }
 vrSb.stat.checks=R.checkpoints.length;
}

/* ---------- cloud sea ---------- */
function vrSkyboundBuildClouds(){
 const R=VR_SKYBOUND_ROUTE;
 const tex=vrSkyboundCloudTex();
 const mat=new T.MeshBasicMaterial({map:tex,transparent:true,opacity:.86,depthWrite:false,side:T.DoubleSide,fog:true,color:0xffffff});
 const grp=new T.Group();world.add(grp);
 for(const [inner,outer,y,rep,rot] of [[92,1500,-64,7,0],[92,820,-100,4,.6],[92,1500,-142,6,1.1]]){
  const g=new T.RingGeometry(inner,outer,72,10);
  const uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*rep,uv.getY(i)*rep);
  g.rotateX(-PI/2);
  const m=new T.Mesh(g,mat);m.position.y=y;m.rotation.y=rot;m.renderOrder=2;m.frustumCulled=false;grp.add(m);
 }
 vrSb.cloudMat=mat;vrSb.cloudGroup=grp;
}

/* ---------- world orchestration ---------- */
function vrSkyboundBuildWorld(){
 vrSb.ready=false;
 vrSkyboundSamples();
 camera.far=9000;camera.updateProjectionMatrix();
 // gear plan (before the meshes are built by vrBuildTrackGear)
 vrGear=[];vrZones=[];vrSplits=[];vrTunnels=[];vrBridges=[];vrCore=null;
 vrSkyboundPlanGear();
 vrSkyboundMakeSky();
 const marks={};let mk=world.children.length;
 const step=name=>{marks[name]=[mk,world.children.length];mk=world.children.length;};
 makeRoad();step("road");
 vrSkyboundBuildTower();step("tower");
 vrSkyboundBuildVessel();step("vessel");
 vrSkyboundBuildTrains();step("trains");
 vrSkyboundBuildArms();step("arms");
 vrSkyboundBuildCheckpoints();step("checkpoints");
 vrSkyboundBuildClouds();step("clouds");
 vrBuildTrackGear();step("gear");
 vrSb.marks=marks;
 vrSkyboundReset();
 vrSb.ready=true;
 vrSkyboundLightingAt(0);
 vrSkyboundMoveTrains(0);
}
/* Debug: hide one Skybound layer (road/tower/vessel/trains/arms/checkpoints/clouds/gear). */
function vrSkyboundHide(name,on){
 const m=vrSb.marks&&vrSb.marks[name];
 if(!m)return false;
 for(let i=m[0];i<m[1];i++)if(world.children[i])world.children[i].visible=on;
 return true;
}

/* ---------- gear: pads, nitro cells, roadblocks, sliding barriers ---------- */
function vrSkyboundPlanGear(){
 const R=VR_SKYBOUND_ROUTE;if(!R)return;
 const L=R.L,rotL=L/6;
 const push=(type,s,x,extra)=>vrGear.push({type,s:clamp(s,20,L-40),x,cd:0,active:true,alive:true,timer:0,...extra});
 // boost pads: launch straight, mid-rotation straights and every tower exit
 for(let k=0;k<6;k++){
  push("pad",k*rotL+150,(k%2?-2.4:2.4),{w:6.4});
  push("pad",k*rotL+rotL*.72,(k%2?2.4:-2.4),{w:6.4});
 }
 for(const p of R.passages)push("pad",p.sOut+58,0,{w:7.2});
 // nitro cells: one per checkpoint sector
 for(let i=0;i<12;i++)push("nitro",(i+.5)*L/12,((i%3)-1)*2.9,{});
 // smashable roadblocks
 for(let i=0;i<4;i++)push("smash",L*(.17+i*.21),(i%2?1:-1)*5.6,{w:3.6});
 // sliding magnetic barriers
 push("hazard",L*.31,0,{w:3.9,amp:5.2,phase:.4,speed:.58});
 push("hazard",L*.69,0,{w:3.9,amp:5.2,phase:2.6,speed:.66});
 push("hazard",L*.93,0,{w:3.9,amp:4.6,phase:4.4,speed:.74});
 vrGear.sort((a,b)=>a.s-b.s);
}

/* ---------- per-frame update: sky, fog, trains, clouds, sector text ---------- */
function vrSkyboundLightingAt(alt){
 alt=clamp(alt,0,1);
 if(scene.fog){
  scene.fog.color.copy(vrSbFogLow).lerp(vrSbFogHigh,alt);
  scene.fog.density=lerp(.00125,.00022,alt);
 }
 hemi.color.copy(vrSbHemiLow).lerp(vrSbHemiHigh,alt);
 hemi.groundColor.copy(vrSbGroundLow).lerp(vrSbGroundHigh,alt);
 hemi.intensity=lerp(2.05,1.05,alt);
 sun.color.copy(vrSbSunLow).lerp(vrSbSunHigh,alt);
 sun.intensity=lerp(3.25,4.35,alt);
 rimLight.intensity=lerp(1.25,2.15,alt);
 renderer.toneMappingExposure=lerp(1.08,1.2,alt);
}
function vrSkyboundUpdate(dt){
 const R=VR_SKYBOUND_ROUTE;if(!R)return;
 if(state!=="paused")WTclock+=dt;
 const t=WTclock;
 const s=state==="preview"?preview.s:(state==="garage"?0:clamp(renderPlayer.s,0,R.L));
 const m=clamp(Math.round(s),0,R.L);
 const alt=clamp(R.tab[m].y/R.climb,0,1);
 if(vrSb.skyMat){
  vrSb.skyMat.uniforms.altitude.value=alt;
  vrSb.skyMat.uniforms.time.value=t;
 }
 vrSkyboundLightingAt(alt);
 vrSkyboundMoveTrains(t);
 if(vrSb.cloudMat)vrSb.cloudMat.opacity=lerp(.88,.10,clamp(alt*1.7,0,1));
 if(vrSb.cloudGroup)vrSb.cloudGroup.rotation.y=t*.0007;
 if(vrSb.beaconMat)vrSb.beaconMat.color.setRGB(1,.24,.32).multiplyScalar(.5+.5*(.5+.5*sin(t*3.1)));
 if(vrSb.gateGlowMat&&vrSb.cpFlash>0){
  vrSb.cpFlash=max(0,vrSb.cpFlash-dt*2.4);
  vrSb.gateGlowMat.color.setHex(VR_SB_COL.cyan).lerp(new T.Color(0xffffff),vrSb.cpFlash);
 }
 if(state==="race"||state==="countdown"){
  const sector=vrSkyboundZoneName(s);
  const el=document.getElementById("wtSector");
  if(el){
   const g=grade(s);
   const txt=sector+" · "+vrSkyboundAltKm(s).toFixed(1)+" KM · "+(g>=0?"+":"")+Math.round(g*100)+"%";
   if(el.textContent!==txt)el.textContent=txt;
  }
  if(WTsector!==sector){
   if(WTsector!==-1&&messageTime<=0&&elapsed>4)announce(sector,1.25,"#aaf7ff");
   WTsector=sector;
  }
 }else if(state==="garage")WTsector=-1;
 vrUpdateStuntVisuals(dt);
}

/* ---------- physics hook: checkpoints, tower transit, reset ---------- */
function vrSkyboundReset(){
 vrSb.cp=0;vrSb.cpTimes=[];vrSb.cpFlash=0;vrSb.insideTower=false;vrSb.insideCorridor=false;
}
function vrSkyboundStep(prevS,s,dt){
 const R=VR_SKYBOUND_ROUTE;
 if(!R||trackIndex!==VR_SKYBOUND_INDEX)return;
 // ordered checkpoint gates
 while(vrSb.cp<R.checkpoints.length){
  const cp=R.checkpoints[vrSb.cp];
  if(s<cp.s)break;
  vrSb.cp++;
  if(cp.finish)break;
  vrSb.cpTimes.push(elapsed);
  player.nitro=min(100,player.nitro+14);
  vrSb.cpFlash=1;
  announce("CHECKPOINT "+String(vrSb.cp).padStart(2,"0")+" / 12 · +14 NOS",1.1,"#7dfcff");
  beep(880,.09,.07,"triangle");
 }
 // tower transit state (for the HUD + subtle camera/tunnel hint)
 const p=R.tab[clamp(Math.round(s),0,R.L)];
 const corridor=p.rad<VR_SKYBOUND.towerRadius+1.5;
 if(corridor&&!vrSb.insideCorridor&&elapsed>1.5){
  announce("MEGATOWER TRANSIT · CORE "+(p.pass===0?"1":"2"),1.15,"#b58cff");
  beep(140,.2,.12,"sawtooth");
 }
 vrSb.insideCorridor=corridor;
 vrSb.insideTower=p.inTower;
}

/* ---------- HUD panel ---------- */
function vrSkyboundHud(){
 const on=trackIndex===VR_SKYBOUND_INDEX&&!!VR_SKYBOUND_ROUTE;
 if(on!==vrSb.hudOn){
  vrSb.hudOn=on;
  const el=$("skyHud");if(el)el.classList.toggle("hide",!on);
 }
 if(!on)return;
 const R=VR_SKYBOUND_ROUTE;
 const s=clamp(player.s,0,R.L);
 const alt=vrSkyboundAltKm(s);
 vrSetText("skyAlt",alt.toFixed(1));
 const fill=$("skyAltFill");
 if(fill)fill.style.width=clamp((alt-12)/60.4*100,0,100)+"%";
 vrSetText("skyZone",vrSkyboundZoneName(s));
 vrSetText("skyCp",String(vrSb.cp).padStart(2,"0")+" / 12");
 vrSetText("skyRot","ROT "+String(clamp(Math.floor(s/(R.L/6))+1,1,6))+" / 6");
 const g=abs(player.v)*abs(player.v)*abs(curvature(s))/9.81;
 vrSetText("skyG",g.toFixed(2));
 const ge=$("skyG");
 if(ge)ge.style.color=g>2.8?"#ffad54":"#63efff";
}

/* ---------- coil minimap ---------- */
function vrSkyboundDrawMap(){
 const R=VR_SKYBOUND_ROUTE;if(!R)return;
 const W=380,cx=190,top=42,bot=330,amp=74;
 mc.clearRect(0,0,W,W);
 mc.lineJoin="round";mc.lineCap="round";
 // tower silhouette
 mc.fillStyle="#0d1b30";
 mc.beginPath();mc.roundRect(cx-9,top-8,18,bot-top+24,6);mc.fill();
 mc.strokeStyle="#2f4d74";mc.lineWidth=1.5;mc.stroke();
 // coil path
 const N=420;
 const px=[],py=[];
 for(let i=0;i<=N;i++){
  const s=R.L*i/N,p=R.tab[clamp(Math.round(s),0,R.L)];
  const az=Math.atan2(p.z,p.x),rad=clamp(p.rad/VR_SKYBOUND.R*amp,0,amp);
  px.push(cx+cos(az)*rad);py.push(bot-(s/R.L)*(bot-top)+sin(az)*rad*.12);
 }
 const strokePath=(from,to,style,width,blur)=>{
  mc.beginPath();
  for(let i=from;i<=to;i++){if(i===from)mc.moveTo(px[i],py[i]);else mc.lineTo(px[i],py[i]);}
  mc.strokeStyle=style;mc.lineWidth=width;
  mc.shadowColor=blur||"transparent";mc.shadowBlur=blur?10:0;
  mc.stroke();mc.shadowBlur=0;
 };
 strokePath(0,N,"#0a1628",10);
 strokePath(0,N,"#6f86a8",5);
 const prog=clamp(player.s/R.L,0,1),pi=Math.round(prog*N);
 if(pi>0)strokePath(0,pi,"#00ecff",5,"#00ecff");
 // checkpoint ticks
 for(const cp of R.checkpoints){
  const i=Math.round(cp.s/R.L*N),done=cp.i<=vrSb.cp;
  mc.fillStyle=done?"#c8ff45":"#ffd45e";
  mc.beginPath();mc.arc(px[i],py[i],done?3.6:3,0,TAU);mc.fill();
 }
 // rival markers (same coil projection)
 for(let k=0;k<enemies.length;k++){
  const e=enemies[k];
  if(e.eliminated||e.s<0||e.s>R.L)continue;
  const p=R.tab[clamp(Math.round(e.s),0,R.L)];
  const az=Math.atan2(p.z,p.x),rad=clamp(p.rad/VR_SKYBOUND.R*amp,0,amp);
  mc.fillStyle=mode===4&&e.infected?"#ff2b55":enemyColors[k];
  mc.beginPath();
  mc.arc(cx+cos(az)*rad,bot-(e.s/R.L)*(bot-top)+sin(az)*rad*.12,3.2,0,TAU);
  mc.fill();
 }
 // player marker
 const i0=Math.round(prog*N),p0=R.tab[clamp(Math.round(player.s),0,R.L)];
 mc.save();mc.translate(px[i0],py[i0]);
 mc.fillStyle="#caff3f";mc.shadowColor="#bcff35";mc.shadowBlur=14;
 mc.beginPath();mc.moveTo(0,-9);mc.lineTo(7,7);mc.lineTo(0,3);mc.lineTo(-7,7);mc.closePath();mc.fill();
 mc.restore();
 // altitude labels
 mc.fillStyle="#9fd8ff";mc.font="900 11px Arial";mc.textAlign="left";
 mc.fillText("72.4 KM",cx+14,top+6);
 mc.fillText("12.0 KM",cx+14,bot+4);
 mc.fillStyle="#5f7ba3";mc.font="700 9px Arial";
 mc.fillText("SKYBOUND · 6 ROTATIONS",10,W-10);
}

/* ---------- architectural camera (mode 3, Skybound only) ---------- */
function vrSkyboundArchCamera(dt){
 const rs=renderPlayer.s,rx=renderPlayer.x;
 const f=vrSurfaceFrame(rs);
 const F=V(f.F.x,f.F.y,f.F.z),U=V(f.U.x,f.U.y,f.U.z);
 const base=point(rs,rx);
 const out=V(base.x,0,base.z);
 if(out.lengthSq()<1)out.copy(V(f.R.x,0,f.R.z));
 out.normalize();
 const R=VR_SKYBOUND_ROUTE,mp=R.tab[clamp(Math.round(rs),0,R.L)];
 if(mp.rad<VR_SKYBOUND.towerRadius+2){
  // inside a tower transit corridor: stay inside the tube, low on the left wall
  desiredCamera.copy(base).addScaledVector(V(f.R.x,f.R.y,f.R.z),-6.3).addScaledVector(F,-8.2).addScaledVector(U,2.7);
  desiredTarget.copy(base).addScaledVector(F,9.5).addScaledVector(U,1.0);
 }else{
  desiredCamera.copy(base).addScaledVector(out,17.8).addScaledVector(F,-6.8);
  desiredCamera.y+=7.4;
  desiredTarget.copy(base).addScaledVector(F,10).addScaledVector(U,1.1);
 }
 camera.up.set(0,1,0);
 if(snapCamera){
  camera.position.copy(desiredCamera);cameraTarget.copy(desiredTarget);snapCamera=false;
 }else{
  camera.position.lerp(desiredCamera,1-Math.exp(-dt*9));
  cameraTarget.lerp(desiredTarget,1-Math.exp(-dt*10));
 }
 camera.lookAt(cameraTarget);
 camera.fov=smooth(camera.fov,58+abs(player.v)*.06,4,dt);
 camera.updateProjectionMatrix();
 hero.visible=true;
}


/* Debug: raycast across the ribbon at s from (x0,h0) toward (x1,h1). */
function vrSkyboundRayAt(s,x0,h0,x1,h1){
 world.updateMatrixWorld(true);
 const a=point(s,x0,h0),b=point(s,x1,h1);
 const dir=new T.Vector3().subVectors(b,a),len=dir.length();
 const rc=new T.Raycaster(a,dir.multiplyScalar(1/len),.01,len);
 rc.camera=camera;
 return rc.intersectObject(world,true).filter(h=>h.object.visible&&!h.object.isSprite).slice(0,5).map(h=>{
  const o=h.object;let im=null;
  if(o.isInstancedMesh&&h.instanceId!==undefined){
   const m=new T.Matrix4();o.getMatrixAt(h.instanceId,m);
   const pp=new T.Vector3(),q=new T.Quaternion(),sc=new T.Vector3();m.decompose(pp,q,sc);
   im={p:[+pp.x.toFixed(1),+pp.y.toFixed(1),+pp.z.toFixed(1)],s:[+sc.x.toFixed(2),+sc.y.toFixed(2),+sc.z.toFixed(2)]};
  }
  return{d:+h.distance.toFixed(2),geo:o.geometry?o.geometry.type:"-",mat:o.material&&o.material.color?o.material.color.getHexString():"",inst:o.isInstancedMesh?o.count:0,iid:h.instanceId,im,pt:[+h.point.x.toFixed(1),+h.point.y.toFixed(1),+h.point.z.toFixed(1)]};
 });
}
/* Debug: raycast from the active camera through a normalised screen point. */
function vrSkyboundRayCam(nx,ny){
 world.updateMatrixWorld(true);camera.updateMatrixWorld(true);
 const rc=new T.Raycaster();rc.setFromCamera(new T.Vector2(nx,ny),camera);
 return rc.intersectObject(world,true).filter(h=>h.object.visible&&!h.object.isSprite).slice(0,5).map(h=>{
  const o=h.object;let im=null;
  if(o.isInstancedMesh&&h.instanceId!==undefined){
   const m=new T.Matrix4();o.getMatrixAt(h.instanceId,m);
   const pp=new T.Vector3(),q=new T.Quaternion(),sc=new T.Vector3();m.decompose(pp,q,sc);
   im={p:[+pp.x.toFixed(1),+pp.y.toFixed(1),+pp.z.toFixed(1)],s:[+sc.x.toFixed(2),+sc.y.toFixed(2),+sc.z.toFixed(2)]};
  }
  return{d:+h.distance.toFixed(2),geo:o.geometry?o.geometry.type:"-",mat:o.material&&o.material.color?o.material.color.getHexString():"",inst:o.isInstancedMesh?o.count:0,iid:h.instanceId,im,pt:[+h.point.x.toFixed(1),+h.point.y.toFixed(1),+h.point.z.toFixed(1)]};
 });
}

/* ---------- debug ---------- */
function vrSkyboundInfo(){
 const R=VR_SKYBOUND_ROUTE;
 if(!R||trackIndex!==VR_SKYBOUND_INDEX)return null;
 return{
  length:R.L,climb:R.climb,rotations:R.rotations.length,passages:R.passages.map(p=>({id:p.id,s0:+p.s0.toFixed(1),s1:+p.s1.toFixed(1),altKm:+p.altCore.toFixed(2),sIn:p.sIn,sOut:p.sOut,samples:p.inSamples})),
  checkpoints:R.checkpoints.map(c=>({i:c.i,s:+c.s.toFixed(0),altKm:+c.alt.toFixed(2),finish:!!c.finish})),
  zones:R.zones.map(z=>({name:z.name,s0:+z.s0.toFixed(0),s1:+z.s1.toFixed(0)})),
  maxGrade:+R.maxGrade.toFixed(4),meanGrade:+R.meanGrade.toFixed(4),minK:+R.minK.toFixed(5),maxK:+R.maxK.toFixed(5),
  summit:{s:R.summit.s,x:+R.summit.x.toFixed(2),y:+R.summit.y.toFixed(2),z:+R.summit.z.toFixed(2)},
  stat:vrSb.stat,cp:vrSb.cp,cpTimes:vrSb.cpTimes.map(t=>+t.toFixed(2))
 };
}
function vrSkyboundClearance(){
 world.updateMatrixWorld(true);
 const rc=new T.Raycaster(),hits=[];
 rc.camera=camera;
 const R=VR_SKYBOUND_ROUTE;if(!R)return{hits:[],count:0};
 const info=(hit,extra)=>{
  const o=hit.object,g=o.geometry;
  return{d:+hit.distance.toFixed(2),geo:g?g.type:"-",inst:o.isInstancedMesh?o.count:0,
   mat:o.material&&o.material.color?o.material.color.getHexString():"",
   pt:[+hit.point.x.toFixed(1),+hit.point.y.toFixed(1),+hit.point.z.toFixed(1)],...extra};
 };
 for(let s=3;s<R.L-3;s+=6){
  const f=vrSurfaceFrame(s),dir=V(f.F.x,f.F.y,f.F.z);
  for(const x of [-7.4,0,7.4]){
   const p=point(s,x,.85);rc.set(p,dir);rc.near=.05;rc.far=5.2;
   const hit=rc.intersectObject(world,true).find(o=>o.object.visible&&!o.object.isSprite);
   if(hit)hits.push(info(hit,{s,x,h:.85}));
  }
  const up=new T.Raycaster(point(s,0,.4),new T.Vector3(0,1,0),.05,11.0);
  up.camera=camera;
  const uh=up.intersectObject(world,true).find(o=>o.object.visible&&!o.object.isSprite);
  if(uh)hits.push(info(uh,{s,x:0,up:true}));
 }
 return{hits:hits.slice(0,80),count:hits.length};
}
