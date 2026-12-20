// Run against Vite with playwright and @sparticuz/chromium installed.
import {createRequire} from 'node:module';
import fs from 'node:fs';
const req=createRequire(process.env.TEST_ROOT||import.meta.url);
const {chromium}=req('playwright'), bin=(await import(req.resolve('@sparticuz/chromium'))).default;
const b=await chromium.launch({args:bin.args,executablePath:await bin.executablePath(),headless:true});
try{
const p=await b.newPage({viewport:{width:1280,height:720}});
p.on('pageerror',e=>console.error(e.stack));p.on('console',m=>{if(m.type()==='error') console.error(m.text().slice(0,180))});
await p.route('**/engine.html*',r=>r.fulfill({contentType:'text/html',body:fs.readFileSync('public/engine.html','utf8').replace('window.VRDebug={','window.probe=expr=>eval(expr);window.VRDebug={')}));
await p.goto('http://localhost:5173'); await p.waitForTimeout(800);await p.screenshot({path:'/tmp/home.jpg'});
await p.goto('http://localhost:5173/engine.html?track=0');
await p.waitForFunction(()=>window.probe,null,{timeout:90000});
const run=expr=>p.evaluate(e=>window.probe(e),expr);
console.log(await run(`(()=>{beginRaceNow();state='race';countdown=0;vrAutoPilot=true;return [track.length,ROAD,vrZones,vrGaps,vrPurgeStats,VR_SKY_ROUTE.cmds.map(c=>[c.name,c.s0|0,c.s1|0]),VR_SKY_ROUTE.gates.map(g=>g.s)]})()`));
if(process.argv[2])console.log(await run(fs.readFileSync(process.argv[2],'utf8')));
if(process.env.SCENARIOS){
 await run('vrFreezeSim=true;vrNoAutoRender=true;vrAutoPilot=false;VRDebug.setQuality(1);true');
 for(const s of [6840,10404,9728,1840,2749]){
  const url=await run(`VRDebug.teleport(${s});VRDebug.snap();VRDebug.draw();renderer.domElement.toDataURL('image/jpeg',.85)`);
  fs.writeFileSync(`/tmp/metro-${s}.jpg`,Buffer.from(url.split(',')[1],'base64'));
 }
 console.log(await run(`(()=>{
  const checks=[];
  for(const g of vrGear.filter(g=>g.grid))for(const x of [-4,4]){
   VRDebug.teleport(g.s-1,x);g.cd=0;player.nitro=0;vrUpdateTrackGear(g.s-1,g.s+.3,1/60);
   checks.push({s:g.s,x,hit:g.cd>0,nitro:player.nitro});
  }
  for(const speed of [40,25,10]){
   VRDebug.teleport(vrGaps[0].s0-.1);player.u=player.v=speed;player.w=0;
   let peak=0;for(let i=0;i<140&&state==='race';i++){physics(1/60);peak=Math.max(player.airH,peak);if(player.fall)updateCamera(1/60)}
   checks.push({speed,peak,s:player.s,fall:player.fall,state,reason:vrV15GapCause});
  }
  return checks;
 })()`));
 await run('beginRaceNow();state="race";countdown=0;vrAutoPilot=true;true');
}
for(let lap=0;lap<Number(process.env.LAPS||1);lap++){
 if(lap)await run('beginRaceNow();state="race";countdown=0;vrAutoPilot=true;true');
 const result=await run(`(()=>{let log=[],last=-1;for(let i=0;i<30000&&state==='race';i++){physics(1/60);if((player.s/500|0)!==last){last=player.s/500|0;log.push([last*500,player.v|0,player.x.toFixed(1)])}}return {state,s:player.s,fall:player.fall,time:elapsed,rank:player.rank,rivals:enemies.map(a=>a.eliminated?'out':a.s|0),log}})()`);
 console.log(result);
 if(result.fall||result.s<12437||result.state!=='finished')throw Error('Autopilot did not complete Circuit 01');
}
}finally{await b.close()}
