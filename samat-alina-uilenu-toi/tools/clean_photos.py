# Removes the old texts and letters from the user's pictures (src/*.jpg -> src/clean/*.jpg).
#  crest.jpg            : the "A K" letters in the crest, the white crease inside the shield, the Turkish lines under the swans
#  burgundy_envelope.jpg: "Kindly Reply" and the English lines on the olive card
#  lace_envelope.jpg    : the "K" monogram on the wax seal (the new letters are embossed in make_images.py)
#  burgundy_texture.jpg : the Pinterest label at the top is cropped away
import os
import numpy as np
import cv2
from PIL import Image

os.chdir(os.path.join(os.path.dirname(__file__), '..'))
os.makedirs('src/clean', exist_ok=True)
rng = np.random.default_rng(5)


def load(p):
    return np.asarray(Image.open(p).convert('RGB')).astype(np.float32)


def save(a, p, q=95):
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(p, quality=q)


def grain_from(a, patch, shape, blk=20):
    """fine paper grain (high-pass) tiled from a clean patch at random offsets"""
    x0, y0, x1, y1 = patch
    p = a[y0:y1, x0:x1]
    hp = p - cv2.GaussianBlur(p, (0, 0), 3)
    sd = hp.std()
    hp = np.clip(hp, -2.5 * sd, 2.5 * sd)
    blk = min(blk, hp.shape[0], hp.shape[1])
    H, W = shape
    out = np.zeros((H, W, 3), np.float32)
    for y in range(0, H, blk):
        for x in range(0, W, blk):
            h = min(blk, H - y); w = min(blk, W - x)
            sy = rng.integers(0, hp.shape[0] - h + 1); sx = rng.integers(0, hp.shape[1] - w + 1)
            t = hp[sy:sy + h, sx:sx + w]
            if rng.random() < .5: t = t[:, ::-1]
            if rng.random() < .5: t = t[::-1]
            out[y:y + h, x:x + w] = t
    return cv2.GaussianBlur(out, (0, 0), .5)


def inpaint_mask(a, mask, radius=7, grain_patch=None, grain_k=1.0):
    """fills mask (bool) from its surroundings, then puts paper grain back"""
    u8 = np.clip(a, 0, 255).astype(np.uint8)
    m = (mask * 255).astype(np.uint8)
    out = cv2.inpaint(u8, m, radius, cv2.INPAINT_TELEA).astype(np.float32)
    # smooth the filled part a little so no streaks are left
    sm = cv2.GaussianBlur(out, (0, 0), 2.2)
    mf = cv2.GaussianBlur(mask.astype(np.float32), (0, 0), 1.2)[..., None]
    out = out * (1 - mf) + sm * mf
    if grain_patch is not None:
        g = grain_from(a, grain_patch, a.shape[:2])
        out = out + g * grain_k * mf
    return out


def quad_fill(a, box, fit, patch, feather=6, extra_mask=None):
    """fills a box with a quadratic colour surface fitted to the plain paper around it plus grain"""
    x0, y0, x1, y1 = box
    fx0, fy0, fx1, fy1 = fit
    yy, xx = np.mgrid[fy0:fy1, fx0:fx1]
    sel = np.ones(yy.shape, bool)
    sel[(yy >= y0) & (yy < y1) & (xx >= x0) & (xx < x1)] = False
    if extra_mask is not None: sel &= ~extra_mask[fy0:fy1, fx0:fx1]
    X = np.stack([np.ones_like(xx), xx, yy, xx * xx, xx * yy, yy * yy], -1).astype(np.float64)[sel]
    X[:, 1:3] /= 1000.; X[:, 3:] /= 1e6
    res = []
    for c in range(3):
        v = a[fy0:fy1, fx0:fx1, c][sel]
        coef, *_ = np.linalg.lstsq(X, v, rcond=None)
        res.append(coef)
    yy, xx = np.mgrid[fy0:fy1, fx0:fx1]
    F = np.stack([np.ones_like(xx), xx / 1000., yy / 1000., xx * xx / 1e6, xx * yy / 1e6, yy * yy / 1e6], -1)
    surf = np.stack([F @ r for r in res], -1).astype(np.float32)
    g = grain_from(a, patch, surf.shape[:2])
    m = np.zeros(surf.shape[:2], np.float32); m[y0 - fy0:y1 - fy0, x0 - fx0:x1 - fx0] = 1
    m = cv2.GaussianBlur(m, (0, 0), feather / 2)
    m = np.clip((m - .02) / .5, 0, 1)
    m[y0 - fy0 + feather:y1 - fy0 - feather, x0 - fx0 + feather:x1 - fx0 - feather] = 1
    a = a.copy()
    a[fy0:fy1, fx0:fx1] = a[fy0:fy1, fx0:fx1] * (1 - m[..., None]) + (surf + g) * m[..., None]
    return a


# ---------- crest ----------
a = load('src/crest.jpg')
L = a.mean(-1)
red = a[..., 0] - a[..., 2]
ink = (L < 200) & (red > 12)          # burgundy ink on the cream paper
# letters "A K" inside the shield
m = np.zeros(L.shape, bool)
m[236:330, 463:616] = True
m[330:410, 452:624] = True
mk = m & ink
mk = cv2.dilate(mk.astype(np.uint8), np.ones((7, 7), np.uint8)).astype(bool) & m
# the white crease inside the shield
crease = np.zeros(L.shape, bool)
cv2.line(crease.view(np.uint8), (519, 214), (531, 247), 1, 9)
mk |= crease.astype(bool)
# Turkish lines under the swans (the flowers in the bottom corners are kept)
t = np.zeros(L.shape, bool)
t[1666:1752, 292:812] = True
t[1752:1815, 281:812] = True
t[1815:1882, 352:800] = True
mt = t & ((L < 215) & (red > 8))
mt = cv2.dilate(mt.astype(np.uint8), np.ones((9, 9), np.uint8)).astype(bool) & t
a = inpaint_mask(a, mk | mt, 8, grain_patch=(470, 600, 640, 760), grain_k=1.0)
save(a, 'src/clean/crest.jpg')
Image.fromarray(((mk | mt) * 255).astype(np.uint8)).save('/tmp/claude-0/s/108346672882/scratchpad/sa/crest_mask.png')

# ---------- burgundy envelope: text on the olive card ----------
a = load('src/burgundy_envelope.jpg')
a = quad_fill(a, (318, 846, 764, 1012), (306, 830, 776, 1028), (320, 1008, 760, 1026), feather=8)
save(a, 'src/clean/burgundy_envelope.jpg')

# ---------- lace envelope: "K" on the wax seal ----------
a = load('src/lace_envelope.jpg')
cx, cy, rx, ry = 536, 928, 54.5, 70
yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
ell = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2
field = ell < 1
# smooth colour of the field: fit on pixels that are not part of the raised letters
sm = cv2.medianBlur(np.clip(a, 0, 255).astype(np.uint8), 21).astype(np.float32)
dev = np.abs(a - sm).max(-1)
fit = field & (dev < 7) & (ell < .92)
bx0, by0, bx1, by1 = cx - 60, cy - 75, cx + 60, cy + 75
sub = (slice(by0, by1), slice(bx0, bx1))
Y, X = yy[sub][fit[sub]], xx[sub][fit[sub]]
M = np.stack([np.ones_like(X), (X - cx) / 60., (Y - cy) / 70., ((X - cx) / 60.) ** 2, (X - cx) * (Y - cy) / 4200., ((Y - cy) / 70.) ** 2], -1)
Ff = np.stack([np.ones_like(xx[sub]), (xx[sub] - cx) / 60., (yy[sub] - cy) / 70., ((xx[sub] - cx) / 60.) ** 2,
               (xx[sub] - cx) * (yy[sub] - cy) / 4200., ((yy[sub] - cy) / 70.) ** 2], -1).astype(np.float64)
surf = np.zeros(Ff.shape[:2] + (3,), np.float32)
for c in range(3):
    coef, *_ = np.linalg.lstsq(M, a[sub][..., c][fit[sub]], rcond=None)
    surf[..., c] = Ff @ coef
# fine wax grain from a plain part of the field
g = grain_from(a, (500, 868, 572, 890), surf.shape[:2], blk=12) * .8
w = np.clip((1 - ell[sub]) / .06, 0, 1)[..., None]
a[sub] = a[sub] * (1 - w) + (surf + g) * w
save(a, 'src/clean/lace_envelope.jpg', 97)

# ---------- burgundy texture: crop away the Pinterest label ----------
a = load('src/burgundy_texture.jpg')
save(a[140:], 'src/clean/burgundy_texture.jpg', 95)
print('ok')
