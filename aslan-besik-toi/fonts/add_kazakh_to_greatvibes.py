"""Adds the Kazakh letters Ә Ғ Қ Ң Ө Ұ Ү Һ (upper and lower case) to Great Vibes (SIL OFL).
They are built from existing Great Vibes glyphs plus small hand-placed strokes
(descender tails for Қ қ Ң ң, bars for Ғ ғ Ө ө Ұ ұ).
Usage: python3 add_kazakh_to_greatvibes.py GreatVibes-Regular.ttf GreatVibesKZ.ttf
"""
import sys, math
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.recordingPen import DecomposingRecordingPen

src, dst = sys.argv[1], sys.argv[2]
f = TTFont(src)
gs = f.getGlyphSet(); glyf = f['glyf']; hmtx = f['hmtx']; cmap = f.getBestCmap()
name_of = lambda ch: cmap[ord(ch)]

def stroke(p0, p1, p2, w0, w1, n=18):
    """Tapered stroke along a quadratic curve -> closed polygon."""
    def pt(t):
        a = (1 - t) ** 2; b = 2 * (1 - t) * t; c = t * t
        return (a * p0[0] + b * p1[0] + c * p2[0], a * p0[1] + b * p1[1] + c * p2[1])
    left, right = [], []
    for i in range(n + 1):
        t = i / n
        x, y = pt(t)
        x2, y2 = pt(min(1, t + 1e-3)); x1, y1 = pt(max(0, t - 1e-3))
        dx, dy = x2 - x1, y2 - y1; L = math.hypot(dx, dy) or 1
        nx, ny = -dy / L, dx / L
        w = (w0 + (w1 - w0) * t) / 2 * math.sin(math.pi * (0.15 + 0.85 * t)) ** 0.25 if t > 0 else w0 / 2
        left.append((x + nx * w, y + ny * w)); right.append((x - nx * w, y - ny * w))
    return left + right[::-1]

def bar(x0, y0, x1, y1, w):
    """Calligraphic bar: thick in the middle, thin at the ends."""
    n = 16; top, bot = [], []
    for i in range(n + 1):
        t = i / n; x = x0 + (x1 - x0) * t; y = y0 + (y1 - y0) * t
        h = w / 2 * (0.25 + 0.75 * math.sin(math.pi * t))
        top.append((x, y + h)); bot.append((x, y - h))
    return top + bot[::-1]

def clockwise(poly):
    a = sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly)))
    return poly if a < 0 else poly[::-1]

def build(new, base, cps, extras=()):
    rec = DecomposingRecordingPen(gs); gs[base].draw(rec)
    pen = TTGlyphPen(None); rec.replay(pen)
    for poly in extras:
        poly = clockwise([(round(x), round(y)) for x, y in poly])
        pen.moveTo(poly[0])
        for p in poly[1:]: pen.lineTo(p)
        pen.closePath()
    glyf[new] = pen.glyph(); hmtx[new] = hmtx[base]
    order = f.getGlyphOrder()
    if new not in order: order.append(new); f.setGlyphOrder(order)
    for t in f['cmap'].tables:
        if t.isUnicode():
            for cp in cps: t.cmap[cp] = new

tail_lc = lambda x: stroke((x, 20), (x - 5, -90), (x - 70, -175), 46, 6)
build('uni049B', name_of('к'), [0x049B], [tail_lc(262)])                       # қ
build('uni04A3', name_of('н'), [0x04A3], [tail_lc(262)])                       # ң
build('uni049A', name_of('К'), [0x049A], [stroke((1262, -150), (1255, -280), (1170, -360), 60, 8)])  # Қ
build('uni04A2', name_of('Н'), [0x04A2], [stroke((1228, -10), (1222, -140), (1150, -230), 56, 8)])   # Ң
build('uni04B1', name_of('у'), [0x04B1], [bar(10, -110, 300, -95, 34)])         # ұ
build('uni04B0', name_of('У'), [0x04B0], [bar(380, 300, 960, 330, 46)])         # Ұ
build('uni04AF', name_of('у'), [0x04AF])                                        # ү  (script ү ≈ у)
build('uni04AE', name_of('У'), [0x04AE])                                        # Ү
build('uni0493', name_of('г'), [0x0493], [bar(40, 150, 300, 165, 34)])          # ғ
build('uni0492', name_of('Г'), [0x0492], [bar(640, 330, 1060, 350, 46)])        # Ғ
build('uni04E9', name_of('о'), [0x04E9], [bar(55, 175, 395, 185, 30)])          # ө
build('uni04E8', name_of('О'), [0x04E8])                                        # Ө (its swash already crosses)
build('uni04D9', 'uni0259', [0x04D9])                                           # ә
build('uni04D8', 'uni018F', [0x04D8])                                           # Ә
build('uni04BB', name_of('h'), [0x04BB])                                        # һ
build('uni04BA', name_of('h'), [0x04BA])                                        # Һ
f['name'].setName('Great Vibes KZ', 1, 3, 1, 0x409)
f.save(dst)
print('saved', dst)
