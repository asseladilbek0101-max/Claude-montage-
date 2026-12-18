"""Build the frame-size layers for one card.
Usage: python3 prep.py <card> [--debug]
Writes build/<card>/: orig.png (finished card, 1080x1920), clean.png (same picture with the text
removed), assets.npz (per-item text masks, mover regions, layout) and, with --debug, overlay.png.
"""
import sys, os, json
import cv2, numpy as np
from cards import CARDS

FW, FH = 1080, 1920


def text_mask(img, kind, rect, method, thr, excl=(), grow=31, paper_only=True, tol=9, allstrokes=None):
    """Return the band to swap for this text piece: the letters plus their soft shadow/glow,
    limited to paper-coloured pixels so nearby decorations are never touched."""
    x0, y0, x1, y1 = rect
    pad = grow + 10
    X0, Y0, X1, Y1 = max(0, x0 - pad), max(0, y0 - pad), min(img.shape[1], x1 + pad), min(img.shape[0], y1 + pad)
    crop = img[Y0:Y1, X0:X1]
    g = cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY)
    k = 31 if kind in ('name', 'title', 'pop') else 19
    ker = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))
    d = cv2.morphologyEx(g, cv2.MORPH_CLOSE, ker).astype(np.int32) - g.astype(np.int32)
    if method == 'red':
        b, gg, r = [crop[..., i].astype(np.int32) for i in range(3)]
        red = r - (gg + b) // 2
        m = ((d > 14) & (red > thr)) | (d > 70)
    else:
        m = d > thr
    m = m.astype(np.uint8)
    keep = np.zeros_like(m)
    keep[y0 - Y0:y1 - Y0, x0 - X0:x1 - X0] = 1
    exm = np.zeros_like(m)
    for ex in excl:
        ex0, ey0, ex1, ey1 = ex
        exm[max(0, ey0 - Y0):max(0, ey1 - Y0), max(0, ex0 - X0):max(0, ex1 - X0)] = 1
    m &= keep & (1 - exm)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
    small = np.where(st[:, cv2.CC_STAT_AREA] < 6)[0]
    m[np.isin(lab, small)] = 0
    if allstrokes is None:            # first pass: just the letters
        full = np.zeros(img.shape[:2], np.uint8)
        full[Y0:Y1, X0:X1] = m
        return full
    other = allstrokes[Y0:Y1, X0:X1] | m
    core = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    band = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (grow, grow)))
    band &= cv2.dilate(keep, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (grow, grow))) & (1 - exm)
    if paper_only:
        lab_ = cv2.cvtColor(crop, cv2.COLOR_BGR2LAB).astype(np.float32)
        ref = (band > 0) & ~(cv2.dilate(m, np.ones((11, 11), np.uint8)) > 0)
        if ref.sum() > 30:
            ab = np.median(lab_[..., 1:][ref], axis=0)
            dist = np.linalg.norm(lab_[..., 1:] - ab, axis=-1)
            paper = (dist < tol).astype(np.uint8)
            paper = cv2.morphologyEx(paper, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
            # decorations = non-paper pixels that are not the letters; keep the band 12 px clear of them
            deco = (1 - paper) & (1 - cv2.dilate(other, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))))
            deco = cv2.morphologyEx(deco, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
            band &= (1 - cv2.dilate(deco, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25)))) | core
    band |= core & (1 - exm)
    full = np.zeros(img.shape[:2], np.uint8)
    full[Y0:Y1, X0:X1] = band
    fcore = np.zeros(img.shape[:2], np.uint8)
    fcore[Y0:Y1, X0:X1] = core & (1 - exm)
    return fcore, full


def region_mask(shape, mv, s, ox, oy):
    m = np.zeros(shape, np.uint8)
    if 'poly' in mv:
        pts = np.array([[x * s + ox, y * s + oy] for x, y in mv['poly']], np.int32)
        cv2.fillPoly(m, [pts], 255, cv2.LINE_AA)
    else:
        cx, cy, rx, ry = mv['ell']
        cv2.ellipse(m, (int(cx * s + ox), int(cy * s + oy)), (int(rx * s), int(ry * s)), 0, 0, 360, 255, -1, cv2.LINE_AA)
    f = max(3, int(mv.get('feather', 30) * s))
    m = cv2.erode(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (f, f)))
    m = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), f / 2.2)
    return m


def place(img, s, border):
    h, w = img.shape[:2]
    Ws, Hs = round(w * s), round(h * s)
    im = cv2.resize(img, (Ws, Hs), interpolation=cv2.INTER_LANCZOS4 if img.ndim == 3 else cv2.INTER_LINEAR)
    oy = (FH - Hs) // 2
    ox = (FW - Ws) // 2
    if oy > 0 or FH - Hs - oy > 0:
        t, b = max(0, oy), max(0, FH - Hs - oy)
        im = cv2.copyMakeBorder(im, t, b, 0, 0, border, value=0)
    elif oy < 0:
        im = im[-oy:-oy + FH]
    if ox < 0:
        im = im[:, -ox:-ox + FW]
    elif ox > 0 or FW - Ws - ox > 0:
        im = cv2.copyMakeBorder(im, 0, 0, max(0, ox), max(0, FW - Ws - ox), border, value=0)
    assert im.shape[:2] == (FH, FW), im.shape
    return im, ox, oy


def sharpen(img, amt=.45, sig=1.0):
    b = cv2.GaussianBlur(img, (0, 0), sig)
    return cv2.addWeighted(img, 1 + amt, b, -amt, 0)


def main(name, debug=False):
    C = CARDS[name]
    src = cv2.imread(f'src/{name}.png')
    out = f'build/{name}'
    os.makedirs(out, exist_ok=True)
    def grow_of(it):
        if 'grow' in it[5]:
            return it[5]['grow']
        if it[5].get('fill') == 'telea':
            return 9
        return C.get('grow', 45) + (6 if it[0] in ('name', 'title') else 0)
    allst = np.zeros(src.shape[:2], np.uint8)
    for it in C['items']:
        if it[5].get('fill') == 'telea':      # letters on felt labels must not shield the label from the paper bands
            continue
        allst |= text_mask(src, it[0], it[1:5], C['mask'], it[5].get('thr', C['thr']), it[5].get('excl', ()))
    cb = [text_mask(src, it[0], it[1:5], C['mask'], it[5].get('thr', C['thr']), it[5].get('excl', ()), grow_of(it),
                    it[5].get('fill') != 'telea', C.get('paper_tol', 9), allst) for it in C['items']]
    cores = [c for c, _ in cb]
    bands = [b_ for _, b_ in cb]
    union = np.zeros(src.shape[:2], np.uint8)
    tmask = np.zeros(src.shape[:2], np.uint8)
    for it, m in zip(C['items'], bands):
        union |= m
        if it[5].get('fill') == 'telea':
            tmask |= m
    srcf = src.astype(np.float32)
    # the card without its text: fill every band from the paper around it, then smooth away fill streaks
    tel1 = cv2.inpaint(src, tmask * 255, 5, cv2.INPAINT_TELEA) if tmask.any() else src
    pmask = union & (1 - tmask)
    tel = cv2.inpaint(tel1, pmask * 255, 9, cv2.INPAINT_TELEA).astype(np.float32)
    sm = cv2.GaussianBlur(tel, (0, 0), 5)
    fill = np.where(tmask[..., None] > 0, tel1.astype(np.float32), sm)
    # paper grain, matched to open paper away from the text
    ring = (cv2.dilate(union, np.ones((61, 61), np.uint8)) > 0) & ~(cv2.dilate(union, np.ones((21, 21), np.uint8)) > 0)
    hf = srcf - cv2.GaussianBlur(srcf, (0, 0), 1.3)
    mid = cv2.GaussianBlur(srcf, (0, 0), 1.3) - cv2.GaussianBlur(srcf, (0, 0), 5)
    rng = np.random.default_rng(1)
    for band, sig_n, k in ((hf, .7, .85), (mid, 2.0, .6)):
        sd = np.median(np.abs(band[ring] - np.median(band[ring], 0)), 0) * 1.48 if ring.sum() > 100 else np.array([2, 2, 2], np.float32)
        nz = cv2.GaussianBlur(rng.standard_normal(src.shape[:2]).astype(np.float32), (0, 0), sig_n)
        fill += (nz / nz.std())[..., None] * sd[None, None, :] * k
    a = cv2.GaussianBlur(union.astype(np.float32), (0, 0), 2.5)[..., None]
    clean = np.clip(srcf * (1 - a) + fill * a, 0, 255).astype(np.uint8)
    # soft partition of the swapped area between the pieces: each pixel belongs mostly to the nearest letters
    wts = []
    for c, b_ in zip(cores, bands):
        dist = cv2.distanceTransform((1 - c).astype(np.uint8), cv2.DIST_L2, 5)
        wts.append(np.exp(-dist / 7.0) * cv2.GaussianBlur(b_.astype(np.float32), (0, 0), 2.5))
    tot = np.maximum(sum(wts), 1e-6)
    cover = np.clip(cv2.GaussianBlur(union.astype(np.float32), (0, 0), 2.5), 0, 1)
    masks = [w_ / tot * cover for w_ in wts]

    s = C['scale']
    orig_f, ox, oy = place(sharpen(src), s, cv2.BORDER_REFLECT)
    clean_f, _, _ = place(sharpen(clean), s, cv2.BORDER_REFLECT)
    cv2.imwrite(f'{out}/orig.png', orig_f)
    cv2.imwrite(f'{out}/clean.png', clean_f)

    items = []
    arrays = {}
    for i, (it, m) in enumerate(zip(C['items'], masks)):
        mf, _, _ = place(m.astype(np.float32), s, cv2.BORDER_CONSTANT)
        ys, xs = np.where(mf > .004)
        if len(xs) == 0:
            print('WARNING empty item', i, it)
            continue
        bx0, by0, bx1, by1 = xs.min() - 2, ys.min() - 2, xs.max() + 3, ys.max() + 3
        arrays[f'm{i}'] = mf[by0:by1, bx0:bx1].astype(np.float16)
        cf, _, _ = place(cores[i].astype(np.float32), s, cv2.BORDER_CONSTANT)
        arrays[f'c{i}'] = np.clip(cv2.GaussianBlur(cf, (0, 0), 1.0), 0, 1)[by0:by1, bx0:bx1].astype(np.float16)
        opts = {k: v for k, v in it[5].items() if k != 'excl'}
        items.append(dict(i=i, kind=it[0], box=[int(bx0), int(by0), int(bx1), int(by1)], **opts))
    movers = []
    for j, mv in enumerate(C['movers']):
        rm = region_mask((FH, FW), mv, s, ox, oy)
        ys, xs = np.where(rm > .003)
        bx0, by0, bx1, by1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
        arrays[f'r{j}'] = rm[by0:by1, bx0:bx1].astype(np.float16)
        d = {k: v for k, v in mv.items() if k not in ('poly', 'ell', 'feather')}
        if 'pivot' in d:
            d['pivot'] = [d['pivot'][0] * s + ox, d['pivot'][1] * s + oy]
        for k in ('ax', 'ay'):
            if k in d:
                d[k] = d[k] * s
        movers.append(dict(j=j, box=[int(bx0), int(by0), int(bx1), int(by1)], **d))
    h, w = src.shape[:2]
    layout = dict(s=s, ox=ox, oy=oy, card=None)
    np.savez_compressed(f'{out}/assets.npz', **arrays)
    with open(f'{out}/layout.json', 'w') as f:
        json.dump(dict(items=items, movers=movers, layout=layout), f, indent=1)
    print(name, 'items', len(items), 'movers', len(movers), 'offset', ox, oy)

    if debug:
        vis = orig_f.copy()
        cols = [(0, 0, 255), (255, 0, 160), (0, 150, 255), (200, 0, 0)]
        for k, it in enumerate(items):
            x0, y0, x1, y1 = it['box']
            m = arrays[f'm{it["i"]}'].astype(np.float32)
            c = np.array(cols[k % 4], np.float32)
            sub = vis[y0:y1, x0:x1].astype(np.float32)
            vis[y0:y1, x0:x1] = (sub * (1 - .6 * m[..., None]) + c * .6 * m[..., None]).astype(np.uint8)
            cv2.putText(vis, str(it['i']), (x1 + 4, (y0 + y1) // 2 + 6), cv2.FONT_HERSHEY_SIMPLEX, .6, cols[k % 4], 2, cv2.LINE_AA)
        for mv in movers:
            x0, y0, x1, y1 = mv['box']
            r = arrays[f'r{mv["j"]}'].astype(np.float32)
            sub = vis[y0:y1, x0:x1].astype(np.float32)
            vis[y0:y1, x0:x1] = (sub * (1 - .35 * r[..., None]) + np.array([0, 200, 0], np.float32) * .35 * r[..., None]).astype(np.uint8)
            if 'pivot' in mv:
                cv2.circle(vis, tuple(int(v) for v in mv['pivot']), 8, (0, 120, 0), -1)
        cv2.imwrite(f'{out}/overlay.png', vis)


if __name__ == '__main__':
    main(sys.argv[1], '--debug' in sys.argv)
