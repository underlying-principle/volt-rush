/* ======================= VOLT RUSH ULTIMATE FALL & CRASH ENGINE (v7) =======================
   Physics & VFX architecture:
   - Sequential-impulse rigid body solver (Box2D/Catto style): exact local inertia tensor
     (I_roll << I_pitch < I_yaw), accumulated normal impulse clamping, isotropic Coulomb friction cone,
     velocity-threshold restitution + crumple energy absorption, split-impulse position projection
     (zero penetration bounce), and swept-ray CCD so 300 km/h impacts never tunnel.
   - Collision against a world-space Triangle BVH (exact visible buildings, bridges, roads, rocks,
     terrain, ramps) + static OBB spatial hash for instanced box/cylinder structures.
   - 4-wheel spring-damper suspension with asymmetric rebound damping, bump stops, tire friction circle
     (lateral/longitudinal grip), visible suspension travel, wheel detachment -> metal hub grinding.
   - Strip aerodynamics in freefall (front/mid/rear cross-flow drag + center-of-pressure torque ->
     emergent falling-plate flutter & tumble, orientation-dependent terminal velocity, real 9.81 m/s² gravity).
   - Hydrostatic buoyancy at hull points + hydrodynamic drag in water: plunge, sink toward window sills,
     right & bob with damped metacentric oscillation; steam on hot engine hitting water.
   - Blender 5.3 baked Bullet crush-tube fields mapped via smooth C1 trilinear lattice deformation
     (localized shifting, survival-cell protection, collision hull tracks crumpled body) + exact curved
     GT body panel triangle detachment with trim/headlights, brittle glass window shattering into windows
     openings (interior visible), Blender twisted-metal shard instancing, and volumetric Cycles-rendered
     premultiplied smoke/mist & blackbody additive fire flipbooks lit by sun & dynamic fire point lights.
*/

const vrUlt={
 inited:false, assetsReady:false, fieldsLoaded:false, geoLoaded:false,
 fields:null, fieldsMeta:null, panelDefs:[], panelGeos:[], shardGeos:[], crownGeos:[], tubGeo:null,
 smokeTex:null, mistTex:null, fireTex:null, decalTex:null, panelMat:null, shardMats:null, concreteMat:null,
 glassMat:null, tubMat:null, engineMat:null, crownMat:null, dropMat:null,
 mass:1420, invM:1/1420, invILocal:new T.Vector3(1/2580,1/2850,1/585),
 comLocal:new T.Vector3(0,0.47,0.06),
 bvh:null, bvhVer:-1, worldVer:-1, planesVer:-1,
 hullLocal:[], hullRad:[], hullRole:[], // role: 0 body, 1 nose, 2 roof, 3 side, 4 rear, 5 sill
 wheelsLocal:[], wheelsBasePivot:[], wheelR:0.355, wheelComp:[0,0,0,0], wheelVisOff:[0,0,0,0], wheelOnGround:[false,false,false,false],
 lastContactN:new T.Vector3(0,1,0), lastContactP:new T.Vector3(),
 groundContactNow:false, surfaceT:0, restT:0, groundElapsed:0, waterContactT:-1, waterSubm:0,
 timeScale:1, slowHold:0, slowEase:0, slowCount:0,
 trauma:0, camKick:null, camKickVel:null, camRollTrauma:0, lensChroma:0, lensShockR:0, lensShockStr:0, lensFlash:0,
 panelBodies:[], wheelBodies:[], shardSim:[], concreteSim:[], crowns:[], drops:[], decals:[],
 skidMax:560, skidQ:0, skidLast:new Map(),
 terrainMesh:null, terrainH:null, terrainN:0, terrainSize:1800, terrainOrigin:new T.Vector2(), terrainBaseY:0,
 innerTub:null, engineBlock:null,
 def:null, // mesh deformation state
 scratches:new Map(),
 frameId:0, lastVnFrame:0, contactImpulseFrame:0, contactPointsFrame:[],
 heatSteamT:0, smokeEmitT:0, fireLevel:0, fireEmitT:0, skidEmitAcc:0,
 scrapeLevel:0, scrapeSlip:0, lastWallNormal:new T.Vector3(), lastWallHitT:-99, wallScuffAcc:0,
 waterFoamT:0, bubbleT:0, rngState:123456789,
};

function vrUltRand(){
 // Deterministic fast xorshift PRNG for VFX jitter (reproducible, never 0)
 let x=vrUlt.rngState|0;x^=x<<13;x^=x>>>17;x^=x<<5;vrUlt.rngState=x;return ((x>>>0)/4294967296);
}
function vrUltR(a,b){return a+(b-a)*vrUltRand();}

/* ---------------- BVH over exact visible static world triangles ----------------
   Built once per track (cached on world.userData). Uses typed arrays & preallocated traversal stacks. */
const VR_BVH_LEAF=8;
function vrUltBuildBVH(){
 const index=vrBuildFallIndex(); // ensures world matrices updated & index exists
 const curVer=(world.userData.vrFallOBB&&world.userData.vrFallOBB.ver)||vrFallIndexVer;
 if(world.userData.vrUltBVH&&world.userData.vrUltBVH.ver===curVer)return world.userData.vrUltBVH;
 const tStart=performance.now();
 world.updateMatrixWorld(true);
 // Collect candidate static meshes: world group meshes (buildings/roads/bridges/terrain/rocks/structures)
 const triPos=[], triN=[]; // push flat numbers then convert to Float32Array (one-time build)
 const m4=new T.Matrix4(), vA=new T.Vector3(), vB=new T.Vector3(), vC=new T.Vector3();
 const e1=new T.Vector3(), e2=new T.Vector3(), nrm=new T.Vector3();
 let budget=230000;
 const candidates=[];
 world.traverse(o=>{
  if(!o.isMesh&&!o.isInstancedMesh)return;
  let vis=true,p=o;while(p){if(!p.visible){vis=false;break;}if(p.userData&&p.userData.car){vis=false;break;}p=p.parent;}
  if(!vis||o.userData&&o.userData.crashShared)return;
  if(o===vrUlt.terrainMesh||o.userData&&o.userData.vrUltNoCol)return;
  const mat=o.material;
  if(!mat)return;
  if(Array.isArray(mat)){if(mat.some(m=>m&&(m.blending===T.AdditiveBlending||(m.transparent&&m.opacity<0.6))))return;}
  else if(mat.blending===T.AdditiveBlending||(mat.transparent&&mat.opacity<0.6))return;
  // Skip giant sky/cloud/horizon sheets and large water/ocean shader planes (water handled by planes)
  const g=o.geometry;if(!g||!g.attributes.position)return;
  if(!g.boundingBox)g.computeBoundingBox();
  const bb=g.boundingBox;
  const sx=(bb.max.x-bb.min.x)*Math.abs(o.matrixWorld.elements[0]||1);
  const sz=(bb.max.z-bb.min.z)*Math.abs(o.matrixWorld.elements[10]||1);
  // Giant flat water planes skipped (handled by index.planes); huge merged ribbon strips are fine (triangles small!)
  const nTris=g.index?Math.floor(g.index.count/3):Math.floor(g.attributes.position.count/3);
  if(nTris<=0)return;
  candidates.push({o,g,nTris,isInst:!!o.isInstancedMesh,count:o.isInstancedMesh?o.count:1,mat,sx,sz,verts:g.attributes.position.count});
 });
 // Prioritize smaller/prop meshes & building blocks first; cap big merged sheets to triangles with max edge < 55m
 candidates.sort((a,b)=>a.verts-b.verts);
 const maxEdge2=60*60;
 const pushTri=(ax,ay,az,bx,by,bz,cx,cy,cz)=>{
  const e1x=bx-ax,e1y=by-ay,e1z=bz-az,e2x=cx-ax,e2y=cy-ay,e2z=cz-az,e3x=cx-bx,e3y=cy-by,e3z=cz-bz;
  if(e1x*e1x+e1y*e1y+e1z*e1z>maxEdge2||e2x*e2x+e2y*e2y+e2z*e2z>maxEdge2||e3x*e3x+e3y*e3y+e3z*e3z>maxEdge2)return;
  let nx=e1y*e2z-e1z*e2y,ny=e1z*e2x-e1x*e2z,nz=e1x*e2y-e1y*e2x;
  const nl=Math.hypot(nx,ny,nz);if(nl<1e-7)return;
  nx/=nl;ny/=nl;nz/=nl;
  triPos.push(ax,ay,az,bx,by,bz,cx,cy,cz);triN.push(nx,ny,nz);budget--;
 };

 for(const c of candidates){
  if(budget<=0)break;
  // Skip big flat non-water ground sheets >1400m (handled by plane colliders for clean flatness) ONLY if huge edge
  const pos=c.g.attributes.position,idx=c.g.index?c.g.index.array:null;
  if(!c.isInst){
   const el=c.o.matrixWorld.elements;
   for(let t=0;t<c.nTris&&budget>0;t++){
    const i0=idx?idx[t*3]:t*3,i1=idx?idx[t*3+1]:t*3+1,i2=idx?idx[t*3+2]:t*3+2;
    const a0=i0*3,a1=i1*3,a2=i2*3,pa=pos.array;
    const ax=pa[a0]*el[0]+pa[a0+1]*el[4]+pa[a0+2]*el[8]+el[12],ay=pa[a0]*el[1]+pa[a0+1]*el[5]+pa[a0+2]*el[9]+el[13],az=pa[a0]*el[2]+pa[a0+1]*el[6]+pa[a0+2]*el[10]+el[14];
    const bx=pa[a1]*el[0]+pa[a1+1]*el[4]+pa[a1+2]*el[8]+el[12],by=pa[a1]*el[1]+pa[a1+1]*el[5]+pa[a1+2]*el[9]+el[13],bz=pa[a1]*el[2]+pa[a1+1]*el[6]+pa[a1+2]*el[10]+el[14];
    const cx=pa[a2]*el[0]+pa[a2+1]*el[4]+pa[a2+2]*el[8]+el[12],cy=pa[a2]*el[1]+pa[a2+1]*el[5]+pa[a2+2]*el[9]+el[13],cz=pa[a2]*el[2]+pa[a2+1]*el[6]+pa[a2+2]*el[10]+el[14];
    pushTri(ax,ay,az,bx,by,bz,cx,cy,cz);
   }
  }else{
   // Non-box / non-cylinder instances: rocks, sculpted barriers, arches, bridges
   const gt=c.g.type||'';
   if(gt==='BoxGeometry'||gt==='CylinderGeometry')continue; // OBB index handles these faster & exact
   const nInst=Math.min(c.count,350);
   const step=Math.max(1,Math.floor(c.count/nInst));
   const tStep=c.nTris>450?2:1; // decimate tri list stride for very dense instanced meshes (rocks etc.)
   for(let inst=0;inst<c.count&&budget>0;inst+=step){
    c.o.getMatrixAt(inst,m4);m4.premultiply(c.o.matrixWorld);
    const el=m4.elements;
    for(let t=0;t<c.nTris&&budget>0;t+=tStep){
     const i0=idx?idx[t*3]:t*3,i1=idx?idx[t*3+1]:t*3+1,i2=idx?idx[t*3+2]:t*3+2,pa=pos.array;
     const a0=i0*3,a1=i1*3,a2=i2*3;
     const ax=pa[a0]*el[0]+pa[a0+1]*el[4]+pa[a0+2]*el[8]+el[12],ay=pa[a0]*el[1]+pa[a0+1]*el[5]+pa[a0+2]*el[9]+el[13],az=pa[a0]*el[2]+pa[a0+1]*el[6]+pa[a0+2]*el[10]+el[14];
     const bx=pa[a1]*el[0]+pa[a1+1]*el[4]+pa[a1+2]*el[8]+el[12],by=pa[a1]*el[1]+pa[a1+1]*el[5]+pa[a1+2]*el[9]+el[13],bz=pa[a1]*el[2]+pa[a1+1]*el[6]+pa[a1+2]*el[10]+el[14];
     const cx=pa[a2]*el[0]+pa[a2+1]*el[4]+pa[a2+2]*el[8]+el[12],cy=pa[a2]*el[1]+pa[a2+1]*el[5]+pa[a2+2]*el[9]+el[13],cz=pa[a2]*el[2]+pa[a2+1]*el[6]+pa[a2+2]*el[10]+el[14];
     pushTri(ax,ay,az,bx,by,bz,cx,cy,cz);
    }
   }
  }
 }

 const nT=Math.floor(triPos.length/9);
 const tris=new Float32Array(triPos);
 const norms=new Float32Array(triN);
 const cent=new Float32Array(nT*3),tmin=new Float32Array(nT*3),tmax=new Float32Array(nT*3);
 for(let i=0;i<nT;i++){
  const b=i*9;
  const ax=tris[b],ay=tris[b+1],az=tris[b+2],bx=tris[b+3],by=tris[b+4],bz=tris[b+5],cx=tris[b+6],cy=tris[b+7],cz=tris[b+8];
  cent[i*3]=(ax+bx+cx)/3;cent[i*3+1]=(ay+by+cy)/3;cent[i*3+2]=(az+bz+cz)/3;
  tmin[i*3]=Math.min(ax,bx,cx);tmin[i*3+1]=Math.min(ay,by,cy);tmin[i*3+2]=Math.min(az,bz,cz);
  tmax[i*3]=Math.max(ax,bx,cx);tmax[i*3+1]=Math.max(ay,by,cy);tmax[i*3+2]=Math.max(az,bz,cz);
 }
 // Build binary BVH with binned median split on permutation array
 const perm=new Int32Array(nT);for(let i=0;i<nT;i++)perm[i]=i;
 const maxNodes=Math.max(16,nT*2+16);
 const bMin=new Float32Array(maxNodes*3),bMax=new Float32Array(maxNodes*3);
 const bLeft=new Int32Array(maxNodes),bRight=new Int32Array(maxNodes),bStart=new Int32Array(maxNodes),bCount=new Int32Array(maxNodes);
 let nodeCount=0;
 function buildNode(start,count){
  const id=nodeCount++;
  bLeft[id]=-1;bRight[id]=-1;bStart[id]=start;bCount[id]=count;
  let x0=1e30,y0=1e30,z0=1e30,x1=-1e30,y1=-1e30,z1=-1e30;
  let cx0=1e30,cy0=1e30,cz0=1e30,cx1=-1e30,cy1=-1e30,cz1=-1e30;
  for(let k=start;k<start+count;k++){
   const i=perm[k];
   if(tmin[i*3]<x0)x0=tmin[i*3];if(tmin[i*3+1]<y0)y0=tmin[i*3+1];if(tmin[i*3+2]<z0)z0=tmin[i*3+2];
   if(tmax[i*3]>x1)x1=tmax[i*3];if(tmax[i*3+1]>y1)y1=tmax[i*3+1];if(tmax[i*3+2]>z1)z1=tmax[i*3+2];
   const cx=cent[i*3],cy=cent[i*3+1],cz=cent[i*3+2];
   if(cx<cx0)cx0=cx;if(cy<cy0)cy0=cy;if(cz<cz0)cz0=cz;if(cx>cx1)cx1=cx;if(cy>cy1)cy1=cy;if(cz>cz1)cz1=cz;
  }
  bMin[id*3]=x0;bMin[id*3+1]=y0;bMin[id*3+2]=z0;bMax[id*3]=x1;bMax[id*3+1]=y1;bMax[id*3+2]=z1;
  if(count<=VR_BVH_LEAF)return id;
  const ex=cx1-cx0,ey=cy1-cy0,ez=cz1-cz0;
  const axis=ex>ey?(ex>ez?0:2):(ey>ez?1:2);
  const lo=axis===0?cx0:axis===1?cy0:cz0,hi=axis===0?cx1:axis===1?cy1:cz1;
  let mid=(start+Math.floor(count/2));
  if(hi-lo<1e-4){
   // Equal centroids: split by index
  }else{
   // Quickselect partition around median via in-place partition
   const sub=Array.prototype.slice.call(perm.subarray(start,start+count));
   sub.sort((a,b)=>cent[a*3+axis]-cent[b*3+axis]);
   perm.set(sub,start);
  }
  bCount[id]=0;
  bLeft[id]=buildNode(start,mid-start);
  bRight[id]=buildNode(mid,start+count-mid);
  return id;
 }
 if(nT>0)buildNode(0,nT);
 const bvh={ver:curVer,tris,norms,nT,perm,bMin,bMax,bLeft,bRight,bStart,bCount,root:nT>0?0:-1,buildMs:performance.now()-tStart,
  stack:new Int32Array(128)};
 world.userData.vrUltBVH=bvh;
 return bvh;
}

/* Closest point on triangle (Ericson Real-Time Collision Detection) to point p; writes out {x,y,z}. */
function vrClosestTri(ax,ay,az,bx,by,bz,cx,cy,cz,px,py,pz,out){
 const abx=bx-ax,aby=by-ay,abz=bz-az,acx=cx-ax,acy=cy-ay,acz=cz-az;
 const apx=px-ax,apy=py-ay,apz=pz-az;
 const d1=abx*apx+aby*apy+abz*apz,d2=acx*apx+acy*apy+acz*apz;
 if(d1<=0&&d2<=0){out.x=ax;out.y=ay;out.z=az;return out;}
 const bpx=px-bx,bpy=py-by,bpz=pz-bz;
 const d3=abx*bpx+aby*bpy+abz*bpz,d4=acx*bpx+acy*bpy+acz*bpx*0+acz*bpx*0; // compute properly below
 const d4v=acx*bpx+acy*bpy+acz*bpz;
 if(d3>=0&&d4v<=d3){out.x=bx;out.y=by;out.z=bz;return out;}
 const vc=d1*d4v-d3*d2;
 if(vc<=0&&d1>=0&&d3<=0){const v=d1/(d1-d3);out.x=ax+abx*v;out.y=ay+aby*v;out.z=az+abz*v;return out;}
 const cpx=px-cx,cpy=py-cy,cpz=pz-cz;
 const d5=abx*cpx+aby*cpy+abz*cpz,d6=acx*cpx+acy*cpy+acz*cpz;
 if(d6>=0&&d5<=d6){out.x=cx;out.y=cy;out.z=cz;return out;}
 const vb=d5*d2-d1*d6;
 if(vb<=0&&d2>=0&&d6<=0){const w=d2/(d2-d6);out.x=ax+acx*w;out.y=ay+acy*w;out.z=az+acz*w;return out;}
 const va=d3*d6-d5*d4v;
 if(va<=0&&(d4v-d3)>=0&&(d5-d6)>=0){const w=(d4v-d3)/((d4v-d3)+(d5-d6));out.x=bx+(cx-bx)*w;out.y=by+(cy-by)*w;out.z=bz+(cz-bz)*w;return out;}
 const den=1/(va+vb+vc),v=vb*den,w=vc*den;
 out.x=ax+abx*v+acx*w;out.y=ay+aby*v+acy*w;out.z=az+abz*v+acz*w;return out;
}
const _cpOut={x:0,y:0,z:0};

/* Sphere vs BVH contacts: appends contacts {px,py,pz,nx,ny,nz,pen,src} to outArr (max maxOut). */
function vrUltBVHSphere(bvh,x,y,z,r,outArr,maxOut,filterMat){
 if(!bvh||bvh.root<0)return 0;
 const stack=bvh.stack;let sp=0;stack[sp++]=bvh.root;
 const tris=bvh.tris,norms=bvh.norms,perm=bvh.perm;
 let added=0;
 while(sp>0){
  const id=stack[--sp],i3=id*3;
  const cx=Math.max(bvh.bMin[i3],Math.min(x,bvh.bMax[i3])),cy=Math.max(bvh.bMin[i3+1],Math.min(y,bvh.bMax[i3+1])),cz=Math.max(bvh.bMin[i3+2],Math.min(z,bvh.bMax[i3+2]));
  const dx=cx-x,dy=cy-y,dz=cz-z;
  if(dx*dx+dy*dy+dz*dz>r*r)continue;
  const cnt=bvh.bCount[id];
  if(cnt>0){
   const st=bvh.bStart[id];
   for(let k=0;k<cnt&&added<maxOut;k++){
    const ti=perm[st+k],b=ti*9;
    vrClosestTri(tris[b],tris[b+1],tris[b+2],tris[b+3],tris[b+4],tris[b+5],tris[b+6],tris[b+7],tris[b+8],x,y,z,_cpOut);
    const vx=x-_cpOut.x,vy=y-_cpOut.y,vz=z-_cpOut.z;
    const d2=vx*vx+vy*vy+vz*vz;
    if(d2<r*r){
     const d=Math.sqrt(d2),nx0=norms[ti*3],ny0=norms[ti*3+1],nz0=norms[ti*3+2];
     let nx,ny,nz;
     if(d>1e-5){nx=vx/d;ny=vy/d;nz=vz/d;}else{nx=nx0;ny=ny0;nz=nz0;}
     // If point is on back side of face (deeper than r inside a thick wall), ensure normal agrees with face normal when nearly parallel
     const align=nx*nx0+ny*ny0+nz*nz0;
     if(align< -0.2 && d<r*0.55){ /* sphere center just behind face surface — keep outward side normal (nx toward sphere) */ }
     const pen=r-d;
     if(pen>0.0005){
      // Deduplicate near-coincident contacts from adjacent triangles of same face
      let dup=false;
      for(let q=0;q<added;q++){
       const o=outArr[q];
       if(Math.abs(o.px-_cpOut.x)<0.04&&Math.abs(o.py-_cpOut.y)<0.04&&Math.abs(o.pz-_cpOut.z)<0.04){
        if(pen>o.pen){o.pen=pen;o.nx=nx;o.ny=ny;o.nz=nz;}
        dup=true;break;
       }
      }
      if(!dup){const o=outArr[added];o.px=_cpOut.x;o.py=_cpOut.y;o.pz=_cpOut.z;o.nx=nx;o.ny=ny;o.nz=nz;o.pen=pen;o.src='tri';added++;}
     }
    }
   }
  }else{
   const l=bvh.bLeft[id],rI=bvh.bRight[id];
   if(l>=0&&sp<126)stack[sp++]=l;
   if(rI>=0&&sp<126)stack[sp++]=rI;
  }
 }
 return added;
}

/* Möller–Trumbore ray vs BVH: returns hit distance t (<=maxT) or -1; fills hitInfo {nx,ny,nz,x,y,z} oriented against ray dir. */
function vrUltBVHRay(bvh,ox,oy,oz,dx,dy,dz,maxT,hitInfo){
 if(!bvh||bvh.root<0)return -1;
 const stack=bvh.stack;let sp=0;stack[sp++]=bvh.root;
 const tris=bvh.tris,perm=bvh.perm;let best=maxT;let found=false;
 const invDx=Math.abs(dx)>1e-9?1/dx:1e12,invDy=Math.abs(dy)>1e-9?1/dy:1e12,invDz=Math.abs(dz)>1e-9?1/dz:1e12;
 while(sp>0){
  const id=stack[--sp],i3=id*3;
  let t0=(bvh.bMin[i3]-ox)*invDx,t1=(bvh.bMax[i3]-ox)*invDx;
  let tmin=Math.min(t0,t1),tmax=Math.max(t0,t1);
  t0=(bvh.bMin[i3+1]-oy)*invDy;t1=(bvh.bMax[i3+1]-oy)*invDy;
  tmin=Math.max(tmin,Math.min(t0,t1));tmax=Math.min(tmax,Math.max(t0,t1));
  t0=(bvh.bMin[i3+2]-oz)*invDz;t1=(bvh.bMax[i3+2]-oz)*invDz;
  tmin=Math.max(tmin,Math.min(t0,t1));tmax=Math.min(tmax,Math.max(t0,t1));
  if(tmax<Math.max(0,tmin)||tmin>best)continue;
  const cnt=bvh.bCount[id];
  if(cnt>0){
   const st=bvh.bStart[id];
   for(let k=0;k<cnt;k++){
    const ti=perm[st+k],b=ti*9;
    const ax=tris[b],ay=tris[b+1],az=tris[b+2];
    const e1x=tris[b+3]-ax,e1y=tris[b+4]-ay,e1z=tris[b+5]-az;
    const e2x=tris[b+6]-ax,e2y=tris[b+7]-ay,e2z=tris[b+8]-az;
    const px=dy*e2z-dz*e2y,py=dz*e2x-dx*e2z,pz=dx*e2y-dy*e2x;
    const det=e1x*px+e1y*py+e1z*pz;
    if(Math.abs(det)<1e-9)continue;
    const invDet=1/det,tx=ox-ax,ty=oy-ay,tz=oz-az;
    const u=(tx*px+ty*py+tz*pz)*invDet;
    if(u<0||u>1)continue;
    const qx=ty*e1z-tz*e1y,qy=tz*e1x-tx*e1z,qz=tx*e1y-ty*e1x;
    const v=(dx*qx+dy*qy+dz*qz)*invDet;
    if(v<0||u+v>1)continue;
    const t=(e2x*qx+e2y*qy+e2z*qz)*invDet;
    if(t>=0.0001&&t<best){best=t;found=true;if(hitInfo){let nx=bvh.norms[ti*3],ny=bvh.norms[ti*3+1],nz=bvh.norms[ti*3+2];if(nx*dx+ny*dy+nz*dz>0){nx=-nx;ny=-ny;nz=-nz;}hitInfo.nx=nx;hitInfo.ny=ny;hitInfo.nz=nz;hitInfo.x=ox+dx*t;hitInfo.y=oy+dy*t;hitInfo.z=oz+dz*t;}}
   }
  }else{
   const l=bvh.bLeft[id],rI=bvh.bRight[id];
   if(l>=0&&sp<126)stack[sp++]=l;
   if(rI>=0&&sp<126)stack[sp++]=rI;
  }
 }
 return found?best:-1;
}

/* Unified downward ground height query for camera/debris/dust (BVH ray + OBB tops + planes, excluding clouds/water-flag). */
function vrUltGroundBelow(x,z,fromY,maxDist=1500,includeWater=true){
 let bestY=-1e9,kind='ground',nx=0,ny=1,nz=0;
 const bvh=vrUltBuildBVH();
 const hit={nx:0,ny:1,nz:0,x:0,y:0,z:0};
 const t=vrUltBVHRay(bvh,x,fromY,z,0,-1,0,maxDist,hit);
 if(t>=0&&hit.y>bestY){bestY=hit.y;nx=hit.nx;ny=Math.abs(hit.ny);nz=hit.nz;kind='tri';}
 // OBB tops
 const idx=world.userData.vrFallOBB||vrBuildFallIndex();
 const near=vrNearObbs(idx,x,z);
 for(let i=0;i<near.length;i++){
  const o=near[i];
  if(x>=o.minX-0.2&&x<=o.maxX+0.2&&z>=o.minZ-0.2&&z<=o.maxZ+0.2&&o.maxY<=fromY+0.2&&o.maxY>bestY){bestY=o.maxY;nx=0;ny=1;nz=0;kind='obb';}
 }
  for(const pl of idx.planes){
  if(pl.isCloud)continue;
  if(x>=pl.x0&&x<=pl.x1&&z>=pl.z0&&z<=pl.z1&&pl.y<=fromY+0.3&&pl.y>bestY){
   if(pl.isWater&&!includeWater)continue;
   bestY=pl.y;nx=0;ny=1;nz=0;kind=pl.isWater?'water':'plane';
  }
 }
 if(vrUlt.terrainMesh&&vrUlt.terrainMesh.visible){
  const th=vrUltTerrainHeight(x,z);
  if(th<=fromY+0.3&&th>bestY){
   const eps=0.8,dhx=(vrUltTerrainHeight(x+eps,z)-vrUltTerrainHeight(x-eps,z))/(2*eps),dhz=(vrUltTerrainHeight(x,z+eps)-vrUltTerrainHeight(x,z-eps))/(2*eps);
   const nl=Math.hypot(dhx,1,dhz)||1;
   bestY=th;nx=-dhx/nl;ny=1/nl;nz=-dhz/nl;kind='terrain';
  }
 }
 return bestY>-1e8?{y:bestY,nx,ny,nz,kind,found:true}:{y:-1e9,nx:0,ny:1,nz:0,kind:'void',found:false};
}

/* ---------------- Asset Loading & Decoding ---------------- */
const _vrUltGeoCache={loaded:false};
function vrUltPreload(){
 if(vrUlt.inited)return;
 vrUlt.inited=true;
 // Load geometry manifest + binary buffers + fields + textures in parallel (non-blocking)
 Promise.all([
  fetch('./crash-geo.json').then(r=>{if(!r.ok)throw new Error('geo json');return r.json();}),
  fetch('./crash-geo.bin').then(r=>{if(!r.ok)throw new Error('geo bin');return r.arrayBuffer();}),
  fetch('./crash-fields.bin').then(r=>{if(!r.ok)throw new Error('fields bin');return r.arrayBuffer();})
 ]).then(([man,geoBuf,fBin])=>{
  vrUlt.fieldsMeta=man.fields;
  vrUlt.fields=new Float32Array(fBin);
  const g0=new T.BufferGeometry();
  const build=(d)=>{
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.BufferAttribute(new Float32Array(geoBuf,d.vOff,d.vCount*3),3));
   g.setIndex(new T.BufferAttribute(new Uint32Array(geoBuf,d.iOff,d.iCount),1));
   g.computeVertexNormals();g.computeBoundingSphere();
   return g;
  };
  vrUlt.panelGeos=[];vrUlt.panelDefs=man.panels||[];
  for(const pd of vrUlt.panelDefs){vrUlt.panelGeos.push(build(pd));}
  vrUlt.shardGeos=(man.shards||[]).map(build);
  vrUlt.crownGeos=(man.crowns||[]).map(build);
  vrUlt.tubGeo=man.tub?build(man.tub):null;
  vrUlt.geoLoaded=true;vrUlt.fieldsLoaded=true;vrUltCheckReady();
 }).catch(e=>{console.warn('Ultimate crash geometry assets unavailable, using procedural fallback:',e&&e.message);});

 const tl=new T.TextureLoader();
 const loadTex=(url,srgb)=>new Promise(res=>{
  tl.load(url,t=>{t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.generateMipmaps=false;t.minFilter=T.LinearFilter;t.magFilter=T.LinearFilter;res(t);},undefined,()=>res(null));
 });
 Promise.all([
  loadTex('./vfx-smoke-sheet.png',true),loadTex('./vfx-mist-sheet.png',true),
  loadTex('./vfx-fire-sheet.png',true),loadTex('./vfx-decals.png',true)
 ]).then(([sm,mi,fi,de])=>{
  vrUlt.smokeTex=sm;vrUlt.mistTex=mi;vrUlt.fireTex=fi;vrUlt.decalTex=de;
  if(vrUlt.decalTex){vrUlt.decalTex.generateMipmaps=true;vrUlt.decalTex.minFilter=T.LinearMipmapLinearFilter;vrUlt.decalTex.anisotropy=4;}
  vrUltCheckReady();
 });
 vrUltLoadAudioBuffers();
}

function vrUltCheckReady(){
 if(vrUlt.geoLoaded&&vrUlt.fieldsLoaded&&vrUlt.smokeTex)vrUlt.assetsReady=true;
}

/* Material library built lazily when scene envMap is available */
function vrUltEnsureMaterials(){
 if(vrUlt.panelMat)return;
 const c=hero&&hero.userData&&hero.userData.car?hero.userData.car:null;
 const envMap=scene.environment||(typeof material!=='undefined'&&material.glass&&material.glass.envMap)||null;
 const pcol=c&&c.paint?c.paint.color.clone():new T.Color(0xd8dde5);
 vrUlt.panelMat=new T.MeshPhysicalMaterial({
  color:pcol,metalness:c&&c.paint?c.paint.metalness:0.65,roughness:0.34,clearcoat:0.85,clearcoatRoughness:0.18,
  envMap,envMapIntensity:1.35,side:T.DoubleSide
 });
 vrUlt.shardMats=[
  new T.MeshStandardMaterial({color:pcol.clone().multiplyScalar(0.88),metalness:0.55,roughness:0.38,envMap,side:T.DoubleSide}),
  new T.MeshStandardMaterial({color:0x8f98a4,metalness:0.9,roughness:0.3,envMap,side:T.DoubleSide}),
  new T.MeshStandardMaterial({color:0x383d46,metalness:0.58,roughness:0.42,envMap,side:T.DoubleSide})
 ];
 vrUlt.concreteMat=new T.MeshStandardMaterial({color:0x7f7a72,metalness:0.0,roughness:0.98,envMap,envMapIntensity:0.18});
 vrUlt.glassMat=new T.MeshStandardMaterial({color:0xd8f2ff,metalness:0.48,roughness:0.05,envMap,envMapIntensity:1.65,emissive:0x10222c,emissiveIntensity:0.12,transparent:true,opacity:0.46,side:T.DoubleSide,depthWrite:false});
 vrUlt.tubMat=new T.MeshStandardMaterial({color:0x23262c,metalness:0.62,roughness:0.58,envMap,side:T.DoubleSide});
 vrUlt.engineMat=new T.MeshStandardMaterial({color:0x43474f,metalness:0.8,roughness:0.38,envMap});
 vrUlt.crownMat=new T.MeshStandardMaterial({color:0x9ad4e6,emissive:0x0b2632,emissiveIntensity:0.32,metalness:0.12,roughness:0.08,envMap,envMapIntensity:1.9,transparent:true,opacity:0.42,side:T.DoubleSide,depthWrite:false});
 vrUlt.dropMat=new T.MeshStandardMaterial({color:0x9fd3e6,roughness:0.06,metalness:0.12,envMap,envMapIntensity:1.8,transparent:true,opacity:0.46,depthWrite:false});
}

/* ---------------- Emergency rugged terrain basin for sky-void circuits ---------------- */
function vrUltHash2(x,y){let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263);h=(h^(h>>>13))|0;h=Math.imul(h,1274126177);return ((h^(h>>>16))>>>0)/4294967295;}
function vrUltValNoise(x,y){
 const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi;
 const u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
 const a=vrUltHash2(xi,yi),b=vrUltHash2(xi+1,yi),c=vrUltHash2(xi,yi+1),d=vrUltHash2(xi+1,yi+1);
 return (a*(1-u)+b*u)*(1-v)+(c*(1-u)+d*u)*v;
}
function vrUltFbm(x,y){let s=0,a=0.5,f=1,n=0;for(let i=0;i<5;i++){s+=a*vrUltValNoise(x*f,y*f);n+=a;f*=2.03;a*=0.5;}return s/n;}
function vrUltTerrainOffsetH(wx,wz){
 // Terrain height offset from basin floor level (gentle rocky undulation near origin, rising mountain rim further out)
 const ox=vrUlt.terrainOrigin.x,oz=vrUlt.terrainOrigin.y;
 const d=Math.hypot(wx-ox,wz-oz);
 const bt=clamp((d-110)/640,0,1),basin=bt*bt*(3-2*bt); // 0 inside 110m basin, 1 far away
 const rim=basin*(vrUltFbm(wx*0.0022,wz*0.0022)*210-42+vrUltFbm(wx*0.009+31,wz*0.009+17)*24-12)*(0.65+0.35*Math.min(1,d/1200));
 // Natural rolling basin floor (wavelength ~45-90m, amplitude ~1.8m, calm within 18m of touchdown for believable rest)
 const it=clamp((d-18)/48,0,1),innerMask=it*it*(3-2*it);
 const und=(vrUltFbm(wx*0.016+7.3,wz*0.016+3.1)-0.5)*4.2+(vrUltFbm(wx*0.045,wz*0.045)-0.5)*0.9;
 return rim+innerMask*und;
}
function vrUltTerrainHeight(wx,wz){return vrUlt.terrainBaseY+vrUltTerrainOffsetH(wx,wz);}

function vrUltEnsureTerrain(){
 vrUltEnsureMaterials();
 const idx=vrBuildFallIndex();
 if(typeof vrUltClassifyWaterPlanes==='function')vrUltClassifyWaterPlanes(idx);
 // Find genuine solid ground/water below departure (BVH raycast down long range + ground planes)
 const px=vrFallSim.pos.x,pz=vrFallSim.pos.z;
 const gb=vrUltGroundBelow(px,pz,vrFallSim.pos.y+2,2600,true);
 let foundY=gb.found?gb.y:null;
 if(foundY!==null&&foundY<vrFallSim.roadStartY-3&&gb.kind!=='water'){
  vrFallSim.floorY=foundY;
  if(vrUlt.terrainMesh)vrUlt.terrainMesh.visible=false;
  if(_vrFallVfx&&_vrFallVfx.groundDisc)_vrFallVfx.groundDisc.visible=false;
  return;
 }
 // Check real water plane below departure
 let waterPl=null;
 for(const pl of idx.planes){
  if(!pl.isWater||pl.isCloud)continue;
  if(px>=pl.x0-50&&px<=pl.x1+50&&pz>=pl.z0-50&&pz<=pl.z1+50&&pl.y<vrFallSim.roadStartY-2){
   if(!waterPl||pl.y>waterPl.y)waterPl=pl;
  }
 }
 if(waterPl){
  vrFallSim.floorY=waterPl.y;
  if(vrUlt.terrainMesh)vrUlt.terrainMesh.visible=false;
  if(_vrFallVfx&&_vrFallVfx.groundDisc)_vrFallVfx.groundDisc.visible=false;
  return;
 }
 // Sky void below: create rugged mountain basin terrain at cloud / estimated canyon floor level
 let floorY;
 if(trackIndex===VR_SKYBOUND_INDEX){
  const cloudPl=idx.planes.find(p=>p.isCloud);
  floorY=(cloudPl?cloudPl.y:-123)-3.5;
 }else{
  const s=clamp(player.s,1,track.length-1);
  const elev=typeof elevation==='function'?elevation(s):vrFallSim.roadStartY-40;
  floorY=Math.min(vrFallSim.roadStartY-16,elev-2);
 }
 // If a BVH hit exists far below, prefer it
 if(foundY!==null&&foundY>-2000)floorY=foundY;
 vrFallSim.floorY=floorY;

 const N=180,SZ=vrUlt.terrainSize;
 if(!vrUlt.terrainMesh){
  const g=new T.PlaneGeometry(SZ,SZ,N,N);
  g.rotateX(-PI/2);
  const cnt=g.attributes.position.count;
  const col=new Float32Array(cnt*3);
  g.setAttribute('color',new T.BufferAttribute(col,3));
  const texLoader=new T.TextureLoader();
  texLoader.load('./maps/basalt.jpg',t=>{
   t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(380,380);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
   if(mat.map!==t){mat.map=t;mat.needsUpdate=true;}
  },undefined,()=>{});
  texLoader.load('./maps/basalt.jpg',t=>{
   t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(380,380);t.colorSpace=T.NoColorSpace;
   if(mat.bumpMap!==t){mat.bumpMap=t;mat.bumpScale=0.8;mat.needsUpdate=true;}
  },undefined,()=>{});
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:0.95,metalness:0.02,envMapIntensity:0.45});
  const m=new T.Mesh(g,mat);m.receiveShadow=true;m.castShadow=false;m.userData.vrUltNoCol=true;m.visible=false;
  scene.add(m);
  vrUlt.terrainMesh=m;vrUlt.terrainN=N;
 }
 const tm=vrUlt.terrainMesh;
 tm.userData.vrUltNoCol=true;
 tm.position.set(px,floorY,pz);
 vrUlt.terrainOrigin.set(px,pz);vrUlt.terrainBaseY=floorY;
 const pos=tm.geometry.attributes.position,col=tm.geometry.attributes.color;
 for(let i=0;i<pos.count;i++){
  const lx=pos.getX(i),lz=pos.getZ(i),wx=px+lx,wz=pz+lz;
  const h=vrUltTerrainOffsetH(wx,wz);
  pos.setY(i,h);
  const n=vrUltFbm(wx*0.015,wz*0.015);
  // Vertex color variation: dusty warm volcanic basalt & ochre gravel mix (earthy grey-brown, never white)
  const slope=Math.min(1,Math.abs(h)/70);
  const r=(0.86+0.26*n)*(1-slope*0.24),g=(0.76+0.22*n)*(1-slope*0.20),b=(0.64+0.18*n)*(1-slope*0.16);
  col.setXYZ(i,r,g,b);
 }
 pos.needsUpdate=true;col.needsUpdate=true;tm.geometry.computeVertexNormals();tm.geometry.computeBoundingSphere();
 tm.visible=true;
 if(_vrFallVfx&&_vrFallVfx.groundDisc)_vrFallVfx.groundDisc.visible=false;
}

/* ---------------- Robust ocean / bay water surface discovery & plane audit ---------------- */
function vrUltInspectFlatSurfaces(){
 scene.updateMatrixWorld(true);
 const out=[];
 const roadRef=(typeof point==='function')?point(clamp(player.s||0,1,(track&&track.length)||100)-0.001,0,0).y:0;
 const all=[];scene.traverse(x=>all.push(x));
 for(const o of all){
  if(!o.isMesh||!o.geometry||!o.geometry.attributes.position)continue;
  let pv=o,vis=true;while(pv){if(!pv.visible){vis=false;break;}pv=pv.parent;}
  if(!vis)continue;
  if(hero){let q=o;let inHero=false;while(q){if(q===hero){inHero=true;break;}q=q.parent;}if(inHero)continue;}
  if(o.userData&&o.userData.vrUltOwned)continue;
  const b=new T.Box3().setFromObject(o);
  const sx=b.max.x-b.min.x,sy=b.max.y-b.min.y,sz=b.max.z-b.min.z;
  if(sx<160||sz<160||sy>20)continue;
  const pa=o.geometry.attributes.position;
  let wy=0,wn=0;const step=Math.max(1,Math.floor(pa.count/300));
  for(let i=0;i<pa.count;i+=step){_fv1.fromBufferAttribute(pa,i).applyMatrix4(o.matrixWorld);wy+=_fv1.y;wn++;}
  if(wn)wy/=wn;
  const mats=Array.isArray(o.material)?o.material:[o.material];
  const minfo=mats.map(mat=>{
   if(!mat)return null;
   const col=mat.color?[+(mat.color.r||0).toFixed(3),+(mat.color.g||0).toFixed(3),+(mat.color.b||0).toFixed(3)]:null;
   const uNames=mat.uniforms?Object.keys(mat.uniforms).slice(0,24):[];
   const frag=mat.fragmentShader||'';
   return {type:mat.type,name:mat.name||'',col,rough:mat.roughness,metal:mat.metalness,opacity:mat.opacity,transparent:!!mat.transparent,blending:mat.blending,emissive:mat.emissive?[mat.emissive.r,mat.emissive.g,mat.emissive.b].map(v=>+v.toFixed(3)):null,uniforms:uNames,fragHasWater:/water|ocean|\bwave|\bfoam|sea surface/i.test(frag),fragHasSky:/cloud|sky|horizon|nebula/i.test(frag)};
  });
  out.push({name:o.name||'',sx:+sx.toFixed(0),sz:+sz.toFixed(0),sy:+sy.toFixed(2),y:+wy.toFixed(2),minY:+b.min.y.toFixed(2),maxY:+b.max.y.toFixed(2),x0:Math.round(b.min.x),x1:Math.round(b.max.x),z0:Math.round(b.min.z),z1:Math.round(b.max.z),roadRefY:+roadRef.toFixed(2),isPlaneInIdx:!!(o.userData&&o.userData.vrUltNoCol),mats:minfo});
 }
 return out;
}

function vrUltClassifyWaterPlanes(idx){
 if(!idx||!idx.planes)return 0;
 const roadRef=(typeof point==='function')?point(clamp(player.s||0,1,(track&&track.length)||100)-0.001,0,0).y:0;
 const isWaterMesh=(o,wy)=>{
  const mats=Array.isArray(o.material)?o.material:[o.material];
  for(const mat of mats){
   if(!mat)continue;
   if(mat.transparent&&mat.opacity!==undefined&&mat.opacity<0.55)continue;
   if(mat.blending===T.AdditiveBlending)continue;
   if(mat.uniforms&&mat.uniforms.time&&(mat.uniforms.deepColor||mat.uniforms.waterColor)){
    const dc=(mat.uniforms.deepColor&&mat.uniforms.deepColor.value)||null;
    if(!dc||dc.b>=dc.r*1.02)return true;
   }
   const nm=((o.name||'')+' '+(mat.name||'')).toLowerCase();
   if(/water|ocean|\bsea\b|bay|lake|river|harbor|lagoon/.test(nm))return true;
   const frag=mat.fragmentShader||'';
   if(frag&&/water|ocean|\bwave|\bfoam/i.test(frag)&&!/cloud noise|cloud layer/i.test(frag)&&wy<roadRef-1.5)return true;
   if(mat.color){
    const r=mat.color.r,g=mat.color.g,b=mat.color.b;
    if(wy<roadRef-2.5&&b>r*1.35&&g>r*1.15&&(mat.roughness===undefined||mat.roughness<0.5))return true;
    if(wy<roadRef-3&&g>r*1.3&&b>r*1.25&&b>0.06)return true;
   }
  }
  return false;
 };
 // 1. Reclassify existing large planes in idx.planes by matching their bounds against scene flat meshes
 const all=[];scene.traverse(x=>all.push(x));
 const cand=[];
 for(const o of all){
  if(!o.isMesh||!o.geometry||!o.geometry.attributes.position)continue;
  let pv=o,vis=true;while(pv){if(!pv.visible){vis=false;break;}pv=pv.parent;}
  if(!vis)continue;
  if(hero){let q=o;while(q){if(q===hero){vis=false;break;}q=q.parent;}if(!vis)continue;}
  if(o.userData&&o.userData.vrUltOwned)continue;
  const b=new T.Box3().setFromObject(o);
  const sx=b.max.x-b.min.x,sy=b.max.y-b.min.y,sz=b.max.z-b.min.z;
  if(sx<200||sz<200||sy>20)continue;
  const pa=o.geometry.attributes.position;
  let wy=0,wn=0;const step=Math.max(1,Math.floor(pa.count/300));
  for(let i=0;i<pa.count;i+=step){_fv1.fromBufferAttribute(pa,i).applyMatrix4(o.matrixWorld);wy+=_fv1.y;wn++;}
  if(wn)wy/=wn;
  const isW=isWaterMesh(o,wy);
  if(isW&&wy>roadRef-320)cand.push({y:wy,x0:b.min.x,x1:b.max.x,z0:b.min.z,z1:b.max.z});
 }
 for(const pl of idx.planes){
  if(pl.isWater)continue;
  if(cand.some(c=>Math.abs(c.y-pl.y)<2.5&&Math.abs((c.x0+c.x1)-(pl.x0+pl.x1))<120))pl.isWater=true;
 }
 let added=0;
 for(const c of cand){
  const exists=idx.planes.some(pl=>Math.abs(pl.y-c.y)<2.5&&pl.x1> c.x0+20&&pl.x0<c.x1-20&&pl.z1>c.z0+20&&pl.z0<c.z1-20);
  if(!exists){
   idx.planes.push({isPlane:true,y:c.y,x0:c.x0,x1:c.x1,z0:c.z0,z1:c.z1,isWater:true,isCloud:false,N:new T.Vector3(0,1,0)});
   added++;
  }
 }
 return cand.length;
}
