// Cabin dimensions: trim family, instrument colour, wheel diameter scale, rim flattening, binnacle offset.
const trim = [
 ['cabin','#ffcc22',1,1,0],['cabin','#ed3548',.98,.94,.02],['proto','#80dcff',.94,.83,.03],
 ['cabin','#b3ff58',1.02,1,-.02],['truck','#ff9633',1.08,1,.04],['truck','#ffc957',1.06,.99,.02],
 ['cabin','#fa5140',1.05,.98,-.01],['proto','#8de1ff',.92,.71,-.04],['cabin','#39f8ee',.93,.84,.025],
 ['cabin','#ff6081',1,.96,.015],['truck','#acec5b',.99,.96,-.02],['truck','#ff7944',1.07,.96,-.04],
 ['proto','#ffdb33',.98,.82,.015],['cabin','#f1b36d',.96,.97,-.035],['proto','#9c84ff',.96,.78,.035],
 ['proto','#61fdff',1,.68,.05],['cabin','#ff4747',.98,.95,.01],['proto','#ff9e49',.99,.8,.025],
 ['truck','#66cbff',1.02,.93,.005],['proto','#79d0ff',.96,.74,.045]
];
const crew=[['maya','07',0xffcb17],['dante','24',0xef2933],['elena','16',0x28ddee],['luca','91',0x427cff]];
export function tagDriver(car,index){
 const [name,bib,color]=crew[index];
 const plate=car.userData.car.plateTexture;
 const ctx=plate.image.getContext('2d');
 ctx.fillStyle='#10151c';ctx.fillRect(0,0,256,80);
 ctx.fillStyle='#'+color.toString(16).padStart(6,'0');ctx.fillRect(0,0,69,80);
 ctx.font='italic 900 43px sans-serif';ctx.fillStyle='#10151c';ctx.textAlign='center';ctx.fillText(bib,33,55,61);
 ctx.fillStyle='white';ctx.fillText(name.toUpperCase(),161,55,170);plate.needsUpdate=true;
}
export function makeCrew(T,index){
 const [name,number,color]=crew[index];
 const loader=new T.TextureLoader();
 function photo(path){const t=loader.load(path);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
 const face=photo(name+'-face.jpg');
 const mount=new T.Group(),pilot=new T.Group(),head=new T.Group(),rack=new T.Group();
 const material=(color,props={})=>new T.MeshStandardMaterial({color,roughness:.64,...props});
 const fabric=material(index===2?0xd5d9df:0x191b22),black=material(0x101219),accent=material(color);
 const strands=photo(name+'-face.jpg');
 strands.repeat.set(.135,.043);strands.offset.set([.417,.43,.44,.409][index],[.803,.834,.848,.832][index]);
 const hair=material(0xe1d6cc,{map:strands,roughness:.84});
 const skin=material([0xae7057,0x724734,0xd19676,0xa96e50][index]);
 const portrait=material(0xffffff,{map:face,roughness:.88,emissiveMap:face,emissive:0x999999,side:T.DoubleSide});
 function mesh(g,mat,parent,x,y,z){let m=new T.Mesh(g,mat);parent.add(m);m.position.set(x,y,z);return m}
 const ballGeo=new T.SphereGeometry(1,24,18);
 function ellipsoid(parent,mat,x,y,z,a,b,c){const m=mesh(ballGeo,mat,parent,x,y,z);m.scale.set(a,b,c);return m}
 mount.add(pilot);pilot.add(head,rack);
 // Landmarks in the 250-unit roster crop: brow axis, crown, chin, half-width, shoulder line.
 const [cx,top,chin,w,collar]=[[120,31,181,39,201],[126,25,177,40,184],[130,20,180,42,197],[120,22,175,41,190]][index];
 // Sweep horizontal sections from the nape around the face. Project the photo
 // from the front, keeping the features undistorted as the head turns.
 function sweep(parent,rows,isFace){
  const geo=new T.PlaneGeometry(1,1,72,rows.length-1),p=geo.attributes.position,uv=geo.attributes.uv;
  for(let i=0;i<p.count;i++){
   const [t,r,d,offset]=rows[Math.floor(i/73)],a=(uv.getX(i)-.5)*Math.PI*2;
   const x=Math.sin(a),f=Math.cos(a),front=Math.max(0,f);
   const nose=isFace?.019*Math.exp(-x*x*45-((t-.66)**2)*100)*front:0;
   let u,v;
   if(isFace){
    const edge=Math.min(1,r/.081);
    const span=w*edge*(1-Math.max(0,t-.59)*.61);
    // Shift from the hair centre to the jaw on the three-quarter portraits.
    const shift=[-3,-6,0,-1][index]*t;
    u=cx+shift-x*span;v=top+t*(chin-top);
   }else{u=cx-x*r*502;v=collar+t* (249-collar)}
   uv.setXY(i,u/250,1-v/250);
   p.setXYZ(i,x*r,isFace?.134-t*.248:-.125-t*.305,offset-d*f-nose);
  }
  geo.computeVertexNormals();geo.computeBoundingSphere();
  if(!isFace)return mesh(geo,portrait,parent,0,0,0);
  const front=[],back=[];
  for(let i=0;i<geo.index.count;i+=6){
   const column=(i/6)%72;
   const list=column>=18&&column<54?front:back;
   for(let n=0;n<6;n++)list.push(geo.index.getX(i+n));
  }
  geo.setIndex(front.concat(back));geo.addGroup(0,front.length,0);geo.addGroup(front.length,back.length,1);
  return mesh(geo,[portrait,hair],parent,0,0,0);
 }
 sweep(head,[[0,.002,.004,.028],[.03,.043,.054,.022],[.09,.071,.085,.018],[.17,.086,.099,.014],[.27,.091,.106,.011],[.4,.089,.109,.008],[.49,.086,.108,.007],[.54,.085,.104,.006],[.59,.084,.105,.004],[.65,.082,.103,0],[.68,.081,.101,-.002],[.7,.08,.1,-.003],[.78,.076,.095,-.006],[.86,.071,.08,-.017],[.94,.053,.05,-.044],[.99,.029,.027,-.062],[1,.002,.003,-.072]],true);
 ellipsoid(head,hair,0,.028,.045,.088,.099,.082);
 if(index===0||index===2){
  ellipsoid(head,hair,0,.061,.12,.044,.058,.047);
  ellipsoid(head,hair,0,-.049,.143,.04,.133,.043).rotation.x=-.18;
 }
 if(index===3){
  const curls=new T.SphereGeometry(1,48,32),vertices=curls.attributes.position;
  for(let i=0;i<vertices.count;i++){
   const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i);
   const wave=1+.045*Math.sin(13*x+4*z)*Math.cos(9*z+4*y)+.024*Math.sin(22*y-13*x);
   vertices.setXYZ(i,x*wave,y*wave,z*wave);
  }
  curls.computeVertexNormals();
  mesh(curls,hair,head,0,.086,.014).scale.set(.094,.058,.109);
 }
 ellipsoid(pilot,skin,0,-.115,.011,.054,.089,.06);
 ellipsoid(pilot,fabric,0,-.158,.018,.074,.044,.079);
 sweep(pilot,[[0,.078,.083,.024],[.12,.16,.095,.027],[.22,.212,.109,.033],[.54,.205,.132,.04],[1,.17,.117,.065]],false);
 ellipsoid(pilot,fabric,0,-.48,.068,.174,.143,.119);
 rack.position.set(0,-.28,-.49);rack.rotation.x=-.27;
 const rim=mesh(new T.TorusGeometry(.161,.015,8,36),black,rack,0,0,0);
 const joints=[];
 for(const side of [-1,1]){
  ellipsoid(head,skin,side*.084,-.018,.003,.011,.024,.014);
  ellipsoid(pilot,fabric,side*.196,-.311,-.036,.061,.159,.068).rotation.x=.59;
  ellipsoid(pilot,accent,side*.196,-.212,.025,.046,.035,.061);
  const arm=ellipsoid(pilot,fabric,0,0,0,.052,.052,.15);
  const glove=ellipsoid(rack,black,side*.153,.018,0,.045,.058,.052);
  ellipsoid(rack,accent,side*.16,.018,.035,.031,.012,.015);
  ellipsoid(pilot,fabric,side*.105,-.51,-.174,.09,.09,.274);
  joints.push({arm,glove,elbow:new T.Vector3(side*.21,-.421,-.123)});
 }
 const v=new T.Vector3(),forward=new T.Vector3(0,0,1);
 function pose(angle,load){
  mount.rotation.copy(seat.source.body.rotation);
  head.rotation.y=angle*.25;head.rotation.z=load*.57;
  rack.rotation.z=angle;rack.updateMatrix();
  for(const {arm,glove,elbow} of joints){
   v.copy(glove.position).applyMatrix4(rack.matrix);
   arm.position.lerpVectors(elbow,v,.5);arm.scale.z=elbow.distanceTo(v)*.63;
   arm.quaternion.setFromUnitVectors(forward,v.sub(elbow).normalize());
  }
 }
 function seat(car,spec,id){
  const {gtSeat,chassis}=car.userData.car;
  const kit=spec.kit||{cabinH:1.28*spec.height,cabinW:.78,cabinZ0:-.48,cabinZ1:.92};
  const single=[7,14,15,19].includes(id),open=[7,11,13].includes(id);
  if(gtSeat){
   pilot.position.copy(gtSeat.eye);
   rack.position.copy(gtSeat.hub).sub(pilot.position);
  }else{
   pilot.position.set(single?0:-kit.cabinW*.44,kit.cabinH-(open?.018:.18),kit.cabinZ0+(kit.cabinZ1-kit.cabinZ0)*.48);
   rack.position.set(0,-.264,-Math.min(.48,(kit.cabinZ1-kit.cabinZ0)*.42));
  }
  rim.visible=!gtSeat;
  seat.source=car.userData.car;
  chassis.add(mount);pose(0,0);
 }
 return {seat,pose,eye:pilot.position,build:(renderer,spec,id)=>buildCabin(T,renderer,spec,id,photo,name,number,color,seat.source)};
}
// Reuse the installed model, including its reshaped dash, vents, door panels,
// console and painted hood. Exclude the roof/headliner for an unobstructed view.
function addGTInterior(T,root,source,tint){
 const {gtSeat,body,paint}=source;
 const dash=new T.Group();root.add(dash);
 const tones={trim:0x42454a,interior_dark:0x22242a,interior_light:0x514844,
  leather:0x29282b,plastic_gray:0x444649,carbon_fibre_trim:0x343940,metal:0x999fa3,
  chrome:0xaaaeb4,carpet:0x161619,body:paint.color,wipers:0x131416,yellow_trim:tint};
 for(const {name,mesh} of gtSeat.panels){
  if(!(name in tones))continue;
  const g=mesh.geometry,pos=g.attributes.position,indices=[];
  for(let i=0;i<g.index.count;i+=3){
   const a=g.index.getX(i),b=g.index.getX(i+1),c=g.index.getX(i+2);
   const y=pos.getY(a),z=pos.getZ(a);
   if(y<.22||z>.07||(y>1.01+gtSeat.rise&&Math.abs(pos.getX(a))<.22))continue;
   indices.push(a,b,c);
  }
  if(!indices.length)continue;
  const panel=new T.BufferGeometry();panel.setIndex(indices);
  // Expand the windshield above the scuttle, with no cuts through pillar triangles.
  const points=pos.clone(),base=.91+gtSeat.rise*.35;
  for(let i=0;i<points.count;i++){
   const delta=Math.max(0,pos.getY(i)-base);
   points.setY(i,pos.getY(i)+delta*(Math.abs(pos.getX(i))>.50?3.35:.65));
   const left=Math.max(0,-pos.getX(i)-.41);
   points.setX(i,pos.getX(i)-left*.91);
  }
  panel.setAttribute('position',points);panel.setAttribute('normal',g.attributes.normal);
  const mat=new T.MeshStandardMaterial({color:tones[name],roughness:name==='body'?.28:.63,side:T.DoubleSide});
  const m=new T.Mesh(panel,mat);dash.add(m);
 }
 dash.scale.set(body.scale.x*1.11,1.30,body.scale.z);
 dash.position.set(-gtSeat.eye.x*1.11,-1.30*(1.205+gtSeat.rise*.31),-gtSeat.eye.z);
 const sky=new T.HemisphereLight(0xddeaff,0x9290a6,1.7),sun=new T.DirectionalLight(0xffebdc,1.9);
 sun.position.set(2,4,-1);root.add(sky,sun);
 return exposure=>{sky.intensity=exposure*1.7;sun.intensity=exposure*1.9};
}
function buildCabin(T,renderer,spec,id,photo,name,number,color,source){
 const [family,tint,diameter,flat,lift]=trim[id]||trim[0];
 const scene=new T.Scene(),eye=new T.PerspectiveCamera(90,1,.05,8),root=new T.Group();scene.add(root);
 const rear=new T.PerspectiveCamera(24,4,.33,510),buffer=new T.WebGLRenderTarget(448,112);
 const ink=new T.Color(tint),fabric=new T.Color(color);
 const kit=spec.kit,gt=source.gtSeat,open=!gt&&[7,11,13].includes(id);
 const lightGT=gt?addGTInterior(T,root,source,tint):null;
 const narrow=family==='proto',truck=family==='truck';
 let aspect=0,lastMirror=-10,lastDash='',lastFrame=0,roll=0,surge=0;
 const basic=opts=>new T.MeshBasicMaterial({toneMapped:false,...opts});
 function part(g,m,z){const obj=new T.Mesh(g,m);obj.position.z=-z;root.add(obj);return obj}
 function panel(w,h,x,y,d,m){const a=part(new T.PlaneGeometry(w*d,h*d),m,d);a.position.set(x*d,y*d,-d);return a}
 // Slightly blue laminated windshield with grazing-angle reflections.
 const glass=panel(2.1,2.1,0,0,3,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{lean:{value:0},light:{value:1}},vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 v;uniform float lean,light;void main(){float edge=pow(abs(v.x-.5)*2.,5.);float gleam=pow(max(0.,cos(10.*v.x+3.*v.y+lean)),12.);float dash=exp(-abs(v.y-.29+.08*pow(v.x-.5,2.))*140.);gl_FragColor=vec4(.50,.69,.78,(.023+.085*edge+.055*gleam+.14*dash)*light);}`}));glass.visible=!open;
 // Add the open cars’ exposed hardware, rather than a closed windshield frame.
 const hardware=new T.Group();root.add(hardware);
 if(open){
  const rubber=basic({color:0x13161c}),paint=basic({color:source.paint.color});
  function rail(path,r,mat){
   const curve=new T.CatmullRomCurve3(path.map(([x,y])=>new T.Vector3(x*1.6,y*1.6,-1.6)));
   hardware.add(new T.Mesh(new T.TubeGeometry(curve,40,r,10),mat));
  }
  if(id===11){
   for(const s of [-1,1]){
    rail([[s*.72,-.56],[s*.85,.24],[s*.96,.96]],.061,rubber);
    rail([[s*.72,-.56],[s*.85,.24],[s*.96,.96]],.043,paint);
   }
   rail([[-1,.91],[0,.97],[1,.91]],.066,rubber);
  }else if(id===13){
   rail([[-.96,-.56],[-.85,.65],[-.65,.78],[0,.82],[.65,.78],[.85,.65],[.96,-.56]],.028,rubber);
  }else{
   const light=new T.DirectionalLight(0xdce8ff,2.2);light.position.set(-2,4,1);
   hardware.add(light,new T.HemisphereLight(0xffffff,0x7e8090,1));
   const tread=new T.MeshStandardMaterial({color:0x24252a,roughness:.71});
   for(const s of [-1,1]){
    const tire=new T.Mesh(new T.CylinderGeometry(.34,.34,.36,40),tread);
    tire.rotation.z=Math.PI/2;tire.position.set(s*1.06,-.83,-1.85);hardware.add(tire);
    rail([[s*.19,-.54],[s*.52,-.43],[s*.54,-.409]],.023,paint);
   }
  }
 }
 const dashG=new T.PlaneGeometry(1,1,80,58),dashM=basic({map:gt?null:photo(family+'.webp'),alphaTest:.42,side:T.DoubleSide});
 const dash=part(dashG,dashM,0);
 const edge=family==='cabin'?.58:family==='truck'?.51:.49;
 dash.visible=!gt;
 const horizon=-.455+lift*.7;
 const breadth=kit?kit.cabinW/(kit.cabinH-kit.cabinBase):1;
 const span=1.075+Math.min(.14,breadth*.055);
 const seatOffset=[7,14,15,19].includes(id)?0:.052;
 function shape(){
  const pos=dashG.attributes.position,uv=dashG.attributes.uv;
  for(let i=0;i<pos.count;i++){
   const f=uv.getX(i)*2-1,t=1-uv.getY(i),depth=1.32-.42*f*f-.35*Math.max(0,t-edge);
   let y=t<edge?horizon+(edge-t)/edge*1.49:horizon-(t-edge)/(1-edge)*(.72+lift);
   if(open&&t<edge)y=horizon+.006;
   y-=Math.pow(Math.abs(f),2)*(truck?.05:narrow?.15:.09);
   if(!open&&t<edge)y+=(edge-t)*.32;
   pos.setXYZ(i,(f*span+seatOffset)*aspect*depth,y*depth,-depth);
  }
  pos.needsUpdate=true;dashG.computeBoundingSphere();
 }
 const lcd=document.createElement('canvas');lcd.width=768;lcd.height=224;const c=lcd.getContext('2d');
 const display=new T.CanvasTexture(lcd);display.colorSpace=T.SRGBColorSpace;
 const dial=panel(.389,.113,0,horizon-.135,.285,basic({map:display,transparent:true}));
 function instruments(spd,gear,nos){
  const key=`${spd}-${gear}-${nos}`;if(key===lastDash)return;lastDash=key;
  c.clearRect(0,0,768,224);c.fillStyle='#080c13';c.beginPath();c.roundRect(0,0,768,224,38);c.fill();
  c.strokeStyle=tint;c.lineWidth=6;c.stroke();c.fillStyle='white';c.textAlign='center';
  c.font='italic bold 105px sans-serif';c.fillText(spd,374,143);
  c.font='bold 32px sans-serif';c.fillStyle=tint;c.fillText('KM/H',533,137);c.fillText(name.toUpperCase()+'  '+number,133,132);
  c.font='bold 84px sans-serif';c.fillText(gear,670,132);
  c.font='bold 28px sans-serif';c.fillStyle='#bdcbd9';c.fillText(spec.name,384,193);
  for(let j=0;j<30;j++){c.fillStyle=j/30<spd/(spec.speed*3.6)?(j>24?'#ff3822':tint):'#28323a';c.fillRect(42+j*23,18,18,15)}
  c.fillStyle='#64e9fc';c.fillRect(63,167,nos*1.4,8);display.needsUpdate=true;
 }
 // Deform the photographed grip over a raised rim, hub, knuckles and forearms.
 // The sleeves progressively anchor to the driver's elbows instead of rotating as a rigid image.
 const wheelGeo=new T.PlaneGeometry(1,1,110,110),wp=wheelGeo.attributes.position,uv=wheelGeo.attributes.uv;
 const grip=photo('grip.webp');
 const wheelMat=new T.ShaderMaterial({uniforms:{grip:{value:grip},suit:{value:fabric},light:{value:1},trim:{value:ink}},side:T.DoubleSide,vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform sampler2D grip;uniform vec3 suit,trim;uniform float light;varying vec2 v;void main(){vec4 col=texture2D(grip,v);if(col.a<.46)discard;float gold=smoothstep(.035,.17,min(col.r,col.g)-col.b);col.rgb=mix(col.rgb,(v.y>.76?trim:suit)*col.r,gold);gl_FragColor=vec4(col.rgb*light,1.);
 #include <colorspace_fragment>
 }`});
 const wheel=part(wheelGeo,wheelMat,0);wheel.frustumCulled=false;
 const points=[];
 for(let i=0;i<wp.count;i++){
  const x=uv.getX(i)-.5,y=uv.getY(i)-.497,r=Math.hypot(x,y);
  const arm=Math.abs(x)>.28&&y<-.085,anchor=arm?Math.min(1,(-y-.085)*3.3):0;
  const depth=.55-.053*Math.exp(-Math.pow((r-.316)/.036,2))-.034*Math.exp(-r*r*58)-.055*anchor;
  points.push({x,y,anchor,depth});
 }
 function steer(a){
  const radius=Math.min(.392*diameter,aspect*.46),cy=-.838+lift*.65;
  const sn=Math.sin(a),cs=Math.cos(a);
  for(let i=0;i<points.length;i++){
   const {x,y,anchor,depth:d}=points[i],b=1-anchor;
   const shapeY=flat+(1-flat)*.26;
   const rimY=id===7||id===15?y*(1-.36*Math.min(1,Math.abs(y)/.29)):y*shapeY;
   const u=(x*cs-rimY*sn)*b+x*anchor,v=(x*sn+rimY*cs)*b+(y-.28)*anchor;
   wp.setXYZ(i,u*radius*2.88*d,(cy+v*radius*2.88)*d,-d);
  }
  wp.needsUpdate=true;
 }
 const mirrorFrame=panel(.77,.213,0,0,.68,basic({color:0x11141a}));
 const post=panel(.043,.24,0,0,.7,basic({color:0x13161c}));
 const rearView=panel(.732,.183,0,0,.67,basic({map:buffer.texture,color:0xddeaff}));
 for(const m of [mirrorFrame,rearView]){
  const w=m.geometry.parameters.width/2,h=m.geometry.parameters.height/2,r=.017;
  const outline=new T.Shape();outline.moveTo(-w+r,-h);outline.lineTo(w-r,-h);outline.quadraticCurveTo(w,-h,w,-h+r);outline.lineTo(w,h-r);outline.quadraticCurveTo(w,h,w-r,h);outline.lineTo(-w+r,h);outline.quadraticCurveTo(-w,h,-w,h-r);outline.lineTo(-w,-h+r);outline.quadraticCurveTo(-w,-h,-w+r,-h);
  m.geometry.dispose();m.geometry=new T.ShapeGeometry(outline);const uv=m.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,.5+uv.getX(i)/(2*w),.5+uv.getY(i)/(2*h));
 }
 rearView.geometry.scale(-1,1,1);rearView.material.side=T.DoubleSide;
 function layout(ratio){
  aspect=ratio;hardware.scale.x=aspect;eye.aspect=aspect;eye.updateProjectionMatrix();shape();glass.scale.x=aspect;
  const small=innerWidth<590,scale=Math.min(.78,aspect*(small?.93:.69)),cx=0,cy=small?Math.min(.63,1-185/innerHeight):.858;
  post.visible=!open;
  for(const m of [mirrorFrame,rearView,post]){m.position.x=-cx*m.position.z;m.position.y=-(m===post?(cy+1)/2:cy)*m.position.z;m.scale.set(scale,m===post?(1-cy)/.22:scale,1)}
  dial.scale.x=Math.min(1,aspect*1.24);
  dial.position.y=.285*(aspect<.76?-.608:-.838+lift*.65+.243*diameter*flat);
 }
 return function draw(world,cam,data,gear,night,time,low){
  if(aspect!==cam.aspect||lastFrame===0)layout(cam.aspect);
  const dt=Math.min(.05,Math.max(0,time-lastFrame));lastFrame=time;
  const k=1-Math.exp(-dt*11);roll+=((data.bodyRoll||0)-roll)*k;surge+=((data.loadPitch||0)-surge)*k;
  root.rotation.z=roll*.18;root.position.x=roll*.19;root.position.y=surge*.44;
  steer(-data.steering*(.78-.22*Math.min(1,Math.abs(data.v)/spec.speed)));
  instruments(Math.round(Math.abs(data.v)*3.6),data.v<-.4?'R':gear,Math.round(data.nitro));
  const exposure=.95-night*.57+(data.boost?.13:0);
  lightGT?.(exposure);
  dashM.color.setRGB(exposure*.91,exposure*.95,exposure);
  wheelMat.uniforms.light.value=exposure;glass.material.uniforms.lean.value=data.steering*.58;glass.material.uniforms.light.value=exposure;
  if(time-lastMirror>(low?.16:.067)||time<lastMirror){
   lastMirror=time;rear.position.copy(cam.position);rear.quaternion.copy(cam.quaternion);rear.rotateY(Math.PI);rear.rotateX(-.075);
   const shadows=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;
   renderer.setRenderTarget(buffer);renderer.render(world,rear);renderer.setRenderTarget(null);renderer.shadowMap.autoUpdate=shadows;
  }
  const auto=renderer.autoClear;renderer.autoClear=false;renderer.clearDepth();renderer.render(scene,eye);renderer.autoClear=auto;
 };
}
