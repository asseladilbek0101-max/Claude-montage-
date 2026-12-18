# Builds every picture the video uses from the three photos in src/.
#   src/envelope.jpg   -> scene 1: open envelope split into layers (background without the open flap,
#                         pocket front, wax seal, a closed cream flap, the open red-lined flap)
#   src/card_roses.jpg -> scenes 2 and 4 (card in a frame of roses) and the card that comes out of the envelope
#   src/frame_bg.jpg   -> scene 3 (frame of fir branches and baubles)
# Output: assets/*.jpg|png at 1.5x of the 720x1280 CSS frame (1080x1920 video).
import os
import numpy as np
import cv2
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'src')
OUT = os.path.join(ROOT, 'assets')
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)

# ---------------------------------------------------------------- envelope
env = np.asarray(Image.open(os.path.join(SRC, 'envelope.jpg')).convert('RGB')).astype(np.float32)
H, W = env.shape[:2]
CX0, CX1 = 53, 683                  # 9:16 crop of the photo (630 x 1120)
SC = 1080 / (CX1 - CX0)             # photo px -> output px (1.5 x CSS)

# geometry measured on the photo
HINGE = 456                         # the fold line where the flap meets the pocket
PL, PR, PB = 121, 616, 806          # pocket left / right / bottom
APEX = (362, 205)                   # tip of the open flap
SEAL_C, SEAL_R = (364, 595), 70     # wax seal (with its rim)


def poly_mask(pts, shape=(H, W)):
    m = np.zeros(shape, np.uint8)
    cv2.fillPoly(m, [np.round(np.array(pts)).astype(np.int32)], 1)
    return m.astype(bool)


def save_rgba(rgb, alpha, name, box):
    """crop box (photo px), scale to output size, save as PNG; returns css box"""
    x0, y0, x1, y1 = box
    im = np.dstack([np.clip(rgb, 0, 255), np.clip(alpha * 255, 0, 255)]).astype(np.uint8)[y0:y1, x0:x1]
    w, h = round((x1 - x0) * SC), round((y1 - y0) * SC)
    Image.fromarray(im, 'RGBA').resize((w, h), Image.LANCZOS).save(os.path.join(OUT, name), optimize=True)
    k = SC / 1.5
    print(name, 'css left %.1f top %.1f w %.1f h %.1f' % ((x0 - CX0) * k, y0 * k, w / 1.5, h / 1.5))


# red lining: the V between the pocket's side flaps (measured from the photo)
red = (env[..., 0] - env[..., 1] > 60) & (env[..., 1] < 90)
# left and right V edges: fit lines on the first red pixel of each row (outside the seal)
lx, ly, rx, ry = [], [], [], []
for y in range(470, 585):
    xs = np.where(red[y, PL + 4:PR - 4])[0] + PL + 4
    xs = xs[(xs < SEAL_C[0] - SEAL_R) | (xs > SEAL_C[0] + SEAL_R)] if y > 520 else xs
    if len(xs):
        if xs.min() < SEAL_C[0] - SEAL_R or y <= 520:
            lx.append(xs.min()); ly.append(y)
        if xs.max() > SEAL_C[0] + SEAL_R or y <= 520:
            rx.append(xs.max()); ry.append(y)
la = np.polyfit(ly, lx, 1)          # x = a*y + b
ra = np.polyfit(ry, rx, 1)
yt = (ra[1] - la[1]) / (la[0] - ra[0])
VTIP = (la[0] * yt + la[1], yt)
print('V edges', la, ra, 'tip', VTIP)
VL = (la[0] * HINGE + la[1], HINGE)
VR = (ra[0] * HINGE + ra[1], HINGE)

# outline of the open flap: straight 45-degree edges measured on the photo (left x = 563 - y, right x = 175 + y),
# rounded tip and corners
yy, xx = np.mgrid[0:H, 0:W]
sharp = poly_mask([(119, HINGE + 1), (117, 446), (369, 194), (621, 446), (618, HINGE + 1)])
disk = np.hypot(*np.mgrid[-16:17, -16:17]) <= 16
flap_open = ndi.binary_opening(sharp, structure=disk)
flap_open[HINGE + 1:] = False

# 1) background: the photo without the open flap (bokeh filled in above the hinge)
hole = ndi.binary_dilation(flap_open, iterations=13)
valid = (~hole) & (yy < HINGE - 3)
# fill each row by blending the colours found just left and right of the hole, then blur
vs = cv2.GaussianBlur(env, (0, 0), 5)
fill = env.copy()
for y in range(0, HINGE + 4):
    xs = np.where(hole[y])[0]
    if not len(xs):
        continue
    x0, x1 = xs.min(), xs.max()
    cl = vs[y, max(0, x0 - 14):x0 - 4].mean(0)
    cr_ = vs[y, x1 + 4:min(W, x1 + 14)].mean(0)
    u = np.linspace(0, 1, x1 - x0 + 1)[:, None]
    u = u * u * (3 - 2 * u)
    fill[y, x0:x1 + 1] = cl * (1 - u) + cr_ * u
fill = cv2.GaussianBlur(fill, (0, 0), 7)
# a few soft bokeh discs so the hole does not look smeared
for (bx, by, br_, col, a) in [(215, 330, 15, (255, 196, 110), .55), (300, 262, 11, (255, 214, 150), .5),
                              (450, 330, 14, (250, 185, 100), .5), (520, 410, 10, (255, 205, 130), .45),
                              (262, 412, 12, (190, 40, 40), .35), (395, 232, 9, (255, 225, 160), .45),
                              (360, 370, 19, (140, 28, 30), .25), (175, 420, 9, (255, 200, 120), .45),
                              (330, 430, 8, (255, 210, 140), .4), (470, 250, 8, (255, 200, 120), .35)]:
    d = np.sqrt((xx - bx) ** 2 + (yy - by) ** 2)
    disc = np.clip((br_ - d) / 3.0, 0, 1) * a
    fill = fill * (1 - disc[..., None]) + np.array(col, np.float32) * disc[..., None]
grain = (rng.normal(0, 2.0, (H, W, 1))).astype(np.float32)
soft = cv2.GaussianBlur(ndi.binary_dilation(hole, iterations=3).astype(np.float32), (0, 0), 5)[..., None]
bg = env * (1 - soft) + (fill + grain) * soft
# keep the pocket untouched (the fill must not spill over its top corners)
pocket = poly_mask([(PL, HINGE), (PR, HINGE), (PR, PB), (PL, PB)])
bg[pocket] = env[pocket]
bgimg = Image.fromarray(np.clip(bg, 0, 255).astype(np.uint8)).crop((CX0, 0, CX1, H)).resize((1080, 1920), Image.LANCZOS)
bgimg.save(os.path.join(OUT, 'env_bg.jpg'), quality=93)

# 2) pocket front: cream pocket below the V edges, seal included; transparent over the red lining
vmask = poly_mask([(VL[0] - 1, HINGE - 6), (VR[0] + 1, HINGE - 6), (VTIP[0], VTIP[1] + 1)])
inside = poly_mask([(PL, HINGE - 6), (PR, HINGE - 6), (PR, PB + 6), (PL, PB + 6)])
d = np.sqrt(((xx - SEAL_C[0]) / 1.0) ** 2 + ((yy - SEAL_C[1]) / 1.04) ** 2)
# the wax itself: inside the circle, neither red lining (nor its shade) nor cream paper
R_, G_, B_ = env[..., 0], env[..., 1], env[..., 2]
lining = (R_ > 2.0 * G_) & (G_ < 80)
paper_ = (B_ > 0.72 * R_)
wax = (d < SEAL_R + 4) & ~lining & ~paper_ & (R_ - B_ > 55)
wax = ndi.binary_fill_holes(ndi.binary_closing(wax, iterations=2))
wax = ndi.binary_opening(wax, iterations=2)
lab, n = ndi.label(wax); wax = lab == (np.argmax(np.bincount(lab.ravel())[1:]) + 1)
seal_soft = cv2.GaussianBlur(wax.astype(np.float32), (0, 0), 0.9)
front = inside & ~vmask
fa = cv2.GaussianBlur(front.astype(np.float32), (0, 0), 0.7)
fa = np.maximum(fa * inside, seal_soft)
save_rgba(env, fa, 'env_front.png', (PL - 2, HINGE - 8, PR + 2, PB + 8))

# 3) the seal alone (sits on top of the closed flap)
save_rgba(env, seal_soft, 'env_seal.png', (SEAL_C[0] - SEAL_R - 2, SEAL_C[1] - SEAL_R - 4, SEAL_C[0] + SEAL_R + 2, SEAL_C[1] + SEAL_R + 4))

# 4) open flap (red lining with a cream border), the back face of the turning flap
ca = cv2.GaussianBlur(flap_open.astype(np.float32), (0, 0), 0.8)
ca[HINGE + 1:] = 0
save_rgba(env, ca, 'env_flap_open.png', (PL - 8, 188, PR + 8, HINGE + 1))

# 5) closed flap: the same flap folded down (mirror of its outline over the hinge), cream paper outside
fm = np.zeros((H, W), bool)
fm[HINGE:2 * HINGE - 180] = flap_open[2 * HINGE - np.arange(HINGE, 2 * HINGE - 180)]
cream_px = front & ~ndi.binary_dilation(seal_soft > 0, iterations=8)
cream_px &= (yy > HINGE + 20) & (yy < PB - 20)
ys, xs = np.where(cream_px)
sel = rng.choice(len(ys), 6000, replace=False)
X = np.stack([np.ones(len(sel)), xs[sel], ys[sel], xs[sel] ** 2, xs[sel] * ys[sel], ys[sel] ** 2], 1).astype(np.float64)
coef = [np.linalg.lstsq(X, env[ys[sel], xs[sel], c], rcond=None)[0] for c in range(3)]
G = np.stack([np.ones_like(xx), xx, yy, xx ** 2, xx * yy, yy ** 2], -1).astype(np.float64)
base = np.stack([G @ c for c in coef], -1).astype(np.float32)
base = base * 1.05 + np.array([3, 2, -1], np.float32)       # a touch lighter and warmer than the pocket
# paper grain from a clean part of the pocket, mirrored tiles so no seams show
patch = env[610:690, 128:198]
hp = patch - cv2.GaussianBlur(patch, (0, 0), 3)
t2 = np.concatenate([hp, hp[:, ::-1]], 1); t2 = np.concatenate([t2, t2[::-1]], 0)
tile = np.tile(t2, (H // t2.shape[0] + 1, W // t2.shape[1] + 1, 1))[:H, :W]
noise = cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 0.7)[..., None] * 5
paper = base + tile * 0.45 + noise
dist = ndi.distance_transform_edt(fm)
paper = paper * (1 - 0.12 * np.exp(-dist / 2.5))[..., None] + 14 * np.exp(-((dist - 3.0) ** 2) / 3.0)[..., None]
TIPY = int(np.where(fm.any(1))[0].max())
paper *= (1 - 0.06 * np.clip((yy - HINGE) / (TIPY - HINGE), 0, 1))[..., None]
fma = cv2.GaussianBlur(fm.astype(np.float32), (0, 0), 0.7)
save_rgba(paper, fma, 'env_flap_closed.png', (PL - 8, HINGE, PR + 8, TIPY + 3))
# its shadow on the pocket
sh = cv2.GaussianBlur(np.roll(fm, 5, 0).astype(np.float32), (0, 0), 6) * 0.42
sh[:HINGE] = 0
save_rgba(np.zeros_like(env), sh, 'env_flap_shadow.png', (PL - 20, HINGE, PR + 20, TIPY + 30))
print('closed flap tip', TIPY)

# ---------------------------------------------------------------- card that comes out of the envelope
card = Image.open(os.path.join(SRC, 'card_roses.jpg')).convert('RGB')
cc = card.crop((211, 443, 732, 1203))
cw = 740                            # output width in px (CSS 493)
cc.resize((cw, round(cw * cc.size[1] / cc.size[0])), Image.LANCZOS).save(os.path.join(OUT, 'card.jpg'), quality=94)
print('card', cc.size, 'css h for w=470/1.5', cw * cc.size[1] / cc.size[0] / 1.5)

# ---------------------------------------------------------------- scene backgrounds
card.resize((1080, 1920), Image.LANCZOS).save(os.path.join(OUT, 'roses_bg.jpg'), quality=93)
fr = Image.open(os.path.join(SRC, 'frame_bg.jpg')).convert('RGB')
fr.crop((80, 0, 944, 1536)).resize((1080, 1920), Image.LANCZOS).save(os.path.join(OUT, 'frame_bg.jpg'), quality=93)
print('done')
