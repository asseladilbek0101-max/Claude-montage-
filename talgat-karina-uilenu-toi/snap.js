// Usage: node snap.js out_prefix t1 t2 ...   -> PNG stills at given times (1080x1920)
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const [prefix, ...ts] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: +(process.env.DSF || 1) });
  p.on('pageerror', e => console.error('pageerror', e.message));
  p.on('console', m => { if (m.type() === 'error') console.error('console', m.text()); });
  await p.goto('file://' + path.resolve(__dirname, 'index.html'));
  await p.waitForFunction(() => window.READY === true, null, { timeout: 60000 });
  for (const t of ts) {
    await p.evaluate(t => window.renderAt(t), +t);
    await p.screenshot({ path: `${prefix}_${t}.png` });
  }
  await b.close();
})();
