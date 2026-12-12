# Cut the decorative pieces (flowers, birds, butterfly) out of the difference matte of frame.jpg.
# Usage: python3 tools/crops.py /path/to/frame_matte.png
import sys
import numpy as np
from PIL import Image, ImageOps
m = Image.open(sys.argv[1])
def crop(name, box, fade, mirror=False):
    a = np.asarray(m.crop(box)).astype(np.float32)
    h, w = a.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    f = np.ones((h, w), np.float32)
    ramp = lambda d, n: np.clip(d / n, 0, 1) ** 1.5
    if 'l' in fade: f *= ramp(xx, fade['l'])
    if 'r' in fade: f *= ramp(w - 1 - xx, fade['r'])
    if 't' in fade: f *= ramp(yy, fade['t'])
    if 'b' in fade: f *= ramp(h - 1 - yy, fade['b'])
    al = np.clip((a[..., 3] / 255 * f - 0.10) / 0.90, 0, 1)   # drop faint paper grain
    a[..., 3] = al * 255
    im = Image.fromarray(a.astype(np.uint8), 'RGBA')
    im.save(f'assets/{name}.png', optimize=True)
    if mirror: ImageOps.mirror(im).save(f'assets/{name}_m.png', optimize=True)
crop('flA', (0, 0, 640, 480), {'r': 90, 'b': 90}, True)
crop('flB', (660, 1290, 1080, 1920), {'l': 90, 't': 90}, True)
crop('flC', (0, 1560, 560, 1920), {'r': 90, 't': 70}, True)
crop('birds', (0, 1385, 300, 1600), {'r': 50, 't': 40, 'b': 40})
crop('butterfly', (815, 0, 1035, 215), {'l': 30, 'b': 40, 'r': 20})
crop('sprig', (870, 160, 1080, 760), {'l': 50, 't': 60, 'b': 60}, True)
print('ok')
