/* ---------------- Main fall stepper & hero visual sync ---------------- */

function vrUltSyncCom(){
 const s=vrFallSim;
 if(!s.comPos)s.comPos=new T.Vector3();
 if(!s._qInv)s._qInv=new T.Quaternion();
 s.comPos.copy(vrUlt.comLocal).applyQuaternion(s.quat).add(s.pos);
 s._qInv.copy(s.quat).invert();
}

function vrUltStepFall(dt,inp){
 const s=vrFallSim;
 if(!s.comPos)vrUltSyncCom();
 s._qInv.copy(s.quat).invert();

 // Smooth cinematic timeScale envelope (hit-stop slow motion with ease-out recovery)
 let targetTS=1;
 if(vrUlt.slowHold>0){vrUlt.slowHold-=dt;targetTS=0.17;vrUlt.timeScale+=(targetTS-vrUlt.timeScale)*Math.min(1,dt*55);}
 else if(vrUlt.slowEase>0){const prev=vrUlt.slowEase;vrUlt.slowEase=Math.max(0,vrUlt.slowEase-dt);targetTS=1-0.83*Math.pow(vrUlt.slowEase/0.48,2.2);vrUlt.timeScale+=(targetTS-vrUlt.timeScale)*Math.min(1,dt*24);}
 else{vrUlt.timeScale+=(1-vrUlt.timeScale)*Math.min(1,dt*14);}
 const simDt=dt*vrUlt.timeScale;
 s.t+=simDt;s.realT=(s.realT||0)+dt;
 s.sinceHit+=simDt;
 if(s.realT>1.15){messageTime=0;const nEl=$('notice');if(nEl)nEl.style.opacity=0;}

 const speed0=s.vel.length();
 s.maxSpeedMs=Math.max(s.maxSpeedMs,speed0);
 maxSpeed=max(maxSpeed,Math.round(speed0*3.6));

 const q=s.quat,qInv=s._qInv;
 const carUp=(vrUlt._cu||(vrUlt._cu=new T.Vector3())).set(0,1,0).applyQuaternion(q).normalize();
 const carFwd=(vrUlt._cf||(vrUlt._cf=new T.Vector3())).set(0,0,-1).applyQuaternion(q).normalize();
 const carRight=(vrUlt._cr||(vrUlt._cr=new T.Vector3())).set(1,0,0).applyQuaternion(q).normalize();

 const fAcc=vrUlt._fAcc||(vrUlt._fAcc={x:0,y:0,z:0});
 const tAcc=vrUlt._tAcc||(vrUlt._tAcc={x:0,y:0,z:0});

 const nSub=clamp(Math.ceil(Math.max(speed0*simDt/0.20,s.angVel.length()*simDt*0.9)),4,36);
 const h=simDt/nSub;
 const prevCom=vrUlt._prevCom||(vrUlt._prevCom=new T.Vector3());
 const prevQ=vrUlt._prevQ||(vrUlt._prevQ=new T.Quaternion());
 const deltaCom=vrUlt._deltaCom||(vrUlt._deltaCom=new T.Vector3());
 const subStats=vrUlt._subStats||(vrUlt._subStats={nc:0,ground:false,bestVn:0,bestC:null,totalJn:0});

 let bestVnFrame=0,frameGroundTouch=false,totalJnFrame=0;
 let frameSlideSpeed=0,frameSlideX=0,frameSlideZ=0,frameNx=0,frameNy=1,frameNz=1,framePx=0,framePy=0,framePz=0,frameKind='asphalt',frameWall=false,frameWheelDominant=false;
 let bodyContactsN=0, wheelContactsN=0;
 let maxSlideT=0, slideInfoSet=false;

 for(let step=0;step<nSub;step++){
  prevCom.copy(s.comPos);prevQ.copy(q);
  s._qInv.copy(q).invert();

  // Gentle player air control torque
  const gas=inp&&inp.gas||0,brake=inp&&inp.braking||0,dir=inp&&inp.dir||0;
  if(!s.groundHitDone){
   s.angVel.addScaledVector(carRight,(gas-brake)*1.65*simDt/nSub);
   s.angVel.addScaledVector(carFwd,dir*1.25*simDt/nSub);
  }

  fAcc.x=0;fAcc.y=-vrUlt.mass*9.81;fAcc.z=0;
  tAcc.x=0;tAcc.y=0;tAcc.z=0;

  vrUltAero(h,fAcc,tAcc);
  vrUlt._waterNearY=null;
  vrUltSuspension(h,fAcc,tAcc,carUp,carFwd);
  if(vrUlt._suspTouch)frameGroundTouch=true;
  // Refresh water proximity before hydrostatic step
  vrUltRefreshWaterProximity();
  vrUltWaterStep(h,fAcc,tAcc);

  // Integrate forces & torques
  s.vel.x+=fAcc.x*vrUlt.invM*h;s.vel.y+=fAcc.y*vrUlt.invM*h;s.vel.z+=fAcc.z*vrUlt.invM*h;
  vrUltInvI(tAcc.x*h,tAcc.y*h,tAcc.z*h,q,qInv,_uImpTmp);
  s.angVel.x+=_uImpTmp.x;s.angVel.y+=_uImpTmp.y;s.angVel.z+=_uImpTmp.z;

  // Damping for resting & clamping extremes
  const vLen=s.vel.length(),wLen=s.angVel.length();
  if(vLen>170)s.vel.multiplyScalar(170/vLen);
  if(wLen>11.5)s.angVel.multiplyScalar(11.5/wLen);

  // Integrate position & orientation (exact quaternion kinematics dq/dt = 0.5 * w * q)
  s.comPos.x+=s.vel.x*h;s.comPos.y+=s.vel.y*h;s.comPos.z+=s.vel.z*h;
  const wx=s.angVel.x,wy=s.angVel.y,wz=s.angVel.z,qx=q.x,qy=q.y,qz=q.z,qw=q.w,hh=0.5*h;
  q.set(qx+(wx*qw+wy*qz-wz*qy)*hh,qy+(wy*qw+wz*qx-wx*qz)*hh,qz+(wz*qw+wx*qy-wy*qx)*hh,qw-(wx*qx+wy*qy+wz*qz)*hh).normalize();

  // Continuous collision sweep for high-speed motion
  deltaCom.copy(s.comPos).sub(prevCom);
  vrUltCCD(prevCom,prevQ,deltaCom);

  // Sync hero origin pos from COM
  _vD.copy(vrUlt.comLocal).applyQuaternion(q);
  s.pos.set(s.comPos.x-_vD.x,s.comPos.y-_vD.y,s.comPos.z-_vD.z);

  // Solve rigid body contacts
  vrUltSolveContacts(h,subStats);
  if(subStats.ground)frameGroundTouch=true;
  totalJnFrame+=subStats.totalJn||0;
  if(subStats.bestVn>bestVnFrame&&subStats.bestC){
   bestVnFrame=subStats.bestVn;
   const bc=subStats.bestC;
   vrUlt._bestImpactData=vrUlt._bestImpactData||{};
   const bi=vrUlt._bestImpactData;
   bi.vn=subStats.bestVn;bi.px=bc.px;bi.py=bc.py;bi.pz=bc.pz;bi.nx=bc.nx;bi.ny=bc.ny;bi.nz=bc.nz;
   // Tangent slide direction from contact point velocity
   const rxc=bc.px-s.comPos.x,ryc=bc.py-s.comPos.y,rzc=bc.pz-s.comPos.z;
   const vpx=s.vel.x+(s.angVel.y*rzc-s.angVel.z*ryc),vpy=s.vel.y+(s.angVel.z*rxc-s.angVel.x*rzc),vpz=s.vel.z+(s.angVel.x*ryc-s.angVel.y*rxc);
   const vnP=vpx*bc.nx+vpy*bc.ny+vpz*bc.nz;
   const tvx=vpx-vnP*bc.nx,tvy=vpy-vnP*bc.ny,tvz=vpz-vnP*bc.nz;
   const tl=Math.hypot(tvx,tvy,tvz)||1;
   bi.tx=tvx/tl;bi.ty=tvy/tl;bi.tz=tvz/tl;
   bi.speed=s.vel.length();bi.wall=bc.wall||Math.abs(bc.ny)<0.4;bi.water=false;bi.kind=bc.kind;bi.role=bc.role;bi.impulse=subStats.totalJn;
  }
  // Track aggregate sliding surface metrics for continuous scrape VFX/audio
  if(subStats.nc>0){
   let cpx=0,cpy=0,cpz=0,nx=0,ny=0,nz=0,nBody=0,muSum=0,kinds={};
   for(let ci=0;ci<subStats.nc;ci++){
    const c=_uContacts[ci];
    if(c.nImp<=0.01)continue;
    cpx+=c.px;cpy+=c.py;cpz+=c.pz;nx+=c.nx;ny+=c.ny;nz+=c.nz;muSum+=c.mu;
    if(c.role===6)wheelContactsN++;else nBody++;
    kinds[c.kind]=(kinds[c.kind]||0)+c.nImp;
    if(c.ny>0.35){
     const rxc=c.px-s.comPos.x,ryc=c.py-s.comPos.y,rzc=c.pz-s.comPos.z;
     const vpx=s.vel.x+(s.angVel.y*rzc-s.angVel.z*ryc),vpy=s.vel.y+(s.angVel.z*rxc-s.angVel.x*rzc),vpz=s.vel.z+(s.angVel.x*ryc-s.angVel.y*rxc);
     const vn=vpx*c.nx+vpy*c.ny+vpz*c.nz;
     const tvx=vpx-vn*c.nx,tvy=vpy-vn*c.ny,tvz=vpz-vn*c.nz;
     const spT=Math.hypot(tvx,tvy,tvz);
     if(spT>maxSlideT){maxSlideT=spT;frameSlideX=tvx/(spT||1);frameSlideZ=tvz/(spT||1);framePx=c.px;framePy=c.py;framePz=c.pz;frameNx=c.nx;frameNy=c.ny;frameNz=c.nz;frameKind=c.kind;frameWall=!!c.wall;}
    }else if(c.wall){
     const rxc=c.px-s.comPos.x,ryc=c.py-s.comPos.y,rzc=c.pz-s.comPos.z;
     const vpx=s.vel.x+(s.angVel.y*rzc-s.angVel.z*ryc),vpy=s.vel.y+(s.angVel.z*rxc-s.angVel.x*rzc),vpz=s.vel.z+(s.angVel.x*ryc-s.angVel.y*rxc);
     const vn=vpx*c.nx+vpy*c.ny+vpz*c.nz;
     const tvx=vpx-vn*c.nx,tvy=vpy-vn*c.ny,tvz=vpz-vn*c.nz;
     const spT=Math.hypot(tvx,tvy,tvz);
     if(spT>maxSlideT*1.15){maxSlideT=spT;frameSlideX=tvx/(spT||1);frameSlideZ=tvz/(spT||1);framePx=c.px;framePy=c.py;framePz=c.pz;frameNx=c.nx;frameNy=c.ny;frameNz=c.nz;frameKind=c.kind;frameWall=true;}
    }
   }
   if(nBody>0)bodyContactsN+=nBody;
   vrUlt._frameSlideSpeed=maxSlideT;
   vrUlt._frameSlideKind=frameKind;
   vrUlt._frameSlideWall=frameWall;
   vrUlt._frameSlideBody=nBody;
  }
 }

 vrUlt._frameBodyContacts=bodyContactsN;
 vrUlt._frameWheelContacts=wheelContactsN;
 s.lastTotalJn=totalJnFrame;
 vrUlt.groundContactNow=frameGroundTouch||(s.waterLanding&&vrUlt.waterSubm>0.08);
 const speedNow=s.vel.length();
 s.minY=Math.min(s.minY,s.pos.y);
 if(!s.groundHitDone)s.dropHeight=Math.max(0,s.startY-s.minY);
 s.maxAltM=Math.max(s.maxAltM,s.startY-s.pos.y);

 // Solid ground first-touch bookkeeping
 if(frameGroundTouch&&!s.groundHitDone&&!s.waterLanding){
  if(s.t>0.18){
   s.groundHitDone=true;s.firstGroundT=s.t;s.surfaceT=0;s.groundElapsed=0;
    if(!s.landedKind){
     const mk=s.maxImpactKind;
     s.landedKind=(mk&&mk!=='light')?mk:(carUp.y>0.6?'wheels':carUp.y<-0.25?'roof':Math.abs(carFwd.y)>0.7?'nose':'belly');
    }
  }
 }
 if(s.groundHitDone)s.groundElapsed+=dt;

 // Dispatch dominant impact event (coalesced per physics step)
 if(bestVnFrame>3.3&&vrUlt._bestImpactData){
  if(vrFallSim.sinceHit>0.085||bestVnFrame>16&&vrFallSim.sinceHit>0.055){
   const bi=vrUlt._bestImpactData;
   if(bi.vn>=bestVnFrame-0.01){
    s.sinceHit=0;
    vrFallImpactEvent({vn:bi.vn,nx:bi.nx,ny:bi.ny,nz:bi.nz,px:bi.px,py:bi.py,pz:bi.pz,tx:bi.tx,ty:bi.ty,tz:bi.tz,speed:bi.speed,wall:bi.wall,water:false,kind:bi.kind,role:bi.role});
   }
  }
 }

 // Continuous scrape sparks, skids, gouges & sound from real contact slide state
 vrUltContinuousScrape(dt,frameGroundTouch,maxSlideT,framePx,framePy,framePz,frameNx,frameNy,frameNz,frameKind,frameWall,carUp,carRight);

 // Fire & smoke from engine bay (localized on car body, extinguished in water, steam on hot metal in water)
 vrUltEngineFireSmoke(dt,speedNow,carUp);

 // Wheel rotation tracks longitudinal rolling speed on ground, spins down gently in air
 const vFwd=s.vel.dot(carFwd);
 vrFallSim.wheelSpinRate=vrFallSim.wheelSpinRate||0;
 if(frameGroundTouch&&bodyContactsN<6)vrFallSim.wheelSpinRate+=(vFwd/0.355-vrFallSim.wheelSpinRate)*Math.min(1,simDt*10);
 else vrFallSim.wheelSpinRate*=Math.exp(-0.7*simDt);
 vrFallSim.wheelAngle=(vrFallSim.wheelAngle||0)+vrFallSim.wheelSpinRate*simDt;

 // Water bubbles & steam after splashdown
 if(s.waterLanding){
  vrUlt.waterFoamT-=dt;
  if(vrUlt.waterFoamT<=0){vrUlt.waterFoamT=0.55;vrUltSpawnFoamRingAt(s.pos.x,s.waterY!==null?s.waterY:s.pos.y+0.4,s.pos.z,3.2,3.4,true);}
  vrUlt.bubbleT-=dt;
  if(vrUlt.bubbleT<=0&&s.t-(s.waterContactT||0)<5.5){
   vrUlt.bubbleT=0.12;
   vrUltEmitBubbles(s.pos.x,s.pos.y-0.4,s.pos.z,s.waterY!==null?s.waterY:s.pos.y+1.0);
  }
  // Coolant/oil steam hiss while hot engine meets water (first ~5s)
  if(s.t-(s.waterContactT||0)<5.5){
   vrUlt.heatSteamT-=dt;
   if(vrUlt.heatSteamT<=0){vrUlt.heatSteamT=0.16;const ep=vrUltEngineWorldPos();vrUltEmitSteam(ep.x,Math.max(ep.y,(s.waterY||ep.y)+0.15),ep.z,1);}
  }
 }

 // Sync mirrors & global vars
 player.v=speedNow;player.u=speedNow;player.vy=s.vel.y;player.wreck=0;damage=0;
 s.redFlash=Math.max(0,s.redFlash-simDt*1.8);
 shake=0; // trauma model drives crash camera shake instead of legacy random shake

 // Terrain emergency ground fail-safe
 if(vrFallSim.floorY>-1e8&&!s.waterLanding&&s.pos.y<vrFallSim.floorY-18&&!(vrUlt.terrainMesh&&vrUlt.terrainMesh.visible)){
  // Only clamp if genuinely below known solid floor (never teleport during legitimate fall from sky to lower ground unless extreme)
 }

 // Rest & results completion (ONLY while physically supported by ground or water)
 const moving=s.vel.length(),angMag=s.angVel.length();
 const nearRest=moving<1.35&&angMag<1.0;
 if(vrUlt.groundContactNow){
  if(nearRest)vrUlt.restT+=dt;else vrUlt.restT=Math.max(0,vrUlt.restT-dt*2);
  s.restT=vrUlt.restT;
  // Extra static settling damping once very slow & touching so car parks naturally instead of creeping for 20s
  if(s.groundHitDone&&!s.waterLanding&&nearRest){s.vel.multiplyScalar(Math.exp(-6*simDt));s.angVel.multiplyScalar(Math.exp(-5*simDt));}
 }else{vrUlt.restT=0;s.restT=0;}

 if(s.waterLanding){
  const wt=s.t-(s.waterContactT||s.t);
  if((wt>3.4&&moving<2.4)||wt>7.5){vrFinishFallToResults();return;}
 }
 if(s.groundHitDone&&!s.waterLanding){
  if((vrUlt.groundContactNow&&(vrUlt.restT>1.05||(s.groundElapsed>6.0&&moving<5.0&&angMag<3.5)))||(s.groundElapsed>11.0&&vrUlt.groundContactNow)){
   vrFinishFallToResults();return;
  }
 }
 if(s.realT>34&&vrUlt.groundContactNow){vrFinishFallToResults();return;}
}


function vrUltRefreshWaterProximity(){
 const s=vrFallSim;
 if(vrUlt._waterNearY!==null&&vrUlt._waterNearY!==undefined)return;
 const idx=world.userData.vrFallOBB;
 if(!idx)return;
 for(let i=0;i<idx.planes.length;i++){
  const pl=idx.planes[i];
  if(!pl.isWater||pl.isCloud)continue;
  if(s.pos.x>=pl.x0-4&&s.pos.x<=pl.x1+4&&s.pos.z>=pl.z0-4&&s.pos.z<=pl.z1+4){
   if(s.pos.y<=pl.y+3.2&&s.pos.y>=pl.y-9){vrUlt._waterNearY=pl.y;break;}
  }
 }
}

const _epTmp=new T.Vector3();
function vrUltEngineWorldPos(){
 // Engine bay in hero-local (front mid-engine bay under hood), tracks car orientation & crumple
 _epTmp.set(0,0.48,-1.38);
 vrUltDispAtLocal(_epTmp.x,_epTmp.y,_epTmp.z,_vF);
 _epTmp.add(_vF).applyQuaternion(vrFallSim.quat).add(vrFallSim.pos);
 return _epTmp;
}

function vrUltPlaceHero(){
 const s=vrFallSim,q=s.quat;
 hero.visible=true;
 hero.position.copy(s.pos);
 hero.quaternion.copy(q);
 const c=hero.userData.car;
 if(!c)return;
 if(c.contact)c.contact.visible=false;
 if(c.body&&s.baseScale)c.body.scale.copy(s.baseScale);
 for(let i=0;i<c.wheels.length;i++){
  const w=c.wheels[i];
  if(w.detached){w.pivot.visible=false;continue;}
  w.pivot.visible=true;
  if(vrUlt.wheelsBasePivot&&vrUlt.wheelsBasePivot[i]){
   w.pivot.position.y=vrUlt.wheelsBasePivot[i].y+(vrUlt.wheelVisOff?vrUlt.wheelVisOff[i]:0);
  }
  w.wheel.rotation.x=-mod(vrFallSim.wheelAngle||0,TAU);
 }
 for(const fl of c.flames)fl.visible=false;
 renderPlayer.air=false;renderPlayer.airH=0;renderPlayer.airRoll=0;renderPlayer.airSpin=0;renderPlayer.roof=false;
}
