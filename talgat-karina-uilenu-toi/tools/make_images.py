# Pictures for the page and the envelope, made from the user's photos in src/ (saved at 2x the CSS size).
# Run tools/clean_text.py first (it writes src/clean/*.jpg without the printed English words).
#   env.jpg / seal.png   the hydrangea envelope (envelope.jpg); the wax seal is lifted off into seal.png
#   hero.jpg             the couple under the arch (couple.jpg, the cross at the top painted out)
#   card.jpg             the cornflower card (cornflower_card.jpg) for the invitation text
#   date.jpg             the peony & delphinium card (peony_card.jpg) for the date and time
#   hosts.jpg            the cornflower card with the envelope, seal and ribbon (cornflower_set.jpg)
#   prog.jpg             the wedding table (table.jpg), darkened, behind the programme
#   foot.jpg             a peony from peony_card.jpg in dark monochrome behind the countdown
#   intro_bg.jpg, tex.jpg  the blue painted texture (blue_texture.jpg): intro background, buttons
#   cut-outs (png):      cf1…cf4 cornflower heads, bud, ribbon
import os
import numpy as np
from PIL import Image, ImageFilter, ImageEnhance, ImageOps
os.chdir(os.path.join(os.path.dirname(__file__), '..'))

def A(im): return np.asarray(im).astype(np.float32)
def save(a, name, q=92):
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save('assets/' + name, quality=q)
def box(x, r, ax):
    pad = [(0, 0)] * x.ndim; pad[ax] = (r + 1, r)
    c = np.cumsum(np.pad(x, pad, mode='edge'), axis=ax)
    n = x.shape[ax]
    return (np.take(c, range(2 * r + 1, 2 * r + 1 + n), axis=ax) - np.take(c, range(0, n), axis=ax)) / (2 * r + 1)
def blur(x, r):
    y = x.astype(np.float32)
    for _ in range(3): y = box(box(y, r, 0), r, 1)
    return y

# ---------- envelope + seal ----------
env = Image.open('src/envelope.jpg').convert('RGB')            # 1080x1920
e = A(env)
H, W = e.shape[:2]
SC, SX, SY = 542.0, 958.0, 0                                     # seal centre
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
rr = np.hypot(xx - SC, (yy - SX))
warm = e[..., 0] - e[..., 2]
al = np.clip((warm - 4) / 12, 0, 1) * np.clip((200 - rr) / 8, 0, 1)
# fill holes inside the wax (cool shadows of the relief) and trim specks
m = Image.fromarray((al * 255).astype(np.uint8))
m = m.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))
solid = A(m) / 255
inside = (rr < 150).astype(np.float32)
alpha = np.maximum(solid, inside)
alpha = A(Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))) / 255
x0, y0, x1, y1 = int(SC - 205), int(SX - 205), int(SC + 205), int(SX + 205)
seal = np.dstack([e[y0:y1, x0:x1], alpha[y0:y1, x0:x1] * 255])
Image.fromarray(seal.astype(np.uint8), 'RGBA').resize((332, 332), Image.LANCZOS).save('assets/seal.png')
# paper under the seal: smooth fill from the paper around + grain from a plain patch of the bottom flap
hole = np.clip((246 - rr) / 26, 0, 1)                            # the seal and its shadow
keep = (hole < 0.02).astype(np.float32)
lf = None
for r in (140, 60, 25):
    den = blur(keep, r)
    lr = np.stack([blur(e[..., k] * keep, r) for k in range(3)], 2) / np.maximum(den, 1e-6)[..., None]
    lf = lr if lf is None else lr * np.clip(den / .12, 0, 1)[..., None] + lf * (1 - np.clip(den / .12, 0, 1)[..., None])
pt = e[1150:1300, 470:610]
phf = pt - np.stack([blur(pt[..., k], 3) for k in range(3)], 2)
hf = np.zeros_like(e)
rng = np.random.default_rng(5)
T = 28
for y in range(y0 - 40, y1 + 40, T):
    for x in range(x0 - 40, x1 + 40, T):
        oy, ox = rng.integers(0, phf.shape[0] - T), rng.integers(0, phf.shape[1] - T)
        blk = phf[oy:oy + T, ox:ox + T]
        if rng.random() < .5: blk = blk[:, ::-1]
        if rng.random() < .5: blk = blk[::-1]
        hf[y:y + T, x:x + T] = blk
e2 = e * (1 - hole[..., None]) + (lf + hf) * hole[..., None]
envc = Image.fromarray(np.clip(e2, 0, 255).astype(np.uint8)).resize((876, 1557), Image.LANCZOS)
envc.crop((0, 16, 876, 16 + 1524)).save('assets/env.jpg', quality=93)

# ---------- hero, cards ----------
hero = Image.open('src/clean/couple.jpg').convert('RGB')          # 1054x1492
hero.resize((876, round(1492 * 876 / 1054)), Image.LANCZOS).save('assets/hero.jpg', quality=93)
card = Image.open('src/clean/cornflower_card.jpg').convert('RGB')  # 1086x1448
card.resize((876, 1168), Image.LANCZOS).save('assets/card.jpg', quality=93)
pc = Image.open('src/clean/peony_card.jpg').convert('RGB')
pc.crop((60, 280, 1026, 1180)).resize((876, 816), Image.LANCZOS).save('assets/date.jpg', quality=93)
cs = Image.open('src/clean/cornflower_set.jpg').convert('RGB')
cs.crop((0, 100, 1086, 1330)).resize((876, 992), Image.LANCZOS).save('assets/hosts.jpg', quality=93)

# ---------- programme background: the wedding table, darkened navy ----------
tb = Image.open('src/table.jpg').convert('RGB')                    # 236x354
tb = tb.crop((0, 25, 236, 329)).resize((800, 1030), Image.LANCZOS).filter(ImageFilter.GaussianBlur(2.2))
t = A(ImageOps.grayscale(tb).convert('RGB'))
navy = np.array([24, 34, 54], np.float32)
save(t * 0.42 + navy * 0.58 + np.array([0, 3, 10]), 'prog.jpg')

# ---------- footer: one peony in dark monochrome ----------
pf = Image.open('src/peony_card.jpg').convert('RGB').crop((520, 974, 1060, 1448)).resize((876, 769), Image.LANCZOS)
g = A(ImageOps.grayscale(pf))
g = (g / 255) ** 1.8 * 255
save(np.dstack([g * .40 + 7, g * .43 + 10, g * .50 + 17]), 'foot.jpg')

# ---------- blue painted texture ----------
bt = Image.open('src/blue_texture.jpg').convert('RGB')             # 736x1104
bt.resize((904, 1356), Image.LANCZOS).save('assets/intro_bg.jpg', quality=90)
b = A(bt.resize((600, 900), Image.LANCZOS))
lum = b @ np.array([.299, .587, .114], np.float32)
v = (lum - lum.mean())[..., None]
save(np.array([52, 70, 102], np.float32) + v * 0.35, 'tex.jpg')

# ---------- cut-outs ----------
# cornflower heads: difference matte against the cream paper (blue petals, their white tips and the calyx)
cfa = A(Image.open('src/cornflower_card.jpg').convert('RGB'))
P0 = np.array([231.0, 222.0, 215.0], np.float32)
near = (np.linalg.norm(cfa - P0, axis=2) < 16).astype(np.float32)
Bp = np.stack([blur(cfa[..., k] * near, 30) for k in range(3)], 2) / np.maximum(blur(near, 30), 1e-3)[..., None]
Bp = np.where(blur(near, 30)[..., None] > 0.05, Bp, P0)
dist = np.linalg.norm(cfa - Bp, axis=2)
blu = cfa[..., 2] - cfa[..., 0]
def cfcut(bx, name, width):
    x0, y0, x1, y1 = bx
    d = dist[y0:y1, x0:x1]; b = blu[y0:y1, x0:x1]; rgb = cfa[y0:y1, x0:x1]
    al = np.maximum(np.clip((d - 24) / 24, 0, 1), np.clip((b + 2) / 20, 0, 1))
    h, w = al.shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    al *= np.clip(np.minimum.reduce([xx, yy, w - 1 - xx, h - 1 - yy]) / 12, 0, 1)
    m = Image.fromarray((al * 255).astype(np.uint8))
    dens = A(m.filter(ImageFilter.BoxBlur(6))) / 255
    al = A(m) / 255 * np.clip((dens - .10) / .15, 0, 1)
    # colour un-mixed from the paper so light edges do not keep a cream halo
    alc = np.maximum(al, 1e-3)[..., None]
    col = np.clip((rgb - (1 - alc) * Bp[y0:y1, x0:x1]) / alc, 0, 255)
    col = np.where(al[..., None] > .03, col, rgb)
    out = Image.fromarray(np.dstack([col, al * 255]).astype(np.uint8), 'RGBA')
    out.resize((width, round(out.height * width / out.width)), Image.LANCZOS).save('assets/' + name + '.png', optimize=True)
cfcut((280, 55, 510, 275), 'cf1', 230)
cfcut((38, 322, 312, 540), 'cf2', 274)
cfcut((822, 705, 1058, 880), 'cf3', 236)
cfcut((618, 1048, 862, 1210), 'cf4', 244)
cfcut((160, 730, 215, 825), 'bud', 55)
# the blue silk ribbon of cornflower_set.jpg against the linen (alpha from a smoothed blue-ness)
rb = Image.open('src/cornflower_set.jpg').convert('RGB').crop((0, 780, 340, 1448))
ra = A(rb)
bl = A(Image.fromarray(np.clip(ra[..., 2] - ra[..., 0] + 128, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.2))) - 128
al = np.clip((bl - 4) / 16, 0, 1)
yy, xx = np.mgrid[0:ra.shape[0], 0:ra.shape[1]].astype(np.float32)
al *= np.clip(yy / 60, 0, 1) * np.clip((ra.shape[1] - 1 - xx) / 30, 0, 1)
Image.fromarray(np.dstack([ra, al * 255]).astype(np.uint8), 'RGBA').save('assets/ribbon.png', optimize=True)
print('ok')
