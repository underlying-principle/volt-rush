/* ---------------- Studio-Grade Crash Audio Engine (pre-synthesized modal WAVs + convolution + panner) ---------------- */
const vrUltAudio={
 ctx:null,master:null,input:null,muffle:null,conv:null,revGain:null,buffers:{},raw:{},decoding:null,
 loops:{},ready:false,decoding:false,
 files:['impact_heavy','impact_roof','impact_wall','impact_bounce','scrape_loop','water_splash','wind_loop','fire_loop','glass_shatter'],
 lastGlassT:0,lastBounceT:0,lastTearT:0
};

function vrUltLoadAudioBuffers(){
 for(const name of vrUltAudio.files){
  fetch('./audio/crash/'+name+'.wav').then(r=>r.ok?r.arrayBuffer():null).then(ab=>{if(ab)vrUltAudio.raw[name]=ab;}).catch(()=>{});
 }
}

function vrUltAudioEnsure(){
 if(!vrCrAudioAudible())return false;
 const A=vrUltAudio;
 if(A.ctx){
  if(A.ctx.state==='suspended')A.ctx.resume().catch(()=>{});
  if(!A.decoding&&Object.keys(A.raw).length>0)vrUltAudioDecodeAll();
  return A.ctx.state==='running';
 }
 try{
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;
  const ctx=new AC();A.ctx=ctx;
  A.input=ctx.createGain();A.input.gain.value=1;
  A.muffle=ctx.createBiquadFilter();A.muffle.type='lowpass';A.muffle.frequency.value=20000;A.muffle.Q.value=0.6;
  const comp=ctx.createDynamicsCompressor();comp.threshold.value=-12;comp.knee.value=16;comp.ratio.value=4.5;comp.attack.value=0.003;comp.release.value=0.22;
  A.master=ctx.createGain();A.master.gain.value=0.86;
  A.input.connect(A.muffle);A.muffle.connect(comp);comp.connect(A.master);A.master.connect(ctx.destination);
  // Convolution reverb (canyon/city slapback + diffuse tail) on parallel send after muffle
  const irLen=Math.floor(ctx.sampleRate*2.1),ir=ctx.createBuffer(2,irLen,ctx.sampleRate);
  for(let ch=0;ch<2;ch++){
   const d=ir.getChannelData(ch);
   for(let i=0;i<irLen;i++){const t=i/ctx.sampleRate;d[i]=(Math.random()*2-1)*Math.exp(-t*2.6)*0.28;}
   const taps=ch===0?[17,31,49,73,107]:[21,38,57,89,131];
   for(const ms of taps){const idx=Math.floor(ms*0.001*ctx.sampleRate);if(idx<irLen)d[idx]+=0.55*Math.exp(-ms*0.018);}
  }
  A.conv=ctx.createConvolver();A.conv.buffer=ir;
  A.revGain=ctx.createGain();A.revGain.gain.value=0.24;
  A.muffle.connect(A.conv);A.conv.connect(A.revGain);A.revGain.connect(comp);
  vrUltAudioDecodeAll();
  ctx.resume().catch(()=>{});
  return ctx.state==='running';
 }catch(e){return false;}
}

function vrUltAudioDecodeAll(){
 const A=vrUltAudio;if(!A.ctx||A.decoding)return;
 A.decoding=true;
 Promise.all(A.files.map(name=>{
  const raw=A.raw[name];if(!raw)return Promise.resolve();
  return A.ctx.decodeAudioData(raw.slice(0)).then(buf=>{A.buffers[name]=buf;}).catch(()=>{});
 })).then(()=>{
  A.ready=Object.keys(A.buffers).length>0;
  // Start continuous gain-modulated loops
  for(const [key,file] of [['wind','wind_loop'],['scrape','scrape_loop'],['fire','fire_loop']]){
   const buf=A.buffers[file];if(!buf||A.loops[key])continue;
   const src=A.ctx.createBufferSource();src.buffer=buf;src.loop=true;
   const g=A.ctx.createGain();g.gain.value=0;
   src.connect(g);g.connect(A.input);src.start(0,Math.random()*buf.duration*0.5);
   A.loops[key]={src,gain:g};
  }
 });
}

function vrUltAudioTrigger(bufName,gain,rate,pan,dest){
 const A=vrUltAudio,ctx=A.ctx,buf=A.buffers[bufName];
 if(!ctx||!buf||gain<=0.002)return;
 const t=ctx.currentTime+0.004;
 const src=ctx.createBufferSource();src.buffer=buf;src.playbackRate.setValueAtTime(clamp(rate||1,0.5,2),t);
 const g=ctx.createGain();g.gain.value=gain;
 src.connect(g);
 let out=g;
 if(ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.setValueAtTime(clamp(pan||0,-0.9,0.9),t);g.connect(p);out=p;}
 out.connect(dest||A.input);
 src.start(t);
 // Stop automatically (GC'd once ended)
 src.onended=()=>{try{src.disconnect();g.disconnect();if(out!==g)out.disconnect();}catch(e){}};
}

function vrUltAudioPanFor(worldPos){
 // Stereo pan & distance attenuation relative to camera orientation
 _vA.set(worldPos.x,worldPos.y,worldPos.z).sub(camera.position);
 const dist=_vA.length()||10;
 _vA.divideScalar(dist);
 _vB.set(1,0,0).applyQuaternion(camera.quaternion);
 const pan=clamp(_vA.dot(_vB),-0.85,0.85);
 const att=clamp(13/Math.max(9,dist),0.38,1.08);
 return {pan,att};
}

function vrUltAudioImpactEvent(vn,kind,wall,water,worldPos,glassBroke){
 if(!vrCrAudioAudible())return;
 if(!vrUltAudioEnsure())return;
 const A=vrUltAudio,ctx=A.ctx;
 if(!A.ready&&Object.keys(A.raw).length>0){vrUltAudioDecodeAll();}
 const pa=worldPos?vrUltAudioPanFor(worldPos):{pan:0,att:1};
 const t=ctx.currentTime+0.004;
 if(water){
  vrUltAudioTrigger('water_splash',clamp(0.5+vn*0.026,0.5,1.35)*pa.att,clamp(1.12-vn*0.003,0.86,1.12),pa.pan);
  // Underwater acoustic muffle sweep & recovery
  if(A.muffle){A.muffle.frequency.cancelScheduledValues(t);A.muffle.frequency.setTargetAtTime(320,t,0.045);A.muffle.frequency.setTargetAtTime(20000,t+0.75,0.28);}
  return;
 }
 if(vn<6.5){
  if(t-vrUltAudio.lastBounceT>0.08){
   vrUltAudio.lastBounceT=t;
   vrUltAudioTrigger('impact_bounce',clamp(vn/12,0.1,0.65)*pa.att,0.9+vrUltRand()*0.32,pa.pan);
  }
  return;
 }
 if(wall){
  vrUltAudioTrigger('impact_wall',clamp(vn/28,0.2,1.15)*pa.att,0.92+vrUltRand()*0.14,pa.pan);
  if(vn>20)vrUltAudioTrigger('impact_heavy',clamp(vn/46,0.3,0.85)*pa.att,0.95+vrUltRand()*0.1,pa.pan);
 }else if(kind==='roof'||kind==='belly'){
  vrUltAudioTrigger('impact_roof',clamp(vn/28,0.25,1.25)*pa.att,0.9+vrUltRand()*0.16,pa.pan);
  if(glassBroke)vrUltAudioTrigger('glass_shatter',clamp(vn/40,0.3,0.9)*pa.att,0.95+vrUltRand()*0.12,pa.pan);
 }else if(kind==='wheels'&&vn<22){
  vrUltAudioTrigger('impact_bounce',clamp(vn/18,0.25,1.0)*pa.att,0.82+vrUltRand()*0.1,pa.pan);
  if(vn>12)vrUltAudioTrigger('impact_roof',clamp(vn/55,0.15,0.45)*pa.att,1.05,pa.pan);
 }else{
  vrUltAudioTrigger('impact_heavy',clamp(vn/28,0.3,1.32)*pa.att,0.88+vrUltRand()*0.2,pa.pan);
 }
 // Extra sub-bass chest thump on violent impacts
 if(vn>16&&ctx.createOscillator){
  const o=ctx.createOscillator(),g=ctx.createGain();
  o.type='sine';o.frequency.setValueAtTime(68,t);o.frequency.exponentialRampToValueAtTime(23,t+0.34);
  const sg=clamp(vn/60,0.15,0.55)*pa.att;
  g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(sg,t+0.008);g.gain.exponentialRampToValueAtTime(0.001,t+0.42);
  o.connect(g);g.connect(A.input);o.start(t);o.stop(t+0.46);
 }
}

function vrUltAudioPlayGlass(level){
 const A=vrUltAudio;if(!A.ctx||!A.ready)return;
 const t=A.ctx.currentTime;
 if(t-vrUltAudio.lastGlassT<0.12)return;
 vrUltAudio.lastGlassT=t;
 vrUltAudioTrigger('glass_shatter',clamp(level,0.15,0.95),0.95+vrUltRand()*0.2,vrUltR(-0.3,0.3));
}
function vrUltAudioPartTear(vn){
 const A=vrUltAudio;if(!A.ctx||!A.ready)return;
 const t=A.ctx.currentTime;if(t-vrUltAudio.lastTearT<0.09)return;
 vrUltAudio.lastTearT=t;
 vrUltAudioTrigger('impact_wall',clamp(vn/48,0.15,0.5),1.25+vrUltRand()*0.25,vrUltR(-0.4,0.4));
}

function vrUltAudioFrame(dt){
 const A=vrUltAudio;if(!A.ctx||!A.loops.wind)return;
 const t=A.ctx.currentTime;
 const s=vrFallSim;
 const active=s.active||s.keepWreckCam;
 const speed=s.vel?s.vel.length():0;
 // Wind rush: high in freefall, fades after landing
 const windT=active&&!s.groundHitDone?clamp((speed-12)/85,0,0.58):0;
 A.loops.wind.gain.gain.setTargetAtTime(vrCrAudioAudible()?windT:0,t,0.09);
 A.loops.wind.src.playbackRate.setTargetAtTime(0.78+clamp(speed/95,0,1.15),t,0.1);
 // Scrape loop
 const scT=active&&vrCrAudioAudible()?clamp(vrUlt.scrapeLevel,0,0.85):0;
 A.loops.scrape.gain.gain.setTargetAtTime(scT,t,0.045);
 A.loops.scrape.src.playbackRate.setTargetAtTime(clamp(0.8+vrUlt.scrapeSlip*0.012,0.7,1.7),t,0.08);
 // Fire crackle loop (spatial attenuation by camera distance to engine bay)
 let fireG=0;
 if(active&&vrUlt.fireLevel>0.02){
  const ep=vrUltEngineWorldPos();
  const d=Math.hypot(ep.x-camera.position.x,ep.y-camera.position.y,ep.z-camera.position.z);
  fireG=vrUlt.fireLevel*clamp(13/Math.max(7,d),0.2,1)*0.62;
 }
 A.loops.fire.gain.gain.setTargetAtTime(vrCrAudioAudible()?fireG:0,t,0.12);
 A.loops.fire.src.playbackRate.setTargetAtTime(0.92+Math.sin(t*7.3)*0.05,t,0.2);
}

function vrUltAudioReset(){
 const A=vrUltAudio;
 for(const k in A.loops){try{A.loops[k].gain.gain.setTargetAtTime(0,A.ctx.currentTime,0.03);}catch(e){}}
 if(A.muffle&&A.ctx){try{A.muffle.frequency.cancelScheduledValues(A.ctx.currentTime);A.muffle.frequency.setTargetAtTime(20000,A.ctx.currentTime,0.04);}catch(e){}}
}
