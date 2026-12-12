# Алдияр · 1 жас тұсау кесер · video invitation (Kazakh)

Seven scenes over 54 s, built on the client's seven watercolour pictures (not committed: `src/`, `clean/`, `sprites.js`).

| Scene | Time | Picture | Text |
|---|---|---|---|
| 1 | 0–7 | "1" with lion, elephant, giraffe | АЛДИЯР · 1 ЖАС ТҰСАУ КЕСЕР |
| 2 | 7–16 | green wash, shoes, boy | Құрметті ағайын! … шақырамыз! |
| 3 | 16–24 | bunting, party animals | Той салтанаты: 27 шілде 2026, calendar, сағат 17:00 |
| 4 | 24–31 | clouds, deer, animals | Тойдың бағдарламасы: 17:00–18:00 фуршет, 18:00 шоу |
| 5 | 31–38 | round frame, car | Мекен-жайымыз: Sulu Tau Resort, Кайрат 1А/2 |
| 6 | 38–44 | sage arch, giraffe | Киім үлгісі: Бохо-сафари стилі (+ colour palette) |
| 7 | 44–54 | balloon, animals | Той иелері, Келіңіздер … |

Pipeline:

```
python3 clean_labels.py src clean   # remove the Pinterest overlay from the pictures
python3 layers.py                   # cut each picture into movable layers -> sprites.js
python3 music.py music.wav          # original D-major waltz, 54 s
node render.js master.mp4 music.wav
```

- Each picture was painted on white, so colour-to-alpha against white gives exact cut-outs; connected regions
  become separate layers (clouds/balloons float, animals pop up, the deer peeks in, the bunting sways).
- Fonts: Great Vibes with added Kazakh letters (`GreatVibesKZ.ttf`) and Cormorant SC 600 with lining
  figures (`CormorantSC-600-LF.ttf`, digits remapped to the font's own `.lf` glyphs).
- `snap.js out.png t1 t2 …` renders a contact sheet of single frames.
