import { mixer } from "./audio";
import { warm, backgrounds, preview } from "./warm";
import { Portrait } from "./Portrait";
import { submitBest, fetchTop } from "./leaderboards";
import { dailyMissionDefs, DAILY_MISSION_REWARD, TRACK_BONUS_LABELS, BONUS_STAR_1_LABEL } from "./daily";
import { useEffect, useRef, useState } from "react";
import {
  Globe2, UserRound, Crosshair,
  Warehouse,
  Gamepad2,
  Settings,
  Volume2,
  VolumeX,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronsRight,
  Flag,
  Route,
  Trophy,
  X,
  Check,
  ArrowLeft,
  LoaderCircle,
  SlidersHorizontal,
  Maximize,
  Minimize,
  Download,
  Upload,
} from "lucide-react";

const tracks = [
  "Neon Metropolitan",
  "Azure Coast",
  "Crimson Canyon",
  "Alpine Pass",
  "Midnight District",
  "World Tour",
  "Sakura Heights",
  "Solar Mirage",
  "Arctic Pulse",
  "Emerald Monsoon",
  "Obsidian Rift",
  "Eclipse Protocol",
  "Skybound Circuit",
  "Xenothyr",
];
const distances = [
  12.44, 5.6, 10.17, 12.24, 11.23, 15.56, 12.48, 13.31, 15.65, 14.65, 17.34, 7.32, 8.64,
  11.59,
];
const modes = [
  "Grand Prix",
  "Sprint",
  "Time Trial",
  "Elimination",
  "Infected",
  "Knockdown",
  "Drift Rush",
];
const objectives = [
  "Outrun nine rivals. Finish first for gold or on the podium for silver.",
  "Beat the pack in a flat-out sprint. Win for gold, top three for silver.",
  "Race your best ghost. Average over 201.6 km/h for gold or 133.2 km/h for silver.",
  "Stay out of last place when the timer expires. Be the last driver standing for gold.",
  "Evade infection or pass it to another driver before time runs out. Finish first and clear for gold.",
  "Take down 10 traffic cars in two minutes to pass the mission.",
  "Drift through at least one turquoise zone above 43 km/h. Hit 75% for gold or 50% for silver.",
];
const medals = ["Unranked", "Bronze", "Silver", "Gold"];
const tiers = ["Rookie", "Sport", "Expert"];
function clock(t: number) {
  return t
    ? Math.floor(t / 60) + ":" + (t % 60).toFixed(2).padStart(5, "0")
    : "—";
}
const keys = [
  ["Accelerate", "W / ↑"],
  ["Brake & reverse", "S / ↓"],
  ["Steer / air control", "A D / ← →"],
  ["Nitro", "Space"],
  ["Drift / barrel roll", "Shift"],
  ["Flat spin (Alpine)", "Hold Shift off a ramp"],
  ["360° spin in air", "Brake"],
  ["Shockwave (Alpine)", "Space ×3, full bar"],
  ["Camera", "C"],
  ["Pause", "Esc"],
  ["Restart", "R"],
  ["Sound", "M"],
  ["Fullscreen", "F"],
];
const gamepad = [
  ["Steer / air control", "Left stick"],
  ["Accelerate", "RT / R2"],
  ["Brake & reverse", "LT / L2"],
  ["Nitro", "A / Cross"],
  ["Drift", "B / Circle"],
];
const num = (i: number) => String(i + 1).padStart(2, "0");
function getSave() {
  try {
    return (
      JSON.parse(localStorage.getItem("voltRushWorldTourSave1") || "{}") || {}
    );
  } catch {
    return {};
  }
}
type Car = {
  tuning: number[];
  count: number;
  name: string;
  top: number;
  acc: number;
  grip: number;
  carIndex: number;
  paints: string[];
  selected: string;
  credits: number;
  owned: boolean;
  price: number;
  gateOk?: boolean;
  gateReason?: string;
  liveries?: { id: string; name: string }[];
  livery?: string;
};
const drivers = [
  ['Maya','Chen','USA','07','Precision','A former test pilot from San Francisco, Maya made her name on the rooftops of Neon Metropolitan. Now she’s chasing her first World Tour title.'],
  ['Dante','Brooks','GBR','24','Power','Dante traded a pit crew job for a seat at Midnight District. His last-lap comeback there earned him a factory drive and a rivalry with Maya.'],
  ['Elena','Rossi','ITA','16','Control','Raised above the hairpins of Azure Coast, Elena knows every braking point by heart. She’s back to defend the title she won in the rain.'],
  ['Luca','Silva','BRA','91','Drift','Luca learned to slide on the red dirt of Crimson Canyon. A wildcard win at Emerald Monsoon took him from the rally stages to the World Tour.'],
  ['Amara','Okafor','NGA','33','Launch','Amara learned throttle control dodging Lagos traffic before anyone would give her a licence. She hits the line first and dares the grid to take it back.'],
  ['Priya','Rao','IND','45','Apex','Priya engineered race cars in Chennai until she decided she could drive them harder than her clients. Every apex she takes is calculated — and ruthless.'],
  ['Tane','Rangi','NZL','58','Muscle','Tane came off the gravel roads of Rotorua carrying his family’s moko and a temper he saves for the last lap. Nobody leans on him twice.'],
  ['Erik','Strand','NOR','72','Ice','Erik grew up racing on frozen fjords north of Tromsø. The scar is from the one time he lifted. He hasn’t since.'],
];
function App() {
  const [roster,setRoster]=useState(true);
  const [driver,setDriver]=useState(()=>Number(localStorage.getItem('voltDriver'))&7);
  const [first,last,country,bib,style,bio]=drivers[driver];
  function selectDriver(index:number){ setDriver((index+drivers.length)%drivers.length); }
  function confirmDriver(){localStorage.setItem('voltDriver',String(driver)); setRoster(false)}
  const [track, setTrack] = useState(() =>
      Math.min(13, Math.max(0, Number(localStorage.getItem("vrCircuit")) || 0)),
    ),
    [offset, setOffset] = useState(0);
  const [panel, setPanel] = useState(""),
    [input, setInput] = useState(0);
  const [levels,setLevels]=useState(()=>mixer.channels.map(mixer.level));
  const [sound, setSound] = useState(() => mixer.enabled),
    [full, setFull] = useState(false);
  const [steer, setSteer] = useState(
    () => Number(localStorage.getItem("voltResponse")) || 100,
  );
  const [shake, setShake] = useState(() =>
    Number(localStorage.getItem("voltShake") ?? "55"),
  );
  useEffect(() => {
    localStorage.setItem("voltResponse", String(steer));
    localStorage.setItem("voltShake", String(shake));
  }, [steer, shake]);
  const [mode, setMode] = useState(0),
    [lapsPref, setLapsPref] = useState(() => Number(localStorage.getItem("vrLapsPref") || 0)),
    [difficulty, setDifficulty] = useState(1),
    [quality, setQuality] = useState(
      () => Number(localStorage.getItem("voltGraphics")) || 0,
    ),
    [baseTime, setBaseTime] = useState<string>(
      () => localStorage.getItem("voltSun") || getSave().timeMode || "sunset",
    ),
    [tour, setTour] = useState(false);
  useEffect(() => {
    localStorage.setItem("vrLapsPref", String(lapsPref));
  }, [lapsPref]);
  const effLaps = mode === 5 || track >= 12 ? 1 : lapsPref >= 1 ? lapsPref : distances[track] <= 5 ? 2 : 1;
  const [districtTime, setDistrictTime] = useState(
    () => localStorage.getItem("voltDistrictSun") || "night",
  );
  const [eclipseTime, setEclipseTime] = useState(
    () => localStorage.getItem("voltEclipseSun") || "night",
  );
  const [time, setTime] =
    track === 11
      ? ([eclipseTime, setEclipseTime] as const)
      : track === 4
        ? ([districtTime, setDistrictTime] as const)
        : ([baseTime, setBaseTime] as const);
  const [view, setView] = useState(""),
    [ready, setReady] = useState(false),
    [error, setError] = useState(""),
    [car, setCar] = useState<Car>(),
    [craft, setCraft] = useState(true),
    [bonusLabels, setBonusLabels] = useState<string[][]>(() =>
      TRACK_BONUS_LABELS.map((p) => [BONUS_STAR_1_LABEL, p[0], p[1]]),
    ),
    [ioMsg, setIoMsg] = useState("");
  const [keyMap, setKeyMap] = useState<Record<string, string>>(() => {
    try { return { gas: "KeyW", brake: "KeyS", left: "KeyA", right: "KeyD", nitro: "Space", drift: "ShiftLeft", ...JSON.parse(localStorage.getItem("vrKeybinds") || "{}") }; }
    catch { return { gas: "KeyW", brake: "KeyS", left: "KeyA", right: "KeyD", nitro: "Space", drift: "ShiftLeft" }; }
  });
  const [rebind, setRebind] = useState<string | null>(null);
  const [autoGas, setAutoGas] = useState(() => localStorage.getItem("vrAutoGas") === "1");
  const [tiltOn, setTiltOn] = useState(() => localStorage.getItem("vrTiltSteer") === "1");
  const [motionOff, setMotionOff] = useState(() => localStorage.getItem("vrReducedMotion") === "1");
  const postEngine = (msg: Record<string, unknown>) => {
    frame.current?.contentWindow?.postMessage({ type: "vr-pref", ...msg }, location.origin);
  };
  useEffect(() => {
    if (!rebind) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault(); e.stopPropagation();
      if (e.key === "Escape") { setRebind(null); return; }
      if (e.code === "MetaLeft" || e.code === "MetaRight") return;
      const next = { ...keyMap, [rebind]: e.code };
      setKeyMap(next);
      localStorage.setItem("vrKeybinds", JSON.stringify(next));
      window.postMessage({ action: "keys", value: next }, location.origin);
      postEngine({ action: "keys", value: next });
      setRebind(null);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [rebind, keyMap]);
  const codeLabel = (c: string) => c.replace(/^Key/, "").replace(/^Digit/, "").replace("ShiftLeft", "Shift").replace("ShiftRight", "Shift").replace("Space", "Space");
  useEffect(() => {
    if (view) return;
    let prev: boolean[] = [], axisX = 0, axisY = 0;
    const timer = setInterval(() => {
      const pads = navigator.getGamepads?.() || [];
      const gp = Array.from(pads).find(Boolean);
      if (!gp) return;
      const b = (i: number) => !!gp.buttons[i]?.pressed;
      const edge = (i: number) => b(i) && !prev[i];
      const dx = Math.abs(gp.axes[0] || 0) > 0.55 ? Math.sign(gp.axes[0]) : 0;
      const dy = Math.abs(gp.axes[1] || 0) > 0.55 ? Math.sign(gp.axes[1]) : 0;
      const left = edge(14) || (dx < 0 && axisX === 0), right = edge(15) || (dx > 0 && axisX === 0);
      const up = edge(12) || (dy < 0 && axisY === 0), down = edge(13) || (dy > 0 && axisY === 0);
      axisX = dx; axisY = dy;
      prev = gp.buttons.map((x) => x.pressed);
      if (panel) {
        if (edge(1)) { setPanel(""); return; }
        if (up || down) {
          const items = Array.from(document.querySelectorAll<HTMLElement>('.dialog button:not(:disabled), .dialog select, .dialog input')).filter((el) => el.offsetParent !== null);
          if (items.length) {
            const cur = items.indexOf(document.activeElement as HTMLElement);
            const next = items[(cur + (down ? 1 : -1) + items.length) % items.length];
            next.focus();
          }
        }
        if (edge(0)) {
          const a = document.activeElement as HTMLElement;
          if (a && a.closest(".dialog")) a.click();
        }
      } else if (roster) {
        if (left) selectDriver(driver - 1);
        if (right) selectDriver(driver + 1);
        if (edge(0)) confirmDriver();
      } else {
        if (left) choose(track - 1);
        if (right) choose(track + 1);
        if (edge(0)) {
          const a = document.activeElement as HTMLElement;
          if (a && a.tagName === "BUTTON") a.click();
          else document.querySelector<HTMLButtonElement>(".actions .primary")?.click();
        }
        if (edge(9)) setPanel("Settings");
      }
    }, 70);
    return () => clearInterval(timer);
  }, [view, panel, roster, track, driver]);
  const importRef = useRef<HTMLInputElement>(null);
  const exportSave = () => {
    try {
      const raw = JSON.parse(localStorage.getItem("voltRushWorldTourSave1") || "{}");
      const blob = new Blob([JSON.stringify({ app: "volt-rush", exportedAt: new Date().toISOString(), data: raw }, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `volt-rush-save-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      setIoMsg("Save exported to your downloads.");
    } catch {
      setIoMsg("Could not export save data.");
    }
  };
  const importSave = async (file?: File) => {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const data = parsed && typeof parsed === "object" && parsed.data && typeof parsed.data === "object" ? parsed.data : parsed;
      if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("bad");
      if (data.version !== undefined && !Number.isFinite(Number(data.version))) throw new Error("bad");
      if (data.credits !== undefined && (!Number.isFinite(Number(data.credits)) || Number(data.credits) < 0)) throw new Error("bad");
      if (data.owned !== undefined && !Array.isArray(data.owned)) throw new Error("bad");
      localStorage.setItem("voltRushWorldTourSave1", JSON.stringify(data));
      setIoMsg("Save imported — reloading World Tour…");
      setTimeout(() => location.reload(), 400);
    } catch {
      setIoMsg("That file is not a valid Volt Rush save.");
    }
  };
  useEffect(()=>{
    const update=()=>{setSound(mixer.enabled);setLevels(mixer.channels.map(mixer.level))};
    update();window.addEventListener('vrAudio',update);
    return ()=>window.removeEventListener('vrAudio',update);
  },[]);
  useEffect(()=>{
    if(view!=='race'||error)mixer.setRace(false);
    else if(ready)mixer.setRace(true);
  },[view,ready,error]);
  useEffect(()=>{
    if(!roster && !view && sound){
      const timer=setTimeout(mixer.prepareRace,350);
      return ()=>clearTimeout(timer);
    }
  },[roster,view,sound]);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    setSlow(false);
    if (!view || ready) return;
    const timer = setTimeout(() => setSlow(true), 18000);
    return () => clearTimeout(timer);
  }, [view, ready, track, quality]);
  const [width, setWidth] = useState(window.innerWidth);
  const count = width < 620 ? 2 : width < 900 ? 4 : width < 1100 ? 5 : 6;
  useEffect(() => {
    localStorage.setItem("voltGraphics", String(quality));
    localStorage.setItem(
      track === 11
        ? "voltEclipseSun"
        : track === 4
          ? "voltDistrictSun"
          : "voltSun",
      time,
    );
  }, [track, quality, time]);
  const [parked,setParked]=useState('');
  const garageKey=`view=garage&driver=${driver}&track=${track}&quality=${quality}`;
  useEffect(()=>{if(parked && parked!==garageKey)setParked('')},[garageKey,parked]);
  const frame = useRef<HTMLIFrameElement>(null),
    startX = useRef(0);
  const racedRef = useRef<{ key: string; ms?: number; tt?: boolean } | null>(null);
  const [lbBest, setLbBest] = useState<number | null>(null);
  const [lbTop, setLbTop] = useState<{ rank: number; name: string; score: number }[]>([]);
  useEffect(() => {
    let dead = false;
    fetchTop().then((rows) => { if (!dead && rows.length) setLbTop(rows); });
    return () => { dead = true; };
  }, []);
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      const d = (e.data || {}) as { type?: string };
      if (d.type !== "home" && d.type !== "advance" && d.type !== "trial") return;
      const r = racedRef.current;
      if (d.type === "trial" && r) {
        // Time Trial posts 'trial' immediately on a cleared finish; allow home/advance fallback afterwards.
      } else {
        racedRef.current = null;
      }
      if (!r) return;
      let now: number | undefined;
      try {
        const fresh = JSON.parse(localStorage.getItem("voltRushWorldTourSave1") || "{}") as { records?: Record<string, number> };
        now = fresh.records?.[r.key];
      } catch { return; }
      if (r.tt && typeof now === "number" && now > 0 && (typeof r.ms !== "number" || now < r.ms)) {
        setLbBest(now);
        r.ms = now;
        submitBest(now).then((ok) => {
          if (ok) fetchTop().then((rows) => { if (rows.length) setLbTop(rows); });
        });
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);
  const send = (action: string, value: number | string = 0) =>
    frame.current?.contentWindow?.postMessage(
      { action, value },
      location.origin,
    );
  function launch(v: string) {
    if (v === "race") {
      const t = typeof track === "number" ? track : 0;
      const key = [t, mode, t === 13 && craft ? 15 : save.car || 0, difficulty].join("-") + (effLaps > 1 ? "-L" + effLaps : "") + (t === 2 || t === 3 || t === 5 || t === 8 ? "-v2" : "");
      racedRef.current = { key, ms: save.records?.[key], tt: mode === 2 };
    }
    if(v==="race")mixer.prepareRace();
    localStorage.setItem("voltDriver",String(driver));
    setView(v);
    setPanel("");
    const reuse=v==='garage' && parked===garageKey && !!frame.current;
    setParked('');
    setReady(reuse);
    setError('');
    if(reuse)send('wake');
    else setCar(undefined);
  }
  function home() {
    if(view==='garage' && ready && car && !error){
      setParked(garageKey);
      send('sleep');
    }else{
      setParked('');setCar(undefined);
    }
    setView('');setReady(false);
  }
  function choose(n: number) {
    const i = (n + 14) % 14;
    localStorage.setItem("vrCircuit", String(i));
    setTrack(i);
    setOffset((o) =>
      Math.max(
        0,
        Math.min(14 - count, i < o ? i : i >= o + count ? i - count + 1 : o),
      ),
    );
  }
  useEffect(() => {
    const resize = () => setWidth(window.innerWidth),
      fs = () => setFull(!!document.fullscreenElement);
    window.addEventListener("resize", resize);
    document.addEventListener("fullscreenchange", fs);
    return () => {
      window.removeEventListener("resize", resize);
      document.removeEventListener("fullscreenchange", fs);
    };
  }, []);
  useEffect(() => {
    choose(track);
  }, [count]);
  useEffect(() => {
    function receive(e: MessageEvent) {
      if (
        e.origin !== location.origin ||
        e.source !== frame.current?.contentWindow
      )
        return;
      const d = e.data;
      if (d.type === "ready") {
        setReady(true);
        if (view === "race") document.querySelector<HTMLElement>("main")?.focus({preventScroll:true});
      }
      if (d.type === "failed") setError(d.detail || "WebGL is unavailable");
      if (d.type === "advance" && view === "race" && tracks[d.trackIndex]) {
        setReady(false);
        setSound(mixer.enabled);
        setTour(false);
        choose(d.trackIndex);
      }
      if (d.type === "home") {
        choose(d.trackIndex);
        if (d.equipped) setCraft(false);
        setSound(mixer.enabled);
        home();
      }
      if (d.type === "car") setCar(d);
      if (d.type === "meta" && Array.isArray(d.bonusLabels)) setBonusLabels(d.bonusLabels);
    }
    // Keep keyboard focus in the Bridge document. Focusing a subframe looks
    // like leaving the game to platforms which pause on window blur.
    function forward(e: KeyboardEvent) {
      const child=frame.current?.contentWindow;
      if(!ready || view!=="race" || !child || mixer.frozen())return;
      if(e.key.startsWith("Arrow")||e.code==='Space')e.preventDefault();
      child.document.dispatchEvent(new KeyboardEvent(e.type,{code:e.code,key:e.key,repeat:e.repeat,bubbles:true,cancelable:true}));
    }
    function keepFocus(){
      requestAnimationFrame(()=>{
        if(frame.current && document.activeElement===frame.current && document.hasFocus() && !document.hidden){
          document.querySelector<HTMLElement>('main')?.focus({preventScroll:true});
        }
      });
    }
    function press(e: KeyboardEvent) {
      if(view==='race'){forward(e);return}
      if (e.key === "Escape") {
        if (view === "garage") home();
        else setPanel("");
        return;
      }
      if (
        panel ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLInputElement
      )
        return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        const dir = e.key === "ArrowLeft" ? -1 : 1;
        if (view) send("cycle", dir);
        else if(roster) selectDriver(driver+dir);
        else choose(track + dir);
      }
      if (
        e.key === "Enter" &&
        !view &&
        !(e.target instanceof HTMLButtonElement)
      )
        roster ? confirmDriver() : launch("race");
    }
    window.addEventListener("message", receive);
    window.addEventListener("keydown", press);
    window.addEventListener("keyup",forward);
    window.addEventListener("blur",keepFocus);
    return () => {
      window.removeEventListener("message", receive);
      window.removeEventListener("keydown", press);
      window.removeEventListener("keyup",forward);
      window.removeEventListener("blur",keepFocus);
    };
  });
  const bg=backgrounds[track];
  useEffect(() => {
    if (!view) return warm(track,roster,tour,quality,time);
  }, [track,roster,view,tour,quality,time]);
  const save = getSave(),
    cups = save.trophies || {};
  const [day, setDay] = useState(() => Math.floor(Date.now() / 86400000));
  useEffect(() => {
    const timer = setInterval(
      () => setDay(Math.floor(Date.now() / 86400000)),
      15000,
    );
    return () => clearInterval(timer);
  }, []);
  const cleared = tracks.filter((_, i) => save.completed?.[i]).length;
  const daily = day % 14;
  const best = (i: number) =>
    save.records?.[
      [i, mode, i === 13 && craft ? 15 : save.car || 0, difficulty].join("-") + (effLaps > 1 ? "-L" + effLaps : "") + (i === 2 || i === 3 || i === 5 || i === 8 ? "-v2" : "")
    ];
  const medal = (i: number) => cups[[i, difficulty, mode].join(":")] || 0;
  const words = tracks[track].split(" ");
  const options = [
    ["Race mode", modes, mode, setMode],
    ["Difficulty", tiers, difficulty, setDifficulty],
    ["Graphics", ["Adaptive", "Performance", "Ultra"], quality, setQuality],
  ] as const;
  const cfg = new URLSearchParams({
    view,
    driver:String(driver),
    response: String(steer),
    shake: String(shake),
    track: String(track),
    difficulty: String(difficulty),
    quality: String(quality),
    time,
    mode: String(mode),
    laps: String(effLaps),
    tour: tour ? "1" : "0",
    craft: craft ? "1" : "0",
  });
  const frameKey = view==='race' ? cfg.toString() : view==='garage'||parked===garageKey ? garageKey : '';
  return (
    <main tabIndex={-1} style={{outline:"none"}} className={roster && !view ? "selecting":""}>
      <div
        key={roster?"roster":bg}
        className={"backdrop " + (!roster && track === 0 ? "gridArt" : "")}
        style={{ backgroundImage: `url(${roster&&!view ? "drivers/"+first.toLowerCase()+".webp" : bg})` }}
      >{roster&&!view&&<Portrait name={first}/>}</div>
      <div className="shade" />
      {!view && (
        <>
          <header>
            <div className="brand">
              <svg viewBox="0 0 62 44" aria-hidden="true">
                <path d="M0 3h14l7 21L38 3h15L20 43h-6zM46 18h13L38 43H25z" />
              </svg>
              VOLT<span>RUSH</span>
            </div>
            <nav>
              <button className={roster?'active':''} onClick={()=>setRoster(true)}><UserRound/> Drivers</button>
              <button className={!roster?'active':''} onClick={confirmDriver}>
                <Globe2 />
                World Tour
              </button>
              <button onClick={() => launch("garage")}>
                <Warehouse />
                Garage
              </button>
              <button onClick={() => setPanel("Career")}>
                <Trophy />
                Career
              </button>

            </nav>
            <div className="tools">
              <div className="balance">
                <i>CR</i>
                {(save.credits || 0).toLocaleString()}
              </div>
              <button aria-label="Controls" title="Controls" onClick={()=>setPanel('Controls')}><Gamepad2/></button>
              <button
                aria-label={sound ? "Mute sound" : "Enable sound"}
                onClick={() => mixer.setEnabled(!sound)}
              >
                {sound ? <Volume2 /> : <VolumeX />}
              </button>
              <button
                aria-label="Settings"
                onClick={() => setPanel("Settings")}
              >
                <Settings />
              </button>
            </div>
          </header>
          {roster ? <div className="driverPage" onTouchStart={e=>startX.current=e.touches[0].clientX} onTouchEnd={e=>{const delta=startX.current-e.changedTouches[0].clientX;if(Math.abs(delta)>45){mixer.play('switch');selectDriver(driver+Math.sign(delta))}}}>
            <div className="driverBio" key={first}>
              <div className="eyebrow"><i/>Select Driver</div>
              <div className="driverName">{first} <span>{last}</span></div>
              <div className="identity"><i className={'flagIcon '+country}/>{country}<b/><strong>#{bib}</strong><b/><Crosshair/>{style}</div>
              <p>{bio}</p>
            </div>
            <div className="rosterRow">
              <div className="lineup">
                <div className="rosterTitle">Driver roster <span>{num(driver)} <small>/ {String(drivers.length).padStart(2,'0')}</small></span><hr/>
                  <button aria-label="Previous driver" onClick={()=>selectDriver(driver-1)}><ChevronLeft/></button>
                  <button aria-label="Next driver" onClick={()=>selectDriver(driver+1)}><ChevronRight/></button>
                </div>
                <div className="faces">{drivers.map(([name,surname],i)=><button aria-label={name+' '+surname} key={name} aria-pressed={driver===i} onPointerEnter={()=>preview('drivers/'+name.toLowerCase()+'.webp')} onClick={()=>selectDriver(i)}>
                  <img src={'drivers/'+name.toLowerCase()+'-card.webp'} alt=""/><span>{name}</span>{driver===i&&<b><Check strokeWidth={4}/></b>}
                </button>)}</div>
              </div>
              <button className="goDriver" onClick={confirmDriver}>Confirm Driver <ChevronsRight strokeWidth={3}/></button>
            </div>
          </div> : <>
          <section className={"feature " + (track === 0 ? "neon" : "")}>
            <div className="overline">
              <b className="stripes" /> Circuit {num(track)} <span>/ 14</span>
            </div>
            <h1 key={track}>
              {words.map((w) => (
                <span key={w}>{w}</span>
              ))}
            </h1>
            <div className="stats">
              <span>
                <Route />
                {distances[track].toFixed(2)} KM
              </span>
              <span>
                <Flag />
                {mode === 5 ? "2 Min" : track >= 12 ? "1 Run" : `${effLaps} ${effLaps === 1 ? "Lap" : "Laps"}`}
              </span>
              <button onClick={() => setPanel("Race setup")}>
                <Trophy />
                {modes[mode]}
                <ChevronDown size={15} />
              </button>
            </div>
            <div className="actions">
              <button className="primary" onClick={() => launch("race")}>
                Start Race <ChevronsRight strokeWidth={3} />
              </button>
              <button
                className="tune"
                aria-label="Race setup"
                onClick={() => setPanel("Race setup")}
              >
                <SlidersHorizontal />
              </button>
            </div>
          </section>
          <section
            className="circuits"
            onTouchStart={(e) => (startX.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              const dx = startX.current - e.changedTouches[0].clientX;
              if (Math.abs(dx) > 35) {mixer.play('switch');choose(track + Math.sign(dx));}
            }}
          >
            <div className="bar">
              <b className="stripes" />
              Select Circuit
              <div />
              <button
                aria-label="Previous circuit"
                onClick={() => choose(track - 1)}
              >
                <ChevronLeft />
              </button>
              <button
                aria-label="Next circuit"
                onClick={() => choose(track + 1)}
              >
                <ChevronRight />
              </button>
            </div>
            <div className="strip">
              {tracks.slice(offset, offset + count).map((name, j) => {
                const i = j + offset;
                return (
                  <button
                    key={i}
                    aria-pressed={track === i} onPointerEnter={()=>preview(backgrounds[i])}
                    onClick={() => choose(i)}
                  >
                    <img
                      src={i === 0 ? "grid.jpg" : `tracks/${i}.jpg`}
                      alt=""
                    />
                    <em>{num(i)}</em>
                    {track === i && (
                      <b>
                        <Check strokeWidth={4} size={14} />
                      </b>
                    )}
                    <strong>{name}</strong>
                  </button>
                );
              })}
            </div>
          </section>
          </>}
        </>
      )}
      {panel && (
        <div className="overlay" onClick={() => setPanel("")}>
          <section
            className="dialog"
            role="dialog"
            aria-modal="true"
            aria-label={panel}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="row">
              <h2>{panel}</h2>
              <button aria-label="Close" onClick={() => setPanel("")}>
                <X />
              </button>
            </div>
            {panel === "Career" ? (
              <>
                <div className="mission">
                  <div className="overline">
                    <Trophy size={17} />
                    Daily trial ·{" "}
                    {save.dailyDay === day ? "Complete" : "+3,000 CR"}
                  </div>
                  <h3>{tracks[daily]}</h3>
                  <p>Finish a Sport time trial. Resets at midnight UTC.</p>
                  <button
                    className="primary"
                    onClick={() => {
                      setDifficulty(1);
                      setMode(2);
                      choose(daily);
                      launch("race");
                    }}
                  >
                    {save.dailyDay === day ? "Replay trial" : "Start trial"}
                    <ChevronsRight />
                  </button>
                </div>
                {(() => {
                  const defs = dailyMissionDefs(day);
                  const dm = save.dailyMissions && save.dailyMissions.day === day ? save.dailyMissions : null;
                  const doneCount = defs.filter((_, i) => dm?.claimed?.[i]).length;
                  return (
                    <div className="mission">
                      <div className="overline">
                        <Trophy size={17} />
                        Daily challenges · {doneCount}/3 · +{DAILY_MISSION_REWARD.toLocaleString()} CR each
                      </div>
                      {defs.map((d, i) => {
                        const p = dm ? Math.min(d.target, Number(dm.progress?.[i]) || 0) : 0;
                        const done = !!dm?.claimed?.[i];
                        return (
                          <p key={i}>{done ? "✓ " : "· "}{d.label} — <b>{done ? "Complete" : `${p} / ${d.target}`}</b></p>
                        );
                      })}
                      <p className="muted">Resets at midnight UTC. Rewards credit automatically on finish.</p>
                    </div>
                  );
                })()}
                <div className="row">
                  <b>World Tour</b>
                  <strong>{cleared} / 14</strong>
                </div>
                <progress value={cleared} max={14} />
                <div className="row">
                  <b>Bonus stars</b>
                  <strong className="starsRow">
                    {Object.values(save.bonusStars || {}).reduce((n: number, m) => { const v = Number(m) || 0; return n + ((v >> 2) & 1) + ((v >> 1) & 1) + (v & 1); }, 0)} ★
                  </strong>
                </div>
                {lbBest != null && (
                  <p>Season TT best: {clock(lbBest)}{lbTop.length > 0 && ` · leader #${lbTop[0].rank} ${lbTop[0].name}`}</p>
                )}
                <p>
                  {save.worldTourDone
                    ? "Champion bonus claimed"
                    : "Clear all circuits for a 25,000 CR bonus."}{" "}
                  · {Object.values(cups).filter((c) => c === 3).length} gold
                  medals
                </p>
                <button
                  className="row option"
                  onClick={() => setPanel("Race setup")}
                >
                  {modes[mode]} · {tiers[difficulty]}
                  <SlidersHorizontal size={17} />
                </button>
                {(() => {
                  const m = Number(save.bonusStars?.[track]) || 0;
                  return (
                    <div className="mission">
                      <div className="overline">Bonus stars · {tracks[track]} · {[m & 1, (m >> 1) & 1, (m >> 2) & 1].filter(Boolean).length}/3</div>
                      {(bonusLabels[track] || []).map((label, j) => {
                        const ok = !!((m >> j) & 1);
                        return <p key={j}>{ok ? "★ " : "☆ "}{label}</p>;
                      })}
                    </div>
                  );
                })()}
                {tracks.map((name, i) => {
                  const m = Number(save.bonusStars?.[i]) || 0;
                  const n = ((m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1));
                  return (
                    <button
                      key={i}
                      className="row course"
                      onClick={() => {
                        choose(i);
                        setPanel("");
                      }}
                    >
                      <span>
                        {save.completed?.[i] ? <Check size={15} /> : num(i)}{" "}
                        {name}
                      </span>
                      <small>
                        <span className="starsRow">{"★".repeat(n)}{"☆".repeat(3 - n)}</span> {medal(i) ? medals[medal(i)] : ""} {clock(best(i))}
                      </small>
                    </button>
                  );
                })}
              </>
            ) : panel === "Controls" ? (
              <>
                <div className="tabs">
                  {["Keyboard", "Gamepad", "Touch"].map((s, i) => (
                    <button
                      key={s}
                      className={input === i ? "on" : ""}
                      onClick={() => setInput(i)}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                {input === 2 ? (
                  <>
                    <p>
                      Turn your device sideways. Hold the left or right steering
                      buttons to turn or adjust your line in the air. Use the
                      pedals to accelerate or brake, and the nitro and drift
                      buttons for bursts of speed and tight turns.
                    </p>
                    <label className="row option">
                      Tilt steering
                      <input type="checkbox" checked={tiltOn} onChange={async (e) => {
                        const on = e.target.checked;
                        if (on && typeof (window as any).DeviceOrientationEvent?.requestPermission === "function") {
                          try { const res = await (window as any).DeviceOrientationEvent.requestPermission(); if (res !== "granted") return; } catch { return; }
                        }
                        setTiltOn(on);
                        localStorage.setItem("vrTiltSteer", on ? "1" : "0");
                        window.postMessage({ action: "tilt", value: on }, location.origin);
                        postEngine({ action: "tilt", value: on });
                      }} />
                    </label>
                  </>
                ) : input === 0 ? (
                  <>
                    {([["gas", "Accelerate"], ["brake", "Brake & reverse"], ["left", "Steer left"], ["right", "Steer right"], ["nitro", "Nitro"], ["drift", "Drift / roll"]] as const).map(([k, label]) => (
                      <button
                        key={k}
                        className="row option"
                        onClick={() => setRebind(rebind === k ? null : k)}
                      >
                        <span>{label}</span>
                        <kbd>{rebind === k ? "Press a key…" : codeLabel(keyMap[k])}</kbd>
                      </button>
                    ))}
                    {keys.slice(5).map(([a, b]) => (
                      <div key={a} className="row option">
                        {a}
                        <kbd>{b}</kbd>
                      </div>
                    ))}
                    <button className="row option" onClick={() => {
                      const next = { gas: "KeyW", brake: "KeyS", left: "KeyA", right: "KeyD", nitro: "Space", drift: "ShiftLeft" };
                      setKeyMap(next); setRebind(null);
                      localStorage.setItem("vrKeybinds", JSON.stringify(next));
                      window.postMessage({ action: "keys", value: next }, location.origin);
                      postEngine({ action: "keys", value: next });
                    }}>Reset keyboard defaults <kbd>Reset</kbd></button>
                  </>
                ) : (
                  gamepad.map(([a, b]) => (
                    <div key={a} className="row option">
                      {a}
                      <kbd>{b}</kbd>
                    </div>
                  ))
                )}
                <label className="row option">
                  Auto-accelerate
                  <input type="checkbox" checked={autoGas} onChange={(e) => {
                    const on = e.target.checked;
                    setAutoGas(on); localStorage.setItem("vrAutoGas", on ? "1" : "0");
                    window.postMessage({ action: "autoGas", value: on }, location.origin);
                    postEngine({ action: "autoGas", value: on });
                  }} />
                </label>
                <label className="row option">
                  Reduced motion
                  <input type="checkbox" checked={motionOff} onChange={(e) => {
                    const on = e.target.checked;
                    setMotionOff(on); localStorage.setItem("vrReducedMotion", on ? "1" : "0");
                    window.postMessage({ action: "motion", value: on }, location.origin);
                    postEngine({ action: "motion", value: on });
                  }} />
                </label>
                <label className="row option">
                  Steering response{" "}
                  <input
                    aria-label="Steering response"
                    type="range"
                    min={65}
                    max={145}
                    step={5}
                    value={steer}
                    onChange={(e) => setSteer(+e.target.value)}
                  />
                  <output>{steer}%</output>
                </label>
                <label className="row option">
                  Camera shake{" "}
                  <input
                    aria-label="Camera shake"
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={shake}
                    onChange={(e) => setShake(+e.target.value)}
                  />
                  <output>{shake}%</output>
                </label>
                {track === 13 && (
                  <p>Xenothyr: Q phase, E shield, G gravity, Z echo.</p>
                )}
              </>
            ) : (
              <>
                {panel === "Race setup" && (
                  <>
                    {options.filter(([label]) => label !== "Graphics").map(([label, values, val, set]) => (
                      <label key={label} className="row option">
                        {label}
                        <select value={val} onChange={(e) => set(+e.target.value)}>
                          {values.map((v, i) => (
                            <option key={v} value={i}>
                              {v}
                            </option>
                          ))}
                        </select>
                      </label>
                    ))}
                    <div className="mission">
                      <div className="row">
                        <b>{medals[medal(track)]}</b>
                        <span>Car best &nbsp; {clock(best(track))}</span>
                      </div>
                      <p>{mode === 1 ? "Beat the pack over the circuit's race distance. Win for gold, top three for silver." : objectives[mode]}</p>
                      {mode !== 5 && track < 12 && (
                        <label className="row option">
                          Laps
                          <select value={lapsPref} onChange={(e) => setLapsPref(+e.target.value)}>
                            <option value={0}>Auto ({effLaps})</option>
                            <option value={1}>1 lap</option>
                            <option value={2}>2 laps</option>
                            <option value={3}>3 laps</option>
                          </select>
                        </label>
                      )}
                      {track === 3 && (
                        <>
                          <p><b>Glacier Heart · 5.3 km</b> · Dive under the ice. Hit a barrel ramp with one side of the road for an automatic roll.</p>
                          <p><b>Matterhorn · 8.7 km</b> · Keep left as the spiral begins to BASE JUMP past the whole loop.</p>
                          <p><b>Shockwave nitro</b> · With the bar at least 85% full, tap nitro three times fast. Hold drift off a flat ramp for a flat spin.</p>
                        </>
                      )}
                      {track === 10 && (
                        <>
                          <p><b>Magma Trident · three highways</b> · Steer left for Obsidian Ridge, hold centre for the Causeway, right for the Lava Trench.</p>
                          <p><b>Throat Leap shortcut</b> · Nitro off the left lip as the volcanic vent begins to jump the whole spiral.</p>
                          <p><b>Stunts</b> · Twisted basalt wedges barrel-roll you. Hold drift off a flat ramp for a flat spin. With nitro at 80%+, tap it three times for a Shockwave.</p>
                          <p><b>Hazards</b> · Volcanic bombs, lava geysers, toppling basalt columns and ore haulers.</p>
                        </>
                      )}
                      {track === 0 && (
                        <>
                          <p><b>Sky highway</b> · Keep right at Inverted Transit (6.89 km) and left at Flux Exchange (10.44 km). Each clean pass gives +22 nitro.</p>
                          <p><b>Deck collapse · 9.75 km</b> · Approach straight at 90 km/h or faster. Stay on the throttle until launch.</p>
                          <p><b>Polarity relay · 11.67 km</b> · Choose cyan on the left or amber on the right. Match that side at 12.16 km for +40 nitro. Avoid the red centre grid.</p>
                        </>
                      )}
                    </div>
                    <label className="row option">
                      Time of day
                      <select
                        value={time}
                        onChange={(e) => setTime(e.target.value)}
                      >
                        {["auto", "day", "sunset", "night"].map((v) => (
                          <option key={v}>{v}</option>
                        ))}
                      </select>
                    </label>
                    <label className="row option">
                      Pre-race circuit tour
                      <input
                        type="checkbox"
                        checked={tour}
                        onChange={(e) => setTour(e.target.checked)}
                      />
                    </label>
                  </>
                )}
                {panel === "Settings" && (
                  <>
                    {options.filter(([label]) => label === "Graphics").map(([label, values, val, set]) => (
                      <label key={label} className="row option">
                        {label}
                        <select value={val} onChange={(e) => set(+e.target.value)}>
                          {values.map((v, i) => (
                            <option key={v} value={i}>{v}</option>
                          ))}
                        </select>
                      </label>
                    ))}
                    <label className="row option">
                      Sound
                      <input
                        type="checkbox"
                        checked={sound}
                        onChange={(e) => mixer.setEnabled(e.target.checked)}
                      />
                    </label>
                    {mixer.channels.map((channel,i)=>(
                      <label className="row option" key={channel}>
                        {channel}
                        <input aria-label={channel+' volume'} type="range" min={0} max={100} step={5} value={levels[i]}
                          onChange={e=>{
                            const volume=+e.target.value;
                            mixer.setLevel(channel,volume);
                            setLevels(prev=>prev.map((v,n)=>n===i?volume:v));
                          }}/>
                        <output>{levels[i]}%</output>
                      </label>
                    ))}
                    <details className="audioCredits">
                      <summary>Audio credits</summary>
                      <p>Music: Cybersecutor · ShggothSlave<br/>Hyper Ultra-Racing · cynicmusic<br/>Engine: GiocoSound, TheLittleCrow, nnus_, marcelweiss<br/>Effects: audible-edge, HoBoTrails, EwanPenman11, greatsoundstube, aditwayer, mcpable, Krizin, ra_gun<br/>Interface clicks: Kenney</p>
                      <p>All audio is CC0 1.0. Real recorded engine, tyre, crash, turbo, wind, horn and crowd sources, trimmed and layered for Volt Rush. Full source list in audio/credits.txt.</p>
                    </details>
                    <button className="row option" onClick={exportSave}>
                      Export save
                      <Download size={16} />
                    </button>
                    <button className="row option" onClick={() => importRef.current?.click()}>
                      Import save
                      <Upload size={16} />
                    </button>
                    <input
                      ref={importRef}
                      type="file"
                      accept=".json,application/json"
                      style={{ display: "none" }}
                      onChange={(e) => { importSave(e.target.files?.[0]); e.target.value = ""; }}
                    />
                    {ioMsg && <p className="muted">{ioMsg}</p>}
                    {document.fullscreenEnabled && (
                      <button
                        className="row option"
                        onClick={() =>
                          full
                            ? document.exitFullscreen()
                            : document.documentElement.requestFullscreen()
                        }
                      >
                        {full ? "Exit fullscreen" : "Fullscreen"}
                        {full ? <Minimize /> : <Maximize />}
                      </button>
                    )}
                  </>
                )}
                <button className="primary dialogDone" onClick={() => setPanel("")}>
                  Done <Check />
                </button>
              </>
            )}
          </section>
        </div>
      )}
      {frameKey && (
        <>
          <iframe
            hidden={!view}
            tabIndex={-1}
            ref={frame}
            key={frameKey}
            src={`engine.html#${frameKey}`}
            title="Volt Rush 3D"
            allow="fullscreen; gamepad; autoplay"
          />
          {view && (!ready || error) && (
            <div
              className="overlay loading"
              style={{
                backgroundImage: `linear-gradient(#04060cca,#04060cf7),url(${bg})`,
              }}
            >
              <div role="status">
                {!error && <LoaderCircle />}
                <h2>
                  {error
                    ? "Graphics unavailable"
                    : view === "race"
                      ? tracks[track]
                      : "Opening garage"}
                </h2>
                <p>
                  {error ||
                    (view === "race"
                      ? `${modes[mode]} · ${tiers[difficulty]} — ${objectives[mode]}`
                      : "Preparing your vehicles and upgrades…")}
                </p>
                {view === "race" && !error && <div className="loadline" />}
                {(slow || error) && quality !== 1 && (
                  <button
                    className="retry"
                    onClick={() => {
                      setError("");
                      setReady(false);
                      setQuality(1);
                    }}
                  >
                    Retry in performance mode
                  </button>
                )}
                <button onClick={home}>
                  <ArrowLeft />
                  World Tour
                </button>
              </div>
            </div>
          )}
          {ready && view === "garage" && car && (
            <section className="garage">
              <div className="bayStripe"/>
              <div className="row bayTop">
                <button onClick={()=>{setRoster(false);home()}}><ArrowLeft /> World Tour</button>
                <button aria-label={sound?'Mute sound':'Enable sound'} onClick={()=>mixer.setEnabled(!sound)}>{sound?<Volume2/>:<VolumeX/>}</button>
              </div>
              <div className="overline">
                Garage &nbsp; / &nbsp; {num(car.carIndex)} of {car.count}
              </div>
              <div className="row">
                <button
                  aria-label="Previous car"
                  onClick={() => send("cycle", -1)}
                >
                  <ChevronLeft />
                </button>
                <h2>{car.name}</h2>
                <button aria-label="Next car" onClick={() => send("cycle", 1)}>
                  <ChevronRight />
                </button>
              </div>
              <p>
                {car.top} KM/H · {car.grip}% GRIP ·{" "}
                {car.credits.toLocaleString()} CR
              </p>
              <div className="paints">
                {car.paints.map((c, i) => (
                  <button
                    aria-label={"Paint " + c}
                    key={c}
                    style={{ background: c }}
                    onClick={() => send("paint", i)}
                  >
                    {car.selected === c && <Check />}
                  </button>
                ))}
              </div>
              {car.liveries && car.liveries.length > 0 && (
                <div className="liveryPicker" role="group" aria-label="Paint finish">
                  {car.liveries.map((l) => (
                    <button
                      key={l.id}
                      className={car.livery === l.id ? 'active' : ''}
                      aria-pressed={car.livery === l.id}
                      onClick={() => send('livery', l.id)}
                    >
                      {l.name}
                    </button>
                  ))}
                </div>
              )}
              {car.owned && (
                <div className="upgrades">
                  {["Acceleration", "Braking", "Nitro efficiency"].map(
                    (title, i) => {
                      const level = car.tuning[i],
                        cost = 1200 * (level + 1);
                      return (
                        <button
                          className="row"
                          key={title}
                          disabled={level >= 3 || car.credits < cost}
                          onClick={() => send("upgrade", i)}
                        >
                          <span>
                            {title} +{level * (i ? 6 : 5)}%
                          </span>
                          <b>
                            {level >= 3
                              ? "Max"
                              : `↑ ${cost.toLocaleString()} CR`}
                          </b>
                        </button>
                      );
                    },
                  )}
                </div>
              )}
              <button
                className="primary"
                disabled={!car.owned && (car.gateOk === false || car.credits < car.price)}
                onClick={() => send("equip")}
              >
                {car.owned
                  ? "Select car"
                  : car.gateOk === false
                    ? "Locked"
                    : `${car.credits < car.price ? "Need" : "Buy"} · ${car.price.toLocaleString()} CR`}
              </button>
              {!car.owned && car.gateOk === false && (
                <p className="muted">{car.gateReason}</p>
              )}
            </section>
          )}
        </>
      )}
    </main>
  );
}
export default App;
