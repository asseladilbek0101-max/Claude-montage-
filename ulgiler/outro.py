# Short original outro for the closing price card.  python3 outro.py F out.wav  |  python3 outro.py G out.wav
import sys, wave
import numpy as np
SR = 44100; DUR = 5.0; N = int(SR * DUR)
rng = np.random.default_rng(7)
L = np.zeros(N); R = np.zeros(N)
def mtof(x): return 440 * 2 ** ((x - 69) / 12)
def m(name):
    n = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}[name[0]]; o = name[1:]
    if o[0] == 'b': n -= 1; o = o[1:]
    elif o[0] == '#': n += 1; o = o[1:]
    return 12 * (int(o) + 1) + n
def tv(d): return np.arange(int(d * SR)) / SR
def add(sig, t0, pan=0.0):
    i = int(t0 * SR); j = min(N, i + len(sig)); s = sig[: j - i]
    L[i:j] += s * np.sqrt((1 - pan) / 2); R[i:j] += s * np.sqrt((1 + pan) / 2)
def musicbox(f, a, d=3.0):
    t = tv(d); env = np.exp(-t * 2.2) * np.minimum(1, t / .004)
    return a * env * (np.sin(2*np.pi*f*t) + .32*np.sin(2*np.pi*f*2.01*t)*np.exp(-t*4) + .12*np.sin(2*np.pi*f*3.98*t)*np.exp(-t*7))
def harp(f, a, d=2.6):
    t = tv(d); env = np.exp(-t * 2.8) * np.minimum(1, t / .003)
    return a * env * (np.sin(2*np.pi*f*t) + .5*np.sin(4*np.pi*f*t)*np.exp(-t*3) + .2*np.sin(6*np.pi*f*t)*np.exp(-t*5))
def pad(fs, a, d):
    t = tv(d); env = np.minimum(1, t / .6) * np.clip((d - t) / 2.0, 0, 1); y = np.zeros_like(t)
    for f in fs:
        for det in (-.0018, 0, .002): y += np.sin(2*np.pi*f*(1+det)*t + rng.uniform(0, 6.28))
    return a * env * y / (3 * len(fs))
K = sys.argv[1] if len(sys.argv) > 1 else 'F'
if K == 'F':
    I, V, MOT, SPARK = ['F2', 'C3', 'F3', 'A3', 'C4', 'F4'], ['C3', 'G3', 'C4', 'E4'], [('C6', 0), ('A5', .45), ('C6', .9), ('F6', 1.35), ('E6', 2.25), ('F6', 2.7)], ['F6', 'A6', 'C7', 'F7', 'A7']
else:
    I, V, MOT, SPARK = ['G2', 'D3', 'G3', 'B3', 'D4', 'G4'], ['D3', 'A3', 'D4', 'F#4'], [('D6', 0), ('B5', .45), ('D6', .9), ('G6', 1.35), ('F#6', 2.25), ('G6', 2.7)], ['G6', 'B6', 'D7', 'G7', 'B7']
fI = [mtof(m(x)) for x in I]; fV = [mtof(m(x)) for x in V]
for k, n in enumerate(SPARK): add(musicbox(mtof(m(n)), .05 * (1 - k * .05), 1.6), .05 + k * .08, -.6 + 1.2 * k / len(SPARK))
add(pad(fI[2:5], .10, DUR), 0.0)
for k, f in enumerate(fI): add(harp(f * (2 if k < 2 else 1), .11), .1 + k * .09, -.4 + .16 * k)
for name, t0 in MOT:
    f = mtof(m(name)); add(musicbox(f, .28), .5 + t0, .2); add(musicbox(f / 2, .06), .504 + t0, -.2)
add(harp(fV[0], .12), 2.5, -.2); add(harp(fI[0] * 2, .14, 3.2), 3.2, 0)
for k, f in enumerate(fI[1:]): add(harp(f * 2, .1, 2.6), 3.2 + k * .07, -.3 + .15 * k)
def ir(seed):
    r = np.random.default_rng(seed); t = tv(2.6); h = r.standard_normal(len(t)) * np.exp(-t / .55)
    h = np.convolve(h, np.ones(6) / 6, mode='same'); h[: int(.012 * SR)] = 0; return h / np.sqrt(np.sum(h ** 2))
def conv(x, h):
    n = len(x) + len(h) - 1; nf = 1 << (n - 1).bit_length(); return np.fft.irfft(np.fft.rfft(x, nf) * np.fft.rfft(h, nf), nf)[: len(x)]
oL = L + .32 * conv(L, ir(1)); oR = R + .32 * conv(R, ir(2))
t = np.arange(N) / SR; fade = np.minimum(1, t / .05) * np.clip((DUR - t) / 1.8, 0, 1)
out = np.stack([oL * fade, oR * fade], 1); out = out / np.max(np.abs(out)) * .85
with wave.open(sys.argv[2] if len(sys.argv) > 2 else 'outro.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype('<i2').tobytes())
print('ok', K)
