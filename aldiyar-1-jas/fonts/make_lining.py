# Cormorant SC with lining figures by default: point the digit codepoints at the font's own .lf glyphs.
# python3 make_lining.py CormorantSC-600.ttf CormorantSC-600-LF.ttf
import sys
from fontTools.ttLib import TTFont
f = TTFont(sys.argv[1])
names = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
for t in f['cmap'].tables:
    if t.isUnicode():
        for i, n in enumerate(names):
            if 0x30 + i in t.cmap: t.cmap[0x30 + i] = n + '.lf'
f.save(sys.argv[2])
