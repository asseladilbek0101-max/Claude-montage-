// node render.js  -> badge.png, endcard.mp4 (5 s, 30 fps, silent)
const { chromium } = require('playwright');
const { spawn } = require('child_process');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 300 } });
  await p.goto('file://' + __dirname + '/badge.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
  await (await p.$('#b')).screenshot({ path: __dirname + '/badge.png', omitBackground: true });
  const e = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await e.goto('file://' + __dirname + '/endcard.html'); await e.evaluate(() => document.fonts.ready); await e.waitForTimeout(600);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p', __dirname + '/endcard.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] });
  const FR = 150;
  for (let i = 0; i < FR; i++) {
    await e.evaluate(t => setT(t), i / 30);
    ff.stdin.write(await e.screenshot({ type: 'jpeg', quality: 95 }));
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  await b.close(); console.log('ok');
})();
