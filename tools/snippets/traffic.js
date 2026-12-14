/* ======================= LANES (4.0) ======================= */

/* Traffic now holds real lanes: cars keep to a lane centre, signal before
   they move over, and the outer lanes run faster. Later circuits also run
   oncoming traffic in the left-hand lanes. */

function vrLaneCount(s){
 const w=roadHalfWidth(s);
 return max(2,Math.round(2*w/3.5));
}

function vrLaneX(s,i){
 const w=roadHalfWidth(s);
 const n=vrLaneCount(s);
 return -w+(clamp(i,0,n-1)+.5)*(2*w/n);
}

function vrLaneNearest(s,x){
 const n=vrLaneCount(s);
 let best=0,bestD=1e9;

 for(let i=0;i<n;i++){
  const d=abs(vrLaneX(s,i)-x);
  if(d<bestD){bestD=d;best=i;}
 }

 return best;
}

let vrOncomingWarn=0;

function vrRespawnTraffic(t){
 const L=track.length;

 t.s=mod(player.s+130+Math.random()*160,L);

 const lanes=vrLaneCount(t.s);
 t.laneIndex=Math.floor(Math.random()*lanes);
 t.x=vrLaneX(t.s,t.laneIndex);
 t.lane=t.x;
 t.prevS=t.s;
 t.prevX=t.x;
 t.v=t.base;
 t.signal=0;
 t.signalSide=0;
 t.laneTimer=2+Math.random()*5;
 t.model.visible=true;
}

function createTraffic(){
 clearTraffic();

 if(mode===2||mode===3||mode===4)return;
 if(!save.traffic&&mode!==5)return;

 const L=track.length;
 const count=mode===5?18:14;
 const random=seeded(1600+trackIndex*7+mode);
 const oncomingOk=mode!==5&&trackIndex>=4;

 for(let i=0;i<count;i++){
  let s=mod(95+random()*(L-190),L);
  const zn=vrZoneAt(s);

  if(zn&&zn.kind==="ramp")s=mod(s+46,L);

  const model=makeTrafficCar(i);
  const lanes=vrLaneCount(s);
  const laneIndex=Math.floor(random()*lanes);
  const x=vrLaneX(s,laneIndex);
  const dir=
   oncomingOk&&laneIndex<lanes*.5&&random()<.4?-1:1;

  scene.add(model);

  traffic.push({
   model,
   s,prevS:s,
   x,prevX:x,
   lane:x,
   laneIndex,
   dir,
   signal:0,
   signalSide:0,
   laneTimer:2.5+random()*6,
   v:0,
   base:(13+random()*9)*(dir<0?1.15:1),
   phase:random()*TAU,
   down:0,near:0,
   air:false,airH:0,vy:0
  });

  placeCar(model,s,x,dir<0?PI:0);
 }
}

function updateTraffic(dt){
 if(!traffic.length)return;

 const L=track.length;

 vrOncomingWarn=max(0,vrOncomingWarn-dt);

 for(const t of traffic){
  t.prevS=t.s;
  t.prevX=t.x;

  if(t.down>0){
   t.down-=dt;

   if(t.down<=0)vrRespawnTraffic(t);
   continue;
  }

  const lanes=vrLaneCount(t.s);
  const laneScale=clamp(1-t.x*curvature(t.s),.75,1.3);
  const ds=vrWrapDelta(t.s,player.s,L);

  // Never drive into a closed lane.
  for(const g of vrGear){
   if(g.type!=="gate")continue;

   const ahead=vrWrapDelta(g.s,t.s,L)*t.dir;
   if(ahead<=0||ahead>46)continue;
   if(abs(g.x-t.x)>(g.w||3)*.5+1.15)continue;

   const next=clamp(
    t.laneIndex+(g.x>t.x?1:-1),0,lanes-1
   );

   if(next!==t.laneIndex){
    t.signalSide=Math.sign(vrLaneX(t.s,next)-t.x);
    t.laneIndex=next;
    t.signal=1.3;
   }
   break;
  }

  // Move over when the player is closing fast in the same lane.
  const blocking=
   t.dir>0&&
   ds>6&&ds<44&&
   abs(t.x-player.x)<2.2&&
   player.v>t.v+4;

  t.laneTimer-=dt;

  if(t.laneTimer<=0||blocking){
   t.laneTimer=blocking?1.5:3+Math.random()*7;

   let next=clamp(
    t.laneIndex+(Math.random()<.5?-1:1),0,lanes-1
   );

   if(blocking){
    next=clamp(
     t.laneIndex+(player.x>=t.x?1:-1),0,lanes-1
    );
   }

   if(next!==t.laneIndex){
    t.signalSide=Math.sign(vrLaneX(t.s,next)-t.x);
    t.laneIndex=next;
    t.signal=1.3;
   }
  }

  const targetX=vrLaneX(t.s,t.laneIndex);

  t.lane=targetX;
  t.x=smooth(
   t.x,
   targetX+(t.dir>0?sin(elapsed*.82+t.phase)*.34:0),
   t.signal>0?2.7:1.7,
   dt
  );
  t.x=clamp(
   t.x,
   -roadHalfWidth(t.s)+1.3,
   roadHalfWidth(t.s)-1.3
  );

  const laneSpeed=
   t.base*(1+.14*(t.laneIndex/max(1,lanes-1)));

  t.v=smooth(t.v,laneSpeed,1.7,dt);

  if(!t.air){
   for(const z of vrZones){
    if(z.kind!=="ramp")continue;
    if(t.dir>0&&t.prevS<z.s1&&t.s>=z.s1){
     t.air=true;
     t.airH=z.height;
     t.vy=clamp(t.v*.28,0,9);
     break;
    }
   }
  }

  if(t.air){
   t.airH+=t.vy*dt;
   t.vy-=32*dt;
   if(t.airH<=0){t.air=false;t.airH=0;t.vy=0;}
  }

  t.s+=t.dir*t.v*dt/laneScale;

  const ds2=vrWrapDelta(t.s,player.s,L);

  if(ds2<-85||ds2>340){
   vrRespawnTraffic(t);
   continue;
  }

  t.model.visible=abs(ds2)<320;
  if(!t.model.visible)continue;

  placeCar(
   t.model,t.s,t.x,t.dir<0?PI:0,null,
   {h:t.airH||0,spin:0,roll:0}
  );

  const blink=t.model.userData.blink;

  if(blink){
   const on=t.signal>0&&sin(clock*17)>0;
   blink[0].visible=on&&t.signalSide<0;
   blink[1].visible=on&&t.signalSide>0;
  }

  if(t.signal>0)t.signal-=dt;

  t.near=max(0,t.near-dt);

  const dx=t.x-player.x;
  const closing=t.dir>0?player.v-t.v:player.v+t.v;

  if(t.dir<0&&ds2>0&&ds2<95&&vrOncomingWarn<=0){
   vrOncomingWarn=7;
   announce("ONCOMING TRAFFIC",.9,"#ff8f5a");
  }

  if(!player.air&&abs(ds2)<4.4&&abs(dx)<1.95&&ds2>0&&closing>8){
   t.down=3.4;
   t.model.visible=false;

   if(t.dir<0){
    crash(.52);
    announce("HEAD-ON  ·  SPEED LOST",.85,"#ff5b7a");
    beep(90,.26,.22,"square");
   }else{
    player.nitro=min(100,player.nitro+10);
    earnings+=5;
    trafficDownCount++;

    announce("TRAFFIC DOWN  +10 NOS",.82,"#ffd45e");
    beep(150,.2,.18,"square");
   }
  }else if(
   t.near<=0&&ds2>3.1&&ds2<7&&abs(dx)<1.5&&player.v>25
  ){
   t.near=2.2;

   const gain=t.dir<0?6:3;
   player.nitro=min(100,player.nitro+gain);

   announce(
    (t.dir<0?"ONCOMING NEAR MISS  +":"NEAR MISS  +")+
    gain+" NOS",
    .58,"#7dfcff"
   );
  }
 }
}

