#!/bin/bash
# Put an invitation video into the phone mock-up.   ./make.sh input.mp4 output.mp4
# Needs bg-clean.png and the layers from `node layers.js` (phone.png, dot.png, title.png).
set -e
cd "$(dirname "$0")"
IN=$1; OUT=$2
FC=$(mktemp); trap 'rm -f "$FC"' EXIT
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$IN")
cat > "$FC" <<FCEOF
color=c=black@0:s=746x1384:r=30:d=$D,format=rgba[base];
[0:v]fps=30,scale=584:1038:flags=lanczos,format=rgba[vid];
[base][vid]overlay=81:153:format=rgb[p1];
[p1][2:v]overlay=0:0:format=rgb[p2];
color=c=0xEBD3DC:s=504x6:r=30:d=$D[trk];
color=c=0xB4486C:s=504x6:r=30:d=$D[fill];
[trk][fill]overlay=x='-w+w*t/$D':eval=frame[bar];
[p2][bar]overlay=121:1217:format=rgb[p3];
[p3][3:v]overlay=x='121-11+504*t/$D':y=1209:eval=frame:format=rgb[p4];
[p4]drawtext=fontfile=fonts/Inter-500.ttf:textfile=elapsed.txt:expansion=normal:fontsize=22:fontcolor=0x8a7a80:x=121:y=1238-th/2-2,format=rgba,fade=in:st=0:d=0.7:alpha=1[ph];
[1:v]loop=-1:1,fps=30,trim=duration=$D,format=rgba[bg];
[4:v]loop=-1:1,fps=30,trim=duration=$D,format=rgba,fade=in:st=0.25:d=0.8:alpha=1[ttl];
[bg][ttl]overlay=0:150:format=rgb[b1];
[b1][ph]overlay=x=167:y='380+70*pow(1-min(t/0.9\,1)\,3)':eval=frame:format=rgb,format=yuv420p[v]
FCEOF
ffmpeg -v error -y -i "$IN" -i bg-clean.png -i phone.png -i dot.png -i title.png \
  -filter_complex_script "$FC" -map '[v]' -map 0:a \
  -c:v libx264 -preset slow -profile:v main -level 4.0 -crf 19 -pix_fmt yuv420p -r 30 \
  -c:a aac -b:a 192k -movflags +faststart -t "$D" "$OUT"
ffmpeg -v error -i "$OUT" -f null - && echo "$OUT ok"
