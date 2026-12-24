// Idempotent integration patcher for the Volt Rush Ultimate Fall & Crash Engine (v7).
// Reads tools/crash_src/*.js in order, injects into public/engine.html and replaces legacy fall functions & hooks.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const enginePath = path.join(ROOT, 'public', 'engine.html');
let src = fs.readFileSync(enginePath, 'utf8');

function fail(msg) { console.error('PATCH ERROR:', msg); process.exit(1); }
function replaceOnce(hay, needle, rep, label, alreadyCheck) {
  if (alreadyCheck && hay.includes(alreadyCheck)) return hay;
  const i = hay.indexOf(needle);
  if (i < 0) fail(`anchor not found: ${label || needle.slice(0, 80)}`);
  if (hay.indexOf(needle, i + needle.length) >= 0 && !label?.allowMulti) fail(`anchor not unique: ${label || needle.slice(0, 80)}`);
  return hay.slice(0, i) + rep + hay.slice(i + needle.length);
}

// Skip strings/comments while matching delimiters
function findMatching(hay, startIdx, openCh, closeCh) {
  let depth = 0, i = startIdx, n = hay.length;
  while (i < n) {
    const ch = hay[i], nx = hay[i + 1];
    if (ch === '/' && nx === '/') { i += 2; while (i < n && hay[i] !== '\n') i++; continue; }
    if (ch === '/' && nx === '*') { i += 2; while (i < n && !(hay[i] === '*' && hay[i + 1] === '/')) i++; i += 2; continue; }
    if (ch === "'" || ch === '"') {
      i++;
      while (i < n && hay[i] !== ch) { if (hay[i] === '\\') i++; i++; }
      i++; continue;
    }
    if (ch === '`') {
      i++;
      while (i < n && hay[i] !== '`') {
        if (hay[i] === '\\') { i += 2; continue; }
        if (hay[i] === '$' && hay[i + 1] === '{') { i += 2; i = findMatching(hay, i - 1, '{', '}'); continue; }
        i++;
      }
      i++; continue;
    }
    if (ch === openCh) depth++;
    else if (ch === closeCh) { depth--; if (depth === 0) return i; }
    i++;
  }
  fail(`unmatched ${openCh}${closeCh} at ${startIdx}`);
}

function replaceFunction(hay, name, newFnText) {
  const sig = `function ${name}(`;
  const s = hay.indexOf(sig);
  if (s < 0) fail(`function ${name} not found`);
  const braceStart = hay.indexOf('{', s);
  const end = findMatching(hay, braceStart, '{', '}');
  return hay.slice(0, s) + newFnText + hay.slice(end + 1);
}

// 0. Strip previous injected block if re-applying
const mA = src.indexOf('/* VR_ULTIMATE_ENGINE_START */');
if (mA >= 0) {
  const mB = src.indexOf('/* VR_ULTIMATE_ENGINE_END */', mA);
  if (mB < 0) fail('unterminated previous block');
  src = src.slice(0, mA) + src.slice(mB + '/* VR_ULTIMATE_ENGINE_END */'.length);
}

// 1. Strict water plane classification in vrBuildFallIndex
src = replaceOnce(src,
  `const isWater=!isCloud&&(mat.type==='ShaderMaterial'||mat.color&&((mat.color.b>mat.color.r*1.4)&&mat.color.g<0.45));`,
  `const _pnm=((o.name||'')+' '+(mat.name||'')).toLowerCase();
   const _roadRefY=(typeof point==='function'?point(player.s,0,0).y:0);
   const _waterNamed=/water|ocean|sea|bay|lake|river/.test(_pnm);
   const _blueWater=!!(mat.color&&mat.color.b>mat.color.r*1.45&&mat.color.g>mat.color.r*1.1&&(mat.roughness===undefined||mat.roughness<0.42));
   const _bayU=mat.uniforms&&(mat.uniforms.deepColor||mat.uniforms.waterColor)&&mat.uniforms.time;
   const _bayCol=_bayU&&mat.uniforms.deepColor&&mat.uniforms.deepColor.value?mat.uniforms.deepColor.value:null;
   const _bayShader=!!(_bayU&&(!_bayCol||_bayCol.b>=_bayCol.r*1.02));
   const isWater=!isCloud&&(_waterNamed||_bayShader||(_blueWater&&wy<_roadRefY-2));`,
  'water classifier', 'const _pnm=((o.name||');

// 2. Realistic bridge-lip angular departure rates & Ultimate hooks in vrStartFallSim
src = replaceOnce(src,
  `const pitchRate=-clamp(speed0/28,.55,2.2)*(1.5+Math.abs(player.pitch||0)*2);`,
  `const pitchRate=-clamp(speed0/32,.35,1.45)*(1.0+Math.abs(player.pitch||0)*1.2);`, 'pitchRate', 'const pitchRate=-clamp(speed0/32');
src = replaceOnce(src,
  `const rollRate=sideSign*(2.6+Math.min(4.2,Math.abs(latSpeed)*.16)+Math.min(2.4,speed0*.03));`,
  `const rollRate=sideSign*(1.15+Math.min(2.4,Math.abs(latSpeed)*.09)+Math.min(1.1,speed0*.014));`, 'rollRate', 'const rollRate=sideSign*(1.15+');
if (!src.includes('vrEnsureFallGroundMesh();') && !src.includes('vrUltEnsureTerrain();')) fail('vrEnsureFallGroundMesh call missing');
src = src.replace('vrEnsureFallGroundMesh();', 'vrUltEnsureTerrain();');
src = replaceOnce(src, `if(typeof vrCrBeginFall==='function')vrCrBeginFall();`, `if(typeof vrUltStartCrash==='function')vrUltStartCrash();`, 'crBeginFall hook', `if(typeof vrUltStartCrash==='function')vrUltStartCrash();`);
src = replaceOnce(src, 'world.userData.vrFallOBB=index;', 'if(typeof vrUltClassifyWaterPlanes===\'function\')vrUltClassifyWaterPlanes(index);\n world.userData.vrFallOBB=index;', 'fall index water hook', 'vrUltClassifyWaterPlanes(index)');
src = replaceOnce(src, `announce('CAR OVER THE EDGE!',.85,'#ff9d4d');}\n beep(150,.2,.12,'triangle');`, `announce('CAR OVER THE EDGE!',.85,'#ff9d4d');}`, 'remove legacy fall beep', `announce('CAR OVER THE EDGE!',.85,'#ff9d4d');}`);

// 3. Replace legacy fall functions with bridges to Ultimate engine
src = replaceOnce(src, 'landedKind:vrFallSim.landedKind,hitBuilding:vrFallSim.hitBuilding,', 'landedKind:vrFallSim.landedKind,maxImpactKind:vrFallSim.maxImpactKind||"",hitBuilding:vrFallSim.hitBuilding,', 'fallInfo maxImpactKind', 'maxImpactKind:vrFallSim.maxImpactKind');

src = replaceFunction(src, 'vrFallClassify', `function vrFallClassify(impactMs,upDot,absNy,water,onWall,absFwdDot=0){
 if(water)return 'water';
 if(onWall||absNy<0.38)return 'wall';
 if(impactMs<7)return 'light';
 if(upDot>0.88&&absFwdDot<0.47)return 'wheels';
 if(upDot<-0.30)return 'roof';
 if(absFwdDot>0.42)return 'nose';
 return 'belly';
}`);
src = replaceFunction(src, 'vrFallImpactEvent', `function vrFallImpactEvent(impact){vrUltImpactEvent(impact);}`);
src = replaceFunction(src, 'vrStepFallSim', `function vrStepFallSim(dt,inp){vrUltStepFall(dt,inp);}`);
src = replaceFunction(src, 'vrFallPlaceHero', `function vrFallPlaceHero(){vrUltPlaceHero();}`);
src = replaceFunction(src, 'vrFallCamera', `function vrFallCamera(dt){vrFallCameraUlt(dt);}`);
src = replaceFunction(src, 'vrFallReset', `function vrFallReset(){
 vrFallSim.active=false;vrFallSim.keepWreckCam=false;vrFallSim.phase='idle';
 if(typeof vrUltReset==='function')vrUltReset();
 if(typeof vrCrSetScrape==='function')vrCrSetScrape(0);
 if(hero&&hero.userData&&hero.userData.car){
  const c=hero.userData.car;
  if(vrFallSim.baseScale&&c.body)c.body.scale.copy(vrFallSim.baseScale);
  if(c.contact)c.contact.visible=true;
 }
 if(vrFallSim.hudEl)vrFallSim.hudEl.style.display='none';
 damage=0;const _dEl=$('damage');if(_dEl)_dEl.style.opacity=0;
 if(document.body)document.body.classList.remove('vrFallResult','vrFalling');
}`);

src = replaceFunction(src, 'vrFinishFallToResults', `function vrFinishFallToResults(){
 if(!vrFallSim.active)return;
 vrFallSim.active=false;
 vrFallSim.redFlash=0;damage=0;const _dEl=$('damage');if(_dEl)_dEl.style.opacity=0;
 vrFallSim.keepWreckCam=true;
 vrFallSim.phase='settled';
 if(vrFallSim.hudEl)vrFallSim.hudEl.style.display='none';
 player.v=0;player.u=0;player.vy=0;player.w=0;player.wreck=0;player.cooldown=2;
 player.airH=0;player.airRoll=0;player.airSpin=0;
 vrV15GapCause=vrV15GapCause||false;
 const _impKmh=vrFallSim.maxImpactKmh||Math.round(vrFallSim.maxSpeedMs*3.6);
 const _carUpY=new T.Vector3(0,1,0).applyQuaternion(vrFallSim.quat).y;
 const _overturned=_carUpY<0.22;
 if(_overturned)vrFallSim.landedKind='roof';
 vrFallSim.outcomeText=(vrFallSim.waterLanding?'Water splashdown':(_overturned?'Rolled over after crash':(vrFallSim.hitBuilding?'Crashed after obstacle impact':'Crashed off the track')))+' · '+_impKmh+' km/h impact';

 const impactKmh=_impKmh;
 const mk=vrFallSim.maxImpactKind||vrFallSim.landedKind||'belly';
 let label='HIGH-ENERGY IMPACT';
 if(vrFallSim.waterLanding)label='WATER SPLASHDOWN';
 else if(mk==='wall')label=(vrFallSim.hitBuilding?'STRUCTURAL WALL IMPACT':'BROADSIDE IMPACT');
 else if(_overturned||mk==='roof')label='ROOF CRUSH IMPACT';
 else if(mk==='nose')label='NOSE-DIVE IMPACT';
 else if(mk==='wheels'&&_carUpY>0.72)label='WHEELS-DOWN SUSPENSION IMPACT';
 else if(mk!=='wheels'&&_carUpY<=0.72)label='ROLLOVER IMPACT';
 else label='BROADSIDE IMPACT';
 vrFallSim.summary=label;
 vrFallSim.resultsHtml=
  (label+'<br>')+
  'IMPACT SPEED &nbsp; <b>'+impactKmh+' KM/H</b><br>'+
  'PEAK LOAD &nbsp; <b>'+(vrFallSim.maxG||Math.round(impactKmh*.35))+' G</b><br>'+
  'IMPACTS &nbsp; <b>'+Math.max(1,vrFallSim.impacts)+'</b><br>'+
  (vrFallSim.dropHeight>=3?('DROP HEIGHT &nbsp; <b>'+Math.round(vrFallSim.dropHeight)+' M</b><br>'):'')+
  'TOP SPEED &nbsp; <b>'+maxSpeed+' KM/H</b><br>'+
  '<b>NO REWARD · RACE ABANDONED</b>';

 if(typeof vrUltOnFinishResults==='function')vrUltOnFinishResults();
 announce(vrFallSim.waterLanding?'SPLASHDOWN':impactKmh>120?'TOTALED':'CRASHED',2.2,'#ff4d6d');
 finishRace('FELL');
 document.body.classList.remove('vrFalling');
 document.body.classList.add('vrFallResult');
}`);

// 4. Disable legacy vrStepFallVfx stepping inside lens/orbit (Ultimate handles all fall VFX)
// (Old vrFallCamera body was replaced entirely, so legacy vrStepFallVfx / vrCrStepVfx are no longer called by it.)

// 5. Upgrade createLens post-processing composite shader + uniforms
const uOld = `const uniforms={vignette:{value:1},image:{value:hdr.texture},glow:{value:bright.texture},zbuf:{value:hdr.depthTexture},pixel:{value:new T.Vector2()},rangeZ:{value:new T.Vector2()},velocity:{value:0}};`;
const uNew = `const uniforms={vignette:{value:1},image:{value:hdr.texture},glow:{value:bright.texture},zbuf:{value:hdr.depthTexture},pixel:{value:new T.Vector2()},rangeZ:{value:new T.Vector2()},velocity:{value:0},uCrashAmt:{value:0},uChromatic:{value:0},uShock:{value:new T.Vector3(0.5,0.5,0)},uShockStr:{value:0},uMotionVec:{value:new T.Vector2()},uDof:{value:0},uFocusDepth:{value:15},uAspect:{value:1.777},uFlash:{value:0},uGrain:{value:0},uTime:{value:0}};`;
src = replaceOnce(src, uOld, uNew, 'lens uniforms', uNew);

const compStart = src.indexOf(' const composite=pass(`');
if (compStart < 0) fail('composite pass start not found');
const compClose = '`,true);';
const compEnd = src.indexOf(compClose, compStart);
if (compEnd < 0) fail('composite pass end not found');
const compFrag = [
 'uniform float vignette;uniform sampler2D glow,zbuf;uniform vec2 rangeZ;uniform float velocity;',
 ' uniform float uCrashAmt,uChromatic,uShockStr,uDof,uFocusDepth,uFlash,uGrain,uTime,uAspect;',
 ' uniform vec3 uShock;uniform vec2 uMotionVec;',
 ' float distanceAt(vec2 uv){float z=texture2D(zbuf,uv).r;return rangeZ.x*rangeZ.y/mix(rangeZ.y,rangeZ.x,z);}',
 ' float hash12(vec2 p){vec3 p3=fract(vec3(p.xyx)*0.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}',
 ' vec3 sampleScene(vec2 uv){',
 '  vec3 c=texture2D(image,uv).rgb;',
 '  vec2 off=uv-.5;float edge=dot(off,off);',
 '  vec2 smear=off*(velocity*edge*.015);',
 '  c=c*.64+.18*(texture2D(image,uv+smear).rgb+texture2D(image,uv-smear).rgb);',
 '  return c;',
 ' }',
 ' void main(){',
 '  vec2 delta=v-uShock.xy;',
 '  float rr=length(vec2(delta.x*uAspect,delta.y));',
 '  float ringBand=exp(-pow((rr-uShock.z)/0.05,2.0))*uShockStr;',
 '  vec2 refr=normalize(delta+vec2(1e-6,1e-6))*ringBand*0.022;',
 '  vec2 uv0=clamp(v+refr,vec2(0.001),vec2(0.999));',
 '  vec3 c;',
 '  if(length(uMotionVec)>0.00035){',
 '   c=vec3(0.0);',
 '   for(int i=0;i<6;i++){float f=(float(i)/5.0-0.5);c+=sampleScene(clamp(uv0+uMotionVec*f,vec2(0.001),vec2(0.999)));}',
 '   c/=6.0;',
 '  }else c=sampleScene(uv0);',
 '  if(uChromatic>0.01){',
 '   vec2 off=v-.5;float e=dot(off,off);',
 '   vec2 ca=off*(uChromatic*0.022*(0.35+e*3.0));',
 '   float cr=sampleScene(clamp(uv0+ca,vec2(0.001),vec2(0.999))).r;',
 '   float cb=sampleScene(clamp(uv0-ca,vec2(0.001),vec2(0.999))).b;',
 '   c=vec3(cr,c.g,cb);',
 '  }',
 '  float depth=distanceAt(v);',
 '  float coc=clamp(abs(depth-uFocusDepth)/max(depth,2.0)*uDof,0.0,1.0);',
 '  if(uDof>0.02&&coc>0.04){',
 '   vec3 acc=c;float wsum=1.0;',
 '   float rad=coc*11.0;',
 '   for(int i=0;i<12;i++){',
 '    float fi=float(i)+0.5;',
 '    float a=fi*2.399963;',
 '    float radI=sqrt(fi/12.0)*rad;',
 '    vec2 suv=clamp(v+vec2(cos(a),sin(a))*pixel*radI,vec2(0.001),vec2(0.999));',
 '    float sd=distanceAt(suv);',
 '    float scoc=clamp(abs(sd-uFocusDepth)/max(sd,2.0)*uDof,0.0,1.0);',
 '    float w=0.2+scoc*0.8;',
 '    acc+=texture2D(image,suv).rgb*w;wsum+=w;',
 '   }',
 '   c=mix(c,acc/wsum,coc*0.88);',
 '  }',
 '  float shade=0.;',
 '  if(depth<75.){',
 '   float radius=clamp(.068/(pixel.y*depth),2.,17.);',
 '   for(int i=0;i<8;i++){',
 '    float a=float(i)*2.39996;',
 '    float dlt=depth-distanceAt(v+vec2(cos(a),sin(a))*pixel*radius*(.35+.09*float(i)));',
 '    shade+=smoothstep(.04,.23,dlt)*(1.-smoothstep(.31,1.7,dlt));',
 '   }',
 '  }',
 '  c*=1.-.032*shade;',
 '  c+=.115*textureLod(glow,v,1.1).rgb+.12*textureLod(glow,v,3.45).rgb+.072*textureLod(glow,v,5.0).rgb;',
 '  c+=vec3(1.0,0.84,0.62)*uFlash*0.55;',
 '  float edge=dot(v-.5,v-.5);',
 '  c*=1.-.28*edge*vignette;',
 '  gl_FragColor=vec4(c,1.);',
 '  #include <tonemapping_fragment>',
 '  #include <colorspace_fragment>',
 '  if(uGrain>0.0001){float n=hash12(gl_FragCoord.xy+vec2(uTime*137.0,uTime*291.0));gl_FragColor.rgb+=(n-.5)*uGrain;}',
 ' }'
].join('\n');
const compReplacement = ' const composite=pass(`' + compFrag + '`,true);';
src = src.slice(0, compStart) + compReplacement + src.slice(compEnd + compClose.length);

src = replaceOnce(src,
  `  renderer.setRenderTarget(null);renderer.render(composite,ortho);`,
  `  if(typeof vrUltApplyLensUniforms==='function'){vrUltApplyLensUniforms(uniforms,size);uniforms.vignette.value*= (1+0.35*vrLensCrash.crashAmt);if(typeof vrFallSim!=='undefined'&&vrFallSim.active)uniforms.velocity.value=vrReducedMotion?0:clamp((vrFallSim.vel.length()-30)/110,0,0.7);}
  renderer.setRenderTarget(null);renderer.render(composite,ortho);`,
  'lens hook', 'vrUltApplyLensUniforms(uniforms,size)');

// 6. Inject Ultimate engine source before `let vrFallOver=false;`
const partsDir = path.join(ROOT, 'tools', 'crash_src');
const files = fs.readdirSync(partsDir).filter(f => f.endsWith('.js')).sort();
const block = '/* VR_ULTIMATE_ENGINE_START */\n' + files.map(f => fs.readFileSync(path.join(partsDir, f), 'utf8')).join('\n\n') + '\n/* VR_ULTIMATE_ENGINE_END */\n';
src = replaceOnce(src, 'let vrFallOver=false;', block + '\nlet vrFallOver=false;', 'inject marker');

// 7. Enhance VRDebug.fallInfo and add deterministic crashStep & diagnostics
const oldFallInfoEnd = `  skidQuads:vrCrVfx?vrCrVfx.skidQ:0,skidEmit:vrCrVfx?(vrCrVfx.skidEmit||0):0,skidCalls:vrCrVfx?(vrCrVfx.skidCalls||0):0\n }),`;
const newFallInfoEnd = `  skidQuads:vrUltVfx&&vrUltVfx.skid?vrUltVfx.skid.q:0,skidEmit:0,skidCalls:0,
  ult:typeof vrUltDeformStats==='function'?vrUltDeformStats():null,
  realT:+(vrFallSim.realT||0).toFixed(2),waterY:vrFallSim.waterY,groundContactNow:vrUlt.groundContactNow,timeScale:+vrUlt.timeScale.toFixed(2),outcomeText:vrFallSim.outcomeText||'',resultsHtml:vrFallSim.resultsHtml||'',impactPos:vrFallSim.lastImpactPos||null
 }),`;
src = replaceOnce(src, oldFallInfoEnd, newFallInfoEnd, 'fallInfo extension', 'ult:typeof vrUltDeformStats');

// Strip prior VRDebug extras (marked or legacy unmarked insertion)
const dbgMarkerA = '/* VR_ULT_DEBUG_START */', dbgMarkerB = '/* VR_ULT_DEBUG_END */';
{
  let a = src.indexOf(dbgMarkerA);
  if (a >= 0) {
    const b = src.indexOf(dbgMarkerB, a);
    if (b < 0) fail('unterminated VRDebug extras block');
    src = src.slice(0, a) + src.slice(b + dbgMarkerB.length);
  } else {
    const legacyStart = 'window.VRDebug={\n fallPlanes:()=>{';
    const legacyEnd = '  return true;\n },\n';
    const ls = src.indexOf(legacyStart);
    if (ls >= 0) {
      const le = src.indexOf(legacyEnd, ls);
      if (le < 0) fail('legacy VRDebug extras end not found');
      src = src.slice(0, ls) + 'window.VRDebug={\n' + src.slice(le + legacyEnd.length);
    }
  }
}

src = replaceOnce(src, 'window.VRDebug={', `window.VRDebug={${dbgMarkerA}
 fallPlanes:()=>{const idx=vrBuildFallIndex();if(typeof vrUltClassifyWaterPlanes==='function')vrUltClassifyWaterPlanes(idx);return{planes:idx.planes.map(p=>({y:+p.y.toFixed(2),x0:Math.round(p.x0),x1:Math.round(p.x1),z0:Math.round(p.z0),z1:Math.round(p.z1),isWater:!!p.isWater,isCloud:!!p.isCloud})),obbs:idx.obbs.length,bvh:vrUlt.bvh?{tris:vrUlt.bvh.nT,ms:Math.round(vrUlt.bvh.buildMs)}:null};},
 probeWaterMeshes:()=>vrUltInspectFlatSurfaces(),
 crashAssets:()=>({inited:vrUlt.inited,ready:vrUlt.assetsReady,fields:vrUlt.fieldsLoaded,geo:vrUlt.geoLoaded,smoke:!!vrUlt.smokeTex,mist:!!vrUlt.mistTex,fire:!!vrUlt.fireTex,decals:!!vrUlt.decalTex}),
 setSmokeVis:(v)=>{for(const k of ['smokePool','firePool','mistPool'])if(vrUltVfx[k])vrUltVfx[k].mesh.visible=v;return true;},
 roadInfo:(s=200,lat=0)=>{const L=track.length,ss=mod(s,L),p=point(ss,lat,0).clone();const a=point(mod(ss+3,L),lat,0),b=point(mod(ss-3,L),lat,0),fwd=a.sub(b).normalize();return {p:[+p.x.toFixed(3),+p.y.toFixed(3),+p.z.toFixed(3)],fwd:[+fwd.x.toFixed(4),+fwd.y.toFixed(4),+fwd.z.toFixed(4)],trackLen:+L.toFixed(1),trackIndex,roadWidth:typeof roadW!=='undefined'?roadW:null};},
 groundProbe:(x,z,yTop=400)=>({g:vrUltGroundBelow(x,z,yTop,1600,true),hp:hero.position.toArray(),hq:hero.quaternion.toArray()}),
 carResetCheck:()=>({state,vrActive:vrFallSim.active,keepWreckCam:vrFallSim.keepWreckCam,maxD:vrUlt.def?vrUlt.def.maxDisp:0,hasDef:!!vrUlt.def,uDentN:hero.userData.car.paint.userData.crashU?hero.userData.car.paint.userData.crashU.uDentN.value:0,wheelsVis:hero.userData.car.wheels.map(w=>w.pivot.visible),wheelsDet:hero.userData.car.wheels.map(w=>!!w.detached),classes:document.body.className,innerVis:!!(vrUlt.innerGroup&&vrUlt.innerGroup.visible),panelBodies:(vrUlt.panelBodies||[]).length}),
 crashTelemetry:()=>({heroPos:[+hero.position.x.toFixed(3),+hero.position.y.toFixed(3),+hero.position.z.toFixed(3)],bodyBottom:+Math.min(...(vrUlt.hullLocal||[[0,0,0]]).map(p=>{const v=new T.Vector3(p.x,p.y,p.z).applyQuaternion(hero.quaternion).add(hero.position);return v.y;})).toFixed(3),panelBodies:(vrUlt.panelBodies||[]).map(b=>({y:+(b.grp?b.grp.position.y:b.y).toFixed(2),on:b.grp?b.grp.visible:true})),vfx:vrUltVfx.init?{smoke:vrUltVfx.smoke?vrUltVfx.smoke.items.filter(p=>p.on).length:0,fire:vrUltVfx.fire?vrUltVfx.fire.items.filter(p=>p.on).length:0,sparks:vrUltVfx.sparks?vrUltVfx.sparks.items.filter(p=>p.on).length:0,glass:vrUltVfx.glass?vrUltVfx.glass.items.filter(p=>p.on).length:0,crowns:vrUltVfx.crowns?vrUltVfx.crowns.filter(c=>c.on).length:0}:null}),
 crashStep:(n=1,dt=1/60,render=true)=>{
  vrFreezeSim=true;vrNoAutoRender=true;previous=performance.now();accumulator=0;
  for(let i=0;i<n;i++){
   clock+=dt;
   if(state==='race'&&(vrFallSim.active||player.fall)){if(!vrFallSim.active)vrStartFallSim();vrStepFallSim(dt,{dir:0,gas:0,braking:0,drift:false});}
   if(state!=='paused'){updateModels(1);vrUpdateLighting(dt);}
   updateCamera(dt);
   if(state==='race'&&!(vrFallSim.active||vrFallSim.keepWreckCam)){/* non-fall */}
   if(render){renderer.info.reset();if(renderLens&&quality===2)renderLens();else renderer.render(scene,camera);}
  }
  return VRDebug.fallInfo();
 },
 closeupCam:(az=0.8,el=0.32,dist=6.2,fov=38)=>{
  vrFreezeSim=true;vrNoAutoRender=true;
  const p=hero.position,tx=p.x,ty=p.y+0.38,tz=p.z;
  // Try requested azimuth first, then nearby clear azimuths so camera never gets trapped between car and wall
  const cands=[az,az+0.65,az-0.65,az+1.35,az-1.35,az+2.2,az-2.2,az+3.14];
  let cx=tx,cy=ty+dist*0.35,cz=tz+dist;
  for(const a of cands){
   const dx=Math.cos(a)*Math.cos(el)*dist,dy=Math.sin(el)*dist,dz=Math.sin(a)*Math.cos(el)*dist;
   const L=Math.hypot(dx,dy,dz);
   const t=vrUltRayCast(tx,ty,tz,dx/L,dy/L,dz/L,L,_uRayHit,{bvhOnly:false});
   if(t<0.5||t-0.45>=Math.min(dist*0.85,3.9)){
    const f=(t>0.5&&t<L)?Math.max(3.6,t-0.45)/L:1;
    cx=tx+dx*f;cy=ty+dy*f;cz=tz+dz*f;
    break;
   }
  }
  const gb=vrUltGroundBelow(cx,cz,cy+4,60,false);
  if(gb.found&&cy<gb.y+0.9)cy=gb.y+0.9;
  camera.fov=fov;camera.updateProjectionMatrix();camera.position.set(cx,cy,cz);camera.up.set(0,1,0);camera.lookAt(tx,ty,tz);sky.position.copy(camera.position);
  vrLensCrash.dof=0.22;vrLensCrash.focusDepth=Math.hypot(cx-tx,cy-ty,cz-tz);vrLensCrash.chromatic=0;vrLensCrash.shockStr=0;vrLensCrash.motionX=0;vrLensCrash.motionY=0;vrLensCrash.crashAmt=0;
  renderer.info.reset();if(renderLens&&quality===2)renderLens();else renderer.render(scene,camera);
  return [cx,cy,cz];
 },
 crashCam:(px,py,pz,tx,ty,tz,fov=42)=>{
  vrFreezeSim=true;vrNoAutoRender=true;
  camera.fov=fov;camera.updateProjectionMatrix();
  camera.position.set(px,py,pz);camera.up.set(0,1,0);camera.lookAt(tx,ty,tz);sky.position.copy(camera.position);
  vrLensCrash.dof=0;vrLensCrash.chromatic=0;vrLensCrash.shockStr=0;vrLensCrash.motionX=0;vrLensCrash.motionY=0;vrLensCrash.crashAmt=0;
  vrLensCrash.dof=0.35;vrLensCrash.focusDepth=Math.hypot(tx-px,ty-py,tz-pz);
  renderer.info.reset();if(renderLens&&quality===2)renderLens();else renderer.render(scene,camera);
  return true;
 },${dbgMarkerB}`, 'VRDebug extras');

// customFall must also sync comPos for our COM-based physics!
{
 const cfStart = src.indexOf(' customFall:(pos,vel,opts={})=>{');
 if (cfStart < 0) fail('customFall not found');
 const needle = 'hero.position.copy(vrFallSim.pos);hero.quaternion.copy(vrFallSim.quat);';
 const nStart = src.indexOf(needle, cfStart);
 const rEnd = nStart >= 0 ? src.indexOf('return true;', nStart) : -1;
 if (nStart < 0 || rEnd < 0) fail('customFall tail span not found');
 const syncBlock = 'if(typeof vrUltSyncCom===\'function\'){vrFallSim.t=0;vrFallSim.realT=0;vrFallSim.sinceHit=1;vrFallSim.groundHitDone=false;vrFallSim.groundElapsed=0;vrFallSim.firstGroundT=-1;vrFallSim.startY=pos[1];vrFallSim.minY=pos[1];vrFallSim.dropHeight=0;vrFallSim.maxSpeedMs=Math.hypot(vel[0],vel[1],vel[2]);vrFallSim.impacts=0;vrFallSim.maxImpactKmh=0;vrFallSim.maxG=0;vrFallSim.hitBuilding=false;vrFallSim.waterLanding=false;vrFallSim.waterY=null;vrFallSim.landedKind=\'\';vrFallSim.maxImpactKind=\'\';vrFallSim.maxImpactVn=0;vrFallSim.maxAltM=0;vrUlt.restT=0;vrUlt.groundContactNow=false;vrUltSyncCom();if(opts.reTerrain&&typeof vrUltEnsureTerrain===\'function\'){vrFallSim.roadStartY=pos[1]-40;vrUltEnsureTerrain();}if(_vrFallVfx&&_vrFallVfx.groundDisc)_vrFallVfx.groundDisc.visible=false;}';
 src = src.slice(0, nStart) + needle + syncBlock + '\n  ' + src.slice(rEnd);
}

fs.writeFileSync(enginePath, src, 'utf8');
console.log(`Applied Ultimate Crash Engine v7 (${files.join(', ')}); engine.html size=${src.length} bytes`);
