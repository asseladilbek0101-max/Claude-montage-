// node layers.js [theme] [m:ss]  -> phone-<theme>.png, dot-<theme>.png, title-<theme>.png
const { chromium } = require('playwright'); const fs = require('fs');
const theme = process.argv[2] || 'pink', dur = process.argv[3] || '0:38';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + __dirname + '/layers.html'); await p.waitForTimeout(500);
  const r = await p.evaluate(([t, d]) => build(t, d), [theme, dur]);
  const save = (n, d) => fs.writeFileSync(`${__dirname}/${n}-${theme}.png`, Buffer.from(d.split(',')[1], 'base64'));
  save('phone', r.phone.png); save('dot', r.dot); save('title', r.title);
  const { png, ...geo } = r.phone; console.log(theme, dur, JSON.stringify(geo));
  await b.close();
})();
