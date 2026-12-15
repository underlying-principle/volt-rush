/* ==================== 8.0 — WORLD TOUR ENVIRONMENT OVERHAUL (CIRCUITS 02..12) ====================
   Circuit 01 keeps its exact legacy generator. Circuits 02..12 receive a dense,
   instanced scenery layer built on top of the existing landmarks:
     - architecture with real massing, roofs, storefronts, balconies, signs
     - layered vegetation, forests, ground scatter and street dressing
     - signature per-biome set pieces, solar fields, balloons and sky life
   Everything is batched through the existing instanced pools (one draw call
   per geometry/material pair) and uses low-poly primitives. */
{
 const rnd=random;
 const e8pick=a=>a[(rnd()*a.length)|0];
 const e8pickW=a=>{
  let t=0;for(const o of a)t+=o[1];
  let r=rnd()*t;
  for(const o of a){r-=o[1];if(r<=0)return o[0];}
  return a[0][0];
 };
 const e8mix=(a,b,t)=>a+(b-a)*t;
 const e8clamp=(v,a,b)=>v<a?a:v>b?b:v;
 const e8shade=(hex,amt)=>{
  const r=e8clamp(((hex>>16)&255)*(1+amt),0,255)|0;
  const g=e8clamp(((hex>>8)&255)*(1+amt),0,255)|0;
  const b=e8clamp((hex&255)*(1+amt),0,255)|0;
  return (r<<16)|(g<<8)|b;
 };

 /* ======================= PROCEDURAL TEXTURES ======================= */

 // Plaster / stucco facade with shuttered windows, sills and flower boxes.
 vrMakeTex("v8_stucco",512,512,(g,w,h)=>{
  const r=seeded(8801);
  g.fillStyle="#efe9df";g.fillRect(0,0,w,h);
  for(let i=0;i<1100;i++){
   const a=.025+r()*.075;
   g.fillStyle=r()>.48?`rgba(255,250,240,${a})`:`rgba(84,72,58,${a*.7})`;
   g.beginPath();g.arc(r()*w,r()*h,3+r()*24,0,TAU);g.fill();
  }
  for(let i=0;i<26;i++){
   g.fillStyle=`rgba(74,62,50,${.02+r()*.035})`;
   g.fillRect(0,r()*h,w,1+r()*5);
  }
  const cols=4,rows=3,cw=w/cols,ch=h/rows;
  for(let row=0;row<rows;row++){
   const y0=row*ch;
   // string course + soft shadow
   g.fillStyle="rgba(255,255,255,.34)";g.fillRect(0,y0,w,4);
   g.fillStyle="rgba(45,38,30,.15)";g.fillRect(0,y0+4,w,4);
   for(let col=0;col<cols;col++){
    const cx=col*cw+cw*.5,cy=y0+ch*.45;
    const ww=cw*.33,wh=ch*.45;
    // shutters
    g.fillStyle="#7d6350";
    g.fillRect(cx-ww*.78,cy-wh*.5,ww*.28,wh);
    g.fillRect(cx+ww*.5,cy-wh*.5,ww*.28,wh);
    g.fillStyle="rgba(28,18,12,.36)";
    for(let k=0;k<7;k++){
     const yy=cy-wh*.46+k*wh*.15;
     g.fillRect(cx-ww*.78,yy,ww*.28,1.6);
     g.fillRect(cx+ww*.5,yy,ww*.28,1.6);
    }
    // window frame + glass
    g.fillStyle="#faf5ec";g.fillRect(cx-ww*.5-4,cy-wh*.5-4,ww+8,wh+8);
    const gr=g.createLinearGradient(cx-ww*.5,cy-wh*.5,cx+ww*.5,cy+wh*.5);
    gr.addColorStop(0,"#26374a");gr.addColorStop(.55,"#58778e");gr.addColorStop(1,"#243242");
    g.fillStyle=gr;g.fillRect(cx-ww*.5,cy-wh*.5,ww,wh);
    g.fillStyle="#f4efe6";
    g.fillRect(cx-1.6,cy-wh*.5,3.2,wh);
    g.fillRect(cx-ww*.5,cy-2,ww,3.6);
    // sill
    g.fillStyle="rgba(250,245,236,.88)";g.fillRect(cx-ww*.66,cy+wh*.5+4,ww*1.32,4.5);
    // flower box on some windows
    if(r()>.52){
     g.fillStyle="#5b4435";g.fillRect(cx-ww*.48,cy+wh*.5+8,ww*.96,6.5);
     g.fillStyle="#3c7a4a";g.fillRect(cx-ww*.45,cy+wh*.5+6,ww*.9,4);
     for(let k=0;k<7;k++){
      g.fillStyle=["#e8507e","#f2b84b","#e95a4a","#f7e6a1"][k%4];
      g.beginPath();g.arc(cx-ww*.42+k*ww*.14,cy+wh*.5+5,2.4,0,TAU);g.fill();
     }
    }
   }
  }
  g.fillStyle="rgba(255,255,255,.07)";g.fillRect(0,0,6,h);
  g.fillStyle="rgba(0,0,0,.10)";g.fillRect(w-5,0,5,h);
 });

 // Alpine timber facade with white-framed windows and geranium boxes.
 vrMakeTex("v8_timber",512,512,(g,w,h)=>{
  const r=seeded(8802);
  g.fillStyle="#b9885f";g.fillRect(0,0,w,h);
  for(let y=0;y<h;y+=18){
   const v=168+r()*26;
   g.fillStyle=`rgb(${v|0},${(v*.72)|0},${(v*.5)|0})`;
   g.fillRect(0,y,w,16);
   g.fillStyle="rgba(52,30,16,.38)";g.fillRect(0,y+16,w,2);
   for(let i=0;i<5;i++){
    g.fillStyle=`rgba(60,34,16,${.06+r()*.08})`;
    g.fillRect(r()*w,y+r()*14,30+r()*90,1.2);
   }
  }
  const cols=4,rows=3,cw=w/cols,ch=h/rows;
  for(let row=0;row<rows;row++){
   const y0=row*ch;
   g.fillStyle="rgba(40,22,12,.45)";g.fillRect(0,y0,w,5);
   g.fillStyle="rgba(255,230,200,.14)";g.fillRect(0,y0+5,w,2);
   for(let col=0;col<cols;col++){
    const cx=col*cw+cw*.5,cy=y0+ch*.46;
    const ww=cw*.32,wh=ch*.42;
    g.fillStyle="#f1e8da";g.fillRect(cx-ww*.5-5,cy-wh*.5-5,ww+10,wh+10);
    const gr=g.createLinearGradient(cx-ww*.5,cy-wh*.5,cx+ww*.5,cy+wh*.5);
    gr.addColorStop(0,"#1f2d3c");gr.addColorStop(.55,"#48647b");gr.addColorStop(1,"#1c2836");
    g.fillStyle=gr;g.fillRect(cx-ww*.5,cy-wh*.5,ww,wh);
    g.fillStyle="#f1e8da";
    g.fillRect(cx-1.6,cy-wh*.5,3.2,wh);
    g.fillRect(cx-ww*.5,cy-2,ww,3.2);
    // flower box
    g.fillStyle="#5b4030";g.fillRect(cx-ww*.55,cy+wh*.5+5,ww*1.1,7);
    g.fillStyle="#356e3f";g.fillRect(cx-ww*.5,cy+wh*.5+2,ww,5);
    for(let k=0;k<8;k++){
     g.fillStyle=["#e33d4e","#f26a7a","#ffd1d6","#e33d4e"][k%4];
     g.beginPath();g.arc(cx-ww*.45+k*ww*.13,cy+wh*.5+1,2.6,0,TAU);g.fill();
    }
   }
  }
 });

 // Japanese machiya: plaster walls, dark timber frame, shoji lattice.
 vrMakeTex("v8_machiya",512,512,(g,w,h)=>{
  const r=seeded(8803);
  g.fillStyle="#eae2d4";g.fillRect(0,0,w,h);
  for(let i=0;i<700;i++){
   g.fillStyle=r()>.5?`rgba(255,252,244,${.03+r()*.06})`:`rgba(86,72,54,${.02+r()*.05})`;
   g.beginPath();g.arc(r()*w,r()*h,4+r()*26,0,TAU);g.fill();
  }
  const cols=4,rows=2,cw=w/cols,ch=h/rows;
  for(let row=0;row<rows;row++){
   const y0=row*ch;
   for(let col=0;col<cols;col++){
    const x0=col*cw;
    const cx=x0+cw*.5,cy=y0+ch*.5;
    const ww=cw*.62,wh=ch*.5;
    // shoji panel
    const lit=row===1;
    const gr=g.createLinearGradient(0,cy-wh*.5,0,cy+wh*.5);
    if(lit){gr.addColorStop(0,"#ffe4ad");gr.addColorStop(1,"#d9a865");}
    else{gr.addColorStop(0,"#f7efdc");gr.addColorStop(1,"#cdbfa4");}
    g.fillStyle=gr;g.fillRect(cx-ww*.5,cy-wh*.5,ww,wh);
    // lattice
    g.strokeStyle="#2f2119";g.lineWidth=2.6;
    g.strokeRect(cx-ww*.5,cy-wh*.5,ww,wh);
    for(let k=1;k<4;k++){g.beginPath();g.moveTo(cx-ww*.5+ww*k/4,cy-wh*.5);g.lineTo(cx-ww*.5+ww*k/4,cy+wh*.5);g.stroke();}
    for(let k=1;k<3;k++){g.beginPath();g.moveTo(cx-ww*.5,cy-wh*.5+wh*k/3);g.lineTo(cx+ww*.5,cy-wh*.5+wh*k/3);g.stroke();}
    // timber posts + beam
    g.fillStyle="#33241c";
    g.fillRect(x0-4,0,9,ch);
    g.fillRect(x0+cw-5,0,9,ch);
    if(col===0)g.fillRect(0,0,9,ch);
   }
   g.fillStyle="#2e2019";g.fillRect(0,y0,w,10);
   g.fillStyle="rgba(255,235,205,.12)";g.fillRect(0,y0+10,w,2);
  }
  // lower wooden wainscot
  g.fillStyle="#4a3426";g.fillRect(0,h-22,w,22);
  g.fillStyle="rgba(255,220,180,.12)";g.fillRect(0,h-22,w,3);
 });

 // Modular sci-fi / polar station panels with strip windows.
 vrMakeTex("v8_panel",512,512,(g,w,h)=>{
  const r=seeded(8804);
  g.fillStyle="#d2dbe2";g.fillRect(0,0,w,h);
  // panel seams
  g.strokeStyle="rgba(40,55,72,.35)";g.lineWidth=3;
  for(let x=0;x<=w;x+=w/4){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}
  for(let y=0;y<=h;y+=h/6){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}
  for(let i=0;i<260;i++){
   g.fillStyle=r()>.5?"rgba(255,255,255,.10)":"rgba(30,45,62,.08)";
   g.fillRect(r()*w,r()*h,2+r()*14,1+r()*3);
  }
  const cols=4,rows=3,cw=w/cols,ch=h/rows;
  for(let row=0;row<rows;row++){
   for(let col=0;col<cols;col++){
    const cx=col*cw+cw*.5,cy=row*ch+ch*.5;
    const ww=cw*.66,wh=ch*.28;
    // recessed strip window
    g.fillStyle="#182433";g.fillRect(cx-ww*.5-3,cy-wh*.5-3,ww+6,wh+6);
    for(let k=0;k<4;k++){
     const on=r()>.34;
     g.fillStyle=on?(r()>.55?"#9fe8ff":"#ffd898"):"#263a50";
     g.globalAlpha=on?.85:.8;
     g.fillRect(cx-ww*.5+k*ww/4+1.5,cy-wh*.5+1.5,ww/4-3,wh-3);
    }
    g.globalAlpha=1;
    // rivets / vent
    g.fillStyle="rgba(30,42,56,.4)";
    g.beginPath();g.arc(cx-ww*.5+4,cy+wh*.5+7,2,0,TAU);g.fill();
    g.beginPath();g.arc(cx+ww*.5-4,cy+wh*.5+7,2,0,TAU);g.fill();
    if(r()>.6){g.fillStyle="rgba(35,48,64,.3)";g.fillRect(cx-cw*.16,cy-wh*.5-12,cw*.32,5);}
   }
  }
  // hazard stripe band
  g.fillStyle="#e8a12c";g.fillRect(0,0,w,7);
  g.fillStyle="rgba(20,25,35,.55)";
  for(let x=-20;x<w+20;x+=26){g.beginPath();g.moveTo(x,0);g.lineTo(x+12,0);g.lineTo(x+4,7);g.lineTo(x-8,7);g.closePath();g.fill();}
 });

 // Neutral mottled foliage texture so per-instance colours stay saturated.
 vrMakeTex("v8_leaf",256,256,(g,w,h)=>{
  const r=seeded(8805);
  g.fillStyle="#cfd7ca";g.fillRect(0,0,w,h);
  for(let i=0;i<520;i++){
   const v=150+r()*105;
   g.fillStyle=`rgba(${v|0},${e8clamp(v*1.02,0,255)|0},${(v*.94)|0},.32)`;
   g.beginPath();g.arc(r()*w,r()*h,3+r()*13,0,TAU);g.fill();
  }
  for(let i=0;i<160;i++){
   g.fillStyle=r()>.5?"rgba(255,255,255,.16)":"rgba(40,55,35,.14)";
   g.beginPath();g.arc(r()*w,r()*h,2+r()*8,0,TAU);g.fill();
  }
 });

 // Neutral terrain detail textures (multiplied by vertex colours).
 function e8noiseTex(key,seed,base,kind){
  vrMakeTex(key,512,512,(g,w,h)=>{
   const r=seeded(seed);
   g.fillStyle=base;g.fillRect(0,0,w,h);
   if(kind==="sand"){
    for(let i=0;i<170;i++){
     g.strokeStyle=r()>.5?`rgba(255,248,228,${.05+r()*.07})`:`rgba(96,76,50,${.04+r()*.06})`;
     g.lineWidth=2+r()*7;
     const y0=r()*h;
     g.beginPath();
     for(let x=0;x<=w;x+=16)g.lineTo(x,y0+Math.sin(x*.03+r()*6)*6+Math.sin(x*.011)*10);
     g.stroke();
    }
   }else if(kind==="rock"){
    for(let y=0;y<h;y+=10){
     const a=.03+r()*.06;
     g.fillStyle=r()>.5?`rgba(255,238,214,${a})`:`rgba(58,38,26,${a})`;
     g.fillRect(0,y+Math.sin(y*.07)*3,w,4+r()*6);
    }
    for(let i=0;i<70;i++){
     g.strokeStyle=`rgba(40,26,18,${.08+r()*.12})`;g.lineWidth=1+r()*2;
     let x=r()*w,y=r()*h;g.beginPath();g.moveTo(x,y);
     for(let k=0;k<4;k++){x+=(r()-.5)*70;y+=20+r()*45;g.lineTo(x,y);}g.stroke();
    }
   }else if(kind==="ice"){
    for(let i=0;i<120;i++){
     g.strokeStyle=r()>.45?`rgba(255,255,255,${.10+r()*.2})`:`rgba(70,130,170,${.06+r()*.12})`;
     g.lineWidth=1+r()*2.4;
     let x=r()*w,y=r()*h;g.beginPath();g.moveTo(x,y);
     for(let k=0;k<3;k++){x+=(r()-.5)*90;y+=(r()-.5)*90;g.lineTo(x,y);}g.stroke();
    }
   }else if(kind==="urban"){
    g.strokeStyle="rgba(60,72,90,.22)";g.lineWidth=3;
    for(let x=0;x<=w;x+=64){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}
    for(let y=0;y<=h;y+=64){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}
    for(let i=0;i<120;i++){
     g.fillStyle=r()>.5?"rgba(255,255,255,.07)":"rgba(30,40,55,.08)";
     g.fillRect(r()*w,r()*h,8+r()*30,3+r()*10);
    }
   }else{ // grass / forest floor
    for(let i=0;i<900;i++){
     g.fillStyle=r()>.5?`rgba(255,255,240,${.03+r()*.06})`:`rgba(42,54,32,${.04+r()*.08})`;
     g.beginPath();g.arc(r()*w,r()*h,3+r()*18,0,TAU);g.fill();
    }
    for(let i=0;i<240;i++){
     g.fillStyle=`rgba(60,80,44,${.06+r()*.1})`;
     g.fillRect(r()*w,r()*h,1+r()*3,3+r()*9);
    }
   }
   // fine grain
   for(let i=0;i<900;i++){
    const a=.02+r()*.05;
    g.fillStyle=r()>.5?`rgba(255,255,255,${a})`:`rgba(20,20,20,${a})`;
    g.fillRect(r()*w,r()*h,1+r()*3,1+r()*3);
   }
  });
 }
 e8noiseTex("v8_t_grass",9101,"#dde1d8","grass");
 e8noiseTex("v8_t_sand",9102,"#e6dbc4","sand");
 e8noiseTex("v8_t_rock",9103,"#dccabb","rock");
 e8noiseTex("v8_t_ice",9104,"#e3f1f8","ice");
 e8noiseTex("v8_t_urban",9105,"#cdd3dc","urban");
 vrMakeTex("v8_bump",256,256,(g,w,h)=>{
  const r=seeded(9110);
  g.fillStyle="#808080";g.fillRect(0,0,w,h);
  for(let i=0;i<2400;i++){
   const v=90+r()*90;
   g.fillStyle=`rgba(${v|0},${v|0},${v|0},.28)`;
   g.beginPath();g.arc(r()*w,r()*h,1+r()*6,0,TAU);g.fill();
  }
 });

 /* ======================= EXTRA GEOMETRY & MATERIALS ======================= */

 geoms.gable=(()=>{
  const v=[
   -.5,0,-.5, 0,1,-.5, 0,1,.5,  -.5,0,-.5, 0,1,.5, -.5,0,.5,
   .5,0,-.5,  .5,0,.5,  0,1,.5,   .5,0,-.5, 0,1,.5, 0,1,-.5,
   -.5,0,.5,  0,1,.5,   .5,0,.5,
   -.5,0,-.5, .5,0,-.5, 0,1,-.5
  ];
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(v,3));
  g.computeVertexNormals();
  return g;
 })();
 geoms.pyramid=new T.ConeGeometry(1,1,4);
 geoms.ico0=new T.IcosahedronGeometry(1,0);
 geoms.ico1=new T.IcosahedronGeometry(1,1);
 geoms.rockA=new T.DodecahedronGeometry(1,0);
 geoms.rockB=new T.IcosahedronGeometry(1,0);
 geoms.half=new T.SphereGeometry(1,8,4,0,TAU,0,PI/2);
 geoms.orb=new T.SphereGeometry(1,8,6);
 geoms.cone6=new T.ConeGeometry(1,1,6);
 geoms.trunk=new T.CylinderGeometry(.9,1,1,6,1,true);

 mats.roof=new T.MeshStandardMaterial({color:0xffffff,roughness:.78,metalness:.04,side:T.DoubleSide});
 mats.cloth=new T.MeshStandardMaterial({color:0xffffff,roughness:.93,metalness:.01,side:T.DoubleSide});
 mats.flat=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false});
 mats.leaf=new T.MeshStandardMaterial({
  color:0xffffff,map:vrGetTex("v8_leaf"),bumpMap:vrGetTex("foliageBump"),bumpScale:.22,roughness:.88,metalness:.02
 });
 mats.stucco=new T.MeshStandardMaterial({
  color:0xffffff,map:vrGetTex("v8_stucco"),bumpMap:vrGetTex("concreteBump"),bumpScale:.12,roughness:.87,metalness:.02
 });
 mats.timber=new T.MeshStandardMaterial({
  color:0xffffff,map:vrGetTex("v8_timber"),bumpMap:vrGetTex("woodBump"),bumpScale:.2,roughness:.84,metalness:.02
 });
 mats.machiya=new T.MeshStandardMaterial({
  color:0xffffff,map:vrGetTex("v8_machiya"),bumpMap:vrGetTex("woodBump"),bumpScale:.14,roughness:.86,metalness:.02
 });
 mats.panel=new T.MeshStandardMaterial({
  color:0xffffff,map:vrGetTex("v8_panel"),bumpMap:vrGetTex("metalBump"),bumpScale:.16,roughness:.48,metalness:.32
 });
 mats.facade3=WTfacade(3);
 mats.facade4=WTfacade(4);
 mats.facade5=WTfacade(5);

 /* ======================= PLACEMENT HELPERS ======================= */

 // Ground elevation (matches WTterrain / groundOffset).
 const gy=(s,lat)=>point(s,lat).y+groundOffset(s,lat);

 // Validate a whole footprint against the road, bridges and other track sections.
 function e8plot(s,side,off,w,d,opt={}){
  const margin=opt.margin??2.2;
  const hs=Math.max(d*.5,1.2),hw=Math.max(w*.5,1.2);
  const lat0=side*(roadHalfWidth(s)+off);
  let minY=1e9,maxY=-1e9;
  for(const ds of [-hs,0,hs]){
   for(const dl of [-hw,0,hw]){
    const ss=s+ds,ll=lat0+dl;
    const p=point(ss,ll);
    if(!vrClearOfRoad(p.x,p.z,margin))return null;
    if(!vrClearOfBridge(p.x,p.z,Math.max(margin,Math.min(w,d)*.42)))return null;
    const near=vrNearestOtherTrack(p.x,p.z,s,Math.max(80,d*2.2));
    if(near&&near.dist<Math.max(9,Math.min(w,d)*.45+5))return null;
    const y=p.y+groundOffset(ss,ll);
    if(y<minY)minY=y;
    if(y>maxY)maxY=y;
   }
  }
  if(maxY-minY>(opt.slopeMax??11))return null;
  const p=point(s,lat0);
  return {b:V(p.x,maxY+0.12,p.z),a:-heading(s)+(opt.yaw||0),minY,maxY,w,d,side,s,off,lat:lat0};
 }

 // Safe point for vegetation / small props (uses the engine's clearance checks).
 function e8ground(s,side,off,margin=2.6,minOff=3.2){
  if(off<minOff)return null;
  if(vrLoopTerrainWeight(s)>.22)return null;
  return groundedPt(s,side*(roadHalfWidth(s)+off),0,margin);
 }

 // Foundation that reaches below the lowest terrain corner of the plot.
 function e8found(pl,w,d,plinth,extra=1.4){
  const drop=(pl.maxY-pl.minY)+3.6;
  const col=(pl.P&&pl.P.plinth)||plinth;
  localProp("box","concrete",pl.b,pl.a,0,-drop*.5+0.2,0,w+extra,drop+0.4,d+extra,col);
  return .4;
 }

 /* ======================= VEGETATION ======================= */

 function e8treeBroad(s,side,off,sc,P,opt={}){
  const b=e8ground(s,side,off,opt.margin??2.6);
  if(!b)return false;
  const a=-heading(s)+(rnd()-.5)*.7;
  const th=(3.0+rnd()*1.2)*sc;
  const leaf=P.leaf||[0x2e7d4f,0x3f8f58,0x276b46];
  const cols=opt.cols||leaf;
  localProp("trunk","wood",b,a,0,th*.5,0,.24*sc,th,.24*sc,opt.trunk||0x5a4130,0,0,(rnd()-.5)*.08);
  const n=opt.n||3;
  for(let k=0;k<n;k++){
   const rr=(1.85+rnd()*.75)*sc*(opt.rk||1);
   localProp("ico0","leaf",b,a,(rnd()-.5)*1.7*sc,th+.55+rnd()*1.25*sc,(rnd()-.5)*1.7*sc,
    rr,rr*(.72+rnd()*.2),rr,cols[(k+rnd()*cols.length)|0],rnd()*.5,rnd()*TAU,rnd()*.4);
  }
  return true;
 }

 function e8treeSakura(s,side,off,sc,P,opt={}){
  const b=e8ground(s,side,off,opt.margin??2.6);
  if(!b)return false;
  const a=-heading(s)+(rnd()-.5)*.6;
  const th=(2.9+rnd()*1.1)*sc;
  localProp("trunk","wood",b,a,0,th*.5,0,.26*sc,th,.26*sc,0x3d2b2f,0,0,(rnd()-.5)*.14);
  // main limbs (skipped for distant/cheap blossom trees)
  if(opt.limbs!==false){
   for(const sd of [-1,1]){
    localProp("trunk","wood",b,a,sd*.75*sc,th+.25*sc,0,.13*sc,2.2*sc,.13*sc,0x3d2b2f,0,0,sd*.55);
   }
  }
  const cols=[0xffb7d5,0xffd3e4,0xf78fb8,0xffe6f0,0xffa9cc];
  const n=opt.n||4;
  for(let k=0;k<n;k++){
   const rr=(opt.cheap?2.1:1.7+rnd()*.7)*sc;
   localProp("ico0","leaf",b,a,(rnd()-.5)*2.6*sc,th+.7+rnd()*(opt.cheap?1.6:1.3)*sc,(rnd()-.5)*2.2*sc,
    rr,rr*.72,rr,cols[(k+rnd()*cols.length)|0],rnd()*.5,rnd()*TAU,rnd()*.4);
  }
  if(opt.full!==false)localProp("ico0","leaf",b,a,0,th+.2,0,3.3*sc,.95*sc,3.1*sc,pick2(cols),0,rnd()*TAU,0);
  return true;
 }
 function pick2(a){return a[(rnd()*a.length)|0];}

 function e8treePine(s,side,off,sc,P,opt={}){
  const b=e8ground(s,side,off,opt.margin??2.6);
  if(!b)return false;
  const a=-heading(s)+(rnd()-.5)*.4;
  const th=(2.6+rnd()*1.8)*sc;
  const cols=P.pine||[0x1f4a3a,0x285746,0x1b4033];
  localProp("trunk","wood",b,a,0,th*.5,0,.21*sc,th,.21*sc,0x4a3428,0,0,0);
  const tiers=opt.tiers||3;
  for(let k=0;k<tiers;k++){
   const f=1-k*.24;
   const yy=th*.92+k*1.72*sc;
   const hh=(2.7-k*.3)*sc;
   localProp("cone6","leaf",b,a,0,yy+hh*.5,0,(2.15-k*.42)*sc,hh,(2.15-k*.42)*sc,cols[(k+rnd()*cols.length)|0],0,rnd()*TAU,0);
   if(opt.snow&&k<tiers-1&&rnd()>.25){
    localProp("cone6","roof",b,a,0,yy+hh*.78,0,(1.25-k*.24)*sc,hh*.52,(1.25-k*.24)*sc,0xf3f9ff,0,rnd()*TAU,0);
   }
  }
  if(opt.snow)localProp("cone6","roof",b,a,0,th*.92+(tiers-1)*1.72*sc+2.35*sc*.9,0,.72*sc,.95*sc,.72*sc,0xffffff,0,rnd()*TAU,0);
  return true;
 }

 function e8treePalm(s,side,off,sc,P,opt={}){
  const b=e8ground(s,side,off,opt.margin??2.6);
  if(!b)return false;
  const a=-heading(s)+(rnd()-.5)*.5;
  const th=(5.4+rnd()*2.6)*sc;
  const lean=(rnd()-.5)*.16+side*.05;
  // two trunk segments with a gentle bend
  localProp("trunk","wood",b,a,0,th*.27,0,.25*sc,th*.55,.25*sc,0x7d5e42,0,0,lean);
  localProp("trunk","wood",b,a,lean*th*.52,th*.74,0,.19*sc,th*.5,.19*sc,0x8a6a4a,0,0,lean*1.4);
  const topX=lean*th*.8,topY=th*.97;
  const fronds=opt.fronds||7;
  const cols=opt.cols||[0x2d7d4b,0x3c9257,0x246a40,0x4aa05e];
  for(let k=0;k<fronds;k++){
   const ang=k*TAU/fronds+rnd()*.25;
   const droop=.22+rnd()*.25;
   localProp("pyramid","leaf",b,a,topX,topY+.15,0,3.3*sc,.42*sc,.95*sc,cols[k%cols.length],0,ang,PI/2-droop);
  }
  // second shorter crown layer
  for(let k=0;k<4;k++){
   const ang=k*TAU/4+.5;
   localProp("pyramid","leaf",b,a,topX,topY+.38,0,2.3*sc,.34*sc,.75*sc,cols[(k+1)%cols.length],0,ang,PI/2-.05);
  }
  localProp("ico0","wood",b,a,topX,topY,0,.5*sc,.42*sc,.5*sc,0x8a6a3a,0,rnd()*TAU,0);
  return true;
 }

 function e8bamboo(s,side,off,sc,P,opt={}){
  const b=e8ground(s,side,off,opt.margin??2.6);
  if(!b)return false;
  const a=-heading(s)+(rnd()-.5)*.4;
  const n=opt.n||3;
  for(let k=0;k<n;k++){
   const hh=(6.5+rnd()*4.5)*sc;
   const ox=(rnd()-.5)*1.7,oz=(rnd()-.5)*1.7;
   localProp("trunk","leaf",b,a,ox,hh*.5,oz,.09*sc,hh,.09*sc,e8pick([0x4f8a3e,0x6a9b45,0x3f7a3a]),0,0,(rnd()-.5)*.1);
   localProp("ico0","leaf",b,a,ox+1.1,hh*.86,oz,1.15*sc,.55*sc,1.15*sc,e8pick([0x4f8a3e,0x6aa14a,0x5c9444]),0,rnd()*TAU,.4);
   localProp("ico0","leaf",b,a,ox-1.0,hh*.74,oz,1.0*sc,.5*sc,1.0*sc,e8pick([0x4f8a3e,0x6aa14a]),0,rnd()*TAU,-.4);
  }
  return true;
 }

 function e8treeKapok(s,side,off,sc,P,opt={}){
  const b=e8ground(s,side,off,opt.margin??2.8);
  if(!b)return false;
  const a=-heading(s)+(rnd()-.5)*.5;
  const th=(8.5+rnd()*4.5)*sc;
  localProp("trunk","wood",b,a,0,th*.5,0,.42*sc,th,.42*sc,0x4b3626,0,0,(rnd()-.5)*.06);
  localProp("trunk","wood",b,a,0,1.1,0,1.15*sc,2.4,.9*sc,0x553f2d,0,0,0);
  const cols=opt.cols||[0x1c5a3b,0x2a7447,0x22673f,0x33804e];
  if(opt.cheap){
   localProp("ico0","leaf",b,a,0,th+1.0,0,4.4*sc,3.0*sc,4.2*sc,cols[0],0,rnd()*TAU,0);
   localProp("ico0","leaf",b,a,1.4*sc,th+1.9,.8*sc,3.0*sc,2.1*sc,3.0*sc,cols[1],rnd()*.4,rnd()*TAU,rnd()*.3);
   return true;
  }
  // spreading limbs
  for(const sd of [-1,1])localProp("trunk","wood",b,a,sd*1.6*sc,th*.82,0,.2*sc,4.6*sc,.2*sc,0x4b3626,0,0,sd*.85);
  for(let k=0;k<4;k++){
   const rr=(3.1+rnd()*1.2)*sc;
   localProp("ico0","leaf",b,a,(rnd()-.5)*4.2*sc,th+.4+rnd()*2.0*sc,(rnd()-.5)*4.0*sc,rr,rr*.62,rr,cols[k%cols.length],rnd()*.5,rnd()*TAU,rnd()*.3);
  }
  // hanging vines
  for(let k=0;k<3;k++){
   localProp("trunk","leaf",b,a,(rnd()-.5)*4.5*sc,th-2.6-rnd()*2.2,(rnd()-.5)*4.5*sc,.09*sc,5.5*sc,.09*sc,0x2f6b45,0,0,(rnd()-.5)*.2);
  }
  return true;
 }

 function e8bush(s,side,off,sc,P,opt={}){
  const b=e8ground(s,side,off,opt.margin??2.4);
  if(!b)return false;
  const a=rnd()*TAU;
  const cols=opt.cols||P.leaf||[0x2e7d4f,0x3f8f58,0x276b46];
  const n=opt.n||2;
  for(let k=0;k<n;k++){
   const rr=(.8+rnd()*.55)*sc;
   localProp("ico0","leaf",b,a,(rnd()-.5)*1.0*sc,.45*sc+rnd()*.3*sc,(rnd()-.5)*1.0*sc,rr,rr*.7,rr,cols[(k+rnd()*cols.length)|0],rnd()*.4,rnd()*TAU,0);
  }
  if(opt.flowers){
   for(let k=0;k<2;k++)localProp("ico0","leaf",b,a,(rnd()-.5)*1.1*sc,.8*sc+rnd()*.2,(rnd()-.5)*1.1*sc,.28*sc,.24*sc,.28*sc,opt.flowers[(k+rnd()*opt.flowers.length)|0],0,0,0);
  }
  return true;
 }

 function e8cactus(s,side,off,sc,P,opt={}){
  const b=e8ground(s,side,off,opt.margin??2.4);
  if(!b)return false;
  const a=-heading(s)+(rnd()-.5)*.6;
  const hh=(2.3+rnd()*2.3)*sc;
  const col=e8pick([0x3d7348,0x4a8254,0x356a43]);
  localProp("trunk","leaf",b,a,0,hh*.5,0,.28*sc,hh,.28*sc,col,0,0,0);
  localProp("ico0","leaf",b,a,0,hh+.05,0,.3*sc,.24*sc,.3*sc,col,0,rnd()*TAU,0);
  if(rnd()>.25)localProp("trunk","leaf",b,a,.62*sc,hh*.55,0,.18*sc,hh*.44,.18*sc,col,0,0,-.35);
  if(rnd()>.35)localProp("trunk","leaf",b,a,-.58*sc,hh*.42,0,.17*sc,hh*.36,.17*sc,col,0,0,.35);
  if(rnd()>.6)localProp("ico0","leaf",b,a,0,hh+.26,0,.22*sc,.18*sc,.22*sc,e8pick([0xffd24a,0xff7a8a,0xfff3d0]),0,0,0);
  return true;
 }

 function e8deadTree(s,side,off,sc,P,opt={}){
  const b=e8ground(s,side,off,opt.margin??2.4);
  if(!b)return false;
  const a=-heading(s)+(rnd()-.5)*.5;
  const hh=(3.4+rnd()*2.4)*sc;
  localProp("trunk","wood",b,a,0,hh*.5,0,.23*sc,hh,.23*sc,0x3b2c27,0,0,(rnd()-.5)*.16);
  for(let k=0;k<3;k++){
   localProp("trunk","wood",b,a,(rnd()-.5)*1.2*sc,hh*(.55+rnd()*.32),(rnd()-.5)*1.0*sc,.11*sc,2.2*sc,.11*sc,0x3b2c27,(rnd()-.5)*1.4,rnd()*TAU,(rnd()-.5)*1.2);
  }
  return true;
 }

 function e8rock(s,side,off,sc,P,opt={}){
  const b=e8ground(s,side,off,opt.margin??2.2);
  if(!b)return false;
  const cols=opt.cols||P.rock||[0x8b8b83,0x9a9388,0x7d7c76];
  const s1=(1.1+rnd()*2.1)*sc;
  localProp(rnd()>.5?"rockA":"rockB","rock",b,rnd()*TAU,0,s1*.28,0,s1,s1*(.55+rnd()*.55),s1*.9,cols[(rnd()*cols.length)|0],rnd()*.5,rnd()*TAU,rnd()*.5);
  if(rnd()>.6){
   const s2=s1*(.45+rnd()*.3);
   localProp("rockB","rock",b,rnd()*TAU,s1*.9,.15,s2*.2,s2,s2*.7,s2,cols[(rnd()*cols.length)|0],rnd()*.5,rnd()*TAU,rnd()*.5);
  }
  return true;
 }

 function e8crystal(s,side,off,sc,P,opt={}){
  const b=e8ground(s,side,off,opt.margin??2.4);
  if(!b)return false;
  const cols=opt.cols||P.crystal||[0x9bdcff,0xc8f0ff,0x7cc8f5];
  const hh=(2.2+rnd()*3.4)*sc;
  localProp("crystal","ice",b,rnd()*TAU,0,hh*.42,0,hh*.34,hh,hh*.34,cols[(rnd()*cols.length)|0],(rnd()-.5)*.3,rnd()*TAU,(rnd()-.5)*.3);
  if(rnd()>.45)localProp("crystal","ice",b,rnd()*TAU,hh*.38,hh*.24,0,hh*.18,hh*.55,hh*.18,cols[(rnd()*cols.length)|0],0,rnd()*TAU,.45);
  return true;
 }

 function e8spire(s,side,off,sc,P,opt={}){
  const b=e8ground(s,side,off,opt.margin??2.6);
  if(!b)return false;
  const cols=opt.cols||P.rock||[0x1f1920,0x2a222a];
  const hh=(4.5+rnd()*6.5)*sc;
  localProp("cone6","rock",b,rnd()*TAU,0,hh*.5,0,1.6*sc,hh,1.6*sc,cols[(rnd()*cols.length)|0],(rnd()-.5)*.16,rnd()*TAU,(rnd()-.5)*.16);
  return true;
 }

 function e8igloo(s,side,off,sc,P,opt={}){
  const b=e8ground(s,side,off,opt.margin??2.6);
  if(!b)return false;
  const a=-heading(s)+rnd()*.5;
  localProp("half","roof",b,a,0,0,0,3.3*sc,2.5*sc,3.3*sc,0xe9f5ff);
  localProp("box","roof",b,a,-side*3.0*sc,.62*sc,0,2.2*sc,1.25*sc,1.6*sc,0xd7ebf8);
  localProp("box","lit",b,a,-side*4.12*sc,.48*sc,0,.1,.8*sc,1.0*sc,0xffd28a);
  return true;
 }

 function e8grass(s,side,off,sc,P,opt={}){
  const b=e8ground(s,side,off,opt.margin??1.8,2.8);
  if(!b)return false;
  const cols=opt.cols||P.grass||[0x4f8a45,0x5d9a4c,0x3f7a3c];
  localProp("ico0","leaf",b,rnd()*TAU,0,.2*sc,0,.55*sc,.34*sc,.55*sc,cols[(rnd()*cols.length)|0],0,rnd()*TAU,0);
  return true;
 }

 /* ======================= SKY LIFE ======================= */

 function e8balloon(s,side,lat,alt,cols,P){
  const p=point(s,side*lat,alt);
  const a=rnd()*TAU;
  const R=3.4+rnd()*.9;
  localProp("orb","cloth",p,a,0,0,0,R,R*1.12,R,cols[0]);
  // vertical gores (thin boxes slightly proud of the envelope)
  for(let k=0;k<4;k++){
   const ang=k*TAU/4+.35;
   localProp("box","cloth",p,a,Math.cos(ang)*R*.42,0,Math.sin(ang)*R*.42,.22*R,R*1.2,.22*R,cols[1+(k%Math.max(1,cols.length-1))]);
  }
  localProp("box","cloth",p,a,0,-R*.55,0,R*1.55,.5*R,R*1.55,cols[1%cols.length]);
  localProp("cone6","cloth",p,a,0,-R*1.32,0,R*.52,R*.62,R*.52,e8shade(cols[0],-.2));
  localProp("box","wood",p,a,0,-R*1.95,0,1.25,1.0,1.25,0x7a5a3a);
  localProp("cyl6","metal",p,a,0,-R*1.6,0,.05,R*.75,.05,0xd5dde5);
 }

 function e8airship(s,side,lat,alt,P){
  const p=point(s,side*lat,alt);
  const a=rnd()*TAU;
  const Lh=13+rnd()*5;
  const col=pick2(P.accent||[0x2ce8ff,0xff3d70,0xffd24a]);
  localProp("orb","cloth",p,a,0,0,0,Lh*.36,Lh*.3,Lh,col||0xe4ebf2);
  localProp("box","cloth",p,a,0,.1,0,Lh*.52,.34,Lh*.96,col);
  localProp("box","cloth",p,a,0,-Lh*.22,0,Lh*.38,.3,Lh*.86,e8shade(col||0xe4ebf2,-.3));
  localProp("box","metal",p,a,0,-Lh*.36,0,2.4,1.5,5.2,0x36445a);
  localProp("box","lit",p,a,0,-Lh*.42,0,1.2,.22,3.6,col);
  localProp("box","metal",p,a,0,Lh*.05,-Lh*.5,5.2,.22,2.2,0x3a485e);
  localProp("box","metal",p,a,0,Lh*.05,Lh*.5,5.2,.22,2.2,0x3a485e);
  localProp("box","metal",p,a,0,Lh*.3,-Lh*.5,3.6,.22,1.8,0x3a485e);
  localProp("box","metal",p,a,0,Lh*.3,Lh*.5,3.6,.22,1.8,0x3a485e);
 }

 function e8flock(s,side,lat,alt,P,n,col){
  for(let i=0;i<n;i++){
   const p=point(s+(rnd()-.5)*38,side*lat+(rnd()-.5)*16,alt+(rnd()-.5)*9);
   const a=rnd()*TAU;
   localProp("ico0","flat",p,a,0,0,0,1.0,.12,.34,col||0x1d2430,0,0,(rnd()-.5)*.5);
  }
 }

 /* ======================= PLANT DISPATCH ======================= */

 function e8plant(s,side,off,kind,sc,P,opt={}){
  switch(kind){
   case "broad":return e8treeBroad(s,side,off,sc,P,opt);
   case "sakura":return e8treeSakura(s,side,off,sc,P,opt);
   case "pine":return e8treePine(s,side,off,sc,P,opt);
   case "palm":return e8treePalm(s,side,off,sc,P,opt);
   case "bamboo":return e8bamboo(s,side,off,sc,P,opt);
   case "kapok":return e8treeKapok(s,side,off,sc,P,opt);
   case "bush":return e8bush(s,side,off,sc,P,opt);
   case "flower":return e8bush(s,side,off,sc*.8,P,{n:1,flowers:P.flower||[0xff4f8b,0xffd24a,0xffffff]});
   case "cactus":return e8cactus(s,side,off,sc,P,opt);
   case "dead":return e8deadTree(s,side,off,sc,P,opt);
   case "rock":return e8rock(s,side,off,sc,P,opt);
   case "crystal":return e8crystal(s,side,off,sc,P,opt);
   case "spire":return e8spire(s,side,off,sc,P,opt);
   case "igloo":return e8igloo(s,side,off,sc,P,opt);
   case "grass":return e8grass(s,side,off,sc,P,opt);
   default:return false;
  }
 }
