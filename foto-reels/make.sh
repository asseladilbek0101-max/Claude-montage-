#!/bin/bash
# Build every animated invitation and its phone mock-up version.   ./make.sh [card ...]
set -e
cd "$(dirname "$0")"
declare -A THEME=([nurila]=gold [zhazira]=sage [maira]=pink [aslan]=sage [asiya]=pink [alikhan]=blue)
declare -A TITLE=([nurila]=Nurila-merei-toi [zhazira]=Zhazira-merei-toi [maira]=Maira-merei-toi
                  [aslan]=Aslan-qyrqynan-shygaru [asiya]=Asiya-qyrqynan-shygaru [alikhan]=Alikhan-tusau-keser)
CARDS=${@:-nurila zhazira maira aslan asiya alikhan}
mkdir -p out
for c in $CARDS; do
  python3 prep.py "$c"
  python3 render.py "$c" timeline > /dev/null
  python3 music.py "$c" "build/$c/music.wav"
  python3 render.py "$c" video "build/$c/master.mp4" "build/$c/music.wav"
  # delivery copy: Main profile so every phone plays it
  ffmpeg -v error -y -i "build/$c/master.mp4" -c:v libx264 -preset slow -profile:v main -level 4.0 -crf 20 \
    -pix_fmt yuv420p -c:a copy -movflags +faststart "out/${TITLE[$c]}.mp4"
  ../phone-mockup/make.sh "$PWD/build/$c/master.mp4" "$PWD/out/${TITLE[$c]}-telefonda.mp4" "${THEME[$c]}"
done
