// 主持人端的手機搶答：開房間、顯示 QR code、同步題目、手機答對自動加分。
// 掛在 index.html 主程式之後；用包裝的方式接上 startQuestion / reveal / removePlayer，不改主程式本體。
(() => {
  const css = document.createElement("style");
  css.textContent = `
  .room{margin-top:22px;background:var(--soft2);border-radius:18px;padding:16px 18px}
  .room h3{margin:0 0 6px;font-size:18px} .room p{margin:0 0 12px;color:var(--sub);font-size:14px;line-height:1.6}
  .room .lan{color:var(--sub);font-size:13px;background:#fff;border-radius:12px;padding:8px 12px;font-family:ui-monospace,Menlo,monospace}
  .room .live{display:flex;gap:18px;align-items:center;flex-wrap:wrap}
  .room .qr{width:168px;height:168px;background:#fff;border-radius:14px;padding:6px;box-shadow:var(--shadow);flex:none}
  .room .qr svg,.room-modal .qr svg{display:block;width:100%;height:100%}
  .room .info{flex:1;min-width:200px}
  .room .code{font-size:34px;font-weight:900;letter-spacing:.12em;color:var(--accent)}
  .room .url{font-size:13px;color:var(--sub);word-break:break-all;margin:2px 0 8px}
  .room .cnt{font-weight:700;margin-bottom:10px}
  #roomBadge{font-weight:800}
  .room-modal{position:fixed;inset:0;background:rgba(20,10,40,.6);display:flex;align-items:center;justify-content:center;z-index:60}
  .room-modal .box{background:#fff;border-radius:26px;padding:26px 30px;text-align:center;max-width:92vw}
  .room-modal .qr{width:min(60vh,78vw);height:min(60vh,78vw);margin:0 auto 12px}
  .room-modal .code{font-size:clamp(28px,6vh,60px);font-weight:900;letter-spacing:.14em;color:var(--accent)}
  .room-modal .s{color:var(--sub);font-size:15px}`;
  document.head.appendChild(css);

  const LS = "sp.room";
  let room = ls(LS, null);          // {code, token}
  let joinBase = undefined;          // ""＝用目前網址；null＝手機連不到（沒開 --lan）
  let kick = new Set(ls("sp.roomKick", []));
  const applied = new Set(ls("sp.roomApplied", []));
  const choicesFor = {};             // curRound -> {choices, answer}
  let joined = 0, timer = null;
  const saveRoom = () => localStorage.setItem(LS, JSON.stringify(room));
  const joinUrl = () => `${joinBase || location.origin}/play.html?r=${room.code}`;
  const rid = pid => "m:" + pid;

  // ---- 第 2 步的面板 ----
  const box = document.createElement("div");
  box.className = "room"; box.id = "roomBox";
  $("#plist").after(box);
  // ---- 舞台上的房間代碼 ----
  const badge = document.createElement("button");
  badge.className = "btn plain hidden"; badge.id = "roomBadge"; badge.title = t("roomBadge");
  $("#bHelp").before(badge);
  badge.onclick = showModal;

  function render(){
    if (!room){
      box.innerHTML = `<h3>${t("roomH")}</h3><p>${t("roomDesc")}</p>` +
        (joinBase === null ? `<div class="lan">${esc(t("roomLan"))}</div>` : `<button class="btn go" id="roomOpen">${t("roomOpen")}</button>`);
      const b = $("#roomOpen"); if (b) b.onclick = openRoom;
      badge.classList.add("hidden");
      return;
    }
    box.innerHTML = `<h3>${t("roomH")}</h3><div class="live">
      <div class="qr">${QR.svg(joinUrl(), 2)}</div>
      <div class="info"><div style="color:var(--sub);font-size:13px">${t("roomCodeL")}</div><div class="code">${room.code}</div>
        <div class="url">${esc(joinUrl())}</div>
        <div class="cnt" id="roomCnt">${joined ? t("roomJoined", {n: joined}) : t("roomNone")}</div>
        <button class="btn" id="roomClose">${t("roomClose")}</button></div></div>`;
    $("#roomClose").onclick = closeRoom;
    badge.classList.remove("hidden");
    badge.textContent = `📱 ${room.code}`;
  }
  function showModal(){
    if (!room) return;
    const m = document.createElement("div");
    m.className = "room-modal";
    m.innerHTML = `<div class="box"><div class="qr">${QR.svg(joinUrl(), 2)}</div><div class="code">${room.code}</div><div class="s">${t("roomScan")}</div></div>`;
    m.onclick = () => m.remove();
    document.body.appendChild(m);
  }

  async function post(url, body){
    const r = await fetch(url, {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(body)});
    return {status: r.status, j: await r.json().catch(() => ({}))};
  }
  async function openRoom(){
    const {status, j} = await post("/api/room", {});
    if (status !== 200){ alert(j.error || status); return; }
    room = {code: j.code, token: j.token}; saveRoom();
    kick.clear(); localStorage.setItem("sp.roomKick", "[]");
    render(); sync();
  }
  async function closeRoom(){
    if (!room) return;
    post(`/api/room/${room.code}/close`, {token: room.token}).catch(() => {});
    room = null; localStorage.removeItem(LS); render();
  }

  // ---- 這題的選項：正解＋最多 3 個別首歌名，打亂 ----
  function currentQ(){
    if (!eng.song || curRound === null) return null;
    let c = choicesFor[curRound];
    if (!c || c.songId !== eng.song.id){
      const title = (eng.song.title || "").trim();
      const pool = [...new Set([...songs, ...(typeof starter !== "undefined" ? starter : [])]
        .filter(s => s.state === "ready").map(s => (s.title || "").trim()))].filter(x => x && x !== title);
      for (let i = pool.length - 1; i > 0; i--){ const k = Math.floor(Math.random() * (i + 1)); [pool[i], pool[k]] = [pool[k], pool[i]]; }
      const opts = pool.length ? [title, ...pool.slice(0, 3)] : [];
      for (let i = opts.length - 1; i > 0; i--){ const k = Math.floor(Math.random() * (i + 1)); [opts[i], opts[k]] = [opts[k], opts[i]]; }
      c = choicesFor[curRound] = {songId: eng.song.id, choices: opts, answer: opts.indexOf(title)};
    }
    return {qid: curRound + 1, choices: c.choices, answer: c.answer, open: !eng.revealed,  // 載入中也算作答中，免得手機提早看到答案
            level: Math.max(1, eng.level), title: eng.song.title || ""};
  }

  async function sync(){
    clearTimeout(timer);
    if (!room) return;
    const body = {token: room.token, name: partyName(), kick: [...kick],
                  scores: Object.fromEntries(players.filter(p => p.id.startsWith("m:")).map(p => [p.id.slice(2), scoreOf(p.id)]))};
    const onStage = !$("#stage").classList.contains("hidden");
    body.q = onStage ? currentQ() : null;
    let res;
    try { res = await post(`/api/room/${room.code}/host`, body); } catch { timer = setTimeout(sync, 2000); return; }
    if (res.status === 404){ room = null; localStorage.removeItem(LS); render(); alert(t("roomGone")); return; }
    const j = res.j;
    let changed = false;
    for (const p of j.players || []){
      if (kick.has(p.pid)) continue;
      const me = players.find(x => x.id === rid(p.pid));
      if (!me){ players.push({id: rid(p.pid), name: p.name}); changed = true; }
    }
    joined = (j.players || []).length;
    const cnt = $("#roomCnt"); if (cnt) cnt.textContent = joined ? t("roomJoined", {n: joined}) : t("roomNone");
    // 手機答對 → 自動加分（同一人同一題只加一次；主持人之後手動取消也不會被加回來）
    if (body.q && j.qid === body.q.qid){
      for (const a of j.answers || []){
        const key = `${body.q.qid}:${eng.song.id}:${a.pid}`;
        if (!a.correct || applied.has(key) || kick.has(a.pid)) continue;
        applied.add(key); localStorage.setItem("sp.roomApplied", JSON.stringify([...applied].slice(-500)));
        if (!curWinners().includes(rid(a.pid))){
          toggleWin(rid(a.pid));
          const p = players.find(x => x.id === rid(a.pid));
          if (p) msgFlash(t("roomHit", {name: p.name}));
        }
      }
    }
    if (changed){ saveScore(); renderBoards(); }
    timer = setTimeout(sync, 1000);
  }

  // ---- 接上主程式：換題、公布答案、移除玩家時立刻同步 ----
  const wrap = (name, after) => { const f = window[name]; window[name] = function(...a){ const r = f.apply(this, a); after(...a); return r; }; };
  wrap("startQuestion", () => setTimeout(sync, 0));
  wrap("reveal", () => setTimeout(sync, 0));
  wrap("showLib", () => setTimeout(sync, 0));
  const _rm = window.removePlayer;
  window.removePlayer = function(pid){
    const before = players.length; _rm(pid);
    if (players.length < before && String(pid).startsWith("m:")){
      kick.add(pid.slice(2)); localStorage.setItem("sp.roomKick", JSON.stringify([...kick])); sync();
    }
  };

  fetch("/api/info").then(r => r.json()).then(j => { joinBase = j.joinBase; }).catch(() => { joinBase = null; })
    .finally(() => { render(); if (room) sync(); });
})();
