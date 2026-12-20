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
 const pilot=new T.Group(),head=new T.Group(),rack=new T.Group();
 const material=(color,props={})=>new T.MeshStandardMaterial({color,roughness:.64,...props});
 const fabric=material(index===2?0xd5d9df:0x191b22),black=material(0x101219),accent=material(color),shell=new T.MeshPhysicalMaterial({color,roughness:.28,clearcoat:.8});
 function mesh(g,mat,parent,x,y,z){let m=new T.Mesh(g,mat);parent.add(m);m.position.set(x,y,z);return m}
 const ballGeo=new T.SphereGeometry(1,24,18);
 function ellipsoid(parent,mat,x,y,z,a,b,c){const m=mesh(ballGeo,mat,parent,x,y,z);m.scale.set(a,b,c);return m}
 pilot.add(head,rack);
 ellipsoid(pilot,fabric,0,-.335,.04,.215,.246,.122);
 ellipsoid(pilot,black,0,-.148,.02,.081,.104,.081);
 ellipsoid(head,shell,0,.005,.01,.149,.163,.162);
 // Phototextured visor opening on the convex front of the helmet.
 const g=new T.PlaneGeometry(1,1,36,24),p=g.attributes.position;
 for(let i=0;i<p.count;i++){
  const u=g.attributes.uv.getX(i),v=g.attributes.uv.getY(i),a=(u-.5)*1.96,b=(v-.5)*1.03;
  p.setXYZ(i,.154*Math.sin(a)*Math.cos(b),.166*Math.sin(b),-.166*Math.cos(a)*Math.cos(b));
  g.attributes.uv.setXY(i,.5+(u-.5)*.48,.54+(v-.5)*.32);
 }
 g.computeVertexNormals();
 mesh(g,material(0xffffff,{map:face,side:T.DoubleSide,emissiveMap:face,emissive:0x555555}),head,0,.006,0);
 ellipsoid(head,black,0,.091,-.074,.147,.024,.109);
 ellipsoid(head,shell,0,-.089,-.068,.136,.056,.125);
 rack.position.set(0,-.294,-.33);rack.rotation.x=-.27;
 mesh(new T.TorusGeometry(.152,.015,8,36),black,rack,0,0,0);
 const joints=[];
 for(const side of [-1,1]){
  ellipsoid(head,black,side*.144,0,0,.015,.047,.047);
  ellipsoid(pilot,accent,side*.116,-.32,-.066,.032,.19,.025).rotation.z=side*.16;
  ellipsoid(pilot,fabric,side*.213,-.324,-.026,.069,.165,.076).rotation.x=.42;
  ellipsoid(pilot,accent,side*.201,-.218,0,.075,.065,.078);
  const arm=ellipsoid(pilot,fabric,0,0,0,.052,.052,.15);
  const glove=ellipsoid(rack,black,side*.153,.018,0,.045,.058,.052);
  ellipsoid(rack,accent,side*.16,.018,.035,.037,.044,.02);
  ellipsoid(pilot,fabric,side*.105,-.51,-.174,.09,.09,.274);
  joints.push({arm,glove,elbow:new T.Vector3(side*.23,-.445,-.094)});
 }
 const v=new T.Vector3();
 function pose(angle,load){
  head.rotation.y=angle*.25;head.rotation.z=load*.57;
  rack.rotation.z=angle;rack.updateMatrix();
  for(const {arm,glove,elbow} of joints){
   v.copy(glove.position).applyMatrix4(rack.matrix);
   arm.position.lerpVectors(elbow,v,.5);arm.scale.z=elbow.distanceTo(v)*.63;
   arm.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),v.sub(elbow).normalize());
  }
 }
 function seat(car,spec,id){
  const kit=spec.kit,open=id===7||id===13;
  pilot.position.set(id===7||id===14||id===15?0:-.28,(kit?.cabinH||1.31*spec.height)-(open?.045:.209),kit?(kit.cabinZ0+kit.cabinZ1)*.5+.045:.22);
  car.add(pilot);pose(0,0);
 }
 return {seat,pose,build:(renderer,spec,id)=>buildCabin(T,renderer,spec,id,photo,name,number,color)};
}
function buildCabin(T,renderer,spec,id,photo,name,number,color){
 const [family,tint,diameter,flat,lift]=trim[id]||trim[0];
 const scene=new T.Scene(),eye=new T.PerspectiveCamera(90,1,.05,8),root=new T.Group();scene.add(root);
 const rear=new T.PerspectiveCamera(24,4,.33,510),buffer=new T.WebGLRenderTarget(448,112);
 const ink=new T.Color(tint),fabric=new T.Color(color);
 const open=id===7||id===13;
 let aspect=0,lastMirror=-10,lastDash='',lastFrame=0,roll=0,surge=0;
 const basic=opts=>new T.MeshBasicMaterial({toneMapped:false,...opts});
 function part(g,m,z){const obj=new T.Mesh(g,m);obj.position.z=-z;root.add(obj);return obj}
 function panel(w,h,x,y,d,m){const a=part(new T.PlaneGeometry(w*d,h*d),m,d);a.position.set(x*d,y*d,-d);return a}
 // Slightly blue laminated windshield with grazing-angle reflections.
 const glass=panel(2.1,2.1,0,0,3,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{lean:{value:0},light:{value:1}},vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 v;uniform float lean,light;void main(){float edge=pow(abs(v.x-.5)*2.,5.);float gleam=pow(max(0.,cos(10.*v.x+3.*v.y+lean)),12.);float dash=exp(-abs(v.y-.29+.08*pow(v.x-.5,2.))*140.);gl_FragColor=vec4(.50,.69,.78,(.023+.085*edge+.055*gleam+.14*dash)*light);}`}));glass.visible=!open;
 const dashG=new T.PlaneGeometry(1,1,80,58),dashM=basic({map:photo(family+'.webp'),alphaTest:.42,side:T.DoubleSide});
 const dash=part(dashG,dashM,0);
 const edge=family==='cabin'?.58:family==='truck'?.51:.49;
 const horizon=-.335+lift*.7;
 function shape(){
  const pos=dashG.attributes.position,uv=dashG.attributes.uv;
  for(let i=0;i<pos.count;i++){
   const f=uv.getX(i)*2-1,t=1-uv.getY(i),depth=1.32-.42*f*f-.35*Math.max(0,t-edge);
   let y=t<edge?horizon+(edge-t)/edge*1.49:horizon-(t-edge)/(1-edge)*(.72+lift);
   if(open)y=Math.min(y,horizon+.055*f*f);
   pos.setXYZ(i,f*aspect*1.07*depth,y*depth,-depth);
  }
  pos.needsUpdate=true;dashG.computeBoundingSphere();
 }
 const lcd=document.createElement('canvas');lcd.width=768;lcd.height=224;const c=lcd.getContext('2d');
 const display=new T.CanvasTexture(lcd);display.colorSpace=T.SRGBColorSpace;
 const dial=panel(.462,.135,0,horizon-.121,.75,basic({map:display,transparent:true}));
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
  const radius=Math.min(.525*diameter,aspect*.52),cy=-.726+lift*.45;
  const sn=Math.sin(a),cs=Math.cos(a);
  for(let i=0;i<points.length;i++){
   const {x,y,anchor,depth:d}=points[i],b=1-anchor;
   const shapeY=flat+(1-flat)*.42;
   const u=(x*cs-y*sn*shapeY)*b+x*anchor,v=(x*sn+y*cs*shapeY)*b+(y-.28)*anchor;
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
  aspect=ratio;eye.aspect=aspect;eye.updateProjectionMatrix();shape();glass.scale.x=aspect;
  const small=innerWidth<590,scale=Math.min(1,aspect*(small?1.2:.81)),cx=0,cy=small?Math.min(.63,1-185/innerHeight):.825;
  for(const m of [mirrorFrame,rearView,post]){m.position.x=-cx*m.position.z;m.position.y=-(m===post?(cy+1)/2:cy)*m.position.z;m.scale.set(scale,m===post?(1-cy)/.22:scale,1)}
  dial.scale.x=Math.min(1,aspect*1.24);
  dial.position.y=.75*(aspect<.86?-.56:horizon-.121);
 }
 return function draw(world,cam,data,gear,night,time,low){
  if(aspect!==cam.aspect||lastFrame===0)layout(cam.aspect);
  const dt=Math.min(.05,Math.max(0,time-lastFrame));lastFrame=time;
  const k=1-Math.exp(-dt*11);roll+=((data.bodyRoll||0)-roll)*k;surge+=((data.loadPitch||0)-surge)*k;
  root.rotation.z=roll*.18;root.position.x=roll*.19;root.position.y=surge*.44;
  steer(-data.steering*(.78-.22*Math.min(1,Math.abs(data.v)/spec.speed)));
  instruments(Math.round(Math.abs(data.v)*3.6),data.v<-.4?'R':gear,Math.round(data.nitro));
  const exposure=.95-night*.57+(data.boost?.13:0);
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
