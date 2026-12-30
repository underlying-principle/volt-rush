// Authoritative source for the road layouts of circuits 03-12. Each circuit is a
// driving-order list of corners [east, north, radius, height]; this turns them into
// the engine's straight/corner segments, checks the loop never touches itself and
// writes them into public/engine.html (vrSegmentSpecs).
//   node tools/design_circuits.cjs [preview.svg]
const fs=require('fs'),path=require('path');
const TR=.22,PI=Math.PI;
const env=u=>u<=0||u>=1?0:u<TR?.5*(1-Math.cos(PI*u/TR)):u>1-TR?.5*(1-Math.cos(PI*(1-u)/TR)):1;
const ELEV=[1,1.95,2.05,2.15,2.05,1.9,2.05,1.24,1.21,1.33,2.0,1.95];
const C={
 // 03 Crimson Canyon: switchback climb, then a flat-out canyon floor.
 2:{length:4650,start:.42,pts:[[900,0,110,0],[1020,420,65,6],[630,490,45,14],[660,720,45,20],[960,810,60,26],[900,1060,75,30],[300,990,55,22],[370,710,42,16],[140,630,42,12],[-160,900,95,10],[-520,690,140,6],[-430,0,85,0]]},
 // 04 Alpine Pass: mountain ascent, summit sweeper, plunging hairpins.
 3:{length:4800,start:.4,pts:[[0,650,100,6],[280,820,55,14],[90,1010,55,22],[430,1220,90,34],[850,1050,150,40],[780,720,65,30],[1060,570,48,22],[760,420,48,16],[980,180,85,10],[720,-150,140,3],[0,-130,80,0]]},
 // 05 Midnight District: street circuit, square blocks, two long boulevards.
 4:{length:4200,start:.42,pts:[[0,520,55,0],[-320,520,50,2],[-320,820,55,3],[420,820,55,5],[420,370,50,3],[680,370,50,2],[680,-260,55,0],[320,-260,50,-2],[320,-520,55,-3],[-500,-520,55,-2],[-500,-160,50,0],[0,-160,50,0]]},
 // 06 World Tour: temple of speed. Chicanes break very long straights.
 5:{length:6500,start:.45,pts:[[0,900,55,0],[110,1000,55,0],[110,1180,120,2],[420,1400,150,5],[760,1260,70,4],[780,1050,65,3],[910,940,65,2],[1100,620,100,6],[990,380,55,7],[1100,250,55,7],[1100,-260,55,4],[950,-350,55,2],[950,-580,200,0],[300,-800,240,0],[0,-450,130,0]]},
 // 07 Sakura Heights: left-handed, a flowing run of linked esses.
 6:{length:5160,start:.45,pts:[[0,700,130,4],[-240,880,95,10],[-450,740,85,14],[-640,940,85,18],[-860,800,85,21],[-1040,1010,95,24],[-1340,940,110,20],[-1370,590,65,15],[-980,520,75,12],[-920,250,60,9],[-1240,90,95,7],[-1180,-320,120,4],[-540,-440,65,2],[-450,-200,60,1],[-220,-180,60,0],[0,-400,95,0]]},
 // 08 Solar Mirage: speed bowl. Huge radii, barely a lift.
 7:{length:5520,start:.45,pts:[[0,1200,230,2],[520,1520,230,6],[1250,1160,190,9],[1170,700,80,6],[780,580,100,4],[1040,130,260,3],[820,-380,210,0],[0,-320,150,0]]},
 // 09 Arctic Pulse: technical serpentine, one corner feeding the next.
 8:{length:5880,start:.45,pts:[[0,800,65,3],[260,800,60,5],[260,330,60,3],[500,330,60,3],[500,900,65,9],[730,1130,90,14],[990,920,65,12],[810,650,60,9],[1150,450,75,7],[1150,130,65,5],[720,130,60,4],[720,-120,60,3],[1030,-320,75,2],[860,-640,110,0],[170,-640,85,0],[170,-380,60,0],[0,-300,60,0]]},
 // 10 Emerald Monsoon: left-handed jungle run, dipping into a tight infield.
 9:{length:6240,start:.45,pts:[[0,900,75,0],[-200,1060,60,-4],[-440,950,75,-7],[-380,620,160,-9],[-700,340,95,-5],[-1120,520,85,3],[-1380,250,75,8],[-1160,-70,65,6],[-850,100,60,3],[-640,-150,60,2],[-920,-440,85,6],[-600,-730,140,9],[0,-500,120,4]]},
 // 11 Obsidian Rift: opening hairpin, plunge, then the longest climb of the tour.
 10:{length:6720,start:.5,pts:[[0,700,60,0],[180,620,60,-3],[300,190,130,-10],[720,80,210,-4],[1500,500,160,20],[1670,860,75,26],[1440,960,75,28],[1560,1260,110,30],[1200,1520,130,26],[800,1190,75,19],[590,1360,75,17],[250,1270,95,14],[-520,1150,140,9],[-640,190,210,2],[-360,-520,95,0],[0,-400,65,0]]},
 // 12 Eclipse Protocol: stop-and-go, three huge straights into hairpins.
 11:{length:7320,start:.45,pts:[[0,1300,60,4],[340,1360,60,6],[320,700,95,4],[600,540,60,3],[710,1500,75,10],[960,1620,75,12],[1680,900,100,8],[1520,690,60,6],[950,760,60,5],[890,450,75,4],[1420,250,140,6],[1300,-320,85,3],[710,-300,60,1],[600,-40,60,1],[250,-100,75,0],[0,-400,95,0]]}
};
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
// Length and tangent run of an eased corner that turns `turn` radians at radius r.
function corner(turn,r){
 const len=turn*r/(1-TR);let h=0,x=0,y=0;
 for(let i=0;i<400;i++){const u=(i+.5)/400,k=env(u)/r*len/400;x+=Math.sin(h+k/2)*len/400;y+=Math.cos(h+k/2)*len/400;h+=k}
 return {len,tangent:x/Math.sin(turn)};
}
function build(c,scale){
 const P=c.pts.map(([x,y,r,z])=>({x:x*scale,y:y*scale,r:r*scale,z})),n=P.length;
 P.forEach((p,i)=>{
  const a=P[(i+n-1)%n],b=P[(i+1)%n];
  p.turn=wrap(Math.atan2(b.x-p.x,b.y-p.y)-Math.atan2(p.x-a.x,p.y-a.y));
  Object.assign(p,corner(Math.abs(p.turn),p.r));
 });
 const straight=P.map((p,i)=>{const a=P[(i+n-1)%n];return Math.hypot(p.x-a.x,p.y-a.y)-p.tangent-a.tangent});
 return {P,straight,total:straight.reduce((a,b)=>a+b,0)+P.reduce((a,p)=>a+p.len,0)};
}
const specs={},preview=[];let bad=0;
for(const [idx,c] of Object.entries(C)){
 let scale=1;for(let i=0;i<20;i++)scale*=c.length/build(c,scale).total;
 const {P,straight,total}=build(c,scale),elev=ELEV[idx],segs=[],n=P.length;
 if(straight.some(l=>l<6)){console.log(idx,'corners overlap',straight.map(Math.round).join(' '));bad++}
 const lead=straight[0]*(1-c.start),tail=straight[0]*c.start;
 let height=0;
 const add=(type,length,to,extra)=>{segs.push({type,length:+length.toFixed(3),elevation:+((to-height)/elev).toFixed(3),bank:0,width:9,...extra});height=to};
 add('straight',55,0);
 add('straight',lead-55,0);
 let widest=0,fly=2;
 P.forEach((p,i)=>{
  const tight=p.r<70*scale;
  add('corner',p.len,p.z,{bank:+(tight?1.2:2.4).toFixed(2),width:tight?9.6:8.6,direction:p.turn>0?'right':'left',radius:+p.r.toFixed(3)});
  if(i<n-1){const l=straight[i+1],next=P[i+1];
   if(i>n*.3&&i<n*.7&&l>widest){widest=l;fly=segs.length}
   add('straight',l,p.z+(next.z-p.z)*.5);}
 });
 add('straight',tail,0);
 specs[idx]={idx:+idx,flyoverSegIdx:fly,segs};
 // Replay the engine's own integration to check the finished centreline.
 const L=total,pts=[];let h=0,x=0,y=0,err=0;
 for(const s of segs)if(s.type==='corner')err+=(s.direction==='right'?1:-1)*s.length/s.radius*(1-TR);
 err-=2*PI*Math.round(err/(2*PI));
 let at=0,acc=0;
 for(let s=0;s<L;s+=1){
  while(at<segs.length-1&&s>=acc+segs[at].length){acc+=segs[at].length;at++}
  const g=segs[at],u=(s-acc)/g.length;
  if(g.type==='corner')h+=(g.direction==='right'?1:-1)*env(u)/g.radius;
  const hh=h-err*s/L;x+=Math.sin(hh);y+=Math.cos(hh);pts.push([x,y]);
 }
 const N=pts.length,fx=x,fy=y;pts.forEach((p,i)=>{p[0]-=fx*i/N;p[1]-=fy*i/N});
 let gap=1e9;
 for(let i=0;i<N;i+=6)for(let j=i+6;j<N;j+=6){
  const along=Math.min(j-i,N-(j-i));if(along<260)continue;
  gap=Math.min(gap,Math.hypot(pts[i][0]-pts[j][0],pts[i][1]-pts[j][1]));
 }
 const long=straight.slice(1).concat(lead+tail).map(Math.round).sort((a,b)=>b-a).slice(0,4);
 console.log(idx,'length',Math.round(L),'closure',Math.round(Math.hypot(fx,fy)),'min separation',Math.round(gap),'straights',long.join('/'));
 if(gap<42){bad++}
 preview.push({idx,pts});
}
if(process.argv[2]){
 const cells=preview.map(({idx,pts},k)=>{
  const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x0=Math.min(...xs),y0=Math.min(...ys),f=360/Math.max(Math.max(...xs)-x0,Math.max(...ys)-y0);
  const X=(k%5)*400+20,Y=Math.floor(k/5)*420+40;
  return `<polyline fill="none" stroke="#111" stroke-width="5" points="${pts.filter((_,i)=>i%5===0).map(p=>`${X+(p[0]-x0)*f},${Y+360-(p[1]-y0)*f}`).join(' ')}"/><circle cx="${X+(pts[0][0]-x0)*f}" cy="${Y+360-(pts[0][1]-y0)*f}" r="8" fill="red"/><text x="${X}" y="${Y-15}" font-size="22">circuit ${+idx+1}</text>`;
 });
 fs.writeFileSync(process.argv[2],`<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="840" style="background:#fff">${cells.join('')}</svg>`);
}
if(bad){console.log('NOT written:',bad,'problem(s)');process.exit(1)}
const file=path.join(__dirname,'..','public','engine.html');
let src=fs.readFileSync(file,'utf8');
const m=src.match(/const vrSegmentSpecs=(\[.*?\]);/);
const all=JSON.parse(m[1]).map(s=>specs[s.idx]||s);
src=src.replace(m[0],()=>'const vrSegmentSpecs='+JSON.stringify(all)+';');
fs.writeFileSync(file,src);
console.log('engine.html updated');
