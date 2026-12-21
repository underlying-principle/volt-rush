// One mixer lives above the engine iframe so switching circuits never duplicates music.
import type bridge from '@playgama/bridge';
const sdk = (window as any).bridge as typeof bridge;
const volumes = {click:.38,back:.36,switch:.4,start:.46,shift:.24,tick:.26,prize:.42,warning:.35,crash:.78,boost:.72,engine:.17,revs:.18,skid:.17,wind:.23,menu:.26,race:.19,panel:.38,dial:.21,lights:.56,finish:.56};
const files:Partial<Record<keyof typeof volumes,string>>={click:'press',back:'return',switch:'choose',start:'launch',shift:'gear',tick:'dial',prize:'checkpoint',warning:'penalty',crash:'impact',boost:'nitro'};
let classic=localStorage.getItem('voltMusicSet')==='classic';
function file(id:Cue){
  if(!classic && id==='menu')return 'paddock';
  if(!classic && id==='race')return 'neon';
  return files[id]??id;
}
type Cue = keyof typeof volumes;
const channels=['Music','Engine','Effects'] as const;
type Channel=typeof channels[number];
const buses=new Map<Channel,GainNode>();
const level=(channel:Channel)=>Number(localStorage.getItem('voltLevel'+channel)??80);
function setLevel(channel:Channel,value:number){
  localStorage.setItem('voltLevel'+channel,String(value));
  buses.get(channel)?.gain.setTargetAtTime(value/80,ctx.currentTime,.024);
}
function bus(id:Cue){
  const channel=id==='menu'||id==='race'?'Music':id==='engine'||id==='revs'||id==='shift'?'Engine':'Effects';
  if(!buses.has(channel)){
    const gain=ctx.createGain();gain.gain.value=level(channel)/80;
    gain.connect(master);buses.set(channel,gain);
  }
  return buses.get(channel)!;
}
const samples = new Map<string, Promise<AudioBuffer>>();
const bytes = new Map<string, Promise<ArrayBuffer>>();
function request(name:string){
  if(!bytes.has(name)) bytes.set(name,fetch(`audio/${name}.mp3`,{priority:'low'}).then(r=>{
    if(!r.ok)throw Error(name);
    return r.arrayBuffer();
  }).catch(e=>{bytes.delete(name);throw e}));
  return bytes.get(name)!;
}
const recent = new Map<Cue, number>();
let ctx: AudioContext, master: GainNode;
let enabled = localStorage.getItem('voltAudio') !== 'off', platformAudio=false, paused=false, ready=false, connected=false;
let race=false, running=false, boosting=false, gear=0, generation=0, touched=false;
const ads = new Set<string>();
const frozen = () => paused || !!ads.size || document.hidden;
const audible = () => ready && enabled && platformAudio && !frozen();
function sample(id:Cue,decoder:BaseAudioContext=ctx){
  const name=file(id);
  if(!samples.has(name))samples.set(name,request(name).then(data=>{
    bytes.delete(name);
    return decoder.decodeAudioData(data);
  }).catch(e=>{samples.delete(name);throw e}));
  return samples.get(name)!;
}
function setClassic(value:boolean){
  if(value===classic)return;
  for(const id of ['menu','race'] as const){stop(id);samples.delete(file(id));bytes.delete(file(id))}
  classic=value;localStorage.setItem('voltMusicSet',value?'classic':'neon');sync();
}
const activeShots=new Set<AudioBufferSourceNode>();
const spacing:Partial<Record<Cue,number>>={crash:220,boost:480,warning:300,shift:155,prize:195,start:310,finish:800};
function play(id:Cue, rate=1){
  if(!ctx || !audible())return;
  const now=performance.now();
  if(now-(recent.get(id)??-1000)<(spacing[id]??48))return;
  recent.set(id,now);
  const token=generation;
  sample(id).then(buffer=>{
    if(!audible() || token!==generation || activeShots.size>=7 || performance.now()-now>250)return;
    const node=ctx.createBufferSource(), gain=ctx.createGain();
    node.buffer=buffer;node.playbackRate.value=rate;gain.gain.value=volumes[id];
    node.connect(gain).connect(bus(id));
    activeShots.add(node);node.onended=()=>activeShots.delete(node);node.start();
  }).catch(()=>{});
}
type Loop = {node:AudioBufferSourceNode,gain:GainNode};
const loops = new Map<Cue,Loop>();
function stop(id:Cue){
  const voice=loops.get(id);if(!voice)return;
  if((id==='menu'||id==='race')&&((navigator as Navigator & {deviceMemory?:number}).deviceMemory??8)<=4)samples.delete(file(id));
  loops.delete(id);voice.gain.gain.setTargetAtTime(0,ctx.currentTime,.055);voice.node.stop(ctx.currentTime+.35);
}
async function loop(id:Cue,token:number){
  if(loops.has(id))return;
  try{
    const buffer=await sample(id);
    if(!audible() || token!==generation || loops.has(id))return;
    const node=ctx.createBufferSource(), gain=ctx.createGain();node.buffer=buffer;node.loop=true;
    node.connect(gain).connect(bus(id));gain.gain.value=0;
    if(id==='menu'||id==='race')gain.gain.setTargetAtTime(volumes[id],ctx.currentTime,.22);
    loops.set(id,{node,gain});node.start();
  }catch{}
}
function sync(){
  generation++;
  if(!ctx)return;
  master.gain.value=audible()?1:0;
  if(!audible()){
    for(const node of activeShots)node.stop();
    activeShots.clear();
    if(ctx.state==='running')void ctx.suspend().catch(()=>{});return}
  if(ctx.state!=='running')void ctx.resume().catch(()=>{});
  stop(race?'menu':'race');
  for(const id of Object.keys(volumes) as Cue[])if(id!=='menu'&&id!=='race')sample(id).catch(()=>{});
  void loop(race?'race':'menu',generation);
  if(race){void loop('engine',generation);void loop('revs',generation);void loop('skid',generation);void loop('wind',generation)}else{stop('engine');stop('revs');stop('skid');stop('wind')}
}
function unlock(){
  if(!window.AudioContext)return;
  if(!ctx){ctx=new AudioContext({latencyHint:'interactive',sampleRate:44100});master=ctx.createGain();
    const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-7;limiter.knee.value=5;limiter.ratio.value=10;limiter.release.value=.15;
    master.connect(limiter).connect(ctx.destination);sync()}
  else if(audible()&&ctx.state!=='running')void ctx.resume().catch(()=>{});
}
function setEnabled(on:boolean){
  touched=true;enabled=on;localStorage.setItem('voltAudio',on?'on':'off');
  if(connected)sdk.storage.set('vrMute',on?'on':'off').catch(()=>{});
  sync();window.dispatchEvent(new Event('vrAudio'));
  if(on)play('click');
}
function prepareRace(){
  if(!ctx || !audible())return;
  // Keep the compressed track ready without holding two decoded songs on low-memory devices.
  const memory=(navigator as Navigator & {deviceMemory?:number}).deviceMemory;
  if(memory && memory<=4 && !samples.has(file('race')))void request(file('race')).catch(()=>{});
  else void sample('race').catch(()=>{});
}
function setRace(active:boolean){
  if(race===active)return;
  race=active;drive(false,0,0,false,false,0);sync();
}
function drive(active:boolean,speed:number,rpm:number,drift:boolean,boost:boolean,nextGear:number,rain=false){
  if(active && running && gear!==nextGear && speed>.08)play('shift',Number(nextGear)>Number(gear)?1.06:.86);
  if(active && boost && !boosting)play('boost');
  boosting=boost;gear=nextGear;running=active;
  if(!ctx || !audible())return;
  const motor=loops.get('engine'),high=loops.get('revs'),tires=loops.get('skid'),t=ctx.currentTime;
  const pace=Math.min(1,speed),load=Math.min(1,Math.min(1,pace*6)*.37+pace*.33+rpm*.3+(boost?.09:0));
  const blend=Math.max(0,Math.min(1,(load-.34)*2));
  if(motor){
    motor.node.playbackRate.setTargetAtTime(.88+load*1.35,t,.063);
    motor.gain.gain.setTargetAtTime(active?volumes.engine*(.58+pace*.35)*Math.sqrt(1-blend):0,t,.055);
  }
  if(high){
    high.node.playbackRate.setTargetAtTime(.68+load*.85,t,.055);
    high.gain.gain.setTargetAtTime(active?volumes.revs*Math.sqrt(blend)*(boost?1.12:.94):0,t,.05);
  }
  loops.get('wind')?.gain.gain.setTargetAtTime(active?volumes.wind*(pace*pace+(boost?.46:0)+(rain?.32:0)):0,t,.12);
  if(tires){
    tires.node.playbackRate.setTargetAtTime(.83+pace*.32,t,.095);
    tires.gain.gain.setTargetAtTime(active&&drift?volumes.skid*(.48+pace*.62):0,t,.055);
  }
  loops.get('race')?.gain.gain.setTargetAtTime(active?volumes.race*(boost?.72:1):.085,t,.18);
}
export const mixer={setClassic,get classic(){return classic},channels,level,setLevel,prepareRace,play,drive,setRace,setEnabled,unlock,frozen,get enabled(){return enabled}};
Object.assign(window,{voltMixer:mixer});
window.addEventListener('pointerdown',unlock,true);
window.addEventListener('keydown',e=>{unlock();if(!race && ['ArrowLeft','ArrowRight','Escape'].includes(e.key))play(e.key==='Escape'?'back':'click')},true);
window.addEventListener('click',e=>{
  const b=(e.target as Element)?.closest?.('button,select,input,summary');if(!b)return;
  if(b.matches('input[type=range],input[type=checkbox],button:disabled'))return;
  play(b.matches('.primary,.goDriver')?'start':b.matches('.dialog button[aria-label="Close"],.bayTop>button:first-child')?'back':b.matches('nav button,.tools button,.tune,.stats button,summary')?'panel':b.matches('.circuits button,.rosterRow button,.paints button,.upgrades button')?'switch':'click');
},true);
window.addEventListener('input',e=>play((e.target as Element).matches('input[type=range]')?'dial':'switch'),true);
document.addEventListener('visibilitychange',sync);
async function connect(){
  if(!sdk){platformAudio=window===window.top;return}
  try{
    await sdk.initialize();connected=true;
    const {platform,advertisement,EVENT_NAME:E}=sdk;
    platformAudio=platform.isAudioEnabled!==false;paused=!!platform.isPaused;
    platform.on(E.AUDIO_STATE_CHANGED,(v:boolean)=>{platformAudio=v;sync()});
    platform.on(E.PAUSE_STATE_CHANGED,(v:boolean)=>{paused=v;sync()});
    for(const event of [E.INTERSTITIAL_STATE_CHANGED,E.REWARDED_STATE_CHANGED]){
      advertisement.on(event,(v:string)=>{if(['loading','opened','rewarded'].includes(v))ads.add(event);else ads.delete(event);sync()});
    }
    await sdk.storage.get('vrMute').then(value=>{
      if(!touched&&(value==='on'||value==='off')){enabled=value==='on';window.dispatchEvent(new Event('vrAudio'));sync()}
    }).catch(()=>{});
    sdk.setGameLoadingProgress(100);
    platform.sendMessage('game_ready');
  }catch{if(!connected)platformAudio=window===window.top}
}
requestAnimationFrame(()=>requestAnimationFrame(()=>connect().finally(()=>{ready=true;sync();
  if(!ctx && audible()){
    // Decode short UI samples without opening a playback device before a gesture.
    if(window.OfflineAudioContext){
      const decoder=new OfflineAudioContext(1,1,44100);
      for(const id of ['click','panel','switch','start','back','dial'] as const)void sample(id,decoder).catch(()=>{});
    }
    void request(file('menu')).catch(()=>{});
  }})));
