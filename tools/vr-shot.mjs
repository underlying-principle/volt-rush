#!/usr/bin/env node
/* VOLT RUSH — headless CDP driver.
   Usage:
     node tools/vr-shot.mjs <url> <out.png> [w] [h] [--steps=steps.json] [--waitFor="expr"] [--hold=ms]

   A steps file is a JSON array of steps executed in order:
     { "waitFor": "<js expr>" }      poll until truthy (240 s budget)
     { "eval": "<js>" }              run in page, print JSON result
     { "wait": 500 }                 wall-clock settle
     { "keys": "KeyW,ShiftLeft" }    keydown
     { "keysUp": "KeyW" }            keyup
     { "shot": "out.png" }           screenshot
   Console errors / exceptions / Log entries are collected and printed; a
   non-empty ERRORS block means the run failed.
*/
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const args = process.argv.slice(2);
const positional = args.filter(a => !a.startsWith("--"));
const flag = name => {
  const hit = args.find(a => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : null;
};

const url = positional[0];
const out = positional[1];
const width = Number(positional[2] || 1280);
const height = Number(positional[3] || 720);
const stepsFile = flag("steps");
const waitFor = flag("waitFor");
const hold = Number(flag("hold") || 0);

if (!url) {
  console.error("usage: vr-shot.mjs <url> <out.png> [w] [h] [--steps=file.json]");
  process.exit(2);
}

const steps = [];
if (stepsFile) steps.push(...JSON.parse(fs.readFileSync(stepsFile, "utf8")));
if (waitFor) steps.push({ waitFor });
if (out) steps.push({ shot: out });
if (hold) steps.push({ wait: hold });

const CHROME = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
].find(p => fs.existsSync(p));

if (!CHROME) {
  console.error("No Chrome/Edge found");
  process.exit(2);
}

const port = 9222 + Math.floor(Math.random() * 400);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "vr-chrome-"));

const chrome = spawn(CHROME, [
  "--headless=new",
  "--enable-unsafe-swiftshader",
  "--use-angle=swiftshader",
  "--no-sandbox",
  "--disable-dev-shm-usage",
  "--hide-scrollbars",
  "--mute-audio",
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${profile}`,
  `--window-size=${width},${height}`,
  "about:blank"
], { stdio: "ignore" });

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function target() {
  for (let i = 0; i < 80; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const list = await res.json();
      const page = list.find(t => t.type === "page");
      if (page) return page;
    } catch (e) { /* not up yet */ }
    await sleep(250);
  }
  throw new Error("Chrome did not expose a debugging target");
}

let exitCode = 0;
const errors = [];
const logs = [];

try {
  const page = await target();
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    ws.addEventListener("open", res);
    ws.addEventListener("error", rej);
  });

  let nextId = 1;
  const pending = new Map();

  ws.addEventListener("message", ev => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
      return;
    }
    if (msg.method === "Runtime.exceptionThrown") {
      const d = msg.params.exceptionDetails;
      errors.push("EXCEPTION: " + (d.exception?.description || d.text));
    } else if (msg.method === "Runtime.consoleAPICalled") {
      const text = msg.params.args.map(a => a.value ?? a.description ?? "").join(" ");
      if (msg.params.type === "error") errors.push("console.error: " + text);
      else logs.push(`[${msg.params.type}] ${text}`);
    } else if (msg.method === "Log.entryAdded") {
      const e = msg.params.entry;
      if (e.level === "error") errors.push(`Log.${e.level}: ${e.text}`);
      else logs.push(`[log:${e.level}] ${e.text}`);
    }
  });

  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });

  await send("Runtime.enable");
  await send("Log.enable");
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", {
    width, height, deviceScaleFactor: 1, mobile: false
  });

  const evaluate = async expression => {
    const res = await send("Runtime.evaluate", {
      expression,
      returnByValue: true,
      awaitPromise: true,
      userGesture: true
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
    }
    return res.result.value;
  };

  const poll = async (expression, budgetMs = 240000) => {
    const started = Date.now();
    for (;;) {
      let value = false;
      try { value = await evaluate(expression); } catch (e) { value = false; }
      if (value) return value;
      if (Date.now() - started > budgetMs) {
        throw new Error(`waitFor timed out after ${budgetMs} ms: ${expression}`);
      }
      await sleep(400);
    }
  };

  const key = async (type, codes) => {
    for (const code of codes.split(",").map(s => s.trim()).filter(Boolean)) {
      const keyValue = code.startsWith("Key") ? code.slice(3).toLowerCase() : code;
      await send("Input.dispatchKeyEvent", {
        type,
        code,
        key: keyValue,
        windowsVirtualKeyCode: 0,
        nativeVirtualKeyCode: 0
      });
    }
  };

  const shot = async file => {
    const { data } = await send("Page.captureScreenshot", { format: "png" });
    fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
    fs.writeFileSync(file, Buffer.from(data, "base64"));
    const size = fs.statSync(file).size;
    console.log(`SHOT ${file} (${size} bytes)`);
    if (size < 12000) {
      errors.push(`suspiciously small screenshot (${size} bytes): ${file}`);
    }
  };

  await send("Page.navigate", { url });

  for (const step of steps) {
    if (step.waitFor) {
      const v = await poll(step.waitFor, step.budget || 240000);
      console.log(`OK waitFor ${step.waitFor} => ${JSON.stringify(v)}`);
    } else if (step.eval) {
      const v = await evaluate(step.eval);
      console.log(`EVAL ${step.label || step.eval.slice(0, 60)} => ${JSON.stringify(v)}`);
    } else if (step.wait) {
      await sleep(step.wait);
    } else if (step.keys) {
      await key("keyDown", step.keys);
    } else if (step.keysUp) {
      await key("keyUp", step.keysUp);
    } else if (step.shot) {
      await shot(step.shot);
    } else if (step.canvas) {
      const dataUrl = await evaluate("VRDebug.canvas()");
      const b64 = String(dataUrl).split(",")[1] || "";
      fs.mkdirSync(path.dirname(path.resolve(step.canvas)), { recursive: true });
      fs.writeFileSync(step.canvas, Buffer.from(b64, "base64"));
      console.log(`CANVAS ${step.canvas} (${fs.statSync(step.canvas).size} bytes)`);
    }
  }

  if (logs.length) {
    console.log("--- console ---");
    for (const l of logs.slice(-40)) console.log(l);
  }
  if (errors.length) {
    console.log("--- ERRORS ---");
    for (const e of errors) console.log(e);
    exitCode = 1;
  } else {
    console.log("--- no console errors ---");
  }

  ws.close();
} catch (err) {
  console.error("RUN FAILED:", err.message);
  for (const e of errors) console.error("  " + e);
  for (const l of logs.slice(-15)) console.error("  " + l);
  exitCode = 1;
} finally {
  chrome.kill();
  await sleep(300);
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* ignore */ }
}

process.exit(exitCode);
