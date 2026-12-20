// Run against Vite with playwright and @sparticuz/chromium installed.
import {createRequire} from 'node:module';
import fs from 'node:fs';
const req=createRequire(process.env.TEST_ROOT||import.meta.url);
const {chromium}=req('playwright'), bin=(await import(req.resolve('@sparticuz/chromium'))).default;
const b=await chromium.launch({args:bin.args,executablePath:await bin.executablePath(),headless:true});
try{
const p=await b.newPage({viewport:{width:1280,height:720}});
p.on('pageerror',e=>console.error(e.stack));p.on('console',m=>{if(m.type()==='error') console.error(m.text().slice(0,180))});
await p.route('**/engine.html*',r=>r.fulfill({contentType:'text/html',body:fs.readFileSync('public/engine.html','utf8').replace('let vrNoAutoRender=false;', 'let vrNoAutoRender=true;').replace('window.VRDebug={','window.probe=expr=>eval(expr);window.VRDebug={')}));
await p.goto('http://localhost:5173'); await p.waitForTimeout(800);await p.screenshot({path:'/tmp/home.jpg'});
await p.goto('http://localhost:5173/engine.html?track=0');
await p.waitForFunction(()=>window.probe,null,{timeout:180000});
const run=expr=>p.evaluate(e=>window.probe(e),expr);
console.log(await run(`(()=>{beginRaceNow();state='race';countdown=0;vrAutoPilot=true;vrFreezeSim=true;return [track.length,ROAD,vrZones,vrGaps,vrPurgeStats,VR_SKY_ROUTE.cmds.map(c=>[c.name,c.s0|0,c.s1|0]),VR_SKY_ROUTE.gates.map(g=>g.s)]})()`));
for(const probe of process.argv.slice(2))console.log(await run(fs.readFileSync(probe,'utf8')));
if(process.env.SCENARIOS){
 await run('vrAutoPilot=false;renderer.setPixelRatio(1);renderer.setSize(704,396,false);true');
 for(const s of [6794,6840,9728,10404,11620,12126]){
  const url=await run(`VRDebug.teleport(${s});VRDebug.snap();VRDebug.draw();renderer.domElement.toDataURL('image/jpeg',.85)`);
  fs.writeFileSync(`/tmp/metro-${s}.jpg`,Buffer.from(url.split(',')[1],'base64'));
 }
 console.log(await run(fs.readFileSync('tools/metro-regression.js','utf8')));
}
for(let lap=0;lap<Number(process.env.LAPS||1);lap++){
 if(process.env.TIERS)await run(`difficulty=${lap%3};beginRaceNow();state='race';countdown=0;vrAutoPilot=true;true`);
 else if(lap)await run('beginRaceNow();state="race";countdown=0;vrAutoPilot=true;true');
 const result=await run(`(()=>{let log=[],last=-1,coilMin=Infinity;for(let i=0;i<500/fixedStep&&state==='race';i++){physics(fixedStep);if(metroCoil(player.s))coilMin=Math.min(coilMin,player.v);if((player.s/500|0)!==last){last=player.s/500|0;log.push([last*500,player.v|0,player.x.toFixed(1)])}}return {state,difficulty,coilMin,s:player.s,fall:player.fall,time:elapsed,rank:player.rank,rivals:enemies.map(a=>a.eliminated?'out':a.s|0),log}})()`);
 console.log(result);
 if(result.coilMin<=0||result.fall||result.s<12437||result.state!=='finished')throw Error('Autopilot did not complete Circuit 01');
}
}finally{await b.close()}
