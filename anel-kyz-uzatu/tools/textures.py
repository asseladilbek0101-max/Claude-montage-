# Mottled watercolour-blue texture (circles, footer) and speckled paper (card)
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
mot = smooth_noise(n, [(150, 1.0), (60, 0.6), (20, 0.35), (6, 0.25)])
mot = (mot - mot.mean()) / mot.std()
grain = rng.normal(0, 1, (n, n)).astype(np.float32)
base = np.array([140, 174, 196], np.float32)   # dusty blue
blue = base + mot[..., None] * np.array([5.5, 5.5, 5.0]) + grain[..., None] * 2.2
Image.fromarray(np.clip(blue, 0, 255).astype(np.uint8)).save('assets/blue_tex.jpg', quality=93)
base = np.array([86, 124, 145], np.float32)    # deep slate blue (footer, buttons)
deep = base + mot[..., None] * np.array([4.5, 5, 5.5]) + grain[..., None] * 1.8
Image.fromarray(np.clip(deep, 0, 255).astype(np.uint8)).save('assets/deep_tex.jpg', quality=93)
# paper: warm off-white with faint fibres and speckles
p = np.array([247, 243, 238], np.float32) + smooth_noise(n, [(80, 1.2), (8, 0.6)])[..., None] * 1.6 + grain[..., None] * 1.2
sp = rng.random((n, n)) < 0.0018
size = rng.random((n, n))
p[sp] -= (40 + 50 * size[sp])[:, None] * np.array([0.9, 0.95, 1.0])
p = np.asarray(Image.fromarray(np.clip(p, 0, 255).astype(np.uint8)))
Image.fromarray(p).save('assets/paper.jpg', quality=93)
print('ok')
