# Original soft sage/cream watercolour background for the phone mock-up.  python3 make_bg_sage.py
import numpy as np, cv2
rng = np.random.default_rng(27)
W, H = 1080, 1920
img = np.ones((H, W, 3), np.float32) * np.array([247, 243, 234], np.float32)
def blob(cx, cy, rx, ry, col, a, edge=True):
    global img
    pts = [(cx + rx * (1 + rng.normal(0, .13)) * np.cos(th), cy + ry * (1 + rng.normal(0, .13)) * np.sin(th)) for th in np.linspace(0, 2 * np.pi, 32, endpoint=False)]
    m = np.zeros((H, W), np.float32); cv2.fillPoly(m, [np.array(pts, np.int32)], 1.0)
    soft = cv2.GaussianBlur(m, (0, 0), min(rx, ry) * .18)
    if edge:   # watercolour pools pigment at the edge of a wash
        rim = soft - cv2.GaussianBlur(m, (0, 0), min(rx, ry) * .05) * 0
        rim = np.clip(soft * (1 - soft) * 4, 0, 1) * .35
        soft = soft * .8 + rim
    for _ in range(4):
        b = np.zeros((H, W), np.float32)
        cv2.circle(b, (int(cx + rng.normal(0, rx * .35)), int(cy + rng.normal(0, ry * .35))), int(min(rx, ry) * rng.uniform(.2, .45)), 1.0, -1)
        soft += cv2.GaussianBlur(b, (0, 0), min(rx, ry) * .18) * .3 * m
    img = img * (1 - a * soft[..., None]) + np.array(col, np.float32) * (a * soft[..., None])
sage, sage2, beige, sand = (176, 191, 160), (200, 211, 186), (228, 213, 189), (236, 226, 208)
blob(60, 120, 470, 330, sage2, .8); blob(1040, 330, 330, 430, sage, .5); blob(90, 1560, 360, 470, sage, .5)
blob(1000, 1760, 450, 340, sage2, .8); blob(560, 1000, 560, 700, sand, .55, False); blob(900, 1120, 230, 280, beige, .45)
blob(220, 760, 240, 280, beige, .4); blob(640, 90, 300, 150, beige, .4); blob(330, 1880, 300, 160, beige, .4)
g = rng.normal(0, 1, (H, W)).astype(np.float32)
img += (cv2.GaussianBlur(g, (0, 0), .8) * 3.0 + cv2.GaussianBlur(g, (0, 0), 7) * 10)[..., None]
yy, xx = np.mgrid[0:H, 0:W]
img *= (1 - .07 * (((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2))[..., None]
cv2.imwrite('bg-sage.png', cv2.cvtColor(np.clip(img, 0, 255).astype(np.uint8), cv2.COLOR_RGB2BGR))
print('ok')
