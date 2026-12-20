// Pass this file to tools/metro-test.mjs. Runs inside the actual game closure.
(()=>{
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const results=[];
 vrFreezeSim=true;vrAutoPilot=false;
 for(const split of vrSplits)for(let s=split.s0;s<=split.s1;s+=.25){
  const edge=1.3*vrSplitBell(s,split);
  for(let i=0;i<4;i++){
   const x=vrLaneX(s,i);
   check(Math.abs(x)>edge+1.02&&Math.abs(x)<roadHalfWidth(s)-1.02,'Lane overlaps median or shoulder at '+s);
  }
 }
 for(const g of vrGear.filter(g=>g.grid))for(const x of [-4,0,4]){
  VRDebug.teleport(g.s-1,x);g.cd=0;g.usedLap=null;player.nitro=0;player.polarity=-1;
  const blocked=Math.abs(x-g.x)<=g.w*.5+1.05;
  const reward=blocked?0:g.relay?(x<0?40:0):22;
  for(let k=0;k<2;k++)vrUpdateTrackGear(g.s-1,g.s+.3,fixedStep);
  check((g.cd>0)===blocked&&player.nitro===reward,`Grid ${g.s} lane ${x}: ${player.nitro} expected ${reward}`);
  results.push({gate:g.s,x,reward});
 }
 for(const side of [-1,1]){
  player.polarity=0;player.x=side*4;metroRelay(player,metroPick-1,metroPick+1,false);
  check(player.polarity===side,'Polarity selection');
 }
 for(const speed of [40,25,10]){
  beginRaceNow();state='race';countdown=0;vrAutoPilot=false;
  VRDebug.teleport(vrGaps[0].s0-.1);player.u=player.v=speed;player.w=0;
  let peak=0,minH=0;
  for(let i=0;i<3.5/fixedStep&&state==='race';i++){
   physics(fixedStep);peak=Math.max(player.airH,peak);minH=Math.min(player.airH,minH);
   if(player.fall){renderPlayer.s=player.s;updateCamera(fixedStep);check(camera.position.toArray().every(Number.isFinite),'Fall camera');}
  }
  results.push({speed,peak,minH,s:player.s,fall:player.fall,state});
  check(speed<25?player.fall&&state==='finished'&&vrV15GapCause:!player.fall&&player.s>vrGaps[0].s1,`Launch at ${speed} m/s: ${JSON.stringify(results.at(-1))}`);
 }
 beginRaceNow();state='race';countdown=0;vrAutoPilot=false;
 VRDebug.teleport(9740,roadHalfWidth(9740)-.05);player.u=player.v=28;player.w=6;
 for(let i=0;i<3/fixedStep&&state==='race';i++)physics(fixedStep);
 check(player.fall&&state==='finished'&&!vrV15GapCause&&player.airH<=-24,'Off-edge fall');
 results.push({edge:true,depth:player.airH});
 beginRaceNow();state='race';countdown=0;vrAutoPilot=true;
 check(!player.fall&&!player.polarity&&!vrV15GapCause,'Restart did not reset');
 return results;
})()