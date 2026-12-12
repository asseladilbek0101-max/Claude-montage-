# Light grey speckled paper for the invitation card (assets/paper.jpg)
import numpy as np
from PIL import Image
rng = np.random.default_rng(3)
def smooth_noise(n, scales):
    out = np.zeros((n, n), np.float32)
    for s, a in scales:
        g = rng.normal(0, 1, (n // s + 2, n // s + 2)).astype(np.float32)
        im = Image.fromarray(g, 'F').resize((n + 2 * s, n + 2 * s), Image.BICUBIC)
        out += a * np.asarray(im)[s:s + n, s:s + n]
    return out
n = 600
grain = rng.normal(0, 1, (n, n)).astype(np.float32)
p = np.array([228, 223, 219], np.float32) + smooth_noise(n, [(120, 1.6), (30, 0.8), (8, 0.5)])[..., None] * 1.8 + grain[..., None] * 1.3
sp = rng.random((n, n)) < 0.0015
size = rng.random((n, n))
p[sp] -= (30 + 40 * size[sp])[:, None] * np.array([0.9, 0.95, 1.0])
Image.fromarray(np.clip(p, 0, 255).astype(np.uint8)).save('assets/paper.jpg', quality=93)
print('ok')
