// Injects tools/snippets/worldtour-expansion.js into public/engine.html and wires
// the Circuit 06 hooks. Safe to re-run: the snippet block is replaced in place
// and already-applied hooks are skipped.
import fs from 'node:fs';

const file = new URL('../public/engine.html', import.meta.url);
let html = fs.readFileSync(file, 'utf8');
const crlf = html.includes('\r\n');
if (crlf) html = html.replaceAll('\r\n', '\n');

const BEGIN = '/* VR_GM_BEGIN */\n', END = '/* VR_GM_END */\n';
const snippet = BEGIN + fs.readFileSync(new URL('./snippets/worldtour-expansion.js', import.meta.url), 'utf8').replaceAll('\r\n', '\n') + END;
if (html.includes(BEGIN)) {
  html = html.slice(0, html.indexOf(BEGIN)) + snippet + html.slice(html.indexOf(END) + END.length);
} else {
  const at = html.indexOf('function vrCompileTrack(){');
  html = html.slice(0, at) + snippet + html.slice(at);
}

/** Replace a unique anchor (must occur exactly once). */
const hook = (id, anchor, code, mode = 'before') => {
  const mark = `/*gm:${id}*/`;
  if (html.includes(mark)) return;
  const parts = html.split(anchor);
  if (parts.length !== 2) throw new Error(`${id}: expected 1 match, found ${parts.length - 1}`);
  const next = mode === 'before' ? mark + code + anchor : mode === 'after' ? anchor + mark + code : mark + code;
  html = parts.join(next);
};

/* ---- route: compile, accessors, sample tables ---- */
hook('compile', 'function vrCompileTrack(){\n', ' if(trackIndex===5){track.length=VR_GM_BASE;VR_GM=null;}\n', 'after');
for (const [id, anchor, key] of [['heading', '/*md:heading*/', 'h'], ['elevation', '/*md:elevation*/', 'y'], ['curvature', '/*md:curvature*/', 'k'], ['grade', '/*md:grade*/', 'g'], ['bank', '/*md:bank*/', 'b']]) {
  hook(id, anchor, `if(vrGmOn()){const d=vrGmD(s);if(d>=0)return vrGmVal(d,'${key}');s=vrGmOrig(s);}\n `);
}
hook('width', '/*md:width*/', `if(vrGmOn()){const d=vrGmD(s);if(d>=0)return vrSplitWiden(s,vrGmVal(d,'w'));}\n `);
hook('widthFind', 'vrAlOn()?vrAlOrig(s):vrMdOn()?vrMdOrig(s):s);', 'vrAlOn()?vrAlOrig(s):vrMdOn()?vrMdOrig(s):vrGmOn()?vrGmOrig(s):s);', 'replace');
hook('widthSeg', '/*md:widthSeg*/', `if(vrGmOn())sw=vrGmOrig(s);\n `);
hook('build', '/*md:build*/', 'if(trackIndex===5&&!vrGmLegacy)vrGmBuild();\n ');
hook('pin', ' // Bake lofted inversions / ramps into the 1m centreline.\n', ' vrGmPin();\n');
hook('samples', ' buildSamples();\n camera.far=trackIndex===0?7000:1500;', ' if(trackIndex===5)vrGmBuildSamples();else{VR_GM=null;vrGm=null;buildSamples();}\n camera.far=trackIndex===0?7000:1500;', 'replace');

/* ---- planners: the original lap keeps its own set pieces, then add new ones ---- */
hook('stuntL', 'vrAlOn()?VR_AL_A:vrMdOn()?VR_MD_BASE:track.length;\n\n let picks=[];', 'vrAlOn()?VR_AL_A:vrMdOn()?VR_MD_BASE:trackIndex===5?VR_GM_BASE:track.length;\n\n let picks=[];', 'replace');
hook('stuntAdd', '/*md:stuntAdd*/', 'if(vrGmOn())vrGmPlanStunts();\n ');
hook('splitL', 'const L=vrCcOn()?VR_CC_BASE:vrAlOn()?VR_AL_A:vrMdOn()?VR_MD_BASE:track.length;\n\n let corner=null;', 'const L=vrCcOn()?VR_CC_BASE:vrAlOn()?VR_AL_A:vrMdOn()?VR_MD_BASE:trackIndex===5?VR_GM_BASE:track.length;\n\n let corner=null;', 'replace');
hook('tunnelL', '/*md:tunnel*/const L=vrCcOn()?VR_CC_BASE:vrAlOn()?VR_AL_A:vrMdOn()?VR_MD_BASE:track.length;', 'const L=vrCcOn()?VR_CC_BASE:vrAlOn()?VR_AL_A:vrMdOn()?VR_MD_BASE:trackIndex===5?VR_GM_BASE:track.length;', 'replace');
hook('bridgeL', '/*md:bridge*/const L=vrCcOn()?VR_CC_A+125:vrAlOn()?VR_AL_A-60:vrMdOn()?VR_MD_BASE:track.length;', 'const L=vrCcOn()?VR_CC_A+125:vrAlOn()?VR_AL_A-60:vrMdOn()?VR_MD_BASE:trackIndex===5?VR_GM_BASE:track.length;', 'replace');
hook('gearL', '/*md:gearL*/const L=vrCcOn()?VR_CC_BASE-320:vrAlOn()?VR_AL_A-60:vrMdOn()?VR_MD_BASE:track.length;', 'const L=vrCcOn()?VR_CC_BASE-320:vrAlOn()?VR_AL_A-60:vrMdOn()?VR_MD_BASE:trackIndex===5?VR_GM_BASE-160:track.length;', 'replace');
hook('gearAdd', '/*md:gearAdd*/', 'if(vrGmOn())vrGmPlanGear();\n ');

/* ---- environment: original biomes from original tables, then the district ---- */
hook('env', 'function midnightBuild(){\n', ' if(trackIndex===5&&VR_GM&&!vrGmLegacy){vrGmBuildEnv();return;}\n', 'after');
hook('slab', 'return [{x:-w,h:-.08},{x:-w,h:-.94},{x:w,h:-.94},{x:w,h:-.08}]},()=>true,slab,4);', 'return [{x:-w,h:-.08},{x:-w,h:-.94},{x:w,h:-.94},{x:w,h:-.08}]},i=>{const q=i*track.length/sampleCount;return!(vrGmLegacy&&q>VR_GM_A-4&&q<VR_GM_B);},slab,4);', 'replace');
hook('gearSkip', 'vrBuildTunnels();vrBuildTrackGear();\n /*md:world*/', 'vrBuildTunnels();if(!vrGmLegacy)vrBuildTrackGear();\n /*md:world*/', 'replace');
hook('biome', ' const f=mod(s,track.length)/track.length;\n if(f<.24)return 4;', ' const f=vrGmOn()?vrGmOrig(s)/VR_GM_BASE:mod(s,track.length)/track.length;\n if(f<.24)return 4;', 'replace');
hook('sky', " const s=mod(state==='preview'?preview.s||0:renderPlayer.s||0,track.length);\n  const coast=", " let s=mod(state==='preview'?preview.s||0:renderPlayer.s||0,track.length);\n  if(vrGmOn())s=vrGmIn(s)?1900:vrGmOrig(s);\n  const coast=", 'replace');
hook('sector', 'const f=vrMdOn()?vrMdOrig(s)/VR_MD_BASE:', 'const f=vrGmOn()?vrGmOrig(s)/VR_GM_BASE:vrMdOn()?vrMdOrig(s)/VR_MD_BASE:', 'replace');
hook('name', '/*md:name*/', 'if(vrGmIn(s))return vrGmZoneName(s);\n ');
hook('fog', '/*md:fog*/', 'vrGmFog();\n ');

/* ---- Asphalt-style mechanics on Circuit 06 ---- */
hook('nitro', ' if(trackIndex===3||trackIndex===4)vrAlNitro(boostPressed,dt);', ' if(trackIndex===3||trackIndex===4||trackIndex===5)vrAlNitro(boostPressed,dt);', 'replace');
hook('takeoff', '/*md:takeoff*/', 'if(trackIndex===5){vrGmBarrelLaunch(prevS,vf);vrAlTakeoff(vrAlWasAir,driftInput,dir);}\n ');
hook('flat', '  if(trackIndex===3||trackIndex===4)vrAlAir(dt);', '  if(trackIndex===3||trackIndex===4||trackIndex===5)vrAlAir(dt);', 'replace');
hook('landed', ' if((trackIndex!==3&&trackIndex!==4)||!(rolls||spins))return;', ' if((trackIndex!==3&&trackIndex!==4&&trackIndex!==5)||!(rolls||spins))return;', 'replace');
hook('barrelZone', '!((trackIndex===3||trackIndex===4)&&zoneNow.kind==="barrel")', '!((trackIndex===3||trackIndex===4||trackIndex===5)&&zoneNow.kind==="barrel")', 'replace');
hook('after', 'physics(fixedStep);vrAlAfter(fixedStep);vrMdAfter(fixedStep);\n', 'physics(fixedStep);vrAlAfter(fixedStep);vrMdAfter(fixedStep);vrGmAfter(fixedStep);\n', 'replace');
if (!html.includes('/*gm:afterQA*/')) html = html.replace('{physics(fixedStep);vrAlAfter(fixedStep);vrMdAfter(fixedStep);accumulator-=fixedStep;}', '/*gm:afterQA*/{physics(fixedStep);vrAlAfter(fixedStep);vrMdAfter(fixedStep);vrGmAfter(fixedStep);accumulator-=fixedStep;}');
hook('pose', '  vrMdPose();\n', '  vrGmPose();\n', 'after');
hook('restart', '/*md:restart*/ vrMdReset();\n', ' vrGmReset();\n', 'after');

/* ---- runtime, records, menu copy ---- */
hook('tick', '/*md:tick*/', 'if(trackIndex===5)vrGmUpdate(dt>0?dt:0);\n ');
hook('record', '+(trackIndex===3?"-v2":"")', '+(trackIndex===3?"-v2":"")+(trackIndex===5?"-v2":"")', 'replace');

hook('desc', '"description": "City · Coast · Canyon · Alpine forest"', '"description": "City · Coast · Canyon · Alpine · Golden Meridian drydock, metro and skyway"', 'replace');

if (crlf) html = html.replaceAll('\n', '\r\n');
fs.writeFileSync(file, html);
console.log('Golden Meridian expansion applied.');
