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
const jpeg = new Set('sm-sandstone sm-salt sm-molten sm-concrete sm-strata sm-tower sm-facade sm-gold sm-mosaic sm-billboard wt-steel wt-pile wt-vault wt-metro wt-posters wt-containers wt-concrete wt-zeppelin nightOffice nightStreet polar outpost serac sastrugi karst ravine spill humus bungalow basalt magma caldera forge eclipse-city eclipse-glass stratosphere skybound-glass xeno-horizon xeno-facade'.split(' '));
export const backgrounds = 'grid azure canyon alpine midnight tour sakura solar arctic monsoon rift eclipse skybound xenothyr'.split(' ').map(name=>name+'.jpg');
// Keep data, never WebGL objects or references to a retired iframe.
const cars = new Map<string,Promise<[unknown,ArrayBuffer]>>();
function loadCar(path:string){
  if(!cars.has(path)){
    const job=Promise.all([
      fetch(path+'.json').then(r=>r.json()),
      fetch(path+'.bin').then(r=>{
        if(!r.ok||!r.body) throw Error(path);
        return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      })
    ]).catch(error=>{cars.delete(path);throw error});
    cars.set(path,job);
  }
  return cars.get(path)!;
}
Object.assign(window,{voltLoadCar:loadCar});
const decoded=new Map<string,HTMLImageElement>();
export function preview(file:string){
  if(decoded.has(file))return;
  const photo=new Image();photo.decoding='async';photo.fetchPriority='low';photo.src=file;
  decoded.set(file,photo);
  if(decoded.size>3)decoded.delete(decoded.keys().next().value!);
  void photo.decode().catch(()=>decoded.delete(file));
}
const portraits=['maya','dante','elena','luca','amara','priya','tane','erik'].map(name=>'drivers/'+name+'.webp');
export function warm(track:number,roster:boolean,tour:boolean,quality:number,time:string){
  const net=(navigator as Navigator & {connection?:{saveData:boolean,effectiveType?:string}}).connection;
  if(net?.saveData || net?.effectiveType?.includes('2g'))return;
  const limited=net?.effectiveType==='3g';
  const near=[backgrounds[(track+1)%14],backgrounds[(track+13)%14]];
  const names=['asphaltHi asphaltBump aggregate wall cliff nor_gl rough sky0 sky1 sky2 conifers palm',district[track]];
  if(track>0&&track<12)names.push('v8_t_grass v8_t_sand v8_t_rock v8_t_ice v8_t_urban v8_bump');
  if(track===7)names.push('sm-sandstone sm-salt sm-molten sm-concrete sm-strata sm-tower sm-facade sm-gold sm-mosaic sm-billboard');
  if(track===5)names.push('wt-steel wt-pile wt-vault wt-metro wt-posters wt-containers wt-concrete wt-zeppelin');
  if(track===5&&time==='night')names.push('nightOffice nightStreet');
  if(tour)names.push(...district);
  const queue=[backgrounds[track],...(roster?portraits:near),
    'engine.html','three.module.js','coachwork.js','cockpit.js','victory.js','workshop.js','instruments.js','helmet.js',
    'gt-lite','concept-lite','reflection.jpg','clouds.jpg','pit-wall.jpg',
    ...(quality===2?['gt-rift','concept']:[]),
    ...Array.from({length:13},(_,i)=>`tracks/${i+1}.jpg`),
    ...(track===7||tour?['horizon.jpg','gravel.jpg','kasbah.jpg']:[]),
    ...(track===8?['ice','abyss','station','floe'].map(k=>'maps/ap-'+k+'.jpg'):[]),
    'glass.jpg','retail.jpg','gt','concept',
    ...names.join(' ').split(' ').map(k=>'maps/'+k+(jpeg.has(k)?'.jpg':'.webp')),
    ...(!limited?[...backgrounds,...portraits]:[])];
  let cancelled=false,busy=0;
  async function next(){
    busy++;
    while(!cancelled && queue.length && !document.hidden){
      const file=queue.shift()!;
      if(warmed.has(file))continue;
      warmed.add(file);
      try{
        if(!file.includes('.'))await loadCar(file);
        else if(/\.(jpg|webp)$/.test(file)){
          const img=new Image();img.fetchPriority='low';
          await new Promise<void>((resolve,reject)=>{img.onload=()=>resolve();img.onerror=reject;img.src=file});
        }else{
          const r=await fetch(file,{priority:'low',cache:'force-cache'});
          if(!r.ok)throw Error(file);
          await r.body?.pipeTo(new WritableStream());
        }
      }catch{warmed.delete(file)}
    }
    busy--;
  }
  function resume(){
    if(document.hidden||cancelled)return;
    if(!limited){
      if(roster)preview(backgrounds[track]);else near.forEach(preview);
    }
    const slots=limited?1:4;
    for(let i=busy;i<slots&&queue.length;i++)void next();
  }
  const timer=setTimeout(resume,90);
  document.addEventListener('visibilitychange',resume);
  return ()=>{cancelled=true;clearTimeout(timer);document.removeEventListener('visibilitychange',resume)};
}
