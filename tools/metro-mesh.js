(()=>{
 const buckets=new Map(),out=[],v=()=>new T.Vector3(),a=v(),b=v(),c=v(),hit=v(),m=new T.Matrix4(),ray=new T.Ray();
 const key=(x,y,z)=>(x*10000+y)*10000+z;
 for(let s=0;s<track.length;s+=2){
  const w=roadHalfWidth(s)-.65;
  for(let i=-3;i<=3;i++){
   const lat=w*i/3,p=point(s,lat,.35),dir=point(s,lat,1.35).sub(p).normalize(),mid=p.clone().addScaledVector(dir,1.4);
   const k=key(Math.floor(mid.x/12),Math.floor(mid.y/12),Math.floor(mid.z/12));
   if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push({p,dir,s,i});
  }
 }
 world.updateMatrixWorld(true);
 world.traverseVisible(o=>{
  if(!o.isMesh||!o.geometry||!o.material||o.material.opacity<.1)return;
  const g=o.geometry,pos=g.attributes.position,idx=g.index,n=idx?idx.count:pos.count,ss=new Set();
  for(let l=0;l<(o.isInstancedMesh?o.count:1);l++){
   if(o.isInstancedMesh){o.getMatrixAt(l,m);m.premultiply(o.matrixWorld)}else m.copy(o.matrixWorld);
   if(m.elements[13]<-500)continue;
   for(let j=0;j<n;j+=3){
    a.fromBufferAttribute(pos,idx?idx.getX(j):j).applyMatrix4(m);b.fromBufferAttribute(pos,idx?idx.getX(j+1):j+1).applyMatrix4(m);c.fromBufferAttribute(pos,idx?idx.getX(j+2):j+2).applyMatrix4(m);
    const x0=Math.floor((Math.min(a.x,b.x,c.x)-1.5)/12),x1=Math.floor((Math.max(a.x,b.x,c.x)+1.5)/12),y0=Math.floor((Math.min(a.y,b.y,c.y)-1.5)/12),y1=Math.floor((Math.max(a.y,b.y,c.y)+1.5)/12),z0=Math.floor((Math.min(a.z,b.z,c.z)-1.5)/12),z1=Math.floor((Math.max(a.z,b.z,c.z)+1.5)/12);
    if((x1-x0+1)*(y1-y0+1)*(z1-z0+1)>700)continue;
    for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++){
     const arr=buckets.get(key(x,y,z));if(!arr)continue;
     for(const q of arr){if(ss.has(q.s))continue;ray.set(q.p,q.dir);if(ray.intersectTriangle(a,b,c,false,hit)&&hit.distanceTo(q.p)<2.8)ss.add(q.s)}
    }
   }
  }
  if(ss.size)out.push([o.id,g.type,o.material.color?.getHexString(),n/3,ss.size,[...ss].slice(0,16).join(',')].join(' '));
 });return out;
})()