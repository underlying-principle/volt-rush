/* ---------------- Part 2: Ultra-realistic Rigid Body Collision & Fall Physics ---------------- */

// Preallocated contact pool & scratch vectors (zero per-substep GC allocations)
const VR_ULT_MAX_CONTACTS=20;
const _uContacts=Array.from({length:VR_ULT_MAX_CONTACTS},()=>({
 rx:0,ry:0,rz:0,nx:0,ny:1,nz:0,t1x:1,t1y:0,t1z:0,t2x:0,t2y:0,t2z:1,
 nMass:1,t1Mass:1,t2Mass:1,bias:0,mu:0.6,pen:0,vnInit:0,nImp:0,t1Imp:0,t2Imp:0,pAcc:0,
 px:0,py:0,pz:0,wall:false,kind:'ground',lpx:0,lpy:0,lpz:0,onWheel:false
}));
const _uTmpContactPool=Array.from({length:80},()=>({px:0,py:0,pz:0,nx:0,ny:1,nz:0,pen:0,wall:false,kind:'ground'}));
const _hitRes={nx:0,ny:1,nz:1,lnx:0,lny:0,lnz:0,px:0,py:0,pz:0,pen:0};
const _uRayHit={x:0,y:0,z:0,nx:0,ny:1,nz:0};
const _vA=new T.Vector3(),_vB=new T.Vector3(),_vC=new T.Vector3(),_vD=new T.Vector3(),_vE=new T.Vector3(),_vF=new T.Vector3();
const _qA=new T.Quaternion(),_qB=new T.Quaternion();
const _m4A=new T.Matrix4();
let _obbQueryStamp=1;

/* Inverse inertia in world space: out = R * diag(invIx,invIy,invIz) * R^T * v */
// Clean exact implementation (closure-safe, no implicit globals):
const vrUltInvI=(vx,vy,vz,q,qInv,out)=>{
 const ix=-q.x,iy=-q.y,iz=-q.z,iw=q.w;
 const tx=2*(iy*vz-iz*vy),ty=2*(iz*vx-ix*vz),tz=2*(ix*vy-iy*vx);
 let lx=vx+iw*tx+(iy*tz-iz*ty),ly=vy+iw*ty+(iz*tx-ix*tz),lz=vz+iw*tz+(ix*ty-iy*tx);
 const I=vrUlt.invILocal;lx*=I.x;ly*=I.y;lz*=I.z;
 // Rotate back by q: t = 2 * cross(q.xyz, l)
 const qx=q.x,qy=q.y,qz=q.z;
 const t2x=2*(qy*lz-qz*ly),t2y=2*(qz*lx-qx*lz),t2z=2*(qx*ly-qy*lx);
 out.x=lx+iw*t2x+(qy*t2z-qz*t2y);
 out.y=ly+iw*t2y+(qz*t2x-qx*t2z);
 out.z=lz+iw*t2z+(qx*t2y-qy*t2x);
 return out;
};

// Explicit non-overwriting apply impulse at world point (wx,wy,wz):
const _uImpTmp={x:0,y:0,z:0};
function vrUltAddImpulseAt(wx,wy,wz,jx,jy,jz){
 const s=vrFallSim;
 s.vel.x+=jx*vrUlt.invM;s.vel.y+=jy*vrUlt.invM;s.vel.z+=jz*vrUlt.invM;
 const rx=wx-s.comPos.x,ry=wy-s.comPos.y,rz=wz-s.comPos.z;
 const tx=ry*jz-rz*jy,ty=rz*jx-rx*jz,tz=rx*jy-ry*jx;
 vrUltInvI(tx,ty,tz,s.quat,s._qInv,_uImpTmp);
 s.angVel.x+=_uImpTmp.x;s.angVel.y+=_uImpTmp.y;s.angVel.z+=_uImpTmp.z;
}

/* Unified world raycast against BVH + non-cloud planes + OBBs. Returns hit distance or -1. */
function vrUltRayCast(ox,oy,oz,dx,dy,dz,maxT,hit,opts){
 const o=opts||{};
 let best=maxT,found=false;
 const bvh=vrUlt.bvh||vrUltBuildBVH();
 if(vrUlt.terrainMesh&&vrUlt.terrainMesh.visible&&dy<-1e-4){
  // March/bisect against terrain heightfield
  const steps=24;let tPrev=0,yPrev=oy-vrUltTerrainHeight(ox,oz),tHit=-1;
  if(yPrev>=0){for(let s=1;s<=steps;s++){const t=best*s/steps,hy=oy+dy*t,v=hy-vrUltTerrainHeight(ox+dx*t,oz+dz*t);if(v<=0&&yPrev>=0){let a=tPrev,b=t;for(let it=0;it<8;it++){const m=(a+b)*0.5;if(oy+dy*m-vrUltTerrainHeight(ox+dx*m,oz+dz*m)>0)a=m;else b=m;}tHit=(a+b)*0.5;break;}yPrev=v;tPrev=t;}}
  if(tHit>0.001&&tHit<best){best=tHit;found=true;if(hit){hit.x=ox+dx*best;hit.y=oy+dy*best;hit.z=oz+dz*best;const eps=0.8,dhx=(vrUltTerrainHeight(hit.x+eps,hit.z)-vrUltTerrainHeight(hit.x-eps,hit.z))/(2*eps),dhz=(vrUltTerrainHeight(hit.x,hit.z+eps)-vrUltTerrainHeight(hit.x,hit.z-eps))/(2*eps),nl=Math.hypot(dhx,1,dhz)||1;hit.nx=-dhx/nl;hit.ny=1/nl;hit.nz=-dhz/nl;hit.kind='terrain';hit.isWater=false;}}
 }
 const tB=vrUltBVHRay(bvh,ox,oy,oz,dx,dy,dz,best,_uRayHit);
 if(tB>=0&&tB<best){best=tB;found=true;if(hit){hit.x=_uRayHit.x;hit.y=_uRayHit.y;hit.z=_uRayHit.z;hit.nx=_uRayHit.nx;hit.ny=_uRayHit.ny;hit.nz=_uRayHit.nz;hit.kind='tri';hit.isWater=false;}}
 const idx=world.userData.vrFallOBB;
 if(idx){
  if(dy<-1e-6||dy>1e-6){
   for(let i=0;i<idx.planes.length;i++){
    const pl=idx.planes[i];
    if(pl.isCloud||(o.skipWater&&pl.isWater))continue;
    const t=(pl.y-oy)/dy;
    if(t>0.001&&t<best){
     const hx=ox+dx*t,hz=oz+dz*t;
     if(hx>=pl.x0&&hx<=pl.x1&&hz>=pl.z0&&hz<=pl.z1){
      best=t;found=true;if(hit){hit.x=hx;hit.y=pl.y;hit.z=hz;hit.nx=0;hit.ny=1;hit.nz=0;hit.kind=pl.isWater?'water':'plane';hit.isWater=!!pl.isWater;}
     }
    }
   }
  }
  if(!o.bvhOnly){
   // Check OBBs in neighborhood of midpoint & endpoint cells
   const stamps=++_obbQueryStamp;
   for(let s=0.2;s<=1.0001;s+=0.2){
    const px=ox+dx*best*s,pz=oz+dz*best*s;
    const cx=Math.floor(px/VR_FALL_CELL),cz=Math.floor(pz/VR_FALL_CELL);
    for(let ix=cx-1;ix<=cx+1;ix++)for(let iz=cz-1;iz<=cz+1;iz++){
     const arr=idx.cells.get(ix+','+iz);if(!arr)continue;
     for(let k=0;k<arr.length;k++){
      const ob=idx.obbs[arr[k]];if(ob._rcStamp===stamps)continue;ob._rcStamp=stamps;
      const t=vrRayOBB(ob,ox,oy,oz,dx,dy,dz,best);
      if(t>=0.001&&t<best){
       best=t;found=true;
       if(hit){
        const hx=ox+dx*t,hy=oy+dy*t,hz=oz+dz*t;
        // Approximate box face normal from local coords of hit point
        const lm=new T.Vector3(hx,hy,hz).applyMatrix4(ob.inv); // rarely hit path (camera LOS); ok
        let lnx=0,lny=0,lnz=0;const dxm=Math.abs(Math.abs(lm.x)-0.5),dym=Math.abs(Math.abs(lm.y)-0.5),dzm=Math.abs(Math.abs(lm.z)-0.5);
        if(dxm<=dym&&dxm<=dzm)lnx=Math.sign(lm.x);else if(dym<=dzm)lny=Math.sign(lm.y);else lnz=Math.sign(lm.z);
        _vE.set(lnx,lny,lnz).applyQuaternion(ob.quat).normalize();
        hit.x=hx;hit.y=hy;hit.z=hz;hit.nx=_vE.x;hit.ny=_vE.y;hit.nz=_vE.z;hit.kind='obb';hit.isWater=false;
       }
      }
     }
    }
   }
  }
 }
 return found?best:-1;
}

/* Contact material classification by world location & normal */
function vrUltSurfaceMat(px,py,pz,ny,wall){
 if(wall||Math.abs(ny)<0.4){
  // Metal guardrail vs concrete building vs glass facade
  const idx=world.userData.vrFallOBB;
  if(idx){
   const near=vrNearObbs(idx,px,pz);
   for(let i=0;i<near.length;i++){
    const o=near[i];
    if(px>=o.minX-0.8&&px<=o.maxX+0.8&&pz>=o.minZ-0.8&&pz<=o.maxZ+0.8&&py>=o.minY-1&&py<=o.maxY+1){
     if(o.sy<3.0&&o.sy>0.7&&Math.min(o.sx,o.sz)>4)return {kind:'metal',mu:0.42,e0:0.22}; // guardrail / barrier height ~1m
     return {kind:'concrete',mu:0.58,e0:0.16};
    }
   }
  }
  return {kind:'concrete',mu:0.58,e0:0.16};
 }
 // Near road deck -> asphalt; desert/canyon tracks -> dirt/gravel
 if(trackIndex===2||trackIndex===8||trackIndex===9||trackIndex===11)return {kind:'dirt',mu:0.76,e0:0.1};
 if(trackIndex===3||trackIndex===10)return {kind:'snow',mu:0.32,e0:0.12};
 const wet=track.rain?0.68:1;
 return {kind:'asphalt',mu:0.62*wet,e0:0.14*wet};
}

/* Build hull points once per fall from actual car geometry + wheels */
function vrUltBuildHull(){
 const c=hero.userData.car;
 vrUlt.hullLocal=[];vrUlt.hullRad=[];vrUlt.hullRole=[];
 const add=(x,y,z,r,role)=>{vrUlt.hullLocal.push(new T.Vector3(x,y,z));vrUlt.hullRad.push(r);vrUlt.hullRole.push(role);};
 // Roof points (role 2) — y ~ 1.20 on real GT roof
 add(-0.64,1.20,-0.38,0.07,2);add(0.64,1.20,-0.38,0.07,2);
 add(-0.64,1.21,0.78,0.07,2);add(0.64,1.21,0.78,0.07,2);
 add(0,1.19,-0.46,0.07,2);add(0,1.22,0.82,0.07,2);
 // Front bumper & hood leading edge (role 1) — placed on skin surface
 add(-0.78,0.28,-2.16,0.08,1);add(0.78,0.28,-2.16,0.08,1);
 add(-0.34,0.25,-2.24,0.08,1);add(0.34,0.25,-2.24,0.08,1);
 add(0,0.36,-2.27,0.08,1);
 add(-0.86,0.66,-1.92,0.08,1);add(0.86,0.66,-1.92,0.08,1);
 // Rear bumper & deck (role 4)
 add(-0.80,0.30,2.15,0.08,4);add(0.80,0.30,2.15,0.08,4);
 add(-0.34,0.28,2.24,0.08,4);add(0.34,0.28,2.24,0.08,4);
 add(0,0.86,2.22,0.08,4);
 // Side sills & door flanks / pillars (role 3)
 add(-0.95,0.22,-0.10,0.08,3);add(0.95,0.22,-0.10,0.08,3);
 add(-0.94,0.76,-0.30,0.08,3);add(0.94,0.76,-0.30,0.08,3);
 add(-0.92,0.78,0.68,0.08,3);add(0.92,0.78,0.68,0.08,3);
 // Belly / floor pan underside (role 0)
 add(-0.62,0.15,-1.15,0.08,0);add(0.62,0.15,-1.15,0.08,0);
 add(-0.62,0.15,1.15,0.08,0);add(0.62,0.15,1.15,0.08,0);
 // Wheel tire patches (role 6 = wheels; suspension handles normal ride height, these prevent rim-through-floor when detached/compressed)
 const wl=[];
 if(c&&c.wheels){
  hero.updateMatrixWorld(true);
  const invH=new T.Matrix4().copy(hero.matrixWorld).invert();
  for(const w of c.wheels){
   const p=new T.Vector3();w.pivot.getWorldPosition(p);p.applyMatrix4(invH);
   wl.push(p);
  }
 }
 if(wl.length!==4){wl.length=0;wl.push(new T.Vector3(-0.83,0.358,-1.15),new T.Vector3(0.83,0.358,-1.15),new T.Vector3(-0.83,0.358,1.49),new T.Vector3(0.83,0.358,1.49));}
 vrUlt.wheelsLocal=wl;
 vrUlt.wheelsBasePivot=c&&c.wheels?c.wheels.map(w=>w.pivot.position.clone()):wl.map(p=>p.clone());
 vrUlt.wheelBaseY=wl[0].y;
 for(let i=0;i<4;i++){const p=wl[i];add(p.x,p.y-0.34,p.z,0.09,6);}
}

/* Sample current live lattice displacement field at hero-local point (for collision hull tracking crumple) */
function vrUltDispAtLocal(x,y,z,out){
 const D=vrUlt.def;
 if(!D||!D.displayD){out.set(0,0,0);return out;}
 const F=vrUlt.fieldsMeta||{bmin:[-1.16,0.14,-2.3],bmax:[1.16,1.28,2.3],NX:13,NY:7,NZ:23};
 const NX=F.NX,NY=F.NY,NZ=F.NZ;
 let u=(x-F.bmin[0])/(F.bmax[0]-F.bmin[0])*(NX-1);
 let v=(y-F.bmin[1])/(F.bmax[1]-F.bmin[1])*(NY-1);
 let w=(z-F.bmin[2])/(F.bmax[2]-F.bmin[2])*(NZ-1);
 u=clamp(u,0,NX-1.0001);v=clamp(v,0,NY-1.0001);w=clamp(w,0,NZ-1.0001);
 const i0=Math.floor(u),j0=Math.floor(v),k0=Math.floor(w);
 let fu=u-i0,fv=v-j0,fw=w-k0;
 fu=fu*fu*(3-2*fu);fv=fv*fv*(3-2*fv);fw=fw*fw*(3-2*fw);
 const d=D.displayD;
 let ox=0,oy=0,oz=0;
 for(let a=0;a<2;a++)for(let b=0;b<2;b++)for(let c=0;c<2;c++){
  const wt=(a?fu:1-fu)*(b?fv:1-fv)*(c?fw:1-fw);
  const idx=(((i0+a)*NY+(j0+b))*NZ+(k0+c))*3;
  ox+=d[idx]*wt;oy+=d[idx+1]*wt;oz+=d[idx+2]*wt;
 }
 out.set(ox,oy,oz);return out;
}
const _hullOff=new T.Vector3(),_hullLp=new T.Vector3();

/* Contact list gather for current car state */
function vrUltGatherContacts(maxOut){
 const s=vrFallSim,q=s.quat;
 let n=0;
 const bvh=vrUlt.bvh||vrUltBuildBVH();
 const idx=world.userData.vrFallOBB;
 const outC=_uTmpContactPool;
 let waterContactY=null,waterBestPen=-1;
 const stamp=++_obbQueryStamp;
 for(let hi=0;hi<vrUlt.hullLocal.length&&n<maxOut-6;hi++){
  const baseLp=vrUlt.hullLocal[hi];
  vrUltDispAtLocal(baseLp.x,baseLp.y,baseLp.z,_hullOff);
  _hullLp.set(baseLp.x+_hullOff.x,baseLp.y+_hullOff.y,baseLp.z+_hullOff.z);
  const r=vrUlt.hullRad[hi];
  _vA.copy(_hullLp).applyQuaternion(q).add(s.pos); // hull world center
  const wx=_vA.x,wy=_vA.y,wz=_vA.z;

  // 1. BVH triangles (exact visible world geometry)
  // Use dedicated sub-pool slice to avoid overwriting outC entries:
  const subArr=_uTriSubPool;
  const got=vrUltBVHSphere(bvh,wx,wy,wz,r,subArr,8);
  for(let k=0;k<got&&n<maxOut-6;k++){
   const c=subArr[k];
   // Water planes handled separately via buoyancy; BVH skips water planes so safe.
   const sm=vrUltSurfaceMat(c.px,c.py,c.pz,c.ny,Math.abs(c.ny)<0.4);
   const tc=outC[n];
   tc.px=c.px;tc.py=c.py;tc.pz=c.pz;tc.nx=c.nx;tc.ny=c.ny;tc.nz=c.nz;tc.pen=c.pen;
   tc.wall=Math.abs(c.ny)<0.4;tc.kind=sm.kind;tc.mu=sm.mu;tc.e0=sm.e0;
   tc.lpx=_hullLp.x;tc.lpy=_hullLp.y;tc.lpz=_hullLp.z;tc.role=vrUlt.hullRole[hi];
   tc.hi=hi;n++;
  }

  // 2. OBBs (instanced building boxes / guardrails / columns)
  const cxCell=Math.floor(wx/VR_FALL_CELL),czCell=Math.floor(wz/VR_FALL_CELL);
  for(let ix=cxCell-1;ix<=cxCell+1;ix++)for(let iz=czCell-1;iz<=czCell+1;iz++){
   const arr=idx.cells.get(ix+','+iz);if(!arr)continue;
   for(let k=0;k<arr.length;k++){
    const ob=idx.obbs[arr[k]];
    if(ob._uColStamp===stamp+hi*0.0001){} // stamp unique per hull point:
    const stKey=stamp*64+hi;if(ob._uStampK===stKey)continue;ob._uStampK=stKey;
    if(wx<ob.minX-r-0.05||wx>ob.maxX+r+0.05||wy<ob.minY-r-0.05||wy>ob.maxY+r+0.05||wz<ob.minZ-r-0.05||wz>ob.maxZ+r+0.05)continue;
    if(vrTestPointOBB(ob,wx,wy,wz,r,_hitRes)){
     // Deduplicate with already-found contacts very close by
     let dup=false;
     for(let q=0;q<n;q++){const o=outC[q];if(Math.abs(o.px-_hitRes.px)<0.05&&Math.abs(o.py-_hitRes.py)<0.05&&Math.abs(o.pz-_hitRes.pz)<0.05){dup=true;if(_hitRes.pen>o.pen){o.pen=_hitRes.pen;o.nx=_hitRes.nx;o.ny=_hitRes.ny;o.nz=_hitRes.nz;}break;}}
     if(dup)continue;
     if(n>=maxOut-6)break;
     const sm=vrUltSurfaceMat(_hitRes.px,_hitRes.py,_hitRes.pz,_hitRes.ny,Math.abs(_hitRes.ny)<0.4);
     const tc=outC[n];
     tc.px=_hitRes.px;tc.py=_hitRes.py;tc.pz=_hitRes.pz;tc.nx=_hitRes.nx;tc.ny=_hitRes.ny;tc.nz=_hitRes.nz;tc.pen=_hitRes.pen;
     tc.wall=Math.abs(_hitRes.ny)<0.4;tc.kind=sm.kind;tc.mu=sm.mu;tc.e0=sm.e0;
     tc.lpx=_hullLp.x;tc.lpy=_hullLp.y;tc.lpz=_hullLp.z;tc.role=vrUlt.hullRole[hi];tc.hi=hi;
     n++;
    }
   }
  }

  // 3. Horizontal ground planes (not water, not cloud)
  for(let i=0;i<idx.planes.length;i++){
   const pl=idx.planes[i];
   if(pl.isCloud)continue;
   if(wx<pl.x0||wx>pl.x1||wz<pl.z0||wz>pl.z1)continue;
   const bottom=wy-r,top=wy+r;
   if(pl.isWater){
    if(bottom<pl.y&&top>pl.y-0.6){
     const depth=pl.y-bottom;
     if(depth>waterBestPen){waterBestPen=depth;waterContactY=pl.y;}
    }
    continue;
   }
   if(bottom<pl.y&&bottom>pl.y-1.4){
    if(n>=maxOut-6)break;
    const tc=outC[n];
    const sm=vrUltSurfaceMat(wx,pl.y,wz,1,false);
    tc.px=wx;tc.py=pl.y;tc.pz=wz;tc.nx=0;tc.ny=1;tc.nz=0;tc.pen=pl.y-bottom;
    tc.wall=false;tc.kind=sm.kind;tc.mu=sm.mu;tc.e0=sm.e0;tc.lpx=_hullLp.x;tc.lpy=_hullLp.y;tc.lpz=_hullLp.z;tc.role=vrUlt.hullRole[hi];tc.hi=hi;
    n++;
   }
  }
 }
 // Emergency displaced terrain basin heightfield (sky-void circuits)
 if(vrUlt.terrainMesh&&vrUlt.terrainMesh.visible){
  for(let hi=0;hi<vrUlt.hullLocal.length&&n<maxOut;hi++){
   const baseLp=vrUlt.hullLocal[hi];
   vrUltDispAtLocal(baseLp.x,baseLp.y,baseLp.z,_hullOff);
   _hullLp.set(baseLp.x+_hullOff.x,baseLp.y+_hullOff.y,baseLp.z+_hullOff.z);
   const r=vrUlt.hullRad[hi];
   _vA.copy(_hullLp).applyQuaternion(q).add(s.pos);
   const wx=_vA.x,wy=_vA.y,wz=_vA.z;
   const th=vrUltTerrainHeight(wx,wz);
   if(wy-r<th&&wy-r>th-1.5){
    const eps=0.8,dhx=(vrUltTerrainHeight(wx+eps,wz)-vrUltTerrainHeight(wx-eps,wz))/(2*eps),dhz=(vrUltTerrainHeight(wx,wz+eps)-vrUltTerrainHeight(wx,wz-eps))/(2*eps);
    const nl=Math.hypot(dhx,1,dhz)||1;
    const tc=outC[n];
    tc.px=wx;tc.py=th;tc.pz=wz;tc.nx=-dhx/nl;tc.ny=1/nl;tc.nz=-dhz/nl;tc.pen=th-(wy-r);
    tc.wall=Math.abs(1/nl)<0.4;tc.kind='dirt';tc.mu=0.78;tc.e0=0.08;tc.lpx=_hullLp.x;tc.lpy=_hullLp.y;tc.lpz=_hullLp.z;tc.role=vrUlt.hullRole[hi];tc.hi=hi;n++;
   }
  }
 }
 vrUlt._waterNearY=waterContactY;
 // Also check water plane directly under car COM (even if no hull point below yet — buoyancy begins before penetration)
 if(waterContactY===null){
  for(let i=0;i<idx.planes.length;i++){
   const pl=idx.planes[i];
   if(!pl.isWater||pl.isCloud)continue;
   if(s.pos.x>=pl.x0-5&&s.pos.x<=pl.x1+5&&s.pos.z>=pl.z0-5&&s.pos.z<=pl.z1+5){
    if(s.pos.y<pl.y+3.2&&s.pos.y>pl.y-9){waterContactY=pl.y;break;}
   }
  }
 }
 return n;
}
const _uTriSubPool=Array.from({length:12},()=>({px:0,py:0,pz:0,nx:0,ny:1,nz:0,pen:0}));

/* CCD sweep of hull extreme points along motion delta — prevents tunneling through thin walls/decks */
function vrUltCCD(prevCom,prevQ,deltaCom){
 const s=vrFallSim,q=s.quat;
 const dist=deltaCom.length();
 if(dist<0.30)return;
 const travelPerM=1/Math.max(0.01,s.vel.length());
 // Only check the 6 farthest hull points in direction of motion
 let bestF=1;
 const stepN=4; // 4 intermediate sample positions along motion
 for(let si=1;si<=stepN;si++){
  const f=si/stepN;
  // Slerp orientation from prevQ to q
  _qB.copy(prevQ).slerp(q,f);
  const comX=prevCom.x+deltaCom.x*f,comY=prevCom.y+deltaCom.y*f,comZ=prevCom.z+deltaCom.z*f;
  for(let hi=0;hi<vrUlt.hullLocal.length;hi+=2){
   const baseLp=vrUlt.hullLocal[hi];
   vrUltDispAtLocal(baseLp.x,baseLp.y,baseLp.z,_hullOff);
   _hullLp.set(baseLp.x+_hullOff.x,baseLp.y+_hullOff.y,baseLp.z+_hullOff.z).applyQuaternion(_qB);
   const wx=comX+_hullLp.x,wy=comY+_hullLp.y,wz=comZ+_hullLp.z;
   // Quick BVH sphere overlap test (stop at first overlap along sweep)
   const subArr=_uTriSubPool;
   const got=vrUltBVHSphere(vrUlt.bvh||vrUltBuildBVH(),wx,wy,wz,vrUlt.hullRad[hi]*0.85,subArr,4);
   if(got>0){if(f<bestF)bestF=f;break;}
  }
  if(bestF<1)break;
 }
 if(bestF<1){
  const fBack=Math.max(0,bestF-(0.25/Math.max(0.25,dist)));
  s.comPos.set(prevCom.x+deltaCom.x*fBack,prevCom.y+deltaCom.y*fBack,prevCom.z+deltaCom.z*fBack);
  s.quat.copy(prevQ).slerp(q,fBack).normalize();
  // Damp inward velocity slightly on CCD clamp so next contact resolves cleanly without overshoot
 }
}

/* Solve contacts for one substep using sequential impulses + split-impulse position projection */
function vrUltSolveContacts(h,outStats){
 const s=vrFallSim,q=s.quat,qInv=s._qInv;
 qInv.copy(q).invert();
 const rawN=vrUltGatherContacts(56);
 // Reduce & deduplicate contacts (max VR_ULT_MAX_CONTACTS diverse deepest contacts)
 // Simple priority insertion into _uContacts from raw pool:
 let nc=0;
 // Sort raw contacts by penetration descending using simple insertion on first 56 indices (small n)
 const raw=vrUlt._rawSortBuf||(vrUlt._rawSortBuf=new Array(80).fill(null));
 for(let ri=0;ri<rawN;ri++)raw[ri]=_uTmpContactPool[ri];
 for(let i=1;i<rawN;i++){const v=raw[i];let j=i-1;while(j>=0&&raw[j].pen<v.pen){raw[j+1]=raw[j];j--;}raw[j+1]=v;}
 for(let i=0;i<rawN&&nc<VR_ULT_MAX_CONTACTS;i++){
  const r=raw[i];if(!r)continue;
  let dup=false;
  for(let j=0;j<nc;j++){
   const c=_uContacts[j];
   if(Math.abs(c.px-r.px)<0.32&&Math.abs(c.py-r.py)<0.32&&Math.abs(c.pz-r.pz)<0.32&&c.nx*r.nx+c.ny*r.ny+c.nz*r.nz>0.85){dup=true;break;}
  }
  if(dup)continue;
  const c=_uContacts[nc++];
  c.px=r.px;c.py=r.py;c.pz=r.pz;c.nx=r.nx;c.ny=r.ny;c.nz=r.nz;c.pen=r.pen;
  c.mu=r.mu;c.e0=r.e0;c.kind=r.kind;c.wall=r.wall;c.role=r.role;
  c.lpx=r.lpx;c.lpy=r.lpy;c.lpz=r.lpz;
  // r vector from COM to contact point
  c.rx=c.px-s.comPos.x;c.ry=c.py-s.comPos.y;c.rz=c.pz-s.comPos.z;
  // Tangent basis T1 = normalize(N x refUp) where refUp = (abs(ny)<0.95 ? (0,1,0) : (1,0,0))
  let tx,ty,tz;
  // cross(N, (0,1,0)) = (-nz, 0, nx)
  if(Math.abs(c.ny)<0.95){tx=-c.nz;ty=0;tz=c.nx;}else{tx=1;ty=0;tz=0;}
  let tl=Math.hypot(tx,ty,tz)||1;tx/=tl;tz/=tl;
  c.t1x=tx;c.t1y=ty;c.t1z=tz;
  // T2 = N x T1
  c.t2x=c.ny*tz-c.nz*ty;c.t2y=c.nz*tx-c.nx*tz;c.t2z=c.nx*ty-c.ny*tx;
  // Effective masses
  const rnX=c.ry*c.nz-c.rz*c.ny,rnY=c.rz*c.nx-c.rx*c.nz,rnZ=c.rx*c.ny-c.ry*c.nx;
  const iRn=vrUltInvI(rnX,rnY,rnZ,q,qInv,_uImpTmp);
  const kN=vrUlt.invM+(rnX*iRn.x+rnY*iRn.y+rnZ*iRn.z);
  c.nMass=kN>1e-8?1/kN:0;
  const rt1X=c.ry*c.t1z-c.rz*c.t1y,rt1Y=c.rz*c.t1x-c.rx*c.t1z,rt1Z=c.rx*c.t1y-c.ry*c.t1x;
  const it1=vrUltInvI(rt1X,rt1Y,rt1Z,q,qInv,_uImpTmp);
  const kT1=vrUlt.invM+(rt1X*it1.x+rt1Y*it1.y+rt1Z*it1.z);
  c.t1Mass=kT1>1e-8?1/kT1:0;
  const rt2X=c.ry*c.t2z-c.rz*c.t2y,rt2Y=c.rz*c.t2x-c.rx*c.t2z,rt2Z=c.rx*c.t2y-c.ry*c.t2x;
  const it2=vrUltInvI(rt2X,rt2Y,rt2Z,q,qInv,_uImpTmp);
  const kT2=vrUlt.invM+(rt2X*it2.x+rt2Y*it2.y+rt2Z*it2.z);
  c.t2Mass=kT2>1e-8?1/kT2:0;

  // Initial relative normal velocity (v + w x r) . n
  const vpx=s.vel.x+(s.angVel.y*c.rz-s.angVel.z*c.ry);
  const vpy=s.vel.y+(s.angVel.z*c.rx-s.angVel.x*c.rz);
  const vpz=s.vel.z+(s.angVel.x*c.ry-s.angVel.y*c.rx);
  const vn0=vpx*c.nx+vpy*c.ny+vpz*c.nz;
  c.vnInit=vn0;
  // Restitution: only above threshold (1.15 m/s), crumple absorbs energy on body-panel hits (non-wheel)
  let e=c.e0;
  if(c.role!==6&&c.role!==undefined){
   // Plastic deformation absorbs energy: e drops with severity
   e=c.e0*clamp(1-vnImpactAbs(-vn0)/42,0.12,1);
   e*=0.7; // metal-plastic hysteresis: crashed cars do not bounce like rubber balls
  }else{
   e*=0.85;
  }
  // Hard obstacle hits on nose/wall: low restitution because energy goes into crushing structure
  if(c.wall&&c.role!==6)e*=0.65;
  c.bias=(-vn0>1.15)?(-e*vn0):0;
  c.nImp=0;c.t1Imp=0;c.t2Imp=0;c.pAcc=0;
 }
 if(nc===0){outStats.nc=0;outStats.ground=false;return;}

 let ground=false;
 let bestVn=0,bestC=null,totalJn=0;
 for(let it=0;it<10;it++){
  for(let i=0;i<nc;i++){
   const c=_uContacts[i];
   const nx=c.nx,ny=c.ny,nz=c.nz;
   // Velocity at contact
   let vpx=s.vel.x+(s.angVel.y*c.rz-s.angVel.z*c.ry);
   let vpy=s.vel.y+(s.angVel.z*c.rx-s.angVel.x*c.rz);
   let vpz=s.vel.z+(s.angVel.x*c.ry-s.angVel.y*c.rx);
   const vn=vpx*nx+vpy*ny+vpz*nz;
   let lam=c.nMass*(-vn+c.bias);
   const oldN=c.nImp;
   c.nImp=Math.max(0,c.nImp+lam);
   lam=c.nImp-oldN;
   if(lam!==0){
    totalJn+=Math.abs(lam);
    s.vel.x+=nx*lam*vrUlt.invM;s.vel.y+=ny*lam*vrUlt.invM;s.vel.z+=nz*lam*vrUlt.invM;
    const tx=c.ry*(nz*lam)-c.rz*(ny*lam),ty=c.rz*(nx*lam)-c.rx*(nz*lam),tz=c.rx*(ny*lam)-c.ry*(nx*lam);
    vrUltInvI(tx,ty,tz,q,qInv,_uImpTmp);
    s.angVel.x+=_uImpTmp.x;s.angVel.y+=_uImpTmp.y;s.angVel.z+=_uImpTmp.z;
   }
   // Friction (Coulomb cone clamp)
   vpx=s.vel.x+(s.angVel.y*c.rz-s.angVel.z*c.ry);
   vpy=s.vel.y+(s.angVel.z*c.rx-s.angVel.x*c.rz);
   vpz=s.vel.z+(s.angVel.x*c.ry-s.angVel.y*c.rx);
   const vt1=vpx*c.t1x+vpy*c.t1y+vpz*c.t1z;
   const vt2=vpx*c.t2x+vpy*c.t2y+vpz*c.t2z;
   let nt1=c.t1Imp-c.t1Mass*vt1,nt2=c.t2Imp-c.t2Mass*vt2;
   const maxF=c.mu*c.nImp;
   const tLen=Math.hypot(nt1,nt2);
   if(tLen>maxF&&tLen>1e-9){const sc=maxF/tLen;nt1*=sc;nt2*=sc;}
   const dt1=nt1-c.t1Imp,dt2=nt2-c.t2Imp;
   c.t1Imp=nt1;c.t2Imp=nt2;
   if(dt1!==0||dt2!==0){
    const jx=c.t1x*dt1+c.t2x*dt2,jy=c.t1y*dt1+c.t2y*dt2,jz=c.t1z*dt1+c.t2z*dt2;
    s.vel.x+=jx*vrUlt.invM;s.vel.y+=jy*vrUlt.invM;s.vel.z+=jz*vrUlt.invM;
    const txx=c.ry*jz-c.rz*jy,tyy=c.rz*jx-c.rx*jz,tzz=c.rx*jy-c.ry*jx;
    vrUltInvI(txx,tyy,tzz,q,qInv,_uImpTmp);
    s.angVel.x+=_uImpTmp.x;s.angVel.y+=_uImpTmp.y;s.angVel.z+=_uImpTmp.z;
   }
   if(it===0){
    if(-c.vnInit>bestVn&&c.nImp>vrUlt.mass*0.35){bestVn=-c.vnInit;bestC=c;}
    if(c.ny>0.38)ground=true;
   }
  }
 }

 // Split-impulse position projection (pseudo velocities -> zero bounce energy injection)
 let pvx=0,pvy=0,pvz=0,pwx=0,pwy=0,pwz=0;
 for(let it=0;it<4;it++){
  for(let i=0;i<nc;i++){
   const c=_uContacts[i];
   const penC=Math.min(c.pen,0.35);
   const C=clamp(0.38*(penC-0.006),0,0.22);
   if(C<=0)continue;
   // Relative pseudo velocity along normal
   const vpx=pvx+(pwy*c.rz-pwz*c.ry),vpy=pvy+(pwz*c.rx-pwx*c.rz),vpz=pvz+(pwx*c.ry-pwy*c.rx);
   const vn=vpx*c.nx+vpy*c.ny+vpz*c.nz;
   let lp=c.nMass*(C-vn);
   const old=c.pAcc;
   c.pAcc=Math.max(0,c.pAcc+lp);
   lp=c.pAcc-old;
   if(lp!==0){
    pvx+=c.nx*lp*vrUlt.invM;pvy+=c.ny*lp*vrUlt.invM;pvz+=c.nz*lp*vrUlt.invM;
    const rx=c.ry*(c.nz*lp)-c.rz*(c.ny*lp),ry=c.rz*(c.nx*lp)-c.rx*(c.nz*lp),rz=c.rx*(c.ny*lp)-c.ry*(c.nx*lp);
    vrUltInvI(rx,ry,rz,q,qInv,_uImpTmp);
    pwx+=_uImpTmp.x;pwy+=_uImpTmp.y;pwz+=_uImpTmp.z;
   }
  }
 }
 if(pvx||pvy||pvz||pwx||pwy||pwz){
  s.comPos.x+=pvx*h;s.comPos.y+=pvy*h;s.comPos.z+=pvz*h;
  const wlen=Math.hypot(pwx,pwy,pwz);
  if(wlen>1e-6){_vE.set(pwx/wlen,pwy/wlen,pwz/wlen);_qA.setFromAxisAngle(_vE,wlen*h);s.quat.premultiply(_qA).normalize();}
 }

 outStats.nc=nc;outStats.ground=ground;outStats.bestVn=bestVn;outStats.bestC=bestC;outStats.totalJn=totalJn;
}
function vnImpactAbs(x){return x<0?-x:x;}

/* Suspension + tire forces (accumulated into fAcc/tAcc in world coords) */
function vrUltSuspension(h,fAcc,tAcc,carUp,carFwd){
 const s=vrFallSim;
 vrUlt._suspTouch=false;
 const baseY=vrUlt.wheelBaseY||0.358;
 const Lfree=baseY+0.07; // free length so static ride at d=baseY compresses spring by 0.07m
 const kSpring=vrUlt.mass*9.81/(4*0.07); // ~49.7 kN/m -> 1.85 Hz natural ride frequency
 const cComp=0.28*(2*Math.sqrt(kSpring*vrUlt.mass/4));
 const cReb=0.46*(2*Math.sqrt(kSpring*vrUlt.mass/4));
 const wet=track.rain?0.68:1;
 const muTire=(trackIndex===3||trackIndex===10?0.45:trackIndex===2?0.8:1.0)*wet;
 for(let i=0;i<4;i++){
  vrUlt.wheelOnGround[i]=false;
  const w=hero&&hero.userData&&hero.userData.car&&hero.userData.car.wheels?hero.userData.car.wheels[i]:null;
  const detached=w&&w.detached;
  const wl=vrUlt.wheelsLocal[i];
  // If wheel detached, check rim/metal hub scraping via hull collision (hull point role 6 handles rim) — no tire grip/spring
  if(detached){vrUlt.wheelComp[i]=-0.06;if(vrUlt.wheelVisOff)vrUlt.wheelVisOff[i]=0;continue;}
  // Compute exact world position of local point wl = pos + q*wl:
  _vA.set(wl.x,wl.y,wl.z).applyQuaternion(s.quat).add(s.pos);
  const wx=_vA.x,wy=_vA.y,wz=_vA.z;
  // Raycast from hub + carUp*0.20 along -carUp for Lfree + 0.14 + 0.20
  const maxD=Lfree+0.16;
  _vB.copy(carUp).multiplyScalar(-1);
  const rh=vrUltRayCast(wx+carUp.x*0.05,wy+carUp.y*0.05,wz+carUp.z*0.05,_vB.x,_vB.y,_vB.z,maxD+0.05,_uRayHit,{skipWater:true,bvhOnly:false});
  if(rh<0){vrUlt.wheelComp[i]+=(-0.05-vrUlt.wheelComp[i])*0.2;if(vrUlt.wheelVisOff)vrUlt.wheelVisOff[i]=clamp(vrUlt.wheelComp[i]-0.07,-0.05,0.13);continue;}
  const d=rh+0.05; // distance from actual axle to ground along -carUp
  const alignUp=_uRayHit.nx*carUp.x+_uRayHit.ny*carUp.y+_uRayHit.nz*carUp.z;
  if(alignUp<0.30){vrUlt.wheelComp[i]*=0.8;continue;} // wheel against wall/steep slope -> no vertical spring support
  const comp=Lfree-d; // positive compression
  if(comp<-0.12){vrUlt.wheelComp[i]+=(-0.05-vrUlt.wheelComp[i])*0.15;continue;}
  // Contact point on ground
  const gnx=_uRayHit.nx,gny=_uRayHit.ny,gnz=_uRayHit.nz;
  const px=_uRayHit.x,py=_uRayHit.y,pz=_uRayHit.z;
  // Contact point velocity on chassis
  const rx=px-s.comPos.x,ry=py-s.comPos.y,rz=pz-s.comPos.z;
  const vpx=s.vel.x+(s.angVel.y*rz-s.angVel.z*ry),vpy=s.vel.y+(s.angVel.z*rx-s.angVel.x*rz),vpz=s.vel.z+(s.angVel.x*ry-s.angVel.y*rx);
  const rate=-(vpx*gnx+vpy*gny+vpz*gnz); // positive when approaching ground -> compression rate
  const cDamp=rate>0?cComp:cReb;
  let Fs=kSpring*Math.max(0,comp)+cDamp*rate;
  if(comp>0.15)Fs+=(comp-0.15)*260000; // bump stop bottoming
  Fs=Math.max(0,Math.min(Fs,260000));
  vrUlt.wheelComp[i]=clamp(comp,-0.06,0.22);
  if(vrUlt.wheelVisOff)vrUlt.wheelVisOff[i]=clamp(comp-0.07,-0.05,0.13);
  if(Fs>vrUlt.mass*9.81*0.012){vrUlt.wheelOnGround[i]=true;vrUlt._suspTouch=true;}
  // Spring force along ground normal
  const fxs=gnx*Fs,fys=gny*Fs,fzs=gnz*Fs;
  fAcc.x+=fxs;fAcc.y+=fys;fAcc.z+=fzs;
  tAcc.x+=ry*fzs-rz*fys;tAcc.y+=rz*fxs-rx*fzs;tAcc.z+=rx*fys-ry*fxs;

  // Tire friction in ground tangent plane (only meaningful if wheel touching & supporting load)
  if(Fs>50){
   // Car forward & right projected onto ground tangent plane
   let fgx=carFwd.x-gnx*(carFwd.x*gnx+carFwd.y*gny+carFwd.z*gnz),fgy=carFwd.y-gny*(carFwd.x*gnx+carFwd.y*gny+carFwd.z*gnz),fgz=carFwd.z-gnz*(carFwd.x*gnx+carFwd.y*gny+carFwd.z*gnz);
   const fl=Math.hypot(fgx,fgy,fgz)||1;fgx/=fl;fgy/=fl;fgz/=fl;
   // right = fwd x groundNormal
   const rgx=fgy*gnz-fgz*gny,rgy=fgz*gnx-fgx*gnz,rgz=fgx*gny-fgy*gnx;
   const vLong=vpx*fgx+vpy*fgy+vpz*fgz;
   const vLat=vpx*rgx+vpy*rgy+vpz*rgz;
   // Lateral cornering stiffness (linear tire model up to friction limit)
   const massCorner=vrUlt.mass*0.25;
   let jLat=-vLat*massCorner*0.55; // partial slip damping per substep
   // Longitudinal rolling resistance (wheels unlocked after crash roll, mild brake drag) + lock if very steep slide
   let jLong=-vLong*massCorner*Math.min(1,0.55*h);
   // Friction circle clamp to mu*F_normal*h
   const maxJ=muTire*Fs*h*1.35;
   const jLen=Math.hypot(jLat,jLong);
   if(jLen>maxJ&&jLen>1e-6){const sc=maxJ/jLen;jLat*=sc;jLong*=sc;}
   const jx=rgx*jLat+fgx*jLong,jy=rgy*jLat+fgy*jLong,jz=rgz*jLat+fgz*jLong;
   fAcc.x+=jx/h;fAcc.y+=jy/h;fAcc.z+=jz/h;
   tAcc.x+=(ry*jz-rz*jy)/h;tAcc.y+=(rz*jx-rx*jz)/h;tAcc.z+=(rx*jy-ry*jx)/h;
  }
 }
}

/* Strip aerodynamics: front/mid/rear strips with local cross-flow drag -> emergent pitch flutter & roll autorotation */
const _aeroLocal=new T.Vector3(),_aeroForceL=new T.Vector3();
function vrUltAero(h,fAcc,tAcc){
 const s=vrFallSim,q=s.quat;
 const rho=1.225;
 // Strip offsets in hero-local relative to COM
 const strips=[[0,0.12,-1.45],[0,0.16,0.0],[0,0.12,1.45]];
 const qInv=s._qInv;
 for(let i=0;i<3;i++){
  const st=strips[i];
  // r_world from COM
  _vA.set(st[0]-vrUlt.comLocal.x,st[1]-vrUlt.comLocal.y,st[2]-vrUlt.comLocal.z).applyQuaternion(q);
  const rx=_vA.x,ry=_vA.y,rz=_vA.z;
  // Strip air-relative velocity (wind light breeze)
  const vwx=-1.2,vwz=0.6;
  const vx=s.vel.x+(s.angVel.y*rz-s.angVel.z*ry)-vwx;
  const vy=s.vel.y+(s.angVel.z*rx-s.angVel.x*rz);
  const vz=s.vel.z+(s.angVel.x*ry-s.angVel.y*rx)-vwz;
  // Convert to car-local
  _aeroLocal.set(vx,vy,vz).applyQuaternion(qInv);
  const lx=_aeroLocal.x,ly=_aeroLocal.y,lz=_aeroLocal.z;
  // Drag force in local axes (frontal, vertical flat-plate, side)
  // Wrecked car (open windows / crumpled) has higher drag than clean aero shell
  const dmgMul=1+Math.min(0.55,vrFallSim.maxImpactKmh*0.0025);
  const fx=-0.5*rho*2.55*dmgMul*lx*Math.abs(lx); // side area
  const fy=-0.5*rho*3.95*dmgMul*ly*Math.abs(ly); // flat top/bottom (terminal ~195 km/h belly down)
  const fz=-0.5*rho*1.15*dmgMul*lz*Math.abs(lz); // longitudinal blunt wake
  _aeroForceL.set(fx,fy,fz).applyQuaternion(q);
  const fwx=_aeroForceL.x,fwy=_aeroForceL.y,fwz=_aeroForceL.z;
  fAcc.x+=fwx;fAcc.y+=fwy;fAcc.z+=fwz;
  tAcc.x+=ry*fwz-rz*fwy;tAcc.y+=rz*fwx-rx*fwz;tAcc.z+=rx*fwy-ry*fwx;
 }
 // Rotational aerodynamic damping (local frame -> angular rates damped realistically)
 const av=s.angVel;
 _vB.copy(av).applyQuaternion(qInv);
 const dampX=-0.55*_vB.x*Math.abs(_vB.x)-0.12*_vB.x;
 const dampY=-0.45*_vB.y*Math.abs(_vB.y)-0.10*_vB.y;
 const dampZ=-0.30*_vB.z*Math.abs(_vB.z)-0.08*_vB.z;
 _vB.set(dampX,dampY,dampZ).applyQuaternion(q);
 tAcc.x+=_vB.x;tAcc.y+=_vB.y;tAcc.z+=_vB.z;
}

/* Hydrostatic buoyancy + hydrodynamic drag when touching real water plane */
function vrUltWaterStep(h,fAcc,tAcc){
 const s=vrFallSim;
 const wy=vrUlt._waterNearY;
 if(wy===null||wy===undefined){vrUlt.waterSubm=0;return;}
 // Check whether car is actually near water plane vertically
 if(s.pos.y>wy+2.8||s.pos.y<wy-9){vrUlt.waterSubm=0;return;}
 const q=s.quat;
 let submergedCount=0,buoySumY=0;
 // Reference buoyant force calibration: each hull point contributes max weight share at depth ~0.45m
 const nPts=vrUlt.hullLocal.length;
 const unitWeight=(vrUlt.mass*9.81)/(nPts*0.42); // Newtons per meter of depth per point
 const floodFactor=clamp(1-Math.max(0,(vrFallSim.t-(vrUlt.waterContactT>0?vrUlt.waterContactT:vrFallSim.t)))*0.035,0.62,1.0);
 for(let i=0;i<nPts;i++){
  const lp=vrUlt.hullLocal[i];
  _vA.copy(lp).applyQuaternion(q).add(s.pos);
  const depth=wy-_vA.y;
  if(depth>0){
   submergedCount++;
   const effD=Math.min(depth,1.25);
   // Buoyant pressure force decreases slightly with depth for displaced air-pocket physics
   let Fb=unitWeight*effD*floodFactor*1.95;
   // Hydrodynamic drag on point velocity (linear + quadratic water resistance)
   const rx=_vA.x-s.comPos.x,ry=_vA.y-s.comPos.y,rz=_vA.z-s.comPos.z;
   const vpx=s.vel.x+(s.angVel.y*rz-s.angVel.z*ry),vpy=s.vel.y+(s.angVel.z*rx-s.angVel.x*rz),vpz=s.vel.z+(s.angVel.x*ry-s.angVel.y*rx);
   const sp=Math.hypot(vpx,vpy,vpz);
   const dragK=(420+260*sp)*(depth>0.25?1:0.35); // per hull point linear damping coeff
   const fdx=-vpx*dragK*0.45,fdy=-vpy*dragK*0.95,fdz=-vpz*dragK*0.45;
   fAcc.x+=fdx;fAcc.y+=fdy+Fb;fAcc.z+=fdz;
   tAcc.x+=ry*fdz-rz*fdy;tAcc.y+=rz*fdx-rx*fdz;tAcc.z+=rx*fdy-ry*fdx;
  }
 }
 // Strong body-level water resistance (vertical plunge arrest — prevents deep sink oscillation runaway)
 fAcc.y+=-s.vel.y*(Math.abs(s.vel.y)*3200+9500)*Math.min(1,submergedCount/12);
 fAcc.x+=-s.vel.x*(1400+Math.abs(s.vel.x)*420);
 fAcc.z+=-s.vel.z*(1400+Math.abs(s.vel.z)*420);
 tAcc.x*=(submergedCount>4?0.55:1); // hydrodynamic rotational resistance
 if(submergedCount>0){
  vrUlt.waterSubm=clamp(submergedCount/nPts*1.6,0,1);
  if(vrFallSim.waterY===null)vrFallSim.waterY=wy;
  // Trigger splashdown event on first meaningful contact!
  if(!vrFallSim.waterLanding){
   const entryV=Math.abs(s.vel.y);
   if(vrFallSim.waterContactT<0){
    vrFallSim.waterContactT=vrFallSim.t;
    vrFallSim.hitWater=true;
    if(entryV>5.5){
     vrFallSim.waterLanding=true;vrFallSim.landedKind='water';
     if(vrFallSim.firstGroundT<0){vrFallSim.firstGroundT=vrFallSim.t;vrFallSim.dropHeight=Math.max(0,vrFallSim.startY-s.pos.y);}
     vrFallSim.groundHitDone=true;
     if(entryV*3.6>vrFallSim.maxImpactKmh)vrFallSim.maxImpactKmh=Math.round(entryV*3.6);
     vrFallSim.maxG=Math.max(vrFallSim.maxG,Math.round(entryV*2.2));
     const px=s.pos.x,pz=s.pos.z;
     vrUltWaterEntry(px,wy,pz,entryV);
    }
   }
  }
 }else vrUlt.waterSubm=0;
}

/* Secondary rigid bodies (detached panels, wheels, chunks) collide with real world via BVH/planes/OBB */
function vrUltStepBody(b,h){
 // Skip sleeping bodies unless nudged
 if(b.sleep){
  // Check support still below? Once sleeping keep sleeping (static world).
  return;
 }
 const q=b.quat||null;
 b.vy-=9.81*h; // using velocity components b.vx,b.vy,b.vz
 // Air drag (panels have higher CdA/m -> flutter down!)
 const drag=b.dragK||0.004;
 const sp=Math.hypot(b.vx,b.vy,b.vz);
 const df=Math.exp(-(drag*sp+0.08)*h);
 b.vx*=df;b.vz*=df;b.vy*=df;
 b.x+=b.vx*h;b.y+=b.vy*h;b.z+=b.vz*h;
 if(q){
  // Quaternion integration from angular velocity (b.wx,b.wy,b.wz)
  const wx=b.wx,wy=b.wy,wz=b.wz;
  const qx=q.x,qy=q.y,qz=q.z,qw=q.w,hh=0.5*h;
  q.set(qx+(wx*qw+wy*qz-wz*qy)*hh, qy+(wy*qw+wz*qx-wx*qz)*hh, qz+(wz*qw+wx*qy-wy*qx)*hh, qw-(wx*qx+wy*qy+wz*qz)*hh).normalize();
 }else{
  b.rx+=(b.wx||0)*h;b.ry+=(b.wy||0)*h;b.rz+=(b.wz||0)*h;
 }
 // Collision check via contact points with energy-conserving impulse + averaged position correction
 const pts=b.colPts||null;
 let touched=false,maxVn=0,cntPen=0,sumPushX=0,sumPushY=0,sumPushZ=0;
 const nP=pts?pts.length:1;
 const mB=b.mass||2,invMB=1/mB,iScale=(b.invI||0.6);
 const bvh=vrUlt.bvh||vrUltBuildBVH();
 const idx=world.userData.vrFallOBB;
 for(let pi=0;pi<nP;pi++){
  const ox=pts?pts[pi][0]:0,oy=pts?pts[pi][1]:0,oz=pts?pts[pi][2]:0;
  let wx=b.x,wy=b.y,wz=b.z;
  if(q&&pts){_vA.set(ox,oy,oz).applyQuaternion(q);wx+=_vA.x;wy+=_vA.y;wz+=_vA.z;}
  else if(pts){wx+=ox;wy+=oy;wz+=oz;}
  const r=pts?(pts[pi][3]||b.r):b.r;
  let penBest=0,nx=0,ny=0,nz=0,px=wx,py=wy,pz=wz;
  const sub=_uTriSubPool;
  const got=vrUltBVHSphere(bvh,wx,wy,wz,r,sub,6);
  for(let k=0;k<got;k++){
   if(sub[k]&&sub[k].pen>penBest){penBest=sub[k].pen;nx=sub[k].nx;ny=sub[k].ny;nz=sub[k].nz;px=sub[k].px;py=sub[k].py;pz=sub[k].pz;}
  }
  if(idx){
   for(let i=0;i<idx.planes.length;i++){
    const pl=idx.planes[i];
    if(pl.isCloud||pl.isWater)continue;
    if(wx>=pl.x0&&wx<=pl.x1&&wz>=pl.z0&&wz<=pl.z1){
     const penP=pl.y-(wy-r);
     if(penP>penBest&&penP<1.2){penBest=penP;nx=0;ny=1;nz=0;px=wx;py=pl.y;pz=wz;}
    }
   }
   for(let i=0;i<idx.planes.length;i++){
    const pl=idx.planes[i];
    if(!pl.isWater||pl.isCloud)continue;
    if(wx>=pl.x0&&wx<=pl.x1&&wz>=pl.z0&&wz<=pl.z1&&wy-r<pl.y&&wy>pl.y-3){
     const subW=pl.y-(wy-r);
     b.vy+=subW*28*h;
     b.vx*=Math.exp(-3*h);b.vz*=Math.exp(-3*h);b.vy*=Math.exp(-2.4*h);
     b.wx*=Math.exp(-2*h);b.wy*=Math.exp(-2*h);b.wz*=Math.exp(-2*h);
     if(b.vy<-4&&b.bouncedWater!==true){b.bouncedWater=true;vrUltSpawnFoamRingAt(wx,pl.y,wz,2.2,2.2);vrUltEmitMistBurst(wx,pl.y+0.2,wz,3,1.4);}
    }
   }
  }
  // Emergency terrain basin heightfield support for parts
  if(vrUlt.terrainMesh&&vrUlt.terrainMesh.visible){
   const th=vrUltTerrainHeight(wx,wz);
   const penT=th-(wy-r);
   if(penT>penBest){penBest=penT;const eps=0.8,dhx=(vrUltTerrainHeight(wx+eps,wz)-vrUltTerrainHeight(wx-eps,wz))/(2*eps),dhz=(vrUltTerrainHeight(wx,wz+eps)-vrUltTerrainHeight(wx,wz-eps))/(2*eps);const nl=Math.hypot(dhx,1,dhz)||1;nx=-dhx/nl;ny=1/nl;nz=-dhz/nl;px=wx;py=th;pz=wz;}
  }
  if(penBest>0){
   touched=true;cntPen++;
   sumPushX+=nx*penBest;sumPushY+=ny*penBest;sumPushZ+=nz*penBest;
   const rx=wx-b.x,ry=wy-b.y,rz=wz-b.z;
   const vpx=b.vx+(b.wy*rz-b.wz*ry),vpy=b.vy+(b.wz*rx-b.wx*rz),vpz=b.vz+(b.wx*ry-b.wy*rx);
   const vn=vpx*nx+vpy*ny+vpz*nz;
   if(vn<0){
    const e=clamp((b.e0||0.22)*(1-(-vn)/38),0.04,b.e0||0.22);
    const cxn=ry*nz-rz*ny,cyn=rz*nx-rx*nz,czn=rx*ny-ry*nx;
    const kN=invMB+iScale*(cxn*cxn+cyn*cyn+czn*czn);
    const jn=-(1+e)*vn/Math.max(kN,1e-4);
    b.vx+=nx*jn*invMB;b.vy+=ny*jn*invMB;b.vz+=nz*jn*invMB;
    b.wx+=cxn*jn*iScale;b.wy+=cyn*jn*iScale;b.wz+=czn*jn*iScale;
    const tvx=vpx-vn*nx,tvy=vpy-vn*ny,tvz=vpz-vn*nz;
    const vt=Math.hypot(tvx,tvy,tvz);
    if(vt>0.05){
     const jt=Math.min(vt/(invMB*1.6),0.55*jn);
     b.vx-=tvx/vt*jt*invMB;b.vy-=tvy/vt*jt*invMB;b.vz-=tvz/vt*jt*invMB;
    }
    b.wx*=0.86;b.wy*=0.86;b.wz*=0.86;
    if(-vn>maxVn)maxVn=-vn;
   }
  }
 }
 if(cntPen>0){
  const pk=0.55/cntPen;
  b.x+=sumPushX*pk;b.y+=sumPushY*pk;b.z+=sumPushZ*pk;
 }
 if(b.onBounce&&maxVn>2.5)b.onBounce(b,maxVn);
 if(touched){
  const v=Math.hypot(b.vx,b.vy,b.vz),w=Math.hypot(b.wx||0,b.wy||0,b.wz||0);
  b.restT=(b.restT||0)+(v<0.9&&w<1.2?h:0);
  if(b.restT>0.9&&b.canSleep!==false){b.sleep=true;b.vx=b.vy=b.vz=0;b.wx=b.wy=b.wz=0;}
 }else b.restT=0;
}
