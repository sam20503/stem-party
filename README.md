# 猜歌派對 Stem Party

**繁體中文** | [简体中文](README.zh-CN.md) | [English](README.en.md) | [日本語](README.ja.md) | [Français](README.fr.md) | [Español](README.es.md)

把一首歌用 AI 拆成 **🥁 鼓／🎸 貝斯／🎹 伴奏／🎤 主唱** 四軌，派對上一軌一軌放出來，看誰最早猜到歌名。
主持人點名加分，最後還有頒獎典禮。

- 打歌名就能找歌（iTunes 30 秒試聽片段），也可以上傳自己的音檔玩整首
- 拆軌全部在你自己的電腦上跑，不用雲端、不用付費、音檔不會上傳到任何地方
- 計分板、上一題／下一題回顧、頒獎台（冠亞季軍＋特別獎）、手機直式版面
- 介面有 6 種語言：繁體中文、简体中文、English、日本語、Français、Español（右上角切換）

| 選歌 | 猜歌 |
|---|---|
| ![選歌](docs/home.png) | ![猜歌](docs/stage.png) |
| **公布答案** | **頒獎典禮** |
| ![公布答案](docs/reveal.png) | ![頒獎典禮](docs/awards.png) |

<sub>截圖中的專輯封面已遮蔽。</sub>

## 需要什麼

拆軌用的是開源 AI 模型 [Demucs](https://github.com/facebookresearch/demucs)（htdemucs），
**在你自己的電腦上運算**，不會呼叫任何雲端 AI 服務。

- 先安裝 **Python 3.10 以上** 和 **ffmpeg**
  - macOS：`brew install python ffmpeg`（建議再裝 `brew install uv`，安裝比較快）
  - Windows：`winget install Python.Python.3.12` 和 `winget install ffmpeg`
  - Linux：用套件管理員安裝 `python3`、`python3-venv`、`ffmpeg`
- 第一次啟動會下載約 **1 GB** 的環境和模型（PyTorch＋Demucs），之後就不用再下載
- 拆軌速度：
  - **Apple 晶片（M 系列）或 NVIDIA 顯卡**：一首約 **10–30 秒**
  - **只有一般 CPU**：會比較慢。CPU 的實際速度沒有測過，「一首約 1–3 分鐘」是估計值
  - 程式會自動判斷用哪一種，不用設定

## 啟動

- **macOS**：在 Finder 雙擊 `start.command`（第一次若被擋，按右鍵 →「打開」）
- **Windows**：雙擊 `start.bat`
- **Linux**：在終端機執行 `./start.command`

會自動打開 http://127.0.0.1:8765/ 。啟動用的終端機視窗不要關，關掉伺服器就停了。
伺服器只接受這台電腦連線，同一個網路的其他裝置連不到。

## 不會裝？讓 AI 幫你

如果你有 Claude Code、Codex、Cursor 這類能操作電腦的 AI 助手，把下面整段複製貼給它就好：

```text
請幫我在這台電腦安裝並啟動「猜歌派對」：https://github.com/sam20503/stem-party

1. 先判斷我的作業系統（macOS／Windows／Linux），用一般使用者能懂的話跟我說你接下來要做什麼。
2. 檢查有沒有 git、Python 3.10 以上、ffmpeg。缺哪個就告訴我要裝什麼、怎麼裝，經過我同意再安裝
   （macOS 用 Homebrew，Windows 用 winget，Linux 用系統的套件管理員）。
3. 把儲存庫 clone 到我的「文件」資料夾底下的 stem-party。
4. 啟動它：macOS／Linux 執行 ./start.command，Windows 執行 start.bat。
   第一次會下載約 1 GB 的環境和 AI 模型，請在背景執行，並告訴我大概要等多久。
5. 看到伺服器啟動後，打開 http://127.0.0.1:8765/ ，告訴我下次要怎麼自己再打開它
   （雙擊哪個檔案、終端機視窗不能關）。
6. 如果中途出錯，先自己讀錯誤訊息試著修；修不好就用白話告訴我卡在哪裡。
不要上傳我電腦裡的任何音樂檔，也不要改動這個資料夾以外的東西（安裝必要軟體除外）。
```

## 怎麼玩

首頁分三步，照著按就好：

1. **選歌**
   - **搜尋**：打歌名或歌手 → 按「▶」試聽 → 「＋ 加入」。抓的是 iTunes 的 **30 秒試聽片段**（通常是副歌）。搜尋的商店跟著介面語言走（繁中＝台灣、简中＝中國、English＝美國、日本語＝日本、Français＝法國、Español＝西班牙）。
     只會把你打的搜尋字送給 iTunes。已經加過的歌，下次搜尋就不會再列出來。
   - **上傳**：想玩整首就把自己的音檔拖進來（每題切 60 秒）。歌名／歌手從檔案標籤帶入，沒有就用檔名（`歌手 - 歌名.mp3`）。
   - 歌卡滑過去有工具列：▶ 試聽、✏️ 改名、⏱ 改起點、🔤 查中文歌名、🗑 刪除。
   - 「更多工具」：英文歌名一次改回中文（到 iTunes 台灣區比對歌曲長度）、全部改回沒玩過、清空曲庫。
2. **加玩家**：輸入名字按 Enter。不記分可以跳過。
3. **開始玩**：一開始只放鼓 → 沒人猜到就按「➕ 再加一軌」→ 猜對的人點他的名字 +1 → 「🎉 公布答案」→「下一題」。
   右上「❓ 怎麼玩」是主持人小抄；點左邊已經放出來的軌，可以單獨靜音那一軌。

| 按鍵 | 動作 |
|---|---|
| → ／ ← | 再加一軌／少一軌（公布後也能一軌一軌退回去回味） |
| Enter | 公布答案；答案卡開著時＝下一題 |
| 1–9 | 第幾位玩家猜對（再按一次取消） |
| N ／ B | 下一題／上一題 |
| 空白 | 暫停／繼續 |
| G | 頒獎典禮 |
| R | 這題從頭播 |
| F | 全螢幕 |
| Esc | 收起答案卡／回選單 |
| ? | 主持人小抄 |

**計分**：每題記下誰猜對、在第幾軌猜到。排名先比猜對題數，同分再比平均在第幾軌猜到（越早越前面）。
特別獎：神耳獎（只聽鼓就猜對最多次）、最難的一題、全場大合唱。分數存在瀏覽器裡，重新整理不會不見。

## 為什麼不能直接接 Spotify／Apple Music

兩家都只讓官方播放器播放完整歌曲（有 DRM 加密），網頁拿不到原始音訊，就沒辦法拆軌；
Spotify 從 2024 年底起也不再提供新 app 試聽連結。能拆軌的只有 iTunes 的 30 秒試聽片段和你自己的音檔。

## 檔案

- `server.py`：本機伺服器（只綁 127.0.0.1）＋拆軌佇列
- `web/index.html`：三步驟首頁＋舞台＋頒獎（不需要其他前端套件）
- `web/i18n.js`：介面的 6 種語言。網址加 `?lang=en` 之類可以直接指定語言
- `docs/`：README 用的截圖
- `start.command`／`start.bat`／`requirements.txt`：啟動與安裝
- `demo/`：截圖與錄展示影片用的腳本（選用，需要 Node.js 與 Playwright 的 Chromium）
- `songs/`：執行後才會產生，放你的音檔與分軌，**不在版本控制裡**

## 免責聲明

- 本專案僅供**個人、私人、非商業**的娛樂用途，按「現狀」提供，不附任何明示或默示的保證；
  使用本軟體造成的任何損失或爭議，作者不負任何責任。
- 本專案**不包含任何音樂**。你上傳或下載的歌曲、拆出來的分軌、以及錄下的畫面與影片，
  著作權都屬於原權利人。是否有權使用，由使用者自行判斷並承擔責任。
- 拆出來的分軌屬於原曲的衍生物：自己在私人聚會玩可以，**請勿公開散布、上傳、直播或用於商業活動**。
- 搜尋功能使用 Apple 公開的 iTunes Search API。依 Apple 條款，試聽片段僅供推廣用途，
  請遵守 [Apple 的使用條款](https://performance-partners.apple.com/search-api)，並注意每分鐘約 20 次的查詢限制。
- 本專案與 Apple、Spotify、Meta（Demucs 開發者）或任何唱片公司、歌手**沒有任何關係**，
  也沒有得到他們的認可或贊助。文中提到的商標屬於各自的權利人。

## 版權與授權

Copyright © 2026 sam20503

程式碼以 [MIT 授權](LICENSE) 釋出：可以自由使用、修改、散布、商用，只要保留版權聲明與授權文字。
MIT 授權只涵蓋本專案的程式碼，不涵蓋任何音樂內容。

使用到的第三方軟體（各自依其授權，安裝時才下載，不包含在本專案內）：

- [Demucs](https://github.com/facebookresearch/demucs)：MIT License（含 htdemucs 預訓練模型）
- [PyTorch](https://pytorch.org/)：BSD-style License
- [NumPy](https://numpy.org/)、[soundfile](https://github.com/bastibe/python-soundfile)：BSD License
- [FFmpeg](https://ffmpeg.org/)：LGPL／GPL（由使用者自行安裝）
