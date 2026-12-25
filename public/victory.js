// Victory ceremony: the race winner's own roster portrait, brought to life.
// The racer (public/victory/<name>-fg.webp) is deformed per pixel on the GPU —
// breathing, victory bounce, hip sway, lean, head turn, blink, wink, smile and
// brows — over their car and garage (<name>-bg.webp). No face is regenerated.
import {rigs} from './victory/rig.js';

const NAMES = ['maya', 'dante', 'elena', 'luca', 'amara', 'priya', 'tane', 'erik'];

// Optional filmed/AI-video clips. Add e.g. maya: 'victory/maya.mp4' and the clip
// replaces the live portrait animation for that racer (see victory/README.md).
const CLIPS = {};

// Each racer celebrates with their own temperament.
// bounce/sway in px, lean/tilt in radians, tempo = beats per second.
const STYLE = {
  maya:  {color: [255, 203, 23],  tempo: .46, bounce: 17, sway: 13, lean: .022, tilt: .065, smile: 1.0, wink: 'R', brow: 1.0, line: 'First to the flag.'},
  dante: {color: [239, 41, 51],   tempo: .34, bounce: 11, sway: 6,  lean: -.026, tilt: -.045, smile: .55, wink: '', brow: .8, line: 'Told you. Every time.'},
  elena: {color: [36, 216, 232],  tempo: .42, bounce: 15, sway: 15, lean: .026, tilt: .07, smile: .95, wink: 'L', brow: .7, line: 'The title stays here.'},
  luca:  {color: [61, 126, 255],  tempo: .52, bounce: 19, sway: 12, lean: -.03, tilt: -.07, smile: 1.05, wink: 'R', brow: 1.1, line: 'Sideways and first!'},
  amara: {color: [255, 122, 24],  tempo: .44, bounce: 14, sway: 18, lean: .02, tilt: .06, smile: .8, wink: 'L', brow: .9, line: 'Come and take it back.'},
  priya: {color: [224, 40, 154],  tempo: .40, bounce: 13, sway: 17, lean: -.022, tilt: -.06, smile: .75, wink: 'R', brow: 1.0, line: 'Exactly as calculated.'},
  tane:  {color: [22, 184, 106],  tempo: .30, bounce: 12, sway: 5,  lean: .03, tilt: .04, smile: .35, wink: '', brow: -.8, line: 'Nobody leans on me twice.'},
  erik:  {color: [160, 145, 255], tempo: .36, bounce: 10, sway: 7,  lean: -.022, tilt: .05, smile: .6, wink: 'L', brow: .6, line: 'Never lifted.'},
};

const vertex = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;

const fragment = `
precision highp float;
uniform sampler2D fg, bg;
uniform vec2 res, focus;
uniform float zoom, time, enter, focusX;
uniform vec4 eyeL, eyeR;          // centre.xy, half-width, height (frame px)
uniform vec2 mouthL, mouthR, browL, browR, nose, neck;
uniform float faceH;
uniform vec4 body;                // lift, sway, lean, breathe
uniform vec4 head;                // tilt, yaw, pitch, shiftX
uniform vec4 expr;                // blinkL, blinkR, smile, brow
uniform vec3 accent;
const vec2 SIZE = vec2(1920., 1080.);

float blob(vec2 p, vec2 c, vec2 r){ vec2 q = (p - c) / r; return exp(-dot(q, q)); }
vec2 rotateAbout(vec2 p, vec2 c, float a){ vec2 d = p - c; float s = sin(a), k = cos(a); return c + vec2(k*d.x - s*d.y, s*d.x + k*d.y); }

// Eyelid: stretch the skin above the eye down over it (inverse mapping).
vec2 blink(vec2 p, vec4 eye, float amount){
  if (amount <= 0.) return p;
  float w = 1. - smoothstep(.75, 1.35, abs(p.x - eye.x) / eye.z);
  if (w <= 0.) return p;
  float h = eye.w, top = eye.y - h*.5, bot = eye.y + h*.5, a = top - h*1.5;
  if (p.y <= a || p.y >= bot) return p;
  float lid = top + amount * w * h * .92;
  float y = p.y < lid ? mix(a, top, (p.y - a) / max(lid - a, .001))
                      : mix(top, bot, (p.y - lid) / max(bot - lid, .001));
  return vec2(p.x, y);
}

// Where on the still portrait does screen point p of the moving racer come from?
vec2 pose(vec2 p){
  float f = faceH;
  vec2 chest = neck + vec2(0., f*1.15);
  vec2 hips = neck + vec2(0., f*3.3);
  // knees: weight grows from the frame's bottom edge up to the neck
  float tall = clamp((SIZE.y - p.y) / max(SIZE.y - neck.y, 1.), 0., 1.);
  p.y += body.x * smoothstep(0., .65, tall);
  // hip pop against the shoulders
  float hip = exp(-pow((p.y - hips.y) / (f*1.25), 2.));
  float upper = 1. - smoothstep(chest.y, hips.y, p.y);
  p.x -= body.y * (hip - .45*upper);
  // lean from the hips
  p = mix(p, rotateAbout(p, hips, -body.z), upper);
  // breathing
  p -= (p - chest) * body.w * blob(p, chest, vec2(f*1.5, f*1.15));
  // head and neck
  vec2 centre = neck - vec2(0., f*.55);
  float hw = (1. - smoothstep(neck.y - f*.12, neck.y + f*.45, p.y))
           * (1. - smoothstep(f*.85, f*1.75, length((p - centre) * vec2(1., .85))));
  p = mix(p, rotateAbout(p, neck, -head.x), hw);
  p.x -= head.w * hw;
  p -= head.yz * blob(p, nose, vec2(f*.38, f*.46));
  // face
  float mw = max(distance(mouthL, mouthR), 1.);
  float sl = blob(p, mouthL, vec2(mw*.34)), sr = blob(p, mouthR, vec2(mw*.34));
  p -= expr.z * mw * (sl * vec2(-.055, -.11) + sr * vec2(.055, -.11));
  float cheek = blob(p, mouthL - vec2(mw*.2, mw*.55), vec2(mw*.45)) + blob(p, mouthR - vec2(-mw*.2, mw*.55), vec2(mw*.45));
  p.y += expr.z * mw * .035 * cheek;
  p.y += expr.w * f * .022 * (blob(p, browL, vec2(f*.17, f*.09)) + blob(p, browR, vec2(f*.17, f*.09)));
  p = blink(p, eyeL, expr.x);
  p = blink(p, eyeR, expr.y);
  return p;
}

void main(){
  vec2 screen = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y);
  // cover-fit the 16:9 art; portrait screens keep the racer in view
  float s = max(res.x / SIZE.x, res.y / SIZE.y) * zoom;
  vec2 view = res / s;
  vec2 c = vec2(clamp(focusX, view.x*.5, SIZE.x - view.x*.5), view.y*.5); // top-aligned: never crop hair
  vec2 p = c + (screen - res*.5) / s;

  vec2 bp = focus + (p - focus) * (1. + (zoom - 1.) * -.25) + vec2(sin(time*.37)*5., 0.);
  vec3 col = texture2D(bg, bp / SIZE).rgb;
  float lum = dot(col, vec3(.3, .6, .1));
  col += col * smoothstep(.62, .95, lum) * (.22 + .22*sin(time*5.)) ;             // lamps & headlights flare
  col += accent * .11 * blob(p, vec2(neck.x, 1010.), vec2(560., 190.)) * (.7 + .3*sin(time*2.4));
  float beam = pow(max(0., sin((p.x + p.y*.42) * .006 - time*1.7)), 24.);
  col += accent * beam * .07;

  vec2 q = p - vec2((1. - enter) * 170., 0.);
  vec2 src = pose(q);
  vec4 man = texture2D(fg, src / SIZE);
  float alpha = man.a * step(0., src.x) * step(src.x, SIZE.x) * step(src.y, SIZE.y + 2.) * smoothstep(0., .6, enter);
  // coloured rim light that travels round the silhouette
  float edge = man.a * (1. - texture2D(fg, (src + vec2(7.*cos(time*1.3), -5.)) / SIZE).a);
  col *= 1. - .28 * texture2D(fg, (src + vec2(-22., -6.)) / SIZE).a * (1. - alpha);
  vec3 racer = man.rgb * 1.08 + accent * edge * .55;
  col = mix(col, racer, alpha);

  vec2 uv = screen / res;
  col *= 1. - .5 * pow(length((uv - .5) * vec2(.95, 1.05)), 2.5);
  col += vec3(1.) * max(0., .75 - time*1.9);                                     // camera flash
  gl_FragColor = vec4(col, 1.);
}`;

const CSS = `
.vrWin{position:fixed;inset:0;z-index:10000;background:#05070b;overflow:hidden;color:#fff;font-family:'Barlow Condensed','Arial Narrow',sans-serif;animation:vrWinIn .35s ease-out}
.vrWin canvas,.vrWin video{position:absolute;inset:0;width:100%;height:100%;display:block}
.vrWin video{object-fit:cover}
.vrWinText{position:absolute;left:max(4vw,env(safe-area-inset-left));bottom:max(7vh,env(safe-area-inset-bottom));max-width:44vw;pointer-events:none;text-shadow:0 3px 18px #000}
.vrWinText small{display:block;font:800 clamp(13px,1.5vw,22px)/1 'Barlow Condensed',sans-serif;letter-spacing:.3em;color:var(--c);animation:vrWinUp .5s .35s both}
.vrWinText h1{margin:.1em 0 0;font:400 clamp(44px,min(8vw,15vh),150px)/.98 Anton,Impact,sans-serif;text-transform:uppercase;transform:skew(-9deg);animation:vrWinUp .5s .5s both}
.vrWinText h2{margin:.25em 0 0;font:italic 800 clamp(22px,3vw,46px)/1.05 'Barlow Condensed',sans-serif;text-transform:uppercase;animation:vrWinUp .5s .7s both}
.vrWinText p{margin:.5em 0 0;font:600 clamp(15px,1.5vw,24px)/1.3 'Barlow Condensed',sans-serif;color:#d5d8de;animation:vrWinUp .5s .95s both}
.vrWin button{position:absolute;right:max(3vw,env(safe-area-inset-right));bottom:max(5vh,env(safe-area-inset-bottom));border:0;border-radius:3px;background:#ffcb17;color:#090b0d;padding:.65em 1.6em;font:italic 800 clamp(18px,1.8vw,30px)/1 'Barlow Condensed',sans-serif;text-transform:uppercase;cursor:pointer;animation:vrWinUp .4s 1.2s both}
.vrWin button:hover,.vrWin button:focus-visible{background:#fff;outline:2px solid #fff;outline-offset:3px}
@keyframes vrWinIn{from{opacity:0}} @keyframes vrWinUp{from{opacity:0;translate:0 24px}}
@media(orientation:portrait){.vrWinText{right:5vw;max-width:none;bottom:13vh}.vrWinText h1{font-size:15vw}.vrWin button{left:5vw;right:5vw;bottom:max(3vh,env(safe-area-inset-bottom))}}
@media(prefers-reduced-motion:reduce){.vrWin,.vrWin *{animation:none!important}}
`;

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const pulse = (x, start, rise, hold, fall) => smooth(start, start + rise, x) * (1 - smooth(start + rise + hold, start + rise + hold + fall, x));

/** Pose of one racer at time t (seconds). Pure, so it can be tested. */
export function choreography(name, t, calm = false) {
  const S = STYLE[name];
  const beat = (t * S.tempo) % 1;                          // one celebration cycle
  const dip = pulse(beat, .02, .09, 0, .08);               // anticipation
  const pop = pulse(beat, .13, .10, .06, .34);             // rise, hold, settle
  const settle = beat > .42 ? Math.sin((beat - .42) * 34) * Math.exp(-(beat - .42) * 9) : 0;
  const lively = calm ? .2 : smooth(.5, 1.4, t);
  const idle = Math.sin(t * 1.9);
  const groove = Math.sin(t * S.tempo * Math.PI * 2);
  const wink = S.wink ? pulse(beat, .50, .035, .07, .05) * lively : 0;
  const blink = pulse((t + 1.3) % 3.4, 0, .07, .03, .11);
  return {
    lift: (pop * 1.25 - dip * .65 + settle * .22) * S.bounce * lively + idle * 1.6,
    sway: (groove * .75 + pop * .45) * S.sway * lively,
    lean: (pop * 1.1 + groove * .35 - dip * .3) * S.lean * lively,
    breathe: .011 * (.5 + .5 * idle) + .006 * pop * lively,
    tilt: (groove * .45 + pop * .75) * S.tilt * lively + Math.sin(t * .83) * .01,
    yaw: (Math.sin(t * S.tempo * Math.PI) * 6 + Math.sin(t * .71) * 2) * lively,
    pitch: (dip * 6 - pop * 7 + settle * 3) * lively,      // chin down, then up
    blinkL: Math.max(blink, S.wink === 'L' ? wink : 0),
    blinkR: Math.max(blink, S.wink === 'R' ? wink : 0),
    smile: S.smile * (smooth(.45, 1.3, t) * .55 + pop * .45),
    brow: S.brow * pop * lively,
  };
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(src));
    img.src = src;
  });
}

/** Warm the winner's layers so the ceremony starts without a hitch. */
export function preloadVictory(id) {
  const name = NAMES[id];
  if (name) for (const layer of ['fg', 'bg']) new Image().src = `victory/${name}-${layer}.webp`;
}

/**
 * Show the ceremony for winner {id 0-7, name, place, own, vehicle}.
 * Returns {dispose()} or null if this id has no portrait.
 */
export function playVictory(winner, onClose) {
  const name = NAMES[winner.id];
  if (!name) return null;
  const S = STYLE[name], rig = rigs[name];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!document.getElementById('vrWinCss')) {
    const style = document.createElement('style');
    style.id = 'vrWinCss';
    style.textContent = CSS;
    document.head.appendChild(style);
  }
  const root = document.createElement('div');
  root.className = 'vrWin';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', `${winner.name} victory ceremony`);
  root.style.setProperty('--c', `rgb(${S.color})`);
  const canvas = document.createElement('canvas');
  const confetti = document.createElement('canvas');
  const text = document.createElement('div');
  text.className = 'vrWinText';
  const line = (tag, value) => { const el = document.createElement(tag); el.textContent = value; text.appendChild(el); };
  const headline = winner.place === 1 ? (winner.own ? 'Victory' : 'Race winner') : 'Podium';
  line('small', `${winner.own ? 'You' : 'Rival'} · P${winner.place}${winner.vehicle ? ' · ' + winner.vehicle : ''}`);
  line('h1', headline);
  line('h2', winner.name);
  line('p', `“${S.line}”`);
  const button = document.createElement('button');
  button.textContent = 'Continue';
  root.append(canvas, confetti, text, button);
  document.body.appendChild(root);

  let frame = 0, closed = false, padHeld = true, last = 0, video = null;
  const opened = performance.now();
  const swallow = e => {
    // The ceremony owns the keyboard so race shortcuts don't fire behind it.
    e.stopImmediatePropagation();
    e.preventDefault();
    if (e.type === 'keydown' && !e.repeat && performance.now() - opened > 900 && ['Enter', 'Escape', 'Space'].includes(e.code)) finish();
  };
  window.addEventListener('keydown', swallow, true);
  function dispose() {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(frame);
    window.removeEventListener('keydown', swallow, true);
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    if (video) { video.pause(); video.removeAttribute('src'); video.load(); }
    root.remove();
  }
  function finish() { if (closed) return; dispose(); onClose?.(); }
  button.addEventListener('click', finish);
  button.focus({preventScroll: true});

  // ---- confetti & sparks ------------------------------------------------
  const ctx = confetti.getContext('2d');
  const colours = [`rgb(${S.color})`, '#ffffff', '#ffd75a', `rgb(${S.color})`];
  const bits = Array.from({length: calm ? 0 : innerWidth < 760 ? 90 : 170}, (_, i) => ({
    x: Math.random(), y: -Math.random() * 1.3, v: .12 + Math.random() * .2, w: 4 + Math.random() * 7,
    r: Math.random() * 6.28, spin: 2 + Math.random() * 7, c: colours[i % colours.length],
  }));
  function rain(t, dt) {
    const w = confetti.clientWidth, h = confetti.clientHeight;
    if (confetti.width !== w || confetti.height !== h) { confetti.width = w; confetti.height = h; }
    ctx.clearRect(0, 0, w, h);
    for (const b of bits) {
      b.y += b.v * dt;
      if (b.y > 1.05) b.y = -.08;
      ctx.save();
      ctx.translate((b.x + Math.sin(t * 1.3 + b.r) * .018) * w, b.y * h);
      ctx.rotate(b.r + t * b.spin * .35);
      ctx.scale(1, Math.abs(Math.cos(b.r + t * b.spin)));
      ctx.fillStyle = b.c;
      ctx.fillRect(-b.w / 2, -b.w, b.w, b.w * 1.8);
      ctx.restore();
    }
  }

  function tick(now, draw) {
    if (closed) return;
    const t = (now - opened) / 1000, dt = Math.min(.05, (now - (last || now)) / 1000);
    last = now;
    draw?.(t);
    rain(t, dt);
    const pad = Array.from(navigator.getGamepads?.() || []).find(Boolean);
    const pressed = !!(pad && (pad.buttons[0]?.pressed || pad.buttons[9]?.pressed));
    if (pressed && !padHeld && t > .9) return finish();
    padHeld = pressed;
    frame = requestAnimationFrame(n => tick(n, draw));
  }

  let gl = null;
  if (CLIPS[name]) {
    video = document.createElement('video');
    Object.assign(video, {src: CLIPS[name], autoplay: true, muted: true, loop: true, playsInline: true});
    canvas.replaceWith(video);
    video.play().catch(() => {});
    frame = requestAnimationFrame(n => tick(n));
    return {dispose};
  }

  gl = canvas.getContext('webgl', {antialias: false, alpha: false});
  const still = () => { root.style.background = `#05070b url(drivers/${name}.webp) 64% 20%/cover`; canvas.remove(); frame = requestAnimationFrame(n => tick(n)); };
  if (!gl) { still(); return {dispose}; }

  Promise.all([loadImage(`victory/${name}-fg.webp`), loadImage(`victory/${name}-bg.webp`)]).then(images => {
    if (closed) return;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(program)); still(); return; }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    const loc = key => gl.getUniformLocation(program, key);
    images.forEach((img, unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    });
    gl.uniform1i(loc('fg'), 0);
    gl.uniform1i(loc('bg'), 1);

    // rig points are stored as 0..1 frame coordinates
    const px = ([x, y]) => [x * 1920, y * 1080];
    const eye = ([outer, top, inner, bottom]) => {
      const a = px(outer), b = px(inner), u = px(top), d = px(bottom);
      return [(a[0] + b[0]) / 2, (u[1] + d[1]) / 2, Math.abs(b[0] - a[0]) / 2, Math.max(5, d[1] - u[1])];
    };
    const faceH = px(rig.chin)[1] - px(rig.top)[1];
    const neck = [(rig.chin[0] * .7 + rig.top[0] * .3) * 1920, px(rig.chin)[1] + faceH * .16];
    gl.uniform4fv(loc('eyeL'), eye(rig.eyeL));
    gl.uniform4fv(loc('eyeR'), eye(rig.eyeR));
    gl.uniform2fv(loc('mouthL'), px(rig.mouth[0]));
    gl.uniform2fv(loc('mouthR'), px(rig.mouth[2]));
    gl.uniform2fv(loc('browL'), px(rig.brow[0]));
    gl.uniform2fv(loc('browR'), px(rig.brow[1]));
    gl.uniform2fv(loc('nose'), px(rig.nose));
    gl.uniform2fv(loc('neck'), neck);
    gl.uniform1f(loc('faceH'), faceH);
    gl.uniform3fv(loc('accent'), S.color.map(v => v / 255));
    const u = Object.fromEntries(['res', 'focus', 'focusX', 'zoom', 'time', 'enter', 'body', 'head', 'expr'].map(k => [k, loc(k)]));

    const start = performance.now();
    cancelAnimationFrame(frame);
    const draw = () => {
      const t = (performance.now() - start) / 1000;
      const dpr = Math.min(devicePixelRatio || 1, 1.6);
      const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
      const pose = choreography(name, t, calm);
      const enter = calm ? 1 : smooth(.05, 1.0, t);
      // open wide on the car, push in on the racer, then breathe slowly
      const push = calm ? 0 : smooth(.9, 3.2, t);
      const portrait = w < h;
      const zoom = 1.015 + (portrait ? .01 : .045) * push + (calm ? 0 : .012 * Math.sin(t * .45)) + (1 - enter) * .06;
      const carX = 1250 + (neck[0] - 1250) * push;
      gl.uniform2f(u.res, w, h);
      gl.uniform2f(u.focus, neck[0], neck[1] + faceH * 1.1);
      gl.uniform1f(u.focusX, portrait ? carX : 960 + 60 * push);
      gl.uniform1f(u.zoom, zoom);
      gl.uniform1f(u.time, t);
      gl.uniform1f(u.enter, enter);
      gl.uniform4f(u.body, pose.lift, pose.sway, pose.lean, pose.breathe);
      gl.uniform4f(u.head, pose.tilt, pose.yaw, pose.pitch, pose.sway * .18);
      gl.uniform4f(u.expr, pose.blinkL, pose.blinkR, pose.smile, pose.brow);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    frame = requestAnimationFrame(n => tick(n, draw));
  }).catch(() => { if (!closed) still(); });

  return {dispose};
}
