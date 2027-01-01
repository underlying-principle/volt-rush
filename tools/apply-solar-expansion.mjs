/* Injects the Circuit 08 expansion into public/engine.html (safe to re-run).
     node tools/apply-solar-expansion.mjs */
import fs from "node:fs";

const file = new URL("../public/engine.html", import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, import.meta.url), "utf8").replace(/\r\n/g, "\n");
let html = fs.readFileSync(file, "utf8");
const crlf = html.includes("\r\n");
html = html.replace(/\r\n/g, "\n");

const block =
  "/* VR_SM_BEGIN */\n" +
  read("../art/solar-mirage-expansion.js").replace("/*ROUTE*/", () => read("../art/solar-route.js").trim()) +
  "/* VR_SM_END */\n";

if (html.includes("/* VR_SM_BEGIN */")) {
  html = html.replace(/\/\* VR_SM_BEGIN \*\/\n[\s\S]*?\/\* VR_SM_END \*\/\n/, () => block);
} else {
  const edit = (find, make, all = false) => {
    const n = html.split(find).length - 1;
    if (!n || (!all && n !== 1)) throw new Error(`anchor x${n}: ${find}`);
    html = html.split(find).join(make);
  };
  const before = (find, text) => edit(find, text + find);
  const after = (find, text) => edit(find, find + text);

  before("/* VR_CC_BEGIN */", block);

  // route accessors
  before(" /*cc:compile*/VR_CC=null;vrCc=null;", " /*sm:compile*/VR_SM=null;vrSm=null;if(trackIndex===7)track.length=VR_SM_BASE;\n");
  for (const [tag, key] of [["heading", "h"], ["elevation", "y"], ["curvature", "k"], ["grade", "g"], ["bank", "b"]])
    before(` /*cc:${tag}*/`, ` /*sm:${tag}*/if(vrSmOn()){const d=vrSmD(s);if(d>=0)return vrSmVal(d,'${key}');s=vrSmOrig(s);}\n`);
  before(" /*cc:width*/const cc=vrCcD(s);", " /*sm:width*/if(vrSmOn()){const d=vrSmD(s);if(d>=0)return vrSplitWiden(s,vrSmVal(d,'w'));}\n");
  before(" /*cc:widthSeg*/", " /*sm:widthSeg*/if(vrSmOn())sw=vrSmOrig(s);\n");
  edit("vrFindSeg(vrCcOn()?vrCcOrig(s):", "vrFindSeg(vrSmOn()?vrSmOrig(s):vrCcOn()?vrCcOrig(s):");
  after(" /*cc:build*/if(trackIndex===2)vrCcBuild();\n", " /*sm:build*/if(trackIndex===7)vrSmBuild();\n");

  // planners stay on the original lap, then the expansion adds its own
  for (const [tag, value] of [["al:stuntL", "VR_SM_A-40"], ["gm:splitL", "VR_SM_A-40"], ["gm:tunnelL", "VR_SM_A-40"], ["gm:gearL", "VR_SM_A-60"], ["gm:bridgeL", "VR_SM_A-60"]])
    edit(`/*${tag}*/const L=`, `/*${tag}*/const L=vrSmOn()?${value}:`);
  after(" /*cc:stuntAdd*/if(vrCcOn())vrCcPlanStunts();\n", " /*sm:stuntAdd*/if(vrSmOn())vrSmPlanStunts();\n");
  before("/*md:split*/ if(vrAlOn())", " /*sm:split*/if(vrSmOn())vrSmPlanSplit();\n");
  after(" /*cc:gearAdd*/if(vrCcOn())vrCcPlanGear();\n", " /*sm:gearAdd*/if(vrSmOn())vrSmPlanGear();\n");

  // names, fog, frame update
  after(" /*cc:name*/if(vrCcIn(s))return vrCcZoneName(s);\n", " /*sm:name*/if(vrSmIn(s))return vrSmZoneName(s);\n");
  before(" /*cc:fog*/", " /*sm:fog*/vrSmFog();\n");
  after(" /*cc:tick*/if(trackIndex===2)vrCcUpdate(dt>0?dt:0);\n", " /*sm:tick*/if(trackIndex===7)vrSmUpdate(dt>0?dt:0);\n");

  // Asphalt mechanics: shockwave nitro, flat spin, perfect landing, barrel rolls
  edit("if(trackIndex===3||trackIndex===4||trackIndex===5||trackIndex===6)vrAlNitro", "if(trackIndex===3||trackIndex===4||trackIndex===5||trackIndex===6||trackIndex===7)vrAlNitro");
  edit("if(trackIndex===3||trackIndex===4||trackIndex===5||trackIndex===6)vrAlAir", "if(trackIndex===3||trackIndex===4||trackIndex===5||trackIndex===6||trackIndex===7)vrAlAir");
  edit("!((trackIndex===3||trackIndex===4||trackIndex===5||trackIndex===6)&&zoneNow.kind===\"barrel\")", "!((trackIndex===3||trackIndex===4||trackIndex===5||trackIndex===6||trackIndex===7)&&zoneNow.kind===\"barrel\")");
  edit("trackIndex!==5&&trackIndex!==6)||!(rolls||spins))return;", "trackIndex!==5&&trackIndex!==6&&trackIndex!==7)||!(rolls||spins))return;");
  after(" /*cc:barrelGo*/if(vrCcOn())vrCcBarrelLaunch(prevS,vf);\n", " /*sm:barrelGo*/if(vrSmOn()){vrSmBarrelLaunch(prevS,vf);vrAlTakeoff(vrAlWasAir,driftInput,dir);}\n");
  edit("vrTkAfter(fixedStep);", "vrTkAfter(fixedStep);vrSmAfter(fixedStep);", true);
  after("  vrTkPose();\n", "  vrSmPose();\n");
  after("/*al:restart*/ vrAlReset();", "vrSmReset();");
  edit('+(trackIndex===2?"-v2":"")', '+(trackIndex===2||trackIndex===7?"-v2":"")');

  // desert terrain: 6 m grid, ignore the excursion for the distance field, cut trenches
  edit("const step=4,rad=128,xs=fineSamples", "const step=6,rad=192,xs=fineSamples");
  edit("const p=fineSamples[Math.round(s*fineCount/L)],u=(p.bx-X)/step,v=(p.bz-Z)/step;", "if(vrSmIn(s))continue;\n  const p=fineSamples[Math.round(s*fineCount/L)],u=(p.bx-X)/step,v=(p.bz-Z)/step;");
  edit("if(d2<dist[k]*dist[k]/16){", "if(d2<dist[k]*dist[k]/(step*step)){");
  edit("ao[k]=max(ao[k],power*max(0,1-((i-u)**2+(j-v)**2)*16/r**2));", "ao[k]=max(ao[k],power*max(0,1-((i-u)**2+(j-v)**2)*step*step/r**2));");
  edit(" function ground(x,z){\n  let u=(x-X)/step,v=(z-Z)/step,k=Math.floor(v)*W+Math.floor(u);u%=1;v%=1;", " vrSmCarve(heights,X,Z,W,H,step);\n function ground(x,z){\n  let u=clamp((x-X)/step,0,W-1.001),v=clamp((z-Z)/step,0,H-1.001),k=Math.floor(v)*W+Math.floor(u);u%=1;v%=1;");
  edit("    vs.push(p.x,p.y,p.z,q.x,q.y,q.z);uv.push(s/6,0,s/6,1);col.push(.48,.43,.41,.91,.83,.75);\n    if(k)idx.push", "    vs.push(p.x,p.y,p.z,q.x,q.y,q.z);uv.push(s/6,0,s/6,1);col.push(.48,.43,.41,.91,.83,.75);\n    if(k&&!vrSmIn(s)&&!vrSmIn(s-2))idx.push");
  edit("if(u>i&&v>j)idx.push(a-n-1,a-1,a,a-n-1,a,a-n);", "if(u>i&&v>j&&!vrSmBore(vs,[a-n-1,a-1,a,a-n]))idx.push(a-n-1,a-1,a,a-n-1,a,a-n);");
  edit("    const a=heading(s),ry=-a,ca=cos(a),sa=sin(a),town=(s>810", "    if(vrSmIn(s))continue;\n    const a=heading(s),ry=-a,ca=cos(a),sa=sin(a),town=(s>810");
  edit("}\n}\n\nfunction sakuraRoad(mat){", "}\n if(vrSmOn())vrSmBuildWorld({ground});\n}\n\nfunction sakuraRoad(mat){");

  // description
  edit('description:"Solar fields · Golden dunes"', 'description:"Solar fields · Sunken sun temple · Molten salt core · +260 m skyway"');
}

fs.writeFileSync(file, crlf ? html.replace(/\n/g, "\r\n") : html);
console.log("Circuit 08 expansion applied");
