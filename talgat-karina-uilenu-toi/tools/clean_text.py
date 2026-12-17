# Paints the printed English words out of the user's card photos (the Kazakh text is set in index.html):
#   src/cornflower_card.jpg  "The wedding of Elizabeth and Alexander, 14 June 2026, Villa Serena…"
#   src/cornflower_set.jpg   "The wedding of Anna and Nikita, August 8, 2026, Country club Moscow"
#   src/peony_card.jpg       "Happy Birthday, wishing you a beautiful day…"
# and the small cross at the top of the arch in src/couple.jpg (the monogram «Т К» sits there).
# Each box is refilled with the paper around it: low frequencies from a normalised blur of the
# pixels outside the boxes, fine grain tiled from a clean patch of the same paper.
# Usage: python3 tools/clean_text.py [check_dir]
import os, sys
import numpy as np
from PIL import Image, ImageFilter
os.chdir(os.path.join(os.path.dirname(__file__), '..'))
CHK = sys.argv[1] if len(sys.argv) > 1 else None

def box(x, r, ax):
    pad = [(0, 0)] * x.ndim; pad[ax] = (r + 1, r)
    c = np.cumsum(np.pad(x, pad, mode='edge'), axis=ax)
    n = x.shape[ax]
    return (np.take(c, range(2 * r + 1, 2 * r + 1 + n), axis=ax) - np.take(c, range(0, n), axis=ax)) / (2 * r + 1)
def blur(x, r):
    y = x.astype(np.float32)
    for _ in range(3): y = box(box(y, r, 0), r, 1)
    return y

def clean(src, dst, boxes, patch, fit=None, feather=3):
    im = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
    H, W = im.shape[:2]
    reg = np.zeros((H, W), np.float32)
    for x0, y0, x1, y1 in boxes: reg[y0:y1, x0:x1] = 1
    mf = np.asarray(Image.fromarray((reg * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(feather))).astype(np.float32) / 255
    keep = (mf < 0.01).astype(np.float32)
    if fit is not None:
        # paper colour = smooth quadratic surface fitted to the plain paper of the card (fit = its rectangle)
        fx0, fy0, fx1, fy1 = fit
        sub = im[fy0:fy1, fx0:fx1]; k = keep[fy0:fy1, fx0:fx1] > 0
        lum = sub @ np.array([.299, .587, .114], np.float32)
        med = np.median(lum[k])
        ok = k & (np.abs(lum - med) < 7) & ((sub.max(2) - sub.min(2)) < 30)
        yy, xx = np.mgrid[fy0:fy1, fx0:fx1].astype(np.float32)
        def basis(x, y):
            x = (x - W / 2) / W; y = (y - H / 2) / H
            return np.stack([np.ones_like(x), x, y, x * x, x * y, y * y], -1)
        A = basis(xx[ok], yy[ok])
        coef = [np.linalg.lstsq(A, sub[..., c][ok], rcond=None)[0] for c in range(3)]
        Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
        Bf = basis(X, Y)
        lf = np.stack([Bf @ coef[c] for c in range(3)], 2)
    else:
        # paper colour: normalised blurs from coarse to fine, each used where it has enough paper around
        lf = None
        for r in (160, 60, 22, 8):
            den = blur(keep, r)
            lr = np.stack([blur(im[..., k] * keep, r) for k in range(3)], 2) / np.maximum(den, 1e-6)[..., None]
            if lf is None: lf = lr; continue
            w = np.clip(den / 0.12, 0, 1)[..., None]
            lf = lr * w + lf * (1 - w)
    px0, py0, px1, py1 = patch
    pa = im[py0:py1, px0:px1]
    phf = pa - np.stack([blur(pa[..., k], 4) for k in range(3)], 2)
    sd = phf.std(); phf = np.clip(phf, -2.5 * sd, 2.5 * sd)
    ph, pw = phf.shape[:2]
    rng = np.random.default_rng(3)
    hf = np.zeros_like(im)
    # tile the grain in blocks with random offsets so no pattern repeats in a line
    B = 24
    for y in range(0, H, B):
        for x in range(0, W, B):
            if mf[y:y + B, x:x + B].max() <= 0: continue
            oy = rng.integers(0, max(1, ph - B)); ox = rng.integers(0, max(1, pw - B))
            blk = phf[oy:oy + B, ox:ox + B]
            hh, ww = min(B, H - y, blk.shape[0]), min(B, W - x, blk.shape[1])
            hf[y:y + hh, x:x + ww] = blk[:hh, :ww]
    out = im * (1 - mf[..., None]) + (lf + hf) * mf[..., None]
    img = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))
    img.save(dst, quality=95)
    if CHK:
        x0 = max(0, min(b[0] for b in boxes) - 40); y0 = max(0, min(b[1] for b in boxes) - 40)
        x1 = min(W, max(b[2] for b in boxes) + 40); y1 = min(H, max(b[3] for b in boxes) + 40)
        pair = Image.new('RGB', ((x1 - x0) * 2 + 10, y1 - y0), 'red')
        pair.paste(Image.open(src).convert('RGB').crop((x0, y0, x1, y1)), (0, 0))
        pair.paste(img.crop((x0, y0, x1, y1)), (x1 - x0 + 10, 0))
        pair.save(os.path.join(CHK, os.path.basename(dst) + '.png'))

os.makedirs('src/clean', exist_ok=True)
clean('src/cornflower_card.jpg', 'src/clean/cornflower_card.jpg',
      [(430, 452, 695, 496), (350, 536, 770, 602), (455, 602, 654, 682), (330, 688, 794, 756),
       (396, 873, 730, 926), (463, 958, 662, 998), (433, 996, 692, 1032)], patch=(470, 410, 660, 448), fit=(300, 430, 820, 1060))
clean('src/cornflower_set.jpg', 'src/clean/cornflower_set.jpg',
      [(520, 516, 730, 578), (496, 572, 730, 656), (530, 628, 672, 716), (446, 694, 742, 800),
       (436, 872, 730, 946), (464, 950, 678, 1000), (496, 986, 614, 1030)], patch=(590, 440, 760, 525), fit=(420, 500, 760, 1060))
clean('src/peony_card.jpg', 'src/clean/peony_card.jpg',
      [(428, 535, 660, 601), (316, 598, 790, 766), (445, 760, 700, 816), (438, 818, 650, 952)],
      patch=(470, 503, 640, 538), fit=(310, 500, 790, 960))
clean('src/couple.jpg', 'src/clean/couple.jpg', [(484, 78, 574, 178)], patch=(560, 280, 760, 420))
print('ok')
