/* ======================= KIT VEHICLES (4.0) ======================= */

/* Five additional body archetypes. Each kit is lofted from the same shape
   function so panels join without seams, then dressed with archetype-specific
   hardware (wings, light bars, beds, halo, spare wheel …). */

function makeKitCar(index,color,detailed=false){
 const carSpec=vehicles[index];
 const kit=carSpec.kit;

 const root=new T.Group();
 const body=new T.Group();
 const chassis=new T.Group();

 root.add(chassis);
 chassis.add(body);

 const paint=paintMaterial(color);
 const black=material.black;
 const carbon=material.carbon;
 const glass=material.glass;

 glass.side=T.DoubleSide;
 carbon.side=T.DoubleSide;
 black.side=T.DoubleSide;

 paint.roughness=.2;
 paint.metalness=.62;
 paint.clearcoat=1;
 paint.clearcoatRoughness=.09;
 paint.envMapIntensity=1.5;

 const L=kit.halfLen;
 const detailSteps=detailed?72:32;
 const arcSteps=detailed?22:12;

 const ease=t=>{
  t=clamp(t,0,1);
  return t*t*(3-2*t);
 };

 function shape(z){
  const u=(z+L)/(2*L);
  const nose=Math.pow(clamp((.32-u)/.32,0,1),1.55);
  const tail=Math.pow(clamp((u-.70)/.30,0,1),1.7);

  const w=kit.halfW*(1-kit.noseTaper*nose-kit.tailTaper*tail);
  const top=kit.bodyTop-kit.noseDrop*nose-kit.tailDrop*tail;

  const arch=Math.abs(Math.abs(z)-kit.wheelZ);
  const r=kit.wheelR*1.24;
  const bottom=arch<r?
   kit.ride+Math.sqrt(max(0,r*r-arch*arch))*.92:
   kit.ride;

  return{
   w,top,bottom,
   shoulder:top-kit.crown*(1-.35*nose-.25*tail)
  };
 }

 function surface(rows,cols,fn,mat,reverse=false){
  const positions=[];
  const uv=[];
  const indices=[];

  for(let i=0;i<=rows;i++){
   for(let j=0;j<=cols;j++){
    const p=fn(i/rows,j/cols);
    positions.push(p[0],p[1],p[2]);
    uv.push(j/cols,i/rows);

    if(i<rows&&j<cols){
     const a=i*(cols+1)+j;
     const b=a+1;
     const c=a+cols+1;
     const d=c+1;

     if(reverse)indices.push(a,c,b,b,c,d);
     else indices.push(a,b,c,b,d,c);
    }
   }
  }

  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  mat.side=T.DoubleSide;

  return addMesh(body,geometry,mat);
 }

 // Main upper body.
 surface(
  detailSteps,arcSteps,
  (u,v)=>{
   const z=-L+2*L*u;
   const p=shape(z);
   const t=v*2-1;
   const a=Math.abs(t);

   const y=p.top-(p.top-p.shoulder)*Math.pow(a,2.1);

   return[t*p.w,y,z];
  },
  paint,true
 );

 // Sides with wheel openings.
 for(const side of [-1,1]){
  surface(
   detailSteps,10,
   (u,v)=>{
    const z=-L+2*L*u;
    const p=shape(z);
    const high=p.shoulder-.01;
    const low=Math.min(p.bottom,high-.01);

    const x=side*(p.w+.02*Math.sin(v*PI)-.045*v);

    return[x,high+(low-high)*v,z];
   },
   paint,
   side<0
  );

  // Arch lips.
  for(const axle of [-1,1]){
   const path=[];

   for(let k=0;k<=26;k++){
    const a=PI*k/26;
    const z=axle*kit.wheelZ+kit.wheelR*1.22*Math.cos(a);
    const p=shape(z);

    path.push(new T.Vector3(
     side*(p.w-.02),
     kit.ride+kit.wheelR*1.22*Math.sin(a),
     z
    ));
   }

   addMesh(
    body,
    new T.TubeGeometry(
     new T.CatmullRomCurve3(path),
     detailed?26:12,.018,6,false
    ),
    paint
   );
  }

  // Sill.
  box(
   body,carbon,
   side*(kit.halfW-.02),kit.ride+.03,0,
   .11,.08,(2*L-.9)
  );
 }

 // Nose and tail fascia.
 for(const end of [-1,1]){
  surface(
   14,26,
   (u,v)=>{
    const t=v*2-1;
    const z=end*L;
    const p=shape(z);
    const high=p.top-(p.top-p.shoulder)*Math.pow(Math.abs(t),2.1);

    return[
     t*p.w*(1-.06*u),
     high*(1-u)+p.bottom*u,
     z+end*.05*Math.sin(u*PI)*(1-t*t)
    ];
   },
   paint,
   end>0
  );
 }

 // Cabin.
 function cabin(u,v){
  const z=lerp(kit.cabinZ0,kit.cabinZ1,u);
  const t=v*2-1;
  const a=Math.abs(t);

  const rise=ease(clamp(u/kit.cabinRise,0,1));
  const fall=ease(clamp((1-u)/kit.cabinFall,0,1));
  const env=Math.min(rise,fall);

  const base=kit.cabinBase;
  const top=base+(kit.cabinH-base)*env;
  const y=top-(.05+.09*env)*Math.pow(a,2.6);

  return[t*kit.cabinW*(1-.08*env),y,z];
 }

 surface(detailed?40:20,detailed?24:12,cabin,glass,true);

 // Painted roof skin.
 surface(
  14,14,
  (u,v)=>{
   const p=cabin(
    kit.cabinRise*.92+u*(1-kit.cabinRise*.92-kit.cabinFall*.92),
    .07+v*.86
   );
   return[p[0],p[1]+.016,p[2]];
  },
  kit.roofCarbon?carbon:paint,
  true
 );

 // Lamps.
 for(const side of [-1,1]){
  box(
   body,material.head,
   side*kit.halfW*.62,kit.bodyTop-kit.noseDrop-.09,-L-.03,
   kit.halfW*.46,.09,.06
  );

  box(
   body,material.red,
   side*kit.halfW*.6,kit.bodyTop-kit.tailDrop-.12,L+.03,
   kit.halfW*.5,.1,.06
  );
 }

 // Grille and splitter.
 box(body,carbon,0,kit.ride+.02,-L-.02,kit.halfW*1.8,.06,.22);
 panel(body,[
  [-kit.halfW*.5,kit.ride+.06,-L-.05],
  [kit.halfW*.5,kit.ride+.06,-L-.05],
  [kit.halfW*.42,kit.bodyTop-kit.noseDrop-.16,-L-.05],
  [-kit.halfW*.42,kit.bodyTop-kit.noseDrop-.16,-L-.05]
 ],black);

 box(body,carbon,0,kit.ride+.03,L-.02,kit.halfW*1.7,.1,.26);

 /* ---- Archetype hardware ---- */

 if(kit.kind==="muscle"){
  // Hood scoop.
  box(body,carbon,0,kit.bodyTop+.05,-L*.52,kit.halfW*.56,.12,.86);

  const scoopLip=box(
   body,paint,0,kit.bodyTop+.1,-L*.52-.42,
   kit.halfW*.58,.08,.1
  );
  scoopLip.rotation.x=.35;

  // Side pipes.
  for(const side of [-1,1]){
   const pipe=cylinder(
    body,material.rim,
    side*(kit.halfW+.03),kit.ride+.09,0,
    .075,.075,1.9,14
   );
   pipe.rotation.x=PI/2;
  }

  // Ducktail.
  const duck=box(
   body,paint,0,kit.bodyTop+.07,L-.16,
   kit.halfW*1.86,.06,.3
  );
  duck.rotation.x=-.26;

  // Rear louvre panel.
  panel(body,[
   [-kit.halfW*.62,kit.bodyTop-.02,L-.02],
   [kit.halfW*.62,kit.bodyTop-.02,L-.02],
   [kit.halfW*.56,kit.bodyTop-kit.tailDrop-.06,L+.04],
   [-kit.halfW*.56,kit.bodyTop-kit.tailDrop-.06,L+.04]
  ],black);
 }else if(kit.kind==="offroad"){
  // Bull bar.
  box(body,carbon,0,kit.ride+.42,-L-.1,kit.halfW*1.5,.07,.07);
  box(body,carbon,0,kit.ride+.2,-L-.1,kit.halfW*1.5,.07,.07);

  for(const side of [-1,1]){
   box(body,carbon,side*kit.halfW*.5,kit.ride+.3,-L-.1,.07,.4,.07);
  }

  // Skid plate.
  const skid=box(body,material.rim,0,kit.ride+.05,-L+.16,kit.halfW*1.3,.03,.5);
  skid.rotation.x=-.22;

  // Roof rack and light bar.
  box(
   body,carbon,0,kit.cabinH+.03,(kit.cabinZ0+kit.cabinZ1)*.5,
   kit.cabinW*1.5,.04,(kit.cabinZ1-kit.cabinZ0)*.62
  );

  box(body,carbon,0,kit.cabinH+.1,kit.cabinZ0+.16,kit.cabinW*1.5,.07,.1);

  for(let i=-2;i<=2;i++){
   box(
    body,material.head,
    i*kit.cabinW*.28,kit.cabinH+.1,kit.cabinZ0+.1,
    kit.cabinW*.2,.06,.04
   );
  }

  // Spare wheel on the tailgate.
  const spare=cylinder(
   body,material.tire,0,kit.bodyTop-.05,L+.16,
   kit.wheelR,kit.wheelR,.26,20
  );
  spare.rotation.x=PI/2;

  const hub=cylinder(
   body,material.rim,0,kit.bodyTop-.05,L+.3,
   kit.wheelR*.55,kit.wheelR*.55,.04,16
  );
  hub.rotation.x=PI/2;
 }else if(kit.kind==="formula"){
  // Front wing.
  box(body,carbon,0,kit.ride+.05,-L-.14,kit.halfW*2.3,.035,.36);

  for(const side of [-1,1]){
   box(body,paint,side*kit.halfW*1.15,kit.ride+.12,-L-.14,.03,.2,.4);
  }

  // Rear wing.
  const wing=box(body,carbon,0,kit.bodyTop+.46,L-.02,kit.halfW*2.2,.05,.36);
  wing.rotation.x=-.14;

  for(const side of [-1,1]){
   box(body,carbon,side*kit.halfW*.34,kit.bodyTop+.24,L-.02,.05,.44,.2);
   box(body,paint,side*kit.halfW*1.1,kit.bodyTop+.46,L-.02,.03,.26,.4);
  }

  // Side pods.
  for(const side of [-1,1]){
   box(
    body,paint,side*(kit.halfW+.2),kit.bodyTop-.2,.15,
    .34,.26,1.3
   );
  }

  // Halo.
  const halo=addMesh(
   body,
   new T.TorusGeometry(.3,.032,6,18,PI),
   carbon,0,kit.cabinH-.16,(kit.cabinZ0+kit.cabinZ1)*.5-.05
  );
  halo.rotation.x=-.35;

  // Driver helmet.
  addMesh(
   body,
   new T.SphereGeometry(.17,14,10),
   material.white,0,kit.cabinH-.05,(kit.cabinZ0+kit.cabinZ1)*.5+.05
  );
 }else if(kit.kind==="hatch"){
  // Roof spoiler.
  const spoiler=box(
   body,carbon,0,kit.cabinH+.03,kit.cabinZ1-.06,
   kit.cabinW*1.7,.04,.34
  );
  spoiler.rotation.x=-.2;

  // Roof rails.
  for(const side of [-1,1]){
   box(
    body,carbon,side*kit.cabinW*.62,kit.cabinH+.03,
    (kit.cabinZ0+kit.cabinZ1)*.5,
    .04,.04,(kit.cabinZ1-kit.cabinZ0)*.5
   );
  }
 }else if(kit.kind==="pickup"){
  const bedZ=(kit.cabinZ1+L)*.5;
  const bedLen=L-kit.cabinZ1-.22;

  // Bed walls and floor.
  box(body,carbon,0,kit.bodyTop-.14,bedZ,kit.halfW*1.7,.04,bedLen);

  for(const side of [-1,1]){
   box(
    body,paint,side*kit.halfW*.86,kit.bodyTop-.02,bedZ,
    .1,.3,bedLen
   );
  }

  box(body,paint,0,kit.bodyTop-.02,L-.16,kit.halfW*1.82,.3,.1);

  // Roll bar.
  for(const side of [-1,1]){
   box(body,carbon,side*kit.halfW*.72,kit.cabinH-.22,kit.cabinZ1+.12,.08,.5,.08);
  }
  box(body,carbon,0,kit.cabinH+.02,kit.cabinZ1+.12,kit.halfW*1.5,.08,.08);

  // Tow hooks.
  for(const side of [-1,1]){
   box(body,material.orange,side*kit.halfW*.5,kit.ride+.14,-L-.08,.08,.08,.1);
  }
 }else if(kit.kind==="hyper"){
  // Long tail fin.
  panel(body,[
   [0,kit.bodyTop+.02,L*.35],
   [0,kit.bodyTop+.36,L*.86],
   [0,kit.bodyTop+.02,L*.96]
  ],carbon);

  // Active wing.
  const wing=box(body,carbon,0,kit.bodyTop+.34,L-.06,kit.halfW*2.1,.045,.4);
  wing.rotation.x=-.16;

  for(const side of [-1,1]){
   box(body,carbon,side*kit.halfW*.5,kit.bodyTop+.18,L-.06,.05,.34,.16);
   box(body,paint,side*kit.halfW*1.06,kit.bodyTop+.34,L-.06,.03,.22,.44);
  }

  // Front canards.
  for(const side of [-1,1]){
   const canard=box(
    body,carbon,side*kit.halfW*.92,kit.ride+.2,-L+.3,
    .2,.03,.3
   );
   canard.rotation.z=side*.25;
  }

  // Roof scoop.
  box(body,carbon,0,kit.cabinH+.03,(kit.cabinZ0+kit.cabinZ1)*.5,kit.cabinW*.4,.07,.5);
 }

 mergeParts(body);

 /* ---- Wheels ---- */

 const wheels=[];
 const wheelScale=kit.wheelR/.36;

 for(const s of [-1,1]){
  for(const axle of [-1,1]){
   const pivot=new T.Group();

   pivot.position.set(
    s*(kit.track||kit.halfW)*.99,
    kit.wheelR,
    axle*kit.wheelZ
   );

   const wheel=buildWheel(s,detailed);
   wheel.scale.setScalar(wheelScale);
   pivot.add(wheel);

   if(detailed){
    const caliper=box(
     pivot,material.caliper,
     s*.184*wheelScale,.014,.133*wheelScale,
     .035,.19*wheelScale,.056
    );
    caliper.castShadow=true;
   }

   chassis.add(pivot);
   wheels.push({pivot,wheel,front:axle===-1});
  }
 }

 const contact=addMesh(
  root,
  new T.PlaneGeometry(3.4,6.1*carSpec.length),
  contactMat,0,.013,0
 );
 contact.rotation.x=-PI/2;

 const lights=[];
 const flames=[];

 if(detailed){
  for(const s of [-1,1]){
   const tailMat=new T.SpriteMaterial({
    map:glowTexture,
    color:0xff1545,
    transparent:true,
    opacity:.47,
    blending:T.AdditiveBlending,
    depthWrite:false
   });

   const lamp=new T.Sprite(tailMat);
   lamp.position.set(s*kit.halfW*.6,kit.bodyTop-kit.tailDrop-.1,L+.08);
   lamp.scale.set(.78,.39,1);
   chassis.add(lamp);
   lights.push(lamp);

   const flameGroup=new T.Group();
   flameGroup.position.set(s*kit.halfW*.45,kit.ride+.1,L+.12);

   const flame=addMesh(
    flameGroup,
    new T.ConeGeometry(.089,.85,12),
    new T.MeshBasicMaterial({
     color:0x10caff,
     transparent:true,
     opacity:.87,
     blending:T.AdditiveBlending,
     depthWrite:false
    }),0,0,.425
   );
   flame.rotation.x=PI/2;

   const inner=addMesh(
    flameGroup,
    new T.ConeGeometry(.055,.59,12),
    material.white,0,0,.295
   );
   inner.rotation.x=PI/2;

   const halo=new T.Sprite(new T.SpriteMaterial({
    map:glowTexture,color:0x00dfff,
    blending:T.AdditiveBlending,
    transparent:true,depthWrite:false
   }));
   halo.scale.set(.9,.9,1);
   flameGroup.add(halo);
   flameGroup.visible=false;

   chassis.add(flameGroup);
   flames.push(flameGroup);
  }
 }

 const plateTexture=canvasTexture(256,80,(g,w,h)=>{
  g.fillStyle="#e3eaf1";
  g.fillRect(0,0,w,h);
  g.fillStyle="#10213c";
  g.font="900 46px Arial";
  g.textAlign="center";
  g.fillText("VOLT",128,56);
 });

 const plateMat=new T.MeshBasicMaterial({map:plateTexture});
 addMesh(
  body,new T.PlaneGeometry(.405,.127),
  plateMat,0,kit.ride+.28,L+.055
 );

 root.userData.car={
  paint,body,chassis,wheels,lights,flames,
  index,contact,plateMat,plateTexture
 };

 return root;
}
