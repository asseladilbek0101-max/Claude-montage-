# Phone mock-up for Reels

Puts an invitation video inside a drawn phone frame on a background, with the Instagram handle on top.
The screen shows a status bar and a moving progress bar with the elapsed time.

- `layers.html` / `layers.js`: draws `phone-<theme>.png` (frame with a transparent video window), `dot-<theme>.png`
  and `title-<theme>.png`. Themes: `pink`, `blue` (colours of the bars, title, progress and shadow).
- `make.sh input.mp4 output.mp4 [pink|blue]`: draws the layers, then composes everything
  (phone slides and fades in, title fades in). The total time on the screen comes from the input.
- Backgrounds `bg-<theme>.png` (1080×1920) are user-supplied and not committed:
  - `bg-pink.png`: Pinterest tulip pattern with the Pinterest label patched out (the pattern repeats every 1082 px).
  - `bg-blue.png`: blue texture, 648×1920 scaled to 1080 wide and centre-cropped.

| Output | Input | Theme | Length |
|---|---|---|---|
| `Aylin-telefonda.mp4` | `../aylin-1-jas/master.mp4` | pink | 38 s |
| `Aslan-telefonda.mp4` | `../aslan-besik-toi/master.mp4` | blue | 50 s |

1080×1920, 30 fps, H.264 Main 4.0, AAC 192k.
