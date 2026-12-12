# Prepares every picture used by index.html from the three source pictures in src/.
#   src/hand.png   — bride's hand with the silver hand-chain (arches, round pictures)
#   src/roses.jpg  — pink rose wallpaper (page background, made seamless)
#   src/rugs.jpg   — pink rugs collage (round picture, countdown background)
# Usage: python3 tools/make_assets.py   (run from the project folder)
import numpy as np
from PIL import Image, ImageFilter

SRC, OUT = 'src/', 'assets/'


def arr(im):
    return np.asarray(im).astype(np.float32)


def save(a, name, q=92):
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(OUT + name, quality=q)


# ---------- hand photo: remove the small logo in the top-left corner ----------
hand = arr(Image.open(SRC + 'hand.png').convert('RGB'))
H, W = hand.shape[:2]
yy, xx = np.mgrid[0:H, 0:W]
# feathered patch: copy the embroidery from 110 px to the right over the logo area
x0, y0, x1, y1 = 8, 8, 110, 108
m = np.zeros((H, W), np.float32)
m[y0:y1, x0:x1] = 1
m = arr(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(10))) / 255
m[:y1 - 20, :x1 - 20] = 1
src = np.roll(hand, -110, axis=1)
hand = hand * (1 - m[..., None]) + src * m[..., None]
save(hand, 'hand.jpg', 94)
handI = Image.fromarray(hand.astype(np.uint8))

# ---------- rose wallpaper: seamless vertical tile ----------
# The pattern repeats every P=988 rows, shifted 15 px sideways; shear it so it repeats straight down.
ro = arr(Image.open(SRC + 'roses.jpg').convert('RGB'))
P, DX, Y0 = 988, 15.0, 200            # Y0: start below the Pinterest caption
rows = np.arange(Y0, Y0 + P + 40)
sh = np.zeros((len(rows), ro.shape[1] - 16, 3), np.float32)
xs = np.arange(16, ro.shape[1]).astype(np.float32)
for i, y in enumerate(rows):
    s = xs - DX * (y - Y0) / P
    for c in range(3):
        sh[i, :, c] = np.interp(s, np.arange(ro.shape[1]), ro[y, :, c])
tile = sh[:P].copy()
# blend the first rows with the rows one period further down: the seam disappears
B = 40
w = (np.arange(B) / B)[:, None, None]
tile[:B] = sh[P:P + B] * (1 - w) + sh[:B] * w
# soften: lighten towards a warm cream so that text stays readable
cream = np.array([249, 244, 240], np.float32)
alpha = 0.50
soft = cream * (1 - alpha) + tile * alpha
img = Image.fromarray(np.clip(soft, 0, 255).astype(np.uint8))
Wt = 824
img = img.resize((Wt, round(P * Wt / tile.shape[1])), Image.LANCZOS)
img.save(OUT + 'roses_tile.jpg', quality=92)
# full-strength version for the intro backdrop of the collage columns
img2 = Image.fromarray(np.clip(cream * .25 + tile * .75, 0, 255).astype(np.uint8)).resize(img.size, Image.LANCZOS)
img2.save(OUT + 'roses_tile_strong.jpg', quality=90)

# ---------- rugs collage ----------
rugs = Image.open(SRC + 'rugs.jpg').convert('RGB')
# countdown background: lower part of the collage (no caption there)
rugs.crop((0, 760, 1080, 1920)).resize((824, 885), Image.LANCZOS).save(OUT + 'rugs_foot.jpg', quality=90)


def circle(im, cx, cy, r, name, size=300):
    im.crop((cx - r, cy - r, cx + r, cy + r)).resize((size, size), Image.LANCZOS).save(OUT + name, quality=92)


# round pictures of the programme (alternating sides)
circle(handI, 545, 960, 250, 'c1.jpg')       # hand-chain jewellery
circle(rugs, 150, 480, 150, 'c2.jpg')        # rug medallion (diamond)
circle(handI, 455, 520, 175, 'c3.jpg')       # pink embroidered flower

# ---------- backdrop behind the phone: blurred grey / grey-green ----------
BW, BH = 720, 1280
y = np.linspace(0, 1, BH)[:, None]
x = np.linspace(0, 1, BW)[None, :]
top = np.array([205, 202, 206], np.float32)
mid = np.array([176, 174, 170], np.float32)
low = np.array([168, 166, 161], np.float32)
base = np.zeros((BH, BW, 3), np.float32)
for c in range(3):
    t1 = np.clip(y / .45, 0, 1)
    t2 = np.clip((y - .45) / .55, 0, 1)
    base[..., c] = top[c] + (mid[c] - top[c]) * t1 + (low[c] - mid[c]) * t2 + 0 * x
# grey-green shadow in the lower left, lighter band on the right
green = np.array([114, 125, 114], np.float32)
gl = np.exp(-(((x - 0.0) / .42) ** 2 + ((y - 1.05) / .42) ** 2))
base = base * (1 - gl[..., None] * .95) + green * gl[..., None] * .95
rb = np.exp(-(((x - .97) / .16) ** 2)) * np.exp(-(((y - .82) / .22) ** 2))
base = base + rb[..., None] * 18
img = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(30))
a = arr(img)
rng = np.random.default_rng(3)
a += rng.normal(0, 3.0, a.shape[:2])[..., None]
save(a, 'backdrop.jpg', 92)
print('ok')
