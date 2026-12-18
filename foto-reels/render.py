"""Render one animated invitation Reel (1080x1920, 30 fps).
Usage:
  python3 render.py <card> timeline             -> build/<card>/timeline.json (for music.py)
  python3 render.py <card> preview t1 t2 ...    -> build/<card>/preview.jpg (frames side by side)
  python3 render.py <card> video out.mp4 [music.wav] [--no-caption]
Needs build/<card>/ from prep.py.
"""
import sys, json, math, subprocess
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
from cards import CARDS

FW, FH, FPS = 1080, 1920, 30
STEP = dict(title=1.15, name=1.55, line=.42, rule=.32, pop=.32, sep=0)
DUR = dict(title=1.7, name=2.2, line=.9, rule=.9, pop=.75, sep=.5)
T0 = 1.25


def ease_out(p): return 1 - (1 - p) ** 3
def ease_io(p): return .5 - .5 * math.cos(math.pi * p)
def clamp01(x): return min(1.0, max(0.0, x))
def back_out(p, s=1.6):
    p -= 1
    return 1 + p * p * ((s + 1) * p + s)
def bgr(rgb): return np.array(rgb[::-1], np.float32)


class Card:
    def __init__(self, name, caption=True):
        self.name = name
        self.C = C = CARDS[name]
        d = f'build/{name}'
        self.orig = cv2.imread(f'{d}/orig.png').astype(np.float32)
        self.clean = cv2.imread(f'{d}/clean.png').astype(np.float32)
        self.diff = self.orig - self.clean
        L = json.load(open(f'{d}/layout.json'))
        A = np.load(f'{d}/assets.npz')
        self.lay = L['layout']
        self.items = L['items']
        for it in self.items:
            x0, y0, x1, y1 = it['box']
            W = A[f'm{it["i"]}'].astype(np.float32)
            it['P'] = W[..., None] * self.diff[y0:y1, x0:x1]
            core = A[f'c{it["i"]}'].astype(np.float32)
            it['core'] = core
            if it['kind'] in ('title', 'name'):       # where the pen is, column by column
                cs = core.sum(0)
                yc = (core * np.arange(core.shape[0])[:, None]).sum(0) / np.maximum(cs, 1e-6)
                xs = np.where(cs > .5)[0]
                yc = np.interp(np.arange(core.shape[1]), xs, yc[xs]) if len(xs) else np.full(core.shape[1], core.shape[0] / 2)
                it['ycol'] = yc
        self.movers = L['movers']
        for mv in self.movers:
            mv['R'] = A[f'r{mv["j"]}'].astype(np.float32)
        # timing
        t = T0
        prev = None
        for it in self.items:
            if it.get('with_') and prev is not None:
                it['t0'] = prev['t0'] + .06
            else:
                it['t0'] = t
                t += STEP[it['kind']]
            it['dur'] = DUR[it['kind']]
            prev = it
        self.text_end = max(it['t0'] + it['dur'] for it in self.items)
        self.t_shine = self.text_end + .35
        self.t_cap = self.t_shine + 1.1
        self.T = self.t_cap + 3.6 if caption else self.t_shine + 2.6
        self.caption = caption
        self.N = int(round(self.T * FPS))
        gy, gx = np.mgrid[0:FH, 0:FW].astype(np.float32)
        self.gx, self.gy = gx, gy
        # light sweep masks
        sh = np.zeros((FH, FW), np.float32)
        for it in self.items:
            if it.get('shine'):
                x0, y0, x1, y1 = it['box']
                sh[y0:y1, x0:x1] = np.maximum(sh[y0:y1, x0:x1], it['core'])
        if C.get('gold_shine'):
            hsv = cv2.cvtColor(self.orig.astype(np.uint8), cv2.COLOR_BGR2HSV)
            gold = ((hsv[..., 0] >= 12) & (hsv[..., 0] <= 32) & (hsv[..., 1] > 85) & (hsv[..., 2] > 110)).astype(np.float32)
            sh = np.maximum(sh, cv2.GaussianBlur(gold, (0, 0), 1.0))
        self.shine_mask = sh
        self.card_bottom_f = C['card_bottom'] * self.lay['s'] + self.lay['oy']
        self.rng = np.random.default_rng(hash(name) % 2 ** 32)
        self.make_particles()
        if caption:
            self.cap = self.make_caption()

    # ---------------------------------------------------------------- sprites and particles
    @staticmethod
    def blob(r, color, sharp=False):
        n = int(r * 4) | 1
        y, x = np.mgrid[0:n, 0:n].astype(np.float32) - n // 2
        d = np.sqrt(x * x + y * y)
        if sharp:
            a = np.clip((r - d) / 1.5 + .5, 0, 1) * (.75 + .25 * np.clip(d / r, 0, 1))
        else:
            a = np.exp(-(d / r) ** 2 * 1.6)
        return np.dstack([np.full((n, n), c, np.float32) for c in color] + [a])

    @staticmethod
    def star(r, color):
        n = int(r * 2.4) | 1
        y, x = np.mgrid[0:n, 0:n].astype(np.float32) - n // 2
        ax, ay = np.abs(x), np.abs(y)
        a = np.exp(-(ay / (r * .045 + .6)) ** 2) * np.exp(-(ax / r) ** 2 * 2.2)
        a = np.maximum(a, np.exp(-(ax / (r * .045 + .6)) ** 2) * np.exp(-(ay / r) ** 2 * 2.2))
        d = np.sqrt(x * x + y * y)
        a = np.maximum(a, np.exp(-(d / (r * .16)) ** 2))
        a = np.maximum(a, .5 * np.exp(-(d / (r * .45)) ** 2))
        return np.dstack([np.full((n, n), c, np.float32) for c in color] + [np.clip(a, 0, 1)])

    @staticmethod
    def petal(r, color):
        n = int(r * 2.6) | 1
        y, x = np.mgrid[0:n, 0:n].astype(np.float32) - n // 2
        e = (x / r) ** 2 + (y / (r * .55)) ** 2
        a = np.clip((1 - e) * 4, 0, 1)
        shade = .82 + .18 * np.clip(-x / r, -1, 1)
        rgb = [np.full((n, n), c, np.float32) * shade for c in color]
        return np.dstack(rgb + [a * .9])

    def make_particles(self):
        rng = self.rng
        P = []
        kinds = self.C['particles']
        T = self.T
        gold = (240, 200, 120)[::-1]
        for k in kinds:
            if k == 'gold_dust':
                for _ in range(80):
                    P.append(dict(t='dot', x=rng.uniform(40, FW - 40), y=rng.uniform(150, FH - 120), vy=-rng.uniform(6, 22),
                                  vx=rng.uniform(-4, 4), sw=rng.uniform(4, 14), f=rng.uniform(.1, .35), ph=rng.uniform(0, 6.28),
                                  r=rng.uniform(1.2, 3.2), col=gold, a=rng.uniform(.35, .9), tw=rng.uniform(.6, 2.2), mode='add'))
            if k in ('glints', 'glints_soft'):
                n = 16 if k == 'glints' else 10
                for _ in range(n):
                    P.append(dict(t='star', x=rng.uniform(120, FW - 120), y=rng.uniform(260, FH - 300), t0=rng.uniform(.8, T - 1),
                                  life=rng.uniform(.9, 1.5), r=rng.uniform(14, 30) * (1 if k == 'glints' else .8),
                                  col=(255, 246, 220)[::-1], a=.9 if k == 'glints' else .6, mode='add'))
            if k.startswith('bokeh'):
                col = dict(bokeh_white=(255, 255, 250), bokeh_pink=(255, 214, 220), bokeh_warm=(255, 236, 205))[k]
                for _ in range(16):
                    P.append(dict(t='bokeh', x=rng.uniform(0, FW), y=rng.uniform(0, FH), vy=-rng.uniform(8, 20), vx=rng.uniform(-5, 5),
                                  sw=rng.uniform(6, 18), f=rng.uniform(.05, .15), ph=rng.uniform(0, 6.28), r=rng.uniform(14, 42),
                                  col=col[::-1], a=rng.uniform(.10, .22), tw=rng.uniform(.3, .8), mode='screen'))
            if k == 'petals':
                for _ in range(11):
                    P.append(dict(t='petal', x=rng.uniform(-100, FW), y=rng.uniform(-FH * .9, FH * .6), vy=rng.uniform(38, 70),
                                  vx=rng.uniform(10, 32), sw=rng.uniform(20, 50), f=rng.uniform(.15, .3), ph=rng.uniform(0, 6.28),
                                  r=rng.uniform(9, 16), col=(244, 190, 196)[::-1], a=.85, spin=rng.uniform(-90, 90), mode='over'))
            if k == 'confetti':
                cols = [(250, 214, 120), (160, 200, 236), (232, 120, 120), (255, 250, 240)]
                for _ in range(26):
                    P.append(dict(t='dot', x=rng.uniform(40, FW - 40), y=rng.uniform(100, FH - 100), vy=-rng.uniform(8, 20),
                                  vx=rng.uniform(-5, 5), sw=rng.uniform(5, 14), f=rng.uniform(.08, .25), ph=rng.uniform(0, 6.28),
                                  r=rng.uniform(3, 6), col=cols[rng.integers(0, 4)][::-1], a=rng.uniform(.35, .7), tw=rng.uniform(.3, .9),
                                  mode='screen', sharp=True))
        self.particles = P
        self.spr = {}

    def sprite(self, key, maker):
        if key not in self.spr:
            self.spr[key] = maker()
        return self.spr[key]

    @staticmethod
    def put(out, spr, cx, cy, alpha, mode, ang=0.0, scale=1.0):
        h, w = spr.shape[:2]
        R = int(max(h, w) * scale * .75) + 2
        x0, y0 = int(cx) - R, int(cy) - R
        if x0 >= FW or y0 >= FH or x0 + 2 * R <= 0 or y0 + 2 * R <= 0 or alpha <= .003:
            return
        M = cv2.getRotationMatrix2D((w / 2, h / 2), ang, scale)
        M[0, 2] += (cx - x0) - w / 2
        M[1, 2] += (cy - y0) - h / 2
        patch = cv2.warpAffine(spr, M, (2 * R, 2 * R), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
        X0, Y0, X1, Y1 = max(0, x0), max(0, y0), min(FW, x0 + 2 * R), min(FH, y0 + 2 * R)
        p = patch[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0]
        a = p[..., 3:4] * alpha
        dst = out[Y0:Y1, X0:X1]
        if mode == 'add':
            dst += p[..., :3] * a
        elif mode == 'screen':
            dst += (p[..., :3] - dst) * a * (p[..., :3] > dst) + (255 - dst) * a * .0
            np.minimum(dst, 255, out=dst)
        else:
            dst += (p[..., :3] - dst) * a

    def draw_particles(self, out, t):
        fade_in = clamp01((t - .3) / 1.2)
        fade_out = clamp01((self.T - t) / .6)
        g = fade_in * fade_out
        for p in self.particles:
            k = p['t']
            if k == 'star':
                u = (t - p['t0']) / p['life']
                if not 0 <= u <= 1:
                    continue
                e = math.sin(math.pi * u) ** 2
                spr = self.sprite(('star', round(p['r'])), lambda: self.star(p['r'], p['col']))
                self.put(out, spr, p['x'], p['y'], p['a'] * e * fade_out, 'add', ang=20 * u, scale=.6 + .5 * e)
                continue
            x = p['x'] + p['vx'] * t + p['sw'] * math.sin(2 * math.pi * p['f'] * t + p['ph'])
            y = p['y'] + p['vy'] * t
            if k == 'petal':
                y = (y + 200) % (FH + 400) - 200
                x = (x + 200) % (FW + 400) - 200
                spr = self.sprite(('petal', round(p['r'])), lambda: self.petal(p['r'], p['col']))
                self.put(out, spr, x, y, p['a'] * g, 'over', ang=p['spin'] * t + 40 * math.sin(t + p['ph']),
                         scale=.75 + .25 * abs(math.sin(.9 * t + p['ph'])))
                continue
            y = (y - 60) % (FH + 120) + 60 - 60
            tw = .6 + .4 * math.sin(2 * math.pi * p['tw'] * t + p['ph'])
            if k == 'dot':
                spr = self.sprite(('dot', round(p['r'] * 2), p['col'], p.get('sharp', False)),
                                  lambda: self.blob(p['r'], p['col'], p.get('sharp', False)))
                self.put(out, spr, x, y, p['a'] * tw * g, p['mode'])
            elif k == 'bokeh':
                spr = self.sprite(('bokeh', round(p['r']), p['col']), lambda: self.blob(p['r'], p['col'], True))
                self.put(out, spr, x, y, p['a'] * tw * g, p['mode'])

    # ---------------------------------------------------------------- caption
    def make_caption(self):
        ink = tuple(self.C['ink'])
        acc = tuple(self.C['accent'])
        W, H = 820, 196
        img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        d.rounded_rectangle((6, 6, W - 6, H - 6), radius=44, fill=(255, 252, 246, 214), outline=acc + (150,), width=2)
        f1 = ImageFont.truetype('fonts/GreatVibesKZ.ttf', 70)
        f2 = ImageFont.truetype('fonts/Alice.ttf', 42)
        f3 = ImageFont.truetype('fonts/Inter-500.ttf', 29)
        a = 'Видео шақырту'
        b = '  ·  2 000 ₸'
        wa = d.textlength(a, font=f1)
        wb = d.textlength(b, font=f2)
        x = (W - wa - wb) / 2
        d.text((x, 92), a, font=f1, fill=ink + (255,), anchor='ls')
        d.text((x + wa, 90), b, font=f2, fill=ink + (255,), anchor='ls')
        c = 'Тапсырыс: WhatsApp  ·  @nazik.shakyru'
        d.text((W / 2, 150), c, font=f3, fill=acc + (255,), anchor='ms')
        arr = np.array(img).astype(np.float32)
        cap = np.dstack([arr[..., 2], arr[..., 1], arr[..., 0], arr[..., 3] / 255])
        sh = np.zeros((H + 60, W + 60), np.float32)
        sh[30:30 + H, 30:30 + W] = cap[..., 3]
        sh = cv2.GaussianBlur(sh, (0, 0), 12) * .22
        return cap, sh

    def draw_caption(self, out, t):
        u = clamp01((t - self.t_cap) / .9)
        if u <= 0:
            return
        e = ease_out(u)
        cap, sh = self.cap
        H, W = cap.shape[:2]
        cy = FH - 44 - H / 2 + 26 * (1 - e)
        x0, y0 = int(FW / 2 - W / 2), int(cy - H / 2)
        sy0, sx0 = y0 - 30 + 10, x0 - 30
        sub = out[max(0, sy0):sy0 + sh.shape[0], sx0:sx0 + sh.shape[1]]
        shc = sh[max(0, -sy0):max(0, -sy0) + sub.shape[0], :sub.shape[1]]
        sub *= (1 - shc[..., None] * e)
        dst = out[y0:y0 + H, x0:x0 + W]
        a = cap[..., 3:4] * e
        dst += (cap[..., :3] - dst) * a

    # ---------------------------------------------------------------- frame
    def warp_map(self, t):
        mx, my = self.gx.copy(), self.gy.copy()
        for mv in self.movers:
            x0, y0, x1, y1 = mv['box']
            R = mv['R']
            qx, qy = self.gx[y0:y1, x0:x1], self.gy[y0:y1, x0:x1]
            ramp = clamp01(t / 1.5)
            w = math.sin(2 * math.pi * (mv['f'] * t + mv['ph']))
            if mv['kind'] == 'rot':
                th = -math.radians(mv['amp'] * w) * ramp
                cx, cy = mv['pivot']
                c, s = math.cos(th), math.sin(th)
                sx = cx + c * (qx - cx) - s * (qy - cy)
                sy = cy + s * (qx - cx) + c * (qy - cy)
            elif mv['kind'] == 'bob':
                sx = qx - mv['ax'] * w * ramp
                sy = qy - mv['ay'] * w * ramp
            else:
                k = 1 + mv['amp'] * w * ramp
                cx, cy = mv['pivot']
                sx = cx + (qx - cx) / k
                sy = cy + (qy - cy) / k
            mx[y0:y1, x0:x1] += R * (sx - qx)
            my[y0:y1, x0:x1] += R * (sy - qy)
        return mx, my

    def frame(self, t):
        mx, my = self.warp_map(t)
        out = cv2.remap(self.clean, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        glints = []
        for it in self.items:
            p = (t - it['t0']) / it['dur']
            if p <= 0:
                continue
            p = min(p, 1.0)
            x0, y0, x1, y1 = it['box']
            P = it['P']
            h, w = P.shape[:2]
            k = it['kind']
            if p >= 1:
                out[y0:y1, x0:x1] += P
                continue
            xs = np.arange(w, dtype=np.float32)
            if k in ('title', 'name'):
                soft = 70.0 if k == 'name' else 90.0
                e = ease_io(p)
                xh = -soft + e * (w + 2 * soft)
                a = np.clip((xh - xs) / soft + .5, 0, 1)
                out[y0:y1, x0:x1] += P * a[None, :, None]
                xi = int(np.clip(xh - soft * .4, 0, w - 1))
                glints.append((x0 + xi, y0 + it['ycol'][xi], math.sin(math.pi * p) ** .6, 1.0 if k == 'name' else .8))
            elif k == 'line':
                S = 300.0
                e = ease_out(p)
                a = np.clip((p * 1.15 * (w + S) - xs) / S, 0, 1) * clamp01(p * 2.2)
                dy = (1 - e) * 16
                M = np.float32([[1, 0, 0], [0, 1, dy]])
                Q = cv2.warpAffine(P, M, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
                out[y0:y1, x0:x1] += Q * a[None, :, None]
            elif k == 'rule':
                e = ease_out(p)
                r = e * (w / 2 + 30)
                a = np.clip((r - np.abs(xs - w / 2)) / 30, 0, 1)
                out[y0:y1, x0:x1] += P * a[None, :, None]
            elif k == 'sep':
                ys = np.arange(h, dtype=np.float32)
                a = np.clip((ease_out(p) * (h + 20) - ys) / 20, 0, 1)
                out[y0:y1, x0:x1] += P * a[:, None, None]
            elif k == 'pop':
                sc = 1.0 + .35 * (1 - back_out(p))
                al = clamp01(p * 2.5)
                M = cv2.getRotationMatrix2D((w / 2, h / 2), 0, sc)
                Q = cv2.warpAffine(P, M, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
                out[y0:y1, x0:x1] += Q * al
                if k == 'pop' and it.get('shine'):
                    glints.append((x0 + w * .78, y0 + h * .22, math.sin(math.pi * p), .9))
        # light sweep across the name, the title and gold details once everything is written
        u = (t - self.t_shine) / 1.7
        if 0 < u < 1:
            pos = -500 + ease_io(u) * (FW + .6 * FH + 1000)
            d = (self.gx + .6 * self.gy - pos) / 90
            band = np.exp(-d * d)
            m = band * self.shine_mask
            out += m[..., None] * bgr((255, 236, 190)) * .55
            out += (band * .045)[..., None] * (255 - out)
        # pen-head sparkle
        for (gx, gy, e, s) in glints:
            spr = self.sprite(('pen', 30), lambda: self.star(30, (255, 244, 214)[::-1]))
            self.put(out, spr, gx, gy, .95 * e, 'add', ang=t * 40, scale=s * (.7 + .3 * e))
            spr2 = self.sprite(('pendot', 9), lambda: self.blob(9, (255, 236, 200)[::-1]))
            self.put(out, spr2, gx, gy, .7 * e, 'add')
        self.draw_particles(out, t)
        # camera: settle in, then a slow push
        z, sh = self.camera(t)
        M = cv2.getRotationMatrix2D((FW / 2, FH * .47), 0, z)
        M[1, 2] -= sh
        out = cv2.warpAffine(out, M, (FW, FH), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        if self.caption:
            self.draw_caption(out, t)
        v = 1 - ease_out(clamp01(t / .9))
        if v > 0:
            out += (np.float32([246, 248, 250]) - out) * v
        fo = clamp01((t - (self.T - .5)) / .5)
        if fo > 0:
            out += (np.float32([246, 248, 250]) - out) * ease_io(fo)
        return np.clip(out, 0, 255).astype(np.uint8)

    def camera(self, t):
        cy = FH * .47
        t_out = self.t_cap - .55
        z = 1.06 - .06 * ease_out(clamp01(t / 1.8)) + .022 * clamp01((t - 1.8) / max(1, t_out - 1.8))
        if not self.caption:
            return z, 0.0
        u = ease_io(clamp01((t - t_out) / 1.4))
        if u <= 0:
            return z, 0.0
        top = self.lay['oy'] + self.C.get('card_top', 0) * self.lay['s']
        bot = self.card_bottom_f
        avail_t, avail_b = 40, FH - self.cap[0].shape[0] - 72
        zo = min(1.0, (avail_b - avail_t) / (bot - top))
        # shift so the card is centred in the space above the caption
        mid = (top + bot) / 2
        target = (avail_t + avail_b) / 2
        sho = (mid - cy) * zo + cy - target
        return z + (zo - z) * u, sho * u

    def timeline(self):
        names = [it['t0'] for it in self.items if it['kind'] == 'name']
        return dict(T=self.T, text_end=self.text_end, t_shine=self.t_shine, t_cap=self.t_cap,
                    name=names[0] if names else None,
                    starts=[round(it['t0'], 3) for it in self.items if not it.get('with_')])


def main():
    name, mode = sys.argv[1], sys.argv[2]
    cap = '--no-caption' not in sys.argv
    args = [a for a in sys.argv[3:] if not a.startswith('--')]
    c = Card(name, caption=cap)
    if mode == 'timeline':
        json.dump(c.timeline(), open(f'build/{name}/timeline.json', 'w'), indent=1)
        print(json.dumps(c.timeline()))
    elif mode == 'preview':
        fr = [cv2.resize(c.frame(float(t)), (360, 640), interpolation=cv2.INTER_AREA) for t in args]
        cv2.imwrite(f'build/{name}/preview.jpg', np.hstack(fr), [cv2.IMWRITE_JPEG_QUALITY, 90])
        print('T =', round(c.T, 2))
    elif mode == 'video':
        out = args[0]
        audio = args[1] if len(args) > 1 else None
        cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{FW}x{FH}', '-r', str(FPS), '-i', '-']
        if audio:
            cmd += ['-i', audio]
        cmd += ['-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-r', str(FPS)]
        if audio:
            cmd += ['-af', 'loudnorm=I=-16:TP=-1.5:LRA=7', '-c:a', 'aac', '-b:a', '192k', '-ar', '44100', '-shortest']
        cmd += ['-movflags', '+faststart', out]
        ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        import time
        t0 = time.time()
        for i in range(c.N):
            ff.stdin.write(c.frame(i / FPS).tobytes())
            if i % 90 == 0:
                print(f'{name} frame {i}/{c.N} {time.time() - t0:.0f}s', flush=True)
        ff.stdin.close()
        print('done', out, 'exit', ff.wait(), f'{time.time() - t0:.0f}s')


if __name__ == '__main__':
    main()
