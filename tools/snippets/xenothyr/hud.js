/* ======================= XENOTHYR — HUD, MAP, CAMERA, VALIDATION (v14) ======================= */

function vrXnInstallHud(){
 document.querySelectorAll("#xnAbilities .xnAb").forEach(btn=>{
  if(btn.dataset.xnBound)return;
  btn.dataset.xnBound="1";
  const name=btn.dataset.xn;
  btn.addEventListener("click",e=>{e.preventDefault();vrXnActivate(name);});
 });
}

/* ---------- HUD panel ---------- */
const vrXnHudCache={};
function vrXnHud(){
 const on=trackIndex===VR_XENO_INDEX&&!!VR_XENO_ROUTE;
 const panel=$("xenoHud"),banner=$("xnBanner");
 if(on!==vrXe.hudOn){
  vrXe.hudOn=on;
  if(panel)panel.classList.toggle("hide",!on);
  if(!on&&banner)banner.classList.remove("on");
  const nt=$("notice");
  if(nt)nt.classList.toggle("xeno",on);
  const bl=$("boostLine");
  if(bl&&bl.firstElementChild)bl.firstElementChild.textContent=on?"ϟ QUANTUM BOOST":"ϟ NITRO";
  const bb=$("boostBar");
  if(bb)bb.classList.toggle("xeno",on);
 }
 if(!on)return;
 const R=VR_XENO_ROUTE,s=clamp(player.s,0,R.L);
 const reg=vrXnRegionIndexAt(s),zone=vrXnZoneName(s);
 vrSetText("xnRegion",String(reg+1).padStart(2,"0")+" · "+(R.regions[reg].short||R.regions[reg].name));
 vrSetText("xnZone",zone);
 vrSetText("xnCp","CP "+String(vrXe.cp).padStart(2,"0")+"/18");
 const pe=$("xnProgress");if(pe)pe.style.width=clamp(s/R.L*100,0,100)+"%";
 const ld=vrXe.lastDelta;
 vrSetText("xnSplit",ld===null||ld===undefined?"—":(ld<=0?"-":"+")+abs(ld).toFixed(2)+"s");
 const lde=$("xnSplit");if(lde)lde.style.color=ld===null||ld===undefined?"#8fb6d6":ld<=0?"#c8ff45":"#ff8a8a";
 const hu=clamp(vrXe.hull,0,100);
 vrSetText("xnHull",Math.round(hu)+"%");
 const hf=$("xnHullFill");if(hf)hf.style.width=hu+"%";
 const he=$("xnHull");if(he)he.style.color=hu<35?"#ff5b6e":hu<65?"#ffb45c":"#63efff";
 const en=clamp(player.nitro,0,100);
 vrSetText("xnEnergy",Math.round(en)+"%");
 const ef=$("xnEnergyFill");if(ef)ef.style.width=en+"%";
 const ee=$("xnEnergy");if(ee)ee.style.color=en<22?"#ff8a8a":"#c9a2ff";
 vrSetText("xnG",vrXe.g.toFixed(2)+" G · PK "+vrXe.peakG.toFixed(2));
 const ge=$("xnG");if(ge)ge.style.color=vrXe.g>3?"#ffb45c":"#63efff";
 const env=vrXnEnvelopeQuery(s,abs(player.v));
 vrSetText("xnLimit","TARGET "+Math.round(env.kmh)+" KM/H");
 vrSetText("xnCue",env.cue);
 const ce=$("xnCue");if(ce)ce.style.color=env.cue==="BRAKE NOW"?"#ff5b6e":env.cue==="EASE OFF"?"#ffb45c":"#7df6ff";
 const cf=$("xnCueFill");if(cf)cf.style.width=clamp(abs(player.v)/max(1,env.target)*100,0,100)+"%";
 // ability dock
 const buttons=document.querySelectorAll("#xnAbilities .xnAb");
 for(const btn of buttons){
  const name=btn.dataset.xn,st=vrXnAbilityState(name),rule=VR_XN_ABILITY[name];
  let cls="xnAb";
  if(st.active)cls+=" active";
  else if(st.ready)cls+=" ready";
  else cls+=" locked";
  if(btn.className!==cls)btn.className=cls;
  const bar=btn.querySelector("em");
  if(bar){
   const pct=st.active?clamp(st.t/rule.dur*100,0,100):st.cd>0?clamp((1-st.cd/rule.cd)*100,0,100):100;
   bar.style.width=pct+"%";
  }
  const sm=btn.querySelector("small");
  if(sm){
   const txt=st.active?st.t.toFixed(1)+"s":st.cd>0?"CD "+Math.ceil(st.cd):st.reason==="ENERGY"?"NO EN":st.reason==="NO FIELD"?"FIELD":"READY";
   if(sm.textContent!==txt)sm.textContent=txt;
  }
 }
 // phase gateway prompt
 const pr=$("xnPrompt"),prt=$("xnPromptText");
 if(pr&&prt){
  const near=vrXe.gateNear;
  const show=!!near&&!near.gate.used;
  pr.classList.toggle("hide",!show);
  if(show){
   const st=vrXnAbilityState("phase");
   pr.classList.toggle("ready",st.ready);
   const txt=st.ready?"PHASE JUMP READY · PRESS Q / TAP PHASE":st.cd>0?"PHASE GATE · RECHARGING "+Math.ceil(st.cd)+"s":"PHASE GATE · INSUFFICIENT ENERGY";
   if(prt.textContent!==txt)prt.textContent=txt;
  }
 }
 // district banner
 if(banner){
  const showB=vrXe.bannerT>0;
  banner.classList.toggle("on",showB);
  if(showB){
   banner.style.setProperty("--xnb",vrXe.bannerColor);
   vrSetText("xnBannerKicker",vrXe.bannerKicker);
   vrSetText("xnBannerTitle",vrXe.bannerTitle);
   vrSetText("xnBannerSub",vrXe.bannerSub);
   banner.style.opacity=clamp(vrXe.bannerT/.5,0,1);
  }
 }
}

/* ---------- expedition minimap ---------- */
function vrXnDrawMap(){
 const R=VR_XENO_ROUTE;if(!R)return;
 const W=380;mc.clearRect(0,0,W,W);
 mc.lineJoin="round";mc.lineCap="round";
 let minX=1e9,maxX=-1e9,minZ=1e9,maxZ=-1e9;
 for(let s=0;s<=R.L;s+=8){
  const p=R.tab[s];
  if(p.x<minX)minX=p.x;if(p.x>maxX)maxX=p.x;
  if(p.z<minZ)minZ=p.z;if(p.z>maxZ)maxZ=p.z;
 }
 const cx=(minX+maxX)*.5,cz=(minZ+maxZ)*.5;
 // Schematic anisotropic fit: the 8 km long expedition fills the whole panel.
 const sx=248/max(1,maxX-minX),sy=322/max(1,maxZ-minZ);
 const mx=x=>190+(x-cx)*sx;
 const my=z=>190-(z-cz)*sy;
 // faint scan grid
 mc.strokeStyle="rgba(120,170,255,.08)";mc.lineWidth=1;
 for(let i=1;i<5;i++){mc.beginPath();mc.moveTo(24,32+i*70);mc.lineTo(356,32+i*70);mc.stroke();}
 for(let i=1;i<5;i++){mc.beginPath();mc.moveTo(24+i*66,28);mc.lineTo(24+i*66,356);mc.stroke();}
 // path builder
 const path=[];const N=360;
 for(let i=0;i<=N;i++){const s=R.L*i/N,p=R.tab[clamp(Math.round(s),0,R.L)];path.push([mx(p.x),my(p.z),s]);}
 const strokeRange=(i0,i1,style,width,blur)=>{
  if(i1<=i0)return;
  mc.beginPath();
  for(let i=i0;i<=i1;i++){if(i===i0)mc.moveTo(path[i][0],path[i][1]);else mc.lineTo(path[i][0],path[i][1]);}
  mc.strokeStyle=style;mc.lineWidth=width;mc.shadowColor=blur||"transparent";mc.shadowBlur=blur?10:0;mc.stroke();mc.shadowBlur=0;
 };
 strokeRange(0,N,"rgba(6,12,28,.9)",13);
 strokeRange(0,N,"rgba(150,170,205,.7)",7);
 // region coloured segments
 const cols=["#6fd8ff","#ff7ad9","#b58cff","#45f2ff","#ffb45c","#ffe08a"];
 for(let r=0;r<6;r++){
  const a=Math.round(R.regions[r].s0/R.L*N),b=Math.round(R.regions[r].s1/R.L*N);
  strokeRange(a,b,cols[r],4.4,cols[r]);
 }
 // fold + core emphasis
 {
  const a=Math.round(R.roll.s0/R.L*N),b=Math.round(R.roll.s1/R.L*N);
  strokeRange(a,b,"#e0b8ff",6.2,"#c9a2ff");
  const c0=Math.round(R.core.s0/R.L*N),c1=Math.round(R.core.s1/R.L*N);
  strokeRange(c0,c1,"#ffd27a",6.2,"#ffb45c");
 }
 // progress
 const pi=Math.round(clamp(player.s/R.L,0,1)*N);
 strokeRange(0,pi,"#00ecff",4.6,"#00ecff");
 // checkpoints
 for(const cp of R.checkpoints){
  const i=Math.round(cp.s/R.L*N),done=cp.i<=vrXe.cp;
  mc.fillStyle=cp.finish?"#ffd27a":done?"#c8ff45":"#ffffff";
  mc.beginPath();mc.arc(path[i][0],path[i][1],cp.finish?4.4:done?3.2:2.6,0,TAU);mc.fill();
 }
 // phase gateways
 for(const g of R.phaseGates){
  if(g.used)continue;
  const i=Math.round(g.s/R.L*N);
  mc.save();mc.translate(path[i][0],path[i][1]);mc.rotate(PI/4);
  mc.fillStyle="#d9b8ff";mc.shadowColor="#b58cff";mc.shadowBlur=9;mc.fillRect(-3.6,-3.6,7.2,7.2);mc.restore();
 }
 // rivals
 for(let k=0;k<enemies.length;k++){
  const e=enemies[k];if(e.eliminated||e.s<0||e.s>R.L)continue;
  const p=R.tab[clamp(Math.round(e.s),0,R.L)];
  mc.fillStyle=mode===4&&e.infected?"#ff2b55":enemyColors[k];
  mc.beginPath();mc.arc(mx(p.x),my(p.z),3.4,0,TAU);mc.fill();
 }
 // player arrow
 const p0=R.tab[clamp(Math.round(player.s),0,R.L)];
 const px=mx(p0.x),py=my(p0.z);
 const ang=Math.atan2(sin(p0.h)*sx,-cos(p0.h)*sy);
 mc.save();mc.translate(px,py);mc.rotate(ang);
 mc.fillStyle="#caff3f";mc.shadowColor="#bcff35";mc.shadowBlur=14;
 mc.beginPath();mc.moveTo(0,-10);mc.lineTo(7.5,7.5);mc.lineTo(0,3.5);mc.lineTo(-7.5,7.5);mc.closePath();mc.fill();
 mc.restore();
 // region index labels
 mc.font="900 9px Arial";mc.textAlign="center";mc.textBaseline="middle";
 for(let r=0;r<6;r++){
  const m=Math.round((R.regions[r].s0+R.regions[r].s1)*.5/R.L*N);
  const q=path[clamp(m,0,N)];
  mc.fillStyle=cols[r];mc.globalAlpha=.8;
  mc.fillText("0"+(r+1),clamp(q[0]+34,18,362),clamp(q[1],18,362));
  mc.globalAlpha=1;
 }
}

/* ---------- fourth camera: Aethryn orbital tracking camera ---------- */
function vrXnArchCamera(dt){
 const rs=renderPlayer.s,rx=renderPlayer.x,f=vrXnFrame(rs);
 const base=vrXnPoint(rs,rx,.85);
 const rollW=vrXnRollWeight(rs);
 const speed=clamp(abs(player.v)/max(1,spec.speed),0,1.3);
 const orbit=clock*.23;
 const sideAmt=lerp(8.2,2.2,rollW);
 const back=lerp(12.4,5.6,rollW);
 const lift=lerp(4.8,2.0,rollW);
 _xnA.copy(base)
  .addScaledVector(f.F,-back*(.82+.18*cos(orbit)))
  .addScaledVector(f.R,sin(orbit)*sideAmt)
  .addScaledVector(f.U,lift+sin(orbit*.7)*1.1);
 _xnB.copy(base).addScaledVector(f.F,lerp(5.5,3.2,rollW)).addScaledVector(f.U,1.05);
 if(snapCamera){camera.position.copy(_xnA);cameraTarget.copy(_xnB);snapCamera=false;}
 else{
  camera.position.lerp(_xnA,1-Math.exp(-dt*5.5));
  cameraTarget.lerp(_xnB,1-Math.exp(-dt*8));
 }
 camera.up.copy(f.U);
 camera.lookAt(cameraTarget);
 camera.fov=smooth(camera.fov,58+speed*5.5,4.5,dt);
 camera.updateProjectionMatrix();
 hero.visible=true;
}

/* ---------- validation ---------- */
function vrXnValidate(){
 const R=VR_XENO_ROUTE;
 if(!R)return{ok:false,error:"route missing"};
 const checks={};
 // 1. frame orthonormality + continuity
 let orthoErr=0,stepErr=0,maxStep=0;
 for(let m=0;m<=R.L;m++){
  const p=R.tab[m];
  orthoErr=max(orthoErr,abs(p.rx*p.fx+p.ry*p.fy+p.rz*p.fz),abs(p.rx*p.ux+p.ry*p.uy+p.rz*p.uz),abs(p.fx*p.ux+p.fy*p.uy+p.fz*p.uz));
  orthoErr=max(orthoErr,abs(Math.hypot(p.rx,p.ry,p.rz)-1),abs(Math.hypot(p.ux,p.uy,p.uz)-1),abs(Math.hypot(p.fx,p.fy,p.fz)-1));
  if(m>0){const q=R.tab[m-1];const d=Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z);maxStep=max(maxStep,d);stepErr=max(stepErr,abs(d-1));}
 }
 checks.frames={ok:orthoErr<2e-3,orthoErr:+orthoErr.toExponential(2),maxStep:+maxStep.toFixed(4),stepErr:+stepErr.toFixed(4)};
 // 2. roll inversion
 {
  let uMin=1,uMax=-1;
  for(let s=R.roll.s0;s<=R.roll.s1;s++){const u=R.tab[s].uy;if(u<uMin)uMin=u;if(u>uMax)uMax=u;}
  const turn=R.tab[R.roll.s1].roll-R.tab[R.roll.s0].roll;
  checks.roll={ok:uMin<-.9&&turn>6.0&&turn<6.6,s0:+R.roll.s0.toFixed(1),s1:+R.roll.s1.toFixed(1),minUy:+uMin.toFixed(3),turnDeg:+(turn*180/PI).toFixed(1)};
 }
 // 3. reactor helix
 {
  let rmin=1e9,rmax=0;
  for(let s=R.core.s0+4;s<=R.core.s1-4;s++){const p=R.tab[s];const r=Math.hypot(p.x-R.core.cx,p.z-R.core.cz);if(r<rmin)rmin=r;if(r>rmax)rmax=r;}
  checks.helix={ok:rmin>R.core.R-1.5&&rmax<R.core.R+1.5&&abs(R.core.climb-165)<.1&&abs(R.core.s1-R.core.s0-2*PI*R.core.R)<15,
   rmin:+rmin.toFixed(2),rmax:+rmax.toFixed(2),len:+(R.core.s1-R.core.s0).toFixed(1),climb:+R.core.climb.toFixed(1),s0:+R.core.s0.toFixed(1),s1:+R.core.s1.toFixed(1)};
 }
 // 4. checkpoints + zones + regions
 {
  let zc=0,zOk=true;
  for(const z of R.zones){if(abs(z.s0-zc)>1e-6)zOk=false;zc=z.s1;}
  if(abs(zc-R.L)>1e-6)zOk=false;
  checks.layout={ok:R.regions.length===6&&R.checkpoints.length===18&&R.checkpoints[17].finish&&zOk,
   regions:R.regions.length,checkpoints:R.checkpoints.length,zones:R.zones.length,finishS:+R.checkpoints[17].s.toFixed(1)};
 }
 // 5. phase gateways never bypass a checkpoint
 {
  const bad=[];
  for(const g of R.phaseGates){
   const next=R.checkpoints.find(c=>c.s>g.s+40);
   if(!next||g.exitS>next.s-24||g.exitS<=g.s+40)bad.push({id:g.id,s:g.s,exitS:g.exitS,nextCp:next?next.s:null});
  }
  checks.phaseGates={ok:bad.length===0,count:R.phaseGates.length,bad,gates:R.phaseGates.map(g=>({s:g.s,exitS:g.exitS,skip:g.skip}))};
 }
 // 6. self separation
 {
  let conflicts=0,minDy=1e9;
  for(let i=0;i<=R.L;i+=6)for(let j=i+170;j<=R.L;j+=6){
   const a=R.tab[i],b=R.tab[j];
   const d=Math.hypot(a.x-b.x,a.z-b.z);
   if(d<34){const dy=abs(a.y-b.y);if(dy<minDy)minDy=dy;if(dy<18)conflicts++;}
  }
  checks.separation={ok:conflicts===0,conflicts,minDy:+minDy.toFixed(1)};
 }
 // 7. geometry envelope + corridor clearance
 {
  const cl=vrXnClearance();
  checks.clearance={ok:cl.count===0,count:cl.count,hits:cl.hits.slice(0,6)};
 }
 // 8. static route bounds
 checks.bounds={
  ok:R.maxK<.011&&R.maxBank<.341&&R.maxGrade<.165&&R.minGrade>-.09&&R.L>11000&&R.L<12500,
  L:R.L,maxK:+R.maxK.toFixed(5),minR:+(1/R.maxK).toFixed(1),maxBank:+R.maxBank.toFixed(3),maxGrade:+R.maxGrade.toFixed(4),minGrade:+R.minGrade.toFixed(4)
 };
 checks.ok=Object.values(checks).every(c=>c&&c.ok!==false);
 return checks;
}
function vrXnSeatScan(){
 const R=VR_XENO_ROUTE;if(!R)return{ok:false};
 let worst=0,worstS=0;
 for(let s=4;s<R.L-4;s+=12){
  const p=vrXnPoint(s,0,.012),q=R.tab[Math.round(s)];
  const d=Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z);
  if(d>worst){worst=d;worstS=s;}
 }
 return{ok:worst<.06,worst:+worst.toFixed(4),atS:worstS};
}
