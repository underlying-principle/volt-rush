import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const src=readFileSync(new URL('../public/engine.html',import.meta.url),'utf8');
function fn(name){
 const a=src.indexOf('function '+name+'(');
 assert.ok(a>0,name);
 const b=src.slice(a).search(/\r?\n}\r?\n/);
 const box={};
 runInNewContext(src.slice(a,a+b)+'\n}\nthis.f='+name,box);
 return box.f;
}

test('a faster edge departure imparts less rotation',()=>{
 const f=fn('vrFallDepartureRates');
 assert.ok(Math.abs(f(60,0,true).pitch)<Math.abs(f(12,0,true).pitch));
 assert.ok(f(30,12,false).roll<f(30,3,false).roll);
});

test('torque-free tumbling keeps angular momentum and energy',()=>{
 const gyro=fn('vrFallGyro'),I=[2580,2850,585],w={x:2,y:.1,z:3},h=1/2000;
 const L=()=>Math.hypot(I[0]*w.x,I[1]*w.y,I[2]*w.z),E=()=>I[0]*w.x**2+I[1]*w.y**2+I[2]*w.z**2;
 const L0=L(),E0=E(),y0=w.y;let moved=0;
 for(let i=0;i<4000;i++){gyro(w,I,h);moved=Math.max(moved,Math.abs(w.y-y0));}
 assert.ok(Math.abs(L()/L0-1)<.02,'L '+L()/L0);
 assert.ok(Math.abs(E()/E0-1)<.02,'E '+E()/E0);
 assert.ok(moved>.5,'axes must couple');
});

test('car contact conserves momentum, never adds energy, yaws off-centre hits',()=>{
 const hitf=fn('vrCarImpulse');
 const A={x:0,s:0,yaw:0,vx:0,vy:60,w:0},B={x:1.4,s:4,yaw:0,vx:0,vy:40,w:0};
 const r=hitf(A,B,{nx:0,ny:1});
 assert.ok(Math.abs(r.a.vy+r.b.vy-100)<1e-9);
 assert.ok(Math.abs(r.a.vx+r.b.vx)<1e-9);
 assert.ok(r.a.vy<60&&r.b.vy>40);
 assert.ok(Math.abs(r.a.w)>.1&&Math.abs(r.b.w)>.1);
 const I=1420*(4.36**2+2.04**2)/12,E=(a)=>1420*(a.vx**2+a.vy**2)+I*a.w**2;
 assert.ok(E(r.a)+E(r.b)<E(A)+E(B));
 assert.equal(hitf(B,A,{nx:0,ny:1}).vn,0,'separating cars get no impulse');
});
