// 迷你 QR code 產生器（byte 模式、錯誤修正等級 M、版本 1–7，最多約 120 個字元的網址）
// 不用外部套件；演算法照 ISO/IEC 18004。qrSvg(text) 回傳一段 <svg>。
const QR = (() => {
  const TOTAL = [0, 26, 44, 70, 100, 134, 172, 196];   // 每個版本的總碼字數
  const EC    = [0, 10, 16, 26, 18, 24, 16, 18];       // M 級每個區塊的錯誤修正碼字數
  const BLK   = [0, 1, 1, 1, 2, 2, 4, 4];              // M 級區塊數
  const ALIGN = [0, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38]];

  const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--){ z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 255; };
  function rsDivisor(deg){
    const r = new Array(deg).fill(0); r[deg - 1] = 1; let root = 1;
    for (let i = 0; i < deg; i++){
      for (let j = 0; j < deg; j++){ r[j] = mul(r[j], root); if (j + 1 < deg) r[j] ^= r[j + 1]; }
      root = mul(root, 2);
    }
    return r;
  }
  function rsRemainder(data, div){
    const r = new Array(div.length).fill(0);
    for (const b of data){ const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => r[i] ^= mul(c, f)); }
    return r;
  }

  function encode(text){
    const bytes = [...new TextEncoder().encode(text)];
    let ver = 1;
    while (ver <= 7 && (TOTAL[ver] - EC[ver] * BLK[ver]) * 8 < 4 + 8 + bytes.length * 8) ver++;
    if (ver > 7) throw new Error("QR: text too long");
    const cap = (TOTAL[ver] - EC[ver] * BLK[ver]) * 8;
    const bits = [];
    const put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); };
    put(4, 4); put(bytes.length, 8); bytes.forEach(b => put(b, 8));
    put(0, Math.min(4, cap - bits.length));
    while (bits.length % 8) bits.push(0);
    for (let p = 0xEC; bits.length < cap; p ^= 0xEC ^ 0x11) put(p, 8);
    const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(""), 2));

    // 分區塊、加錯誤修正、交錯排列
    const n = BLK[ver], per = data.length / n, div = rsDivisor(EC[ver]), blocks = [], ecs = [];
    for (let b = 0; b < n; b++){ const d = data.slice(b * per, (b + 1) * per); blocks.push(d); ecs.push(rsRemainder(d, div)); }
    const cw = [];
    for (let i = 0; i < per; i++) blocks.forEach(d => cw.push(d[i]));
    for (let i = 0; i < EC[ver]; i++) ecs.forEach(e => cw.push(e[i]));

    const size = ver * 4 + 17;
    const m = [...Array(size)].map(() => new Array(size).fill(false));
    const fn = [...Array(size)].map(() => new Array(size).fill(false));
    const set = (x, y, v) => { m[y][x] = v; fn[y][x] = true; };

    for (let i = 0; i < size; i++){ set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }  // 時序線
    const finder = (cx, cy) => {
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++){
        const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= size || y >= size) continue;
        const d = Math.max(Math.abs(dx), Math.abs(dy)); set(x, y, d !== 2 && d !== 4);
      }
    };
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    const al = ALIGN[ver];
    al.forEach((ay, i) => al.forEach((ax, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) return;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }));
    const drawFormat = mask => {
      const d = mask;  // M 級的格式碼 = 00
      let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      const b = ((d << 10) | r) ^ 0x5412, g = i => ((b >>> i) & 1) === 1;
      for (let i = 0; i <= 5; i++) set(8, i, g(i));
      set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8));
      for (let i = 9; i < 15; i++) set(14 - i, 8, g(i));
      for (let i = 0; i < 8; i++) set(size - 1 - i, 8, g(i));
      for (let i = 8; i < 15; i++) set(8, size - 15 + i, g(i));
      set(8, size - 8, true);
    };
    drawFormat(0);  // 先佔位，之後依遮罩重畫
    if (ver >= 7){
      let r = ver; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25);
      const b = (ver << 12) | r;
      for (let i = 0; i < 18; i++){ const v = ((b >>> i) & 1) === 1, a = size - 11 + i % 3, c = Math.floor(i / 3); set(a, c, v); set(c, a, v); }
    }

    // 放資料（之字形）
    let k = 0;
    for (let right = size - 1; right >= 1; right -= 2){
      if (right === 6) right = 5;
      for (let v = 0; v < size; v++) for (let j = 0; j < 2; j++){
        const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - v : v;
        if (!fn[y][x] && k < cw.length * 8){ m[y][x] = ((cw[k >>> 3] >>> (7 - (k & 7))) & 1) === 1; k++; }
      }
    }

    const MASKS = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x, y) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
      (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => x * y % 2 + x * y % 3 === 0,
      (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0];
    const applyMask = mk => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fn[y][x] && MASKS[mk](x, y)) m[y][x] = !m[y][x]; };
    const penalty = () => {
      let p = 0, dark = 0;
      const lines = [];
      for (let i = 0; i < size; i++){ lines.push(m[i].map(Number).join("")); lines.push(m.map(r => Number(r[i])).join("")); }
      for (const L of lines){
        (L.match(/0{5,}|1{5,}/g) || []).forEach(s => p += s.length - 2);
        for (const pat of ["10111010000", "00001011101"]){ let i = -1; while ((i = L.indexOf(pat, i + 1)) >= 0) p += 40; }
      }
      for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++){
        const c = m[y][x]; if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) p += 3;
      }
      m.forEach(r => r.forEach(c => dark += c));
      return p + Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10;
    };
    let best = 0, bestP = Infinity;
    for (let mk = 0; mk < 8; mk++){
      applyMask(mk); drawFormat(mk);
      const p = penalty(); if (p < bestP){ bestP = p; best = mk; }
      applyMask(mk);  // 還原
    }
    applyMask(best); drawFormat(best);
    return m;
  }

  function svg(text, quiet = 4){
    const m = encode(text), n = m.length + quiet * 2;
    let d = "";
    m.forEach((row, y) => row.forEach((c, x) => { if (c) d += `M${x + quiet} ${y + quiet}h1v1h-1z`; }));
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
  }
  return {encode, svg};
})();
if (typeof module !== "undefined") module.exports = QR;
