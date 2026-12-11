# Аслан · Бесік той — видео-шақыру

Дайын видео: `Aslan-besik-toi.mp4` (1080×1920) және `Aslan-besik-toi-720.mp4` (720×1280, телефонға ыңғайлы). Ұзақтығы 50 секунд, музыкасымен.

Көріністер: 1) Аслан · Бесік той 2) Құрметті қонақтар! 3) Шақыру мәтіні 4) Той салтанаты (24 қаңтар 2027, 14:00) 5) Мекен-жайы («Алтын жұлдыз» тойханасы) 6) Той иелері (Қанат – Гауһар).

Суреттердің бәрі (жалаушалар, эвкалипт, аюы бар әуе шары, шарлар, кубиктер, кемпірқосақ, сыйлық, күнтізбе) және музыка кодпен жасалған.

## Мәтінді өзгерту
`aslan.js` файлының басындағы `CFG` бөлімін түзетіңіз.

## Қаріптер
- Жазба қаріп: Great Vibes (SIL OFL). Оған қазақ әріптері Ә Ғ Қ Ң Ө Ұ Ү Һ қосылды: `fonts/add_kazakh_to_greatvibes.py` → `fonts/GreatVibesKZ.ttf`.
- Бас әріптер: Cormorant SC 600 (SIL OFL). Кубиктердегі әріптер: Alice (SIL OFL).

## Қайта жасау
```bash
python3 music.py music.wav
node render.js master.mp4 music.wav
ffmpeg -i master.mp4 -c:v libx264 -preset slow -profile:v main -crf 22 -c:a copy -movflags +faststart Aslan-besik-toi.mp4
```
