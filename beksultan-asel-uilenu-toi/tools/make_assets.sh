#!/bin/sh
# Rebuilds every generated picture in assets/ from the photos in src/.
set -e
cd "$(dirname "$0")/.."
python3 tools/silk.py
python3 tools/make_images.py
python3 tools/hero_photo.py
python3 tools/matte.py src/sage_frame.jpg /tmp/sage_matte.png
python3 tools/cutouts.py /tmp/sage_matte.png
