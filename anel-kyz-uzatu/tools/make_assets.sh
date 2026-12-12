#!/bin/sh
# Rebuilds every generated picture in assets/ from the three photos (portrait.jpg, yurt.jpg, frame.jpg).
set -e
cd "$(dirname "$0")/.."
python3 tools/silk.py
python3 tools/textures.py
python3 tools/matte.py assets/frame.jpg /tmp/frame_matte.png
python3 tools/crops.py /tmp/frame_matte.png
python3 tools/solid_cutout.py /tmp/frame_matte.png
