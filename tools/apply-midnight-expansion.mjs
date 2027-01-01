// Injects tools/snippets/midnight-expansion.js into public/engine.html and wires
// the Circuit 05 hooks. Safe to re-run: the snippet block is replaced in place
// and already-applied hooks are skipped.
import fs from 'node:fs';

const file = new URL('../public/engine.html', import.meta.url);
let html = fs.readFileSync(file, 'utf8');
const crlf = html.includes('\r\n');
if (crlf) html = html.replaceAll('\r\n', '\n');

const BEGIN = '/* VR_MD_BEGIN */\n', END = '/* VR_MD_END */\n';
const snippet = BEGIN + fs.readFileSync(new URL('./snippets/midnight-expansion.js', import.meta.url), 'utf8').replaceAll('\r\n', '\n') + END;
if (html.includes(BEGIN)) {
  html = html.slice(0, html.indexOf(BEGIN)) + snippet + html.slice(html.indexOf(END) + END.length);
} else {
  const at = html.indexOf('function vrCompileTrack(){');
  html = html.slice(0, at) + snippet + html.slice(at);
}

/** mode: 'before' | 'after' | 'replace' relative to a unique anchor */
const hook = (id, anchor, code, mode = 'before') => {
  const mark = `/*md:${id}*/`;
  if (html.includes(mark)) return;
  const parts = html.split(anchor);
  if (parts.length !== 2) throw new Error(`${id}: expected 1 match, found ${parts.length - 1}`);
  const next = mode === 'before' ? mark + code + anchor : mode === 'after' ? anchor + mark + code : mark + code;
  html = parts.join(next);
};

/* ---- route: compile + accessors ---- */
hook('compile', 'function vrCompileTrack(){\n', ' VR_MD=null;vrMd=null;\n if(trackIndex===4)track.length=VR_MD_BASE;\n', 'after');
for (const [id, anchor, key] of [['heading', '/*al:heading*/', 'h'], ['elevation', '/*al:elevation*/', 'y'], ['curvature', '/*al:curvature*/', 'k'], ['grade', '/*al:grade*/', 'g'], ['bank', '/*al:bank*/', 'b']]) {
  hook(id, anchor, `if(vrMdOn()){const d=vrMdD(s);if(d>=0)return vrMdVal(d,'${key}');s=vrMdOrig(s);}\n `);
}
hook('width', '/*al:width*/', `if(vrMdOn()){const d=vrMdD(s);if(d>=0)return vrSplitWiden(s,vrMdVal(d,'w'));}\n `);
hook('widthFind', 'vrAlOn()?vrAlOrig(s):s);', 'vrAlOn()?vrAlOrig(s):vrMdOn()?vrMdOrig(s):s);', 'replace');
hook('widthSeg', '/*al:widthSeg*/', `if(vrMdOn())sw=vrMdOrig(s);\n `);
hook('build', '/*al:build*/', 'if(trackIndex===4)vrMdBuild();\n ');

/* ---- planners: the original lap keeps its own set pieces, then add new ones ---- */
hook('stuntL', 'vrAlOn()?VR_AL_A:track.length;\n\n let picks=[];', 'vrAlOn()?VR_AL_A:vrMdOn()?VR_MD_BASE:track.length;\n\n let picks=[];', 'replace');
hook('stuntAdd', '/*al:stuntAdd*/', 'if(vrMdOn())vrMdPlanStunts();\n ');
hook('split', ' if(vrAlOn())vrAlPlanSplit();\n const L=vrCcOn()?VR_CC_BASE:vrAlOn()?VR_AL_A:track.length;', ' if(vrAlOn())vrAlPlanSplit();\n if(vrMdOn())vrMdPlanSplit();\n const L=vrCcOn()?VR_CC_BASE:vrAlOn()?VR_AL_A:vrMdOn()?VR_MD_BASE:track.length;', 'replace');
hook('tunnel', '/*al:tunnel*/const L=vrCcOn()?VR_CC_BASE:vrAlOn()?VR_AL_A:track.length;', 'const L=vrCcOn()?VR_CC_BASE:vrAlOn()?VR_AL_A:vrMdOn()?VR_MD_BASE:track.length;', 'replace');
hook('bridge', '/*al:bridge*/const L=vrCcOn()?VR_CC_A+125:vrAlOn()?VR_AL_A-60:track.length;', 'const L=vrCcOn()?VR_CC_A+125:vrAlOn()?VR_AL_A-60:vrMdOn()?VR_MD_BASE:track.length;', 'replace');
hook('gearL', '/*al:gearL*/const L=vrCcOn()?VR_CC_BASE-320:vrAlOn()?VR_AL_A-60:track.length;', 'const L=vrCcOn()?VR_CC_BASE-320:vrAlOn()?VR_AL_A-60:vrMdOn()?VR_MD_BASE:track.length;', 'replace');
hook('gearAdd', '/*al:gearAdd*/', 'if(vrMdOn())vrMdPlanGear();\n ');

/* ---- original Midnight builder: make room for the new district ---- */
hook('floor', 'floorY=min(floorY,p.y-13);\n  corridor.push(', 'if(!vrMdIn(s))floorY=min(floorY,p.y-13);\n  corridor.push(', 'replace');
hook('ground', 'if(!tourCity){const floor=addMesh(', 'if(vrMdOn())vrMdGround(floorY,mapBounds.x,mapBounds.z);else ', 'before');
hook('reserve', ' function reserve(x,z,yaw,w,d){\n', '  if(vrMdInPit(x,z,Math.hypot(w,d)*.5))return false;\n', 'after');
hook('towers', 'const center=vrBasePointAt(s),offset=side*(roadHalfWidth(s)+w*.5+5.5+row*34', 'if(vrMdIn(s))continue;\n   ');
hook('posts', '  if(vrZoneAt(s)||vrTunnelAt(s)||vrBridgeAt(s))continue;\n  const w=roadHalfWidth(s);\n  for(const side of [-1,1]){\n   const p=point(s,side*(w+1.38),0)', '  if(vrMdIn(s))continue;\n');
hook('world', 'basicMap(chevron),arrows);\n WTnightLights();makeRain();vrBuildTunnels();vrBuildTrackGear();\n', 'basicMap(chevron),arrows);\n WTnightLights();makeRain();vrBuildTunnels();vrBuildTrackGear();\n /*md:world*/if(vrMdOn()){vrMdBuildWorld();camera.far=3400;camera.updateProjectionMatrix();}\n', 'replace');

hook('sector', 'const f=mod(s,trackIndex===0?4000:track.length)/(trackIndex===0?4000:track.length);', 'const f=vrMdOn()?vrMdOrig(s)/VR_MD_BASE:mod(s,trackIndex===0?4000:track.length)/(trackIndex===0?4000:track.length);', 'replace');

/* ---- mechanics ---- */
hook('nitro', ' if(trackIndex===3)vrAlNitro(boostPressed,dt);', ' if(trackIndex===3||trackIndex===4)vrAlNitro(boostPressed,dt);', 'replace');
hook('takeoff', '/*al:takeoff*/', 'if(vrMdOn()){vrMdBarrelLaunch(prevS,vf);vrAlTakeoff(vrAlWasAir,driftInput,dir);}\n ');
hook('flat', '  if(trackIndex===3)vrAlAir(dt);', '  if(trackIndex===3||trackIndex===4)vrAlAir(dt);', 'replace');
hook('landed', ' if(trackIndex!==3||!(rolls||spins))return;', ' if((trackIndex!==3&&trackIndex!==4)||!(rolls||spins))return;', 'replace');
hook('barrelZone', '!(trackIndex===3&&zoneNow.kind==="barrel")', '!((trackIndex===3||trackIndex===4)&&zoneNow.kind==="barrel")', 'replace');
hook('after', 'physics(fixedStep);vrAlAfter(fixedStep);\n', 'physics(fixedStep);vrAlAfter(fixedStep);vrMdAfter(fixedStep);\n', 'replace');
if (!html.includes('/*md:afterQA*/')) html = html.replace('{physics(fixedStep);vrAlAfter(fixedStep);accumulator-=fixedStep;}', '/*md:afterQA*/{physics(fixedStep);vrAlAfter(fixedStep);vrMdAfter(fixedStep);accumulator-=fixedStep;}');
hook('pose', '  vrAlGlidePose();\n', '  vrMdPose();\n', 'after');
hook('restart', '/*al:restart*/ vrAlReset();\n', ' vrMdReset();\n', 'after');

/* ---- runtime, HUD names, fog, records, menu copy ---- */
hook('tick', '/*al:tick*/', 'if(trackIndex===4)vrMdUpdate(dt>0?dt:0);\n ');
hook('name', '/*al:name*/', 'if(vrMdIn(s))return vrMdZoneName(s);\n ');
hook('fog', '/*cc:fog*/', 'if(vrMdOn()&&scene.fog)scene.fog.density*=state!==\'garage\'&&player&&vrMdIn(player.s)?.42:.8;\n ');
hook('record', '+(trackIndex===3?"-v2":"")', '+(trackIndex===3?"-v2":"")+(trackIndex===4?"-v2":"")', 'replace');
hook('desc', '"description": "Rain · Illuminated towers · Neon tunnels"', '"description": "Rain · Storm-drain undercity · Stacked expressways · Stormcrown rooftops"', 'replace');

if (crlf) html = html.replaceAll('\n', '\r\n');
fs.writeFileSync(file, html);
console.log('Blackout Protocol expansion applied.');
