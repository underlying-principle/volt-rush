// Populate the browser's HTTP cache without retaining decoded scenes in memory.
const warmed = new Set<string>();
const district = [
  'monument riviera pine limestone sediment grit lodge villa yucca scrub',
  'riviera pine villa limestone scrub monument sediment grit lodge yucca',
  'monument sediment grit lodge yucca','massif firs chalet','nightOffice nightStreet',
  'monument riviera limestone sediment grit lodge villa yucca scrub massif firs chalet',
  'fuji bloom somei pagoda inn forest scrub','sediment yucca scrub',
  'polar outpost serac sastrugi firs','grove fern bank karst ravine spill humus bungalow',
  'basalt magma caldera forge','eclipse-city eclipse-glass nightOffice nightStreet',
  'stratosphere skybound-glass','xeno-horizon xeno-facade basalt skybound-glass'
];
const jpeg = new Set('nightOffice nightStreet polar outpost serac sastrugi karst ravine spill humus bungalow basalt magma caldera forge eclipse-city eclipse-glass stratosphere skybound-glass xeno-horizon xeno-facade'.split(' '));
export function warm(track:number,background:string,roster:boolean){
  const network=(navigator as Navigator & {connection?:{saveData:boolean,effectiveType:string}}).connection;
  if(network?.saveData || network?.effectiveType.includes('2g'))return;
  let cancelled=false;
  const queue = [background,'engine.html','three.module.js','coachwork.js','cockpit.js','podium.js','workshop.js','pit-wall.jpg','gt-lite.json','gt-lite.bin','reflection.jpg','clouds.jpg',
    ...(roster?['maya.jpg','dante.jpg','elena.jpg','luca.jpg']:[]),
    ...('asphaltHi asphaltBump aggregate wall cliff nor_gl rough sky0 sky1 sky2 conifers palm '+district[track]).split(' ').map(k=>'maps/'+k+(jpeg.has(k)?'.jpg':'.webp')),
    'glass.jpg','retail.jpg','gt.json','gt.bin'];
  async function next(){
    while(!cancelled && queue.length && !document.hidden){
      const file=queue.shift()!;
      if(warmed.has(file))continue;
      warmed.add(file);
      try{
        const r=await fetch(file,{priority:'low',cache:'force-cache'});
        if(!r.ok)throw Error();
        await r.blob();
      }catch{warmed.delete(file)}
    }
  }
  const timer=setTimeout(()=>{void next();void next()},roster?500:300);
  return ()=>{cancelled=true;clearTimeout(timer)};
}
