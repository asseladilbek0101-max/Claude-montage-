"""Align the known script to a voiceover file and write src/timeline.json.

Usage: python3 -I tools/align.py <voice audio> [--model large-v3-turbo]

Whisper gives rough word times for the Kazakh speech; the script text is
matched to them character by character (after transliteration), so the
subtitles always show the script's exact spelling while following the audio.
"""
import argparse, difflib, json, os, re, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

TR = {
    "а": "a", "ә": "a", "б": "b", "в": "v", "г": "g", "ғ": "g", "д": "d", "е": "e",
    "ё": "e", "ж": "zh", "з": "z", "и": "i", "й": "i", "к": "k", "қ": "k", "л": "l",
    "м": "m", "н": "n", "ң": "n", "о": "o", "ө": "o", "п": "p", "р": "r", "с": "s",
    "т": "t", "у": "u", "ұ": "u", "ү": "u", "ф": "f", "х": "h", "һ": "h", "ц": "ts",
    "ч": "ch", "ш": "sh", "щ": "sh", "ъ": "", "ы": "y", "і": "i", "ь": "", "э": "e",
    "ю": "iu", "я": "ia",
}
PHONETIC = [("chatgpt", "chatzhipiti"), ("claude", "klod"), ("gpt", "zhipiti")]


def norm(s: str) -> str:
    s = s.lower()
    for a, b in PHONETIC:
        s = s.replace(a, b)
    s = "".join(TR.get(c, c) for c in s)
    return re.sub(r"[^a-z0-9]", "", s)


def display(w: str) -> str:
    # Subtitles keep ? and ! but drop commas and full stops.
    return w.rstrip(",.;:")


def load_audio(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", "16000",
                          "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)


def chunk_sentence(words):
    """Split one sentence into subtitle lines of 2-3 words, keeping lines short."""
    n = len(words)
    if n <= 3:
        return [list(range(n))]
    INF = float("inf")
    best = [INF] * (n + 1)
    prev = [0] * (n + 1)
    best[0] = 0
    for i in range(1, n + 1):
        for size in (2, 3):
            j = i - size
            if j < 0 or best[j] == INF:
                continue
            chars = sum(len(words[k].rstrip(",.")) for k in range(j, i)) + size - 1
            cost = max(0, chars - 18) ** 2 * 4 + (0.6 if size == 2 else 0) + chars * 0.01
            # keep clauses together: no comma inside a line, prefer a break after one
            cost += sum(10 for k in range(j, i - 1) if words[k].endswith(","))
            if best[j] + cost < best[i]:
                best[i] = best[j] + cost
                prev[i] = j
    out, i = [], n
    while i > 0:
        out.append(list(range(prev[i], i)))
        i = prev[i]
    return out[::-1]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("audio")
    ap.add_argument("--model", default="large-v3-turbo")
    ap.add_argument("--whisper-dir", default=os.environ.get("WHISPER_DIR", "/tmp/whisper-models"))
    ap.add_argument("--out", default=os.path.join(ROOT, "src", "timeline.json"))
    ap.add_argument("--voice-src", default=None, help="path under public/ used by the video, e.g. audio/voice.wav")
    args = ap.parse_args()

    script = json.load(open(os.path.join(HERE, "script.json"), encoding="utf-8"))
    marked = script["sentences"]  # " | " marks a subtitle line break
    sentences = [" ".join(s.replace("|", " ").split()) for s in marked]
    words = []  # (sentence index, raw word)
    manual = {}  # sentence index -> list of line sizes
    for si, s in enumerate(marked):
        for w in s.replace("|", " ").split():
            words.append((si, w))
        if "|" in s:
            manual[si] = [len(part.split()) for part in s.split("|")]

    audio = load_audio(args.audio)
    duration = len(audio) / 16000.0

    from faster_whisper import WhisperModel
    model = WhisperModel(args.model, device="cpu", compute_type="int8", download_root=args.whisper_dir)
    prompt = " ".join(sentences)
    segs, _ = model.transcribe(audio, language="kk", beam_size=5, word_timestamps=True,
                               initial_prompt=prompt[:400], vad_filter=False,
                               condition_on_previous_text=False)
    rec = []
    for seg in segs:
        for w in seg.words or []:
            rec.append((w.start, w.end, w.word.strip()))
    print("recognised:", " ".join(r[2] for r in rec), file=sys.stderr)

    # Character strings with ownership / timing.
    S, s_owner = [], []
    for wi, (_, w) in enumerate(words):
        for c in norm(w):
            S.append(c); s_owner.append(wi)
    T, t_time = [], []
    for st, en, txt in rec:
        cs = norm(txt)
        for k, c in enumerate(cs):
            T.append(c); t_time.append(st + (en - st) * (k + 0.5) / len(cs))
    sm = difflib.SequenceMatcher(None, "".join(S), "".join(T), autojunk=False)
    char_time = [None] * len(S)
    for a, b, size in sm.get_matching_blocks():
        for k in range(size):
            char_time[a + k] = t_time[b + k]

    n = len(words)
    starts, ends = [None] * n, [None] * n
    pos = 0
    for wi, (_, w) in enumerate(words):
        L = len(norm(w))
        idx = list(range(pos, pos + L)); pos += L
        matched = [(k - idx[0], char_time[k]) for k in idx if char_time[k] is not None]
        if len(matched) >= max(1, L // 3):
            # per-char speed from the matched chars, extrapolated to the word edges
            if len(matched) >= 2 and matched[-1][0] > matched[0][0]:
                cd = (matched[-1][1] - matched[0][1]) / (matched[-1][0] - matched[0][0])
                cd = min(max(cd, 0.04), 0.15)
            else:
                cd = 0.075
            starts[wi] = matched[0][1] - (matched[0][0] + 0.5) * cd
            ends[wi] = matched[-1][1] + (L - 1 - matched[-1][0] + 0.5) * cd

    # Interpolate words without a reliable match between known neighbours.
    known = [i for i in range(n) if starts[i] is not None]
    if not known:
        sys.exit("alignment failed: no words matched")
    for i in range(n):
        if starts[i] is not None:
            continue
        lo = max([k for k in known if k < i], default=None)
        hi = min([k for k in known if k > i], default=None)
        t0 = ends[lo] if lo is not None else 0.0
        t1 = starts[hi] if hi is not None else duration
        span = list(range((lo + 1) if lo is not None else 0, hi if hi is not None else n))
        lens = [max(1, len(norm(words[k][1]))) for k in span]
        tot = sum(lens); acc = 0
        for k, ln in zip(span, lens):
            starts[k] = t0 + (t1 - t0) * acc / tot
            acc += ln
            ends[k] = t0 + (t1 - t0) * acc / tot
            known.append(k)
        known.sort()

    # Monotonic, non-overlapping, clamped.
    for i in range(n):
        starts[i] = max(0.0, starts[i])
        if i:
            starts[i] = max(starts[i], ends[i - 1] - 0.02)
        ends[i] = max(ends[i], starts[i] + 0.12)
        ends[i] = min(ends[i], duration)

    # Snap word boundaries to real pauses in the audio (whisper drifts ~0.3 s at pauses).
    sil = []
    probe = subprocess.run(["ffmpeg", "-v", "info", "-i", args.audio, "-af", "silencedetect=n=-38dB:d=0.16",
                            "-f", "null", "-"], capture_output=True, text=True).stderr
    st = None
    for line in probe.splitlines():
        m = re.search(r"silence_start: ([0-9.]+)", line)
        if m:
            st = float(m.group(1))
        m = re.search(r"silence_end: ([0-9.]+)", line)
        if m and st is not None:
            sil.append((st, float(m.group(1)))); st = None
    for a, b in sil:
        mid = (a + b) / 2
        # boundary closest to this pause
        best, bi = 9e9, None
        for i in range(n - 1):
            d = abs((ends[i] + starts[i + 1]) / 2 - mid)
            if d < best:
                best, bi = d, i
        if bi is None or best > 0.45:
            continue
        i = bi
        if a > starts[i] + 0.12:
            ends[i] = min(ends[i], a)
        if b < ends[i + 1] - 0.08:
            starts[i + 1] = max(starts[i + 1], b)
    for i in range(1, n):
        starts[i] = max(starts[i], ends[i - 1] - 0.02)
        ends[i] = max(ends[i], starts[i] + 0.1)

    out_words = [{"text": display(w), "start": round(starts[i], 3), "end": round(ends[i], 3),
                  "sentence": si} for i, (si, w) in enumerate(words)]
    sent = []
    for si in range(len(sentences)):
        ids = [i for i in range(n) if words[i][0] == si]
        sent.append({"start": out_words[ids[0]]["start"], "end": out_words[ids[-1]]["end"],
                     "first": ids[0], "last": ids[-1]})
    chunks = []
    for si in range(len(sentences)):
        ids = [i for i in range(n) if words[i][0] == si]
        if si in manual:
            k = 0
            for size in manual[si]:
                chunks.append(ids[k:k + size]); k += size
            continue
        for grp in chunk_sentence([words[i][1] for i in ids]):
            chunks.append([ids[g] for g in grp])

    tl = {"duration": round(duration, 3), "words": out_words, "sentences": sent, "chunks": chunks,
          "voice": args.voice_src}
    with open(args.out, "w", encoding="utf-8") as f:
        json.dump(tl, f, ensure_ascii=False, indent=1)
    for s in sent:
        print(f"{s['start']:6.2f}-{s['end']:6.2f}  {sentences[sent.index(s)]}")
    print("lines:", " | ".join(" ".join(out_words[i]["text"] for i in c) for c in chunks))
    print("wrote", args.out, "duration", duration)


if __name__ == "__main__":
    main()
