# Builds every picture the video uses from the three pictures in src/.
#   src/book.png          -> scene 1: the pink book, extended to 9:16; its cover as a flat texture (it opens in 3D),
#                            a blank first page and the inside of the cover
#   src/arch_pram.jpg     -> scenes 2-3 and 5-6: arch with the bow; Pinterest label removed, the wallpaper and the arch
#                            continued down to the bottom, the balloons and the pram cut out so they can move
#   src/clouds_shoes.jpg  -> scene 4: pink clouds with balloons and shoes (cropped to 9:16), butterflies cut out
# Output: assets/ at 1.5x of the 720x1280 CSS frame (1080x1920 video), assets/geom.json + geom.js for anim.js.
import os, json
import numpy as np
import cv2
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'src')
OUT = os.path.join(ROOT, 'assets')
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)
GEOM = {}


def load(name):
    return np.asarray(Image.open(os.path.join(SRC, name)).convert('RGB')).astype(np.float32)


def save(a, name, q=93):
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    if name.endswith('.png'):
        im.save(os.path.join(OUT, name), optimize=True)
    else:
        im.save(os.path.join(OUT, name), quality=q)


def save_rgba(rgb, alpha, name):
    im = np.dstack([np.clip(rgb, 0, 255), np.clip(alpha * 255, 0, 255)]).astype(np.uint8)
    Image.fromarray(im, 'RGBA').save(os.path.join(OUT, name), optimize=True)


def inpaint(img, mask, r=6):
    a8 = np.clip(img, 0, 255).astype(np.uint8)
    out = cv2.inpaint(a8, mask.astype(np.uint8) * 255, r, cv2.INPAINT_TELEA)
    return out.astype(np.float32)


def cutout(img, mask, name, pad=4):
    """save the masked piece as a PNG, return its box (x0, y0, x1, y1) in img px"""
    ys, xs = np.where(mask)
    x0, y0 = max(xs.min() - pad, 0), max(ys.min() - pad, 0)
    x1, y1 = min(xs.max() + pad + 1, img.shape[1]), min(ys.max() + pad + 1, img.shape[0])
    al = cv2.GaussianBlur(mask.astype(np.float32), (0, 0), .8)
    save_rgba(img[y0:y1, x0:x1], al[y0:y1, x0:x1], name)
    return int(x0), int(y0), int(x1), int(y1)


def extend(band, n, flip_first=True, blur=22):
    """continue a band of rows outward by ping-pong mirroring, more and more blurred"""
    rows = []
    b = band[::-1] if flip_first else band
    while sum(r.shape[0] for r in rows) < n:
        rows.append(b)
        b = b[::-1]
    out = np.concatenate(rows, 0)[:n]
    blurred = cv2.GaussianBlur(out, (0, 0), blur)
    w = np.clip(np.arange(n) / max(n * .35, 1), 0, 1)[:, None, None]
    return out * (1 - w) + blurred * w


# =================================================================== 1. the book
book = load('book.png')
BH, BW = book.shape[:2]                      # 1312 x 1199
K = 720 / BW                                 # photo px -> CSS px
TOP = 246                                    # the photo sits 246 CSS px below the top of the frame
# the front cover, from the crease next to the spine to the outer edges (photo px)
QUAD = np.float32([[124, 57], [1121, 56], [1118, 1249], [124, 1250]])
RW, RH = 599, 717                            # cover size in CSS px

ext_top = round(TOP / K)
ext_bot = round((1280 - TOP) / K) - BH
H_all = BH + ext_top + ext_bot
# backdrop: the colours at the photo's top and bottom edges, very soft, with light bokeh
canvas = np.zeros((H_all, BW, 3), np.float32)
top_c = cv2.GaussianBlur(book[:30].mean(0, keepdims=True), (0, 0), sigmaX=90, sigmaY=.1)
bot_c = cv2.GaussianBlur(book[BH - 30:].mean(0, keepdims=True), (0, 0), sigmaX=90, sigmaY=.1)
neutral = np.array([243, 233, 236], np.float32)
yr = np.arange(H_all, dtype=np.float32)[:, None, None]
wt = np.clip((ext_top + 40 - yr) / (ext_top + 40), 0, 1)        # 1 at the very top, 0 at the photo
wb = np.clip((yr - (ext_top + BH - 40)) / (ext_bot + 40), 0, 1)
canvas[:] = neutral
canvas = canvas * (1 - np.clip(wt * 2.5, 0, 1) * 0) 
mid_t = top_c[None, 0] if False else top_c
canvas = np.where(yr < ext_top + BH / 2, top_c * (1 - wt * .55) + neutral * wt * .55, bot_c * (1 - wb * .55) + neutral * wb * .55)
canvas = cv2.GaussianBlur(canvas, (0, 0), 25)
# soft bokeh discs
for i in range(26):
    top_half = i % 2 == 0
    cx_ = rng.uniform(0, BW)
    cy_ = rng.uniform(0, ext_top - 20) if top_half else rng.uniform(ext_top + BH + 20, H_all)
    rad = rng.uniform(14, 46)
    col = np.array([255, 236, 242] if rng.random() < .6 else [255, 246, 228], np.float32)
    d = np.hypot(np.arange(BW)[None, :] - cx_, np.arange(H_all)[:, None] - cy_)
    disc = np.clip((rad - d) / 3.0, 0, 1) * rng.uniform(.18, .38)
    canvas = canvas * (1 - disc[..., None]) + col * disc[..., None]
canvas = cv2.GaussianBlur(canvas, (0, 0), 1.6)
# the photo, its top and bottom rows fading into the backdrop
al = np.ones((BH, 1, 1), np.float32)
ft, fb = 46, 52
al[:ft, 0, 0] = np.linspace(0, 1, ft) ** 1.3
al[BH - fb:, 0, 0] = np.linspace(1, 0, fb) ** 1.3
canvas[ext_top:ext_top + BH] = canvas[ext_top:ext_top + BH] * (1 - al) + book * al
canvas += rng.normal(0, 1.2, canvas.shape).astype(np.float32)
save(cv2.resize(canvas, (1080, 1920), interpolation=cv2.INTER_AREA), 'book_bg.jpg')

TS = 1.75                                    # texture px per CSS px (sharp at the camera's zoom)
tw, th = round(RW * TS), round(RH * TS)
M = cv2.getPerspectiveTransform(QUAD, np.float32([[0, 0], [tw, 0], [tw, th], [0, th]]))
cover = cv2.warpPerspective(book, M, (tw, th), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
yy, xx = np.mgrid[0:th, 0:tw]
r = 30 * TS
alpha = np.ones((th, tw), np.float32)
for cy in (r, th - 1 - r):
    cx_ = tw - 1 - r
    d = np.hypot(xx - cx_, yy - cy)
    corner = (xx > cx_) & ((yy < r) if cy == r else (yy > th - 1 - r))
    alpha[corner] = np.clip(r - d[corner] + .5, 0, 1)
save_rgba(cover, alpha, 'cover.png')

# blank first page: white paper, grain, a soft gutter shadow along the spine
page = np.ones((th, tw, 3), np.float32) * np.array([253, 251, 250], np.float32)
grain = cv2.GaussianBlur(rng.normal(0, 1, (th, tw)).astype(np.float32), (0, 0), .8) * 3.0
fib = cv2.GaussianBlur(rng.normal(0, 1, (th, tw)).astype(np.float32), (0, 0), sigmaX=6, sigmaY=1.2) * 2.0
page += (grain + fib)[..., None]
u = xx / tw
page *= (1 - 0.15 * np.exp(-u / .035) - 0.05 * np.exp(-u / .14))[..., None]
page *= (1 - .03 * (yy / th))[..., None]
rim = np.minimum.reduce([tw - 1 - xx, yy, th - 1 - yy]).astype(np.float32)
page *= (1 - .10 * np.exp(-rim / (2.2 * TS)))[..., None]
pa = np.ones((th, tw), np.float32)
inset = 7 * TS                                               # the back board shows as a thin pink rim
rr = 24 * TS                                                 # its outer corners are rounded too
pa[(xx > tw - inset) | (yy < inset) | (yy > th - inset)] = 0
for cy in (inset + rr, th - inset - rr):
    cx_ = tw - inset - rr
    d = np.hypot(xx - cx_, yy - cy)
    corner = (xx > cx_) & ((yy < cy) if cy < th / 2 else (yy > cy))
    pa[corner] = np.minimum(pa[corner], np.clip(rr - d[corner] + .5, 0, 1))
pa = cv2.GaussianBlur(pa, (0, 0), 1.0)
save_rgba(page, pa, 'page.png')

# inside of the cover: pale pink paper
endp = np.ones((th, tw, 3), np.float32) * np.array([247, 222, 229], np.float32)
endp += (grain * 1.2 + fib)[..., None]
endp *= (1 - .10 * np.exp(-np.minimum.reduce([xx, tw - 1 - xx, yy, th - 1 - yy]) / (10 * TS)))[..., None]
save_rgba(endp, alpha, 'endpaper.png')

quad_css = QUAD * K + np.float32([0, TOP])
Hm = cv2.getPerspectiveTransform(np.float32([[0, 0], [RW, 0], [RW, RH], [0, RH]]), quad_css)
GEOM['book'] = {'H': (Hm / Hm[2, 2]).tolist(), 'w': RW, 'h': RH}
stars = [(323, 149), (886, 141), (267, 202), (943, 203), (222, 261), (996, 261), (253, 331), (965, 331)]
GEOM['stars'] = [[x * K, y * K + TOP] for x, y in stars]
print('book done', quad_css.tolist())

# =================================================================== 2. the arch with the bow
A = load('arch_pram.jpg')
AH, AW = A.shape[:2]                         # 1920 x 1080
yy, xx = np.mgrid[0:AH, 0:AW]
orig = A.copy()
WALL_BOTTOM = 1384                           # the wallpaper picture ends here, plain white below
CXA = 551.5                                  # the arch is symmetric about this column
# the arch line (centre of the 8 px pink line): vertical sides, a round top
LX, RX, SPRING = 93.0, 1010.0, 600.0
RAD = (RX - LX) / 2


def arch_dist(x, y):
    """distance from the centre line of the arch"""
    side = np.minimum(np.abs(x - LX), np.abs(x - RX))
    circ = np.abs(np.hypot(x - CXA, (y - SPRING) * RAD / 456.0) - RAD)
    return np.where(y >= SPRING, side, circ)


def inside_arch(x, y, inset=6):
    inner_side = (x > LX + inset) & (x < RX - inset)
    inner_circ = np.hypot(x - CXA, (y - SPRING) * RAD / 456.0) < RAD - inset
    return np.where(y >= SPRING, inner_side, inner_circ)


# --- 2a. fill the white margins of the wallpaper picture (top rows, right columns)
A[:16] = A[16:32][::-1]
A[:, 1063:] = A[:, 1063 - (AW - 1063):1063][:, ::-1]
A[:16] = A[16:32][::-1]

# --- 2b. Pinterest label: logo and two lines of white text in the top-left corner.
# Left of the bow: the same corner on the right side, mirrored (the picture is symmetric).
mir = A[:, ::-1].copy()
shift = int(round(2 * CXA)) - (AW - 1)       # mirrored column x' = 2*CXA - x
mir = np.roll(mir, shift, axis=1)
mir[:, :shift + 1] = A[:, AW - 64 + 0:AW - 64 + shift + 1]   # no mirror there: right-hand wallpaper
# the bow's outline near the label (pink, filled)
bx_0, bx_1, by_0, by_1 = 320, 520, 0, 200
sub = orig[by_0:by_1, bx_0:bx_1]
hull_s = ndi.binary_fill_holes(ndi.binary_closing((sub[..., 0] - sub[..., 1]) > 28, iterations=5))
lab, n = ndi.label(hull_s)
sizes = np.bincount(lab.ravel()); sizes[0] = 0
hull_s = lab == np.argmax(sizes)
hull = np.zeros((AH, AW), bool); hull[by_0:by_1, bx_0:bx_1] = hull_s
# left of the bow: the mirrored corner replaces logo, letters and all
X1L = 356
wl = np.zeros((AH, AW), np.float32)
wl[4:134, 0:X1L] = 1
wl[hull] = 0
wl = cv2.GaussianBlur(wl, (0, 0), 2.5) * (~ndi.binary_dilation(hull, iterations=1))
A = A * (1 - wl[..., None]) + mir * wl[..., None]
# on the bow: thin white letters (and their grey shade), found by a small white top-hat; inpainted
mn = orig.min(2)
reg = np.zeros((AH, AW), bool); reg[14:124, 340:480] = True
th_ = mn - ndi.grey_opening(mn, size=(11, 11))
lm = reg & ndi.binary_dilation(hull, iterations=4) & (th_ > 12) & (mn > 196)
# wallpaper above the bow's top edge, right of the mirrored part: inpaint it too
lm |= reg & ~hull & (xx >= X1L - 4)
lm = ndi.binary_dilation(lm, iterations=2) & (yy < 126)
A = np.where(lm[..., None], inpaint(A, lm, 3), A)
# soften the repaired strokes so they read as watercolour
lf = cv2.GaussianBlur(lm.astype(np.float32), (0, 0), 2.0)[..., None]
A = A * (1 - lf) + cv2.GaussianBlur(A, (0, 0), 3.5) * lf

# --- 2c. the balloons in the top-left corner: cut out, and the corner behind them rebuilt
BX0, BY0, BX1, BY1 = 0, 186, 330, 672
behind = A.copy()
# the picture is symmetric: the mirrored right side has the wallpaper, the arch line and the white inside
behind[BY0:BY1, 0:BX1] = mir[BY0:BY1, 0:BX1]
diff = np.abs(orig - behind).max(2)
bm = np.zeros((AH, AW), bool)
bm[BY0:BY1, BX0:BX1] = diff[BY0:BY1, BX0:BX1] > 22
bm = ndi.binary_closing(bm, iterations=3)
bm = ndi.binary_fill_holes(bm)
bm = ndi.binary_opening(bm, iterations=1)
lab, n = ndi.label(bm)
sizes = np.bincount(lab.ravel()); sizes[0] = 0
bm = np.isin(lab, np.where(sizes > 400)[0])
bm = ndi.binary_dilation(bm, iterations=2)
GEOM['balloons'] = cutout(orig, bm, 'balloons.png')
soft = cv2.GaussianBlur(ndi.binary_dilation(bm, iterations=4).astype(np.float32), (0, 0), 2)[..., None]
A = A * (1 - soft) + behind * soft

# --- 2d. the inside of the arch is plain white (removes stray marks); the bow stays
ins = inside_arch(xx, yy, 7) & (yy < WALL_BOTTOM)
bow = np.zeros((AH, AW), bool); bow[0:405, 335:785] = True
bow &= (255 - orig.min(2)) > 14
bow = ndi.binary_dilation(ndi.binary_fill_holes(ndi.binary_closing(bow, iterations=3)), iterations=3)
clean = ins & ~bow
A[clean] = 255.0

# --- 2e. continue the wallpaper, the arch sides and the white inside down to the bottom
wall = (xx < LX - 6) | (xx > RX + 6)
ink = ((255 - A.min(2)) > 16) & wall
row_ink = ink[:, :].sum(1).astype(np.float32)
row_ink = np.convolve(row_ink, np.ones(9) / 9, 'same')
ya = 1330 + int(np.argmin(row_ink[1330:1380]))   # quiet rows to join at
yb = 700 + int(np.argmin(row_ink[700:860]))
blockL = ya - yb
y = ya
while y < AH:
    n = min(blockL, AH - y)
    A[y:y + n] = A[yb:yb + n]
    y += n
F = 10
for yj in range(ya, AH, blockL):
    if yj + F >= AH: break
    t = np.linspace(0, 1, 2 * F)[:, None, None]
    top_part = A[yj - F:yj + F].copy()
    A[yj - F:yj + F] = cv2.GaussianBlur(top_part, (0, 0), sigmaX=.1, sigmaY=1.2)
print('arch joins at', ya, yb, blockL)
# the white inside below the old picture
A[(yy >= WALL_BOTTOM - 4) & inside_arch(xx, yy, 7)] = 255.0

# --- 2f. the pram: cut out of the white bottom of the original picture
PX0, PY0, PX1, PY1 = 575, 1430, 1040, 1920
pr = np.zeros((AH, AW), bool)
sub = orig[PY0:PY1, PX0:PX1]
pr[PY0:PY1, PX0:PX1] = ((255 - sub.min(2)) > 10) | ((sub.max(2) - sub.min(2)) > 10)
pr = ndi.binary_closing(pr, iterations=2)
pr = ndi.binary_fill_holes(pr)
lab, n = ndi.label(pr)
sizes = np.bincount(lab.ravel()); sizes[0] = 0
pr = np.isin(lab, np.where(sizes > 150)[0])
GEOM['pram'] = cutout(orig, pr, 'pram.png', pad=3)
save(cv2.resize(A, (1080, 1920), interpolation=cv2.INTER_AREA), 'arch_bg.jpg')
print('arch done', GEOM['balloons'], GEOM['pram'])

# =================================================================== 3. pink clouds, balloons and shoes
C = load('clouds_shoes.jpg')
CX0 = 65
C = C[:, CX0:CX0 + 711]
cs = 1920 / C.shape[0]                       # source px -> output px
Cbig = cv2.resize(C, (1080, 1920), interpolation=cv2.INTER_CUBIC)
yy, xx = np.mgrid[0:1920, 0:1080]
GEOM['butterflies'] = []
for i, (bx0, by0, bx1, by1) in enumerate([(616, 236, 726, 346), (736, 314, 792, 366)]):
    X0, Y0, X1, Y1 = [int(round(v)) for v in ((bx0 - CX0) * cs, by0 * cs, (bx1 - CX0) * cs, by1 * cs)]
    X1 = min(X1, 1080)
    box = np.zeros((1920, 1080), bool); box[Y0:Y1, X0:X1] = True
    bgi = inpaint(Cbig, box, 12)
    bgi = cv2.GaussianBlur(bgi, (0, 0), 3)
    d = np.abs(Cbig - bgi).max(2)
    m = box & (d > 9)
    m = ndi.binary_closing(m, iterations=3)
    m = ndi.binary_fill_holes(m)
    lab, n = ndi.label(m)
    sizes = np.bincount(lab.ravel()); sizes[0] = 0
    m = lab == np.argmax(sizes)
    m = ndi.binary_dilation(m, iterations=2)
    GEOM['butterflies'].append(cutout(Cbig, m, 'butterfly%d.png' % (i + 1)))
    full = ndi.binary_dilation(m, iterations=6)
    Cbig = np.where(full[..., None], inpaint(Cbig, full, 10), Cbig)
save(Cbig, 'clouds_bg.jpg')
print('clouds done', GEOM['butterflies'])

GEOM = json.loads(json.dumps(GEOM, default=float))
json.dump(GEOM, open(os.path.join(OUT, 'geom.json'), 'w'), indent=1)
with open(os.path.join(OUT, 'geom.js'), 'w') as f:
    f.write('window.GEOM = ' + json.dumps(GEOM) + ';\n')
