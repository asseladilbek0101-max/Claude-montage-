# Remove the Pinterest overlay (white "P" logo + two lines of white text, top-left) from the supplied pictures.
# python3 clean_labels.py src_dir out_dir
import sys, os
import numpy as np, cv2
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
X0, Y0, X1, Y1 = 18, 18, 470, 120

def text_mask(im):
    """White overlay strokes: much brighter than their local median, inside the overlay box."""
    g = im.astype(np.float32).mean(axis=2)
    bg = cv2.morphologyEx(im, cv2.MORPH_OPEN, np.ones((17, 17), np.uint8)).astype(np.float32).mean(axis=2)
    m = ((g - bg) > 9) & (im.min(axis=2) > 205)        # bright strokes thinner than 17 px
    box = np.zeros_like(m); box[Y0:Y1, X0:X1] = True
    m = (m & box).astype(np.uint8)
    return cv2.dilate(m, np.ones((7, 7), np.uint8))   # include the soft shadow

def to_rgba_over_white(rgb):
    """Colour-to-alpha against white: exact when composited back over white."""
    c = rgb.astype(np.float32) / 255
    a = np.clip((1 - c).max(axis=2), 0, 1)
    fg = np.where(a[..., None] > 1e-3, (c - (1 - a[..., None])) / np.maximum(a[..., None], 1e-3), 1)
    return np.dstack([np.clip(fg, 0, 1), a])

ims = {i: cv2.imread(f'{src}/img{i}.jpg') for i in range(1, 8)}
for i in (1, 2, 3, 6):
    m = text_mask(ims[i])
    ims[i] = cv2.inpaint(ims[i], m * 255, 4, cv2.INPAINT_TELEA)

# img3: the logo disc sits on a soft green wash -> inpaint the disc
disc = np.zeros(ims[3].shape[:2], np.uint8); cv2.circle(disc, (68, 68), 44, 255, -1)
ims[3] = cv2.inpaint(ims[3], disc, 9, cv2.INPAINT_TELEA)

# img7: leaf wallpaper -> copy the mirrored top-right band over the overlay, feathered
band = ims[7][0:130, 1080 - 520:1080][:, ::-1].astype(np.float32)
yy, xx = np.mgrid[0:130, 0:520]
w = np.clip(np.minimum(129 - yy, 519 - xx) / 16, 0, 1)[..., None]
ims[7][0:130, 0:520] = (band * w + ims[7][0:130, 0:520] * (1 - w)).astype(np.uint8)

# img1: the logo disc covers the brown heart -> replace that heart with the (cleaned) brown heart from img2,
# kept behind the cloud.
rgb2 = cv2.cvtColor(ims[2], cv2.COLOR_BGR2RGB)[0:215, 95:350]
heart = to_rgba_over_white(rgb2)
heart[..., 3][heart[..., 3] < .035] = 0
hp = Image.fromarray((heart * 255).astype(np.uint8), 'RGBA')
hp = hp.resize((int(hp.width * .78), int(hp.height * .78)), Image.LANCZOS).rotate(-24, Image.BICUBIC, expand=True)
im1 = cv2.cvtColor(ims[1], cv2.COLOR_BGR2RGB).astype(np.float32) / 255
H, W = im1.shape[:2]
yy, xx = np.mgrid[0:H, 0:W]
# cloud top-left boundary (full-res polyline); everything below it is the cloud and stays untouched
poly = np.array([(60, 260), (90, 215), (100, 185), (130, 155), (165, 130), (210, 115), (320, 110)], np.float32)
by = np.interp(xx, poly[:, 0], poly[:, 1], left=1e9, right=110)
above = yy < by - 3
region = above & (xx < 240) & (yy < 215)
im1[region] = 1.0                                             # whiten old heart + logo
hx, hy = 128 - hp.width // 2, 108 - hp.height // 2
ha = np.asarray(hp).astype(np.float32) / 255
cx0, cy0 = max(0, -hx), max(0, -hy)                         # clip at the picture edge
ha = ha[cy0:, cx0:]; hx, hy = hx + cx0, hy + cy0
sub = im1[hy:hy + ha.shape[0], hx:hx + ha.shape[1]]
reg = region[hy:hy + ha.shape[0], hx:hx + ha.shape[1]][..., None]
a = ha[..., 3:4] * reg
sub[:] = sub * (1 - a) + ha[..., :3] * a
ims[1] = cv2.cvtColor((np.clip(im1, 0, 1) * 255).astype(np.uint8), cv2.COLOR_RGB2BGR)

for i in range(1, 8):
    cv2.imwrite(f'{out}/img{i}.png', ims[i])
print('ok')
