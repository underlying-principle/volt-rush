// One mixer lives above the engine iframe so switching circuits never duplicates music.
import type bridge from '@playgama/bridge';
const sdk = (window as any).bridge as typeof bridge;
const volumes = {click:.48,back:.35,switch:.52,start:.42,shift:.19,tick:.46,prize:.35,warning:.38,crash:.85,boost:.88,engine:.19,skid:.16,wind:.28,menu:.31,race:.24};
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
  const channel=id==='menu'||id==='race'?'Music':id==='engine'?'Engine':'Effects';
  if(!buses.has(channel)){
    const gain=ctx.createGain();gain.gain.value=level(channel)/80;
    gain.connect(master);buses.set(channel,gain);
  }
  return buses.get(channel)!;
}
const samples = new Map<Cue, Promise<AudioBuffer>>();
const recent = new Map<Cue, number>();
let ctx: AudioContext, master: GainNode;
let enabled = localStorage.getItem('voltAudio') !== 'off', platformAudio=false, paused=false, ready=false, connected=false;
let race=false, running=false, boosting=false, gear=0, generation=0, touched=false;
const ads = new Set<string>();
const frozen = () => paused || !!ads.size || document.hidden;
const audible = () => ready && enabled && platformAudio && !frozen();
function sample(id:Cue){
  if(!samples.has(id)) samples.set(id,fetch(`audio/${id}.mp3`).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).catch(e=>{samples.delete(id);throw e}));
  return samples.get(id)!;
}
function play(id:Cue, rate=1){
  if(!ctx || !audible())return;
  const now=performance.now();
  if(now-(recent.get(id)??-1000)<(id==='crash'?190:50))return;
  recent.set(id,now);
  sample(id).then(buffer=>{
    if(!audible() || performance.now()-now>350)return;
    const node=ctx.createBufferSource(), gain=ctx.createGain();
    node.buffer=buffer;node.playbackRate.value=rate;gain.gain.value=volumes[id];
    node.connect(gain).connect(bus(id));node.start();
  }).catch(()=>{});
}
type Loop = {node:AudioBufferSourceNode,gain:GainNode};
const loops = new Map<Cue,Loop>();
function stop(id:Cue){
  const voice=loops.get(id);if(!voice)return;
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
  if(!audible()){if(ctx.state==='running')void ctx.suspend().catch(()=>{});return}
  if(ctx.state!=='running')void ctx.resume().catch(()=>{});
  stop(race?'menu':'race');
  for(const id of Object.keys(volumes) as Cue[])if(id!=='menu'&&id!=='race')sample(id).catch(()=>{});
  void loop(race?'race':'menu',generation);
  if(race){void loop('engine',generation);void loop('skid',generation);void loop('wind',generation)}else{stop('engine');stop('skid');stop('wind')}
}
function unlock(){
  if(!window.AudioContext)return;
  if(!ctx){ctx=new AudioContext();master=ctx.createGain();master.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);sync()}
  else if(audible()&&ctx.state!=='running')void ctx.resume().catch(()=>{});
}
function setEnabled(on:boolean){
  touched=true;enabled=on;localStorage.setItem('voltAudio',on?'on':'off');
  if(connected)sdk.storage.set('vrMute',on?'on':'off').catch(()=>{});
  sync();window.dispatchEvent(new Event('vrAudio'));
  if(on)play('click');
}
function prepareRace(){
  if(ctx && audible())void sample('race').catch(()=>{});
}
function setRace(active:boolean){
  race=active;drive(false,0,0,false,false,0);sync();
}
function drive(active:boolean,speed:number,rpm:number,drift:boolean,boost:boolean,nextGear:number,rain=false){
  if(active && running && gear!==nextGear && speed>.08)play('shift');
  if(active && boost && !boosting)play('boost');
  boosting=boost;gear=nextGear;running=active;
  if(!ctx || !audible())return;
  const motor=loops.get('engine'),tires=loops.get('skid'),t=ctx.currentTime;
  if(motor){
    motor.node.playbackRate.setTargetAtTime(.78+Math.min(speed*4,1)*.7+rpm*1.35+speed*.55+(boost?.32:0),t,.055);
    motor.gain.gain.setTargetAtTime(active?volumes.engine*(.52+speed*.58):0,t,.06);
  }
  loops.get('wind')?.gain.gain.setTargetAtTime(active?volumes.wind*(speed*speed+(boost?.48:0)+(rain?.36:0)):0,t,.12);
  tires?.gain.gain.setTargetAtTime(active&&drift?volumes.skid:0,t,.05);
  loops.get('race')?.gain.gain.setTargetAtTime(active?volumes.race:.12,t,.18);
}
export const mixer={channels,level,setLevel,prepareRace,play,drive,setRace,setEnabled,unlock,frozen,get enabled(){return enabled}};
Object.assign(window,{voltMixer:mixer});
window.addEventListener('pointerdown',unlock,true);
window.addEventListener('keydown',e=>{unlock();if(!race && ['ArrowLeft','ArrowRight','Escape'].includes(e.key))play(e.key==='Escape'?'back':'click')},true);
window.addEventListener('click',e=>{
  const b=(e.target as Element)?.closest?.('button,select,input');if(!b)return;
  play(b.matches('.primary,.goDriver')?'start':b.matches('nav button,.faces button,.paints button,.upgrades button')?'switch':b.matches('.dialog button[aria-label="Close"],.bayTop>button:first-child')?'back':'click');
},true);
window.addEventListener('input',()=>play('tick'),true);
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
    void sdk.storage.get('vrMute').then(value=>{
      if(!touched&&(value==='on'||value==='off')){enabled=value==='on';window.dispatchEvent(new Event('vrAudio'));sync()}
    }).catch(()=>{});
    sdk.setGameLoadingProgress(100);
    platform.sendMessage('game_ready');
  }catch{if(!connected)platformAudio=window===window.top}
}
requestAnimationFrame(()=>requestAnimationFrame(()=>connect().finally(()=>{ready=true;sync()})));
