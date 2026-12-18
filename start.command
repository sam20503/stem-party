#!/bin/bash
# 猜歌派對：macOS 在 Finder 雙擊；Linux 在終端機執行 ./start.command
# 第一次會自動安裝分軌環境（Python 3.10+、demucs、PyTorch，約 1 GB）
cd "$(dirname "$0")"
command -v ffmpeg >/dev/null || { echo "需要 ffmpeg：macOS 用 brew install ffmpeg；Linux 用套件管理員安裝"; read -r -p "按 Enter 關閉"; exit 1; }
if [ ! -x .venv/bin/python ] || ! .venv/bin/python -c "import demucs, soundfile" 2>/dev/null; then
  echo "第一次使用：安裝分軌環境…"
  if command -v uv >/dev/null; then
    uv venv --python 3.12 .venv && uv pip install --python .venv/bin/python -r requirements.txt || exit 1
  else
    python3 -m venv .venv && .venv/bin/python -m pip install -U pip && .venv/bin/python -m pip install -r requirements.txt || exit 1
  fi
fi
exec .venv/bin/python server.py "$@"
