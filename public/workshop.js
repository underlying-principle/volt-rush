// A six-bay pit workshop. Structural parts share one instanced draw per finish.
export function workshop(T, scene, garage, deck, floor, canvasTexture, renderer, quality, software){
 const span=13.6, radius=span*Math.sqrt(3)/2;
 const rail=new T.MeshStandardMaterial({color:0x30363e,roughness:.32,metalness:.74});
 const trim=new T.MeshStandardMaterial({color:0x111419,roughness:.34,metalness:.42});
 const lit=color=>new T.MeshBasicMaterial({color,toneMapped:false});
 const gold=lit(0xffd316), white=lit(0xecf7ff), batches=new Map();
 const unit=new T.BoxGeometry(), matrix=new T.Matrix4();
 function beam(material,angle,x,y,z,w,h,d){
  if(!batches.has(material))batches.set(material,[]);
  batches.get(material).push(new T.Matrix4().makeRotationY(angle).multiply(matrix.makeTranslation(x,y,z)).multiply(matrix.makeScale(w,h,d)));
 }
 const wall=new T.TextureLoader().load('pit-wall.jpg');wall.colorSpace=T.SRGBColorSpace;wall.anisotropy=4;
 const panels=new T.MeshBasicMaterial({map:wall,toneMapped:false});
 const brand=canvasTexture(2048,640,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#0b0c12');g.addColorStop(.4,'#383d44');g.addColorStop(1,'#07080a');c.fillStyle=g;c.fillRect(0,0,w,h);
  for(let i=0;i<w;i+=128){c.fillStyle='#0006';c.fillRect(i,0,3,h);c.fillStyle='#ffffff12';c.fillRect(i+3,0,3,h)}
  c.translate(1060,300);c.transform(1,0,-.2,1,0,0);c.font='1000 204px Arial, sans-serif';c.textAlign='right';c.fillStyle='white';c.fillText('VOLT',0,0);c.textAlign='left';c.fillStyle='#ffdb12';c.fillText('RUSH',0,0);
  c.fillRect(-1000,42,1990,8);c.textAlign='center';c.font='bold 42px Arial';c.fillStyle='#ced3da';c.fillText('M O T O R S P O R T    /    R A C I N G    D I V I S I O N',0,139);
 });
 const team=new T.MeshBasicMaterial({map:brand});
 for(let i=0;i<6;i++){
  const a=.84+i*Math.PI/3;
  const b=(m,x,y,z,w,h,d)=>beam(m,a,x,y,z-radius,w,h,d);
  b(i%2?team:panels,0,2,0,span,4.55,.1);
  b(trim,0,4.38,.2,span,.35,.54);b(white,0,4.17,.36,12.7,.048,.065);
  b(rail,0,4.9,0,span,1.1,.2);b(gold,0,.02,.14,span,.065,.1);
  for(const side of [-1,1]){
   b(trim,6.49*side,2,.22,.5,4.55,.67);b(rail,6.47*side,2,.57,.27,4.55,.08);
   b(gold,6.37*side,2.12,.63,.055,3.8,.08);
   b(white,5.94*side,2.7,.34,.065,2.25,.09);
  }
  // Suspended lighting truss and inset floor lane markings
  beam(trim,a,0,4.12,-5.3,6.13,.24,.52);beam(white,a,0,3.97,-5.3,5.84,.05,.37);
  beam(rail,a,0,4.85,-5.3,.09,1.4,.09);
  beam(gold,a,0,-.264,-6.1,6.86,.01,.08);
  for(let j=-5;j<=5;j++)beam(white,a,j*.55,-.26,-6.38,.23,.01,.04);
 }
 for(const [mat,list] of batches){const parts=new T.InstancedMesh(unit,mat,list.length);list.forEach((m,i)=>parts.setMatrixAt(i,m));scene.add(parts)}
 const roof=new T.Mesh(new T.CircleGeometry(15,32),trim);roof.rotation.x=Math.PI/2;roof.position.y=5.3;scene.add(roof);
 const tiles=canvasTexture(1024,1024,(c,w,h)=>{
  c.fillStyle='#565a62';c.fillRect(0,0,w,h);
  for(let i=0;i<105000;i++){c.fillStyle=i%2?'#ffffff10':'#00000016';c.fillRect(Math.random()*w,Math.random()*h,1.5,1)}
  c.lineWidth=3;c.strokeStyle='#22252a';c.strokeRect(0,0,w,h);
  for(const x of [12,1012])for(const y of [12,1012]){c.fillStyle='#17191f';c.beginPath();c.arc(x,y,3,0,Math.PI*2);c.fill()}
 });
 tiles.anisotropy=software?1:4;tiles.wrapS=tiles.wrapT=T.RepeatWrapping;tiles.repeat.set(5,5);
 deck.map=tiles;deck.color.set(0xc1c7d1);deck.roughness=.4;deck.metalness=.32;
 floor.material.map=tiles.clone();floor.material.map.repeat.set(50,50);floor.material.map.needsUpdate=true;floor.material.color.set(0x9098a5);
 const track=new T.Mesh(new T.RingGeometry(4.60,4.72,200,1,0,Math.PI*.24),gold);track.rotation.x=-Math.PI/2;
 for(let i=0;i<6;i++){const strip=track.clone();strip.rotation.z=i*Math.PI/3;strip.position.y=.01;garage.add(strip)}
 // Project the mirrored scene onto the platform, with distance-dependent roughness.
 const target=new T.WebGLRenderTarget(512,288,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
 const mirror=new T.Mesh(new T.CircleGeometry(4.84,100),new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{reflection:{value:target.texture}},
  vertexShader:`varying vec4 clip; varying vec3 point;
   void main(){point=(modelMatrix*vec4(position,1.)).xyz;clip=projectionMatrix*viewMatrix*vec4(point,1.);gl_Position=clip;}`,
  fragmentShader:`uniform sampler2D reflection; varying vec4 clip; varying vec3 point;
   void main(){vec2 uv=clip.xy/clip.w*.5+.5;float d=length(point.xz);
    vec3 col=texture2D(reflection,uv,1.2+.24*d).rgb;
    gl_FragColor=vec4(col,.34*smoothstep(.55,2.4,d));
    #include <colorspace_fragment>
   }`
 }));mirror.rotation.x=-Math.PI/2;mirror.position.y=.002;garage.add(mirror);
 let last=-1000;
 return (camera,now,moving)=>{
  if(now-last<(moving?0:software?1100:quality===1?100:50))return;
  last=now;
  const width=quality===2?960:software?256:quality===1?384:640;
  target.setSize(width,Math.max(128,Math.round(width/camera.aspect)));
  const prev=renderer.getRenderTarget();garage.visible=floor.visible=false;
  scene.scale.y=-1;renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(prev);
  scene.scale.y=1;garage.visible=floor.visible=true;
 };
}
