// Usage: node render.js out.mp4
// Renders every frame of index.html in headless Chromium (720x1280 CSS px at 1.5x = 1080x1920)
// and pipes the screenshots to ffmpeg. The video has no audio track.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
(async () => {
  const out = process.argv[2] || 'Talgat-Karina-uilenu-toi.mp4';
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1.5 });
  p.on('pageerror', e => console.error('pageerror', e.message));
  await p.goto('file://' + path.resolve(__dirname, 'index.html'));
  await p.waitForFunction(() => window.READY === true, null, { timeout: 120000 });
  const { DUR, FPS } = await p.evaluate(() => ({ DUR: window.DUR, FPS: window.FPS }));
  const N = Math.round(DUR * FPS);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-r', String(FPS),
    '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let i = 0; i < N; i++) {
    await p.evaluate(i => window.renderFrame(i), i);
    const buf = await p.screenshot({ type: 'jpeg', quality: 95 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 90 === 0) console.log(`frame ${i}/${N}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  ff.stdin.end();
  const code = await new Promise(r => ff.on('close', r));
  await b.close();
  console.log('done', out, 'ffmpeg exit', code, `${((Date.now() - t0) / 1000).toFixed(0)}s`);
})();
