# Айлин · 1 жас — видео-шақыру

Дайын видео: `Aylin-1-jas-shakyru.mp4` (38 сек, 1080×1920, 30 fps, музыкасымен).

Суреттердің бәрі (гүлдер, көбелектер, шарлар, тәж, таспа) және музыка кодпен жасалған. Басқа видеодан ештеңе алынған жоқ.

## Мәтінді өзгерту
`invite.js` файлының басындағы `CFG` бөлімін түзетіңіз (аты, күні, сағаты, мекенжайы, мәтіндер).

## Қайта жасау
```bash
python3 music.py music.wav               # музыка (numpy)
node render.js master.mp4 music.wav      # видео (Playwright + ffmpeg)
ffmpeg -i master.mp4 -c:v libx264 -preset slow -crf 22 -c:a copy -movflags +faststart Aylin-1-jas-shakyru.mp4
```
`index.html` файлын браузерде ашсаңыз, анимацияны тікелей көре аласыз.
`node snap.js out.png 5 15 25` бірнеше кадрды бір суретке шығарады.

Қаріптер: Google Fonts (SIL Open Font License) — Great Vibes, Lobster, Pacifico, Cormorant Infant, Playfair Display.
