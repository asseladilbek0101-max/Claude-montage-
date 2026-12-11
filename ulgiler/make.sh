#!/bin/bash
# Build sample ("ҮЛГІ") versions: badge on the invitation, then the closing price card.
# Needs: node render.js (badge.png, endcard.mp4), python3 outro.py F|G, and each invite's master.mp4.
set -e
cd "$(dirname "$0")"
build () { # src key out
  local src=$1 key=$2 out=$3
  local dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$src")
  local off=$(python3 -c "print(round($dur - 0.6, 3))")
  ffmpeg -v error -y -i "$src" -i badge.png -i endcard.mp4 -i outro-$key.wav -filter_complex "
    [0:v][1:v]overlay=(W-w)/2:220,fps=30,format=yuv420p,setsar=1[main];
    [2:v]fps=30,format=yuv420p,setsar=1[end];
    [main][end]xfade=transition=fade:duration=0.6:offset=$off[v];
    [0:a]aresample=44100[a0];[3:a]aresample=44100[a1];
    [a0][a1]acrossfade=d=0.6:c1=tri:c2=tri,loudnorm=I=-16:TP=-1.5:LRA=7,aresample=44100[a]" \
    -map '[v]' -map '[a]' -c:v libx264 -preset slow -profile:v main -level 4.0 -crf 20 -pix_fmt yuv420p \
    -c:a aac -b:a 192k -ar 44100 -movflags +faststart "$out"
  ffmpeg -v error -i "$out" -f null - && echo "$out ok"
}
build ../aylin-1-jas/master.mp4 F Ulgi-1-jas-Aylin.mp4
build ../aslan-besik-toi/master.mp4 G Ulgi-Besik-toi-Aslan.mp4
