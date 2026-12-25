#!/usr/bin/env python3
"""猜歌派對 — 本機伺服器

上傳音檔 → Demucs 分成 鼓／貝斯／伴奏／主唱 → 派對頁逐軌播放、按鈕揭曉答案。

  .venv/bin/python server.py            # http://127.0.0.1:8765
  .venv/bin/python server.py --port 9000 --no-open

只綁 127.0.0.1；音檔與分軌都留在本機 songs/ 底下。
"""
from __future__ import annotations

import argparse
import json
import queue
import re
import secrets
import shutil
import subprocess
import sys
import threading
import time
import webbrowser
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

import numpy as np
import soundfile as sf

import rooms

ROOT = Path(__file__).resolve().parent
SONGS = ROOT / "songs"
STEMS = ["drums", "bass", "other", "vocals"]  # 鼓／貝斯／伴奏／主唱（Demucs htdemucs 的四軌）
CLIP_LEN = 60.0  # 每題的片段長度（秒，循環播放）
PEAK_RATE = 100  # 波形資料：每秒幾格
ID_RE = re.compile(r"^[a-z0-9]{6,32}$")
AUDIO_EXT = {".mp3", ".m4a", ".aac", ".wav", ".flac", ".ogg", ".opus", ".aif", ".aiff", ".mp4", ".webm"}

jobs: "queue.Queue[str]" = queue.Queue()
lock = threading.Lock()


# ---------- meta ----------
def meta_path(sid: str) -> Path:
    return SONGS / sid / "meta.json"


def read_meta(sid: str) -> dict:
    return json.loads(meta_path(sid).read_text("utf-8"))


def write_meta(sid: str, **patch) -> dict:
    with lock:
        p = meta_path(sid)
        m = json.loads(p.read_text("utf-8")) if p.exists() else {}
        m.update(patch)
        tmp = p.with_suffix(".tmp")
        tmp.write_text(json.dumps(m, ensure_ascii=False, indent=1), "utf-8")
        tmp.replace(p)
        return m


def list_songs() -> list[dict]:
    out = []
    if not SONGS.exists():
        return out
    for d in SONGS.iterdir():
        if d.is_dir() and meta_path(d.name).exists():
            try:
                out.append(read_meta(d.name))
            except Exception:
                pass
    out.sort(key=lambda m: m.get("created", 0))
    return out


# ---------- audio helpers ----------
def probe_tags(src: Path) -> tuple[str, str, float]:
    try:
        r = subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration:format_tags",
             "-of", "json", str(src)], capture_output=True, text=True, timeout=30)
        fmt = json.loads(r.stdout).get("format", {})
        tags = {k.lower(): v for k, v in (fmt.get("tags") or {}).items()}
        return tags.get("title", ""), tags.get("artist", ""), float(fmt.get("duration", 0) or 0)
    except Exception:
        return "", "", 0.0


def extract_cover(src: Path, dst: Path) -> bool:
    r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-map", "0:v:0",
                        "-frames:v", "1", "-vf", "scale='min(600,iw)':-2", str(dst)],
                       capture_output=True)
    return r.returncode == 0 and dst.exists() and dst.stat().st_size > 0


def sep_dir(sid: str) -> Path:
    return SONGS / sid / "sep" / "htdemucs" / "source"


def per_second_rms(x: np.ndarray, sr: int) -> np.ndarray:
    mono = x.mean(axis=1) if x.ndim == 2 else x
    n = len(mono) // sr
    if n == 0:
        return np.zeros(1)
    return np.sqrt((mono[: n * sr].reshape(n, sr) ** 2).mean(axis=1))


def auto_start(rms: dict[str, np.ndarray], clip: float) -> float:
    """挑一段四軌都有料的 30 秒（通常是副歌附近），讓第一軌就有東西可聽。"""
    n = min(len(v) for v in rms.values())
    win = 30
    last = int(max(0, n - clip))
    if n <= win:
        return 0.0
    best, best_s = -1.0, 0
    norm = {k: (np.percentile(v[:n], 75) or 1e-9) for k, v in rms.items()}
    for s in range(0, max(1, last + 1)):
        score = sum(min(1.0, float(v[s:s + win].mean()) / norm[k]) for k, v in rms.items())
        if score > best + 1e-6:
            best, best_s = score, s
    return float(best_s)


def build_clip(sid: str, start: float | None = None) -> dict:
    """依 start 切出 CLIP_LEN 秒的四軌 mp3＋混音試聽＋波形資料。"""
    d = SONGS / sid
    sd = sep_dir(sid)
    data, srs = {}, {}
    for st in STEMS:
        x, sr = sf.read(str(sd / f"{st}.wav"), dtype="float32", always_2d=True)
        data[st], srs[st] = x, sr
    sr = srs["drums"]
    total = min(len(x) for x in data.values()) / sr
    clip = min(CLIP_LEN, total)
    if start is None:
        start = auto_start({k: per_second_rms(v, sr) for k, v in data.items()}, clip)
    start = float(max(0.0, min(start, max(0.0, total - clip))))

    a, b = int(start * sr), int((start + clip) * sr)
    hop = sr // PEAK_RATE
    peaks = {}
    for st, x in data.items():
        seg = np.abs(x[a:b].mean(axis=1))
        m = len(seg) // hop
        p = seg[: m * hop].reshape(m, hop).max(axis=1)
        peaks[st] = p
    gmax = max(float(p.max()) for p in peaks.values()) or 1.0
    peaks_q = {st: np.clip(np.round(p / gmax * 255), 0, 255).astype(int).tolist() for st, p in peaks.items()}

    cdir = d / "clip"
    if cdir.exists():
        shutil.rmtree(cdir)
    cdir.mkdir()
    for st in STEMS:
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{start:.3f}", "-t", f"{clip:.3f}",
                        "-i", str(sd / f"{st}.wav"), "-c:a", "libmp3lame", "-b:a", "192k",
                        str(cdir / f"{st}.mp3")], check=True)
    src = next(d.glob("source.*"))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{start:.3f}", "-t", f"{clip:.3f}",
                    "-i", str(src), "-vn", "-c:a", "libmp3lame", "-b:a", "160k",
                    str(cdir / "mix.mp3")], check=True)
    (cdir / "peaks.json").write_text(json.dumps({"rate": PEAK_RATE, "len": clip, "stems": peaks_q}), "utf-8")
    return write_meta(sid, start=round(start, 2), clipLen=round(clip, 2), duration=round(total, 2),
                      version=int(time.time() * 1000))


# ---------- worker ----------
def run_demucs(sid: str, device: str) -> tuple[int, str]:
    d = SONGS / sid
    src = next(d.glob("source.*"))
    cmd = [sys.executable, "-m", "demucs", "-n", "htdemucs", "-d", device, "-o", str(d / "sep"), str(src)]
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    tail, buf = [], b""
    assert p.stdout
    while True:
        ch = p.stdout.read(256)
        if not ch:
            break
        buf += ch
        parts = re.split(rb"[\r\n]", buf)
        buf = parts.pop()
        for line in parts:
            s = line.decode("utf-8", "replace").strip()
            if not s:
                continue
            tail = (tail + [s])[-12:]
            m = re.search(r"(\d{1,3})%\|", s)
            if m:
                write_meta(sid, progress=min(99, int(m.group(1))))
    return p.wait(), "\n".join(tail)


_DEVICE: list[str] = []


def best_device() -> str:
    """Apple 晶片用 mps、NVIDIA 顯卡用 cuda，其他用 cpu（較慢，一首約 1–3 分鐘）。"""
    if not _DEVICE:
        try:
            import torch
            _DEVICE.append("cuda" if torch.cuda.is_available() else
                           "mps" if getattr(torch.backends, "mps", None) and torch.backends.mps.is_available() else "cpu")
        except Exception:  # noqa: BLE001
            _DEVICE.append("cpu")
    return _DEVICE[0]


def worker():
    while True:
        sid = jobs.get()
        try:
            dev = best_device()
            write_meta(sid, state="separating", progress=0, device=dev)
            code, log = run_demucs(sid, dev)
            if code != 0 and dev != "cpu":
                write_meta(sid, progress=0, device="cpu", note=f"{dev} 失敗，改用 CPU")
                code, log = run_demucs(sid, "cpu")
            if code != 0:
                write_meta(sid, state="error", error=log[-800:])
                continue
            write_meta(sid, state="clipping", progress=100)
            build_clip(sid, None)
            write_meta(sid, state="ready", error=None)
        except Exception as e:  # noqa: BLE001
            write_meta(sid, state="error", error=f"{type(e).__name__}: {e}")
        finally:
            jobs.task_done()


def resume_pending():
    for m in list_songs():
        if m.get("state") in ("queued", "separating", "clipping"):
            sd = sep_dir(m["id"])
            if all((sd / f"{st}.wav").exists() for st in STEMS):
                try:
                    build_clip(m["id"], m.get("start"))
                    write_meta(m["id"], state="ready")
                    continue
                except Exception:
                    pass
            write_meta(m["id"], state="queued", progress=0)
            jobs.put(m["id"])


# ---------- 中文歌名校對（iTunes 台灣區） ----------
# 下載來的檔案常是英文／拼音標籤（Jolin Tsai - Dao Dai），iTunes 台灣區用這些名字也查得到，
# 回傳的是台灣上架的中文名（JOLIN蔡依林 / 倒帶）。候選用「歌曲長度」驗證，避免抓到同歌手的別首。
import urllib.error
import urllib.parse
import urllib.request

CJK = re.compile(r"[\u3400-\u9fff]")
VERSION_NOTE = re.compile(r"\s*[\(\[（【][^\)\]）】]*(remaster|live|version|edit|mix|bonus|演唱會|版|劇|片頭|片尾|插曲|主題曲|電影|電視)[^\)\]）】]*[\)\]）】]\s*$", re.I)
_last_call = [0.0]
lookup_state = {"state": "idle", "done": 0, "total": 0, "results": []}


def store(c: str | None) -> str:
    """iTunes 商店國家代碼（介面語言決定，預設台灣）。"""
    c = (c or "").strip().upper()
    return c if re.fullmatch(r"[A-Z]{2}", c) else "TW"


def itunes(term: str, limit: int = 25, country: str = "TW") -> list[dict]:
    if not term.strip():
        return []
    q = urllib.parse.urlencode({"term": term, "country": country, "media": "music", "entity": "song", "limit": limit})
    for attempt in range(3):
        wait = 1.2 - (time.time() - _last_call[0])  # iTunes 搜尋約每分鐘 20 次，慢慢問
        if wait > 0:
            time.sleep(wait)
        _last_call[0] = time.time()
        try:
            req = urllib.request.Request("https://itunes.apple.com/search?" + q, headers={"User-Agent": "stem-party/1.0"})
            with urllib.request.urlopen(req, timeout=12) as r:
                return json.load(r).get("results", [])
        except urllib.error.HTTPError as e:
            if e.code in (403, 429) and attempt < 2:
                time.sleep(15 * (attempt + 1))
                continue
            raise
    return []


# ---------- 用歌名找歌：抓 iTunes 30 秒試聽片段 ----------
APPLE_HOST = re.compile(r"^https://[a-z0-9.-]+\.(apple|mzstatic)\.com/")


def itunes_card(r: dict) -> dict:
    art = (r.get("artworkUrl100") or "").replace("100x100bb", "600x600bb")
    return {"trackId": r.get("trackId"), "title": r.get("trackName") or "", "artist": r.get("artistName") or "",
            "album": r.get("collectionName") or "", "dur": round((r.get("trackTimeMillis") or 0) / 1000),
            "art": (r.get("artworkUrl100") or "").replace("100x100bb", "200x200bb"), "artBig": art,
            "preview": r.get("previewUrl") or ""}


def itunes_search(q: str, country: str = "TW") -> list[dict]:
    out, seen = [], set()
    for r in itunes(q, 200, country):  # iTunes 一次最多 200 筆
        c = itunes_card(r)
        key = (c["title"], c["artist"])
        if c["preview"] and key not in seen:
            seen.add(key); out.append(c)
    return out


def fetch(url: str, limit: int = 20 * 1024 * 1024) -> bytes:
    if not APPLE_HOST.match(url):
        raise ValueError("只接受 Apple 的網址")
    req = urllib.request.Request(url, headers={"User-Agent": "stem-party/1.0"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read(limit)


def add_from_itunes(track_id: int, country: str = "TW") -> dict:
    for m in list_songs():  # 同一首不重複加
        if m.get("itunesId") == track_id:
            return m
    q = urllib.parse.urlencode({"id": track_id, "country": country})
    req = urllib.request.Request("https://itunes.apple.com/lookup?" + q, headers={"User-Agent": "stem-party/1.0"})
    with urllib.request.urlopen(req, timeout=12) as r:
        res = json.load(r).get("results", [])
    if not res or not res[0].get("previewUrl"):
        raise ValueError("這首沒有試聽片段")
    c = itunes_card(res[0])
    sid = secrets.token_hex(6)
    d = SONGS / sid
    d.mkdir(parents=True)
    (d / "source.m4a").write_bytes(fetch(c["preview"]))
    cover = False
    if c["artBig"]:
        try:
            (d / "cover.jpg").write_bytes(fetch(c["artBig"], 5 * 1024 * 1024)); cover = True
        except Exception:  # noqa: BLE001
            pass
    _, _, dur = probe_tags(d / "source.m4a")
    m = write_meta(sid, id=sid, filename=f"{c['artist']} - {c['title']}（iTunes 試聽）", title=c["title"],
                   artist=c["artist"], duration=round(dur, 2), cover=cover, state="queued", progress=0,
                   created=time.time(), start=None, version=0, itunesId=track_id, source="itunes-preview")
    jobs.put(sid)
    return m


def letters(s: str) -> str:
    return re.sub(r"[^a-z0-9]", "", (s or "").lower())


def clean_title(t: str) -> str:
    t = re.sub(r"^\s*\d+[\.\-\s]+", "", t or "")
    if " - " in t:  # The Greatest Mandopop Hits - Heartbeat → Heartbeat
        t = t.split(" - ")[-1]
    return t.strip()


def artist_related(orig: str, cand: str) -> bool:
    lo, lc = letters(orig), letters(cand)
    if lo and lc and (lo in lc or lc in lo):
        return True
    for part in re.split(r"[/,&、，]| feat\.? ", orig or ""):
        p = part.strip()
        if CJK.search(p) and len(p) >= 2 and (p in cand or cand in p):
            return True
        if letters(p) and len(letters(p)) >= 3 and letters(p) in lc:
            return True
    return False


def lookup_song(m: dict) -> list[dict]:
    title, artist, dur = m.get("title") or "", m.get("artist") or "", float(m.get("duration") or 0)
    t = clean_title(title)
    t_bare = VERSION_NOTE.sub("", re.sub(r"\s*\((?!feat)[^)]*\)\s*$", "", t)).strip() or t
    pools: list[tuple[str, list[dict]]] = [("both", itunes(f"{artist} {t}"))]
    dominant: set[int] = set()

    def score_all():
        seen, out = set(), []
        for src, res in pools:
            for rank, r in enumerate(res):
                key = r.get("trackId")
                if key in seen or "trackName" not in r:
                    continue
                seen.add(key)
                cd = (r.get("trackTimeMillis") or 0) / 1000
                delta = abs(cd - dur) if dur and cd else 99
                name, ca = r["trackName"], r.get("artistName", "")
                art_ok = artist_related(artist, ca) or r.get("artistId") in dominant
                sc = (4 if delta <= 1.5 else 3 if delta <= 3.5 else 1 if delta <= 8 else 0)
                sc += 2 if art_ok else 0
                # 搜尋排序本身是文字相關度：同時用歌手＋歌名查到的前幾名最可信；只靠歌手名撈到的只剩長度證據
                if src == "both":
                    sc += 2 if rank == 0 else 1 if rank <= 2 else 0
                elif src == "title":
                    sc += 1 if rank == 0 else 0
                elif src == "artist":
                    sc -= 1
                if letters(t_bare) and letters(t_bare) == letters(VERSION_NOTE.sub("", name)):
                    sc += 2
                if re.search(r"live|演唱會|remix|伴奏|instrumental|karaoke", name, re.I) and not re.search(r"live|remix", title, re.I):
                    sc -= 2
                high = delta <= 3.5 and (art_ok or (src == "both" and rank == 0 and delta <= 1.5))
                out.append({"title": VERSION_NOTE.sub("", name).strip() or name, "rawTitle": name, "artist": ca,
                            "album": r.get("collectionName", ""), "dur": round(cd), "delta": round(delta, 1),
                            "score": sc, "conf": "high" if high else "low",
                            "art": (r.get("artworkUrl100") or "")})
        out.sort(key=lambda c: (c["conf"] != "high", -c["score"], c["delta"]))
        return out

    cands = score_all()
    if not cands or cands[0]["conf"] != "high":
        pools.append(("title", itunes(t_bare)))
        cands = score_all()
    if (not cands or cands[0]["conf"] != "high") and artist and not CJK.search(artist):
        res = itunes(artist, 50)
        ids = [r.get("artistId") for r in res if r.get("artistId")]
        if ids:
            top = max(set(ids), key=ids.count)
            if ids.count(top) >= max(3, len(ids) // 3):
                dominant.add(top)
        pools.append(("artist", res))
        cands = score_all()
    # 同名同歌手的重複上架只留一筆
    uniq, keys = [], set()
    for c in cands:
        k = (c["title"], c["artist"])
        if k not in keys:
            keys.add(k)
            uniq.append(c)
    return uniq[:5]


def needs_check(m: dict) -> bool:
    return True  # 全部都校對：中文的也可能是簡體或歌手名不完整，結果一樣的前端會歸到「已正確」


def lookup_all_job(ids: list[str]):
    lookup_state.update(state="running", done=0, total=len(ids), results=[], error=None)
    for sid in ids:
        try:
            m = read_meta(sid)
            cands = lookup_song(m)
            err = None
        except Exception as e:  # noqa: BLE001
            cands, err = [], f"{type(e).__name__}: {e}"
        lookup_state["results"].append({"id": sid, "title": m.get("title"), "artist": m.get("artist"),
                                         "duration": m.get("duration"), "candidates": cands, "error": err})
        lookup_state["done"] += 1
    lookup_state["state"] = "done"


# ---------- http ----------
class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(ROOT / "web"), **kw)

    def end_headers(self):  # 頁面本身不快取，改版後重新整理就生效
        if urlparse(self.path).path in ("/", "/index.html", "/i18n.js", "/play.html", "/room.js",
                                        "/card.js", "/qr.js", "/i18n-room.js"):
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, fmt, *args):  # 安靜一點
        if "/api/" in str(args[0] if args else ""):
            return
        super().log_message(fmt, *args)

    def send_json(self, obj, code=200):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def read_body(self, limit=400 * 1024 * 1024) -> bytes:
        n = int(self.headers.get("Content-Length") or 0)
        if n <= 0 or n > limit:
            raise ValueError("檔案大小不對（上限 400 MB）")
        return self.rfile.read(n)

    def room_api(self, method):
        """手機搶答房間的 API（rooms.py）；不是房間路徑就回 False。"""
        u = urlparse(self.path)
        if not u.path.startswith("/api/room"):
            return False
        try:
            body = json.loads(self.read_body(16 * 1024) or b"{}") if method == "POST" else {}
            res = rooms.handle(method, u.path, parse_qs(u.query), body if isinstance(body, dict) else {})
        except Exception as e:  # noqa: BLE001
            res = (400, {"error": f"{type(e).__name__}: {e}"})
        if res is None:
            self.send_error(HTTPStatus.NOT_FOUND)
        else:
            self.send_json(res[1], res[0])
        return True

    def do_GET(self):
        path = urlparse(self.path).path
        if self.room_api("GET"):
            return
        if path == "/api/info":  # 手機要連哪個網址（None＝沒開 --lan，手機連不到）
            return self.send_json({"joinBase": JOIN_BASE})
        if path == "/api/songs":
            return self.send_json({"songs": list_songs()})
        if path == "/api/search":
            from urllib.parse import parse_qs
            qs = parse_qs(urlparse(self.path).query)
            q = (qs.get("q") or [""])[0].strip()[:100]
            try:
                return self.send_json({"results": itunes_search(q, store((qs.get("country") or [""])[0])) if q else []})
            except Exception as e:  # noqa: BLE001
                return self.send_json({"error": str(e)}, 502)
        if path == "/api/lookup-all":
            return self.send_json(lookup_state)
        m = re.match(r"^/media/([a-z0-9]+)/(drums|bass|other|vocals|mix)\.mp3$", path) or \
            re.match(r"^/media/([a-z0-9]+)/(peaks)\.json$", path) or \
            re.match(r"^/media/([a-z0-9]+)/(cover)\.jpg$", path)
        if m and ID_RE.match(m.group(1)):
            sid, name = m.group(1), m.group(2)
            f = SONGS / sid / ("cover.jpg" if name == "cover" else
                               f"clip/{name}.json" if name == "peaks" else f"clip/{name}.mp3")
            if not f.exists():
                return self.send_error(HTTPStatus.NOT_FOUND)
            ctype = {"json": "application/json", "jpg": "image/jpeg"}.get(f.suffix[1:], "audio/mpeg")
            data = f.read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(data)
            return
        if path.startswith("/api/") or path.startswith("/media/"):
            return self.send_error(HTTPStatus.NOT_FOUND)
        return super().do_GET()

    def do_POST(self):
        path = urlparse(self.path).path
        if self.room_api("POST"):
            return
        try:
            if path == "/api/upload":
                name = unquote(self.headers.get("X-Filename") or "song.mp3")
                ext = Path(name).suffix.lower()
                if ext not in AUDIO_EXT:
                    return self.send_json({"error": f"不支援的格式：{ext or '無副檔名'}", "code": "ext", "x": ext or "?"}, 400)
                body = self.read_body()
                sid = secrets.token_hex(6)
                d = SONGS / sid
                d.mkdir(parents=True)
                src = d / f"source{ext}"
                src.write_bytes(body)
                title, artist, dur = probe_tags(src)
                if not title:
                    stem = Path(name).stem
                    if " - " in stem and not artist:
                        artist, title = [s.strip() for s in stem.split(" - ", 1)]
                    else:
                        title = stem
                has_cover = extract_cover(src, d / "cover.jpg")
                m = write_meta(sid, id=sid, filename=name, title=title, artist=artist,
                               duration=round(dur, 2), cover=has_cover, state="queued",
                               progress=0, created=time.time(), start=None, version=0)
                jobs.put(sid)
                return self.send_json(m)

            if path == "/api/add-itunes":
                req = json.loads(self.read_body(1024 * 8) or b"{}")
                return self.send_json(add_from_itunes(int(req.get("trackId") or 0), store(req.get("country"))))
            if path == "/api/lookup-all":
                if lookup_state.get("state") == "running":
                    return self.send_json(lookup_state)
                ids = [m["id"] for m in list_songs() if needs_check(m)]
                lookup_state.update(state="running", done=0, total=len(ids), results=[])
                threading.Thread(target=lookup_all_job, args=(ids,), daemon=True).start()
                return self.send_json(lookup_state)
            m = re.match(r"^/api/lookup/([a-z0-9]+)$", path)
            if m and ID_RE.match(m.group(1)) and meta_path(m.group(1)).exists():
                meta = read_meta(m.group(1))
                return self.send_json({"id": meta["id"], "candidates": lookup_song(meta)})
            m = re.match(r"^/api/song/([a-z0-9]+)$", path)
            if m and ID_RE.match(m.group(1)) and meta_path(m.group(1)).exists():
                sid = m.group(1)
                req = json.loads(self.read_body(1024 * 64) or b"{}")
                patch = {k: str(req[k])[:200] for k in ("title", "artist") if k in req}
                meta = write_meta(sid, **patch)
                if "start" in req and meta.get("state") == "ready":
                    meta = build_clip(sid, float(req["start"]))
                return self.send_json(meta)
        except Exception as e:  # noqa: BLE001
            return self.send_json({"error": f"{type(e).__name__}: {e}"}, 500)
        return self.send_error(HTTPStatus.NOT_FOUND)

    def do_DELETE(self):
        if urlparse(self.path).path == "/api/songs":
            removed, busy = 0, 0
            for meta in list_songs():
                if meta.get("state") in ("queued", "separating", "clipping"):
                    busy += 1
                    continue
                shutil.rmtree(SONGS / meta["id"], ignore_errors=True)
                removed += 1
            return self.send_json({"ok": True, "removed": removed, "busy": busy})
        m = re.match(r"^/api/song/([a-z0-9]+)$", urlparse(self.path).path)
        if m and ID_RE.match(m.group(1)) and (SONGS / m.group(1)).is_dir():
            meta = read_meta(m.group(1))
            if meta.get("state") in ("queued", "separating", "clipping"):
                return self.send_json({"error": "分軌中，等它跑完再刪"}, 409)
            shutil.rmtree(SONGS / m.group(1))
            return self.send_json({"ok": True})
        return self.send_error(HTTPStatus.NOT_FOUND)


JOIN_BASE = None  # 手機加入房間用的網址開頭；--lan 才有


def lan_ip() -> str:
    import socket
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("10.255.255.255", 1))  # 不會真的送出封包，只是讓系統選出區網網卡
        return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"
    finally:
        s.close()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=8765)
    ap.add_argument("--no-open", action="store_true")
    ap.add_argument("--lan", action="store_true", help="讓同一個 Wi-Fi 的手機連進來搶答（會綁在 0.0.0.0，區網內的人都連得到）")
    args = ap.parse_args()
    for tool in ("ffmpeg", "ffprobe"):
        if not shutil.which(tool):
            sys.exit(f"找不到 {tool}，請先 brew install ffmpeg")
    SONGS.mkdir(exist_ok=True)
    threading.Thread(target=worker, daemon=True).start()
    resume_pending()
    global JOIN_BASE
    if args.lan:
        JOIN_BASE = f"http://{lan_ip()}:{args.port}"
    srv = ThreadingHTTPServer(("0.0.0.0" if args.lan else "127.0.0.1", args.port), Handler)
    url = f"http://127.0.0.1:{args.port}/"
    if args.lan:
        print(f"手機搶答：同一個 Wi-Fi 的手機可以連 {JOIN_BASE}/（區網內的人都連得到這個工具）", flush=True)
    print(f"猜歌派對已啟動：{url}（Ctrl+C 結束）", flush=True)
    if not args.no_open:
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
