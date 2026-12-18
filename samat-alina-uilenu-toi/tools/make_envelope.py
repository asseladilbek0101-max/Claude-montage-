# Cuts the lace envelope photo (src/clean/lace_envelope.jpg) into the layers of the opening animation:
#   env_back.png      inside of the envelope (seen when the top flap is lifted)
#   env_front.png     the front pocket: the photo without the top flap, the paper under the flap is added
#   env_flap.png      the lace top flap (front side)
#   env_flapback.png  the same flap seen from behind (no seal, a little darker)
#   seal.png          the olive wax seal with the new letters "СА" pressed in
import os
import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as ndi

os.chdir(os.path.join(os.path.dirname(__file__), '..'))
rng = np.random.default_rng(11)
SCR = '/tmp/claude-0/s/108346672882/scratchpad/sa/'

a = np.asarray(Image.open('src/clean/lace_envelope.jpg').convert('RGB')).astype(np.float32)
H, W = a.shape[:2]
E = (140, 634, 924, 1138)                      # crop of the envelope in the photo
ex0, ey0, ex1, ey1 = E
L = a.mean(-1)

# ---------- envelope silhouette ----------
bright = L > 112
lab, n = ndi.label(bright)
ids = np.unique(lab[880:900, 300:320])
env = np.isin(lab, ids[ids > 0])
env = ndi.binary_fill_holes(env)
env = ndi.binary_opening(env, iterations=2)
env = ndi.binary_fill_holes(env)
# soft edge from the luminance ramp
ramp = np.clip((L - 70) / 85., 0, 1)
inner = ndi.binary_erosion(env, iterations=3)
alpha_env = np.where(inner, 1., np.where(ndi.binary_dilation(env, iterations=2), ramp, 0.))
alpha_env = cv2.GaussianBlur(alpha_env.astype(np.float32), (0, 0), .6)
alpha_env[inner] = 1

# ---------- the top flap: outline traced along the scallops of the lace ----------
left = [(140, 628), (140, 700), (142, 745), (161, 771), (183, 785), (194, 798), (201, 820), (216, 840), (238, 855), (265, 863),
        (295, 865), (311, 869), (324, 882), (340, 895), (360, 905), (370, 920), (388, 932), (414, 939), (440, 941), (458, 950),
        (500, 963)]
AX = 1066
right = [(AX - x, y) for (x, y) in reversed(left)]
flap_poly = left + [(533, 968)] + right
fm = Image.new('L', (W, H), 0)
ImageDraw.Draw(fm).polygon(flap_poly, fill=255)
flap = np.asarray(fm) > 127
flap = ndi.binary_dilation(flap, iterations=6)          # a little outside the scallops so no lace is left behind
flap = cv2.GaussianBlur(flap.astype(np.float32), (0, 0), .8)

# ---------- the seal ----------
olive = ((a[..., 1] - a[..., 2]) > 26) & (L < 190)
seal = np.zeros_like(olive); seal[826:1030, 452:624] = olive[826:1030, 452:624]
seal = ndi.binary_closing(seal, iterations=3)
seal = ndi.binary_fill_holes(seal)
lab, n = ndi.label(seal)
sizes = ndi.sum(seal, lab, range(1, n + 1))
seal = lab == (1 + int(np.argmax(sizes)))
seal = ndi.binary_fill_holes(seal)
sd = cv2.GaussianBlur(ndi.binary_erosion(seal, iterations=1).astype(np.float32), (0, 0), .9)
# the seal's shadow on the paper (darker, not olive) is filled together with the seal
dark = (L < 200) & ~seal
shadow = ndi.binary_dilation(seal, iterations=14) & dark & (yy_ := np.mgrid[0:H, 0:W][0]) .__gt__(900)
sealfill = ndi.binary_dilation(seal | shadow, iterations=5)

# ---------- paper colour and grain of the envelope ----------
paper_patch = a[662:760, 420:650]
pcol = np.median(paper_patch.reshape(-1, 3), 0)


def grain(shape, patch, k=1.0, blk=18):
    hp = patch - cv2.GaussianBlur(patch, (0, 0), 3)
    s = hp.std(); hp = np.clip(hp, -2.5 * s, 2.5 * s)
    out = np.zeros(shape + (3,), np.float32)
    for y in range(0, shape[0], blk):
        for x in range(0, shape[1], blk):
            h = min(blk, shape[0] - y); w = min(blk, shape[1] - x)
            sy = rng.integers(0, hp.shape[0] - h + 1); sx = rng.integers(0, hp.shape[1] - w + 1)
            t = hp[sy:sy + h, sx:sx + w]
            if rng.random() < .5: t = t[:, ::-1]
            out[y:y + h, x:x + w] = t
    return cv2.GaussianBlur(out, (0, 0), .6) * k


yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
G = grain((H, W), paper_patch, 1.0)

# V edge of the pocket (the upper edges of the side flaps) under the top flap
VX, VY = 533, 902
def vline_y(x):
    return np.where(x < VX, 652 + (VY - 652) * (x - 152) / (VX - 152), 652 + (VY - 652) * (914 - x) / (914 - VX))
vy = vline_y(xx)
below_v = yy > vy
dist_v = (yy - vy)                                  # >0 below the edge

# pocket paper (synthesised where the flap was): plain paper, a soft shadow cast by the edge
pocket = np.empty_like(a)
pocket[:] = pcol
shade = 1 - 0.05 * np.exp(-np.clip(dist_v, 0, None) / 30.)
pocket = pocket * shade[..., None] + G
edge = np.exp(-((dist_v - 1.0) ** 2) / 1.6)          # thin bright paper edge
pocket += edge[..., None] * 10
# inside of the envelope: darker towards the bottom of the V
depth = np.clip((yy - 650) / (VY - 650), 0, 1)
inside = np.empty_like(a)
inside[:] = pcol * np.array([1.0, .975, .94]) * (0.9 - 0.17 * depth[..., None] ** 1.4)
inside += G * .7
# shadow under the pocket edge falling onto the inside
inside *= (1 - 0.18 * np.exp(-np.clip(-dist_v, 0, None) / 14.))[..., None]

# ---------- the seal's lower half lies on the pocket: fill the pocket there ----------
sealbig = sealfill
under = sealbig & (flap < .5)
u8 = np.clip(a, 0, 255).astype(np.uint8)
# the whole seal is filled (so its upper half is not used as a source), only the lower half is kept
fill = cv2.inpaint(u8, ((sealbig | (flap > .5)) * 255).astype(np.uint8), 9, cv2.INPAINT_TELEA).astype(np.float32)
fill = cv2.GaussianBlur(fill, (0, 0), 2.0) + G
uf = cv2.GaussianBlur(under.astype(np.float32), (0, 0), 1.5)[..., None]
photo_pocket = a * (1 - uf) + fill * uf

# ---------- compose the layers ----------
def rgba(rgb, al, box=E):
    x0, y0, x1, y1 = box
    out = np.dstack([np.clip(rgb[y0:y1, x0:x1], 0, 255), np.clip(al[y0:y1, x0:x1] * 255, 0, 255)]).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')

fl = flap[..., None]
front_rgb = photo_pocket * (1 - fl) + pocket * fl
front_a = alpha_env * (1 - flap + flap * below_v.astype(np.float32) * np.clip(dist_v / 1.2, 0, 1))
rgba(front_rgb, front_a).save('assets/env_front.png')
rgba(inside, alpha_env).save('assets/env_back.png')
rgba(a, alpha_env * flap).save('assets/env_flap.png')
# flap seen from behind: seal removed, slightly warmer and darker
sm = sealfill
back = cv2.inpaint(u8, (sm * 255).astype(np.uint8), 12, cv2.INPAINT_TELEA).astype(np.float32)
back = cv2.GaussianBlur(back, (0, 0), 1.2)
bs = cv2.GaussianBlur(sm.astype(np.float32), (0, 0), 2)[..., None]
back = a * (1 - bs) + (back + G) * bs
back = back * np.array([0.93, 0.91, 0.88])
rgba(back, alpha_env * flap).save('assets/env_flapback.png')

# ---------- the seal with the new letters ----------
S0 = (448, 826, 626, 1012)
sx0, sy0, sx1, sy1 = S0
sealrgb = a[sy0:sy1, sx0:sx1].copy()
sh, sw = sealrgb.shape[:2]
# letters: С and А of the script font, overlapping like a monogram
import io
from fontTools.ttLib import TTFont
_f = TTFont('fonts/GreatVibesKZ.woff2'); _f.flavor = None
_buf = io.BytesIO(); _f.save(_buf); _buf.seek(0)
font = ImageFont.truetype(_buf, 232)
big = Image.new('L', (sw * 4, sh * 4), 0)
d = ImageDraw.Draw(big)
cx, cy = (536 - sx0) * 4, (928 - sy0) * 4
d.text((cx - 4, cy + 10), 'С', font=font, fill=255, anchor='rm')
d.text((cx - 58, cy + 18), 'А', font=font, fill=255, anchor='lm')
m = np.asarray(big.resize((sw, sh), Image.LANCZOS)).astype(np.float32) / 255.
ys, xs = np.nonzero(m > .3)
print('letters bbox in seal', xs.min() + sx0, xs.max() + sx0, ys.min() + sy0, ys.max() + sy0)
hgt = cv2.GaussianBlur(m, (0, 0), 1.1)
gy, gx = np.gradient(hgt)
light = -(gx * -0.62 + gy * -0.78)                  # light from the upper left
face = cv2.GaussianBlur(m, (0, 0), .5)
emb = sealrgb * (1 + 0.12 * face[..., None]) + (np.clip(light, 0, None) * 300)[..., None] * np.array([1.0, 1.0, .75]) \
      - (np.clip(-light, 0, None) * 300)[..., None]
sealrgb = emb
sa = np.clip(sd[sy0:sy1, sx0:sx1], 0, 1)
Image.fromarray(np.dstack([np.clip(sealrgb, 0, 255), sa * 255]).astype(np.uint8), 'RGBA').save('assets/seal.png')
print('envelope crop', E, 'seal box', S0)

# preview
prev = Image.new('RGB', (W, H), (90, 20, 30))
pa = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
ov = np.clip(a, 0, 255).astype(np.uint8).copy()
cv2.polylines(ov, [np.array(flap_poly, np.int32)], True, (255, 0, 0), 1)
Image.fromarray(ov[600:1160, 120:950]).resize((1660, 1120)).save(SCR + 'flap_overlay.png')
