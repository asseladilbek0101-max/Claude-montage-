# First-page picture from src/hero_photo.png (the couple's hands with the bouquet).
# The names written on the dress read "Бексултан" and "Эсел" (у instead of ұ, Э instead of Ә),
# so they and the "&" are painted out here; index.html writes "Бексұлтан & Әсел" in the same place.
# The date "24.12.27" under them is kept.
import os
import numpy as np
from PIL import Image, ImageFilter
os.chdir(os.path.join(os.path.dirname(__file__), '..'))

def box(x, r, ax):
    pad = [(0, 0)] * x.ndim; pad[ax] = (r + 1, r)
    c = np.cumsum(np.pad(x, pad, mode='edge'), axis=ax)
    n = x.shape[ax]
    return (np.take(c, range(2 * r + 1, 2 * r + 1 + n), axis=ax) - np.take(c, range(0, n), axis=ax)) / (2 * r + 1)
def blur(x, r):
    y = x.astype(np.float32)
    for _ in range(3): y = box(box(y, r, 0), r, 1)
    return y

im = np.asarray(Image.open('src/hero_photo.png').convert('RGB')).astype(np.float32)
H, W = im.shape[:2]
lum = im @ np.array([.299, .587, .114], np.float32)
X0, Y0, X1, Y1 = 540, 108, 962, 374                 # the names and the "&" (the date starts at y=380)
reg = np.zeros((H, W), bool); reg[Y0:Y1, X0:X1] = True
bgl = blur(np.where(lum > 200, lum, 225), 10)
text = reg & (lum < bgl - 22)
m = Image.fromarray((text * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1.6))
mf = np.asarray(m).astype(np.float32) / 255
mf[~reg] = 0
keep = (mf < 0.02).astype(np.float32)
# low frequencies: the dress around the letters; fine lace: copied from clean rows below / above
lf = np.stack([blur(im[..., k] * keep, 14) for k in range(3)], 2) / np.maximum(blur(keep, 14), 1e-3)[..., None]
hf_all = im - np.stack([blur(im[..., k], 5) for k in range(3)], 2)
hf = np.zeros_like(im)
ys = np.arange(H)
for y in range(Y0, Y1):
    dy = 317 if y < 300 else -252
    hf[y] = hf_all[y + dy]
fill = lf + hf
out = im * (1 - mf[..., None]) + fill * mf[..., None]
img = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))
img.resize((876, 1314), Image.LANCZOS).save('assets/hero.jpg', quality=93)
img.crop((500, 90, 1000, 440)).save('/tmp/hero_clean_check.png')
print('ok', int(text.sum()))
