"""Original music-box lullaby for the invitation (38 s, 80 BPM, F major).
Usage: python3 music.py out.wav
Bars are 3 s long; scene changes (9 s, 21 s, 30 s) fall on bar lines and get a glockenspiel sparkle.
"""
import sys, wave
import numpy as np

SR = 44100
DUR = 38.0
BEAT = 0.75            # 80 BPM
BAR = 4 * BEAT         # 3 s
N = int(SR * DUR)
rng = np.random.default_rng(1021)

def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12)

NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def m(name):
    """'Bb5' -> midi"""
    n = NOTE[name[0]]; i = 1
    if name[i] == 'b': n -= 1; i += 1
    elif name[i] == '#': n += 1; i += 1
    return 12 * (int(name[i:]) + 1) + n

L = np.zeros(N); Rr = np.zeros(N)

def add(sig, t0, pan=0.0):
    i0 = int(t0 * SR)
    if i0 >= N: return
    sig = sig[: N - i0]
    gl, gr = np.sqrt(0.5 * (1 - pan)), np.sqrt(0.5 * (1 + pan))
    L[i0:i0 + len(sig)] += sig * gl
    Rr[i0:i0 + len(sig)] += sig * gr

def tvec(d):
    return np.arange(int(d * SR)) / SR

def musicbox(f, amp, d=3.2):
    t = tvec(d)
    att = np.minimum(1, t / 0.003)
    y = (np.sin(2 * np.pi * f * t) * np.exp(-t / 1.3)
         + 0.32 * np.sin(2 * np.pi * 2.0 * f * t) * np.exp(-t / 0.45)
         + 0.12 * np.sin(2 * np.pi * 4.16 * f * t) * np.exp(-t / 0.12)
         + 0.05 * np.sin(2 * np.pi * 6.9 * f * t) * np.exp(-t / 0.05))
    return amp * att * y

def harp(f, amp, d=2.4):
    t = tvec(d)
    att = np.minimum(1, t / 0.006)
    y = (np.sin(2 * np.pi * f * t) + 0.18 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / 0.3)
         + 0.06 * np.sin(2 * np.pi * 3 * f * t) * np.exp(-t / 0.15))
    return amp * att * y * np.exp(-t / 0.9)

def bass(f, amp, d=3.2):
    t = tvec(d)
    att = np.minimum(1, t / 0.02)
    y = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t)
    return amp * att * y * np.exp(-t / 1.6)

def pad(freqs, amp, d):
    t = tvec(d)
    env = np.minimum(1, t / 0.9) * np.minimum(1, (d - t) / 0.9)
    y = np.zeros_like(t)
    for f in freqs:
        for det in (-0.0018, 0.0, 0.0021):
            ph = rng.uniform(0, 6.28)
            y += np.sin(2 * np.pi * f * (1 + det) * t + ph) + 0.15 * np.sin(4 * np.pi * f * (1 + det) * t + ph)
    y *= 1 + 0.08 * np.sin(2 * np.pi * 0.35 * t)
    return amp * env * y / (3 * len(freqs))

# --- harmony: 13 bars (last one is the 2 s tail) ---
CHORDS = ['F', 'Bb', 'F', 'C', 'F', 'Dm', 'Bb', 'C', 'F', 'Am', 'Bb', 'C', 'F']
TONES = {
    'F': ['F3', 'C4', 'F4', 'A4', 'C5'], 'Bb': ['Bb2', 'F3', 'Bb3', 'D4', 'F4'],
    'C': ['C3', 'G3', 'C4', 'E4', 'G4'], 'Dm': ['D3', 'A3', 'D4', 'F4', 'A4'],
    'Am': ['A2', 'E3', 'A3', 'C4', 'E4'],
}
for b, ch in enumerate(CHORDS):
    t0 = b * BAR
    tones = [mtof(m(x)) for x in TONES[ch]]
    last = b == len(CHORDS) - 1
    # bass
    add(bass(tones[0] / 2 if tones[0] > 150 else tones[0], 0.20, 3.4), t0)
    # pad
    add(pad(tones[1:4], 0.10, BAR + 0.6 if not last else 2.2), t0, 0.0)
    # harp arpeggio (eighths): 1 5 8 10 12 10 8 5
    if not last:
        seq = [0, 1, 2, 3, 4, 3, 2, 1]
        for k, idx in enumerate(seq):
            add(harp(tones[idx] * (2 if idx < 2 else 1), 0.11 if k else 0.14), t0 + k * BEAT / 2, -0.35 + 0.1 * (k % 3))
    else:
        for k, idx in enumerate([0, 1, 2, 3, 4]):
            add(harp(tones[idx] * 2, 0.12, 3.0), t0 + k * 0.07, -0.3 + 0.15 * k)

# --- melody (music box), starts in bar 2 ---
MEL = [
    # bar 2 Bb
    ('F5', 1), ('Bb5', 1), ('D6', 1.5), ('C6', .5),
    # bar 3 F
    ('A5', 2), ('C6', 1), ('F6', 1),
    # bar 4 C
    ('E6', 1.5), ('D6', .5), ('C6', 1), ('G5', 1),
    # bar 5 F
    ('A5', 3), (None, 1),
    # bar 6 Dm
    ('F6', 1), ('E6', .5), ('D6', .5), ('A5', 1), ('D6', 1),
    # bar 7 Bb
    ('D6', 1.5), ('C6', .5), ('Bb5', 1), ('F5', 1),
    # bar 8 C
    ('G5', 1), ('C6', 1), ('E6', 1), ('G6', 1),
    # bar 9 F
    ('F6', 2), ('C6', 1), ('A5', 1),
    # bar 10 Am
    ('C6', 1), ('E6', 1), ('A6', 1.5), ('G6', .5),
    # bar 11 Bb
    ('F6', 1), ('D6', 1), ('Bb5', 1), ('D6', 1),
    # bar 12 C
    ('C6', 1), ('D6', .5), ('E6', .5), ('G6', 1), ('E6', 1),
    # bar 13 F (tail)
    ('F6', 2),
]
t = BAR
for name, beats in MEL:
    if name:
        f = mtof(m(name))
        add(musicbox(f, 0.30), t, 0.2)
        add(musicbox(f / 2, 0.07), t + 0.004, -0.2)   # soft lower octave for warmth
    t += beats * BEAT

# --- glockenspiel sparkles at scene changes and when the name is written ---
def gliss(t0, notes, amp=0.07, step=0.055):
    for k, n in enumerate(notes):
        add(musicbox(mtof(m(n)), amp * (1 - k * 0.04), 1.6), t0 + k * step, -0.6 + 1.2 * k / len(notes))

gliss(2.85, ['C6', 'F6', 'A6', 'C7', 'F7'], 0.06, 0.08)
gliss(8.75, ['F6', 'A6', 'C7', 'D7', 'F7', 'A7'])
gliss(20.75, ['F6', 'A6', 'C7', 'D7', 'F7', 'A7'])
gliss(29.75, ['F6', 'A6', 'C7', 'D7', 'F7', 'A7'])
gliss(36.0, ['A6', 'C7', 'F7', 'A7', 'C8'], 0.05, 0.09)

# --- reverb (stereo convolution with decaying noise) ---
def reverb_ir(seed):
    r = np.random.default_rng(seed)
    t = tvec(2.6)
    ir = r.standard_normal(len(t)) * np.exp(-t / 0.55)
    k = 6
    ir = np.convolve(ir, np.ones(k) / k, mode='same')   # darken
    ir[: int(0.012 * SR)] = 0                         # pre-delay
    return ir / np.sqrt(np.sum(ir ** 2))

def fftconv(x, h):
    n = len(x) + len(h) - 1
    nf = 1 << (n - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(x, nf) * np.fft.rfft(h, nf), nf)[: len(x)]

wetL = fftconv(L, reverb_ir(1)); wetR = fftconv(Rr, reverb_ir(2))
outL = L + 0.32 * wetL; outR = Rr + 0.32 * wetR

t = np.arange(N) / SR
fade = np.minimum(1, t / 0.25) * np.clip((DUR - t) / 1.4, 0, 1)
out = np.stack([outL * fade, outR * fade], axis=1)
out = np.tanh(out / np.max(np.abs(out)) * 1.1) / np.tanh(1.1) * 0.89

with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'music.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((out * 32767).astype('<i2').tobytes())
print('ok', DUR, 's')
