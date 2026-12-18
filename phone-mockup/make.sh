#!/bin/bash
# Put an invitation video into the phone mock-up.   ./make.sh input.mp4 output.mp4 [pink|blue|sage|gold]
# Uses bg-<theme>.png (1080x1920) and draws the theme's layers with layers.js.
set -e
cd "$(dirname "$0")"
IN=$1; OUT=$2; TH=${3:-pink}
FC=$(mktemp); trap 'rm -f "$FC"' EXIT
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$IN")
MSS=$(python3 -c "d=round($D); print(f'{d//60}:{d%60:02d}')")
case $TH in gold) TRK=0xEDE2CC; FILL=0xA8823F; TXT=0x8a7d68;; blue) TRK=0xD5E0EC; FILL=0x4D72A0; TXT=0x6d7c8e;; sage) TRK=0xDDE2D2; FILL=0x6C7B4A; TXT=0x7b8070;; *) TRK=0xEBD3DC; FILL=0xB4486C; TXT=0x8a7a80;; esac
node layers.js "$TH" "$MSS"
cat > "$FC" <<FCEOF
color=c=black@0:s=746x1384:r=30:d=$D,format=rgba[base];
[0:v]fps=30,scale=584:1038:flags=lanczos,format=rgba[vid];
[base][vid]overlay=81:153:format=rgb[p1];
[p1][2:v]overlay=0:0:format=rgb[p2];
color=c=$TRK:s=504x6:r=30:d=$D[trk];
color=c=$FILL:s=504x6:r=30:d=$D[fill];
[trk][fill]overlay=x='-w+w*t/$D':eval=frame[bar];
[p2][bar]overlay=121:1217:format=rgb[p3];
[p3][3:v]overlay=x='121-11+504*t/$D':y=1209:eval=frame:format=rgb[p4];
[p4]drawtext=fontfile=fonts/Inter-500.ttf:textfile=elapsed.txt:expansion=normal:fontsize=22:fontcolor=$TXT:x=121:y=1238-th/2-2,format=rgba,fade=in:st=0:d=0.7:alpha=1[ph];
[1:v]loop=-1:1,fps=30,trim=duration=$D,format=rgba[bg];
[4:v]loop=-1:1,fps=30,trim=duration=$D,format=rgba,fade=in:st=0.25:d=0.8:alpha=1[ttl];
[bg][ttl]overlay=0:150:format=rgb[b1];
[b1][ph]overlay=x=167:y='380+70*pow(1-min(t/0.9\,1)\,3)':eval=frame:format=rgb,format=yuv420p[v]
FCEOF
ffmpeg -v error -y -i "$IN" -i bg-$TH.png -i phone-$TH.png -i dot-$TH.png -i title-$TH.png \
  -filter_complex_script "$FC" -map '[v]' -map 0:a \
  -c:v libx264 -preset slow -profile:v main -level 4.0 -crf 19 -pix_fmt yuv420p -r 30 \
  -c:a aac -b:a 192k -movflags +faststart -t "$D" "$OUT"
ffmpeg -v error -i "$OUT" -f null - && echo "$OUT ok"
