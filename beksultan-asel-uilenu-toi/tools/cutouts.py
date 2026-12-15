# Cut-outs of the flowers, birds and butterflies of src/sage_frame.jpg.
# soft(): alpha from the difference matte (for pieces on the cream page);
# solid(): opaque, background = sage paper reached by a flood fill from blank areas (pieces over a photo).
# Usage: python3 tools/matte.py src/sage_frame.jpg /tmp/sage_matte.png && python3 tools/cutouts.py /tmp/sage_matte.png
import sys, os
import numpy as np
from PIL import Image, ImageFilter, ImageOps
os.chdir(os.path.join(os.path.dirname(__file__), '..'))
frame = np.asarray(Image.open('src/sage_frame.jpg').convert('RGB')).astype(np.float32)
mat = np.asarray(Image.open(sys.argv[1])).astype(np.float32)   # difference matte
al = mat[..., 3] / 255
def pil(x): return Image.fromarray((np.clip(x, 0, 1) * 255).astype(np.uint8))
def arr(im): return np.asarray(im).astype(np.float32) / 255
def fades(h, wd, fade):
    yy, xx = np.mgrid[0:h, 0:wd].astype(np.float32); f = np.ones((h, wd), np.float32)
    r = lambda d, n: np.clip(d / n, 0, 1) ** 1.5
    if 'l' in fade: f *= r(xx, fade['l'])
    if 'r' in fade: f *= r(wd - 1 - xx, fade['r'])
    if 't' in fade: f *= r(yy, fade['t'])
    if 'b' in fade: f *= r(h - 1 - yy, fade['b'])
    return f
def out(im, name, mirror, width):
    if width: im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im.save(f'assets/{name}.png', optimize=True)
    if mirror: ImageOps.mirror(im).save(f'assets/{name}_m.png', optimize=True)
    return im
def soft(name, box, fade, mirror=False, width=None):
    x0, y0, x1, y1 = box
    a = mat[y0:y1, x0:x1].copy()
    h, wd = a.shape[:2]
    al = np.clip((a[..., 3] / 255 - 0.14) / 0.86, 0, 1)
    dens = arr(pil(al).filter(ImageFilter.BoxBlur(7)))          # drop lone specks of paper grain
    al *= np.clip((dens - 0.05) / 0.10, 0, 1)
    a[..., 3] = al * fades(h, wd, fade) * 255
    return out(Image.fromarray(a.astype(np.uint8), 'RGBA'), name, mirror, width)
def solid(name, box, fade, mirror=False, width=None):
    x0, y0, x1, y1 = box
    a = al[y0:y1, x0:x1]; rgb = frame[y0:y1, x0:x1]; un = mat[y0:y1, x0:x1, :3]
    fg = pil((a > 0.30).astype(np.float32)).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.MinFilter(7))
    passable = arr(fg) < 0.5
    blank = arr(pil(a).filter(ImageFilter.BoxBlur(9))) < 0.05
    bg = blank & passable
    for _ in range(600):
        nb = (arr(pil(bg.astype(np.float32)).filter(ImageFilter.MaxFilter(3))) > 0.5) & passable
        if (nb == bg).all(): break
        bg = nb
    m = arr(pil((~bg).astype(np.float32)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.0)))
    w = np.clip((a - 0.3) / 0.4, 0, 1)[..., None]
    col = un * w + rgb * (1 - w)
    h, wd = a.shape
    im = Image.fromarray(np.dstack([col, m * fades(h, wd, fade) * 255]).astype(np.uint8), 'RGBA')
    return out(im, name, mirror, width)
soft('fTL', (0, 0, 640, 440), {'r': 90, 'b': 100})
soft('fBL', (0, 1370, 680, 1920), {'t': 110, 'r': 80})
soft('fBR', (590, 1300, 1080, 1920), {'t': 110, 'l': 80})
soft('vine', (0, 380, 200, 1250), {'t': 80, 'b': 80}, True)
soft('bfly', (826, 104, 998, 282), {'r': 12, 't': 10})
solid('fBL_s', (0, 1370, 680, 1920), {'t': 110, 'r': 80})
print('ok')
