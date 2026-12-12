# Procedural white satin background (1080x1920)
import numpy as np
from PIL import Image
W, H = 1080, 1920
y, x = np.mgrid[0:H, 0:W].astype(np.float32)
rng = np.random.default_rng(7)
def lowwarp(n=5, scale=900, amp=120):
    w = np.zeros_like(x)
    for _ in range(n):
        a = rng.uniform(0, np.pi); k = 2*np.pi/rng.uniform(scale*0.7, scale*1.6)
        w += amp/n*np.sin(k*(x*np.cos(a)+y*np.sin(a)) + rng.uniform(0, 6.28))
    return w
wu = lowwarp(); wv = lowwarp(amp=60)
# fold direction: ridges running from upper-left to lower-right, slightly curved
th = np.deg2rad(-58)
u = x*np.cos(th) + y*np.sin(th) + wu
v = -x*np.sin(th) + y*np.cos(th) + wv
h = np.zeros_like(x)
for lam, amp, ph in [(520, 1.0, 0.3), (330, 0.55, 1.7), (210, 0.32, 2.9), (760, 0.8, 4.1), (150, 0.12, 0.8)]:
    mod = 0.65 + 0.35*np.sin(v/(lam*2.3) + ph)
    h += amp*mod*np.sin(2*np.pi*u/lam + ph + 0.6*np.sin(v/700 + ph))
h *= 150
gy, gx = np.gradient(h)
n = np.dstack([-gx, -gy, np.ones_like(h)*1.0]); n /= np.linalg.norm(n, axis=2, keepdims=True)
L = np.array([-0.45, -0.6, 0.66]); L /= np.linalg.norm(L)
V = np.array([0, 0, 1.0]); Hh = (L+V); Hh /= np.linalg.norm(Hh)
diff = np.clip((n*L).sum(2), 0, 1)
spec = np.clip((n*Hh).sum(2), 0, 1)**38
val = 221 + 36*diff**1.6 + 16*spec
val = np.clip(val, 0, 255)
# slight vignette brighten centre
cx, cy = W/2, H/2
r = np.sqrt(((x-cx)/W)**2 + ((y-cy)/H)**2)
val = val + 6*(1 - r*1.4)
val = np.clip(val, 0, 255)
rgb = np.dstack([val, val*0.995, val*0.985])
noise = rng.normal(0, 0.8, (H, W, 1))
img = np.clip(rgb + noise, 0, 255).astype(np.uint8)
Image.fromarray(img).save('assets/silk.jpg', quality=92)
print('silk', val.min(), val.max(), val.mean())
