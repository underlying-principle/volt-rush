/* ---------------- Part 5: Impact Choreography, Cinematic Camera, Lens FX & Lifecycle ---------------- */

const vrLensCrash={crashAmt:0,chromatic:0,shockX:0.5,shockY:0.5,shockStr:0,motionX:0,motionY:0,dof:0,focusDepth:15,flash:0,grain:0,time:0};

function vrUltApplyLensUniforms(u,size){
 if(!u||!u.uCrashAmt)return;
 if(u.uAspect&&size)u.uAspect.value=size.x/Math.max(1,size.y);
 u.uCrashAmt.value=vrLensCrash.crashAmt;
 u.uChromatic.value=vrLensCrash.chromatic;
 u.uShock.value.set(vrLensCrash.shockX,vrLensCrash.shockY,0);
 u.uShockStr.value=vrLensCrash.shockStr;
 u.uMotionVec.value.set(vrLensCrash.motionX,vrLensCrash.motionY);
 u.uDof.value=vrLensCrash.dof;
 u.uFocusDepth.value=vrLensCrash.focusDepth;
 u.uFlash.value=vrLensCrash.flash;
 u.uGrain.value=vrLensCrash.grain;
 u.uTime.value=vrLensCrash.time;
 // Keep paint stamp coordinate space in hero-local frame (matches uDentP hero-local positions)
 if(hero&&hero.userData&&hero.userData.car){
  const p=hero.userData.car.paint;
  if(p&&p.userData.crashU&&p.userData.crashU.uCrashInv){
   hero.updateMatrixWorld();
   p.userData.crashU.uCrashInv.value.copy(hero.matrixWorld).invert();
  }
 }
}

function vrUltInstallPaintShaderV3(){
 if(!hero||!hero.userData.car)return;
 const p=hero.userData.car.paint;if(!p)return;
 // Reuse persistent uniform object across falls so Three.js program cache keeps valid uniform bindings
 if(!p.userData.crashU||!p.userData.crashU.vrUltV3){
  const U={
   vrUltV3:true,
   uDentN:{value:0},uDentWrite:{value:0},
   uDentP:{value:Array.from({length:16},()=>new T.Vector4(0,0,0,1))},
   uDentDir:{value:Array.from({length:16},()=>new T.Vector4(0,0,1,0))},
   uCrumpleMap:{value:vrUltAssetsCrumpleTex()},
   uCrashInv:{value:new T.Matrix4()}
  };
  p.userData.crashU=U;
  p.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,U);
   shader.vertexShader=shader.vertexShader
    .replace('#include <common>',`#include <common>
     attribute float aDmg; uniform mat4 uCrashInv;
     varying vec3 vCrashCarPos; varying vec3 vCrashLocalN; varying float vDmg;
     varying vec3 vCrXW; varying vec3 vCrYW; varying vec3 vCrZW;`)
    .replace('#include <begin_vertex>',`#include <begin_vertex>
     vCrashCarPos=(uCrashInv*modelMatrix*vec4(transformed,1.0)).xyz;
     vCrashLocalN=normal; vDmg=aDmg;
     vCrXW=(modelMatrix*vec4(1.0,0.0,0.0,0.0)).xyz;
     vCrYW=(modelMatrix*vec4(0.0,1.0,0.0,0.0)).xyz;
     vCrZW=(modelMatrix*vec4(0.0,0.0,1.0,0.0)).xyz;`);
   shader.fragmentShader=shader.fragmentShader
    .replace('#include <common>',`#include <common>
     uniform int uDentN; uniform vec4 uDentP[16]; uniform vec4 uDentDir[16];
     uniform sampler2D uCrumpleMap;
     varying vec3 vCrashCarPos; varying vec3 vCrashLocalN; varying float vDmg;
     varying vec3 vCrXW; varying vec3 vCrYW; varying vec3 vCrZW;
     float vrScuffM=0.0; float vrScratchM=0.0; float vrGlintM=0.0; vec3 vrCrinkleL=vec3(0.0);`)
    .replace('#include <map_fragment>',`#include <map_fragment>
     {
      float sAcc=0.0,gAcc=0.0,hAcc=0.0;
      for(int i=0;i<16;i++){
       if(i>=uDentN)break;
       vec4 dp=uDentP[i]; vec4 ds=uDentDir[i];
       vec3 rel=vCrashCarPos-dp.xyz;
       float rr=dp.w*dp.w; float f=max(0.0,1.0-dot(rel,rel)/max(rr,1e-4)); f=f*f;
       if(f<0.005)continue;
       float str=ds.w;
       vec3 sdir=length(ds.xyz)>1e-4?normalize(ds.xyz):vec3(0.0,0.0,1.0);
       vec3 a1=normalize(cross(sdir,abs(sdir.y)<0.9?vec3(0.0,1.0,0.0):vec3(1.0,0.0,0.0)));
       vec3 a2=cross(sdir,a1);
       float c1=dot(rel,a1),c2=dot(rel,a2),along=dot(rel,sdir);
       // Screen-space derivative AA prevents Moire stipple clusters at grazing camera angles
       float fw=clamp(fwidth(c1*105.0)*0.30+fwidth(c2*135.0)*0.22,0.0,1.0);
       float groove=sin(c1*105.0+sin(along*8.5)*1.35)*0.64+sin(c2*135.0+along*4.0)*0.36;
       float gm=smoothstep(0.62,1.02,groove)*f*str*(1.0-fw);
       sAcc=max(sAcc,f*clamp(str*0.8,0.0,1.0));
       gAcc=max(gAcc,gm);
       hAcc=max(hAcc,gm*(0.5+0.5*sin(c1*68.0+along*16.0))*(1.0-fw));
      }
      float foldD=clamp(vDmg,0.0,1.0);
      vrScuffM=clamp(max(sAcc,foldD*0.55),0.0,1.0); vrScratchM=gAcc; vrGlintM=hAcc;
      // Dull clearcoat & slightly desaturate scuffed areas (NO chalky white wash!)
      float lum=dot(diffuseColor.rgb,vec3(0.299,0.587,0.114));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(lum),vrScuffM*0.16);
      // Subtle crease shading depth
      diffuseColor.rgb*=1.0-vrScuffM*0.13;
      // Primer grey & bare steel exposed in directional scrape gouges
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.23,0.235,0.245),clamp(gAcc*0.48,0.0,0.52));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.50,0.52,0.55),clamp(hAcc*0.68,0.0,0.78));
      vec3 w=abs(vCrashLocalN);w=pow(w,vec3(4.0));w/=max(w.x+w.y+w.z,1e-4);
      vec3 nx=texture2D(uCrumpleMap,vCrashCarPos.zy*0.85).xyz*2.0-1.0;
      vec3 ny=texture2D(uCrumpleMap,vCrashCarPos.xz*0.85).xyz*2.0-1.0;
      vec3 nz=texture2D(uCrumpleMap,vCrashCarPos.xy*0.85).xyz*2.0-1.0;
      vrCrinkleL=(vec3(nx.x,nx.z,nx.y)*w.x+vec3(ny.z,ny.x,ny.y)*w.y+vec3(nz.xy,0.0)*w.z)*vrScuffM*0.045;
     }`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
     roughnessFactor=mix(roughnessFactor,0.46,vrScuffM*0.7);
     roughnessFactor=mix(roughnessFactor,0.30,vrGlintM);`)
    .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
     metalnessFactor=mix(metalnessFactor,0.85,vrGlintM*0.85);`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     {
      vec3 wp=vCrXW*vrCrinkleL.x+vCrYW*vrCrinkleL.y+vCrZW*vrCrinkleL.z;
      vec3 vp=(viewMatrix*vec4(wp,0.0)).xyz;
      float pl=length(vp); if(pl>1e-4)normal=normalize(normal+(vp/pl)*min(pl,0.12));
     }`);
  };
  p.customProgramCacheKey=()=>'vrDamagePaintV3Ult';
  p.needsUpdate=true;
 }
 p.userData.vrCrShaderInstalled=true;
 if(p.userData.crashU){p.userData.crashU.uDentN.value=0;p.userData.crashU.uDentWrite.value=0;}
}

function vrUltAssetsCrumpleTex(){
 if(typeof vrCrAssets!=='undefined'&&vrCrAssets.crumpleTex)return vrCrAssets.crumpleTex;
 const px=new Uint8Array([128,128,255,255]);const t=new T.DataTexture(px,1,1);t.needsUpdate=true;return t;
}

function vrUltStampPaint(localP,radius,localDir,strength){
 if(!hero||!hero.userData.car)return;
 const p=hero.userData.car.paint;if(!p||!p.userData.crashU)return;
 const U=p.userData.crashU;if(!U.uDentP)return;
 const idx=U.uDentWrite.value%16;
 U.uDentP.value[idx].set(localP.x,localP.y,localP.z,Math.max(0.16,radius));
 U.uDentDir.value[idx].set(localDir.x,localDir.y,localDir.z,clamp(strength,0,1));
 U.uDentWrite.value++;U.uDentN.value=Math.min(16,U.uDentWrite.value);
}

function vrUltFrameCool(){
 // Rate-limit secondary bounce sparks to ~15 per second
 const now=performance.now();
 if(!vrUlt._lastBounceSparkT)vrUlt._lastBounceSparkT=0;
 if(now-vrUlt._lastBounceSparkT<70)return false;
 vrUlt._lastBounceSparkT=now;return true;
}

/* Smooth 1D Perlin-style noise for trauma camera shake (no white-noise jitter) */
const _vrNoisePerm=new Uint8Array(512);
(function(){const r=(function(s){return ()=>{s=(s*16807)%2147483647;return (s-1)/2147483646;};})(1337);const p=Array.from({length:256},(_,i)=>i);for(let i=255;i>0;i--){const j=Math.floor(r()*(i+1));const t=p[i];p[i]=p[j];p[j]=t;}for(let i=0;i<512;i++)_vrNoisePerm[i]=p[i&255];})();
function vrUltNoise1(x){
 const xi=Math.floor(x)&255,xf=x-Math.floor(x);
 const u=xf*xf*xf*(xf*(xf*6-15)+10);
 const a=_vrNoisePerm[xi]/255*2-1,b=_vrNoisePerm[xi+1]/255*2-1;
 return a+(b-a)*u;
}

/* Detached wheel via physical rigid body with quaternion integration */
function vrUltTryDetachWheel(impact,vn,localP){
 const c=hero.userData.car;if(!c||!c.wheels||!c.wheels.length)return;
 if(vrUltVfx.wheels.filter(w=>w.on).length>=5)return;
 const cand=[];
 for(let i=0;i<c.wheels.length;i++){
  const w=c.wheels[i];if(w.detached)continue;
  const wp=new T.Vector3();w.pivot.getWorldPosition(wp);
  const lp=wp.clone().sub(vrFallSim.pos).applyQuaternion(vrFallSim._qInv);
  cand.push({i,w,wp,lp,d:lp.distanceTo(localP)});
 }
 cand.sort((a,b)=>a.d-b.d);
 if(!cand.length)return;
 const pick=cand[0];
 const prob=clamp((vn-28)/50,0.25,0.85);
 if(vrUltRand()>prob)return;
 pick.w.detached=true;pick.w.pivot.visible=false;
 const poolW=vrUltVfx.wheels.find(w=>!w.on)||vrUltVfx.wheels[0];
 const s=vrFallSim;
 const rightW=new T.Vector3(1,0,0).applyQuaternion(s.quat);
 const side=Math.sign(pick.lp.x)||1;
 const start=hero.localToWorld(new T.Vector3(pick.lp.x,pick.lp.y,pick.lp.z));
 poolW.on=true;poolW.g.visible=true;
 poolW.x=start.x;poolW.y=start.y;poolW.z=start.z;
 poolW.vx=s.vel.x*0.86+rightW.x*side*vrUltR(4,11);
 poolW.vy=s.vel.y*0.5+vrUltR(6,14);
 poolW.vz=s.vel.z*0.86+rightW.z*side*vrUltR(4,11);
 poolW.quat=s.quat.clone();
 // Initial spin about wheel axle (car right axis) -> tire rolls & bounces like real detached wheel
 poolW.wx=rightW.x*vrUltR(6,18);poolW.wy=rightW.y*vrUltR(6,18);poolW.wz=rightW.z*vrUltR(6,18);
 poolW.rx=0;poolW.ry=0;poolW.rz=0;
 poolW.r=0.28;poolW.mass=25;poolW.invI=0.09;poolW.dragK=0.003;e0Setup(poolW,0.38);
 poolW.colPts=[[0,-0.33,0,0.06],[0,0.33,0,0.06],[0,0,-0.33,0.06],[0,0,0.33,0.06]];
 poolW.restT=0;poolW.sleep=false;poolW.canSleep=true;
 poolW.g.position.set(start.x,start.y,start.z);poolW.g.quaternion.copy(s.quat);
 poolW.onBounce=(b,v)=>{if(v>5)vrUltEmitSparks(b.x,b.y-0.2,b.z,b.vx,b.vy,b.vz,Math.min(22,Math.round(v*2)),8,b.y);};
 vrUltEmitSparks(start.x,start.y,start.z,s.vel.x,s.vel.y,s.vel.z,32,14,start.y);
}
function e0Setup(b,e){b.e0=e;}

/* Dominant Impact Event Choreography */
function vrUltImpactEvent(impact){
 vrUltInitVfx();
 const s=vrFallSim;
 const vn=impact.vn;
 if(vn<2.8)return;
 const wall=!!impact.wall||Math.abs(impact.ny)<0.38;
 const carUp=new T.Vector3(0,1,0).applyQuaternion(s.quat);
 const carFwd=new T.Vector3(0,0,-1).applyQuaternion(s.quat);
 const upDot=carUp.x*impact.nx+carUp.y*impact.ny+carUp.z*impact.nz;
 const fwdDot=Math.abs(carFwd.x*impact.nx+carFwd.y*impact.ny+carFwd.z*impact.nz);
 const kind=vrFallClassify(vn,upDot,Math.abs(impact.ny),false,wall,fwdDot);
 const surfKind=impact.kind||(wall?'concrete':'asphalt');
 const px=impact.px,py=impact.py,pz=impact.pz;

 // Track telemetry counters (rate-limited impact count)
 const nowT=s.t;
 if(vn>=6.0&&(s._lastCountT===undefined||nowT-s._lastCountT>0.15)){s.impacts++;s._lastCountT=nowT;}
 s.maxImpactKmh=Math.max(s.maxImpactKmh,Math.round(vn*3.6));
 if(vn>=6.5&&vn>(s.maxImpactVn||0)){s.maxImpactVn=vn;s.maxImpactKind=kind;}

 // Local impact coords & slide direction
 const qInv=_qA.copy(s.quat).invert();
 const localP=new T.Vector3(px,py,pz).sub(s.pos).applyQuaternion(qInv);
 const slideW=new T.Vector3(impact.tx||s.vel.x,impact.ty||0,impact.tz||s.vel.z);
 if(slideW.lengthSq()<0.01)slideW.set(0,0,1);
 slideW.normalize();
 const slideL=slideW.clone().applyQuaternion(qInv).normalize();

 // 1. Plastic crumple & structural energy absorption
 let crumpleInfo=null;
 if(vn>=5.0){
  crumpleInfo=vrUltApplyCrumple(impact,vn);
  // Paint scuff/gouge stamp in local space
  vrUltStampPaint(localP,clamp(0.65+vn*0.028,0.65,1.65),slideL,clamp(0.3+vn*0.018,0.3,1.0));
 }else{
  vrUltStampPaint(localP,0.55,slideL,clamp(0.1+vn*0.025,0.1,0.35));
 }

 // Peak load G from work-energy theorem a = v^2 / (2*d_crumple) (real crash physics!)
 let peakG=0;
 if(kind==='wheels'&&upDot>0.85){
  // Suspension + tire compliance absorbs energy over ~0.30m effective stroke (avg-to-peak factor 0.72)
  peakG=(vn*vn/(2*0.30))/9.81*0.72;
 }else if(crumpleInfo){
  const d=Math.max(0.10,crumpleInfo.stroke*0.72);
  peakG=(vn*vn/(2*d))/9.81*0.85; // average-to-peak factor (steel crush force is flatter than triangular pulse)
 }else{
  const dEst=kind==='roof'?0.28:kind==='nose'?0.48:kind==='wall'?0.62:kind==='belly'?0.18:0.30;
  peakG=(vn*vn/(2*dEst))/9.81*0.85;
 }
 peakG=Math.min(165,Math.max(2,peakG));
 s.maxG=Math.max(s.maxG,Math.round(peakG));

 // 2. Narrative first ground touch tracking (only solid surfaces)
 if(!wall&&!s.groundHitDone){
  if(s.firstGroundT<0){s.firstGroundT=s.t;s.dropHeight=Math.max(s.dropHeight,s.startY-py);}
  s.groundHitDone=true;
  if(!s.landedKind)s.landedKind=(s.maxImpactKind&&s.maxImpactKind!=='light')?s.maxImpactKind:(kind==='wheels'?'wheels':kind==='roof'?'roof':kind==='nose'?'nose':kind==='wall'?'wall':'belly');
  else if(s.landedKind==='wheels'&&s.maxImpactKind&&s.maxImpactKind!=='wheels'&&s.maxImpactKind!=='light')s.landedKind=s.maxImpactKind;
 }
 if(wall){
  s.hitBuilding=true;
  s.lastWallHitT=s.t;if(!s.lastWallNormal)s.lastWallNormal=new T.Vector3();s.lastWallNormal.set(impact.nx,impact.ny,impact.nz);
 }

 // 3. Brittle glass shattering (creates real window openings, not crumpled glass)
 let glassBroke=false;
 if(!s.waterLanding&&(s.glassBrokenCount||0)<4){
  const cabinHit=Math.abs(localP.z)<1.35&&localP.y>0.4;
  if((wall&&vn>10)||(vn>16&&cabinHit)||vn>23||(kind==='roof'&&vn>14)){
   const removed=vrUltShatterWindows(impact,vn,localP,false);
   if(removed>0){glassBroke=true;s.glassBrokenCount=(s.glassBrokenCount||0)+1;}
  }
  // Extreme secondary ground slam bursts remaining windows
  if(vn>38&&s.impacts>=3){
   const rem2=vrUltShatterWindows(impact,vn,localP,true);
   if(rem2>0)glassBroke=true;
  }
 }

 // 4. Assembly panel detachment & wheel shear-off
 if(vn>=7.5&&!s.waterLanding)vrUltPanelDamage(impact,vn,localP);
 if(vn>=30&&!s.waterLanding)vrUltTryDetachWheel(impact,vn,localP);

 // 5. Sparks (metal-on-asphalt & metal-on-concrete produce rich spark showers; dirt/snow fewer)
 const isSoft=surfKind==='dirt'||surfKind==='snow';
 const sparkCount=clamp(Math.round(vn*(isSoft?0.7:1.7)),8,isSoft?42:120);
 vrUltEmitSparks(px,py,pz,s.vel.x,s.vel.y,s.vel.z,sparkCount,clamp(vn*0.48,6,34),wall?py-20:py);

 // 6. Dust, debris & surface scars — Ground impact vs Building wall impact are completely distinct!
 const dustCol=surfKind==='dirt'||surfKind==='snow'?(surfKind==='snow'?0xdde6ef:0xb8a58b):(trackIndex===0||trackIndex===4?0xa5a8b2:0xbdb8ae);
 if(!wall){
  // Ground impact: radially expanding ground-hugging dust surge (translucent enough to keep wreck readable)
  const surgeN=clamp(Math.round(12+vn*0.55),12,34);
  for(let i=0;i<surgeN;i++){
   const a=(i/surgeN)*TAU+vrUltR(-0.15,0.15);
   const r0=vrUltR(0.9,3.2);
   const vRad=clamp(vn*vrUltR(0.25,0.55),4,38);
   const sx=px+Math.cos(a)*r0,sz=pz+Math.sin(a)*r0;
   vrUltSpawnBillboard('smoke',sx,py+vrUltR(0.3,1.3),sz,Math.cos(a)*vRad+vrUltR(-2,2),vrUltR(0.9,3.8),Math.sin(a)*vRad+vrUltR(-2,2),2.2+vn*0.045,7.5+vn*0.21,vrUltR(2.6,4.8),dustCol,0.42,{buoy:0.42,drag:2.4,hug:true,groundY:py});
  }
  // Inner dust puff rising from crush zone
  const coreN=clamp(Math.round(6+vn*0.24),6,20);
  for(let i=0;i<coreN;i++){
   vrUltSpawnBillboard('smoke',px+vrUltR(-1.4,1.4),py+vrUltR(0.3,1.4),pz+vrUltR(-1.4,1.4),vrUltR(-4.5,4.5),vrUltR(1.2,5.5),vrUltR(-4.5,4.5),1.8+vn*0.03,6.5+vn*0.16,vrUltR(2.4,4.4),0x9a9894,0.48,{buoy:0.95,drag:1.95});
  }
  // First violent ground impact leaves an organic cracked-asphalt crater decal (NO hard black circle!)
  if(vn>14&&!s._craterDone){
   s._craterDone=true;
   vrUltSpawnDecal(0,px,py,pz,impact.nx,impact.ny,impact.nz,clamp(3.2+vn*0.09,3.2,8.5),0.88,vrUltR(0,TAU));
  }
  // Physical twisted metal shards & trim fragments ejected ballistically (not colored boxes!)
  vrUltEmitShards(px,py+0.6,pz,s.vel.x,s.vel.y,s.vel.z,clamp(Math.round(5+vn*0.42),5,24),clamp(vn*0.22,4,14),py);
  // Initial combustion flash on violent impact (brief localized flame licks, not an explosion fireball)
  if(vn>25){
   for(let i=0;i<3;i++){
    vrUltSpawnBillboard('fire',px+vrUltR(-1.4,1.4),py+0.4,pz+vrUltR(-1.4,1.4),vrUltR(-3,3),vrUltR(2.2,4.5),vrUltR(-3,3),0.75,1.85,vrUltR(0.14,0.25),0xffa858,0.72,{buoy:2.2,drag:2.6});
   }
  }
  // Ignition probability from fuel line rupture on heavy impacts
  if(vn>17)vrUlt.fireTarget=clamp((vrUlt.fireTarget||0)+(vn-14)/52,0,0.95);
 }else{
  // Building / wall impact: concrete spall chunks + facade glass cascade + dust pressed against wall + facade scars!
  const nOut=new T.Vector3(impact.nx,impact.ny,impact.nz).normalize();
  vrUltEmitConcrete(px,py,pz,nOut.x,nOut.y,nOut.z,vn,clamp(Math.round(10+vn*0.65),10,42));
  if(vn>8){
   const glCount=clamp(Math.round(25+vn*1.8),25,110);
   for(let i=0;i<glCount;i++){
    vrUltEmitGlassShard(px+vrUltR(-1.6,1.6),py+vrUltR(-1.8,1.8),pz+vrUltR(-1.6,1.6),nOut.x*vrUltR(2,8)+vrUltR(-4,4),vrUltR(-4,5),nOut.z*vrUltR(2,8)+vrUltR(-4,4));
   }
  }
  // Concrete dust clouds erupting off wall, billowing outward & dispersing (never hiding the wreck for seconds)
  const dn=clamp(Math.round(10+vn*0.32),10,22);
  for(let i=0;i<dn;i++){
   const ox=vrUltR(-2.2,2.2),oy=vrUltR(-2.0,2.0),oz=vrUltR(-2.2,2.2);
   const outSp=vrUltR(4,6+vn*0.34);
   vrUltSpawnBillboard('smoke',px+nOut.x*1.3+ox,py+oy,pz+nOut.z*1.3+oz,nOut.x*outSp+vrUltR(-4,4),vrUltR(-1.5,4.5),nOut.z*outSp+vrUltR(-4,4),1.6+vn*0.022,5.4+vn*0.12,vrUltR(1.8,3.4),0xbab5ad,0.26,{buoy:0.55,drag:2.2});
  }
  // Facade scrape/scuff scars aligned to wall plane (elongated gouge along car velocity)
  if(vn>6){
   const velT=s.vel.clone().addScaledVector(nOut,-s.vel.dot(nOut));
   let rotA=vrUltR(0,TAU);
   if(velT.lengthSq()>1){
    // Compute angle of projected velocity around surface normal relative to local V axis of plane
    const upV=new T.Vector3(0,1,0).projectOnPlane(nOut).normalize();
    const rtV=new T.Vector3().crossVectors(upV,nOut).normalize(); // local X of plane when normal +Z? For plane local axes: compute via basis below
   }
   // Align decal +Y axis with projected velocity direction for gouge streak orientation
   vrUltSpawnDecalOriented(2,px,py,pz,impact.nx,impact.ny,impact.nz,clamp(4+vn*0.28,4,15),0.78,s.vel);
   vrUltSpawnDecal(0,px,py,pz,impact.nx,impact.ny,impact.nz,clamp(2.0+vn*0.05,2,5.2),0.5,vrUltR(0,TAU));
  }
  // Lingering secondary debris trickle falling down facade
  vrUlt.wallCascadeT=vn>18?1.6:0.8;
  vrUlt._wallCascadePos={x:px+nOut.x*0.8,y:py,z:pz+nOut.z*0.8,nx:nOut.x,nz:nOut.z};
  if(vn>26)vrUlt.fireTarget=clamp((vrUlt.fireTarget||0)+(vn-24)/120,0,0.6);
 }

 // 7. Dynamic flash light, camera trauma, kick impulse, hit-stop slow-mo & lens shock refraction
 if(vrCrFlashLight){vrCrFlashLight.position.set(px+nOrSafe(impact.nx)*1.5,py+1.6,pz+nOrSafe(impact.nz)*1.5);vrCrFlashPower=clamp(vn*4.5,15,160);vrCrFlashLight.intensity=vrCrFlashPower;}
 vrUlt.trauma=clamp((vrUlt.trauma||0)+clamp(vn/40,0.12,0.9),0,1);
 // Directional camera kick (spring-damped impulse away from surface + vertical jolt)
 vrUlt.camKickVel=vrUlt.camKickVel||new T.Vector3();
 vrUlt.camKick=vrUlt.camKick||new T.Vector3();
 const kickMag=clamp(vn*0.16,0.8,7.5);
 vrUlt.camKickVel.x+=impact.nx*kickMag;vrUlt.camKickVel.y+=impact.ny*kickMag+vn*0.04;vrUlt.camKickVel.z+=impact.nz*kickMag;
 vrUlt.lensChroma=clamp(Math.max(vrUlt.lensChroma,vn/42),0,1);
 vrUlt.lensFlash=Math.max(vrUlt.lensFlash||0,clamp(vn/95,0.04,0.42));
 if(vn>16){vrUlt._lastShockWorld=vrUlt._lastShockWorld||new T.Vector3();vrUlt._lastShockWorld.set(px,py,pz);vrUlt.lensShockR=0.015;vrUlt.lensShockStr=clamp(vn/42,0.25,1.0);}
 if(vn>21&&!vrReducedMotion&&vrUlt.slowCount<2){vrUlt.slowHold=0.15;vrUlt.slowEase=0.48;vrUlt.slowCount++;}

 // Oil/fluid puddle leak on ground under wreck after heavy hits
 if(!wall&&vn>20&&!vrUlt._oilLeaked){
  vrUlt._oilLeaked=true;
  const ep=vrUltEngineWorldPos();
  const g=vrUltGroundBelow(ep.x,ep.z,ep.y+3,40,false);
  if(g.found&&g.y>py-2){
   vrUltSpawnDecal(1,ep.x,g.y,ep.z,g.nx,g.ny,g.nz,3.2,0.85,vrUltR(0,TAU),3.4);
  }
 }

 // 8. Studio sound design layers
 vrUltAudioImpactEvent(vn,kind,wall,false,new T.Vector3(px,py,pz),glassBroke);
}
function nOrSafe(x){return x||0;}

/* Orient decal so its local +Y runs along world direction dir projected onto surface plane */
function vrUltSpawnDecalOriented(type,x,y,z,nx,ny,nz,len,alpha,worldVel){
 vrUltSpawnDecal(type,x,y,z,nx,ny,nz,len,alpha,0);
 if(!vrUltVfx.decalPools)return;
 // Find the most recently positioned decal (active matching position)
 const pool=vrUltVfx.decalPools[type];
 let best=null,bd=1e9;
 for(const d of pool){if(!d.on)continue;const dd=Math.abs(d.m.position.x-x)+Math.abs(d.m.position.y-y)+Math.abs(d.m.position.z-z);if(dd<bd){bd=dd;best=d;}}
 if(!best)return;
 const n=new T.Vector3(nx,ny,nz).normalize();
 let vy=new T.Vector3(worldVel.x,worldVel.y,worldVel.z);
 vy.addScaledVector(n,-vy.dot(n));
 if(vy.lengthSq()<0.05)vy.set(0,-1,0).projectOnPlane(n);
 vy.normalize();
 const vz=n.clone();
 const vx=new T.Vector3().crossVectors(vy,vz).normalize(); // right-handed basis (x,y,z) with y along velocity, z along normal
 const m=new T.Matrix4().makeBasis(vx,vy,vz);
 best.m.quaternion.setFromRotationMatrix(m);
 best.m.scale.set(len*0.32,len,1);
}

/* ---------------- Cinematic Camera, Trauma Shake, Depth of Field & Wreck Orbit ---------------- */
function vrFallCameraUlt(dt){
 const s=vrFallSim;
 const rdt=Math.min(dt,.06);
 camera.clearViewOffset();
 hero.visible=true;

 if(!s.camInit){
  s.camPos=camera.position.clone();
  s.camLook=s.pos.clone();
  s.camInit=true;
  s.orbitA=(s.orbitA||0.7);
  // Start orbit angle from current camera side so transition never whips across screen
  const dx=camera.position.x-s.pos.x,dz=camera.position.z-s.pos.z;
  if(dx*dx+dz*dz>0.5)s.orbitA=Math.atan2(dz,dx);
 }

 // Compute reference ground level below car
 let floorRef=s.floorY>-1e8?s.floorY:(s.roadStartY-35);
 const gb=vrUltGroundBelow(s.pos.x,s.pos.z,s.pos.y+4,700,true);
 if(gb.found&&gb.kind!=='water')floorRef=gb.y;
 else if(s.waterY!==null)floorRef=s.waterY;

 const speed=s.vel?s.vel.length():0;
 const targetLook=s.pos.clone();
 targetLook.y+=0.45;

 if(s.active){
  targetLook.addScaledVector(s.vel,0.08);
  const hv=s.vel.clone();hv.y=0;
  if(!s.camTrail) s.camTrail=hv.length()>3?hv.clone().normalize():new T.Vector3(0,0,-1).applyQuaternion(s.quat).setY(0).normalize();
  if(hv.length()>5){hv.normalize();s.camTrail.lerp(hv,1-Math.exp(-2.3*rdt)).normalize();}
  const tr=s.camTrail,side=new T.Vector3(-tr.z,0,tr.x);
  const nearGround=clamp(1-Math.max(0,s.pos.y-floorRef)/65,0,1);
  const dist=(s.groundHitDone?12.4:13.4)-nearGround*0.7+clamp(speed*0.025,0,2.2);
  const upOff=(s.groundHitDone?3.9:5.6)*(1-nearGround*0.32);
  let desired;
  if(s.hitBuilding&&s.lastWallNormal&&(s.t-(s.lastWallHitT??-99))<5.0){
   // Wall collision/rebound: keep chase camera out from facade on open air side looking back along wall at 3/4 angle
   const nOut=new T.Vector3(s.lastWallNormal.x,0,s.lastWallNormal.z);
   if(nOut.lengthSq()<0.01)nOut.set(1,0,0);nOut.normalize();
   const tan=new T.Vector3(nOut.z,0,-nOut.x);
   if(tan.dot(side)<0)tan.negate();
   desired=s.pos.clone().addScaledVector(nOut,dist*0.80).addScaledVector(tan,dist*0.58);
   desired.y+=upOff*1.1;
  }else{
   // Dynamic 3/4 rear-side tracking angle showcases flank/door deformation and crumpled nose better than dead-astern view
   desired=s.pos.clone().addScaledVector(tr,-dist*0.66).addScaledVector(side,dist*0.72);
   desired.y+=upOff;
  }

  const lerpR=(s.sinceHit<1.2?14.5:7.2);
  s.camPos.lerp(desired,1-Math.exp(-lerpR*rdt));
  s.camLook.lerp(targetLook,1-Math.exp(-11*rdt));

  // Line-of-sight obstruction pull-in (BVH ray + OBB) & ground clearance
  vrUltCameraUnclip();
 }else{
  // Results backdrop: slow cinematic orbit framing wreck on right third
  s.orbitA+=rdt*0.115;
  const isW=s.waterLanding&&s.waterY!==null;
  const R=isW?12.8:10.4,H=isW?4.4:2.45;
  const baseY=isW?s.waterY:(s._wreckGroundY||floorRef);
  s._wreckGroundY=isW?s.waterY:baseY;
  const desired=new T.Vector3(s.pos.x+Math.cos(s.orbitA)*R,baseY+H,s.pos.z+Math.sin(s.orbitA)*R);
  s.camPos.lerp(desired,1-Math.exp(-2.6*rdt));
  const cdir=s.camPos.clone().sub(s.pos);cdir.y=0;if(cdir.lengthSq()<0.01)cdir.set(1,0,0);cdir.normalize();
  const rightV=new T.Vector3(cdir.z,0,-cdir.x).normalize();
  const lookT=s.pos.clone().add(new T.Vector3(0,0.48,0)).addScaledVector(rightV,isW?-3.6:-2.85);
  s.camLook.lerp(lookT,1-Math.exp(-5*rdt));
  vrUltCameraUnclip();
 }

 // Damped harmonic camera kick spring (directional impact jolt)
 if(vrUlt.camKick){
  const accX=-140*vrUlt.camKick.x-16*vrUlt.camKickVel.x,accY=-140*vrUlt.camKick.y-16*vrUlt.camKickVel.y,accZ=-140*vrUlt.camKick.z-16*vrUlt.camKickVel.z;
  vrUlt.camKickVel.x+=accX*rdt;vrUlt.camKickVel.y+=accY*rdt;vrUlt.camKickVel.z+=accZ*rdt;
  vrUlt.camKick.x+=vrUlt.camKickVel.x*rdt;vrUlt.camKick.y+=vrUlt.camKickVel.y*rdt;vrUlt.camKick.z+=vrUlt.camKickVel.z*rdt;
 }

 camera.position.copy(s.camPos);
 if(vrUlt.camKick&&!vrReducedMotion)camera.position.add(vrUlt.camKick);
 camera.up.set(0,1,0);
 camera.lookAt(s.camLook);

 // Trauma^2 Perlin rotational shake + cinematic Dutch roll during tumble
 vrUlt.trauma=Math.max(0,(vrUlt.trauma||0)-rdt*1.15);
 const shakeSq=vrReducedMotion?0:vrUlt.trauma*vrUlt.trauma;
 const tNow=performance.now()*0.001;
 if(shakeSq>0.0005){
  camera.rotateX(vrUltNoise1(tNow*23)*0.075*shakeSq);
  camera.rotateY(vrUltNoise1(tNow*25+17)*0.075*shakeSq);
  camera.rotateZ(vrUltNoise1(tNow*19+41)*0.11*shakeSq);
 }
 if(s.active&&!s.groundHitDone&&!vrReducedMotion){
  // Subtle roll coupling to angular motion during tumble
  const localW=s.angVel.clone().applyQuaternion(s.quat.clone().invert());
  camera.rotateZ(clamp(-localW.z*0.018,-0.12,0.12));
 }

 // FOV dynamics: airspeed widens, hit-stop tightens (telephoto punch), results cinematic 46 deg
 const targetFov=s.keepWreckCam&&!s.active?39:((s.sinceHit<2.4?49:53)+clamp(speed*0.06,0,6)-(vrUlt.slowHold>0?5:0));
 camera.fov=smooth(camera.fov,targetFov,s.active?7:3.5,rdt);
 camera.updateProjectionMatrix();
 sky.position.copy(camera.position);

 // Advance all VFX & audio (slow down slightly with timeScale during bullet-time for film-true slow motion)
 const vfxScale=s.active?lerp(1,vrUlt.timeScale,0.68):1;
 vrUltFrameVfx(rdt*vfxScale);
 vrUltAudioFrame(rdt);
 if(!s.active&&s.keepWreckCam){
  // Continue burning / smoking wreck behind results modal
  vrUltEngineFireSmoke(rdt,0,_vA.set(0,1,0).applyQuaternion(s.quat));
  if(s.waterLanding){
   vrUlt.bubbleT-=rdt;
   if(vrUlt.bubbleT<=0){vrUlt.bubbleT=0.35;vrUltEmitBubbles(s.pos.x,s.pos.y-0.3,s.pos.z,s.waterY!==null?s.waterY:s.pos.y+1);}
  }
 }

 // Lens FX state -> applied inside createLens right before composite render
 const camDist=camera.position.distanceTo(s.pos);
 vrLensCrash.crashAmt+=(1-vrLensCrash.crashAmt)*Math.min(1,rdt*4);
 vrLensCrash.time+=rdt;
 vrLensCrash.chromatic=Math.max(0,(vrUlt.lensChroma||0));
 vrUlt.lensChroma=Math.max(0,(vrUlt.lensChroma||0)-rdt*4.2);
 vrLensCrash.lensFlashDecay=0;
 vrUlt.lensFlash=Math.max(0,(vrUlt.lensFlash||0)*Math.exp(-10*rdt));
 vrLensCrash.flash=vrUlt.lensFlash;
 // Shock ripple refraction animation
 if((vrUlt.lensShockStr||0)>0.002&&vrUlt._lastShockWorld){
  vrUlt.lensShockR=(vrUlt.lensShockR||0)+rdt*1.55;
  vrUlt.lensShockStr*=Math.exp(-6.5*rdt);
  _vB.copy(vrUlt._lastShockWorld).project(camera);
  vrLensCrash.shockX=_vB.x*0.5+0.5;vrLensCrash.shockY=_vB.y*0.5+0.5;
  vrLensCrash.shockStr=vrUlt.lensShockStr;
 }else vrLensCrash.shockStr=0;
 // Depth of field: shallow bokeh on results wreck orbit & during slow-mo impact frames!
 const targetDof=(s.keepWreckCam&&!s.active)?0.26:(s.active&&vrUlt.timeScale<0.75?clamp((0.8-vrUlt.timeScale)*1.3,0,0.5):0.0);
 vrLensCrash.dof+=(targetDof-vrLensCrash.dof)*Math.min(1,rdt*10);
 vrLensCrash.focusDepth=camDist;
 // Directional motion blur smear along screen-projected car velocity during high-speed fall
 if(s.active&&!vrReducedMotion){
  _vA.copy(s.pos).project(camera);
  _vB.copy(s.pos).addScaledVector(s.vel,0.08).project(camera);
  const mx=(_vB.x-_vA.x)*0.5,my=(_vB.y-_vA.y)*0.5;
  const mag=Math.hypot(mx,my);
  const k=mag>1e-5?clamp(mag*1.4,0,0.014)/mag*clamp(speed/80,0,1):0;
  vrLensCrash.motionX+=(mx*k-vrLensCrash.motionX)*Math.min(1,rdt*10);
  vrLensCrash.motionY+=(my*k-vrLensCrash.motionY)*Math.min(1,rdt*10);
 }else{vrLensCrash.motionX*=Math.exp(-8*rdt);vrLensCrash.motionY*=Math.exp(-8*rdt);}
 vrLensCrash.grain=0.014;

 // Suppress legacy red damage wash (use brief flash only)
 damage=0;const dmgEl=$('damage');if(dmgEl)dmgEl.style.opacity=String(s.redFlash||0);

 // Live telemetry pill & Skip affordance
 if(s.hudEl&&s.active){
  const alt=Math.max(0,Math.round(s.pos.y-floorRef));
  const kmh=Math.round(s.vel.length()*3.6);
  s.statsEl.textContent=(alt>3?`ALT ${alt} m · `:'')+`${kmh} km/h`+(s.impacts>0?` · ${s.impacts} IMPACTS`:'');
  if((s.realT||0)>1.6){s.skipBtn.style.display='inline-block';}
 }
}

function vrUltCameraUnclip(){
 const s=vrFallSim;
 const dir=s.camPos.clone().sub(s.camLook),len=dir.length();
 if(len>0.5){
  dir.divideScalar(len);
  const t=vrUltRayCast(s.camLook.x,s.camLook.y,s.camLook.z,dir.x,dir.y,dir.z,len,_uRayHit,{bvhOnly:false});
  if(t>=0&&t<len-0.35){
   s.camPos.copy(s.camLook).addScaledVector(dir,Math.max(3.8,t-0.65));
  }
 }
 // Hard minimum horizontal separation from car center so camera never sits on top of a wheel/bumper
 const hdx=s.camPos.x-s.pos.x,hdz=s.camPos.z-s.pos.z,hd=Math.hypot(hdx,hdz);
 const minH=s.keepWreckCam&&!s.active?6.2:4.8;
 if(hd<minH){
  const inv=hd>1e-3?1/hd:1;
  const ux=hd>1e-3?hdx*inv:1,uz=hd>1e-3?hdz*inv:0;
  s.camPos.x=s.pos.x+ux*minH;s.camPos.z=s.pos.z+uz*minH;
 }
 // Never let camera sit inside ground/terrain
 const gb=vrUltGroundBelow(s.camPos.x,s.camPos.z,s.camPos.y+0.5,24,false);
 if(gb.found&&s.camPos.y<gb.y+1.25)s.camPos.y=gb.y+1.25;
 if(s.camPos.y<s.pos.y+1.35)s.camPos.y=s.pos.y+1.35;
}

/* ---------------- Lifecycle Bridges: Start, Finish, Reset ---------------- */
function vrUltClearDynamicObjects(){
 // Remove detached panel assembly groups from scene and dispose their per-instance geometries
 for(const b of (vrUlt.panelBodies||[])){
  try{
   if(b.grp){scene.remove(b.grp);b.grp.traverse(o=>{if(o.isMesh&&o.geometry)o.geometry.dispose();});}
  }catch(e){}
 }
 vrUlt.panelBodies=[];
 if(vrUlt.innerGroup)vrUlt.innerGroup.visible=false;
}

function vrUltClearVfxPools(){
 vrUlt.foamQueue=[];
 if(!vrUltVfx.init)return;
 for(const pool of vrUltVfx.billboards){for(const p of pool.items)p.on=false;pool.g.instanceCount=0;}
 const sp=vrUltVfx.sparks;if(sp){for(const s of sp.items)s.on=false;sp.g.instanceCount=0;}
 for(const b of vrUltVfx.shardBatches){for(const it of b.items)it.on=false;b.im.count=0;}
 for(const b of vrUltVfx.concBatches){for(const it of b.items)it.on=false;b.im.count=0;}
 if(vrUltVfx.glass){for(const g of vrUltVfx.glass.items)g.on=false;vrUltVfx.glass.im.count=0;}
 if(vrUltVfx.droplets){for(const d of vrUltVfx.droplets.items){d.on=false;d.bubble=false;}vrUltVfx.droplets.im.count=0;}
 for(const c of vrUltVfx.crowns){c.on=false;c.m.visible=false;}
 for(const f of vrUltVfx.foam){f.on=false;f.m.visible=false;}
 for(const pool of vrUltVfx.decalPools)for(const d of pool){d.on=false;d.m.visible=false;}
 for(const w of vrUltVfx.wheels){w.on=false;w.g.visible=false;}
 if(vrUltVfx.skid){
  const sk=vrUltVfx.skid;sk.q=0;sk.last.clear();
  sk.P.fill(0);for(let i=1;i<sk.P.length;i+=3)sk.P[i]=-9000;
  sk.C.fill(0);sk.kg.attributes.position.needsUpdate=true;sk.kg.attributes.color.needsUpdate=true;
 }
 if(vrCrFireLight)vrCrFireLight.intensity=0;
 if(vrCrFlashLight){vrCrFlashLight.intensity=0;vrCrFlashPower=0;}
}

function vrUltStartCrash(){
 if(!vrUlt.inited)vrUltPreload();
 // Clean any residual previous wreck objects
 vrUltClearDynamicObjects();
 vrUltClearVfxPools();
 vrUltRestoreDeform();

 const s=vrFallSim,c=hero.userData.car;
 // Reset physical solver state
 s.comPos=new T.Vector3();s._qInv=new T.Quaternion();
 s.sinceHit=1;s.restT=0;s.surfaceT=0;s.groundElapsed=0;s.waterContactT=-1;s.waterSubm=0;s.realT=0;
 s._lastCountT=undefined;s._craterDone=false;s._oilLeaked=false;s.glassBrokenCount=0;
 s.lastWallNormal=new T.Vector3(0,0,1);s.lastWallHitT=-99;s._wreckGroundY=undefined;
 s.maxImpactKind='';s.maxImpactVn=0;
 vrUlt.glassBrokenSet=new Set();
 vrUlt.restT=0;vrUlt.groundContactNow=false;vrUlt.waterSubm=0;
 vrUlt.fireTarget=0;vrUlt.fireLevel=0;vrUlt.trauma=0;vrUlt.wallCascadeT=0;
 vrUlt.slowHold=0;vrUlt.slowEase=0;s.slowT=0;vrUlt.slowCount=0;vrUlt.timeScale=1;
 vrUlt.lensChroma=0;vrUlt.lensFlash=0;vrUlt.lensShockStr=0;vrUlt.scrapeLevel=0;vrUlt.scrapeSlip=0;
 vrUlt.wheelSpinRate=0;s.wheelAngle=0;
 vrUlt.wheelComp=[0,0,0,0];vrUlt.wheelVisOff=[0,0,0,0];

 if(!vrUlt.trauma&&vrUlt.camKick===null){vrUlt.camKick=new T.Vector3();vrUlt.camKickVel=new T.Vector3();}
 if(vrUlt.camKick){vrUlt.camKick.set(0,0,0);vrUlt.camKickVel.set(0,0,0);}

 vrUltInitVfx();
 vrUltEnsureMaterials();
 // Match detached panel paint to current livery color & finish
 if(vrUlt.panelMat&&c.paint){
  vrUlt.panelMat.color.copy(c.paint.color);
  vrUlt.panelMat.metalness=Math.min(0.8,c.paint.metalness??0.6);
  vrUlt.panelMat.roughness=0.30;
  vrUlt.shardMats[0].color.copy(c.paint.color).multiplyScalar(0.85);
 }

 // Restore wheels to attached state (start of fall = all 4 wheels on hubs)
 for(let i=0;i<c.wheels.length;i++){
  const w=c.wheels[i];w.detached=false;w.pivot.visible=true;
 }
 vrUltBuildHull();
 if(vrUlt.wheelsBasePivot)for(let i=0;i<c.wheels.length;i++)c.wheels[i].pivot.position.copy(vrUlt.wheelsBasePivot[i]);

 vrUltSyncCom();
 vrUltStartDeform();

 // Build collision BVH (cached per track)
 vrUlt.bvh=vrUltBuildBVH();
 // Hook legacy VFX pools so nothing old leaks onto scene:
 if(_vrFallVfx){for(const r of _vrFallVfx.rings){r.life=0;r.m.visible=false;}for(const p of _vrFallVfx.smokes){p.life=0;p.s.visible=false;}for(const p of _vrFallVfx.glows){p.life=0;p.s.visible=false;}for(const d of _vrFallVfx.debris){d.life=0;d.m.visible=false;}_vrFallVfx.scorch.visible=false;}

 // Pre-unlock audio on user gesture & start edge wind / scrape
 vrUltAudioEnsure();
}

function vrUltReset(){
 vrUltClearDynamicObjects();
 vrUltClearVfxPools();
 vrUltRestoreDeform();
 vrUltAudioReset();
 if(vrUlt.terrainMesh)vrUlt.terrainMesh.visible=false;
 vrUlt.fireLevel=0;vrUlt.fireTarget=0;vrUlt.trauma=0;vrUlt.timeScale=1;vrUlt.slowHold=0;vrUlt.slowEase=0;
 vrUlt.scrapeLevel=0;vrUlt.scrapeSlip=0;vrUlt.wallCascadeT=0;
 if(hero&&hero.userData&&hero.userData.car){
  const c=hero.userData.car;
  for(const w of c.wheels){w.detached=false;if(w.pivot){w.pivot.visible=true;if(vrUlt.wheelsBasePivot&&vrUlt.wheelsBasePivot[c.wheels.indexOf(w)])w.pivot.position.copy(vrUlt.wheelsBasePivot[c.wheels.indexOf(w)]);}}
  if(c.contact)c.contact.visible=true;
  if(c.paint&&c.paint.userData.crashU){c.paint.userData.crashU.uDentN.value=0;c.paint.userData.crashU.uDentWrite.value=0;}
 }
 // Decay lens back to normal immediately
 vrLensCrash.crashAmt=0;vrLensCrash.chromatic=0;vrLensCrash.shockStr=0;vrLensCrash.dof=0;vrLensCrash.flash=0;vrLensCrash.grain=0;vrLensCrash.motionX=0;vrLensCrash.motionY=0;
}

function vrUltOnFinishResults(){
 vrUlt.scrapeLevel=0;vrUlt.scrapeSlip=0;
 if(vrUlt.camKick){vrUlt.camKick.set(0,0,0);vrUlt.camKickVel.set(0,0,0);}
 vrUlt.trauma=0;vrUlt.lensShockStr=0;
 // Compute exact ground reference under wreck for low-angle hero shot
 const gb=vrUltGroundBelow(vrFallSim.pos.x,vrFallSim.pos.z,vrFallSim.pos.y+2,120,false);
 if(gb.found)vrFallSim._wreckGroundY=gb.y;else vrFallSim._wreckGroundY=vrFallSim.pos.y-0.5;
 // Hide inner cavity group only if nothing tore? Keep visible if panels detached (hole needs backing)
 vrUltAudioReset();
}

vrUltPreload();

function vrUltDeformStats(){
 let maxD=0;
 const D=vrUlt.def;
 if(D)for(const m of D.meshes){
  const a=m.pos.array,o=m.origLocal;
  for(let i=0;i<a.length;i+=12){
   const d=Math.hypot(a[i]-o[i],a[i+1]-o[i+1],a[i+2]-o[i+2]);
   if(d>maxD)maxD=d;
  }
 }
 return {maxVertDeform:+maxD.toFixed(3),crumpledVerts:D?D.meshes.reduce((s,m)=>s+m.count,0):0,panelsDetached:(vrUlt.panels||[]).filter(p=>p.broken).map(p=>p.name),fireLevel:+vrUlt.fireLevel.toFixed(2),bvhTris:vrUlt.bvh?vrUlt.bvh.nT:0,bvhMs:vrUlt.bvh?+vrUlt.bvh.buildMs.toFixed(1):0};
}
