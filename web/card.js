// 頒獎頁最後一步的「分享成績卡」：畫一張 1080×1920 直式圖（IG 限動尺寸），手機上直接叫出分享，電腦上下載。
(() => {
  const css = document.createElement("style");
  css.textContent = `
  #shareCard{position:absolute;left:25%;bottom:calc(3.2vh + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:5;
    font-size:clamp(15px,2.2vh,20px);padding:12px 26px}
  @media (max-aspect-ratio: 4/5){ #shareCard{left:50%} }
  #awards:not(.aw-final) #shareCard{display:none}`;
  document.head.appendChild(css);

  const btn = document.createElement("button");
  btn.className = "btn go big"; btn.id = "shareCard"; btn.textContent = t("shareCard");
  $("#awards").appendChild(btn);
  btn.addEventListener("click", e => { e.stopPropagation(); share(); });

  const W = 1080, H = 1920;
  const FONT = `-apple-system, BlinkMacSystemFont, "PingFang TC", "Noto Sans TC", "Hiragino Sans", "Segoe UI", sans-serif`;
  const site = () => window.SP_PUBLIC ? location.host : "github.com/sam20503/stem-party";

  function fit(ctx, text, max, size, weight = 800){
    let s = size;
    do { ctx.font = `${weight} ${s}px ${FONT}`; s -= 2; } while (ctx.measureText(text).width > max && s > 18);
    return text;
  }
  function round(ctx, x, y, w, h, r){ ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

  function draw(){
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const ctx = cv.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#ff4f8b"); g.addColorStop(.55, "#ff8a1f"); g.addColorStop(1, "#ffc93c");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // 背景的四軌色點點
    const dots = ["#ff8a1f", "#3fb54a", "#12aea1", "#9b5cff"];
    for (let i = 0; i < 26; i++){
      ctx.globalAlpha = .18; ctx.fillStyle = i % 2 ? "#fff" : dots[i % 4];
      const x = (i * 397) % W, y = (i * 613) % H, r = 18 + (i * 37) % 60;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.textAlign = "center"; ctx.fillStyle = "#fff";
    ctx.font = `900 64px ${FONT}`; ctx.fillText("🎉 " + t("partyDefault"), W / 2, 190);
    if (partyName() !== t("partyDefault")){  // 自訂了派對名稱才多寫一行
      ctx.fillStyle = "rgba(255,255,255,.92)";
      fit(ctx, partyName(), W - 160, 78, 900); ctx.fillText(partyName(), W / 2, 300);
    }

    // 白卡：高度跟著上榜人數走，放在標題和底部之間的正中間
    const rows = standings().filter(r => r.correct > 0).slice(0, 8);
    const rowsH = rows.reduce((n, r) => n + (r.place <= 3 ? 150 : 96) + 22, 0) || 160;
    const cardH = Math.max(640, 300 + rowsH + 40), top0 = 360, bot0 = 1640;
    const cy = Math.round(top0 + (bot0 - top0 - cardH) / 2);
    round(ctx, 70, cy, W - 140, cardH, 56); ctx.fillStyle = "#fff"; ctx.fill();
    ctx.fillStyle = "#2b2140"; ctx.font = `900 72px ${FONT}`; ctx.fillText(t("awTitle"), W / 2, cy + 120);
    const nPlayed = rounds.filter(r => r.revealed || r.winners.length).length;
    ctx.fillStyle = "#6f6585"; ctx.font = `600 38px ${FONT}`;
    ctx.fillText(t("cardSongs", {n: nPlayed, p: players.length}) + "・" + new Date().toLocaleDateString(LANG), W / 2, cy + 186);

    const medal = ["🥇", "🥈", "🥉"];
    let y = cy + 260 + Math.max(0, (cardH - 300 - rowsH - 40) / 2);
    rows.forEach((r, i) => {
      const top = r.place <= 3, h = top ? 150 : 96;
      round(ctx, 120, y, W - 240, h, 32);
      ctx.fillStyle = r.place === 1 ? "#fff1d6" : top ? "#fff6ec" : "#f8f5fc"; ctx.fill();
      ctx.textAlign = "left";
      ctx.font = `${top ? 76 : 44}px ${FONT}`; ctx.fillStyle = "#2b2140";
      ctx.fillText(top ? medal[r.place - 1] : String(r.place), 150, y + h / 2 + (top ? 26 : 16));
      const name = r.p.name;
      fit(ctx, name, 470, top ? 60 : 44, 900); ctx.fillText(name, top ? 270 : 230, y + h / 2 + (top ? 20 : 15));
      ctx.textAlign = "right"; ctx.font = `800 ${top ? 46 : 36}px ${FONT}`; ctx.fillStyle = "#ff4f8b";
      ctx.fillText(t("podSc", {n: r.correct}), W - 150, y + h / 2 + (top ? 4 : 13));
      if (top && isFinite(r.avg)){ ctx.font = `600 30px ${FONT}`; ctx.fillStyle = "#a79fb8"; ctx.fillText(t("podAvg", {x: r.avg.toFixed(1)}), W - 150, y + h / 2 + 46); }
      y += h + 22;
    });
    if (!rows.length){ ctx.textAlign = "center"; ctx.fillStyle = "#a79fb8"; ctx.font = `700 44px ${FONT}`; ctx.fillText(t("awHintNone").split("・")[0], W / 2, cy + 360); }

    // 底部：邀請＋網址
    ctx.textAlign = "center"; ctx.fillStyle = "#fff";
    ctx.font = `800 48px ${FONT}`; ctx.fillText(t("cardCta"), W / 2, 1730);
    fit(ctx, site(), W - 160, 58, 900); ctx.fillText(site(), W / 2, 1810);
    return cv;
  }

  async function share(){
    const cv = draw();
    const blob = await new Promise(r => cv.toBlob(r, "image/png"));
    const file = new File([blob], `${partyName()}.png`, {type: "image/png"});
    if (navigator.canShare && navigator.canShare({files: [file]})){
      try { await navigator.share({files: [file]}); return; } catch (e) { if (e.name === "AbortError") return; }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    btn.textContent = t("cardDone"); setTimeout(() => btn.textContent = t("shareCard"), 1800);
  }
  window.__drawCard = draw;  // 測試用
})();
