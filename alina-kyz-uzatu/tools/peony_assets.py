# Pictures made from the peony painting (assets/peony.jpg) and the linen flap of the envelope.
import numpy as np
from PIL import Image, ImageOps, ImageFilter
pe = Image.open('assets/peony.jpg').convert('RGB')
# 1) framed picture in the venue section
pe.crop((280, 690, 1200, 1280)).resize((818, 524), Image.LANCZOS).save('assets/peony_card.jpg', quality=92)
# 2) tall strip at the left screen edge that melts into the page (where the sample has the hand with a swallow)
strip = pe.crop((0, 1130, 440, 2141))
w, h = strip.size
yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
s = lambda d, n: np.clip(d / n, 0, 1)
ease = lambda x: x * x * (3 - 2 * x)
a = ease(s(w - 1 - xx, w * 0.55)) * ease(s(yy, h * 0.22)) * ease(s(h - 1 - yy, h * 0.30))
# break up the straight fade with soft noise so it looks painted
rng = np.random.default_rng(5)
n = Image.fromarray((rng.random((h // 24 + 2, w // 24 + 2)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
n = np.asarray(n).astype(np.float32) / 255
a = np.clip(a * (0.75 + 0.5 * n), 0, 1) ** 1.2
Image.fromarray(np.dstack([np.asarray(strip), a * 255]).astype(np.uint8), 'RGBA').save('assets/peony_side.png', optimize=True)
# 3) linen flap: the plain middle band of the cover, mirrored to the flap height
fr = Image.open('assets/frame.jpg').convert('RGB')
band = fr.crop((0, 640, 1230, 1300))
flap = Image.new('RGB', (1230, 1110))
flap.paste(band, (0, 0)); flap.paste(ImageOps.flip(band), (0, 660))
f = np.asarray(flap).astype(np.float32) * 1.012 + 1.5
Image.fromarray(np.clip(f, 0, 255).astype(np.uint8)).save('assets/linen_flap.jpg', quality=92)
print('ok')
