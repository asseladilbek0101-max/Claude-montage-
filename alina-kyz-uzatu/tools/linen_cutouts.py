# Cut the corner bouquets (red cosmos, white lilies) out of the linen cover picture (assets/frame.jpg).
import sys
import numpy as np
from PIL import Image, ImageFilter, ImageOps
im = Image.open('assets/frame.jpg').convert('RGB')
src = np.asarray(im).astype(np.float32)
blur = np.asarray(im.filter(ImageFilter.GaussianBlur(3))).astype(np.float32)
B0 = np.array([231, 219, 205], np.float32)
d0 = np.linalg.norm(blur - B0, axis=2)
def pil(x): return Image.fromarray(np.clip(x * 255, 0, 255).astype(np.uint8))
def arr(i): return np.asarray(i).astype(np.float32) / 255
# local linen colour (it shades slightly across the card)
mask = (d0 < 14).astype(np.float32)
k = 61
num = np.stack([arr(pil(blur[..., c] / 255 * mask).filter(ImageFilter.BoxBlur(k))) for c in range(3)], 2) * 255
den = arr(pil(mask).filter(ImageFilter.BoxBlur(k)))[..., None]
B = np.where(den > 0.05, num / np.maximum(den, 1e-3), B0)
d = np.linalg.norm(blur - B, axis=2)
fgsoft = np.clip((d - 10) / 12, 0, 1)
def cut(name, box, fade, mirror=True):
    x0, y0, x1, y1 = box
    s = fgsoft[y0:y1, x0:x1]; rgb = src[y0:y1, x0:x1]
    fg = pil((s > 0.5).astype(np.float32)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))
    passable = arr(fg) < 0.5
    bg = (arr(pil(s).filter(ImageFilter.BoxBlur(7))) < 0.05) & passable
    for _ in range(600):
        nb = (arr(pil(bg.astype(np.float32)).filter(ImageFilter.MaxFilter(3))) > 0.5) & passable
        if (nb == bg).all(): break
        bg = nb
    m = arr(pil((~bg).astype(np.float32)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.0)))
    h, w = s.shape; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); f = np.ones((h, w), np.float32)
    r = lambda dd, n: np.clip(dd / n, 0, 1) ** 1.5
    if 'l' in fade: f *= r(xx, fade['l'])
    if 'r' in fade: f *= r(w - 1 - xx, fade['r'])
    if 't' in fade: f *= r(yy, fade['t'])
    if 'b' in fade: f *= r(h - 1 - yy, fade['b'])
    out = Image.fromarray(np.dstack([rgb, m * f * 255]).astype(np.uint8), 'RGBA')
    out.save(f'assets/{name}.png', optimize=True)
    if mirror: ImageOps.mirror(out).save(f'assets/{name}_m.png', optimize=True)
    return out
# every piece fades out on three sides; the fourth (an edge of the picture) sits flush with the screen edge
pieces = [
  cut('fA', (660, 0, 1230, 560), {'l': 80, 't': 90, 'b': 80}),       # cosmos + lilies, flush right
  cut('fB', (0, 0, 560, 600), {'r': 80, 't': 90, 'b': 80}),          # cosmos + lilies, flush left
  cut('fC', (0, 1420, 600, 2154), {'r': 80, 't': 80, 'b': 90}),      # big red petals + lilies, flush left
  cut('fD', (680, 1520, 1230, 2120), {'l': 80, 't': 80, 'b': 110}),  # red petals + sprig, flush right
  cut('fS', (900, 1480, 1230, 1990), {'l': 60, 't': 50, 'b': 90}),   # small sprig, flush right
  # the two top corners exactly as they are on the cover (they stay in front of the opening flap)
  cut('covTL', (0, 0, 560, 600), {'r': 70, 'b': 70}, mirror=False),
  cut('covTR', (660, 0, 1230, 560), {'l': 70, 'b': 70}, mirror=False),
]
if len(sys.argv) > 1:
    th = [p.resize((p.size[0] // 2, p.size[1] // 2)) for p in pieces]
    W = sum(t.size[0] for t in th) + 10 * len(th); H = max(t.size[1] for t in th)
    o = Image.new('RGBA', (W, H), (250, 248, 244, 255)); x = 0
    for t in th: o.alpha_composite(t, (x, 0)); x += t.size[0] + 10
    o.convert('RGB').save(sys.argv[1])
