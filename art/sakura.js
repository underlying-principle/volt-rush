// 07 — Sakura Heights. Metric UVs keep fallen petals and shadows fixed to the tarmac.
function sakuraRoad(mat){
 mat.color.setHex(0x626266);
 if(quality!==1){midnightAsphalt(mat);mat.color.setHex(0x656366);mat.roughness=.65;}
 const old=mat.onBeforeCompile;
 mat.customProgramCacheKey=()=>`sakura-asphalt-${quality}`;
 mat.onBeforeCompile=(sh,r)=>{
  old.call(mat,sh,r);
  sh.uniforms.crown={value:vrTexCache.bloom};
  sh.fragmentShader='uniform sampler2D crown;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 roadXY=vMapUv*vec2(18.,8.);
   float verge=abs(vMapUv.x-.5)*2.;
   float leaf=texture2D(crown,vec2(vMapUv.x*.87+.13,roadXY.y*.054+vMapUv.x*.37)).a;
   float treeShade=smoothstep(.08,.7,leaf)*(.55+.45*sin(roadXY.y*.102))*smoothstep(.05,.95,verge);
   outgoingLight*=vec3(1.)-vec3(.4,.38,.29)*treeShade;
   vec2 cell=roadXY*6.;vec2 ix=floor(cell);
   float seed=fract(52.982*fract(dot(ix,vec2(.06711,.005838))));
   vec2 pt=fract(cell)-vec2(.24+seed*.52,.18+fract(seed*71.)*.64);
   float a=seed*56.;pt=mat2(cos(a),sin(a),-sin(a),cos(a))*pt;
   float petal=(1.-smoothstep(.07,.18,length(pt*vec2(.74,1.55))))*step(seed,.003+.27*pow(verge,9.));
   outgoingLight=mix(outgoingLight,vec3(1.,.55,.66)*(.18+length(outgoingLight)),petal*(1.-smoothstep(.3,1.6,fwidth(cell.y))));
   #include <opaque_fragment>`);
 };
}
function sakuraBuild(){
 const tex=vrTexCache,rand=seeded(71451),L=track.length,low=quality===1;
 const sm=sky.material,pano=tex.fuji||tex.sky0;
 pano.wrapS=T.MirroredRepeatWrapping;pano.wrapT=T.ClampToEdgeWrapping;pano.needsUpdate=true;
 sm.uniforms.fuji={value:pano};
 sm.fragmentShader='uniform sampler2D fuji;\n'+sm.fragmentShader.replace('gl_FragColor=vec4(c,1.0);',`
  vec2 mUV=vec2(skyUV.x*4.+.57,.28+(skyUV.y-.5)*4.85);
  vec3 viewColor=texture2D(fuji,mUV).rgb;
  viewColor*=weights.x*vec3(1.03,1.08,1.15)+weights.y*vec3(1.39,.84,.7)+weights.z*vec3(.036,.059,.14);
  c=mix(viewColor,c,smoothstep(.68,.99,mUV.y));
  gl_FragColor=vec4(c,1.);`);sm.needsUpdate=true;
 const turf=new T.MeshStandardMaterial({vertexColors:true,roughness:.91,side:T.DoubleSide,map:tex.v8_t_grass,bumpMap:low?null:tex.v8_bump,bumpScale:.12});
 const stone=new T.MeshStandardMaterial({map:tex.cliff,roughness:.91,bumpMap:low?null:tex.cliff,bumpScale:.22});
 const bed=addMesh(world,new T.PlaneGeometry(4500,4500),standard(0x374431,.92,.01),mapBounds.x,-53,mapBounds.z);bed.rotation.x=-PI/2;
 // TERRAIN_HELPERS
 const cube=new T.BoxGeometry(),parts=[],columns=[],lamps=[],caps=[],plaques=[];
 const red=0xb12813,black=0x251e22,gold=0xf7bb52;
 const places=[];
 const clear=(s,room)=>!vrZones.some(z=>s>z.s0-room&&s<(z.land||z.s1)+room)&&!vrTunnelAt(s)&&!vrBridgeAt(s)&&abs(s-fly)>90;
 // Coordinates in the level frame, so the uprights stay plumb on a cambered road.
 function local(s){
  const o=point(s),a=heading(s);
  return (list,x,y,z,w,h,d,color,rz=0)=>list.push({x:o.x+cos(a)*x-sin(a)*z,y:o.y+y,z:o.z+sin(a)*x+cos(a)*z,ry:-a,rz,w,h,d,color});
 }
 for(const s of [44,165,740,975,1280,2020,2280,2500,2760,3150,3720,4030,4260,4570,4960,5080]){
  if(!clear(s,25))continue;
  const b=local(s),w=roadHalfWidth(s)+2.24;
  if([-1,1].some(side=>{const p=point(s,w*side);return !vrClearOfRoad(p.x,p.z,1.37)}))continue;
  places.push(s);
  for(const side of [-1,1]){
   const x=w*side;
   b(columns,x,4.35,0,1.05,15.4,1.05,red);
   b(columns,x,.45,0,1.16,3.7,1.16,black);
   for(const y of [2.32,2.52,10.65,11.16])b(columns,x,y,0,1.22,.12,1.22,gold);
   b(columns,x,11.42,0,1.66,.54,1.66,black);
   b(lamps,x*.88,8.22,0,.62,1.24,.62,0xff9e4f);
   for(const y of [7.6,8.83])b(caps,x*.88,y,0,.47,.15,.47,black);
  }
  b(parts,0,9.23,0,2*w+4,.77,.62,red);
  b(parts,0,10.4,0,1.6,2.67,.94,gold);
  b(parts,0,10.4,0,1.42,2.51,1.02,black);
  for(let k=0;k<3;k++)b(plaques,0,9.83+k*.57,.52,.29,.29,.035,gold,PI/4);
  for(let j=-10;j<=10;j++){
   const u=j/10,dx=(w+3.7)/10,x=u*(w+3.7),y=11.93+1.85*u**4,roll=Math.atan(7.4*u**3/(w+3.7));
   b(parts,x,y,0,dx*1.2,.83,1.35,red,roll);
   b(parts,x,y+.54,0,dx*1.21,.22,1.56,gold,roll);
   b(parts,x,y+.91,0,dx*1.2,.62,1.94,black,roll);
  }
 }
 for(let s=8;s<L;s+=20){
  if(!clear(s,9)||places.some(t=>abs(s-t)<6))continue;
  const b=local(s);
  for(const side of [-1,1]){
   const x=(roadHalfWidth(s)+1.86)*side,p=point(s,x);
   if(!vrClearOfRoad(p.x,p.z,1.04))continue;
   b(parts,x,.26,0,.21,5.8,.21,red);
   b(parts,x,1.08,0,.33,1.12,.33,black);
   b(lamps,x,3.54,0,.58,.87,.58,0xffca86);
   for(const y of [3.09,3.99])b(caps,x,y,0,.74,.12,.74,black);
   b(caps,x,4.11,0,.5,.14,.5,black);
   for(const a of [-.27,.27])b(parts,x+a,3.54,.29,.042,.88,.043,black);
  }
 }
 const wood=standard(0xffffff,.55,.13),lit=basic(0xffffff),pillar=new T.CylinderGeometry(.47,.54,1,20);
 for(const obj of [instances(cube,wood,parts,true),instances(pillar,wood,columns,true),instances(cube,lit,lamps),instances(cube,wood,caps),instances(cube,lit,plaques)])obj?.layers.enable(7);
 const cards={};
 for(const key of ['bloom','somei','firs','scrub','pagoda','inn']){
  const map=tex[key]||tex.conifers;
  map.wrapS=map.wrapT=T.ClampToEdgeWrapping;map.needsUpdate=true;
  const m=new T.MeshLambertMaterial({map,alphaTest:.32,side:T.DoubleSide});
  m.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <defaultnormal_vertex>',`#include <defaultnormal_vertex>
    transformedNormal=mat3(viewMatrix)*vec3(0.,1.,0.);`);
   shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
   normal=normalize(mat3(viewMatrix)*vec3(0.,1.,0.));`)};
  if(key==='inn'||key==='pagoda'){m.emissiveMap=map;m.emissive.setHex(0x884326);}
  const g=new T.PlaneGeometry();if(key==='firs'){const uv=g.attributes.uv;for(let i=0;i<4;i++)uv.setX(i,.01+uv.getX(i)*.478)}
  cards[key]={m,g};
 }
 const outcrops=new T.IcosahedronGeometry(.5,1),rocks=[];
 for(let start=0;start<L;start+=258){
  const batches={};for(const k of Object.keys(cards))batches[k]=[];
  for(const side of [-1,1]){
   const town=[];
   function plant(key,s,d,w,h,angle,count,color){
    const p=terrain(s,side,d);
    if(!vrClearOfRoad(p.x,p.z,w*.51+1.2))return;
    shade(s,side,d,w*.64,w*.61,.78);
    for(let k=0;k<count;k++)batches[key].push({x:p.x,y:p.y+h*.455,z:p.z,w,h,ry:angle+k*PI/count,color});
    return true;
   }
   for(let s=start+18;s<start+242;s+=37){
    const pagoda=sin(s*.014+side*1.4)>.88,inn=sin(s*.008+side*1.7)>.3;
    if(!pagoda&&!inn||abs(s-fly)<70)continue;
    const d=pagoda?32:20,h=pagoda?33+rand()*10:11+rand()*3,w=h*(pagoda?.58:1.54);
    if(plant(pagoda?'pagoda':'inn',s,d,w,h,-heading(s)+side*.83,1,0xffffff))town.push({s,d});
   }
   for(let j=0;j<86;j++){
    const s=start+j*3,near=abs(s-fly)<90||vrZoneAt(s)||vrBridgeAt(s)||vrTunnelAt(s);
    if(!near&&j%3===0){
     const h=10+rand()*5.7,d=h*.6+1.9+rand()*2;
     plant(rand()<.52?'bloom':'somei',s,d,h*1.06,h,-heading(s)+rand()*.52-.26,2,rand()<.5?0xffcfde:0xfffafa);
    }
    if(!near){
     const d=3.75+rand()*2.5;
     plant('scrub',s,d,3.8,1.15+rand()*1.23,-heading(s)+side*.91,2,0x88a950);
    }
    for(let t=0;t<(low?2:3);t++){
     const u=s+rand()*3,d=13+rand()*48;
     if(town.some(o=>abs(u-o.s)<13&&abs(d-o.d)<14))continue;
     const fir=rand()<.38+.24*sin(s*.005+side),h=(fir?14:9)+rand()*13;
     const f=.48+rand()*.49;
     plant(fir?'firs':rand()<.53?'somei':'bloom',u,d,h*(fir?.53:1.1),h,rand()*PI,2,new T.Color(f,f*.96,f));
    }
    if(j%3===0&&sin(s*.012+side*1.6)>.29){
     const r=4+rand()*12,d=r*.86+4.5,p=terrain(s,side,d);
     if(vrClearOfRoad(p.x,p.z,r*.84+1)){
      rocks.push({x:p.x,y:p.y-1,z:p.z,w:r,h:r*(.77+rand()*.58),d:r*1.15,ry:rand()*PI,color:0x968770});shade(s,side,d,r,r,.76);
     }
    }
   }
  }
  for(const [key,{g,m}] of Object.entries(cards))instances(g,m,batches[key],!low&&key!=='scrub')?.layers.enable(7);
 }
 instances(outcrops,stone,rocks,!low);
 // TERRAIN_FLOOR
 WTnightLights();makeRain();vrBuildTunnels();vrBuildTrackGear();
}
