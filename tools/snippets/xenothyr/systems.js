/* ======================= XENOTHYR — SYSTEMS (v14) =======================
   The playable Aethryn layer on top of the route and world:
     - capacitor energy shared by Quantum Boost and four active abilities
     - Phase Shift (Q) dimensional gateways with checkpoint-safe jumps
     - Energy Shield (E) absorbing wall impacts
     - Gravity Override (G) magnetic traction / inversion stabilisation
     - Spatial Echo (Z) five real delayed transforms
     - hull integrity, matter reconstruction (+3 s), g-load telemetry
     - 18 persisted checkpoint splits, results telemetry
     - Axiom-01 top-speed model (522 km/h / 644.4 km/h boost)
   All physics hooks are guarded by trackIndex === VR_XENO_INDEX so the other
   thirteen circuits are untouched. */
const VR_XN_SYS_VERSION=14;

let vrXe={
 ready:false,hudOn:false,cp:0,cpTimes:[],runSplits:[],splitDeltas:[],lastDelta:null,
 bestSplits:null,finishRecorded:false,finishRecordSaved:false,
 hull:100,g:0,peakG:0,impacts:0,phaseJumps:0,reconstructions:0,penalty:0,boostUsed:0,topSpeedKmh:0,
 phaseT:0,shieldT:0,gravityT:0,echoT:0,cd:{phase:0,shield:0,gravity:0,echo:0},
 gateNear:null,alertT:0,alertKicker:"",alertText:"",alertColor:"#ffb14d",
 bannerT:0,bannerKicker:"",bannerTitle:"",bannerSub:"",bannerColor:"#6fd8ff",
 zoneIdx:-1,regionIdx:-1,inRoll:false,inHelix:false,inCore:false,lastSafeS:0,lastHitAt:-99,
 history:[],echoMeshes:[],auraBuilt:false,shieldMesh:null,phaseAura:null,gravityRings:null,
 skyMat:null,sky:null,tex:{},marks:null,stat:{},tesseracts:[],tesseractEdges:null,tesseractDots:null,
 movers:null,moverData:[],drones:null,droneData:[],coreRings:[],coreArms:[],phaseSpins:[],dishes:[],haloRings:[],
 oceanMat:null,coreMat:null,planet:null,planetRing:null,moons:[],swarm:null,beaconMat:null,
 checkpointGlowMat:null,finishGlowMat:null,boostLabel:null,gatePromptOn:false,
 fogPal:null,lights:{},systemStat:{}
};

/* ---------- ability rules ---------- */
const VR_XN_ABILITY={
 phase:{cost:VR_XENO.phaseCost,dur:VR_XENO.phaseDur,cd:VR_XENO.phaseCd,label:"PHASE SHIFT",color:"#b58cff",key:"Q",freq:910},
 shield:{cost:VR_XENO.shieldCost,dur:VR_XENO.shieldDur,cd:VR_XENO.shieldCd,label:"ENERGY SHIELD",color:"#5ff2ff",key:"E",freq:640},
 gravity:{cost:VR_XENO.gravityCost,dur:VR_XENO.gravityDur,cd:VR_XENO.gravityCd,label:"GRAVITY OVERRIDE",color:"#ffb45c",key:"G",freq:520},
 echo:{cost:VR_XENO.echoCost,dur:VR_XENO.echoDur,cd:VR_XENO.echoCd,label:"SPATIAL ECHO",color:"#ff6fd8",key:"Z",freq:780}
};

function vrXnGravityField(s){
 return vrXnHelixAt(s)||vrXnRollAt(s)||abs(curvature(s))>.0032||abs(vrBankAt(s))>.16;
}
function vrXnAbilityState(name){
 const r=VR_XN_ABILITY[name];
 const t=name==="phase"?vrXe.phaseT:name==="shield"?vrXe.shieldT:name==="gravity"?vrXe.gravityT:vrXe.echoT;
 const cd=vrXe.cd[name]||0;
 const energy=player.nitro;
 let reason="";
 if(cd>0)reason="RECHARGE";
 else if(energy<r.cost)reason="ENERGY";
 else if(name==="gravity"&&!vrXnGravityField(player.s))reason="NO FIELD";
 return{t,cd,energy,cost:r.cost,active:t>0,ready:!reason&&t<=0,reason};
}
function vrXnNearestGate(s){
 const R=VR_XENO_ROUTE;if(!R)return null;
 let best=null;
 for(const g of R.phaseGates){
  if(g.used)continue;
  const d=g.s-s;
  if(d>=-3&&d<=150){
   if(!best||d<best.d)best={gate:g,d};
  }
 }
 return best;
}
function vrXnPhaseJump(gate){
 const R=VR_XENO_ROUTE;if(!R||!gate)return false;
 const from=player.s;
 const exitS=clamp(gate.exitS,0,R.L-8);
 gate.used=true;
 vrXe.phaseJumps++;
 vrXe.history.length=0;
 player.s=exitS;player.prevS=exitS;
 player.x=0;player.prevX=0;player.w=0;player.vx=0;
 player.yaw=0;player.prevYaw=0;player.yawVel=0;
 player.u=max(abs(player.v),34);player.v=player.u;
 player.air=false;player.airH=0;player.vy=0;player.airPitch=0;player.airRoll=0;player.airSpin=0;player.roof=false;
 player.pitch=grade(exitS);
 renderPlayer.s=exitS;renderPlayer.x=0;renderPlayer.yaw=0;renderPlayer.pitch=player.pitch;
 renderPlayer.airH=0;renderPlayer.airRoll=0;renderPlayer.airSpin=0;
 placeCar(hero,exitS,0,0);
 snapCamera=true;
 vrXe.lastSafeS=exitS;
 vrXe.gateNear=null;
 for(let i=0;i<20;i++)vrBurstAt(exitS,(Math.random()-.5)*8,0xb58cff,1,7);
 announce("PHASE JUMP · +"+Math.round(exitS-from)+" M",1.25,"#c9a2ff");
 beep(910,.24,.1,"triangle");
 setTimeout(()=>beep(1360,.2,.075,"triangle"),85);
 setTimeout(()=>beep(1720,.14,.05,"triangle"),170);
 return true;
}
function vrXnActivate(name){
 if(trackIndex!==VR_XENO_INDEX||!VR_XENO_ROUTE)return false;
 if(state!=="race")return false;
 const rule=VR_XN_ABILITY[name];if(!rule)return false;
 const cd=vrXe.cd[name]||0;
 if(cd>0){
  announce(rule.label+" · RECHARGING "+Math.ceil(cd)+"s",.8,"#ffb45c");
  beep(140,.1,.06,"square");
  return false;
 }
 if(player.nitro<rule.cost-1e-6){
  announce("INSUFFICIENT CAPACITOR ENERGY",.85,"#ff5b6e");
  beep(120,.12,.07,"square");
  return false;
 }
 if(name==="gravity"&&!vrXnGravityField(player.s)){
  announce("GRAVITY FIELD NOT DETECTED",.95,"#ffb45c");
  beep(155,.11,.065,"square");
  return false;
 }
 player.nitro=max(0,player.nitro-rule.cost);
 vrXe.cd[name]=rule.cd;
 if(name==="phase"){
  vrXe.phaseT=rule.dur;
  const near=vrXnNearestGate(player.s);
  if(near){vrXnPhaseJump(near.gate);return true;}
  announce("PHASE SHIFT · DIMENSIONAL FIELD",1.05,"#c9a2ff");
  beep(rule.freq,.24,.1,"triangle");
  setTimeout(()=>beep(1240,.16,.06,"triangle"),80);
 }else if(name==="shield"){
  vrXe.shieldT=rule.dur;
  announce("ENERGY SHIELD · ONLINE",1.0,"#7df6ff");
  beep(rule.freq,.26,.1,"triangle");
  setTimeout(()=>beep(960,.2,.07,"triangle"),90);
 }else if(name==="gravity"){
  vrXe.gravityT=rule.dur;
  announce("GRAVITY OVERRIDE · TRACTION LOCK",1.05,"#ffcf7a");
  beep(rule.freq,.26,.11,"sawtooth");
  setTimeout(()=>beep(780,.22,.08,"triangle"),100);
 }else{
  vrXe.echoT=rule.dur;
  announce("SPATIAL ECHO · 5 PROJECTIONS",1.0,"#ff9be6");
  beep(rule.freq,.2,.09,"sine");
  setTimeout(()=>beep(1040,.16,.06,"sine"),75);
 }
 return true;
}

/* ---------- physics hooks ---------- */
function vrXnGripFactor(){
 if(trackIndex!==VR_XENO_INDEX)return 1;
 let f=1;
 if(vrXe.gravityT>0)f+=.42;
 if(vrXe.phaseT>0)f+=.08;
 if(vrXe.hull<35)f-=.07;
 return f;
}
function vrXnBoostCap(){
 if(trackIndex!==VR_XENO_INDEX)return 25;
 // Axiom-01 is the expedition craft: 522 km/h standard, 644.4 km/h quantum boost.
 if(spec&&spec.speed>=VR_XENO.maxSpeed)return VR_XENO.boostSpeed-VR_XENO.maxSpeed;
 return max(0,min(VR_XENO.boostSpeed-VR_XENO.maxSpeed,25+(VR_XENO.maxSpeed-spec.speed)*.35));
}
function vrXnMaxSpeed(boost,infectedNow){
 if(trackIndex!==VR_XENO_INDEX)return spec.speed+25+(infectedNow?10:0);
 const base=spec.speed>=VR_XENO.maxSpeed?VR_XENO.maxSpeed:min(VR_XENO.maxSpeed,spec.speed+22);
 return boost?VR_XENO.boostSpeed:base;
}
function vrXnPassiveRecharge(){
 return trackIndex===VR_XENO_INDEX?4.5:3.45;
}
function vrXnLateralForce(dt){
 // Magnetic track transformation: gravity's lateral component follows the full
 // 3D frame. In the Dimensional Fold a magnetic hold cancels most of it, and
 // Gravity Override locks the car to the ribbon.
 if(trackIndex!==VR_XENO_INDEX||!VR_XENO_ROUTE)return;
 const f=vrXnFrame(player.s);
 const rollW=vrXnRollWeight(player.s);
 const grav=-9.81*f.R.y;
 const hold=vrXe.gravityT>0?.07:lerp(1,.26,rollW);
 player.w+=grav*hold*dt;
 const center=vrXe.gravityT>0?1.55:(rollW>.01?.95:.10);
 const damp=vrXe.gravityT>0?.34:(rollW>.01?.26:.10);
 player.w+=(-player.x*center-player.w*damp)*dt;
}
function vrXnWallImpact(side,impact,s){
 if(trackIndex!==VR_XENO_INDEX)return{event:"none"};
 impact=max(0,Number(impact)||0);
 if(vrXe.shieldT>0){
  vrXe.impacts++;
  player.u*=.95;player.w=-side*1.2;
  shake=min(1,shake+.22);
  vrBurstAt(s,side*8.8,0x63efff,10+min(8,Math.round(impact)),6+impact*.2);
  announce("SHIELD ABSORPTION",.7,"#7df6ff");
  beep(290,.1,.06,"triangle");
  return{event:"absorbed",hull:+vrXe.hull.toFixed(1),shield:true};
 }
 const dmg=clamp(4.5+impact*1.15,5,24);
 vrXe.hull=max(0,vrXe.hull-dmg);
 vrXe.impacts++;
 vrXe.lastHitAt=elapsed;
 shake=min(1.25,shake+.35+impact*.012);
 damage=min(1,damage+.5);
 crash(.82);
 vrBurstAt(s,side*8.8,0xffb347,14+min(12,Math.round(impact)),7+impact*.22);
 announce("HULL IMPACT · -"+Math.round(dmg)+"%",.78,"#ff6b8e");
 beep(95,.2,.14,"square");
 const out={event:"impact",damage:+dmg.toFixed(1),hull:+vrXe.hull.toFixed(1),shield:false};
 if(vrXe.hull<=0)vrXnReconstruct();
 return out;
}
function vrXnReconstruct(){
 const R=VR_XENO_ROUTE;if(!R)return;
 vrXe.hull=65;
 vrXe.reconstructions++;
 vrXe.penalty+=3;
 elapsed+=3;
 vrXe.history.length=0;
 vrXe.phaseT=0;vrXe.shieldT=0;vrXe.gravityT=0;vrXe.echoT=0;
 const cpS=vrXe.cp>0?R.checkpoints[Math.min(vrXe.cp-1,R.checkpoints.length-1)].s:0;
 const s=clamp(cpS+8,0,R.L-20);
 player.s=s;player.prevS=s;player.x=0;player.prevX=0;
 player.yaw=0;player.prevYaw=0;player.yawVel=0;
 player.u=26;player.v=26;player.w=0;player.vx=0;
 player.wreck=0;player.takenDown=0;player.recover=0;
 player.air=false;player.airH=0;player.vy=0;player.airPitch=0;player.airRoll=0;player.airSpin=0;player.roof=false;
 player.pitch=grade(s);
 renderPlayer.s=s;renderPlayer.x=0;renderPlayer.yaw=0;renderPlayer.pitch=player.pitch;renderPlayer.airH=0;renderPlayer.airRoll=0;renderPlayer.airSpin=0;
 placeCar(hero,s,0,0);
 snapCamera=true;
 vrXe.lastSafeS=s;
 announce("MATTER RECONSTRUCTED · +3.0 SEC",1.65,"#ffb45c");
 beep(150,.26,.14,"sawtooth");
 setTimeout(()=>beep(110,.3,.1,"sawtooth"),130);
}

/* ---------- per-physics-step systems ---------- */
function vrXnSystems(dt){
 if(trackIndex!==VR_XENO_INDEX||!VR_XENO_ROUTE)return;
 for(const k of ["phase","shield","gravity","echo"]){
  if(vrXe.cd[k]>0)vrXe.cd[k]=max(0,vrXe.cd[k]-dt);
 }
 if(vrXe.phaseT>0)vrXe.phaseT=max(0,vrXe.phaseT-dt);
 if(vrXe.shieldT>0)vrXe.shieldT=max(0,vrXe.shieldT-dt);
 if(vrXe.gravityT>0)vrXe.gravityT=max(0,vrXe.gravityT-dt);
 if(vrXe.echoT>0)vrXe.echoT=max(0,vrXe.echoT-dt);
 // g-load telemetry from real curvature + speed
 const raw=abs(player.v)*abs(player.v)*abs(curvature(player.s))/9.81;
 vrXe.g=smooth(vrXe.g,raw,9,dt);
 if(vrXe.g>vrXe.peakG)vrXe.peakG=vrXe.g;
 if(player.boost)vrXe.boostUsed+=dt;
 vrXe.topSpeedKmh=max(vrXe.topSpeedKmh,Math.round(abs(player.v)*3.6));
 // slow nanite repair when clear of impacts
 if(elapsed-vrXe.lastHitAt>4&&vrXe.hull<100)vrXe.hull=min(100,vrXe.hull+0.45*dt);
 vrXe.gateNear=vrXnNearestGate(player.s);
}

/* ---------- checkpoints, gates, regions ---------- */
function vrXnLoadBestSplits(){
 try{
  const o=JSON.parse(localStorage.getItem(VR_XENO.splitKey)||"null");
  if(o&&Array.isArray(o.splits)&&o.splits.length===VR_XENO.checkpoints&&Number.isFinite(o.total))return o;
 }catch(e){}
 return null;
}
function vrXnSaveBestSplits(data){
 try{localStorage.setItem(VR_XENO.splitKey,JSON.stringify(data));}catch(e){}
}
function vrXnFinishRecord(){
 if(trackIndex!==VR_XENO_INDEX||vrXe.finishRecordSaved)return;
 vrXe.finishRecordSaved=true;
 if(vrXe.runSplits.length!==VR_XENO.checkpoints)return;
 const total=elapsed;
 if(!vrXe.bestSplits||total<vrXe.bestSplits.total-1e-6){
  vrXe.bestSplits={total,splits:vrXe.runSplits.map(t=>+t.toFixed(2))};
  vrXe.finishRecorded=true;
  vrXnSaveBestSplits(vrXe.bestSplits);
 }
}
function vrXnResultLines(){
 const R=VR_XENO_ROUTE;
 const rec=vrXe.finishRecorded?" · NEW SECTOR RECORD":"";
 return (
  "DISTRICTS &nbsp; <b>6 / 6 · "+vrXe.cp+"/18 CHECKPOINTS</b><br>"+
  "PHASE JUMPS &nbsp; <b>"+vrXe.phaseJumps+"</b> &nbsp;·&nbsp; PEAK G &nbsp; <b>"+vrXe.peakG.toFixed(2)+" G</b><br>"+
  "HULL &nbsp; <b>"+vrXe.hull.toFixed(0)+"%</b> &nbsp;·&nbsp; RECONSTRUCTIONS &nbsp; <b>"+vrXe.reconstructions+
   (vrXe.penalty>0?" (+"+vrXe.penalty.toFixed(1)+" s)":"")+"</b>"+
  (vrXe.bestSplits?" &nbsp;·&nbsp; BEST &nbsp; <b>"+formatTime(vrXe.bestSplits.total)+rec+"</b>":"")+"<br>"
 );
}
function vrXnBanner(kicker,title,sub,color){
 vrXe.bannerKicker=kicker;vrXe.bannerTitle=title;vrXe.bannerSub=sub||"";
 vrXe.bannerColor=color||"#6fd8ff";vrXe.bannerT=3.4;
}
function vrXnStep(prevS,s,dt){
 if(trackIndex!==VR_XENO_INDEX||!VR_XENO_ROUTE)return;
 const R=VR_XENO_ROUTE;
 // ordered checkpoint gates + persisted cumulative splits
 while(vrXe.cp<R.checkpoints.length){
  const cp=R.checkpoints[vrXe.cp];
  if(s<cp.s)break;
  vrXe.cp++;
  vrXe.cpTimes.push(elapsed);
  vrXe.runSplits.push(elapsed);
  let delta=null;
  if(vrXe.bestSplits&&Number.isFinite(vrXe.bestSplits.splits[vrXe.cp-1])){
   delta=elapsed-vrXe.bestSplits.splits[vrXe.cp-1];
   vrXe.lastDelta=delta;
   vrXe.splitDeltas.push(delta);
  }else{
   vrXe.lastDelta=null;
   vrXe.splitDeltas.push(null);
  }
  if(cp.finish)break;
  player.nitro=min(100,player.nitro+14);
  vrXe.hull=min(100,vrXe.hull+4);
  vrXe.lastSafeS=cp.s+6;
  if(!R.checkpoints[vrXe.cp-1].finish){
   const dTxt=delta===null?"":" · "+(delta<=0?"-":"+")+abs(delta).toFixed(2)+"s";
   announce("CHECKPOINT "+String(vrXe.cp).padStart(2,"0")+" / 18"+dTxt+" · +14 ENERGY",1.15,"#7df6ff");
   beep(880,.09,.07,"triangle");
   if(delta!==null)beep(delta<=0?1320:620,.07,.05,"triangle");
  }
 }
 // dimensional gateways: crossing one while Phase Shift is active warps ahead
 for(const g of R.phaseGates){
  if(g.used)continue;
  if(prevS<g.s&&s>=g.s&&vrXe.phaseT>0){
   vrXnPhaseJump(g);
   s=player.s;
   break;
  }
 }
 const zone=vrXnZoneIndexAt(s),region=vrXnRegionIndexAt(s);
 if(region!==vrXe.regionIdx&&elapsed>.35){
  vrXe.regionIdx=region;
  const meta=VR_XN_REGION_META[region];
  vrXnBanner("DISTRICT "+String(region+1).padStart(2,"0")+" / 06",meta.name,meta.sub,meta.color);
  beep(region===4?190:240,.32,.09,"sine");
  setTimeout(()=>beep(region===4?285:360,.34,.075,"sine"),120);
  if(region===2){setTimeout(()=>beep(480,.3,.07,"triangle"),240);}
 }
 if(zone!==vrXe.zoneIdx)vrXe.zoneIdx=zone;
 const rollNow=vrXnRollAt(s),helixNow=vrXnHelixAt(s),coreNow=vrXnCoreAt(s);
 if(rollNow&&!vrXe.inRoll){
  announce("DIMENSIONAL FOLD · 360° FRAME INVERSION",1.5,"#c9a2ff");
  beep(420,.3,.11,"sine");setTimeout(()=>beep(630,.26,.08,"sine"),110);
 }else if(!rollNow&&vrXe.inRoll){
  beep(760,.16,.07,"triangle");
 }
 if(helixNow&&!vrXe.inHelix){
  announce("GRAVITATIONAL CORE · HELIX ASCENT +165 M",1.55,"#ffcf7a");
  beep(180,.34,.13,"sawtooth");setTimeout(()=>beep(270,.3,.09,"sawtooth"),140);
 }else if(!helixNow&&vrXe.inHelix){
  announce("REACTOR EXIT · ORBITAL APPROACH",1.2,"#ffcf7a");
  beep(540,.22,.09,"triangle");
 }
 vrXe.inRoll=rollNow;vrXe.inHelix=helixNow;vrXe.inCore=coreNow;
}

/* ---------- reset ---------- */
function vrXnResetSystems(){
 vrXe.cp=0;vrXe.cpTimes=[];vrXe.runSplits=[];vrXe.splitDeltas=[];vrXe.lastDelta=null;
 vrXe.finishRecordSaved=false;vrXe.finishRecorded=false;
 vrXe.hull=100;vrXe.g=0;vrXe.peakG=0;vrXe.impacts=0;vrXe.phaseJumps=0;vrXe.reconstructions=0;
 vrXe.penalty=0;vrXe.boostUsed=0;vrXe.topSpeedKmh=0;
 vrXe.phaseT=0;vrXe.shieldT=0;vrXe.gravityT=0;vrXe.echoT=0;
 vrXe.cd={phase:0,shield:0,gravity:0,echo:0};
 vrXe.gateNear=null;vrXe.alertT=0;vrXe.bannerT=0;
 vrXe.zoneIdx=-1;vrXe.regionIdx=-1;vrXe.inRoll=false;vrXe.inHelix=false;vrXe.inCore=false;
 vrXe.lastSafeS=0;vrXe.lastHitAt=-99;vrXe.history=[];
 vrXe.bestSplits=vrXnLoadBestSplits();
 const R=VR_XENO_ROUTE;
 if(R)for(const g of R.phaseGates)g.used=false;
 for(const m of vrXe.echoMeshes)if(m)m.visible=false;
 if(vrXe.shieldMesh)vrXe.shieldMesh.visible=false;
 if(vrXe.phaseAura)vrXe.phaseAura.visible=false;
 if(vrXe.gravityRings)vrXe.gravityRings.visible=false;
 if(vrXe.echoAura)vrXe.echoAura.visible=false;
}

/* ---------- delayed echo projections + ability auras (render side) ---------- */
function vrXnEchoProto(){
 if(vrXnEchoProto._geo)return vrXnEchoProto._geo;
 const B=(x,y,z,w,h,d,rx=0,ry=0,rz=0)=>{
  const m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(w,h,d));
  return{geo:unitBox,matrix:m};
 };
 const items=[
  B(0,.55,0,1.9,.44,4.6),
  B(0,.42,-2.35,1.45,.26,1.9,.12),
  B(0,.95,-.25,1.12,.42,1.65),
  B(0,1.12,2.15,2.25,.08,.5),
  B(1.12,.52,.45,.34,.34,2.35),
  B(-1.12,.52,.45,.34,.34,2.35),
  B(0,.3,-2.9,1.9,.08,.34)
 ];
 vrXnEchoProto._geo=vrSbMerge(items);
 return vrXnEchoProto._geo;
}
function vrXnEnsureAuras(){
 if(vrXe.auraBuilt)return;
 vrXe.auraBuilt=true;
 const echoGeo=vrXnEchoProto();
 for(let i=0;i<5;i++){
  const mat=new T.MeshBasicMaterial({
   color:0x8fe8ff,transparent:true,opacity:.42,blending:T.AdditiveBlending,
   depthWrite:false,toneMapped:false,side:T.DoubleSide
  });
  const m=new T.Mesh(echoGeo,mat);
  m.visible=false;m.frustumCulled=false;scene.add(m);
  vrXe.echoMeshes.push(m);
 }
 // shield: wireframe icosahedron + soft inner shell
 const sg=new T.Group();
 const so=new T.Mesh(new T.IcosahedronGeometry(2.75,2),new T.MeshBasicMaterial({color:0x7df6ff,wireframe:true,transparent:true,opacity:.34,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
 const si=new T.Mesh(new T.SphereGeometry(2.55,20,14),new T.MeshBasicMaterial({color:0x2fd8ff,transparent:true,opacity:.075,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
 sg.add(so,si);sg.visible=false;scene.add(sg);
 vrXe.shieldMesh=sg;vrXe.shieldOuter=so;vrXe.shieldInner=si;
 // phase aura: twin tilted rings
 const pg=new T.Group();
 const p1=new T.Mesh(new T.TorusGeometry(2.25,.055,6,40),new T.MeshBasicMaterial({color:0xc39bff,transparent:true,opacity:.7,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
 const p2=new T.Mesh(new T.TorusGeometry(2.8,.04,6,40),new T.MeshBasicMaterial({color:0xff7fe0,transparent:true,opacity:.45,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
 p1.rotation.x=PI/2;p2.rotation.y=PI/2;pg.add(p1,p2);pg.visible=false;scene.add(pg);
 vrXe.phaseAura=pg;
 // gravity override: flat traction rings
 const gg=new T.Group();
 const g1=new T.Mesh(new T.TorusGeometry(3.0,.07,6,40),new T.MeshBasicMaterial({color:0xffc46a,transparent:true,opacity:.82,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
 const g2=new T.Mesh(new T.TorusGeometry(4.05,.05,6,40),new T.MeshBasicMaterial({color:0x63efff,transparent:true,opacity:.55,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
 g1.rotation.x=PI/2;g2.rotation.x=PI/2;g1.position.y=-.18;g2.position.y=-.18;gg.add(g1,g2);gg.visible=false;scene.add(gg);
 vrXe.gravityRings=gg;
 // spatial echo: twin wobbling chronal rings
 const eg=new T.Group();
 const e1=new T.Mesh(new T.TorusGeometry(2.55,.05,6,40),new T.MeshBasicMaterial({color:0xff6fd8,transparent:true,opacity:.66,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
 const e2=new T.Mesh(new T.TorusGeometry(3.2,.035,6,40),new T.MeshBasicMaterial({color:0x8fe8ff,transparent:true,opacity:.46,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
 e1.rotation.x=PI/2;e2.rotation.x=PI/2;eg.add(e1,e2);eg.visible=false;scene.add(eg);
 vrXe.echoAura=eg;
}
function vrXnAuraUpdate(dt){
 if(trackIndex!==VR_XENO_INDEX||!VR_XENO_ROUTE||state==="garage"||state==="preview"){
  if(vrXe.shieldMesh)vrXe.shieldMesh.visible=false;
  if(vrXe.phaseAura)vrXe.phaseAura.visible=false;
  if(vrXe.gravityRings)vrXe.gravityRings.visible=false;
  if(vrXe.echoAura)vrXe.echoAura.visible=false;
  for(const m of vrXe.echoMeshes)m.visible=false;
  return;
 }
 vrXnEnsureAuras();
 const t=clock;
 // record real hero transform for delayed echo playback
 if(hero&&state==="race"&&state!=="paused"){
  const p=hero.position,q=hero.quaternion;
  vrXe.history.push({t,s:player.s,p:[p.x,p.y,p.z],q:[q.x,q.y,q.z,q.w]});
  if(vrXe.history.length>150)vrXe.history.shift();
 }
 if(vrXe.shieldMesh){
  const on=vrXe.shieldT>0&&state==="race";
  vrXe.shieldMesh.visible=on;
  if(on){
   vrXe.shieldMesh.position.copy(hero.position);vrXe.shieldMesh.quaternion.copy(hero.quaternion);
   vrXe.shieldMesh.translateY(.85);
   const pulse=1+sin(t*6.2)*.035;
   vrXe.shieldMesh.scale.setScalar(pulse);
   vrXe.shieldOuter.rotation.y=t*.8;vrXe.shieldOuter.rotation.x=sin(t*.6)*.3;
   vrXe.shieldOuter.material.opacity=.26+.12*(.5+.5*sin(t*7));
   vrXe.shieldInner.material.opacity=.06+.035*(.5+.5*sin(t*5));
  }
 }
 if(vrXe.phaseAura){
  const on=vrXe.phaseT>0&&state==="race";
  vrXe.phaseAura.visible=on;
  if(on){
   vrXe.phaseAura.position.copy(hero.position);vrXe.phaseAura.quaternion.copy(hero.quaternion);
   vrXe.phaseAura.translateY(.9);
   vrXe.phaseAura.children[0].rotation.z=t*2.2;
   vrXe.phaseAura.children[1].rotation.x=t*1.7;
   const s=1+sin(t*11)*.05;vrXe.phaseAura.scale.setScalar(s);
  }
 }
 if(vrXe.gravityRings){
  const on=vrXe.gravityT>0&&state==="race";
  vrXe.gravityRings.visible=on;
  if(on){
   vrXe.gravityRings.position.copy(hero.position);vrXe.gravityRings.quaternion.copy(hero.quaternion);
   vrXe.gravityRings.translateY(.12);
   vrXe.gravityRings.children[0].rotation.x=PI/2+sin(t*3.1)*.13;
   vrXe.gravityRings.children[0].rotation.y=sin(t*2.1)*.16;
   vrXe.gravityRings.children[1].rotation.x=PI/2+cos(t*2.3)*.17;
   vrXe.gravityRings.children[1].rotation.y=cos(t*1.6)*.16;
   vrXe.gravityRings.scale.setScalar(1+sin(t*5.5)*.04);
  }
 }
 if(vrXe.echoAura){
  const on=vrXe.echoT>0&&state==="race";
  vrXe.echoAura.visible=on;
  if(on){
   vrXe.echoAura.position.copy(hero.position);vrXe.echoAura.quaternion.copy(hero.quaternion);
   vrXe.echoAura.translateY(.9);
   vrXe.echoAura.children[0].rotation.x=PI/2+sin(t*2.4)*.22;
   vrXe.echoAura.children[0].rotation.y=sin(t*1.7)*.2;
   vrXe.echoAura.children[1].rotation.x=PI/2+cos(t*2.0)*.3;
   vrXe.echoAura.children[1].rotation.y=cos(t*1.3)*.2;
   vrXe.echoAura.scale.setScalar(1+sin(t*9)*.045);
  }
 }
 // five real delayed transforms along the path just travelled (newest -> oldest)
 const active=vrXe.echoT>0&&state==="race";
 const H=vrXe.history,curS=player.s;
 for(let i=0;i<vrXe.echoMeshes.length;i++){
  const m=vrXe.echoMeshes[i];
  if(!active||H.length<2){m.visible=false;continue;}
  // Each projection is the genuine transform the car held d metres back down
  // the road, so the trail stays in frame at any speed.
  const wantS=curS-(4.2+i*3.4);
  let k=H.length-1;
  while(k>=0&&H[k].s>wantS)k--;
  if(k<0){m.visible=false;continue;}
  const a=H[k],b=H[k+1]||a;
  const f=b.s>a.s+1e-4?clamp((wantS-a.s)/(b.s-a.s),0,1):0;
  let qx=lerp(a.q[0],b.q[0],f),qy=lerp(a.q[1],b.q[1],f),qz=lerp(a.q[2],b.q[2],f),qw=lerp(a.q[3],b.q[3],f);
  const ql=Math.hypot(qx,qy,qz,qw)||1;qx/=ql;qy/=ql;qz/=ql;qw/=ql;
  m.visible=true;
  m.position.set(lerp(a.p[0],b.p[0],f),lerp(a.p[1],b.p[1],f),lerp(a.p[2],b.p[2],f));
  m.quaternion.set(qx,qy,qz,qw);
  m.scale.setScalar(.86);
  m.material.opacity=(.32-i*.048)*(.72+.28*sin(t*10+i*1.4));
  m.material.color.setHex(i%2?0xff8fe6:0x8fe8ff);
 }
}
