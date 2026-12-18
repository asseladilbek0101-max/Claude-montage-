# Original ivory and champagne watercolour background with fine gold flecks.  python3 make_bg_gold.py
import numpy as np, cv2
rng = np.random.default_rng(41)
W, H = 1080, 1920
img = np.ones((H, W, 3), np.float32) * np.array([250, 246, 238], np.float32)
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
sage, sage2, beige, sand = (226, 204, 160), (238, 222, 190), (240, 228, 208), (246, 238, 222)
blob(60, 120, 470, 330, sage2, .8); blob(1040, 330, 330, 430, sage, .5); blob(90, 1560, 360, 470, sage, .5)
blob(1000, 1760, 450, 340, sage2, .8); blob(560, 1000, 560, 700, sand, .55, False); blob(900, 1120, 230, 280, beige, .45)
blob(220, 760, 240, 280, beige, .4); blob(640, 90, 300, 150, beige, .4); blob(330, 1880, 300, 160, beige, .4)
g = rng.normal(0, 1, (H, W)).astype(np.float32)
img += (cv2.GaussianBlur(g, (0, 0), .8) * 3.0 + cv2.GaussianBlur(g, (0, 0), 7) * 10)[..., None]
def gold_flecks(img):
    # scattered gold leaf: small irregular flakes plus fine dust, brighter towards two corners
    lay = np.zeros((H, W), np.float32)
    for cx, cy, n, spread in ((90, 140, 90, 330), (990, 1800, 90, 330), (980, 260, 25, 180), (120, 1650, 25, 180)):
        for _ in range(n):
            x, y = int(rng.normal(cx, spread)), int(rng.normal(cy, spread))
            r = rng.uniform(1.2, 5.5) if rng.uniform() < .7 else rng.uniform(5, 11)
            pts = [(x + r * (1 + rng.normal(0, .3)) * np.cos(t), y + r * (1 + rng.normal(0, .3)) * np.sin(t)) for t in np.linspace(0, 6.28, 7, endpoint=False)]
            cv2.fillPoly(lay, [np.array(pts, np.int32)], float(rng.uniform(.55, 1)), cv2.LINE_AA)
    lay = cv2.GaussianBlur(lay, (0, 0), .7)
    shine = .75 + .25 * rng.uniform(size=(H, W)).astype(np.float32)
    gold = np.array([196, 152, 70], np.float32)
    hi = np.array([236, 206, 140], np.float32)
    col = gold * (1 - shine[..., None]) + hi * shine[..., None]
    return img * (1 - lay[..., None]) + col * lay[..., None]
yy, xx = np.mgrid[0:H, 0:W]
img *= (1 - .07 * (((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2))[..., None]
img = gold_flecks(img)
cv2.imwrite('bg-gold.png', cv2.cvtColor(np.clip(img, 0, 255).astype(np.uint8), cv2.COLOR_RGB2BGR))
print('ok')
