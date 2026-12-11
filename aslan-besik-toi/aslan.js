'use strict';
// =====================================================================
//  Аслан · Бесік той — видео-шақыру (1080x1920, 30 fps, 50 s)
//  Барлық суреттер кодпен салынады (акварель стилі).
//  Мәтінді өзгерту үшін тек CFG бөлімін түзетіңіз.
// =====================================================================
const CFG = {
  name: 'АСЛАН',
  s1: { sub: 'БЕСІК ТОЙ' },
  s2: { head: 'Құрметті қонақтар!', list: ['АҒАЙЫН-ТУЫС,', 'БАУЫРЛАР,', 'ҚҰДА-ЖЕКЖАТ,', 'НАҒАШЫ-ЖИЕН,', 'БӨЛЕЛЕР,', 'ҚҰРБЫ-ҚҰРДАС,', 'ДОС-ЖАРАН,', 'ҰЖЫМДАСТАР,'] },
  s3: { pre: ['СІЗДЕРДІ', 'ҰЛЫМЫЗ'], name: 'АСЛАННЫҢ', post: ['БЕСІК ТОЙЫНА АРНАЛҒАН', 'САЛТАНАТТЫ АҚ', 'ДАСТАРХАНЫМЫЗДЫҢ', 'ҚАДІРЛІ ҚОНАҒЫ БОЛУҒА', 'ШАҚЫРАМЫЗ!'] },
  s4: { head: 'Той салтанаты:', lines: ['24 ҚАҢТАР 2027 ЖЫЛЫ', 'САҒАТ 14:00-ДЕ'] },
  s5: { head: 'Мекен-жайымыз:', lines: ['«АЛТЫН ЖҰЛДЫЗ»', 'ТОЙХАНАСЫ'] },
  s6: { head: 'Той иелері:', lines: ['ПАПА-МАМАСЫ:', 'ҚАНАТ – ГАУҺАР'] },
};
const W = 1080, H = 1920, FPS = 30, DUR = 50;
const SC = [[0, 8], [8, 16], [16, 26], [26, 34], [34, 42], [42, 50]];
const INK = '#4a3a34';

// ---------- utils ----------
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const R = mulberry32(20270124);
const rnd = (a, b) => a + (b - a) * R();
const pick = arr => arr[Math.floor(R() * arr.length)];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
const prog = (t, t0, d) => clamp((t - t0) / d);
const E = { out: t => 1 - Math.pow(1 - t, 3), inOut: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, back: t => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); } };
function gauss() { let u = 0, v = 0; while (!u) u = R(); while (!v) v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }
function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; }

// palette: [base, dark, light]
const C = {
  blue: ['#a6cdeb', '#6ea3cc', '#dcecf8'], blue2: ['#93c1e6', '#5d96c6', '#cfe5f6'],
  sage: ['#a9c2ab', '#7a9a80', '#d5e3d3'], sage2: ['#8fae95', '#66876d', '#c3d6c2'],
  cream: ['#f5ead9', '#d8c3a3', '#fffaf1'], peach: ['#f2cfb2', '#d9a47c', '#fbe9da'],
  brown: ['#8c6a54', '#664a39', '#a98a72'], bear: ['#c88f5f', '#9a663f', '#e7c29b'],
  euc: ['#8fae98', '#5f8270', '#c4d8c8'],
};

// ---------- watercolor helpers ----------
let NOISE;
function makeNoise() {
  const c = mk(256, 256), g = c.getContext('2d'), id = g.createImageData(256, 256);
  for (let i = 0; i < id.data.length; i += 4) { const v = 225 + R() * 30; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
  g.putImageData(id, 0, 0); return c;
}
// fill a Path2D with a watercolor-like wash; box = [x,y,w,h]
function wc(g, path, col, box, { blots = 7, edge = 3, dir = 0.3, alpha = 1 } = {}) {
  const [x, y, w, h] = box, [base, dark, light] = col;
  g.save(); g.globalAlpha = alpha; g.clip(path);
  const gr = g.createLinearGradient(x, y, x + w * dir, y + h);
  gr.addColorStop(0, light); gr.addColorStop(.45, base); gr.addColorStop(1, dark);
  g.fillStyle = gr; g.fillRect(x - 4, y - 4, w + 8, h + 8);
  for (let i = 0; i < blots; i++) {
    const cx = x + rnd(0, w), cy = y + rnd(0, h), r = rnd(.15, .5) * Math.max(w, h);
    const rg = g.createRadialGradient(cx, cy, 0, cx, cy, r), c = R() < .55 ? light : dark;
    rg.addColorStop(0, hexA(c, rnd(.18, .4))); rg.addColorStop(1, hexA(c, 0));
    g.fillStyle = rg; g.fillRect(x - 4, y - 4, w + 8, h + 8);
  }
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = alpha * .55;
  g.fillStyle = g.createPattern(NOISE, 'repeat'); g.fillRect(x - 4, y - 4, w + 8, h + 8);
  g.restore();
  if (edge) { g.save(); g.globalAlpha = alpha; g.strokeStyle = hexA(dark, .45); g.lineWidth = edge; g.filter = 'blur(0.8px)'; g.stroke(path); g.restore(); }
}
function circlePath(x, y, rx, ry = rx, rot = 0) { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); return p; }

// ---------- paper ----------
function deform(pts, depth, variance) {
  for (let d = 0; d < depth; d++) {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length]; out.push(a);
      const len = Math.hypot(b.x - a.x, b.y - a.y), v = (a.v + b.v) / 2;
      out.push({ x: (a.x + b.x) / 2 + gauss() * len * v * variance, y: (a.y + b.y) / 2 + gauss() * len * v * variance, v: v * rnd(.85, 1.15) });
    }
    pts = out;
  }
  return pts;
}
function wcBlob(g, cx, cy, rx, ry, rgb, alpha, layers = 24) {
  let base = [];
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; base.push({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry, v: rnd(.5, 1.4) }); }
  base = deform(base, 3, .3);
  for (let l = 0; l < layers; l++) {
    const p = deform(base, 3, .28);
    g.fillStyle = `rgba(${rgb},${alpha})`; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)); g.closePath(); g.fill();
  }
}
function makePaper() {
  const c = mk(W, H), g = c.getContext('2d');
  g.fillStyle = '#faf8f3'; g.fillRect(0, 0, W, H);
  const sage = '178,216,192', mint = '192,228,210', blue = '190,222,244', pale = '206,231,247';
  for (const [x, y, rx, ry, col, a] of [[220, 130, 320, 200, sage, .011], [780, 170, 340, 210, mint, .011], [520, 360, 280, 150, sage, .008], [960, 520, 200, 180, mint, .008], [90, 470, 190, 150, sage, .008],
    [40, 1050, 180, 280, blue, .009], [1060, 1150, 150, 300, blue, .009], [540, 1860, 520, 190, pale, .012], [170, 1720, 280, 200, blue, .009], [940, 1720, 240, 220, blue, .008]]) wcBlob(g, x, y, rx, ry, col, a, 20);
  for (let i = 0; i < 40; i++) { // tiny paint speckles
    g.fillStyle = `rgba(150,190,170,${rnd(.08, .25)})`; g.beginPath(); g.arc(rnd(100, 980), rnd(20, 560), rnd(1.5, 4), 0, 7); g.fill();
  }
  // cold-press paper grain
  const id = g.getImageData(0, 0, W, H), d = id.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, n = (R() - .5) * 9 + Math.sin(x * .9 + y * .35) * 1.2 + Math.sin(y * 1.1 - x * .3) * 1.2;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  g.putImageData(id, 0, 0);
  g.filter = 'blur(0.4px)'; g.drawImage(c, 0, 0); g.filter = 'none';
  return c;
}

// ---------- sprites ----------
function makeFlag(col) {
  const w = 140, h = 190, c = mk(w + 10, h + 10), g = c.getContext('2d');
  g.translate(5, 5);
  const p = new Path2D(); p.moveTo(0, 0); p.lineTo(w, 0); p.lineTo(w - 4, h); p.lineTo(w / 2, h - 46); p.lineTo(4, h); p.closePath();
  wc(g, p, col, [0, 0, w, h], { blots: 6, dir: .2 });
  // vertical brush streaks
  g.save(); g.clip(p); g.globalAlpha = .12; g.strokeStyle = col[1]; g.lineWidth = 2;
  for (let x = 6; x < w; x += rnd(6, 12)) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + rnd(-3, 3), h); g.stroke(); }
  g.restore();
  g.fillStyle = hexA(col[1], .35); g.fillRect(0, 0, w, 12);
  return c;
}
function makeEuc() {
  const w = 460, h = 640, c = mk(w, h), g = c.getContext('2d');
  const P0 = [6, 630], P1 = [150, 340], P2 = [400, 92];
  const at = t => [(1 - t) ** 2 * P0[0] + 2 * (1 - t) * t * P1[0] + t * t * P2[0], (1 - t) ** 2 * P0[1] + 2 * (1 - t) * t * P1[1] + t * t * P2[1]];
  g.strokeStyle = '#9b8862'; g.lineCap = 'round';
  for (let i = 0; i < 40; i++) { const a = at(i / 40), b = at((i + 1) / 40); g.lineWidth = 6.5 - i * .11; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
  const leaves = [];
  const ts = [.18, .36, .52, .66, .79, .9];
  ts.forEach((t, i) => {
    const [x, y] = at(t), [x2, y2] = at(t + .01), ang = Math.atan2(y2 - y, x2 - x);
    const r = lerp(66, 42, i / ts.length);
    for (const side of [-1, 1]) {
      if (i === ts.length - 1 && side > 0) continue;
      const rr = r * (side > 0 ? 1 : .9), off = rr + 8, la = ang + side * (1.0 + i * .05);
      const lx = x + Math.cos(la) * off, ly = y + Math.sin(la) * off;
      leaves.push([x, y, lx, ly, rr, la]);
    }
  });
  const [tx, ty] = at(1); leaves.push([tx, ty, tx + 18, ty - 30, 34, -1.0]);
  leaves.forEach(([sx, sy, x, y, r, la], i) => {
    g.strokeStyle = '#9b8862'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(sx, sy); g.lineTo(x - Math.cos(la) * r * .8, y - Math.sin(la) * r * .8); g.stroke();
    const col = i % 3 === 1 ? ['#a9c4b2', '#7c9e8a', '#d4e3d8'] : i % 3 === 2 ? C.sage2 : ['#7fa08c', '#567a66', '#aac5b4'];
    const p = circlePath(x, y, r, r * .9, la);
    wc(g, p, col, [x - r, y - r, r * 2, r * 2], { blots: 4, edge: 2.5, dir: .7 });
    g.save(); g.globalAlpha = .3; g.strokeStyle = '#e8f0ea'; g.lineWidth = 1.8;
    g.beginPath(); g.moveTo(x - Math.cos(la) * r * .75, y - Math.sin(la) * r * .75); g.lineTo(x + Math.cos(la) * r * .55, y + Math.sin(la) * r * .55); g.stroke(); g.restore();
  });
  return c;
}
function drawBalloonShape(g, x, y, r, col) {
  const p = new Path2D();
  p.moveTo(x, y - r * 1.12);
  p.bezierCurveTo(x + r * 1.05, y - r * 1.12, x + r * 1.08, y + r * .35, x + r * .14, y + r * 1.05);
  p.lineTo(x - r * .14, y + r * 1.05);
  p.bezierCurveTo(x - r * 1.08, y + r * .35, x - r * 1.05, y - r * 1.12, x, y - r * 1.12);
  wc(g, p, col, [x - r, y - r * 1.15, r * 2, r * 2.2], { blots: 4, edge: 2.5, dir: .5 });
  const hl = g.createRadialGradient(x - r * .38, y - r * .5, 1, x - r * .38, y - r * .5, r * .55);
  hl.addColorStop(0, 'rgba(255,255,255,.7)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = hl; g.fill(p);
  g.fillStyle = col[1]; g.beginPath(); g.moveTo(x - r * .13, y + r * 1.15); g.lineTo(x + r * .13, y + r * 1.15); g.lineTo(x, y + r * 1.03); g.closePath(); g.fill();
}
function makeBunch(spec, knot, tailLen = 140) {
  // spec: [x,y,r,colKey]; strings meet at knot then dangle
  const xs = spec.map(s => s[0]), ys = spec.map(s => s[1]);
  const w = Math.max(...xs.map((x, i) => x + spec[i][2])) + 40, h = knot[1] + tailLen + 20;
  const c = mk(w, h), g = c.getContext('2d');
  g.strokeStyle = '#a78f78'; g.lineWidth = 2;
  for (const [x, y, r] of spec) { g.beginPath(); g.moveTo(x, y + r * 1.15); g.quadraticCurveTo((x + knot[0]) / 2 + rnd(-15, 15), (y + knot[1]) / 2 + 30, knot[0], knot[1]); g.stroke(); }
  for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(knot[0], knot[1]); let px = knot[0]; for (let k = 1; k <= 10; k++) { px += rnd(-6, 6); g.lineTo(px + (i - 1.5) * k * 1.6, knot[1] + k * tailLen / 10); } g.stroke(); }
  for (const [x, y, r, ck] of spec.slice().sort((a, b) => a[1] - b[1])) drawBalloonShape(g, x, y, r, C[ck]);
  return c;
}
function makeHotAir() {
  const w = 720, h = 720, cx = 360, c = mk(w, h), g = c.getContext('2d');
  const top = 20, mid = 200, bot = 375;
  const hw = y => y < mid ? 245 * Math.sqrt(Math.max(0, 1 - ((mid - y) / (mid - top)) ** 2)) : 95 + 150 * Math.cos(((y - mid) / (bot - mid)) * Math.PI / 2);
  // side balloon clusters (behind basket ropes)
  const cl = [[cx - 205, 300, 34, 'sage'], [cx - 238, 372, 42, 'cream'], [cx - 192, 430, 38, 'blue'], [cx - 268, 445, 30, 'blue'],
    [cx + 212, 300, 40, 'blue'], [cx + 240, 378, 40, 'cream'], [cx + 196, 438, 34, 'sage'], [cx + 268, 450, 28, 'blue']];
  g.strokeStyle = '#a78f78'; g.lineWidth = 2;
  for (const [x, y, r] of cl) { const kx = x < cx ? cx - 128 : cx + 128; g.beginPath(); g.moveTo(x, y + r * 1.1); g.quadraticCurveTo((x + kx) / 2, y + 60, kx, 528); g.stroke(); }
  for (const [x, y, r, k] of cl) drawBalloonShape(g, x, y, r, C[k]);
  // envelope
  const env = new Path2D();
  for (let y = top; y <= bot; y += 3) { const x = cx + hw(y); y === top ? env.moveTo(cx, top) : env.lineTo(x, y); }
  for (let y = bot; y >= top; y -= 3) env.lineTo(cx - hw(y), y);
  env.closePath();
  const bounds = [-1, -.74, -.3, .3, .74, 1], cols = [C.sage, C.blue, C.sage2, C.blue, C.sage];
  for (let i = 0; i < 5; i++) {
    const p = new Path2D();
    for (let y = top; y <= bot; y += 3) { const x = cx + hw(y) * bounds[i]; y === top ? p.moveTo(x, y) : p.lineTo(x, y); }
    for (let y = bot; y >= top; y -= 3) p.lineTo(cx + hw(y) * bounds[i + 1], y);
    p.closePath();
    g.save(); g.clip(env); wc(g, p, cols[i], [cx - 250, top, 500, bot - top], { blots: 5, edge: 2, dir: .1 }); g.restore();
  }
  g.save(); g.clip(env);
  let sh = g.createRadialGradient(cx - 90, 110, 10, cx - 90, 110, 260); sh.addColorStop(0, 'rgba(255,255,255,.35)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = sh; g.fillRect(0, 0, w, h);
  sh = g.createLinearGradient(cx + 60, 0, cx + 250, 0); sh.addColorStop(0, 'rgba(40,70,60,0)'); sh.addColorStop(1, 'rgba(40,70,60,.16)');
  g.fillStyle = sh; g.fillRect(0, 0, w, h);
  g.globalAlpha = .25; g.strokeStyle = '#ffffff'; g.lineWidth = 2;
  for (const b of [-.88, -.52, -.12, .12, .52, .88]) { g.beginPath(); for (let y = top + 6; y <= bot; y += 4) { const x = cx + hw(y) * b; y === top + 6 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }
  g.restore();
  g.strokeStyle = 'rgba(95,120,105,.5)'; g.lineWidth = 3; g.stroke(env);
  // garland with peach pennants
  const ry = x => 222 + Math.sin((x - (cx - 240)) / 480 * Math.PI) * 30;
  for (let i = 0; i < 5; i++) {
    const x = cx - 160 + i * 80, big = i === 2, tw = big ? 70 : 58, th = big ? 92 : 72, y = ry(x);
    const p = new Path2D(); p.moveTo(x - tw / 2, y); p.lineTo(x + tw / 2, y); p.lineTo(x, y + th); p.closePath();
    wc(g, p, C.peach, [x - tw / 2, y, tw, th], { blots: 2, edge: 2 });
    g.save(); g.setLineDash([5, 5]); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(x - tw / 2 + 9, y + 6); g.lineTo(x, y + th - 14); g.lineTo(x + tw / 2 - 9, y + 6); g.stroke(); g.restore();
  }
  g.strokeStyle = '#b39878'; g.lineWidth = 5; g.beginPath();
  for (let x = cx - 240; x <= cx + 240; x += 6) x === cx - 240 ? g.moveTo(x, ry(x)) : g.lineTo(x, ry(x)); g.stroke();
  g.strokeStyle = '#e2d2bc'; g.lineWidth = 2; g.setLineDash([6, 6]); g.stroke(); g.setLineDash([]);
  // skirt
  const sk = new Path2D(); sk.moveTo(cx - 95, bot - 4); sk.lineTo(cx + 95, bot - 4); sk.lineTo(cx + 82, bot + 20); sk.lineTo(cx - 82, bot + 20); sk.closePath();
  wc(g, sk, C.sage2, [cx - 95, bot - 4, 190, 24], { blots: 2, edge: 2 });
  // ropes
  g.strokeStyle = '#8f775f'; g.lineWidth = 2.5;
  for (const [a, b] of [[-80, -122], [-30, -45], [30, 45], [80, 122]]) { g.beginPath(); g.moveTo(cx + a, bot + 18); g.lineTo(cx + b, 520); g.stroke(); }
  // bear (behind the basket)
  const bear = C.bear;
  for (const s of [-1, 1]) { wc(g, circlePath(cx + s * 46, 410, 23), bear, [cx + s * 46 - 23, 387, 46, 46], { blots: 2, edge: 2 }); g.fillStyle = hexA('#f2cfb0', .9); g.beginPath(); g.arc(cx + s * 46, 412, 12, 0, 7); g.fill(); }
  wc(g, circlePath(cx, 520, 66, 34), bear, [cx - 66, 486, 132, 68], { blots: 2, edge: 2 });
  wc(g, circlePath(cx, 458, 60, 56), bear, [cx - 60, 402, 120, 112], { blots: 3, edge: 2.5, dir: .6 });
  g.fillStyle = '#efd2b0'; g.beginPath(); g.ellipse(cx, 478, 28, 20, 0, 0, 7); g.fill();
  g.fillStyle = '#4b3328'; g.beginPath(); g.ellipse(cx, 468, 9, 6.5, 0, 0, 7); g.fill();
  g.beginPath(); g.arc(cx - 20, 448, 5.5, 0, 7); g.arc(cx + 20, 448, 5.5, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(cx - 18, 446, 1.8, 0, 7); g.arc(cx + 22, 446, 1.8, 0, 7); g.fill();
  g.strokeStyle = '#4b3328'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(cx, 474); g.lineTo(cx, 482); g.arc(cx - 6, 482, 6, 0, Math.PI * .9); g.moveTo(cx, 482); g.arc(cx + 6, 482, 6, Math.PI, Math.PI * .1, true); g.stroke();
  g.fillStyle = 'rgba(240,140,140,.45)'; g.beginPath(); g.ellipse(cx - 36, 472, 11, 7, 0, 0, 7); g.ellipse(cx + 36, 472, 11, 7, 0, 0, 7); g.fill();
  // basket
  const bk = new Path2D(); bk.moveTo(cx - 132, 538); bk.lineTo(cx + 132, 538); bk.lineTo(cx + 112, 680); bk.quadraticCurveTo(cx + 110, 692, cx + 96, 692); bk.lineTo(cx - 96, 692); bk.quadraticCurveTo(cx - 110, 692, cx - 112, 680); bk.closePath();
  wc(g, bk, C.brown, [cx - 132, 538, 264, 154], { blots: 5, edge: 3, dir: .2 });
  g.save(); g.clip(bk); g.globalAlpha = .22; g.strokeStyle = '#3e2a1f'; g.lineWidth = 1.5;
  for (let y = 552; y < 692; y += 14) { g.beginPath(); g.moveTo(cx - 140, y); g.lineTo(cx + 140, y); g.stroke(); }
  for (let y = 538, r = 0; y < 692; y += 14, r++) for (let x = cx - 140 + (r % 2) * 9; x < cx + 140; x += 18) { g.beginPath(); g.moveTo(x, y + 2); g.lineTo(x, y + 12); g.stroke(); }
  g.restore();
  const rim = new Path2D(); rim.roundRect(cx - 142, 516, 284, 26, 13);
  wc(g, rim, C.brown, [cx - 142, 516, 284, 26], { blots: 2, edge: 2 });
  // paw on the rim (right) + bow tie
  wc(g, circlePath(cx + 62, 520, 18, 14), bear, [cx + 44, 506, 36, 28], { blots: 1, edge: 2 });
  for (const s of [-1, 1]) { const p = new Path2D(); p.moveTo(cx, 510); p.lineTo(cx + s * 26, 496); p.lineTo(cx + s * 26, 524); p.closePath(); wc(g, p, C.blue2, [cx - 26, 496, 52, 28], { blots: 1, edge: 2 }); }
  g.fillStyle = '#5d96c6'; g.beginPath(); g.arc(cx, 510, 7, 0, 7); g.fill();
  return c;
}
function drawWave(g, cx, cy, t) { // bear's waving arm (sprite coordinates)
  const a = -0.35 + Math.sin(t * 5.2) * 0.32;
  g.save(); g.translate(cx - 46, 508); g.rotate(a);
  const p = new Path2D(); p.roundRect(-15, -66, 30, 72, 15);
  wc(g, p, C.bear, [-15, -66, 30, 72], { blots: 1, edge: 2 });
  g.fillStyle = '#efd2b0'; g.beginPath(); g.ellipse(0, -52, 9, 10, 0, 0, 7); g.fill();
  g.restore();
}
function makeBlocks() {
  const w = 300, h = 720, c = mk(w, h), g = c.getContext('2d');
  const letters = [['B', C.blue2], ['A', C.sage2], ['B', C.blue2], ['Y', C.peach]];
  const offs = [14, 0, 20, 6];
  for (let i = 3; i >= 0; i--) {
    const x = offs[i], y = 10 + i * 172, s = 160, d = 42;
    // top face
    const tp = new Path2D(); tp.moveTo(x, y); tp.lineTo(x + d, y - 22); tp.lineTo(x + s + d, y - 22); tp.lineTo(x + s, y); tp.closePath();
    wc(g, tp, C.cream, [x, y - 22, s + d, 22], { blots: 1, edge: 2 });
    // side face
    const sp = new Path2D(); sp.moveTo(x + s, y); sp.lineTo(x + s + d, y - 22); sp.lineTo(x + s + d, y + s - 22); sp.lineTo(x + s, y + s); sp.closePath();
    wc(g, sp, ['#e6d6bd', '#c9b08d', '#f2e6d3'], [x + s, y - 22, d, s], { blots: 1, edge: 2 });
    // front face
    const fp = new Path2D(); fp.rect(x, y, s, s);
    wc(g, fp, C.cream, [x, y, s, s], { blots: 3, edge: 2.5 });
    const [L, col] = letters[i];
    g.strokeStyle = hexA(col[0], .9); g.lineWidth = 9; g.beginPath(); g.roundRect(x + 13, y + 13, s - 26, s - 26, 12); g.stroke();
    g.font = '104px ALI'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col[1];
    g.fillText(L, x + s / 2, y + s / 2 + 6);
    g.save(); g.globalAlpha = .55; g.translate(x + s + d / 2, y + s / 2 - 10); g.transform(.3, -.5, 0, 1, 0, 0);
    g.fillStyle = col[0]; g.fillText(letters[(i + 1) % 4][0], 0, 0); g.restore();
  }
  return c;
}
function makeRainbow() {
  const w = 680, h = 400, cx = 340, cy = 330, c = mk(w, h), g = c.getContext('2d');
  const bands = [[270, '#b4d5ee'], [232, '#f2d2b6'], [194, '#b8cfba'], [156, '#cfe3f3']];
  for (const [r, col] of bands) {
    const p = new Path2D(); p.arc(cx, cy, r, Math.PI, 0); p.arc(cx, cy, r - 38, 0, Math.PI, true); p.closePath();
    const dk = hexA(col, 1);
    wc(g, p, [col, shade(col, -.18), shade(col, .25)], [cx - r, cy - r, r * 2, r], { blots: 4, edge: 2 });
  }
  g.fillStyle = 'rgba(255,255,255,.8)';
  for (let i = 0; i < 26; i++) { const a = rnd(Math.PI * 1.05, Math.PI * 1.95), r = rnd(130, 270); g.beginPath(); g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, rnd(1.5, 3), 0, 7); g.fill(); }
  for (const x of [cx - 250, cx + 250]) drawCloud(g, x, cy + 8, 1);
  return c;
}
function shade(hex, k) { const n = parseInt(hex.slice(1), 16); const f = v => Math.round(clamp(k < 0 ? v * (1 + k) : v + (255 - v) * k, 0, 255)); const r = f(n >> 16 & 255), gg = f(n >> 8 & 255), b = f(n & 255); return '#' + ((1 << 24) + (r << 16) + (gg << 8) + b).toString(16).slice(1); }
function drawCloud(g, x, y, s) {
  const p = new Path2D();
  for (const [dx, dy, r] of [[-70, 10, 42], [-30, -22, 52], [24, -30, 56], [70, 0, 44], [0, 16, 48], [-90, 30, 28], [96, 28, 30]]) { p.moveTo(x + dx * s + r * s, y + dy * s); p.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); }
  wc(g, p, ['#eef6fc', '#9cc6e6', '#ffffff'], [x - 130 * s, y - 90 * s, 260 * s, 150 * s], { blots: 3, edge: 2.5, dir: 0 });
  const b = g.createLinearGradient(0, y - 10 * s, 0, y + 60 * s); b.addColorStop(0, 'rgba(120,170,215,0)'); b.addColorStop(1, 'rgba(120,170,215,.35)');
  g.save(); g.clip(p); g.fillStyle = b; g.fillRect(x - 140 * s, y - 100 * s, 280 * s, 170 * s); g.restore();
}
function makeGift() {
  const w = 300, h = 330, c = mk(w, h), g = c.getContext('2d');
  const bx = 40, by = 130, bw = 220, bh = 200;
  const box = new Path2D(); box.rect(bx, by + 30, bw, bh - 30);
  wc(g, box, C.peach, [bx, by + 30, bw, bh - 30], { blots: 4 });
  const lid = new Path2D(); lid.rect(bx - 12, by, bw + 24, 40);
  wc(g, lid, ['#f6dcc4', '#d9a47c', '#fff2e6'], [bx - 12, by, bw + 24, 40], { blots: 2 });
  const rib = new Path2D(); rib.rect(bx + bw / 2 - 22, by, 44, bh);
  wc(g, rib, C.blue, [bx + bw / 2 - 22, by, 44, bh], { blots: 2, edge: 2 });
  const bcx = bx + bw / 2, bcy = by - 6;
  for (const s of [-1, 1]) {
    const loop = new Path2D(); loop.moveTo(bcx, bcy); loop.bezierCurveTo(bcx + s * 40, bcy - 110, bcx + s * 140, bcy - 70, bcx + s * 100, bcy + 2); loop.bezierCurveTo(bcx + s * 80, bcy + 22, bcx + s * 30, bcy + 14, bcx, bcy); loop.closePath();
    wc(g, loop, C.blue, [bcx - 140, bcy - 110, 280, 130], { blots: 2, edge: 2.5 });
    const tail = new Path2D(); tail.moveTo(bcx, bcy + 4); tail.quadraticCurveTo(bcx + s * 40, bcy + 60, bcx + s * 52, bcy + 110); tail.lineTo(bcx + s * 26, bcy + 100); tail.quadraticCurveTo(bcx + s * 20, bcy + 50, bcx, bcy + 14); tail.closePath();
    wc(g, tail, C.blue2, [bcx - 60, bcy, 120, 120], { blots: 1, edge: 2 });
  }
  wc(g, circlePath(bcx, bcy + 2, 22, 18), C.blue2, [bcx - 22, bcy - 16, 44, 36], { blots: 1, edge: 2 });
  return c;
}
function makeRomper() {
  const w = 260, h = 340, c = mk(w, h), g = c.getContext('2d');
  const p = new Path2D();
  p.moveTo(92, 22); p.quadraticCurveTo(130, 62, 168, 22); p.lineTo(214, 36); p.lineTo(254, 96); p.lineTo(224, 126); p.lineTo(202, 106);
  p.lineTo(206, 246); p.quadraticCurveTo(204, 300, 162, 322); p.lineTo(98, 322); p.quadraticCurveTo(56, 300, 54, 246);
  p.lineTo(58, 106); p.lineTo(36, 126); p.lineTo(6, 96); p.lineTo(46, 36); p.closePath();
  wc(g, p, C.blue, [6, 22, 248, 300], { blots: 6 });
  g.save(); g.clip(p);
  g.strokeStyle = hexA('#e8b994', .95); g.lineWidth = 10;
  g.beginPath(); g.moveTo(92, 22); g.quadraticCurveTo(130, 62, 168, 22); g.stroke();
  g.lineWidth = 7; g.strokeStyle = hexA('#f5ead9', .95);
  g.beginPath(); g.moveTo(240, 112); g.lineTo(222, 92); g.moveTo(20, 112); g.lineTo(38, 92); g.stroke();
  g.strokeStyle = hexA('#e8b994', .9); g.beginPath(); g.moveTo(248, 104); g.lineTo(230, 84); g.moveTo(12, 104); g.lineTo(30, 84); g.stroke();
  g.restore();
  g.fillStyle = '#f5ead9'; for (const x of [112, 130, 148]) { g.beginPath(); g.arc(x, 308, 4.5, 0, 7); g.fill(); }
  g.save(); g.translate(130, 150); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 9 : 22; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.restore();
  return c;
}
function makeCalendar() {
  const s = 240, c = mk(s, s), g = c.getContext('2d'), col = '#7db6dd';
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.strokeStyle = col; g.lineWidth = 9;
  g.beginPath(); g.roundRect(18, 34, 170, 160, 16); g.stroke();
  g.fillStyle = col; g.beginPath(); g.roundRect(18, 34, 170, 40, [16, 16, 0, 0]); g.fill();
  for (const x of [58, 148]) { g.fillStyle = '#ffffff'; g.fillRect(x - 9, 14, 18, 42); g.strokeStyle = col; g.lineWidth = 7; g.beginPath(); g.roundRect(x - 7, 14, 14, 40, 7); g.stroke(); }
  g.fillStyle = col;
  for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) if (!(r === 2 && k > 1)) g.fillRect(40 + k * 36, 92 + r * 32, 22, 18);
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(178, 182, 50, 0, 7); g.fill();
  g.strokeStyle = col; g.lineWidth = 9; g.beginPath(); g.arc(178, 182, 44, 0, 7); g.stroke();
  g.lineWidth = 7; g.beginPath(); g.moveTo(178, 156); g.lineTo(178, 184); g.lineTo(198, 196); g.stroke();
  return c;
}

// ---------- typed text ----------
const MC = mk(10, 10).getContext('2d');
function textLine(str, family, size, { spacing = 0, maxW = 9999, color = INK } = {}) {
  MC.font = `${size}px ${family}`; MC.letterSpacing = spacing + 'px';
  while (MC.measureText(str).width > maxW && size > 20) { size -= 2; MC.font = `${size}px ${family}`; }
  const tw = Math.ceil(MC.measureText(str).width);
  const chars = [...str], xs = [0];
  for (let i = 1; i <= chars.length; i++) xs.push(MC.measureText(chars.slice(0, i).join('')).width);
  const pad = Math.ceil(size * .7), cw = tw + pad * 2, ch = Math.ceil(size * 2.2);
  const c = mk(cw, ch), g = c.getContext('2d');
  g.font = `${size}px ${family}`; g.letterSpacing = spacing + 'px'; g.textBaseline = 'middle';
  g.shadowColor = 'rgba(255,255,255,.9)'; g.shadowBlur = 10; g.fillStyle = 'rgba(255,255,255,.7)'; g.fillText(str, pad, ch / 2);
  g.shadowBlur = 0; g.shadowColor = 'transparent'; g.fillStyle = color; g.fillText(str, pad, ch / 2);
  return { c, w: cw, h: ch, tw, pad, xs, n: chars.length, size };
}
// lines: [{sp, y, t0, cps}] ; returns end time
function schedule(lines, t0, gap = .15) {
  let t = t0;
  for (const L of lines) { L.t0 = t; L.d = L.sp.n / L.cps; t += L.d + gap; }
  return t;
}
function drawTyped(g, L, t, alpha) {
  if (alpha <= 0 || t < L.t0) return;
  const k = clamp((t - L.t0) / L.d) * L.sp.n, i = Math.floor(k), f = k - i, sp = L.sp;
  const x0 = 540 - sp.w / 2, y0 = L.y - sp.h / 2;
  g.save(); g.globalAlpha = alpha;
  if (i >= sp.n) g.drawImage(sp.c, x0, y0);
  else {
    const wFull = sp.pad + sp.xs[i] + 2;
    if (i > 0) g.drawImage(sp.c, 0, 0, wFull, sp.h, x0, y0, wFull, sp.h);
    const wNext = sp.pad + sp.xs[i + 1] + 2 + (i + 1 === sp.n ? sp.pad : 0);
    g.globalAlpha = alpha * f;
    g.drawImage(sp.c, wFull, 0, Math.max(1, wNext - wFull), sp.h, x0 + wFull, y0, Math.max(1, wNext - wFull), sp.h);
  }
  g.restore();
}

// ---------- scene layout ----------
let S = {}; // sprites
const SCENES = [];
function deco(type, x, y, opt = {}) { return { type, x, y, s: 1, ...opt }; }
function buildScenes() {
  const base = { L: deco('balL', -70, 730), blocks: deco('blocks', -38, 1296), R: deco('balR', 845, 1320), gift: deco('gift', 815, 1600), romR: deco('romper', 955, 720, { rot: -.12 }), rainB: deco('rainbow', 200, 1545, { s: 1 }) };
  const hotTop = deco('hot', 180, 318), flags = deco('bunting', 0, 0);
  const T = (str, fam, size, y, cps, opt) => ({ sp: textLine(str, fam, size, opt), y, cps });
  const caps = (str, size, y, cps = 24, maxW = 760) => T(str, 'CSC', size, y, cps, { spacing: 2, maxW });
  const script = (str, size, y, cps = 11, maxW = 900) => T(str, 'GVK', size, y, cps, { maxW });

  // 1 — name
  let lines = [T(CFG.name, 'CSC', 176, 1225, 5, { spacing: 14, maxW: 820 }), caps(CFG.s1.sub, 78, 1432, 10)];
  schedule(lines, SC[0][0] + 1.0, .1);
  SCENES.push({ range: SC[0], decos: [flags, hotTop, base.L, base.romR, base.blocks, base.R, base.gift, base.rainB], lines });
  // 2 — guests
  lines = [script(CFG.s2.head, 124, 702, 12)];
  const s2list = CFG.s2.list.map((s, i) => caps(s, 66, 905 + i * 74, 30));
  let e = schedule(lines, SC[1][0] + .9);
  schedule(s2list, e + .5, .02);
  SCENES.push({ range: SC[1], decos: [flags, deco('rainbow', 200, 238, { s: 1 }), base.L, deco('romper', 955, 860, { rot: -.12 }), base.blocks, base.R, base.gift], lines: lines.concat(s2list), divider: { y: 812, t0: e + .05 } });
  // 3 — invitation text
  lines = [caps(CFG.s3.pre[0], 54, 1066, 22), caps(CFG.s3.pre[1], 54, 1140, 22), T(CFG.s3.name, 'CSC', 98, 1252, 9, { spacing: 6, maxW: 720 }),
    ...CFG.s3.post.map((s, i) => caps(s, 54, 1378 + i * 78, 26, 700))];
  schedule(lines, SC[2][0] + .9, .08);
  SCENES.push({ range: SC[2], decos: [flags, hotTop, deco('balL', -70, 760), deco('romper', -40, 1600, { rot: .1 }), deco('balR', 850, 1345), base.gift], lines });
  // 4 — date
  lines = [script(CFG.s4.head, 128, 1190, 11), ...CFG.s4.lines.map((s, i) => caps(s, 62, 1318 + i * 72, 18, 600))];
  e = schedule(lines, SC[3][0] + .9, .15);
  SCENES.push({ range: SC[3], decos: [flags, hotTop, base.L, base.blocks, base.R, base.gift, deco('rainbow', 200, 1610), deco('calendar', 430, 1418, { pop: e })], lines });
  // 5 — address
  lines = [script(CFG.s5.head, 128, 718, 11), ...CFG.s5.lines.map((s, i) => caps(s, 70, 880 + i * 78, 18))];
  schedule(lines, SC[4][0] + .9, .15);
  SCENES.push({ range: SC[4], decos: [flags, base.L, base.romR, base.blocks, base.R, base.gift, deco('hot', 180, 1135, { rise: true })], lines });
  // 6 — hosts
  lines = [script(CFG.s6.head, 128, 1180, 11), ...CFG.s6.lines.map((s, i) => caps(s, 70, 1322 + i * 80, 18))];
  schedule(lines, SC[5][0] + .9, .2);
  SCENES.push({ range: SC[5], decos: [flags, hotTop, base.L, base.romR, base.blocks, base.R, base.gift, base.rainB], lines, last: true });
}

// ---------- drawing ----------
function drawBunting(g, t, a) {
  g.save(); g.globalAlpha = a;
  const sy = x => 16 + Math.sin((x + 40) / 1160 * Math.PI) * 26;
  g.strokeStyle = '#a3866a'; g.lineWidth = 3; g.beginPath();
  for (let x = -40; x <= 1120; x += 10) x === -40 ? g.moveTo(x, sy(x)) : g.lineTo(x, sy(x)); g.stroke();
  const xs = [168, 331, 495, 659, 822];
  xs.forEach((x, i) => {
    const f = S.flags[i % S.flags.length];
    g.save(); g.translate(x + 72, sy(x + 72) - 4); g.rotate(Math.sin(t * 1.7 + i * 1.3) * .035 + (i - 2) * .025);
    g.drawImage(f, -f.width / 2, -6); g.restore();
  });
  g.restore();
}
function drawDeco(g, d, t, a, st) {
  if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  const k = E.out(clamp(a));
  switch (d.type) {
    case 'bunting': g.restore(); drawBunting(g, t, a); return;
    case 'hot': {
      const bob = Math.sin(t * 1.3) * 10, rot = Math.sin(t * .9) * .018;
      const rise = d.rise ? (1 - E.out(prog(t, st, 1.4))) * 260 : (1 - k) * 30;
      g.translate(d.x + 360, d.y + 360 + bob + rise); g.rotate(rot); g.translate(-360, -360);
      g.drawImage(S.hot, 0, 0); drawWave(g, 360, 0, t);
      break;
    }
    case 'balL': case 'balR': {
      const sp = d.type === 'balL' ? S.balL : S.balR, piv = d.type === 'balL' ? S.balLknot : S.balRknot;
      g.translate(d.x + piv[0], d.y + piv[1] + (1 - k) * 40); g.rotate(Math.sin(t * 1.1 + d.x) * .035);
      g.drawImage(sp, -piv[0], -piv[1]); break;
    }
    case 'blocks': g.translate(d.x, d.y + (1 - k) * 30); g.drawImage(S.blocks, 0, 0); break;
    case 'gift': g.translate(d.x, d.y + (1 - k) * 30); g.drawImage(S.gift, 0, 0); break;
    case 'romper': g.translate(d.x + 130, d.y + 30 + (1 - k) * 20); g.rotate((d.rot || 0) + Math.sin(t * 1.4) * .03); g.drawImage(S.romper, -130, -30); break;
    case 'rainbow': {
      g.translate(d.x, d.y + (1 - k) * 25); g.drawImage(S.rainbow, 0, 0);
      g.globalAlpha = a * .9;
      for (let i = 0; i < 6; i++) { const tw = Math.pow(Math.max(0, Math.sin(t * 2.2 + i * 1.7)), 4); if (tw < .05) continue; const an = Math.PI * (1.1 + i * .16), r = 200 + (i % 3) * 30, z = 26 * tw; g.drawImage(S.spark, 340 + Math.cos(an) * r - z / 2, 330 + Math.sin(an) * r - z / 2, z, z); }
      break;
    }
    case 'calendar': {
      const p = prog(t, d.pop, .6); if (p <= 0) break;
      const s = E.back(p) * (1 + Math.sin(t * 2) * .015);
      g.globalAlpha = a * Math.min(1, p * 2); g.translate(d.x + 120, d.y + 120); g.scale(s, s); g.drawImage(S.calendar, -120, -120); break;
    }
  }
  g.restore();
}
function drawEuc(g, t) {
  const sw = Math.sin(t * .8) * .02;
  g.save(); g.translate(-30, 700); g.rotate(sw); g.scale(.66, .7); g.drawImage(S.euc, 0, -S.euc.height); g.restore();
  g.save(); g.translate(1110, 700); g.rotate(-sw); g.scale(-.66, .7); g.drawImage(S.euc, 0, -S.euc.height); g.restore();
}
function drawDivider(g, dv, t, a) {
  const k = E.inOut(prog(t, dv.t0, .55)); if (k <= 0) return;
  g.save(); g.globalAlpha = a * .85; g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = 2.2;
  const hw = 300 * k;
  g.beginPath(); g.moveTo(540 - hw, dv.y); g.lineTo(540 - 34, dv.y); g.moveTo(540 + 34, dv.y); g.lineTo(540 + hw, dv.y); g.stroke();
  for (const [dx, s] of [[-24, 6], [0, 10], [24, 6]]) { g.beginPath(); g.moveTo(540 + dx - s * 1.5, dv.y); g.lineTo(540 + dx, dv.y - s); g.lineTo(540 + dx + s * 1.5, dv.y); g.lineTo(540 + dx, dv.y + s); g.closePath(); g.fill(); }
  g.restore();
}

let PAPER, ctx;
function render(t) {
  const g = ctx;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  g.drawImage(PAPER, 0, 0);
  drawEuc(g, t);
  for (const sc of SCENES) {
    const [a0, a1] = sc.range;
    if (t < a0 - .01 || t > a1 + .01) continue;
    const exit = sc.last ? 1 : 1 - prog(t, a1 - .55, .5);
    sc.decos.forEach((d, i) => {
      const a = Math.min(exit, prog(t, a0 + .05 + i * .06, .7));
      drawDeco(g, d, t, a, a0);
    });
    if (sc.divider) drawDivider(g, sc.divider, t, exit);
    for (const L of sc.lines) drawTyped(g, L, t, exit);
  }
  const fin = 1 - prog(t, 0, .4), fout = prog(t, DUR - .6, .6), f = Math.max(fin, fout);
  if (f > 0) { g.globalAlpha = f; g.fillStyle = '#faf8f3'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
}
function makeSpark() {
  const c = mk(64, 64), g = c.getContext('2d'); g.translate(32, 32);
  const rg = g.createRadialGradient(0, 0, 0, 0, 0, 32); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(.3, 'rgba(255,255,255,.5)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rg; g.fillRect(-32, -32, 64, 64); return c;
}

async function init() {
  await Promise.all(['GVK', 'CSC', 'ALI'].map(f => document.fonts.load(`64px ${f}`, 'АсланҚұрметтіқонақтарӘҒҚҢӨҰҮҺІң BAY')));
  ctx = document.getElementById('cv').getContext('2d');
  NOISE = makeNoise();
  PAPER = makePaper();
  S.flags = [C.blue, C.blue2, ['#b2d6ef', '#6ea3cc', '#e2f0fa']].map(makeFlag);
  S.euc = makeEuc();
  S.hot = makeHotAir();
  S.balL = makeBunch([[40, 130, 88, 'sage'], [72, 285, 108, 'cream'], [208, 340, 98, 'blue'], [30, 430, 72, 'sage']], [150, 620], 140); S.balLknot = [150, 620];
  S.balR = makeBunch([[100, 110, 86, 'blue'], [205, 175, 92, 'cream'], [110, 268, 80, 'sage'], [226, 320, 64, 'blue']], [175, 470], 40); S.balRknot = [175, 470];
  S.blocks = makeBlocks();
  S.rainbow = makeRainbow();
  S.gift = makeGift();
  S.romper = makeRomper();
  S.calendar = makeCalendar();
  S.spark = makeSpark();
  buildScenes();
  window.READY = true;
}
window.DUR = DUR; window.FPS = FPS;
window.frameJPEG = (i, q = .94) => { render(i / FPS); return document.getElementById('cv').toDataURL('image/jpeg', q); };
window.framePNG = t => { render(t); return document.getElementById('cv').toDataURL('image/png'); };
init().then(() => {
  if (new URLSearchParams(location.search).has('render')) return;
  const t0 = performance.now();
  const loop = now => { render(((now - t0) / 1000) % DUR); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
});
