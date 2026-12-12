# Builds anim.js from anim.src.js: inserts the scroll curve measured from the sample video.
# Usage: python3 tools/build_anim.py   (run from the project folder; curve in tools/curve.json)
import json
vals = json.load(open('tools/curve.json'))
src = open('anim.src.js').read()
line = 'const CURVE = [' + ','.join('%g' % v for v in vals) + '];'
open('anim.js', 'w').write(src.replace('/*CURVE*/', line))
print('anim.js written,', len(vals), 'curve values')
