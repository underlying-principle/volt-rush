/* ======================= BIOME PALETTES ======================= */

 const PAL={
  1:{ // Azure Coast
   plinth:0xcfc4b2,
   walls:[0xf6e7d2,0xf1d5b3,0xf3c7a3,0xe8dcc8,0xf7ecd9,0xe9c7a4,0xf0d2b8,0xe6d6bf,0xf4dcc0],
   trims:[0xfaf5ec,0xffffff,0xe8dfd0],roofs:[0xb5532f,0xc26a3d,0xa84a2d,0xd07a45,0x9c4328,0xc97a4f],
   accent:[0x2a9db0,0xd94f3d,0xe0a63a,0x3a6f9a,0x2f8f6a],glow:[0xffd28a,0xffe2ae,0xffc56e],
   flower:[0xff4f8b,0xffd24a,0xffffff,0xe8507e,0xff7a4a],
   leaf:[0x2e7d4f,0x3f8f58,0x276b46,0x4b9a5a,0x5a8f4e],pine:[0x1f4a3a,0x285746,0x1b4033],
   rock:[0x9a9388,0x8b8b83,0x7d7c76],grass:[0x5a8f4e,0x6b9b56,0x4b7f45],townFacade:["stucco"]
  },
  2:{ // Crimson Canyon
   plinth:0xb07a55,
   walls:[0xd9915f,0xc97a4d,0xe0a070,0xb96843,0xd4a373,0xcaa07a,0xdc9a6a],
   roofs:[0x8f4b32,0x7a3f2c,0xa25a3a,0x9a5a3c],trims:[0xe8d6bc,0xdcc8a8],
   accent:[0xff7a3d,0xffc857,0x52e0ff,0xe04f2f],glow:[0xffc27a,0xffd9a0],
   flower:[0xff5a4a,0xffd24a,0xff8f3d],woodWalls:[0xb98a5e,0xa97a52,0xc79a6e,0x9a6f4a],
   leaf:[0x4d7a45,0x5d8a4c,0x3f6b3d,0x6b8a4f],rock:[0x9b4a32,0xb35f3d,0x7a3928,0xc27a55,0xa85a3a],
   grass:[0xa89a55,0x8f8a4a,0xb5a25e],townFacade:["stucco"]
  },
  3:{ // Alpine Pass
   plinth:0x8a8d90,
   walls:[0xf2ece1,0xe9e2d6,0xf6f1e8,0xe2d8c8],plaster:[0xf2ece1,0xe9e2d6,0xf6f1e8,0xe2d8c8],
   trims:[0xf7f1e6,0xffffff,0xdfe6ec],roofs:[0x3a3f4a,0x4a4038,0x2e3540,0x5b4a3c,0x444b58],
   woodTints:[0xffffff,0xf2ddc6,0xe6cdb0,0xf8e8d4,0xead4ba],
   accent:[0xff5a4a,0xffd24a,0x2ad9ff,0xff8f3d],glow:[0xffcf85,0xffe2b0],
   flower:[0xff4f6e,0xffd24a,0xffffff,0xe8507e],leaf:[0x2f6b45,0x3e7a4f,0x28593b],
   pine:[0x1f4a3a,0x285746,0x1b4033,0x2f5d48],rock:[0x788488,0x5f6b70,0x8e9a9e],
   grass:[0x5a8a52,0x4b7a48,0x6b9a5c],townFacade:["stucco"]
  },
  4:{ // Midnight District
   plinth:0x343d4b,
   walls:[0xb8d4f0,0x9fc4e8,0xc8dcf2,0x8fb4dc,0xa8c8e8],trims:[0x8a9bb0,0x6f8098],
   roofs:[0x1c2433,0x273247,0x2a3446],podium:[0x273247,0x2f3a50,0x222b3d],
   accent:[0x2ce8ff,0xff2e88,0xffd24a,0xaa5eff,0x28e8b8],glow:[0x8fe9ff,0xff9ad2,0xffe08a],
   glassFacades:["facade0","facade1","facade2","facade3","facade4","facade5"],
   leaf:[0x2f5a4a,0x3a6b58,0x2a4f6a],rock:[0x3a4458,0x4a556c],grass:[0x3f5a5a,0x35504f],
   townFacade:["facade0","facade1","facade2"]
  },
  6:{ // Sakura Heights
   plinth:0x7d7a74,
   walls:[0xffffff,0xf5eee2,0xeadfce,0xfff8ee,0xf2e6d2],trims:[0x3b2a20,0x4a3326],
   roofs:[0x2f3742,0x3a4350,0x262d36,0x39404b,0x333b47],
   accent:[0xff4f6e,0xffd24a,0xff8fb0,0x52e0ff,0xff7a3d],glow:[0xffd08a,0xffe2b5,0xffb3c6],
   leaf:[0x2f6b45,0x3e7a4f,0x28593b,0x4a8a55],pine:[0x1f4a3a,0x285746,0x1b4033],
   flower:[0xffb7d5,0xffd3e4,0xff8fb5,0xffffff,0xff6f9c],rock:[0x7f8a84,0x6b7772,0x939c94],
   grass:[0x5d8455,0x6e945e,0x4f7a4e],townFacade:["machiya"]
  },
  7:{ // Solar Mirage
   plinth:0xc9b28c,
   walls:[0xf6efe2,0xeadfc8,0xf2e7d0,0xe2d3b6,0xfbf6ec,0xf4e6cf],trims:[0xe6d6b8,0xd9c39a],
   roofs:[0xd9c39a,0xc8ad7f,0xe6d6b8,0xcfb68a],accent:[0x2ad9ff,0x1f8fb0,0xffc857,0x2f9aa8,0xe07a3a],
   glow:[0xffd89a,0xffe9c2],flower:[0xff7a4a,0xffd24a,0xff4f8b,0xffffff],
   leaf:[0x4f8a45,0x3e7a3c,0x6a9b4f,0x3f7f52],rock:[0xc89855,0xb58548,0xd9ae6e,0xa8794a],
   grass:[0xb5a05a,0xa8944f,0xc2ad66],townFacade:["stucco"]
  },
  8:{ // Arctic Pulse
   plinth:0x9fb6c6,
   walls:[0xe8eef4,0x4f9bd8,0xd7e3ec,0x5aa9dd,0xf2b84b],station:[0xe8eef4,0x4f9bd8,0xe86a3a,0xd94f4f,0xf2b84b,0x5fb7e0],
   trims:[0xdfe7ee,0xbfccd8],roofs:[0xe8f3fa,0xcfe4f2,0x8fb2c8,0xf4f9ff],
   accent:[0x4fe8ff,0xff7a3d,0xffd24a,0x8f7dff],glow:[0xffd28a,0xffe6b8,0x9fe8ff],
   glassFacades:["panel"],townFacade:["panel"],
   leaf:[0x2a5d55,0x356e63,0x1f4a44],pine:[0x1f4a44,0x2a5d55,0x173b36],
   flower:[0xffffff,0x9fe8ff],rock:[0x9bd3ec,0xb9e2f4,0x7fb3cc,0xd6eef8],crystal:[0x9bdcff,0xc8f0ff,0x7cc8f5,0xe6f8ff],
   grass:[0xcfe6f2,0xb8d8ea,0xe2f2fa]
  },
  9:{ // Emerald Monsoon
   plinth:0x4f5f4a,
   walls:[0xffffff,0xf0dcc4,0xe6ccb0,0xd8b896,0xf6e6d2],woodWalls:[0xffffff,0xf0dcc4,0xe6ccb0,0xd8b896,0xc8a886],
   trims:[0x5a3f2c,0x6b4a32],roofs:[0xb08a4f,0x8a6a3a,0x9a7a45,0x6b7a52,0x7a5a36,0x56684a],
   accent:[0xffd24a,0x52e0ff,0xff7a3d,0xa8ff6a,0xff4f6e],glow:[0xffc46e,0xffe0a0],
   leaf:[0x1f5a38,0x2a6b42,0x174a30,0x347a4a,0x256040],pine:[0x1f4a3a,0x285746],
   flower:[0xff4f6e,0xffd24a,0xff8f3d,0xffffff,0xff7ab0],rock:[0x5f6b5a,0x4a584a,0x6f7a66],
   grass:[0x2f7a45,0x3a8a4f,0x276b3d],townFacade:["timber"]
  },
  10:{ // Obsidian Rift
   plinth:0x241d25,
   walls:[0x6a5f72,0x7a5a66,0x5a566e,0x806878,0x665060],trims:[0x2a222a,0x3a2f38],
   roofs:[0x16121a,0x1f1a22,0x2b1c1a],ember:[0xff6a2a,0xffb347,0xff2e5e,0xffd24a,0xff8a3d],
   accent:[0xff6a2a,0xffb347,0xff2e5e,0xffd24a],glow:[0xff8a3d,0xffb35e,0xff5a3d],
   glassFacades:["facade2","facade4","facade5"],townFacade:["facade2","facade4","facade5"],
   leaf:[0x4a2f2a,0x3a2622,0x5a3a2e],rock:[0x1f1920,0x2a222a,0x3a2a2e,0x17141a,0x33232a],
   crystal:[0xff6a2a,0xffb347,0xff3d2a,0x8a3a2a],grass:[0x4a3a34,0x3a2e2a]
  },
  11:{ // Eclipse Protocol
   plinth:0x1a2038,
   walls:[0xc8c4ff,0xb8b8f2,0xd8d0ff,0xa8b0ee,0xc0d0ff],trims:[0x2a2f5a,0x3a3f72],
   roofs:[0x12172c,0x1a213d],accent:[0x28eaff,0xaa5eff,0xff47bd,0x7cf5d0,0xffd24a],glow:[0x9fe8ff,0xff9ae0,0xd0b3ff],
   glassFacades:["facade2","facade3","facade4","facade5"],townFacade:["facade2","facade3","facade4","facade5"],
   leaf:[0x2a4a6a,0x3a5a7a,0x4a3a8a],rock:[0x1f2544,0x2b3256,0x232046],crystal:[0x28eaff,0xaa5eff,0xff47bd,0x7cf5d0],
   grass:[0x2a3058,0x343a6a],station:[0x2a3560,0x3a4680,0x4a3a8a]
  }
 };

 /* ======================= ROW PLANNER ======================= */

 function e8row(side,P,styles,opt={}){
  const start=opt.start??14,end=opt.end??(L-14);
  let s=start+(opt.phase??0)+rnd()*5;
  let guard=0;
  while(s<end&&guard++<2400){
   if(vrLoopTerrainWeight(s)>.22){s+=9;continue;}
   if(opt.only&&!opt.only(s)){s+=6;continue;}
   if(opt.skip&&opt.skip(s)){s+=6;continue;}
   if(rnd()>((opt.prob??.9)*.86)){s+=(opt.gap?opt.gap[0]:3)+rnd()*4;continue;}
   const key=e8pickW(styles);
   const D=STYLES[key];
   const w=lerp(D.w[0],D.w[1],rnd())*(opt.scaleW||1);
   const d=lerp(D.d[0],D.d[1],rnd())*(opt.scaleD||1);
   const setback=Math.max(6.6,opt.setback!==undefined?opt.setback:lerp(D.setback[0],D.setback[1],rnd()));
   const off=opt.off!==undefined?opt.off:(setback+w*.5);
   const pp=typeof P==="function"?P(s):P;
   const ok=D.build(s+d*.5,side,pp,{w,d,off,slopeMax:opt.slopeMax,back:!!opt.back,facade:opt.facade,hs:opt.hs});
   if(!ok)s+=Math.max(7,d*.6);
   else s+=d*1.06+lerp((opt.gap?opt.gap[0]:1.0)+.9,(opt.gap?opt.gap[1]:3.0)+1.4,rnd());
  }
 }

 function e8scatter(P,kinds,opt={}){
  const step=opt.step??7,start=opt.start??6,end=opt.end??(L-6);
  const sides=opt.sides||[-1,1];
  for(let s=start;s<end;s+=step){
   if(vrLoopTerrainWeight(s)>.22)continue;
   if(opt.only&&!opt.only(s))continue;
   const n=opt.n??1;
   for(let k=0;k<n;k++){
    if(rnd()>((opt.prob??.7)*.76))continue;
    const side=sides[(rnd()*sides.length)|0];
    if(opt.sideOk&&!opt.sideOk(s,side))continue;
    const off=lerp(opt.off[0],opt.off[1],Math.pow(rnd(),opt.pow??1.2));
    const kind=e8pickW(kinds);
    const sc=lerp(opt.sc?.[0]??.7,opt.sc?.[1]??1.2,rnd());
    e8plant(s+rnd()*step,side,off,kind,sc,opt.pal?opt.pal(s):P,opt.kindOpt||{});
   }
  }
 }

 /* ======================= SIGNATURE SET PIECES ======================= */

 // Sandstone arch formation beside the road (never spanning the carriageway).
 function e8archFormation(s,side,off,P){
  const pl=e8plot(s,side,off,15,7,{slopeMax:16,margin:4});
  if(!pl)return;
  pl.b.y=pl.minY+(pl.maxY-pl.minY)*.3+0.15;
  const {a,b}=pl;
  const cols=P.rock||[0xb45c3b,0xa85235,0xc97b50];
  for(const lx of [-6.2,6.2]){
   for(let k=0;k<3;k++){
    localProp("cyl6","rock",b,a,lx,2.8+k*5.2,0,(2.9-k*.45),5.4,(2.9-k*.45),cols[k%cols.length],0,rnd()*TAU,0);
   }
  }
  localProp("box","rock",b,a,0,16.2,0,15.5,3.6,4.4,cols[2]);
  localProp("box","rock",b,a,0,18.2,0,11.5,1.4,3.6,cols[0]);
  for(let k=0;k<3;k++)localProp("rockA","rock",b,a,(rnd()-.5)*10,1.0+rnd()*1.2,(rnd()-.5)*4,1.6+rnd()*1.6,1.2+rnd(),1.6+rnd()*1.4,cols[k%cols.length],rnd(),rnd()*TAU,rnd());
 }

 function e8butte(s,side,off,P,sc=1){
  const pl=e8plot(s,side,off,26*sc,20*sc,{slopeMax:26,margin:6});
  if(!pl)return;
  const {a,b}=pl;
  const cols=P.rock||[0xb35b39,0xc97b4f,0xa45032];
  const hh=(22+rnd()*22)*sc,mw=(11+rnd()*5)*sc;
  for(let k=0;k<5;k++){
   const f=1-k*.14;
   localProp("cyl6","rock",b,a,0,hh*(k+.5)/5,0,mw*f,hh*.22,mw*f*.86,cols[k%cols.length],0,rnd()*TAU,0);
  }
  localProp("rockA","rock",b,a,0,hh+.5,0,mw*.55,1.6,mw*.48,cols[0],0,rnd()*TAU,0);
 }

 // Broad stratified mesa with a talus skirt, cliff face and boulder crown.
 function e8mesa(s,side,off,P,sc=1){
  const pl=e8plot(s,side,off,25*sc,21*sc,{slopeMax:30,margin:7});
  if(!pl)return;
  pl.b.y=pl.minY+(pl.maxY-pl.minY)*.32+0.15;
  const {a,b}=pl;
  const cols=P.rock||[0xb35b39,0xc97b4f,0xa45032,0xd08a5c];
  const hh=(17+rnd()*18)*sc,mw=(9.5+rnd()*4.0)*sc;
  // talus apron
  localProp("rockB","rock",b,a,0,hh*.12,0,mw*1.6,hh*.38,mw*1.4,cols[0],0,rnd()*TAU,0);
  // clustered angular sandstone mass (no smooth cylinder silhouettes)
  localProp("rockA","rock",b,a,0,hh*.52,0,mw*1.05,hh*.72,mw*.92,cols[1],rnd()*.25,rnd()*TAU,rnd()*.2);
  localProp("rockA","rock",b,a,mw*.38,hh*.46,mw*.24,mw*.72,hh*.62,mw*.72,cols[2],rnd()*.3,rnd()*TAU,rnd()*.25);
  localProp("rockA","rock",b,a,-mw*.42,hh*.44,-mw*.22,mw*.7,hh*.58,mw*.68,cols[0],rnd()*.3,rnd()*TAU,rnd()*.25);
  // flat-ish cap and crown boulders
  localProp("rockB","rock",b,a,0,hh*.92,0,mw*.86,hh*.24,mw*.78,cols[3%cols.length],rnd()*.2,rnd()*TAU,rnd()*.2);
  for(let k=0;k<3;k++)localProp("rockA","rock",b,a,(rnd()-.5)*mw*1.0,hh*1.0,(rnd()-.5)*mw*.7,1.8+rnd()*1.8,1.2+rnd()*1.1,1.6+rnd()*1.6,cols[(k+1)%cols.length],rnd(),rnd()*TAU,rnd());
 }

 // Organised heliostat field facing a glowing receiver tower.
 function e8solarField(sc,side,P,opt={}){
  const rows=opt.rows||4,cols=opt.cols||6;
  const off0=16,rs=6.0,cs=7.2;
  for(let r=0;r<rows;r++){
   for(let c=0;c<cols;c++){
    const s=sc+(c-(cols-1)*.5)*cs;
    const off=off0+r*rs;
    const b=groundedPt(s,side*(roadHalfWidth(s)+off),0,3.2);
    if(!b)continue;
    const a=-heading(s);
    localProp("cyl6","metal",b,a,0,1.45,0,.17,2.9,.17,0x7e8a96);
    localProp("box","solar",b,a,0,3.0,0,2.9,.16,4.6,0xd8f0ff,0,0,side*.95);
    localProp("box","metal",b,a,0,2.88,0,3.1,.1,4.8,0x5a6878,0,0,side*.95);
   }
  }
  // receiver tower behind the field
  const offT=off0+rows*rs+8;
  const pl=e8plot(sc,side,offT,6.4,6.4,{slopeMax:24,margin:4});
  if(pl){
   const {a,b}=pl;
   const th=25+rnd()*8;
   localProp("cyl6","concrete",b,a,0,th*.5,0,3.2,th,3.2,0xcfc4b2);
   for(let k=0;k<4;k++)localProp("cyl6","metal",b,a,0,th*(.25+k*.18),0,3.35,.45,3.35,0x8a94a0);
   localProp("cyl6","lit",b,a,0,th+.8,0,2.7,3.4,2.7,0xfff3a8);
   localProp("orb","lit",b,a,0,th+3.0,0,2.7,1.8,2.7,0xffd666);
   localProp("box","lit",b,a,-side*1.7,th*.82,0,.14,.5,3.4,0xffe08a);
  }
 }

 // Glowing lava fall pouring down a basalt cliff.
 function e8lavaFall(s,side,off,P){
  const pl=e8plot(s,side,off,12,9,{slopeMax:22,margin:5});
  if(!pl)return;
  const {a,b}=pl;
  const cols=P.rock||[0x241d25,0x2f252e];
  const ember=P.ember||[0xff6a2a,0xffb347];
  localProp("box","rock",b,a,0,9,0,13,20,9,cols[0]);
  localProp("rockA","rock",b,a,-2,17.5,1,5.2,5,4.4,cols[1],0,rnd()*TAU,0);
  localProp("rockA","rock",b,a,4,15,1.4,4.2,6,4.0,cols[0],0,rnd()*TAU,0);
  // molten cascade on the road-facing face
  localProp("box","lit",b,a,-side*4.62,10.5,0,.14,18.5,3.0,ember[0]);
  localProp("box","lit",b,a,-side*4.7,10.8,0,.12,15.0,1.3,0xffd24a);
  // splash pool at the foot
  localProp("cyl6","lit",b,a,-side*6.0,.16,0,4.2,.24,4.2,0xff7a2a);
  localProp("cyl6","lit",b,a,-side*6.0,.3,0,2.6,.2,2.6,0xffd24a);
  for(let k=0;k<4;k++)localProp("ico0","rock",b,a,(rnd()-.5)*7,.7+rnd()*1.4,3.4+rnd()*2,1.2+rnd()*1.4,1.0+rnd(),1.2+rnd()*1.2,cols[k%cols.length],rnd(),rnd()*TAU,rnd());
 }

 // Small beach club pavilion on the shore side of Azure Coast.
 function e8beachClub(s,P){
  const w=roadHalfWidth(s);
  const b=groundedPt(s,w+4.6,0,2.2);
  if(!b)return;
  const a=-heading(s);
  localProp("box","wood",b,a,0,.45,0,4.6,.3,6.2,0xb48a62);
  for(const sx of [-1,1])for(const sz of [-1,1])localProp("cyl6","wood",b,a,sx*1.9,1.6,sz*2.6,.14,3.2,.14,0x73523a);
  localProp("box","cloth",b,a,0,3.3,0,5.4,.22,7.2,e8pick([0xf4efe4,0x2ad9ff,0xffd24a,0xff6b4a]));
  localProp("box","lit",b,a,-1.95,3.1,0,.12,.34,6.6,e8pick([0xff6b4a,0x2ad9ff,0xffd24a]));
  localProp("box","wood",b,a,0,1.2,0,1.2,1.3,3.8,0x8a6544);
  localProp("box","lit",b,a,-1.1,1.45,0,.1,1.0,3.0,0xffd28a);
  // surfboards
  for(const lz of [2.2,2.8])localProp("box","cloth",b,a,2.1,1.6,lz,.16,2.4,.65,e8pick([0xff6347,0x2ad9ff,0xffd24a]));
 }

 // Low sandstone buttes & rock fields for canyon / desert.
 function e8pagodaHill(s,side,off,P){
  const D=STYLES.pagoda;
  const w=lerp(D.w[0],D.w[1],rnd()),d=w;
  D.build(s,side,P,{w,d,off,slopeMax:20});
 }

 /* ======================= CIRCUIT DRESSING ======================= */

 if(trackIndex===1){
  /* ---------- AZURE COAST: riviera town on the cliff side, beach promenade on the shore ---------- */
  const P=PAL[1];
  e8row(-1,P,[["villa",52],["hotel",17],["townhouse",31]],{start:16,prob:.94,gap:[.8,2.2],setback:[3.4,6.0],slopeMax:12});
  e8row(-1,P,[["hotel",34],["villa",36],["townhouse",30]],{start:20,off:29,back:true,prob:.62,gap:[1.5,4.2],slopeMax:13});
  // distant hillside villas
  e8row(-1,P,[["villa",70],["townhouse",30]],{start:40,off:48,back:true,prob:.32,gap:[8,16],slopeMax:18,scaleW:.9,scaleD:.9});
  // shore side: beach clubs, parasols, palms
  for(let s=36;s<L-20;s+=46){
   if(vrLoopTerrainWeight(s)>.2)continue;
   if(rnd()<.72)e8beachClub(s+rnd()*8,P);
  }
  for(let s=10;s<L-8;s+=8){
   if(vrLoopTerrainWeight(s)>.2)continue;
   e8treePalm(s,1,3.0+rnd()*3.0,.85+rnd()*.35,P,{margin:2.0});
   if(rnd()>.45)e8treePalm(s+3,1,3.2+rnd()*2.6,.75+rnd()*.3,P,{margin:2.0});
   if(rnd()>.5)e8bush(s+2,1,3.6+rnd()*2.0,.9,P,{flowers:[0xe8507e,0xffd24a,0xff7a4a],margin:2.0});
   if(rnd()>.5)e8plant(s+4,-1,2.4+rnd()*1.4,rnd()>.5?"palm":"broad",.8+rnd()*.35,P,{margin:2.0});
  }
  // hillside vegetation behind town
  e8scatter(P,[["broad",4],["palm",3],["bush",3],["rock",2],["flower",2]],{sides:[-1],step:7,off:[30,105],prob:.45,sc:[.9,1.5],pow:1.0});
  e8scatter(P,[["bush",3],["flower",3],["grass",3],["rock",2]],{sides:[-1],step:5,off:[2.8,9],prob:.45,sc:[.7,1.2]});
  e8scatter(P,[["grass",3],["rock",2],["bush",1]],{sides:[1],step:7,off:[2.4,6],prob:.35,sc:[.6,1.0]});
  e8balloon(L*.2,1,52,44,[0xff6b4a,0xffd24a,0xf4efe4],P);
  e8balloon(L*.58,-1,60,52,[0x2ad9ff,0xffd24a,0xffffff],P);
  e8balloon(L*.84,1,70,48,[0xff8fb0,0xffd3e4,0xffffff],P);
  e8flock(L*.35,-1,42,40,P,14,0x2a3340);
  e8flock(L*.75,1,55,46,P,10,0x2a3340);
 }

 else if(trackIndex===2){
  /* ---------- CRIMSON CANYON: adobe mission town, outposts, arches and buttes ---------- */
  const P=PAL[2];
  e8row(-1,P,[["adobe",42],["western",28],["townhouse",16],["hotel",14]],{start:18,prob:.86,gap:[2.4,5.0],setback:[4.8,8.2],slopeMax:16});
  e8row(1,P,[["adobe",42],["western",30],["townhouse",16],["hotel",12]],{start:26,phase:5,prob:.86,gap:[2.4,5.0],setback:[4.8,8.2],slopeMax:16});
  e8row(-1,P,[["adobe",40],["townhouse",25],["hotel",20],["western",15]],{start:22,off:29,back:true,prob:.5,gap:[2.5,6],slopeMax:18});
  e8row(1,P,[["adobe",40],["townhouse",25],["hotel",20],["western",15]],{start:30,phase:6,off:30,back:true,prob:.5,gap:[2.5,6],slopeMax:18});
  // natural arches + buttes
  for(const [f,side,off] of [[.18,-1,23],[.4,1,25],[.62,-1,24],[.82,1,26]])e8archFormation(L*f,side,off,P);
  for(let k=0;k<9;k++)e8mesa(L*(.06+.105*k),k%2?-1:1,34+rnd()*20,P,.85+rnd()*.45);
  for(let k=0;k<6;k++)e8mesa(L*(.1+.16*k),k%2?-1:1,52+rnd()*22,P,1.0+rnd()*.35);
  // desert vegetation
  e8scatter(P,[["cactus",5],["bush",4],["rock",3],["dead",2],["grass",3]],{step:4.8,off:[3.2,26],prob:.66,sc:[.75,1.35],pow:1.15});
  e8scatter(P,[["rock",5],["cactus",3],["spire",2],["dead",2],["bush",2]],{step:7.5,off:[26,105],prob:.5,sc:[.95,1.9],pow:1.0});
  // oasis palms around inns
  for(let s=90;s<L-40;s+=170){
   const side=(Math.floor(s/170)%2)?1:-1;
   for(let k=0;k<3;k++)e8treePalm(s+rnd()*10,side,5.5+rnd()*4,.75+rnd()*.3,P,{margin:2.6});
  }
  e8balloon(L*.26,1,55,48,[0xff7a3d,0xffd24a,0xf4efe4],P);
  e8balloon(L*.64,-1,62,55,[0xe04f2f,0xffc857,0xffffff],P);
  e8flock(L*.45,1,48,44,P,12,0x2a2420);
 }

 else if(trackIndex===3){
  /* ---------- ALPINE PASS: dense alpine village, hotels, church, pine forest ---------- */
  const P=PAL[3];
  e8row(-1,P,[["chalet",58],["alpineHotel",12],["villa",18],["townhouse",12]],{start:16,prob:.91,gap:[1.2,3.0],setback:[4.2,7.5],slopeMax:16});
  e8row(1,P,[["chalet",58],["alpineHotel",12],["villa",18],["townhouse",12]],{start:24,phase:4,prob:.91,gap:[1.2,3.0],setback:[4.2,7.5],slopeMax:16});
  e8row(-1,P,[["chalet",46],["alpineHotel",30],["villa",24]],{start:22,off:29,back:true,prob:.58,gap:[2,4.5],slopeMax:18});
  e8row(1,P,[["chalet",46],["alpineHotel",30],["villa",24]],{start:30,phase:5,off:30,back:true,prob:.58,gap:[2,4.5],slopeMax:18});
  // landmark churches
  STYLES.church.build(L*.27,-1,P,{w:8.5,d:14,off:25,slopeMax:18});
  STYLES.church.build(L*.73,1,P,{w:8.5,d:14,off:26,slopeMax:18});
  // hillside hamlets
  e8row(-1,P,[["chalet",70],["alpineHotel",30]],{start:40,off:50,back:true,prob:.3,gap:[10,20],slopeMax:22,scaleW:.9,scaleD:.9});
  e8row(1,P,[["chalet",70],["alpineHotel",30]],{start:60,phase:8,off:52,back:true,prob:.3,gap:[10,20],slopeMax:22,scaleW:.9,scaleD:.9});
  // pine forests
  e8scatter(P,[["pine",9],["bush",2],["rock",1]],{step:4.8,off:[3.2,14],prob:.58,sc:[.85,1.4],pow:1.2,kindOpt:{pine:{snow:true}},n:1});
  e8scatter(P,[["pine",10],["bush",1],["rock",1]],{step:6.2,off:[40,110],prob:.72,sc:[1.05,1.9],pow:1.0,kindOpt:{pine:{snow:true,tiers:3}},n:1});
  e8scatter(P,[["rock",3],["bush",3],["grass",3],["flower",2]],{step:5,off:[3,30],prob:.5,sc:[.7,1.25]});
  e8balloon(L*.22,1,58,50,[0xff5a4a,0xffd24a,0xffffff],P);
  e8balloon(L*.55,-1,64,56,[0x2ad9ff,0xffd24a,0xf4efe4],P);
  e8balloon(L*.86,1,70,52,[0xff8f3d,0xffe08a,0xffffff],P);
  e8flock(L*.4,-1,45,42,P,12,0x28303c);
 }

 else if(trackIndex===4){
  /* ---------- MIDNIGHT DISTRICT: street wall of lit mid-rises + deep skyline towers ---------- */
  const P=PAL[4];
  e8row(-1,P,[["townhouse",56],["tower",44]],{start:14,prob:.93,gap:[1.0,2.4],setback:[2.8,4.4],slopeMax:10,scaleW:.84,scaleD:.88});
  e8row(1,P,[["townhouse",56],["tower",44]],{start:20,phase:4,prob:.93,gap:[1.0,2.4],setback:[2.8,4.4],slopeMax:10,scaleW:.84,scaleD:.88});
  // very tall skyline layer behind the legacy towers
  e8row(-1,P,[["tower",100]],{start:24,off:52,back:true,prob:.5,gap:[4,8],slopeMax:12});
  e8row(1,P,[["tower",100]],{start:34,phase:8,off:54,back:true,prob:.5,gap:[4,8],slopeMax:12});
  // neon planters / street greenery
  for(let s=20;s<L-10;s+=14){
   if(vrLoopTerrainWeight(s)>.2)continue;
   const side=(Math.floor(s/14)%2)?1:-1;
   e8bush(s,side,2.7+rnd()*.9,.9,P,{margin:2.0,flowers:[0x2ce8ff,0xff2e88,0xaa5eff],cols:[0x2f5a4a,0x3a6b58]});
   if(rnd()>.5)e8plant(s+5,-side,2.7+rnd()*.8,"grass",.8,P,{margin:2.0,cols:[0x3f6a5a,0x35504f]});
  }
  e8airship(L*.18,1,62,66,P);
  e8airship(L*.52,-1,70,74,P);
  e8airship(L*.83,1,66,60,P);
  e8flock(L*.3,-1,44,38,P,18,0x2ce8ff);
  e8flock(L*.7,1,52,46,P,16,0xff6ab0);
 }

 else if(trackIndex===5){
  /* ---------- WORLD TOUR: four biomes, each fully dressed ---------- */
  const bOf=s=>vrTerrainBiomeAt(s);
  const bPal=b=>b===1?PAL[1]:b===2?PAL[2]:b===3?PAL[3]:PAL[4];
  const seg=(f0,f1)=>s=>{const f=s/L;return f>=f0&&f<f1;};
  const bOnly=b=>s=>vrTerrainBiomeAt(s)===b;
  // city
  e8row(-1,PAL[4],[["townhouse",58],["tower",42]],{start:14,end:L*.238,prob:.88,gap:[1.4,3.2],setback:[3.4,5.6],scaleW:.88,scaleD:.9,slopeMax:11});
  e8row(1,PAL[4],[["townhouse",58],["tower",42]],{start:20,phase:4,end:L*.238,prob:.88,gap:[1.4,3.2],setback:[3.4,5.6],scaleW:.88,scaleD:.9,slopeMax:11});
  e8row(-1,PAL[4],[["tower",100]],{start:24,end:L*.232,off:46,back:true,prob:.55,gap:[3,7],slopeMax:13});
  e8row(1,PAL[4],[["tower",100]],{start:32,phase:7,end:L*.232,off:48,back:true,prob:.55,gap:[3,7],slopeMax:13});
  // coast (dense on inland side only)
  e8row(-1,PAL[1],[["villa",52],["hotel",18],["townhouse",30]],{start:L*.245,end:L*.468,prob:.92,gap:[1.0,2.6],setback:[3.6,6.2],slopeMax:13});
  e8row(-1,PAL[1],[["hotel",35],["villa",35],["townhouse",30]],{start:L*.25,end:L*.468,off:29,back:true,prob:.58,gap:[1.8,4.5],slopeMax:14});
  for(let s=L*.245;s<L*.468;s+=9){
   if(vrLoopTerrainWeight(s)>.2)continue;
   e8treePalm(s,1,3.0+rnd()*3.0,.85+rnd()*.3,PAL[1],{margin:2.0});
   if(rnd()>.5)e8bush(s+2,1,3.8+rnd()*2,.9,PAL[1],{flowers:[0xe8507e,0xffd24a],margin:2.0});
   if(rnd()>.55)e8plant(s+4,-1,2.4+rnd()*1.3,rnd()>.5?"palm":"broad",.8+rnd()*.3,PAL[1],{margin:2.0});
  }
  // canyon
  e8row(-1,PAL[2],[["adobe",44],["western",28],["townhouse",16],["hotel",12]],{start:L*.478,end:L*.696,prob:.86,gap:[1.8,4.2],setback:[4.8,8.2],slopeMax:16});
  e8row(1,PAL[2],[["adobe",44],["western",28],["townhouse",16],["hotel",12]],{start:L*.484,phase:5,end:L*.696,prob:.86,gap:[1.8,4.2],setback:[4.8,8.2],slopeMax:16});
  e8row(-1,PAL[2],[["adobe",45],["hotel",25],["townhouse",30]],{start:L*.485,end:L*.696,off:29,back:true,prob:.52,gap:[2,5],slopeMax:18});
  e8row(1,PAL[2],[["adobe",45],["hotel",25],["townhouse",30]],{start:L*.49,phase:6,end:L*.696,off:30,back:true,prob:.52,gap:[2,5],slopeMax:18});
  e8archFormation(L*.55,-1,23,PAL[2]);
  e8archFormation(L*.655,1,24,PAL[2]);
  for(let k=0;k<5;k++)e8mesa(L*(.49+.043*k),k%2?-1:1,35+rnd()*18,PAL[2],.85+rnd()*.35);
  for(let k=0;k<3;k++)e8mesa(L*(.5+.065*k),k%2?-1:1,52+rnd()*20,PAL[2],1.0+rnd()*.3);
  // alpine
  e8row(-1,PAL[3],[["chalet",58],["alpineHotel",14],["villa",18],["townhouse",10]],{start:L*.708,end:L-14,prob:.9,gap:[1.2,3],setback:[4.2,7.5],slopeMax:16});
  e8row(1,PAL[3],[["chalet",58],["alpineHotel",14],["villa",18],["townhouse",10]],{start:L*.714,phase:4,end:L-14,prob:.9,gap:[1.2,3],setback:[4.2,7.5],slopeMax:16});
  e8row(-1,PAL[3],[["chalet",48],["alpineHotel",30],["villa",22]],{start:L*.715,end:L-14,off:29,back:true,prob:.55,gap:[2,4.5],slopeMax:18});
  e8row(1,PAL[3],[["chalet",48],["alpineHotel",30],["villa",22]],{start:L*.72,phase:5,end:L-14,off:30,back:true,prob:.55,gap:[2,4.5],slopeMax:18});
  STYLES.church.build(L*.86,-1,PAL[3],{w:8.5,d:14,off:26,slopeMax:18});
  // per-biome scatter
  e8scatter(PAL[4],[["grass",1]],{step:12,off:[2.8,4.2],prob:.25,only:bOnly(4)});
  e8scatter(PAL[1],[["broad",4],["palm",3],["bush",3],["flower",2]],{sides:[-1],step:7.5,off:[30,95],prob:.45,only:bOnly(1),sc:[.9,1.4]});
  e8scatter(PAL[1],[["grass",3],["bush",2]],{sides:[1],step:8,off:[2.4,6],prob:.35,only:bOnly(1)});
  e8scatter(PAL[2],[["cactus",5],["bush",4],["rock",3],["dead",2],["grass",2]],{step:4.6,off:[3.2,28],prob:.68,only:bOnly(2),sc:[.75,1.35]});
  e8scatter(PAL[2],[["rock",5],["spire",3],["cactus",2]],{step:8,off:[28,100],prob:.48,only:bOnly(2),sc:[.95,1.8]});
  e8scatter(PAL[3],[["pine",9],["bush",2],["rock",1]],{step:4.6,off:[3.2,14],prob:.6,only:bOnly(3),sc:[.85,1.4],kindOpt:{pine:{snow:true}}});
  e8scatter(PAL[3],[["pine",10],["bush",1]],{step:6.5,off:[40,105],prob:.7,only:bOnly(3),sc:[1.05,1.8],kindOpt:{pine:{snow:true}},n:1});
  e8scatter(PAL[3],[["rock",3],["bush",3],["grass",3],["flower",2]],{step:6,off:[3,26],prob:.42,only:bOnly(3),sc:[.7,1.2]});
  e8airship(L*.1,1,58,62,PAL[4]);
  e8balloon(L*.34,1,54,46,[0xff6b4a,0xffd24a,0xf4efe4],PAL[1]);
  e8balloon(L*.56,-1,58,50,[0xff7a3d,0xffd24a,0xf4efe4],PAL[2]);
  e8balloon(L*.82,1,62,52,[0x2ad9ff,0xffd24a,0xf4efe4],PAL[3]);
  e8flock(L*.33,1,46,42,PAL[1],12,0x2a3340);
  e8flock(L*.8,-1,48,44,PAL[3],10,0x28303c);
 }

 else if(trackIndex===6){
  /* ---------- SAKURA HEIGHTS: machiya streets, pagodas, shrines, blossom forest ---------- */
  const P=PAL[6];
  e8row(-1,P,[["machiya",62],["townhouse",12],["pagoda",8],["shrine",6],["villa",12]],{start:16,prob:.82,gap:[2.4,5.0],setback:[4.2,7.2],slopeMax:15});
  e8row(1,P,[["machiya",62],["townhouse",12],["pagoda",8],["shrine",6],["villa",12]],{start:22,phase:4,prob:.82,gap:[2.4,5.0],setback:[4.2,7.2],slopeMax:15});
  e8row(-1,P,[["machiya",36],["pagoda",34],["shrine",24],["townhouse",6]],{start:22,off:29,back:true,prob:.4,gap:[4,8],slopeMax:18});
  e8row(1,P,[["machiya",36],["pagoda",34],["shrine",24],["townhouse",6]],{start:30,phase:5,off:30,back:true,prob:.4,gap:[4,8],slopeMax:18});
  for(let k=0;k<5;k++)e8pagodaHill(L*(.1+.19*k),k%2?-1:1,48+rnd()*12,P);
  // cherry trees near the road + blossom forest on the hills
  e8scatter(P,[["sakura",8],["pine",2],["bush",2],["bamboo",2]],{step:5.2,off:[3.2,14],prob:.58,sc:[.85,1.3],pow:1.2});
  e8scatter(P,[["sakura",8],["pine",2],["bush",1]],{step:7.2,off:[38,105],prob:.68,sc:[1.15,1.85],pow:1.0,n:1,kindOpt:{sakura:{cheap:true,limbs:false,n:3,full:false},pine:{snow:false,tiers:3}}});
  e8scatter(P,[["bamboo",4],["sakura",3],["bush",2],["flower",3],["grass",3],["rock",1]],{step:6.2,off:[3,30],prob:.45,sc:[.75,1.25],kindOpt:{sakura:{full:false,limbs:false,n:4}}});
  e8balloon(L*.24,1,56,48,[0xff8fb0,0xffd3e4,0xffffff],P);
  e8balloon(L*.55,-1,62,52,[0xffb7d5,0xff6f9c,0xfff1f6],P);
  e8balloon(L*.84,1,64,50,[0xffd3e4,0xff8fb0,0xffffff],P);
  e8flock(L*.4,-1,44,40,P,12,0x3a2c34);
  e8flock(L*.74,1,50,44,P,10,0x3a2c34);
 }

 else if(trackIndex===7){
  /* ---------- SOLAR MIRAGE: oasis town, palm groves, organised heliostat fields ---------- */
  const P=PAL[7];
  e8row(-1,P,[["oasis",56],["adobe",24],["hotel",12],["townhouse",8]],{start:18,prob:.82,gap:[2.4,5.0],setback:[5,8.5],slopeMax:15});
  e8row(1,P,[["oasis",56],["adobe",24],["hotel",12],["townhouse",8]],{start:26,phase:5,prob:.82,gap:[2.4,5.0],setback:[5,8.5],slopeMax:15});
  e8row(-1,P,[["oasis",48],["hotel",22],["townhouse",16],["adobe",14]],{start:22,off:30,back:true,prob:.45,gap:[2.5,6],slopeMax:17});
  e8row(1,P,[["oasis",48],["hotel",22],["townhouse",16],["adobe",14]],{start:30,phase:6,off:31,back:true,prob:.45,gap:[2.5,6],slopeMax:17});
  // heliostat fields + receiver towers
  for(let k=0;k<6;k++){
   const f=.1+.16*k,side=k%2?-1:1;
   e8solarField(L*f,side,P,{rows:4,cols:6});
  }
  // palm groves and desert plants
  e8scatter(P,[["palm",5],["bush",3],["cactus",2],["flower",2]],{step:8,off:[3.2,11],prob:.42,sc:[.8,1.3],pow:1.2});
  e8scatter(P,[["palm",3],["cactus",3],["dead",2],["rock",3],["bush",3],["spire",1]],{step:7.5,off:[34,108],prob:.48,sc:[.95,1.6],pow:1.0});
  e8scatter(P,[["grass",4],["rock",3],["bush",2],["cactus",1]],{step:5.4,off:[3,28],prob:.52,sc:[.7,1.3]});
  e8balloon(L*.2,1,58,50,[0xff7a3a,0xffd24a,0xf4efe4],P);
  e8balloon(L*.52,-1,64,56,[0x2ad9ff,0xffd24a,0xffffff],P);
  e8balloon(L*.82,1,68,52,[0xff4f8b,0xffd24a,0xf4efe4],P);
  e8flock(L*.38,-1,46,42,P,12,0x3a3028);
  e8flock(L*.72,1,52,46,P,10,0x3a3028);
 }

 else if(trackIndex===8){
  /* ---------- ARCTIC PULSE: polar research town, domes, crystal fields ---------- */
  const P=PAL[8];
  e8row(-1,P,[["station",58],["dome",22],["townhouse",20]],{start:16,prob:.82,gap:[2.4,5.0],setback:[4.5,8],slopeMax:16});
  e8row(1,P,[["station",58],["dome",22],["townhouse",20]],{start:24,phase:5,prob:.82,gap:[2.4,5.0],setback:[4.5,8],slopeMax:16});
  e8row(-1,P,[["station",42],["dome",34],["tower",24]],{start:22,off:30,back:true,prob:.46,gap:[2.5,6.5],slopeMax:18});
  e8row(1,P,[["station",42],["dome",34],["tower",24]],{start:30,phase:6,off:31,back:true,prob:.46,gap:[2.5,6.5],slopeMax:18});
  // ice formations
  e8scatter(P,[["crystal",5],["rock",3],["spire",2],["pine",2]],{step:5.5,off:[3.2,16],prob:.55,sc:[.8,1.4],pow:1.2,kindOpt:{pine:{snow:true}}});
  e8scatter(P,[["crystal",4],["spire",4],["rock",3],["pine",2]],{step:7.2,off:[36,108],prob:.52,sc:[1.05,2.0],pow:1.0,kindOpt:{pine:{snow:true}},n:1});
  e8scatter(P,[["igloo",2],["crystal",3],["rock",3],["grass",2]],{step:11,off:[6,24],prob:.36,sc:[.8,1.3]});
  e8scatter(P,[["crystal",3],["rock",2],["grass",2]],{step:5.2,off:[3,28],prob:.48,sc:[.7,1.25],kindOpt:{grass:{cols:[0xcfe6f2,0xb8d8ea,0xe2f2fa]}}});
  e8flock(L*.42,-1,48,46,P,8,0xdce8f2);
  e8flock(L*.78,1,54,50,P,8,0xdce8f2);
 }

 else if(trackIndex===9){
  /* ---------- EMERALD MONSOON: stilt villages, jungle temples, kapok forest ---------- */
  const P=PAL[9];
  e8row(-1,P,[["stiltHut",58],["townhouse",22],["villa",20]],{start:16,prob:.76,gap:[3.6,7.0],setback:[4.2,7.8],slopeMax:17});
  e8row(1,P,[["stiltHut",58],["townhouse",22],["villa",20]],{start:22,phase:5,prob:.76,gap:[3.6,7.0],setback:[4.2,7.8],slopeMax:17});
  e8row(-1,P,[["stiltHut",38],["temple",48],["villa",14]],{start:22,off:29,back:true,prob:.36,gap:[4.5,8.5],slopeMax:18});
  e8row(1,P,[["stiltHut",38],["temple",48],["villa",14]],{start:30,phase:6,off:30,back:true,prob:.36,gap:[4.5,8.5],slopeMax:18});
  // jungle temples on clearings
  for(let k=0;k<4;k++){
   const s=L*(.14+.23*k),side=k%2?-1:1;
   STYLES.temple.build(s,side,P,{w:10.5,d:10.5,off:46+rnd()*12,slopeMax:22,tiers:3});
  }
  // rainforest
  e8scatter(P,[["kapok",4],["broad",5],["palm",3],["bamboo",3],["bush",3]],{step:6.0,off:[3.2,15],prob:.55,sc:[.85,1.3],pow:1.2,kindOpt:{bamboo:{n:2}}});
  e8scatter(P,[["kapok",4],["broad",6],["palm",2],["bamboo",2]],{step:7.6,off:[38,110],prob:.62,sc:[1.1,1.8],pow:1.0,n:1,kindOpt:{kapok:{cheap:true},broad:{n:2}}});
  e8scatter(P,[["bamboo",3],["bush",4],["flower",3],["grass",4],["rock",2]],{step:5.4,off:[3,30],prob:.5,sc:[.75,1.25]});
  e8balloon(L*.3,1,60,52,[0x52e0ff,0xffd24a,0xf4efe4],P);
  e8balloon(L*.68,-1,66,56,[0xffd24a,0xa8ff6a,0xffffff],P);
  e8flock(L*.45,1,48,44,P,14,0x1f2a24);
  e8flock(L*.8,-1,52,46,P,12,0x1f2a24);
 }

 else if(trackIndex===10){
  /* ---------- OBSIDIAN RIFT: volcanic forge-cities, basalt spires, lava falls ---------- */
  const P=PAL[10];
  e8row(-1,P,[["forge",50],["townhouse",22],["tower",28]],{start:16,prob:.78,gap:[3.0,6.0],setback:[5.5,9],slopeMax:16});
  e8row(1,P,[["forge",50],["townhouse",22],["tower",28]],{start:22,phase:5,prob:.78,gap:[3.0,6.0],setback:[5.5,9],slopeMax:16});
  e8row(-1,P,[["forge",42],["tower",36],["monolith",22]],{start:22,off:31,back:true,prob:.44,gap:[3,7],slopeMax:18});
  e8row(1,P,[["forge",42],["tower",36],["monolith",22]],{start:30,phase:6,off:32,back:true,prob:.44,gap:[3,7],slopeMax:18});
  // lava falls
  e8lavaFall(L*.18,-1,24,P);
  e8lavaFall(L*.46,1,26,P);
  e8lavaFall(L*.72,-1,24,P);
  e8lavaFall(L*.9,1,25,P);
  // volcanic wasteland
  e8scatter(P,[["spire",5],["rock",4],["dead",3],["crystal",2],["bush",1]],{step:5.2,off:[3.2,26],prob:.6,sc:[.8,1.45],pow:1.2});
  e8scatter(P,[["spire",5],["rock",5],["dead",2],["crystal",2]],{step:7.2,off:[36,110],prob:.55,sc:[1.05,2.0],pow:1.0,n:1});
  e8scatter(P,[["rock",4],["spire",3],["crystal",1]],{step:6,off:[3,26],prob:.42,sc:[.7,1.3],kindOpt:{crystal:{cols:[0xff6a2a,0xffb347,0xff3d2a,0x8a3a2a]}}});
  e8airship(L*.3,1,66,64,P);
  e8airship(L*.7,-1,72,70,P);
  e8flock(L*.4,-1,46,42,P,16,0xff7a2a);
  e8flock(L*.82,1,54,48,P,14,0xffb347);
 }

 else if(trackIndex===11){
  /* ---------- ECLIPSE PROTOCOL: neon street wall, monolith skyline, holo sky life ---------- */
  const P=PAL[11];
  e8row(-1,P,[["townhouse",62],["tower",38]],{start:14,prob:.52,gap:[4.0,7.8],setback:[3.2,5.2],slopeMax:12,scaleW:.8,scaleD:.84});
  e8row(1,P,[["townhouse",62],["tower",38]],{start:20,phase:5,prob:.52,gap:[4.0,7.8],setback:[3.2,5.2],slopeMax:12,scaleW:.8,scaleD:.84});
  e8row(-1,P,[["monolith",52],["tower",48]],{start:26,off:52,back:true,prob:.24,gap:[8,14],slopeMax:15});
  e8row(1,P,[["monolith",52],["tower",48]],{start:36,phase:7,off:54,back:true,prob:.24,gap:[8,14],slopeMax:15});
  e8scatter(P,[["crystal",3],["bush",2],["rock",2]],{step:11,off:[2.8,5],prob:.26,sc:[.7,1.1],kindOpt:{crystal:{cols:[0x28eaff,0xaa5eff,0xff47bd,0x7cf5d0]}}});
  e8airship(L*.16,1,64,68,P);
  e8airship(L*.48,-1,72,76,P);
  e8airship(L*.82,1,68,62,P);
  e8flock(L*.28,-1,46,40,P,20,0x28eaff);
  e8flock(L*.62,1,54,48,P,18,0xff47bd);
  e8flock(L*.9,-1,50,44,P,14,0xaa5eff);
 }
}
