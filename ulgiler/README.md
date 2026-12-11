# Үлгілер: sample versions of the invitation videos

For the «Үлгілер» Instagram highlight and Reels. Each sample is the original invitation with a small
«ҮЛГІ · @nazik.shakyru» badge, then a 5-second closing card (Видео шақырту 2 000 ₸, Фото 1 000 ₸,
Сайт 3 500 ₸, Тапсырыс: Direct · WhatsApp) with a short original outro in the same key as the invite's music.

| File | Source | Length |
|---|---|---|
| `Ulgi-1-jas-Aylin.mp4` | `../aylin-1-jas/master.mp4` (F major) | 42.4 s |
| `Ulgi-Besik-toi-Aslan.mp4` | `../aslan-besik-toi/master.mp4` (G major) | 54.4 s |

1080×1920, 30 fps, H.264 Main 4.0, AAC 192k, −16 LUFS. Both stay under the 60-second story limit.

Rebuild:

```
node render.js            # badge.png + endcard.mp4 (from badge.html, endcard.html)
python3 outro.py F outro-F.wav && python3 outro.py G outro-G.wav
./make.sh
```

To change prices or wording, edit `endcard.html` and rerun all three steps.
