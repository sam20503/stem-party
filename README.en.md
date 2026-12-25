# Stem Party (猜歌派對)

[繁體中文](README.md) | [简体中文](README.zh-CN.md) | **English** | [日本語](README.ja.md) | [Français](README.fr.md) | [Español](README.es.md)

A guess-the-song party game. An AI model splits a song into four stems: **🥁 drums, 🎸 bass, 🎹 accompaniment, 🎤 vocals**. The host adds them back one at a time, and players race to name the song first. The host gives points to whoever guesses right, and the game ends with an awards ceremony.

- Find songs by name (30-second iTunes previews), or upload your own audio files to play full songs
- Stem separation runs entirely on your own computer: no cloud, no fees, and your audio is never uploaded anywhere
- Scoreboard, review of past rounds, an awards podium (1st, 2nd and 3rd place plus special awards), and a portrait layout for phones
- The interface comes in 6 languages: Traditional Chinese, Simplified Chinese, English, Japanese, French and Spanish (switch in the top-right corner)

| Pick songs | Guess |
|---|---|
| ![Pick songs](docs/home.en.png) | ![Guess](docs/stage.en.png) |
| **Reveal** | **Awards** |
| ![Reveal](docs/reveal.en.png) | ![Awards](docs/awards.en.png) |

<sub>Album artwork is hidden in the screenshots.</sub>

## The online demo is intentionally different from this repo

If you don't want to install anything, try **https://party.runningmumu.com** first. It's a demo the author runs on their own computer, and it **deliberately differs** from the code here:

| | GitHub version (install it yourself) | Online demo |
|---|---|---|
| Songs | iTunes 30-second previews + your own audio files | iTunes 30-second previews only |
| Deleting songs / clearing the library | Yes | No |
| Song library | Yours alone | Shared by all visitors — you'll see songs others added |
| Availability | Any time | Only while the author's computer is on, and it may go away at any time |

Uploads are off so strangers can't upload copyrighted audio; deleting is off so nobody can wipe the shared library. The demo's code isn't in this repo. For full songs and your own library, install it as described below.

## Requirements

Stem separation uses the open-source AI model [Demucs](https://github.com/facebookresearch/demucs) (htdemucs). It **runs on your own computer** and does not call any cloud AI service.

- Install **Python 3.10+** and **ffmpeg** first
  - macOS: `brew install python ffmpeg` (`brew install uv` is also recommended for faster installs)
  - Windows: `winget install Python.Python.3.12` and `winget install ffmpeg`
  - Linux: install `python3`, `python3-venv` and `ffmpeg` with your package manager
- The first launch downloads about **1 GB** of runtime and model files (PyTorch + Demucs). After that, nothing more is downloaded.
- Separation speed:
  - **Apple silicon (M series) or an NVIDIA GPU**: about **10–30 seconds** per song
  - **CPU only**: slower. CPU speed has not been measured; "about 1–3 minutes per song" is an estimate.
  - The app picks the device automatically, so there is nothing to configure.

## Getting started

- **macOS**: double-click `start.command` in Finder. If macOS blocks it the first time, right-click it and choose "Open".
- **Windows**: double-click `start.bat`.
- **Linux**: run `./start.command` in a terminal.

The app opens http://127.0.0.1:8765/ in your browser. Keep the terminal window open, because closing it stops the server. The server only accepts connections from this computer, so other devices on your network cannot reach it.

## Not technical? Let an AI install it

If you use an AI assistant that can operate your computer (Claude Code, Codex, Cursor, etc.), paste this whole block into it:

```text
Please install and start "Stem Party" on this computer: https://github.com/sam20503/stem-party

1. Detect my operating system (macOS / Windows / Linux) and explain in plain language what you are about to do.
2. Check for git, Python 3.10+ and ffmpeg. If anything is missing, tell me what you need to install and how,
   and install it only after I agree (Homebrew on macOS, winget on Windows, the system package manager on Linux).
3. Clone the repository into a folder named stem-party inside my Documents folder.
4. Start it: run ./start.command on macOS/Linux, or start.bat on Windows.
   The first run downloads about 1 GB of runtime and AI model files, so run it in the background and tell me roughly how long to wait.
5. Once the server is up, open http://127.0.0.1:8765/ and tell me how to start it again myself next time
   (which file to double-click, and that the terminal window must stay open).
6. If something fails, read the error and try to fix it yourself first; if you can't, tell me in plain language where it got stuck.
Do not upload any music files from my computer, and do not change anything outside this folder (apart from installing required software).
```

## How to play

The home screen walks you through three steps:

1. **Pick songs**
   - **Search**: type a song or artist, press ▶ to preview, then "＋ Add". You get Apple's **30-second iTunes preview**, which is usually the chorus. The iTunes store follows the interface language (English = US, 日本語 = Japan, Français = France, Español = Spain, 繁體中文 = Taiwan, 简体中文 = China). Only your search text is sent to iTunes. Songs you have already added are left out of later search results.
   - **Upload**: to play full songs, drag your own audio files in. Each round uses a 60-second clip. The title and artist come from the file's tags; if the file has no tags, they come from a file name in the form `Artist - Title.mp3`.
   - Hover over a song card to see its toolbar: ▶ preview, ✏️ rename, ⏱ change the start point, 🔤 look up the Chinese title, 🗑 delete.
   - "More tools": look up Chinese titles for English-named Chinese songs in bulk (matched by song length in the iTunes Taiwan store), mark every song as not played, or clear the library.
2. **Add players**: type a name and press Enter. You can skip this step if you don't want to keep score.
3. **Play**: the round starts with drums only → if nobody guesses, press "➕ Add a track" → click a player's name when they guess right (+1) → "🎉 Reveal" → "Next song".
   "❓ How to play" (top right) opens a cheat sheet for the host. Click a stem on the left that is already playing to mute just that stem.

| Key | Action |
|---|---|
| → / ← | Add a track / remove a track (after the reveal you can step back one track at a time) |
| Enter | Reveal the answer; when the answer card is open, go to the next song |
| 1–9 | Mark player N as correct (press again to undo) |
| N / B | Next / previous song |
| Space | Pause / resume |
| G | Awards ceremony |
| R | Restart the current clip |
| F | Fullscreen |
| Esc | Close the answer card / back to the menu |
| ? | Host cheat sheet |

**Scoring**: each round records who guessed right and at which track. Players are ranked by correct guesses; ties go to whoever guessed earlier on average. Special awards: Golden Ear (most songs named from the drums alone), Hardest song, and Sing-along (the song most people got). Scores are saved in the browser and survive a page reload.

## Answer on phones

Players can answer on their own phones and score automatically, so the host doesn't have to tap names.

1. Start with `--lan`: `./start.command --lan` on macOS/Linux, `start.bat --lan` on Windows. Phones and the computer must be on the same Wi-Fi.
2. In step 2 (Add players), press "Open a room". A QR code and a 4-character room code appear. During the game, the "📱 code" button at the top right shows the QR code full screen.
3. Players scan it, type a name and join; they appear in the player list automatically.
4. For each song, phones show a few titles (the right one plus other songs from your list). A tap shows right or wrong immediately. Correct answers score automatically, with the track number at that moment; a wrong pick locks that player out for the song. The host can still tap names to add or remove points.

- Choices come from your song list, so you need at least 2 songs for choices to appear.
- With `--lan`, anyone on the same network can reach the tool (including upload and delete). Only use it at home or on a network you trust.
- Rooms live in memory only; after a server restart, open a new room. No accounts and no cloud services are involved.

## Share a results card

When the awards ceremony is over, press "📸 Share results card" to make a 1080×1920 portrait image (Instagram Story size) with the top players and their scores.
Phones open the share sheet directly; computers download a PNG.

## Why not Spotify or Apple Music?

Both services only play full songs through their official players, which are DRM-protected. A web page cannot get the raw audio, so it cannot separate the stems. Spotify has also stopped giving preview URLs to new apps since late 2024. The only audio that can be separated is the 30-second iTunes previews and your own files.

## Files

- `server.py`: local server (bound to 127.0.0.1 only; `--lan` lets phones on your network connect) and the separation queue
- `web/index.html`: the three-step home screen, the game stage and the awards screen (no frontend dependencies)
- `web/i18n.js`: the six interface languages. Add `?lang=en` (or `zh-TW`, `zh-CN`, `ja`, `fr`, `es`) to the URL to pick one directly
- `rooms.py`: rooms for answering on phones (kept in memory)
- `web/play.html`: the players' phone page
- `web/room.js`, `web/qr.js`, `web/card.js`, `web/i18n-room.js`: the host's room and QR code, the results card, and the six languages for both
- `start.command` / `start.bat` / `requirements.txt`: launchers and installation
- `demo/`: scripts for screenshots and a showcase video (optional; needs Node.js and Playwright's Chromium)
- `docs/`: screenshots for this README
- `songs/`: created when you run the app. It holds your audio files and stems, and it is **not under version control**.

## Disclaimer

- This project is for **personal, private, non-commercial** entertainment only. It is provided "as is", without warranty of any kind, express or implied. The author is not liable for any loss or dispute arising from its use.
- This project **contains no music**. Copyright in any songs you upload or download, in the stems separated from them, and in any screen recordings or videos you make belongs to the original rights holders. You alone are responsible for deciding whether you have the right to use them.
- Separated stems are derivative works of the original recordings. Using them at a private party is up to you, but **do not publicly distribute, upload or livestream them, or use them commercially**.
- Search uses Apple's public iTunes Search API. Under Apple's terms, previews are for promotional use only. Please follow [Apple's terms](https://performance-partners.apple.com/search-api) and respect the limit of about 20 requests per minute.
- This project is **not affiliated with, endorsed by or sponsored by** Apple, Spotify, Meta (the developer of Demucs), or any record label or artist. All trademarks belong to their respective owners.

## Copyright and license

Copyright © 2026 sam20503

The code is released under the [MIT License](LICENSE). You may use, modify, distribute and use it commercially, as long as you keep the copyright notice and license text. The MIT License covers this project's code only, not any music.

Third-party software, each under its own license. These packages are downloaded at install time and are not included in this repository.

- [Demucs](https://github.com/facebookresearch/demucs): MIT License, including the pretrained htdemucs model
- [PyTorch](https://pytorch.org/): BSD-style License
- [NumPy](https://numpy.org/) and [soundfile](https://github.com/bastibe/python-soundfile): BSD License
- [FFmpeg](https://ffmpeg.org/): LGPL / GPL (installed by the user)
