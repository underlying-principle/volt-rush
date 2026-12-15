/* ======================= ROOF / FACADE HELPERS ======================= */

 function e8roofGableX(pl,y,rh,color,opt={}){
  const {a,b}=pl;
  const w=opt.w||pl.w,d=opt.d||pl.d,cx=opt.cx||0,cz=opt.cz||0;
  localProp("gable","roof",b,a,cx,y,cz,d+1.6,rh,w+1.8,color,0,PI/2,0);
  localProp("box","roof",b,a,cx,y+rh,cz,w+1.9,.28,.4,opt.ridge??e8shade(color,-.2));
  localProp("box","roof",b,a,cx,y+.05,cz,w+2.0,.22,d+1.7,e8shade(color,-.24));
  if(opt.snow){
   localProp("gable","roof",b,a,cx,y+rh*.4,cz,d+1.35,rh*.62,w+1.55,0xf4f9ff,0,PI/2,0);
   localProp("box","roof",b,a,cx,y+rh+.04,cz,w+2.05,.34,.5,0xffffff);
   for(const sx of [-1,1])localProp("box","roof",b,a,cx+sx*(w*.5+.86),y+.34,cz,.55,.28,d+1.5,0xf4f9ff);
  }
 }

 function e8roofGableZ(pl,y,rh,color,opt={}){
  const {a,b}=pl;
  const w=opt.w||pl.w,d=opt.d||pl.d,cx=opt.cx||0,cz=opt.cz||0;
  localProp("gable","roof",b,a,cx,y,cz,w+1.8,rh,d+1.6,color);
  localProp("box","roof",b,a,cx,y+rh,cz,.4,.28,d+1.9,opt.ridge??e8shade(color,-.2));
  localProp("box","roof",b,a,cx,y+.05,cz,w+2.0,.22,d+1.7,e8shade(color,-.24));
  if(opt.snow){
   localProp("gable","roof",b,a,cx,y+rh*.4,cz,w+1.55,rh*.62,d+1.35,0xf4f9ff);
   localProp("box","roof",b,a,cx,y+rh+.04,cz,.5,.34,d+2.05,0xffffff);
  }
 }

 function e8roofHip(pl,y,rh,color,opt={}){
  const {a,b}=pl;
  const w=opt.w||pl.w,d=opt.d||pl.d,cx=opt.cx||0,cz=opt.cz||0;
  localProp("pyramid","roof",b,a,cx,y+rh*.5,cz,(w+1.7)*1.414,rh,(d+1.7)*1.414,color,0,PI/4,0);
  localProp("box","roof",b,a,cx,y-.07,cz,w+1.9,.24,d+1.9,e8shade(color,-.24));
  if(opt.snow){
   localProp("pyramid","roof",b,a,cx,y+rh*.62,cz,(w+1.3)*1.414,rh*.72,(d+1.3)*1.414,0xf4f9ff,0,PI/4,0);
  }
 }

 function e8flatRoof(pl,y,color,trim,opt={}){
  const {a,b}=pl;
  const w=opt.w||pl.w,d=opt.d||pl.d,cx=opt.cx||0,cz=opt.cz||0;
  const ph=opt.ph??.85;
  localProp("box","concrete",b,a,cx,y+.2,cz,w+1.3,.4,d+1.3,trim||color);
  localProp("box","concrete",b,a,cx,y+.2+ph*.5,cz-(d*.5+.5),w+1.2,ph,.34,color);
  localProp("box","concrete",b,a,cx,y+.2+ph*.5,cz+(d*.5+.5),w+1.2,ph,.34,color);
  localProp("box","concrete",b,a,cx-(w*.5+.5),y+.2+ph*.5,cz,.34,ph,d+1.2,color);
  localProp("box","concrete",b,a,cx+(w*.5+.5),y+.2+ph*.5,cz,.34,ph,d+1.2,color);
 }

 function e8shopfront(pl,side,w,d,accent,glow,awningCol,opt={}){
  const {a,b}=pl;
  const fx=-side*(w*.5+.1);
  const ph=opt.h||2.95;
  localProp("box","metal",b,a,fx,ph*.62,0,.18,ph*1.04,d*.84,0x202833);
  for(let i=0;i<3;i++){
   const lz=(i-1)*d*.26;
   localProp("box","lit",b,a,fx-side*.11,ph*.52,lz,.07,ph*.54,d*.2,glow);
  }
  localProp("box","lit",b,a,fx-side*.12,ph*.43,d*.39,.08,ph*.78,d*.1,0xffe3b3);
  localProp("box","cloth",b,a,fx-side*.62,ph*1.0,0,1.3,.13,d*.88,awningCol,0,0,side*.18);
  localProp("box","metal",b,a,fx-side*.22,ph*1.22,0,.2,.62,d*.72,0x1a222c);
  localProp("box","lit",b,a,fx-side*.35,ph*1.22,0,.07,.34,d*.6,accent);
 }

 function e8balcony(pl,side,w,y,z,width,col,accent,flower){
  const {a,b}=pl;
  const fx=-side*(w*.5);
  localProp("box","concrete",b,a,fx-side*.42,y,z,.95,.14,width,col||0x8d98a6);
  localProp("box","metal",b,a,fx-side*.88,y+.48,z,.07,.82,width,0x303b48);
  localProp("box","metal",b,a,fx-side*.88,y+.92,z,.1,.08,width,0x485666);
  if(accent)localProp("box","lit",b,a,fx-side*.93,y+.97,z,.05,.05,width*.92,accent);
  if(flower)localProp("box","leaf",b,a,fx-side*.8,y+1.0,z,.34,.3,width*.6,flower);
 }

 function e8chimney(pl,lx,lz,y,h,col,snow){
  const {a,b}=pl;
  localProp("box","concrete",b,a,lx,y+h*.5,lz,.72,h,.72,col||0xcbb9a4);
  localProp("box","concrete",b,a,lx,y+h+.1,lz,.96,.22,.96,e8shade(col||0xcbb9a4,-.18));
  if(snow)localProp("box","roof",b,a,lx,y+h+.27,lz,1.08,.2,1.08,0xffffff);
 }

 function e8roofGear(pl,y,P,opt={}){
  const {a,b}=pl;
  const w=pl.w,d=pl.d;
  localProp("box","metal",b,a,w*.22,y+.85,-d*.2,1.7,1.2,1.5,0x5c6a7c);
  localProp("cyl6","metal",b,a,-w*.22,y+1.45,d*.2,1.0,2.3,1.0,0x8592a0);
  localProp("cyl6","metal",b,a,-w*.22,y+2.65,d*.2,.13,.35,.13,0xa6b3c0);
  localProp("cyl6","metal",b,a,w*.3,y+3.0,d*.26,.07,5.2,.07,0xb7c3d0);
  localProp("box","lit",b,a,w*.3,y+5.65,d*.26,.22,.22,.22,opt.beacon||0xff3b55);
  if(opt.billboard){
   const bw=w*.72,bh=2.1;
   localProp("box","metal",b,a,0,y+bh*.5+1.2,-d*.24,bw+.4,bh+.3,.24,0x1b2330);
   localProp("box","lit",b,a,-pl.side*.2,y+bh*.5+1.2,-d*.24,.08,bh*.9,bw*.9,opt.billboard);
   for(const sx of [-1,1])localProp("box","metal",b,a,sx*w*.26,y+1.0,-d*.24,.16,1.8,.16,0x2a3340);
  }
 }

 function e8accent(P){return e8pick(P.accent||[0x2ad9ff,0xff5a4a,0xffd24a]);}
 function e8glow(P){return e8pick(P.glow||[0xffd28a,0xffe2ae]);}
 function e8flower(P){return e8pick(P.flower||[0xff4f8b,0xffd24a,0xffffff,0xff7a4a]);}

 /* ======================= MEDITERRANEAN VILLA / TOWNHOUSE ======================= */

 function e8bVilla(s,side,P,o){
  const w=o.w,d=o.d,h=o.h||(6.4+rnd()*2.8);
  const pl=e8plot(s,side,o.off,w,d,{slopeMax:o.slopeMax??11});
  if(!pl)return false;
  pl.w=w;pl.d=d;pl.h=h;pl.side=side;pl.P=P;
  const {a,b}=pl;
  const wall=e8pick(P.walls),trim=e8pick(P.trims||[0xf7f1e6]),roof=e8pick(P.roofs);
  const acc=e8accent(P),glow=e8glow(P),flower=e8flower(P);
  const y0=e8found(pl,w,d,e8shade(wall,-.25),1.6);
  // side wing for a richer silhouette
  if(rnd()>.62){
   const sw=w*.44,sd=d*.52,sh=h*.66;
   const wx=side*(w*.5-sw*.12),wz=d*.27;
   localProp("box","stucco",b,a,wx,y0+sh*.5,wz,sw,sh,sd,e8shade(wall,-.04));
   localProp("box","concrete",b,a,wx,y0+sh+.14,wz,sw+1.0,.3,sd+1.0,trim);
   localProp("pyramid","roof",b,a,wx,y0+sh+.28+0.75,wz,(sw+1.2)*1.414,1.5,(sd+1.2)*1.414,roof,0,PI/4,0);
  }
  const top=y0+h;
  localProp("box","stucco",b,a,0,y0+h*.5,0,w,h,d,wall);
  localProp("box","concrete",b,a,0,y0+.3,0,w+.55,.6,d+.55,e8shade(wall,-.14));
  localProp("box","concrete",b,a,0,y0+h*.5+.15,0,w+.4,.3,d+.4,trim);
  // corner pilasters
  for(const sx of [-1,1])localProp("box","concrete",b,a,sx*(w*.5+.02),y0+h*.5,-side*d*.5,.4,h,.4,trim);
  // roof
  if(rnd()<.6)e8roofHip(pl,top+.16,1.9+rnd()*.75,roof);
  else e8roofGableX(pl,top+.16,2.2+rnd()*.85,roof);
  if(rnd()>.34)e8chimney(pl,side*w*.27,d*.22,top+.8,2.0+rnd()*.8,e8shade(wall,-.08),false);
  // loggia / porch
  const fx=-side*(w*.5);
  const porch=rnd()>.38;
  if(porch){
   localProp("box","concrete",b,a,fx-side*.72,y0+2.68,0,1.5,.18,d*.7,trim);
   for(const lz of [-d*.3,d*.3])localProp("cyl6","concrete",b,a,fx-side*1.28,y0+1.34,lz,.17,2.68,.17,trim);
   e8balcony(pl,side,w,y0+2.78,0,d*.62,trim,acc,flower);
  }
  // ground floor frontage
  if(rnd()>.42){
   e8shopfront(pl,side,w,d,acc,glow,e8pick([0xf4efe4,0xd94f3d,0x2f8f9a,0xe0a63a,0x3b6f9a]),{h:2.55});
  }else{
   const fx2=-side*(w*.5+.1);
   localProp("box","metal",b,a,fx2,y0+1.6,d*.22,.16,2.3,d*.3,0x3b3128);
   localProp("box","lit",b,a,fx2-side*.09,y0+1.65,d*.22,.08,1.9,d*.22,glow);
   localProp("box","lit",b,a,fx2-side*.09,y0+1.35,-d*.3,.08,2.2,d*.16,0xffe3b3);
   localProp("box","cloth",b,a,fx2-side*.55,y0+2.95,d*.22,1.15,.12,d*.34,acc,0,0,side*.2);
  }
  // upper floor dressing
  if(h>7.4&&rnd()>.45)e8balcony(pl,side,w,y0+h*.67,-d*.18,d*.44,trim,acc,flower);
  else{
   const fx2=-side*(w*.5+.1);
   for(const lz of [-d*.24,d*.24])localProp("box","leaf",b,a,fx2-side*.28,y0+h*.62,lz,.34,.3,d*.2,flower);
  }
  // bougainvillea over the corner
  if(rnd()>.58)localProp("ico0","leaf",b,a,-side*w*.28,top+.65,-d*.3,1.1,.8,1.3,e8pick([0xe8507e,0xff7a5a,0x3f8f58,0xd94f7a]));
  localProp("box","lit",b,a,-side*(w*.5+.24),y0+3.05,-d*.42,.14,.3,.3,0xffd28a);
  return true;
 }

 /* ======================= RESORT HOTEL ======================= */

 function e8bHotel(s,side,P,o){
  const w=o.w,d=o.d,h=o.h||(14+rnd()*8);
  const pl=e8plot(s,side,o.off,w,d,{slopeMax:o.slopeMax??11});
  if(!pl)return false;
  pl.w=w;pl.d=d;pl.h=h;pl.side=side;pl.P=P;
  const {a,b}=pl;
  const wall=e8pick(P.walls),trim=e8pick(P.trims||[0xf7f1e6]),acc=e8accent(P),glow=e8glow(P),flower=e8flower(P);
  const y0=e8found(pl,w,d,e8shade(wall,-.26),1.8);
  const top=y0+h;
  localProp("box","stucco",b,a,0,y0+h*.5,0,w,h,d,wall);
  // podium
  localProp("box","concrete",b,a,0,y0+1.9,0,w+1.0,3.8,d+1.0,trim);
  localProp("box","concrete",b,a,0,y0+3.86,0,w+1.2,.24,d+1.2,e8shade(trim,-.12));
  // entrance canopy
  const fx=-side*(w*.5+.5);
  localProp("box","cloth",b,a,fx-side*.95,y0+3.5,0,2.0,.2,d*.36,acc);
  localProp("box","lit",b,a,fx-side*1.96,y0+3.32,0,.1,.16,d*.34,0xfff0c8);
  for(const lz of [-d*.15,d*.15])localProp("cyl6","metal",b,a,fx-side*1.8,y0+1.7,lz,.13,3.4,.13,0xd8dee6);
  // shopfront panes
  const gx=-side*(w*.5+.12);
  for(let i=0;i<4;i++){
   const lz=(i-1.5)*d*.2;
   localProp("box","lit",b,a,gx-side*.06,y0+1.75,lz,.07,2.1,d*.15,i%2?glow:0xffe3b3);
   localProp("box","metal",b,a,gx,y0+1.75,lz,.12,2.5,d*.18,0x2b333e);
  }
  // balcony stack
  const floors=e8clamp(Math.round((h-4)/3.2),2,6);
  const fh=(h-4.4)/floors;
  const balCol=trim;
  for(let f=0;f<floors;f++){
   const by=y0+4.4+f*fh+fh*.12;
   e8balcony(pl,side,w,by,0,d*.66,balCol,f%2?acc:null,f===floors-1?flower:null);
   if(f>0)e8balcony(pl,side,w,by,-d*.36,d*.2,balCol,null,null);
  }
  // vertical neon / tile stripe
  localProp("box","lit",b,a,-side*(w*.5+.08),y0+h*.56,d*.46,.1,h*.78,.22,acc);
  // roof terrace
  e8flatRoof(pl,top,trim,e8shade(trim,-.16),{ph:1.0});
  localProp("box","lit",b,a,w*.12,top+.68,-d*.16,w*.5,.18,d*.36,0x3fb7d9); // pool
  localProp("box","concrete",b,a,w*.12,top+.56,-d*.16,w*.56,.16,d*.42,0xf2ede4);
  for(let k=0;k<3;k++)localProp("ico0","leaf",b,a,-w*.3+k*1.1,top+1.0,d*.3,.75,.6,.75,e8pick([0x2e7d4f,0x3f8f58,0x4aa05e]));
  // rooftop sign
  localProp("box","metal",b,a,0,top+2.0,d*.32,w*.72,1.7,.26,0x1d2632);
  localProp("box","lit",b,a,-side*.2,top+2.0,d*.32,.08,1.3,w*.64,acc);
  localProp("cyl6","metal",b,a,w*.3,top+3.8,-d*.24,.07,4.8,.07,0xb7c3d0);
  localProp("box","lit",b,a,w*.3,top+6.2,-d*.24,.24,.24,.24,0xff3b55);
  return true;
 }

 /* ======================= MODERN TOWNHOUSE ======================= */

 function e8bTownhouse(s,side,P,o){
  const w=o.w,d=o.d,h=o.h||(10+rnd()*7);
  const pl=e8plot(s,side,o.off,w,d,{slopeMax:o.slopeMax??10});
  if(!pl)return false;
  pl.w=w;pl.d=d;pl.h=h;pl.side=side;pl.P=P;
  const {a,b}=pl;
  const wall=e8pick(P.walls),trim=e8pick(P.trims||[0xe8eef5]),acc=e8accent(P),glow=e8glow(P);
  const fac=o.facade||e8pick(P.townFacade||["stucco"]);
  const y0=e8found(pl,w,d,e8shade(0x555f6c,.1),1.6);
  const top=y0+h;
  // podium / shop level
  const podH=3.4;
  localProp("box","concrete",b,a,0,y0+podH*.5,0,w+1.0,podH,d+1.0,o.podium||0x4a5362);
  localProp("box",fac,b,a,0,y0+podH+(h-podH)*.5,0,w,h-podH,d,wall);
  localProp("box","concrete",b,a,0,y0+podH+.12,0,w+1.15,.28,d+1.15,trim);
  localProp("box","concrete",b,a,0,y0+podH*.48,0,w+1.06,.5,d+1.06,e8shade(o.podium||0x4a5362,.16));
  e8shopfront(pl,side,w+1.0,d+1.0,acc,glow,e8pick([0xf4efe4,0xd94f3d,0x2f8f9a,0xe0a63a,0x3b6f9a,0x2b3038]),{h:2.9});
  // balconies on lower floors
  const floors=e8clamp(Math.round((h-podH)/3.4),1,5);
  for(let f=0;f<floors;f++){
   const by=y0+podH+.25+f*((h-podH)/floors)+.35;
   if(by>top-1.0)break;
   if(f%2===0||rnd()>.4)e8balcony(pl,side,w,by,0,d*.6,trim,f%2?acc:null,null);
  }
  // vertical neon accents
  localProp("box","lit",b,a,-side*(w*.5+.08),y0+h*.62,d*.46,.1,h*.62,.2,acc);
  if(rnd()>.5)localProp("box","lit",b,a,-side*(w*.5+.08),y0+h*.62,-d*.46,.1,h*.62,.2,acc);
  // roof
  e8flatRoof(pl,top,trim,e8shade(trim,-.18),{ph:.8});
  e8roofGear(pl,top+.4,P,{billboard:rnd()>.45?acc:null,beacon:0xff3b55});
  // corner sign
  localProp("box","metal",b,a,-side*(w*.5+.4),top-2.8,-d*.36,.24,3.6,.9,0x1b2330);
  localProp("box","lit",b,a,-side*(w*.5+.54),top-2.8,-d*.36,.1,3.2,.62,acc);
  return true;
 }

 /* ======================= ADOBE / PUEBLO ======================= */

 function e8bAdobe(s,side,P,o){
  const w=o.w,d=o.d,h=o.h||(5.0+rnd()*2.6);
  const pl=e8plot(s,side,o.off,w,d,{slopeMax:o.slopeMax??13});
  if(!pl)return false;
  pl.w=w;pl.d=d;pl.h=h;pl.side=side;pl.P=P;
  const {a,b}=pl;
  const wall=e8pick(P.walls),roofc=e8pick(P.roofs),trim=e8shade(wall,-.18),acc=e8accent(P),glow=e8glow(P);
  const y0=e8found(pl,w,d,e8shade(wall,-.32),1.8);
  const top=y0+h;
  localProp("box","stucco",b,a,0,y0+h*.5,0,w,h,d,wall);
  // stepped second storey
  const sw=w*.62,sd=d*.56,sh=2.2+rnd()*1.8;
  const sx=side*w*.14,sz=-d*.16;
  localProp("box","stucco",b,a,sx,y0+h+sh*.5,sz,sw,sh,sd,e8shade(wall,.04));
  localProp("box","concrete",b,a,sx,y0+h+sh+.16,sz,sw+1.0,.32,sd+1.0,trim);
  localProp("box","concrete",b,a,0,top+.18,0,w+1.0,.36,d+1.0,trim);
  // parapet
  for(const lz of [-(d*.5+.42),(d*.5+.42)])localProp("box","concrete",b,a,0,top+.62,lz,w+1.1,.62,.34,roofc);
  for(const lx of [-(w*.5+.42),(w*.5+.42)])localProp("box","concrete",b,a,lx,top+.62,0,.34,.62,d+1.1,roofc);
  // protruding vigas on front
  const fx=-side*(w*.5);
  for(let k=-2;k<=2;k++){
   localProp("cyl6","wood",b,a,fx-side*.28,top-.5,k*d*.17,.13,.75,.13,0x5a3b28,0,0,PI/2);
  }
  // porch
  const pz=0;
  localProp("box","wood",b,a,fx-side*.82,y0+2.55,pz,1.55,.16,d*.76,0x6f4a32);
  localProp("box","wood",b,a,fx-side*.82,y0+2.4,pz,d*0+1.3*0+.16,.18,d*.78,0x5a3b28);
  for(const lz of [-d*.33,d*.33])localProp("cyl6","wood",b,a,fx-side*1.45,y0+1.25,lz,.15,2.5,.15,0x5a3b28);
  // door + lit window
  localProp("box","lit",b,a,fx-side*.1,y0+1.35,d*.18,.1,2.2,d*.16,0xffc27a);
  localProp("box","lit",b,a,fx-side*.1,y0+1.5,-d*.26,.1,1.4,d*.2,glow);
  localProp("box","wood",b,a,fx-side*.2,y0+1.5,-d*.26,.12,.16,d*.26,0x4a3324);
  // rooftop ladder
  const lx=side*w*.3;
  for(const dz of [-.25,.25])localProp("box","wood",b,a,lx,top+1.25,-d*.3+dz,.09,3.1,.09,0x6a4b33);
  for(let k=0;k<4;k++)localProp("box","wood",b,a,lx,top+.25+k*.72,-d*.3,.12,.07,.6,0x6a4b33);
  // terracotta pots
  for(let k=0;k<3;k++){
   const px=-side*(w*.5+rnd()*1.6),pzz=(rnd()-.5)*d*.8;
   localProp("cyl6","wood",b,a,px,y0+.3,pzz,.38,.6,.38,0xb56a45);
   if(rnd()>.3)localProp("ico0","leaf",b,a,px,y0+.8,pzz,.45,.5,.45,e8pick([0x4d7a45,0x5d8a4c,0x3f6b3d]));
  }
  // rooftop tank
  localProp("cyl6","metal",b,a,side*w*.3,top+1.2,-d*.2,1.0,1.9,1.0,0x9a7a5c);
  localProp("box","lit",b,a,fx-side*.4,y0+2.85,d*.3,.14,.3,.3,0xffd28a);
  return true;
 }

 /* ======================= WESTERN OUTPOST ======================= */

 function e8bWestern(s,side,P,o){
  const w=o.w,d=o.d,h=o.h||(4.4+rnd()*1.6);
  const pl=e8plot(s,side,o.off,w,d,{slopeMax:o.slopeMax??13});
  if(!pl)return false;
  pl.w=w;pl.d=d;pl.h=h;pl.side=side;pl.P=P;
  const {a,b}=pl;
  const wall=e8pick(P.woodWalls||[0xb98a5e,0xa97a52,0xc79a6e,0x9a6f4a]);
  const roofc=e8pick(P.roofs),trim=e8pick(P.trims||[0xe8d8bc]),acc=e8accent(P);
  const y0=e8found(pl,w,d,0x6b5546,1.6);
  const top=y0+h;
  localProp("box","wood",b,a,0,y0+h*.5,0,w,h,d,wall);
  // false front
  const fx=-side*(w*.5+.16);
  localProp("box","wood",b,a,fx,y0+h*.5+.85,0,.34,h+1.7,d+1.2,e8shade(wall,-.08));
  localProp("box","wood",b,a,fx,y0+h+1.78,0,.55,.22,d+1.4,trim);
  localProp("box","wood",b,a,fx-side*.08,y0+h+1.2,0,.18,.5,d*.74,trim);
  // sign
  localProp("box","metal",b,a,fx-side*.22,y0+h+.95,0,.12,.95,d*.64,0x2b2119);
  localProp("box","lit",b,a,fx-side*.31,y0+h+.95,0,.06,.62,d*.54,acc);
  // gable roof behind the false front
  e8roofGableZ(pl,top+.1,1.7,roofc);
  // porch
  localProp("box","wood",b,a,fx-side*.95,y0+2.65,0,1.9,.16,d*.86,e8shade(wall,-.22));
  for(const lz of [-d*.4,0,d*.4])localProp("cyl6","wood",b,a,fx-side*1.72,y0+1.3,lz,.13,2.6,.13,0x5c402c);
  // boardwalk
  localProp("box","wood",b,a,fx-side*.95,y0+.12,0,1.9,.22,d*.9,e8shade(wall,.14));
  // lit shop windows + door
  for(const lz of [-d*.24,d*.24])localProp("box","lit",b,a,fx-side*.19,y0+1.7,lz,.08,1.35,d*.22,0xffd08a);
  localProp("box","lit",b,a,fx-side*.19,y0+1.3,0,.08,2.2,d*.12,0xffe3b3);
  localProp("box","wood",b,a,fx-side*.2,y0+1.7,d*.24,.12,.12,d*.26,0x4a3324);
  // barrels + trough
  for(let k=0;k<2;k++)localProp("cyl6","wood",b,a,fx-side*(1.3+k*.8),y0+.55,d*.34+rnd()*.6,.52,1.0,.52,0x7a5638);
  localProp("box","wood",b,a,fx-side*2.2,y0+.35,-d*.28,.6,.55,2.2,0x6a4a32);
  // side shed
  if(rnd()>.45){
   const sh=2.3,sd=d*.4;
   localProp("box","wood",b,a,side*(w*.5+1.2),y0+sh*.5,-d*.2,2.4,sh,sd,e8shade(wall,-.12));
   localProp("box","roof",b,a,side*(w*.5+1.2),y0+sh+.12,-d*.2,2.9,.22,sd+.6,e8shade(roofc,.05),0,0,side*.16);
  }
  return true;
 }

 /* ======================= ALPINE CHALET ======================= */

 function e8bChalet(s,side,P,o){
  const w=o.w,d=o.d,h=o.h||(5.8+rnd()*2.6);
  const pl=e8plot(s,side,o.off,w,d,{slopeMax:o.slopeMax??15});
  if(!pl)return false;
  pl.w=w;pl.d=d;pl.h=h;pl.side=side;pl.P=P;
  const {a,b}=pl;
  const plaster=e8pick(P.plaster||[0xf2ece1,0xe9e2d6,0xf6f1e8,0xe2d8c8]);
  const wood=e8pick(P.woodTints||[0xffffff,0xf2ddc6,0xe6cdb0,0xf8e8d4]);
  const roofc=e8pick(P.roofs),trim=e8pick(P.trims||[0xf7f1e6]),flower=e8flower(P);
  const y0=e8found(pl,w,d,0x7d7a76,1.7);
  const h1=h*.4,h2=h*.6;
  // masonry ground floor
  localProp("box","stucco",b,a,0,y0+h1*.5,0,w,h1,d,plaster);
  // timber upper floor (slightly overhanging)
  localProp("box","timber",b,a,0,y0+h1+h2*.5,0,w+.35,h2,d+.35,wood);
  localProp("box","wood",b,a,0,y0+h1+.12,0,w+.6,.26,d+.6,0x5a3f2c);
  // roof with snow
  const top=y0+h;
  e8roofGableX(pl,top+.12,3.0+rnd()*1.0,roofc,{snow:true});
  // gable-end window
  const fx=-side*(w*.5+.1);
  localProp("box","lit",b,a,fx,y0+h1+h2*.55,0,.1,1.3,1.5,0xffcf85);
  // balcony across the front
  e8balcony(pl,side,w+.35,y0+h1+h2*.12,0,d*.72,0x5a3d2b,null,flower);
  e8balcony(pl,side,w+.35,y0+h1+h2*.5,0,d*.5,0x5a3d2b,null,flower);
  // ground floor door + windows
  localProp("box","wood",b,a,fx-side*.05,y0+1.25,d*.18,.12,2.25,d*.15,0x4f3524);
  localProp("box","lit",b,a,fx-side*.1,y0+1.35,d*.18,.07,1.5,d*.1,0xffd08a);
  for(const lz of [-d*.28,d*.32])localProp("box","lit",b,a,fx-side*.06,y0+1.6,lz,.08,1.15,1.2,0xffd699);
  // chimney with snow cap
  e8chimney(pl,side*w*.28,-d*.2,top+1.0,2.4,0xb9ada0,true);
  // firewood stack
  for(let k=0;k<3;k++)localProp("cyl6","wood",b,a,side*(w*.5+.6),y0+.32+k*.34,d*.34,.22,1.8,.22,0x8a6240,PI/2,0,0);
  // small lean-to
  if(rnd()>.5){
   const lx=side*(w*.5+1.1),ld=d*.44,lh=2.4;
   for(const lz of [-ld*.4,ld*.4])localProp("cyl6","wood",b,a,lx,y0+lh*.5,lz,.13,lh,.13,0x5a3d2b);
   localProp("box","roof",b,a,lx,y0+lh+.1,0,2.3,.2,ld+.7,e8shade(roofc,.08),0,0,side*.2);
   localProp("box","roof",b,a,lx,y0+lh+.32,0,2.1,.18,ld+.5,0xf4f9ff,0,0,side*.2);
  }
  return true;
 }

 /* ======================= ALPINE LODGE ======================= */

 function e8bAlpineHotel(s,side,P,o){
  const w=o.w,d=o.d,h=o.h||(13+rnd()*6);
  const pl=e8plot(s,side,o.off,w,d,{slopeMax:o.slopeMax??15});
  if(!pl)return false;
  pl.w=w;pl.d=d;pl.h=h;pl.side=side;pl.P=P;
  const {a,b}=pl;
  const plaster=e8pick(P.plaster||[0xf2ece1,0xe9e2d6,0xf6f1e8]);
  const wood=e8pick(P.woodTints||[0xffffff,0xf2ddc6,0xe6cdb0]);
  const roofc=e8pick(P.roofs),flower=e8flower(P),acc=e8accent(P);
  const y0=e8found(pl,w,d,0x77746f,1.9);
  const h1=4.4,h2=h-h1;
  localProp("box","stucco",b,a,0,y0+h1*.5,0,w,h1,d,plaster);
  localProp("box","timber",b,a,0,y0+h1+h2*.5,0,w+.3,h2,d+.3,wood);
  localProp("box","wood",b,a,0,y0+h1+.14,0,w+.7,.3,d+.7,0x5a3f2c);
  const top=y0+h;
  e8roofGableX(pl,top+.14,4.2+rnd()*1.0,roofc,{snow:true});
  // balconies on timber floors
  const floors=e8clamp(Math.round(h2/3.1),2,5);
  for(let f=0;f<floors;f++){
   const by=y0+h1+.25+f*(h2/floors)+.2;
   e8balcony(pl,side,w+.3,by,0,d*.76,0x5a3d2b,null,flower);
  }
  // ground floor entrance
  const fx=-side*(w*.5+.1);
  localProp("box","wood",b,a,fx-side*.5,y0+2.9,d*.1,1.8,.22,d*.36,0x5a3d2b);
  for(const lz of [-d*.16,d*.16])localProp("cyl6","wood",b,a,fx-side*1.25,y0+1.45,lz,.14,2.9,.14,0x5a3d2b);
  localProp("box","lit",b,a,fx-side*.06,y0+1.45,d*.05,.1,2.2,1.6,0xffd08a);
  for(const lz of [-d*.3,d*.3])localProp("box","lit",b,a,fx-side*.06,y0+1.7,lz,.1,1.3,1.5,0xffd699);
  localProp("box","lit",b,a,fx-side*.2,y0+3.25,d*.2,.08,.42,d*.34,acc);
  // roof terrace dormer + chimneys
  e8chimney(pl,side*w*.26,-d*.22,top+1.2,2.8,0xb9ada0,true);
  e8chimney(pl,side*w*.05,d*.2,top+1.8,2.6,0xb9ada0,true);
  return true;
 }

 /* ======================= ALPINE CHURCH ======================= */

 function e8bChurch(s,side,P,o){
  const w=o.w||8.5,d=o.d||14,h=o.h||8.5;
  const pl=e8plot(s,side,o.off,w,d,{slopeMax:o.slopeMax??15});
  if(!pl)return false;
  pl.w=w;pl.d=d;pl.h=h;pl.side=side;pl.P=P;
  const {a,b}=pl;
  const wall=e8pick([0xf1ebe1,0xe8e1d4,0xefe7db]),roofc=e8pick(P.roofs||[0x3a3f4a]);
  const y0=e8found(pl,w,d,0x807d78,1.8);
  const top=y0+h;
  // nave
  localProp("box","stucco",b,a,0,y0+h*.5,0,w,h,d,wall);
  e8roofGableZ(pl,top+.1,3.6,roofc,{snow:true});
  // tower on the front corner
  const tx=side*(w*.5+1.1),tz=d*.5-1.2;
  const th=h+9+rnd()*3;
  localProp("box","stucco",b,a,tx,y0+th*.5,tz,3.8,th,3.8,wall);
  localProp("box","concrete",b,a,tx,y0+th+.3,tz,4.3,.6,4.3,e8shade(wall,-.15));
  // belfry openings + spire
  for(const [ox,oz] of [[-1.5,0],[1.5,0],[0,-1.5],[0,1.5]]){
   localProp("box","metal",b,a,tx+ox,y0+th-2.2,tz+oz,ox?.12:1.5,2.2,oz?.12:1.5,0x3a332d);
  }
  localProp("pyramid","roof",b,a,tx,y0+th+.6+3.4,tz,4.6*1.414,6.8,4.6*1.414,roofc,0,PI/4,0);
  localProp("box","roof",b,a,tx,y0+th+.8+7.0,tz,.5,.35,.5,0xf4f9ff);
  localProp("box","lit",b,a,tx,y0+th-3.2,tz+1.92,.7,1.0,.1,0xffd28a);
  // clock face
  localProp("cyl6","concrete",b,a,tx,y0+th-5.6,tz+1.94,1.05,.16,1.05,0xf7f1e4,PI/2,0,0);
  localProp("box","lit",b,a,tx,y0+th-5.6,tz+2.05,.08,.7,.1,0x2a2620);
  // arched lit windows + door
  const fx=-side*(w*.5+.08);
  for(const lz of [-d*.28,0,d*.28])localProp("box","lit",b,a,fx,y0+h*.52,lz,.1,2.6,1.0,0xffd699);
  localProp("box","lit",b,a,fx,y0+1.5,d*.42,.1,2.7,1.3,0xffd08a);
  localProp("box","wood",b,a,fx-side*.06,y0+1.35,d*.42,.14,2.3,1.6,0x4a3224);
  return true;
 }

 /* ======================= JAPANESE MACHIYA ======================= */

 function e8bMachiya(s,side,P,o){
  const w=o.w,d=o.d,h=o.h||(5.6+rnd()*1.8);
  const pl=e8plot(s,side,o.off,w,d,{slopeMax:o.slopeMax??13});
  if(!pl)return false;
  pl.w=w;pl.d=d;pl.h=h;pl.side=side;pl.P=P;
  const {a,b}=pl;
  const wall=e8pick(P.walls||[0xffffff,0xf5eee2,0xeadfce,0xfff8ee]);
  const roofc=e8pick(P.roofs||[0x2f3742,0x3a4350,0x262d36,0x39404b]);
  const acc=e8accent(P);
  const y0=e8found(pl,w,d,0x625c56,1.7);
  const top=y0+h;
  localProp("box","machiya",b,a,0,y0+h*.5,0,w,h,d,wall);
  localProp("box","wood",b,a,0,y0+.5,0,w+.16,.85,d+.16,0x3b2a20);
  // deep eaves + gable roof (ridge along road so the tiled slope faces the street)
  e8roofGableZ(pl,top+.1,2.3+rnd()*.6,roofc);
  localProp("box","roof",b,a,-side*(w*.5+.55),top-.62,0,1.6,.2,d+1.5,e8shade(roofc,-.15));
  localProp("box","roof",b,a,side*(w*.5+.35),top-.35,0,1.1,.18,d+1.3,e8shade(roofc,-.15));
  // ground floor lattice / door
  const fx=-side*(w*.5+.1);
  localProp("box","wood",b,a,fx,y0+1.35,d*.2,.12,2.5,d*.32,0x3b2a20);
  localProp("box","lit",b,a,fx-side*.08,y0+1.5,d*.2,.07,1.5,d*.22,0xffd08a);
  localProp("box","wood",b,a,fx,y0+1.35,-d*.3,.12,2.5,d*.2,0x3b2a20);
  localProp("box","lit",b,a,fx-side*.08,y0+1.65,-d*.3,.07,1.2,d*.13,0xffe2b5);
  // noren curtain
  localProp("box","cloth",b,a,fx-side*.5,y0+2.55,d*.2,1.0,.1,d*.26,e8pick([0x2b4a7a,0x8a2f3a,0x2f5a4a,0x4a3a6a]));
  // paper lanterns
  for(const lz of [-d*.36,d*.38]){
   localProp("ico0","lit",b,a,fx-side*.55,y0+2.45,lz,.27,.34,.27,0xff5a3d);
   localProp("cyl6","wood",b,a,fx-side*.55,y0+2.78,lz,.16,.08,.16,0x2a211c);
  }
  // vertical sign + planter
  localProp("box","wood",b,a,fx-side*.3,y0+h*.55,d*.42,.16,2.6,.7,0x2b211b);
  localProp("box","lit",b,a,fx-side*.4,y0+h*.55,d*.42,.07,2.2,.46,acc);
  localProp("box","wood",b,a,fx-side*1.25,y0+.35,-d*.32,.6,.55,1.5,0x4a3526);
  localProp("ico0","leaf",b,a,fx-side*1.25,y0+.95,-d*.32,.55,.5,1.0,e8pick([0x2e7d4f,0x3f8f58]));
  return true;
 }

 /* ======================= PAGODA ======================= */

 function e8bPagoda(s,side,P,o){
  const w=o.w||9,d=o.d||9,tiers=o.tiers||(3+((rnd()*2)|0));
  const pl=e8plot(s,side,o.off,w,d,{slopeMax:o.slopeMax??15,margin:3});
  if(!pl)return false;
  pl.w=w;pl.d=d;pl.side=side;pl.P=P;
  const {a,b}=pl;
  const roofc=e8pick(P.roofs||[0x2f3742,0x3a4350,0x262d36]);
  const wall=e8pick(P.walls||[0xffffff,0xf5eee2]);
  const acc=e8accent(P);
  const y0=e8found(pl,w,d,0x77736c,2.2);
  // stone podium
  localProp("box","concrete",b,a,0,y0+.55,0,w*1.02,1.1,d*1.02,0x8b8a84);
  localProp("box","concrete",b,a,0,y0+1.15,0,w*.86,.24,d*.86,0x9a9890);
  let y=y0+1.25;
  const th=tiers===3?3.0:2.65;
  let bw=w*.7;
  for(let t=0;t<tiers;t++){
   // body
   localProp("box","machiya",b,a,0,y+th*.5,0,bw,th,bw,wall);
   // vermilion corner posts
   for(const sx of [-1,1])for(const sz of [-1,1])localProp("cyl6","wood",b,a,sx*bw*.46,y+th*.5,sz*bw*.46,.17,th,.17,0xb83a2a);
   localProp("box","lit",b,a,-side*(bw*.5+.08),y+th*.55,0,.08,th*.52,bw*.34,0xffd08a);
   localProp("box","wood",b,a,-side*(bw*.5+.12),y+th*.84,0,.16,.18,bw*.9,0x2f221b);
   // eave + roof
   const ew=bw+2.3;
   localProp("box","roof",b,a,0,y+th+.1,0,ew,.34,ew,e8shade(roofc,-.1));
   localProp("box","lit",b,a,-side*(ew*.5+.02),y+th+.28,0,.08,.1,ew*.9,0xffb04a);
   const rh=1.35;
   localProp("pyramid","roof",b,a,0,y+th+.27+rh*.5,0,ew*1.414,rh,ew*1.414,roofc,0,PI/4,0);
   // upturned corner tips
   for(const sx of [-1,1])for(const sz of [-1,1])localProp("box","roof",b,a,sx*ew*.5,y+th+.42,sz*ew*.5,.6,.14,.3,0x1d222b,0,sx*sz>0?PI/4:-PI/4,0);
   y+=th+.72;
   bw*=.8;
  }
  // finial spire
  localProp("cyl6","metal",b,a,0,y+2.0,0,.16,4.0,.16,0xd9a441);
  for(let k=0;k<3;k++)localProp("cyl6","metal",b,a,0,y+1.0+k*.85,0,.42-k*.08,.14,.42-k*.08,0xf0c25a);
  localProp("ico0","lit",b,a,0,y+4.15,0,.34,.42,.34,0xffd24a);
  localProp("box","lit",b,a,-side*(w*.5+.4),y0+2.2,0,.1,.22,1.0,acc);
  return true;
 }

 /* ======================= SHRINE HALL ======================= */

 function e8bShrine(s,side,P,o){
  const w=o.w||12,d=o.d||9.5,h=o.h||6.8;
  const pl=e8plot(s,side,o.off,w,d,{slopeMax:o.slopeMax??15,margin:3});
  if(!pl)return false;
  pl.w=w;pl.d=d;pl.h=h;pl.side=side;pl.P=P;
  const {a,b}=pl;
  const wall=e8pick([0xf6f0e6,0xefe8dc,0xf9f4ec]);
  const roofc=e8pick(P.roofs||[0x2f3742,0x3a4350,0x262d36]);
  const acc=e8accent(P);
  const y0=e8found(pl,w,d,0x77736c,2.4);
  // stone platform + steps
  localProp("box","concrete",b,a,0,y0+.55,0,w+1.6,1.1,d+1.6,0x8a8880);
  localProp("box","concrete",b,a,-side*(w*.5+1.1),y0+.3,0,1.2,.6,d*.5,0x9a978e);
  const top=y0+1.1+h;
  // body
  localProp("box","stucco",b,a,0,y0+1.1+h*.5,0,w*.82,h,d*.82,wall);
  // vermilion colonnade
  const cols=5;
  for(let k=0;k<cols;k++){
   const lz=(-.5+k/(cols-1))*d*.84;
   for(const sx of [-1,1])localProp("cyl6","wood",b,a,sx*w*.41,y0+1.1+h*.5,lz,.26,h,.26,0xc22e24);
  }
  localProp("box","wood",b,a,0,y0+1.1+h+.15,0,w*.92,.34,d*.92,0xb02a21);
  localProp("box","wood",b,a,0,y0+1.1+h*.72,0,w*.87,.2,d*.87,0xc22e24);
  // big gable roof (ridge along road)
  e8roofGableZ(pl,top+.15,3.5,roofc,{w:w*.98,d:d*.98});
  localProp("box","roof",b,a,0,top+.1,0,w+2.4,.26,d+2.4,e8shade(roofc,-.18));
  // gold ridge ornaments
  for(const sx of [-.3,.3])localProp("box","lit",b,a,sx*w,top+3.4,0,.26,.7,1.1,0xe0b04a);
  // lit entrance + hanging lanterns
  localProp("box","lit",b,a,-side*(w*.41+.06),y0+1.1+2.3,0,.1,3.2,2.2,0xffd08a);
  for(const lz of [-d*.3,d*.3])localProp("ico0","lit",b,a,-side*(w*.5+.35),y0+1.1+h*.72,lz,.36,.44,.36,0xff6a3d);
  localProp("box","wood",b,a,-side*(w*.5+.6),y0+1.45,0,1.0,.7,1.8,0x5a3f2c);
  localProp("box","lit",b,a,-side*(w*.5+1.15),y0+2.0,0,.1,.2,1.2,acc);
  return true;
 }

 /* ======================= DESERT OASIS HOUSE ======================= */

 function e8bOasis(s,side,P,o){
  const w=o.w,d=o.d,h=o.h||(5.2+rnd()*2.8);
  const pl=e8plot(s,side,o.off,w,d,{slopeMax:o.slopeMax??13});
  if(!pl)return false;
  pl.w=w;pl.d=d;pl.h=h;pl.side=side;pl.P=P;
  const {a,b}=pl;
  const wall=e8pick(P.walls||[0xf6efe2,0xeadfc8,0xf2e7d0,0xe2d3b6,0xfbf6ec]);
  const roofc=e8pick(P.roofs||[0xd9c39a,0xc8ad7f,0xe6d6b8]);
  const acc=e8accent(P),glow=e8glow(P);
  const y0=e8found(pl,w,d,e8shade(wall,-.25),1.7);
  const top=y0+h;
  localProp("box","stucco",b,a,0,y0+h*.5,0,w,h,d,wall);
  localProp("box","concrete",b,a,0,y0+.28,0,w+.5,.56,d+.5,e8shade(wall,-.16));
  // blue tile band
  localProp("box","lit",b,a,0,y0+h-.55,0,w+.16,.42,d+.16,acc);
  // parapet roof
  for(const lz of [-(d*.5+.42),(d*.5+.42)])localProp("box","concrete",b,a,0,top+.62,lz,w+1.0,.64,.34,roofc);
  for(const lx of [-(w*.5+.42),(w*.5+.42)])localProp("box","concrete",b,a,lx,top+.62,0,.34,.64,d+1.0,roofc);
  localProp("box","concrete",b,a,0,top+.2,0,w+1.0,.3,d+1.0,roofc);
  // dome
  if(rnd()>.35){
   localProp("cyl6","concrete",b,a,w*.16,top+.65,-d*.16,w*.34,.5,w*.34,roofc);
   localProp("half","roof",b,a,w*.16,top+.9,-d*.16,w*.4,1.55,w*.4,e8pick([0x2f9aa8,0xe9dcc0,0x3a8fb0,0xf0e6d2]));
  }
  // arcade
  const fx=-side*(w*.5);
  const pz=d*.1;
  localProp("box","concrete",b,a,fx-side*.7,y0+2.85,0,1.45,.2,d*.76,roofc);
  for(const lz of [-d*.34,0,d*.34])localProp("cyl6","concrete",b,a,fx-side*1.25,y0+1.42,lz,.16,2.85,.16,e8shade(wall,-.05));
  // wind tower (badgir) on one side
  if(rnd()>.3){
   const tx=side*(w*.34),tz=-d*.28,th=4.6+rnd()*1.6;
   localProp("box","stucco",b,a,tx,top+th*.5,tz,2.0,th,2.0,wall);
   for(const q of [-.55,.55]){
    localProp("box","metal",b,a,tx+q,top+th*.62,tz-1.02,.55,th*.6,.1,0x2a2f38);
    localProp("box","metal",b,a,tx+q,top+th*.62,tz+1.02,.55,th*.6,.1,0x2a2f38);
   }
   localProp("box","concrete",b,a,tx,top+th+.16,tz,2.3,.32,2.3,roofc);
  }
  // solar panel + palm planter + lit door
  localProp("box","solar",b,a,-side*w*.24,top+.78,d*.22,w*.46,.14,d*.34,0x2f5fbf,0,0,side*.2);
  localProp("box","lit",b,a,fx-side*.08,y0+1.4,d*.26,.1,2.3,d*.13,0xffe3b3);
  localProp("box","lit",b,a,fx-side*.08,y0+1.65,-d*.26,.1,1.5,d*.2,glow);
  localProp("box","wood",b,a,fx-side*.18,y0+1.65,-d*.26,.12,.16,d*.26,0x5a3f2c);
  for(const lz of [-d*.38,d*.38])localProp("ico0","leaf",b,a,fx-side*.65,y0+.75,lz,.55,.55,.55,e8pick([0x3e7a3c,0x4f8a45]));
  return true;
 }

 /* ======================= POLAR RESEARCH STATION ======================= */

 function e8bStation(s,side,P,o){
  const w=o.w,d=o.d,h=o.h||(5.4+rnd()*2.8);
  const pl=e8plot(s,side,o.off,w,d,{slopeMax:Math.min(o.slopeMax??14,11)});
  if(!pl)return false;
  pl.w=w;pl.d=d;pl.h=h;pl.side=side;pl.P=P;
  const {a,b}=pl;
  const col=e8pick(P.station||[0xe8eef4,0x4f9bd8,0xe86a3a,0xd94f4f,0xf2b84b]);
  const trim=e8pick(P.trims||[0xdfe7ee,0xbfccd8]);
  const acc=e8accent(P);
  const y0=e8found(pl,w,d,0x5d6a78,1.6);
  // short stilts + platform
  for(const sx of [-1,1])for(const sz of [-1,1])localProp("cyl6","metal",b,a,sx*w*.38,y0+.8,sz*d*.38,.16,1.6,.16,0x6a7888);
  localProp("box","concrete",b,a,0,y0+1.62,0,w+1.3,.34,d+1.3,0x778493);
  const yb=y0+1.8,top=yb+h;
  // main module + side module
  localProp("box","panel",b,a,0,yb+h*.5,0,w,h,d,col);
  const sw=w*.42,sd=d*.46,sh=h*.72;
  localProp("box","panel",b,a,side*(w*.5+sw*.32),yb+sh*.5,-d*.18,sw,sh,sd,e8pick(P.station||[0xe8eef4,0x4fb7d8,0xf2b84b]));
  // snow roof caps
  localProp("box","roof",b,a,0,top+.16,0,w+1.2,.34,d+1.2,0xf4f9ff);
  localProp("box","roof",b,a,side*(w*.5+sw*.32),yb+sh+.14,-d*.18,sw+1.0,.28,sd+1.0,0xf4f9ff);
  // snow drift on roof
  localProp("ico0","roof",b,a,-w*.2,top+.5,d*.16,w*.34,.3,d*.3,0xffffff,0,rnd()*TAU,0);
  // lit window strips + door
  const fx=-side*(w*.5+.1);
  localProp("box","lit",b,a,fx-side*.02,yb+2.2,0,.08,.55,d*.56,0xffd898);
  localProp("box","lit",b,a,fx-side*.02,yb+1.1,d*.22,.1,2.0,d*.14,0xffe3b3);
  localProp("box","metal",b,a,fx-side*.35,yb+2.65,d*.22,.9,.1,d*.2,0x2c3846);
  // external stair / ladder
  for(const dz of [-.3,.3])localProp("box","metal",b,a,fx-side*.55,yb*.55,-d*.32+dz,.08,3.2,.08,0x4a5868,0,0,side*.32);
  for(let k=0;k<5;k++)localProp("box","metal",b,a,fx-side*(.2+k*.17),y0+.25+k*.4,-d*.32,.55,.07,.6,0x4a5868);
  // antenna + satellite dish + fuel tank
  localProp("cyl6","metal",b,a,w*.28,top+3.6,d*.24,.08,6.8,.08,0xb7c3d0);
  localProp("box","lit",b,a,w*.28,top+7.05,d*.24,.24,.24,.24,0xff3b55);
  localProp("cyl6","metal",b,a,-w*.26,top+1.5,-d*.18,.85,2.4,.85,0x9aa8b6);
  localProp("cyl6","metal",b,a,-w*.26,top+2.8,-d*.18,.6,.3,.6,acc);
  localProp("ico0","metal",b,a,w*.1,top+1.1,d*.3,1.0,.35,1.0,0xdfe7ee,0.6,rnd()*TAU,0);
  localProp("box","lit",b,a,fx-side*.2,top-1.0,0,.08,.24,d*.44,acc);
  return true;
 }

 /* ======================= GEODESIC DOME HABITAT ======================= */

 function e8bDome(s,side,P,o){
  const w=o.w||10,d=o.d||10;
  const pl=e8plot(s,side,o.off,w,d,{slopeMax:Math.min(o.slopeMax??14,11)});
  if(!pl)return false;
  pl.w=w;pl.d=d;pl.side=side;pl.P=P;
  const {a,b}=pl;
  const col=e8pick(P.station||[0xe8eef4,0x4f9bd8,0xe86a3a,0xf2b84b]);
  const acc=e8accent(P);
  const y0=e8found(pl,w,d,0x5d6a78,1.6);
  const r=w*.46;
  localProp("cyl6","metal",b,a,0,y0+.9,0,r*1.04,1.8,r*1.04,0x697888);
  localProp("cyl6","lit",b,a,0,y0+1.35,0,r*1.05,.35,r*1.05,0xffd898);
  localProp("half","panel",b,a,0,y0+1.8,0,r,r*.95,r,col);
  // ribs
  localProp("ring","metal",b,a,0,y0+1.85,0,r*1.01,r*1.01,r*1.01,0x52606e,PI/2,0,0);
  localProp("half","roof",b,a,0,y0+2.0,0,r*.96,r*.84,r*.96,0xf4f9ff);
  // airlock tunnel + antenna
  const fx=-side*(w*.5);
  localProp("cyl6","panel",b,a,fx-side*.9,y0+1.0,0,1.1,2.0,1.1,0xdde6ee,0,0,PI/2);
  localProp("box","lit",b,a,fx-side*2.0,y0+1.0,0,.1,1.3,1.2,0xffe3b3);
  localProp("cyl6","metal",b,a,side*r*.3,y0+1.8+r*.9,0,.07,3.0,.07,0xb7c3d0);
  localProp("box","lit",b,a,side*r*.3,y0+1.8+r*.9+1.55,0,.22,.22,.22,acc);
  return true;
 }

 /* ======================= MONSOON STILT HOUSE ======================= */

 function e8bStilt(s,side,P,o){
  const w=o.w,d=o.d,h=o.h||(4.2+rnd()*1.6);
  const pl=e8plot(s,side,o.off,w,d,{slopeMax:Math.min(o.slopeMax??15,10)});
  if(!pl)return false;
  pl.w=w;pl.d=d;pl.h=h;pl.side=side;pl.P=P;
  const {a,b}=pl;
  const wall=e8pick(P.woodWalls||[0xffffff,0xf0dcc4,0xe6ccb0,0xd8b896]);
  const roofc=e8pick(P.roofs||[0xb08a4f,0x8a6a3a,0x9a7a45,0x6b7a52]);
  const acc=e8accent(P);
  const y0=e8found(pl,w,d,0x5a5148,1.5);
  const legH=2.3;
  // stilts
  for(const sx of [-1,1])for(const sz of [-1,1])localProp("cyl6","wood",b,a,sx*w*.4,y0+legH*.5,sz*d*.38,.22,legH,.22,0x5a4030);
  localProp("cyl6","wood",b,a,0,y0+legH*.5,0,.18,legH,.18,0x5a4030);
  // cross braces
  for(const sz of [-1,1])localProp("box","wood",b,a,0,y0+legH*.5,sz*d*.38,.14,legH*1.2,.12,0x4e3729,0,0,side*.5);
  // deck
  localProp("box","wood",b,a,0,y0+legH+.12,0,w+1.3,.28,d+1.3,0x8a6544);
  const yb=y0+legH+.26,top=yb+h;
  localProp("box","wood",b,a,0,yb+h*.5,0,w,h,d,wall);
  // timber trim
  localProp("box","wood",b,a,0,yb+h*.5+.1,0,w+.14,.2,d+.14,0x5a3f2c);
  e8roofGableX(pl,yb+h+.08,2.7+rnd()*.6,roofc);
  // veranda + railing
  const fx=-side*(w*.5+.6);
  localProp("box","wood",b,a,fx,yb+.55,0,.08,.9,d*.8,0x5a3f2c);
  localProp("box","wood",b,a,fx,yb+1.0,0,.12,.09,d*.8,0x6b4a32);
  for(const lz of [-d*.38,0,d*.38])localProp("cyl6","wood",b,a,fx,yb+.55,lz,.08,1.0,.08,0x5a3f2c);
  // ladder
  for(const dz of [-.25,.25])localProp("box","wood",b,a,fx-side*.12,y0+legH*.55,d*.34+dz,.08,legH*1.1,.08,0x6b4a32);
  for(let k=0;k<4;k++)localProp("box","wood",b,a,fx-side*.12,y0+.45+k*.5,d*.34,.12,.07,.58,0x6b4a32);
  // lit windows + door
  localProp("box","lit",b,a,-side*(w*.5+.08),yb+1.75,d*.18,.1,1.25,1.35,0xffc46e);
  localProp("box","lit",b,a,-side*(w*.5+.08),yb+1.7,-d*.28,.1,1.0,1.1,0xffd89a);
  localProp("box","wood",b,a,-side*(w*.5+.08),yb+1.1,0,.12,2.1,1.1,0x4a3324);
  // lanterns + hanging plants
  for(const lz of [-d*.4,d*.4])localProp("ico0","lit",b,a,-side*(w*.5+.5),yb+2.15,lz,.22,.28,.22,0xffb347);
  localProp("ico0","leaf",b,a,-side*(w*.5+.6),yb+1.55,d*.34,.45,.5,.45,e8pick([0x2f7a45,0x3f8f58]));
  return true;
 }

 /* ======================= MONSOON TEMPLE ======================= */

 function e8bTemple(s,side,P,o){
  const w=o.w||10.5,d=o.d||10.5,tiers=o.tiers||(2+((rnd()*2)|0));
  const pl=e8plot(s,side,o.off,w,d,{slopeMax:o.slopeMax??15,margin:3});
  if(!pl)return false;
  pl.w=w;pl.d=d;pl.side=side;pl.P=P;
  const {a,b}=pl;
  const stone=e8pick([0x6f7a66,0x5f6b5a,0x7d8672,0x69755f]);
  const roofc=e8pick([0x4f6045,0x42543c,0x5b6b4a]);
  const acc=e8accent(P);
  const y0=e8found(pl,w,d,0x4f5448,2.2);
  // stepped plinth
  localProp("box","rock",b,a,0,y0+.55,0,w+1.8,1.1,d+1.8,0x5f6558);
  localProp("box","rock",b,a,0,y0+1.2,0,w+1.0,.3,d+1.0,0x6e7464);
  let y=y0+1.35,bw=w*.78,th=3.2;
  for(let t=0;t<tiers;t++){
   localProp("box","rock",b,a,0,y+th*.5,0,bw,th,bw,stone);
   // columns
   for(const sx of [-1,1])for(const sz of [-1,1])localProp("cyl6","rock",b,a,sx*bw*.42,y+th*.5,sz*bw*.42,.42,th,.42,e8shade(stone,.12));
   // lit doorway on the front
   localProp("box","lit",b,a,-side*(bw*.5+.1),y+th*.48,0,.1,th*.62,bw*.32,e8pick([0xffd24a,0x52e0ff,0xffb04a]));
   localProp("box","rock",b,a,-side*(bw*.5+.2),y+th*.9,0,.28,.35,bw*.86,e8shade(stone,-.18));
   // moss/vines
   for(let k=0;k<2;k++)localProp("ico0","leaf",b,a,(rnd()-.5)*bw*.9,y+th*(.4+rnd()*.5),-side*bw*.52,(.7+rnd()*.5),.55,.6,e8pick(P.leaf||[0x2a6b42,0x347a4a]));
   // roof
   const ew=bw+2.6;
   localProp("box","roof",b,a,0,y+th+.1,0,ew,.32,ew,e8shade(roofc,-.12));
   localProp("pyramid","roof",b,a,0,y+th+.24+1.0,0,ew*1.414,2.0,ew*1.414,roofc,0,PI/4,0);
   localProp("box","lit",b,a,-side*(ew*.5+.02),y+th+.26,0,.08,.1,ew*.86,0xffd24a);
   y+=th+1.35;
   bw*=.76;th*=.9;
  }
  // gold spire
  localProp("cyl6","metal",b,a,0,y+2.2,0,.2,4.4,.2,0xd9a441);
  for(let k=0;k<3;k++)localProp("cyl6","metal",b,a,0,y+.7+k*.8,0,.44-k*.09,.14,.44-k*.09,0xf0c25a);
  localProp("ico0","lit",b,a,0,y+4.5,0,.36,.46,.36,0xffd24a);
  localProp("box","lit",b,a,-side*(w*.5+1.0),y0+2.0,0,.1,.22,1.0,acc);
  return true;
 }

 /* ======================= VOLCANIC FORGE / FOUNDRY ======================= */

 function e8bForge(s,side,P,o){
  const w=o.w,d=o.d,h=o.h||(13+rnd()*12);
  const pl=e8plot(s,side,o.off,w,d,{slopeMax:o.slopeMax??14});
  if(!pl)return false;
  pl.w=w;pl.d=d;pl.h=h;pl.side=side;pl.P=P;
  const {a,b}=pl;
  const body=e8pick(P.walls||[0x2a2229,0x352b33,0x231c22,0x3d3038]);
  const roofc=e8pick(P.roofs||[0x16121a,0x1f1a22,0x2b1c1a]);
  const ember=e8pick(P.ember||[0xff6a2a,0xffb347,0xff2e5e,0xffd24a]);
  const fac=e8pick(P.townFacade||["facade2","facade4","facade5"]);
  const y0=e8found(pl,w,d,0x1a151b,2.2);
  const top=y0+h;
  // stepped massing
  localProp("box","concrete",b,a,0,y0+2.5,0,w+1.4,5.0,d+1.4,0x1d181d);
  localProp("box",fac,b,a,0,y0+4+h*.5,0,w,h,d,body);
  const sw=w*.68,sd=d*.64,sh=4.5+rnd()*4.0;
  localProp("box",fac,b,a,side*w*.1,y0+4+h+sh*.5,-d*.1,sw,sh,sd,e8shade(body,.1));
  localProp("box","metal",b,a,side*w*.1,y0+4+h+sh+.35,-d*.1,sw+1.0,.6,sd+1.0,0x19141a);
  localProp("box","metal",b,a,0,y0+4+h+.25,0,w+1.2,.5,d+1.2,0x19141a);
  // lava-lit windows / cracks
  const fx=-side*(w*.5+.08);
  localProp("box","lit",b,a,fx,y0+4+h*.55,d*.18,.1,h*.36,1.1,ember);
  localProp("box","lit",b,a,fx,y0+4+h*.3,-d*.28,.1,h*.2,1.5,e8pick(P.ember||[0xff6a2a,0xffb347]));
  localProp("box","lit",b,a,fx-side*.3,y0+4+h+sh*.55,0,.1,sh*.4,sd*.34,0xffb347);
  // buttress fins
  for(const lz of [-d*.34,d*.34])localProp("box","metal",b,a,fx-side*.55,y0+4+h*.35,lz,.9,h*.5,1.2,0x1c161c,0,0,side*.12);
  // chimneys with glowing mouths
  const chN=2+((rnd()*2)|0);
  for(let k=0;k<chN;k++){
   const cx=side*(w*.3-k*1.8),cz=-d*.26+k*2.2,chh=5+rnd()*5;
   localProp("cyl6","metal",b,a,cx,top+chh*.5,cz,1.0,chh,1.0,0x241d22);
   localProp("cyl6","lit",b,a,cx,top+chh+.08,cz,.9,.28,.9,ember);
   localProp("box","metal",b,a,cx,top+chh*.72,cz,1.2,.28,1.2,0x3a3038);
  }
  // banners
  for(const lz of [-d*.42,d*.42])localProp("box","cloth",b,a,fx-side*.35,y0+4+h*.62,lz,.1,4.0,1.0,e8pick([0xff5a2a,0x8a1f2e,0xffb347]));
  // furnace door
  localProp("box","lit",b,a,fx-side*.08,y0+1.7,0,.1,2.8,d*.22,0xff7a2a);
  localProp("box","metal",b,a,fx-side*.2,y0+3.25,0,.26,.35,d*.3,0x141016);
  return true;
 }

 /* ======================= CITY TOWER ======================= */

 function e8bTower(s,side,P,o){
  const w=o.w,d=o.d,h=o.h||(30+rnd()*34);
  const pl=e8plot(s,side,o.off,w,d,{slopeMax:o.slopeMax??10});
  if(!pl)return false;
  pl.w=w;pl.d=d;pl.h=h;pl.side=side;pl.P=P;
  const {a,b}=pl;
  const wall=e8pick(P.walls||[0xebf5ff,0xb6c9da,0xc8d6ed,0xa7c6d4]);
  const acc=e8accent(P),glow=e8glow(P);
  const fac=o.facade||e8pick(P.glassFacades||["facade0","facade1","facade2"]);
  const y0=e8found(pl,w,d,0x343d4b,2.2);
  // podium
  const podH=5.5+rnd()*2.5;
  localProp("box","concrete",b,a,0,y0+podH*.5,0,w+1.8,podH,d+1.8,o.podium||0x3d4654);
  localProp("box","glass",b,a,0,y0+podH*.5+.3,0,w+1.92,podH*.55,d+1.92,0x35546d);
  localProp("box","concrete",b,a,0,y0+podH+.18,0,w+2.1,.36,d+2.1,e8shade(o.podium||0x3d4654,.25));
  localProp("box","lit",b,a,-side*(w*.5+1.0),y0+podH*.82,0,.1,.34,d+1.4,acc);
  localProp("box","lit",b,a,-side*(w*.5+1.0),y0+podH*.28,0,.1,.28,d+1.2,glow);
  // main shaft + setbacks
  let y=y0+podH,sw=w,sd=d;
  const stages=o.stages||(rnd()>.5?2:3);
  for(let k=0;k<stages;k++){
   const sh=(h-podH)/stages;
   localProp("box",fac,b,a,0,y+sh*.5,0,sw,sh,sd,k===0?wall:e8shade(wall,-.04));
   // corner columns
   for(const sx of [-1,1])localProp("box","metal",b,a,sx*(sw*.5+.04),y+sh*.5,side*sd*.5,.28,sh+.1,.34,0x5f6e80);
   // mechanical belt
   localProp("box","metal",b,a,0,y+sh-.2,0,sw+.42,.4,sd+.42,0x2e3a4b);
   // vertical neon fins
   if(k===0||rnd()>.5)localProp("box","lit",b,a,-side*(sw*.5+.07),y+sh*.5,sd*.44,.1,sh*.9,.2,acc);
   // balconies on lower stage
   if(k===0){
    const bf=2+((rnd()*2)|0);
    for(let f=0;f<bf;f++)e8balcony(pl,side,sw,y+sh*.25+f*3.3,0,sd*.6,0x7a8797,null,null);
   }
   y+=sh;sw*=.84;sd*=.84;
  }
  // crown + spire
  localProp("box","metal",b,a,0,y+1.2,0,sw*1.1,2.4,sd*1.1,0x1b2534);
  localProp("box","lit",b,a,-side*(sw*.56),y+1.3,0,.1,1.0,sd*.8,acc);
  localProp("box","lit",b,a,0,y+2.5,0,sw*.66,.22,.2,acc);
  localProp("cyl6","metal",b,a,0,y+6.2,0,.22,8.0,.22,0x9aa7b6);
  localProp("box","lit",b,a,0,y+10.3,0,.4,.4,.4,0xff3b55);
  if(rnd()>.45)localProp("box","lit",b,a,-side*(sw*.55),y-6,0,.1,2.4,sd*.52,acc);
  return true;
 }

 /* ======================= ECLIPSE MONOLITH ======================= */

 function e8bMonolith(s,side,P,o){
  const w=o.w,d=o.d,h=o.h||(42+rnd()*34);
  const pl=e8plot(s,side,o.off,w,d,{slopeMax:o.slopeMax??12});
  if(!pl)return false;
  pl.w=w;pl.d=d;pl.h=h;pl.side=side;pl.P=P;
  const {a,b}=pl;
  const wall=e8pick(P.walls||[0x3a466e,0x2b3558,0x4a5680,0x232b48]);
  const acc=e8accent(P),glow=e8glow(P);
  const fac=o.facade||e8pick(P.glassFacades||["facade2","facade3","facade4","facade5"]);
  const y0=e8found(pl,w,d,0x141a2e,2.4);
  const top=y0+h;
  // massive plinth with light band
  localProp("box","metal",b,a,0,y0+3.2,0,w+2.2,6.4,d+2.2,0x141a2e);
  localProp("box","lit",b,a,-side*(w*.5+1.16),y0+5.2,0,.12,.8,d+2.2,acc);
  localProp("box","lit",b,a,-side*(w*.5+1.16),y0+2.2,0,.12,.45,d+2.1,glow);
  // shaft
  localProp("box",fac,b,a,0,y0+6.4+h*.5,0,w,h,d,wall);
  // glowing slits
  for(const q of [-.36,.36])localProp("box","lit",b,a,-side*(w*.5+.07),y0+6.4+h*.5,q*d,.1,h*.84,.24,q<0?acc:glow);
  // fins / buttresses
  for(const lz of [-d*.32,d*.32]){
   localProp("box","metal",b,a,-side*(w*.5+.55),y0+6.4+h*.34,lz,.9,h*.44,1.1,0x1a2138,0,0,side*.1);
   localProp("box","lit",b,a,-side*(w*.5+1.02),y0+6.4+h*.34,lz,.06,h*.4,.16,acc);
  }
  // stepped crown
  localProp("box","metal",b,a,0,top+1.8,0,w*.84,3.6,d*.84,0x151b31);
  localProp("cyl6","metal",b,a,0,top+6.6,0,w*.34,6.0,d*.34,0x1b2342);
  localProp("box","lit",b,a,0,top+9.9,0,.36,4.6,.36,acc);
  localProp("box","lit",b,a,0,top+12.2,0,.5,.5,.5,0xff4f8b);
  // floating holo panel + ring
  localProp("box","metal",b,a,-side*(w*.5+2.0),top-8,0,.22,3.4,5.4,0x1b2330);
  localProp("box","lit",b,a,-side*(w*.5+2.16),top-8,0,.08,3.0,5.0,acc);
  localProp("ring","lit",b,a,0,top+4.8,0,w*.62,w*.62,w*.62,acc,PI/2,0,0);
  // side holo fins
  localProp("box","lit",b,a,side*(w*.5+.5),top-14,0,.12,2.2,d*.5,glow);
  return true;
 }

 /* ======================= STYLE REGISTRY ======================= */

 const STYLES={
  villa:{w:[7.2,10.5],d:[9,13.5],setback:[3.6,6.2],build:e8bVilla},
  hotel:{w:[10,14],d:[14,20],setback:[5,8],build:e8bHotel},
  townhouse:{w:[8,11.5],d:[10,14.5],setback:[3.6,6],build:e8bTownhouse},
  adobe:{w:[8,12],d:[10,15],setback:[4.8,8],build:e8bAdobe},
  western:{w:[7.5,10.5],d:[9.5,13.5],setback:[4.5,7.5],build:e8bWestern},
  chalet:{w:[7.2,10],d:[9,13],setback:[4.2,7.2],build:e8bChalet},
  alpineHotel:{w:[11,15],d:[15,22],setback:[5.5,8.5],build:e8bAlpineHotel},
  church:{w:[8,10],d:[12,16],setback:[7,11],build:e8bChurch},
  machiya:{w:[7.2,10],d:[9,13.5],setback:[4.2,7],build:e8bMachiya},
  pagoda:{w:[8,10.5],d:[8,10.5],setback:[7,12],build:e8bPagoda},
  shrine:{w:[11,15],d:[9,12],setback:[7,11],build:e8bShrine},
  oasis:{w:[8,12],d:[10,15],setback:[5,8.5],build:e8bOasis},
  station:{w:[8,13],d:[10,16],setback:[4.5,8],build:e8bStation},
  dome:{w:[9,12],d:[9,12],setback:[5.5,9],build:e8bDome},
  stiltHut:{w:[7,10],d:[8,12],setback:[4.2,7.5],build:e8bStilt},
  temple:{w:[9,13],d:[9,13],setback:[7,11],build:e8bTemple},
  forge:{w:[9,14],d:[11,17],setback:[5.5,9],build:e8bForge},
  tower:{w:[9.5,15],d:[9.5,15],setback:[4.8,7.5],build:e8bTower},
  monolith:{w:[10,15],d:[10,15],setback:[5.5,8.5],build:e8bMonolith}
 };
