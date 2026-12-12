# Cover picture from the Pinterest screenshot: hide the two app buttons by mirroring the matching
# flowers from the opposite side, then crop the card to the phone screen proportion (438:767).
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
im = Image.open('assets/frame_src.png').convert('RGB')
a = np.asarray(im).astype(np.float32)
W = a.shape[1]
def patch(box, radius):
    x0, y0, x1, y1 = box
    m = Image.new('L', im.size, 0)
    ImageDraw.Draw(m).rounded_rectangle(box, radius=radius, fill=255)
    m = np.asarray(m.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(9))).astype(np.float32)[..., None] / 255
    mir = a[:, ::-1, :]
    return a * (1 - m) + mir * m
a = patch((18, 164, 176, 322), 34)          # back button, top-left
a = patch((796, 2234, 1240, 2378), 63)      # "Переделать" button, bottom-right
out = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
x0, x1 = 30, 1260
h = round((x1 - x0) * 767 / 438)
yc = (180 + 2395) // 2
y0 = yc - h // 2
out.crop((x0, y0, x1, y0 + h)).save('assets/frame.jpg', quality=93)
print('cover', x1 - x0, h, y0)
