# Split the cleaned pictures into movable layers.
# Each picture was painted on white, so colour-to-alpha against white gives exact cut-outs;
# connected regions become separate sprites. img7 (full-bleed wallpaper) stays one image.
# python3 layers.py  ->  sprites.js  (window.SPR = {img1: [{src,x,y,w,h}], ...})
import base64, io, json
import numpy as np, cv2
from PIL import Image

def to_rgba(rgb):
    c = rgb.astype(np.float32) / 255
    a = np.clip((1 - c).max(axis=2), 0, 1)
    fg = np.where(a[..., None] > 1e-3, (c - (1 - a[..., None])) / np.maximum(a[..., None], 1e-3), 1)
    a[a < .03] = 0
    return np.dstack([np.clip(fg, 0, 1), a])

def b64(arr):
    buf = io.BytesIO(); Image.fromarray(arr).save(buf, 'PNG', optimize=True)
    return 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()

out = {}
for i in range(1, 8):
    rgb = cv2.cvtColor(cv2.imread(f'clean/img{i}.png'), cv2.COLOR_BGR2RGB)
    if i == 7:
        out['img7'] = [{'src': b64(rgb), 'x': 0, 'y': 0, 'w': 1080, 'h': 1920}]
        continue
    rgba = to_rgba(rgb)
    m = cv2.dilate((rgba[..., 3] > .06).astype(np.uint8), np.ones((9, 9), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
    sprites = []
    for k in range(1, n):
        x, y, w, h, area = st[k]
        if area < 1500: continue
        x0, y0 = max(0, x - 4), max(0, y - 4); x1, y1 = min(1080, x + w + 4), min(1920, y + h + 4)
        sub = rgba[y0:y1, x0:x1].copy()
        sub[..., 3] *= (lab[y0:y1, x0:x1] == k)
        sprites.append({'src': b64((sub * 255 + .5).astype(np.uint8)), 'x': int(x0), 'y': int(y0), 'w': int(x1 - x0), 'h': int(y1 - y0)})
    sprites.sort(key=lambda s: (s['y'], s['x']))
    out[f'img{i}'] = sprites
    print(f'img{i}', [(s['x'], s['y'], s['w'], s['h']) for s in sprites])
open('sprites.js', 'w').write('window.SPR = ' + json.dumps(out) + ';\n')
print('sprites.js', round(len(open('sprites.js').read()) / 1e6, 1), 'MB')
