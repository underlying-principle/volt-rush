import {useEffect,useRef,useState} from 'react'
import {Globe2,Warehouse,Gamepad2,Settings,Volume2,VolumeX,ChevronLeft,ChevronRight,ChevronDown,ChevronsRight,Flag,Route,Trophy,X,Check,ArrowLeft,LoaderCircle,SlidersHorizontal,Maximize,Minimize} from 'lucide-react'

const tracks=['Neon Metropolitan','Azure Coast','Crimson Canyon','Alpine Pass','Midnight District','World Tour','Sakura Heights','Solar Mirage','Arctic Pulse','Emerald Monsoon','Obsidian Rift','Eclipse Protocol','Skybound Circuit','Xenothyr']
const distances=[12.44,5.6,4.65,4.8,4.2,6.5,5.16,5.52,5.88,6.24,6.72,7.32,8.64,11.59]
const modes=['Grand Prix','Sprint','Time Trial','Elimination','Infected','Knockdown']
const keys=[['Accelerate','W / ↑'],['Brake & reverse','S / ↓'],['Steer / air control','A D / ← →'],['Nitro','Space'],['Drift / barrel roll','Shift'],['Camera','C'],['Pause','Esc'],['Restart','R'],['Sound','M'],['Fullscreen','F']]
const gamepad=[['Steer / air control','Left stick'],['Accelerate','RT / R2'],['Brake & reverse','LT / L2'],['Nitro','A / Cross'],['Drift','B / Circle']]
const num=(i:number)=>String(i+1).padStart(2,'0')
function getSave(){try{return JSON.parse(localStorage.getItem('voltRushWorldTourSave1')||'{}')||{}}catch{return {}}}
type Car={count:number;name:string;top:number;acc:number;grip:number;carIndex:number;paints:string[];selected:string;credits:number;owned:boolean;price:number}
function App(){
 const [track,setTrack]=useState(13),[offset,setOffset]=useState(8)
 const [panel,setPanel]=useState(''),[input,setInput]=useState(0)
 const [sound,setSound]=useState(()=>localStorage.getItem('voltAudio')!=='off'),[full,setFull]=useState(false)
 const [steer,setSteer]=useState(()=>Number(localStorage.getItem('voltResponse'))||100)
 const [shake,setShake]=useState(()=>Number(localStorage.getItem('voltShake')??'55'))
 useEffect(()=>{
  localStorage.setItem('voltResponse',String(steer))
  localStorage.setItem('voltShake',String(shake))
  localStorage.setItem('voltAudio',sound?'on':'off')
 },[steer,shake,sound])
 const [mode,setMode]=useState(0),[difficulty,setDifficulty]=useState(1),[quality,setQuality]=useState(()=>Number(localStorage.getItem('voltGraphics'))||0),[baseTime,setBaseTime]=useState<string>(()=>localStorage.getItem('voltSun')||getSave().timeMode||'sunset'),[tour,setTour]=useState(false)
 const [districtTime,setDistrictTime]=useState(()=>localStorage.getItem('voltDistrictSun')||'night')
 const [eclipseTime,setEclipseTime]=useState(()=>localStorage.getItem('voltEclipseSun')||'night')
 const [time,setTime]=track===11?[eclipseTime,setEclipseTime] as const:track===4?[districtTime,setDistrictTime] as const:[baseTime,setBaseTime] as const
 const [view,setView]=useState(''),[ready,setReady]=useState(false),[error,setError]=useState(''),[car,setCar]=useState<Car>(),[craft,setCraft]=useState(true)
 const [width,setWidth]=useState(window.innerWidth)
 const count=width<620?2:width<900?4:width<1100?5:6
 useEffect(()=>{localStorage.setItem('voltGraphics',String(quality));localStorage.setItem(track===11?'voltEclipseSun':track===4?'voltDistrictSun':'voltSun',time)},[track,quality,time])
 const frame=useRef<HTMLIFrameElement>(null),startX=useRef(0)
 const send=(action:string,value=0)=>frame.current?.contentWindow?.postMessage({action,value},location.origin)
 function launch(v:string){setView(v);setPanel('');setReady(false);setError('');setCar(undefined)}
 function home(){setView('');setReady(false);setCar(undefined)}
 function choose(n:number){const i=(n+14)%14;setTrack(i);setOffset(o=>Math.max(0,Math.min(14-count,i<o?i:i>=o+count?i-count+1:o)))}
 useEffect(()=>{
  const resize=()=>setWidth(window.innerWidth),fs=()=>setFull(!!document.fullscreenElement)
  window.addEventListener('resize',resize);document.addEventListener('fullscreenchange',fs)
  return()=>{window.removeEventListener('resize',resize);document.removeEventListener('fullscreenchange',fs)}
 },[])
 useEffect(()=>{choose(track)},[count])
 useEffect(()=>{
  function receive(e:MessageEvent){
   if(e.origin!==location.origin||e.source!==frame.current?.contentWindow)return
   const d=e.data
   if(d.type==='ready'){setReady(true);if(view==='race')frame.current?.contentWindow?.focus()}
   if(d.type==='failed')setError(d.detail||'WebGL is unavailable')
   if(d.type==='advance'&&view==='race'&&(d.trackIndex===5||d.trackIndex===6||d.trackIndex===7||d.trackIndex===8||d.trackIndex===9||d.trackIndex===10||d.trackIndex===11||d.trackIndex===12||d.trackIndex===13)){setReady(false);setSound(d.sound);setTour(false);choose(d.trackIndex)}
   if(d.type==='home'){choose(d.trackIndex);if(d.equipped)setCraft(false);setSound(d.sound);home()}
   if(d.type==='car')setCar(d)
  }
  function press(e:KeyboardEvent){
   if(e.key==='Escape'){if(view==='garage')home();else setPanel('');return}
   if(panel||view==='race'||e.target instanceof HTMLSelectElement||e.target instanceof HTMLInputElement)return
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){const dir=e.key==='ArrowLeft'?-1:1; if(view)send('cycle',dir);else choose(track+dir)}
   if(e.key==='Enter'&&!view&&!(e.target instanceof HTMLButtonElement))launch('race')
  }
  window.addEventListener('message',receive);window.addEventListener('keydown',press)
  return()=>{window.removeEventListener('message',receive);window.removeEventListener('keydown',press)}
 })
 const bg=track===13?'xenothyr.jpg':track===12?'skybound.jpg':track===11?'eclipse.jpg':track===10?'rift.jpg':track===9?'monsoon.jpg':track===8?'arctic.jpg':track===7?'solar.jpg':track===6?'sakura.jpg':track===5?'tour.jpg':track===2?'canyon.jpg':track===4?'midnight.jpg':track===3?'alpine.jpg':track===1?'azure.jpg':track===0?'metropolitan.jpg':`tracks/${track}.jpg`
 const words=tracks[track].split(' ')
 const options=[['Race mode',modes,mode,setMode],['Difficulty',['Rookie','Sport','Expert'],difficulty,setDifficulty],['Graphics',['Adaptive','Performance','Ultra'],quality,setQuality]] as const
 const cfg=new URLSearchParams({view,response:String(steer),shake:String(shake),track:String(track),difficulty:String(difficulty),quality:String(quality),time,mode:String(mode),sound:sound?'1':'0',tour:tour?'1':'0',craft:craft?'1':'0'})
 return <main>
  <div key={bg} className={'backdrop '+(track>13?'scenic':'')} style={{backgroundImage:`url(${bg})`}}/><div className="shade"/>
  {!view&&<>
  <header>
   <div className="brand"><svg viewBox="0 0 62 44" aria-hidden="true"><path d="M0 3h14l7 21L38 3h15L20 43h-6zM46 18h13L38 43H25z"/></svg>VOLT<span>RUSH</span></div>
   <nav><button className="active" onClick={()=>choose(0)}><Globe2/>World Tour</button><button onClick={()=>launch('garage')}><Warehouse/>Garage</button><button onClick={()=>setPanel('Controls')}><Gamepad2/>Controls</button></nav>
   <div className="tools"><div className="balance"><i>CR</i>{(getSave().credits||0).toLocaleString()}</div><button aria-label={sound?'Mute sound':'Enable sound'} onClick={()=>setSound(!sound)}>{sound?<Volume2/>:<VolumeX/>}</button><button aria-label="Settings" onClick={()=>setPanel('Settings')}><Settings/></button></div>
  </header>
  <section className="feature">
   <div className="overline"><b className="stripes"/> Circuit {num(track)} <span>/ 14</span></div>
   <h1 key={track}>{words.map(w=><span key={w}>{w}</span>)}</h1>
   <div className="stats"><span><Route/>{distances[track].toFixed(2)} KM</span><span><Flag/>{mode===5?'2 Min':track>=12?'1 Run':'1 Lap'}</span><button onClick={()=>setPanel('Race setup')}><Trophy/>{modes[mode]}<ChevronDown size={15}/></button></div>
   <div className="actions"><button className="primary" onClick={()=>launch('race')}>Start Race <ChevronsRight strokeWidth={3}/></button><button className="tune" aria-label="Race setup" onClick={()=>setPanel('Race setup')}><SlidersHorizontal/></button></div>
  </section>
  <section className="circuits" onTouchStart={e=>startX.current=e.touches[0].clientX} onTouchEnd={e=>{const dx=startX.current-e.changedTouches[0].clientX;if(Math.abs(dx)>35)choose(track+Math.sign(dx))}}>
   <div className="bar"><b className="stripes"/>Select Circuit<div/><button aria-label="Previous circuit" onClick={()=>choose(track-1)}><ChevronLeft/></button><button aria-label="Next circuit" onClick={()=>choose(track+1)}><ChevronRight/></button></div>
   <div className="strip">{tracks.slice(offset,offset+count).map((name,j)=>{const i=j+offset;return <button key={i} aria-pressed={track===i} onClick={()=>choose(i)}><img src={`tracks/${i}.jpg`} alt=""/><em>{num(i)}</em>{track===i&&<b><Check strokeWidth={4} size={14}/></b>}<strong>{name}</strong></button>})}</div>
  </section>
  </>}
  {panel&&<div className="overlay" onClick={()=>setPanel('')}><section className="dialog" role="dialog" aria-modal="true" aria-label={panel} onClick={e=>e.stopPropagation()}>
   <div className="row"><h2>{panel}</h2><button aria-label="Close" onClick={()=>setPanel('')}><X/></button></div>
   {panel==='Controls'?<><div className="tabs">{['Keyboard','Gamepad','Touch'].map((s,i)=><button key={s} className={input===i?'on':''} onClick={()=>setInput(i)}>{s}</button>)}</div>
   {input===2?<p>Turn your device sideways. Hold the left or right steering buttons to turn or adjust your line in the air. Use the pedals to accelerate or brake, and the nitro and drift buttons for bursts of speed and tight turns.</p>:(input?gamepad:keys).map(([a,b])=><div key={a} className="row option">{a}<kbd>{b}</kbd></div>)}<label className="row option">Steering response <input aria-label="Steering response" type="range" min={65} max={145} step={5} value={steer} onChange={e=>setSteer(+e.target.value)}/><output>{steer}%</output></label>
   <label className="row option">Camera shake <input aria-label="Camera shake" type="range" min={0} max={100} step={5} value={shake} onChange={e=>setShake(+e.target.value)}/><output>{shake}%</output></label>
   {track===13&&<p>Xenothyr: Q phase, E shield, G gravity, Z echo.</p>}</>:<>
   {options.map(([label,values,val,set])=><label key={label} className="row option">{label}<select value={val} onChange={e=>set(+e.target.value)}>{values.map((v,i)=><option key={v} value={i}>{v}</option>)}</select></label>)}
   <label className="row option">Time of day<select value={time} onChange={e=>setTime(e.target.value)}>{['auto','day','sunset','night'].map(v=><option key={v}>{v}</option>)}</select></label>
   <label className="row option">Pre-race circuit tour<input type="checkbox" checked={tour} onChange={e=>setTour(e.target.checked)}/></label>
   {panel==='Settings'&&<><label className="row option">Sound<input type="checkbox" checked={sound} onChange={e=>setSound(e.target.checked)}/></label>{document.fullscreenEnabled&&<button className="row option" onClick={()=>full?document.exitFullscreen():document.documentElement.requestFullscreen()}>{full?'Exit fullscreen':'Fullscreen'}{full?<Minimize/>:<Maximize/>}</button>}</>}
   <button className="primary" onClick={()=>setPanel('')}>Done <Check/></button></>}
  </section></div>}
  {view&&<><iframe ref={frame} src={`engine.html?${cfg}`} title="Volt Rush 3D" allow="fullscreen; gamepad; autoplay"/>
   {!ready&&<div className="overlay loading"><div>{!error&&<LoaderCircle/>}<h2>{error?'Graphics unavailable':view==='race'?'Building circuit':'Opening garage'}</h2><p>{error||tracks[track]}</p><button onClick={home}><ArrowLeft/>World Tour</button></div></div>}
   {ready&&view==='garage'&&car&&<section className="garage"><button onClick={home}><ArrowLeft/> World Tour</button><div className="overline">Garage / {num(car.carIndex)} of {car.count}</div><div className="row"><button aria-label="Previous car" onClick={()=>send('cycle',-1)}><ChevronLeft/></button><h2>{car.name}</h2><button aria-label="Next car" onClick={()=>send('cycle',1)}><ChevronRight/></button></div><p>{car.top} KM/H · {car.grip}% GRIP · {car.credits.toLocaleString()} CR</p>
   <div className="paints">{car.paints.map((c,i)=><button aria-label={'Paint '+c} key={c} style={{background:c}} onClick={()=>send('paint',i)}>{car.selected===c&&<Check/>}</button>)}</div>
   <button className="primary" disabled={!car.owned&&car.credits<car.price} onClick={()=>send('equip')}>{car.owned?'Select car':`${car.credits<car.price?'Locked':'Buy'} · ${car.price.toLocaleString()} CR`}</button></section>}
  </>}
 </main>
}
export default App
