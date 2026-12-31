// Injects tools/snippets/crimson-expansion.js into public/engine.html and wires
// the Circuit 03 hooks. Safe to re-run: the snippet block is replaced in place
// and already-applied hooks are skipped.
import fs from 'node:fs';

const file = new URL('../public/engine.html', import.meta.url);
let html = fs.readFileSync(file, 'utf8');
const crlf = html.includes('\r\n');
if (crlf) html = html.replaceAll('\r\n', '\n');

const hook = (id, find, replacement) => {
  const mark = `/*cc:${id}*/`;
  if (html.includes(mark)) return;
  const parts = html.split(find);
  if (parts.length !== 2) throw new Error(`${id}: expected 1 match, found ${parts.length - 1}`);
  html = parts.join(replacement(mark));
};

const BEGIN = '/* VR_CC_BEGIN */\n', END = '/* VR_CC_END */\n';
const snippet = BEGIN + fs.readFileSync(new URL('./snippets/crimson-expansion.js', import.meta.url), 'utf8').replaceAll('\r\n', '\n') + END;
if (html.includes(BEGIN)) {
  html = html.slice(0, html.indexOf(BEGIN)) + snippet + html.slice(html.indexOf(END) + END.length);
} else {
  const at = html.indexOf('function vrCompileTrack(){');
  html = html.slice(0, at) + snippet + html.slice(at);
}

/* ---- route: compile + accessors ---- */
hook('compile', 'function vrCompileTrack(){\n', m => `function vrCompileTrack(){
 ${m}VR_CC=null;vrCc=null;
 if(trackIndex===2)track.length=VR_CC_BASE;
`);
const redirect = (expr) => `if(vrCcOn()){const d=vrCcD(s);if(d>=0)return ${expr};s=vrCcOrig(s);}`;
for (const [fn, key] of [['heading', 'h'], ['elevation', 'y'], ['curvature', 'k'], ['grade', 'g']]) {
  hook(fn, `function ${fn}(s){\n`, m => `function ${fn}(s){\n ${m}${redirect(`vrCcVal(d,'${key}')`)}\n`);
}
hook('bank', 'function roadBank(s){\n if(!vrCompiled)return 0;\n', m => `function roadBank(s){\n if(!vrCompiled)return 0;\n ${m}${redirect(`vrCcVal(d,'b')`)}\n`);
hook('width', ' const {seg,sw}=vrFindSeg(s);\n const w=seg.width||ROAD;\n', m => ` ${m}const cc=vrCcD(s);
 if(cc>=0)return vrSplitWiden(s,vrCcVal(cc,'w'));
 const {seg,sw}=vrFindSeg(vrCcOn()?vrCcOrig(s):s);
 const w=seg.width||ROAD;
`);
hook('widthSeg', ' const c=vrCompiled,k=seg.idx,N=c.N;\n const edgeZone', m => ` ${m}if(vrCcOn())sw=vrCcOrig(s);
 const c=vrCompiled,k=seg.idx,N=c.N;
 const edgeZone`);
html = html.replace('const {seg,sw}=vrFindSeg(vrCcOn()?vrCcOrig(s):s);\n const w=seg.width', 'let {seg,sw}=vrFindSeg(vrCcOn()?vrCcOrig(s):s);\n const w=seg.width');

/* ---- sample table: build the excursion right after compiling ---- */
hook('build', ' vrCompileTrack();\n vrPlanStuntZones();\n', m => ` vrCompileTrack();
 ${m}if(trackIndex===2)vrCcBuild();
 vrPlanStuntZones();
`);

/* ---- planners keep the original set pieces, then add the new ones ---- */
hook('stuntL', '  return;\n }\n const L=track.length;\n\n let picks=[];', m => `  return;
 }
 ${m}const L=vrCcOn()?VR_CC_BASE:track.length;

 let picks=[];`);
hook('stuntAdd', ' vrZones.sort((a,b)=>a.s0-b.s0);\n}\n\n/* One split route', m => ` ${m}if(vrCcOn())vrCcPlanStunts();
 vrZones.sort((a,b)=>a.s0-b.s0);
}

/* One split route`);
hook('split', ' const L=track.length;\n\n let corner=null;\n\n if(vrCompiled){\n  corner=vrCompiled.comp\n   .filter(c=>\n    c.type==="corner"&&\n    c.length>=150&&', m => ` ${m}if(vrCcOn())vrCcPlanSplit();
 const L=vrCcOn()?VR_CC_BASE:track.length;

 let corner=null;

 if(vrCompiled){
  corner=vrCompiled.comp
   .filter(c=>
    c.type==="corner"&&
    c.length>=150&&`);
/* the canyon's own split is found by the code after our push */
hook('tunnel', ' if(trackIndex===0)return;\n\n const L=track.length;\n\n const clear=', m => ` if(trackIndex===0)return;

 ${m}const L=vrCcOn()?VR_CC_BASE:track.length;

 const clear=`);
hook('bridge', ' if(trackIndex===VR_SKYBOUND_INDEX)return;\n\n const L=track.length;\n if(!fineSamples.length)return;', m => ` if(trackIndex===VR_SKYBOUND_INDEX)return;

 ${m}const L=vrCcOn()?VR_CC_A+125:track.length;
 if(!fineSamples.length)return;`);
hook('gearL', 'function vrPlanStuntGear(){\n vrGear=[];\n\n const L=track.length;\n', m => `function vrPlanStuntGear(){
 vrGear=[];

 ${m}const L=vrCcOn()?VR_CC_BASE-320:track.length;
`);
hook('gearAdd', ' vrPlanStuntGear();\n if(trackIndex===0){', m => ` vrPlanStuntGear();
 ${m}if(vrCcOn())vrCcPlanGear();
 if(trackIndex===0){`);

/* ---- canyon scenery: skip the excursion, shift towns, cut the chasm ---- */
hook('camera', ' if(trackIndex===2){canyonBuild();return;}\n', m => ` ${m}if(trackIndex===2){canyonBuild();camera.far=3600;camera.updateProjectionMatrix();return;}\n`);
hook('base', ' const base=addMesh(world,new T.PlaneGeometry(4200,4200),new T.MeshStandardMaterial({map:wash,color:0x986148,roughness:1}),0,-52,0);base.rotation.x=-PI/2;\n', m => ` ${m}const plain=new T.Shape([new T.Vector2(-2600,-2600),new T.Vector2(2600,-2600),new T.Vector2(2600,2600),new T.Vector2(-2600,2600)]);
 {const P=VR_CC_PIT;plain.holes.push(new T.Path([new T.Vector2(P.x0,-P.z0),new T.Vector2(P.x1,-P.z0),new T.Vector2(P.x1,-P.z1),new T.Vector2(P.x0,-P.z1)]));}
 const plainGeo=new T.ShapeGeometry(plain);
 {const uv=plainGeo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/4200,uv.getY(i)/4200);}
 const base=addMesh(world,plainGeo,new T.MeshStandardMaterial({map:wash,color:0x986148,roughness:1}),0,-52,0);base.rotation.x=-PI/2;
`);
hook('floor', '  if(k)join(floor,k+1,2,false);\n', m => `  ${m}if(k&&!vrCcIn(s-3)&&!vrCcIn(s))join(floor,k+1,2,false);\n`);
hook('terrain', 'g.c.push(f*.9,.7*f,.57*f);if(j&&s>start)join(g,k,rows.length,side<0);', m => `g.c.push(f*.9,.7*f,.57*f);${m}if(j&&s>start&&!vrCcIn(s)&&!vrCcIn(s-3))join(g,k,rows.length,side<0);`);
hook('towns', ' const towns=[112,145,832,865,1114,1980,2014,2840,2875,3510,3544,4560];\n', m => ` ${m}const towns=[112,145,832,865,1114,1980,2014,2840,2875,3510,3544];\n`);
hook('props', '   const village=towns.some(x=>abs(x-s)<30);\n   if(abs(s-fly)<91)continue;\n', m => `   const village=towns.some(x=>abs(x-s)<30);
   ${m}if(abs(s-fly)<91||vrCcIn(s))continue;
`);
hook('world', ' instances(cube,motel,hotels,true);instances(cube,trim,roofs,true);instances(cube,trim,posts);\n WTnightLights();makeRain();vrBuildTunnels();vrBuildTrackGear();\n', m => ` instances(cube,motel,hotels,true);instances(cube,trim,roofs,true);instances(cube,trim,posts);
 ${m}vrCcBuildWorld({mesa,rock,earth,sand});
 WTnightLights();makeRain();vrBuildTunnels();vrBuildTrackGear();
 vrCcSigns();
`);

/* ---- clearer desert air so the far districts read as rock, not haze ---- */
hook('fog', ' if(typeof vrV15Lighting==="function")vrV15Lighting(d,e,n);\n', m => ` if(typeof vrV15Lighting==="function")vrV15Lighting(d,e,n);
 ${m}if(vrCcOn()&&scene.fog)scene.fog.density*=state!=='garage'&&player&&vrCcIn(player.s)?.2:.3;
`);

/* ---- the longer lap gets fresh records and ghosts ---- */
hook('record', '+(typeof raceLaps==="number"&&raceLaps>1?"-L"+raceLaps:"");\n', m => `+(typeof raceLaps==="number"&&raceLaps>1?"-L"+raceLaps:"")${m}+(trackIndex===2?"-v2":"");\n`);

/* ---- rivals hop the barrel ramps too ---- */
hook('aiRamp', '    if(z.kind!=="ramp")continue;\n    if(a.prevS<z.s1', m => `    ${m}if(z.kind!=="ramp"&&!(z.kind==="barrel"&&a.x*z.side>.6))continue;
    if(a.prevS<z.s1`);
hook('aiAir', '     a.airH=z.xeno||trackIndex===0?0:z.height;\n', m => `     ${m}a.airH=z.kind==='barrel'?2.2:z.xeno||trackIndex===0?0:z.height;\n`);

/* ---- runtime: animation, HUD names, barrel ramps ---- */
hook('tick', ' vrFxTime+=step;\n if(trackIndex===0)metroTick(step);\n', m => ` vrFxTime+=step;
 if(trackIndex===0)metroTick(step);
 ${m}if(trackIndex===2)vrCcUpdate(dt>0?dt:0);
`);
hook('name', ' if(vrSkyAt(s))return vrSkyZoneName(s);\n', m => ` if(vrSkyAt(s))return vrSkyZoneName(s);\n ${m}if(vrCcIn(s))return vrCcZoneName(s);\n`);
hook('barrelGo', ' /* v15: broken-road gap — with no deck under the car', m => ` ${m}if(vrCcOn())vrCcBarrelLaunch(prevS,vf);
 /* v15: broken-road gap — with no deck under the car`);
hook('barrelRoll', '  if(player.air&&!player.fall){\n   if(driftInput&&speedAbs>4){\n', m => `  ${m}if(player.air&&!player.fall&&player.barrel){
   player.airRoll=clamp(player.airRoll+player.barrel*(TAU/.82)*dt,-TAU,TAU);
   if(abs(player.airRoll)>=TAU)player.barrel=0;
  }
  if(player.air&&!player.fall){
   if(player.barrel){
   }else if(driftInput&&speedAbs>4){
`);
hook('barrelReset', ' /* --- Mega launch ramps --- */\n if(!player.air){\n', m => ` /* --- Mega launch ramps --- */
 if(!player.air){
  ${m}player.barrel=0;
`);
hook('desc', '"description": "Sandstone canyon · Mountain switchbacks"', m => `${m}"description": "Sandstone canyon · Devil's Throat deep dive · Thunderbird stacked skyway"`);

if (crlf) html = html.replaceAll('\n', '\r\n');
fs.writeFileSync(file, html);
console.log('Crimson Canyon expansion applied.');
