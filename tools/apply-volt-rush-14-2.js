#!/usr/bin/env node
/* VOLT RUSH 14.2 — DRIVER CONTROL, OPEN-EDGE BRIDGES, NO GRIP LIMIT.
   Four fixes requested after 14.1 went live:
     1. NO GRIP LIMIT: the corner-speed grip scrub (and its "GRIP LIMIT ·
        BRAKE FOR THE HAIRPIN" banner) is gone on every circuit. Nothing
        slows the car for a bend except the player's own brakes and the
        rated top speed.
     2. NO AUTO-STEER: the self-aligning grip assist (caster + road-rotation
        feed) is removed, along with the banked-ring gravity push, the
        Xenothyr magnetic centring and the rolled-ribbon lateral centring on
        elevated spans. With the wheel centred the car keeps its world
        heading and goes straight; bends must be driven.
     3. OPEN-EDGE BRIDGES (all circuits): bridge spans (ramps included) and
        sky routes have no invisible guardrail. Leaving the lane lets the car
        leave the deck and free-fall under gravity; once it is 12 m below the
        deck it is recovered onto the track (Xenothyr reconstructs). Bridge
        parapets and the continuous edge rails are removed on elevated spans
        so the open edge is what you see.
     4. CONTROLS VISIBLE: a CONTROLS tab in the menu, a compact control strip
        on the RACE tab and a first-seconds in-race control hint, so a new
        player immediately knows how to drive.
   Idempotent guard: refuses to run twice. Run from the workspace root:
       node volt-rush/tools/apply-volt-rush-14-2.js
*/
const fs=require('fs'),path=require('path');
const file=path.join(__dirname,'..','index.html');
let h=fs.readFileSync(file,'utf8');

if(h.includes('VR_MANUAL_STEER')){console.log('already applied — nothing to do');process.exit(0);}

function rep(find,repl,label,expect=1){
 let count=0,idx=0;
 while((idx=h.indexOf(find,idx))!==-1){count++;idx+=find.length;}
 if(count!==expect)throw new Error(`anchor [${label}] expected ${expect} got ${count}`);
 h=h.split(find).join(repl);
}

/* ================= 1. VERSION ================= */
rep('<title>VOLT RUSH — WORLD TOUR 14.1</title>','<title>VOLT RUSH — WORLD TOUR 14.2</title>','title');
rep('subtitle.textContent="WORLD TOUR / 14.1";','subtitle.textContent="WORLD TOUR / 14.2";','menu subtitle');

/* ================= 2. ELEVATED / OPEN-EDGE HELPERS ================= */
rep(`function vrBridgeLift(s,b){
 const u=(s-b.s0)/b.len;
 if(u<=0||u>=1)return 0;
 return b.lift*vrSoftLinear(min(u,1-u)/b.ramp);
}`,
`function vrBridgeLift(s,b){
 const u=(s-b.s0)/b.len;
 if(u<=0||u>=1)return 0;
 return b.lift*vrSoftLinear(min(u,1-u)/b.ramp);
}

/* VR_OPEN_EDGE (v14.2): bridge decks (ramps included) and sky routes are
   open-edged elevated spans. Leaving the lane there has no invisible
   guardrail — the car drops under gravity. Ground roads keep barriers. */
function vrBridgeDeckAt(s){
 const b=vrBridgeAt(s);
 if(!b)return null;
 if(b.sky)return b;
 return vrBridgeLift(mod(s,track.length),b)>.3?b:null;
}
function vrElevatedAt(s){
 return vrSkyAt(s)||!!vrBridgeDeckAt(s);
}`,
'bridge elevated helpers');

/* ================= 3. PLAYER STATE: fall flag ================= */
rep(` air:false,airH:0,vy:0,airTime:0,roof:false,
 airPitch:0,airSpin:0,airRoll:0
};`,
` air:false,airH:0,vy:0,airTime:0,roof:false,fall:false,
 airPitch:0,airSpin:0,airRoll:0
};`,
'player init fall');

rep(`  air:false,airH:0,vy:0,airTime:0,roof:false,airPitch:0,airSpin:0,airRoll:0,
  zoneArmed:null,`,
`  air:false,airH:0,vy:0,airTime:0,roof:false,fall:false,airPitch:0,airSpin:0,airRoll:0,
  zoneArmed:null,`,
'resetPlayer fall');

rep(' player.air=false;player.airH=0;player.vy=0;player.airPitch=0;player.airRoll=0;player.airSpin=0;player.roof=false;',
    ' player.air=false;player.fall=false;player.airH=0;player.vy=0;player.airPitch=0;player.airRoll=0;player.airSpin=0;player.roof=false;',
    'xeno reconstruct/phase fall',2);

rep(`  player.air=false;
  player.roof=false;
  player.airH=0;`,
`  player.air=false;
  player.fall=false;
  player.roof=false;
  player.airH=0;`,
'debug teleport fall');

/* ================= 4. FALL RECOVERY ================= */
rep(`function physics(dt){
 player.prevS=player.s;`,
`/* VR_OPEN_EDGE (v14.2): the car fell off an elevated deck. Put it back on
   the ribbon at the same station, facing forward, with a recovery pause. */
function vrRecoverFromFall(){
 if(trackIndex===VR_XENO_INDEX&&VR_XENO_ROUTE){vrXnReconstruct();return;}
 const s=clamp(mod(player.s,track.length),0,track.length-1);
 player.s=s;player.prevS=s;player.x=0;player.prevX=0;
 player.yaw=0;player.prevYaw=0;player.yawVel=0;
 player.u=0;player.v=0;player.w=0;player.vx=0;
 player.wreck=0;player.takenDown=0;player.recover=0;
 player.drift=false;player.boost=false;player.brake=false;
 player.air=false;player.fall=false;player.airH=0;player.vy=0;
 player.airTime=0;player.airPitch=0;player.airRoll=0;player.airSpin=0;player.roof=false;
 player.pitch=vrStuntFrame(s)?vrStuntFrame(s).pitch:grade(s);
 player.bodyRoll=0;player.cooldown=1.1;
 renderPlayer.s=s;renderPlayer.x=0;renderPlayer.yaw=0;renderPlayer.pitch=player.pitch;
 renderPlayer.airH=0;renderPlayer.airRoll=0;renderPlayer.airSpin=0;renderPlayer.air=false;renderPlayer.roof=false;
 placeCar(hero,s,0,0);
 snapCamera=true;
 announce("FELL OFF THE BRIDGE · RECOVERED TO TRACK",1.6,"#ff9d4d");
 beep(140,.24,.16,"sawtooth");
}

function physics(dt){
 player.prevS=player.s;`,
'vrRecoverFromFall');

/* ================= 5. NO AUTO-STEER ================= */
rep(` // ---- steering: progressive, speed-sensitive, world-relative ----
 // Steering turns the car in world space; road rotation is subtracted below.
 // Near forward/backward alignment a self-aligning grip assist cancels most
 // of the curve rotation and damps small inputs, so the car stays planted
 // through bends. A sustained hold breaks through the assist and lets the
 // player rotate freely, U-turn, or drive backwards.
 const yawErr=(player.recover>0&&!wrecked)?
  vrWrapAngle(player.yaw):vrYawAlignError(player.yaw);
 const align=clamp(1-abs(yawErr)/.78,0,1);
 let steerRate=0;
 let worldYawRate=0;

 if(grounded){
  const turnScale=player.drift?1.3:1;
  const authority=wrecked?.25:1;
  let maxYaw=lerp(1.52,.68,clamp(speedAbs/55,0,1));
  if(speedAbs>65)maxYaw*=clamp(1-(speedAbs-65)/190,.74,1);
  if(inLoopPre)maxYaw*=.72;

  const sIn=Math.sign(player.steering)*Math.pow(abs(player.steering),1.24);
  steerRate=sIn*maxYaw*turnScale*(.72+.28*spec.grip)*authority;
  if(vf<-.4)steerRate=-steerRate;

  const assist=wrecked?0:align*align;
  const caster=-yawErr*3.6*assist*(1-.42*abs(player.steering));
  worldYawRate=steerRate+caster+assist*(dRoadRate-steerRate*.46);
 }else{
  // In the air the car holds its heading and gently straightens along the
  // road — no runaway flat spins or flips, and a slightly angled take-off
  // does not drift across the whole road. Steering only nudges the line.
  steerRate=0;
  if(abs(dir)>.12&&!wrecked)player.w+=dir*3.1*dt;
  if(wrecked){
   worldYawRate=0;
  }else{
   const aErr=player.recover>0?
    vrWrapAngle(player.yaw):vrYawAlignError(player.yaw);
   const airAlign=clamp(1-abs(aErr)/.78,0,1);
   worldYawRate=dRoadRate*airAlign-aErr*4.5;
  }
 }`,
` // ---- steering: progressive, speed-sensitive, world-relative ----
 // VR_MANUAL_STEER (v14.2): the car only turns when the player steers.
 // The old self-aligning grip assist (caster + road-rotation feed) is gone:
 // with the wheel centred the car keeps its world heading and runs straight,
 // so bends, hairpins and banked rings must actually be driven.
 const yawErr=(player.recover>0&&!wrecked)?
  vrWrapAngle(player.yaw):vrYawAlignError(player.yaw);
 let steerRate=0;
 let worldYawRate=0;

 if(grounded){
  const turnScale=player.drift?1.3:1;
  const authority=wrecked?.25:1;
  let maxYaw=lerp(1.52,.68,clamp(speedAbs/55,0,1));
  if(speedAbs>65)maxYaw*=clamp(1-(speedAbs-65)/190,.74,1);
  if(inLoopPre)maxYaw*=.72;

  const sIn=Math.sign(player.steering)*Math.pow(abs(player.steering),1.24);
  steerRate=sIn*maxYaw*turnScale*(.72+.28*spec.grip)*authority;
  if(vf<-.4)steerRate=-steerRate;

  worldYawRate=steerRate;
 }else{
  // In the air the car keeps its heading; nothing straightens it along the
  // road automatically. Player steering only nudges the line slightly.
  steerRate=0;
  if(abs(dir)>.12&&!wrecked)player.w+=dir*3.1*dt;
  worldYawRate=0;
 }`,
'steering assist removal');

rep(` if(grounded&&rolledNow&&!wrecked){
  const hold=clamp(1-abs(yawErr)/.6,0,1);
  player.w+=(-player.x*.9-player.w*1.4)*hold*dt;
 }`,
` /* VR_MANUAL_STEER: ground-circuit loops / corkscrews keep their line hold,
    but elevated sky routes and bridges get no hidden lateral centring. */
 if(grounded&&rolledNow&&!wrecked&&!vrElevatedAt(player.s)){
  const hold=clamp(1-abs(yawErr)/.6,0,1);
  player.w+=(-player.x*.9-player.w*1.4)*hold*dt;
 }`,
'rolled centering');

rep(` if(grounded&&vrSkyAt(player.s)){
  /* VR_NO_SLOPE_LIMIT (v14.1): Sky High Protocol keeps its banked-ring lateral
     forces, but the slope-dependent longitudinal model is gone on every circuit:
     no power-limited drive, no tyre-load cap, no slope drag, no gravity along
     the tangent. Climbs and descents use the same arcade drive model as the
     city, so the car holds its full rated speed uphill, downhill and on the flat. */
  // Banked helix rings: gravity pulls toward the low side of the ribbon.
  const skyB=vrSkyBank(player.s);
  if(skyB&&trackIndex!==VR_XENO_INDEX)player.w+=9.81*Math.sin(skyB)*dt;
  if(trackIndex===VR_XENO_INDEX)vrXnLateralForce(dt);
 }`,
` /* VR_MANUAL_STEER (v14.2): no banked-ring gravity push and no magnetic
    centring on sky routes. Banked turns are held with steering and tyre grip
    only — nothing moves the car sideways on its own. */`,
'sky lateral forces');

/* ================= 6. NO GRIP LIMIT ================= */
rep(` // Excessive corner speed costs grip.
 const bend=curvature(player.s+7);
 const stuntKind=stuntNow?stuntNow.z.kind:null;
 const bank=stuntKind==="bank"||stuntKind==="corkscrew"?stuntNow.roll:vrBankAt(player.s);
 const cornerStress=max(0,abs(bend)*vf*vf-abs(bank)*65);
 // Sky High Protocol: the switchback hairpins are grip-limited. Arrive too
 // fast and the front tyres scrub speed hard while the car runs wide toward
 // the outside barrier, so hairpins have to be braked for like a real road.
 const skyCorner=grounded&&vrSkyAt(player.s);
 const stressLimit=skyCorner?(trackIndex===VR_XENO_INDEX&&vrXe.gravityT>0?24:14):25;
 if(grounded&&cornerStress>stressLimit&&!player.drift){
  const over=cornerStress-stressLimit;
  const dec=min(skyCorner?17:11,over*(skyCorner?.6:.32))*dt;
  const sp=Math.hypot(player.u,player.w)||1;
  const k=max(0,1-dec/sp);
  player.u*=k;player.w*=k;
  if(skyCorner){
   player.x-=Math.sign(bend)*min(3.2,over*.04)*dt;
   if(player.wreck<=0&&over>12&&player.cooldown<=0){
    player.cooldown=.5;
    announce("GRIP LIMIT · BRAKE FOR THE HAIRPIN",.6,"#ffb14d");
   }
  }
 }`,
` /* VR_NO_GRIP_LIMIT (v14.2): corner-speed grip scrubbing is gone on every
    circuit — no hairpin slowdown, no lateral scrub, no GRIP LIMIT notice. */
 const stuntKind=stuntNow?stuntNow.z.kind:null;`,
'corner stress removal');

/* ================= 7. BARRIERS / FALL OFF ELEVATED SPANS ================= */
rep(` const rolledZone=stuntKind==="bank"||stuntKind==="corkscrew"||stuntKind==="loop";
 const wRoad=roadHalfWidth(player.s);

 // Off-road shoulder friction (muted on rotated stunt ribbons)
 if(grounded&&abs(player.x)>wRoad-.97){
  const dec=dt*(5+speedAbs*.16)*(rolledZone?.2:1);`,
` const rolledZone=stuntKind==="bank"||stuntKind==="corkscrew"||stuntKind==="loop";
 const wRoad=roadHalfWidth(player.s);
 /* VR_OPEN_EDGE (v14.2): elevated spans (bridge decks + sky routes) are
    open-edged; ground roads keep their barriers. */
 const elevated=vrElevatedAt(player.s);
 const deckEdge=wRoad-.12;

 // Off-road shoulder friction (muted on rotated stunt ribbons)
 if(grounded&&abs(player.x)>wRoad-.97){
  const dec=dt*(5+speedAbs*.16)*(rolledZone?.2:1)*(elevated?.35:1);`,
'shoulder friction');

rep(` if((grounded||(c1Wall&&player.airH<.9))&&abs(player.x)>wallLimit){`,
` if(!elevated&&(grounded||(c1Wall&&player.airH<.9))&&abs(player.x)>wallLimit){`,
'barrier skip on elevated');

rep(` if(player.air){
  // Keep airborne cars inside the guardrails too, so a landing can never
  // drop the car outside the road corridor among scenery props.
  const wAir=wRoad+.55;
  player.x=clamp(player.x,-wAir,wAir);
 }`,
` if(player.air&&!elevated&&!player.fall){
  // Ground roads keep their airborne guardrails; elevated spans do not.
  const wAir=wRoad+.55;
  player.x=clamp(player.x,-wAir,wAir);
 }`,
'airborne guardrail skip');

rep(` player.s+=dsTent;
 player.x+=player.w*dt;
 // Resolve again AFTER integration; the swept car footprint cannot enter a rail.
 if(c1Wall&&(!player.air||player.airH<.9)&&abs(player.x)>wallLimit){`,
` player.s+=dsTent;
 player.x+=player.w*dt;
 // VR_OPEN_EDGE (v14.2): on an elevated span the lane edge is a real drop.
 if(elevated&&!player.air&&abs(player.x)>deckEdge){
  player.air=true;player.fall=true;player.airH=0;player.vy=0;
  player.airTime=0;player.airSpin=0;player.airRoll=0;player.airPitch=0;
  announce("OVER THE EDGE!",.7,"#ff9d4d");
  beep(180,.18,.16,"triangle");
 }
 // Resolve again AFTER integration; the swept car footprint cannot enter a rail.
 if(!elevated&&c1Wall&&(!player.air||player.airH<.9)&&abs(player.x)>wallLimit){`,
'over the edge trigger');

/* ================= 8. AIRBORNE ARC: FREE FALL ================= */
rep(`  const prevAirH=player.airH;
  player.airH+=player.vy*dt;
  player.vy-=VR_GRAVITY*dt;

  // v9: the tunnel roof is a solid concrete slab. A car that reaches it from`,
`  const prevAirH=player.airH;
  player.airH+=player.vy*dt;
  player.vy-=VR_GRAVITY*dt;

  // VR_OPEN_EDGE (v14.2): off the lane over an elevated span there is no
  // invisible floor. The car free-falls past deck level, then recovers.
  if(vrElevatedAt(player.s)&&abs(player.x)>roadHalfWidth(player.s)-.12)player.fall=true;
  if(player.fall){
   player.x=clamp(player.x,-(roadHalfWidth(player.s)+26),roadHalfWidth(player.s)+26);
   if(player.airH<-12||player.airTime>7)vrRecoverFromFall();
  }

  // v9: the tunnel roof is a solid concrete slab. A car that reaches it from`,
'fall detection');

rep(`  const tunnelAir=vrTunnelAt(player.s);`,
`  const tunnelAir=player.air&&!player.fall?vrTunnelAt(player.s):null;`,
'tunnel air fall guard');

rep(`  if(driftInput&&speedAbs>4){
   const rollDir=abs(dir)>.12?Math.sign(dir):1;
   player.airRoll+=rollDir*(TAU/.72)*dt;
   player.airSpin=player.airRoll;
  }else{
   const full=TAU*Math.round(player.airRoll/TAU);
   player.airRoll=smooth(player.airRoll,full,9,dt);
   player.airSpin=player.airRoll;
  }

  const sp=Math.hypot(player.u,player.w);
  if(sp>1){
   const k=max(0,1-(dt*(.3+sp*.004))/sp);
   player.u*=k;player.w*=k;
  }
  // aerodynamic stability: bleed sideways drift so the car lands on line
  if(!wrecked)player.w*=Math.exp(-1.1*dt);

  if(player.air&&player.airH<=0){`,
`  if(player.air&&!player.fall){
   if(driftInput&&speedAbs>4){
    const rollDir=abs(dir)>.12?Math.sign(dir):1;
    player.airRoll+=rollDir*(TAU/.72)*dt;
    player.airSpin=player.airRoll;
   }else{
    const full=TAU*Math.round(player.airRoll/TAU);
    player.airRoll=smooth(player.airRoll,full,9,dt);
    player.airSpin=player.airRoll;
   }

   const sp=Math.hypot(player.u,player.w);
   if(sp>1){
    const k=max(0,1-(dt*(.3+sp*.004))/sp);
    player.u*=k;player.w*=k;
   }
   // aerodynamic stability: bleed sideways drift so the car lands on line
   if(!wrecked)player.w*=Math.exp(-1.1*dt);
  }

  if(player.air&&!player.fall&&player.airH<=0){`,
'air roll + drag fall guard');

/* ================= 9. RENDER FALLING CAR ================= */
rep(` if(renderPlayer.airH>0){
  base.addScaledVector(upv,renderPlayer.airH);
 }`,
` if(renderPlayer.airH!==0){
  base.addScaledVector(upv,renderPlayer.airH);
 }`,
'render negative airH');

/* ================= 10. OPEN-EDGE GEOMETRY ================= */
/* 10a. bridge parapet light strips -> low deck-edge glow */
rep(`   // Illuminated parapet light strips.
   for(const side of [-1,1]){
    strip(
     s=>min(side*(roadHalfWidth(s)+1.43),side*(roadHalfWidth(s)+1.56)),
     s=>max(side*(roadHalfWidth(s)+1.43),side*(roadHalfWidth(s)+1.56)),
     .905,mats.glow,inBridge,2
    );
   }`,
`   // VR_OPEN_EDGE (v14.2): open deck edge — a low glowing line instead of a
   // parapet, so the drop at the lane edge is visible and real.
   for(const side of [-1,1]){
    strip(
     s=>min(side*(roadHalfWidth(s)+.20),side*(roadHalfWidth(s)+.30)),
     s=>max(side*(roadHalfWidth(s)+.20),side*(roadHalfWidth(s)+.30)),
     .06,mats.glow,inBridge,2
    );
   }`,
'bridge glow strips');

/* 10b. deck slab overhang */
rep(`  // Deck slab under the asphalt.
  strip(
   s=>-roadHalfWidth(s)-1.6,
   s=>roadHalfWidth(s)+1.6,
   -.62,deckMat,inBridge,2
  );`,
`  // Deck slab under the asphalt (v14.2: narrow open edge, no parapet).
  strip(
   s=>-roadHalfWidth(s)-.28,
   s=>roadHalfWidth(s)+.28,
   -.62,deckMat,inBridge,2
  );`,
'deck slab width');

/* 10c. fascia */
rep(`    const e1=side*(roadHalfWidth(s)+1.55);
    const e2=side*(roadHalfWidth(s2)+1.55);`,
`    const e1=side*(roadHalfWidth(s)+.26);
    const e2=side*(roadHalfWidth(s2)+.26);`,
'deck fascia');

/* 10d. girders */
rep(`    const e1=side*(roadHalfWidth(s)+.95);
    const e2=side*(roadHalfWidth(s2)+.95);`,
`    const e1=side*(roadHalfWidth(s)+.18);
    const e2=side*(roadHalfWidth(s2)+.18);`,
'deck girders');

/* 10e. cross beams */
rep(`   const beam=box(world,steelMat,mid.x,mid.y,mid.z,w*2+2.2,.55,1.1);`,
`   const beam=box(world,steelMat,mid.x,mid.y,mid.z,w*2+.55,.55,1.1);`,
'deck cross beams');

/* 10f. edge glow line */
rep(`    const e1=side*(roadHalfWidth(s)+1.58);
    const e2=side*(roadHalfWidth(s2)+1.58);`,
`    const e1=side*(roadHalfWidth(s)+.26);
    const e2=side*(roadHalfWidth(s2)+.26);`,
'deck edge line');

/* 10g. remove concrete parapets */
rep(`  // v9: solid concrete parapets along the outer deck edges. High-altitude
  // spans now read as engineered roads with real shoulders instead of a
  // paper-thin ribbon with razor edges.
  const parapetMat=standard(0xa7b3c2,.84,.08);
  const parapetCap=standard(0xd7dfea,.7,.12);
  // The start/finish gantry straddles the sky viaduct's first metres, so its
  // parapets begin just past the gantry posts.
  const inParapet=i=>{const s=i*STEP;return s>=(b.sky?b.s0+8:b.s0)&&s<=b.s1;};
  for(const side of [-1,1]){
   vrExtrudeSection(s=>{
    const e=side*(roadHalfWidth(s)+1.42),o=side*(roadHalfWidth(s)+1.88);
    return [{x:e,h:-.08},{x:e,h:.84},{x:o,h:.84},{x:o,h:-.55}];
   },inParapet,parapetMat,1);
   strip(
    s=>min(side*(roadHalfWidth(s)+1.40),side*(roadHalfWidth(s)+1.90)),
    s=>max(side*(roadHalfWidth(s)+1.40),side*(roadHalfWidth(s)+1.90)),
    .875,parapetCap,inParapet,2
   );
  }

  // Twin piers down to the terrain the span is crossing (sky bents live in vrBuildSkyHighway).`,
`  /* VR_OPEN_EDGE (v14.2): parapets removed — bridge decks are open-edged, so
     a car that leaves the lane drops off the side under real gravity. */

  // Twin piers down to the terrain the span is crossing (sky bents live in vrBuildSkyHighway).`,
'remove parapets');

/* 10h. bridge tower legs/cables hug the narrower deck */
rep(`const lat=side*(w+1.95);`,
`const lat=side*(w+1.05);`,
'tower legs',2);

rep(`  const upper=box(world,steelMat,top.x,top.y+rise*.74,top.z,w*2+5.4,1.3,1.5);`,
`  const upper=box(world,steelMat,top.x,top.y+rise*.74,top.z,w*2+3.2,1.3,1.5);`,
'tower upper');
rep(`  const lower=box(world,steelMat,top.x,top.y+rise*.34,top.z,w*2+5.4,1.0,1.3);`,
`  const lower=box(world,steelMat,top.x,top.y+rise*.34,top.z,w*2+3.2,1.0,1.3);`,
'tower lower');
rep(`   point(b.s0+6,side*(w+1.2),.9),`,
`   point(b.s0+6,side*(w+.65),.9),`,
'tower anchor start');
rep(`   point(b.s1-6,side*(w+1.2),.9)`,
`   point(b.s1-6,side*(w+.65),.9)`,
'tower anchor end');

/* 10i. makeRoad shoulder narrows on elevated spans */
rep(` strip(s=>-roadHalfWidth(s)-2,s=>roadHalfWidth(s)+2,-.045,shoulder,null,sub);`,
` /* VR_OPEN_EDGE (v14.2): elevated spans end at the lane edge; ground roads
    keep their 2 m run-off shoulder. */
 strip(s=>-roadHalfWidth(s)-(vrElevatedAt(s)?.06:2),s=>roadHalfWidth(s)+(vrElevatedAt(s)?.06:2),-.045,shoulder,null,sub);`,
'road shoulder');

/* 10j. kerbs off on elevated spans */
rep(`  strip(kerbA,kerbB,.018,red,i=>i%4<2,sub);
  strip(kerbA,kerbB,.018,white,i=>i%4>=2,sub);`,
`  strip(kerbA,kerbB,.018,red,i=>i%4<2&&!vrElevatedAt(i*STEP),sub);
  strip(kerbA,kerbB,.018,white,i=>i%4>=2&&!vrElevatedAt(i*STEP),sub);`,
'kerbs elevated');

/* 10k. continuous rails skipped on elevated spans */
rep(` // Continuous rails following variable road width and banking
 const railMaterial=standard(0x29374c,.42,.57);
 const railLight=basic(track.rail);

 for(const side of [-1,1]){
  strip(
   s=>min(side*(roadHalfWidth(s)+1.02),side*(roadHalfWidth(s)+1.24)),
   s=>max(side*(roadHalfWidth(s)+1.02),side*(roadHalfWidth(s)+1.24)),
   .73,railLight,null,sub
  );

  const p=[];
  const totalSteps=sampleCount*sub;
  for(let i=0;i<totalSteps;i++){
   const s=i*track.length/totalSteps;
   const s2=(i+1)*track.length/totalSteps;`,
` // Continuous rails following variable road width and banking.
 // VR_OPEN_EDGE (v14.2): rails are omitted on elevated spans (bridge decks
 // and sky routes) so the open edge matches the falling physics.
 const railMaterial=standard(0x29374c,.42,.57);
 const railLight=basic(track.rail);

 for(const side of [-1,1]){
  strip(
   s=>min(side*(roadHalfWidth(s)+1.02),side*(roadHalfWidth(s)+1.24)),
   s=>max(side*(roadHalfWidth(s)+1.02),side*(roadHalfWidth(s)+1.24)),
   .73,railLight,i=>!vrElevatedAt(i*STEP),sub
  );

  const p=[];
  const totalSteps=sampleCount*sub;
  for(let i=0;i<totalSteps;i++){
   const s=i*track.length/totalSteps;
   if(vrElevatedAt(s))continue;
   const s2=(i+1)*track.length/totalSteps;`,
'continuous rails elevated');

/* ================= 11. AUTOPILOT STEERS BY HAND (test/demo only) ================= */
rep(`  const desiredYaw=clamp((targetX-player.x)*.022-player.w*.035,-.3,.3);
  const ye=vrYawAlignError(player.yaw);
  dir=clamp((desiredYaw-ye)*2.2-player.w*.09-player.yawVel*.06,-1,1);
  if(player.air)dir=0;
 }`,
`  const desiredYaw=clamp((targetX-player.x)*.022-player.w*.035,-.3,.3);
  const ye=vrYawAlignError(player.yaw);
  /* VR_MANUAL_STEER (v14.2): the player now steers every bend by hand, so
     the test autopilot does too — road-rotation feed-forward plus yaw
     feedback, mapped through the same steering rack as player input. */
  const sp=Math.max(0,player.v);
  const look=Math.max(4,sp*.22);
  const ff=sp>1?vrWrapAngle(vrSurfaceYaw(player.s+look)-vrSurfaceYaw(player.s))*sp/look:0;
  const wantRate=ff+(desiredYaw-ye)*2.6-player.w*.12-player.yawVel*.06;
  let maxYaw=lerp(1.52,.68,clamp(Math.abs(player.v)/55,0,1));
  if(Math.abs(player.v)>65)maxYaw*=clamp(1-(Math.abs(player.v)-65)/190,.74,1);
  const sIn=clamp(wantRate/(max(maxYaw,0.12)*(.72+.28*spec.grip)*(player.drift?1.3:1)),-1,1);
  dir=clamp(Math.sign(sIn)*Math.pow(Math.abs(sIn),1/1.24),-1,1);
  if(player.air)dir=0;
 }`,
'autopilot feedforward');

/* ================= 12. CONTROLS UI ================= */
/* 12a. menu help text */
rep(`  <div id="help">
   WASD / ARROWS — DRIVE · SPACE — NITRO<br>
   SHIFT — DRIFT / AIR BARREL ROLL · C — CAMERA · P — PAUSE<br>
   GRIP ASSIST HOLDS THE LINE THROUGH BENDS — HOLD STEER TO U-TURN<br>
   XENOTHYR: Q PHASE · E SHIELD · G GRAVITY · Z SPATIAL ECHO<br>
   S — BRAKE / REVERSE · RAM RIVALS TO PUSH &amp; WRECK THEM<br>
   DRAG THE CAR TO ROTATE THE GARAGE VIEW
  </div>`,
`  <div id="help">
   WASD / ARROWS — DRIVE · SPACE — NITRO<br>
   SHIFT — DRIFT / AIR BARREL ROLL · C — CAMERA · P — PAUSE<br>
   S — BRAKE / REVERSE · RAM RIVALS TO PUSH &amp; WRECK THEM<br>
   XENOTHYR: Q PHASE · E SHIELD · G GRAVITY · Z SPATIAL ECHO<br>
   NO AUTO-STEER — YOU DRIVE EVERY BEND · LEAVE THE LANE ON BRIDGES OR SKY ROUTES AND YOU FALL<br>
   DRAG THE CAR TO ROTATE THE GARAGE VIEW
  </div>`,
'help markup');

/* 12b. in-race control hint element */
rep(` <div id="notice"></div>
 <div id="count"></div>`,
` <div id="notice"></div>
 <div id="ctrlHint" class="hide">
  <span class="chDesk"><b>WASD / ARROWS</b> DRIVE <i>·</i> <b>SPACE</b> NITRO <i>·</i> <b>SHIFT</b> DRIFT <i>·</i> <b>C</b> CAMERA <i>·</i> <b>P</b> PAUSE</span>
  <span class="chTouch"><b>◀ ▶</b> STEER <i>·</i> <b>GAS</b> / <b>BRAKE</b> <i>·</i> <b>DRIFT</b> <i>·</i> <b>NOS</b></span>
 </div>
 <div id="count"></div>`,
'ctrlHint markup');

/* 12c. CSS */
rep(`#notice{
 top:23%;
 font-size:clamp(17px,2.5vw,36px);
 letter-spacing:2px
}`,
`#notice{
 top:23%;
 font-size:clamp(17px,2.5vw,36px);
 letter-spacing:2px
}
#ctrlHint{
 position:absolute;
 left:50%;
 bottom:104px;
 transform:translateX(-50%) skew(-7deg);
 z-index:7;
 padding:9px 18px;
 border:1px solid #7dfcff44;
 border-radius:8px;
 background:#050b18d9;
 color:#dff6ff;
 font-size:clamp(9px,1.05vw,12px);
 font-weight:800;
 letter-spacing:1.1px;
 white-space:nowrap;
 pointer-events:none;
 box-shadow:0 6px 22px #0008
}
#ctrlHint b{color:#7dfcff;font-weight:900}
#ctrlHint i{color:#5c7694;font-style:normal;margin:0 5px}
#ctrlHint .chTouch{display:none}
@media(pointer:coarse),(max-width:800px){
 #ctrlHint{bottom:112px;font-size:9px;padding:7px 10px;letter-spacing:.5px;max-width:94vw;overflow:hidden}
 #ctrlHint .chDesk{display:none}
 #ctrlHint .chTouch{display:inline}
}`,
'ctrlHint css');

rep(`.vrTabs{
 display:grid;
 grid-template-columns:repeat(3,1fr);
 background:#081121a8;
 border:1px solid #ffffff13;
 border-radius:11px;
 padding:4px;
 gap:4px
}

.vrTabs button{
 padding:12px 4px;
 font-size:10px;
 letter-spacing:1.3px;
 font-weight:900;
 color:#92a4be;
 background:transparent;
 border-radius:8px
}`,
`.vrTabs{
 display:grid;
 grid-template-columns:repeat(4,1fr);
 background:#081121a8;
 border:1px solid #ffffff13;
 border-radius:11px;
 padding:4px;
 gap:4px
}

.vrTabs button{
 padding:12px 2px;
 font-size:9px;
 letter-spacing:.9px;
 font-weight:900;
 color:#92a4be;
 background:transparent;
 border-radius:8px
}`,
'vrTabs 4 columns');

rep(`#menu #help[hidden]{
 display:none!important
}`,
`#menu #help[hidden]{
 display:none!important
}

#vrQuickControls{
 margin-top:10px;
 padding:8px 10px;
 border:1px solid #ffffff14;
 border-radius:8px;
 background:#ffffff07;
 font-size:9px;
 font-weight:800;
 letter-spacing:1px;
 color:#a9bdd6;
 text-align:center;
 line-height:1.7
}

#vrQuickControls b{color:#7dfcff;font-weight:900}
#vrQuickControls i{color:#5c7694;font-style:normal;margin:0 4px}

.vrCtrlGrid{
 display:grid;
 grid-template-columns:1fr 1fr;
 gap:8px 12px
}

.vrCtrlRow{
 display:flex;
 align-items:center;
 gap:8px;
 padding:7px 8px;
 border:1px solid #ffffff12;
 border-radius:8px;
 background:#ffffff06;
 min-width:0
}

.vrCtrlRow kbd{
 flex:0 0 auto;
 padding:4px 7px;
 border:1px solid #7dfcff44;
 border-radius:6px;
 background:#0b1a2e;
 color:#7dfcff;
 font:900 9px/1.2 inherit;
 letter-spacing:.8px;
 white-space:nowrap
}

.vrCtrlRow span{
 font-size:9px;
 font-weight:800;
 letter-spacing:.7px;
 color:#c6d6ea;
 line-height:1.3
}

.vrCtrlNote{
 margin-top:10px;
 padding:9px 10px;
 border:1px solid #ffb14d44;
 border-radius:8px;
 background:#ffb14d0d;
 font-size:9px;
 font-weight:700;
 letter-spacing:.6px;
 line-height:1.6;
 color:#c9d8ea
}

.vrCtrlNote b{color:#ffcf7a;font-weight:900}`,
'controls pane css');

/* 12d. menu tabs + pane + quick strip */
rep(` tabs.innerHTML=
  '<button data-vrtab="race" class="active">RACE</button>'+
  '<button data-vrtab="garage">GARAGE</button>'+
  '<button data-vrtab="settings">SETTINGS</button>';`,
` tabs.innerHTML=
  '<button data-vrtab="race" class="active">RACE</button>'+
  '<button data-vrtab="controls">CONTROLS</button>'+
  '<button data-vrtab="garage">GARAGE</button>'+
  '<button data-vrtab="settings">SETTINGS</button>';`,
'menu tabs html');

rep(` settings.append(settingsGrid,actions,help);

 shell.append(vehicle,tabs,race,garage,settings);`,
` settings.append(settingsGrid,actions,help);

 const controlsPane=document.createElement("div");
 controlsPane.id="vrControls";
 controlsPane.className="card vrPane";
 controlsPane.innerHTML=
  '<div class="vrCtrlGrid">'+
   '<div class="vrCtrlRow"><kbd>W A S D</kbd><span>DRIVE / STEER</span></div>'+
   '<div class="vrCtrlRow"><kbd>ARROWS</kbd><span>DRIVE / STEER</span></div>'+
   '<div class="vrCtrlRow"><kbd>SPACE</kbd><span>NITRO BOOST</span></div>'+
   '<div class="vrCtrlRow"><kbd>SHIFT</kbd><span>DRIFT · AIR BARREL ROLL</span></div>'+
   '<div class="vrCtrlRow"><kbd>S / ↓</kbd><span>BRAKE · REVERSE</span></div>'+
   '<div class="vrCtrlRow"><kbd>C</kbd><span>CAMERA VIEW</span></div>'+
   '<div class="vrCtrlRow"><kbd>P / ESC</kbd><span>PAUSE</span></div>'+
   '<div class="vrCtrlRow"><kbd>Q E G Z</kbd><span>XENOTHYR: PHASE · SHIELD · GRAVITY · ECHO</span></div>'+
   '<div class="vrCtrlRow"><kbd>DRAG</kbd><span>ROTATE GARAGE VIEW</span></div>'+
  '</div>'+
  '<div class="vrCtrlNote"><b>NO AUTO-STEER</b> — YOU STEER EVERY BEND. <b>OPEN-EDGE BRIDGES &amp; SKY ROUTES</b> — LEAVE THE LANE AND YOU FALL.</div>';

 const quickControls=document.createElement("div");
 quickControls.id="vrQuickControls";
 quickControls.innerHTML='<b>WASD / ARROWS</b> DRIVE <i>·</i> <b>SPACE</b> NITRO <i>·</i> <b>SHIFT</b> DRIFT <i>·</i> <b>C</b> CAMERA <i>·</i> <b>P</b> PAUSE';
 race.append(quickControls);

 shell.append(vehicle,tabs,race,controlsPane,garage,settings);`,
'controls pane js');

rep(` const panes={
  race,
  garage,
  settings
 };`,
` const panes={
  race,
  controls:controlsPane,
  garage,
  settings
 };`,
'panes map');

/* 12e. show/hide in-race hint */
rep(`function show(id,on=true){
 $(id).classList.toggle("hide",!on);
}`,
`function show(id,on=true){
 $(id).classList.toggle("hide",!on);
}

let vrCtrlHintTimer=null;

function vrShowCtrlHint(ms=9000){
 const el=$("ctrlHint");
 if(!el)return;
 el.classList.remove("hide");
 if(vrCtrlHintTimer)clearTimeout(vrCtrlHintTimer);
 vrCtrlHintTimer=setTimeout(()=>{
  el.classList.add("hide");
  vrCtrlHintTimer=null;
 },ms);
}`,
'ctrl hint helper');

rep(` show("touch",false);
 show("stuntHud",false);
 show("modeStatus",false);

 cameraMode=0;`,
` show("touch",false);
 show("stuntHud",false);
 show("modeStatus",false);
 vrShowCtrlHint(12000);

 cameraMode=0;`,
'beginRace show hint');

rep(` show("hud",false);
 show("touch",false);
 show("pause",false);
 show("finish",false);
 show("menu");

 updateMenu();`,
` show("hud",false);
 show("touch",false);
 show("pause",false);
 show("finish",false);
 show("ctrlHint",false);
 show("menu");

 updateMenu();`,
'returnGarage hide hint');

rep(`  resetKeys();

  show("pause");
  show("touch",false);`,
`  resetKeys();

  show("pause");
  show("touch",false);
  show("ctrlHint",false);`,
'pause hide hint');

rep(`function finishRace(reason){
 state="finished";
 resetKeys();`,
`function finishRace(reason){
 state="finished";
 resetKeys();
 show("ctrlHint",false);`,
'finish hide hint');

/* ================= 13. DEBUG HOOKS ================= */
rep(`  air:player.air,
  airH:player.airH,
  roof:!!player.roof,`,
`  air:player.air,
  airH:player.airH,
  steer:Number(player.steering.toFixed(3)),
  lat:Number(player.w.toFixed(2)),
  fall:!!player.fall,
  roof:!!player.roof,`,
'debug status fall');

rep(` probe:()=>{`,
` bridges:()=>vrBridges.map(b=>({s0:+b.s0.toFixed(1),s1:+b.s1.toFixed(1),len:+b.len.toFixed(1),lift:+(b.lift||0).toFixed(1),sky:!!b.sky})),
 elevatedAt:(s)=>vrElevatedAt(s),
 deckAt:(s)=>!!vrBridgeDeckAt(s),
 probe:()=>{`,
'debug bridge helpers');

/* ================= 14. STEERING RACK AFTER AUTOPILOT ================= */
rep(` // v9: silkier steering rack. Input builds gently, releases a little faster,
 // and carries a touch more lock so the car feels loose rather than wound-up.
 const steerBuild=abs(dir)>abs(player.steering);
 player.steering=smooth(player.steering,dir,driftInput?(steerBuild?5.4:6.4):(steerBuild?3.25:4.9),dt);

 if(vrAutoPilot){`,
` /* VR_MANUAL_STEER (v14.2): the steering rack update now runs after the
    autopilot block so its dir feeds the rack like player input does. */
 if(vrAutoPilot){`,
'rack before autopilot');

rep(`  dir=clamp(Math.sign(sIn)*Math.pow(Math.abs(sIn),1/1.24),-1,1);
  if(player.air)dir=0;
 }

 let cy=cos(player.yaw),sy=sin(player.yaw);`,
`  dir=clamp(Math.sign(sIn)*Math.pow(Math.abs(sIn),1/1.24),-1,1);
  if(player.air)dir=0;
 }

 // v9: silkier steering rack. Input builds gently, releases a little faster,
 // and carries a touch more lock so the car feels loose rather than wound-up.
 const steerBuild=abs(dir)>abs(player.steering);
 player.steering=smooth(player.steering,dir,driftInput?(steerBuild?5.4:6.4):(steerBuild?3.25:4.9),dt);

 let cy=cos(player.yaw),sy=sin(player.yaw);`,
'rack after autopilot');

fs.writeFileSync(file,h);
console.log('VOLT RUSH 14.2 applied: '+file+' ('+h.length+' bytes)');
