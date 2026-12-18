"""Original background music for one invitation Reel, timed to its animation.
Usage: python3 music.py <card> out.wav      (reads build/<card>/timeline.json from render.py)
Styles: 'lullaby' (3/4 music box + harp, for baby celebrations) and 'elegant' (4/4 piano + strings, for мерей той).
Every piece is written here note by note; nothing is sampled.
"""
import sys, json, wave
import numpy as np
from cards import CARDS

SR = 44100
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
MAJOR = [0, 2, 4, 5, 7, 9, 11]
mtof = lambda m: 440.0 * 2 ** ((m - 69) / 12)


def key_root(k):
    n = NOTE[k[0]] + (1 if '#' in k else -1 if 'b' in k[1:] else 0)
    return 60 + n if n < 8 else 48 + n          # melody tonic between G#3 and G4


class Mix:
    def __init__(self, dur):
        self.N = int(SR * (dur + 3))
        self.L = np.zeros(self.N); self.R = np.zeros(self.N)
        self.rng = np.random.default_rng(3)

    def add(self, sig, t0, pan=0.0):
        i0 = int(t0 * SR)
        if i0 >= self.N or i0 < 0:
            return
        sig = sig[: self.N - i0]
        self.L[i0:i0 + len(sig)] += sig * np.sqrt(.5 * (1 - pan))
        self.R[i0:i0 + len(sig)] += sig * np.sqrt(.5 * (1 + pan))


tv = lambda d: np.arange(int(d * SR)) / SR


def musicbox(f, amp, d=3.0):
    t = tv(d); att = np.minimum(1, t / .003)
    y = (np.sin(2*np.pi*f*t)*np.exp(-t/1.2) + .3*np.sin(2*np.pi*2*f*t)*np.exp(-t/.4)
         + .1*np.sin(2*np.pi*4.16*f*t)*np.exp(-t/.11) + .04*np.sin(2*np.pi*6.9*f*t)*np.exp(-t/.05))
    return amp * att * y


def harp(f, amp, d=2.4):
    t = tv(d); att = np.minimum(1, t / .006)
    return amp * att * (np.sin(2*np.pi*f*t) + .18*np.sin(4*np.pi*f*t)*np.exp(-t/.3)) * np.exp(-t/.9)


def piano(f, amp, d=3.2):
    t = tv(d); att = np.minimum(1, t / .004)
    inh = 1.0004
    y = sum(a * np.sin(2*np.pi*f*k*inh**(k*k)*t) * np.exp(-t*(.9 + .55*k)) for k, a in ((1, 1), (2, .45), (3, .22), (4, .1), (5, .05)))
    return amp * att * y * (1 + .002 * np.sin(2*np.pi*5*t))


def bell(f, amp, d=3.5):
    t = tv(d); att = np.minimum(1, t / .002)
    y = np.sin(2*np.pi*f*t)*np.exp(-t/1.6) + .35*np.sin(2*np.pi*2.76*f*t)*np.exp(-t/.5) + .18*np.sin(2*np.pi*5.4*f*t)*np.exp(-t/.18)
    return amp * att * y


def bass(f, amp, d=2.6):
    t = tv(d)
    return amp * np.minimum(1, t / .02) * (np.sin(2*np.pi*f*t) + .25*np.sin(4*np.pi*f*t)) * np.exp(-t/1.5)


def pad(freqs, amp, d, rng):
    t = tv(d); env = np.minimum(1, t / .7) * np.minimum(1, np.maximum(d - t, 0) / .7); y = np.zeros_like(t)
    for f in freqs:
        for det in (-.0021, 0, .0024):
            ph = rng.uniform(0, 6.28)
            saw = sum(np.sin(2*np.pi*f*(1+det)*k*t + ph) / k for k in range(1, 6))
            y += saw
    # gentle low-pass by smoothing
    k = 12
    y = np.convolve(y, np.ones(k) / k, mode='same')
    return amp * env * y * (1 + .07*np.sin(2*np.pi*.25*t)) / (3*len(freqs))


def ir(seed, decay=.6, length=2.8):
    r = np.random.default_rng(seed); t = tv(length); h = r.standard_normal(len(t)) * np.exp(-t / decay)
    h = np.convolve(h, np.ones(8) / 8, mode='same'); h[: int(.015 * SR)] = 0
    return h / np.sqrt(np.sum(h ** 2))


def fftconv(x, h):
    n = len(x) + len(h) - 1; nf = 1 << (n - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(x, nf) * np.fft.rfft(h, nf), nf)[: len(x)]


# chord progressions as scale degrees (0 = I); one entry per bar
PROG = {
    'lullaby': [0, 5, 3, 4, 0, 3, 1, 4, 5, 3, 4, 0],
    'elegant': [0, 4, 5, 3, 1, 4, 0, 3, 5, 1, 4, 0],
}
# melodies as (scale step above the tonic, beats); 7 = the octave
MELODY = {
    ('lullaby', 'A'): [[(4, 1), (2, 1), (4, 1)], [(5, 1.5), (4, .5), (2, 1)], [(3, 1), (5, 1), (7, 1)], [(6, 2), (4, 1)],
                       [(4, 1), (7, 1), (9, 1)], [(8, 1.5), (7, .5), (5, 1)], [(3, 1), (5, 1), (8, 1)], [(7, 2), (6, 1)],
                       [(7, 1), (5, 1), (2, 1)], [(3, 1.5), (5, .5), (7, 1)], [(6, 1), (8, 1), (6, 1)], [(7, 3)]],
    ('lullaby', 'B'): [[(7, 1), (6, 1), (4, 1)], [(5, 2), (2, 1)], [(3, 1), (5, 1), (3, 1)], [(4, 3)],
                       [(2, 1), (4, 1), (7, 1)], [(5, 1.5), (7, .5), (5, 1)], [(8, 1), (7, 1), (5, 1)], [(6, 2), (4, 1)],
                       [(5, 1), (7, 1), (9, 1)], [(8, 1.5), (7, .5), (5, 1)], [(6, 1), (4, 1), (6, 1)], [(7, 3)]],
    ('elegant', 'A'): [[(4, 2), (2, 1), (4, 1)], [(6, 1.5), (5, .5), (4, 2)], [(2, 1), (5, 1), (7, 2)], [(5, 3), (3, 1)],
                       [(3, 1), (5, 1), (8, 2)], [(7, 1.5), (6, .5), (4, 2)], [(2, 1), (4, 1), (7, 1), (9, 1)], [(8, 2), (7, 1), (5, 1)],
                       [(7, 1.5), (5, .5), (2, 2)], [(3, 1), (5, 1), (8, 1), (7, 1)], [(6, 2), (8, 2)], [(7, 4)]],
    ('elegant', 'B'): [[(7, 2), (6, 1), (7, 1)], [(8, 2), (6, 2)], [(7, 1.5), (5, .5), (2, 2)], [(3, 2), (5, 2)],
                       [(8, 2), (7, 1), (5, 1)], [(6, 3), (4, 1)], [(4, 1), (7, 1), (9, 2)], [(10, 1.5), (9, .5), (7, 2)],
                       [(9, 2), (7, 1), (5, 1)], [(8, 1.5), (7, .5), (5, 2)], [(4, 1), (6, 1), (8, 2)], [(7, 4)]],
}
WHICH = {'nurila': 'A', 'zhazira': 'B', 'maira': 'A', 'aslan': 'A', 'asiya': 'B', 'alikhan': 'B'}


def compose(style, mel, n_pre):
    """Pick bars so the piece has n_pre bars and then lands on the final tonic bar."""
    P, Mm = PROG[style], MELODY[(style, mel)]
    idx = list(range(12))
    if n_pre >= 11:
        body = (idx[:11] * 3)[:n_pre]
    elif n_pre >= 7:
        body = idx[:n_pre - 3] + [8, 9, 10]
    elif n_pre >= 4:
        body = idx[:n_pre - 1] + [10]
    else:
        body = [0, 10][:n_pre]
    return [(P[i], Mm[i]) for i in body + [11]]


def step_to_midi(root, step):
    o, s = divmod(step, 7)
    return root + 12 * o + MAJOR[s]


def render(card, out):
    C = CARDS[card]
    tl = json.load(open(f'build/{card}/timeline.json'))
    T = tl['T']
    mu = C['music']
    style, key, seed = mu['style'], mu['key'], mu['seed']
    root = key_root(key)
    beats = 3 if style == 'lullaby' else 4
    bpm0 = mu.get('bpm', 92 if style == 'lullaby' else 78)
    start = .35
    # the final tonic bar lands exactly when the caption appears
    span = tl['t_cap'] - start
    n_pre = max(2, round(span / (beats * 60 / bpm0)))
    bar = span / n_pre
    beat = bar / beats
    bpm = 60 / beat
    bars = compose(style, WHICH[card], n_pre)
    M = Mix(T)
    rng = M.rng
    for b, (deg, notes) in enumerate(bars):
        t0 = start + b * bar
        if t0 > T:
            break
        last = b == len(bars) - 1
        ch = [step_to_midi(root - 12, deg + i) for i in (0, 2, 4)]
        f = [mtof(m) for m in ch]
        M.add(bass(mtof(step_to_midi(root - 24, deg)), .2, bar + 1), t0)
        M.add(pad([mtof(m + 12) for m in ch], .085, bar + (2.5 if last else .6), rng), t0)
        if style == 'lullaby':
            fig = [0, 2, 4, 7, 4, 2]
            for k, idx in enumerate(fig if not last else [0, 2, 4, 7, 9]):
                m = step_to_midi(root - 12, deg + idx)
                M.add(harp(mtof(m), .11 if k else .14), t0 + k * (beat / 2 if not last else .09), -.35 + .12 * (k % 3))
            for st, d in notes:
                fr = mtof(step_to_midi(root + 12, st))
                M.add(musicbox(fr, .26), t0, .2); M.add(musicbox(fr * 2, .045), t0 + .004, -.2)
                t0 += d * beat
        else:
            fig = [0, 4, 7, 9, 7, 4, 2, 4] if not last else [0, 4, 7, 9, 11, 14]
            for k, idx in enumerate(fig):
                m = step_to_midi(root - 12, deg + idx)
                M.add(piano(mtof(m), .085 if k else .11), t0 + k * (beat / 2 if not last else .1), -.3 + .1 * (k % 4))
            for st, d in notes:
                fr = mtof(step_to_midi(root, st))
                M.add(piano(fr, .2, 3.6), t0, .15); M.add(bell(fr * 2, .03), t0 + .003, -.15)
                t0 += d * beat

    def chime(t0, steps, amp=.05, gap=.07):
        for k, st in enumerate(steps):
            M.add(bell(mtof(step_to_midi(root, st)), amp * (1 - k * .05), 2.4), t0 + k * gap, -.6 + 1.2 * k / max(1, len(steps) - 1))
    if tl.get('name'):
        chime(tl['name'] - .1, [14, 16, 18, 21, 23], .045, .09)
    chime(tl['t_shine'] + .2, [21, 23, 25, 28], .035, .06)

    L, R = M.L, M.R
    wet = .22 if style == 'lullaby' else .26
    L = L + wet * fftconv(L, ir(1)); R = R + wet * fftconv(R, ir(2))
    n = int(T * SR)
    L, R = L[:n], R[:n]
    fade = np.ones(n); k = int(.6 * SR); fade[-k:] = np.linspace(1, 0, k) ** 1.5
    fi = int(.05 * SR); fade[:fi] *= np.linspace(0, 1, fi)
    L *= fade; R *= fade
    peak = max(np.abs(L).max(), np.abs(R).max())
    L, R = L / peak * .8, R / peak * .8
    data = (np.stack([L, R], 1) * 32767).astype(np.int16)
    with wave.open(out, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(data.tobytes())
    print(card, style, key, f'{bpm:.1f} bpm', len(bars), 'bars', f'{T:.2f}s ->', out)


if __name__ == '__main__':
    render(sys.argv[1], sys.argv[2])
