// Usage: node snap.js out.png t1 t2 ...  -> contact sheet of frames at given times
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const [out, ...ts] = process.argv.slice(2);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, 'index.html') + '?render=1');
  await p.waitForFunction(() => window.READY === true, null, { timeout: 120000 });
  const imgs = [];
  for (const t of ts) imgs.push(await p.evaluate(t => window.framePNG(+t), t));
  const html = `<body style="margin:0;display:flex;gap:6px;background:#333">${imgs.map((d, i) => `<div style="position:relative"><img src="${d}" style="width:360px;display:block"><span style="position:absolute;left:4px;top:4px;background:#000;color:#fff;font:14px monospace;padding:2px 4px">${ts[i]}s</span></div>`).join('')}</body>`;
  await p.setViewportSize({ width: ts.length * 366, height: 640 });
  await p.setContent(html); await p.waitForTimeout(300);
  await p.screenshot({ path: out });
  if (errs.length) console.log('ERRORS:\n' + errs.join('\n'));
  await b.close();
})();
