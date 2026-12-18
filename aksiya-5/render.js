// node render.js still out.png [left]          story picture, 2160×3840 (left = free places, 0–5)
// node render.js frames dir t1 t2 ...           single frames for checking
// node render.js video out.mp4 sound.wav        the Reel, 1080×1920, 30 fps
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');

(async () => {
  const [mode, out, ...rest] = process.argv.slice(2);
  const left = mode === 'still' && rest[0] !== undefined ? rest[0] : '5';
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: mode === 'still' ? 2 : 1 });
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + path.join(__dirname, 'page.html') + '?left=' + left + '&pad=' + (mode === 'still' ? 236 : 200));
  const n = await p.evaluate(() => fontsReady());
  if (n < 5) throw new Error('fonts did not load: ' + n);
  await p.evaluate(() => init());
  const T = await p.evaluate(() => TL.T);
  if (mode === 'still') {
    await p.evaluate(T => setT(T - .6, true), T);
    await p.screenshot({ path: out });
  } else if (mode === 'frames') {
    fs.mkdirSync(out, { recursive: true });
    for (const t of rest) { await p.evaluate(t => setT(t), +t); await p.screenshot({ path: path.join(out, `f${t}.png`) }); }
  } else if (mode === 'video') {
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'png', '-i', '-', '-i', rest[0],
      '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'main', '-level', '4.0', '-crf', '18', '-pix_fmt', 'yuv420p',
      '-af', 'loudnorm=I=-16:TP=-1.5:LRA=7', '-ar', '44100', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const N = Math.round(T * 30);
    for (let i = 0; i < N; i++) {
      await p.evaluate(t => setT(t), i / 30);
      const buf = await p.screenshot({ type: 'png' });
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    }
    ff.stdin.end();
    await new Promise((r, j) => ff.on('close', c => c ? j(new Error('ffmpeg ' + c)) : r()));
  }
  await b.close();
  if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
  console.log(mode, out, 'ok');
})().catch(e => { console.error(e); process.exit(1); });
