#!/bin/sh
# Rebuilds every generated picture in assets/ from the user's photos in src/.
set -e
cd "$(dirname "$0")/.."
python3 tools/silk.py
python3 tools/clean_text.py
python3 tools/make_images.py
