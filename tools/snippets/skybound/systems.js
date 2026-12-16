/* ======================= SKYBOUND DEEP SYSTEMS (v13) =======================
   Completes the Batch 03 engineering systems that the v12 port left out and
   wires them into the playable Circuit 13:
   - predictive corner-speed envelope (2.8 g corner target, 8.2 m/s2 braking)
   - 12-sector pressure containment grid (integrity / pressure / temperature)
   - wall-breach damage, emergency sector isolation (+3 s) and hull patching
   - cabin thermal loop and ERS regenerative braking into NOS
   - mag-lock stability reserve that feeds back into lateral grip
   - checkpoint split timing with persisted personal-best sectors
   - alert banner, telemetry trace and sector strip on the Skybound HUD */
const VR_SB_SYS_VERSION=13;
const VR_SB_SPLIT_KEY="voltSkySectorSplits1";
const VR_SB_SECTOR_COUNT=12;

/* ---------- predictive corner-speed envelope ---------- */
function vrSkyboundBuildEnvelope(R){
 if(!R)return null;
 if(R.envelope)return R.envelope;
 const L=R.L,env=new Float32Array(L+1);
 const aLat=9.81*VR_SKYBOUND.cornerG;
 for(let i=0;i<=L;i++){
  const k=abs(R.tab[i].k);
  env[i]=k>1e-6?Math.sqrt(aLat/k):999;
 }
 // Backward braking pass: every metre knows the speed from which the next
 // corner can still be made under 8.2 m/s2 braking (about 0.84 g dry).
 const aBrake=8.2;
 for(let i=L-1;i>=0;i--){
  const reach=Math.sqrt(env[i+1]*env[i+1]+2*aBrake);
  if(reach<env[i])env[i]=reach;
 }
 const cap=VR_SKYBOUND.boostMaxSpeed+10;
 for(let i=0;i<=L;i++)if(env[i]>cap)env[i]=cap;
 R.envelope=env;
 R.envelopeBrake=aBrake;
 R.envelopeLat=aLat;
 return env;
}
function vrSkyboundEnvelopeQuery(s,v){
 const R=VR_SKYBOUND_ROUTE;
 if(!R||!R.envelope)return null;
 s=clamp(Number.isFinite(s)?s:0,0,R.L);
 v=v===undefined?abs(player.v):Number(v);
 const i=clamp(Math.round(s),0,R.L);
 const target=R.envelope[i];
 // Locate the corner that currently binds the envelope (first upcoming point
 // whose corner speed is within 0.6 m/s of the target).
 let cornerIn=0,cornerKmh=target*3.6;
 for(let j=i+2;j<=min(R.L,i+760);j+=2){
  const k=abs(R.tab[j].k);
  if(k<2e-4)continue;
  const vc=Math.sqrt(R.envelopeLat/k);
  if(vc<=target+0.6){
   cornerIn=j-i;cornerKmh=vc*3.6;
   break;
  }
 }
 const over=v-target;
 const cue=over>2.6?"BRAKE NOW":over>0.7?"EASE OFF":"ON TARGET";
 return{
  s,target,targetKmh:target*3.6,cornerIn,cornerKmh,
  over,cue,brake:aBrakeFromQuery(over)
 };
}
function aBrakeFromQuery(over){
 return over>2.6?1:over>0.7?.55:0;
}

/* ---------- containment sectors ---------- */
function vrSkyboundSectorsInit(){
 vrSb.sectors=[];
 for(let i=0;i<VR_SB_SECTOR_COUNT;i++){
  vrSb.sectors.push({
   i,integrity:100,pressure:101.3,temperature:22,
   isolated:false,breaches:0
  });
 }
 vrSb.sectorIdx=0;
}
function vrSkyboundSectorIndexAt(s){
 const R=VR_SKYBOUND_ROUTE;
 if(!R)return 0;
 return clamp(Math.floor(clamp(s,0,R.L-1e-4)/(R.L/VR_SB_SECTOR_COUNT)),0,VR_SB_SECTOR_COUNT-1);
}
function vrSkyboundSectorAt(s){
 if(!vrSb.sectors||vrSb.sectors.length!==VR_SB_SECTOR_COUNT)vrSkyboundSectorsInit();
 return vrSb.sectors[vrSkyboundSectorIndexAt(s)];
}

/* ---------- split timing persistence ---------- */
function vrSkyboundLoadBestSplits(){
 try{
  const raw=localStorage.getItem(VR_SB_SPLIT_KEY);
  if(!raw)return null;
  const o=JSON.parse(raw);
  if(o&&Array.isArray(o.splits)&&o.splits.length===VR_SB_SECTOR_COUNT&&
     o.splits.every(n=>Number.isFinite(Number(n)))&&Number.isFinite(Number(o.total))){
   return{splits:o.splits.map(Number),total:Number(o.total)};
  }
 }catch(e){}
 return null;
}
function vrSkyboundSaveBestSplits(data){
 try{localStorage.setItem(VR_SB_SPLIT_KEY,JSON.stringify(data));return true;}catch(e){return false;}
}
function vrSkyboundFinishRecord(){
 if(vrSb.finishRecorded)return !!vrSb.finishRecordSaved;
 vrSb.finishRecorded=true;vrSb.finishRecordSaved=false;
 if(vrSb.cp<VR_SB_SECTOR_COUNT||vrSb.runSplits.length<VR_SB_SECTOR_COUNT)return false;
 const total=elapsed;
 const prev=vrSb.bestSplits;
 if(!prev||total<prev.total){
  const data={splits:vrSb.runSplits.slice(0,VR_SB_SECTOR_COUNT),total};
  vrSb.bestSplits=data;
  vrSb.finishRecordSaved=vrSkyboundSaveBestSplits(data);
 }
 return vrSb.finishRecordSaved;
}

/* ---------- ERS regenerative braking (called from physics) ---------- */
function vrSkyboundRegen(dt,braking,vf,grounded,wrecked){
 if(trackIndex!==VR_SKYBOUND_INDEX||!VR_SKYBOUND_ROUTE)return;
 if(!grounded||wrecked||braking<.12||vf<6)return;
 const rate=(4.2+clamp(vf/45,0,1.4)*7.4)*braking;
 const room=100-player.nitro;
 if(room<=0.01)return;
 const add=min(room,rate*dt);
 if(add<=0)return;
 player.nitro+=add;
 vrSb.ers+=add;
 vrSb.regenRate=rate;
 vrSb.regenPulse=1;
}
function vrSkyboundGripFactor(){
 if(!vrSb.sectors)return 1;
 return .78+.22*clamp(vrSb.stability/100,0,1);
}

/* ---------- wall breach, sector isolation, emergency hull patch ---------- */
function vrSkyboundAlert(kicker,text,color,dur=2.0){
 vrSb.alert={kicker,text,color:color||"#ffb14d"};
 vrSb.alertT=dur;
 const al=$("skyAlert");
 if(al){
  al.classList.remove("hide");
  al.style.borderColor=vrSb.alert.color;
  al.style.boxShadow="0 0 34px "+vrSb.alert.color+"55,inset 0 0 22px "+vrSb.alert.color+"22";
  const k=$("skyAlertKicker"),t=$("skyAlertText");
  if(k){k.textContent=kicker;k.style.color=vrSb.alert.color;}
  if(t)t.textContent=text;
 }
}
function vrSkyboundWallImpact(side,impact,s){
 if(trackIndex!==VR_SKYBOUND_INDEX||!VR_SKYBOUND_ROUTE)return null;
 const R=VR_SKYBOUND_ROUTE;
 impact=max(0,Number(impact)||0);
 s=clamp(Number.isFinite(s)?s:player.s,0,R.L);
 if(!vrSb.sectors||vrSb.sectors.length!==VR_SB_SECTOR_COUNT)vrSkyboundSectorsInit();
 const idx=vrSkyboundSectorIndexAt(s);
 const sec=vrSb.sectors[idx];
 const dmg=clamp(6+impact*1.35,6,26);
 sec.integrity=max(0,sec.integrity-dmg);
 sec.breaches++;
 sec.temperature=min(60,sec.temperature+2.2+impact*.12);
 sec.pressure=max(88,sec.pressure-.8-impact*.08);
 vrSb.collisions++;
 vrSb.breaches++;
 vrSb.hull=max(0,vrSb.hull-clamp(2.5+impact*.55,2.5,11));
 vrSb.stability=max(15,vrSb.stability-clamp(16+impact*1.9,16,46));
 vrSb.lastHitAt=elapsed;
 shake=max(shake,min(1.15,.35+impact*.035));
 // sparks + vapour burst on the wall that was struck
 const bx=side*8.45,bs=clamp(s,1,R.L-2);
 vrBurstAt(bs,bx,0x9fe8ff,12+min(14,Math.round(impact)),7+impact*.25);
 if(impact>6)vrBurstAt(bs,bx,0xffc554,10,6);
 let event="breach";
 if(sec.integrity<50){
  sec.integrity=85;
  sec.pressure=101.3;
  sec.temperature=min(sec.temperature,28);
  sec.isolated=true;
  vrSb.isoFlash=1.6;
  vrSb.isoFlashSector=idx;
  vrSb.isolations++;
  vrSb.penalty+=3;
  elapsed+=3;
  event="isolation";
  vrSkyboundAlert("CONTAINMENT","SECTOR "+String(idx+1).padStart(2,"0")+" ISOLATED · +3.0s PENALTY","#ff5b6e",2.4);
  announce("SECTOR "+String(idx+1).padStart(2,"0")+" ISOLATED · +3.0s",1.5,"#ff6b8e");
  beep(90,.34,.2,"sawtooth");
  setTimeout(()=>beep(70,.32,.18,"sawtooth"),170);
 }else if(vrSb.hull<=0){
  vrSb.hull=48;
  vrSb.penalty+=2.5;
  elapsed+=2.5;
  event="emergency";
  vrSkyboundAlert("HULL CRITICAL","EMERGENCY CONTAINMENT PATCH · +2.5s","#ff8a3d",2.4);
  announce("HULL CRITICAL · EMERGENCY PATCH +2.5s",1.5,"#ff8a3d");
  beep(72,.4,.22,"square");
 }else{
  vrSkyboundAlert("VESSEL BREACH","SECTOR "+String(idx+1).padStart(2,"0")+" HULL "+Math.round(sec.integrity)+"% · "+sec.pressure.toFixed(1)+" kPa","#ffb14d",1.7);
  announce("VESSEL WALL · BREACH",.7,"#ff6b8e");
  beep(110,.18,.14,"square");
 }
 return{
  event,sector:idx,integrity:sec.integrity,pressure:sec.pressure,
  hull:vrSb.hull,stability:vrSb.stability,penalty:vrSb.penalty,
  collisions:vrSb.collisions,isolations:vrSb.isolations
 };
}

/* ---------- per-step systems update (called from physics) ---------- */
function vrSkyboundSystems(dt){
 const R=VR_SKYBOUND_ROUTE;
 if(!R||trackIndex!==VR_SKYBOUND_INDEX)return;
 if(!vrSb.sectors||vrSb.sectors.length!==VR_SB_SECTOR_COUNT)vrSkyboundSectorsInit();
 const s=clamp(player.s,0,R.L-1e-4);
 const v=abs(player.v);
 const k=curvature(s);
 const cornerG=v*v*abs(k)/9.81;
 const signedLat=v*v*k/9.81;
 const dv=(player.v-(vrSb.prevV||0))/max(dt,1e-4);
 vrSb.prevV=player.v;
 const aLong=clamp(dv,-45,35);
 const gTarget=min(6.5,Math.hypot(signedLat,aLong/9.81));
 vrSb.g=smooth(vrSb.g,gTarget,6,dt);
 vrSb.peakG=max(vrSb.peakG,vrSb.g);
 vrSb.cornerG=smooth(vrSb.cornerG===undefined?0:vrSb.cornerG,cornerG,8,dt);
 // mag-lock stability reserve: excess corner load, lateral slide and boost heat
 const over=max(0,cornerG-VR_SKYBOUND.cornerG);
 const desired=clamp(100-over*26-abs(player.w)*.55-(player.boost?5:0),20,100);
 vrSb.stability+=(desired-vrSb.stability)*(1-Math.exp(-1.8*dt));
 // sector life-support loop
 const idx=vrSkyboundSectorIndexAt(s);
 if(idx!==vrSb.sectorIdx)vrSb.sectorIdx=idx;
 const sec=vrSb.sectors[idx];
 const targetTemp=22+(player.boost?3:0)+clamp(v/120,0,1)*1.6;
 sec.temperature+=(targetTemp-sec.temperature)*(1-Math.exp(-.42*dt));
 sec.pressure+=(101.3-sec.pressure)*(1-Math.exp(-.5*dt));
 if(!sec.isolated&&sec.integrity<100)sec.integrity=min(100,sec.integrity+.28*dt);
 if(vrSb.isoFlash>0){
  vrSb.isoFlash=max(0,vrSb.isoFlash-dt);
  if(vrSb.isoFlash<=0&&vrSb.sectors[vrSb.isoFlashSector])vrSb.sectors[vrSb.isoFlashSector].isolated=false;
 }
 // slow nanite repair once clear of the wall for 3 s in a healthy sector
 if(elapsed-(vrSb.lastHitAt||-99)>3&&sec.integrity>55&&vrSb.hull<100){
  vrSb.hull=min(100,vrSb.hull+1.1*dt);
 }
 vrSb.temperature=sec.temperature;
 vrSb.pressure=sec.pressure;
 if(vrSb.regenPulse>0){
  vrSb.regenPulse=max(0,vrSb.regenPulse-dt*4);
  if(vrSb.regenPulse<=0)vrSb.regenRate=0;
 }
 if(vrSb.alertT>0)vrSb.alertT=max(0,vrSb.alertT-dt);
}

/* ---------- reset (called from vrSkyboundReset) ---------- */
function vrSkyboundResetSystems(){
 vrSb.hull=100;vrSb.stability=100;vrSb.g=0;vrSb.peakG=0;vrSb.cornerG=0;
 vrSb.ers=0;vrSb.regenRate=0;vrSb.regenPulse=0;
 vrSb.penalty=0;vrSb.isolations=0;vrSb.collisions=0;vrSb.breaches=0;
 vrSb.prevV=0;vrSb.lastHitAt=-99;
 vrSb.isoFlash=0;vrSb.isoFlashSector=-1;vrSb.alertT=0;vrSb.alert=null;
 vrSb.runSplits=[];vrSb.splitDeltas=[];vrSb.lastDelta=null;
 vrSb.finishRecorded=false;vrSb.finishRecordSaved=false;
 vrSb.trace={v:[],g:[],st:[]};
 vrSkyboundSectorsInit();
 vrSb.bestSplits=vrSkyboundLoadBestSplits();
 const al=$("skyAlert");if(al)al.classList.add("hide");
 if(vrSb.emergencyMat)vrSb.emergencyMat.opacity=0;
 if(vrSb.emergencyMeshes)for(const m of vrSb.emergencyMeshes)m.visible=false;
}

/* ---------- world animation: halos, elevators, drones, dust, alerts ---------- */
function vrSkyboundAnimateSystems(dt,t,alt){
 const R=VR_SKYBOUND_ROUTE;if(!R)return;
 if(vrSb.orbitals){
  for(const o of vrSb.orbitals)o.group.rotation.y=t*o.speed*o.dir;
 }
 if(vrSb.elevatorPods&&vrSb.elevators){
  const mesh=vrSb.elevatorPods.mesh,glow=vrSb.elevatorPods.glow;
  for(let i=0;i<vrSb.elevators.length;i++){
   const e=vrSb.elevators[i];
   const u=.5+.5*sin(t*e.speed+e.phase);
   const y=e.lo+(e.hi-e.lo)*u;
   const x=cos(e.a)*e.rr,z=sin(e.a)*e.rr;
   const q=vrSbTmpQ.setFromAxisAngle(VR_SB_UP,PI/2-e.a);
   vrSbTmpM.compose(vrSbTmpP.set(x,y,z),q,vrSbTmpS.set(4.6,7.2,4.2));
   mesh.setMatrixAt(i,vrSbTmpM);
   vrSbTmpM.compose(vrSbTmpP.set(x+cos(e.a)*.7,y,z+sin(e.a)*.7),q,vrSbTmpS.set(4.9,.34,4.5));
   glow.setMatrixAt(i,vrSbTmpM);
  }
  mesh.instanceMatrix.needsUpdate=true;glow.instanceMatrix.needsUpdate=true;
 }
 if(vrSb.drones){
  const list=vrSb.drones.list,mesh=vrSb.drones.mesh;
  for(let i=0;i<list.length;i++){
   const d=list[i],a=d.a+t*d.speed;
   const x=cos(a)*d.r,z=sin(a)*d.r,y=d.y+sin(t*.6+d.phase)*d.bob;
   vrSbTmpM.compose(vrSbTmpP.set(x,y,z),vrSbTmpQ.setFromAxisAngle(VR_SB_UP,-a),vrSbTmpS.set(d.sc,d.sc*.7,d.sc*1.6));
   mesh.setMatrixAt(i,vrSbTmpM);
  }
  mesh.instanceMatrix.needsUpdate=true;
 }
 if(vrSb.dust)vrSb.dust.rotation.y=t*.012;
 if(vrSb.stormMat){
  const low=clamp(1-alt/.38,0,1);
  const f=Math.pow(max(0,sin(t*.83+sin(t*1.7)*1.9)),28);
  vrSb.stormMat.opacity=low*f*.9;
 }
 if(vrSb.emergencyMat){
  const sec=vrSb.sectors&&vrSb.sectors[vrSb.sectorIdx];
  const low=!!((sec&&(sec.integrity<72||sec.isolated))||vrSb.hull<65||vrSb.isoFlash>0);
  const pulse=.32+.48*(.5+.5*sin(t*10));
  vrSb.emergencyMat.opacity=low?pulse:0;
  if(vrSb.emergencyMeshes)for(const m of vrSb.emergencyMeshes)m.visible=low;
 }
 if(vrSb.corePulseMat){
  const p=.55+.45*sin(t*3.4);
  vrSb.corePulseMat.color.setRGB(.37+.29*p,.95-.48*p,1);
 }
}

/* ---------- results lines ---------- */
function vrSkyboundResultLines(){
 const saved=vrSkyboundFinishRecord();
 return "ALTITUDE &nbsp; <b>72.4 KM · "+vrSb.cp+"/12 CHECKPOINTS</b><br>"+
  "PEAK G &nbsp; <b>"+vrSb.peakG.toFixed(2)+" G</b> &nbsp;·&nbsp; MAG-LOCK <b>"+Math.round(vrSb.stability)+"%</b> &nbsp;·&nbsp; HULL <b>"+Math.round(vrSb.hull)+"%</b><br>"+
  "CONTAINMENT &nbsp; <b>"+vrSb.isolations+" ISO · +"+vrSb.penalty.toFixed(1)+"s</b> &nbsp;·&nbsp; ERS <b>"+vrSb.ers.toFixed(1)+" U</b>"+
  (saved?" &nbsp;·&nbsp; <b>★ SECTOR RECORD</b>":"")+
  "<br>";
}

/* ---------- telemetry trace canvas ---------- */
function vrSkyboundTraceDraw(){
 const cv=$("skyTrace");
 if(!cv||!cv.getContext)return;
 if(!vrSb.traceCtx)vrSb.traceCtx=cv.getContext("2d");
 const g=vrSb.traceCtx,w=cv.width,h=cv.height;
 if(!vrSb.trace)vrSb.trace={v:[],g:[],st:[]};
 const tr=vrSb.trace;
 tr.v.push(clamp(abs(player.v)*3.6/460,0,1));
 tr.g.push(clamp(vrSb.g/4.5,0,1));
 tr.st.push(clamp(vrSb.stability/100,0,1));
 while(tr.v.length>84){tr.v.shift();tr.g.shift();tr.st.shift();}
 g.clearRect(0,0,w,h);
 g.fillStyle="#030b18";g.fillRect(0,0,w,h);
 g.strokeStyle="#7fd8ff14";g.lineWidth=1;
 for(let x=0;x<=w;x+=w/6){g.beginPath();g.moveTo(x+.5,0);g.lineTo(x+.5,h);g.stroke();}
 g.beginPath();g.moveTo(0,h-11.5);g.lineTo(w,h-11.5);g.stroke();
 const line=(arr,color,width)=>{
  g.beginPath();
  for(let i=0;i<arr.length;i++){
   const x=w-(arr.length-1-i)*(w/83);
   const y=h-2-arr[i]*(h-5);
   if(i===0)g.moveTo(x,y);else g.lineTo(x,y);
  }
  g.strokeStyle=color;g.lineWidth=width;g.lineJoin="round";g.stroke();
 };
 line(tr.st,"#a878ff",1.1);
 line(tr.g,"#ffb14d",1.3);
 line(tr.v,"#63efff",1.6);
 g.fillStyle="#6f8fb5";g.font="700 7px Arial";g.textAlign="left";
 g.fillText("SPD / G / SYS",4,9);
}
