#!/bin/sh
# Rebuilds every generated picture in assets/ from the four photos
# (portrait.jpg, yurt.jpg, peony.jpg, frame_src.png).
set -e
cd "$(dirname "$0")/.."
python3 tools/silk.py          # white satin background behind the phone
python3 tools/textures.py      # grey paper of the invitation card
python3 tools/make_cover.py    # frame_src.png -> frame.jpg (envelope cover)
python3 tools/linen_cutouts.py # flowers cut out of the cover
python3 tools/peony_assets.py  # peony pictures + linen flap of the envelope
