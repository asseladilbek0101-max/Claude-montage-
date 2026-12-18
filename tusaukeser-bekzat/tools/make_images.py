# Builds every picture the video uses from the four pictures in src/.
#   src/book.png            -> scene 1: the book on the table, extended to 9:16; its cover straightened into a
#                              flat texture (it opens in 3D), a blank first page, the inside of the cover
#   src/arch_balloons.jpg   -> scenes 2-3: arch with clouds; Pinterest label removed, the two hot-air balloons cut out
#                              (they were pasted on white boxes) and the stripes/arch behind them redrawn
#   src/giraffe_frame.jpg   -> scene 4: frame with the giraffe (cropped to 9:16), giraffe cut out so it can bounce
#   src/stripes_parade.jpg  -> scenes 5-6: stripes with the animal parade; Pinterest label removed
# Output: assets/ at 1.5x of the 720x1280 CSS frame (1080x1920 video), assets/geom.json for anim.js.
import os, json
import numpy as np
import cv2
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'src')
OUT = os.path.join(ROOT, 'assets')
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(5)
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


# =================================================================== 1. the book
book = load('book.png')
BH, BW = book.shape[:2]                      # 1448 x 1086
K = 720 / BW                                 # photo px -> CSS px
TOP = 109                                    # the photo sits 109 CSS px below the top of the frame
# the front cover, from the hinge crease next to the spine to the outer edges (photo px)
QUAD = np.float32([[147, 384], [928, 345], [1003, 1172], [210, 1248]])
RW, RH = 518, 570                            # straightened cover size in CSS px

# --- background extended to 9:16: blurred mirror of the table/cloth above and below the photo
ext_top = round(TOP / K)                     # 164 photo px
ext_bot = round((1280 - TOP) / K) - BH       # rows below the photo
H_all = BH + ext_top + ext_bot
canvas = np.zeros((H_all, BW, 3), np.float32)
canvas[ext_top:ext_top + BH] = book


def extend(band, n, flip_first=True):
    """continue a band of rows outward by ping-pong mirroring, more and more blurred"""
    rows = []
    b = band[::-1] if flip_first else band
    while sum(r.shape[0] for r in rows) < n:
        rows.append(b)
        b = b[::-1]
    out = np.concatenate(rows, 0)[:n]
    blurred = cv2.GaussianBlur(out, (0, 0), 18)
    w = np.clip(np.arange(n) / max(n * .55, 1), 0, 1)[:, None, None]
    return out * (1 - w) + blurred * w


# top: only the first rows above the toy car are clean; smooth them sideways before mirroring
top_band = cv2.GaussianBlur(book[:26], (0, 0), sigmaX=10, sigmaY=2)
top = extend(top_band, ext_top)[::-1]
canvas[:ext_top] = top
bot_band = book[BH - 150:]
canvas[ext_top + BH:] = extend(bot_band, ext_bot)
# soften the seams
for y0 in (ext_top, ext_top + BH):
    seam = canvas[y0 - 12:y0 + 12].copy()
    canvas[y0 - 12:y0 + 12] = cv2.GaussianBlur(seam, (0, 0), 3)
canvas += rng.normal(0, 1.6, canvas.shape).astype(np.float32) * (np.arange(H_all)[:, None, None] < ext_top) \
    + rng.normal(0, 1.6, canvas.shape).astype(np.float32) * (np.arange(H_all)[:, None, None] >= ext_top + BH)
bg = cv2.resize(canvas, (1080, 1920), interpolation=cv2.INTER_AREA)
save(bg, 'book_bg.jpg')

# --- the cover straightened (3x the CSS size, so it stays sharp when the camera moves in)
TS = 2.5
tw, th = round(RW * TS), round(RH * TS)
M = cv2.getPerspectiveTransform(QUAD, np.float32([[0, 0], [tw, 0], [tw, th], [0, th]]))
cover = cv2.warpPerspective(book, M, (tw, th), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
# rounded outer corners (right side), straight along the hinge
yy, xx = np.mgrid[0:th, 0:tw]
r = 17 * TS
alpha = np.ones((th, tw), np.float32)
for cy in (r, th - 1 - r):
    cx_ = tw - 1 - r
    d = np.hypot(xx - cx_, yy - cy)
    corner = (xx > cx_) & ((yy < r) if cy == r else (yy > th - 1 - r))
    alpha[corner] = np.clip(r - d[corner] + .5, 0, 1)
save_rgba(cover, alpha, 'cover.png')

# --- blank first page: warm white paper, grain, a soft gutter shadow along the spine
page = np.ones((th, tw, 3), np.float32) * np.array([251, 250, 246], np.float32)
grain = cv2.GaussianBlur(rng.normal(0, 1, (th, tw)).astype(np.float32), (0, 0), .8) * 3.2
fib = cv2.GaussianBlur(rng.normal(0, 1, (th, tw)).astype(np.float32), (0, 0), sigmaX=6, sigmaY=1.2) * 2.2
page += (grain + fib)[..., None]
u = xx / tw
gut = 1 - 0.16 * np.exp(-u / .035) - 0.05 * np.exp(-u / .14)
page *= gut[..., None]
page *= (1 - .035 * (yy / th))[..., None]                    # a touch darker towards the bottom
# thin page-block rim at the outer edges
rim = np.minimum.reduce([tw - 1 - xx, yy, th - 1 - yy]).astype(np.float32)
page *= (1 - .10 * np.exp(-rim / (2.2 * TS)))[..., None]
pa = np.ones((th, tw), np.float32)
inset = 5 * TS                                               # the back board shows as a thin blue rim
pa[(xx > tw - inset) | (yy < inset) | (yy > th - inset)] = 0
pa = cv2.GaussianBlur(pa, (0, 0), 1.0)
save_rgba(page, pa, 'page.png')

# --- inside of the cover: pale blue paper
endp = np.ones((th, tw, 3), np.float32) * np.array([226, 236, 246], np.float32)
endp += (grain * 1.2 + fib)[..., None]
endp *= (1 - .10 * np.exp(-np.minimum.reduce([xx, tw - 1 - xx, yy, th - 1 - yy]) / (10 * TS)))[..., None]
save_rgba(endp, alpha, 'endpaper.png')

# homography: straightened cover (CSS px) -> frame (CSS px)
quad_css = QUAD * K + np.float32([0, TOP])
Hm = cv2.getPerspectiveTransform(np.float32([[0, 0], [RW, 0], [RW, RH], [0, RH]]), quad_css)
GEOM['book'] = {'H': (Hm / Hm[2, 2]).tolist(), 'w': RW, 'h': RH}
# gold stars printed on the cover (photo px) for the twinkles
stars = [(272, 438), (345, 463), (788, 408), (830, 460), (852, 420), (270, 640), (330, 688), (850, 632), (878, 688)]
GEOM['stars'] = [[x * K, y * K + TOP] for x, y in stars]
print('book done', quad_css.tolist())


# =================================================================== helpers for the Pinterest label
def fill_columns(img, y0, y1, x0, x1, ref_top=(0, 20), ref_bot=None):
    """vertical stripes: rebuild rows y0..y1 of columns x0..x1 by blending the clean rows above and below"""
    a = img[ref_top[0]:ref_top[1], x0:x1].mean(0)
    b = img[ref_bot[0]:ref_bot[1], x0:x1].mean(0) if ref_bot else a
    n = y1 - y0
    w = np.linspace(0, 1, n)[:, None, None]
    tex = img[ref_bot[0]:ref_bot[1], x0:x1] if ref_bot else img[ref_top[0]:ref_top[1], x0:x1]
    reps = []
    t = tex
    while sum(r.shape[0] for r in reps) < n:
        reps.append(t); t = t[::-1]
    tex = np.concatenate(reps, 0)[:n]
    tex = tex - tex.mean(0, keepdims=True)
    img[y0:y1, x0:x1] = a[None] * (1 - w) + b[None] * w + tex * .8


def label_mask(img, box):
    """white letters of the label: brighter than their surroundings"""
    x0, y0, x1, y1 = box
    reg = img[y0:y1, x0:x1].min(2)
    base = ndi.grey_opening(reg, size=(17, 17))
    m = np.zeros(img.shape[:2], bool)
    m[y0:y1, x0:x1] = (reg - base) > 6
    return ndi.binary_dilation(m, iterations=4)


# =================================================================== 2. arch with clouds and balloons
arch = load('arch_balloons.jpg')
AH, AW = arch.shape[:2]
yy, xx = np.mgrid[0:AH, 0:AW]
# Pinterest label: logo and text in the top-left corner
fill_columns(arch, 22, 112, 0, 166, ref_top=(0, 22), ref_bot=(112, 140))
lm = label_mask(arch, (160, 18, 462, 116))
a8 = np.clip(arch, 0, 255).astype(np.uint8)
inp = cv2.inpaint(cv2.cvtColor(a8, cv2.COLOR_RGB2BGR), lm.astype(np.uint8) * 255, 6, cv2.INPAINT_TELEA)
arch = np.where(lm[..., None], cv2.cvtColor(inp, cv2.COLOR_BGR2RGB).astype(np.float32), arch)
# where the letters crossed the top of the cloud: stripes above the cloud's outline, a blue rim along it
LX0, LY0, LX1, LY1 = 166, 18, 462, 116
puffs = ((((xx - 300) / 130.0) ** 2 + ((yy - 160) / 128.0) ** 2) < 1) | ((((xx - 455) / 60.0) ** 2 + ((yy - 150) / 70.0) ** 2) < 1)
zone = (xx >= LX0) & (xx < LX1) & (yy >= LY0) & (yy < LY1)
st = arch.copy()
fill_columns(st, LY0, LY1, LX0, LX1, ref_top=(0, LY0))
dpu = ndi.distance_transform_edt(puffs)
rimc = (np.clip(1 - dpu / 7.0, 0, 1) ** 1.3 * puffs)[..., None] * .55
cl = arch * (1 - rimc) + np.array([140, 182, 210], np.float32) * rimc
pa_ = cv2.GaussianBlur(puffs.astype(np.float32), (0, 0), .9)[..., None]
patch = st * (1 - pa_) + cl * pa_
zf = cv2.GaussianBlur(zone.astype(np.float32), (0, 0), 1.5)[..., None]
arch = arch * (1 - zf) + patch * zf

# the two balloons sit on white boxes: cut them out
BIG = (605, 12, 946, 576)
SMALL = (868, 400, 1054, 704)
orig = arch.copy()


def cut_balloon(box, ring_y, basket_y):
    x0, y0, x1, y1 = box
    reg = orig[y0:y1, x0:x1]
    dark = 255 - reg.min(2)
    ink = dark > 9
    h = y1 - y0
    env = ink.copy(); env[ring_y - y0 + 8:] = False
    env = ndi.binary_fill_holes(ndi.binary_closing(env, iterations=6))
    env = ndi.binary_erosion(env, iterations=1)
    bas = ink.copy(); bas[:basket_y - y0] = False
    bas = ndi.binary_fill_holes(ndi.binary_closing(bas, iterations=4))
    lab, n = ndi.label(bas)
    if n:
        bas = lab == (np.argmax(np.bincount(lab.ravel())[1:]) + 1)
    solid = cv2.GaussianBlur((env | bas).astype(np.float32), (0, 0), .9)
    rope = np.clip((dark - 8) / 50, 0, 1)
    rope[:ring_y - y0 - 6] = 0; rope[basket_y - y0 + 6:] = 0
    al = np.maximum(solid, rope)
    # take the white out of the semi-transparent edge pixels
    rgb = (reg - (1 - np.maximum(al, 1e-3))[..., None] * 255) / np.maximum(al, 1e-3)[..., None]
    rgb = np.where(al[..., None] > .97, reg, np.clip(rgb, 0, 255))
    return rgb, al


b1 = cut_balloon(BIG, 398, 452)
b2 = cut_balloon(SMALL, 603, 638)
save_rgba(*b1, 'balloon_big.png')
save_rgba(*b2, 'balloon_small.png')

# redraw what the boxes hid: stripes, the white inside of the arch, its gold line, the end of the cloud
region = np.zeros((AH, AW), bool)
for (x0, y0, x1, y1) in (BIG, SMALL):
    region[y0 - 1:y1 + 1, x0 - 1:x1 + 1] = True
band = orig[1868:1916]
reps, t = [], band
while sum(r.shape[0] for r in reps) < AH:
    reps.append(t); t = t[::-1]
stripes = np.concatenate(reps, 0)[:AH].copy()
# match the brightness of each column to the stripes just above the box
ref = orig[0:11].mean(0)
off = cv2.GaussianBlur((ref - band.mean(0))[None], (0, 0), sigmaX=2, sigmaY=.1)[0]
right_ref = orig[380:399, 946:1054].mean(0) - band[:, 946:1054].mean(0)
stripes += off[None]
w = np.clip((yy[:, 946:1054] - 300) / 100, 0, 1)[..., None]
stripes[:, 946:1054] += (cv2.GaussianBlur(right_ref[None], (0, 0), sigmaX=2, sigmaY=.1)[0][None] - off[None, 946:1054]) * w
below = orig[706:722, 946:1054].mean(0) - stripes[706:722, 946:1054].mean(0)
wb = np.clip((yy[:, 946:1054] - 560) / 143, 0, 1)[..., None] * (yy[:, 946:1054] < 706)[..., None]
stripes[:, 946:1054] += cv2.GaussianBlur(below[None], (0, 0), sigmaX=2, sigmaY=.1)[0][None] * wb
stripes = cv2.GaussianBlur(stripes, (0, 0), sigmaX=.6, sigmaY=1.4)
# arch: left side x=150 (measured), right side x=937, rounded corners of radius 229 centred at y=560
XL, R_, CY = 150, 229, 560
XR = 938.4 + (yy - CY) * 0.0075          # the right line leans a little
CXR = 938.4 - R_
TOPY = CY - R_
inside = (xx < XR) & (xx > XL) & ((yy >= CY) | (np.hypot(xx - CXR, yy - CY) < R_) & (xx > CXR) | (xx <= CXR) & (yy > TOPY))
dist = np.where(yy >= CY, np.abs(xx - XR), np.where(xx > CXR, np.abs(np.hypot(xx - CXR, yy - CY) - R_), np.abs(yy - TOPY)))
recon = np.where(inside[..., None], 255.0, stripes)
gold = np.array([146, 126, 84], np.float32)
prof = np.clip(1.0 - (dist - 1.1) / 1.4, 0, 1)[..., None]
recon = recon * (1 - prof) + gold * prof
# close the cloud that the big box cut off along x=605 with a rounded end
# (puffs: a scalloped edge made of circles, filled with the mirrored cloud, a watercolour blue rim)
lobe = np.zeros((AH, AW), bool)
for (cx_, cy_, rr) in [(598, 170, 44), (622, 232, 40), (626, 300, 42), (612, 365, 46), (592, 395, 22)]:
    lobe |= np.hypot(xx - cx_, yy - cy_) < rr
lobe &= (xx >= 600) & (yy > 126) & (yy < 416)
mir = recon.copy()
for x in range(600, 700):
    mir[:, x] = orig[:, 2 * 600 - x]
ext = lobe | ((xx < 600) & (yy > 126) & (yy < 416))
din = ndi.distance_transform_edt(ext)
rim = np.clip(1 - din / 9.0, 0, 1) ** 1.5 * lobe
cloud = mir * (1 - rim[..., None] * .6) + np.array([138, 178, 206], np.float32) * rim[..., None] * .6
la = cv2.GaussianBlur(lobe.astype(np.float32), (0, 0), .8)[..., None]
recon = recon * (1 - la) + cloud * la
soft = cv2.GaussianBlur(region.astype(np.float32), (0, 0), .8)[..., None]
arch = arch * (1 - soft) + recon * soft
arch = np.where(region[..., None], recon, arch)
save(cv2.resize(arch, (1080, 1920), interpolation=cv2.INTER_AREA), 'arch_bg.jpg')
GEOM['balloons'] = [{'x': BIG[0] / 1.5, 'y': BIG[1] / 1.5, 'w': (BIG[2] - BIG[0]) / 1.5, 'h': (BIG[3] - BIG[1]) / 1.5},
                    {'x': SMALL[0] / 1.5, 'y': SMALL[1] / 1.5, 'w': (SMALL[2] - SMALL[0]) / 1.5, 'h': (SMALL[3] - SMALL[1]) / 1.5}]
print('arch done')

# =================================================================== 3. frame with the giraffe
gf = load('giraffe_frame.jpg')
GX0 = 100
gf = gf[:, GX0:GX0 + 1012]                   # 9:16 crop that keeps the whole giraffe
GH, GW = gf.shape[:2]
gs = 1080 / GW
gbg = cv2.resize(gf, (1080, 1920), interpolation=cv2.INTER_AREA)
# the crop cuts a little cloud figure in half at the right edge: paint it out
sub = gbg[418:578, 994:1080]
fig = (sub.min(axis=2) < 244)
fig = ndi.binary_dilation(fig, iterations=5)
m = np.zeros(gbg.shape[:2], np.uint8); m[418:578, 994:1080] = fig * 255
gbg = cv2.inpaint(np.clip(gbg, 0, 255).astype(np.uint8), m, 6, cv2.INPAINT_TELEA).astype(np.float32)
save(gbg, 'giraffe_bg.jpg')
# the giraffe itself: warm colours and its dark outline, the biggest piece in its corner
bx0, by0, bx1, by1 = 540, 940, GW, 1720
reg = gf[by0:by1, bx0:bx1]
r_, g_, b_ = reg[..., 0], reg[..., 1], reg[..., 2]
warm = (r_ - b_ > 22) | ((r_ + g_ + b_) / 3 < 125)
# the frame's gold double line runs through this corner: a horizontal opening removes it (it is thin)
LINE = 915 - bx0
strip = warm[:, LINE - 14:LINE + 14]
warm[:, LINE - 14:LINE + 14] = ndi.binary_opening(strip, structure=np.ones((1, 21), bool))
warm = ndi.binary_closing(warm, iterations=3)
warm = ndi.binary_fill_holes(warm)
warm = ndi.binary_opening(warm, iterations=2)
lab, n = ndi.label(warm)
gm = lab == (np.argmax(np.bincount(lab.ravel())[1:]) + 1)
gm = ndi.binary_fill_holes(gm)
ga = cv2.GaussianBlur(gm.astype(np.float32), (0, 0), .9)
ys, xs = np.where(gm)
gx0, gy0 = max(xs.min() - 4, 0), max(ys.min() - 4, 0)
gx1, gy1 = min(xs.max() + 5, gm.shape[1]), min(ys.max() + 5, gm.shape[0])
print('giraffe box in region', gx0, gy0, gx1, gy1, gm.shape)
save_rgba(reg[gy0:gy1, gx0:gx1], ga[gy0:gy1, gx0:gx1], 'giraffe.png')
GEOM['giraffe'] = {'x': (bx0 + gx0) * gs / 1.5, 'y': (by0 + gy0) * gs / 1.5, 'w': (gx1 - gx0) * gs / 1.5, 'h': (gy1 - gy0) * gs / 1.5}
print('giraffe', GEOM['giraffe'])

# =================================================================== 4. stripes with the animal parade
pr = load('stripes_parade.jpg')
fill_columns(pr, 18, 118, 0, 470, ref_top=(0, 18), ref_bot=(118, 170))
save(cv2.resize(pr, (1080, 1920), interpolation=cv2.INTER_AREA), 'parade_bg.jpg')
print('parade done')

GEOM = json.loads(json.dumps(GEOM, default=float))
json.dump(GEOM, open(os.path.join(OUT, 'geom.json'), 'w'), indent=1)
with open(os.path.join(OUT, 'geom.js'), 'w') as f:
    f.write('window.GEOM = ' + json.dumps(GEOM) + ';\n')
