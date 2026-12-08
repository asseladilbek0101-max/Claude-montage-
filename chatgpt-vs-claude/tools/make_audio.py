"""Synthesise the background music and the comic sound effects (no samples used).

Writes public/audio/music.wav and public/audio/sfx/*.wav.
"""
import os
import wave

import numpy as np
from scipy.signal import butter, lfilter

SR = 44100
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "audio")
rng = np.random.default_rng(7)


def write(path, x):
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1:
        x = np.stack([x, x], axis=1)
    peak = np.max(np.abs(x)) or 1.0
    x = x / peak * 0.89
    data = (x * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(data.tobytes())


def t_(d):
    return np.arange(int(d * SR)) / SR


def env_exp(n, tau):
    return np.exp(-np.arange(n) / SR / tau)


def bp(x, lo, hi, order=2):
    b, a = butter(order, [lo / (SR / 2), hi / (SR / 2)], btype="band")
    return lfilter(b, a, x)


def lp(x, f, order=2):
    b, a = butter(order, f / (SR / 2), btype="low")
    return lfilter(b, a, x)


def hp(x, f, order=2):
    b, a = butter(order, f / (SR / 2), btype="high")
    return lfilter(b, a, x)


def note(name):
    names = {"C": 0, "C#": 1, "Db": 1, "D": 2, "D#": 3, "Eb": 3, "E": 4, "F": 5, "F#": 6,
             "Gb": 6, "G": 7, "G#": 8, "Ab": 8, "A": 9, "A#": 10, "Bb": 10, "B": 11}
    p, o = name[:-1], int(name[-1])
    midi = 12 * (o + 1) + names[p]
    return 440.0 * 2 ** ((midi - 69) / 12)


# ---------------------------------------------------------------- instruments
def kick():
    t = t_(0.42)
    f = 50 + 110 * np.exp(-t / 0.035)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) * np.exp(-t / 0.16)
    x[:200] += rng.standard_normal(200) * np.linspace(0.5, 0, 200)
    return np.tanh(1.8 * x)


def clap():
    n = int(0.25 * SR)
    x = np.zeros(n)
    noise = bp(rng.standard_normal(n), 900, 2600)
    for k, off in enumerate([0, 0.011, 0.022]):
        s = int(off * SR)
        x[s:] += noise[: n - s] * env_exp(n - s, 0.008 if k < 2 else 0.07)
    return x * 0.9


def hat(open_=False):
    n = int((0.3 if open_ else 0.06) * SR)
    x = hp(rng.standard_normal(n), 7000) * env_exp(n, 0.09 if open_ else 0.014)
    return x * 0.5


def bass_note(f, d):
    t = t_(d)
    saw = 2 * ((t * f) % 1.0) - 1
    sq = np.sign(np.sin(2 * np.pi * f * t)) * 0.3
    x = lp(saw + sq, 700) + 0.6 * np.sin(2 * np.pi * f * t)
    e = np.minimum(1, t / 0.005) * np.exp(-t / 0.22)
    return x * e


def pluck(f, d, bright=0.5):
    """Karplus-Strong string (ukulele-like)."""
    n = int(d * SR)
    N = int(SR / f)
    exc = np.zeros(n)
    burst = rng.uniform(-1, 1, N)
    burst = lp(burst, 2500 + 4000 * bright, 1)
    exc[:N] = burst
    a = np.zeros(N + 2); a[0] = 1; a[N] = -0.497; a[N + 1] = -0.497
    y = lfilter([1.0], a, exc)
    return y * np.minimum(1, np.arange(n) / 60)


def glock(f, d=0.9):
    t = t_(d)
    x = (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t / 0.08)
         + 0.15 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t / 0.04))
    return x * np.exp(-t / 0.35) * np.minimum(1, t / 0.002)


def crash():
    n = int(1.8 * SR)
    return hp(rng.standard_normal(n), 4500) * env_exp(n, 0.5) * 0.6


# ---------------------------------------------------------------- music
def music(bars=36, bpm=120):
    beat = 60 / bpm
    bar = 4 * beat
    total = int((bars * bar + 3) * SR)
    L = np.zeros(total); R = np.zeros(total)

    def add(x, at, gl=1.0, gr=1.0):
        s = int(at * SR)
        e = min(total, s + len(x))
        if s >= total:
            return
        L[s:e] += x[: e - s] * gl
        R[s:e] += x[: e - s] * gr

    prog = [("F", ["F3", "A3", "C4", "F4"], "F2"),
            ("C", ["E3", "G3", "C4", "E4"], "C2"),
            ("Dm", ["D3", "F3", "A3", "D4"], "D2"),
            ("Bb", ["D3", "F3", "Bb3", "D4"], "Bb1")]
    K, C, H, HO = kick(), clap(), hat(), hat(True)
    melody = [(0, "C6"), (0.5, "A5"), (1, "F5"), (2, "G5"), (2.5, "A5"), (3.5, "C6"),
              (4, "D6"), (5, "C6"), (5.5, "A5"), (6, "G5"), (7, "F5")]
    add(crash(), 0.0, 0.8, 0.8)
    for b in range(bars):
        t0 = b * bar
        _, chord, root = prog[b % 4]
        last = b == bars - 1
        # drums
        for k in (0, 2, 2.75) if b % 2 else (0, 1.75, 2):
            add(K, t0 + k * beat, 0.9, 0.9)
        for k in (1, 3):
            add(C, t0 + k * beat, 0.55, 0.7)
        for k in range(8):
            sw = 0.02 if k % 2 else 0
            add(H, t0 + (k * 0.5 + sw) * beat, 0.14, 0.24)
        add(HO, t0 + 3.5 * beat, 0.12, 0.18)
        if b % 8 == 7:  # small fill
            for k in (3, 3.25, 3.5, 3.75):
                add(C * 0.5, t0 + k * beat, 0.4, 0.4)
        # bass: root / octave bounce
        fr = note(root)
        for k in range(8):
            f = fr * (2 if k % 4 == 3 else 1)
            add(bass_note(f, beat * 0.45) * 0.55, t0 + k * 0.5 * beat)
        # ukulele strums
        for pos, down in ((0, True), (1.5, False), (2, True), (2.5, False), (3.5, False)):
            notes = chord if down else chord[::-1]
            for i, nm in enumerate(notes):
                add(pluck(note(nm), 1.2, 0.6 if down else 0.4) * (0.32 if down else 0.22),
                    t0 + pos * beat + i * 0.012, 0.75, 0.45)
        # glockenspiel motif on alternating 4-bar phrases
        if (b // 4) % 2 == 1:
            half = (b % 2) * 4
            for pos, nm in melody:
                if half <= pos < half + 4:
                    add(glock(note(nm)) * 0.18, t0 + (pos - half) * beat, 0.35, 0.65)
        if last:
            add(crash(), t0 + bar, 0.7, 0.7)
    mix = np.stack([L, R], axis=1)
    mix = np.tanh(mix * 0.9)
    return mix


# ---------------------------------------------------------------- sound effects
def sfx():
    out = {}
    # whoosh: band-passed noise sweeping up then down
    n = int(0.5 * SR)
    noise = rng.standard_normal(n)
    t = np.arange(n) / n
    chunks = []
    for i in range(0, n, 512):
        fc = 400 + 3200 * np.sin(np.pi * (i / n)) ** 1.5
        seg = bp(noise[i:i + 512 + 256], fc * 0.6, min(fc * 1.6, 18000))[:512]
        chunks.append(seg)
    w = np.concatenate(chunks)[:n] * np.sin(np.pi * t) ** 2
    out["whoosh"] = w
    out["whoosh_short"] = w[::2][: int(0.25 * SR)] * np.hanning(int(0.25 * SR))
    # pop
    tt = t_(0.12)
    f = 500 + 900 * np.exp(-tt / 0.03)
    out["pop"] = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / 0.035)
    # boom / slam
    tt = t_(0.9)
    f = 38 + 70 * np.exp(-tt / 0.08)
    b = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / 0.3)
    b[: int(0.04 * SR)] += lp(rng.standard_normal(int(0.04 * SR)), 3000) * np.linspace(1, 0, int(0.04 * SR))
    out["boom"] = np.tanh(2.5 * b) + 0.4 * crash()[: len(b)]
    # ding (bell)
    tt = t_(1.2)
    out["ding"] = sum(a * np.sin(2 * np.pi * 1318.5 * r * tt) * np.exp(-tt / d)
                      for a, r, d in ((1, 1, 0.6), (0.5, 2.0, 0.3), (0.3, 3.0, 0.15), (0.2, 4.2, 0.08)))
    # error buzzer (two pulses)
    tt = t_(0.22)
    pulse = (np.sign(np.sin(2 * np.pi * 150 * tt)) + np.sign(np.sin(2 * np.pi * 157 * tt))) * 0.4
    pulse = lp(pulse, 2500) * np.minimum(1, (0.22 - tt) / 0.02)
    out["buzz"] = np.concatenate([pulse, np.zeros(int(0.06 * SR)), pulse])
    # clock tick-tock (6 ticks)
    tick = hp(rng.standard_normal(int(0.03 * SR)), 2000) * env_exp(int(0.03 * SR), 0.004)
    tock = bp(rng.standard_normal(int(0.03 * SR)), 600, 1800) * env_exp(int(0.03 * SR), 0.005)
    tk = np.zeros(int(3.0 * SR))
    for i in range(6):
        s = int(i * 0.5 * SR)
        x = tick if i % 2 == 0 else tock
        tk[s:s + len(x)] += x
    out["ticktock"] = tk
    # sparkle: fast arpeggio
    sp = np.zeros(int(0.7 * SR))
    for i, nm in enumerate(["C6", "E6", "G6", "C7", "E7"]):
        g = glock(note(nm), 0.5)
        s = int(i * 0.045 * SR)
        sp[s:s + len(g)] += g[: len(sp) - s] * 0.5
    out["sparkle"] = sp
    # stamp: thud + slap
    tt = t_(0.35)
    th = np.sin(2 * np.pi * np.cumsum(60 + 80 * np.exp(-tt / 0.02)) / SR) * np.exp(-tt / 0.09)
    th[: int(0.02 * SR)] += bp(rng.standard_normal(int(0.02 * SR)), 800, 5000) * 0.8
    out["stamp"] = np.tanh(2 * th)
    # confetti: pop + crackle
    cf = np.zeros(int(0.9 * SR))
    cf[: len(out["pop"])] += out["pop"]
    for i in range(40):
        s = int(rng.uniform(0.03, 0.75) * SR)
        cl = hp(rng.standard_normal(300), 3000) * env_exp(300, 0.002) * rng.uniform(0.1, 0.4)
        cf[s:s + 300] += cl
    out["confetti"] = cf
    # typing: quick key clicks
    ty = np.zeros(int(1.0 * SR))
    for i in range(9):
        s = int((i * 0.105 + rng.uniform(0, 0.02)) * SR)
        k = bp(rng.standard_normal(500), 1500, 6000) * env_exp(500, 0.003)
        ty[s:s + 500] += k * rng.uniform(0.6, 1)
    out["typing"] = ty
    # page flips (calendar)
    pf = np.zeros(int(1.2 * SR))
    for i in range(4):
        s = int(i * 0.28 * SR)
        m = int(0.12 * SR)
        x = bp(rng.standard_normal(m), 1500, 7000) * np.sin(np.linspace(0, np.pi, m)) ** 2
        pf[s:s + m] += x * 0.7
    out["pageflip"] = pf
    # mouse click
    mc = np.zeros(int(0.1 * SR))
    for s in (0, int(0.045 * SR)):
        mc[s:s + 200] += bp(rng.standard_normal(200), 2000, 8000) * env_exp(200, 0.001)
    out["click"] = mc
    # boing (jump)
    tt = t_(0.5)
    f = 260 + 140 * np.sin(2 * np.pi * 12 * tt) * np.exp(-tt / 0.2) + 200 * tt
    out["boing"] = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / 0.18)
    # riser
    tt = t_(0.8)
    out["riser"] = bp(rng.standard_normal(len(tt)), 2000, 9000) * (tt / 0.8) ** 2
    return out


if __name__ == "__main__":
    os.makedirs(os.path.join(OUT, "sfx"), exist_ok=True)
    write(os.path.join(OUT, "music.wav"), music())
    for name, x in sfx().items():
        write(os.path.join(OUT, "sfx", name + ".wav"), x)
    print("ok")
