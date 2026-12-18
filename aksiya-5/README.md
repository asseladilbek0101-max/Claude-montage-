# Promo: −30% for the first 5 clients

An Instagram promo for @nazik.shakyru in the style of the earlier price card (cream, gold frame, sage text).
Prices for the first 5 clients: Фото 1 000 → 700 ₸, Видео 2 000 → 1 400 ₸, Сайт 3 500 → 2 500 ₸. No end date.

| File | What |
|---|---|
| `out/Aksiya-alghashqy-5-adamgha.mp4` | Reel, 15 s, 1080×1920, 30 fps, H.264 Main 4.0, AAC 192k, with music |
| `out/Aksiya-stories.png` | Story picture, 2160×3840, «Тек 5 орын» |
| `out/Aksiya-stories-qaldy-N.png` | The same picture with «Қалды N орын» (N = 4…1); taken places show a tick |

## How it works

- `page.html`: one page for both. `setT(t)` draws the frame at time `t`: logo, ribbon, headline,
  the −30% pops with a light sweep, each card slides in, the old price is struck out and the new one pops,
  the five envelopes pop one by one, then the order button. Gold dust and sparkles are drawn on canvases.
  `?left=N` sets the number of free places; `?pad=` the top margin.
- `timeline.js`: event times in beats (98 bpm), shared by the page and the music.
- `sound.py out.wav`: original music, written note by note (F major piano, bells and music-box notes on the
  moments when the prices and places appear). It uses the instruments from `../foto-reels/music.py`.
- `render.js`: `still out.png [left]`, `frames dir t…`, `video out.mp4 sound.wav` (Playwright frames piped to ffmpeg).

```
python3 sound.py build/sound.wav
node render.js video out/Aksiya-alghashqy-5-adamgha.mp4 build/sound.wav
node render.js still out/Aksiya-stories.png 5
for n in 4 3 2 1; do node render.js still out/Aksiya-stories-qaldy-$n.png $n; done
```

Fonts (Cormorant Garamond, Inter) load from Google Fonts.
