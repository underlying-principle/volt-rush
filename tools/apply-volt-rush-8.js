#!/usr/bin/env node
/* VOLT RUSH 8.0 — world tour environment overhaul for circuits 02..12.
   Circuit 01 keeps its original legacy generator untouched.
   Usage: node tools/apply-volt-rush-8.js [input.html] [output.html] [--dry]
*/
const fs = require("fs");
const path = require("path");
const positional = process.argv.slice(2).filter(a => !a.startsWith("-"));
const input = positional[0] ? path.resolve(positional[0]) : path.join(__dirname, "..", "index.html");
const output = positional[1] ? path.resolve(positional[1]) : input;
const dry = process.argv.includes("--dry");
let source = fs.readFileSync(input, "utf8");
const CRLF = source.includes("\r\n");
const nl = s => (CRLF ? s.replace(/\r?\n/g, "\r\n") : s.replace(/\r\n/g, "\n"));
const applied = [];
function patch(name, find, replace) {
  find = nl(find); replace = nl(replace);
  const count = source.split(find).length - 1;
  if (count !== 1) { console.error(`ANCHOR FAILURE [${name}]: expected 1 occurrence, found ${count}`); process.exit(1); }
  source = source.replace(find, () => replace);
  applied.push(name);
}
patch("title", `<title>VOLT RUSH — WORLD TOUR 7.0</title>`, `<title>VOLT RUSH — WORLD TOUR 8.0</title>`);
patch("subtitle", ` subtitle.textContent="WORLD TOUR / 7.0";`, ` subtitle.textContent="WORLD TOUR / 8.0";`);
patch("export", `  a.download="Volt-Rush-World-Tour-7.0.html";`, `  a.download="Volt-Rush-World-Tour-8.0.html";`);
/* ---- terrain realism: smoother mesh, neutral PBR detail maps, blended colours ---- */
patch("terrain-offsets",
` const offsets=[1.6,4.2,8.5,14,22,33,48,70,100,140,195,260];`,
` const offsets=[1.6,3.8,6.8,10.5,15,20.5,27,35,45,57,72,90,112,140,175,215,260];`);
patch("terrain-texmap",
` const texMap={
  1:["sand","sandBump"],2:["rock","rockBump"],3:["rock","rockBump"],
  4:["concrete","concreteBump"],5:["rock","rockBump"],6:["foliage","foliageBump"],
  7:["sand","sandBump"],8:["ice","iceBump"],9:["foliage","foliageBump"],
  10:["rock","rockBump"],11:["metal","metalBump"]
 }[trackIndex]||["rock","rockBump"];`,
` const texMap={
  1:["v8_t_sand","v8_bump"],2:["v8_t_rock","v8_bump"],3:["v8_t_grass","v8_bump"],
  4:["v8_t_urban","v8_bump"],5:["v8_t_rock","v8_bump"],6:["v8_t_grass","v8_bump"],
  7:["v8_t_sand","v8_bump"],8:["v8_t_ice","v8_bump"],9:["v8_t_grass","v8_bump"],
  10:["v8_t_rock","v8_bump"],11:["v8_t_urban","v8_bump"]
 }[trackIndex]||["v8_t_rock","v8_bump"];`);
patch("terrain-selfclip",
`    if(j>=2){
     const near=vrNearestOtherTrack(p.x,p.z,s,90);
     if(near&&near.dist<32){
      const clear=1-vrSmoothstep((near.dist-12)/20);
      worldY=min(worldY,lerp(worldY,near.y-1.6,clear));
     }
    }`,
`    if(j>=2){
     const near=vrNearestOtherTrack(p.x,p.z,-1,0);
     if(near&&near.dist<(roadHalfWidth(s)+offsets[j])*.72){
      const gap=near.dist-roadHalfWidth(near.s);
      const clear=1-vrSmoothstep((gap-45)/65);
      worldY=min(worldY,lerp(worldY,near.y-1.8,clear));
     }
    }`);
patch("ground-clamp-rename",
` function groundOffset(s,lat){
  const w=roadHalfWidth(s);`,
` function groundOffsetRaw(s,lat){
  const w=roadHalfWidth(s);`);
patch("ground-clamp-wrap",
` function groundedPt(s,lat,extraY=0,margin=3.5){`,
` function groundOffset(s,lat){
  const gh=groundOffsetRaw(s,lat);
  const p=point(s,lat);
  const near=vrNearestOtherTrack(p.x,p.z,-1,0);
  if(near&&near.dist<abs(lat)*.72){
   const gap=near.dist-roadHalfWidth(near.s);
   const clear=1-vrSmoothstep((gap-45)/65);
   const clamped=lerp(p.y+gh,near.y-1.8,clear);
   return Math.min(gh,clamped-p.y);
  }
  return gh;
 }

 function groundedPt(s,lat,extraY=0,margin=3.5){`);
patch("terrain-env1",
`     c=new T.Color(offsets[j]<14?0x7b9a5b:0x4e794c);`,
`     c=new T.Color(0x7b9a5b).lerp(new T.Color(0x4e794c),clamp(rise*1.25+(h/26),0,1));`);
patch("terrain-env2",
`     c=new T.Color(j%3===0?0xb76843:j%3===1?0xa45637:0xcb8256);`,
`     c=new T.Color(0xb76843).lerp(new T.Color(0x8f4a32),clamp(.5+n*.55+n2*.2,0,1)).lerp(new T.Color(0xcf8858),clamp(rise*.55+n*.25,0,.5));`);
patch("terrain-env3",
`     c=new T.Color(wy>48?0xe3edf2:h>36?0x788488:h>14?0x466d50:0x577c52);`,
`     c=new T.Color(0x577c52).lerp(new T.Color(0x466d50),clamp(h/20,0,1)).lerp(new T.Color(0x788488),clamp((h-22)/14,0,1)).lerp(new T.Color(0xe3edf2),clamp((wy-46)/9,0,1));`);
patch("terrain-env6",
`     c=new T.Color(offsets[j]<16?0x5d8455:h>24?0x43674e:0x537c53);`,
`     c=new T.Color(0x5d8455).lerp(new T.Color(0x537c53),clamp(rise*1.4,0,1)).lerp(new T.Color(0x3f6a4e),clamp((h-16)/16,0,1));`);
patch("terrain-env7",
`     c=new T.Color(j%2===0?0xd9ae6e:0xc89855);`,
`     c=new T.Color(0xd9ae6e).lerp(new T.Color(0xc08c50),clamp(.5+n*.55+n2*.25,0,1));`);
patch("terrain-env8",
`     c=new T.Color(h>28?0xe8f7ff:h>10?0x9ad8f4:0x74b7db);`,
`     c=new T.Color(0x74b7db).lerp(new T.Color(0x9ad8f4),clamp(h/14,0,1)).lerp(new T.Color(0xe8f7ff),clamp((h-16)/18,0,1));`);
patch("terrain-env9",
`     c=new T.Color(h>28?0x3a6a43:h>10?0x275b3d:0x366d47);`,
`     c=new T.Color(0x366d47).lerp(new T.Color(0x275b3d),clamp(h/14,0,1)).lerp(new T.Color(0x3f7248),clamp((h-18)/16,0,1));`);
patch("terrain-env10",
`     c=new T.Color(h<4?0x262129:h>28?0x382a31:0x2d242c);`,
`     c=new T.Color(0x262129).lerp(new T.Color(0x2d242c),clamp(h/8,0,1)).lerp(new T.Color(0x3d2c33),clamp((h-16)/18,0,1));`);
patch("terrain-env12",
`     c=new T.Color(j%3===0?0x1f2544:0x2b3256);`,
`     c=new T.Color(0x1f2544).lerp(new T.Color(0x343c68),clamp(.5+n*.55+n2*.3,0,1));`);
patch("terrain-noise",
`    c.multiplyScalar(.91+random()*.10+n*.05);
    positions.push(p.x,worldY,p.z);`,
`    c.multiplyScalar(.96+random()*.06+n*.03);
    positions.push(p.x,worldY,p.z);`);
patch("terrain-mat",
`   bumpScale:trackIndex===11?.22:.45,
   vertexColors:true,
   roughness:trackIndex===4?.42:trackIndex===8?.36:.88,
   metalness:trackIndex===11?.48:trackIndex===8?.12:.03,
   side:T.DoubleSide,
   flatShading:trackIndex===2||trackIndex===8||trackIndex===10
  });`,
`   bumpScale:.26,
   vertexColors:true,
   roughness:trackIndex===4?.5:trackIndex===8?.42:.9,
   metalness:trackIndex===11?.28:trackIndex===8?.08:.02,
   side:T.DoubleSide,
   flatShading:false
  });`);

patch("legacy-sphere-lod",
`  sphere:new T.SphereGeometry(1,10,8),`,
`  sphere:new T.SphereGeometry(1,8,5),`);
patch("legacy-ring-thin",
`  ring:new T.TorusGeometry(1,.05,6,28),`,
`  ring:new T.TorusGeometry(1,.03,4,16),`);
patch("legacy-sakura-tree-density",
`    // Cherry Blossom (Sakura) Trees
    const sk=groundedPt(s,side*(w+5.8+random()*8),-.4,2.5);`,
`    // Cherry Blossom (Sakura) Trees (8.0: thinned; the blossom forest is rebuilt in vrBuildLandmarks)
    const sk=(idx%2===0)?groundedPt(s,side*(w+5.8+random()*8),-.4,2.5):null;`);
patch("legacy-worldtour-canyon-barrels",
`    }else if(env===2&&idx%3===0){
     const b=groundedPt(s,side*(w+24),-2,10);
     if(b)localProp("cyl","rock",b,a,0,16,0,12,34,12,0xb86a44);
    }else if(env===3&&idx%2===0){`,
`    }else if(env===3&&idx%2===0){`);
patch("legacy-monsoon-tree-density",
`    // Buttress-Root Kapok Rainforest Trees
    const kp=groundedPt(s,side*(w+7.5+random()*12),-.6,3);`,
`    // Buttress-Root Kapok Rainforest Trees (8.0: thinned; the rainforest is rebuilt in vrBuildLandmarks)
    const kp=(idx%2===0)?groundedPt(s,side*(w+7.5+random()*12),-.6,3):null;`);

/* ---- legacy landmark clean-up: replace overlapping / broken props with the dense 8.0 layer ---- */
patch("legacy-azure-hotels",
`   // Left: Mediterranean Resort Hotels + Bougainvillea Seawall
   if(Math.floor(s/28)%4===0){
    const b=groundedPt(s,-(w+14+random()*9),0,8);
    if(b){
     localProp("box","concrete",b,a,0,3.2,0,14,7.6,10,0xf0e6d2);
     localProp("box","facade0",b,a,0,9.5,0,12,6.2,8.8,0xffffff);
     localProp("box","wood",b,a,0,13.0,0,13.2,.7,9.6,0xb85e42); // terracotta roof
     for(const sx of [-4,0,4])localProp("box","concrete",b,a,sx,3.2,5.1,.5,6.4,.5,0xeae0cb);
    }
   }`,
`   // 8.0: legacy hotel boxes are replaced by the dense riviera town built in vrBuildLandmarks.`);
patch("legacy-crimson-mesas",
`    // Stratified Mesas
    if(idx%3===0){
     const m=groundedPt(s,side*(w+28+random()*32),-3,14);
     if(m){
      const mh=18+random()*48,mw=12+random()*14;
      for(let k=0;k<4;k++){
       const f=1-k*.16;
       localProp("cyl","rock",m,a,0,mh*(k+.5)/4,0,mw*f,mh*.28,mw*f,
        k%2===0?0xb35b39:0xc97b4f,0,random()*TAU);
      }
     }
    }`,
`    // 8.0: legacy stacked-cylinder mesas are replaced by the sculpted buttes in vrBuildLandmarks.`);
patch("legacy-crimson-hoodoos",
`    // Monument Hoodoo Spires
    if(idx%5===1){
     const hd=groundedPt(s,side*(w+16+random()*18),-1,5);
     if(hd){
      const hh=11+random()*16;
      localProp("cyl","rock",hd,a,0,hh*.45,0,1.6,hh,1.6,0xa44f32);
      localProp("cyl","rock",hd,a,0,hh*.92,0,2.9,1.8,2.9,0xd48c5e);
     }
    }`,
`    // 8.0: hoodoos are rebuilt as part of the canyon rock fields in vrBuildLandmarks.`);
patch("legacy-crimson-arch",
`   // Natural Sandstone Arch spanning roadside canyon
   if(idx%19===4){
    const side=idx%2===0?1:-1;
    const ar=groundedPt(s,side*(w+15),-2,8);
    if(ar){
     localProp("cyl","rock",ar,a,-7,9,0,2.8,20,3.2,0xb45c3b,0,0,.15);
     localProp("cyl","rock",ar,a,7,9,0,2.8,20,3.2,0xa85235,0,0,-.15);
     localProp("box","rock",ar,a,0,18.5,0,16.5,3.4,3.8,0xc97b50);
    }
   }`,
`   // 8.0: roadside arches are placed with full footprint clearance in vrBuildLandmarks.`);
patch("legacy-crimson-outpost",
`   // Timber Canyon Overlook Deck & Adobe Outpost
   if(idx%13===7){
    const ob=groundedPt(s,-(w+11),-.5,6);
    if(ob){
     localProp("box","concrete",ob,a,0,2.1,0,9.5,4.6,7.5,0xd19c73);
     localProp("box","wood",ob,a,0,4.6,0,10.5,.4,8.6,0x7d5338);
     localProp("box","lit",ob,a,0,2.2,3.82,3.2,1.6,.12,0xffb85c);
    }
   }`,
`   // 8.0: overlook decks and adobe outposts are replaced by the dense town in vrBuildLandmarks.`);
patch("legacy-alpine-chalets",
`   // Swiss A-Frame Chalets
   if(idx%11===2){
    const ch=groundedPt(s,-(w+12),-.5,6);
    if(ch){
     localProp("box","wood",ch,a,0,2.2,0,7.5,4.8,6.5,0x754d34);
     localProp("box","lit",ch,a,0,2.3,3.3,4.2,1.3,.1,0xffc368);
     localProp("box","concrete",ch,a,-2.0,5.2,0,5.4,.45,7.4,0xe8f3f8,0,0,.62);
     localProp("box","concrete",ch,a,2.0,5.2,0,5.4,.45,7.4,0xe8f3f8,0,0,-.62);
    }
   }`,
`   // 8.0: A-frame boxes are replaced by the full alpine village in vrBuildLandmarks.`);
patch("legacy-sakura-shrines",
`   // Shrine Pavilions & 3-Tiered Pagodas
   if(idx%15===4){
    const sh=groundedPt(s,-(w+18),-1,8);
    if(sh){
     localProp("box","concrete",sh,a,0,1.2,0,14,3.0,14,0x858a8f);
     for(let lv=0;lv<3;lv++){
      const sc=1-lv*.22,ly=2.8+lv*4.2;
      localProp("box","wood",sh,a,0,ly+1.6,0,9*sc,3.2,9*sc,0xf3ece4);
      localProp("box","wood",sh,a,0,ly+3.4,0,12.5*sc,.65,12.5*sc,0x2e2330);
      localProp("box","lit",sh,a,0,ly+1.6,4.6*sc,2.5,1.2,.12,0xffcc70);
     }
    }
   }`,
`   // 8.0: shrine pavilions are rebuilt with tiled roofs in vrBuildLandmarks.`);
patch("legacy-solar",
`/* ==================== 08: SOLAR MIRAGE ==================== */
 else if(trackIndex===7){`,
`/* ==================== 08: SOLAR MIRAGE ==================== */
 else if(false){`);
patch("legacy-arctic-arch",
`   // Natural Glacial Ice-Cave Arches over road
   if(idx%28===8){
    const p=point(s,0,0);
    localProp("crystal","ice",p,a,-(w+3.5),5.2,0,3.8,11,5.5,0x8bd8ff,0,0,.22);
    localProp("crystal","ice",p,a,w+3.5,5.2,0,3.8,11,5.5,0x8bd8ff,0,0,-.22);
    localProp("box","ice",p,a,0,10.2,0,w*2+8,2.2,6.5,0xbdeeff);
    localProp("box","lit",p,a,0,8.9,0,w*2+3,.15,.4,0x66efff);
   }`,
`   // 8.0: ice-cave arches that clipped the tour camera are removed.`);
patch("legacy-arctic-domes",
`   // Geodesic Polar Research Domes + Radar Towers
   if(idx%17===5){
    const gd=groundedPt(s,-(w+18),-.5,7);
    if(gd){
     localProp("cyl","metal",gd,a,0,1.5,0,5.2,3.5,5.2,0x586b7d);
     localProp("sphere","concrete",gd,a,0,4.2,0,5.6,4.2,5.6,0xff7433);
     localProp("box","lit",gd,a,0,4.4,5.2,3.2,.9,.15,0xffe296);
    }
   }`,
`   // 8.0: research domes are rebuilt with panel shells in vrBuildLandmarks.`);
patch("legacy-monsoon-ruins",
`   // Overgrown Stone Temple Ruins & Suspended Jungle Catwalks
   if(idx%16===7){
    const tm=groundedPt(s,w+14,-.5,6);
    if(tm){
     localProp("box","rock",tm,a,0,1.4,0,10,3.2,10,0x5a6856);
     localProp("box","rock",tm,a,0,3.4,0,6.5,2.4,6.5,0x4c5e4b);
     localProp("cyl","rock",tm,a,-3.5,3.2,3.5,.45,5.5,.45,0x647260);
     localProp("cyl","rock",tm,a,3.5,3.2,3.5,.45,5.5,.45,0x647260);
    }
   }`,
`   // 8.0: temple ruins are rebuilt as tiered sanctuaries in vrBuildLandmarks.`);

const srcDir = path.join(__dirname, "snippets", "v8");
const terrainTex = fs.readFileSync(path.join(srcDir, "terrain-tex.js"), "utf8");
patch("terrain-textures", `function WTterrain(){`, terrainTex + "\n\nfunction WTterrain(){");
const dress = ["00-core.js", "10-styles.js", "20-biomes.js"]
  .map(f => fs.readFileSync(path.join(srcDir, f), "utf8")).join("\n");
patch("dress-scenery", ` // Flush all instanced pools to GPU batches`, dress + "\n\n // Flush all instanced pools to GPU batches");
if (dry) console.log(`DRY OK — ${applied.length} patches matched`);
else { fs.writeFileSync(output, source, "utf8"); console.log(`PATCHED ${output} — ${applied.length} patches applied`); }
