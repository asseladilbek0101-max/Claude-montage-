// Usage: node render.js out.mp4 [music.wav]
// Renders every frame of index.html in headless Chromium and pipes them to ffmpeg.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
(async () => {
  const out = process.argv[2] || 'aylin-1-jas.mp4', audio = process.argv[3];
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', e => console.error('pageerror', e));
  await p.goto('file://' + path.resolve(__dirname, 'index.html') + '?render=1');
  await p.waitForFunction(() => window.READY === true, null, { timeout: 120000 });
  const { DUR, FPS } = await p.evaluate(() => ({ DUR: window.DUR, FPS: window.FPS }));
  const N = Math.round(DUR * FPS);
  const args = ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-'];
  if (audio) args.push('-i', audio);
  args.push('-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-r', String(FPS));
  if (audio) args.push('-af', 'loudnorm=I=-16:TP=-1.5:LRA=7', '-c:a', 'aac', '-b:a', '192k', '-ar', '44100', '-shortest');
  args.push('-movflags', '+faststart', out);
  const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let i = 0; i < N; i++) {
    const d = await p.evaluate(i => window.frameJPEG(i, 0.95), i);
    const buf = Buffer.from(d.slice(d.indexOf(',') + 1), 'base64');
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 150 === 0) console.log(`frame ${i}/${N}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  ff.stdin.end();
  const code = await new Promise(r => ff.on('close', r));
  await b.close();
  console.log('done', out, 'ffmpeg exit', code, `${((Date.now() - t0) / 1000).toFixed(0)}s`);
})();
