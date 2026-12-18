@echo off
rem 猜歌派對：Windows 雙擊執行。需要先安裝 Python 3.10+ 與 ffmpeg（要能在命令列直接執行）
chcp 65001 >nul
cd /d "%~dp0"
where ffmpeg >nul 2>nul || (echo 需要 ffmpeg：winget install ffmpeg & pause & exit /b 1)
if not exist .venv\Scripts\python.exe (
  echo 第一次使用：安裝分軌環境…
  py -3 -m venv .venv || python -m venv .venv || (echo 需要 Python 3.10 以上 & pause & exit /b 1)
  .venv\Scripts\python -m pip install -U pip
  .venv\Scripts\python -m pip install -r requirements.txt || (pause & exit /b 1)
)
.venv\Scripts\python server.py %*
pause
