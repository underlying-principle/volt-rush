import {loadGT, supportsGT} from './coachwork.js';

// Anatomically differentiated Blender 5.3 podium rigs (public/podium-rigs.bin).
// Heights & proportions match the eight Volt Rush menu roster portraits
// (ids 8-9 are filler rivals):
//   Maya (F) 1.65 m | Elena (F) 1.70 m | Luca (M) 1.81 m | Dante (M) 1.88 m
const ROSTER = [
  {id: 0, name: 'Maya Chen',    number: '07', sex: 'f', rig: 'maya',  hs: 1.000, ws: 1.000, suitBase: '#191d25', accent: '#ffcb17', trim: '#e7ebf1', hair: '#1d1512', helmetBase: '#131720', style: 'maya'},
  {id: 1, name: 'Dante Brooks', number: '24', sex: 'm', rig: 'dante', hs: 1.000, ws: 1.000, suitBase: '#1f1a20', accent: '#ef2933', trim: '#e4e8ef', hair: '#120f0e', helmetBase: '#1a161d', style: 'dante'},
  {id: 2, name: 'Elena Rossi',  number: '16', sex: 'f', rig: 'elena', hs: 1.000, ws: 1.000, suitBase: '#ebeae3', accent: '#24d8e8', trim: '#171c25', hair: '#824f2f', helmetBase: '#eceef2', style: 'elena'},
  {id: 3, name: 'Luca Silva',   number: '91', sex: 'm', rig: 'luca',  hs: 1.000, ws: 1.000, suitBase: '#152035', accent: '#3d7eff', trim: '#e7ecf5', hair: '#1a1410', helmetBase: '#101a2e', style: 'luca'},
  {id: 4, name: 'Amara Okafor', number: '33', sex: 'f', rig: 'amara', hs: 1.000, ws: 1.000, suitBase: '#17151a', accent: '#ff7a18', trim: '#ffe2c7', hair: '#120d0c', helmetBase: '#17131a', style: 'maya'},
  {id: 5, name: 'Priya Rao',    number: '45', sex: 'f', rig: 'priya', hs: 1.000, ws: 1.000, suitBase: '#19131c', accent: '#e0289a', trim: '#f6dcee', hair: '#140e10', helmetBase: '#19111b', style: 'luca'},
  {id: 6, name: 'Tane Rangi',   number: '58', sex: 'm', rig: 'tane',  hs: 1.006, ws: 1.050, suitBase: '#101714', accent: '#16b86a', trim: '#cfe9dc', hair: '#100d0d', helmetBase: '#0e1713', style: 'dante'},
  {id: 7, name: 'Erik Strand',  number: '72', sex: 'm', rig: 'erik',  hs: 1.020, ws: 0.990, suitBase: '#e9ebf0', accent: '#8f7bff', trim: '#171a22', hair: '#b99a68', helmetBase: '#dfe3ea', style: 'elena'},
  {id: 8, name: 'Leo Costa',    number: '95', sex: 'm', rig: 'luca',  hs: 1.022, ws: 1.036, suitBase: '#131b2b', accent: null,      trim: '#e8edf5', hair: '#231914', helmetBase: '#121928', style: 'luca'},
  {id: 9, name: 'Sam Reid',     number: '10', sex: 'f', rig: 'elena', hs: 0.988, ws: 0.992, suitBase: '#1d1624', accent: null,      trim: '#f2edf6', hair: '#724d31', helmetBase: '#1d1526', style: 'maya'},
];

// Mirrors coachwork.js shapes so rival gt-lite meshes can be swapped for full gt.bin on the podium.
const GT_SHAPES = {
  0:  [1.045, 1,      0,     0],
  1:  [1.036, 1.014, -0.056, 0.044],
  2:  [1.117, 1.118, -0.144, 0.032],
  8:  [1.083, 1.06,  -0.104,-0.041],
  12: [1.073, 1.042,  0.012, 0.029],
  16: [1,     1,      0,     0],
  17: [1.105, 1.065, -0.059, 0],
};

let rigCache;
function loadRigs() {
  return rigCache ??= fetch('podium-rigs.bin')
    .then(r => new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json());
}

let fullGTCache;
function loadFullGT(T) {
  return fullGTCache ??= loadGT(T, false).catch(() => null);
}

function driverProfile(entry) {
  const byId = entry.id !== undefined ? ROSTER[entry.id] : null;
  const byName = ROSTER.find(r => r.name === entry.name);
  const byNum = ROSTER.find(r => r.number === entry.number);
  const base = byId || byName || byNum || ROSTER[0];
  const carHex = '#' + (entry.color >>> 0).toString(16).padStart(6, '0');
  return {
    ...base,
    number: entry.number || base.number,
    accent: base.accent || carHex,
  };
}

function hexLuminance(hex) {
  const v = parseInt(hex.slice(1), 16);
  const r = (v >> 16) & 255, g = (v >> 8) & 255, b = v & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

// Tailored UV-mapped PBR racing suit atlas (matches Blender UVs: torso v in [0.36, 0.99],
// front center u=0.50, back center u=0/1, arms u in [0, 0.5] v in [0, 0.35], legs u in [0.5, 1] v in [0, 0.35]).
let sharedQuiltBump;
function getQuiltBump(T) {
  if (sharedQuiltBump) return sharedQuiltBump;
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b4b4b4';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = '#606060';
  ctx.lineWidth = 2;
  for (let i = -512; i < 1024; i += 24) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 512, 512); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(i + 512, 0); ctx.lineTo(i, 512); ctx.stroke();
  }
  // Smooth fabric grain around waist/legs
  ctx.fillStyle = 'rgba(180,180,180,0.45)';
  ctx.fillRect(0, 320, 512, 192);
  // Center front zipper seam highlight
  ctx.fillStyle = '#202020'; ctx.fillRect(253, 0, 6, 330);
  ctx.fillStyle = '#f0f0f0'; ctx.fillRect(255, 0, 2, 330);
  sharedQuiltBump = new T.CanvasTexture(c);
  sharedQuiltBump.wrapS = T.RepeatWrapping;
  return sharedQuiltBump;
}

function makeSuitTexture(T, spec, textures) {
  const S = 1024;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d');
  const px = u => u * S;
  const py = v => (1 - v) * S; // Canvas top (y=0) maps to Three flipY=true v=1!

  // Base Nomex fabric
  ctx.fillStyle = spec.suitBase;
  ctx.fillRect(0, 0, S, S);

  const isLight = hexLuminance(spec.suitBase) > 0.55;
  const darkPanel = isLight ? '#171c25' : '#0d1016';
  const seamLine = isLight ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.10)';
  const accent = spec.accent;
  const trim = spec.trim;

  // Subtle vertical quilting lines on chest/back
  ctx.strokeStyle = isLight ? 'rgba(20,28,38,0.13)' : 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 2;
  for (let y = py(0.92); y < py(0.46); y += 36) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(S, y); ctx.stroke();
  }

  // Tailored dark side waist/rib contour panels (amplifies hourglass curve on F and V-taper on M!)
  ctx.fillStyle = darkPanel;
  for (const cu of [0.25, 0.75]) {
    ctx.beginPath();
    ctx.moveTo(px(cu - 0.055), py(0.90));
    ctx.lineTo(px(cu + 0.055), py(0.90));
    ctx.lineTo(px(cu + 0.068), py(0.62));
    ctx.lineTo(px(cu + 0.052), py(0.36));
    ctx.lineTo(px(cu - 0.052), py(0.36));
    ctx.lineTo(px(cu - 0.068), py(0.62));
    ctx.closePath();
    ctx.fill();
  }

  // Accent side racing stripe following the waist curve
  ctx.fillStyle = accent;
  for (const cu of [0.25, 0.75]) {
    ctx.beginPath();
    ctx.moveTo(px(cu - 0.018), py(0.87));
    ctx.lineTo(px(cu + 0.018), py(0.87));
    ctx.lineTo(px(cu + 0.025), py(0.62));
    ctx.lineTo(px(cu + 0.020), py(0.36));
    ctx.lineTo(px(cu - 0.020), py(0.36));
    ctx.lineTo(px(cu - 0.025), py(0.62));
    ctx.closePath();
    ctx.fill();
  }

  // Thin crisp piping along side panel borders
  ctx.strokeStyle = trim;
  ctx.lineWidth = 5;
  for (const cu of [0.25, 0.75]) {
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(px(cu + sgn * 0.056), py(0.88));
      ctx.quadraticCurveTo(px(cu + sgn * 0.070), py(0.62), px(cu + sgn * 0.053), py(0.36));
      ctx.stroke();
    }
  }

  // Portrait-matched shoulder yoke & chevron panels!
  if (spec.style === 'maya') {
    // Maya: bold yellow shoulder chevrons flanking collar with crisp white piping
    for (const sgn of [-1, 1]) {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(px(0.50 + sgn * 0.065), py(0.93));
      ctx.lineTo(px(0.50 + sgn * 0.255), py(0.92));
      ctx.lineTo(px(0.50 + sgn * 0.255), py(0.825));
      ctx.lineTo(px(0.50 + sgn * 0.145), py(0.855));
      ctx.lineTo(px(0.50 + sgn * 0.080), py(0.81));
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = trim;
      ctx.lineWidth = 6;
      ctx.stroke();
    }
  } else if (spec.style === 'dante') {
    // Dante: bold crimson shoulder blocks wrapping chest + red collar edge
    ctx.fillStyle = accent;
    ctx.fillRect(px(0.0), py(0.935), px(0.39), px(0.095));
    ctx.fillRect(px(0.61), py(0.935), px(0.39), px(0.095));
    ctx.strokeStyle = trim;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(px(0.39), py(0.93)); ctx.lineTo(px(0.39), py(0.84)); ctx.lineTo(px(0.0), py(0.84));
    ctx.moveTo(px(0.61), py(0.93)); ctx.lineTo(px(0.61), py(0.84)); ctx.lineTo(px(1.0), py(0.84));
    ctx.stroke();
  } else if (spec.style === 'elena') {
    // Elena: crisp pearl suit with wide cyan shoulder yoke & dark piping
    ctx.fillStyle = accent;
    ctx.fillRect(0, py(0.935), S, px(0.078));
    ctx.fillStyle = darkPanel;
    ctx.fillRect(px(0.36), py(0.855), px(0.06), px(0.04));
    ctx.fillRect(px(0.58), py(0.855), px(0.06), px(0.04));
    ctx.fillStyle = trim;
    ctx.fillRect(0, py(0.862), S, 8);
  } else {
    // Luca: navy suit with cobalt shoulder epaulets & clean angled chest piping
    for (const sgn of [-1, 1]) {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(px(0.50 + sgn * 0.08), py(0.93));
      ctx.lineTo(px(0.50 + sgn * 0.25), py(0.92));
      ctx.lineTo(px(0.50 + sgn * 0.25), py(0.84));
      ctx.lineTo(px(0.50 + sgn * 0.10), py(0.86));
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = trim;
      ctx.lineWidth = 4;
      ctx.stroke();
    }
  }

  // Collar band accent ring
  ctx.fillStyle = darkPanel;
  ctx.fillRect(0, py(0.995), S, px(0.055));
  ctx.fillStyle = accent;
  ctx.fillRect(0, py(0.946), S, 10);

  // Center front zipper placket
  ctx.fillStyle = darkPanel;
  ctx.fillRect(px(0.493), py(0.985), px(0.014), px(0.52));
  ctx.strokeStyle = seamLine;
  ctx.lineWidth = 2;
  ctx.strokeRect(px(0.493), py(0.985), px(0.014), px(0.52));
  ctx.fillStyle = '#c4cbd6';
  ctx.fillRect(px(0.4985), py(0.97), 3, px(0.46));

  // Front chest curved Volt Rush wordmark + racing bib (sits organically on bust/pecs!)
  ctx.textAlign = 'center';
  ctx.fillStyle = isLight ? '#141922' : '#ffffff';
  ctx.font = 'italic 900 32px Arial, sans-serif';
  ctx.fillText('VOLT RUSH', px(0.50), py(0.755));
  // Subtle bib badge below collarbone
  ctx.fillStyle = '#0c1018';
  ctx.fillRect(px(0.528), py(0.822), 92, 42);
  ctx.fillStyle = accent;
  ctx.fillRect(px(0.528), py(0.822), 14, 42);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic 900 26px Arial, sans-serif';
  ctx.fillText('VR ' + spec.number, px(0.580), py(0.793));

  // Subtle sponsor-style patch opposite bib
  ctx.fillStyle = isLight ? '#1a202c' : '#f0f4fa';
  ctx.font = '700 18px Arial, sans-serif';
  ctx.fillText('APEX GT', px(0.425), py(0.799));

  // Back center driver number (u wraps across 0 and 1!)
  ctx.fillStyle = accent;
  ctx.font = 'italic 900 120px Arial, sans-serif';
  ctx.fillText(spec.number, px(0.0), py(0.68));
  ctx.fillText(spec.number, px(1.0), py(0.68));

  // Lower arm sleeve bands (u in [0, 0.5], v in [0, 0.35]: shoulder v=0.32 -> wrist v=0.03)
  ctx.fillStyle = accent;
  ctx.fillRect(px(0.0), py(0.285), px(0.50), 26);
  ctx.fillRect(px(0.0), py(0.11), px(0.50), 22);
  ctx.fillStyle = trim;
  ctx.fillRect(px(0.0), py(0.260), px(0.50), 6);
  ctx.fillRect(px(0.0), py(0.088), px(0.50), 6);
  // Dark cuffs
  ctx.fillStyle = darkPanel;
  ctx.fillRect(px(0.0), py(0.055), px(0.50), px(0.055));

  // Leg outer racing stripes & knee flex gussets (u in [0.5, 1.0], v in [0, 0.35]: hip v=0.34 -> ankle v=0.04)
  for (const cu of [0.575, 0.685, 0.815, 0.925]) {
    ctx.fillStyle = darkPanel;
    ctx.fillRect(px(cu - 0.016), py(0.35), px(0.032), px(0.35));
    ctx.fillStyle = accent;
    ctx.fillRect(px(cu - 0.008), py(0.34), px(0.016), px(0.32));
  }
  // Knee ribbed pad accent
  ctx.fillStyle = darkPanel;
  ctx.fillRect(px(0.50), py(0.205), px(0.50), 34);
  ctx.strokeStyle = isLight ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const yy = py(0.200 - i * 0.008);
    ctx.beginPath(); ctx.moveTo(px(0.50), yy); ctx.lineTo(px(1.0), yy); ctx.stroke();
  }

  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  textures.push(map);
  return map;
}

function makeHelmetTexture(T, spec, textures) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = spec.helmetBase;
  ctx.fillRect(0, 0, 1024, 512);
  const accent = spec.accent;
  const isLight = hexLuminance(spec.helmetBase) > 0.55;
  for (const mirror of [false, true]) {
    ctx.save();
    if (mirror) { ctx.translate(1024, 0); ctx.scale(-1, 1); }
    for (const [off, w, col] of [[0, 74, accent], [52, 8, isLight ? '#151922' : '#f2f6fc'], [-48, 7, accent]]) {
      ctx.strokeStyle = col; ctx.lineWidth = w;
      ctx.beginPath(); ctx.moveTo(-10, 340 + off);
      ctx.bezierCurveTo(260, 310 + off, 180, 16 + off, 540, 62 + off);
      ctx.stroke();
    }
    ctx.fillStyle = '#0e121a'; ctx.fillRect(0, 398, 520, 72);
    ctx.fillStyle = accent; ctx.fillRect(0, 470, 520, 14);
    ctx.restore();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'italic 900 50px Arial, sans-serif';
  ctx.textAlign = 'center';
  for (const x of [0, 512, 1024]) ctx.fillText('VR ' + spec.number, x, 452);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  textures.push(map);
  return map;
}

function buildDriverInstance(T, rigsData, entry, textures) {
  const spec = driverProfile(entry);
  const rigData = rigsData.models[spec.rig];
  const root = new T.Group();

  const bones = rigData.nodes.map(n => {
    const b = new T.Bone();
    b.name = n.name;
    b.position.fromArray(n.t);
    b.quaternion.fromArray(n.q);
    return b;
  });
  let rootBone = null;
  rigData.nodes.forEach((n, i) => {
    if (n.parent >= 0) bones[n.parent].add(bones[i]);
    else rootBone = bones[i];
  });
  root.add(rootBone);
  root.updateMatrixWorld(true);
  const skeleton = new T.Skeleton(bones);

  const suitTex = makeSuitTexture(T, spec, textures);
  const helmetTex = makeHelmetTexture(T, spec, textures);
  const quiltBump = getQuiltBump(T);

  const mats = {
    suit: new T.MeshStandardMaterial({map: suitTex, bumpMap: quiltBump, bumpScale: 0.008, roughness: 0.68, metalness: 0.06}),
    trim: new T.MeshStandardMaterial({color: spec.accent, roughness: 0.34, metalness: 0.32}),
    boots: new T.MeshStandardMaterial({color: 0x101319, roughness: 0.42, metalness: 0.16}),
    gloves: new T.MeshStandardMaterial({color: 0x141821, roughness: 0.48, metalness: 0.12}),
    helmet_shell: new T.MeshPhysicalMaterial({map: helmetTex, roughness: 0.18, metalness: 0.25, clearcoat: 1.0, clearcoatRoughness: 0.05, envMapIntensity: 1.45}),
    helmet_visor: new T.MeshPhysicalMaterial({color: 0x0b1728, roughness: 0.05, metalness: 0.88, clearcoat: 1.0, clearcoatRoughness: 0.02, envMapIntensity: 2.0}),
    helmet_hw: new T.MeshStandardMaterial({color: 0x1b2029, roughness: 0.45, metalness: 0.55}),
    hair: new T.MeshStandardMaterial({color: spec.hair, roughness: 0.52, metalness: 0.08}),
  };

  for (const part of rigData.parts) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(part.p, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(part.n, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(part.uv, 2));
    geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(part.j, 4));
    geo.setAttribute('skinWeight', new T.Float32BufferAttribute(part.w, 4));
    geo.setIndex(part.i);
    const mesh = new T.SkinnedMesh(geo, mats[part.mat] || mats.trim);
    mesh.castShadow = true;
    mesh.receiveShadow = false;
    mesh.frustumCulled = false;
    root.add(mesh);
    mesh.bind(skeleton);
  }

  root.scale.set(spec.ws * spec.hs, spec.hs, spec.ws * spec.hs);

  const mixer = new T.AnimationMixer(root);
  const clipKey = `${spec.sex}_p${entry.rank}`;
  const clipDef = rigData.clips[clipKey] || Object.values(rigData.clips)[0];
  const tracks = clipDef.tracks.map(([bi, isQ, vals]) =>
    isQ
      ? new T.QuaternionKeyframeTrack(bones[bi].name + '.quaternion', clipDef.t, vals)
      : new T.VectorKeyframeTrack(bones[bi].name + '.position', clipDef.t, vals)
  );
  const action = mixer.clipAction(new T.AnimationClip(clipKey, clipDef.dur, tracks));
  action.play();
  // Stagger loop phase slightly across ranks so movements feel alive & natural.
  mixer.update((entry.rank - 1) * 0.42);

  return {
    root,
    update(dt) { mixer.update(dt); },
    dispose() { mixer.stopAllAction(); mixer.uncacheRoot(root); skeleton.dispose(); },
  };
}

// Create a crisp neutral studio softbox environment so clearcoat paint keeps true car hues
// (vivid yellow stays yellow, pink stays pink, blue stays blue!) with showroom specular streaks.
function makeStudioEnv(T, renderer) {
  const envScene = new T.Scene();
  envScene.background = new T.Color(0x181f2c);
  const panel = (w, h, x, y, z, rx, ry, col, intensity) => {
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({color: new T.Color(col).multiplyScalar(intensity), side: T.DoubleSide})
    );
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, 0);
    envScene.add(m);
  };
  panel(20, 3.0, 0, 10, 2, Math.PI / 2, 0, 0xffffff, 2.4);
  panel(16, 1.8, -8, 8, -1, Math.PI / 2.2, 0.35, 0xf0f5ff, 2.0);
  panel(16, 1.8,  8, 8, -1, Math.PI / 2.2, -0.35, 0xfffaf2, 2.0);
  panel(2.8, 9, -11, 2.5, 0, 0, Math.PI / 2, 0xdce8ff, 1.7);
  panel(2.8, 9,  11, 2.5, 0, 0, -Math.PI / 2, 0xf4f7ff, 1.6);
  panel(24, 2.2, 0, 7, -11, 0.45, 0, 0xffffff, 2.3);
  panel(28, 28, 0, -5, 0, -Math.PI / 2, 0, 0x3b4458, 1.15);

  const pmrem = new T.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(envScene, 0.04);
  envScene.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  pmrem.dispose();
  return rt;
}

// Brushed architectural slate podium deck texture with panel seams & clear directional grain.
function makeDeckTextures(T, textures) {
  const S = 512;
  const col = document.createElement('canvas'); col.width = col.height = S;
  const rgh = document.createElement('canvas'); rgh.width = rgh.height = S;
  const cc = col.getContext('2d'), rc = rgh.getContext('2d');
  cc.fillStyle = '#3a4252'; cc.fillRect(0, 0, S, S);
  rc.fillStyle = '#707070'; rc.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 2) {
    const v = 50 + ((y * 17) % 18);
    cc.fillStyle = `rgb(${v},${v + 6},${v + 16})`;
    cc.fillRect(0, y, S, 1);
    const rv = 95 + ((y * 23) % 36);
    rc.fillStyle = `rgb(${rv},${rv},${rv})`;
    rc.fillRect(0, y, S, 1);
  }
  cc.strokeStyle = '#1e2430'; cc.lineWidth = 4;
  rc.strokeStyle = '#d4d4d4'; rc.lineWidth = 4;
  for (let i = 0; i <= 4; i++) {
    const p = i * 128;
    cc.beginPath(); cc.moveTo(p, 0); cc.lineTo(p, S); cc.moveTo(0, p); cc.lineTo(S, p); cc.stroke();
    rc.beginPath(); rc.moveTo(p, 0); rc.lineTo(p, S); rc.moveTo(0, p); rc.lineTo(S, p); rc.stroke();
  }
  const map = new T.CanvasTexture(col); map.colorSpace = T.SRGBColorSpace; map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(2, 2);
  const roughnessMap = new T.CanvasTexture(rgh); roughnessMap.wrapS = roughnessMap.wrapT = T.RepeatWrapping; roughnessMap.repeat.set(2, 2);
  textures.push(map, roughnessMap);
  return {map, roughnessMap};
}

// Volumetric overhead spotlight cone shader (soft Fresnel + vertical fade!).
function makeLightCone(T, colorHex, height = 7.8, radiusTop = 0.25, radiusBot = 2.65, opacity = 0.16) {
  const geo = new T.CylinderGeometry(radiusTop, radiusBot, height, 32, 1, true);
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    uniforms: {
      col: {value: new T.Color(colorHex)},
      op: {value: opacity},
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 col;
      uniform float op;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float edge = pow(abs(dot(vNormal, vViewDir)), 1.65);
        float vertical = smoothstep(0.0, 0.45, vUv.y) * smoothstep(1.0, 0.78, vUv.y);
        float alpha = edge * vertical * op;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const mesh = new T.Mesh(geo, mat);
  return mesh;
}

// Clone finisher's car surfaces cleanly with shadows enabled (and optional gt-lite -> gt.bin upgrade).
function displayCar(T, entry, borrowed, envOverride, fullGT) {
  const carData = entry.model.userData.car;
  const {chassis, body, flames, wheels, gtSeat, index: slot} = carData;
  const cache = new Map();

  // Optional upgrade map if this car (player or rival) is using decimated gt-lite.bin panels
  const upgradeMap = new Map();
  if (fullGT && gtSeat && supportsGT(slot)) {
    const [, , rise = 0, lift = 0] = GT_SHAPES[slot] || [1, 1, 0, 0];
    const sculpt = base => {
      if (!rise && !lift) return base;
      const g = base.clone(), v = g.attributes.position;
      for (let i = 0; i < v.count; i++) {
        const y = v.getY(i), z = v.getZ(i);
        const roof = T.MathUtils.smoothstep(y, 0.82, 1.25);
        const tail = T.MathUtils.smoothstep(z, 1.39, 2.26) * T.MathUtils.smoothstep(y, 0.45, 0.9);
        v.setY(i, y + rise * roof + lift * tail);
      }
      g.computeVertexNormals();
      return g;
    };
    const byName = new Map();
    for (const part of fullGT) {
      if (!part.axle) {
        if (!byName.has(part.name)) byName.set(part.name, []);
        byName.get(part.name).push(part.g);
      }
    }
    const used = new Map();
    for (const {name, mesh} of gtSeat.panels) {
      const list = byName.get(name);
      if (!list) continue;
      const k = used.get(name) || 0;
      const hi = list[k];
      used.set(name, k + 1);
      if (hi && hi.attributes.position.count > mesh.geometry.attributes.position.count) {
        upgradeMap.set(mesh.geometry, sculpt(hi));
      }
    }
    // Upgrade wheel/rim/tire/brake meshes matching each axle corner
    const fullWheelByCorner = new Map();
    for (const part of fullGT) {
      if (!part.axle) continue;
      const key = `${Math.sign(part.axle[0])}:${Math.sign(part.axle[2])}:${part.name}`;
      fullWheelByCorner.set(key, part.g);
    }
    for (const w of wheels) {
      const keyPrefix = `${Math.sign(w.pivot.position.x)}:${Math.sign(w.pivot.position.z)}:`;
      w.wheel.traverse(o => {
        if (!o.isMesh) return;
        const cnt = o.geometry.attributes.position.count;
        for (const [k, hi] of fullWheelByCorner) {
          if (!k.startsWith(keyPrefix)) continue;
          const nm = k.slice(keyPrefix.length);
          const match = (nm === 'wheel' && cnt > 1500 && cnt < 4000)
            || (nm === 'tire' && cnt >= 250 && cnt < 500)
            || (nm.startsWith('rim_') && cnt > 800 && cnt < 1300)
            || (nm === 'brake' && cnt >= 200 && cnt < 400);
          if (match && hi.attributes.position.count > cnt) {
            upgradeMap.set(o.geometry, hi);
          }
        }
      });
    }
  }

  function copy(src) {
    if (src.isSprite || flames.includes(src) || src === entry.model.userData.racer?.mount) return;
    let dst;
    if (src.isMesh) {
      const m = src.material;
      if (!cache.has(m)) {
        const fresh = m.clone();
        if (m.userData.keepAlpha) fresh.opacity = m.userData.baseAlpha;
        else if (!entry.own) { fresh.opacity = 1; fresh.transparent = false; fresh.depthWrite = true; }
        if (envOverride && ('envMap' in fresh) && fresh.envMap !== null) {
          fresh.envMap = envOverride;
        }
        // Make body paint crisp, glossy, and hue-accurate on podium!
        if (fresh.isMeshPhysicalMaterial && !fresh.transparent) {
          fresh.metalness = Math.min(fresh.metalness ?? 0.5, 0.42);
          fresh.roughness = Math.max(fresh.roughness ?? 0.2, 0.19);
          fresh.clearcoat = 1.0;
          fresh.clearcoatRoughness = 0.05;
          fresh.envMapIntensity = 1.15;
          if (envOverride) fresh.envMap = envOverride;
        }
        cache.set(m, fresh);
      }
      const hi = upgradeMap.get(src.geometry);
      const geom = hi || src.geometry;
      if (!hi) borrowed.add(src.geometry);
      dst = new T.Mesh(geom, cache.get(m));
      dst.castShadow = true;
      // Avoid self-shadow acne on thin double-sided car body panels; decks still catch crisp car shadows.
      dst.receiveShadow = false;
    } else {
      dst = new T.Group();
    }
    dst.position.copy(src.position);
    dst.scale.copy(src.scale);
    if (src !== chassis && src !== body && !wheels.some(w => w.pivot === src)) dst.quaternion.copy(src.quaternion);
    for (const child of src.children) {
      const c = copy(child);
      if (c) dst.add(c);
    }
    return dst;
  }

  return copy(chassis);
}

export function createPodium(T, environment, entries) {
  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(35, 16 / 9, 0.2, 120);
  const borrowed = new Set();
  const drivers = [];
  const textures = [];
  const carSlots = [];
  const bayAnchors = [];
  let studioRT = null;
  let savedRenderer = null;

  scene.background = new T.Color(0x06080f);
  scene.fog = new T.FogExp2(0x06080f, 0.029);

  // Crisp front-quarter fill + strong dual rim lights so dark suits show sculpted 3D anatomy!
  scene.add(new T.HemisphereLight(0xf0f5ff, 0x484458, 1.55));

  const keyLight = new T.DirectionalLight(0xfffaf2, 2.30);
  keyLight.position.set(-4.6, 10.5, 8.8);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  Object.assign(keyLight.shadow.camera, {left: -10.5, right: 10.5, top: 6.5, bottom: -4.5, near: 2, far: 30});
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.04;
  scene.add(keyLight);

  const rimCool = new T.DirectionalLight(0xb6d8ff, 2.45);
  rimCool.position.set(7.8, 5.2, -5.8);
  scene.add(rimCool);

  const rimWarm = new T.DirectionalLight(0xffcb99, 1.55);
  rimWarm.position.set(-7.6, 3.2, -4.8);
  scene.add(rimWarm);

  // Subtle low frontal bounce to bring out waist, bust/pec contours, and darkNomex texture.
  const frontFill = new T.DirectionalLight(0xdce8ff, 0.72);
  frontFill.position.set(1.5, 1.8, 12.0);
  scene.add(frontFill);

  // Soft contact AO radial texture
  const gradCanvas = document.createElement('canvas'); gradCanvas.width = gradCanvas.height = 128;
  const g = gradCanvas.getContext('2d');
  const spot = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  spot.addColorStop(0, '#ffffff'); spot.addColorStop(0.55, '#ffffffa0'); spot.addColorStop(1, '#ffffff00');
  g.fillStyle = spot; g.fillRect(0, 0, 128, 128);
  const softTex = new T.CanvasTexture(gradCanvas);
  textures.push(softTex);

  const deckTex = makeDeckTextures(T, textures);
  const deckMat = new T.MeshStandardMaterial({
    map: deckTex.map, roughnessMap: deckTex.roughnessMap, roughness: 0.42, metalness: 0.28,
  });
  const plinthDark = new T.MeshStandardMaterial({color: 0x1e2533, roughness: 0.38, metalness: 0.36});
  const trussMat = new T.MeshStandardMaterial({color: 0x242d3e, roughness: 0.42, metalness: 0.52});
  const boxGeo = new T.BoxGeometry(1, 1, 1);

  const addBox = (parent, x, y, z, w, h, d, mat, cast = false, recv = true) => {
    const m = new T.Mesh(boxGeo, mat);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = recv;
    parent.add(m);
    return m;
  };

  // Expansive dark architectural arena floor (grounds the 3 tiered plinths in a real space!)
  const arenaFloor = new T.Mesh(
    new T.PlaneGeometry(60, 48),
    new T.MeshStandardMaterial({color: 0x181f2d, roughness: 0.32, metalness: 0.32})
  );
  arenaFloor.rotation.x = -Math.PI / 2;
  arenaFloor.position.set(0, -1.02, -4);
  arenaFloor.receiveShadow = true;
  scene.add(arenaFloor);

  // Subtle floor grid accent strips for perspective depth convergence lines!
  const laneMat = new T.MeshBasicMaterial({color: 0x263248, transparent: true, opacity: 0.45});
  for (let i = -5; i <= 5; i++) {
    addBox(scene, i * 2.2, -1.015, -2.5, 0.025, 0.006, 26, laneMat, false, false);
  }
  for (let z = -12; z <= 6; z += 3.0) {
    addBox(scene, 0, -1.015, z, 28, 0.006, 0.025, laneMat, false, false);
  }

  // Deep architectural background colonnade / vertical light louvers for strong 3D parallax
  for (let i = -6; i <= 6; i++) {
    const lx = i * 2.15;
    const lz = -7.6 - Math.abs(i) * 0.45;
    addBox(scene, lx, 2.8, lz, 0.26, 9.0, 0.55, trussMat, false, false);
    if (Math.abs(i) % 2 === 1) {
      addBox(scene, lx, 2.8, lz + 0.29, 0.045, 7.6, 0.04, new T.MeshBasicMaterial({color: 0x3b5078, transparent: true, opacity: 0.55}), false, false);
    }
  }

  // Overhead steel lighting truss gantry spanning the horseshoe stage
  addBox(scene, 0, 5.75, -1.0, 17.5, 0.22, 0.42, trussMat, false, false);
  addBox(scene, 0, 6.22, -1.0, 17.5, 0.14, 0.42, trussMat, false, false);
  for (let x = -8; x <= 8; x += 2) {
    addBox(scene, x, 5.98, -1.0, 0.09, 0.50, 0.36, trussMat, false, false);
  }

  const solo = entries.length === 1;
  const accents = [0xffb62e, 0xa8ccff, 0xf2824c];
  const groups = [];

  for (const entry of entries) {
    const rankIdx = entry.rank - 1;
    const side = [0, -1, 1][rankIdx];
    const accent = accents[rankIdx];
    const accentMat = new T.MeshBasicMaterial({color: accent});
    const group = new T.Group();
    groups.push(group);
    scene.add(group);

    // Horseshoe amphitheater layout: P1 forward & highest, P2/P3 angled inward 16° with Z setback!
    const bayX = solo ? 0 : side * 5.05;
    const bayY = solo ? 0.12 : [0.44, 0.16, 0.0][rankIdx];
    const bayZ = solo ? 0 : [0.34, -0.82, -0.82][rankIdx];
    const bayYaw = solo ? 0 : [0, 0.285, -0.285][rankIdx];
    group.position.set(bayX, bayY, bayZ);
    group.rotation.y = bayYaw;

    // Multi-tier beveled 3D podium plinth
    const w = 4.78, d = 5.85;
    addBox(group, 0, -0.10, 0, w, 0.20, d, deckMat, true, true);
    addBox(group, 0, -0.62 - bayY * 0.5, 0, w + 0.18, 0.86 + bayY, d + 0.18, plinthDark, false, true);
    // Front riser recessed trim & glowing LED step lips
    addBox(group, 0, -0.025, d * 0.5 + 0.012, w - 0.04, 0.048, 0.028, accentMat, false, false);
    addBox(group, 0, -0.205, d * 0.5 + 0.095, w + 0.12, 0.022, 0.022, new T.MeshBasicMaterial({color: 0x5c6b86}), false, false);
    // Side edge trim strips
    for (const dir of [-1, 1]) {
      addBox(group, dir * (w * 0.5 - 0.03), 0.008, 0, 0.048, 0.018, d - 0.06, accentMat, false, false);
    }

    // Thick 3D rear light-portal arch frame behind the bay (depth separation!)
    const archZ = -d * 0.5 + 0.22;
    addBox(group, 0, 1.95, archZ - 0.18, w + 0.12, 4.15, 0.18, plinthDark, false, true);
    for (const dir of [-1, 1]) {
      addBox(group, dir * (w * 0.5 - 0.12), 1.95, archZ, 0.16, 4.1, 0.26, trussMat, true, true);
      addBox(group, dir * (w * 0.5 - 0.12), 1.95, archZ + 0.14, 0.055, 3.85, 0.04, accentMat, false, false);
    }
    addBox(group, 0, 3.92, archZ, w - 0.06, 0.18, 0.26, trussMat, true, false);
    addBox(group, 0, 3.83, archZ + 0.14, w - 0.28, 0.045, 0.04, accentMat, false, false);

    // Subtle colored soft backdrop bloom behind the car (recessed behind arch frame)
    const backGlow = new T.Mesh(
      new T.PlaneGeometry(5.1, 4.3),
      new T.MeshBasicMaterial({map: softTex, color: accent, opacity: 0.24, transparent: true, depthWrite: false})
    );
    backGlow.position.set(0, 1.55, archZ - 0.04);
    group.add(backGlow);

    // Focused overhead pool SpotLight + volumetric additive beam cone!
    const spotLight = new T.SpotLight(accent, rankIdx === 0 ? 48 : 34, 16, Math.PI / 5.2, 0.65, 1.5);
    spotLight.position.set(0, 5.4, 0.9);
    spotLight.target.position.set(0, 0.2, 0.35);
    group.add(spotLight, spotLight.target);

    const cone = makeLightCone(T, accent, 6.2, 0.22, 2.55, rankIdx === 0 ? 0.13 : 0.09);
    cone.position.set(0, 3.05, 0.55);
    cone.rotation.x = 0.08;
    group.add(cone);

    // Subtle lamp fixture on overhead gantry
    const lamp = addBox(group, 0, 5.55, 0.85, 0.42, 0.18, 0.34, trussMat, false, false);
    lamp.rotation.x = 0.2;
    addBox(group, 0, 5.44, 0.88, 0.32, 0.04, 0.22, accentMat, false, false);

    // Display car (upgraded asynchronously to full gt.bin if it was using gt-lite!)
    const mirror = side === 1 ? -1 : 1;
    const carHolder = new T.Group();
    carHolder.rotation.y = Math.PI - mirror * 0.56;
    carHolder.position.set(0.54 * mirror, 0.008, -0.44);
    carHolder.scale.setScalar(0.92);
    group.add(carHolder);

    const initialCar = displayCar(T, entry, borrowed, environment, null);
    carHolder.add(initialCar);
    carSlots.push({entry, carHolder, mesh: initialCar, mirror});

    // Subtle chassis contact AO directly beneath car (supplements real PCFSoftShadowMap!)
    const carAO = new T.Mesh(
      new T.PlaneGeometry(2.75, 5.4),
      new T.MeshBasicMaterial({map: softTex, color: 0x000000, opacity: 0.62, transparent: true, depthWrite: false})
    );
    carAO.rotation.x = -Math.PI / 2;
    carAO.rotation.z = mirror * 0.56;
    carAO.position.set(0.54 * mirror, 0.004, -0.44);
    group.add(carAO);

    // Subtle tight foot contact AO beneath driver (feet stay grounded at local y=0, clear of bumper!)
    const footAO = new T.Mesh(
      new T.PlaneGeometry(0.95, 0.65),
      new T.MeshBasicMaterial({map: softTex, color: 0x000000, opacity: 0.58, transparent: true, depthWrite: false})
    );
    footAO.rotation.x = -Math.PI / 2;
    footAO.position.set(-1.38 * mirror, 0.005, 2.02);
    group.add(footAO);

    // Soft rim glow positioned behind driver so dark suits pop with clear 3D edge separation
    const driverRim = new T.PointLight(accent, rankIdx === 0 ? 7.5 : 5.5, 5.2, 1.5);
    driverRim.position.set(-1.75 * mirror, 1.55, 1.05);
    group.add(driverRim);

    // Save front-lip anchor for projecting HTML rank labels
    bayAnchors.push({rank: entry.rank, group, local: new T.Vector3(0, -0.22, d * 0.5)});
  }

  // Load sculpted Blender 5.3 character rigs + full GT car mesh concurrently!
  let stopped = false;
  loadRigs().then(rigsData => {
    if (stopped) return;
    entries.forEach((entry, i) => {
      const pilot = buildDriverInstance(T, rigsData, entry, textures);
      drivers.push(pilot);
      const mirror = entry.rank === 3 ? -1 : 1;
      pilot.root.position.set(-1.38 * mirror, 0.0, 2.02);
      pilot.root.rotation.y = 0.20 * mirror;
      groups[i].add(pilot.root);
    });
  }).catch(err => console.error('Podium driver load failed', err));

  // Upgrade any gt-lite podium car (player or rival) to full crisp gt.bin when available
  if (entries.some(e => e.model.userData.car.gtSeat && e.model.userData.car.gtSeat.panels.some(p => p.name === 'body' && p.mesh.geometry.attributes.position.count < 30000))) {
    loadFullGT(T).then(fullGT => {
      if (stopped || !fullGT) return;
      const env = studioRT?.texture || environment;
      for (const slot of carSlots) {
        const gtSeat = slot.entry.model.userData.car.gtSeat;
        if (!gtSeat || !gtSeat.panels.some(p => p.name === 'body' && p.mesh.geometry.attributes.position.count < 30000)) continue;
        const upgraded = displayCar(T, slot.entry, borrowed, env, fullGT);
        slot.carHolder.remove(slot.mesh);
        slot.mesh.traverse(o => {
          if (!o.isMesh) return;
          if (!borrowed.has(o.geometry)) o.geometry.dispose();
          o.material.dispose();
        });
        slot.carHolder.add(upgraded);
        slot.mesh = upgraded;
      }
    });
  }

  // Metallic 3D confetti fluttering at real foreground & background depths
  const foil = new T.InstancedMesh(
    new T.PlaneGeometry(0.048, 0.112),
    new T.MeshStandardMaterial({metalness: 0.72, roughness: 0.28, side: T.DoubleSide}),
    240
  );
  const bits = Array.from({length: foil.count}, (_, i) => {
    foil.setColorAt(i, new T.Color([0xffc648, 0xfafaff, 0xff7c34][i % 3]));
    return [
      Math.random() * 17.5 - 8.75,
      Math.random() * 7.2,
      Math.random() * 9.5 - 4.5,
      0.55 + Math.random() * 0.9,
      Math.random() * Math.PI * 2,
    ];
  });
  foil.frustumCulled = false;
  scene.add(foil);

  // Pointer parallax for immediate tactile 3D depth perception
  let pxTarget = 0, pyTarget = 0, pxCur = 0, pyCur = 0;
  const onPointer = e => {
    pxTarget = (e.clientX / Math.max(innerWidth, 1)) * 2 - 1;
    pyTarget = (e.clientY / Math.max(innerHeight, 1)) * 2 - 1;
  };
  window.addEventListener('pointermove', onPointer);

  const dummy = new T.Object3D();
  const stage = document.getElementById('stage');
  const tmpV = new T.Vector3();
  let clock = 0;

  return {
    draw(renderer, dt) {
      if (!savedRenderer) {
        const gl = renderer.getContext();
        const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        const isSW = !!dbg && /swiftshader|llvmpipe|software rasterizer/i.test(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL));
        const shSz = isSW ? 1024 : 2048;
        if (keyLight.shadow.mapSize.x !== shSz) {
          keyLight.shadow.mapSize.set(shSz, shSz);
          keyLight.shadow.map?.dispose();
          keyLight.shadow.map = null;
        }
        savedRenderer = {
          shadowEnabled: renderer.shadowMap.enabled,
          shadowType: renderer.shadowMap.type,
          exposure: renderer.toneMappingExposure,
        };
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = T.PCFSoftShadowMap;
        renderer.toneMappingExposure = 1.18;
        studioRT = makeStudioEnv(T, renderer);
        scene.environment = studioRT.texture;
        // Apply crisp studio reflections to already-mounted cars!
        for (const slot of carSlots) {
          slot.mesh.traverse(o => {
            if (!o.isMesh) return;
            const m = o.material;
            if (m && 'envMap' in m && m.envMap !== null) {
              m.envMap = studioRT.texture;
              m.needsUpdate = true;
            }
          });
        }
      }

      clock += dt;
      drivers.forEach(p => p.update(dt));

      pxCur += (pxTarget - pxCur) * Math.min(1, dt * 4.5);
      pyCur += (pyTarget - pyCur) * Math.min(1, dt * 4.5);

      const rect = stage.getBoundingClientRect();
      const aspect = innerWidth / Math.max(innerHeight, 1);
      cam.aspect = aspect;

      // Keep all 3 tiered horseshoe bays cleanly framed across widescreen, 16:9, and portrait!
      const stageFrac = Math.max(0.28, rect.height / Math.max(innerHeight, 1));
      const baseDist = solo ? 9.4 : 15.6;
      const dist = baseDist * Math.max(1.0, (1.45 / aspect) * 0.88) * (0.48 / stageFrac) * 0.88;
      const clampedDist = Math.min(26, Math.max(solo ? 8.2 : 12.2, dist));

      const swayX = Math.sin(clock * 0.34) * 0.42 + pxCur * 0.72;
      const swayY = Math.sin(clock * 0.25) * 0.12 - pyCur * 0.26;
      // Align vertical framing directly to #stage viewport band
      const stageCenterNDC = 1 - 2 * ((rect.top + rect.height * 0.5) / Math.max(innerHeight, 1));
      const lookY = 1.08 - stageCenterNDC * Math.tan(T.MathUtils.degToRad(cam.fov * 0.5)) * clampedDist * 0.86;

      cam.position.set(swayX, 2.08 + swayY, clampedDist);
      cam.lookAt(0, lookY, -0.35);
      cam.updateProjectionMatrix();

      // Update confetti instances
      bits.forEach(([x, y, z, v, ph], i) => {
        dummy.position.set(x + 0.36 * Math.cos(clock * v + ph), 5.9 - ((clock * v + y) % 7.0), z);
        dummy.rotation.set(ph + clock * 2.8, x + clock * 3.6, z + clock * 2.1);
        dummy.updateMatrix();
        foil.setMatrixAt(i, dummy.matrix);
      });
      foil.instanceMatrix.needsUpdate = true;

      renderer.render(scene, cam);

      // Gently nudge .place labels under their actual projected 3D podium bay in landscape!
      if (!solo && innerWidth > innerHeight) {
        const placesEl = document.getElementById('places');
        if (placesEl) {
          const pRect = placesEl.getBoundingClientRect();
          for (const a of bayAnchors) {
            const el = placesEl.querySelector(`.p${a.rank}`);
            if (!el) continue;
            tmpV.copy(a.local).applyMatrix4(a.group.matrixWorld).project(cam);
            const sx = (tmpV.x * 0.5 + 0.5) * innerWidth;
            const slotCenter = pRect.left + pRect.width * ([0.5, 1 / 6, 5 / 6][a.rank - 1]);
            const dx = Math.max(-45, Math.min(45, sx - slotCenter));
            el.style.left = `${dx.toFixed(1)}px`;
          }
        }
      }
    },
    dispose() {
      stopped = true;
      window.removeEventListener('pointermove', onPointer);
      drivers.forEach(p => p.dispose());
      foil.dispose();
      if (studioRT) studioRT.dispose();
      if (savedRenderer) {
        renderer.shadowMap.enabled = savedRenderer.shadowEnabled;
        renderer.shadowMap.type = savedRenderer.shadowType;
        renderer.toneMappingExposure = savedRenderer.exposure;
      }
      scene.traverse(o => {
        if (!o.isMesh) return;
        if (!borrowed.has(o.geometry)) {
          o.geometry.dispose();
          if (o.material?.map && o.material.map !== sharedQuiltBump) textures.push(o.material.map);
        }
        if (o.material && o.material !== sharedQuiltBump) o.material.dispose();
      });
      new Set(textures).forEach(t => t.dispose());
    },
  };
}
