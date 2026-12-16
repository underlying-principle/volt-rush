/* ======================= SKYBOUND ORBITAL LAYER (v13) =======================
   Extra megastructure detail built on top of the v12 world:
   - three tilted orbital halo rings with node pods above the crown
   - eight solar collector wings on the crown shoulders
   - four external service elevators with moving pods
   - a 22-strong maintenance drone swarm orbiting the shaft
   - 300 crystal dust motes, six altitude holo-markers, emergency vessel
     glow lines and pulsing core corridor strips
   - a cloud-sea storm flash sprite at low altitude */
function vrSkyboundBuildOrbital(){
 const R=VR_SKYBOUND_ROUTE,L=R.L;
 const matTitan=standard(0xb6c8db,.24,.86);
 const matDark=standard(0x17273c,.44,.72);
 const matSteel=standard(0x5f7894,.34,.8);
 const matCyan=new T.MeshBasicMaterial({color:VR_SB_COL.cyan,toneMapped:false});
 const matViolet=new T.MeshBasicMaterial({color:VR_SB_COL.violet,toneMapped:false});
 const matGold=new T.MeshBasicMaterial({color:VR_SB_COL.gold,toneMapped:false});
 const matAmber=new T.MeshBasicMaterial({color:VR_SB_COL.amber,toneMapped:false});
 const stat={rings:0,solar:0,drones:0,elevators:0,markers:0,dust:0};

 /* ---------- orbital halo rings around the crown ---------- */
 vrSb.orbitals=[];
 const haloDefs=[
  {r:152,y:672,tilt:.20,dir:1,speed:.055,tube:1.7,glow:matCyan,node:VR_SB_COL.cyan,n:12},
  {r:196,y:716,tilt:-.30,dir:-1,speed:.038,tube:1.25,glow:matViolet,node:VR_SB_COL.violet,n:16},
  {r:236,y:642,tilt:.09,dir:1,speed:.028,tube:.9,glow:matGold,node:VR_SB_COL.gold,n:20}
 ];
 for(const d of haloDefs){
  const grp=new T.Group();
  grp.position.set(0,d.y,0);
  grp.rotation.order="YXZ";
  grp.rotation.x=d.tilt;
  const ring=new T.Mesh(new T.TorusGeometry(d.r,d.tube,6,140),matTitan);
  ring.rotation.x=PI/2;
  const glow=new T.Mesh(new T.TorusGeometry(d.r,d.tube*.28,5,140),d.glow);
  glow.rotation.x=PI/2;
  grp.add(ring,glow);
  const nodes=new T.InstancedMesh(new T.OctahedronGeometry(2.2,0),new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}),d.n);
  const dummy=new T.Object3D();
  for(let i=0;i<d.n;i++){
   const a=TAU*i/d.n;
   dummy.position.set(cos(a)*d.r,0,sin(a)*d.r);
   dummy.rotation.set(0,-a,0);
   dummy.scale.set(1.7,1.0,2.5);
   dummy.updateMatrix();
   nodes.setMatrixAt(i,dummy.matrix);
   nodes.setColorAt(i,new T.Color(d.node));
  }
  nodes.instanceMatrix.needsUpdate=true;
  if(nodes.instanceColor)nodes.instanceColor.needsUpdate=true;
  grp.add(nodes);
  world.add(grp);
  vrSb.orbitals.push({group:grp,dir:d.dir,speed:d.speed});
  stat.rings++;
 }

 /* ---------- solar collector wings on the crown shoulders ---------- */
 {
  const panels=[],arms=[],edges=[];
  for(let i=0;i<8;i++){
   const a=TAU*i/8+.22;
   const q=new T.Quaternion().setFromAxisAngle(VR_SB_UP,PI/2-a);
   const tilt=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),.34);
   const pos=new T.Vector3(cos(a)*110,616,sin(a)*110);
   panels.push({m:new T.Matrix4().compose(pos,q.clone().multiply(tilt),new T.Vector3(36,.55,11.5)),c:i%2?0x1b4f9e:0x123a78});
   edges.push({x:cos(a)*110,y:616.7,z:sin(a)*110,w:36.6,h:.14,d:.36,ry:PI/2-a,c:VR_SB_COL.cyan});
   edges.push({x:cos(a)*127,y:617.6,z:sin(a)*127,w:.36,h:.14,d:11.4,ry:PI/2-a,c:VR_SB_COL.cyan});
   const arm=vrSbBeamMatrix(new T.Vector3(cos(a)*54,608.5,sin(a)*54),new T.Vector3(cos(a)*93,614.5,sin(a)*93),1.7);
   if(arm)arms.push(arm);
  }
  vrSbInstanced(unitBox,new T.MeshStandardMaterial({color:0xffffff,roughness:.26,metalness:.74,envMapIntensity:1.25}),panels,false);
  vrSbInstanced(unitBox,matSteel,arms,false);
  vrSbInstanced(unitBox,new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}),edges,false);
  stat.solar=8;
 }

 /* ---------- external service elevators ---------- */
 {
  const rails=[],glowRails=[];
  vrSb.elevators=[];
  for(let i=0;i<4;i++){
   const a=TAU*i/4+.55;
   const rr=54.4,x=cos(a)*rr,z=sin(a)*rr;
   rails.push({x,y:250,z,w:1.35,h:700,d:1.35});
   glowRails.push({x:x+cos(a)*.95,y:250,z:z+sin(a)*.95,w:.24,h:690,d:.24});
   vrSb.elevators.push({a,rr,phase:i*1.9,speed:.16+i*.013,lo:22+i*14,hi:582-i*10});
  }
  vrSbInstanced(unitBox,matDark,rails,false);
  vrSbInstanced(unitBox,matCyan,glowRails,false);
  const podMesh=new T.InstancedMesh(unitBox,new T.MeshStandardMaterial({color:0xd8ecff,roughness:.28,metalness:.7,emissive:0x1b6dff,emissiveIntensity:.55}),4);
  const podGlow=new T.InstancedMesh(unitBox,matCyan,4);
  podMesh.frustumCulled=false;podGlow.frustumCulled=false;
  world.add(podMesh,podGlow);
  vrSb.elevatorPods={mesh:podMesh,glow:podGlow};
  stat.elevators=4;
 }

 /* ---------- maintenance drone swarm ---------- */
 {
  const count=22;
  const mesh=new T.InstancedMesh(new T.OctahedronGeometry(1.15,0),new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}),count);
  mesh.frustumCulled=false;
  const list=[],c=new T.Color();
  for(let i=0;i<count;i++){
   list.push({
    r:66+(i*37)%150,
    y:70+(i*53)%520,
    a:i*2.399,
    speed:(i%2?1:-1)*(.05+.03*(i%5)),
    bob:4+(i%4)*2,
    phase:i*.9,
    sc:.8+(i%3)*.35
   });
   mesh.setColorAt(i,c.set(i%3===0?VR_SB_COL.amber:i%3===1?VR_SB_COL.cyan:VR_SB_COL.violet));
  }
  mesh.instanceColor.needsUpdate=true;
  world.add(mesh);
  vrSb.drones={mesh,list};
  stat.drones=count;
 }

 /* ---------- crystal dust motes around the shaft ---------- */
 {
  const count=300,pos=new Float32Array(count*3),col=new Float32Array(count*3);
  const rnd=seeded(130799),c=new T.Color();
  for(let i=0;i<count;i++){
   const a=rnd()*TAU,r=60+rnd()*196,y=5+rnd()*612;
   pos[i*3]=cos(a)*r;pos[i*3+1]=y;pos[i*3+2]=sin(a)*r;
   const pick=rnd();
   c.set(pick<.52?0xbfe6ff:pick<.82?0xa878ff:0xffffff);
   col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  geo.setAttribute("color",new T.Float32BufferAttribute(col,3));
  const mat=new T.PointsMaterial({size:.58,vertexColors:true,transparent:true,opacity:.74,depthWrite:false,blending:T.AdditiveBlending,sizeAttenuation:true});
  const dust=new T.Points(geo,mat);
  dust.frustumCulled=false;
  world.add(dust);
  vrSb.dust=dust;
  stat.dust=count;
 }

 /* ---------- altitude holo-markers every 10 km ---------- */
 {
  const marks=[20,30,40,50,60,70];
  for(const km of marks){
   const targetY=(km*1000-VR_SKYBOUND.baseAltitude)/VR_SKYBOUND.metresPerAlt;
   let m=1;
   while(m<L&&R.tab[m].y<targetY)m++;
   m=clamp(m,20,L-20);
   if(R.tab[m].rad<72)continue;
   const side=(stat.markers%2)?1:-1;
   const tex=vrSkyboundSignTex("ALTITUDE "+km+" KM","ASCENT PROFILE · 6 ROTATIONS · 2 CORE TRANSITS",side>0?"#7dfcff":"#b58cff");
   const sign=new T.Mesh(new T.PlaneGeometry(10.2,1.43),new T.MeshBasicMaterial({map:tex,transparent:true,side:T.DoubleSide,toneMapped:false}));
   sign.position.copy(point(m,side*4.9,12.35));
   sign.rotation.y=-R.tab[m].h;
   world.add(sign);
   stat.markers++;
  }
 }

 /* ---------- emergency vessel glow lines ---------- */
 {
  vrSb.emergencyMat=new T.MeshBasicMaterial({color:0xff3b4e,toneMapped:false,transparent:true,opacity:0});
  vrSb.emergencyMeshes=[];
  const skip=s=>{
   const m=clamp(Math.round(s),0,L);
   return R.tab[m].rad<VR_SKYBOUND.towerRadius+2;
  };
  for(const side of [-1,1]){
   const m=vrSbSweep([[side*8.98,1.16],[side*9.05,1.34]],0,L,4,vrSb.emergencyMat,12,skip);
   m.visible=false;
   vrSb.emergencyMeshes.push(m);
  }
 }

 /* ---------- pulsing ceiling strips inside the core corridors ---------- */
 {
  vrSb.corePulseMat=new T.MeshBasicMaterial({color:VR_SB_COL.violet,toneMapped:false});
  for(const p of R.passages){
   for(const side of [-1,1]){
    vrSbSweep([[side*3.3,11.92],[side*3.75,11.84]],p.sIn-4,p.sOut+4,2,vrSb.corePulseMat,8,null);
   }
  }
 }

 /* ---------- cloud-sea storm flash sprite ---------- */
 {
  const tex=vrSkyboundTex("storm",()=>{
   const t=canvasTexture(256,256,(g,w,h)=>{
    const gr=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
    gr.addColorStop(0,"rgba(235,246,255,1)");
    gr.addColorStop(.24,"rgba(160,215,255,.72)");
    gr.addColorStop(.58,"rgba(90,150,255,.22)");
    gr.addColorStop(1,"rgba(0,0,0,0)");
    g.fillStyle=gr;g.fillRect(0,0,w,h);
   });
   return t;
  });
  const mat=new T.SpriteMaterial({map:tex,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,color:0xcfe8ff});
  const spr=new T.Sprite(mat);
  spr.position.set(190,-52,160);
  spr.scale.set(420,300,1);
  world.add(spr);
  vrSb.stormMat=mat;
 }

 vrSb.orbitalStat=stat;
}
