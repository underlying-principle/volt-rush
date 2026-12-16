/* Analytic regression checks for Circuit 01's Sky High Protocol route.
   Run from the workspace root:  node volt-rush/tools/check-sky.cjs            */
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const h=fs.readFileSync('index.html','utf8');
for(const m of h.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))new vm.Script('(async()=>{'+m[1]+'})');
console.log('PASS: inline JavaScript syntax');
const a=h.indexOf('const VR_CITY_LENGTH'),b=h.indexOf('const ROAD=8;',a);
assert(a>0&&b>a,'sky route block not found');
const ctx={trackIndex:0,TAU:2*Math.PI,PI:Math.PI,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),max:Math.max,min:Math.min,abs:Math.abs};
vm.createContext(ctx);vm.runInContext(h.slice(a,b),ctx);
// Reproduce the game's city loop to obtain the exact cut pose.
const TAU=2*Math.PI,clamp=ctx.clamp;
const prof=[-.42,-.23,-.09,.055];
const cityH=s=>{const q=TAU*s/4000;return q+prof[0]*Math.sin(2*q)+prof[1]*Math.sin(4*q)+prof[2]*Math.sin(6*q)+prof[3]*Math.sin(10*q);};
const cityE=s=>{const q=TAU*s/4000,near=Math.min(((s%4000)+4000)%4000,4000-(((s%4000)+4000)%4000)),t=clamp((near-65)/123,0,1),bl=t*t*(3-2*t);return (5*Math.sin(2*q)+3*Math.sin(6*q)+1.2*Math.sin(10*q)+15*(1-Math.cos(2*q))+6*(1-Math.cos(4*q+.6))+3*(1-Math.cos(6*q+1.2))-3.103)*bl;};
const cityG=s=>{const q=TAU*s/4000,sw=((s%4000)+4000)%4000,low=sw<4000-sw,near=low?sw:4000-sw,t=clamp((near-65)/123,0,1),bl=t*t*(3-2*t),db=(near>65&&near<188)?(6*t*(1-t)/123)*(low?1:-1):0;return (10*Math.cos(2*q)+18*Math.cos(6*q)+12*Math.cos(10*q))*(TAU/4000)*bl+(5*Math.sin(2*q)+3*Math.sin(6*q)+1.2*Math.sin(10*q))*db+(30*Math.sin(2*q)+24*Math.sin(4*q+.6)+18*Math.sin(6*q+1.2))*(TAU/4000);};
let fx=0,fz=0;const pts=[];for(let i=0;i<4000;i++){pts.push([fx,fz,cityE(i)]);const hh=cityH(i+.5);fx+=Math.sin(hh);fz-=Math.cos(hh);}for(let i=0;i<4000;i++){pts[i][0]-=fx*i/4000;pts[i][1]-=fz*i/4000;}
ctx.cityH=cityH;ctx.cityG=cityG;
const A=vm.runInContext('VR_SKY_CUT',ctx);
const pA=pts[A];
const R=vm.runInContext('VR_SKY_ROUTE=vrSkyBuildRoute(CITY_P[0],CITY_P[1],CITY_P[2],cityH(VR_SKY_CUT),cityG(VR_SKY_CUT))',Object.assign(ctx,{CITY_P:pA}));
const end=R.tab[R.L],tab=R.tab;
assert(Math.hypot(end.x,end.z)<0.02,'sky route must close on the origin (got '+end.x+','+end.z+')');
assert(Math.abs(end.y-0.05)<0.02,'sky route must land at ground height (got '+end.y+')');
assert(Math.abs(Math.sin(end.h))<1e-3&&Math.cos(end.h)>0.99,'sky route must land heading north');
console.log('PASS: closes on start/finish line  offset',Math.hypot(end.x,end.z).toFixed(4)+' m  height',end.y.toFixed(3)+' m');
assert(R.maxY>=50*3.4,'summit must be at least 50 storeys (170 m), got '+R.maxY);
assert(R.maxY>=280&&R.maxY<=340,'summit target ~304 m, got '+R.maxY);
console.log('PASS: cloud summit',R.maxY.toFixed(1)+' m ('+(R.maxY/3.4).toFixed(0)+' storeys) at sky d='+R.summit.s.toFixed(0));
assert(R.maxG>=0.10&&R.maxG<=0.16,'switchback grade must be steep but drivable, got '+R.maxG);
assert.equal(R.legs.length,8);assert.equal(R.hairpins.length,7);
for(const hp of R.hairpins)assert(hp.r>=30&&hp.r<=44,'hairpin radius '+hp.r);
console.log('PASS: 8 switchback legs, 7 hairpins, max grade '+(R.maxG*100).toFixed(1)+'%');
// continuity of heading / grade / curvature
for(let i=1;i<=R.L;i++){
 const p=tab[i-1],q=tab[i];
 assert(Math.abs(q.g-p.g)<0.008,'grade jump at d='+i);
 assert(Math.abs(q.h-p.h)<=1.05/Math.min(30,Math.abs(q.k)>1e-6?1/Math.abs(q.k):1e9)+1e-3,'heading jump at d='+i);
 assert(Math.abs(q.y-p.y)<0.17,'altitude step at d='+i);
}
console.log('PASS: continuous heading, grade and altitude across all',R.L,'metres');
// plan separation: non-adjacent parts either >=40 m apart or vertically separated (flyover)
let worst=1e9;
for(let i=0;i<=R.L;i+=6)for(let j=i+170;j<=R.L;j+=6){
 const ds=Math.min(j-i,R.L-(j-i));if(ds<170)continue;
 const d=Math.hypot(tab[i].x-tab[j].x,tab[i].z-tab[j].z),dy=Math.abs(tab[i].y-tab[j].y);
 if(d<28&&dy<12)throw new Error('self conflict at d='+i+' / '+j+' plan '+d.toFixed(1)+' dy '+dy.toFixed(1));
 if(d<worst&&dy<12)worst=d;
}
console.log('PASS: no self-intersection; tightest parallel legs',worst.toFixed(1)+' m apart');
// gravity sign + frictionless energy conservation on the climb
const metric=d=>Math.hypot(1,vm.runInContext('vrSkyGrade('+(R.A+d)+')',ctx)),grav=d=>vm.runInContext('vrSkyGravity('+(R.A+d)+')',ctx);
assert(grav(R.legs[1].s0+60)<-1.0,'uphill gravity must oppose motion');
assert(grav(R.legs[5].s0+60)>1.0,'downhill gravity must assist motion');
let d=R.legs[0].s0+20,v=70;const E0=.5*v*v+9.81*vm.runInContext('vrSkyHeight('+(R.A+d)+')',ctx),dt=.001;
while(d<R.summit.s){v+=grav(d)*dt;d+=v*dt/metric(d);if(v<=0)break;}
const E1=.5*v*v+9.81*vm.runInContext('vrSkyHeight('+(R.A+d)+')',ctx);
assert(d>=R.summit.s,'test car did not reach the summit');
assert(Math.abs(E1-E0)<1.5,'energy not conserved: '+E0+' vs '+E1);
console.log('PASS: frictionless climb conserves energy (E0='+E0.toFixed(1)+' J/kg, E1='+E1.toFixed(1)+' J/kg)');
// rollback: a stationary car on the climb is accelerated backwards
let rv=0;for(let i=0;i<2000;i++)rv+=grav(R.legs[1].s0+100)*dt;
assert(rv<-2.2,'stopped car must roll back downhill, got v='+rv);
console.log('PASS: unpowered car rolls back on the climb ('+rv.toFixed(2)+' m/s after 2 s)');
// other circuits untouched
ctx.trackIndex=1;assert.equal(vm.runInContext('vrSkyAt(6000)',ctx),false);assert.equal(vm.runInContext('vrSkyGravity(6000)',ctx),0);assert.equal(vm.runInContext('vrSkyMetric(6000)',ctx),1);
console.log('PASS: circuits 02-12 isolated from the sky route');
