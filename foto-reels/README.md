# Animated Reels from photo invitations

Turns a finished photo invitation (one PNG) into a 15–16 s animated video:
the card appears, every line of text writes itself in, decorations sway, sparkles drift,
a light sweep runs over the name, and at the end the card lifts to make room for
«Видео шақырту · 2 000 ₸ / Тапсырыс: WhatsApp · @nazik.shakyru».

| Card | Source | Style | Phone theme |
|---|---|---|---|
| Нұрила · мерей той | `src/nurila.png` | elegant, E♭ | gold |
| Жазира · мерей той | `src/zhazira.png` | elegant, C | sage |
| Майра · мерей той | `src/maira.png` | elegant, A | pink |
| Аслан · қырқынан шығару | `src/aslan.png` | lullaby, G | sage |
| Асия · қырқынан шығару | `src/asiya.png` | lullaby, F | pink |
| Әлихан · 1 жас тұсау кесер | `src/alikhan.png` | lullaby, D | blue |

Source pictures are the user's own designs and are not committed (`src/` and `build/` are ignored).
Finished videos are in `out/`: `<Name>.mp4` (full screen) and `<Name>-telefonda.mp4` (phone mock-up),
1080×1920, 30 fps, H.264 Main 4.0, AAC 192k, about 14–16 s, ending with the caption
«Видео шақырту · 2 000 ₸ / Тапсырыс: WhatsApp · @nazik.shakyru».

## How it works

- `cards.py`: per card, the reveal order of the text pieces (boxes in source pixels and how each one
  appears), the decorations that move (rotate / bob / breathe, done by warping the picture, so nothing
  is cut out), sparkle types, colours and the music key.
- `prep.py <card> [--debug]`: finds the letters in each box, widens them into a band that also covers
  their soft shadow (paper-coloured pixels only, kept clear of decorations), and paints the card again
  without the text (`clean.png`). Each text piece gets a soft share of the band, so the pieces add up
  exactly to the finished card. `--debug` writes `overlay.png` with the pieces and movers marked.
- `render.py <card> video out.mp4 music.wav`: draws every frame with numpy/OpenCV and pipes it to ffmpeg
  (1080×1920, 30 fps). `preview t1 t2 …` writes a strip of frames; `timeline` writes the timing for music.
- `music.py <card> out.wav`: original music written note by note (music box + harp lullaby, or piano +
  strings), with the final tonic chord landing when the caption appears.
- `make.sh`: runs everything for all cards and puts each video into the phone mock-up
  (`../phone-mockup/make.sh`).
