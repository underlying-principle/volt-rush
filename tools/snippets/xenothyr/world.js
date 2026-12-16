/* ======================= XENOTHYR — WORLD (v14) =======================
   Renders the six districts of the Aethryn planetary machine on top of the
   Circuit 14 frame table. Every repeated element is instanced or merged;
   the only per-frame CPU work is the 4D tesseract projection, 70 reactor
   drones, 28 sky-traffic hoppers and a handful of group rotations. */
const VR_XN_COL={
 cyan:0x63efff,violet:0xa878ff,magenta:0xff5fd0,amber:0xffb45c,gold:0xffd27a,
 white:0xeaf6ff,teal:0x4fffe0,red:0xff3b5e,blue:0x4f7cff,deep:0x0a1638,steel:0x8ea4c8
};
const VR_XN_UP=new T.Vector3(0,1,0);
const VR_XN_YAXIS=new T.Vector3(0,1,0);

function vrXnGlow(hex,opacity=1){
 return new T.MeshBasicMaterial({color:hex,toneMapped:false,transparent:opacity<1,opacity,side:T.DoubleSide});
}
function vrXnTex(name,make){
 if(vrXe.tex[name])return vrXe.tex[name];
 const tex=make();
 vrGlobalTextures.add(tex);
 vrXe.tex[name]=tex;
 return tex;
}
function vrXnFrameMatrix(s,lateral=0,height=0){
 const f=vrXnFrame(s),p=vrXnPoint(s,lateral,height);
 const m=new T.Matrix4().makeBasis(
  new T.Vector3(f.R.x,f.R.y,f.R.z),
  new T.Vector3(f.U.x,f.U.y,f.U.z),
  new T.Vector3(-f.F.x,-f.F.y,-f.F.z)
 );
 m.setPosition(p);
 return m;
}
function vrXnSignMesh(s,height,width,planeH,title,sub,color,lateral=0,neutral=true){
 const tex=vrSkyboundSignTex(title,sub,color);
 const sign=new T.Mesh(new T.PlaneGeometry(width,planeH),new T.MeshBasicMaterial({map:tex,transparent:true,side:T.DoubleSide,toneMapped:false}));
 if(neutral){
  sign.applyMatrix4(vrXnNeutralMatrix(s,lateral,height));
 }else{
  sign.applyMatrix4(vrXnFrameMatrix(s,lateral,height));
 }
 world.add(sign);
 return sign;
}

/* ---------- procedural textures ---------- */
function vrXnFacadeTex(style){
 return vrXnTex("facade"+style,()=>{
  const rnd=seeded(14014+style*977);
  const tex=canvasTexture(512,1024,(g,w,h)=>{
   const grad=g.createLinearGradient(0,0,0,h);
   if(style===0){grad.addColorStop(0,"#101a3e");grad.addColorStop(.5,"#0a1230");grad.addColorStop(1,"#050918");}
   else if(style===1){grad.addColorStop(0,"#1a1038");grad.addColorStop(.5,"#120b2a");grad.addColorStop(1,"#070514");}
   else{grad.addColorStop(0,"#0c1c34");grad.addColorStop(.5,"#081426");grad.addColorStop(1,"#040914");}
   g.fillStyle=grad;g.fillRect(0,0,w,h);
   const cols=style===2?10:12,rows=36,cw=w/cols,ch=h/rows;
   const palette=style===0?["#9fe8ff","#e8f6ff","#7fb8ff","#ffd9a0"]:style===1?["#d9a8ff","#ff9fe0","#ffd0f0","#9f8fff"]:["#7fffe8","#9fe8ff","#ffe0a0","#d0fff4"];
   for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    const v=rnd();
    if(v>.46){
     g.globalAlpha=.22+rnd()*.68;
     g.fillStyle=palette[(rnd()*palette.length)|0];
     g.fillRect(c*cw+2.2,r*ch+3.2,cw-4.4,ch-6.4);
     g.globalAlpha=1;
    }else if(v>.24){
     g.fillStyle="rgba(60,100,180,.2)";
     g.fillRect(c*cw+2.2,r*ch+3.2,cw-4.4,ch-6.4);
    }
   }
   // vertical energy channels
   for(let c=0;c<cols;c+=3){
    g.fillStyle=style===1?"rgba(255,110,220,.42)":"rgba(95,242,255,.38)";
    g.fillRect(c*cw-1.4,0,2.8,h);
   }
   for(let r=0;r<rows;r++){
    g.fillStyle="rgba(2,6,16,.92)";g.fillRect(0,r*ch,w,3.6);
    if(r%7===0){g.fillStyle=style===1?"rgba(190,120,255,.45)":"rgba(95,242,255,.42)";g.fillRect(0,r*ch+3.6,w,2.4);}
   }
   // alien glyph band near the crown
   g.fillStyle="rgba(255,255,255,.22)";
   for(let i=0;i<12;i++)g.fillRect(24+i*38,26,18,8);
   for(let i=0;i<9;i++)g.fillRect(36+i*52,54,26,5);
  });
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.anisotropy=min(8,renderer.capabilities.getMaxAnisotropy());
  return tex;
 });
}
function vrXnPlanetTex(){
 return vrXnTex("planet",()=>{
  const rnd=seeded(14015);
  const tex=canvasTexture(1024,512,(g,w,h)=>{
   const grad=g.createLinearGradient(0,0,0,h);
   grad.addColorStop(0,"#3a2a5e");grad.addColorStop(.18,"#c98a5a");grad.addColorStop(.36,"#f2cf94");
   grad.addColorStop(.52,"#d9854f");grad.addColorStop(.68,"#7a4c8e");grad.addColorStop(.82,"#2f7f98");grad.addColorStop(1,"#15163a");
   g.fillStyle=grad;g.fillRect(0,0,w,h);
   // wavy gas bands
   for(let b=0;b<90;b++){
    const y0=rnd()*h,th=2+rnd()*16,amp=3+rnd()*10,f=2+rnd()*5,ph=rnd()*TAU;
    const cols=["#f6d8a4","#e69a5a","#b8613f","#6a3f86","#3a7e9e","#f0b47a","#5a3a7a","#f8e6c0"];
    g.strokeStyle=cols[(rnd()*cols.length)|0];g.globalAlpha=.10+rnd()*.32;g.lineWidth=th;
    g.beginPath();
    for(let x=0;x<=w;x+=16){const y=y0+Math.sin(x/w*TAU*f+ph)*amp+Math.sin(x/w*TAU*f*2.7+ph)*amp*.3;if(x===0)g.moveTo(x,y);else g.lineTo(x,y);}
    g.stroke();g.globalAlpha=1;
   }
   // storms
   for(let i=0;i<10;i++){
    const x=rnd()*w,y=60+rnd()*(h-120),rx=16+rnd()*46,ry=7+rnd()*16;
    const gr=g.createRadialGradient(x,y,1,x,y,rx);
    gr.addColorStop(0,"rgba(255,240,214,.75)");gr.addColorStop(.55,"rgba(240,150,90,.45)");gr.addColorStop(1,"rgba(90,50,110,0)");
    g.save();g.translate(x,y);g.scale(1,ry/rx);g.translate(-x,-y);g.fillStyle=gr;g.beginPath();g.arc(x,y,rx,0,TAU);g.fill();g.restore();
   }
   // fine horizontal noise streaks
   for(let i=0;i<500;i++){
    g.fillStyle="rgba(255,255,255,"+(rnd()*.06).toFixed(3)+")";
    g.fillRect(rnd()*w,rnd()*h,20+rnd()*140,1+rnd()*2);
   }
  });
  tex.wrapS=T.RepeatWrapping;
  return tex;
 });
}
function vrXnRingTex(){
 return vrXnTex("ring",()=>{
  const rnd=seeded(14016);
  const tex=canvasTexture(512,512,(g,w,h)=>{
   g.clearRect(0,0,w,h);
   const cx=w/2,cy=h/2;
   for(let i=0;i<70;i++){
    const r=138+rnd()*118;
    const cols=["#f4e0bd","#c8a6e8","#8fd8e8","#ffd0a0","#9f8fff"];
    g.strokeStyle=cols[(rnd()*cols.length)|0];
    g.globalAlpha=.04+rnd()*.22;
    g.lineWidth=1+rnd()*9;
    g.beginPath();g.arc(cx,cy,r,0,TAU);g.stroke();
   }
   g.globalAlpha=1;
  });
  tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;
  return tex;
 });
}
function vrXnGridTex(){
 return vrXnTex("grid",()=>{
  const rnd=seeded(14017);
  const tex=canvasTexture(512,512,(g,w,h)=>{
   g.fillStyle="#060b1c";g.fillRect(0,0,w,h);
   for(let i=0;i<=8;i++){
    const p=i*w/8;
    g.strokeStyle=i%4===0?"rgba(95,242,255,.5)":"rgba(95,150,255,.18)";
    g.lineWidth=i%4===0?2.4:1.2;
    g.beginPath();g.moveTo(p,0);g.lineTo(p,h);g.stroke();
    g.beginPath();g.moveTo(0,p);g.lineTo(w,p);g.stroke();
   }
   for(let i=0;i<26;i++){
    const x=(rnd()*8|0)*w/8,y=(rnd()*8|0)*h/8;
    g.fillStyle=rnd()>.5?"rgba(180,130,255,.5)":"rgba(95,242,255,.55)";
    g.fillRect(x+8,y+8,14,3);g.fillRect(x+8,y+8,3,14);
   }
  });
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  return tex;
 });
}
function vrXnPoolTex(){
 return vrXnTex("pool",()=>{
  const rnd=seeded(14018);
  const tex=canvasTexture(256,256,(g,w,h)=>{
   g.clearRect(0,0,w,h);
   const gr=g.createRadialGradient(128,128,6,128,128,124);
   gr.addColorStop(0,"rgba(180,255,255,.9)");gr.addColorStop(.3,"rgba(80,200,255,.55)");
   gr.addColorStop(.7,"rgba(80,90,255,.22)");gr.addColorStop(1,"rgba(40,30,120,0)");
   g.fillStyle=gr;g.fillRect(0,0,w,h);
   for(let i=0;i<18;i++){
    g.strokeStyle="rgba(190,255,255,"+(.08+rnd()*.2).toFixed(3)+")";g.lineWidth=1.4;
    g.beginPath();g.ellipse(128,128,20+rnd()*90,10+rnd()*52,rnd()*PI,0,TAU);g.stroke();
   }
  });
  return tex;
 });
}
function vrXnMoonTex(){
 return vrXnTex("moon",()=>{
  const rnd=seeded(14019);
  const tex=canvasTexture(512,256,(g,w,h)=>{
   const grad=g.createLinearGradient(0,0,0,h);
   grad.addColorStop(0,"#d8e8f4");grad.addColorStop(.45,"#9fc4d8");grad.addColorStop(.7,"#6f8fb8");grad.addColorStop(1,"#283a66");
   g.fillStyle=grad;g.fillRect(0,0,w,h);
   for(let i=0;i<80;i++){
    g.fillStyle="rgba(20,35,70,"+(.04+rnd()*.16).toFixed(3)+")";
    g.beginPath();g.arc(rnd()*w,rnd()*h,2+rnd()*16,0,TAU);g.fill();
   }
   for(let i=0;i<20;i++){
    g.fillStyle="rgba(230,245,255,"+(.08+rnd()*.16).toFixed(3)+")";
    g.fillRect(rnd()*w,rnd()*h,20+rnd()*80,2+rnd()*4);
   }
  });
  tex.wrapS=T.RepeatWrapping;
  return tex;
 });
}

/* ---------- deep-space sky + regional palettes ---------- */
const VR_XN_PAL=[
 {fog:0x0a1638,density:.00020,hemiSky:0x8fb4ff,hemiGround:0x1a1848,hemiI:1.55,sun:0xffe8cc,sunI:3.35,rim:0x5f8dff,rimI:1.7,exp:1.06,mood:0x5b6cff,warm:0.0,galaxy:.35},
 {fog:0x160b2c,density:.00034,hemiSky:0xcaa0ff,hemiGround:0x2a1640,hemiI:1.4,sun:0xffd0e8,sunI:2.95,rim:0xff4fb0,rimI:1.9,exp:1.06,mood:0xc04cff,warm:0.08,galaxy:.2},
 {fog:0x0a1a34,density:.00026,hemiSky:0x8fe8ff,hemiGround:0x1a2a5a,hemiI:1.5,sun:0xc8f4ff,sunI:3.05,rim:0xa878ff,rimI:2.1,exp:1.06,mood:0x7a5cff,warm:0.0,galaxy:.25},
 {fog:0x082c4a,density:.00022,hemiSky:0x9fe6ff,hemiGround:0x0d3a55,hemiI:1.6,sun:0xd6f6ff,sunI:3.25,rim:0x2fe0d0,rimI:1.7,exp:1.08,mood:0x1fb8e8,warm:0.02,galaxy:.3},
 {fog:0x2a0f12,density:.00036,hemiSky:0xffb37a,hemiGround:0x3a1414,hemiI:1.5,sun:0xffb36a,sunI:3.65,rim:0xff5a2a,rimI:2.3,exp:1.1,mood:0xff7a2e,warm:.55,galaxy:.12},
 {fog:0x0b1030,density:.00018,hemiSky:0xc8d4ff,hemiGround:0x181a4a,hemiI:1.5,sun:0xfff0d0,sunI:3.5,rim:0x8f7bff,rimI:1.9,exp:1.06,mood:0x8a7bff,warm:.04,galaxy:.85}
];
const vrXnColTmp={
 fog:new T.Color(),hemiSky:new T.Color(),hemiGround:new T.Color(),sun:new T.Color(),rim:new T.Color(),mood:new T.Color(),
 a:new T.Color(),b:new T.Color()
};
function vrXnMakeSky(){
 if(sky){
  sky.geometry.dispose();sky.material.dispose();scene.remove(sky);sky=null;
 }
 const sunDir=new T.Vector3(-.36,.3,.52).normalize();
 const mat=new T.ShaderMaterial({
  uniforms:{time:{value:0},sunDir:{value:sunDir},mood:{value:new T.Color(0x5b6cff)},warm:{value:0},galaxy:{value:.35}},
  side:T.BackSide,depthWrite:false,fog:false,
  vertexShader:[
   "varying vec3 vDir;",
   "void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}"
  ].join("\n"),
  fragmentShader:[
   "uniform float time;uniform vec3 sunDir;uniform vec3 mood;uniform float warm;uniform float galaxy;varying vec3 vDir;",
   "float hash(vec3 p){p=fract(p*0.3183099+vec3(0.1,0.2,0.3));p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}",
   "float hash2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
   "float noise(vec3 x){vec3 i=floor(x);vec3 f=fract(x);f=f*f*(3.0-2.0*f);",
   " return mix(mix(mix(hash(i+vec3(0,0,0)),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),",
   "            mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}",
   "float fbm(vec3 p){float s=0.0;float a=0.5;for(int i=0;i<5;i++){s+=noise(p)*a;p=p*2.03+vec3(3.7,1.9,5.1);a*=0.5;}return s;}",
   "void main(){",
   " vec3 d=normalize(vDir);",
   " vec3 col=vec3(0.006,0.010,0.032);",
   // deep nebula clouds
   " float n1=fbm(d*2.4+vec3(0.0,0.0,time*0.0035));",
   " float n2=fbm(d*4.7+vec3(4.1,1.7,2.3)-time*0.002);",
   " float cloud=smoothstep(0.40,0.78,n1*.72+n2*.42);",
   " vec3 neb=mix(vec3(0.05,0.09,0.30),mood,0.72);",
   " neb=mix(neb,vec3(0.62,0.22,0.68),smoothstep(0.46,0.8,n2)*0.55);",
   " col+=neb*cloud*(0.34+0.36*warm);",
   // galactic band
   " vec3 gAxis=normalize(vec3(0.32,0.82,0.47));",
   " float band=exp(-abs(dot(d,gAxis))*5.2);",
   " float dust=fbm(d*6.5+vec3(9.0,2.0,1.0));",
   " float gcore=smoothstep(0.38,0.82,dust);",
   " vec3 gcol=mix(vec3(0.24,0.28,0.62),vec3(1.0,0.84,0.68),gcore);",
   " col+=gcol*band*galaxy*(0.22+0.9*gcore);",
   " col+=mood*band*galaxy*0.12;",
   // stars: three layers
   " vec2 suv=vec2(atan(d.z,d.x),asin(clamp(d.y,-1.0,1.0)));",
   " for(int k=0;k<3;k++){",
   "  float sc=190.0+float(k)*260.0;vec2 uv=suv*sc;vec2 cell=floor(uv);vec2 sf=fract(uv)-0.5;",
   "  float rnd=hash2(cell+float(k)*17.0);",
   "  float tw=0.72+0.28*sin(time*(1.2+rnd*2.6)+rnd*40.0);",
   "  float star=smoothstep(0.9965-float(k)*0.0004,1.0,rnd)*(1.0-smoothstep(0.0,0.18+float(k)*0.03,length(sf)));",
   "  vec3 tint=mix(vec3(0.72,0.86,1.0),vec3(1.0,0.86,0.72),fract(rnd*7.3));",
   "  col+=tint*star*tw*(1.7-float(k)*0.35);",
   " }",
   // sun
   " float sd=max(dot(d,sunDir),0.0);",
   " col+=vec3(0.48,0.62,1.0)*pow(sd,22.0)*0.35;",
   " col+=vec3(1.0,0.82,0.62)*pow(sd,260.0)*1.3;",
   " col+=vec3(1.0,0.95,0.86)*pow(sd,2600.0)*4.5;",
   " gl_FragColor=vec4(col,1.0);",
   " #include <tonemapping_fragment>",
   " #include <colorspace_fragment>",
   "}"
  ].join("\n")
 });
 mat.toneMapped=true;
 vrXe.skyMat=mat;
 sky=addMesh(scene,new T.SphereGeometry(11000,64,40),mat);
 sky.renderOrder=-100;sky.frustumCulled=false;
 vrXe.sky=sky;
 // environment map for metallic paint / glass reflections
 const env=vrXnTex("env",()=>{
  const rnd=seeded(14020);
  const tex=canvasTexture(1024,512,(g,w,h)=>{
   const grad=g.createLinearGradient(0,0,0,h);
   grad.addColorStop(0,"#02040e");grad.addColorStop(.34,"#0b1a44");grad.addColorStop(.46,"#3f4fa8");
   grad.addColorStop(.5,"#a8d8ff");grad.addColorStop(.54,"#4a5fa8");grad.addColorStop(.72,"#111a3a");grad.addColorStop(1,"#03050d");
   g.fillStyle=grad;g.fillRect(0,0,w,h);
   for(let i=0;i<28;i++){
    const x=rnd()*w,y=150+rnd()*190,r=40+rnd()*140;
    const gr=g.createRadialGradient(x,y,1,x,y,r);
    const cols=["rgba(160,120,255,","rgba(80,220,255,","rgba(255,120,210,","rgba(255,190,120,"];
    const c=cols[(rnd()*cols.length)|0];
    gr.addColorStop(0,c+(.16+rnd()*.24).toFixed(3)+")");gr.addColorStop(1,c+"0)");
    g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);
   }
   for(let i=0;i<90;i++){
    g.fillStyle="rgba(230,244,255,"+(.12+rnd()*.4).toFixed(3)+")";
    g.fillRect(rnd()*w,120+rnd()*260,2+rnd()*4,1+rnd()*2);
   }
  });
  tex.mapping=T.EquirectangularReflectionMapping;tex.needsUpdate=true;
  return tex;
 });
 if(environmentRT)environmentRT.dispose();
 environmentRT=pmrem.fromEquirectangular(env);
 scene.environment=environmentRT.texture;
 scene.fog=new T.FogExp2(0x0a1638,.0002);
 camera.far=16000;camera.updateProjectionMatrix();
 vrXe.fogPal=VR_XN_PAL[0];
 vrXnApplyPalette(0,0);
}
function vrXnApplyPalette(s,t){
 if(!vrXe.skyMat||!scene.fog)return;
 const R=VR_XENO_ROUTE;if(!R)return;
 let r=R.regionAt(s);
 const c0=VR_XN_PAL[r],c1=VR_XN_PAL[min(5,r+1)];
 // blend into the next district over the 240 m before its boundary
 const nextB=r<5?R.regions[r].s1:R.L;
 const w=r<5?vrSmoothstep(clamp((s-(nextB-120))/240,0,1)):0;
 const P=VR_XN_PAL[0],Q=VR_XN_PAL[r];
 const mixCol=(target,key)=>{
  const a=vrXnColTmp.a.setHex(Q[key]),b=vrXnColTmp.b.setHex(c1[key]);
  target.copy(a).lerp(b,w);
 };
 mixCol(scene.fog.color,"fog");
 scene.fog.density=lerp(Q.density,c1.density,w);
 mixCol(hemi.color,"hemiSky");
 mixCol(hemi.groundColor,"hemiGround");
 hemi.intensity=lerp(Q.hemiI,c1.hemiI,w);
 mixCol(sun.color,"sun");
 sun.intensity=lerp(Q.sunI,c1.sunI,w);
 mixCol(rimLight.color,"rim");
 rimLight.intensity=lerp(Q.rimI,c1.rimI,w);
 renderer.toneMappingExposure=lerp(Q.exp,c1.exp,w);
 // core district gets a living flicker from the reactor
 const flick=1+.055*sin(t*7.1)+.035*cos(t*13.3);
 if(r===4||(r===3&&w>.5))sun.intensity*=flick;
 const u=vrXe.skyMat.uniforms;
 u.time.value=t;
 const ma=vrXnColTmp.a.setHex(Q.mood),mb=vrXnColTmp.b.setHex(c1.mood);
 u.mood.value.copy(ma).lerp(mb,w);
 u.warm.value=lerp(Q.warm,c1.warm,w);
 u.galaxy.value=lerp(Q.galaxy,c1.galaxy,w);
}

/* ---------- centreline samples for the engine ---------- */
function vrXnSamples(){
 const R=vrXnRoute();
 track.length=R.L;
 fineCount=R.L;
 fineSamples=new Array(fineCount);
 for(let i=0;i<fineCount;i++){
  const p=R.tab[i];
  fineSamples[i]={x:p.x,y:p.y,z:p.z,bx:p.x,by:p.y,bz:p.z,angle:p.h,bank:p.bt,width:VR_XENO.halfWidth,s:i};
 }
 sampleCount=Math.round(track.length/STEP);
 samples=[];
 for(let i=0;i<sampleCount;i++){
  const s=i*track.length/sampleCount,p=R.tab[min(R.L,Math.round(s))];
  samples.push({x:p.x,y:p.y,z:p.z,by:p.y,angle:p.h,s});
 }
 const xs=samples.map(p=>p.x),zs=samples.map(p=>p.z);
 mapBounds={
  x:(min(...xs)+max(...xs))/2,
  z:(min(...zs)+max(...zs))/2,
  scale:303/max(max(...xs)-min(...xs),max(...zs)-min(...zs))
 };
 vrTrackGrid=new Map();
 for(const p of samples){
  const key=Math.floor(p.x/VR_GRID_CELL)+"_"+Math.floor(p.z/VR_GRID_CELL);
  if(!vrTrackGrid.has(key))vrTrackGrid.set(key,[]);
  vrTrackGrid.get(key).push(p);
 }
}

/* ---------- road edge energy strips + viaduct keel ---------- */
function vrXnBuildEdgeGlow(){
 const R=VR_XENO_ROUTE,L=R.L;
 const cyan=vrXnGlow(VR_XN_COL.cyan,.95),violet=vrXnGlow(VR_XN_COL.violet,.85);
 const dark=standard(0x0b1428,.42,.78),steel=standard(0x5f7699,.32,.82);
 for(const side of [-1,1]){
  vrSbSweep([[side*8.84,.032],[side*8.98,.032]],0,L,3,side<0?violet:cyan,12,null);
  vrSbSweep([[side*9.62,-.06],[side*9.62,-.58]],0,L,4,dark,12,null);
  vrSbSweep([[side*9.62,-.58],[side*1.5,-.52]],0,L,4,dark,12,null);
 }
 vrSbSweep([[-1.5,-.5],[1.5,-.5]],0,L,4,steel,12,null);
 vrSbSweep([[-.11,-.55],[.11,-.55]],0,L,4,cyan,12,null);
 // under-deck cross ribs and diagonal struts (instanced)
 const struts=[],ties=[];
 for(let s=18;s<L-12;s+=36){
  for(const side of [-1,1]){
   const a=vrXnPoint(s,side*7.7,-.58),b=vrXnPoint(s,side*2.1,-5.2);
   const m=vrSbBeamMatrix(a,b,.42,.5);if(m)struts.push(m);
  }
  ties.push(vrSbBeamMatrix(vrXnPoint(s,-2.1,-5.2),vrXnPoint(s,2.1,-5.2),.36,.42));
  const mid=vrXnPoint(s,0,-5.25);
  const bm=vrXnFrameMatrix(s,0,-5.25).multiply(new T.Matrix4().makeScale(4.4,.28,.7));
  struts.push(bm);
 }
 vrSbInstanced(unitBox,dark,struts.filter(Boolean),false);
 vrXe.stat.struts=struts.length;
}

/* ---------- start / finish megastructures ---------- */
function vrXnBuildStartFinish(){
 const R=VR_XENO_ROUTE,L=R.L;
 const dark=standard(0x0d1730,.38,.8),steel=standard(0x9fb4d4,.26,.88);
 const cyan=vrXnGlow(VR_XN_COL.cyan),gold=vrXnGlow(VR_XN_COL.gold),violet=vrXnGlow(VR_XN_COL.violet);
 // start gantry
 {
  const s=5;
  for(const side of [-1,1]){
   const m=vrXnFrameMatrix(s,side*12.9,9.2).multiply(new T.Matrix4().makeScale(1.15,18.4,1.7));
   vrSbInstanced(unitBox,dark,[m],false);
   const gm=vrXnFrameMatrix(s,side*12.9,9.4).multiply(new T.Matrix4().makeScale(.16,15.5,1.9));
   vrSbInstanced(unitBox,cyan,[gm],false);
  }
  vrSbInstanced(unitBox,steel,[vrXnFrameMatrix(s,0,17.7).multiply(new T.Matrix4().makeScale(27.8,1.3,2.0))],false);
  vrSbInstanced(unitBox,cyan,[vrXnFrameMatrix(s,0,16.95).multiply(new T.Matrix4().makeScale(25.5,.14,.22))],false);
  vrXnSignMesh(s,15.2,24.5,3.05,"XENOTHYR","THE ETERNAL MACHINE WORLD · AETHRYN EXPEDITION","#7df6ff",0,false);
 }
 // finish observatory crown
 {
  const s=L-2.6;
  for(const side of [-1,1]){
   const m=vrXnFrameMatrix(s,side*14.3,10.4).multiply(new T.Matrix4().makeScale(1.5,20.8,2.0));
   vrSbInstanced(unitBox,dark,[m],false);
   const gm=vrXnFrameMatrix(s,side*14.3,10.5).multiply(new T.Matrix4().makeScale(.2,18,2.2));
   vrSbInstanced(unitBox,gold,[gm],false);
  }
  vrSbInstanced(unitBox,steel,[vrXnFrameMatrix(s,0,21.1).multiply(new T.Matrix4().makeScale(31,1.6,2.3))],false);
  vrSbInstanced(unitBox,gold,[vrXnFrameMatrix(s,0,20.2).multiply(new T.Matrix4().makeScale(28.5,.16,.25))],false);
  vrXnSignMesh(s,17.6,27,3.3,"GALACTIC OBSERVATORY","EXPEDITION COMPLETE · 6 DISTRICTS · XENOTHYR","#ffd27a",0,false);
  // golden portal ring
  const ringM=vrXnNeutralMatrix(s,0,1.0);
  const ring=new T.Mesh(new T.TorusGeometry(15.3,.42,8,64),gold);ring.applyMatrix4(ringM);world.add(ring);
  const ring2=new T.Mesh(new T.TorusGeometry(16.4,.16,6,64),vrXnGlow(0xffffff,.7));ring2.applyMatrix4(ringM);world.add(ring2);
  // landing dais + vertical light pillar
  const base=vrXnPoint(L-1.4,0,0);
  const deck=new T.Mesh(new T.CylinderGeometry(26,22,2.2,44),dark);
  deck.position.set(base.x,base.y-3.4,base.z);world.add(deck);
  const deckGlow=new T.Mesh(new T.TorusGeometry(25.4,.22,6,64),gold);
  deckGlow.position.set(base.x,base.y-2.2,base.z);deckGlow.rotation.x=PI/2;world.add(deckGlow);
  const pillar=new T.Mesh(new T.CylinderGeometry(1.2,2.2,260,16,1,true),new T.MeshBasicMaterial({color:0xffd27a,transparent:true,opacity:.18,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false}));
  pillar.position.set(base.x,base.y+128,base.z);world.add(pillar);
  vrXe.finishGlowMat=gold;
 }
}

/* ---------- 18 checkpoint gates + banners ---------- */
function vrXnBuildCheckpoints(){
 const R=VR_XENO_ROUTE,L=R.L;
 const dark=standard(0x111d36,.4,.76),titan=standard(0xb6c8e0,.24,.88);
 const cyan=vrXnGlow(VR_XN_COL.cyan),gold=vrXnGlow(VR_XN_COL.gold);
 const archGeo=new T.TorusGeometry(13.7,.36,8,48,PI);archGeo.translate(0,1.0,0);
 const archGlowGeo=new T.TorusGeometry(13.15,.115,6,48,PI);archGlowGeo.translate(0,1.0,0);
 const finArch=new T.TorusGeometry(14.6,.5,8,52,PI);finArch.translate(0,1.0,0);
 const finGlow=new T.TorusGeometry(13.9,.15,6,52,PI);finGlow.translate(0,1.0,0);
 const rollRing=new T.TorusGeometry(14.6,.34,8,56);
 const rollGlow=new T.TorusGeometry(14.0,.11,6,56);
 const parts=[],glowParts=[],finParts=[],finGlowParts=[],pylons=[],rollParts=[],rollGlowParts=[];
 for(const cp of R.checkpoints){
  const s=clamp(cp.s,1,L-2.2);
  const inRoll=s>R.roll.s0-10&&s<R.roll.s1+10;
  if(inRoll){
   rollParts.push({geo:rollRing,matrix:vrXnNeutralMatrix(s,0,1.0)});
   rollGlowParts.push({geo:rollGlow,matrix:vrXnNeutralMatrix(s,0,1.0)});
   for(let k=0;k<4;k++){
    const a=PI*.25+k*PI*.5;
    const m=vrXnNeutralMatrix(s,Math.cos(a)*15.1,Math.sin(a)*15.1+1.0).multiply(new T.Matrix4().makeScale(.8,1.5,.8));
    pylons.push(m);
   }
  }else if(cp.finish){
   finParts.push({geo:finArch,matrix:vrXnFrameMatrix(s,0,0)});
   finGlowParts.push({geo:finGlow,matrix:vrXnFrameMatrix(s,0,0)});
   for(const side of [-1,1])pylons.push(vrXnFrameMatrix(s,side*13.8,.8).multiply(new T.Matrix4().makeScale(1.35,2.5,1.8)));
  }else{
   parts.push({geo:archGeo,matrix:vrXnFrameMatrix(s,0,0)});
   glowParts.push({geo:archGlowGeo,matrix:vrXnFrameMatrix(s,0,0)});
   for(const side of [-1,1])pylons.push(vrXnFrameMatrix(s,side*13.0,.8).multiply(new T.Matrix4().makeScale(1.25,2.4,1.7)));
  }
  // holographic banner above every checkpoint
  if(!cp.finish){
   const title="CHECKPOINT "+String(cp.i).padStart(2,"0");
   const sub=cp.zone+" · "+VR_XN_REGION_META[cp.region].name;
   vrXnSignMesh(s,17.4,inRoll?14.5:17.5,2.35,title,sub,VR_XN_REGION_META[cp.region].color,0,true);
  }
 }
 const addMerged=(items,mat)=>{if(!items.length)return null;const m=new T.Mesh(vrSbMerge(items),mat);world.add(m);return m;};
 addMerged(parts,titan);
 vrXe.checkpointGlowMat=cyan;
 addMerged(glowParts,cyan);
 addMerged(finParts,gold);
 addMerged(finGlowParts,gold);
 addMerged(rollParts,titan);
 addMerged(rollGlowParts,cyan);
 vrSbInstanced(unitBox,dark,pylons,false);
 vrXe.stat.checkGates=R.checkpoints.length;
}

/* ---------- DISTRICT 01 — ARRIVAL EXPANSE ---------- */
function vrXnBuildArrival(){
 const R=VR_XENO_ROUTE,r1=R.regions[0],rnd=seeded(140101);
 // crystalline terrain plate under the arrival causeway
 {
  const g=new T.PlaneGeometry(3400,3300,58,58);
  g.rotateX(-PI/2);
  const pos=g.attributes.position,col=new Float32Array(pos.count*3);
  const cA=new T.Color(0x0c1438),cB=new T.Color(0x2a1b5e),cC=new T.Color(0x0f4a6a),tmp=new T.Color();
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i)-120,z=pos.getZ(i)-620;
   const y=18+8*sin(x*.0042+1.2)*cos(z*.0036)+5*sin(x*.012+z*.009)+3.5*cos(z*.02-x*.007);
   pos.setY(i,max(8,min(46,y)));
   pos.setX(i,x);pos.setZ(i,z);
   const t=clamp((y-8)/38,0,1),n=.5+.5*sin(x*.03)*cos(z*.027);
   tmp.copy(cA).lerp(cB,clamp(t*.9+n*.25,0,1)).lerp(cC,clamp(n*.45,0,.5));
   col[i*3]=tmp.r;col[i*3+1]=tmp.g;col[i*3+2]=tmp.b;
  }
  g.setAttribute("color",new T.BufferAttribute(col,3));
  g.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.4,flatShading:true,emissive:0x0a1438,emissiveIntensity:.42});
  const m=new T.Mesh(g,mat);m.receiveShadow=true;world.add(m);
 }
 // crystal fields
 {
  const geo=new T.OctahedronGeometry(1,0);
  const mat=new T.MeshStandardMaterial({color:0xffffff,roughness:.16,metalness:.42,emissive:0x16306a,emissiveIntensity:.6,envMapIntensity:1.4,flatShading:true});
  const pal=[0x2a5cff,0x5ff2ff,0x9a6cff,0xff5fd0,0x4fffe0,0x7f8cff,0xffb86c];
  const list=[],rnd2=seeded(140102);
  for(let i=0;i<185;i++){
   const s=30+rnd2()*(r1.s1-70),side=rnd2()<.5?-1:1;
   const near=rnd2()<.42;
   const lat=VR_XENO.halfWidth+14+(near?rnd2()*28:28+rnd2()*165);
   const h=(near?7+rnd2()*26:16+Math.pow(rnd2(),1.7)*74);
   const w=1.3+rnd2()*(near?3.4:6.2);
   const base=vrXnPoint(s,0,0),nf=vrXnNeutralFrame(s);
   const x=base.x+nf.R.x*side*lat,z=base.z+nf.R.z*side*lat;
   const y=16+rnd2()*18+h*.5;
   const m=new T.Matrix4().compose(
    new T.Vector3(x,y,z),
    new T.Quaternion().setFromEuler(new T.Euler((rnd2()-.5)*.22,rnd2()*TAU,(rnd2()-.5)*.22)),
    new T.Vector3(w,h*.5,w)
   );
   list.push({m,c:pal[(rnd2()*pal.length)|0]});
  }
  vrSbInstanced(geo,mat,list,false);
  // floating crystal shards
  const floaters=[],rnd3=seeded(140103);
  for(let i=0;i<48;i++){
   const s=60+rnd3()*(r1.s1-100),side=rnd3()<.5?-1:1,lat=30+rnd3()*120;
   const p=vrXnNeutralPoint(s,side*lat,25+rnd3()*95);
   const sc=1.2+rnd3()*4.4;
   const m=new T.Matrix4().compose(p,new T.Quaternion().setFromEuler(new T.Euler(rnd3()*3,rnd3()*6,rnd3()*3)),new T.Vector3(sc,sc*(2.2+rnd3()*2.6),sc));
   floaters.push({m,c:pal[(rnd3()*pal.length)|0]});
  }
  vrSbInstanced(geo,mat,floaters,false);
  vrXe.stat.crystals=list.length+floaters.length;
 }
 // glowing energy pools
 {
  const tex=vrXnPoolTex();
  const mat=new T.MeshBasicMaterial({map:tex,transparent:true,opacity:.62,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false});
  for(const [x,z,w,d] of [[-430,-420,330,230],[430,-780,360,250],[-560,-980,300,220]]){
   const m=new T.Mesh(new T.PlaneGeometry(w,d),mat);
   m.rotation.x=-PI/2;m.position.set(x,18.5,z);world.add(m);
  }
 }
 // landing beacons along the causeway
 {
  const pyl=[],tips=[],rnd4=seeded(140104);
  for(let s=70;s<r1.s1-30;s+=118){
   for(const side of [-1,1]){
    pyl.push(vrXnFrameMatrix(s,side*(VR_XENO.halfWidth+5.2),3.6).multiply(new T.Matrix4().makeScale(.42,7.2,.42)));
    tips.push({m:vrXnFrameMatrix(s,side*(VR_XENO.halfWidth+5.2),7.5).multiply(new T.Matrix4().makeScale(.7,.7,.7)),c:side<0?VR_XN_COL.cyan:VR_XN_COL.amber});
   }
  }
  vrSbInstanced(unitBox,standard(0x182848,.35,.82),pyl,false);
  vrSbInstanced(new T.SphereGeometry(1,8,6),vrXnGlow(0xffffff),tips,false);
 }
 // low crystal mesas / floating rock
 {
  const mat=standard(0x141c3c,.58,.5);
  const list=[],rnd5=seeded(140105);
  for(let i=0;i<22;i++){
   const s=40+rnd5()*(r1.s1-60),side=rnd5()<.5?-1:1,lat=45+rnd5()*130;
   const p=vrXnNeutralPoint(s,side*lat,10+rnd5()*45);
   const sc=3+rnd5()*7;
   list.push({m:new T.Matrix4().compose(p,new T.Quaternion().setFromEuler(new T.Euler(rnd5()*3,rnd5()*6,rnd5()*3)),new T.Vector3(sc,sc*.55,sc)),c:0x1a2a55});
  }
  vrSbInstanced(new T.OctahedronGeometry(1,0),mat,list,false);
 }
}

/* ---------- DISTRICT 02 — ENDLESS MEGACITY ---------- */
function vrXnBuildMegacity(){
 const R=VR_XENO_ROUTE,r2=R.regions[1],rnd=seeded(140201);
 const yBase=96;
 // city deck
 {
  const tex=vrXnGridTex().clone();tex.needsUpdate=true;tex.repeat.set(14,10);
  const mat=new T.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:0x4f7cff,emissiveIntensity:.5,color:0x1b2a4e,roughness:.44,metalness:.62});
  const m=new T.Mesh(new T.PlaneGeometry(4600,3500),mat);m.rotation.x=-PI/2;m.position.set(180,yBase,-2150);world.add(m);
 }
 const texA=vrXnFacadeTex(0),texB=vrXnFacadeTex(1);
 const matSpire=new T.MeshStandardMaterial({map:texA,emissiveMap:texA,emissive:0xffffff,emissiveIntensity:.62,color:0xbfd2ff,roughness:.32,metalness:.58,envMapIntensity:1.1});
 const matBlock=new T.MeshStandardMaterial({map:texB,emissiveMap:texB,emissive:0xffffff,emissiveIntensity:.6,color:0xe0c8ff,roughness:.34,metalness:.55,envMapIntensity:1.05});
 const geoSpire=new T.CylinderGeometry(.55,1,1,6);
 const tint=[0xb8c8ff,0xd8b8ff,0xffc8e8,0x9fe8ff,0xc8b0ff,0xffd8c0];
 const spires=[],blocks=[],spireTops=[],antennas=[],tips=[];
 const rnd2=seeded(140202);
 const addTower=(s,side,lat,h,w,kind)=>{
  const base=vrXnPoint(s,0,0),nf=vrXnNeutralFrame(s);
  const x=base.x+nf.R.x*side*lat,z=base.z+nf.R.z*side*lat;
  const ry=-nf.h+rnd2()*.7;
  const m=new T.Matrix4().compose(new T.Vector3(x,yBase+h*.5,z),new T.Quaternion().setFromEuler(new T.Euler(0,ry,0)),new T.Vector3(w,h,w));
  const c=tint[(rnd2()*tint.length)|0];
  if(kind===0)spires.push({m,c});else blocks.push({m,c});
  if(rnd2()<.42){
   const ah=18+rnd2()*42;
   antennas.push(new T.Matrix4().compose(new T.Vector3(x,yBase+h+ah*.5,z),new T.Quaternion().setFromEuler(new T.Euler(0,ry,0)),new T.Vector3(1.1,ah,1.1)));
   tips.push({m:new T.Matrix4().compose(new T.Vector3(x,yBase+h+ah+1,z),new T.Quaternion(),new T.Vector3(1.2,1.2,1.2)),c:rnd2()<.5?VR_XN_COL.cyan:VR_XN_COL.magenta});
  }
 };
 for(let s=r2.s0+26;s<r2.s1-22;s+=58){
  for(const side of [-1,1]){
   const lat=VR_XENO.halfWidth+17+rnd2()*9;
   const h=64+rnd2()*125,w=9+rnd2()*7;
   addTower(s+rnd2()*22,side,lat,h,w,rnd2()<.55?0:1);
  }
 }
 for(let s=r2.s0+10;s<r2.s1-10;s+=66){
  for(const side of [-1,1]){
   const lat=VR_XENO.halfWidth+54+rnd2()*82;
   const h=118+rnd2()*238,w=14+rnd2()*17;
   addTower(s+rnd2()*30,side,lat,h,w,rnd2()<.6?0:1);
  }
 }
 vrSbInstanced(geoSpire,matSpire,spires,false);
 vrSbInstanced(unitBox,matBlock,blocks,false);
 vrSbInstanced(unitBox,standard(0x1a2746,.35,.82),antennas,false);
 vrSbInstanced(new T.SphereGeometry(1,8,6),vrXnGlow(0xffffff),tips,false);
 vrXe.stat.towers=spires.length+blocks.length;
 // overhead skybridges
 {
  const beams=[],glow=[],dark=standard(0x101c36,.38,.8);
  for(const s of [r2.s0+240,r2.s0+640,r2.s0+1040,r2.s0+1440,r2.s0+1780]){
   const a=vrXnNeutralPoint(s,-52,30),b=vrXnNeutralPoint(s,52,30);
   const m=vrSbBeamMatrix(a,b,1.6,1.25);if(m)beams.push(m);
   const g=vrSbBeamMatrix(vrXnNeutralPoint(s,-50,29.2),vrXnNeutralPoint(s,50,29.2),.14,.16);if(g)glow.push(g);
   for(const side of [-1,1]){
    const p=vrXnNeutralPoint(s,side*48,30),base=vrXnNeutralPoint(s,side*48,0);
    const pm=vrSbBeamMatrix(base,new T.Vector3(p.x,p.y,p.z),1.2,1.2);if(pm)beams.push(pm);
   }
  }
  vrSbInstanced(unitBox,dark,beams,false);
  vrSbInstanced(unitBox,vrXnGlow(VR_XN_COL.cyan,.9),glow,false);
 }
 // Colossal Ascendant Spire with rotating halo rings
 {
  const s=r2.s0+(r2.s1-r2.s0)*.58;
  const base=vrXnNeutralPoint(s,-86,0);base.y=yBase-6;
  const grp=new T.Group();grp.position.copy(base);world.add(grp);
  const mat=new T.MeshStandardMaterial({map:texA,emissiveMap:texA,emissive:0xffffff,emissiveIntensity:.7,color:0xcfe0ff,roughness:.3,metalness:.62,envMapIntensity:1.2});
  const body=new T.Mesh(new T.CylinderGeometry(11,36,560,8,1),mat);body.position.y=280;grp.add(body);
  const crown=new T.Mesh(new T.CylinderGeometry(2.2,9,86,6),standard(0xa8bde0,.24,.9));crown.position.y=596;grp.add(crown);
  const beacon=new T.Mesh(new T.SphereGeometry(5.2,16,12),vrXnGlow(0xffd27a));beacon.position.y=642;grp.add(beacon);
  const haloCols=[0x63efff,0xff5fd0,0xffd27a,0xa878ff];
  [218,300,384,462].forEach((y,i)=>{
   const rg=new T.Group();rg.position.y=y;rg.rotation.x=(i%2?.22:-.18);rg.rotation.z=(i%3-.8)*.16;
   const ring=new T.Mesh(new T.TorusGeometry(52+i*13,1.25-i*.16,8,64),i%2?vrXnGlow(haloCols[i]):standard(0xbfd2f0,.24,.9));
   ring.rotation.x=PI/2;rg.add(ring);
   const glow=new T.Mesh(new T.TorusGeometry(52+i*13,2.1-i*.24,6,64),vrXnGlow(haloCols[i],.28));glow.rotation.x=PI/2;rg.add(glow);
   grp.add(rg);
   vrXe.haloRings.push({g:rg,ax:(i%2?.12:-.09),ay:.22+i*.06,az:(i%2?-1:1)*(.16+i*.03)});
  });
  // spire flood base ring
  const baseRing=new T.Mesh(new T.TorusGeometry(46,1.6,8,56),vrXnGlow(0x63efff,.55));
  baseRing.rotation.x=PI/2;baseRing.position.y=6;grp.add(baseRing);
 }
 // sky traffic hoppers (28 instanced craft)
 {
  const data=[],rnd3=seeded(140203);
  const minS=r2.s0-120,maxS=r2.s1+120;
  for(let i=0;i<28;i++){
   const dir=rnd3()<.5?1:-1;
   data.push({
    minS,maxS,phase:rnd3()*(maxS-minS),speed:34+rnd3()*44,dir,
    lat:(rnd3()<.5?-1:1)*(18+rnd3()*58),h:22+rnd3()*96,
    size:.7+rnd3()*.5,c:[0x63efff,0xff5fd0,0xffd27a,0xa878ff][(rnd3()*4)|0]
   });
  }
  const mat=vrXnGlow(0xffffff);
  const mesh=new T.InstancedMesh(unitBox,mat,data.length);
  mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const c=new T.Color();
  for(let i=0;i<data.length;i++){mesh.setMatrixAt(i,new T.Matrix4());mesh.setColorAt(i,c.setHex(data[i].c));}
  mesh.instanceColor.needsUpdate=true;world.add(mesh);
  vrXe.movers=mesh;vrXe.moverData=data;
 }
}

/* ---------- DISTRICT 03 — DIMENSIONAL ENGINEERING COMPLEX ---------- */
function vrXnBuildDimensional(){
 const R=VR_XENO_ROUTE,r3=R.regions[2],rnd=seeded(140301);
 const dark=standard(0x101a34,.4,.78),steel=standard(0x9fb6d8,.26,.88),titan=standard(0xc6d6ee,.22,.9);
 // ---- real 4D tesseract projections (16 vertices, 32 edges, XW + YZ rotation)
 const anchors=[
  [r3.s0+140,-52,34,17,.45,.33,0x63efff],
  [r3.s0+380,56,42,20,-.36,.42,0xa878ff],
  [r3.s0+600,-58,30,15,.52,-.28,0xff5fd0],
  [R.roll.s0+210,52,32,18,.34,.47,0x4fffe0],
  [R.roll.s1+160,-56,40,21,-.42,.31,0xffd27a],
  [r3.s1-130,48,34,16,.4,-.36,0x63efff]
 ];
 const edgeList=[];
 for(let i=0;i<16;i++)for(let b=0;b<4;b++){const j=i^(1<<b);if(j>i)edgeList.push([i,j]);}
 for(const a of anchors){
  const nf=vrXnNeutralFrame(a[0]),p=vrXnNeutralPoint(a[0],a[1],a[2]);
  vrXe.tesseracts.push({
   anchor:p,R:nf.R.clone(),U:nf.U.clone(),F:nf.F.clone(),
   size:a[3],sa:a[4],sb:a[5],phase:rnd()*TAU,color:a[6],thick:max(.26,a[3]*.019),latAbs:abs(a[1])
  });
 }
 {
  const nT=vrXe.tesseracts.length;
  const edgeGeo=new T.BoxGeometry(1,1,1);
  const edgeMat=vrXnGlow(0xffffff);
  const em=new T.InstancedMesh(edgeGeo,edgeMat,nT*32);
  em.frustumCulled=false;em.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const dotGeo=new T.SphereGeometry(1,8,6);
  const dotMat=vrXnGlow(0xffffff);
  const dm=new T.InstancedMesh(dotGeo,dotMat,nT*16);
  dm.frustumCulled=false;dm.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const c=new T.Color(),ident=new T.Matrix4();
  let ei=0,di=0;
  for(const t of vrXe.tesseracts){
   for(let k=0;k<32;k++){em.setMatrixAt(ei,ident);em.setColorAt(ei,c.setHex(t.color));ei++;}
   for(let k=0;k<16;k++){dm.setMatrixAt(di,ident);dm.setColorAt(di,c.setHex(k%4===0?0xffffff:t.color));di++;}
  }
  em.instanceColor.needsUpdate=true;dm.instanceColor.needsUpdate=true;
  world.add(em,dm);
  vrXe.tesseractEdges=em;vrXe.tesseractDots=dm;
 }
 // ---- Dimensional Fold corridor: neutral circular tube around the rolling ribbon
 {
  const a0=R.roll.s0-16,a1=R.roll.s1+16;
  const ringGeo=new T.TorusGeometry(15.65,.26,6,40);
  const rings=[];
  let k=0;
  for(let s=a0;s<=a1+.01;s+=9){
   rings.push({m:vrXnNeutralMatrix(s,0,0),c:(k%2?VR_XN_COL.violet:VR_XN_COL.cyan)});k++;
  }
  vrSbInstanced(ringGeo,vrXnGlow(0xffffff),rings,false);
  const beams=[],glows=[];
  for(let a=0;a<8;a++){
   const ang=a*TAU/8,cx=cos(ang),sy=sin(ang);
   for(let s=a0;s<a1-6;s+=12){
    const p=vrXnNeutralPoint(s,cx*15.95,sy*15.95),q=vrXnNeutralPoint(s+12,cx*15.95,sy*15.95);
    const m=vrSbBeamMatrix(p,q,.34,.34);if(m)beams.push(m);
    if(a%2===0){
     const g=vrSbBeamMatrix(vrXnNeutralPoint(s,cx*16.12,sy*16.12),vrXnNeutralPoint(s+12,cx*16.12,sy*16.12),.11,.11);
     if(g)glows.push({m:g,c:a%4===0?VR_XN_COL.violet:VR_XN_COL.cyan});
    }
   }
  }
  vrSbInstanced(unitBox,steel,beams,false);
  vrSbInstanced(unitBox,vrXnGlow(0xffffff),glows,false);
  for(const s of [a0-2,a1+2]){
   const m=vrXnNeutralMatrix(s,0,0);
   const ring=new T.Mesh(new T.TorusGeometry(17.4,.55,8,64),vrXnGlow(0xa878ff));ring.applyMatrix4(m);world.add(ring);
   const ring2=new T.Mesh(new T.TorusGeometry(18.7,.15,6,64),vrXnGlow(0x63efff,.8));ring2.applyMatrix4(m);world.add(ring2);
   for(const a of [0,PI/2,PI,PI*1.5]){
    const pm=vrXnNeutralMatrix(s,cos(a)*18.4,sin(a)*18.4).multiply(new T.Matrix4().makeScale(1.4,2.2,1.8));
    vrSbInstanced(unitBox,dark,[pm],false);
   }
  }
  vrXe.stat.corridorRings=rings.length;
 }
 // ---- district frame gates + holographic signs
 {
  const gateDefs=[
   [r3.s0+34,"DIMENSIONAL COMPLEX","TESSERACT PROJECTIONS · QUANTUM DISTRICT","#b58cff"],
   [R.roll.s0-34,"DIMENSIONAL FOLD","360° FRAME INVERSION · 420 M","#d09bff"],
   [R.roll.s1+34,"FRACTAL GATES","DIMENSIONAL ENGINEERING COMPLEX","#63efff"],
   [r3.s1-34,"CELESTIAL OCEAN","RING HORIZON · SUSPENDED HIGHWAY","#45f2ff"]
  ];
  const parts=[],glowParts=[];
  for(const [s,title,sub,color] of gateDefs){
   const sgn=clamp(s,10,R.L-10);
   for(const side of [-1,1]){
    parts.push(vrXnNeutralMatrix(sgn,side*16.1,11.2).multiply(new T.Matrix4().makeScale(1.4,22.4,1.8)));
    glowParts.push({m:vrXnNeutralMatrix(sgn,side*16.1,11.4).multiply(new T.Matrix4().makeScale(.16,19.5,2.0)),c:parseInt(color.slice(1),16)});
   }
   parts.push(vrXnNeutralMatrix(sgn,0,22.8).multiply(new T.Matrix4().makeScale(34,1.3,2.1)));
   glowParts.push({m:vrXnNeutralMatrix(sgn,0,21.9).multiply(new T.Matrix4().makeScale(31.5,.14,.25)),c:parseInt(color.slice(1),16)});
   vrXnSignMesh(sgn,19.6,25.5,3.0,title,sub,color,0,true);
  }
  vrSbInstanced(unitBox,dark,parts,false);
  vrSbInstanced(unitBox,vrXnGlow(0xffffff),glowParts,false);
 }
 // ---- floating holographic data slabs
 {
  const list=[],rnd2=seeded(140302);
  for(let i=0;i<24;i++){
   const s=r3.s0+30+rnd2()*(r3.s1-r3.s0-60),side=rnd2()<.5?-1:1;
   if(s>R.roll.s0-24&&s<R.roll.s1+24)continue;
   const lat=VR_XENO.halfWidth+12+rnd2()*17,h=5+rnd2()*15;
   const m=vrXnNeutralMatrix(s,side*lat,h).multiply(new T.Matrix4().makeScale(.22,2.6+rnd2()*2.4,5.5+rnd2()*5.5));
   list.push({m,c:[0x63efff,0xa878ff,0xff5fd0,0x4fffe0][(rnd2()*4)|0]});
  }
  vrSbInstanced(unitBox,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.46,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,side:T.DoubleSide}),list,false);
 }
 // ---- phase gateways + destination beacons
 {
  const ringMat=vrXnGlow(0xb58cff),innerMat=vrXnGlow(0x63efff,.9),outerMat=vrXnGlow(0xff5fd0,.6);
  for(const g of R.phaseGates){
   const grp=new T.Group();
   grp.position.copy(vrXnPoint(g.s,0,1.25));
   grp.quaternion.setFromRotationMatrix(vrXnFrameMatrix(g.s,0,0));
   const spin=new T.Group();grp.add(spin);
   const r1=new T.Mesh(new T.TorusGeometry(13.2,.34,8,56),ringMat);
   const r2=new T.Mesh(new T.TorusGeometry(11.2,.09,6,48),innerMat);
   const r3=new T.Mesh(new T.TorusGeometry(15.1,.12,6,56),outerMat);
   spin.add(r1,r2,r3);
   const shardMat=vrXnGlow(0xd9b8ff,.95),shardGeo=new T.OctahedronGeometry(.58,0);
   for(let k=0;k<8;k++){
    const a=k*TAU/8,sh=new T.Mesh(shardGeo,shardMat);
    sh.position.set(cos(a)*14.25,sin(a)*14.25,0);sh.scale.set(1,1.7,1);spin.add(sh);
   }
   // frame pylons and lintels
   for(const side of [-1,1]){
    const p=new T.Mesh(unitBox,dark);p.position.set(side*15.6,6.4,0);p.scale.set(1.5,15.2,1.9);grp.add(p);
    const gl=new T.Mesh(unitBox,ringMat);gl.position.set(side*15.6,6.6,.98);gl.scale.set(.16,12.6,.12);grp.add(gl);
    const gl2=new T.Mesh(unitBox,innerMat);gl2.position.set(side*15.6,6.6,-.98);gl2.scale.set(.16,12.6,.12);grp.add(gl2);
   }
   const top=new T.Mesh(unitBox,dark);top.position.set(0,15.2,0);top.scale.set(33.5,1.25,1.9);grp.add(top);
   const bot=new T.Mesh(unitBox,dark);bot.position.set(0,-2.9,0);bot.scale.set(33.5,.9,1.9);grp.add(bot);
   const topGlow=new T.Mesh(unitBox,ringMat);topGlow.position.set(0,14.5,1.0);topGlow.scale.set(31.5,.12,.12);grp.add(topGlow);
   world.add(grp);
   vrXe.phaseSpins.push({grp,spin,gate:g,phase:g.id*1.3});
   // destination beacon: two floating violet rings above the exit point
   const beacon=new T.Group();
   beacon.position.copy(vrXnPoint(g.exitS,0,14.2));
   const b1=new T.Mesh(new T.TorusGeometry(2.4,.12,6,36),ringMat);
   const b2=new T.Mesh(new T.TorusGeometry(3.5,.07,6,36),innerMat);b2.rotation.x=PI/2;
   const core=new T.Mesh(new T.OctahedronGeometry(.9,0),vrXnGlow(0xffffff,.9));core.scale.set(1,1.7,1);
   beacon.add(b1,b2,core);world.add(beacon);
   vrXe.phaseSpins.push({grp:beacon,spin:beacon,gate:g,phase:g.id*2.1,beacon:true});
  }
  vrXe.stat.phaseGates=R.phaseGates.length;
 }
}

/* ---------- DISTRICT 04 — CELESTIAL OCEAN ---------- */
function vrXnBuildOcean(){
 const R=VR_XENO_ROUTE,r4=R.regions[3],L=R.L;
 const titan=standard(0xc6d6ee,.22,.9);
 // ---- reflective alien ocean (custom shader, displaced waves)
 {
  const geo=new T.PlaneGeometry(5600,4400,110,86);
  geo.rotateX(-PI/2);
  const mat=new T.ShaderMaterial({
   uniforms:{
    uTime:{value:0},
    uSun:{value:new T.Vector3(-.36,.34,.52).normalize()},
    uDeep:{value:new T.Color(0x04142e)},
    uShallow:{value:new T.Color(0x0b6a8a)},
    uGlow:{value:new T.Color(0x45f2ff)},
    uWarm:{value:new T.Color(0xff7fd8)}
   },
   side:T.DoubleSide,fog:false,
   vertexShader:[
    "uniform float uTime;varying vec3 vWorld;",
    "float wv(vec2 p,float t){return sin(p.x*0.55+t*0.9)*0.55+sin(p.y*0.71-t*0.7)*0.45+sin((p.x+p.y)*0.33+t*0.45)*0.6+sin((p.x-p.y)*1.12-t*1.3)*0.22;}",
    "void main(){",
    " vec3 p=position;",
    " float w=wv(p.xz*0.035,uTime)*1.9+wv(p.xz*0.09+7.0,uTime*1.4)*0.65;",
    " p.y+=w;",
    " vec4 wp=modelMatrix*vec4(p,1.0);vWorld=wp.xyz;",
    " gl_Position=projectionMatrix*viewMatrix*wp;",
    "}"
   ].join("\n"),
   fragmentShader:[
    "uniform float uTime;uniform vec3 uSun,uDeep,uShallow,uGlow,uWarm;varying vec3 vWorld;",
    "float hash2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
    "float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash2(i),hash2(i+vec2(1.0,0.0)),f.x),mix(hash2(i+vec2(0.0,1.0)),hash2(i+vec2(1.0,1.0)),f.x),f.y);}",
    "float fbm(vec2 p){float s=0.0;float a=0.5;for(int i=0;i<5;i++){s+=noise(p)*a;p=p*2.07+vec2(3.1,7.7);a*=0.5;}return s;}",
    "float wv(vec2 p,float t){return sin(p.x*0.55+t*0.9)*0.55+sin(p.y*0.71-t*0.7)*0.45+sin((p.x+p.y)*0.33+t*0.45)*0.6+sin((p.x-p.y)*1.12-t*1.3)*0.22;}",
    "void main(){",
    " vec2 p=vWorld.xz;",
    " float e=1.8;",
    " float h0=wv(p*0.035,uTime)*1.9+wv(p*0.09+7.0,uTime*1.4)*0.65;",
    " float hx=wv((p+vec2(e,0.0))*0.035,uTime)*1.9+wv((p+vec2(e,0.0))*0.09+7.0,uTime*1.4)*0.65;",
    " float hz=wv((p+vec2(0.0,e))*0.035,uTime)*1.9+wv((p+vec2(0.0,e))*0.09+7.0,uTime*1.4)*0.65;",
    " vec3 n=normalize(vec3(-(hx-h0)/e,1.0,-(hz-h0)/e));",
    " vec3 V=normalize(cameraPosition-vWorld);",
    " float fres=pow(1.0-clamp(dot(n,V),0.0,1.0),3.2);",
    " float depthT=clamp(0.5+0.5*fbm(p*0.006+vec2(uTime*0.01,0.0))-0.22,0.0,1.0);",
    " vec3 col=mix(uDeep,uShallow,depthT*0.72);",
    // bioluminescent currents
    " float cur=fbm(p*0.0042+vec2(uTime*0.012,uTime*0.007));",
    " float fil=smoothstep(0.56,0.8,cur);",
    " float pulse=0.5+0.5*sin(p.x*0.019+p.y*0.013+uTime*0.55+cur*6.0);",
    " col+=uGlow*fil*(0.24+0.34*pulse);",
    " col+=uWarm*smoothstep(0.64,0.86,fbm(p*0.0028-vec2(uTime*0.008,0.0)))*0.16;",
    // wave crests + sun glitter
    " float crest=smoothstep(1.2,2.6,h0)*0.16;col+=vec3(0.35,0.8,0.95)*crest;",
    " vec3 H=normalize(normalize(uSun)+V);",
    " float spec=pow(max(dot(n,H),0.0),180.0);",
    " col+=vec3(1.0,0.9,0.78)*spec*2.2;",
    " col=mix(col,uDeep*0.55+vec3(0.02,0.12,0.26),fres*0.52);",
    " gl_FragColor=vec4(col,1.0);",
    " #include <tonemapping_fragment>",
    " #include <colorspace_fragment>",
    "}"
   ].join("\n")
  });
  const m=new T.Mesh(geo,mat);m.position.set(0,82,-5200);m.frustumCulled=false;world.add(m);
  vrXe.oceanMat=mat;
 }
 // ---- suspended glass highway shell + ribs
 {
  const oS0=r4.s0+26,oS1=r4.s1-22;
  const glass=new T.MeshPhysicalMaterial({color:0x86d8ff,roughness:.08,metalness:.06,clearcoat:1,clearcoatRoughness:.05,transparent:true,opacity:.075,side:T.DoubleSide,depthWrite:false,envMapIntensity:1.2});
  vrSbSweep(vrSbArchProfile(13.6,10,1.0),oS0,oS1,4,glass,14,null);
  const ribGeo=new T.TorusGeometry(13.35,.17,3,10,PI);ribGeo.translate(0,1.0,0);
  const ribs=[];
  for(let s=oS0;s<=oS1;s+=17){
   ribs.push(vrXnFrameMatrix(s,0,0));
   if(Math.round(s)%68===0){
    for(const side of [-1,1]){
     ribs.push(vrXnFrameMatrix(s,side*9.2,.5).multiply(new T.Matrix4().makeScale(.55,1.35,.55)));
    }
   }
  }
  vrSbInstanced(ribGeo,titan,ribs,false);
  const cyan=vrXnGlow(VR_XN_COL.cyan,.9),violet=vrXnGlow(VR_XN_COL.violet,.8);
  for(const side of [-1,1]){
   vrSbSweep([[side*9.05,.82],[side*9.05,.95]],oS0,oS1,3,side<0?violet:cyan,12,null);
   vrSbSweep([[side*9.62,6.15],[side*9.78,6.34]],oS0,oS1,4,side<0?cyan:violet,12,null);
  }
 }
 // ---- levitation tethers from the deck to the ocean surface
 {
  const beams=[],discs=[],glowRings=[],midRings=[];
  for(let s=r4.s0+70;s<r4.s1-40;s+=108){
   const p=vrXnPoint(s,0,-.9),topY=p.y;
   const botY=82.6;
   const a=new T.Vector3(p.x,topY,p.z),b=new T.Vector3(p.x,botY,p.z);
   const m=vrSbBeamMatrix(a,b,1.15,1.15);if(m)beams.push(m);
   discs.push(new T.Matrix4().compose(new T.Vector3(p.x,82.4,p.z),new T.Quaternion(),new T.Vector3(1,1,1)));
   glowRings.push(new T.Matrix4().compose(new T.Vector3(p.x,83.5,p.z),new T.Quaternion().setFromEuler(new T.Euler(PI/2,0,0)),new T.Vector3(6.4,6.4,6.4)));
   midRings.push(new T.Matrix4().compose(new T.Vector3(p.x,lerp(botY,topY,.42),p.z),new T.Quaternion().setFromEuler(new T.Euler(PI/2,0,0)),new T.Vector3(3.4,3.4,3.4)));
  }
  vrSbInstanced(unitBox,standard(0x14223e,.38,.8),beams,false);
  vrSbInstanced(new T.CylinderGeometry(6,7.4,1.5,20),standard(0x172a48,.4,.72),discs,false);
  vrSbInstanced(new T.TorusGeometry(1,.035,6,24),vrXnGlow(VR_XN_COL.cyan,.9),glowRings,false);
  vrSbInstanced(new T.TorusGeometry(1,.05,6,24),vrXnGlow(VR_XN_COL.teal,.85),midRings,false);
  vrXe.stat.tethers=beams.length;
 }
 // ---- floating crystal islands
 {
  const rock=standard(0x16264a,.55,.45);
  const crystal=new T.MeshStandardMaterial({color:0xffffff,roughness:.16,metalness:.4,emissive:0x184a66,emissiveIntensity:.65,flatShading:true});
  const bases=[],cry=[],rnd=seeded(140401),pal=[0x45f2ff,0x5ff2ff,0x9a6cff,0x4fffe0,0xff7fd8];
  for(let i=0;i<12;i++){
   const s=r4.s0+60+rnd()*(r4.s1-r4.s0-120),side=rnd()<.5?-1:1,lat=70+rnd()*185;
   const p=vrXnNeutralPoint(s,side*lat,18+rnd()*42);
   const sc=7+rnd()*10;
   bases.push({m:new T.Matrix4().compose(p,new T.Quaternion().setFromEuler(new T.Euler(rnd()*.6,rnd()*6,rnd()*.6)),new T.Vector3(sc,sc*.42,sc)),c:0x16264a});
   for(let k=0;k<5;k++){
    const ox=(rnd()-.5)*sc*1.2,oz=(rnd()-.5)*sc*1.2,hh=6+rnd()*22;
    cry.push({m:new T.Matrix4().compose(new T.Vector3(p.x+ox,p.y+hh*.42,p.z+oz),new T.Quaternion().setFromEuler(new T.Euler((rnd()-.5)*.4,rnd()*6,(rnd()-.5)*.4)),new T.Vector3(1.4+rnd()*2.2,hh*.5,1.4+rnd()*2.2)),c:pal[(rnd()*pal.length)|0]});
   }
  }
  vrSbInstanced(new T.OctahedronGeometry(1,0),rock,bases,false);
  vrSbInstanced(new T.OctahedronGeometry(1,0),crystal,cry,false);
 }
 // ---- ringed moon over the ocean
 {
  const mat=new T.MeshStandardMaterial({map:vrXnMoonTex(),roughness:.62,metalness:.08,emissive:0x1a2a55,emissiveIntensity:.3,fog:false});
  const moon=new T.Mesh(new T.SphereGeometry(300,40,28),mat);
  moon.position.set(1750,560,-5350);world.add(moon);
  const ringTex=vrXnRingTex();
  const ring=new T.Mesh(new T.RingGeometry(420,720,128,4),new T.MeshBasicMaterial({map:ringTex,transparent:true,opacity:.86,side:T.DoubleSide,depthWrite:false,fog:false,toneMapped:false}));
  ring.position.copy(moon.position);ring.rotation.x=-PI/2+.42;ring.rotation.z=.28;world.add(ring);
  vrXe.moons.push({mesh:moon,base:moon.position.clone(),spin:.012,orbit:0,phase:0});
  vrXe.planetRing=ring;
 }
}

/* ---------- DISTRICT 05 — PLANETARY MACHINE CORE ---------- */
function vrXnBuildCore(){
 const R=VR_XENO_ROUTE,core=R.core,r5=R.regions[4];
 const C=new T.Vector3(core.cx,core.cy,core.cz);
 const dark=standard(0x111a30,.38,.82),steel=standard(0x7f96b8,.28,.86),titan=standard(0xc2d3ea,.22,.9);
 const amber=vrXnGlow(0xffb45c),cyan=vrXnGlow(VR_XN_COL.cyan),gold=vrXnGlow(VR_XN_COL.gold),violet=vrXnGlow(VR_XN_COL.violet);
 // ---- plasma reactor sphere
 {
  const mat=new T.ShaderMaterial({
   uniforms:{uTime:{value:0}},
   vertexShader:[
    "varying vec3 vN;varying vec3 vW;varying vec3 vL;",
    "void main(){vL=position;vN=normalize(mat3(modelMatrix)*normal);vec4 wp=modelMatrix*vec4(position,1.0);vW=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;}"
   ].join("\n"),
   fragmentShader:[
    "uniform float uTime;varying vec3 vN;varying vec3 vW;varying vec3 vL;",
    "float hash(vec3 p){p=fract(p*0.3183099+vec3(0.2,0.1,0.3));p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}",
    "float noise(vec3 x){vec3 i=floor(x);vec3 f=fract(x);f=f*f*(3.0-2.0*f);return mix(mix(mix(hash(i+vec3(0,0,0)),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}",
    "float fbm(vec3 p){float s=0.0;float a=0.5;for(int i=0;i<5;i++){s+=noise(p)*a;p=p*2.05+vec3(2.1,4.3,1.7);a*=0.5;}return s;}",
    "void main(){",
    " vec3 n=normalize(vL);",
    " float f1=fbm(n*2.7+vec3(0.0,uTime*0.16,uTime*0.07));",
    " float f2=fbm(n*6.2-vec3(uTime*0.11,0.0,uTime*0.09));",
    " float vein=smoothstep(0.44,0.66,f1+0.35*sin(f2*9.0+uTime*1.4));",
    " vec3 base=mix(vec3(0.12,0.015,0.01),vec3(0.95,0.28,0.05),smoothstep(0.25,0.72,f1));",
    " base=mix(base,vec3(1.0,0.82,0.38),smoothstep(0.58,0.86,f2)*0.8);",
    " base=mix(base,vec3(0.25,0.86,1.0),vein*0.55);",
    " float fres=pow(1.0-clamp(dot(normalize(vN),normalize(cameraPosition-vW)),0.0,1.0),2.6);",
    " base+=vec3(1.0,0.5,0.18)*fres*1.5+vec3(0.3,0.8,1.0)*fres*0.5;",
    " base*=0.82+0.26*sin(uTime*2.2+f1*5.0);",
    " gl_FragColor=vec4(base,1.0);",
    " #include <tonemapping_fragment>",
    " #include <colorspace_fragment>",
    "}"
   ].join("\n")
  });
  const orb=new T.Mesh(new T.SphereGeometry(74,48,32),mat);orb.position.copy(C);world.add(orb);
  vrXe.coreMat=mat;
  // additive halo shells
  for(const [r,op,col] of [[118,.14,0xff8a3c],[168,.08,0x63efff]]){
   const halo=new T.Mesh(new T.SphereGeometry(r,28,18),new T.MeshBasicMaterial({color:col,transparent:true,opacity:op,blending:T.AdditiveBlending,depthWrite:false,side:T.BackSide,toneMapped:false}));
   halo.position.copy(C);world.add(halo);
  }
  const glow=new T.Sprite(new T.SpriteMaterial({map:vrGlowTexture(),color:0xff9a4d,transparent:true,opacity:.5,depthWrite:false,blending:T.AdditiveBlending}));
  glow.position.copy(C);glow.scale.set(430,430,1);world.add(glow);
  // reactor lights
  const l1=new T.PointLight(0xff9a4d,2400,900,1.7);l1.position.copy(C);world.add(l1);
  const l2=new T.PointLight(0x63efff,1000,560,2.0);l2.position.set(C.x,C.y+130,C.z);world.add(l2);
  vrXe.coreLights=[{light:l1,base:2400,phase:0},{light:l2,base:1000,phase:2.1}];
 }
 // ---- containment armillary rings
 {
  const defs=[
   {R:112,tube:2.2,glow:.32,rx:.62,rz:.3,sx:.05,sy:.14,sz:.08,col:0xffb45c},
   {R:130,tube:1.6,glow:.26,rx:-.4,rz:1.1,sx:-.07,sy:-.1,sz:.06,col:0x63efff},
   {R:152,tube:1.2,glow:.24,rx:.95,rz:-.5,sx:.04,sy:.08,sz:-.05,col:0xffd27a},
   {R:214,tube:1.5,glow:.3,rx:-.75,rz:.55,sx:.035,sy:-.06,sz:.05,col:0xa878ff}
  ];
  for(const d of defs){
   const g=new T.Group();g.position.copy(C);
   const ring=new T.Mesh(new T.TorusGeometry(d.R,d.tube,8,80),titan);g.add(ring);
   const glow=new T.Mesh(new T.TorusGeometry(d.R+1.6,d.glow,6,80),vrXnGlow(d.col,.85));g.add(glow);
   const nodes=[];
   for(let k=0;k<12;k++){
    const a=k*TAU/12;
    const m=new T.Matrix4().compose(new T.Vector3(cos(a)*d.R,sin(a)*d.R,0),new T.Quaternion().setFromEuler(new T.Euler(0,0,a)),new T.Vector3(d.tube*2.4,d.tube*2.4,d.tube*3.2));
    nodes.push({geo:unitBox,matrix:m});
   }
   const nodeMesh=new T.Mesh(vrSbMerge(nodes),dark);g.add(nodeMesh);
   world.add(g);
   vrXe.coreRings.push({g,rx:d.rx,ry:0,rz:d.rz,sx:d.sx,sy:d.sy,sz:d.sz,kind:"armilla"});
  }
  // horizontal gears below and above the helix
  for(const [yOff,dir] of [[-119.5,1],[120.5,-1]]){
   const g=new T.Group();g.position.set(C.x,C.y+yOff,C.z);
   const ring=new T.Mesh(new T.TorusGeometry(142,2.6,8,84),dark);ring.rotation.x=PI/2;g.add(ring);
   const glow=new T.Mesh(new T.TorusGeometry(145,.24,6,84),amber);glow.rotation.x=PI/2;g.add(glow);
   const teeth=[];
   for(let k=0;k<18;k++){
    const a=k*TAU/18;
    teeth.push({geo:unitBox,matrix:new T.Matrix4().compose(new T.Vector3(cos(a)*146,0,sin(a)*146),new T.Quaternion().setFromEuler(new T.Euler(0,-a,0)),new T.Vector3(7,5,8))});
   }
   g.add(new T.Mesh(vrSbMerge(teeth),steel));
   world.add(g);
   vrXe.coreRings.push({g,rx:0,ry:0,rz:0,sx:0,sy:.1*dir,sz:0,kind:"gear"});
  }
  // lower fabricator platform + columns
  const plat=new T.Mesh(new T.CylinderGeometry(150,166,7,56),dark);plat.position.set(C.x,C.y-188.5,C.z);world.add(plat);
  const pglow=new T.Mesh(new T.TorusGeometry(146,.35,6,72),amber);pglow.position.set(C.x,C.y-184.5,C.z);pglow.rotation.x=PI/2;world.add(pglow);
  const cols=[];
  for(let k=0;k<8;k++){
   const a=k*TAU/8;
   cols.push(new T.Matrix4().compose(new T.Vector3(C.x+cos(a)*138,C.y-150,C.z+sin(a)*138),new T.Quaternion(),new T.Vector3(5,72,5)));
  }
  vrSbInstanced(unitBox,steel,cols,false);
 }
 // ---- helical support rail + radial struts
 {
  const s0=core.s0-6,s1=core.s1+6;
  vrSbSweep([[25.4,-1.7],[26.6,-1.7]],s0,s1,3,dark,10,null);
  vrSbSweep([[25.55,-2.9],[25.55,-1.7]],s0,s1,3,dark,10,null);
  vrSbSweep([[25.92,-1.42],[26.06,-1.42]],s0,s1,3,amber,10,null);
  const struts=[],braces=[];
  for(let s=core.s0;s<=core.s1;s+=8){
   const a=vrXnPoint(s,0,-.8),b=vrXnPoint(s,26,-1.8);
   const m=vrSbBeamMatrix(a,b,.46,.52);if(m)struts.push(m);
   const c=vrXnPoint(s,25.6,-1.8),d=vrXnPoint(s+6,25.6,-7.5);
   const br=vrSbBeamMatrix(c,d,.3,.34);if(br)braces.push(br);
  }
  vrSbInstanced(unitBox,steel,struts,false);
  vrSbInstanced(unitBox,dark,braces,false);
  vrXe.stat.helixStruts=struts.length;
 }
 // ---- core gateway + exit gateway
 {
  const gs=[
   [core.s0-74,"GRAVITATIONAL CORE","HELIX ASCENT · +165 M · 1 FULL ROTATION","#ffb45c",amber],
   [core.s1+74,"REACTOR EXIT","ORBITAL TRANSFER NEXUS · OBSERVATORY APPROACH","#63efff",cyan]
  ];
  for(const [s,title,sub,color,glowMat] of gs){
   const m=vrXnFrameMatrix(s,0,0);
   const ring=new T.Mesh(new T.TorusGeometry(15.6,.55,8,64),titan);ring.applyMatrix4(m);world.add(ring);
   const gl=new T.Mesh(new T.TorusGeometry(14.9,.16,6,64),glowMat);gl.applyMatrix4(m);world.add(gl);
   const pyl=[];
   for(const side of [-1,1])pyl.push(vrXnFrameMatrix(s,side*15.7,6.2).multiply(new T.Matrix4().makeScale(1.5,12.4,1.9)));
   vrSbInstanced(unitBox,dark,pyl,false);
   vrXnSignMesh(s,19.2,24,2.9,title,sub,color,0,true);
  }
 }
 // ---- molecular fabricator arms (4 rotating assemblies)
 {
  for(let i=0;i<4;i++){
   const g=new T.Group();g.position.copy(C);
   const ph=i*TAU/4;
   const arm1=new T.Mesh(unitBox,titan);arm1.position.set(92,i%2?22:-22,0);arm1.scale.set(62,5.5,7.5);g.add(arm1);
   const joint=new T.Mesh(new T.SphereGeometry(5.2,12,10),amber);joint.position.set(60,i%2?22:-22,0);g.add(joint);
   const arm2=new T.Mesh(unitBox,steel);arm2.position.set(42,i%2?8:-8,10);arm2.rotation.set(.5,0,.7);arm2.scale.set(34,4.2,5.5);g.add(arm2);
   const tip=new T.Mesh(new T.OctahedronGeometry(2.6,0),vrXnGlow(0xffffff));tip.position.set(30,i%2?-2:2,22);g.add(tip);
   g.rotation.set(i%2?.35:-.28,ph,0);
   world.add(g);
   vrXe.coreArms.push({g,phase:ph,speed:(i%2?1:-1)*(.16+i*.035),tilt:i%2?.35:-.28});
  }
 }
 // ---- reactor drones (70 instanced craft on inner + outer orbits)
 {
  const data=[],rnd=seeded(140501),cols=[0xffb45c,0x63efff,0xa878ff,0xffd27a];
  for(let i=0;i<70;i++){
   const outer=i%3===0;
   data.push({
    radius:outer?204+rnd()*34:127+rnd()*27,
    yOff:(rnd()-.5)*146,
    speed:(outer?.24:.46)*(rnd()<.5?1:-1)*(.7+rnd()*.6),
    phase:rnd()*TAU,bob:4+rnd()*10,
    size:outer?1.05:0.72,c:cols[(rnd()*cols.length)|0]
   });
  }
  const mesh=new T.InstancedMesh(unitBox,vrXnGlow(0xffffff),data.length);
  mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const c=new T.Color();
  for(let i=0;i<data.length;i++){mesh.setMatrixAt(i,new T.Matrix4());mesh.setColorAt(i,c.setHex(data[i].c));}
  mesh.instanceColor.needsUpdate=true;world.add(mesh);
  vrXe.drones=mesh;vrXe.droneData=data;
 }
}

/* ---------- DISTRICT 06 — GALACTIC OBSERVATORY ---------- */
function vrXnBuildObservatory(){
 const R=VR_XENO_ROUTE,r6=R.regions[5],L=R.L;
 const dark=standard(0x101a34,.38,.82),steel=standard(0x9fb6d8,.26,.88),titan=standard(0xc8d8f0,.22,.9);
 // ---- orbital rings beyond the finish line
 {
  const O=new T.Vector3(60,560,-9250);
  const defs=[
   {R:650,tube:4.4,col:0x63efff,tiltX:.36,tiltZ:.2,speed:.035},
   {R:820,tube:3.4,col:0xa878ff,tiltX:-.28,tiltZ:.42,speed:-.026},
   {R:1000,tube:2.6,col:0xffd27a,tiltX:.5,tiltZ:-.25,speed:.018}
  ];
  vrXe.orbitalRings=[];
  for(const d of defs){
   const g=new T.Group();g.position.copy(O);g.rotation.set(d.tiltX,0,d.tiltZ);
   const ring=new T.Mesh(new T.TorusGeometry(d.R,d.tube,10,110),titan);ring.rotation.x=PI/2;g.add(ring);
   const glow=new T.Mesh(new T.TorusGeometry(d.R+6,.9,6,110),vrXnGlow(d.col,.85));glow.rotation.x=PI/2;g.add(glow);
   const nodes=[];
   for(let k=0;k<16;k++){
    const a=k*TAU/16;
    nodes.push({geo:unitBox,matrix:new T.Matrix4().compose(new T.Vector3(cos(a)*d.R,0,sin(a)*d.R),new T.Quaternion().setFromEuler(new T.Euler(0,-a,0)),new T.Vector3(14,10,22))});
   }
   g.add(new T.Mesh(vrSbMerge(nodes),dark));
   world.add(g);
   vrXe.orbitalRings.push({g,speed:d.speed,phase:rndPhase(d.R)});
  }
  // axial spire + beacons
  const spire=new T.Group();spire.position.copy(O);
  const mast=new T.Mesh(new T.CylinderGeometry(16,30,540,10,1),dark);spire.add(mast);
  const halo=new T.Mesh(new T.TorusGeometry(46,1.5,8,48),vrXnGlow(0xffd27a,.85));halo.rotation.x=PI/2;halo.position.y=80;spire.add(halo);
  const halo2=new T.Mesh(new T.TorusGeometry(74,1.1,8,48),vrXnGlow(0x63efff,.75));halo2.rotation.x=PI/2;halo2.position.y=-70;spire.add(halo2);
  const beacon=new T.Mesh(new T.SphereGeometry(9,16,12),vrXnGlow(0xfff0c0));beacon.position.y=282;spire.add(beacon);
  world.add(spire);
  vrXe.orbitalSpire=spire;
 }
 // ---- six observatory dishes on pylons
 {
  const pts=[];
  for(let r=0;r<=14;r++)pts.push(new T.Vector2(r,r*r*.05));
  const dishGeo=new T.LatheGeometry(pts,22);
  const dishMat=new T.MeshStandardMaterial({color:0xbfd2ea,roughness:.24,metalness:.9,side:T.DoubleSide,envMapIntensity:1.3});
  const rimGeo=new T.TorusGeometry(14,.26,6,44);rimGeo.rotateX(PI/2);
  const start=r6.s0+170,end=L-170;
  for(let i=0;i<6;i++){
   const s=start+(end-start)*i/5,side=i%2?-1:1;
   const lat=VR_XENO.halfWidth+50+(i%3)*12;
   const base=vrXnNeutralPoint(s,side*lat,0);base.y-=24;
   const nf=vrXnNeutralFrame(s);
   const grp=new T.Group();grp.position.copy(base);
   grp.rotation.y=-nf.h+(side>0?-1:1)*.9;
   const pyl=new T.Mesh(new T.CylinderGeometry(2.4,3.6,30,12),dark);pyl.position.y=15;grp.add(pyl);
   const pivot=new T.Group();pivot.position.y=36;
   pivot.rotation.x=-.95;pivot.rotation.z=side*.28;
   const dish=new T.Mesh(dishGeo,dishMat);pivot.add(dish);
   const rim=new T.Mesh(rimGeo,vrXnGlow(i%2?0x63efff:0xffd27a,.85));rim.position.y=9.8;pivot.add(rim);
   const feed=new T.Mesh(new T.CylinderGeometry(.7,1.3,8,10),steel);feed.position.y=15;feed.rotation.x=.95;pivot.add(feed);
   grp.add(pivot);
   world.add(grp);
   vrXe.dishes.push({g:grp,baseY:grp.rotation.y,phase:i*1.1});
  }
 }
 // ---- stellar collector avenue
 {
  const pyl=[],heads=[],rings=[];
  const s0=r6.s0+40,s1=L-70;
  let k=0;
  for(let s=s0;s<=s1;s+=94){
   for(const side of [-1,1]){
    const lat=VR_XENO.halfWidth+7.6;
    pyl.push(vrXnFrameMatrix(s,side*lat,7).multiply(new T.Matrix4().makeScale(.72,14,.72)));
    heads.push({m:vrXnFrameMatrix(s,side*lat,15.2).multiply(new T.Matrix4().makeScale(1.5,3.1,1.5)),c:k%2?VR_XN_COL.gold:VR_XN_COL.cyan});
    rings.push({m:vrXnFrameMatrix(s,side*lat,11.4).multiply(new T.Matrix4().makeScale(2.2,2.2,2.2)),c:k%2?VR_XN_COL.cyan:VR_XN_COL.gold});
    k++;
   }
  }
  vrSbInstanced(unitBox,steel,pyl,false);
  vrSbInstanced(new T.OctahedronGeometry(1,0),new T.MeshStandardMaterial({color:0xffffff,roughness:.18,metalness:.45,emissive:0x28407a,emissiveIntensity:.8,flatShading:true}),heads,false);
  const rg=new T.TorusGeometry(1,.07,6,20);rg.rotateX(PI/2);
  vrSbInstanced(rg,vrXnGlow(0xffffff,.9),rings,false);
 }
 // ---- floating orbital halo beacons over the final straight
 {
  const hg=new T.TorusGeometry(1,.02,6,32);
  const list=[],rnd=seeded(140601);
  for(let i=0;i<16;i++){
   const s=r6.s0+80+rnd()*(L-r6.s0-140),side=rnd()<.5?-1:1,lat=26+rnd()*46,h=10+rnd()*36;
   const sc=3+rnd()*5;
   const p=vrXnNeutralPoint(s,side*lat,h);
   list.push({m:new T.Matrix4().compose(p,new T.Quaternion().setFromEuler(new T.Euler(PI/2+rnd()*.6,rnd()*3,0)),new T.Vector3(sc,sc,sc)),c:[0xffd27a,0x63efff,0xa878ff][(rnd()*3)|0]});
  }
  vrSbInstanced(hg,vrXnGlow(0xffffff,.75),list,false);
 }
}
function rndPhase(seed){const x=Math.sin(seed*12.9898)*43758.5453;return x-Math.floor(x);}

/* ---------- ringed gas giant, atmosphere and moons ---------- */
function vrXnBuildPlanet(){
 const pos=new T.Vector3(3500,1500,-7600);
 const mat=new T.MeshStandardMaterial({map:vrXnPlanetTex(),roughness:.72,metalness:.04,emissive:0x26204e,emissiveIntensity:.4,fog:false});
 const planet=new T.Mesh(new T.SphereGeometry(1800,64,40),mat);
 planet.position.copy(pos);planet.rotation.z=.24;world.add(planet);
 vrXe.planet=planet;
 const atmo=new T.Mesh(new T.SphereGeometry(1872,40,26),new T.MeshBasicMaterial({color:0x6f9cff,transparent:true,opacity:.12,side:T.BackSide,blending:T.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false}));
 atmo.position.copy(pos);world.add(atmo);
 const ring=new T.Mesh(new T.RingGeometry(2300,4450,160,6),new T.MeshBasicMaterial({map:vrXnRingTex(),transparent:true,opacity:.9,side:T.DoubleSide,depthWrite:false,fog:false,toneMapped:false}));
 ring.position.copy(pos);ring.rotation.x=-PI/2+.42;ring.rotation.z=.28;world.add(ring);
 vrXe.planetRing=ring;
 const moonMat=new T.MeshStandardMaterial({map:vrXnMoonTex(),roughness:.68,metalness:.06,emissive:0x18244a,emissiveIntensity:.28,fog:false});
 for(const [r,orbit,yOff,speed,phase] of [[90,2650,420,.021,1.1],[140,3150,-360,-.015,4.2]]){
  const m=new T.Mesh(new T.SphereGeometry(r,28,20),moonMat);world.add(m);
  vrXe.moons.push({mesh:m,base:pos.clone(),spin:.03,orbit,yOff,speed,phase,planet:true});
 }
}

/* ---------- track gear: pads, energy cells, barriers, sentinels ---------- */
function vrXnPlanGear(){
 const R=VR_XENO_ROUTE,L=R.L;
 const push=(type,s,x,extra)=>vrGear.push({type,s:clamp(s,24,L-40),x,cd:0,active:true,alive:true,timer:0,...extra});
 const inRoll=s=>s>R.roll.s0-28&&s<R.roll.s1+28;
 const pads=[180,480,900,1180,1420,1800,2200,2550,2950,3250,3620,4450,4950,5600,6000,6420,7200,9000,9550,10100,10700,11150];
 pads.forEach((s,i)=>{if(!inRoll(s))push("pad",s,(i%2?-1:1)*3.6,{w:7.0});});
 for(let i=0;i<16;i++){
  const s=(i+.5)*L/16+((i%3)-1)*18;
  if(!inRoll(s))push("nitro",s,((i%3)-1)*3.2,{});
 }
 [[1020,-4.0],[1540,4.2],[2060,-3.8],[3320,4.0],[5010,-4.2],[6220,3.8],[9980,-3.8]].forEach(q=>{
  if(!inRoll(q[0]))push("smash",q[0],q[1],{w:4.2});
 });
 [[2420,.56,.4],[4420,.64,2.1],[5960,.58,3.6],[10220,.7,1.3]].forEach(q=>{
  if(!inRoll(q[0]))push("hazard",q[0],0,{w:4.0,amp:4.7,phase:q[2],speed:q[1]});
 });
 vrGear.sort((a,b)=>a.s-b.s);
}

/* ---------- world orchestration ---------- */
function vrXnBuildWorld(){
 vrXe.ready=false;
 vrXnSamples();
 camera.far=16000;camera.updateProjectionMatrix();
 vrGear=[];vrZones=[];vrSplits=[];vrTunnels=[];vrBridges=[];vrCore=null;vrWorldFx=null;
 vrXe.tesseracts=[];vrXe.moverData=[];vrXe.droneData=[];vrXe.coreRings=[];vrXe.coreArms=[];
 vrXe.phaseSpins=[];vrXe.dishes=[];vrXe.haloRings=[];vrXe.moons=[];vrXe.orbitalRings=[];vrXe.coreLights=[];
 vrXe.movers=null;vrXe.drones=null;vrXe.tesseractEdges=null;vrXe.tesseractDots=null;
 vrXe.planet=null;vrXe.planetRing=null;vrXe.oceanMat=null;vrXe.coreMat=null;vrXe.orbitalSpire=null;
 vrXe.checkpointGlowMat=null;vrXe.finishGlowMat=null;vrXe.stat={};
 vrXnPlanGear();
 vrXnMakeSky();
 const marks={};let mk=world.children.length;
 const step=name=>{marks[name]=[mk,world.children.length];mk=world.children.length;};
 makeRoad();step("road");
 vrXnBuildEdgeGlow();step("edge");
 vrXnBuildStartFinish();step("startfinish");
 vrXnBuildCheckpoints();step("checkpoints");
 vrXnBuildArrival();step("arrival");
 vrXnBuildMegacity();step("megacity");
 vrXnBuildDimensional();step("dimensional");
 vrXnBuildOcean();step("ocean");
 vrXnBuildCore();step("core");
 vrXnBuildObservatory();step("observatory");
 vrXnBuildPlanet();step("planet");
 vrBuildTrackGear();step("gear");
 vrXe.marks=marks;
 vrXnReset();
 vrXe.ready=true;
 vrXnApplyPalette(0,0);
 vrXnAnimate(0,0);
}
function vrXnHide(name,on){
 const m=vrXe.marks&&vrXe.marks[name];
 if(!m)return false;
 for(let i=m[0];i<m[1];i++)if(world.children[i])world.children[i].visible=on;
 return true;
}

/* ---------- dynamic world animation ---------- */
const _xnA=new T.Vector3(),_xnB=new T.Vector3(),_xnC=new T.Vector3(),_xnD=new T.Vector3(),_xnQ=new T.Quaternion(),_xnQ2=new T.Quaternion(),_xnM=new T.Matrix4(),_xnS=new T.Vector3(),_xnCol=new T.Color();
const _xnV4=[];
for(let i=0;i<16;i++)_xnV4.push([(i&1)?1:-1,(i&2)?1:-1,(i&4)?1:-1,(i&8)?1:-1]);
const _xnEdges=[];
for(let i=0;i<16;i++)for(let b=0;b<4;b++){const j=i^(1<<b);if(j>i)_xnEdges.push([i,j]);}

function vrXnTesseractUpdate(t){
 const em=vrXe.tesseractEdges,dm=vrXe.tesseractDots;
 if(!em||!dm)return;
 const pts=[];
 let ei=0,di=0;
 for(const T4 of vrXe.tesseracts){
  const a=t*T4.sa+T4.phase,b=t*T4.sb+T4.phase*.63;
  const ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);
  pts.length=0;
  for(let k=0;k<16;k++){
   const v=_xnV4[k];
   const xx=v[0]*ca-v[3]*sa,ww=v[0]*sa+v[3]*ca;
   const yy=v[1]*cb-v[2]*sb,zz=v[1]*sb+v[2]*cb;
   const pj=T4.size*2.5/(3.6-ww*.95);
   pts.push(new T.Vector3(
    T4.anchor.x+T4.R.x*xx*pj+T4.U.x*yy*pj+T4.F.x*zz*pj,
    T4.anchor.y+T4.R.y*xx*pj+T4.U.y*yy*pj+T4.F.y*zz*pj,
    T4.anchor.z+T4.R.z*xx*pj+T4.U.z*yy*pj+T4.F.z*zz*pj
   ));
  }
  for(const e of _xnEdges){
   const m=vrSbBeamMatrix(pts[e[0]],pts[e[1]],T4.thick,T4.thick);
   if(m)em.setMatrixAt(ei,m);
   ei++;
  }
  for(let k=0;k<16;k++){
   const s=0.42+0.2*sin(t*3.1+k+T4.phase);
   _xnS.set(s,s,s);
   _xnM.compose(pts[k],_xnQ.identity(),_xnS);
   dm.setMatrixAt(di++,_xnM);
  }
 }
 em.instanceMatrix.needsUpdate=true;dm.instanceMatrix.needsUpdate=true;
}
function vrXnMoversUpdate(t){
 const mesh=vrXe.movers;if(!mesh)return;
 const data=vrXe.moverData;
 for(let i=0;i<data.length;i++){
  const m=data[i],span=m.maxS-m.minS;
  const s=m.minS+mod(t*m.speed*m.dir+m.phase,span);
  const f=vrXnNeutralFrame(s);
  _xnA.copy(vrXnPoint(s,0,0)).addScaledVector(f.R,m.lat).addScaledVector(f.U,m.h);
  _xnM.makeBasis(f.R,f.U,f.F.clone().negate());
  _xnQ.setFromRotationMatrix(_xnM);
  if(m.dir<0)_xnQ.multiply(_xnQ2.setFromAxisAngle(VR_XN_UP,PI));
  _xnS.set(m.size,m.size*.42,m.size*7.2);
  _xnM.compose(_xnA,_xnQ,_xnS);
  mesh.setMatrixAt(i,_xnM);
 }
 mesh.instanceMatrix.needsUpdate=true;
}
function vrXnDronesUpdate(t){
 const mesh=vrXe.drones;if(!mesh)return;
 const C=VR_XENO_ROUTE.core;
 for(let i=0;i<vrXe.droneData.length;i++){
  const d=vrXe.droneData[i],a=t*d.speed+d.phase;
  _xnA.set(C.cx+cos(a)*d.radius,C.cy+d.yOff+sin(t*1.1+d.phase)*d.bob,C.cz+sin(a)*d.radius);
  _xnQ.setFromAxisAngle(VR_XN_UP,-a);
  _xnS.set(d.size,d.size*.32,d.size*2.7);
  _xnM.compose(_xnA,_xnQ,_xnS);
  mesh.setMatrixAt(i,_xnM);
 }
 mesh.instanceMatrix.needsUpdate=true;
}
function vrXnAnimate(dt,t){
 const R=VR_XENO_ROUTE;if(!R)return;
 if(vrXe.skyMat)vrXe.skyMat.uniforms.time.value=t;
 if(vrXe.oceanMat)vrXe.oceanMat.uniforms.uTime.value=t;
 if(vrXe.coreMat)vrXe.coreMat.uniforms.uTime.value=t;
 if(vrXe.planet)vrXe.planet.rotation.y=t*.005;
 for(const m of vrXe.moons){
  if(m.orbit>0&&m.planet){
   const a=t*m.speed+m.phase;
   m.mesh.position.set(m.base.x+cos(a)*m.orbit,m.base.y+m.yOff+sin(t*.3+m.phase)*40,m.base.z+sin(a)*m.orbit);
   m.mesh.rotation.y=t*m.spin;
  }else if(m.mesh){
   m.mesh.rotation.y=t*m.spin;
  }
 }
 for(const h of vrXe.haloRings){
  h.g.rotation.x=t*h.ax;h.g.rotation.y=t*h.ay;h.g.rotation.z=t*h.az;
 }
 for(const r of vrXe.coreRings){
  if(r.kind==="gear")r.g.rotation.y=t*r.sy;
  else r.g.rotation.set(r.rx+t*r.sx,t*r.sy,r.rz+t*r.sz);
 }
 for(const a of vrXe.coreArms){
  a.g.rotation.y=a.phase+t*a.speed;
  a.g.rotation.x=a.tilt+sin(t*.6+a.phase)*.14;
 }
 if(vrXe.coreLights){
  for(const l of vrXe.coreLights){
   l.light.intensity=l.base*(1+.07*sin(t*7.3+l.phase)+.045*cos(t*13.2+l.phase));
  }
 }
 for(const p of vrXe.phaseSpins){
  if(p.beacon){
   p.grp.rotation.y=t*1.5+p.phase;
   p.grp.rotation.z=sin(t*1.1+p.phase)*.28;
   p.grp.scale.setScalar(.9+.12*sin(t*3.6+p.phase));
  }else{
   p.grp.visible=!p.gate.used||state!=="race";
   p.spin.rotation.z=t*1.15+p.phase;
   const sc=1+.025*sin(t*4.2+p.phase);
   p.spin.scale.setScalar(sc);
  }
 }
 for(const d of vrXe.dishes){
  d.g.rotation.y=d.baseY+sin(t*.18+d.phase)*.17;
 }
 if(vrXe.orbitalRings){
  for(const r of vrXe.orbitalRings){r.g.rotation.y=t*r.speed+r.phase;}
 }
 vrXnTesseractUpdate(t);
 vrXnMoversUpdate(t);
 vrXnDronesUpdate(t);
 // checkpoint flash + finish ring pulse
 if(vrXe.checkpointGlowMat){
  if(vrXe.cpFlash>0)vrXe.cpFlash=max(0,vrXe.cpFlash-dt*2.2);
  _xnCol.setHex(VR_XN_COL.cyan).lerp(new T.Color(0xffffff),vrXe.cpFlash||0);
  vrXe.checkpointGlowMat.color.copy(_xnCol);
 }
 if(vrXe.finishGlowMat){
  vrXe.finishGlowMat.color.setHex(VR_XN_COL.gold).multiplyScalar(.82+.18*sin(t*3.4));
 }
}

/* ---------- per-frame world update ---------- */
function vrXnUpdate(dt){
 const R=VR_XENO_ROUTE;if(!R||trackIndex!==VR_XENO_INDEX)return;
 if(state!=="paused")WTclock+=dt;
 if(vrXe.bannerT>0)vrXe.bannerT=max(0,vrXe.bannerT-dt);
 const t=WTclock;
 const s=state==="preview"?preview.s:(state==="garage"?0:clamp(renderPlayer.s,0,R.L));
 vrXnApplyPalette(s,t);
 vrXnAnimate(dt,t);
 vrXnAuraUpdate(dt);
 if(state==="race"||state==="countdown"){
  const zone=vrXnZoneName(s),reg=vrXnRegionName(s);
  const el=document.getElementById("wtSector");
  if(el){
   const txt=zone+" · "+reg+" · "+vrXnAltKm(s).toFixed(1)+" KM";
   if(el.textContent!==txt)el.textContent=txt;
  }
  if(WTsector!==zone){
   if(WTsector!==-1&&messageTime<=0&&elapsed>4)announce(zone,1.15,"#aaf7ff");
   WTsector=zone;
  }
 }else if(state==="garage")WTsector=-1;
 vrUpdateStuntVisuals(dt);
}
function vrXnReset(){vrXnResetSystems();}

/* ---------- debug: route info + static corridor clearance ---------- */
function vrXnInfo(){
 const R=VR_XENO_ROUTE;
 if(!R)return{ready:false};
 const env=vrXnEnvelopeQuery(player.s,abs(player.v));
 return{
  ready:vrXe.ready,length:R.L,name:"XENOTHYR",
  regions:R.regions.map(r=>({i:r.i+1,name:r.name,s0:+r.s0.toFixed(1),s1:+r.s1.toFixed(1)})),
  zones:R.zones.map(z=>({name:z.name,s0:+z.s0.toFixed(1),s1:+z.s1.toFixed(1)})),
  checkpoints:R.checkpoints.length,
  phaseGates:R.phaseGates.map(g=>({id:g.id,s:g.s,exitS:g.exitS,skip:g.skip,used:!!g.used,region:g.region})),
  core:{cx:R.core.cx,cy:R.core.cy,cz:R.core.cz,R:R.core.R,s0:+R.core.s0.toFixed(1),s1:+R.core.s1.toFixed(1),climb:R.core.climb},
  roll:{s0:+R.roll.s0.toFixed(1),s1:+R.roll.s1.toFixed(1),len:R.roll.len,turns:R.roll.turns},
  climb:+R.climb.toFixed(1),maxGrade:+R.maxGrade.toFixed(4),minGrade:+R.minGrade.toFixed(4),
  maxK:+R.maxK.toFixed(5),minK:+R.minK.toFixed(5),maxBank:+R.maxBank.toFixed(4),
  stat:vrXe.stat,marks:vrXe.marks,
  systems:{
   hull:+vrXe.hull.toFixed(1),g:+vrXe.g.toFixed(2),peakG:+vrXe.peakG.toFixed(2),
   phaseT:+vrXe.phaseT.toFixed(2),shieldT:+vrXe.shieldT.toFixed(2),gravityT:+vrXe.gravityT.toFixed(2),echoT:+vrXe.echoT.toFixed(2),
   cd:{phase:+vrXe.cd.phase.toFixed(2),shield:+vrXe.cd.shield.toFixed(2),gravity:+vrXe.cd.gravity.toFixed(2),echo:+vrXe.cd.echo.toFixed(2)},
   phaseJumps:vrXe.phaseJumps,impacts:vrXe.impacts,reconstructions:vrXe.reconstructions,penalty:+vrXe.penalty.toFixed(1),
   topSpeedKmh:vrXe.topSpeedKmh,boostUsed:+vrXe.boostUsed.toFixed(2),energy:+player.nitro.toFixed(1),
   envelope:{targetKmh:+env.kmh.toFixed(1),cue:env.cue},
   gateNear:vrXe.gateNear?vrXe.gateNear.gate.id:null,
   region:vrXnRegionIndexAt(player.s)+1,zone:vrXnZoneName(player.s)
  },
  splits:{
   run:vrXe.runSplits.map(t=>+t.toFixed(2)),
   deltas:vrXe.splitDeltas.map(t=>t===null?null:+t.toFixed(2)),
   best:vrXe.bestSplits?{total:+vrXe.bestSplits.total.toFixed(2),splits:vrXe.bestSplits.splits.map(t=>+t.toFixed(2))}:null
  }
 };
}
/* Deterministic 3D corridor audit. Every structure that could touch the
   drivable volume is checked against the real frame geometry instead of a
   full-scene raycast (which would re-test 200k decorative triangles per ray).
   Limits: lateral 10.6 m (9.5 road + 1.0 car + 0.1 margin), overhead 9.8 m. */
function vrXnClearance(){
 const R=VR_XENO_ROUTE;
 if(!R)return{hits:[],count:0,minLateral:0,minOverhead:0};
 const LAT=10.6,OVER=9.8;
 const hits=[];let minLat=1e9,minOver=1e9;
 const checkL=(label,val)=>{if(val<minLat)minLat=val;if(val<LAT)hits.push({type:"lateral",label,clearance:+val.toFixed(2),need:LAT});};
 const checkO=(label,val)=>{if(val<minOver)minOver=val;if(val<OVER)hits.push({type:"overhead",label,clearance:+val.toFixed(2),need:OVER});};
 // gates + banners
 for(const cp of R.checkpoints){
  const inRoll=cp.s>R.roll.s0-10&&cp.s<R.roll.s1+10;
  if(inRoll){checkL("checkpoint"+cp.i+" ring",14.6-.34);}
  else{
   checkL("checkpoint"+cp.i+" arch",13.7-.36);
   checkL("checkpoint"+cp.i+" pylons",13.0-.625);
   if(!cp.finish)checkO("checkpoint"+cp.i+" banner",17.4-1.175);
  }
 }
 // phase gateways + destination beacons
 for(const g of R.phaseGates){
  checkL("phase gate "+g.id+" outer ring",15.1-.12);
  checkL("phase gate "+g.id+" main ring",13.2-.34);
  checkL("phase gate "+g.id+" inner ring",11.2-.09);
  checkL("phase gate "+g.id+" pylons",15.6-.75);
  checkO("phase gate "+g.id+" lintel",15.2-.625);
  checkO("phase gate "+g.id+" beacon",14.2-3.5);
 }
 // 4D tesseracts: maximum projected radius = size*2.5*sqrt(2)/(3.6-sqrt(2)*.95)
 for(const t of vrXe.tesseracts){
  const maxR=t.size*2.5*1.4142/(3.6-1.4142*.95);
  checkL("tesseract size "+t.size,t.latAbs-maxR-t.thick);
 }
 // start + finish gantries
 checkL("start pylons",12.9-.575);checkO("start lintel",17.7-.65);checkO("start banner",15.2-1.525);
 checkL("finish pylons",14.3-.75);checkL("finish ring",15.3-.42);checkO("finish lintel",21.1-.8);checkO("finish banner",17.6-1.65);
 // dimensional fold tube
 checkL("fold rings",15.65-.26);checkL("fold stringers",15.95-.17);checkL("fold portals",17.4-.55);
 // megacity near towers (inner face) + skybridges
 checkL("megacity towers",(VR_XENO.halfWidth+17)-8.5);
 checkO("skybridges",30-.8);
 checkL("skybridge pillars",48-.6);
 // ocean glass shell + ribs + islands
 checkL("ocean glass arch",13.6-1.0);checkL("ocean ribs",13.35-.17);
 checkL("ocean islands",70-17-14);
 // reactor armillary / drones / arms
 checkL("core ring 152",R.core.R-(152+1.6+.3));
 checkL("core ring 214",(214-1.5-.3)-(R.core.R+VR_XENO.halfWidth+1.0));
 checkL("core arms",(R.core.R-VR_XENO.halfWidth-1.0)-124);
 checkL("core inner drones",(R.core.R-VR_XENO.halfWidth-1.0)-(127+2.0));
 checkL("core outer drones",(204-2.0)-(R.core.R+VR_XENO.halfWidth+1.0));
 // observatory collectors / dishes / halo beacons
 checkL("stellar collectors",(VR_XENO.halfWidth+7.6)-2.36);
 checkL("dishes",(VR_XENO.halfWidth+50)-14.5);
 checkL("halo beacons",26-8.2);
 return{hits,count:hits.length,minLateral:+minLat.toFixed(2),minOverhead:+minOver.toFixed(2)};
}
