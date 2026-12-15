# Redraws three Kazakh letters of the script font (Great Vibes with Kazakh letters):
#   ү  — like у, but with a straight tail (it was an exact copy of у)
#   ұ  — ү with a clear cross-bar on the tail (the bar was hidden inside the stroke, so ұ read as у)
#   Ү  — like У, but with a straight tail (it was an exact copy of У)
#   Ә  — the lowercase ә enlarged to capital height with strokes thinned to match the other capitals
# The glyphs are rasterised in font units, edited, and traced back to curves (potrace).
# Usage: python3 tools/fix_kz_glyphs.py src/GreatVibesKZ-orig.woff2 fonts/GreatVibesKZ.woff2 [preview.png]
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.cu2quPen import Cu2QuPen
import potrace

src, dst = sys.argv[1], sys.argv[2]
prev = sys.argv[3] if len(sys.argv) > 3 else None
font = TTFont(src)
cmap = font.getBestCmap(); gs = font.getGlyphSet()
X0, Y0, W, H = -400, -700, 1800, 1700        # raster window in font units (x from X0, y from Y0 up)

class PolyPen(BasePen):
    def __init__(s, g): super().__init__(g); s.polys = []; s.cur = []
    def _moveTo(s, p): s.cur = [p]
    def _lineTo(s, p): s.cur.append(p)
    def _curveToOne(s, p1, p2, p3):
        p0 = s.cur[-1]
        for i in range(1, 25):
            u = i / 24; a = (1-u)**3; b = 3*(1-u)**2*u; c = 3*(1-u)*u*u; d = u**3
            s.cur.append((a*p0[0]+b*p1[0]+c*p2[0]+d*p3[0], a*p0[1]+b*p1[1]+c*p2[1]+d*p3[1]))
    def _qCurveToOne(s, p1, p2):
        p0 = s.cur[-1]
        for i in range(1, 17):
            u = i / 16; s.cur.append(((1-u)**2*p0[0]+2*(1-u)*u*p1[0]+u*u*p2[0], (1-u)**2*p0[1]+2*(1-u)*u*p1[1]+u*u*p2[1]))
    def _closePath(s):
        if s.cur: s.polys.append(s.cur)
        s.cur = []
    _endPath = _closePath

def to_px(x, y, sc=1.0, dx=0, dy=0):
    return ((x * sc + dx) - X0, (H + Y0) - (y * sc + dy))

def raster(ch, sc=1.0, dx=0, dy=0):
    """non-zero winding fill of a glyph, 1 px = 1 font unit"""
    pen = PolyPen(gs); gs[cmap[ord(ch)]].draw(pen)
    wind = np.zeros((H, W), np.int16)
    for poly in pen.polys:
        a = sum(poly[i][0]*poly[(i+1) % len(poly)][1] - poly[(i+1) % len(poly)][0]*poly[i][1] for i in range(len(poly)))
        m = Image.new('L', (W, H), 0)
        ImageDraw.Draw(m).polygon([to_px(x, y, sc, dx, dy) for x, y in poly], fill=1)
        wind += np.asarray(m).astype(np.int16) * (1 if a > 0 else -1)
    return wind != 0

def row(y): return (H + Y0) - y          # bitmap row of font y

def trace(bm):
    pl = potrace.Bitmap(~bm).trace(          # potracer traces the False pixels
        turdsize=4, alphamax=1.0, opticurve=True, opttolerance=0.2)
    tp = TTGlyphPen(gs); pen = Cu2QuPen(tp, max_err=0.8, reverse_direction=True)
    f = lambda p: (round(p.x + X0), round((H + Y0) - p.y))
    for curve in pl:
        pen.moveTo(f(curve.start_point))
        for seg in curve.segments:
            if seg.is_corner: pen.lineTo(f(seg.c)); pen.lineTo(f(seg.end_point))
            else: pen.curveTo(f(seg.c1), f(seg.c2), f(seg.end_point))
        pen.closePath()
    return tp.glyph()

def disk(r):
    yy, xx = np.mgrid[-r:r+1, -r:r+1]; return (xx*xx + yy*yy) <= r*r

def stroke(bm, pts, w0, w1):
    """add a tapered stroke along a polyline (font units), width w0 -> w1"""
    im = Image.fromarray(bm.astype(np.uint8) * 255); d = ImageDraw.Draw(im)
    n = len(pts) - 1
    for i in range(n):
        for k in range(12):
            u = (i + k / 12) / n
            x = pts[i][0] + (pts[i+1][0] - pts[i][0]) * k / 12; y = pts[i][1] + (pts[i+1][1] - pts[i][1]) * k / 12
            r = (w0 + (w1 - w0) * u) / 2; cx, cy = to_px(x, y)
            d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=255)
    cx, cy = to_px(*pts[-1]); r = w1 / 2; d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=255)
    return np.asarray(im) > 127

# ---- ү: у without its looped tail, plus a straight tail ----
u = raster('у')
cut = -18
v = u.copy(); v[row(cut):, :] = False
# the right arm where it reaches the cut line
r = u[row(cut)]; xs = np.where(r)[0]
runs = np.split(xs, np.where(np.diff(xs) > 1)[0] + 1)
arm = runs[-1]; ax0, ax1 = arm[0] + X0, arm[-1] + X0
acx, aw = (ax0 + ax1) / 2, (ax1 - ax0)
print('у arm at baseline', ax0, ax1)
slope = 0.30                               # the script leans ~17 degrees
tail = [(acx, cut + 6), (acx - slope * 150, cut - 150), (acx - slope * 300 - 6, cut - 300)]
ue = stroke(v, tail, aw, 14)
# ---- ұ: ү with a cross-bar on the tail ----
by = -125; bx = acx - slope * (by - cut) * -1
bar = Image.fromarray(ue.astype(np.uint8) * 255); d = ImageDraw.Draw(bar)
L, R, th = bx - 112, bx + 112, 34
pts = [to_px(L, by - 8 - th / 2), to_px(R, by + 8 - th / 2), to_px(R, by + 8 + th / 2), to_px(L, by - 8 + th / 2)]
d.polygon(pts, fill=255)
for (x, y) in [(L, by - 8), (R, by + 8)]:
    cx, cy = to_px(x, y); d.ellipse([cx - th / 2, cy - th / 2, cx + th / 2, cy + th / 2], fill=255)
ub = np.asarray(bar) > 127
# ---- Ү: У without its looped tail, plus a straight tail ----
U = raster('У')
V = U.copy(); V[row(cut):, :] = False
xs = np.where(U[row(cut)])[0]
runs = np.split(xs, np.where(np.diff(xs) > 1)[0] + 1)
arm = runs[-1]; Ax0, Ax1 = arm[0] + X0, arm[-1] + X0
Acx, Aw = (Ax0 + Ax1) / 2, (Ax1 - Ax0)
print('У arm at baseline', Ax0, Ax1)
UE = stroke(V, [(Acx, cut + 6), (Acx - slope * 190, cut - 190), (Acx - slope * 380 - 6, cut - 380)], Aw, 16)
# ---- Ә: ә scaled to capital height, strokes thinned ----
SC = 2.15
schwa = raster('ә', SC, 40, 0)
er = Image.fromarray(schwa.astype(np.uint8) * 255).filter(ImageFilter.MinFilter(17))
schwa2 = np.asarray(er.filter(ImageFilter.GaussianBlur(1.2))) > 127

new = {'uni04AF': (ue, 401), 'uni04B1': (ub, 401), 'uni04AE': (UE, 963), 'uni04D8': (schwa2, 640)}
glyf = font['glyf']
for name, (bm, adv) in new.items():
    g = trace(bm)
    glyf[name] = g
    g.recalcBounds(glyf)
    font['hmtx'][name] = (adv, g.xMin if hasattr(g, 'xMin') else 0)
    print(name, 'contours', g.numberOfContours, 'bbox', g.xMin, g.yMin, g.xMax, g.yMax)
font['maxp'].recalc(font) if hasattr(font['maxp'], 'recalc') else None
font.flavor = 'woff2'
font.save(dst)
print('saved', dst)
if prev:
    tiles = [u, ue, ub, U, UE, raster('Ұ'), schwa2]
    out = Image.new('L', (W // 3 * len(tiles), H // 3), 255)
    for i, t in enumerate(tiles):
        im = Image.fromarray(((~t) * 255).astype(np.uint8)).resize((W // 3, H // 3))
        ImageDraw.Draw(im).line([(0, (H + Y0) // 3), (W // 3, (H + Y0) // 3)], fill=170)
        out.paste(im, (i * W // 3, 0))
    out.save(prev)
