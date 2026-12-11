'use strict';
// =====================================================================
//  Айлин · 1 жас — видео-шақыру (1080x1920, 30 fps, 38 s)
//  Барлық сурет кодпен салынады: гүлдер, көбелектер, шарлар, жұлдызшалар.
//  Мәтінді өзгерту үшін тек CFG бөлімін түзетіңіз.
// =====================================================================
const CFG = {
  name: 'Айлин',
  s1: { top: 'Тойға шақыру', age: '1', ageWord: 'жас' },
  s2: {
    head: ['Құрметті ағайын-туыс,', 'құда-жекжат, дос-жаран!'],
    body: ['Сіздерді балапанымыз', 'Айлиннің 1 жасқа толуына', 'арналған салтанатты',
           'ақ дастарханымыздың', 'қадірлі қонағы болуға', 'шақырамыз!'],
  },
  s3: {
    head: 'Той салтанаты', year: 2026, month: 10, day: 21, monthName: 'Қазан',
    weekdays: ['Дс', 'Сс', 'Ср', 'Бс', 'Жм', 'Сн', 'Жс'],
    time: 'Сағат 13:00', addrHead: 'Мекенжайы:', addr: 'Өз шаңырағымызда',
  },
  s4: {
    head: ['Қуанышымызға', 'ортақ болыңыздар!'], body: 'Сіздерді асыға күтеміз!',
    sign1: 'Құрметпен,', sign2: 'Айлиннің ата-анасы',
  },
};

const W = 1080, H = 1920, FPS = 30, DUR = 38;
const COL = { deep: '#b0325f', head: ['#e2729a', '#c13d6c'], text: '#9c2f5b', soft: '#e88aab' };

// ---------- utils ----------
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let R = mulberry32(20261021);
const rnd = (a, b) => a + (b - a) * R();
const pick = arr => arr[Math.floor(R() * arr.length)];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
const E = {
  out: t => 1 - Math.pow(1 - t, 3),
  in: t => t * t * t,
  inOut: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  back: t => { const c1 = 1.55, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
};
function gauss() { let u = 0, v = 0; while (!u) u = R(); while (!v) v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }
function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; }
const prog = (t, t0, d) => clamp((t - t0) / d);

// ---------- watercolor paper ----------
function deform(pts, depth, variance) {
  for (let d = 0; d < depth; d++) {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      out.push(a);
      const len = Math.hypot(b.x - a.x, b.y - a.y), v = (a.v + b.v) / 2;
      out.push({ x: (a.x + b.x) / 2 + gauss() * len * v * variance, y: (a.y + b.y) / 2 + gauss() * len * v * variance, v: v * rnd(.85, 1.15) });
    }
    pts = out;
  }
  return pts;
}
function wcBlob(g, cx, cy, r, rgb, alpha, layers = 26) {
  let base = [];
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; base.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * rnd(.7, 1.2), v: rnd(.5, 1.4) }); }
  base = deform(base, 3, .32);
  for (let l = 0; l < layers; l++) {
    const p = deform(base, 3, .3);
    g.fillStyle = `rgba(${rgb},${alpha})`;
    g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)); g.closePath(); g.fill();
  }
}
function makePaper() {
  const c = mk(W, H), g = c.getContext('2d');
  const lg = g.createLinearGradient(0, 0, 0, H);
  lg.addColorStop(0, '#fff9fb'); lg.addColorStop(.45, '#fff2f6'); lg.addColorStop(1, '#fde4ed');
  g.fillStyle = lg; g.fillRect(0, 0, W, H);
  const tints = ['248,190,208', '240,180,204', '255,206,222', '250,200,214', '236,212,246', '250,208,196'];
  for (let i = 0; i < 14; i++) wcBlob(g, rnd(-80, W + 80), rnd(-80, H + 80), rnd(160, 360), pick(tints.slice(0, 4)), .009);
  for (let i = 0; i < 34; i++) {
    const x = rnd(-60, W + 60), y = rnd(-60, H + 60), r = rnd(90, 320), col = pick(tints);
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, `rgba(${col},${rnd(.035, .08)})`); rg.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  const id = g.getImageData(0, 0, W, H), d = id.data;
  for (let i = 0; i < d.length; i += 4) { const n = (R() - .5) * 9; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(id, 0, 0);
  return c;
}

// ---------- flower sprites ----------
const ROSE_COL = {
  rose:  ['#f29bb8', '#d65d88', '#fde3ec'],
  blush: ['#f8c4d4', '#e58fab', '#fff3f7'],
  peach: ['#f9c5ae', '#e28f74', '#fff1ea'],
  cream: ['#fde8ee', '#e8b0c1', '#ffffff'],
  deep:  ['#ec84a7', '#bf4673', '#fac9da'],
};
function drawPetal(g, a, r, spread, [base, dark, light]) {
  g.save(); g.rotate(a);
  const w = Math.min(r * Math.tan(spread / 2), r * .95);
  const p = new Path2D();
  p.moveTo(0, 0);
  p.bezierCurveTo(r * .25, -w * 1.0, r * .8, -w * 1.08, r * .97, -w * .38);
  p.bezierCurveTo(r * 1.04, -w * .14, r * 1.0, -w * .03, r * .95, 0);
  p.bezierCurveTo(r * 1.0, w * .03, r * 1.04, w * .14, r * .97, w * .38);
  p.bezierCurveTo(r * .8, w * 1.08, r * .25, w * 1.0, 0, 0);
  const gr = g.createLinearGradient(0, 0, r, 0);
  gr.addColorStop(0, dark); gr.addColorStop(.42, base); gr.addColorStop(.88, light); gr.addColorStop(1, base);
  g.globalAlpha = .93; g.fillStyle = gr; g.fill(p);
  g.globalAlpha = .32; g.strokeStyle = dark; g.lineWidth = 1.6; g.stroke(p);
  g.globalAlpha = .6; g.strokeStyle = '#ffffff'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(r * .83, -w * .62); g.quadraticCurveTo(r * 1.0, 0, r * .83, w * .62); g.stroke();
  g.restore();
}
function makeRose(col) {
  const S = 460, c = mk(S, S), g = c.getContext('2d');
  g.translate(S / 2, S / 2);
  const rg = g.createRadialGradient(0, 0, 40, 0, 0, 228);
  rg.addColorStop(0, hexA(col[0], .32)); rg.addColorStop(1, hexA(col[0], 0));
  g.fillStyle = rg; g.beginPath(); g.arc(0, 0, 228, 0, 7); g.fill();
  g.filter = 'blur(0.5px)';
  const layers = [[7, 200], [6, 168], [6, 136], [5, 104], [4, 74], [4, 50], [3, 30]];
  layers.forEach(([n, r], li) => {
    const off = R() * 6.28;
    if (li > 0) { // soft shadow ring under the next layer
      const sg = g.createRadialGradient(0, 0, r * .6, 0, 0, r * 1.15);
      sg.addColorStop(0, hexA(col[1], 0)); sg.addColorStop(.8, hexA(col[1], .16)); sg.addColorStop(1, hexA(col[1], 0));
      g.globalAlpha = 1; g.fillStyle = sg; g.beginPath(); g.arc(0, 0, r * 1.15, 0, 7); g.fill();
    }
    for (let k = 0; k < n; k++) drawPetal(g, off + k * Math.PI * 2 / n + rnd(-.2, .2), r * rnd(.9, 1.05), Math.PI * 2 / n * 1.3, col);
  });
  g.globalAlpha = .6; g.strokeStyle = col[1]; g.lineWidth = 3;
  for (let i = 0; i < 4; i++) { g.beginPath(); const s = rnd(0, 6); g.arc(rnd(-3, 3), rnd(-3, 3), 7 + i * 6, s, s + 3.6); g.stroke(); }
  return c;
}
function makeLeaf([c1, c2]) {
  const L = 240, Wd = 100, c = mk(L, Wd), g = c.getContext('2d');
  const p = new Path2D();
  p.moveTo(2, Wd / 2);
  p.bezierCurveTo(L * .3, Wd * .02, L * .72, Wd * .06, L - 2, Wd / 2);
  p.bezierCurveTo(L * .72, Wd * .94, L * .3, Wd * .98, 2, Wd / 2);
  const gr = g.createLinearGradient(0, 0, L, Wd);
  gr.addColorStop(0, c2); gr.addColorStop(.6, c1); gr.addColorStop(1, c2);
  g.globalAlpha = .9; g.fillStyle = gr; g.fill(p);
  g.globalAlpha = .55; g.strokeStyle = '#f1f7ea'; g.lineWidth = 2.5;
  g.beginPath(); g.moveTo(6, Wd / 2); g.quadraticCurveTo(L * .5, Wd * .47, L - 12, Wd / 2); g.stroke();
  g.lineWidth = 1.4;
  for (let i = 1; i < 6; i++) {
    const x = L * i / 6.6, k = 17 * (1 - i / 8);
    g.beginPath(); g.moveTo(x, Wd / 2); g.quadraticCurveTo(x + 10, Wd / 2 - k * .4, x + 24, Wd / 2 - k);
    g.moveTo(x, Wd / 2); g.quadraticCurveTo(x + 10, Wd / 2 + k * .4, x + 24, Wd / 2 + k); g.stroke();
  }
  return c;
}
function makeBlossom(petal, center) {
  const S = 150, c = mk(S, S), g = c.getContext('2d');
  g.translate(S / 2, S / 2);
  for (let i = 0; i < 5; i++) {
    g.save(); g.rotate(i * Math.PI * 2 / 5 + rnd(-.1, .1));
    const rg = g.createRadialGradient(0, 30, 4, 0, 34, 40);
    rg.addColorStop(0, center); rg.addColorStop(.5, petal); rg.addColorStop(1, '#ffffff');
    g.fillStyle = rg; g.globalAlpha = .95;
    g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-34, 22, -28, 70, -6, 66); g.quadraticCurveTo(0, 60, 6, 66); g.bezierCurveTo(28, 70, 34, 22, 0, 0); g.fill();
    g.globalAlpha = .3; g.strokeStyle = center; g.lineWidth = 1.2; g.stroke();
    g.restore();
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 9; i++) { const a = R() * 6.28, r = rnd(3, 11); g.fillStyle = pick(['#f3c35e', '#e9a94a', '#fbe08a']); g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, rnd(2.2, 3.6), 0, 7); g.fill(); }
  return c;
}
function makeBud(col) {
  const c = mk(90, 140), g = c.getContext('2d');
  g.translate(45, 120);
  const gr = g.createLinearGradient(-20, -90, 20, 0);
  gr.addColorStop(0, col[2]); gr.addColorStop(.6, col[0]); gr.addColorStop(1, col[1]);
  g.fillStyle = gr; g.beginPath(); g.moveTo(0, -95); g.bezierCurveTo(30, -70, 26, -22, 0, -12); g.bezierCurveTo(-26, -22, -30, -70, 0, -95); g.fill();
  g.fillStyle = '#8fb394';
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-26, -20, -14, -48); g.quadraticCurveTo(-8, -22, 0, -14); g.quadraticCurveTo(8, -22, 14, -48); g.quadraticCurveTo(26, -20, 0, 0); g.fill();
  return c;
}
function makeGyp() {
  const c = mk(220, 220), g = c.getContext('2d');
  g.translate(110, 210);
  g.strokeStyle = '#a7c29c'; g.lineWidth = 2;
  const tips = [];
  function br(x, y, a, len, d) {
    const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
    if (d > 0) { br(x2, y2, a + rnd(.25, .6), len * .7, d - 1); br(x2, y2, a - rnd(.25, .6), len * .7, d - 1); } else tips.push([x2, y2]);
  }
  br(0, 0, -Math.PI / 2, 70, 3);
  for (const [x, y] of tips) for (let i = 0; i < 4; i++) { g.fillStyle = pick(['#ffffff', '#fff3f7', '#fde1ea']); g.beginPath(); g.arc(x + rnd(-7, 7), y + rnd(-7, 7), rnd(3, 5.5), 0, 7); g.fill(); }
  return c;
}
function makePetalSmall(col) {
  const c = mk(44, 32), g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 44, 32); gr.addColorStop(0, col[2]); gr.addColorStop(1, col[0]);
  g.fillStyle = gr; g.beginPath(); g.moveTo(2, 16); g.bezierCurveTo(10, -2, 36, 0, 42, 14); g.bezierCurveTo(34, 30, 10, 34, 2, 16); g.fill();
  return c;
}
function makeSparkle(col) {
  const S = 96, c = mk(S, S), g = c.getContext('2d');
  g.translate(S / 2, S / 2);
  const rg = g.createRadialGradient(0, 0, 0, 0, 0, S / 2);
  rg.addColorStop(0, 'rgba(255,255,255,.95)'); rg.addColorStop(.18, hexA(col, .55)); rg.addColorStop(1, hexA(col, 0));
  g.fillStyle = rg; g.fillRect(-S / 2, -S / 2, S, S);
  g.fillStyle = '#ffffff'; g.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 4.5 : 44; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  g.closePath(); g.fill();
  return c;
}
function makeBokeh(col) {
  const S = 64, c = mk(S, S), g = c.getContext('2d');
  const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  rg.addColorStop(0, hexA(col, .55)); rg.addColorStop(.75, hexA(col, .35)); rg.addColorStop(1, hexA(col, 0));
  g.fillStyle = rg; g.fillRect(0, 0, S, S);
  return c;
}

// ---------- text sprites ----------
const MC = mk(10, 10).getContext('2d');
function textSprite(str, font, color, { glow = 16, stroke = 0, strokeCol = '#ffffff', shadow = null, bold = 0 } = {}) {
  MC.font = font;
  const tw = Math.ceil(MC.measureText(str).width);
  const size = parseInt(font.match(/(\d+)px/)[1], 10);
  const pad = Math.ceil(size * .55) + glow, cw = tw + pad * 2, ch = Math.ceil(size * 2.1) + glow * 2;
  const c = mk(cw, ch), g = c.getContext('2d');
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  const x = cw / 2, y = ch / 2;
  if (shadow) { g.shadowColor = shadow; g.shadowBlur = 14; g.shadowOffsetY = 5; g.fillStyle = shadow; g.fillText(str, x, y); g.shadowColor = 'transparent'; }
  if (glow) { g.shadowColor = 'rgba(255,255,255,1)'; g.shadowBlur = glow; g.fillStyle = 'rgba(255,255,255,.95)'; g.fillText(str, x, y); g.fillText(str, x, y); g.shadowBlur = 0; g.shadowColor = 'transparent'; }
  if (stroke) { g.lineWidth = stroke; g.strokeStyle = strokeCol; g.lineJoin = 'round'; g.strokeText(str, x, y); }
  if (Array.isArray(color)) { const gr = g.createLinearGradient(0, y - size * .6, 0, y + size * .5); gr.addColorStop(0, color[0]); gr.addColorStop(1, color[1]); g.fillStyle = gr; } else g.fillStyle = color;
  if (bold) { g.lineWidth = bold; g.strokeStyle = g.fillStyle; g.lineJoin = 'round'; g.strokeText(str, x, y); }
  g.fillText(str, x, y);
  return { c, w: cw, h: ch, tw };
}
const TMP = mk(1100, 600), TG = TMP.getContext('2d');
let SPK; // sparkle sprites
function drawReveal(g, sp, cx, cy, p, alpha, glint = true) {
  if (p <= 0 || alpha <= 0) return;
  const x0 = cx - sp.w / 2, y0 = cy - sp.h / 2;
  g.save(); g.globalAlpha = alpha;
  if (p >= 1) { g.drawImage(sp.c, x0, y0); g.restore(); return; }
  const edge = Math.max(70, sp.tw * .16), left = (sp.w - sp.tw) / 2;
  const xe = left + p * (sp.tw + edge);
  TG.clearRect(0, 0, sp.w + 2, sp.h + 2);
  TG.globalCompositeOperation = 'source-over'; TG.drawImage(sp.c, 0, 0);
  TG.globalCompositeOperation = 'destination-in';
  const lg = TG.createLinearGradient(xe - edge, 0, xe, 0);
  lg.addColorStop(0, 'rgba(0,0,0,1)'); lg.addColorStop(1, 'rgba(0,0,0,0)');
  TG.fillStyle = lg; TG.fillRect(0, 0, sp.w, sp.h);
  TG.globalCompositeOperation = 'source-over';
  g.drawImage(TMP, 0, 0, sp.w, sp.h, x0, y0, sp.w, sp.h);
  if (glint) {
    const gx = x0 + xe - edge * .55, s = 46 + 10 * Math.sin(p * 40);
    g.globalAlpha = alpha * .95; g.drawImage(SPK.gold, gx - s, cy - s * .9, s * 2, s * 2);
  }
  g.restore();
}

// ---------- garlands ----------
let ROSES, LEAVES, BLOSSOMS, BUDS, GYP, PETALS, BOKEH;
const ITEMS = [];   // flower items (z-sorted)
const STEMS = [];
function addCluster(cx, cy, roses, t0, spread = 1.5) {
  for (const [x, y, s, ck] of roses) {
    const away = Math.atan2(y - cy, x - cx);
    const nl = 3 + Math.floor(R() * 3);
    for (let i = 0; i < nl; i++) {
      const a = away + rnd(-spread, spread);
      ITEMS.push({ spr: pick(LEAVES), x: x + Math.cos(a) * s * 40, y: y + Math.sin(a) * s * 40, rot: a, s: s * rnd(.75, 1.1), stem: true, z: 0, ...timing(x, y, cx, cy, t0, .15) });
    }
    ITEMS.push({ spr: ROSES[ck], x, y, rot: rnd(0, 6.28), s: s * .6, z: 2, ...timing(x, y, cx, cy, t0, .3) });
  }
}
function timing(x, y, cx, cy, t0, extra) {
  return { a: t0 + Math.hypot(x - cx, y - cy) / 900 + rnd(0, .25) + extra, d: rnd(.7, 1.0), sw: rnd(.015, .04), f: rnd(.6, 1.2), ph: rnd(0, 6.28) };
}
function addSmall(list, t0, cx, cy) {
  for (const [x, y, type, s] of list) {
    const spr = type === 'b' ? pick(BLOSSOMS) : type === 'u' ? pick(BUDS) : GYP;
    ITEMS.push({ spr, x, y, rot: type === 'u' || type === 'g' ? rnd(-.5, .5) : rnd(0, 6.28), s: s || rnd(.45, .7), z: type === 'g' ? 1 : 3, bottom: type === 'u' || type === 'g', ...timing(x, y, cx, cy, t0, .45) });
  }
}
function buildGarlands() {
  // --- top-left
  addCluster(40, 40, [[70, 75, 1.0, 'blush'], [235, 38, .66, 'rose'], [38, 255, .7, 'peach'], [205, 185, .42, 'deep']], .05);
  addSmall([[310, 70, 'b', .55], [150, 300, 'b', .5], [290, 170, 'g', .7], [20, 380, 'u', .6], [120, 175, 'b', .45]], .05, 40, 40);
  // --- top-right
  addCluster(1040, 60, [[985, 90, 1.12, 'rose'], [812, 46, .74, 'blush'], [1048, 292, .82, 'cream'], [858, 205, .52, 'peach'], [1062, 455, .4, 'deep']], .15);
  addSmall([[700, 60, 'b', .55], [760, 150, 'g', .7], [950, 330, 'b', .5], [990, 520, 'u', .55], [1060, 600, 'b', .4], [920, 300, 'g', .6]], .15, 1040, 60);
  // --- top vine
  for (let i = 0; i <= 10; i++) {
    const k = i / 10, x = lerp(320, 760, k), y = 40 + Math.sin(k * Math.PI) * 70;
    ITEMS.push({ spr: pick(LEAVES), x, y, rot: (i % 2 ? -1 : 1) * rnd(1.0, 2.1) + Math.PI / 2 * 0, s: rnd(.32, .45), stem: true, z: 0, ...timing(x, y, 540, 0, .5, 0) });
    if (i % 3 === 1) ITEMS.push({ spr: pick(BLOSSOMS), x, y: y + 6, rot: rnd(0, 6), s: rnd(.38, .5), z: 3, ...timing(x, y, 540, 0, .6, 0) });
  }
  // --- bottom bed
  const bc = [540, 2150];
  addCluster(bc[0], bc[1], [[55, 1840, 1.1, 'rose'], [265, 1905, .86, 'peach'], [175, 1712, .58, 'blush'], [440, 1890, .62, 'cream'],
    [640, 1905, .66, 'blush'], [850, 1880, .95, 'rose'], [1045, 1765, 1.0, 'blush'], [945, 1650, .48, 'peach'], [15, 1620, .5, 'cream']], .2, 1.2);
  addSmall([[350, 1790, 'b', .55], [560, 1820, 'b', .5], [740, 1800, 'b', .55], [120, 1590, 'b', .45], [1000, 1560, 'b', .42],
    [330, 1715, 'g', .75], [745, 1715, 'g', .7], [520, 1745, 'g', .6], [1075, 1610, 'u', .55], [610, 1760, 'u', .5], [395, 1760, 'u', .5]], .2, bc[0], bc[1]);
  ITEMS.sort((a, b) => a.z - b.z);
  // tall stems with buds rising from the bed
  for (const [x, h, lean] of [[115, 330, .25], [300, 250, -.15], [790, 270, .12], [985, 360, -.25]]) {
    STEMS.push({ x, y: 1930, h, lean, a: rnd(.6, 1.2), ph: rnd(0, 6), bud: pick(BUDS), leaf: pick(LEAVES) });
  }
}
function drawItem(g, it, t, extraScale = 1) {
  const k = prog(t, it.a, it.d);
  if (k <= 0) return;
  const s = it.s * E.back(k) * extraScale;
  const rot = it.rot + it.sw * Math.sin(t * it.f + it.ph) + (1 - E.out(k)) * (it.stem ? -.5 : .6);
  g.save(); g.translate(it.x, it.y); g.rotate(rot); g.scale(s, s);
  g.globalAlpha = Math.min(1, k * 2.5);
  const sp = it.spr;
  if (it.stem) g.drawImage(sp, 0, -sp.height / 2);
  else if (it.bottom) g.drawImage(sp, -sp.width / 2, -sp.height * .92);
  else g.drawImage(sp, -sp.width / 2, -sp.height / 2);
  g.restore();
}
function drawStem(g, st, t) {
  const k = E.out(prog(t, st.a, 1.6));
  if (k <= 0) return;
  const sway = Math.sin(t * .9 + st.ph) * 10;
  const tipx = st.x + st.lean * st.h + sway, tipy = st.y - st.h * k;
  const cx = st.x + st.lean * st.h * .2, cy = st.y - st.h * .55 * k;
  g.save();
  g.strokeStyle = '#94b78f'; g.lineWidth = 4; g.lineCap = 'round';
  g.beginPath(); g.moveTo(st.x, st.y); g.quadraticCurveTo(cx, cy, tipx, tipy); g.stroke();
  // leaf on the stem
  const lx = lerp(st.x, tipx, .45), ly = lerp(st.y, tipy, .45);
  g.translate(lx, ly); g.rotate(-Math.PI / 2 + (st.lean > 0 ? .9 : -.9) + Math.sin(t + st.ph) * .05); g.scale(.38 * k, .38 * k);
  g.drawImage(st.leaf, 0, -st.leaf.height / 2);
  g.restore();
  g.save(); g.translate(tipx, tipy); g.rotate(st.lean * .8 + sway * .004); g.scale(.62 * k, .62 * k);
  g.drawImage(st.bud, -st.bud.width / 2, -st.bud.height * .86);
  g.restore();
}

// ---------- butterflies ----------
const BFLY = [
  { c: ['#f7b3c9', '#e27399', '#fff0f5'], ax: 330, ay: 45, fx: .23, fy: .37, px: 0, py: 1, cx: 540, cy: 330, s: 90, t0: .8 },
  { c: ['#b5d3f5', '#6f9fd8', '#eef6ff'], ax: 400, ay: 70, fx: .19, fy: .29, px: 2.2, py: .5, cx: 540, cy: 1530, s: 80, t0: 1.6 },
  { c: ['#dcc4f3', '#a07ccf', '#f8f1ff'], ax: 40, ay: 430, fx: .5, fy: .13, px: 4, py: 3, cx: 80, cy: 980, s: 68, t0: 2.4 },
  { c: ['#fbd0b8', '#e4946f', '#fff5ef'], ax: 40, ay: 400, fx: .45, fy: .15, px: 5, py: 2, cx: 1000, cy: 1000, s: 62, t0: 9.5 },
];
function bflyPos(b, t) { return [b.cx + b.ax * Math.sin(t * b.fx + b.px), b.cy + b.ay * Math.sin(t * b.fy + b.py)]; }
function drawButterfly(g, x, y, ang, size, flap, [main, dark, light]) {
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(size / 100, size / 100);
  for (const side of [-1, 1]) {
    g.save(); g.scale(side * (.2 + .8 * flap), 1);
    let gr = g.createLinearGradient(0, 0, 80, -50); gr.addColorStop(0, dark); gr.addColorStop(.5, main); gr.addColorStop(1, light);
    g.fillStyle = gr; g.globalAlpha = .95;
    g.beginPath(); g.moveTo(2, -4); g.bezierCurveTo(26, -66, 92, -62, 74, -14); g.bezierCurveTo(64, 4, 22, 6, 2, 0); g.fill();
    g.strokeStyle = hexA(dark, .7); g.lineWidth = 2; g.stroke();
    gr = g.createLinearGradient(0, 0, 50, 50); gr.addColorStop(0, dark); gr.addColorStop(.6, main); gr.addColorStop(1, light);
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(2, 3); g.bezierCurveTo(42, 8, 64, 46, 38, 58); g.bezierCurveTo(16, 64, 6, 32, 2, 6); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.85)';
    for (const [sx, sy, r] of [[56, -32, 6], [42, -42, 4], [30, 36, 4.5]]) { g.beginPath(); g.arc(sx, sy, r, 0, 7); g.fill(); }
    g.restore();
  }
  g.globalAlpha = 1; g.fillStyle = '#7d5368';
  g.beginPath(); g.ellipse(0, 6, 4.5, 24, 0, 0, 7); g.fill();
  g.beginPath(); g.arc(0, -20, 5.5, 0, 7); g.fill();
  g.strokeStyle = '#7d5368'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(-1, -24); g.quadraticCurveTo(-10, -44, -18, -46); g.moveTo(1, -24); g.quadraticCurveTo(10, -44, 18, -46); g.stroke();
  g.restore();
}
function drawButterflies(g, t) {
  for (const b of BFLY) {
    const a = clamp((t - b.t0) / 1.2); if (a <= 0) continue;
    const [x, y] = bflyPos(b, t), [x2, y2] = bflyPos(b, t + .05);
    // glitter trail
    for (let k = 1; k <= 7; k++) {
      const [tx, ty] = bflyPos(b, t - k * .09);
      const s = 18 - k * 2;
      g.globalAlpha = a * (.55 - k * .07) * (.6 + .4 * Math.sin(t * 9 + k));
      g.drawImage(SPK.pink, tx - s, ty + 14 - s, s * 2, s * 2);
    }
    g.globalAlpha = a;
    const ang = clamp((x2 - x) * .012, -.45, .45);
    const flap = Math.abs(Math.cos(t * 10 + b.px * 3)) * .85 + .15 * Math.sin(t * 2 + b.py);
    drawButterfly(g, x, y, ang, b.s, clamp(flap), b.c);
  }
  g.globalAlpha = 1;
}

// ---------- particles ----------
const SPARKS = [], BOKS = [], FALL = [], BURSTS = [];
function buildParticles() {
  for (let i = 0; i < 46; i++) SPARKS.push({ x: rnd(40, W - 40), y: rnd(120, H - 120), s: rnd(.14, .42), f: rnd(1.2, 3.2), ph: rnd(0, 6.28), gold: R() < .45 });
  for (let i = 0; i < 26; i++) BOKS.push({ x: rnd(0, W), y: rnd(0, H), r: rnd(10, 30), v: rnd(10, 28), ph: rnd(0, 6), a: rnd(.25, .6), k: Math.floor(R() * 3) });
  for (let i = 0; i < 16; i++) FALL.push({ x: rnd(0, W), y0: rnd(-200, H), v: rnd(45, 85), sw: rnd(25, 60), f: rnd(.5, 1.1), ph: rnd(0, 6.28), rs: rnd(.6, 1.6), k: Math.floor(R() * 3), s: rnd(.7, 1.15) });
  for (const t0 of [9, 21, 30]) {
    const ps = [];
    for (let i = 0; i < 60; i++) { const a = rnd(0, 6.28), v = rnd(250, 950); ps.push({ vx: Math.cos(a) * v, vy: Math.sin(a) * v * 1.25, s: rnd(.18, .55), gold: R() < .5, life: rnd(.9, 1.6) }); }
    BURSTS.push({ t0, ps });
  }
}
function drawParticles(g, t) {
  for (const b of BOKS) {
    const y = ((b.y - t * b.v) % (H + 80) + H + 80) % (H + 80) - 40, x = b.x + Math.sin(t * .4 + b.ph) * 20;
    g.globalAlpha = b.a * (.6 + .4 * Math.sin(t * .8 + b.ph));
    g.drawImage(BOKEH[b.k], x - b.r, y - b.r, b.r * 2, b.r * 2);
  }
  for (const p of FALL) {
    const y = ((p.y0 + t * p.v) % (H + 200) + H + 200) % (H + 200) - 100, x = p.x + Math.sin(t * p.f + p.ph) * p.sw;
    g.save(); g.translate(x, y); g.rotate(t * p.rs + p.ph); g.scale(Math.cos(t * p.f * 1.7 + p.ph) * p.s, p.s);
    g.globalAlpha = .8; g.drawImage(PETALS[p.k], -22, -16); g.restore();
  }
  for (const s of SPARKS) {
    const tw = Math.pow(Math.max(0, Math.sin(t * s.f + s.ph)), 3);
    if (tw < .02) continue;
    const z = 96 * s.s * (.6 + .4 * tw);
    g.globalAlpha = tw; g.drawImage(s.gold ? SPK.gold : SPK.white, s.x - z / 2, s.y - z / 2, z, z);
  }
  for (const B of BURSTS) {
    const dt = t - B.t0; if (dt < 0 || dt > 1.7) continue;
    for (const p of B.ps) {
      if (dt > p.life) continue;
      const k = dt / p.life, d = 1 - Math.pow(1 - Math.min(1, dt / p.life), 2);
      const x = 540 + p.vx * d * .9, y = 960 + p.vy * d * .9, z = 96 * p.s * (1 - k * .6);
      g.globalAlpha = (1 - k) * .95; g.drawImage(p.gold ? SPK.gold : SPK.pink, x - z / 2, y - z / 2, z, z);
    }
  }
  g.globalAlpha = 1;
}

// ---------- balloons ----------
const BAL = {
  pink: ['#f59fbe', '#d4608d', '#fde3ec'], peach: ['#f9c6ad', '#dd8c6f', '#fff2ea'],
  lilac: ['#d8c2f1', '#9f80cc', '#f7f0ff'], pearl: ['#fcefF4', '#d9adc0', '#ffffff'],
};
function drawBalloon(g, x, y, r, col, t, ph, strLen = 22) {
  const sw = Math.sin(t * 1.3 + ph) * .07;
  g.save(); g.translate(x, y); g.rotate(sw);
  g.strokeStyle = 'rgba(196,128,158,.75)'; g.lineWidth = 2.5;
  g.beginPath(); g.moveTo(0, r * 1.2);
  for (let i = 1; i <= strLen; i++) g.lineTo(Math.sin(i * .55 + t * 2.2 + ph) * 7 * Math.min(1, i / 4), r * 1.2 + i * 14);
  g.stroke();
  const rg = g.createRadialGradient(-r * .35, -r * .45, r * .08, 0, 0, r * 1.25);
  rg.addColorStop(0, col[2]); rg.addColorStop(.55, col[0]); rg.addColorStop(1, col[1]);
  g.fillStyle = rg; g.beginPath(); g.ellipse(0, 0, r, r * 1.18, 0, 0, 7); g.fill();
  g.fillStyle = col[1]; g.beginPath(); g.moveTo(-r * .12, r * 1.25); g.lineTo(r * .12, r * 1.25); g.lineTo(0, r * 1.13); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(-r * .38, -r * .5, r * .15, r * .3, -.5, 0, 7); g.fill();
  g.restore();
}

// ---------- hearts ----------
const HEART = [];
for (let i = 0; i <= 120; i++) { const a = i / 120 * Math.PI * 2; HEART.push([16 * Math.pow(Math.sin(a), 3) / 17, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17]); }
function heartPath(g, cx, cy, s, frac = 1) {
  const n = Math.max(2, Math.floor(HEART.length * frac));
  g.beginPath();
  for (let i = 0; i < n; i++) { const [x, y] = HEART[i]; i ? g.lineTo(cx + x * s, cy + y * s) : g.moveTo(cx + x * s, cy + y * s); }
}

// ---------- big "1", crown, ribbon ----------
let ONE, ONE_MASK, ONE_TOP = -250, CROWN, RIBBON;
function makeOne() {
  const c = mk(560, 860), g = c.getContext('2d'), m = mk(560, 860), mg = m.getContext('2d');
  const font = '600px PAC';
  for (const ctx of [g, mg]) { ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; }
  const x = 280, y = 650;
  g.save(); g.shadowColor = 'rgba(205,80,125,.35)'; g.shadowBlur = 34; g.shadowOffsetY = 14;
  g.lineJoin = 'round'; g.lineWidth = 26; g.strokeStyle = '#ffffff'; g.strokeText(CFG.s1.age, x, y); g.restore();
  g.lineJoin = 'round'; g.lineWidth = 26; g.strokeStyle = '#ffffff'; g.strokeText(CFG.s1.age, x, y);
  const gr = g.createLinearGradient(140, 120, 420, 700);
  gr.addColorStop(0, '#fcd7e3'); gr.addColorStop(.35, '#f29bba'); gr.addColorStop(.7, '#e0709a'); gr.addColorStop(1, '#f6b9cd');
  g.fillStyle = gr; g.fillText(CFG.s1.age, x, y);
  // glitter
  g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 1600; i++) { g.fillStyle = pick(['rgba(255,255,255,.75)', 'rgba(255,236,190,.7)', 'rgba(200,70,120,.35)']); g.beginPath(); g.arc(rnd(0, 560), rnd(0, 860), rnd(.8, 2.6), 0, 7); g.fill(); }
  const hl = g.createLinearGradient(0, 0, 560, 0); hl.addColorStop(0, 'rgba(255,255,255,.0)'); hl.addColorStop(.38, 'rgba(255,255,255,.35)'); hl.addColorStop(.48, 'rgba(255,255,255,0)');
  g.fillStyle = hl; g.fillRect(0, 0, 560, 860);
  g.globalCompositeOperation = 'source-over';
  mg.fillStyle = '#000'; mg.fillText(CFG.s1.age, x, y);
  const mt = g.measureText(CFG.s1.age);
  ONE_TOP = (y - mt.actualBoundingBoxAscent) - 480; // relative to draw origin
  ONE = c; ONE_MASK = m;
}
function makeCrown() {
  const c = mk(240, 170), g = c.getContext('2d');
  g.translate(120, 150);
  const p = new Path2D();
  p.moveTo(-90, 0); p.lineTo(-100, -90); p.lineTo(-50, -45); p.lineTo(0, -115); p.lineTo(50, -45); p.lineTo(100, -90); p.lineTo(90, 0); p.closePath();
  const gr = g.createLinearGradient(0, -115, 0, 0); gr.addColorStop(0, '#fff0bf'); gr.addColorStop(.5, '#f2c96b'); gr.addColorStop(1, '#cf9a3e');
  g.shadowColor = 'rgba(190,120,60,.35)'; g.shadowBlur = 12; g.shadowOffsetY = 4;
  g.fillStyle = gr; g.fill(p); g.shadowColor = 'transparent';
  g.strokeStyle = '#fff6d8'; g.lineWidth = 4; g.lineJoin = 'round'; g.stroke(p);
  g.fillStyle = '#e9b956'; g.fillRect(-92, -14, 184, 16);
  for (const [x, y, r, col] of [[-100, -94, 11, '#f7a8c4'], [0, -120, 13, '#f7a8c4'], [100, -94, 11, '#f7a8c4'], [-45, -22, 9, '#e27aa0'], [0, -24, 11, '#ffffff'], [45, -22, 9, '#e27aa0']]) {
    const rg = g.createRadialGradient(x - r * .3, y - r * .3, 1, x, y, r); rg.addColorStop(0, '#ffffff'); rg.addColorStop(1, col);
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  return c;
}
function makeRibbon() {
  const Wd = 1000, Ht = 300, c = mk(Wd, Ht), g = c.getContext('2d');
  const y0 = 105, h = 120;
  const tail = (dir) => {
    const x1 = dir < 0 ? 150 : Wd - 150, x2 = dir < 0 ? 12 : Wd - 12, xm = dir < 0 ? 70 : Wd - 70;
    const gr = g.createLinearGradient(0, y0 + 40, 0, y0 + 40 + h); gr.addColorStop(0, '#ee8db0'); gr.addColorStop(1, '#d4628b');
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(x1, y0 + 45); g.lineTo(x2, y0 + 45); g.lineTo(xm, y0 + 45 + h / 2); g.lineTo(x2, y0 + 45 + h); g.lineTo(x1, y0 + 45 + h); g.closePath(); g.fill();
    g.fillStyle = '#b84a74';
    const xf = dir < 0 ? 150 : Wd - 150, xi = dir < 0 ? 112 : Wd - 112;
    g.beginPath(); g.moveTo(xi, y0 + 22); g.lineTo(xf, y0 + 45 + h); g.lineTo(xf, y0 + 45); g.closePath(); g.fill();
  };
  tail(-1); tail(1);
  const p = new Path2D();
  p.moveTo(110, y0 + 22); p.quadraticCurveTo(Wd / 2, y0 - 30, Wd - 110, y0 + 22);
  p.lineTo(Wd - 110, y0 + 22 + h); p.quadraticCurveTo(Wd / 2, y0 - 30 + h, 110, y0 + 22 + h); p.closePath();
  const gr = g.createLinearGradient(0, y0 - 10, 0, y0 + h + 20);
  gr.addColorStop(0, '#f7a8c3'); gr.addColorStop(.45, '#ec86ab'); gr.addColorStop(1, '#d9688f');
  g.shadowColor = 'rgba(190,70,115,.3)'; g.shadowBlur = 18; g.shadowOffsetY = 8;
  g.fillStyle = gr; g.fill(p); g.shadowColor = 'transparent';
  g.setLineDash([10, 9]); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2.5;
  g.beginPath(); g.moveTo(125, y0 + 34); g.quadraticCurveTo(Wd / 2, y0 - 16, Wd - 125, y0 + 34); g.stroke();
  g.beginPath(); g.moveTo(125, y0 + 10 + h); g.quadraticCurveTo(Wd / 2, y0 - 42 + h, Wd - 125, y0 + 10 + h); g.stroke();
  g.setLineDash([]);
  const sh = g.createLinearGradient(0, y0, 0, y0 + 40); sh.addColorStop(0, 'rgba(255,255,255,.45)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = sh; g.fill(p);
  return c;
}

// ---------- scenes ----------
const SC = { s1: [0, 9], s2: [9, 21], s3: [21, 30], s4: [30, 38] };
let T = {};
function exitAlpha(t, end, d = .6) { return 1 - clamp((t - (end - d)) / d); }
function buildText() {
  T.s1top = textSprite(CFG.s1.top, '86px LOB', COL.head, { glow: 18 });
  T.name = textSprite(CFG.name, '168px GV', '#ffffff', { glow: 0, shadow: 'rgba(150,35,80,.55)', bold: 1.5 });
  T.age = textSprite(CFG.s1.ageWord, '150px GV', COL.head, { glow: 18 });
  T.s2h = CFG.s2.head.map(s => textSprite(s, '74px LOB', COL.head, { glow: 18 }));
  T.s2b = CFG.s2.body.map(s => textSprite(s, '74px COR', COL.text, { glow: 16, bold: 1.6 }));
  T.s3h = textSprite(CFG.s3.head, '88px LOB', COL.head, { glow: 18 });
  T.time = textSprite(CFG.s3.time, '80px PLA', COL.text, { glow: 16, bold: 1 });
  T.addrH = textSprite(CFG.s3.addrHead, '70px LOB', COL.head, { glow: 16 });
  T.addr = textSprite(CFG.s3.addr, '82px COR', COL.text, { glow: 16, bold: 1.6 });
  T.s4h = CFG.s4.head.map(s => textSprite(s, '84px LOB', COL.head, { glow: 18 }));
  T.s4b = textSprite(CFG.s4.body, '74px COR', COL.text, { glow: 16, bold: 1.6 });
  T.sign1 = textSprite(CFG.s4.sign1, '66px COR', COL.text, { glow: 14, bold: 1.4 });
  T.sign2 = textSprite(CFG.s4.sign2, '80px COR', COL.deep, { glow: 16, bold: 1.8 });
  T.nameSmall = textSprite(CFG.name, '120px GV', COL.head, { glow: 18 });
}

function scene1(g, t) {
  const [, end] = SC.s1; if (t > end + .1) return;
  const ea = exitAlpha(t, end, .7);
  const lift = (1 - ea) * -40;
  drawReveal(g, T.s1top, 540, 450 + lift, prog(t, .6, 1.1), ea);
  // crown + "1"
  const k1 = prog(t, 1.2, .9);
  if (k1 > 0) {
    const s = .35 + .65 * E.back(k1), bob = Math.sin(t * 1.6) * 6;
    g.save(); g.globalAlpha = ea * Math.min(1, k1 * 3); g.translate(470, 930 + bob + lift); g.scale(s, s); g.rotate((1 - E.out(k1)) * -.4);
    g.drawImage(ONE, -280, -480);
    g.restore();
    drawShine(g, t, 470, 930 + bob + lift, s, ea);
    const kc = prog(t, 1.9, .7);
    if (kc > 0) {
      g.save(); g.globalAlpha = ea * Math.min(1, kc * 2);
      g.translate(505, 930 + bob + lift + (ONE_TOP + 22) * s - (1 - E.out(kc)) * 160); g.rotate(-.12 + Math.sin(t * 1.6 + 1) * .03); g.scale(.95, .95);
      g.drawImage(CROWN, -120, -150); g.restore();
    }
  }
  drawReveal(g, T.age, 760, 1075 + lift, prog(t, 3.7, .8), ea);
  // ribbon
  const kr = prog(t, 2.3, .7);
  if (kr > 0) {
    g.save(); g.globalAlpha = ea; g.translate(540, 1300 + lift + Math.sin(t * 1.2) * 4); g.scale(E.back(kr), 1);
    g.drawImage(RIBBON, -500, -150); g.restore();
    drawReveal(g, T.name, 540, 1290 + lift + Math.sin(t * 1.2) * 4, prog(t, 2.9, 1.3), ea);
  }
  // balloons
  const kb = E.out(prog(t, .9, 2.2)), fly = E.in(prog(t, 8.0, 1.8)) * 1500;
  if (kb > 0) {
    const off = (1 - kb) * 1100 - fly;
    drawBalloon(g, 125, 1030 + off + Math.sin(t * 1.1) * 10, 62, BAL.pink, t, 0, 18);
    drawBalloon(g, 215, 1170 + off + Math.sin(t * 1.3 + 1) * 10, 48, BAL.lilac, t, 1, 14);
    drawBalloon(g, 965, 1000 + off + Math.sin(t * 1.2 + 2) * 10, 58, BAL.peach, t, 2, 18);
    drawBalloon(g, 945, 1160 + off * 1.05 + Math.sin(t * 1.0 + 3) * 10, 44, BAL.pearl, t, 3, 14);
  }
}
let SHINE;
function drawShine(g, t, cx, cy, s, a) {
  for (const ts of [4.4, 7.0]) {
    const k = prog(t, ts, .9);
    if (k <= 0 || k >= 1) continue;
    const sg = SHINE.getContext('2d');
    sg.globalCompositeOperation = 'source-over'; sg.clearRect(0, 0, 560, 860);
    const x = -200 + k * 960;
    const lg = sg.createLinearGradient(x - 120, 0, x + 120, 200);
    lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(.5, 'rgba(255,255,255,.85)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
    sg.fillStyle = lg; sg.fillRect(0, 0, 560, 860);
    sg.globalCompositeOperation = 'destination-in'; sg.drawImage(ONE_MASK, 0, 0);
    g.save(); g.globalAlpha = a * .9; g.translate(cx, cy); g.scale(s, s); g.drawImage(SHINE, -280, -480); g.restore();
  }
}

function scene2(g, t) {
  const [st, end] = SC.s2; if (t < st || t > end + .1) return;
  const ea = exitAlpha(t, end, .7), lift = (1 - ea) * -40;
  T.s2h.forEach((sp, i) => drawReveal(g, sp, 540, 470 + i * 92 + lift, prog(t, st + .5 + i * .95, 1.0), ea));
  T.s2b.forEach((sp, i) => drawReveal(g, sp, 540, 760 + i * 104 + lift, prog(t, st + 2.5 + i * .78, .9), ea));
  // little hearts flourish
  const kh = prog(t, st + 7.4, .8);
  if (kh > 0) {
    g.save(); g.globalAlpha = ea * kh;
    for (const [dx, s] of [[-60, 14], [0, 20], [60, 14]]) {
      const pulse = 1 + .08 * Math.sin(t * 4 + dx);
      heartPath(g, 540 + dx, 1420 + lift, s * pulse * E.back(kh)); g.fillStyle = dx ? '#f3a6c0' : '#e2729a'; g.fill();
    }
    g.restore();
  }
}

function scene3(g, t) {
  const [st, end] = SC.s3; if (t < st || t > end + .1) return;
  const ea = exitAlpha(t, end, .7), lift = (1 - ea) * -40;
  drawReveal(g, T.s3h, 540, 455 + lift, prog(t, st + .4, 1.0), ea);
  // calendar card
  const kc = E.out(prog(t, st + 1.0, .7));
  const cx0 = 150, cw = 780, cy0 = 545 + lift + (1 - kc) * 40, ch = 530;
  g.save(); g.globalAlpha = ea * kc;
  roundRect(g, cx0, cy0, cw, ch, 36);
  g.fillStyle = 'rgba(255,255,255,.62)'; g.fill();
  g.strokeStyle = 'rgba(226,114,154,.45)'; g.lineWidth = 3; g.stroke();
  roundRect(g, cx0 + 14, cy0 + 14, cw - 28, ch - 28, 26); g.strokeStyle = 'rgba(226,114,154,.22)'; g.lineWidth = 2; g.setLineDash([8, 8]); g.stroke(); g.setLineDash([]);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '66px LOB'; g.fillStyle = '#d4527f';
  g.globalAlpha = ea * prog(t, st + 1.3, .5);
  g.fillText(`${CFG.s3.monthName} ${CFG.s3.year}`, 540, cy0 + 72);
  g.font = '40px COR'; g.fillStyle = '#c97a98';
  const colW = 96, gx0 = 540 - colW * 3;
  g.globalAlpha = ea * prog(t, st + 1.6, .5);
  CFG.s3.weekdays.forEach((d, i) => { g.fillStyle = i >= 5 ? '#e0709a' : '#c48aa3'; g.fillText(d, gx0 + i * colW, cy0 + 150); });
  g.strokeStyle = 'rgba(226,114,154,.3)'; g.lineWidth = 2; g.beginPath(); g.moveTo(gx0 - 40, cy0 + 182); g.lineTo(gx0 + 6 * colW + 40, cy0 + 182); g.stroke();
  const first = (new Date(Date.UTC(CFG.s3.year, CFG.s3.month - 1, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(CFG.s3.year, CFG.s3.month, 0)).getUTCDate();
  let hx = 0, hy = 0;
  g.font = '48px COR';
  for (let d = 1; d <= days; d++) {
    const idx = first + d - 1, col = idx % 7, row = Math.floor(idx / 7);
    const x = gx0 + col * colW, y = cy0 + 232 + row * 62;
    const k = prog(t, st + 1.8 + d * .025, .35);
    if (d === CFG.s3.day) { hx = x; hy = y; }
    g.globalAlpha = ea * k;
    g.fillStyle = d === CFG.s3.day ? '#c23f73' : (col >= 5 ? '#e48aab' : '#9a6a80');
    g.fillText(String(d), x, y + (1 - k) * 10);
  }
  // heart around the day
  const kh = prog(t, st + 3.0, 1.0);
  if (kh > 0) {
    const pulse = 1 + .07 * Math.sin((t - st) * 4.2) * clamp((t - st - 4) * 2);
    const fillK = prog(t, st + 3.8, .5);
    g.globalAlpha = ea * fillK;
    heartPath(g, hx, hy - 2, 41 * pulse); g.closePath();
    const hg = g.createRadialGradient(hx - 12, hy - 18, 4, hx, hy, 60); hg.addColorStop(0, '#fbb7cd'); hg.addColorStop(1, '#e0618f');
    g.fillStyle = hg; g.fill();
    g.globalAlpha = ea;
    heartPath(g, hx, hy - 2, 41 * pulse, kh);
    g.strokeStyle = '#d24d7f'; g.lineWidth = 5; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke();
    if (fillK > 0) { g.globalAlpha = ea * fillK; g.font = '42px PLA'; g.fillStyle = '#ffffff'; g.fillText(String(CFG.s3.day), hx, hy + 2); }
    if (kh < 1) { const i = Math.floor(HEART.length * kh) - 1, [px, py] = HEART[Math.max(0, i)]; g.globalAlpha = ea; g.drawImage(SPK.gold, hx + px * 41 - 30, hy - 2 + py * 41 - 30, 60, 60); }
  }
  g.restore();
  drawReveal(g, T.time, 540, 1170 + lift, prog(t, st + 3.9, .9), ea);
  drawReveal(g, T.addrH, 540, 1285 + lift, prog(t, st + 4.7, .8), ea);
  drawReveal(g, T.addr, 540, 1378 + lift, prog(t, st + 5.3, 1.1), ea);
}
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

const RISE = [
  [100, 56, 'pink', 0], [975, 50, 'lilac', .6], [165, 42, 'peach', 1.4], [930, 54, 'pearl', 2.1], [70, 48, 'lilac', 3.0], [1010, 44, 'pink', 3.6], [130, 52, 'pearl', 4.6], [950, 42, 'peach', 5.2],
];
function scene4(g, t) {
  const [st, end] = SC.s4; if (t < st) return;
  for (const [x, r, c, d] of RISE) {
    const y = H + 160 - (t - st - d) * 290;
    if (y > H + 200 || y < -500) continue;
    drawBalloon(g, x + Math.sin(t * .9 + d) * 18, y, r, BAL[c], t, d, 16);
  }
  const ea = 1 - prog(t, 37.0, .8);
  T.s4h.forEach((sp, i) => drawReveal(g, sp, 540, 560 + i * 100, prog(t, st + .4 + i * 1.0, 1.0), ea));
  drawReveal(g, T.s4b, 540, 830, prog(t, st + 2.5, 1.0), ea);
  // divider flourish
  const kd = prog(t, st + 3.4, .9);
  if (kd > 0) {
    g.save(); g.globalAlpha = ea; g.strokeStyle = '#e48aab'; g.lineWidth = 3; g.lineCap = 'round';
    for (const dir of [-1, 1]) {
      g.beginPath();
      const n = 40, m = Math.floor(n * E.out(kd));
      for (let i = 0; i <= m; i++) { const u = i / n, x = 540 + dir * (34 + u * 230), y = 960 + Math.sin(u * Math.PI * 2) * 12 * (1 - u); i ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
    }
    heartPath(g, 540, 958, 18 * E.back(kd)); g.fillStyle = '#e2729a'; g.fill();
    g.restore();
  }
  drawReveal(g, T.sign1, 540, 1090, prog(t, st + 4.0, .8), ea);
  drawReveal(g, T.sign2, 540, 1185, prog(t, st + 4.6, 1.2), ea);
  drawReveal(g, T.nameSmall, 540, 1370, prog(t, st + 5.6, 1.1), ea);
  // floating hearts
  for (let i = 0; i < 10; i++) {
    const d = st + .3 + i * .55, k = (t - d) / 4.5; if (k <= 0 || k >= 1) continue;
    const x = (i % 2 ? 860 : 220) + Math.sin(t * 1.5 + i) * 40 + (i % 3) * 20, y = 1650 - k * 900;
    g.globalAlpha = Math.sin(k * Math.PI) * .8 * ea; heartPath(g, x, y, 14 + (i % 3) * 5); g.fillStyle = i % 2 ? '#f3a6c0' : '#e88aab'; g.fill();
  }
  g.globalAlpha = 1;
}

// ---------- main render ----------
let PAPER, ctx;
function render(t) {
  const g = ctx;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  // paper with a slow drift
  const z = 1.04 + .015 * Math.sin(t * .15), dx = Math.sin(t * .11) * 12, dy = Math.cos(t * .09) * 16;
  g.drawImage(PAPER, 0, 0, W, H, (W - W * z) / 2 + dx, (H - H * z) / 2 + dy, W * z, H * z);
  drawParticles(g, t);
  // gentle "breathing" of the whole composition
  for (const st of STEMS) drawStem(g, st, t);
  for (const it of ITEMS) drawItem(g, it, t);
  scene1(g, t); scene2(g, t); scene3(g, t); scene4(g, t);
  drawButterflies(g, t);
  // fade in / out
  const fin = 1 - prog(t, 0, .5), fout = prog(t, DUR - .9, .9);
  const f = Math.max(fin, fout);
  if (f > 0) { g.globalAlpha = f; g.fillStyle = '#fff6f9'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
}

async function init() {
  const fams = ['GV', 'LOB', 'PAC', 'COR', 'PLA'];
  await Promise.all(fams.map(f => document.fonts.load(`64px ${f}`, 'АйлинҚұрметтіәғқңөұүһі1:')));
  ctx = document.getElementById('cv').getContext('2d');
  PAPER = makePaper();
  ROSES = Object.fromEntries(Object.entries(ROSE_COL).map(([k, v]) => [k, makeRose(v)]));
  LEAVES = [['#c6dbb8', '#8db394'], ['#b5d0a8', '#7aa385'], ['#d6e6c8', '#a1c2a0']].map(makeLeaf);
  BLOSSOMS = [['#ffe9f0', '#f09ab8'], ['#ffffff', '#f5b9cc'], ['#fff1ea', '#f3b49c'], ['#f6edff', '#c9a7ea']].map(([p, c]) => makeBlossom(p, c));
  BUDS = [ROSE_COL.rose, ROSE_COL.blush, ROSE_COL.peach].map(makeBud);
  GYP = makeGyp();
  PETALS = [ROSE_COL.rose, ROSE_COL.blush, ROSE_COL.peach].map(makePetalSmall);
  BOKEH = ['#f7b5ca', '#ffffff', '#f9cdb8'].map(makeBokeh);
  SPK = { white: makeSparkle('#ffffff'), gold: makeSparkle('#f6cf74'), pink: makeSparkle('#f59bbb') };
  makeOne(); CROWN = makeCrown(); RIBBON = makeRibbon(); SHINE = mk(560, 860);
  buildGarlands(); buildParticles(); buildText();
  window.READY = true;
}
window.DUR = DUR; window.FPS = FPS;
window.frameJPEG = (i, q = .94) => { render(i / FPS); return document.getElementById('cv').toDataURL('image/jpeg', q); };
window.framePNG = (t) => { render(t); return document.getElementById('cv').toDataURL('image/png'); };

init().then(() => {
  if (new URLSearchParams(location.search).has('render')) return;
  // live preview in a browser
  let t0 = performance.now();
  const loop = now => { const t = ((now - t0) / 1000) % DUR; render(t); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
});
