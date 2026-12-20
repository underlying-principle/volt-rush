// Native-resolution instruments, independent of the adaptive 3D framebuffer.
export function cluster(renderer,spec,name,number,tint,lift){
 const lcd=document.getElementById('cluster')||document.createElement('canvas');
 lcd.id='cluster';lcd.setAttribute('aria-label','Vehicle instruments');
 if(!lcd.isConnected)renderer.domElement.after(lcd);
 const c=lcd.getContext('2d');
 let panelW=0,panelH=0,pxRatio=0,lastDash='';
 return (spd,gear,nos,roll,surge)=>{
  const ratio=window.devicePixelRatio||1;
  const w=Math.round(Math.min(innerWidth*.68,Math.max(196,innerHeight*.302)));
  if(w!==panelW||pxRatio!==ratio){
   panelW=w;panelH=Math.round(w*.305);pxRatio=ratio;
   lcd.width=Math.round(w*ratio);lcd.height=Math.round(panelH*ratio);
   lcd.style.width=w+'px';lcd.style.height=panelH+'px';lastDash='';
   c.setTransform(lcd.width/320,0,0,lcd.height/98,0,0);
  }
  // Snap to physical pixels to avoid filtering glyphs while steering.
  const snap=n=>Math.round(n*ratio)/ratio+'px';
  lcd.style.left=snap((innerWidth-w)/2+roll*innerHeight*.21);
  lcd.style.top=snap(innerHeight*(.804-lift*.31-surge*.25)-panelH/2);
  const key=`${spd}-${gear}-${nos}`;if(key===lastDash)return;lastDash=key;
  c.clearRect(0,0,320,98);c.fillStyle='#080e15';c.beginPath();c.roundRect(2,2,316,94,15);c.fill();
  c.strokeStyle='#525962';c.lineWidth=3;c.stroke();
  c.textAlign='center';c.fillStyle='white';c.font='italic 900 53px Arial';c.fillText(spd,149,64,104);
  c.font='bold 15px Arial';c.fillStyle=tint;c.fillText('KM/H',230,61,44);
  c.font='bold 19px Arial';c.fillText(name.toUpperCase(),56,43,79);
  c.font='bold 16px Arial';c.fillStyle='white';c.fillText('#'+number,56,63);
  c.fillStyle=tint;c.beginPath();c.roundRect(258,24,45,45,6);c.fill();
  c.fillStyle='#060d14';c.font='900 36px Arial';c.fillText(gear,280,59,40);
  c.font='bold 15px Arial';c.fillStyle='#e0e9ee';c.fillText(spec.name.toUpperCase(),160,85,170);
  for(let j=0;j<29;j++){c.fillStyle=j/29<spd/(spec.speed*3.6)?(j>23?'#ff3822':tint):'#35414c';c.fillRect(16+j*10,10,8,7)}
  c.fillStyle='#64e9fc';c.fillRect(17,78,nos*.48,5);c.fillRect(303-nos*.48,78,nos*.48,5);
 };
}
