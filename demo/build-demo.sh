#!/bin/bash
# 猜歌派對 展示影片：逐格錄畫面 → 依同一份時間表混四軌 → 合成 9:16 mp4
#   demo/build-demo.sh <分軌資料夾> <起點秒> <輸出資料夾> [網址]
# 例：demo/build-demo.sh songs/<id>/sep/htdemucs/source 84 demo/out http://127.0.0.1:8790/
# 時間表要跟 render-demo.mjs 的 SCRIPT 一致：貝斯 6s、伴奏 11s、主唱 16s、頒獎 28.5s、全長 38s
set -euo pipefail
SEP="$1"; START="$2"; OUT="$3"; URL="${4:-http://127.0.0.1:8790/}"
HERE="$(cd "$(dirname "$0")" && pwd)"
DUR=38; BASS=6; OTHER=11; VOX=16; AWARD=28.5; FADE_AT=35.8

rm -rf "$OUT/frames"
node "$HERE/render-demo.mjs" --url "$URL" --out "$OUT" --dur "$DUR"

ffmpeg -v error -y \
  -ss "$START" -t "$DUR" -i "$SEP/drums.wav" \
  -ss "$START" -t "$DUR" -i "$SEP/bass.wav" \
  -ss "$START" -t "$DUR" -i "$SEP/other.wav" \
  -ss "$START" -t "$DUR" -i "$SEP/vocals.wav" \
  -filter_complex "
    [0:a]anull[d];
    [1:a]afade=t=in:st=$BASS:d=0.08[b];
    [2:a]afade=t=in:st=$OTHER:d=0.08[o];
    [3:a]afade=t=in:st=$VOX:d=0.08[v];
    [d][b][o][v]amix=inputs=4:normalize=0,
      volume='if(lt(t,$AWARD),1,if(lt(t,$AWARD+0.8),1-0.4*(t-$AWARD)/0.8,0.6))':eval=frame,
      afade=t=in:st=0:d=0.05,afade=t=out:st=$FADE_AT:d=$(echo "$DUR-$FADE_AT" | bc),
      volume=-2dB,alimiter=limit=0.95[a]" \
  -map "[a]" -ar 48000 "$OUT/audio.wav"

ffmpeg -v error -y -framerate 30 -i "$OUT/frames/f%05d.jpg" -i "$OUT/audio.wav" \
  -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart \
  "$OUT/猜歌派對-展示.mp4"
echo "→ $OUT/猜歌派對-展示.mp4"
