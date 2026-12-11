"""Original music-box lullaby in 3/4 for the besik-toi invitation (50 s, G major).
Usage: python3 music.py out.wav
One bar = 2 s (90 BPM, 3/4). Scene changes (8, 16, 26, 34, 42 s) fall on bar lines and get a soft chime.
"""
import sys, wave
import numpy as np

SR = 44100; DUR = 50.0; BEAT = 2 / 3; BAR = 3 * BEAT; N = int(SR * DUR)
rng = np.random.default_rng(124)
mtof = lambda m: 440.0 * 2 ** ((m - 69) / 12)
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def m(name):
    n = NOTE[name[0]]; i = 1
    if name[i] == 'b': n -= 1; i += 1
    elif name[i] == '#': n += 1; i += 1
    return 12 * (int(name[i:]) + 1) + n
L = np.zeros(N); Rr = np.zeros(N)
def add(sig, t0, pan=0.0):
    i0 = int(t0 * SR)
    if i0 >= N: return
    sig = sig[: N - i0]
    L[i0:i0 + len(sig)] += sig * np.sqrt(.5 * (1 - pan)); Rr[i0:i0 + len(sig)] += sig * np.sqrt(.5 * (1 + pan))
tv = lambda d: np.arange(int(d * SR)) / SR
def musicbox(f, amp, d=3.0):
    t = tv(d); att = np.minimum(1, t / 0.003)
    y = (np.sin(2*np.pi*f*t)*np.exp(-t/1.2) + .3*np.sin(2*np.pi*2*f*t)*np.exp(-t/.4)
         + .1*np.sin(2*np.pi*4.16*f*t)*np.exp(-t/.11) + .04*np.sin(2*np.pi*6.9*f*t)*np.exp(-t/.05))
    return amp * att * y
def harp(f, amp, d=2.2):
    t = tv(d); att = np.minimum(1, t / 0.006)
    return amp * att * (np.sin(2*np.pi*f*t) + .18*np.sin(4*np.pi*f*t)*np.exp(-t/.3)) * np.exp(-t/.85)
def bass(f, amp, d=2.6):
    t = tv(d); return amp * np.minimum(1, t/.02) * (np.sin(2*np.pi*f*t) + .25*np.sin(4*np.pi*f*t)) * np.exp(-t/1.4)
def pad(freqs, amp, d):
    t = tv(d); env = np.minimum(1, t/.8) * np.minimum(1, (d - t)/.8); y = np.zeros_like(t)
    for f in freqs:
        for det in (-.0018, 0, .002):
            ph = rng.uniform(0, 6.28); y += np.sin(2*np.pi*f*(1+det)*t + ph) + .15*np.sin(4*np.pi*f*(1+det)*t + ph)
    return amp * env * y * (1 + .08*np.sin(2*np.pi*.3*t)) / (3*len(freqs))

CH = ['G', 'Em', 'C', 'D',  'G', 'G', 'C', 'G', 'Em', 'Am', 'D', 'D',  'C', 'D', 'G', 'Em', 'C', 'D', 'G', 'G',  'Em', 'C', 'D', 'G', 'G']
TONES = {'G': ['G2', 'D3', 'G3', 'B3', 'D4'], 'Em': ['E2', 'B2', 'E3', 'G3', 'B3'], 'C': ['C3', 'G3', 'C4', 'E4', 'G4'],
         'D': ['D3', 'A3', 'D4', 'F#4', 'A4'], 'Am': ['A2', 'E3', 'A3', 'C4', 'E4']}
for b, ch in enumerate(CH):
    t0 = b * BAR; tones = [mtof(m(x)) for x in TONES[ch]]; last = b == len(CH) - 1
    add(bass(tones[0], .2), t0)
    add(pad(tones[1:4], .09, BAR + .5 if not last else 2.0), t0)
    if not last:
        for k, idx in enumerate([0, 1, 2, 3, 4, 3]):      # eighth-note arpeggio over 3 beats
            add(harp(tones[idx] * (2 if idx < 2 else 1), .12 if k else .15), t0 + k * BEAT / 2, -.35 + .12 * (k % 3))
    else:
        for k, idx in enumerate(range(5)): add(harp(tones[idx] * 2, .12, 3.0), t0 + k * .08, -.3 + .15 * k)

MEL = [  # (note, beats) from bar 5
    ('D5', 1), ('G5', 1), ('B5', 1),   ('A5', 2), ('G5', 1),   ('E5', 1), ('G5', 1), ('C6', 1),   ('B5', 3),
    ('B5', 1), ('E6', 1), ('D6', 1),   ('C6', 1.5), ('B5', .5), ('A5', 1),   ('F#5', 1), ('A5', 1), ('D6', 1),   ('C6', 2), ('A5', 1),
    ('G5', 1), ('E6', 1), ('D6', 1),   ('C6', 1), ('A5', 1), ('F#5', 1),   ('G5', 2), ('B5', 1),   ('E6', 2), ('D6', 1),
    ('C6', 1), ('E6', 1), ('G6', 1),   ('F#6', 1.5), ('E6', .5), ('D6', 1),   ('D6', 1), ('B5', 1), ('G5', 1),   ('B5', 3),
    ('G5', 1), ('B5', 1), ('E6', 1),   ('E6', 1.5), ('D6', .5), ('C6', 1),   ('A5', 1), ('D6', 1), ('F#6', 1),   ('G6', 3),
]
t = 4 * BAR
for name, beats in MEL:
    f = mtof(m(name)); add(musicbox(f, .30), t, .2); add(musicbox(f / 2, .06), t + .004, -.2); t += beats * BEAT

def chime(t0, notes, amp=.06, step=.06):
    for k, n in enumerate(notes): add(musicbox(mtof(m(n)), amp * (1 - k * .04), 1.6), t0 + k * step, -.6 + 1.2 * k / len(notes))
chime(1.0, ['D6', 'G6', 'B6', 'D7', 'G7'], .05, .09)
for tc in (8, 16, 26, 34, 42): chime(tc - .25, ['G6', 'B6', 'D7', 'E7', 'G7', 'B7'])

def ir(seed):
    r = np.random.default_rng(seed); t = tv(2.6); h = r.standard_normal(len(t)) * np.exp(-t / .55)
    h = np.convolve(h, np.ones(6) / 6, mode='same'); h[: int(.012 * SR)] = 0; return h / np.sqrt(np.sum(h ** 2))
def fftconv(x, h):
    n = len(x) + len(h) - 1; nf = 1 << (n - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(x, nf) * np.fft.rfft(h, nf), nf)[: len(x)]
oL = L + .32 * fftconv(L, ir(1)); oR = Rr + .32 * fftconv(Rr, ir(2))
tt = np.arange(N) / SR; fade = np.minimum(1, tt / .25) * np.clip((DUR - tt) / 1.6, 0, 1)
out = np.stack([oL * fade, oR * fade], 1); out = out / np.max(np.abs(out)) * .89
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'music.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype('<i2').tobytes())
print('ok', DUR)
