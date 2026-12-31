// Volt Rush mixer. Lives in the top document so the engine iframe can be swapped freely.
// Every gameplay/engine/music asset is a real CC0 recording shipped as compressed MP3.
// Interface click sounds are the existing Kenney click set and stay untouched.
import type bridge from '@playgama/bridge';
const sdk = (window as any).bridge as typeof bridge | undefined;

type Shot =
  | 'click' | 'back' | 'switch' | 'panel' | 'dial' | 'tick'
  | 'start' | 'lights' | 'finish' | 'warning' | 'prize' | 'shift' | 'crash' | 'boost';
type LoopId =
  | 'menu' | 'race'
  | 'engineIdle' | 'engineLow' | 'engineHigh' | 'engineMetal' | 'engineTrack'
  | 'skid' | 'wind';
type Channel = 'Music' | 'Engine' | 'Effects';

const channels = ['Music', 'Engine', 'Effects'] as const;

const shotFiles: Record<Shot, string> = {
  click: 'press', back: 'return', switch: 'choose', panel: 'panel', dial: 'dial', tick: 'tick',
  start: 'start', lights: 'lights', finish: 'finish', warning: 'warning',
  prize: 'prize', shift: 'shift', crash: 'crash', boost: 'boost',
};
const loopFiles: Record<LoopId, string> = {
  menu: 'music-menu', race: 'music-race',
  engineIdle: 'engine-idle', engineLow: 'engine-low', engineHigh: 'engine-high',
  engineMetal: 'engine-metal', engineTrack: 'engine-track',
  skid: 'skid', wind: 'wind',
};
const shotVolume: Record<Shot, number> = {
  click: .34, back: .34, switch: .36, panel: .36, dial: .24, tick: .22,
  start: .62, lights: .54, finish: .68, warning: .42,
  prize: .46, shift: .34, crash: .78, boost: .62,
};
const loopVolume: Record<LoopId, number> = {
  menu: .46, race: .44,
  engineIdle: .62, engineLow: .56, engineHigh: .52, engineMetal: .40, engineTrack: .44,
  skid: .40, wind: .46,
};
const channelOf = (id: Shot | LoopId): Channel => {
  if (id === 'menu' || id === 'race') return 'Music';
  if (id === 'engineIdle' || id === 'engineLow' || id === 'engineHigh' || id === 'engineMetal'
    || id === 'engineTrack' || id === 'skid' || id === 'wind' || id === 'start' || id === 'shift') return 'Engine';
  return 'Effects';
};
const spacing: Partial<Record<Shot, number>> = {
  click: 42, dial: 30, tick: 28, back: 50, switch: 50, panel: 50,
  shift: 130, boost: 650, warning: 280, prize: 160, start: 450, finish: 900, crash: 190, lights: 120,
};

const levels: Record<Channel, number> = { Music: 80, Engine: 80, Effects: 80 };
let userEnabled = true;
let platformAudio = true;
let paused = false;
let ready = false;
let connected = false;
let platformId = '';
let race = false, running = false, boosting = false, gear: number | string = 0;
let lastSpeed = 0, lastDriveAt = 0, throttle = .1;

let ctx: AudioContext | undefined;
let master: GainNode | undefined;
const buses = new Map<Channel, GainNode>();
const samples = new Map<string, Promise<AudioBuffer>>();
const bytes = new Map<string, Promise<ArrayBuffer>>();
const loops = new Map<LoopId, { node: AudioBufferSourceNode; gain: GainNode }>();
const activeShots = new Set<AudioBufferSourceNode>();
const recent = new Map<Shot, number>();
const ads = new Set<string>();
let saveTimer = 0;

const frozen = () => paused || ads.size > 0 || document.hidden;
const audible = () => ready && userEnabled && platformAudio && !frozen();
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function request(name: string) {
  if (!bytes.has(name)) {
    bytes.set(name, fetch(`audio/${name}.mp3`).then(r => {
      if (!r.ok) throw Error(name);
      return r.arrayBuffer();
    }).catch(e => { bytes.delete(name); throw e; }));
  }
  return bytes.get(name)!;
}
function sample(name: string, decoder: BaseAudioContext = ctx!) {
  if (!samples.has(name)) {
    samples.set(name, request(name).then(data => {
      bytes.delete(name);
      return decoder.decodeAudioData(data);
    }).catch(e => { samples.delete(name); throw e; }));
  }
  return samples.get(name)!;
}
function bus(channel: Channel) {
  if (!buses.has(channel) && ctx && master) {
    const gain = ctx.createGain();
    gain.gain.value = levels[channel] / 80;
    gain.connect(master);
    buses.set(channel, gain);
  }
  return buses.get(channel)!;
}

function play(id: Shot, rate = 1) {
  if (!ctx || !audible()) return;
  const now = performance.now();
  if (now - (recent.get(id) ?? -1000) < (spacing[id] ?? 48)) return;
  recent.set(id, now);
  const name = shotFiles[id];
  sample(name).then(buffer => {
    if (!ctx || !audible() || activeShots.size >= 10 || performance.now() - now > 260) return;
    const node = ctx.createBufferSource(), gain = ctx.createGain();
    node.buffer = buffer;
    node.playbackRate.value = rate;
    gain.gain.value = shotVolume[id];
    node.connect(gain).connect(bus(channelOf(id)));
    activeShots.add(node);
    node.onended = () => { activeShots.delete(node); try { node.disconnect(); } catch {} };
    node.start();
  }).catch(() => {});
}

function startLoop(id: LoopId, fade = .22) {
  if (!ctx || loops.has(id) || !audible()) return;
  const wanted = (lid: LoopId) => lid === 'menu' || lid === 'race'
    ? (lid === 'race') === race
    : race;
  if (!wanted(id)) return;
  sample(loopFiles[id]).then(buffer => {
    if (!ctx || loops.has(id) || !audible() || !wanted(id)) return;
    const node = ctx.createBufferSource(), gain = ctx.createGain();
    node.buffer = buffer;
    node.loop = true;
    node.loopStart = 0;
    node.loopEnd = buffer.duration;
    gain.gain.value = 0;
    node.connect(gain).connect(bus(channelOf(id)));
    loops.set(id, { node, gain });
    node.start();
    if (id === 'menu' || id === 'race') gain.gain.setTargetAtTime(loopVolume[id], ctx.currentTime, fade);
  }).catch(() => {});
}
function stopLoop(id: LoopId, fade = .24) {
  const voice = loops.get(id);
  if (!voice || !ctx) return;
  loops.delete(id);
  const t = ctx.currentTime;
  voice.gain.gain.cancelScheduledValues(t);
  voice.gain.gain.setTargetAtTime(0, t, fade / 3);
  try { voice.node.stop(t + fade + .06); } catch {}
}

function sync() {
  if (!ctx || !master) return;
  const on = audible();
  if (!on) {
    master.gain.value = 0;
    for (const node of activeShots) { try { node.stop(); } catch {} }
    activeShots.clear();
    if (ctx.state === 'running') void ctx.suspend().catch(() => {});
    return;
  }
  master.gain.value = 1;
  if (ctx.state !== 'running') void ctx.resume().catch(() => {});
  if (race) {
    stopLoop('menu');
    startLoop('race', .35);
    for (const id of ['engineIdle', 'engineLow', 'engineHigh', 'engineMetal', 'engineTrack', 'skid', 'wind'] as const) startLoop(id);
  } else {
    stopLoop('race');
    for (const id of ['engineIdle', 'engineLow', 'engineHigh', 'engineMetal', 'engineTrack', 'skid', 'wind'] as const) stopLoop(id);
    startLoop('menu', .4);
  }
  for (const id of Object.keys(shotFiles) as Shot[]) void request(shotFiles[id]).catch(() => {});
}

function unlock() {
  if (!window.AudioContext) return;
  if (!ctx) {
    ctx = new AudioContext({ latencyHint: 'interactive', sampleRate: 44100 });
    master = ctx.createGain();
    master.gain.value = 0;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -8;
    limiter.knee.value = 8;
    limiter.ratio.value = 7;
    limiter.attack.value = .003;
    limiter.release.value = .2;
    master.connect(limiter).connect(ctx.destination);
    sync();
  } else if (audible() && ctx.state !== 'running') void ctx.resume().catch(() => {});
}

function setEnabled(on: boolean) {
  userEnabled = on;
  sync();
  pushSettings();
  window.dispatchEvent(new Event('vrAudio'));
}
function setLevel(channel: Channel, value: number) {
  levels[channel] = clamp(Math.round(value), 0, 100);
  buses.get(channel)?.gain.setTargetAtTime(levels[channel] / 80, ctx!.currentTime, .024);
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(pushSettings, 180);
}

function prepareRace() {
  if (!userEnabled || !platformAudio) return;
  const names = ['race', 'engineIdle', 'engineLow', 'engineHigh', 'engineMetal', 'engineTrack', 'skid', 'wind', 'boost', 'crash', 'shift', 'start', 'lights', 'finish', 'warning', 'prize'];
  for (const id of names) {
    const name = (loopFiles as Record<string, string>)[id] ?? (shotFiles as Record<string, string>)[id];
    if (!name) continue;
    if (ctx) void sample(name).catch(() => {}); else void request(name).catch(() => {});
  }
}

function setRace(active: boolean) {
  if (race === active) return;
  race = active;
  drive(false, 0, 0, false, false, 0, false);
  sync();
}

// Real recorded layers follow engine RPM and throttle:
// GiocoSound idle/low/high loops + Mini Cooper S contact-mic metal layer + onboard race-car layer.
// Per-archetype engine character: pitch scaling and layer balance so a Formula car,
// a V8 muscle car, a rally truck, an EV hypercar and a GT3 car never sound identical.
export const AUDIO_CHARACTER_PROFILES = [
  { pitch: 1.00, idle: 1.00, low: 1.00, high: 1.00, metal: 1.00, track: 1.00 }, // 0 GT / roadster / hatch default
  { pitch: 1.19, idle: 0.85, low: 0.72, high: 1.24, metal: 1.05, track: 1.22 }, // 1 formula / prototype / axiom
  { pitch: 0.83, idle: 1.12, low: 1.30, high: 0.84, metal: 1.18, track: 0.90 }, // 2 muscle / tuner / V12
  { pitch: 0.91, idle: 1.05, low: 1.12, high: 0.85, metal: 1.26, track: 0.95 }, // 3 pickup / offroad / rally / buggy
  { pitch: 1.28, idle: 0.70, low: 0.62, high: 1.30, metal: 0.95, track: 1.32 }, // 4 electric hypercar
  { pitch: 1.05, idle: 0.95, low: 0.95, high: 1.14, metal: 1.10, track: 1.08 }, // 5 gt3 / hyper / roadster
] as const;

export function audioCharacterFor(slot: number, kitKind: string | undefined, name: string): number {
  if (slot === 8 || /EV\b|SPECTRE/.test(name || '')) return 4;
  const k = kitKind || '';
  if (k === 'formula' || k === 'prototype' || k === 'axiom') return 1;
  if (k === 'muscle' || k === 'tuner' || slot === 19) return 2;
  if (k === 'pickup' || k === 'offroad' || k === 'rally' || k === 'buggy') return 3;
  if (k === 'gt3' || k === 'hyper' || k === 'roadster') return 5;
  return 0;
}

function drive(active: boolean, speed: number, rpmCycle: number, drift: boolean, boost: boolean, nextGear: number | string, rain = false, character = 0) {
  const now = performance.now();
  const dt = clamp((now - (lastDriveAt || now)) / 1000, .001, .2);
  const dv = (speed - lastSpeed) / dt;
  if (active && running && gear !== nextGear && speed > .08) play('shift', Number(nextGear) > Number(gear) ? 1.06 : .86);
  if (active && boost && !boosting) play('boost');
  lastDriveAt = now; lastSpeed = speed;
  const target = !active ? 0 : boost ? 1 : speed < .02 ? .08 : dv > .14 ? 1 : dv > .012 ? .72 : dv < -.04 ? .12 : .34;
  throttle += (target - throttle) * (1 - Math.exp(-dt * 5.5));
  boosting = boost; gear = nextGear; running = active;
  if (!ctx || !audible()) return;

  const g = nextGear === 'R' ? 1 : clamp(Number(nextGear) || 1, 1, 7);
  const rpm = active ? clamp(((g - 1 + clamp(rpmCycle)) / 7) * 1.08 + .03) : 0;
  const wIdle = 1 - smooth(.08, .36, rpm);
  const wLow = smooth(.06, .30, rpm) * (1 - smooth(.52, .78, rpm));
  const wHigh = smooth(.46, .80, rpm);
  const wMetal = .16 + .84 * smooth(.18, .62, rpm);
  const wTrack = smooth(.38, .92, rpm);
  const load = .82 + .28 * throttle + (boost ? .12 : 0);
  const t = ctx.currentTime;
  const on = active ? 1 : 0;
  const setLayer = (id: LoopId, weight: number, rate: number, gain: number) => {
    const voice = loops.get(id);
    if (!voice) return;
    voice.gain.gain.setTargetAtTime(on * weight * load * gain, t, .055);
    voice.node.playbackRate.setTargetAtTime(rate, t, .06);
  };
  const prof = AUDIO_CHARACTER_PROFILES[clamp(character | 0, 0, AUDIO_CHARACTER_PROFILES.length - 1)];
  const cp = prof.pitch;
  setLayer('engineIdle', Math.min(1.5, wIdle * prof.idle), (1.22 + .5 * rpm + .04 * throttle) * cp, loopVolume.engineIdle);
  setLayer('engineLow', Math.min(1.5, wLow * prof.low), (.82 + 1.05 * rpm + .04 * throttle) * cp, loopVolume.engineLow);
  setLayer('engineHigh', Math.min(1.5, wHigh * prof.high), (.80 + .95 * rpm + .06 * throttle + (boost ? .05 : 0)) * cp, loopVolume.engineHigh);
  setLayer('engineMetal', Math.min(1.5, wMetal * prof.metal), (.72 + .95 * rpm + .05 * throttle + (boost ? .05 : 0)) * cp, loopVolume.engineMetal);
  setLayer('engineTrack', Math.min(1.5, wTrack * prof.track), (.88 + .45 * rpm + (boost ? .04 : 0)) * cp, loopVolume.engineTrack);

  const tires = loops.get('skid');
  if (tires) {
    tires.node.playbackRate.setTargetAtTime(.86 + .28 * speed, t, .09);
    tires.gain.gain.setTargetAtTime(active && drift ? loopVolume.skid * (.5 + .55 * speed) : 0, t, .055);
  }
  const air = loops.get('wind');
  if (air) {
    air.node.playbackRate.setTargetAtTime(.8 + .5 * speed, t, .12);
    air.gain.gain.setTargetAtTime(active ? loopVolume.wind * (Math.pow(speed, 1.6) * .85 + (boost ? .28 : 0) + (rain ? .22 : 0)) : 0, t, .12);
  }
  loops.get('race')?.gain.gain.setTargetAtTime(active ? loopVolume.race * (boost ? 1.14 : 1) : loopVolume.race * .22, t, boost ? .12 : .22);
}

// ---------- Playgama Bridge: audio state, pause, ads and storage ----------
const STORE_KEYS = ['vrMute', 'vrLevelMusic', 'vrLevelEngine', 'vrLevelEffects'];
function pushSettings() {
  if (!sdk || !connected || platformId === 'mock') return;
  try {
    void sdk.storage.set(STORE_KEYS, [
      userEnabled ? 'on' : 'off', String(levels.Music), String(levels.Engine), String(levels.Effects),
    ]).catch(() => {});
  } catch {}
}
async function loadSettings() {
  if (!sdk || !connected || platformId === 'mock') return;
  try {
    const data: any = await sdk.storage.get(STORE_KEYS);
    const read = (i: number) => Array.isArray(data) ? data[i] : data && typeof data === 'object' ? data[STORE_KEYS[i]] : i === 0 ? data : null;
    const mute = read(0);
    if (mute === 'on' || mute === 'off') userEnabled = mute === 'on';
    for (const [i, ch] of (['Music', 'Engine', 'Effects'] as const).entries()) {
      const stored = read(i + 1);
      // Missing platform keys are not a saved zero-volume preference.
      if (typeof stored !== 'number' && (typeof stored !== 'string' || !stored.trim())) continue;
      const v = Number(stored);
      if (Number.isFinite(v) && v >= 0 && v <= 100) levels[ch] = v;
    }
  } catch {}
}

let resolvePlatform = () => {};
/** Settles once the Bridge handshake has finished (or failed). */
export const platformReady = new Promise<void>(resolve => { resolvePlatform = resolve; });
export async function initAudio() {
  if (sdk) {
    try {
      await sdk.initialize();
      connected = true;
      platformId = String((sdk.platform as any)?.id || '');
      platformAudio = sdk.platform?.isAudioEnabled !== false;
      paused = !!(sdk.platform as any)?.isPaused;
      const { platform, advertisement, EVENT_NAME: E } = sdk;
      platform.on(E.AUDIO_STATE_CHANGED, (v: boolean) => { platformAudio = v !== false; window.dispatchEvent(new Event('vrAudio')); sync(); });
      platform.on(E.PAUSE_STATE_CHANGED, (v: boolean) => { paused = !!v; sync(); });
      for (const event of [E.INTERSTITIAL_STATE_CHANGED, E.REWARDED_STATE_CHANGED]) {
        advertisement.on(event, (v: string) => {
          if (['loading', 'opened', 'rewarded'].includes(v)) ads.add(event); else ads.delete(event);
          sync();
        });
      }
      await loadSettings();
      try { sdk.setGameLoadingProgress(40); } catch {}
    } catch {
      connected = false;
      platformAudio = true;
    }
  }
  resolvePlatform();
}
export function markReady() {
  ready = true;
  sync();
  try {
    sdk?.setGameLoadingProgress?.(100);
    if (connected) (sdk!.platform as any).sendMessage('game_ready');
  } catch {}
  if (!userEnabled || !platformAudio) return;
  // Decode the small UI click set without opening an audio device before a user gesture.
  if (!ctx && window.OfflineAudioContext) {
    try {
      const decoder = new OfflineAudioContext(1, 1, 44100);
      for (const id of ['click', 'panel', 'switch', 'back', 'dial', 'tick'] as const) void sample(shotFiles[id], decoder).catch(() => {});
    } catch {}
  }
  void request(loopFiles.menu).catch(() => {});
}

/* Countdown cue: a soft, rounded tone (G4 for 3-2-1, a light C-major lift on
   GO). Synthesised so it stays quiet and clean on phone speakers. */
function cue(go: boolean) {
  if (!ctx || !audible()) return;
  const t = ctx.currentTime;
  (go ? [523.25, 659.25, 783.99] : [392]).forEach((freq, i) => {
    const osc = ctx!.createOscillator(), gain = ctx!.createGain();
    const at = t + i * .035, length = go ? .5 : .2;
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(go ? .045 : .075, at + .025);
    gain.gain.exponentialRampToValueAtTime(.0001, at + length);
    osc.connect(gain).connect(bus('Effects'));
    osc.onended = () => { osc.disconnect(); gain.disconnect(); };
    osc.start(at);
    osc.stop(at + length + .02);
  });
}

export const mixer = {
  cue,
  channels,
  level: (channel: Channel) => levels[channel],
  setLevel,
  prepareRace,
  play,
  drive,
  setRace,
  setEnabled,
  unlock,
  frozen,
  get enabled() { return userEnabled && platformAudio; },
};
Object.assign(window, { voltMixer: mixer });

window.addEventListener('pointerdown', unlock, true);
window.addEventListener('keydown', e => {
  unlock();
  if (!race && ['ArrowLeft', 'ArrowRight', 'Escape'].includes(e.key)) play(e.key === 'Escape' ? 'back' : 'click');
}, true);
window.addEventListener('click', e => {
  const b = (e.target as Element)?.closest?.('button,select,input,summary');
  if (!b) return;
  if (b.matches('input[type=range],input[type=checkbox],button:disabled')) return;
  play(
    b.matches('.dialog button[aria-label="Close"],.bayTop>button:first-child') ? 'back'
      : b.matches('.circuits button,.rosterRow button,.paints button,.upgrades button') ? 'switch'
        : b.matches('nav button,.tools button,.tune,.stats button,summary,.primary,.goDriver') ? 'panel'
          : 'click'
  );
}, true);
window.addEventListener('input', e => play((e.target as Element).matches('input[type=range]') ? 'dial' : 'switch'), true);
document.addEventListener('visibilitychange', sync);
