// node layers.js -> phone.png, dot.png, title.png, geometry.json
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + __dirname + '/layers.html'); await p.waitForTimeout(500);
  const r = await p.evaluate(() => build());
  const save = (n, d) => fs.writeFileSync(__dirname + '/' + n, Buffer.from(d.split(',')[1], 'base64'));
  save('phone.png', r.phone.png); save('dot.png', r.dot); save('title.png', r.title);
  const { png, ...geo } = r.phone; fs.writeFileSync(__dirname + '/geometry.json', JSON.stringify(geo)); console.log(JSON.stringify(geo));
  await b.close();
})();
