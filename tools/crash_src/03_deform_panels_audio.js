/* ---------------- Part 3: Blender-field Plastic Deformation, Assembly Detachment & Audio ---------------- */

// Reference normal speeds (m/s) at which a mode reaches unit stroke (key 3), plus max mode weight cap and spatial gain
const VR_ULT_MODE_REF={
 frontWall:[30,1.0,0.88], rearWall:[28,0.96,0.92],
 nose:[22,0.92,0.98], roof:[26,0.95,1.06],
 sideL:[15,1.45,1.28], sideR:[15,1.45,1.28], belly:[17,1.45,1.15],
 front:[30,1.0,0.88], rear:[28,0.96,0.92]
};
const VR_ULT_MODE_ALIAS={front:'frontWall',rear:'rearWall'};

/* Procedural narrow chassis interior + detailed V12 powertrain (never protrudes through intact bodywork) */
function vrUltBuildInnerChassis(){
 const g=new T.Group();g.userData.vrUltOwned=true;g.userData.vrUltNoCol=true;
 const matCh=new T.MeshStandardMaterial({color:0x111215,roughness:0.88,metalness:0.14});
 const matSteel=new T.MeshStandardMaterial({color:0x3a3e45,roughness:0.52,metalness:0.72});
 const matAlloy=new T.MeshStandardMaterial({color:0x767c85,roughness:0.34,metalness:0.84});
 const matAlloyDark=new T.MeshStandardMaterial({color:0x24272c,roughness:0.55,metalness:0.65});
 const matCover=new T.MeshStandardMaterial({color:0x1d1f23,roughness:0.68,metalness:0.35});
 const matCopper=new T.MeshStandardMaterial({color:0x2e2722,roughness:0.62,metalness:0.55});
 const add=(geo,mat,x,y,z,rx=0,ry=0,rz=0)=>{
  const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);
  m.castShadow=false;m.receiveShadow=false;m.userData.vrUltOwned=true;m.userData.vrUltNoCol=true;
  g.add(m);return m;
 };
 // Narrow central tub (all lateral extents <= 0.48m so door intrusion limit |x|>=0.50 never intersects)
 add(new T.BoxGeometry(0.96,0.05,3.55),matCh,0,0.235,0.0);
 add(new T.BoxGeometry(0.22,0.13,1.50),matAlloyDark,0,0.295,-0.48);
 for(const sx of [-1,1]){
  add(new T.BoxGeometry(0.06,0.08,3.45),matSteel,sx*0.40,0.30,0.0);
  add(new T.BoxGeometry(0.03,0.19,2.35),matCh,sx*0.465,0.35,0.10); // inner sill walls top y=0.445
 }
 for(const z of [-1.80,-1.12,-0.72,0.95,1.60])add(new T.BoxGeometry(0.88,0.055,0.065),matSteel,0,0.29,z);
 add(new T.BoxGeometry(0.96,0.46,0.035),matCh,0,0.47,-0.72); // firewall (top 0.70 inside cabin)
 add(new T.BoxGeometry(0.96,0.42,0.035),matCh,0,0.45,1.06); // rear bulkhead
 const archGeo=new T.CylinderGeometry(0.21,0.21,0.18,14,1,false,0,Math.PI);
 for(const sx of [-1,1])for(const z of [-1.38,1.32])add(archGeo,matCh,sx*0.43,0.38,z,0,0,Math.PI/2);
 // Front steel crash reinforcement beam (visible when bumper fascia tears away)
 add(new T.BoxGeometry(1.16,0.085,0.06),matSteel,0,0.42,-2.00);
 // Strut brace & towers below hood minimum skin height (y<=0.58)
 add(new T.BoxGeometry(1.04,0.028,0.045),matAlloy,0,0.57,-1.26);

 // Radiator + cooling fan rings at nose of bay (below hood skin)
 add(new T.BoxGeometry(0.96,0.31,0.05),matCopper,0,0.41,-1.82,-0.16);
 for(const sx of [-1,1])add(new T.TorusGeometry(0.11,0.014,8,20),matAlloyDark,sx*0.23,0.41,-1.78);

 // Low-profile V12 engine assembly (every component top <= 0.585m so crumpled hood skin at >=0.61m never intersects)
 const ez=-1.32;
 add(new T.BoxGeometry(0.40,0.16,0.66),matAlloyDark,0,0.335,ez); // crankcase
 add(new T.BoxGeometry(0.20,0.14,0.46),matAlloyDark,0,0.29,ez+0.54,0.10); // gearbox
 for(const sx of [-1,1]){
  const ang=-sx*0.60;
  add(new T.BoxGeometry(0.17,0.17,0.64),matAlloy,sx*0.11,0.43,ez,0,0,ang);
  add(new T.BoxGeometry(0.135,0.046,0.62),matCover,sx*0.148,0.496,ez,0,0,ang); // anthracite crinkle valve covers (top ~0.555)
  for(let i=0;i<3;i++)add(new T.CylinderGeometry(0.019,0.019,0.22,8),matAlloyDark,sx*0.23,0.40,ez-0.2+i*0.2,0.9,sx*0.5,0);
 }
 add(new T.BoxGeometry(0.11,0.05,0.54),matAlloyDark,0,0.52,ez); // intake plenum
 const trumpGeo=new T.CylinderGeometry(0.018,0.027,0.062,10);
 for(let i=0;i<6;i++)for(const sx of [-1,1])add(trumpGeo,matAlloy,sx*0.052,0.556,ez-0.22+i*0.088,0,0,-sx*0.22); // tops ~0.587

 g.visible=false;
 vrUlt.innerGroup=g;
}

function vrUltStartDeform(){
 const s=vrFallSim,c=hero.userData.car;
 vrUltEnsureMaterials();
 // Build lattice display buffers (13x7x23 = 2093 nodes)
 const F=vrUlt.fieldsMeta||{NX:13,NY:7,NZ:23,bmin:[-1.16,0.14,-2.3],bmax:[1.16,1.28,2.3]};
 const N=F.NX*F.NY*F.NZ;
 vrUlt.def={
  NX:F.NX,NY:F.NY,NZ:F.NZ,N,bmin:F.bmin,bmax:F.bmax,
  displayD:new Float32Array(N*3),targetD:new Float32Array(N*3),startD:new Float32Array(N*3),
  animT:1,animDur:0.12,maxDisp:0,meshes:[],cutMeshes:[],
 };

 hero.updateMatrixWorld(true);
 const invHero=new T.Matrix4().copy(hero.matrixWorld).invert();
 const cCar=hero.userData.car;
 // Inner chassis tub + detailed powertrain assembly (hidden until panels rip off, then reveals realistic cavity)
 if(!vrUlt.innerGroup)vrUltBuildInnerChassis();
 if(vrUlt.innerGroup.parent!==hero){if(vrUlt.innerGroup.parent)vrUlt.innerGroup.parent.remove(vrUlt.innerGroup);hero.add(vrUlt.innerGroup);}
 vrUlt.innerGroup.visible=false;

 const allBodyMeshes=[];
 c.body.traverse(o=>{
  if(!o.isMesh||!o.geometry||!o.geometry.attributes.position||o===vrUlt.innerGroup)return;
  if(o.userData&&o.userData.vrUltOwned)return;
  allBodyMeshes.push(o);
 });

 // Paint bodywork meshes get full smooth field deformation
 for(const o of allBodyMeshes){
  const isPaint=c.paint&&o.material===c.paint;
  if(!isPaint||o.geometry.attributes.position.count<24)continue;
  const rel=new T.Matrix4().multiplyMatrices(invHero,o.matrixWorld);
  const invRel=rel.clone().invert();
  const origGeom=o.geometry;
  const geom=origGeom.clone();
  const pos=geom.attributes.position,count=pos.count;
  pos.setUsage(T.DynamicDrawUsage);
  const origLocal=new Float32Array(pos.array);
  const restHero=new Float32Array(count*3);
  const dmgArr=new Float32Array(count);
  const dmgAttr=new T.BufferAttribute(dmgArr,1);dmgAttr.setUsage(T.DynamicDrawUsage);
  geom.setAttribute('aDmg',dmgAttr);
  const v=new T.Vector3();
  for(let i=0;i<count;i++){
   v.fromBufferAttribute(pos,i).applyMatrix4(rel);
   restHero[i*3]=v.x;restHero[i*3+1]=v.y;restHero[i*3+2]=v.z;
  }
  // Precompute smoothstep trilinear 8-node weights per vertex
  const wIdx=new Uint16Array(count*8),wVal=new Float32Array(count*8);
  const NX=F.NX,NY=F.NY,NZ=F.NZ;
  for(let i=0;i<count;i++){
   let u=(restHero[i*3]-F.bmin[0])/(F.bmax[0]-F.bmin[0])*(NX-1);
   let v2=(restHero[i*3+1]-F.bmin[1])/(F.bmax[1]-F.bmin[1])*(NY-1);
   let w2=(restHero[i*3+2]-F.bmin[2])/(F.bmax[2]-F.bmin[2])*(NZ-1);
   u=clamp(u,0,NX-1.0001);v2=clamp(v2,0,NY-1.0001);w2=clamp(w2,0,NZ-1.0001);
   const i0=Math.floor(u),j0=Math.floor(v2),k0=Math.floor(w2);
   let fu=u-i0,fv=v2-j0,fw=w2-k0;
   fu=fu*fu*(3-2*fu);fv=fv*fv*(3-2*fv);fw=fw*fw*(3-2*fw);
   let wi=0,sum=0;const tmpW=[0,0,0,0,0,0,0,0],tmpI=[0,0,0,0,0,0,0,0];
   for(let a=0;a<2;a++)for(let b=0;b<2;b++)for(let cc=0;cc<2;cc++){
    const idx=((a?i0+1:i0)*NY+(b?j0+1:j0))*NZ+(cc?k0+1:k0);
    const wt=(a?fu:1-fu)*(b?fv:1-fv)*(cc?fw:1-fw);
    tmpI[wi]=idx;tmpW[wi]=wt;sum+=wt;wi++;
   }
   for(let k=0;k<8;k++){wIdx[i*8+k]=tmpI[k];wVal[i*8+k]=sum>1e-8?tmpW[k]/sum:0;}
  }
  const el=rel.elements;
  const simpleScale=Math.abs(el[1])+Math.abs(el[2])+Math.abs(el[4])+Math.abs(el[6])+Math.abs(el[8])+Math.abs(el[9])+Math.abs(el[12])+Math.abs(el[13])+Math.abs(el[14])<1e-4;
  const origRS=o.receiveShadow;o.receiveShadow=false; // prevent crumple crease self-shadow acne
  o.geometry=geom;
  vrUlt.def.meshes.push({mesh:o,geom,origGeom,origRS,pos,origLocal,restHero,wIdx,wVal,dmgArr,dmgAttr,invRel,relM:rel,simpleScale,sx:el[0]||1,sy:el[5]||1,sz:el[10]||1,tx:el[12]||0,ty:el[13]||0,tz:el[14]||0,count});
 }

 // Clone glass & ALL trim/chrome/light/grille/aero geometries so they crumple coherently with body instead of poking through or floating
 for(const o of allBodyMeshes){
  if(vrUlt.def.meshes.some(m=>m.mesh===o))continue;
  if(o.material===c.paint)continue;
  const m=o.material;
  const isGlass=!!(m&&(m.transparent&&m.opacity<0.55));
  const isTrim=!!(c.gtSeat&&c.gtSeat.panels&&c.gtSeat.panels.some(p=>p.mesh===o));
  const origGeom=o.geometry,geom=origGeom.clone();
  const pos=geom.attributes.position,count=pos.count;
  pos.setUsage(T.DynamicDrawUsage);
  const origLocal=new Float32Array(pos.array);
  const restHero=new Float32Array(count*3);
  const rel=new T.Matrix4().multiplyMatrices(invHero,o.matrixWorld),invRel=rel.clone().invert();
  const v=new T.Vector3();
  for(let i=0;i<count;i++){
   v.fromBufferAttribute(pos,i).applyMatrix4(rel);
   restHero[i*3]=v.x;restHero[i*3+1]=v.y;restHero[i*3+2]=v.z;
  }
  // Precompute smoothstep trilinear 8-node lattice weights (identical kernel to painted bodywork)
  const NX=F.NX,NY=F.NY,NZ=F.NZ;
  const wIdx=new Uint16Array(count*8),wVal=new Float32Array(count*8);
  for(let i=0;i<count;i++){
   let u=(restHero[i*3]-F.bmin[0])/(F.bmax[0]-F.bmin[0])*(NX-1);
   let v2=(restHero[i*3+1]-F.bmin[1])/(F.bmax[1]-F.bmin[1])*(NY-1);
   let w2=(restHero[i*3+2]-F.bmin[2])/(F.bmax[2]-F.bmin[2])*(NZ-1);
   u=clamp(u,0,NX-1.0001);v2=clamp(v2,0,NY-1.0001);w2=clamp(w2,0,NZ-1.0001);
   const i0=Math.floor(u),j0=Math.floor(v2),k0=Math.floor(w2);
   let fu=u-i0,fv=v2-j0,fw=w2-k0;
   fu=fu*fu*(3-2*fu);fv=fv*fv*(3-2*fv);fw=fw*fw*(3-2*fw);
   let wi=0,sum=0;const tmpW=[0,0,0,0,0,0,0,0],tmpI=[0,0,0,0,0,0,0,0];
   for(let a=0;a<2;a++)for(let b=0;b<2;b++)for(let cc=0;cc<2;cc++){
    const idx=((a?i0+1:i0)*NY+(b?j0+1:j0))*NZ+(cc?k0+1:k0);
    const wt=(a?fu:1-fu)*(b?fv:1-fv)*(cc?fw:1-fw);
    tmpI[wi]=idx;tmpW[wi]=wt;sum+=wt;wi++;
   }
   for(let k=0;k<8;k++){wIdx[i*8+k]=tmpI[k];wVal[i*8+k]=sum>1e-8?tmpW[k]/sum:0;}
  }
  const el=rel.elements;
  const simpleScale=Math.abs(el[1])+Math.abs(el[2])+Math.abs(el[4])+Math.abs(el[6])+Math.abs(el[8])+Math.abs(el[9])+Math.abs(el[12])+Math.abs(el[13])+Math.abs(el[14])<1e-4;
  const origVis=o.visible,origRS=o.receiveShadow;
  o.geometry=geom;
  // Preserve hidden state of non-glass/non-gtSeat variant meshes so hidden alternate parts never appear
  if(isGlass||isTrim)o.visible=true;else o.visible=origVis;
  vrUlt.def.cutMeshes.push({mesh:o,geom,origGeom,pos,origLocal,restHero,wIdx,wVal,invRel,relM:rel,simpleScale,sx:el[0]||1,sy:el[5]||1,sz:el[10]||1,tx:el[12]||0,ty:el[13]||0,tz:el[14]||0,count,removed:null,isGlass,isTrim,origVis,origRS,deformVis:true,name:(c.gtSeat&&c.gtSeat.panels.find(p=>p.mesh===o)||{}).name||(isGlass?'glass':'trim')});
 }

 // Partition body triangles spatially among panel boxes (works on GT full, GT-lite, GT-rift identically!)
 vrUlt.panels=[];
 for(const cm of vrUlt.def.cutMeshes)if(cm.origVis===undefined)cm.origVis=cm.mesh.visible;
 vrUlt.bodyTarget=null;
 const bodyMeshes=vrUlt.def.cutMeshes.filter(m=>m.mesh.material===c.paint||m.name==='body');
 // Find main painted body mesh in cutMeshes (largest paint mesh that wasn't deformed? body paint meshes ARE deformed in meshes list!)
 // Keep reference to main body paint mesh from deformed meshes:
 let mainMeshEntry=null;
 for(const m of vrUlt.def.meshes){if(!mainMeshEntry||m.count>mainMeshEntry.count)mainMeshEntry=m;}
 if(vrUlt.panelDefs.length&&mainMeshEntry&&mainMeshEntry.geom.index){
  mainMeshEntry.fullIdx=new Uint32Array(mainMeshEntry.geom.index.array);
  vrUlt.bodyTarget=mainMeshEntry;
  const defs=vrUlt.panelDefs;
  const nDefs=defs.length;
  const idxArr=mainMeshEntry.geom.index?mainMeshEntry.geom.index.array:new Uint32Array(0),nT=idxArr.length/3;
  const assigned=new Int16Array(nT);assigned.fill(-1);
  const posAttr=mainMeshEntry.geom.attributes.position;
  const rel=mainMeshEntry.simpleScale?null:new T.Matrix4(); // compute centroid in hero-local directly
  const el=(function(){
   // Recover rel matrix (invHero * orig mesh world) — compute via origLocal transform? Use saved rel:
   return null;
  })();
  // Reconstruct rel from restHero vs origLocal via simple matrix if simpleScale else use mesh inverse
  // Simpler: compute local point from origLocal then apply rel stored in mesh closure — store rel on mesh entry:
  for(let t=0;t<nT;t++){
   const i0=idxArr[t*3],i1=idxArr[t*3+1],i2=idxArr[t*3+2];
   // Use origLocal (mesh-local) -> hero local via m.rel stored below
   let cx=(mainMeshEntry.origLocal[i0*3]+mainMeshEntry.origLocal[i1*3]+mainMeshEntry.origLocal[i2*3])/3;
   let cy=(mainMeshEntry.origLocal[i0*3+1]+mainMeshEntry.origLocal[i1*3+1]+mainMeshEntry.origLocal[i2*3+1])/3;
   let cz=(mainMeshEntry.origLocal[i0*3+2]+mainMeshEntry.origLocal[i1*3+2]+mainMeshEntry.origLocal[i2*3+2])/3;
   if(mainMeshEntry.simpleScale){cx=cx*mainMeshEntry.sx+mainMeshEntry.tx;cy=cy*mainMeshEntry.sy+mainMeshEntry.ty;cz=cz*mainMeshEntry.sz+mainMeshEntry.tz;}
   else{const v=new T.Vector3(cx,cy,cz).applyMatrix4(mainMeshEntry.relM);cx=v.x;cy=v.y;cz=v.z;}
   let bestP=-1,bestD=1.0;
   for(let p=0;p<nDefs;p++){
    const d=defs[p];
    const rx=Math.max(0.14,(d.bmax[0]-d.bmin[0])*0.5*0.94),ry=Math.max(0.12,(d.bmax[1]-d.bmin[1])*0.5*0.94),rz=Math.max(0.14,(d.bmax[2]-d.bmin[2])*0.5*0.94);
    const ox=Math.abs(cx-d.center[0])/rx,oy=Math.abs(cy-d.center[1])/ry,oz=Math.abs(cz-d.center[2])/rz;
    const normD=Math.max(ox,oy,oz);
    if(normD<bestD){bestD=normD;bestP=p;}
   }
   if(bestP>=0)assigned[t]=bestP;
  }
  vrUlt.removedFlags=new Uint8Array(nT);
  for(let p=0;p<nDefs;p++){
   const tris=[];
   for(let t=0;t<nT;t++)if(assigned[t]===p)tris.push(t);
   const d=defs[p];
   vrUlt.panels.push({id:d.name,name:d.name,center:new T.Vector3(d.center[0],d.center[1],d.center[2]),out:new T.Vector3(d.out[0],d.out[1],d.out[2]).normalize(),
    hx:(d.bmax[0]-d.bmin[0])*0.5,hy:(d.bmax[1]-d.bmin[1])*0.5,hz:(d.bmax[2]-d.bmin[2])*0.5,
    tris,health:0,broken:false,kind:d.name});
  }
 }

 // Install realistic paint damage shader (V3)
 vrUltInstallPaintShaderV3();

 // Pull painted body fragments slightly back in depth so near-flush trim bezels/badges never z-fight into stipple dots
 if(c.paint){
  vrUlt.def.paintPO={on:!!c.paint.polygonOffset,f:c.paint.polygonOffsetFactor||0,u:c.paint.polygonOffsetUnits||0};
  c.paint.polygonOffset=true;c.paint.polygonOffsetFactor=1.0;c.paint.polygonOffsetUnits=3.0;
 }

 // Lamp halo sprites track crumpled bodywork (no floating red tail-light discs away from rear bumper)
 vrUlt.def.lampSprites=[];
 if(c.body){
  c.body.traverse(o=>{
   if(!o.isSprite||!o.parent)return;
   const parentRel=new T.Matrix4().multiplyMatrices(invHero,o.parent.matrixWorld);
   const invParentRel=parentRel.clone().invert();
   const rest=o.position.clone().applyMatrix4(parentRel);
   vrUlt.def.lampSprites.push({s:o,parentRel,invParentRel,rest});
  });
 }

 // Inner chassis crash box & powertrain deform differentially (heavy V12 moves little, front crash beam/rails crush with body)
 vrUlt.def.innerParts=[];
 if(vrUlt.innerGroup){
  for(const m of vrUlt.innerGroup.children){
   if(!m.isMesh||!m.geometry||!m.geometry.attributes.position)continue;
   m.updateMatrix();
   const rel=m.matrix.clone(),invRel=rel.clone().invert();
   const origGeom=m.geometry,geom=origGeom.clone();
   const pos=geom.attributes.position,count=pos.count;
   pos.setUsage(T.DynamicDrawUsage);
   const restHero=new Float32Array(count*3),v=new T.Vector3();
   for(let i=0;i<count;i++){
    v.fromBufferAttribute(pos,i).applyMatrix4(rel);
    restHero[i*3]=v.x;restHero[i*3+1]=v.y;restHero[i*3+2]=v.z;
   }
   const cy=m.position.y,cz=m.position.z;
   const isPowertrain=(cy>=0.29&&cy<=0.57&&cz>-1.66&&cz<-0.78);
   const k=isPowertrain?0.14:((Math.abs(cz+0.72)<0.05||Math.abs(cz-1.06)<0.05)?0.22:0.62);
   m.geometry=geom;
   vrUlt.def.innerParts.push({mesh:m,geom,origGeom,pos,restHero,invRel,count,k});
  }
 }
}

/* Evaluate a single Blender-baked key-3 displacement field at arbitrary local coordinate with shifts */
// For integer grid node (ix,iy,iz) we need field sampled at fractional shifted coordinate (smooth trilinear):
const _fldTmp=[0,0,0];
function vrUltFieldAt(field,modeIdx,fracX,fracY,fracZ,out){
 const F=vrUlt.fieldsMeta,NX=F.NX,NY=F.NY,NZ=F.NZ;
 const N=NX*NY*NZ;
 const base=((modeIdx*4+3)*N)*3; // always sample full-crush key 3 (index 3) and scale by s_scale
 let u=(fracX-F.bmin[0])/(F.bmax[0]-F.bmin[0])*(NX-1);
 let v=(fracY-F.bmin[1])/(F.bmax[1]-F.bmin[1])*(NY-1);
 let w=(fracZ-F.bmin[2])/(F.bmax[2]-F.bmin[2])*(NZ-1);
 u=clamp(u,0,NX-1.0001);v=clamp(v,0,NY-1.0001);w=clamp(w,0,NZ-1.0001);
 const i0=Math.floor(u),j0=Math.floor(v),k0=Math.floor(w);
 let fu=u-i0,fv=v-j0,fw=w-k0;
 fu=fu*fu*(3-2*fu);fv=fv*fv*(3-2*fv);fw=fw*fw*(3-2*fw);
 let ox=0,oy=0,oz=0;
 for(let a=0;a<2;a++)for(let b=0;b<2;b++)for(let c=0;c<2;c++){
  const wt=(a?fu:1-fu)*(b?fv:1-fv)*(c?fw:1-fw);
  const idx=base+(((i0+a)*NY+(j0+b))*NZ+(k0+c))*3;
  ox+=field[idx]*wt;oy+=field[idx+1]*wt;oz+=field[idx+2]*wt;
 }
 out[0]=ox;out[1]=oy;out[2]=oz;return out;
}

function vrUltApplyCrumple(impact,vn){
 const D=vrUlt.def;
 if(!D||!vrUlt.fieldsLoaded||!vrUlt.fields)return null;
 const s=vrFallSim;
 const qInvFresh=_qA.copy(s.quat).invert();
 s._qInv.copy(qInvFresh);
 // Local impact point & local outward normal (pointing from car surface toward impactor)
 const lp=new T.Vector3(impact.px,impact.py,impact.pz).sub(s.pos).applyQuaternion(qInvFresh);
 const nOut=new T.Vector3(impact.nx,impact.ny,impact.nz).applyQuaternion(qInvFresh).normalize(); // surface normal toward car -> points INTO car; outward toward impactor = -this
 const pushL=nOut.clone(); // push direction on car = normal into car surface = impact normal direction!
 // nOut points out of car toward obstacle: obstacle normal N points from obstacle INTO car, so outward from car to obstacle is N -> nOut = N local IS outward toward obstacle!
 // Verify ground: ground normal N=(0,1,0) (points UP into car). Outward from car toward ground = DOWN = (0,-1,0) = -N!
 // Therefore outward direction from car toward impactor is -N_local!
 const outDir=nOut.clone().multiplyScalar(-1).normalize(); // for ground: (0,-1,0) downward -> matches mode.dir!

 const modes=vrUlt.fieldsMeta.modes;
 let bestM=-1,bestScore=-1,secondM=-1,secondScore=-1;
 for(let m=0;m<modes.length;m++){
  const md=modes[m];
  const dir=new T.Vector3(md.dir[0],md.dir[1],md.dir[2]);
  const align=outDir.dot(dir);
  if(align<0.05)continue;
  const name=md.name,ip=md.impactPos;
  const dx=(lp.x-ip[0]),dy=(lp.y-ip[1]),dz=(lp.z-ip[2]);
  let prox=1;
  if(name==='sideL'){if(lp.x>-0.15)continue;prox=Math.exp(-(dy*dy)/0.6);}
  else if(name==='sideR'){if(lp.x<0.15)continue;prox=Math.exp(-(dy*dy)/0.6);}
  else if(name==='roof'){if(outDir.y<0.25)continue;prox=Math.exp(-(dx*dx+dz*dz*0.3)/2.2);}
  else if(name==='belly'){if(outDir.y>-0.2)continue;prox=Math.exp(-(dx*dx*0.4+dz*dz*0.2)/2.0);}
  else if(name==='front'||name==='frontWall'||name==='nose'){if(lp.z>0.55)continue;prox=Math.exp(-(dx*dx*0.35+dy*dy*0.6)/2.5);}
  else if(name==='rear'||name==='rearWall'){if(lp.z<-0.4)continue;prox=Math.exp(-(dx*dx*0.35+dy*dy*0.6)/2.5);}
  const score=Math.pow(align,2.2)*prox;
  if(score>bestScore){secondScore=bestScore;secondM=bestM;bestScore=score;bestM=m;}
  else if(score>secondScore){secondScore=score;secondM=m;}
 }
 if(bestM<0)return null;
 // Map weak legacy 'front'/'rear' modes onto strong engineered Wall crush shapes
 let primaryName=modes[bestM].name,primaryIdx=bestM;
 if(VR_ULT_MODE_ALIAS[primaryName]){primaryName=VR_ULT_MODE_ALIAS[primaryName];primaryIdx=modes.findIndex(m=>m.name===primaryName);if(primaryIdx<0)primaryIdx=bestM;}
 vrUltApplyOneField(primaryIdx,lp,vn,s._qInv,impact.water,1.0);
 if(secondM>=0&&secondM!==primaryIdx&&secondScore>bestScore*0.50){
  let sn=modes[secondM].name;
  if(VR_ULT_MODE_ALIAS[sn]){sn=VR_ULT_MODE_ALIAS[sn];const si=modes.findIndex(m=>m.name===sn);if(si>=0)secondM=si;}
  if(secondM!==primaryIdx)vrUltApplyOneField(secondM,lp,vn,s._qInv,impact.water,clamp(secondScore/bestScore,0,0.55)*0.75);
 }

 // Bounded modal superposition -> recompute targetD from scratch (never accumulates into pits)
 vrUltRecomputeModalTarget();
 vrUltAddBuckleFolds();

 // Survival cell & firewall envelope guards + Laplacian neighbor smoothing on targetD
 vrUltConstrainTargetField();

 // Smooth crush animation over physical crush pulse duration (~70-140ms)
 D.startD.set(D.displayD);
 D.animT=0;
 D.animDur=impact.water?0.12:clamp(0.075+vn*0.002,0.08,0.17);

 // Estimate plastic crumple distance for work-energy G calculation from current modal crush stroke
 let stroke=0.12;
 for(let m=0;m<modes.length;m++)if(D.modeW&&D.modeW[m]>0.02)stroke=Math.max(stroke,Math.min(1.15,D.modeW[m]*(modes[m].peakStroke||0.4)));
 const last={modeName:primaryName,stroke,field:vrUlt.fields};
 return last;
}

const _fOut=[0,0,0];
function vrUltApplyOneField(mi,lp,vn,qInv,water,weight){
 const D=vrUlt.def,F=vrUlt.fieldsMeta;
 const modes=F.modes,md=modes[mi];
 if(!D.modeW||D.modeW.length!==modes.length){
  D.modeW=new Float32Array(modes.length);
  D.modeShift=Array.from({length:modes.length},()=>({x:0,y:0,z:0}));
 }
 const name=md.name;
 const vm=VR_ULT_MODE_REF[name]||[26,1.0,1.0];
 let wT=(vn/vm[0])*vm[1]*weight*(water?0.42:1.0);
 const wMax=vm[2]||1.15;
 wT=clamp(wT,0.04,wMax);
 // Spatial shifting of baked crumple pattern center onto actual impact eccentricity
 let dxShift=0,dyShift=0,dzShift=0;
 if(name==='sideL'||name==='sideR'){
  dzShift=clamp(lp.z-md.impactPos[2],-1.1,1.1)*0.78;
  dyShift=clamp(lp.y-md.impactPos[1],-0.22,0.22)*0.45;
 }else if(name==='frontWall'||name==='nose'||name==='rearWall'||name==='front'||name==='rear'){
  dxShift=clamp(lp.x,-0.85,0.85)*0.82;
 }
 // Monotonic plastic accumulation: mode weights never decrease (inelastic steel hysteresis), only grow toward new severity
 const prevW=D.modeW[mi];
 const newW=Math.max(prevW,wT);
 if(wT>=prevW*0.72){
  const k=prevW>0.05?clamp((wT-prevW)/Math.max(0.05,wT-prevW),0.35,1):1;
  const sh=D.modeShift[mi];
  sh.x+=(dxShift-sh.x)*k;sh.y+=(dyShift-sh.y)*k;sh.z+=(dzShift-sh.z)*k;
 }
 D.modeW[mi]=newW;
}

function vrUltRecomputeModalTarget(){
 const D=vrUlt.def,F=vrUlt.fieldsMeta,field=vrUlt.fields;
 if(!D||!D.modeW)return;
 const modes=F.modes,N=D.NX*D.NY*D.NZ,t=D.targetD;
 t.fill(0);
 const active=[];
 for(let m=0;m<modes.length;m++)if(D.modeW[m]>0.004)active.push(m);
 if(!active.length)return;
 // Front-family competition: nose & frontWall deform the same front clip -> blend their pattern shapes with shared peak budget
 const effW=new Float32Array(modes.length);
 for(const m of active)effW[m]=D.modeW[m];
 const iN=modes.findIndex(m=>m.name==='nose'),iF=modes.findIndex(m=>m.name==='frontWall');
 if(iN>=0&&iF>=0){
  const wn=effW[iN],wf=effW[iF],ws=wn+wf;
  if(ws>1e-4){effW[iN]=Math.max(wn,wf)*(wn/ws);effW[iF]=Math.max(wn,wf)*(wf/ws);}
 }
 // Evaluate each active mode's full anatomical baked field at shifted coordinates and blend by weight
 const NX=D.NX,NY=D.NY,NZ=D.NZ,spanX=F.bmax[0]-F.bmin[0],spanY=F.bmax[1]-F.bmin[1],spanZ=F.bmax[2]-F.bmin[2];
 for(const m of active){
  const w=effW[m],sh=D.modeShift[m],shx=sh.x,shy=sh.y,shz=sh.z;
  let i3=0;
  for(let ix=0;ix<NX;ix++){
   const gx=F.bmin[0]+(ix/(NX-1))*spanX;
   for(let iy=0;iy<NY;iy++){
    const gy=F.bmin[1]+(iy/(NY-1))*spanY;
    for(let iz=0;iz<NZ;iz++){
     const gz=F.bmin[2]+(iz/(NZ-1))*spanZ;
     vrUltFieldAt(field,m,gx-shx,gy-shy,gz-shz,_fOut);
     t[i3]+=_fOut[0]*w;t[i3+1]+=_fOut[1]*w;t[i3+2]+=_fOut[2]*w;
     i3+=3;
    }
   }
  }
 }
}

/* Nyquist-safe progressive accordion buckle folds (~0.60m wavelength vs ~0.20m lattice spacing -> ~3 nodes per wave):
   stamped sheet metal folds into 2-3 clean transverse crease ridges under axial crush rather than tilting as a rigid plank */
function vrUltAddBuckleFolds(){
 const D=vrUlt.def,F=vrUlt.fieldsMeta,modes=F.modes,t=D.targetD,mw=D.modeW;
 if(!mw||!modes)return;
 const wOf=(names)=>{let w=0;for(let i=0;i<modes.length;i++)if(names.includes(modes[i].name))w=Math.max(w,mw[i]||0);return w;};
 const wF=wOf(['nose','frontWall']),wR=wOf(['rearWall']),wL=wOf(['sideL']),wRt=wOf(['sideR']);
 if(wF<0.03&&wR<0.03&&wL<0.03&&wRt<0.03)return;
 const NX=D.NX,NY=D.NY,NZ=D.NZ,spanX=F.bmax[0]-F.bmin[0],spanY=F.bmax[1]-F.bmin[1],spanZ=F.bmax[2]-F.bmin[2];
 for(let ix=0;ix<NX;ix++){
  const gx=F.bmin[0]+(ix/(NX-1))*spanX;
  for(let iy=0;iy<NY;iy++){
   const gy=F.bmin[1]+(iy/(NY-1))*spanY;
   for(let iz=0;iz<NZ;iz++){
    const gz=F.bmin[2]+(iz/(NZ-1))*spanZ,idx=((ix*NY+iy)*NZ+iz)*3;
    if(wF>0.03){
     if(gz<-0.52&&gz>-2.06&&gy>0.63)t[idx+1]+=0.056*wF*Math.sin((gz+2.06)*10.4+0.55*Math.sin(gx*3.6));
     else if(gy<=0.63&&gz<-1.45)t[idx+1]+=0.030*wF*Math.sin((gz+2.2)*9.8);
    }
    if(wR>0.03&&gz>1.22&&gz<2.2&&gy>0.62)t[idx+1]+=0.048*wR*Math.sin((gz-1.22)*10.6+0.5*Math.sin(gx*3.5));
    if(gx>0.68&&gy>0.32&&gy<0.95&&wL>0.03)t[idx]-=0.032*wL*Math.sin((gz+1.7)*9.4);
    if(gx<-0.68&&gy>0.32&&gy<0.95&&wRt>0.03)t[idx]+=0.032*wRt*Math.sin((gz+1.7)*9.4);
   }
  }
 }
}

function vrUltConstrainTargetField(){
 const D=vrUlt.def,F=vrUlt.fieldsMeta,t=D.targetD;
 const NX=D.NX,NY=D.NY,NZ=D.NZ,spanX=F.bmax[0]-F.bmin[0],spanY=F.bmax[1]-F.bmin[1],spanZ=F.bmax[2]-F.bmin[2];
 const project=()=>{
  for(let ix=0;ix<NX;ix++){
   const gx=F.bmin[0]+(ix/(NX-1))*spanX;
   for(let iy=0;iy<NY;iy++){
    const gy=F.bmin[1]+(iy/(NY-1))*spanY;
    for(let iz=0;iz<NZ;iz++){
     const gz=F.bmin[2]+(iz/(NZ-1))*spanZ;
     const idx=((ix*NY+iy)*NZ+iz)*3;
     const inCage=(Math.abs(gx)<0.58&&gy>0.25&&gy<1.08&&gz>-0.45&&gz<1.08);
     if(inCage){t[idx]*=0.85;t[idx+1]*=0.85;t[idx+2]*=0.85;}
     let nx=gx+t[idx],ny=gy+t[idx+1],nz=gz+t[idx+2];
     if(gz<-0.5){nz=Math.max(nz,-0.46);}
     if(gz>1.1){nz=Math.min(nz,1.30);}
     const isRoof=gy>0.88&&gz>-0.62&&gz<0.95;
     if(isRoof&&Math.abs(gx)<0.72)ny=Math.max(ny,0.68);
     else ny=Math.max(ny,0.16);
     if(gy>0.66&&gz<-0.48&&gz>-2.02&&Math.abs(gx)<0.74)ny=Math.max(ny,0.615);
     if(nx>0&&gx>0.4)nx=Math.max(nx,0.50);
     if(nx<0&&gx<-0.4)nx=Math.min(nx,-0.50);
     let maxEnv=0.92;
     if(gz<-1.25)maxEnv=0.86;
     else if(gz<-0.45)maxEnv=0.56;
     else if(gz>1.25)maxEnv=0.66;
     if(isRoof)maxEnv=Math.min(maxEnv,0.36);
     let ddx=nx-gx,ddy=ny-gy,ddz=nz-gz;
     const mag=Math.hypot(ddx,ddy,ddz);
     if(mag>maxEnv){const sc=maxEnv/mag;ddx*=sc;ddy*=sc;ddz*=sc;}
     t[idx]=ddx;t[idx+1]=ddy;t[idx+2]=ddz;
    }
   }
  }
 };
 // Alternating projection onto convex anatomical envelopes + Laplacian smoothing.
 // All envelopes (half-spaces & displacement balls) are convex, so neighbor averaging preserves feasibility
 // while eliminating lattice sawtooth kinks -> smooth stamped-steel folds instead of spiky shards.
 const tmp=new Float32Array(t.length);
 const smooth=(k)=>{
  tmp.set(t);
  for(let ix=0;ix<NX;ix++)for(let iy=0;iy<NY;iy++)for(let iz=0;iz<NZ;iz++){
   const idx=(ix*NY+iy)*NZ+iz,i3=idx*3;
   let sx=0,sy=0,sz=0,cnt=0;
   for(const [ax,ay,az] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){
    const jx=ix+ax,jy=iy+ay,jz=iz+az;
    if(jx<0||jx>=NX||jy<0||jy>=NY||jz<0||jz>=NZ)continue;
    const ni=((jx*NY+jy)*NZ+jz)*3;
    sx+=tmp[ni];sy+=tmp[ni+1];sz+=tmp[ni+2];cnt++;
   }
   if(cnt){t[i3]=t[i3]*(1-k)+(sx/cnt)*k;t[i3+1]=t[i3+1]*(1-k)+(sy/cnt)*k;t[i3+2]=t[i3+2]*(1-k)+(sz/cnt)*k;}
  }
 };
 project();smooth(0.24);smooth(0.22);project();smooth(0.20);
}

function vrUltStepCutMeshesDeform(dD){
 const D=vrUlt.def;if(!D)return;
 for(const cm of D.cutMeshes){
  if(!cm.deformVis||!cm.pos)continue;
  const arr=cm.pos.array,rH=cm.restHero,wi=cm.wIdx,wv=cm.wVal;
  for(let i=0;i<cm.count;i++){
   const i8=i*8;
   let ddx=0,ddy=0,ddz=0;
   for(let k=0;k<8;k++){
    const n3=wi[i8+k]*3,w=wv[i8+k];
    ddx+=dD[n3]*w;ddy+=dD[n3+1]*w;ddz+=dD[n3+2]*w;
   }
   const hx=rH[i*3]+ddx,hy=rH[i*3+1]+ddy,hz=rH[i*3+2]+ddz;
   if(cm.simpleScale){arr[i*3]=(hx-cm.tx)/cm.sx;arr[i*3+1]=(hy-cm.ty)/cm.sy;arr[i*3+2]=(hz-cm.tz)/cm.sz;}
   else{_vA.set(hx,hy,hz).applyMatrix4(cm.invRel);arr[i*3]=_vA.x;arr[i*3+1]=_vA.y;arr[i*3+2]=_vA.z;}
  }
  cm.pos.needsUpdate=true;
  cm.geom.computeVertexNormals();
  cm.geom.computeBoundingSphere();
 }
 // Inner chassis structural parts & heavy powertrain differential deformation
 if(D.innerParts){
  for(const ip of D.innerParts){
   const arr=ip.pos.array,rH=ip.restHero,k=ip.k,kY=k*0.75;
   for(let i=0;i<ip.count;i++){
    const hx0=rH[i*3],hy0=rH[i*3+1],hz0=rH[i*3+2];
    vrUltDispAtLocal(hx0,hy0,hz0,_hullOff);
    let hx,hy,hz;
    hx=hx0+_hullOff.x*k;hy=hy0+_hullOff.y*kY;hz=hz0+_hullOff.z*k;
    if(rH[i*3+1]>0.50&&rH[i*3+2]<-0.55&&rH[i*3+2]>-2.05)hy=Math.min(hy,0.596);
    hx=clamp(hx,-0.478,0.478);hy=Math.max(hy,0.205);
    _vA.set(hx,hy,hz).applyMatrix4(ip.invRel);arr[i*3]=_vA.x;arr[i*3+1]=_vA.y;arr[i*3+2]=_vA.z;
   }
   ip.pos.needsUpdate=true;
   ip.geom.computeVertexNormals();ip.geom.computeBoundingSphere();
  }
 }
 // Lamp halo sprites follow crumpled rear/front bodywork
 if(D.lampSprites){
  for(const ls of D.lampSprites){
   vrUltDispAtLocal(ls.rest.x,ls.rest.y,ls.rest.z,_hullOff);
   _vA.set(ls.rest.x+_hullOff.x,ls.rest.y+_hullOff.y,ls.rest.z+_hullOff.z).applyMatrix4(ls.invParentRel);
   ls.s.position.set(_vA.x,_vA.y,_vA.z);
  }
 }
}

function vrUltStepDeformVisual(realDt){
 const D=vrUlt.def;if(!D)return;
 if(D.animT<1){
  D.animT=Math.min(1,D.animT+realDt/Math.max(0.04,D.animDur));
  const e=1-Math.pow(1-D.animT,3.2);
  const sD=D.startD,tD=D.targetD,dD=D.displayD;
  for(let i=0;i<dD.length;i++)dD[i]=sD[i]+(tD[i]-sD[i])*e;
 }
 if(D.animT<1||D.needsFinalPass){
  const dD=D.displayD;
  let maxD=0;
  for(const m of D.meshes){
   const arr=m.pos.array,rH=m.restHero,wi=m.wIdx,wv=m.wVal,dmg=m.dmgArr;
   for(let i=0;i<m.count;i++){
    const i8=i*8;
    let ddx=0,ddy=0,ddz=0;
    for(let k=0;k<8;k++){
     const n3=wi[i8+k]*3,w=wv[i8+k];
     ddx+=dD[n3]*w;ddy+=dD[n3+1]*w;ddz+=dD[n3+2]*w;
    }
    const hx=rH[i*3]+ddx,hy=rH[i*3+1]+ddy,hz=rH[i*3+2]+ddz;
    if(m.simpleScale){arr[i*3]=(hx-m.tx)/m.sx;arr[i*3+1]=(hy-m.ty)/m.sy;arr[i*3+2]=(hz-m.tz)/m.sz;}
    else{_vA.set(hx,hy,hz).applyMatrix4(m.invRel);arr[i*3]=_vA.x;arr[i*3+1]=_vA.y;arr[i*3+2]=_vA.z;}
    const mag=Math.hypot(ddx,ddy,ddz);
    dmg[i]=clamp(mag*1.55,0,1);
    if(mag>maxD)maxD=mag;
   }
   m.pos.needsUpdate=true;m.dmgAttr.needsUpdate=true;
   if(D.animT>=1||((vrUlt.frameId&1)===0)){m.geom.computeVertexNormals();m.geom.computeBoundingSphere();}
  }
  vrUltStepCutMeshesDeform(dD);
  D.maxDisp=maxD;
  if(D.animT>=1)D.needsFinalPass=false;else D.needsFinalPass=true;
 }
}

function vrUltRestoreDeform(){
 const D=vrUlt.def;
 if(D){
  for(const m of D.meshes){
   try{
    m.mesh.geometry=m.origGeom;
    if(m.origRS!==undefined)m.mesh.receiveShadow=m.origRS;
    if(m.geom){m.geom.dispose();}
   }catch(e){}
  }
  for(const m of D.cutMeshes){
   try{m.mesh.geometry=m.origGeom;m.geom.dispose();if(m.origVis!==undefined)m.mesh.visible=m.origVis;if(m.origRS!==undefined)m.mesh.receiveShadow=m.origRS;}catch(e){}
  }
  if(D.innerParts){for(const ip of D.innerParts){try{ip.mesh.geometry=ip.origGeom;ip.geom.dispose();}catch(e){}}}
  if(D.lampSprites){for(const ls of D.lampSprites){try{ls.s.position.copy(ls.rest).applyMatrix4(ls.invParentRel);}catch(e){}}}
  try{const cp=hero.userData.car.paint;if(cp&&D.paintPO){cp.polygonOffset=D.paintPO.on;cp.polygonOffsetFactor=D.paintPO.f;cp.polygonOffsetUnits=D.paintPO.u;}}catch(e){}
 }
 vrUlt.def=null;vrUlt.panels=[];vrUlt.bodyTarget=null;vrUlt.removedFlags=null;
 if(vrUlt.innerGroup)vrUlt.innerGroup.visible=false;
}

/* ---------------- Exact Assembly Panel Detachment ---------------- */
function vrUltRebuildBodyIndices(){
 const bt=vrUlt.bodyTarget;if(!bt||!bt.fullIdx)return;
 const idx=bt.fullIdx,flags=vrUlt.removedFlags,nT=flags.length;
 let keep=0;for(let t=0;t<nT;t++)if(!flags[t])keep++;
 const out=new Uint32Array(keep*3);let o=0;
 for(let t=0;t<nT;t++)if(!flags[t]){out[o++]=idx[t*3];out[o++]=idx[t*3+1];out[o++]=idx[t*3+2];}
 bt.geom.setIndex(new T.BufferAttribute(out,1));
}

function vrUltPanelVolumeContains(p,hx,hy,hz,shrink=1.0){
 const dx=(hx-p.center.x)/(p.hx*shrink),dy=(hy-p.center.y)/(p.hy*shrink),dz=(hz-p.center.z)/(p.hz*shrink);
 return Math.max(Math.abs(dx),Math.abs(dy),Math.abs(dz))<1.0;
}

function vrUltDetachPanel(p,impact){
 if(p.broken||!vrUlt.bodyTarget)return;
 const s=vrFallSim;
 // 1. Extract assigned body triangles in hero-local coordinates relative to p.center (using immutable full index!)
 const bt=vrUlt.bodyTarget,flags=vrUlt.removedFlags;
 const idx=bt.fullIdx,posOrig=bt.origLocal;
 const outPos=[],outIdx=[];const vertMap=new Map(),usedTris=[];
 for(const t of p.tris){
  if(t>=flags.length||flags[t])continue;
  usedTris.push(t);
  for(let k=0;k<3;k++){
   const vi=idx[t*3+k];
   let key=vi,ni=vertMap.get(key);
   if(ni===undefined){
    let hx=posOrig[vi*3],hy=posOrig[vi*3+1],hz=posOrig[vi*3+2];
    if(bt.simpleScale){hx=hx*bt.sx+bt.tx;hy=hy*bt.sy+bt.ty;hz=hz*bt.sz+bt.tz;}
    else{_vA.set(hx,hy,hz).applyMatrix4(bt.relM);hx=_vA.x;hy=_vA.y;hz=_vA.z;}
    // Apply current crumple display offset at vertex so detached panel matches dented surface!
    vrUltDispAtLocal(hx,hy,hz,_hullOff);
    ni=outPos.length/3;vertMap.set(key,ni);
    outPos.push(hx+_hullOff.x-p.center.x,hy+_hullOff.y-p.center.y,hz+_hullOff.z-p.center.z);
   }
   outIdx.push(ni);
  }
 }
 if(outIdx.length<9)return;
 for(const t of usedTris)flags[t]=1;
 p.broken=true;
 vrUltRebuildBodyIndices();
 bt.geom.computeVertexNormals();bt.geom.computeBoundingSphere();

 // Group holding body panel + matching trim/headlight/grille pieces inside the panel volume
 const grp=new T.Group();
 const panelMat=vrUlt.panelMat;
 if(panelMat){
  // Update panel paint color per fall start (vrUltStartCrash sets vrUlt.panelMat color to current paint)
  const pm=new T.Mesh(new T.BufferGeometry(),panelMat);
  pm.geometry.setAttribute('position',new T.Float32BufferAttribute(outPos,3));
  pm.geometry.setIndex(outIdx);pm.geometry.computeVertexNormals();pm.geometry.computeBoundingSphere();
  pm.castShadow=true;pm.receiveShadow=true;
  grp.add(pm);
 }
 // Trim & headlight & chrome pieces inside this panel volume on the car (transfer triangles to assembly with crumpled positions)
 for(const cm of vrUlt.def.cutMeshes){
  if(cm.isGlass)continue; // glass handled by shatter system
  if(cm===bt||cm.mesh.material===hero.userData.car.paint)continue; // only trim/chrome/lights/grilles
  const cIdx=cm.geom.index?cm.geom.index.array:null;
  if(!cIdx)continue;
  const rH=cm.restHero;
  if(!rH)continue;
  const cKeep=[],cPart=[],cPartTris=[],mapP=new Map();
  for(let t=0;t<cIdx.length/3;t++){
   const i0=cIdx[t*3],i1=cIdx[t*3+1],i2=cIdx[t*3+2];
   const cx=(rH[i0*3]+rH[i1*3]+rH[i2*3])/3,cy=(rH[i0*3+1]+rH[i1*3+1]+rH[i2*3+1])/3,cz=(rH[i0*3+2]+rH[i1*3+2]+rH[i2*3+2])/3;
   vrUltDispAtLocal(cx,cy,cz,_hullOff);
   if(vrUltPanelVolumeContains(p,cx+_hullOff.x,cy+_hullOff.y,cz+_hullOff.z,0.96)){
    for(const vi of [i0,i1,i2]){
     let ni=mapP.get(vi);
     if(ni===undefined){
      const hx=rH[vi*3],hy=rH[vi*3+1],hz=rH[vi*3+2];
      vrUltDispAtLocal(hx,hy,hz,_hullOff);
      ni=cPart.length/3;mapP.set(vi,ni);cPart.push(hx+_hullOff.x-p.center.x,hy+_hullOff.y-p.center.y,hz+_hullOff.z-p.center.z);
     }
     cPartTris.push(ni);
    }
   }else{
    cKeep.push(i0,i1,i2);
   }
  }
  if(cPartTris.length>=3){
   const tg=new T.BufferGeometry();
   tg.setAttribute('position',new T.Float32BufferAttribute(cPart,3));
   tg.setIndex(cPartTris);tg.computeVertexNormals();
   const tm=new T.Mesh(tg,cm.mesh.material);tm.castShadow=false;tm.receiveShadow=false;grp.add(tm);
   cm.geom.setIndex(new T.BufferAttribute(new Uint32Array(cKeep),1));
  }
 }

 // Spawn position: panel center deformed & transformed to world
 const cw=p.center.clone();
 vrUltDispAtLocal(cw.x,cw.y,cw.z,_hullOff);cw.add(_hullOff).applyQuaternion(s.quat).add(s.pos);
 grp.position.copy(cw);grp.quaternion.copy(s.quat);
 scene.add(grp);
 vrUltEnsureMaterials();
 if(vrUlt.innerGroup)vrUlt.innerGroup.visible=true;

 // Rigid body properties by panel size (light large skin panels flutter down with drag!)
 const volArea=Math.max(0.12,4*(p.hx*p.hy+p.hx*p.hz+p.hy*p.hz));
 const massP=clamp(volArea*4.5,2.5,18);
 // Four corner contact points for panel rigid body
 const colPts=[[-p.hx*0.75,-p.hy*0.6,-p.hz*0.75,0.08],[p.hx*0.75,-p.hy*0.6,p.hz*0.75,0.08],[-p.hx*0.75,p.hy*0.6,p.hz*0.75,0.08],[p.hx*0.75,p.hy*0.6,-p.hz*0.75,0.08]];
 const outW=p.out.clone().applyQuaternion(s.quat).normalize();
 const kick=clamp(impact.vn*0.22,3.5,14);
 // Quarter-turn offset for panels whose collision points need inertia — use quaternion-based group (no child offset issues)
 // Build inertia from contact offsets with quaternion enabled: child geometry offset is in body local -> group rotates about its origin p.center (offset 0) -> exact!
 const bodyObj={
  grp, x:cw.x,y:cw.y,z:cw.z,
  vx:s.vel.x*0.72+outW.x*kick+vrUltR(-3,3),
  vy:s.vel.y*0.42+Math.max(0,outW.y)*kick*0.5+vrUltR(0.8,3.8),
  vz:s.vel.z*0.72+outW.z*kick+vrUltR(-3,3),
  quat:s.quat.clone(),wx:vrUltR(-9,9),wy:vrUltR(-7,7),wz:vrUltR(-9,9),
  r:Math.max(p.hx,p.hz)*0.55,mass:massP,invI:2.4/(massP*Math.max(0.25,Math.max(p.hx,p.hz)*Math.max(p.hx,p.hz))),colPts,dragK:0.038, // high drag -> hood/door flutters!
  e0:0.24,canSleep:true,life:120,
  onBounce:(b,vn)=>{if(vn>4&&vrUltFrameCool())vrUltEmitSparks(b.x,b.y,b.z,b.vx,b.vy,b.vz,Math.min(16,Math.round(vn)),4,b.y);},
 };
 vrUlt.panelBodies.push(bodyObj);
 // Spark burst & metallic tear particles at separation seam
 vrUltEmitSparks(impact.px,impact.py,impact.pz,s.vel.x,s.vel.y,s.vel.z,Math.min(55,Math.round(impact.vn*1.6)),8,impact.py);
 vrUltAudioPartTear(impact.vn);
}

function vrUltPanelDamage(impact,vn,localP){
 if(!vrUlt.panels||!vrUlt.panels.length)return;
 // Energy impulse proxy: E ~ m*vn²/2 scaled to kJ range comparable to calibrated panel thresholds
 const kJ=0.72*vn*vn; // calibrated: vn=20 -> 288 (near threshold); vn=35 -> 882 (rips bumpers/hood)
 const isWall=impact.wall||Math.abs(impact.ny)<0.4;
 const candidates=[];
 for(const p of vrUlt.panels){
  if(p.broken)continue;
  const dx=Math.max(0,Math.abs(localP.x-p.center.x)-p.hx),dy=Math.max(0,Math.abs(localP.y-p.center.y)-p.hy),dz=Math.max(0,Math.abs(localP.z-p.center.z)-p.hz);
  const dBox=Math.hypot(dx,dy,dz);
  const R=clamp(0.85+vn*0.022,0.85,1.75);
  if(dBox<R){
   const w=Math.pow(1-dBox/R,1.5);
   // Thresholds (in kJ-like units): bumpers tear first, hood/trunk next, doors & fenders stronger, quarters strongest
   const thr=p.name.startsWith('bumper')?205:p.name==='trunk'?295:p.name.startsWith('hood')?335:(p.name.startsWith('fender')?415:470);
   const add=(kJ/thr)*w*(isWall?1.28:1.0);
   p.health+=add;
   if(p.health>=1.0&&kJ>135&&vn>=8.5)candidates.push(p);
  }
 }
 // Limit simultaneous panel tear-offs per impact to max 2 (most energetic nearby ones) — looks progressive & physical
 candidates.sort((a,b)=>b.health-a.health);
 const nMax=vn>34?3:vn>20?2:1;
 for(let i=0;i<Math.min(nMax,candidates.length);i++)vrUltDetachPanel(candidates[i],impact);
}

/* ---------------- Window Glass Shattering (clean anatomical window openings) ---------------- */
const VR_ULT_WINDOW_ZONES=[
 {name:'windshield',c:[0,0.97,-0.56],h:[0.68,0.21,0.28],n:[0,0.52,-0.85]},
 {name:'sideL',c:[-0.80,0.94,0.14],h:[0.18,0.18,0.58],n:[-1,0.15,0]},
 {name:'sideR',c:[0.80,0.94,0.14],h:[0.18,0.18,0.58],n:[1,0.15,0]},
 {name:'rear',c:[0,0.98,1.12],h:[0.66,0.20,0.30],n:[0,0.52,0.85]}
];

function vrUltShatterWindows(impact,vn,localP,forceAll){
 if(!vrUlt.def)return 0;
 // Choose window zone nearest to local impact (if cabin hit) or shatter all remaining on extreme roof/belly slams
 const zones=VR_ULT_WINDOW_ZONES;
 let chosen=-1,bestD=1e9;
 for(let i=0;i<zones.length;i++){
  const z=zones[i];
  if(vrUlt.glassBrokenSet&&vrUlt.glassBrokenSet.has(i))continue;
  const d=Math.hypot((localP.x-z.c[0])*1.2,(localP.y-z.c[1])*2.2,(localP.z-z.c[2])*0.9);
  if(d<bestD){bestD=d;chosen=i;}
 }
 let toBreak=[];
 if(forceAll){
  for(let i=0;i<zones.length;i++)if(!(vrUlt.glassBrokenSet&&vrUlt.glassBrokenSet.has(i)))toBreak.push(i);
 }else{
  if(chosen<0||bestD>2.6)return 0;
  toBreak.push(chosen);
  // Severe cabin impacts also burst adjacent side window
  if(vn>30){const adj=chosen===0?(localP.x<0?1:2):chosen===1||chosen===2?0:1;if(!vrUlt.glassBrokenSet||!vrUlt.glassBrokenSet.has(adj))toBreak.push(adj);}
 }
 if(!vrUlt.glassBrokenSet)vrUlt.glassBrokenSet=new Set();
 const glassMeshes=vrUlt.def.cutMeshes.filter(m=>m.isGlass);
 let totalRemoved=0;
 const s=vrFallSim;
 const allShardPos=[];
 for(const zi of toBreak){
  vrUlt.glassBrokenSet.add(zi);
  const z=zones[zi];
  for(const gm of glassMeshes){
   const idx=gm.geom.index?gm.geom.index.array:null;
   if(!idx)continue;
   const pos=gm.geom.attributes.position;
   const relM=gm.rel;
   const keep=[];
   for(let t=0;t<idx.length/3;t++){
    const i0=idx[t*3],i1=idx[t*3+1],i2=idx[t*3+2];
    if(gm.restHero){_vA.set((gm.restHero[i0*3]+gm.restHero[i1*3]+gm.restHero[i2*3])/3,(gm.restHero[i0*3+1]+gm.restHero[i1*3+1]+gm.restHero[i2*3+1])/3,(gm.restHero[i0*3+2]+gm.restHero[i1*3+2]+gm.restHero[i2*3+2])/3);}
    else{_vA.set((pos.getX(i0)+pos.getX(i1)+pos.getX(i2))/3,(pos.getY(i0)+pos.getY(i1)+pos.getY(i2))/3,(pos.getZ(i0)+pos.getZ(i1)+pos.getZ(i2))/3).applyMatrix4(relM);}
    if(Math.abs(_vA.x-z.c[0])<z.h[0]&&Math.abs(_vA.y-z.c[1])<z.h[1]&&Math.abs(_vA.z-z.c[2])<z.h[2]){
     totalRemoved++;
     if(allShardPos.length<90&&(t%Math.max(1,Math.floor(idx.length/3/45))===0))allShardPos.push([_vA.x,_vA.y,_vA.z,z.n]);
    }else{keep.push(i0,i1,i2);}
   }
   if(keep.length!==idx.length){
    gm.geom.setIndex(keep.length?new T.BufferAttribute(new Uint32Array(keep),1):new T.BufferAttribute(new Uint32Array(0),1));
    gm.mesh.visible=keep.length>0;
    gm.geom.computeBoundingSphere();
   }
  }
 }
 if(totalRemoved>0){
  // Emit sparkling glass shards from exact window positions (sample up to 130 per window)
  const emitCount=clamp(Math.round(55+vn*2.2),55,180);
  const perWin=Math.ceil(emitCount/toBreak.length);
  for(const zi of toBreak){
   const z=zones[zi],nw=new T.Vector3(z.n[0],z.n[1],z.n[2]).applyQuaternion(s.quat).normalize();
   for(let k=0;k<perWin;k++){
    // Random point inside window rectangle in local space
    const lx=z.c[0]+vrUltR(-z.h[0],z.h[0])*0.9,ly=z.c[1]+vrUltR(-z.h[1],z.h[1])*0.9,lz=z.c[2]+vrUltR(-z.h[2],z.h[2])*0.9;
    _vB.set(lx,ly,lz).applyQuaternion(s.quat).add(s.pos);
    const pow=clamp(vn*0.42,3,18);
    vrUltEmitGlassShard(_vB.x,_vB.y,_vB.z,s.vel.x*0.6+nw.x*vrUltR(1.5,pow)+vrUltR(-3,3),s.vel.y*0.45+nw.y*vrUltR(1,7)+vrUltR(0,4),s.vel.z*0.6+nw.z*vrUltR(1.5,pow)+vrUltR(-3,3));
   }
  }
  if(vrUltAudio)vrUltAudioPlayGlass(clamp(vn/30,0.35,1.1));
 }
 return totalRemoved;
}
