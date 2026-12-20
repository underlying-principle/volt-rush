// Dimensions are in metres relative to the driver's eye. Forward is -Z.
export function fitHelmet(T,head,number,accent,scale,base){
 head.scale.setScalar(scale);
 const paint=document.createElement('canvas');paint.width=1024;paint.height=512;
 const ctx=paint.getContext('2d');
 ctx.fillStyle='#'+base.toString(16).padStart(6,'0');ctx.fillRect(0,0,1024,512);
 const stripe='#'+accent.toString(16).padStart(6,'0');
 for(const mirror of [false,true]){
  ctx.save();if(mirror){ctx.translate(1024,0);ctx.scale(-1,1)}
  for(const [offset,width,color] of [[0,87,stripe],[62,8,'#eff6ff'],[-57,6,stripe]]){
   ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(-6,350+offset);
   ctx.bezierCurveTo(280,325+offset,160,8+offset,530,55+offset);ctx.stroke();
  }
  ctx.fillStyle='#10151d';ctx.fillRect(0,405,520,70);
  ctx.fillStyle=stripe;ctx.fillRect(0,474,520,14);
  ctx.restore();
 }
 ctx.fillStyle='#fff';ctx.font='italic 900 54px Arial';ctx.textAlign='center';
 for(const x of [0,512,1024])ctx.fillText('VR  '+number,x,461);
 const map=new T.CanvasTexture(paint);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const coat=(color,roughness,metalness,props={})=>new T.MeshStandardMaterial({color,roughness,metalness,...props});
 const shell=coat(0xffffff,.23,.22,{map}),seal=coat(0x0c1016,.6,.08),metal=coat(0x667584,.26,.82);
 const glass=coat(0x152439,.105,.68,{envMapIntensity:1.5});
 function part(geo,mat,x=0,y=0,z=0){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);head.add(m);return m}
 // Clockwise wrap keeps normals outward. Offset the chin independently from the crown.
 function band(rows,mat,sweep=Math.PI){
  const geo=new T.PlaneGeometry(1,1,48,rows.length-1),{position:p,uv}=geo.attributes;
  for(let i=0;i<p.count;i++){
   const [y,w,d,z]=rows[Math.floor(i/49)],a=(1-2*uv.getX(i))*sweep;
   p.setXYZ(i,w*Math.sin(a),y,z-d*Math.cos(a));
  }
  geo.computeVertexNormals();geo.computeBoundingSphere();return part(geo,mat);
 }
 band([[.154,0,0,.013],[.15,.038,.047,.013],[.138,.069,.081,.013],[.116,.091,.107,.012],[.087,.108,.124,.009],[.054,.117,.136,.006],[.023,.12,.14,.004],[-.025,.119,.145,0],[-.067,.115,.151,-.008],[-.099,.109,.153,-.015],[-.12,.103,.145,-.017],[-.13,.094,.127,-.013]],shell);
 band([[-.118,.105,.147,-.017],[-.128,.103,.14,-.016],[-.137,.093,.119,-.01],[-.14,0,0,0]],seal);
 band([[.058,.12,.14,.004],[.01,.125,.153,0],[-.043,.121,.161,-.002]],seal,1.54);
 band([[.05,.123,.145,.004],[.033,.126,.152,.002],[.004,.128,.159,0],[-.033,.124,.165,-.002]],glass,1.48);
 for(const side of [-1,1]){
  for(const [r,x,m] of [[.021,.124,seal],[.014,.129,metal],[.006,.132,seal]])part(new T.CylinderGeometry(r,r,.006,24),m,x*side,.007,-.024).rotation.z=Math.PI/2;
  for(let i=0;i<3;i++){
   const vent=part(new T.BoxGeometry(.036,.004,.006),seal,side*.04,-.071-i*.009,-.152-i*.002);
   vent.rotation.y=-side*.48;vent.rotation.z=side*.17;
  }
 }
}
