// Splices art/sakura-tenku.js into public/engine.html and wires its hooks.
// Safe to re-run: the module block is replaced and each hook is applied once.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const file = path.join(root, 'public/engine.html');
let src = fs.readFileSync(file, 'utf8');
const module_ = fs.readFileSync(path.join(root, 'art/sakura-tenku.js'), 'utf8').replace(/\r\n/g, '\n').trim();
const eol = src.includes('\r\n') ? '\r\n' : '\n';
src = src.replace(/\r\n/g, '\n');

const block = /\/\* VR_TK_BEGIN \*\/[\s\S]*?\/\* VR_TK_END \*\//;
if (block.test(src)) {
  src = src.replace(block, () => module_);
} else {
  src = src.replace('function vrCompileTrack(){', () => module_ + '\nfunction vrCompileTrack(){');

  const edit = (label, from, to, count = 1) => {
    const parts = src.split(from);
    if (parts.length - 1 !== count) throw new Error(`${label}: expected ${count}, found ${parts.length - 1}`);
    src = parts.join(to);
  };
  const before = (label, anchor, code) => edit(label, anchor, code + anchor);
  const after = (label, anchor, code) => edit(label, anchor, anchor + code);

  after('compile', 'function vrCompileTrack(){\n', ' if(trackIndex===6){track.length=VR_TK_BASE;VR_TK=null;vrTk=null;}\n');
  after('build', '/*gm:build*/if(trackIndex===5&&!vrGmLegacy)vrGmBuild();\n', ' if(trackIndex===6&&!vrTkLegacy)vrTkBuild();\n');
  after('pin', '/*gm:pin*/ vrGmPin();\n', ' vrTkPin();\n');

  for (const [tag, key] of [['heading', 'h'], ['elevation', 'y'], ['curvature', 'k'], ['grade', 'g'], ['bank', 'b']])
    before(tag, `/*gm:${tag}*/`, `if(vrTkOn()){const d=vrTkD(s);if(d>=0)return vrTkVal(d,'${key}');s=vrTkOrig(s);}\n `);
  before('width', '/*gm:width*/', "if(vrTkOn()){const d=vrTkD(s);if(d>=0)return vrSplitWiden(s,vrTkVal(d,'w'));}\n ");
  edit('widthFind', 'vrGmOn()?vrGmOrig(s):s);', 'vrGmOn()?vrGmOrig(s):vrTkOn()?vrTkOrig(s):s);');
  after('widthSeg', '/*gm:widthSeg*/if(vrGmOn())sw=vrGmOrig(s);\n', ' if(vrTkOn())sw=vrTkOrig(s);\n');

  // Planners keep working on the original 5.16 km survey.
  edit('plannerL', 'trackIndex===5?VR_GM_BASE:track.length', 'trackIndex===5?VR_GM_BASE:trackIndex===6?VR_TK_BASE:track.length', 4);
  edit('gearL', 'trackIndex===5?VR_GM_BASE-160:track.length', 'trackIndex===5?VR_GM_BASE-160:trackIndex===6?VR_TK_A:track.length');
  after('stuntAdd', '/*gm:stuntAdd*/if(vrGmOn())vrGmPlanStunts();\n', ' if(vrTkOn())vrTkPlanStunts();\n');
  after('tick', '/*gm:tick*/if(trackIndex===5)vrGmUpdate(dt>0?dt:0);\n', ' if(trackIndex===6)vrTkUpdate(dt>0?dt:0);\n');
  after('name', '/*gm:name*/if(vrGmIn(s))return vrGmZoneName(s);\n', ' if(vrTkIn(s))return vrTkZoneName(s);\n');
  edit('sector', 'mod(s,track.length)/track.length*4\n', '(vrTkOn()?vrTkOrig(s)/VR_TK_BASE:mod(s,track.length)/track.length)*4\n');
  after('fog', '/*gm:fog*/vrGmFog();\n', ' vrTkFog();\n');
  edit('env', 'if(trackIndex===6){sakuraBuild();tourChunks();', 'if(trackIndex===6){if(VR_TK&&!vrTkLegacy)vrTkBuildEnv();else{sakuraBuild();tourChunks();}');
  edit('samples', '/*gm:samples*/ if(trackIndex===5)vrGmBuildSamples();else{', '/*gm:samples*/ if(trackIndex===6)vrTkBuildSamples();else if(trackIndex===5)vrGmBuildSamples();else{');
  after('gear', '/*gm:gearAdd*/if(vrGmOn())vrGmPlanGear();\n', ' if(vrTkOn())vrTkPlanGear();\n');
  after('restart', '/*gm:restart*/ vrGmReset();\n', ' vrTkReset();\n');
  edit('record', '/*md:record*//*gm:record*/', '/*md:record*//*gm:record*/+(trackIndex===6?"-tenku":"")');

  // Asphalt-style mechanics: shockwave nitro, flat spin, barrel rolls, landings.
  edit('nitro', 'if(trackIndex===3||trackIndex===4||trackIndex===5)vrAlNitro(', 'if(trackIndex===3||trackIndex===4||trackIndex===5||trackIndex===6)vrAlNitro(');
  edit('barrelZone', '!((trackIndex===3||trackIndex===4||trackIndex===5)&&zoneNow.kind==="barrel")', '!((trackIndex===3||trackIndex===4||trackIndex===5||trackIndex===6)&&zoneNow.kind==="barrel")');
  after('takeoff', '/*gm:takeoff*/if(trackIndex===5){vrGmBarrelLaunch(prevS,vf);vrAlTakeoff(vrAlWasAir,driftInput,dir);}\n', ' if(vrTkOn()){vrTkBarrelLaunch(prevS,vf);vrAlTakeoff(vrAlWasAir,driftInput,dir);}\n');
  edit('flat', 'if(trackIndex===3||trackIndex===4||trackIndex===5)vrAlAir(dt);', 'if(trackIndex===3||trackIndex===4||trackIndex===5||trackIndex===6)vrAlAir(dt);');
  edit('landed', 'if((trackIndex!==3&&trackIndex!==4&&trackIndex!==5)||!(rolls||spins))return;', 'if((trackIndex!==3&&trackIndex!==4&&trackIndex!==5&&trackIndex!==6)||!(rolls||spins))return;');

  edit('after', 'vrGmAfter(fixedStep);', 'vrGmAfter(fixedStep);vrTkAfter(fixedStep);', 2);
  after('pose', '/*gm:pose*/  vrGmPose();\n', '  vrTkPose();\n');
  edit('desc', 'description:"Blossom avenue · Mountain shrine",', 'description:"Blossom avenue · Lantern caverns · World Tree · Tenku sky shrines",');
}
fs.writeFileSync(file, src.replace(/\n/g, eol));
console.log('Tenku Protocol applied.');
