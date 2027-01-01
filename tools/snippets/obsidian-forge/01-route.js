/* ================= VULCAN PYRE PROTOCOL — CIRCUIT 11 EXPANSION ==================
   The original Obsidian Rift lap is untouched up to VR_OR_A. There the road
   peels west off the caldera straight and rejoins it at VR_OR_B:
     OBSIDIAN SHARDS      knife-edge zig-zags on basalt piers over lava fields
     MAGMA TRIDENT        three stacked highways (ridge / causeway / lava trench)
     THE THROAT           360-degree spiral down an open volcanic vent (-88 m)
     GEODE CATHEDRAL      Earth-core lava tube zig-zags and crystal vault (-96 m)
     VULCAN FOUNDRY       twin-road underground forge beside molten channels
     BASALT CHIMNEY       column-walled climb back to daylight
     CINDER SWITCHBACKS   four stacked zig-zag legs up the stratovolcano (+200 m)
     THE PYRE SPIRE       540-degree spiral around an erupting obsidian spire (+300 m)
     ASH CROWN            twin-deck skyway above the ash clouds (+318 m)
     PYROCLAST DESCENT    zig-zag plunge over everything, merge home
   Everything wraps engine functions and is guarded by trackIndex 10. */
const VR_OR_INDEX=10,VR_OR_A=4860,VR_OR_B=5240,VR_OR_BASE=6720,VR_OR_RAMP=110,VR_OR_PIT=118;
let VR_OR=null,vrOr=null,vrOrLane=null,vrOrBaseMode=false;

function vrOrRouteCmds(){
 const c=[],S=(n,len,y)=>c.push({n,len,a:0,r:0,y}),R=(n,r,deg,y)=>c.push({n,r,len:r*Math.abs(deg)*Math.PI/180,a:deg*Math.PI/180,y});
 /* sharp S-pairs: net heading and net offset are both zero */
 const zig=(n,r,d,y0,y1)=>{R(n+"1",r,-d,y0+(y1-y0)*.17);R(n+"2",r,2*d,y0+(y1-y0)*.5);R(n+"3",r,-2*d,y0+(y1-y0)*.83);R(n+"4",r,d,y1);};
 S("fork",50,1);R("peel",105,90,7);
 zig("shard",68,44,13,3);zig("blade",62,46,8,-3);
 S("trident",560,-4);
 R("throatIn",100,90,-20);R("throat",104,360,-88);
 zig("tube",82,36,-91,-95);
 S("geode",250,-96);zig("vault",90,26,-96,-94);
 S("foundry",380,-94);
 R("coreTurn",105,-90,-74);S("chimney",440,2);R("cinderTurn",80,-90,10);
 S("legA0",60,16);zig("legA",86,27,16,46);S("legA5",60,50);
 R("hp1",50,180,60);
 S("b1",40,64);zig("legB",82,30,64,106);S("b2",40,110);
 R("hp2",50,-180,120);
 S("legC0",60,126);zig("legC",86,27,126,160);S("legC5",60,166);
 R("hp3",50,180,176);
 S("legD",340,200);
 R("spire",108,-540,296);
 S("crown",820,312);
 R("turnW",125,-90,292);
 S("cross0",170,262);zig("xa",124,32,262,196);zig("xc",112,34,196,146);S("cross",700,92);zig("xb",120,30,92,52);S("cross1",220,26);
 R("turnN",85,90,14);
 R("merge1",220,22,5);R("merge2",220,-22,0);
 return c;
}
/* Turtle route in local metres (x = away from the circuit, f = forward). */
function vrOrTrace(cmds){
 let x=0,f=0,h=0;
 for(const c of cmds){const n=Math.max(1,Math.ceil(c.len));for(let i=0;i<n;i++){const m=h+c.a*(i+.5)/n,d=c.len/n;x+=Math.sin(m)*d;f+=Math.cos(m)*d;}h+=c.a;}
 return{x,f,h};
}
function vrOrSolveRoute(){
 const cmds=vrOrRouteCmds(),cross=cmds.find(c=>c.n==="cross"),crown=cmds.find(c=>c.n==="crown");
 for(let pass=0;pass<3;pass++){
  const e=vrOrTrace(cmds);
  cross.len=Math.max(60,cross.len+e.x);
  crown.len=Math.max(460,crown.len-(e.f-(VR_OR_B-VR_OR_A)));
 }
 let total=0;for(const c of cmds){c.s0=total;total+=c.len;c.s1=total;}
 const E=Math.round(total),k=E/total;for(const c of cmds){c.s0*=k;c.s1*=k;}
 /* monotone cubic altitude through the command ends */
 const K=[[0,0]];for(const c of cmds)K.push([c.s1,c.y]);
 const n=K.length,d=[],m=[];
 for(let i=0;i<n-1;i++)d.push((K[i+1][1]-K[i][1])/(K[i+1][0]-K[i][0]));
 for(let i=0;i<n;i++){
  if(i===0||i===n-1){m.push(0);continue;}
  const a=d[i-1],b=d[i];
  if(a*b<=0){m.push(0);continue;}
  const h0=K[i][0]-K[i-1][0],h1=K[i+1][0]-K[i][0],w1=2*h1+h0,w2=h1+2*h0;
  m.push((w1+w2)/(w1/a+w2/b));
 }
 const pts=[];let x=0,f=0,seg=0,ci=0,th0=0;
 for(let s=0;s<=E;s++){
  while(ci<cmds.length-1&&s>cmds[ci].s1){th0+=cmds[ci].a;ci++;}
  const c=cmds[ci],u=Math.max(0,Math.min(1,(s-c.s0)/(c.s1-c.s0))),th=th0+c.a*u;
  while(seg<n-2&&s>K[seg+1][0])seg++;
  const h=K[seg+1][0]-K[seg][0],t=Math.max(0,Math.min(1,(s-K[seg][0])/h)),t2=t*t,t3=t2*t;
  const y=(2*t3-3*t2+1)*K[seg][1]+(t3-2*t2+t)*h*m[seg]+(-2*t3+3*t2)*K[seg+1][1]+(t3-t2)*h*m[seg+1];
  pts.push({x,f,th,y,k:c.r?Math.sign(c.a)/c.r:0});
  if(s<E){
   const nx=(s+.5>c.s1&&ci<cmds.length-1),cj=nx?cmds[ci+1]:c,uj=Math.max(0,Math.min(1,(s+.5-cj.s0)/(cj.s1-cj.s0)));
   const tm=(nx?th0+c.a:th0)+cj.a*uj;
   x+=Math.sin(tm);f+=Math.cos(tm);
  }
 }
 const ex=pts[E].x,ef=pts[E].f-(VR_OR_B-VR_OR_A);
 for(let s=0;s<=E;s++){pts[s].x-=ex*s/E;pts[s].f-=ef*s/E;}
 return{cmds,E,pts,ex,ef};
}
