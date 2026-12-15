# Difference matte against the sage embossed paper of src/sage_frame.jpg
# Usage: python3 tools/matte.py src/sage_frame.jpg /tmp/sage_matte.png
import numpy as np, sys
from PIL import Image, ImageFilter
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB')
a = np.asarray(im).astype(np.float32)
# local background estimate: heavy blur of the image where it is close to the paper colour
B0 = np.array([182.0, 181.0, 151.0], np.float32)
d0 = np.linalg.norm(a - B0, axis=2)
mask = (d0 < 20).astype(np.float32)
def _box(x, r, ax):
    if r < 1: return x
    pad = [(0, 0)] * x.ndim; pad[ax] = (r + 1, r)
    c = np.cumsum(np.pad(x, pad, mode='edge'), axis=ax)
    n = x.shape[ax]
    return (np.take(c, range(2 * r + 1, 2 * r + 1 + n), axis=ax) - np.take(c, range(0, n), axis=ax)) / (2 * r + 1)
def blur(x, r):
    if r < 1:
        k = np.array([0.25, 0.5, 0.25]); y = x
        for ax in (0, 1):
            y = np.apply_along_axis(lambda v: np.convolve(np.pad(v, 1, mode='edge'), k, 'valid'), ax, y)
        return y.astype(np.float32)
    rr = max(1, int(r / 1.7))
    y = x.astype(np.float32)
    for _ in range(3):
        y = _box(_box(y, rr, 0), rr, 1)
    return y
num = np.stack([blur(a[..., k] * mask, 40) for k in range(3)], 2)
den = blur(mask, 40)[..., None]
B = np.where(den > 0.02, num / np.maximum(den, 1e-3), B0)
d = np.linalg.norm(a - B, axis=2)
alpha = np.clip((d - 20) / (52 - 20), 0, 1)
alpha = blur(alpha, 0.6)
al = np.maximum(alpha, 1e-3)[..., None]
C = (a - (1 - al) * B) / al
C = np.clip(C, 0, 255)
C = np.where(alpha[..., None] > 0.02, C, 255)
rgba = np.dstack([C, alpha * 255]).astype(np.uint8)
Image.fromarray(rgba, 'RGBA').save(out)
print('ok', out)
