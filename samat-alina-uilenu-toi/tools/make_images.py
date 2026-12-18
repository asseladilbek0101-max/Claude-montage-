# Builds the pictures of the page from the user's photos (src/ and src/clean/) into assets/.
import os
import numpy as np
import cv2
from PIL import Image
from scipy import ndimage as ndi

os.chdir(os.path.join(os.path.dirname(__file__), '..'))


def load(p):
    return np.asarray(Image.open(p).convert('RGB')).astype(np.float32)


def save(a, p, q=92):
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(p, quality=q)


def fit(a, box, size):
    x0, y0, x1, y1 = box
    return np.asarray(Image.fromarray(np.clip(a[y0:y1, x0:x1], 0, 255).astype(np.uint8)).resize(size, Image.LANCZOS)).astype(np.float32)


# ---------- first page: the crest on embossed paper ----------
crest = load('src/clean/crest.jpg')
save(fit(crest, (0, 0, 1080, 1920), (876, 1557)), 'assets/hero.jpg', 93)
# invitation card: the embossed paper between the crest and the swans
save(fit(crest, (30, 545, 1050, 1420), (876, 750)), 'assets/card.jpg', 92)

# ---------- burgundy embossed flowers ----------
bt = load('src/clean/burgundy_texture.jpg')          # 1080 x 1780
cov = fit(bt, (55, 0, 1025, 1780), (876, 1608))
yy = np.linspace(0, 1, cov.shape[0])[:, None, None]
cov = cov * (0.80 + 0.20 * np.clip((yy - .05) / .5, 0, 1))  # a little darker behind the titles at the top
save(cov, 'assets/cover_bg.jpg', 92)
save(fit(bt, (0, 0, 1080, 1620), (904, 1356)) * .92, 'assets/intro_bg.jpg', 90)
# arched window for the date
d = fit(bt, (40, 500, 680, 1311), (600, 760))
yy, xx = np.mgrid[0:760, 0:600]
r = np.sqrt(((xx - 300) / 300.) ** 2 + ((yy - 400) / 380.) ** 2)
d = d * (0.80 + 0.2 * np.clip(r, 0, 1))[..., None]
save(d, 'assets/date.jpg', 92)
# button texture
save(fit(bt, (420, 900, 900, 1100), (480, 200)) * .95, 'assets/tex.jpg', 90)

# ---------- programme: the table with candles, toned burgundy ----------
t = load('src/table_candles.jpg')                     # 736 x 1312
t = fit(t, (0, 150, 736, 1098), (800, 1030))
t = cv2.GaussianBlur(t, (0, 0), 1.6)
Lm = t.mean(-1, keepdims=True) / 255.
dark, light = np.array([30, 9, 13]), np.array([168, 104, 92])
duo = dark + (light - dark) * np.power(Lm, 1.05)
save((duo * .72 + t * .28 * .55) * .62, 'assets/prog.jpg', 90)

# ---------- hosts: the burgundy lace envelope with the olive card ----------
be = load('src/clean/burgundy_envelope.jpg')
save(fit(be, (130, 300, 950, 1330), (876, 1100)), 'assets/hosts.jpg', 92)

# ---------- venue: the long table with the olive cloth ----------
v = load('src/table_olive.jpg')                       # 896 x 1344
save(fit(v, (0, 100, 896, 1295), (600, 800)), 'assets/venue.jpg', 92)

# ---------- footer: the hands ----------
h = load('src/hands.jpg')                              # 1200 x 1800
h = fit(h, (0, 0, 1200, 1534), (876, 1120))
yy = np.linspace(0, 1, h.shape[0])[:, None, None]
h = h * (0.62 + 0.30 * np.clip((yy - .25) / .5, 0, 1))
save(h, 'assets/foot.jpg', 90)

# ---------- shadow photo for the opening collage ----------
s = load('src/shadow.jpg')
save(fit(s, (0, 0, 1199, 1679), (600, 840)), 'assets/shadow.jpg', 90)

# ---------- cut-outs from the bouquet (white background) ----------
b = load('src/bouquet.jpg')
dist = (255 - b).max(-1)


def cutout(box, name, width, fades=()):
    x0, y0, x1, y1 = box
    c = b[y0:y1, x0:x1]
    dd = dist[y0:y1, x0:x1]
    solid = dd > 14
    solid = ndi.binary_fill_holes(solid)
    solid = ndi.binary_opening(solid, iterations=1)
    al = np.clip((dd - 4) / 26., 0, 1)
    al = np.maximum(al, ndi.binary_erosion(solid, iterations=2).astype(np.float32))
    al[~ndi.binary_dilation(solid, iterations=2)] = 0
    al = cv2.GaussianBlur(al.astype(np.float32), (0, 0), .5)
    # colour without the white fringe
    aa = np.clip(al, 1e-3, 1)[..., None]
    col = np.clip((c - (1 - aa) * 255) / aa, 0, 255)
    col = np.where(al[..., None] > .98, c, col)
    H, W = al.shape
    for side, n in fades:                               # soft ends where a piece is cut from the bouquet
        ramp = np.clip(np.arange(n) / n, 0, 1) ** 1.3
        if side == 'l': al[:, :n] *= ramp[None, :]
        if side == 'r': al[:, W - n:] *= ramp[::-1][None, :]
        if side == 't': al[:n, :] *= ramp[:, None]
        if side == 'b': al[H - n:, :] *= ramp[::-1][:, None]
    im = Image.fromarray(np.dstack([col, al * 255]).astype(np.uint8), 'RGBA')
    hgt = round(H * width / W)
    im.resize((width, hgt), Image.LANCZOS).save('assets/' + name)
    print(name, width, hgt)


cutout((198, 628, 1012, 1660), 'bq.png', 520)
cutout((765, 1096, 1008, 1402), 'calla.png', 300, fades=(('t', 40), ('l', 30)))
cutout((805, 630, 928, 805), 'spray.png', 200, fades=(('l', 34), ('b', 26)))
cutout((200, 676, 410, 772), 'euc.png', 300, fades=(('r', 40), ('b', 14)))
cutout((866, 934, 952, 1012), 'orch.png', 120, fades=(('l', 22),))
cutout((278, 960, 352, 1034), 'orch2.png', 100, fades=(('r', 12), ('t', 16)))
cutout((405, 1236, 522, 1652), 'amar.png', 120, fades=(('t', 60),))
print('ok')
