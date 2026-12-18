#!/usr/bin/env node
// 猜歌派對 展示影片錄製：headless Chrome 逐格推進虛擬時間（?render 模式），每格截圖 → frames/
//   node render-demo.mjs --url http://127.0.0.1:8790/ --out <dir> [--w 432 --h 768 --scale 2.5 --fps 30]
// 需要 Chrome for Testing / chrome-headless-shell（Playwright 快取裡那份即可，--chrome 指定路徑）
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const URL_ = arg("url", "http://127.0.0.1:8790/");
const OUT = arg("out", "./demo-out");
const W = +arg("w", 432), H = +arg("h", 768), SCALE = +arg("scale", 2.5), FPS = +arg("fps", 30);
const PORT = 9333;

function findChrome() {
  const given = arg("chrome"); if (given) return given;
  const base = join(homedir(), "Library/Caches/ms-playwright");
  const dir = existsSync(base) ? readdirSync(base).filter(d => d.startsWith("chromium_headless_shell-")).sort().pop() : null;
  if (dir) {
    const sub = readdirSync(join(base, dir)).find(d => d.startsWith("chrome-headless-shell"));
    if (sub) return join(base, dir, sub, "chrome-headless-shell");
  }
  throw new Error("找不到 chrome-headless-shell，請用 --chrome 指定");
}

// ---------- 劇本（秒＝影片時間） ----------
const PLAYERS = [["p1", "阿明"], ["p2", "小美"], ["p3", "Ken"], ["p4", "阿哲"]];
const PRIOR_ROUNDS = [ // 前四題的紀錄（展示用）
  { songId: "x1", title: "倒帶", winners: ["p1", "p2", "p3"], lv: { p1: 1, p2: 2, p3: 3 }, revealed: true, revealLevel: 3 },
  { songId: "x2", title: "七里香", winners: ["p1", "p3"], lv: { p1: 1, p3: 2 }, revealed: true, revealLevel: 3 },
  { songId: "x3", title: "說愛你", winners: ["p1", "p4"], lv: { p1: 2, p4: 3 }, revealed: true, revealLevel: 3 },
  { songId: "x4", title: "江南", winners: ["p2"], lv: { p2: 4 }, revealed: true, revealLevel: 4 },
];
const SCRIPT = [
  [2.5, `document.querySelector('#intro').classList.add('out')`],
  [3.1, `document.querySelector('#intro').remove()`],
  [6.0, `__press('#bNext'); nextTrack()`],
  [11.0, `__press('#bNext'); nextTrack()`],
  [13.5, `__press('#board .pl[data-pid="p2"]'); toggleWin('p2')`],
  [16.0, `__press('#bNext'); nextTrack()`],
  [18.0, `__press('#board .pl[data-pid="p1"]'); toggleWin('p1')`],
  [20.5, `__press('#bReveal'); reveal()`],
  [25.5, `document.querySelector('#reveal').classList.remove('show')`],
  [28.5, `__press('#bAward'); openAwards()`],
  [29.6, `awStep(1)`], [30.8, `awStep(1)`], [32.0, `awStep(1)`], [34.2, `awStep(1)`],
];
const DURATION = +arg("dur", 38);

// ---------- CDP ----------
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function cdp(wsUrl) {
  const ws = new WebSocket(wsUrl); let id = 0; const pend = new Map();
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { const [res, rej] = pend.get(m.id); pend.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); } };
  return { send: (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, [res, rej]); ws.send(JSON.stringify({ id: i, method, params })); }), close: () => ws.close() };
}

const chrome = spawn(findChrome(), [
  `--remote-debugging-port=${PORT}`, "--headless", "--hide-scrollbars", "--mute-audio",
  "--autoplay-policy=no-user-gesture-required", `--user-data-dir=${join(OUT, ".chrome-profile")}`, "about:blank",
], { stdio: "ignore" });

try {
  mkdirSync(join(OUT, "frames"), { recursive: true });
  let pageWs;
  for (let i = 0; i < 50 && !pageWs; i++) {
    await sleep(200);
    try { pageWs = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find(t => t.type === "page")?.webSocketDebuggerUrl; } catch {}
  }
  if (!pageWs) throw new Error("Chrome 沒有起來");
  const c = await cdp(pageWs);
  await c.send("Page.enable"); await c.send("Runtime.enable");
  await c.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: SCALE, mobile: false });
  const ev = async (expr) => {
    const r = await c.send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(`${expr.slice(0, 80)} → ${r.exceptionDetails.exception?.description || r.exceptionDetails.text}`);
    return r.result.value;
  };
  await c.send("Page.navigate", { url: URL_ + "?render=1" });
  for (let i = 0; i < 50; i++) { await sleep(200); if (await ev(`typeof __step === "function" && songs.length > 0`).catch(() => false)) break; }

  const setup = `(async () => {
    localStorage.clear();
    partyInput.value = "猜歌派對"; applyName();
    players = ${JSON.stringify(PLAYERS.map(([id, name]) => ({ id, name })))};
    rounds = ${JSON.stringify(PRIOR_ROUNDS)}; curRound = null; saveScore(); renderBoards();
    __intro("猜歌派對", "上傳一首歌 → 自動拆成四軌");
    await startQuestion(songs[0]);
    return {song: eng.song.title, len: eng.len, round: document.querySelector('#roundNo').textContent};
  })()`;
  console.log("setup:", JSON.stringify(await ev(setup)));

  const total = Math.round(DURATION * FPS); let next = 0; const t0 = Date.now();
  for (let f = 0; f < total; f++) {
    const t = f / FPS;
    while (next < SCRIPT.length && SCRIPT[next][0] <= t + 1e-6) { await ev(SCRIPT[next][1]); next++; }
    await ev(`__step(${1 / FPS})`);
    const shot = await c.send("Page.captureScreenshot", { format: "jpeg", quality: 93 });
    writeFileSync(join(OUT, "frames", `f${String(f).padStart(5, "0")}.jpg`), Buffer.from(shot.data, "base64"));
    if (f % 150 === 0) console.log(`frame ${f}/${total}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  console.log(`done ${total} frames in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  c.close();
} finally {
  chrome.kill();
}
