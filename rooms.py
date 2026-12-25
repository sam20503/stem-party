"""手機搶答的房間：主持人開房、玩家用手機掃 QR code 加入，選擇題作答，伺服器當場判對錯。

全部放記憶體（重開服務房間就沒了），不寫檔、不記 IP。手機和主持人都用輪詢，不需要 WebSocket。
"""
import re
import secrets
import threading
import time

ROOM_TTL = 6 * 3600     # 房間 6 小時沒動靜就收掉
MAX_ROOMS = 300         # 同時最多幾個房間（對外開放時防灌爆記憶體）
MAX_PLAYERS = 30        # 一個房間最多幾支手機
CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"  # 拿掉容易看錯的 I O 0 1

rooms: dict = {}
lock = threading.Lock()


def _purge():
    now = time.time()
    for c in [c for c, r in rooms.items() if now - r["touched"] > ROOM_TTL]:
        del rooms[c]


def _new_code():
    while True:
        c = "".join(secrets.choice(CODE_CHARS) for _ in range(4))
        if c not in rooms:
            return c


def _clean(s, n):
    return re.sub(r"\s+", " ", str(s or "")).strip()[:n]


def create():
    with lock:
        _purge()
        if len(rooms) >= MAX_ROOMS:
            return 503, {"error": "房間太多了，稍後再試", "code": "roomsfull"}
        code = _new_code()
        rooms[code] = {"token": secrets.token_hex(8), "touched": time.time(), "name": "",
                       "players": {}, "q": None, "answers": {}, "scores": {}}
        return 200, {"code": code, "token": rooms[code]["token"]}


def join(code, body):
    name = _clean(body.get("name"), 16)
    if not name:
        return 400, {"error": "請輸入名字", "code": "noname"}
    with lock:
        r = rooms.get(code)
        if not r:
            return 404, {"error": "找不到房間", "code": "noroom"}
        if len(r["players"]) >= MAX_PLAYERS:
            return 409, {"error": "房間人數已滿", "code": "full"}
        pid = secrets.token_hex(4)
        r["players"][pid] = {"name": name, "token": secrets.token_hex(8), "joined": time.time()}
        r["touched"] = time.time()
        return 200, {"pid": pid, "token": r["players"][pid]["token"], "name": name}


def host(code, body):
    """主持人同步：可順便更新題目、分數、移除玩家；回傳玩家名單和這題的作答。"""
    with lock:
        r = rooms.get(code)
        if not r or body.get("token") != r["token"]:
            return 404, {"error": "找不到房間", "code": "noroom"}
        r["touched"] = time.time()
        if "name" in body:
            r["name"] = _clean(body["name"], 40)
        for pid in body.get("kick") or []:
            r["players"].pop(str(pid), None)
        if isinstance(body.get("scores"), dict):
            r["scores"] = {str(k): int(v) for k, v in body["scores"].items() if isinstance(v, (int, float))}
        q = body.get("q")
        if isinstance(q, dict):
            choices = [_clean(c, 80) for c in (q.get("choices") or [])][:6]
            qid = int(q.get("qid") or 0)
            if not r["q"] or r["q"]["qid"] != qid:
                r["answers"] = {}
            r["q"] = {"qid": qid, "choices": choices, "answer": int(q.get("answer", -1)),
                      "open": bool(q.get("open")), "level": int(q.get("level") or 1), "title": _clean(q.get("title"), 80)}
        elif q is None and "q" in body:
            r["q"] = None
        return 200, {"players": [{"pid": p, "name": v["name"]} for p, v in r["players"].items()],
                     "qid": r["q"]["qid"] if r["q"] else None,
                     "answers": [{"pid": p, **a} for p, a in r["answers"].items()]}


def close(code, body):
    with lock:
        r = rooms.get(code)
        if r and body.get("token") == r["token"]:
            del rooms[code]
        return 200, {"ok": True}


def _player(code, pid, token):
    r = rooms.get(code)
    if not r:
        return None, None, (404, {"error": "找不到房間", "code": "noroom"})
    p = r["players"].get(pid)
    if not p or p["token"] != token:
        return r, None, (403, {"error": "你已經不在這個房間了", "code": "kicked"})
    return r, p, None


def state(code, pid, token):
    with lock:
        r, p, err = _player(code, pid, token)
        if err:
            return err
        q, a = r["q"], r["answers"].get(pid)
        out = {"name": r["name"], "me": {"name": p["name"], "score": r["scores"].get(pid, 0)},
               "players": len(r["players"]), "q": None}
        if q:
            out["q"] = {"qid": q["qid"], "choices": q["choices"], "open": q["open"], "level": q["level"],
                        "mine": a["idx"] if a else None, "correct": a["correct"] if a else None}
            if not q["open"]:  # 公布答案後才告訴手機正解
                out["q"]["answer"] = q["answer"]
                out["q"]["title"] = q["title"]
        return 200, out


def answer(code, body):
    with lock:
        r, p, err = _player(code, str(body.get("pid")), body.get("token"))
        if err:
            return err
        q, pid = r["q"], str(body.get("pid"))
        if not q or not q["open"] or int(body.get("qid") or -1) != q["qid"]:
            return 409, {"error": "這題已經結束", "code": "closed"}
        if pid in r["answers"]:
            return 200, r["answers"][pid]
        idx = int(body.get("idx", -1))
        r["answers"][pid] = {"idx": idx, "correct": idx == q["answer"], "t": time.time()}
        return 200, r["answers"][pid]


def handle(method, path, query, body):
    """回傳 (狀態碼, JSON) ；不是房間的路徑就回 None。"""
    if method == "POST" and path == "/api/room":
        return create()
    m = re.match(r"^/api/room/([A-Z0-9]{4})(?:/(join|host|answer|close|state))?$", path)
    if not m:
        return None
    code, act = m.group(1), m.group(2)
    if method == "GET" and act == "state":
        return state(code, query.get("pid", [""])[0], query.get("token", [""])[0])
    if method == "POST":
        fn = {"join": join, "host": host, "answer": answer, "close": close}.get(act)
        if fn:
            return fn(code, body)
    return None
