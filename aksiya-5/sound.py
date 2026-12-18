"""Original music for the promo Reel, written note by note and timed to timeline.js.
Usage: python3 sound.py out.wav
Bright piano piece in F major, 98 bpm, 6 bars (I V vi IV V I); bells and music-box notes mark the moments
when the discount, each new price and each free place appear. Instruments come from ../foto-reels/music.py.
"""
import os, sys, json, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'foto-reels'))
from music import SR, Mix, piano, bell, bass, pad, musicbox, ir, fftconv, mtof, step_to_midi, key_root, tv  # noqa: E402

TL = json.loads(open(os.path.join(HERE, 'timeline.js')).read().split('=', 1)[1].strip().rstrip(';'))
S, B, T = TL['S'], TL['B'], TL['T']
tb = lambda k: S + B * k

PROG = [0, 4, 5, 3, 4, 0]
MEL = [[(4, 1), (5, .5), (4, .5), (2, 1), (4, 1)],
       [(4, 1.5), (6, .5), (8, 1), (6, 1)],
       [(7, 1), (9, 1), (8, .5), (7, .5), (5, 1)],
       [(5, 1.5), (7, .5), (10, 1), (9, 1)],
       [(8, 1), (6, .5), (8, .5), (11, 1.5), (10, .5)],
       [(9, 1), (11, 1), (14, 2)]]


def swish(amp, d, rng):
    """Soft air sound: band-limited noise that swells and fades."""
    t = tv(d); n = rng.standard_normal(len(t))
    lo = np.convolve(n, np.ones(6) / 6, 'same'); band = lo - np.convolve(lo, np.ones(40) / 40, 'same')
    env = np.sin(np.pi * np.minimum(1, t / d)) ** 2
    return amp * band * env


def shaker(amp, rng):
    t = tv(.05); n = rng.standard_normal(len(t))
    return amp * (n - np.convolve(n, np.ones(4) / 4, 'same')) * np.exp(-t / .012)


def main(out):
    root = key_root('F')
    M = Mix(T); rng = M.rng
    bar = 4 * B
    for b, (deg, notes) in enumerate(zip(PROG, MEL)):
        t0 = tb(4 * b); last = b == len(PROG) - 1
        ch = [step_to_midi(root - 12, deg + i) for i in (0, 2, 4)]
        M.add(bass(mtof(step_to_midi(root - 24, deg)), .2, bar + (2 if last else 1)), t0)
        M.add(bass(mtof(step_to_midi(root - 24, deg + 4)), .1, bar), t0 + 2 * B)
        M.add(pad([mtof(m + 12) for m in ch], .07, bar + (2.4 if last else .5), rng), t0)
        fig = [0, 4, 7, 9, 7, 4, 2, 4] if not last else [0, 4, 7, 9, 11, 14]
        for k, i in enumerate(fig):
            M.add(piano(mtof(step_to_midi(root - 12, deg + i)), .08 if k else .1), t0 + k * (B / 2 if not last else .09), -.3 + .1 * (k % 4))
        tt = t0
        for st, d in notes:
            fr = mtof(step_to_midi(root, st))
            M.add(piano(fr, .19, 3.4), tt, .15); M.add(bell(fr * 2, .028), tt + .003, -.15)
            tt += d * B
        if 1 <= b <= 4:                       # light shaker on the off-beats while the prices come in
            for k in range(8):
                M.add(shaker(.05 if k % 2 else .025, rng), t0 + k * B / 2, .35 if k % 2 else -.35)

    def chime(t0, steps, amp, gap):
        for k, st in enumerate(steps):
            M.add(bell(mtof(step_to_midi(root, st)), amp * (1 - k * .05), 2.4), t0 + k * gap, -.6 + 1.2 * k / max(1, len(steps) - 1))

    ev = TL['ev']
    M.add(swish(.05, .45, rng), tb(ev['big']) - .4)
    chime(tb(ev['big']), [14, 16, 18, 21], .055, .06)
    for i, k in enumerate(ev['card']):
        M.add(swish(.03, .4, rng), tb(k) - .15, .4)
        t_new = tb(k + 1.5)
        M.add(bell(mtof(step_to_midi(root, (14, 16, 18)[i])), .07, 2.6), t_new, .25 * (i - 1))
        M.add(musicbox(mtof(step_to_midi(root, (21, 23, 25)[i])), .05, 1.6), t_new + .01, -.25 * (i - 1))
    for j, st in enumerate((14, 15, 16, 18, 21)):
        M.add(musicbox(mtof(step_to_midi(root, st)), .12, 2), tb(ev['slot'] + .5 * j), -.4 + .2 * j)
    chime(tb(ev['cta']) + .05, [21, 23, 25, 28], .04, .06)

    L, R = M.L, M.R
    L = L + .24 * fftconv(L, ir(1)); R = R + .24 * fftconv(R, ir(2))
    n = int(T * SR); L, R = L[:n], R[:n]
    fade = np.ones(n); k = int(.6 * SR); fade[-k:] = np.linspace(1, 0, k) ** 1.5
    fi = int(.05 * SR); fade[:fi] *= np.linspace(0, 1, fi)
    L *= fade; R *= fade
    peak = max(np.abs(L).max(), np.abs(R).max()); L, R = L / peak * .8, R / peak * .8
    with wave.open(out, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.stack([L, R], 1) * 32767).astype(np.int16).tobytes())
    print('F major', f'{60 / B:.0f} bpm', len(PROG), 'bars', f'{T:.2f}s ->', out)


if __name__ == '__main__':
    main(sys.argv[1])
