# Builds every picture the video uses from the five pictures in src/.
#   src/book_room.png      -> scene 1: the pink album on the round table. The round logo in front of the book is
#                             removed (the cover, the page block, its shadow and the table under it are rebuilt),
#                             the gold "Бесік той" lettering is taken off the cover (the page writes it anew, in
#                             HTML, so it stays sharp); the cover as a flat texture (it opens in 3D), its inside,
#                             the first page, and the camera that took the photo (for the 3D opening)
#   src/oval_bear.jpg      -> scene 2 ("Құрметті"): the oval frame with the bow; Pinterest label and the little
#                             icons on the wallpaper removed; the bear with balloons and the pram cut out
#   src/butterfly_baby.jpg -> scene 3 (the invitation): the arch with butterflies; the text in the corner removed;
#                             the big butterfly and the pram cut out
#   src/castle.jpg         -> scene 4 (the day and the place): the bow, the cloud, the castle; label removed
#   src/stork.jpg          -> scene 5 (the hosts): the stork with the baby; label removed; the stork cut out
# Output: assets/ at 1.5x of the 720x1280 CSS frame (1080x1920 video), assets/geom.json + geom.js for anim.js.
import os, sys, json
import numpy as np
import cv2
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'src')
OUT = os.path.join(ROOT, 'assets')
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(11)
GEOM = {}
ONLY = sys.argv[1:]                      # optional: build only these parts (book, oval, arch, castle, stork)


def want(name):
    return not ONLY or name in ONLY


def load(name):
    return np.asarray(Image.open(os.path.join(SRC, name)).convert('RGB')).astype(np.float32)


def save(a, name, q=93):
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    if name.endswith('.png'):
        im.save(os.path.join(OUT, name), optimize=True)
    else:
        im.save(os.path.join(OUT, name), quality=q)


def save_rgba(rgb, alpha, name):
    im = np.dstack([np.clip(rgb, 0, 255), np.clip(alpha * 255, 0, 255)]).astype(np.uint8)
    Image.fromarray(im, 'RGBA').save(os.path.join(OUT, name), optimize=True)


def inpaint(img, mask, r=6):
    a8 = np.clip(img, 0, 255).astype(np.uint8)
    out = cv2.inpaint(a8, mask.astype(np.uint8) * 255, r, cv2.INPAINT_TELEA)
    return out.astype(np.float32)


def feather(mask, s):
    return np.clip(cv2.GaussianBlur(mask.astype(np.float32), (0, 0), s), 0, 1)[..., None]


def biggest(mask):
    lab, n = ndi.label(mask)
    if n == 0:
        return mask
    sizes = np.bincount(lab.ravel()); sizes[0] = 0
    return lab == np.argmax(sizes)


def cutout(img, mask, name, pad=4, soft=.8):
    """save the masked piece as a PNG, return its box (x0, y0, x1, y1) in img px"""
    ys, xs = np.where(mask)
    x0, y0 = max(xs.min() - pad, 0), max(ys.min() - pad, 0)
    x1, y1 = min(xs.max() + pad + 1, img.shape[1]), min(ys.max() + pad + 1, img.shape[0])
    al = cv2.GaussianBlur(mask.astype(np.float32), (0, 0), soft)
    save_rgba(img[y0:y1, x0:x1], al[y0:y1, x0:x1], name)
    return [int(x0), int(y0), int(x1), int(y1)]


def smooth_fill(img, mask, sig=22.0):
    """the light under a hole: a normalised blur of everything around it"""
    w = (~mask).astype(np.float32)
    num = cv2.GaussianBlur(img * w[..., None], (0, 0), sig)
    den = cv2.GaussianBlur(w, (0, 0), sig)[..., None]
    sm = num / np.maximum(den, 1e-4)
    # a second, wider pass for the middle of big holes
    num2 = cv2.GaussianBlur(img * w[..., None], (0, 0), sig * 2.5)
    den2 = cv2.GaussianBlur(w, (0, 0), sig * 2.5)[..., None]
    sm2 = num2 / np.maximum(den2, 1e-4)
    k = np.clip(den / .25, 0, 1)
    return sm * k + sm2 * (1 - k)


def grain_fill(img, mask, patch, sig=5.0, r=12, lsig=22.0):
    """fill a hole: the light from the surroundings, the fine texture (leather, paper) from a clean patch"""
    low = smooth_fill(img, mask, lsig)
    hp = patch - cv2.GaussianBlur(patch, (0, 0), sig)
    ph, pw = hp.shape[:2]
    H, W = mask.shape
    tile = np.zeros((H, W, 3), np.float32)
    # mirrored tiling with a random start, so no seam shows twice in the same place
    big = np.concatenate([hp, hp[:, ::-1]], 1)
    big = np.concatenate([big, big[::-1]], 0)
    oy, ox = rng.integers(0, ph), rng.integers(0, pw)
    reps = (H // big.shape[0] + 2, W // big.shape[1] + 2, 1)
    tile = np.tile(big, reps)[oy:oy + H, ox:ox + W]
    return np.where(mask[..., None], low + tile, img)


def grain_fill_ex(img, region, hole, patch, sig=4.0, lsig=22.0):
    """like grain_fill over `region`, the light measured outside `hole` only"""
    low = smooth_fill(img, hole, lsig)
    hp = patch - cv2.GaussianBlur(patch, (0, 0), sig)
    ph, pw = hp.shape[:2]
    H, W = region.shape
    big = np.concatenate([hp, hp[:, ::-1]], 1)
    big = np.concatenate([big, big[::-1]], 0)
    oy, ox = rng.integers(0, ph), rng.integers(0, pw)
    reps = (H // big.shape[0] + 2, W // big.shape[1] + 2, 1)
    tile = np.tile(big, reps)[oy:oy + H, ox:ox + W]
    return np.where(region[..., None], low + tile, img)


# =================================================================== 1. the book
if want('book'):
    P = load('book_room.png')                    # 852 x 1846, a phone screenshot: black bars above and below
    PY0, PY1 = 166, 1679                         # the picture itself
    PH, PW = P.shape[:2]
    yy, xx = np.mgrid[0:PH, 0:PW].astype(np.float32)
    orig = P.copy()
    kx, ky = 720 / PW, 1280 / (PY1 - PY0)        # photo px -> CSS px
    to_css = lambda p: np.float32([[x * kx, (y - PY0) * ky] for x, y in p])
    # the front cover (spine on the left, the strap on the right; the bottom edge includes the cover's lip)
    QUAD = np.float32([[365, 944], [717, 1028], [584, 1342], [146, 1212]])
    LX, LY, LR = 505.0, 1345.0, 121.0            # the round logo
    logo = np.hypot(xx - LX, yy - LY) < LR

    # --- the camera: focal length from the cover being a rectangle (principal point in the middle)
    qc = to_css(QUAD)
    H0 = cv2.getPerspectiveTransform(np.float32([[0, 0], [1, 0], [1, 1], [0, 1]]), qc)
    CX, CY = 360.0, 640.0
    a_ = H0[0] - CX * H0[2]; b_ = H0[1] - CY * H0[2]; c_ = H0[2]
    F = float(np.sqrt(-(a_[0] * a_[1] + b_[0] * b_[1]) / (c_[0] * c_[1])))
    Kinv = np.linalg.inv(np.array([[F, 0, CX], [0, F, CY], [0, 0, 1]]))
    k1, k2, k3 = Kinv @ H0[:, 0], Kinv @ H0[:, 1], Kinv @ H0[:, 2]
    aspect = np.linalg.norm(k1) / np.linalg.norm(k2)
    RW = 760                                     # the cover in its own units (texture px), spine to edge
    RH = int(round(RW / aspect))
    s = RW / np.linalg.norm(k1)
    O, eu, ev = s * k3, s * k1 / RW, s * k2 / RH # 3D: corner at the spine's top, unit steps along the cover
    nrm = np.cross(eu, ev); nrm /= np.linalg.norm(nrm)
    if nrm @ O > 0:
        nrm = -nrm                               # pointing up from the table, toward the camera
    proj = lambda X: [F * X[0] / X[2] + CX, F * X[1] / X[2] + CY]
    # thickness of the book: the back board's bottom is ~47 px under the cover's bottom edge
    BL3 = O + RH * ev
    target_y = (1259 - PY0) * ky                 # 47 px under the bottom-left corner of the cover
    hs = np.linspace(0, 200, 2001)
    thick = float(hs[np.argmin([abs(proj(BL3 - h * nrm)[1] - target_y) for h in hs])])
    print('camera f=%.1f aspect=%.3f RH=%d thickness=%.1f' % (F, aspect, RH, thick))
    GEOM['cam'] = {'f': F, 'cx': CX, 'cy': CY, 'O': O.tolist(), 'eu': eu.tolist(), 'ev': ev.tolist(),
                   'n': nrm.tolist(), 'w': RW, 'h': RH, 'thick': thick}
    Hc = cv2.getPerspectiveTransform(np.float32([[0, 0], [RW, 0], [RW, RH], [0, RH]]), qc)
    GEOM['book'] = {'H': (Hc / Hc[2, 2]).tolist(), 'w': RW, 'h': RH}

    # --- 1a. the cover as a flat texture, cleaned
    M = cv2.getPerspectiveTransform(QUAD, np.float32([[0, 0], [RW, 0], [RW, RH], [0, RH]]))
    tex = cv2.warpPerspective(P, M, (RW, RH), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    ty, tx = np.mgrid[0:RH, 0:RW]
    tlogo = cv2.warpPerspective(logo.astype(np.float32), M, (RW, RH), flags=cv2.INTER_LINEAR) > .01
    tlogo = ndi.binary_dilation(tlogo, iterations=6)
    # the gold lettering (and its pressed rim)
    gold = (tex[..., 1] - tex[..., 2] > 20) & (tex[..., 0] > 120)
    box = (tx > 200) & (tx < 740) & (ty > 640) & (ty < 860)
    # the whole lettering, its pressed rim and glow: one smooth patch of leather
    letters = ndi.binary_closing(ndi.binary_dilation(gold & box, iterations=14), iterations=12)
    letters = ndi.binary_fill_holes(letters)
    hole = letters | tlogo
    clean = tex.copy()
    # (i) the stitched edges and the lip run under the logo: copied along the edge
    SB = 898                                     # bottom band: the stitches at ~930 and the lip
    SR = 716                                     # right band: the stitches at ~747 and the lip
    bot = np.zeros_like(tex); bot[:, 300:] = tex[:, :RW - 300]
    rgt = np.zeros_like(tex); rgt[200:] = tex[:RH - 200]
    db, dr = (RH - 1 - ty), (RW - 1 - tx)
    near = ndi.binary_dilation(hole, iterations=14)          # the copies reach past the hole, for a soft join
    use_b = near & (ty >= SB) & ((tx < SR) | (db < dr))
    use_r = near & (tx >= SR) & ~use_b & (ty >= 745)
    # the copies take the light of the place they go to: per row (bottom) / per column (right) offsets,
    # measured just beside the hole where both the original and the copy are clean
    hole_w = ndi.binary_dilation(hole, iterations=16)
    for y in range(SB, RH):
        xs = np.where(hole_w[y])[0]
        if len(xs) == 0: continue
        x0 = xs.min(); ref = slice(max(x0 - 40, 310), max(x0 - 4, 312))
        bot[y] += (tex[y, ref] - bot[y, ref]).mean(0)
    # right band: the light keeps its trend down the column (fitted on the clean rows under the strap)
    yfit = np.arange(560, 740)
    colsm = cv2.GaussianBlur(tex, (0, 0), 3)
    for x in range(SR, RW):
        v = colsm[560:740, x]                                   # (180, 3)
        b_ = np.polyfit(yfit, v, 1)[0]                          # slope per channel
        rgt[:, x] += 200 * b_
    fill = tex.copy()
    fill[use_b] = bot[use_b]
    fill[use_r] = rgt[use_r]
    # (ii) the rest: smooth light + leather grain from a clean patch
    rest = near & ~use_b & ~use_r
    patch = tex[560:645, 380:620]
    fill = grain_fill(fill, rest, patch, sig=4.0, r=14, lsig=22.0) if False else grain_fill_ex(fill, rest, hole, patch)
    # soften the seams between the fills
    seam = ndi.binary_dilation(use_b, iterations=2) ^ ndi.binary_erosion(use_b, iterations=2)
    seam |= ndi.binary_dilation(use_r, iterations=2) ^ ndi.binary_erosion(use_r, iterations=2)
    sf = feather(seam, 1.2)
    fill = fill * (1 - sf * .8) + cv2.GaussianBlur(fill, (0, 0), 1.6) * sf * .8
    f = np.maximum(feather(ndi.binary_dilation(hole, iterations=7), 4.0), hole[..., None])
    clean = tex * (1 - f) + fill * f
    # outer corners (fore-edge side) a little rounded
    alpha = np.ones((RH, RW), np.float32)
    r = 14.0
    for cy_ in (r, RH - 1 - r):
        cx_ = RW - 1 - r
        d = np.hypot(tx - cx_, ty - cy_)
        corner = (tx > cx_) & ((ty < r) if cy_ == r else (ty > RH - 1 - r))
        alpha[corner] = np.clip(r - d[corner] + .5, 0, 1)
    save_rgba(clean, alpha, 'cover.png')
    print('cover done', RW, RH)

    # --- 1b. the photo without the logo: the book's front and side, their shadows and the table, rebuilt
    #         in their own (rectified) frames from the 3D model, copied along the edges
    T = thick
    to_ph = lambda X: [(F * X[0] / X[2] + CX) / kx, (F * X[1] / X[2] + CY) / ky + PY0]

    def frame(corners3, w, h):
        """homography photo <- frame (w x h units) through four 3D corners"""
        dst = np.float32([to_ph(X) for X in corners3])
        return cv2.getPerspectiveTransform(np.float32([[0, 0], [w, 0], [w, h], [0, h]]), dst)

    def band_fill(R, hole, lo=0, mode='copy', min_gap=6):
        """fill the hole columns of a band (rows across, columns along an edge). 'copy': each run of hole
        columns takes the clean columns beside it (shifted, or mirrored back and forth when there is little
        room), runs filled left to right; 'profile': the band's median profile across (for plain table).
        Columns left of `lo` are never used as a source. The light is ramped to meet the original."""
        Rf = R.copy()
        hc = ndi.binary_dilation(hole.any(0), iterations=3)
        cols = np.where(hc)[0]
        if len(cols) == 0:
            return Rf
        runs, a0 = [], cols[0]
        for i in range(1, len(cols)):
            if cols[i] - cols[i - 1] > min_gap:
                runs.append((a0, cols[i - 1])); a0 = cols[i]
        runs.append((a0, cols[-1]))
        W = R.shape[1]
        if mode == 'profile':
            ok = ~hc; ok[:lo] = False
            prof = np.median(R[:, ok], axis=1)[:, None, :]
        for k, (a, b) in enumerate(runs):
            n = b - a + 1
            c = np.arange(a, b + 1)
            nxt = runs[k + 1][0] if k + 1 < len(runs) else W
            left, right = a - lo, nxt - b - 1
            if mode == 'profile':
                Rf[:, a:b + 1] = prof
            else:
                if left >= n + 6:
                    src = c - (n + 6)
                elif right >= n + 6:
                    src = c + (n + 6)
                elif left >= right:
                    L = max(left, 1); j = (c - a) % (2 * L)
                    src = np.where(j < L, a - 1 - j, a - L + (j - L))
                else:
                    L = max(right, 1); j = (b - c) % (2 * L)
                    src = np.where(j < L, b + 1 + j, b + 1 + L - 1 - (j - L))
                Rf[:, a:b + 1] = Rf[:, np.clip(src, 0, W - 1)]
            # light: meet the original on both sides
            have_l, have_r = a > lo, b < W - 1
            dl = Rf[:, max(a - 8, 0):a].mean(1) - Rf[:, a:a + 8].mean(1) if have_l else None
            dr = R[:, b + 1:b + 9].mean(1) - Rf[:, max(b - 7, a):b + 1].mean(1) if have_r else None
            if dl is None and dr is None:
                continue
            if dl is None: dl = dr
            if dr is None: dr = dl
            wgt = ((c - a) / max(n - 1, 1))[None, :, None]
            Rf[:, a:b + 1] += dl[:, None, :] * (1 - wgt) + dr[:, None, :] * wgt
        return Rf

    def warp_in(Hm, w, h, img):
        return cv2.warpPerspective(img, np.linalg.inv(Hm), (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)

    def warp_out(Hm, R, valid=None):
        out = cv2.warpPerspective(R, Hm, (PW, PH), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
        m = cv2.warpPerspective(np.ones(R.shape[:2], np.float32) if valid is None else valid.astype(np.float32),
                                Hm, (PW, PH), flags=cv2.INTER_LINEAR) > .5
        return out, m

    # the strap loop on the side of the book: kept as its own layer (it fades as the cover lifts)
    strap_poly = np.int32([[632, 1100], [668, 1104], [700, 1132], [712, 1170], [708, 1236], [688, 1262],
                           [652, 1266], [630, 1250], [626, 1200], [622, 1150]])
    strap_box = np.zeros((PH, PW), np.uint8); cv2.fillPoly(strap_box, [strap_poly], 1)
    strap_box = strap_box.astype(bool)
    hole_ph = logo | strap_box
    BG = orig.copy()
    # the sides of the book and the shadow bands next to them, as quads in the photo (measured on it):
    # p0 -> p1 runs along the edge, p0 -> p3 across it
    def frame2(p0, p1, p2, p3, k=1.5):
        p = np.float32([p0, p1, p2, p3])
        w = int(round(np.linalg.norm(p[1] - p[0]) * k)); h = int(round(np.linalg.norm(p[3] - p[0]) * k))
        return cv2.getPerspectiveTransform(np.float32([[0, 0], [w, 0], [w, h], [0, h]]), p), w, h
    # measured on the photo: the cover's lower edge (top of the pages) and its right edge (top of the
    # fore-edge); the book's thickness shows as D, the table recedes along TB (front) and TR (right)
    D = np.float32([-3, 50])
    TB, TR_ = np.float32([-22, 28]), np.float32([58, 14])
    f0, f1 = np.float32([146, 1212]), np.float32([588, 1343])      # front: spine end -> corner
    r0, r1 = np.float32([712, 1035]), np.float32([590, 1343])      # right: top corner -> corner
    frames = [
        frame2(f0 + D, f1 + D, f1 + D + TB, f0 + D + TB) + ((150, 'profile'),),   # table in front of the book
        frame2(r0 + D, r1 + D, r1 + D + TR_, r0 + D + TR_) + ((0, 'profile'),),   # table on the right
        frame2(f0, f1, f1 + D, f0 + D) + ((110, 'copy'),),                       # front face: pages, back board
        frame2(r0, r1, r1 + D, r0 + D) + ((70, 'copy'),),                        # right face
    ]
    layers = []
    for i, (Hm, w, h, sd) in enumerate(frames):
        R = warp_in(Hm, w, h, orig)
        hole = warp_in(Hm, w, h, hole_ph.astype(np.float32)) > .01
        hole = ndi.binary_dilation(hole, iterations=2)
        Rf = band_fill(R, hole, lo=sd[0], mode=sd[1])
        out, m = warp_out(Hm, Rf)
        layers.append((out, m))
    rebuilt = orig.copy()
    for out, m in layers:
        rebuilt[m] = out[m]
    # whatever is left of the hole (table farther out, the corner under the book): smooth light + table grain
    covered = np.zeros((PH, PW), bool)
    for _, m in layers:
        covered |= m
    quadm = np.zeros((PH, PW), np.uint8); cv2.fillPoly(quadm, [QUAD.astype(np.int32)], 1); quadm = quadm.astype(bool)
    rest = hole_ph & ~covered & ~quadm
    tpatch = orig[1470:1540, 300:470]
    rebuilt = grain_fill_ex(rebuilt, ndi.binary_dilation(rest, iterations=2), ndi.binary_dilation(rest, iterations=2), tpatch, sig=3.0, lsig=14.0)
    # the clean cover warped back into its place
    Minv = np.linalg.inv(M)
    cov_ph = cv2.warpPerspective(clean, Minv, (PW, PH), flags=cv2.INTER_LINEAR)
    cov_m = cv2.warpPerspective(np.ones((RH, RW), np.float32), Minv, (PW, PH), flags=cv2.INTER_LINEAR)
    cov_m = cv2.erode(cov_m, np.ones((3, 3), np.uint8))[..., None]
    rebuilt = rebuilt * (1 - cov_m) + cov_ph * cov_m
    fh = feather(ndi.binary_dilation(hole_ph, iterations=4), 2.0)
    fh = np.maximum(fh, hole_ph[..., None])
    BG = orig * (1 - fh) + rebuilt * fh
    BG[quadm] = rebuilt[quadm]
    # the strap loop layer: the original where it differs from the clean side
    dif = np.abs(orig - BG).max(2)
    sm = strap_box & (dif > 10)
    sm = ndi.binary_closing(sm, iterations=2); sm = ndi.binary_fill_holes(sm); sm = ndi.binary_dilation(sm, iterations=1)
    smf = cv2.GaussianBlur(sm.astype(np.float32), (0, 0), 1.0) * strap_box
    ys_, xs_ = np.where(smf > .01)
    x0, y0, x1, y1 = xs_.min() - 2, ys_.min() - 2, xs_.max() + 3, ys_.max() + 3
    big = lambda a: cv2.resize(a, None, fx=1.5 * kx, fy=1.5 * ky, interpolation=cv2.INTER_CUBIC)
    save_rgba(big(orig[y0:y1, x0:x1]), np.clip(big(smf[y0:y1, x0:x1]), 0, 1), 'strap.png')
    GEOM['strap'] = [x0 * kx, (y0 - PY0) * ky, (x1 - x0) * kx, (y1 - y0) * ky]
    save(cv2.resize(BG[PY0:PY1], (1080, 1920), interpolation=cv2.INTER_CUBIC), 'book_bg.jpg', q=94)

    # --- 1c. the first page and the inside of the cover
    ty, tx = np.mgrid[0:RH, 0:RW].astype(np.float32)
    grain = cv2.GaussianBlur(rng.normal(0, 1, (RH, RW)).astype(np.float32), (0, 0), .8) * 2.6
    fib = cv2.GaussianBlur(rng.normal(0, 1, (RH, RW)).astype(np.float32), (0, 0), sigmaX=7, sigmaY=1.2) * 1.8
    page = np.ones((RH, RW, 3), np.float32) * np.array([253, 250, 247], np.float32)
    page += (grain + fib)[..., None]
    u = tx / RW
    page *= (1 - 0.16 * np.exp(-u / .03) - 0.05 * np.exp(-u / .12))[..., None]      # gutter at the spine
    page *= (1 - .035 * (ty / RH))[..., None]
    # the page block's edge where the cover's lip was: a slightly darker cream rim, with a pink board under
    rim = np.minimum(RW - 1 - tx, RH - 1 - ty)
    page *= (1 - .07 * np.exp(-rim / 5.0))[..., None]
    pa = np.ones((RH, RW), np.float32)
    save_rgba(page, pa, 'page.png')
    # inside of the cover: soft pink paper with a thin gold frame
    endp = np.ones((RH, RW, 3), np.float32) * np.array([246, 226, 232], np.float32)
    endp += (grain * 1.1 + fib)[..., None]
    edge = np.minimum.reduce([tx, RW - 1 - tx, ty, RH - 1 - ty])
    endp *= (1 - .08 * np.exp(-edge / 14.0))[..., None]
    fr = np.abs(edge - 34) < 1.2
    endp[fr] = endp[fr] * .3 + np.array([206, 164, 92], np.float32) * .7
    save_rgba(endp, alpha, 'endpaper.png')
    # the gold stars and the moon on the cover (texture px): they twinkle while the book is closed
    stars = np.float32([[[175, 100], [290, 92], [637, 245], [90, 578], [130, 800], [128, 160]]])
    GEOM['stars'] = cv2.perspectiveTransform(stars, Hc)[0].tolist()
    print('book background done', GEOM['strap'])


# =================================================================== 2-5. the cards
def remove_label(A, box, size=13, th=13, lo=188):
    """the white "Коллаж в Pinterest / Источник: ..." lines: found as thin bright strokes (a white top-hat),
    painted over from around them, then softened so they read as watercolour"""
    x0, y0, x1, y1 = box
    mn = A.min(2)
    tophat = mn - ndi.grey_opening(mn, size=(size, size))
    m = np.zeros(mn.shape, bool)
    m[y0:y1, x0:x1] = ((tophat > th) & (mn > lo))[y0:y1, x0:x1]
    m = ndi.binary_dilation(m, iterations=2)
    A = np.where(m[..., None], inpaint(A, m, 4), A)
    f = feather(m, 2.0)
    return A * (1 - f) + cv2.GaussianBlur(A, (0, 0), 3.0) * f, m


def paint_out(A, mask, r=7, soft=2.5):
    A2 = np.where(mask[..., None], inpaint(A, mask, r), A)
    f = feather(mask, soft)
    return A * (1 - f) + A2 * f


def ink_mask(A, box, thr=16, open_it=0, close_it=2, keep_big=True):
    """everything that is not white paper inside a box"""
    x0, y0, x1, y1 = box
    m = np.zeros(A.shape[:2], bool)
    sub = A[y0:y1, x0:x1]
    m[y0:y1, x0:x1] = ((255 - sub.min(2)) > thr) | ((sub.max(2) - sub.min(2)) > thr)
    if open_it:
        m = ndi.binary_opening(m, iterations=open_it)
    m = ndi.binary_closing(m, iterations=close_it)
    m = ndi.binary_fill_holes(m)
    if keep_big:
        m = biggest(m)
    return m


def to_css_box(b):
    x0, y0, x1, y1 = b
    return [x0 / 1.5, y0 / 1.5, (x1 - x0) / 1.5, (y1 - y0) / 1.5]


if want('oval'):
    A = load('oval_bear.jpg')                    # 1080 x 1920
    orig = A.copy()
    A, _ = remove_label(A, (100, 20, 470, 120))
    # the round Pinterest mark in the corner
    yy, xx = np.mgrid[0:1920, 0:1080]
    disc = np.hypot(xx - 66, yy - 68) < 44
    A = paint_out(A, disc, 6, 2.0)
    # small religious pictures in the wallpaper: not for this party, painted out
    for b in [(20, 150, 108, 285), (378, 52, 458, 148), (778, 160, 868, 300), (18, 1192, 104, 1308),
              (702, 1808, 784, 1892), (4, 512, 122, 618), (448, 1818, 512, 1876), (572, 18, 652, 88)]:
        m = ink_mask(orig, b, thr=14, keep_big=False)
        # the stems and flowers that only pass through the box stay: keep what touches the box edge thinly
        m = ndi.binary_opening(m, iterations=2)
        m = ndi.binary_dilation(m, iterations=4)
        A = paint_out(A, m, 6, 2.0)
    save(A, 'oval_bg.jpg')
    Image.fromarray(np.clip(A, 0, 255).astype(np.uint8)).resize((540, 960)).save('/tmp/claude-0/s/108346672882/scratchpad/t/oval_bg_prev.png')
    print('oval done')

if want('arch'):
    A = cv2.resize(load('butterfly_baby.jpg'), (1080, 1920), interpolation=cv2.INTER_CUBIC)
    orig = A.copy()
    # the template's text under the pram wheel ("FREE HUNDRED ... CANVA TEMP...")
    m = np.zeros((1920, 1080), bool)
    sub = orig[1890:1920, 760:1080]
    m[1890:1920, 760:1080] = (255 - sub.min(2)) > 40
    m = ndi.binary_dilation(m, iterations=3) & (np.mgrid[0:1920, 0:1080][0] >= 1893)
    A = paint_out(A, m, 5, 1.2)
    # the big butterfly (it flutters) and a small one (it flies about)
    GEOM['bf'] = []
    for i, b in enumerate([(70, 20, 370, 470), (800, 560, 975, 720)]):
        # the wings are a saturated pink; the watercolour wash around them is pale
        x0, y0, x1, y1 = b
        sub = orig[y0:y1, x0:x1]
        mb = np.zeros((1920, 1080), bool)
        mb[y0:y1, x0:x1] = ((sub.max(2) - sub.min(2)) > 34) | ((255 - sub.min(2)) > 120)
        mb = ndi.binary_opening(mb, iterations=2)
        mb = ndi.binary_closing(mb, iterations=3)
        mb = biggest(ndi.binary_fill_holes(mb))
        mb = ndi.binary_dilation(mb, iterations=2)
        GEOM['bf'].append(to_css_box(cutout(orig, mb, 'arch_bf%d.png' % (i + 1), pad=3)))
        A = paint_out(A, ndi.binary_dilation(mb, iterations=7), 8, 1.5)
    save(A, 'arch_bg.jpg')
    Image.fromarray(np.clip(A, 0, 255).astype(np.uint8)).resize((540, 960)).save('/tmp/claude-0/s/108346672882/scratchpad/t/arch_bg_prev.png')
    print('arch done', GEOM['bf'])

if want('castle'):
    A = load('castle.jpg')
    A, _ = remove_label(A, (60, 20, 470, 122))
    save(A, 'castle_bg.jpg')
    Image.fromarray(np.clip(A, 0, 255).astype(np.uint8)).crop((0, 0, 540, 270)).save('/tmp/claude-0/s/108346672882/scratchpad/t/castle_lab.png')
    print('castle done')

if want('stork'):
    A = load('stork.jpg')
    orig = A.copy()
    A, _ = remove_label(A, (60, 20, 470, 122))
    # the stork with the baby's basket and the cloud it flies from: one piece that floats gently.
    # On the right the cloud runs into the watercolour wash: there the piece fades out over the
    # (untouched) wash, so its edge never shows
    yy, xx = np.mgrid[0:1920, 0:1080]
    # the thin arch line (a half circle over two straight sides) stays in the background
    adist = np.where(yy < 579.5, np.abs(np.hypot(xx - 540.5, yy - 579.5) - 496.5),
                     np.minimum(np.abs(xx - 44), np.abs(xx - 1037)))
    line = adist < 6
    x0, y0, x1, y1 = 0, 150, 775, 860
    sub = orig[y0:y1, x0:x1]
    ms = np.zeros((1920, 1080), bool)
    ms[y0:y1, x0:x1] = ((255 - sub.min(2)) > 12) | ((sub.max(2) - sub.min(2)) > 12)
    ms &= ~line
    ms = ndi.binary_opening(ms, iterations=2)
    ms = ndi.binary_closing(ms, iterations=3)
    # where the bird's wing and tail cross the line, the line runs behind them: bridge it there
    ms |= line & ndi.binary_closing(ms, iterations=9)
    ms = ndi.binary_fill_holes(ms)
    lab, n = ndi.label(ms)
    sizes = np.bincount(lab.ravel()); sizes[0] = 0
    ms = np.isin(lab, np.where(sizes > 600)[0])
    ramp = np.clip((775 - xx) / 70.0, 0, 1)
    ys_, xs_ = np.where(ms)
    x0, y0, x1, y1 = xs_.min() - 3, ys_.min() - 3, xs_.max() + 4, ys_.max() + 4
    al = cv2.GaussianBlur(ms.astype(np.float32), (0, 0), 1.0) * ramp
    save_rgba(orig[y0:y1, x0:x1], al[y0:y1, x0:x1], 'stork.png')
    GEOM['stork'] = to_css_box([x0, y0, x1, y1])
    A = paint_out(A, ndi.binary_dilation(ms, iterations=8) & (xx < 712), 10, 2.0)
    keep = line & ~ndi.binary_dilation(ms, iterations=2)
    kf = feather(keep, .8)
    A = A * (1 - kf) + orig * kf
    save(A, 'stork_bg.jpg')
    Image.fromarray(np.clip(A, 0, 255).astype(np.uint8)).resize((540, 960)).save('/tmp/claude-0/s/108346672882/scratchpad/t/stork_bg_prev.png')
    print('stork done', GEOM['stork'])

GEOM = json.loads(json.dumps(GEOM, default=float))
gp = os.path.join(OUT, 'geom.json')
if ONLY and os.path.exists(gp):                # partial build: keep what the other parts wrote
    old = json.load(open(gp)); old.update(GEOM); GEOM = old
json.dump(GEOM, open(gp, 'w'), indent=1)
with open(os.path.join(OUT, 'geom.js'), 'w') as f:
    f.write('window.GEOM = ' + json.dumps(GEOM) + ';\n')
