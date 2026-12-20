(()=>{
 const cells=new Map(), hits=new Map(),near={};let maxStep=0,at=0;
 const sites=[6865,9750,10455];
 for(let s=0;s<track.length;s++){
  const step=point(s).distanceTo(point(s+1));if(step>maxStep){maxStep=step;at=s}
  for(const site of sites){if(Math.abs(s-site)<100)continue;let d=point(s).distanceTo(point(site));if(!near[site]||near[site].d>d)near[site]={s,d}}
  for(let j=-4;j<=4;j++){
   const p=point(s,j*roadHalfWidth(s)/4),x=Math.floor(p.x/6),z=Math.floor(p.z/6);
   for(let a=x-1;a<=x+1;a++)for(let b=z-1;b<=z+1;b++)for(const q of cells.get(a*100000+b)||[]){
    if(Math.abs(vrWrapDelta(s,q.s,track.length))<34||Math.abs(p.y-q.y)>6)continue;
    const d=p.distanceTo(q);if(d>6)continue;
    const key=Math.round(s/100)+':'+Math.round(q.s/100);if(!hits.has(key)||hits.get(key).d>d)hits.set(key,{s,t:q.s,d});
   }
   const key=x*100000+z;if(!cells.has(key))cells.set(key,[]);p.s=s;cells.get(key).push(p);
  }
 }
 return {maxStep,at,near,hits:[...hits.values()].slice(0,35),gear:vrGear.filter(g=>g.s>5000).map(g=>[g.s|0,g.type])};
})()