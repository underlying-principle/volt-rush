import {cluster} from './instruments.js';
import {fitHelmet} from './helmet.js';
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
const crew=[['maya','07',0xffcb17],['dante','24',0xef2933],['elena','16',0x28ddee],['luca','91',0x427cff],
 ['amara','33',0xff7a18],['priya','45',0xe0289a],['tane','58',0x16b86a],['erik','72',0x8f7bff]];
// Shoulder breadth, upper arm, palm width, finger length, helmet size and suit base.
const fits=[
 {width:.94,arm:.90,palm:.88,length:.92,helmet:.96,base:0x181b22},
 {width:1.13,arm:1.16,palm:1.14,length:1.08,helmet:1.045,base:0x201c22},
 {width:.98,arm:.95,palm:.94,length:.98,helmet:.975,base:0xe7e6df},
 {width:1.055,arm:1.04,palm:1.035,length:1.055,helmet:1.01,base:0x151f32},
 {width:.99,arm:.95,palm:.93,length:.96,helmet:.98,base:0x18151a},
 {width:.96,arm:.91,palm:.89,length:.93,helmet:.965,base:0x1a131c},
 {width:1.16,arm:1.19,palm:1.16,length:1.09,helmet:1.05,base:0x111815},
 {width:1.08,arm:1.07,palm:1.05,length:1.06,helmet:1.015,base:0xd9dce3}
];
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
 const fit=fits[index];
 const loader=new T.TextureLoader();
 function photo(path){const t=loader.load(path);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
 const mount=new T.Group(),pilot=new T.Group(),head=new T.Group(),rack=new T.Group();
 const material=(color,props={})=>new T.MeshStandardMaterial({color,roughness:.64,...props});
 const fabric=material(fit.base),black=material(0x101219),accent=material(color);
 // Roster photography already contains directional lighting. Preserve its
 // tonal range rather than lighting a glossy face twice under the race sun.
 const photographic=[];
 const print=(map,color=0xffffff)=>{
  const mat=new T.MeshBasicMaterial({map,color,toneMapped:false,side:T.DoubleSide});
  photographic.push([mat,mat.color.clone()]);return mat;
 };
 const suit=print(photo('drivers/'+name+'.webp'),0xe7e7ec);
 function mesh(g,mat,parent,x,y,z){let m=new T.Mesh(g,mat);parent.add(m);m.position.set(x,y,z);return m}
 const ballGeo=new T.SphereGeometry(1,24,18);
 function ellipsoid(parent,mat,x,y,z,a,b,c){const m=mesh(ballGeo,mat,parent,x,y,z);m.scale.set(a,b,c);return m}
 mount.add(pilot);pilot.add(head,rack);
 fitHelmet(T,head,number,color,fit.helmet,fit.base);
 // Loft closed sections, with an optional projection into the full roster shot.
 function loft(parent,mat,rows,project){
  const g=new T.PlaneGeometry(1,1,48,rows.length-1),p=g.attributes.position,uv=g.attributes.uv;
  for(let j=0;j<p.count;j++){
   const [y,rx,rz,cz,v]=rows[Math.floor(j/49)],a=(uv.getX(j)-.5)*Math.PI*2;
   const x=Math.sin(a)*rx;
   p.setXYZ(j,x,y,cz-Math.cos(a)*rz);
   if(project)uv.setXY(j,...project(x,v,a));
  }
  g.computeVertexNormals();g.computeBoundingSphere();return mesh(g,mat,parent,0,0,0);
 }
 ellipsoid(pilot,black,0,-.113,.012,.071,.082,.073);
 const cx=[.663,.639,.67,.64,.612,.650,.627,.652][index],start=[.29,.27,.28,.29,.28,.27,.33,.29][index];
 const torso=loft(pilot,suit,[[-.088,.064,.071,.011,.012],[-.113,.073,.074,.012,.025],[-.145,.08,.081,.016,.045],[-.164,.153,.097,.019,.07],[-.19,.213,.105,.022,.095],[-.228,.219,.111,.024,.143],[-.282,.205,.125,.029,.209],[-.389,.17,.117,.051,.29],[-.48,.159,.115,.065,.33]],
  (x,v)=>[cx-x*.64,1-start-Math.max(.043,v*.865)]);
 torso.scale.x=fit.width;
 // Give the two fitted suits a gently curved front panel in the 3D cabin.
 if(index===0||index===2||index===4||index===5){
  const fuller=index>3?1.9:1;
  const positions=torso.geometry.attributes.position,uv=torso.geometry.attributes.uv;
  for(let j=0;j<positions.count;j++){
   const x=positions.getX(j),y=positions.getY(j),angle=(uv.getX(j)-.5)*Math.PI*2;
   const front=Math.max(0,Math.cos(angle));
   const lobes=Math.exp(-Math.pow((x-.068)/.064,2))+Math.exp(-Math.pow((x+.068)/.064,2));
   const height=Math.exp(-Math.pow((y+.272)/.088,2));
   positions.setZ(j,positions.getZ(j)-.024*fuller*lobes*height*front*front);
  }
  positions.needsUpdate=true;torso.geometry.computeVertexNormals();torso.geometry.computeBoundingSphere();
 }
 ellipsoid(pilot,fabric,0,-.48,.068,.174*fit.width,.125,.119);
 rack.position.set(0,-.28,-.49);rack.rotation.x=-.27;
 const rim=mesh(new T.TorusGeometry(.161,.015,8,36),black,rack,0,0,0);
 // Isolate cloth, not the crossed hands in the lower part of the source photo.
 const cloth=photo('drivers/'+name+'.webp');cloth.repeat.set(.047,.102);cloth.offset.set(cx-.047,1-start-.267);
 const trouser=print(cloth,0xbcbcc3);
 const leather=photo('grip-'+name+'.webp');leather.repeat.set(.053,.092);leather.offset.set(.135,.36);
 const padding=material(0xe1e1e1,{map:leather,roughness:.8});
 const joints=[];
 for(const side of [-1,1]){
  // Sleeve panels share the same shoulder patches as the roster.
  const sleeve=loft(pilot,suit,[[0,.02,.024,0,0],[-.024,.051,.06,0,.027],[-.085,.068,.077,0,.092],[-.149,.061,.067,0,.158],[-.21,.054,.054,0,.216],[-.247,.047,.048,0,.235]],
   (x,v,a)=>[cx-side*(.113+Math.sin(a)*.019),1-start-.096-v*.68]);
  sleeve.scale.set(fit.arm,1,fit.arm);sleeve.position.set(side*.189*fit.width,-.182,.018);sleeve.rotation.x=.59;sleeve.material.side=T.DoubleSide;

  // Fabric follows the elbow-to-wrist segment during steering.
  const arm=loft(pilot,suit,[[.07,.035,.035,0,0],[0,.054,.053,0,.02],[-.18,.056,.054,0,.04],[-.32,.052,.05,0,.07],[-.6,.045,.046,0,.09],[-.88,.038,.04,0,.12],[-1,.033,.035,0,.13]],
   (x,v,a)=>[cx-side*(.13+Math.sin(a)*.016),1-start-.155-v*.69]);
  arm.scale.set(fit.arm,1,fit.arm);
  const glove=new T.Group();rack.add(glove);glove.position.set(side*.158,.006,0);
  glove.scale.set(fit.palm,fit.length,fit.palm);
  const palm=index===2||index===7?fabric:padding;
  ellipsoid(glove,palm,0,0,.017,.037,.055,.034);
  ellipsoid(glove,index===1?black:accent,side*.012,0,.037,.028,.046,.016);
  ellipsoid(glove,index===1||index===2?accent:palm,-side*.027,.015,.014,.016,.035,.018).rotation.z=-side*.45;
  for(let f=0;f<4;f++){
   const finger=ellipsoid(glove,black,-.002,.031-f*.020,-.016,.031-f*.0016,.011,.018);
   finger.rotation.y=side*(.16+.04*f);finger.rotation.z=side*(.15-.05*f);
  }
  ellipsoid(glove,index===3?accent:palm,side*.01,-.022,.057,.04,.04,.037);
  ellipsoid(pilot,trouser,side*.105,-.51,-.174,.088*fit.arm,.089*fit.arm,.274);
  const shin=mesh(new T.CapsuleGeometry(.061*fit.arm,.256,6,16),trouser,pilot,side*.099,-.594,-.513);
  shin.rotation.x=.69;
  ellipsoid(pilot,black,side*.099,-.709,-.672,.059,.056,.121).rotation.x=-.52;
  joints.push({arm,glove,elbow:new T.Vector3(side*.19*fit.width,-.39,-.117)});
 }
 const v=new T.Vector3(),forward=new T.Vector3(0,-1,0);
 function pose(angle,load,night=0){
  // Keep the source photo's highlights, but pick up the cooler ambient
  // colour inside the cabin when the track transitions into night.
  for(const [mat,base] of photographic){
   mat.color.setRGB(base.r*(1-.48*night),base.g*(1-.4*night),base.b*(1-.28*night));
  }
  mount.rotation.copy(seat.source.body.rotation);
  head.rotation.y=angle*.25;head.rotation.z=load*.57;
  rack.rotation.z=angle;rack.updateMatrix();
  for(const {arm,glove,elbow} of joints){
   v.copy(glove.position).applyMatrix4(rack.matrix);
   arm.position.copy(elbow);arm.scale.y=elbow.distanceTo(v);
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
 return {seat,pose,mount,eye:pilot.position,build:(renderer,spec,id)=>buildCabin(T,renderer,spec,id,photo,name,number,seat.source,fit)};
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
   // Drop complete triangles crossing the headliner or factory mirror.
   // The original roof extends over the driver's side, not just the centre.
   const high=Math.max(y,pos.getY(b),pos.getY(c));
   if(y<.22||z>.07||high>1.01+gtSeat.rise*.65)continue;
   indices.push(a,b,c);
  }
  if(!indices.length)continue;
  const panel=new T.BufferGeometry();panel.setIndex(indices);
  // Cap the dash at the scuttle. Stretching the decimated pillars creates spikes.
  const points=pos.clone(),base=.91+gtSeat.rise*.35;
  for(let i=0;i<points.count;i++){
   points.setY(i,Math.min(pos.getY(i),base));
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
function buildCabin(T,renderer,spec,id,photo,name,number,source,fit){
 const [family,tint,diameter,flat,lift]=trim[id]||trim[0];
 const scene=new T.Scene(),eye=new T.PerspectiveCamera(90,1,.05,8),root=new T.Group();scene.add(root);
 const rear=new T.PerspectiveCamera(24,4,.33,510),buffer=new T.WebGLRenderTarget(448,112);
 const ink=new T.Color(tint);
 const kit=spec.kit,gt=source.gtSeat,open=!gt&&[7,11,13].includes(id);
 const lightGT=gt?addGTInterior(T,root,source,tint):null;
 const narrow=family==='proto',truck=family==='truck';
 let aspect=0,lastMirror=-10,lastFrame=0,roll=0,surge=0;
 const basic=opts=>new T.MeshBasicMaterial({toneMapped:false,...opts});
 function part(g,m,z){const obj=new T.Mesh(g,m);obj.position.z=-z;root.add(obj);return obj}
 function panel(w,h,x,y,d,m){const a=part(new T.PlaneGeometry(w*d,h*d),m,d);a.position.set(x*d,y*d,-d);return a}
 // Slightly blue laminated windshield with grazing-angle reflections.
 const glass=panel(2.1,2.1,0,0,3,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{lean:{value:0},light:{value:1}},vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 v;uniform float lean,light;void main(){float edge=pow(abs(v.x-.5)*2.,5.);float gleam=pow(max(0.,cos(10.*v.x+3.*v.y+lean)),12.);float dash=exp(-abs(v.y-.29+.08*pow(v.x-.5,2.))*140.);gl_FragColor=vec4(.50,.69,.78,(.023+.085*edge+.055*gleam+.14*dash)*light);}`}));glass.visible=!open;
 // Add the open cars’ exposed hardware, rather than a closed windshield frame.
 const hardware=new T.Group();root.add(hardware);
 if(gt){
  // Continuous A-pillars in the same projection as the windshield. The
  // passenger-side support sits farther out in this left-hand-drive cabin.
  for(const side of [-1,1]){
   const curve=new T.CatmullRomCurve3([[-1.1,1.06],[-.73,.94],[-.43,.889],[.14,.92],[.81,1.016],[1.15,1.16]].map(([y,x])=>new T.Vector3(side*(x+(side>0?.107:0)),y,-1)));
   const column=new T.Mesh(new T.TubeGeometry(curve,32,.046,16),new T.MeshStandardMaterial({color:0x575960,emissive:0x202126,roughness:.7}));
   hardware.add(column);
  }
 }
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
 const instruments=cluster(renderer,spec,name,number,tint,lift);
 // Deform the photographed grip over a raised rim, hub, knuckles and forearms.
 // The sleeves progressively anchor to the driver's elbows instead of rotating as a rigid image.
 const wheelGeo=new T.PlaneGeometry(1,1,110,110),wp=wheelGeo.attributes.position,uv=wheelGeo.attributes.uv;
 const grip=photo('grip-'+name+'.webp');
 const wheelMat=new T.ShaderMaterial({uniforms:{grip:{value:grip},light:{value:1},trim:{value:ink}},side:T.DoubleSide,vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform sampler2D grip;uniform vec3 trim;uniform float light;varying vec2 v;void main(){vec4 col=texture2D(grip,v);if(col.a<.46)discard;float gold=smoothstep(.035,.17,min(col.r,col.g)-col.b);if(v.y>.76)col.rgb=mix(col.rgb,trim*col.r,gold);gl_FragColor=vec4(col.rgb*light,1.);
 #include <colorspace_fragment>
 }`});
 const wheel=part(wheelGeo,wheelMat,0);wheel.frustumCulled=false;
 const points=[];
 for(let i=0;i<wp.count;i++){
  const x=uv.getX(i)-.5,y=uv.getY(i)-.497,r=Math.hypot(x,y);
  // Local deformation preserves rim diameter and the thumb contact point.
  const hand=T.MathUtils.smoothstep(Math.abs(x),.22,.324)*(1-T.MathUtils.smoothstep(y,.012,.103));
  const anchor=hand*T.MathUtils.smoothstep(-y,.142,.462);
  const wrist=Math.sign(x)*(.346+.14*anchor);
  const size=fit.palm+(fit.arm-fit.palm)*anchor;
  const depth=.55-.053*Math.exp(-Math.pow((r-.316)/.036,2))-.034*Math.exp(-r*r*58)-.055*anchor;
  points.push({x:x+(x-wrist)*hand*(size-1),y:y+(y+.077)*hand*(fit.length-1),anchor,depth});
 }
 function steer(a){
  const radius=Math.min(.392*diameter,aspect*.46),cy=-.787+lift*.65;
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
 // Hardware is a camera-space overlay, independent of cabin depth.
 for(const [i,m] of [post,mirrorFrame,rearView].entries()){
  m.material.depthTest=false;m.material.depthWrite=false;m.material.transparent=true;
  m.renderOrder=100+i;
 }
 function layout(ratio){
  aspect=ratio;hardware.scale.x=aspect;eye.aspect=aspect;eye.updateProjectionMatrix();shape();glass.scale.x=aspect;
  const small=innerWidth<590,scale=Math.min(.78,aspect*(small?.93:.69)),cx=0,cy=small?Math.min(.63,1-185/innerHeight):.858;
  post.visible=!open;
  for(const m of [mirrorFrame,rearView,post]){m.position.x=-cx*m.position.z;m.position.y=-(m===post?(cy+1)/2:cy)*m.position.z;m.scale.set(scale,m===post?(1-cy)/.22:scale,1)}
 }
 return function draw(world,cam,data,gear,night,time,low){
  if(aspect!==cam.aspect||lastFrame===0)layout(cam.aspect);
  const dt=Math.min(.05,Math.max(0,time-lastFrame));lastFrame=time;
  const k=1-Math.exp(-dt*11);roll+=((data.bodyRoll||0)-roll)*k;surge+=((data.loadPitch||0)-surge)*k;
  root.rotation.z=roll*.18;root.position.x=roll*.19;root.position.y=surge*.44;
  steer(-data.steering*(.78-.22*Math.min(1,Math.abs(data.v)/spec.speed)));
  instruments(Math.round(Math.abs(data.v)*3.6),data.v<-.4?'R':gear,Math.round(data.nitro),roll,surge);
  const exposure=1.06-night*.46+(data.boost?.13:0);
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

// Lightweight seated driver for every car that does not carry a full crew rig
// (the rest of the grid, traffic and the ghost). Four materials, so the caller
// can merge it into four draw calls.
export function makeLiteDriver(T,car,color){
 const {gtSeat,chassis}=car.userData.car;
 const group=new T.Group();
 const std=(c,roughness=.6,metalness=.05)=>new T.MeshStandardMaterial({color:c,roughness,metalness});
 const suit=std(color,.72),shell=std(color,.22,.35),visor=std(0x0a0d12,.08,.85),black=std(0x14161b,.8);
 const eye=gtSeat?gtSeat.eye:new T.Vector3(-.3,1,.1);
 const hub=gtSeat?gtSeat.hub:new T.Vector3(-.3,.75,-.35);
 const add=(g,m,x,y,z)=>{const mesh=new T.Mesh(g,m);mesh.position.set(x,y,z);group.add(mesh);return mesh;};
 const limb=(a,b,r,m)=>{
  const d=b.clone().sub(a),mesh=add(new T.CapsuleGeometry(r,d.length(),4,8),m,0,0,0);
  mesh.position.copy(a).addScaledVector(d,.5);mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
 };
 const at=(x,y,z)=>new T.Vector3(eye.x+x,eye.y+y,eye.z+z);
 add(new T.SphereGeometry(.142,22,16),shell,eye.x,eye.y,eye.z+.02).scale.set(1,1.04,1.1);
 add(new T.SphereGeometry(.146,22,8,Math.PI*1.08,Math.PI*.84,Math.PI*.36,Math.PI*.24),visor,eye.x,eye.y,eye.z+.015).scale.set(1,1.04,1.1);
 add(new T.CylinderGeometry(.06,.075,.09,12),black,eye.x,eye.y-.155,eye.z+.04);
 add(new T.CapsuleGeometry(.14,.2,6,14),suit,eye.x,eye.y-.37,eye.z+.08).scale.set(1.3,1,.85);
 const wheel=hub.clone();wheel.y+=.02;
 for(const s of [-1,1]){
  const shoulder=at(s*.19,-.25,.05),hand=new T.Vector3(wheel.x+s*.15,wheel.y,wheel.z+.02);
  const elbow=shoulder.clone().lerp(hand,.5);elbow.x+=s*.07;elbow.y-=.07;
  limb(shoulder,elbow,.052,suit);limb(elbow,hand,.042,suit);
  add(new T.SphereGeometry(.05,10,8),black,hand.x,hand.y,hand.z);
 }
 add(new T.TorusGeometry(.155,.018,8,28),black,wheel.x,wheel.y,wheel.z).rotation.x=-.27;
 chassis.add(group);
 return group;
}
