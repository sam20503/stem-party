#!/usr/bin/env node
// 介面截圖：headless Chrome 開頁、跑一段設定 JS、截圖（不出聲）
//   node snap.mjs --url http://127.0.0.1:8765/ --out a.png [--w 1440 --h 900 --scale 1] [--js "<async 設定>"] [--wait 800]
import { spawn } from "node:child_process";
import { writeFileSync, readdirSync, existsSync, mkdtempSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const W = +arg("w", 1440), H = +arg("h", 900), SCALE = +arg("scale", 1), PORT = 9334;
const base = join(homedir(), "Library/Caches/ms-playwright");
const dir = readdirSync(base).filter(d => d.startsWith("chromium_headless_shell-")).sort().pop();
const sub = readdirSync(join(base, dir)).find(d => d.startsWith("chrome-headless-shell"));
const chrome = spawn(join(base, dir, sub, "chrome-headless-shell"), [`--remote-debugging-port=${PORT}`, "--hide-scrollbars", "--mute-audio",
  "--autoplay-policy=no-user-gesture-required", `--user-data-dir=${mkdtempSync(join(tmpdir(), "snap-"))}`, "about:blank"], { stdio: "ignore" });
const sleep = ms => new Promise(r => setTimeout(r, ms));
try {
  let wsUrl;
  for (let i = 0; i < 50 && !wsUrl; i++) { await sleep(200); try { wsUrl = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find(t => t.type === "page")?.webSocketDebuggerUrl; } catch {} }
  const ws = new WebSocket(wsUrl); let id = 0; const pend = new Map();
  await new Promise(r => ws.onopen = r);
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: SCALE, mobile: false });
  await send("Page.navigate", { url: arg("url", "http://127.0.0.1:8765/") });
  await sleep(1200);
  const js = arg("js");
  if (js) { const r = await send("Runtime.evaluate", { expression: `(async()=>{${js}})()`, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) console.error(r.result.exceptionDetails.exception?.description); }
  await sleep(+arg("wait", 900));
  const shot = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(arg("out", "snap.png"), Buffer.from(shot.result.data, "base64"));
  ws.close();
} finally { chrome.kill(); }
