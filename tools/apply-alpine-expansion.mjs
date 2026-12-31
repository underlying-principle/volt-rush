// Injects tools/snippets/alpine-expansion.js into public/engine.html and wires
// the Circuit 04 hooks. Safe to re-run: the snippet block is replaced in place
// and already-applied hooks are skipped.
import fs from 'node:fs';

const file = new URL('../public/engine.html', import.meta.url);
let html = fs.readFileSync(file, 'utf8');
const crlf = html.includes('\r\n');
if (crlf) html = html.replaceAll('\r\n', '\n');

const BEGIN = '/* VR_AL_BEGIN */\n', END = '/* VR_AL_END */\n';
const snippet = BEGIN + fs.readFileSync(new URL('./snippets/alpine-expansion.js', import.meta.url), 'utf8').replaceAll('\r\n', '\n') + END;
if (html.includes(BEGIN)) {
  html = html.slice(0, html.indexOf(BEGIN)) + snippet + html.slice(html.indexOf(END) + END.length);
} else {
  const at = html.indexOf('function vrCompileTrack(){');
  html = html.slice(0, at) + snippet + html.slice(at);
}

/** mode: 'before' | 'after' | 'replace' relative to a unique anchor */
const hook = (id, anchor, code, mode = 'before', all = false) => {
  const mark = `/*al:${id}*/`;
  if (html.includes(mark)) return;
  const parts = html.split(anchor);
  if (all ? parts.length < 2 : parts.length !== 2) throw new Error(`${id}: expected 1 match, found ${parts.length - 1}`);
  const next = mode === 'before' ? mark + code + anchor : mode === 'after' ? anchor + mark + code : mark + code;
  html = parts.join(next);
};

/* ---- route: compile + accessors ---- */
hook('compile', 'function vrCompileTrack(){\n', ' VR_AL=null;vrAl=null;\n if(trackIndex===3)track.length=VR_AL_BASE;\n', 'after');
for (const [id, anchor, key] of [['heading', '/*cc:heading*/', 'h'], ['elevation', '/*cc:elevation*/', 'y'], ['curvature', '/*cc:curvature*/', 'k'], ['grade', '/*cc:grade*/', 'g'], ['bank', '/*cc:bank*/', 'b']]) {
  hook(id, anchor, `if(vrAlOn()){const d=vrAlD(s);if(d>=0)return vrAlVal(d,'${key}');s=vrAlOrig(s);}\n `);
}
hook('width', '/*cc:width*/', `if(vrAlOn()){const d=vrAlD(s);if(d>=0)return vrSplitWiden(s,vrAlVal(d,'w'));}\n `);
hook('widthSeg', '/*cc:widthSeg*/', `if(vrAlOn())sw=vrAlOrig(s);\n `);
hook('widthFind', 'vrFindSeg(vrCcOn()?vrCcOrig(s):s)', 'vrFindSeg(vrCcOn()?vrCcOrig(s):vrAlOn()?vrAlOrig(s):s)', 'replace');
hook('build', '/*cc:build*/', 'if(trackIndex===3)vrAlBuild();\n ');

/* ---- planners keep the original set pieces, then add the new ones ---- */
hook('stuntL', '/*cc:stuntL*/const L=vrCcOn()?VR_CC_BASE:track.length;', 'const L=vrCcOn()?VR_CC_BASE:vrAlOn()?VR_AL_A:track.length;', 'replace');
hook('stuntAdd', '/*cc:stuntAdd*/', 'if(vrAlOn())vrAlPlanStunts();\n ');
hook('split', '/*cc:split*/if(vrCcOn())vrCcPlanSplit();\n const L=vrCcOn()?VR_CC_BASE:track.length;', '/*cc:split*/if(vrCcOn())vrCcPlanSplit();\n if(vrAlOn())vrAlPlanSplit();\n const L=vrCcOn()?VR_CC_BASE:vrAlOn()?VR_AL_A:track.length;', 'replace');
hook('tunnel', '/*cc:tunnel*/const L=vrCcOn()?VR_CC_BASE:track.length;', 'const L=vrCcOn()?VR_CC_BASE:vrAlOn()?VR_AL_A:track.length;', 'replace');
hook('bridge', '/*cc:bridge*/const L=vrCcOn()?VR_CC_A+125:track.length;', 'const L=vrCcOn()?VR_CC_A+125:vrAlOn()?VR_AL_A-60:track.length;', 'replace');
hook('gearL', '/*cc:gearL*/const L=vrCcOn()?VR_CC_BASE-320:track.length;', 'const L=vrCcOn()?VR_CC_BASE-320:vrAlOn()?VR_AL_A-60:track.length;', 'replace');
hook('gearAdd', '/*cc:gearAdd*/', 'if(vrAlOn())vrAlPlanGear();\n ');

/* ---- Alpine builder: the original valley makes way for the new road ---- */
/** like hook(), but the anchor only has to be unique inside alpineBuild() */
const inAlpine = (id, anchor, code, mode = 'before') => {
  const mark = `/*al:${id}*/`;
  if (html.includes(mark)) return;
  const a = html.indexOf('function alpineBuild(){'), b = html.indexOf('\n}\n', a) + 3;
  const parts = html.slice(a, b).split(anchor);
  if (parts.length !== 2) throw new Error(`${id}: expected 1 match in alpineBuild, found ${parts.length - 1}`);
  const next = mode === 'before' ? mark + code + anchor : mode === 'after' ? anchor + mark + code : mark + code;
  html = html.slice(0, a) + parts.join(next) + html.slice(b);
};
hook('env', 'function alpineBuild(){\n', ' const vrAlEnv=world.children.length;\n', 'after');
inAlpine('bed', 'bed.rotation.x=-PI/2;\n const fly=vrCompiled.sFly;\n', ' if(vrAlOn())VR_AL.bed=bed;\n', 'after');
inAlpine('carve', 'p.y=lerp(p.y,tide-1,vrSmoothstep((d-68)/27));return p;', 'p.y=lerp(p.y,tide-1,vrSmoothstep((d-68)/27));p.y=vrAlCarve(p.x,p.z,p.y);return p;', 'replace');
inAlpine('drift', 'if(j&&s>start){const a=k-n-1', 'if(j&&s>start&&!vrAlIn(s)&&!vrAlIn(s-4)){const a=k-n-1', 'replace');
inAlpine('fill', 'const k=row+j;if(row&&j)idx.push(', 'const k=row+j;if(row&&j&&!vrAlIn(s)&&!vrAlIn(s-4))idx.push(', 'replace');
inAlpine('lodges', 'if(!vrClearOfRoad(p.x,p.z,12)||vrBridgeAt(s)', 'if(vrAlIn(s)||!vrClearOfRoad(p.x,p.z,12)||vrBridgeAt(s)', 'replace');
inAlpine('props', '    const zone=vrZoneAt(s),near=abs(s-fly)<96;\n', '    if(vrAlIn(s))continue;\n');
inAlpine('world', ' instances(cube,trim,poles);\n', ' if(vrAlOn()){vrAlBuildWorld(vrAlEnv);camera.far=3800;camera.updateProjectionMatrix();}\n');

/* ---- mechanics ---- */
hook('nitro', ' player.boost=canBoostNow;\n', ' if(trackIndex===3)vrAlNitro(boostPressed,dt);\n', 'after');
hook('takeoff', '/*cc:barrelGo*/', 'if(vrAlOn()){vrAlBarrelLaunch(prevS,vf);vrAlTakeoff(vrAlWasAir,driftInput,dir);}\n ');
hook('wasAir', ' /* --- Mega launch ramps --- */\n', ' const vrAlWasAir=player.air;\n');
hook('flat', '  if(player.air&&!player.fall&&player.airH<=0){\n   player.airH=0;\n   player.air=false;', '  if(trackIndex===3)vrAlAir(dt);\n');
hook('landed', ' vrRunStats.bestAir=Math.max(vrRunStats.bestAir||0,t);\n', ' vrAlLanded(rolls,spins);\n', 'after');
hook('barrelZone', 'if(zoneNow&&zoneNow.kind!=="ramp"){', 'if(zoneNow&&zoneNow.kind!=="ramp"&&!(trackIndex===3&&zoneNow.kind==="barrel")){', 'replace');
hook('aiAir', "a.airH=z.kind==='barrel'?2.2:", "a.airH=z.kind==='barrel'?2.2:", 'replace');
hook('after', '   physics(fixedStep);', '   physics(fixedStep);vrAlAfter(fixedStep);', 'replace');
hook('afterQA', "{physics(fixedStep);accumulator-=fixedStep;}", "{physics(fixedStep);vrAlAfter(fixedStep);accumulator-=fixedStep;}", 'replace');
hook('glide', '  else updateModels(renderAlpha);\n  updateCamera(dt);\n', '  else updateModels(renderAlpha);\n  updateCamera(dt);\n  vrAlGlidePose();\n', 'replace');

hook('restart', ' driftHits=0;for(const g of driftZones)g.hit=false;\n', ' vrAlReset();\n', 'after');

/* ---- runtime, HUD names, records, menu copy ---- */
hook('tick', '/*cc:tick*/', 'if(trackIndex===3)vrAlUpdate(dt>0?dt:0);\n ');
hook('name', '/*cc:name*/', 'if(vrAlIn(s))return vrAlZoneName(s);\n ');
hook('record', '+(trackIndex===2?"-v2":"")', '+(trackIndex===2?"-v2":"")+(trackIndex===3?"-v2":"")', 'replace');
hook('desc', '"description": "Snow-capped peaks · Pine forests · Wind farms"', '"description": "Snow-capped peaks · Glacier Heart underworld · Matterhorn summit"', 'replace');

if (crlf) html = html.replaceAll('\n', '\r\n');
fs.writeFileSync(file, html);
console.log('Alpine Ascension expansion applied.');
