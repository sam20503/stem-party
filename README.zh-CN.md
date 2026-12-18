# 猜歌派对 Stem Party

[繁體中文](README.md) | **简体中文** | [English](README.en.md) | [日本語](README.ja.md) | [Français](README.fr.md) | [Español](README.es.md)

用 AI 把一首歌拆成 **🥁 鼓／🎸 贝斯／🎹 伴奏／🎤 主唱** 四轨，派对上一轨一轨放出来，看谁最早猜出歌名。
主持人点名加分，最后还有颁奖典礼。

- 输入歌名就能找歌（iTunes 30 秒试听片段），也可以上传自己的音频玩整首
- 拆轨全部在你自己的电脑上运行，不用云端、不用付费、音频不会上传到任何地方
- 计分板、上一题／下一题回顾、颁奖台（冠亚季军＋特别奖）、手机竖屏版面
- 界面有 6 种语言：繁體中文、简体中文、English、日本語、Français、Español（右上角切换）

| 选歌 | 猜歌 |
|---|---|
| ![选歌](docs/home.png) | ![猜歌](docs/stage.png) |
| **公布答案** | **颁奖典礼** |
| ![公布答案](docs/reveal.png) | ![颁奖典礼](docs/awards.png) |

<sub>截图为繁体中文界面，专辑封面已遮蔽。</sub>

## 需要什么

拆轨用的是开源 AI 模型 [Demucs](https://github.com/facebookresearch/demucs)（htdemucs），
**在你自己的电脑上运算**，不会调用任何云端 AI 服务。

- 先安装 **Python 3.10 以上** 和 **ffmpeg**
  - macOS：`brew install python ffmpeg`（建议再装 `brew install uv`，安装更快）
  - Windows：`winget install Python.Python.3.12` 和 `winget install ffmpeg`
  - Linux：用包管理器安装 `python3`、`python3-venv`、`ffmpeg`
- 第一次启动会下载约 **1 GB** 的环境和模型（PyTorch＋Demucs），之后不用再下载
- 拆轨速度：
  - **Apple 芯片（M 系列）或 NVIDIA 显卡**：一首约 **10–30 秒**
  - **只有普通 CPU**：会比较慢。CPU 的实际速度没有测过，「一首约 1–3 分钟」是估计值
  - 程序会自动判断用哪一种，不用设置

## 启动

- **macOS**：在 Finder 双击 `start.command`（第一次如果被拦，右键 →「打开」）
- **Windows**：双击 `start.bat`
- **Linux**：在终端执行 `./start.command`

会自动打开 http://127.0.0.1:8765/ 。启动用的终端窗口不要关，关掉服务器就停了。
服务器只接受本机连接，同一网络的其他设备连不上。

## 不会装？让 AI 帮你

如果你有 Claude Code、Codex、Cursor 这类能操作电脑的 AI 助手，把下面整段复制给它就行：

```text
请帮我在这台电脑上安装并启动「猜歌派对」：https://github.com/sam20503/stem-party

1. 先判断我的操作系统（macOS／Windows／Linux），用普通人能懂的话告诉我你接下来要做什么。
2. 检查有没有 git、Python 3.10 以上、ffmpeg。缺哪个就告诉我要装什么、怎么装，经过我同意再安装
   （macOS 用 Homebrew，Windows 用 winget，Linux 用系统的包管理器）。
3. 把仓库 clone 到我的「文档」文件夹下的 stem-party。
4. 启动它：macOS／Linux 执行 ./start.command，Windows 执行 start.bat。
   第一次会下载约 1 GB 的环境和 AI 模型，请在后台运行，并告诉我大概要等多久。
5. 服务器启动后，打开 http://127.0.0.1:8765/ ，告诉我下次怎么自己再打开它
   （双击哪个文件、终端窗口不能关）。
6. 如果中途出错，先自己读错误信息尝试修复；修不好就用大白话告诉我卡在哪里。
不要上传我电脑里的任何音乐文件，也不要改动这个文件夹以外的东西（安装必要软件除外）。
```

## 怎么玩

首页分三步，照着点就行：

1. **选歌**
   - **搜索**：输入歌名或歌手 → 点「▶」试听 →「＋ 加入」。抓的是 iTunes 的 **30 秒试听片段**（通常是副歌）。搜索的商店跟着界面语言走（繁中＝台湾、简中＝中国、English＝美国、日本語＝日本、Français＝法国、Español＝西班牙）。
     只会把你输入的搜索词发给 iTunes。已经加过的歌，下次搜索不会再列出来。
   - **上传**：想玩整首就把自己的音频拖进来（每题截取 60 秒）。歌名／歌手从文件标签读取，没有就用文件名（`歌手 - 歌名.mp3`）。
   - 鼠标移到歌卡上会出现工具栏：▶ 试听、✏️ 改名、⏱ 改起点、🔤 查中文歌名、🗑 删除。
   - 「更多工具」：英文歌名一键改回中文（到 iTunes 台湾区比对歌曲长度）、全部改回没玩过、清空曲库。
2. **加玩家**：输入名字按 Enter。不计分可以跳过。
3. **开始玩**：一开始只放鼓 → 没人猜到就点「➕ 再加一轨」→ 猜对的人点他的名字 +1 →「🎉 公布答案」→「下一题」。
   右上「❓ 怎么玩」是主持人小抄；点左边已经放出来的轨，可以单独静音那一轨。

| 按键 | 动作 |
|---|---|
| → ／ ← | 再加一轨／少一轨（公布后也能一轨一轨退回去回味） |
| Enter | 公布答案；答案卡打开时＝下一题 |
| 1–9 | 第几位玩家猜对（再按一次取消） |
| N ／ B | 下一题／上一题 |
| 空格 | 暂停／继续 |
| G | 颁奖典礼 |
| R | 这题从头播放 |
| F | 全屏 |
| Esc | 收起答案卡／回菜单 |
| ? | 主持人小抄 |

**计分**：每题记录谁猜对、在第几轨猜到。排名先比猜对题数，同分再比平均在第几轨猜到（越早越靠前）。
特别奖：神耳奖（只听鼓就猜对最多次）、最难的一题、全场大合唱。分数存在浏览器里，刷新不会丢。

## 为什么不能直接接 Spotify／Apple Music

两家都只允许官方播放器播放完整歌曲（有 DRM 加密），网页拿不到原始音频，就没办法拆轨；
Spotify 从 2024 年底起也不再给新应用提供试听链接。能拆轨的只有 iTunes 的 30 秒试听片段和你自己的音频。

## 文件

- `server.py`：本地服务器（只绑定 127.0.0.1）＋拆轨队列
- `web/index.html`：三步骤首页＋舞台＋颁奖（不需要其他前端库）
- `web/i18n.js`：界面的 6 种语言。网址加 `?lang=zh-CN` 之类可以直接指定语言
- `docs/`：README 用的截图
- `start.command`／`start.bat`／`requirements.txt`：启动与安装
- `demo/`：截图与录制展示视频用的脚本（可选，需要 Node.js 与 Playwright 的 Chromium）
- `songs/`：运行后才会生成，存放你的音频与分轨，**不在版本控制中**

## 免责声明

> 本译文仅为方便阅读；如有歧义，以[繁体中文版](README.md)为准。

- 本项目仅供**个人、私人、非商业**的娱乐用途，按「现状」提供，不附任何明示或默示的保证；
  使用本软件造成的任何损失或争议，作者不承担任何责任。
- 本项目**不包含任何音乐**。你上传或下载的歌曲、拆出来的分轨、以及录下的画面与视频，
  著作权都属于原权利人。是否有权使用，由使用者自行判断并承担责任。
- 拆出来的分轨属于原曲的衍生物：自己在私人聚会玩可以，**请勿公开传播、上传、直播或用于商业活动**。
- 搜索功能使用 Apple 公开的 iTunes Search API。依 Apple 条款，试听片段仅供推广用途，
  请遵守 [Apple 的使用条款](https://performance-partners.apple.com/search-api)，并注意每分钟约 20 次的查询限制。
- 本项目与 Apple、Spotify、Meta（Demucs 开发者）或任何唱片公司、歌手**没有任何关系**，
  也没有得到他们的认可或赞助。文中提到的商标属于各自的权利人。

## 版权与许可

Copyright © 2026 sam20503

代码以 [MIT 许可证](LICENSE) 发布：可以自由使用、修改、传播、商用，只要保留版权声明与许可文本。
MIT 许可证只涵盖本项目的代码，不涵盖任何音乐内容。

用到的第三方软件（各自依其许可证，安装时才下载，不包含在本项目内）：

- [Demucs](https://github.com/facebookresearch/demucs)：MIT License（含 htdemucs 预训练模型）
- [PyTorch](https://pytorch.org/)：BSD-style License
- [NumPy](https://numpy.org/)、[soundfile](https://github.com/bastibe/python-soundfile)：BSD License
- [FFmpeg](https://ffmpeg.org/)：LGPL／GPL（由使用者自行安装）
