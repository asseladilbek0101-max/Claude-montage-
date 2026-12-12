# Phone mock-up for Reels

Puts an invitation video inside a drawn phone frame on a background, with the Instagram handle on top.
The screen shows a status bar and a moving progress bar with the elapsed time.

- `layers.html` / `layers.js`: draws `phone.png` (frame with a transparent video window), `dot.png` and `title.png`.
- `make.sh input.mp4 output.mp4`: composes everything (phone slides and fades in, title fades in).
- Background: `bg-clean.png` (1080×1920), not committed. The current one was made from a user-supplied
  Pinterest pattern with the Pinterest label patched out (the pattern repeats every 1082 px vertically).

Output: `Aylin-telefonda.mp4` (38 s, 1080×1920, H.264 Main 4.0).
