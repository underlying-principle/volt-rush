/* ======================= CIRCUIT 02 — AZURE TIDAL HYPERWAY =======================
   Azure Coast's own altitude story: a Riviera that goes sci-fi.
   - Abyssal Glassway : the coast road leaves the shore, dives into a glass
     pressure tube (-50 m) and runs the Maelstrom loop among reef life.
   - Halo Stratoway   : climbs to +112 m above the marine cloud layer, through
     halo ring gates and tide spires.
   - Tidecutter zigzags: drivable slaloms (a pure lateral offset, so the loop
     still closes exactly).
   - Skyline highways : companion skyways, zigzag flyovers, helix interchanges
     and live traffic, all visible from the driver's seat.
   Everything is merged or instanced and built once, at load. */
const VR_AZ_DIVE=[430,1130,2130,2780];
const VR_AZ_SKY=[2830,3990,4600,5580];
const VR_AZ_DIVE_Y=-50,VR_AZ_SKY_Y=112;
const VR_AZ_ZIGS=[
 {s0:150,len:300,A:5.5,waves:1.5,name:'MARINA SLALOM'},
 {s0:1140,len:390,A:8,waves:2,name:'TRENCH ZIGZAG'},
 {s0:2200,len:380,A:7,waves:2,name:'SURFACING SWITCHBACKS'},
 {s0:3900,len:400,A:8,waves:2,name:'TIDECUTTER ZIGZAG'}
];
function vrAzRamp(q,r){
 const [a,b,c,d]=r;
 if(q<=a||q>=d)return 0;
 if(q<b)return vrSoftLinear((q-a)/(b-a));
 if(q<=c)return 1;
 return vrSoftLinear((d-q)/(d-c));
}
function vrAzDiveW(s){return vrAzRamp(mod(s,5600),VR_AZ_DIVE)}
function vrAzSkyW(s){return vrAzRamp(mod(s,5600),VR_AZ_SKY)}
/* The original coastal survey height: the land still uses it. */
function vrAzBaseY(s){
 const a=TAU*azureSurvey(mod(s,5600))/4400;
 return 7*(1-cos(2*a))+4*(1-cos(5*a))+1.8*(1-cos(9*a));
}
function vrAzY(s){
 let y=vrAzBaseY(s);
 const d=vrAzDiveW(s),k=vrAzSkyW(s),q=mod(s,5600);
 if(d)y=y*(1-d)+(VR_AZ_DIVE_Y+5*sin(q*TAU/340))*d;
 if(k)y=y*(1-k)+(VR_AZ_SKY_Y+4.5*sin(q*TAU/310))*k;
 return y;
}
function vrAzZig(s){
 const q=mod(s,5600);
 for(const z of VR_AZ_ZIGS){
  const x=(q-z.s0)/z.len;
  if(x>0&&x<1)return z.A*sin(TAU*z.waves*x)*vrSmoothstep(min(1,x/.22))*vrSmoothstep(min(1,(1-x)/.22));
 }
 return 0;
}
function vrAzZigYaw(s){return Math.atan(vrAzZig(s+.5)-vrAzZig(s-.5))}
function vrAzZoneName(s){
 const q=mod(s,5600);
 for(const z of VR_AZ_ZIGS)if(q>z.s0&&q<z.s0+z.len)return z.name;
 if(q>VR_AZ_DIVE[0]&&q<VR_AZ_DIVE[3]){
  if(vrAzY(q)>-5)return q<1500?'GLASSWAY PORTAL':'SURFACE BREAK';
  return q>1500&&q<2100?'MAELSTROM GYRE':'ABYSSAL GLASSWAY';
 }
 if(q>VR_AZ_SKY[0]&&q<VR_AZ_SKY[3])return q<VR_AZ_SKY[1]?'STRATOWAY ASCENT':q<VR_AZ_SKY[2]?'HALO STRATOWAY':'SKYFALL DESCENT';
 return q<VR_AZ_DIVE[0]?'RIVIERA GRID':q<3000?'SUNSET HEADLAND':'AZURE HARBOUR';
}

let vrAz=null;
let vrAzBackground;
function vrAzReset(){
 if(!vrAz)return;
 vrAz=null;
 if(sky)sky.visible=true;
 scene.background=vrAzBackground;
}

/* One vertex-coloured, unlit batcher per 420 m cell keeps every neon ribbon
   in a handful of frustum-culled draws. */
function vrAzBatcher(group,mat,cell=420){
 const bins=new Map(),c=new T.Color();
 return{
  quad(a,b,d,e,color){
   const key=Math.floor(a.x/cell)+'_'+Math.floor(a.z/cell);
   let bin=bins.get(key);
   if(!bin)bins.set(key,bin={p:[],c:[]});
   c.set(color);
   for(const v of [a,b,d,a,d,e]){bin.p.push(v.x,v.y,v.z);bin.c.push(c.r,c.g,c.b)}
  },
  flush(){
   for(const bin of bins.values()){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(bin.p,3));
    g.setAttribute('color',new T.Float32BufferAttribute(bin.c,3));
    g.computeBoundingSphere();
    group.add(new T.Mesh(g,mat));
   }
   bins.clear();
  }
 };
}
function vrAzInstances(group,geo,mat,list){
 const m=instances(geo,mat,list);
 if(m){m.receiveShadow=false;group.add(m)}
 return m;
}
function vrAzTextTexture(lines,accent,w=512,h=256,logo=true){
 return canvasTexture(w,h,(g)=>{
  const bg=g.createLinearGradient(0,0,w,h);
  bg.addColorStop(0,'#041b33');bg.addColorStop(1,'#10103d');
  g.fillStyle=bg;g.fillRect(0,0,w,h);
  g.globalAlpha=.16;g.fillStyle=accent;
  for(let y=0;y<h;y+=8)g.fillRect(0,y,w,2);
  g.globalAlpha=1;g.strokeStyle=accent;g.lineWidth=10;g.strokeRect(8,8,w-16,h-16);
  let top=26;
  if(logo){
   g.fillStyle=accent;g.beginPath();
   const cx=w/2;
   g.moveTo(cx-70,28);g.lineTo(cx-8,44);g.lineTo(cx,74);g.lineTo(cx+8,44);g.lineTo(cx+70,28);g.lineTo(cx+22,66);g.lineTo(cx,92);g.lineTo(cx-22,66);g.closePath();g.fill();
   top=96;
  }
  g.fillStyle='#effcff';g.textAlign='center';g.textBaseline='middle';
  const step=(h-top-18)/lines.length;
  lines.forEach((t,i)=>{
   let size=Math.min(step*.92,76);
   g.font=`italic 900 ${size}px Arial`;
   while(g.measureText(t).width>w-48){size-=3;g.font=`italic 900 ${size}px Arial`}
   g.fillText(t,w/2,top+step*(i+.5));
  });
 });
}

function vrAzBuild(land){
 const lite=quality===1||softwareGL,rand=seeded(70217),L=track.length;
 const root=new T.Group();root.name='azure-tidal';world.add(root);
 const sea=new T.Group();sea.name='azure-abyss';root.add(sea);
 const air=new T.Group();air.name='azure-sky';root.add(air);
 if(vrAzBackground===undefined)vrAzBackground=scene.background;
 const neon=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
 const solid=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 const lines=vrAzBatcher(root,neon),decks=vrAzBatcher(root,solid);
 const marble=standard(0xdfeaf2,.42,.3),steel=standard(0x1c3350,.38,.62);
 const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(.5,.5,1,8);
 const CYAN=0x35f2ff,CORAL=0xff7a59,VIOLET=0x9a6bff,WHITE=0xeafcff,GOLD=0xffc45a;

 /* Clearance hash of the racing line so no decoration ever cuts through it. */
 const hash=new Map();
 for(let s=0;s<L;s+=4){
  const p=point(s,0,0),k=Math.floor(p.x/32)+'_'+Math.floor(p.z/32);
  if(!hash.has(k))hash.set(k,[]);
  hash.get(k).push(p);
 }
 const clear=(x,y,z,r=17,dy=10)=>{
  const gx=Math.floor(x/32),gz=Math.floor(z/32),n=Math.ceil(r/32);
  for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++)for(const p of hash.get((gx+i)+'_'+(gz+j))||[])
   if(abs(p.y-y)<dy&&(p.x-x)**2+(p.z-z)**2<r*r)return false;
  return true;
 };
 /* A support column may not drop through a lower stretch of the road. */
 const columnClear=(x,top,z,r=13)=>{
  const gx=Math.floor(x/32),gz=Math.floor(z/32);
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const p of hash.get((gx+i)+'_'+(gz+j))||[])
   if(p.y<top-1&&(p.x-x)**2+(p.z-z)**2<r*r)return false;
  return true;
 };

 /* ---- the racing deck: neon edges, centre runway, barriers, lane arrows --- */
 for(let s=0;s<L;s+=5){
  const s1=s+5,w=roadHalfWidth(s),w1=roadHalfWidth(s1),under=vrAzDiveW(s)>.05,high=vrAzSkyW(s)>.05;
  for(const side of [-1,1]){
   const col=side<0?CYAN:under?VIOLET:CORAL;
   const at=(q,off,h)=>point(q,side*(roadHalfWidth(q)+off),h);
   lines.quad(at(s,-.55,.045),at(s1,-.55,.045),at(s1,-.3,.045),at(s,-.3,.045),col);
   lines.quad(at(s,.78,.66),at(s1,.78,.66),at(s1,.78,.82),at(s,.78,.82),col);
   if(Math.floor(s/5)%4===0)lines.quad(at(s,.76,.2),at(s+2.2,.76,.2),at(s+2.2,.76,.4),at(s,.76,.4),GOLD);
   if(high||under){
    decks.quad(at(s,.8,.62),at(s1,.8,.62),at(s1,.8,-.1),at(s,.8,-.1),0x14304f);
    decks.quad(at(s,.8,-.1),at(s1,.8,-.1),at(s1,-.4,-2.2),at(s,-.4,-2.2),0x0c1d35);
    lines.quad(at(s,.82,-.16),at(s1,.82,-.16),at(s1,.76,-.38),at(s,.76,-.38),high?CYAN:VIOLET);
   }
  }
  if(high||under)decks.quad(point(s,-w+.4,-2.2),point(s1,-w1+.4,-2.2),point(s1,w1-.4,-2.2),point(s,w-.4,-2.2),0x081427);
  if(s%15===0)lines.quad(point(s,-.09,.05),point(s+7,-.09,.05),point(s+7,.09,.05),point(s,.09,.05),CYAN);
  if(s%120===60)for(const lane of [-.5,.5]){
   const x=lane*w;
   for(const side of [-1,1])lines.quad(point(s,x+side*1.05,.055),point(s+2.7,x,.055),point(s+3.8,x,.055),point(s+1.1,x+side*1.05,.055),CYAN);
  }
 }

 /* ---- chevron boards on every real corner ---- */
 const chevron=canvasTexture(256,96,g=>{
  g.fillStyle='#06122b';g.fillRect(0,0,256,96);g.fillStyle='#46f4ff';
  for(let i=0;i<3;i++){const x=24+i*72;g.beginPath();g.moveTo(x,10);g.lineTo(x+34,10);g.lineTo(x+70,48);g.lineTo(x+34,86);g.lineTo(x,86);g.lineTo(x+36,48);g.closePath();g.fill()}
 });
 const boards={'-1':[],'1':[]};
 for(let s=20;s<L;s+=17){
  const c=curvature(s);
  if(abs(c)<.0055)continue;
  const turn=Math.sign(c),p=point(s,-turn*(roadHalfWidth(s)+1.25),1.55);
  boards[turn].push({x:p.x,y:p.y,z:p.z,w:4.2,h:1.45,d:1,ry:-heading(s)+turn*.5});
 }
 const boardGeo=new T.PlaneGeometry(1,1),leftGeo=boardGeo.clone();
 const uv=leftGeo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i));
 const chevMat=new T.MeshBasicMaterial({map:chevron,side:T.DoubleSide,toneMapped:false});
 vrAzInstances(root,boardGeo,chevMat,boards['1']);
 vrAzInstances(root,leftGeo,chevMat,boards['-1']);

 /* ---- holo billboards beside the road ---- */
 const ads=[['RACE BEYOND','THE TIDE'],['AZURE','NEXT LEVEL'],['DEEPER','FASTER'],['VOLT RUSH','RIVIERA GP'],['ABOVE','THE HORIZON']];
 const adMats=ads.map((t,i)=>new T.MeshBasicMaterial({map:vrAzTextTexture(t,['#35f2ff','#b08cff','#ff8a6b'][i%3]),toneMapped:false}));
 const adGeo=new T.PlaneGeometry(11,5.5),posts=[],frames=[];
 let adN=0;
 for(let s=95;s<L-60;s+=235){
  const side=adN%2?1:-1,w=roadHalfWidth(s),p=point(s,side*(w+14),8.4);
  if(!clear(p.x,p.y,p.z,11,9)){adN++;continue}
  const mesh=addMesh(root,adGeo,adMats[adN%adMats.length],p.x,p.y,p.z);
  mesh.rotation.y=-heading(s)-side*.42;
  if(vrAzDiveW(s)<.05&&columnClear(p.x,p.y,p.z,11))posts.push({x:p.x,y:p.y-9,z:p.z,w:.55,h:11,d:.55,color:0x243b5c});
  const top=V(0,2.95,0).add(mesh.position);
  frames.push({x:top.x,y:top.y,z:top.z,w:11.4,h:.22,d:.3,ry:mesh.rotation.y,color:CYAN});
  frames.push({x:top.x,y:top.y-5.9,z:top.z,w:11.4,h:.22,d:.3,ry:mesh.rotation.y,color:VIOLET});
  adN++;
 }
 vrAzInstances(root,cyl,new T.MeshLambertMaterial(),posts);
 vrAzInstances(root,cube,new T.MeshBasicMaterial({toneMapped:false}),frames);

 /* ---- district gates ---- */
 const gate=(s,title,sub,color)=>{
  const w=roadHalfWidth(s),p=point(s,0,8.6),ry=-heading(s);
  const sign=addMesh(root,new T.PlaneGeometry(w*1.55,3.6),new T.MeshBasicMaterial({map:vrAzTextTexture([title,sub],color,1024,256,false),side:T.DoubleSide,toneMapped:false}),p.x,p.y,p.z);
  sign.rotation.y=ry;
  const ring=addMesh(root,new T.TorusGeometry(w+2.6,.32,8,40,PI),new T.MeshBasicMaterial({color,toneMapped:false}));
  ring.position.copy(point(s,0,.1));ring.rotation.y=ry;ring.scale.y=1.05;
 };
 gate(70,'AZURE TIDAL HYPERWAY','RIVIERA GRID','#35f2ff');
 gate(520,'ABYSSAL GLASSWAY','DEPTH −50 M','#8f7bff');
 gate(2870,'HALO STRATOWAY','ALTITUDE +112 M','#35f2ff');
 gate(4660,'SKYFALL DESCENT','BRAKE FOR THE HARBOUR','#ff8a6b');

 /* ---- pylons under everything that left the ground ---- */
 const pylons=[],collars=[];
 for(let s=0;s<L;s+=46){
  const p=point(s,0,0),lift=p.y-vrAzBaseY(s);
  if(lift<5&&!(vrAzDiveW(s)>.02&&p.y>-12))continue;
  if(!columnClear(p.x,p.y-3,p.z))continue;
  const top=p.y-2.3,bottom=-14;
  if(top-bottom<4)continue;
  pylons.push({x:p.x,y:(top+bottom)/2,z:p.z,w:2.3,h:top-bottom,d:2.3,color:0xcfdbe6});
  for(let y=top-4;y>bottom+8;y-=34)collars.push({x:p.x,y,z:p.z,w:3,h:.55,d:3,color:CYAN});
 }
 vrAzInstances(root,cyl,new T.MeshLambertMaterial(),pylons);
 vrAzInstances(root,cyl,new T.MeshBasicMaterial({toneMapped:false}),collars);

 /* ---- visible skyline highways ---- */
 const traffic=[];
 const highway=(pts,half,color,withPylons=false)=>{
  let run=[];
  const end=()=>{if(run.length>6)traffic.push({pts:run,half});run=[]};
  for(let i=0;i<pts.length-1;i++){
   const a=pts[i],b=pts[i+1];
   if(!a||!b){end();continue}
   const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1,nx=-dz/l*half,nz=dx/l*half;
   const e=(p,k,h=0)=>({x:p.x+nx*k,y:p.y+h,z:p.z+nz*k});
   decks.quad(e(a,-1),e(b,-1),e(b,1),e(a,1),0x10264a);
   for(const k of [-1,1]){
    lines.quad(e(a,k,.5),e(b,k,.5),e(b,k,.85),e(a,k,.85),color);
    decks.quad(e(a,k,.5),e(b,k,.5),e(b,k,-1.3),e(a,k,-1.3),0x17375e);
    lines.quad(e(a,k,-1.3),e(b,k,-1.3),e(b,k,-1.55),e(a,k,-1.55),k<0?GOLD:color);
   }
   if(i%2===0)lines.quad(e(a,-.04,.06),e(b,-.04,.06),e(b,.04,.06),e(a,.04,.06),WHITE);
   run.push(a);
   if(withPylons&&i%7===3&&a.y>2&&columnClear(a.x,a.y,a.z))collars.push({x:a.x,y:(a.y-1-14)/2,z:a.z,w:1.5,h:a.y-1+14,d:1.5,color:0x1d4a72});
  }
  end();
 };
 collars.length=0;
 /* 1) companion skyways that weave beside and above the racing line */
 const ribbons=[
  {side:-1,off:34,sway:13,h:11,phase:0,color:CYAN},
  {side:1,off:44,sway:18,h:19,phase:2.1,color:VIOLET},
  {side:-1,off:78,sway:24,h:30,phase:4.3,color:CORAL}
 ];
 ribbons.forEach((r,n)=>{
  if(lite&&n===2)return;
  const pts=[];
  for(let s=0;s<=L;s+=8){
   const lat=r.side*(r.off+r.sway*sin(s/97+r.phase)+(n===0?9*(2/PI)*Math.asin(sin(s/31)):0));
   const under=vrAzDiveW(s),p=point(s,lat,0);
   p.y=point(s,0,0).y+(r.h+7*sin(s/165+r.phase))*(1-2.1*under*(n===1?1:0));
   if(under>.02&&under<.98)pts.push(null);
   else if(under>.5&&n!==1)pts.push(null);
   else pts.push(clear(p.x,p.y,p.z,15,11)?p:null);
  }
  highway(pts,4.2,r.color,true);
 });
 /* 1b) deep-water expressways running alongside the glass tube */
 for(const [side,off,h,color] of [[-1,38,-7,CYAN],[1,48,8,VIOLET],[-1,66,13,CORAL],[1,86,-6,CYAN]]){
  if(lite&&off>60)continue;
  const pts=[];
  for(let s=VR_AZ_DIVE[0]+300;s<VR_AZ_DIVE[3]-280;s+=8){
   const p=point(s,side*(off+10*(2/PI)*Math.asin(sin(s/37+off))),0);
   p.y=point(s,0,0).y+h+4*sin(s/120+off);
   pts.push(p.y<-12&&p.y>-68&&clear(p.x,p.y,p.z,15,11)?p:null);
  }
  highway(pts,3.8,color);
 }
 /* 2) zigzag flyovers crossing overhead */
 const crossings=[235,610,2985,3300,3640,4100,4520,5060,5400];
 if(!lite)crossings.push(1310,1900,2420);
 crossings.forEach((s,n)=>{
  const base=point(s,0,0),a=heading(s),pts=[],dir=n%2?1:-1;
  const rx=cos(a),rz=sin(a),fx=sin(a),fz=-cos(a);
  for(let i=-24;i<=24;i++){
   const lat=i*8,zig=17*(2/PI)*Math.asin(sin(i*.52))+i*dir*1.4;
   const p=V(base.x+rx*lat+fx*zig,base.y+(vrAzDiveW(s)>.5?18:17+(n%3)*5)+abs(i)*.22,base.z+rz*lat+fz*zig);
   pts.push(clear(p.x,p.y,p.z,17,11)?p:null);
  }
  highway(pts,3.6,[CYAN,VIOLET,CORAL][n%3],vrAzDiveW(s)<.5);
 });

 /* ---- tide spires with halo decks and helix interchanges ---- */
 const spires=[],rings=[],bands=[];
 const haloGeo=new T.TorusGeometry(1,.045,6,48),discGeo=new T.CylinderGeometry(1,.55,.16,28);
 const discs=[];
 let helixes=0;
 for(let s=40,n=0;s<L;s+=175,n++){
  const side=n%2?1:-1,d=105+rand()*120,p=point(s,side*d,0);
  if(!clear(p.x,p.y,p.z,62,500))continue;
  const h=(vrAzSkyW(s)>.4?p.y+40:65)+rand()*90,base=-20;
  const wide=7+rand()*9;
  spires.push({x:p.x,y:base+(h-base)*.3,z:p.z,w:wide*1.5,h:(h-base)*.6,d:wide*1.5,color:0xbfd4e8});
  spires.push({x:p.x,y:base+(h-base)*.72,z:p.z,w:wide,h:(h-base)*.3,d:wide,color:0xdcecf8});
  spires.push({x:p.x,y:h+12,z:p.z,w:1.3,h:44,d:1.3,color:0xffffff});
  for(let y=base+24;y<h-18;y+=13)bands.push({x:p.x,y,z:p.z,w:wide*1.54,h:.55,d:wide*1.54,color:n%3===0?VIOLET:CYAN});
  rings.push({x:p.x,y:h-9,z:p.z,w:wide*2.7,h:wide*2.7,d:wide*2.7,rx:PI/2,color:n%3===2?CORAL:CYAN});
  discs.push({x:p.x,y:h-12,z:p.z,w:wide*2.1,h:wide*.55,d:wide*2.1,color:0xa9c6de});
  if(n%3===1&&helixes<(lite?4:7)){
   helixes++;
   const pts=[],R=34+rand()*12;
   for(let i=0;i<=96;i++){
    const t=i/96*TAU*2.25,x=p.x+cos(t)*R,z=p.z+sin(t)*R,y=8+i/96*(h*.62);
    pts.push(clear(x,y,z,16,11)?V(x,y,z):null);
   }
   highway(pts,3.4,n%2?CYAN:VIOLET);
  }
 }
 vrAzInstances(root,cyl,new T.MeshLambertMaterial({emissive:0x0a2a48}),spires);
 vrAzInstances(root,cyl,new T.MeshBasicMaterial({toneMapped:false}),bands);
 vrAzInstances(root,haloGeo,new T.MeshBasicMaterial({toneMapped:false}),rings);
 vrAzInstances(root,discGeo,new T.MeshLambertMaterial({emissive:0x103450}),discs);
 vrAzInstances(root,cyl,new T.MeshBasicMaterial({color:0x2c78a8}),collars);
 lines.flush();decks.flush();

 /* ---- live traffic on those highways ---- */
 const cars=[];
 const count=lite?90:190;
 for(let i=0;i<count&&traffic.length;i++){
  const t=traffic[i%traffic.length];
  cars.push({t,u:rand()*(t.pts.length-1),v:(i%2?-1:1)*(3+rand()*4),lane:(i%2?-.45:.45)*t.half});
 }
 const carMesh=new T.InstancedMesh(cube,new T.MeshBasicMaterial({toneMapped:false}),cars.length);
 const tint=new T.Color();
 cars.forEach((c,i)=>carMesh.setColorAt(i,tint.set(c.v<0?0xff5a6e:0xcffcff)));
 carMesh.frustumCulled=false;root.add(carMesh);

 /* ---- ringed tide planet rising over the sea (follows the camera) ---- */
 const planetTex=canvasTexture(512,256,(g,w,h)=>{
  const sea_=g.createLinearGradient(0,0,0,h);
  sea_.addColorStop(0,'#bfeaff');sea_.addColorStop(.18,'#1d6fb8');sea_.addColorStop(.6,'#0b3c7c');sea_.addColorStop(1,'#08214e');
  g.fillStyle=sea_;g.fillRect(0,0,w,h);
  const r=seeded(9);
  for(let i=0;i<520;i++){
   g.fillStyle=i%5?'rgba(120,235,220,.16)':'rgba(255,255,255,.22)';
   g.beginPath();g.ellipse(r()*w,r()*h,4+r()*30,1+r()*7,r()*.6-.3,0,TAU);g.fill();
  }
 });
 const planet=new T.Group();
 const body=new T.Mesh(new T.SphereGeometry(155,40,28),new T.MeshBasicMaterial({map:planetTex,fog:false,transparent:true,opacity:.92}));
 const glow=new T.Mesh(new T.SphereGeometry(165,32,20),new T.MeshBasicMaterial({color:0x58d8ff,fog:false,transparent:true,opacity:.2,side:T.BackSide,depthWrite:false,blending:T.AdditiveBlending}));
 const orbit=new T.Mesh(new T.TorusGeometry(235,2.2,4,100),new T.MeshBasicMaterial({color:0x9fefff,fog:false,transparent:true,opacity:.55}));
 orbit.rotation.set(1.32,.22,0);
 planet.add(body,glow,orbit);root.add(planet);
 const h0=heading(0);

 /* ---- marine cloud layer and halo gates for the Stratoway ---- */
 const puff=canvasTexture(128,128,g=>{
  const c=g.createRadialGradient(64,64,4,64,64,63);
  c.addColorStop(0,'rgba(255,255,255,.95)');c.addColorStop(.55,'rgba(225,244,255,.5)');c.addColorStop(1,'rgba(225,244,255,0)');
  g.fillStyle=c;g.fillRect(0,0,128,128);
 });
 const clouds=[];
 for(let s=3150;s<5200;s+=lite?46:24){
  for(const side of [-1,1]){
   const p=point(s,side*(30+rand()*135),0),size=34+rand()*52,y=50+rand()*18;
   if(clear(p.x,y,p.z,size*.5,14))clouds.push({x:p.x,y,z:p.z,w:size,h:size,d:1,rx:-PI/2,ry:rand()*TAU});
  }
 }
 vrAzInstances(air,boardGeo,new T.MeshBasicMaterial({map:puff,transparent:true,opacity:.5,depthWrite:false,side:T.DoubleSide}),clouds);
 const halos=[];
 const halo=new T.TorusGeometry(1,.022,6,56);
 for(let s=3050,i=0;s<5150;s+=105,i++){
  const p=point(s,0,4),m=addMesh(air,halo,new T.MeshBasicMaterial({color:i%3===2?CORAL:i%2?VIOLET:CYAN,toneMapped:false}),p.x,p.y,p.z);
  m.scale.setScalar(roadHalfWidth(s)+6);m.rotation.y=-heading(s);
  halos.push(m);
 }
 /* a pair of patrol airships over the summit */
 const ships=[];
 for(let i=0;i<4;i++){
  const ship=new T.Group(),p=point(3300+i*380,(i%2?1:-1)*(70+i*9),34);
  const hull=addMesh(ship,new T.SphereGeometry(1,16,10),marble);hull.scale.set(3.2,1.6,11);
  const ring=addMesh(ship,new T.TorusGeometry(5.2,.22,6,32),new T.MeshBasicMaterial({color:CYAN,toneMapped:false}));ring.rotation.x=PI/2;
  addMesh(ship,cube,new T.MeshBasicMaterial({color:0x9ffcff,transparent:true,opacity:.65}),0,0,17).scale.set(.5,.3,12);
  ship.position.copy(p);ship.userData={y:p.y,phase:i*1.7};air.add(ship);ships.push(ship);
 }

 /* ================= THE ABYSS ================= */
 let sIn=-1,sOut=-1;
 for(let s=VR_AZ_DIVE[0];s<VR_AZ_DIVE[3];s+=2){
  if(point(s,0,0).y<-6){if(sIn<0)sIn=s;sOut=s}
 }
 const tubeR=s=>roadHalfWidth(s)+3.4;
 const tubePt=(s,a)=>{const r=tubeR(s);return point(s,cos(a)*r,sin(a)*r*.9-.6)};
 const ribsGlow=vrAzBatcher(sea,neon,260);
 const glassBins=vrAzBatcher(sea,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.085,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}),260);
 const ARC=14;
 for(let s=sIn;s<sOut;s+=6){
  const s1=min(sOut,s+6);
  for(let i=0;i<ARC;i++){
   const a=-.12+i/ARC*(PI+.24),b=-.12+(i+1)/ARC*(PI+.24);
   glassBins.quad(tubePt(s,a),tubePt(s1,a),tubePt(s1,b),tubePt(s,b),0x4fd6ff);
  }
  for(const a of [.3,PI/2,PI-.3])ribsGlow.quad(tubePt(s,a),tubePt(s1,a),tubePt(s1,a+.022),tubePt(s,a+.022),a===PI/2?0x6ff8ff:0x7b6cff);
 }
 for(let s=sIn,n=0;s<=sOut;s+=18,n++){
  const portal=s===sIn||s+18>sOut,thick=portal?3:.34;
  for(let i=0;i<ARC;i++){
   const a=-.12+i/ARC*(PI+.24),b=-.12+(i+1)/ARC*(PI+.24);
   ribsGlow.quad(tubePt(s,a),tubePt(s+thick,a),tubePt(s+thick,b),tubePt(s,b),portal?0xbffcff:n%4===0?0x8a6dff:0x1e93c4);
  }
 }
 ribsGlow.flush();glassBins.flush();

 /* seabed, reef, kelp and the sunken harbour city */
 const xs=[],zs=[];
 for(let s=VR_AZ_DIVE[0];s<VR_AZ_DIVE[3];s+=25){const p=point(s,0,0);xs.push(p.x);zs.push(p.z)}
 const bx=(Math.min(...xs)+Math.max(...xs))/2,bz=(Math.min(...zs)+Math.max(...zs))/2;
 const bw=Math.max(...xs)-Math.min(...xs)+700,bd=Math.max(...zs)-Math.min(...zs)+700;
 const floorGeo=new T.PlaneGeometry(bw,bd,72,72);floorGeo.rotateX(-PI/2);
 const fp=floorGeo.attributes.position;
 for(let i=0;i<fp.count;i++)fp.setY(i,WTnoise((fp.getX(i)+bx)*2.4,(fp.getZ(i)+bz)*2.4)*5+3*sin(fp.getX(i)*.031)*cos(fp.getZ(i)*.027));
 floorGeo.computeVertexNormals();
 const FLOOR=-72;
 addMesh(sea,floorGeo,new T.MeshLambertMaterial({color:0x236477,emissive:0x04202d}),bx,FLOOR,bz);
 const coral=[],kelp=[],domes=[],shafts=[],jelly=[];
 for(let s=sIn;s<sOut;s+=lite?9:4.5){
  for(const side of [-1,1]){
   const p=point(s,side*(tubeR(s)+4+rand()*rand()*85),0);
   if(!clear(p.x,p.y,p.z,tubeR(s)+2,14))continue;
   const h=2+rand()*rand()*13;
   coral.push({x:p.x,y:FLOOR+h*.45+1,z:p.z,w:h*(.35+rand()*.45),h,d:h*(.35+rand()*.45),ry:rand()*TAU,rz:(rand()-.5)*.4,color:[0xff6f7d,0xff9b54,0xb96cff,0x39f0c5,0xffd56a][Math.floor(rand()*5)]});
   if(rand()<.45){const k=9+rand()*17;kelp.push({x:p.x+3,y:FLOOR+k/2,z:p.z+2,w:.45+rand()*.5,h:k,d:.12,ry:rand()*TAU,rz:(rand()-.5)*.22,color:rand()<.5?0x1fbf8c:0x2a9d68})}
  }
 }
 for(let s=sIn+30,i=0;s<sOut;s+=130,i++){
  const side=i%2?1:-1,p=point(s,side*(55+rand()*40),0),r=11+rand()*12;
  if(clear(p.x,FLOOR+r,p.z,r+14,r+8))domes.push({x:p.x,y:FLOOR+2,z:p.z,w:r,h:r,d:r,color:i%3?0x35f2ff:0x9a6bff});
  const q=point(s+50,-side*(26+rand()*30),0);
  shafts.push({x:q.x,y:-30,z:q.z,w:6+rand()*8,h:58,d:6+rand()*8,color:0x8ff2ff});
 }
 const towers=[],windows=[],crags=[];
 for(let s=sIn,i=0;s<sOut;s+=lite?70:34,i++){
  const side=i%2?1:-1,p=point(s,side*(24+rand()*100),0),h=14+rand()*34,r=4+rand()*7;
  if(!clear(p.x,p.y,p.z,r+17,500))continue;
  if(i%3){
   towers.push({x:p.x,y:FLOOR+h/2,z:p.z,w:r,h,d:r,color:0x1d5578});
   for(let y=FLOOR+5;y<FLOOR+h;y+=5.5)windows.push({x:p.x,y,z:p.z,w:r*1.04,h:.5,d:r*1.04,color:i%2?0x35f2ff:0xffc86b});
  }else crags.push({x:p.x,y:FLOOR+h*.3,z:p.z,w:r*2.2,h:h*.8,d:r*2.2,ry:rand()*TAU,color:0x2b5f6e});
 }
 vrAzInstances(sea,cyl,new T.MeshLambertMaterial({emissive:0x06263a}),towers);
 vrAzInstances(sea,cyl,new T.MeshBasicMaterial(),windows);
 vrAzInstances(sea,new T.IcosahedronGeometry(.6,0),new T.MeshLambertMaterial({emissive:0x041c26}),crags);
 vrAzInstances(sea,new T.ConeGeometry(.6,1,6),new T.MeshBasicMaterial({transparent:true,opacity:.92}),coral);
 vrAzInstances(sea,cube,new T.MeshLambertMaterial({emissive:0x0b3a2a}),kelp);
 vrAzInstances(sea,new T.SphereGeometry(1,18,8,0,TAU,0,PI/2),new T.MeshBasicMaterial({wireframe:true,transparent:true,opacity:.5}),domes);
 vrAzInstances(sea,new T.CylinderGeometry(.25,.6,1,10,1,true),new T.MeshBasicMaterial({transparent:true,opacity:.055,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}),shafts);
 /* jellyfish */
 const bellGeo=new T.SphereGeometry(1,10,6,0,TAU,0,PI*.55);
 const bellMat=new T.MeshBasicMaterial({transparent:true,opacity:.62,depthWrite:false,side:T.DoubleSide});
 for(let i=0,n=lite?30:64;i<n;i++){
  const s=sIn+(sOut-sIn)*(i+rand())/n,side=i%2?1:-1,p=point(s,side*(tubeR(s)+5+rand()*30),3+rand()*13),k=.7+rand()*1.7;
  if(!clear(p.x,p.y,p.z,tubeR(s)+1,9))continue;
  const m=addMesh(sea,bellGeo,bellMat.clone(),p.x,p.y,p.z);
  m.material.color.set(i%3===0?0xff8ad8:i%3===1?0x8ff6ff:0xb69bff);m.scale.setScalar(k);
  m.userData={y:p.y,k,phase:rand()*TAU};jelly.push(m);
 }
 /* fish schools */
 const fishGeo=new T.ConeGeometry(.3,1.7,5);fishGeo.rotateX(PI/2);fishGeo.scale(.45,1,1);
 const fishMat=new T.MeshBasicMaterial(),schools=[];
 for(let n=0,N=lite?6:12;n<N;n++){
  const s=sIn+(sOut-sIn)*(n+.5)/N,p=point(s,(n%2?1:-1)*(tubeR(s)+20),7+rand()*8);
  const list=[];
  for(let i=0;i<(lite?14:28);i++){
   const a=rand()*TAU,r=5+rand()*7;
   list.push({x:cos(a)*r,y:(rand()-.5)*6,z:sin(a)*r,w:1,h:1,d:1,ry:PI/2-a+PI/2,color:[0x7df9ff,0xffc86b,0xff86b0,0xcfe8ff][n%4]});
  }
  const school=instances(fishGeo,fishMat,list);
  school.position.copy(p);school.userData={phase:rand()*TAU,dir:n%2?1:-1};sea.add(school);schools.push(school);
 }
 /* manta rays gliding above the tube */
 const wing=new T.BufferGeometry();
 wing.setAttribute('position',new T.Float32BufferAttribute([0,0,-3, -7,0,1, 0,.5,1.2, 0,0,-3, 0,.5,1.2, 7,0,1, -7,0,1, 0,0,2.6, 0,.5,1.2, 7,0,1, 0,.5,1.2, 0,0,2.6, -.15,0,2.4, .15,0,2.4, 0,0,8],3));
 wing.computeVertexNormals();
 const mantas=[];
 for(let i=0;i<5;i++){
  const s=sIn+(sOut-sIn)*(i+.5)/5,p=point(s,(i%2?1:-1)*9,17+i);
  const m=addMesh(sea,wing,new T.MeshBasicMaterial({color:0x2a7fb8,side:T.DoubleSide}),p.x,p.y,p.z);
  m.userData={c:p.clone(),phase:i*1.3};mantas.push(m);
 }
 /* the sea surface seen from below */
 const ripple=canvasTexture(256,256,(g,w,h)=>{
  /* tileable caustic bands: interfering waves with whole-number periods */
  const img=g.createImageData(w,h),d=img.data;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const u=x/w*TAU,v=y/h*TAU;
   const n=sin(3*u+1.7*sin(2*v))+sin(3*v+1.7*sin(3*u))+sin(2*(u+v)+sin(4*u-v));
   const c=Math.pow(1-min(1,abs(n)/1.3),3),k=(y*w+x)*4;
   d[k]=10+90*c;d[k+1]=75+130*c;d[k+2]=110+120*c;d[k+3]=255;
  }
  g.putImageData(img,0,0);
 });
 ripple.wrapS=ripple.wrapT=T.RepeatWrapping;ripple.repeat.set(30,30);
 const surface=addMesh(sea,new T.PlaneGeometry(2600,2600),new T.MeshBasicMaterial({map:ripple,transparent:true,opacity:.62,side:T.BackSide,depthWrite:false,fog:false}),bx,-5.4,bz);
 surface.rotation.x=-PI/2;

 sea.visible=false;
 vrAz={root,sea,air,land,carMesh,cars,planet,h0,halos,ships,jelly,schools,mantas,ripple,sIn,sOut,
  t:0,tick:0,under:false,zone:'',deep:new T.Color(0x05314d),dummy:new T.Object3D()};
 vrAzUpdate(0);
}

function vrAzUpdate(dt){
 const z=vrAz;
 if(!z||trackIndex!==1||state==='garage')return;
 z.t+=dt;z.tick++;
 const under=camera.position.y<-5.2;
 if(under!==z.under){
  z.under=under;
  scene.background=under?z.deep:vrAzBackground;
 }
 sky.visible=!under;
 if(WTwater)WTwater.visible=!under;
 for(const o of z.land)o.visible=!under;
 /* Abyss geometry is only submitted when the car is at or near the dive. */
 const car=state==='preview'?preview.s:renderPlayer.s;
 const q=mod(car||0,track.length);
 z.sea.visible=under||(q>VR_AZ_DIVE[0]-260&&q<VR_AZ_DIVE[3]+80);
 z.air.visible=!under;
 z.planet.visible=!under;
 if(under){
  scene.fog.color.set(0x07486a);scene.fog.density=.005;
 }
 const a=z.h0+.16;
 z.planet.position.set(camera.position.x+sin(a)*830,camera.position.y*.3+165,camera.position.z-cos(a)*830);
 z.planet.children[0].rotation.y+=dt*.006;

 /* traffic: every other frame is plenty for distant streaks */
 if(z.tick&1||!dt){
  const d=z.dummy;
  for(let i=0;i<z.cars.length;i++){
   const c=z.cars[i],n=c.t.pts.length-1;
   c.u=mod(c.u+c.v*dt*2,n);
   const k=Math.floor(c.u),f=c.u-k,p=c.t.pts[k],r=c.t.pts[k+1]||p;
   const dx=r.x-p.x,dz=r.z-p.z,l=Math.hypot(dx,dz)||1;
   d.position.set(p.x+dx*f-dz/l*c.lane,p.y+(r.y-p.y)*f+.75,p.z+dz*f+dx/l*c.lane);
   d.rotation.set(0,Math.atan2(dx,dz),0);
   d.scale.set(1.35,.55,4.6);
   d.updateMatrix();z.carMesh.setMatrixAt(i,d.matrix);
  }
  z.carMesh.instanceMatrix.needsUpdate=true;
 }
 if(z.sea.visible){
  z.ripple.offset.set(z.t*.004,z.t*.006);
  for(const s of z.schools)s.rotation.y+=dt*.22*s.userData.dir;
  for(const j of z.jelly){
   const w=sin(z.t*1.7+j.userData.phase);
   j.position.y=j.userData.y+w*1.3;j.scale.set(j.userData.k*(1-w*.13),j.userData.k*(1+w*.2),j.userData.k*(1-w*.13));
  }
  for(const m of z.mantas){
   const t=z.t*.19+m.userData.phase,c=m.userData.c;
   m.position.set(c.x+cos(t)*22,c.y+sin(t*2.3)*2,c.z+sin(t)*22);
   m.rotation.set(0,-t,sin(z.t*1.4+m.userData.phase)*.16);
  }
 }
 if(z.air.visible){
  for(const s of z.ships)s.position.y=s.userData.y+sin(z.t*.6+s.userData.phase)*2.2;
 }
 if(state==='race'){
  const name=vrAzZoneName(player.s);
  if(name!==z.zone){
   z.zone=name;
   if(elapsed>2.5)announce(name,1.5,'#7df4ff');
  }
 }else z.zone='';
}
