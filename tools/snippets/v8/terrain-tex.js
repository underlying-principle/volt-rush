/* VOLT RUSH 8.0 — neutral terrain detail textures (generated before WTterrain). */
(function(){
 const mk=(key,seed,base,kind)=>{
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
   }else{
    for(let i=0;i<900;i++){
     g.fillStyle=r()>.5?`rgba(255,255,240,${.03+r()*.06})`:`rgba(42,54,32,${.04+r()*.08})`;
     g.beginPath();g.arc(r()*w,r()*h,3+r()*18,0,TAU);g.fill();
    }
    for(let i=0;i<240;i++){
     g.fillStyle=`rgba(60,80,44,${.06+r()*.1})`;
     g.fillRect(r()*w,r()*h,1+r()*3,3+r()*9);
    }
   }
   for(let i=0;i<900;i++){
    const a=.02+r()*.05;
    g.fillStyle=r()>.5?`rgba(255,255,255,${a})`:`rgba(20,20,20,${a})`;
    g.fillRect(r()*w,r()*h,1+r()*3,1+r()*3);
   }
  });
 };
 mk("v8_t_grass",9101,"#dde1d8","grass");
 mk("v8_t_sand",9102,"#e6dbc4","sand");
 mk("v8_t_rock",9103,"#dccabb","rock");
 mk("v8_t_ice",9104,"#e3f1f8","ice");
 mk("v8_t_urban",9105,"#cdd3dc","urban");
 vrMakeTex("v8_bump",256,256,(g,w,h)=>{
  const r=seeded(9110);
  g.fillStyle="#808080";g.fillRect(0,0,w,h);
  for(let i=0;i<2400;i++){
   const v=90+r()*90;
   g.fillStyle=`rgba(${v|0},${v|0},${v|0},.28)`;
   g.beginPath();g.arc(r()*w,r()*h,1+r()*6,0,TAU);g.fill();
  }
 });
})();
