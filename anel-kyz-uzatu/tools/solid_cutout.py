# Opaque cut-outs (no see-through leaves/petals) for flowers that lie over the photo.
# Background = paper reached by a flood fill from blank areas; everything else is the flower.
import sys
import numpy as np
from PIL import Image, ImageFilter, ImageOps
frame = np.asarray(Image.open('assets/frame.jpg').convert('RGB')).astype(np.float32)
mat = np.asarray(Image.open(sys.argv[1])).astype(np.float32)   # difference matte of frame.jpg
al = mat[..., 3] / 255
def pil(x): return Image.fromarray((x * 255).astype(np.uint8))
def arr(im): return np.asarray(im).astype(np.float32) / 255
def solid(box, fade, name):
    x0, y0, x1, y1 = box
    a = al[y0:y1, x0:x1]; rgb = frame[y0:y1, x0:x1]; un = mat[y0:y1, x0:x1, :3]
    fg = pil((a > 0.30).astype(np.float32)).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.MinFilter(7))
    passable = arr(fg) < 0.5
    blank = arr(pil(a).filter(ImageFilter.BoxBlur(9))) < 0.05
    bg = blank & passable
    for _ in range(400):
        nb = (arr(pil(bg.astype(np.float32)).filter(ImageFilter.MaxFilter(3))) > 0.5) & passable
        if (nb == bg).all(): break
        bg = nb
    m = pil((~bg).astype(np.float32)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.0))
    m = arr(m)
    w = np.clip((a - 0.3) / 0.4, 0, 1)[..., None]
    col = un * w + rgb * (1 - w)
    h, wd = a.shape; yy, xx = np.mgrid[0:h, 0:wd].astype(np.float32); f = np.ones((h, wd), np.float32)
    r = lambda d, n: np.clip(d / n, 0, 1) ** 1.5
    if 'l' in fade: f *= r(xx, fade['l'])
    if 'r' in fade: f *= r(wd - 1 - xx, fade['r'])
    if 't' in fade: f *= r(yy, fade['t'])
    if 'b' in fade: f *= r(h - 1 - yy, fade['b'])
    im = Image.fromarray(np.dstack([col, m * f * 255]).astype(np.uint8), 'RGBA')
    im.save(f'assets/{name}.png', optimize=True)
    return im
a = solid((0, 0, 640, 480), {'r': 90, 'b': 90}, 'flA_s')
b = solid((660, 1290, 1080, 1920), {'l': 90, 't': 110, 'b': 140}, 'flB_h')
if len(sys.argv) > 2:
    ph = Image.open('assets/portrait.jpg').convert('RGBA').resize((640, 960))
    p1 = ph.crop((0, 300, 640, 780)).copy(); p1.alpha_composite(a)
    p2 = ph.crop((100, 200, 520, 830)).copy(); p2.alpha_composite(b)
    o = Image.new('RGB', (1070, 630), 'white'); o.paste(p1.convert('RGB'), (0, 0)); o.paste(p2.convert('RGB'), (650, 0)); o.save(sys.argv[2])
