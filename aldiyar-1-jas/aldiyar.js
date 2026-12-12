// Алдияр · 1 жас тұсау кесер · video invitation (1080x1920, 30 fps)
// Pictures: the client's seven watercolour pictures, cut into layers by layers.py (sprites.js).
// Text, ornaments, calendar, icons and all motion are drawn here.

const W = 1080, H = 1920, FPS = 30;
const SCENE_T = [[0, 7], [7, 16], [16, 24], [24, 31], [31, 38], [38, 44], [44, 54]];
const DUR = 54;
const INK = '#4a4234', SCRIPT = '#514c31', GOLD = '#a8854f', ROSE = '#c98f7a';

function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const R = mulberry32(20260727);
const rnd = (a, b) => a + (b - a) * R();
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const prog = (t, t0, d) => clamp((t - t0) / d);
const E = {
  out: t => 1 - Math.pow(1 - t, 3),
  inOut: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  back: t => { const c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
};
function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }

// ---------- scenes ----------
// motion per sprite, in the order layers.py sorted them (top to bottom)
const SCENES = [
  { img: 'img1', motions: ['top', 'float', 'bottom'], items: [
    { k: 'c', str: 'АЛДИЯР', size: 160, y: 930, sp: 14, cps: 7 },
    { k: 'c', str: '1 ЖАС ТҰСАУ КЕСЕР', size: 62, y: 1085, sp: 5 },
    { k: 'div', y: 1165, w: 360 },
  ] },
  { img: 'img3', motions: ['top', 'bottom'], items: [
    { k: 's', str: 'Құрметті ағайын!', size: 112, y: 540 },
    { k: 'c', str: 'СІЗДЕРДІ НЕМЕРЕМІЗ', size: 48, y: 650, sp: 3 },
    { k: 'c', str: 'АЛДИЯРДЫҢ', size: 92, y: 765, sp: 6, cps: 14 },
    { k: 's', str: '1 жас тұсау кесер', size: 88, y: 872 },
    { k: 'c', str: 'ТОЙЫНА АРНАЛҒАН', size: 46, y: 968, sp: 2 },
    { k: 'c', str: 'ДАСТАРХАНЫМЫЗДЫҢ', size: 46, y: 1028, sp: 2 },
    { k: 'c', str: 'ҚАДІРЛІ ҚОНАҒЫ', size: 46, y: 1088, sp: 2 },
    { k: 'c', str: 'БОЛУЫҢЫЗҒА ШАҚЫРАМЫЗ!', size: 46, y: 1148, sp: 2 },
  ] },
  { img: 'img6', motions: ['sway', 'bottom'], items: [
    { k: 's', str: 'Той салтанаты:', size: 108, y: 372 },
    { k: 'c', str: '2026 ЖЫЛДЫҢ 27 ШІЛДЕСІ', size: 48, y: 482, sp: 2 },
    { k: 'cal', y: 560 },
    { k: 'div', y: 968, w: 300 },
    { k: 'c', str: 'САҒАТ 17:00-ДЕ', size: 58, y: 1048, sp: 4 },
  ] },
  { img: 'img2', motions: ['top', 'peek', 'bottom', 'bottom', 'bottom'], glow: 'rgba(255,251,244,.9)', items: [
    { k: 's', str: 'Тойдың бағдарламасы:', size: 90, y: 612 },
    { k: 'icon', type: 'glass', y: 700, x: 520 },
    { k: 'c', str: '17:00 – 18:00', size: 50, y: 760, sp: 3, x: 520 },
    { k: 'c', str: 'ФУРШЕТ ЖӘНЕ ФОТОСЕССИЯ', size: 37, y: 812, sp: 2, x: 520 },
    { k: 'icon', type: 'note', y: 885, x: 520 },
    { k: 'c', str: '18:00', size: 50, y: 943, sp: 3, x: 520 },
    { k: 'c', str: 'ШОУ БАҒДАРЛАМАНЫҢ БАСТАЛУЫ', size: 37, y: 995, sp: 1, x: 520, maxW: 600 },
  ] },
  { img: 'img5', motions: ['whole'], items: [
    { k: 'pin', x: 820, y: 650 },
    { k: 's', str: 'Мекен-жайымыз:', size: 100, y: 815, x: 450 },
    { k: 'c', str: 'SULU TAU RESORT,', size: 48, y: 920, sp: 3, x: 450 },
    { k: 'c', str: 'КАЙРАТ 1А/2', size: 48, y: 980, sp: 3, x: 450 },
  ] },
  { img: 'img7', motions: ['push'], glow: 'rgba(250,252,244,.38)', items: [
    { k: 's', str: 'Киім үлгісі:', size: 112, y: 720, x: 600 },
    { k: 's', str: 'Бохо-сафари', size: 124, y: 872, x: 600 },
    { k: 's', str: 'стилі', size: 112, y: 992, x: 600 },
    { k: 'pal', y: 1125, x: 600 },
  ] },
  { img: 'img4', motions: ['top', 'bottom'], last: true, items: [
    { k: 's', str: 'Той иелері:', size: 110, y: 665 },
    { k: 'g', str: 'АТА-ӘЖЕСІ:', size: 36, y: 765, sp: 4 },
    { k: 'c', str: 'ҚҰРБАНБАЙ МЕН ГҮЛШАТ', size: 48, y: 820, sp: 2 },
    { k: 'g', str: 'ӘКЕ-ШЕШЕСІ:', size: 36, y: 900, sp: 4 },
    { k: 'c', str: 'ӘЛІМЖАН МЕН КАМИЛЛА', size: 48, y: 955, sp: 2 },
    { k: 'div', y: 1022, w: 280 },
    { k: 's', str: 'Келіңіздер,', size: 86, y: 1095 },
    { k: 's', str: 'қуанышымыздың қадірлі', size: 78, y: 1180 },
    { k: 's', str: 'қонағы болыңыздар!', size: 78, y: 1262 },
  ] },
];

// ---------- text sprites ----------
const MC = mk(10, 10).getContext('2d');
function textSprite(str, family, size, { sp = 0, maxW = 860, color = INK, glow = 'rgba(255,255,255,.92)' } = {}) {
  MC.font = `${size}px ${family}`; MC.letterSpacing = sp + 'px';
  while (MC.measureText(str).width > maxW && size > 20) { size -= 2; MC.font = `${size}px ${family}`; }
  const tw = Math.ceil(MC.measureText(str).width);
  const chars = [...str], xs = [0];
  for (let i = 1; i <= chars.length; i++) xs.push(MC.measureText(chars.slice(0, i).join('')).width);
  const pad = Math.ceil(size * .75), cw = tw + pad * 2, ch = Math.ceil(size * 2.3);
  const c = mk(cw, ch), g = c.getContext('2d');
  g.font = `${size}px ${family}`; g.letterSpacing = sp + 'px'; g.textBaseline = 'middle';
  g.shadowColor = glow; g.shadowBlur = size * .22; g.fillStyle = glow; g.fillText(str, pad, ch / 2);
  g.fillText(str, pad, ch / 2);
  g.shadowBlur = 0; g.shadowColor = 'transparent'; g.fillStyle = color; g.fillText(str, pad, ch / 2);
  return { c, w: cw, h: ch, tw, pad, xs, n: chars.length, size };
}
const WIPE = mk(1200, 400), WG = WIPE.getContext('2d');
function drawScript(g, it, t, a) {             // soft left-to-right "handwriting" wipe
  const sp = it.sp, k = E.inOut(prog(t, it.t0, it.d));
  if (k <= 0 || a <= 0) return;
  const x0 = it.x - sp.w / 2, y0 = it.y - sp.h / 2;
  g.save(); g.globalAlpha = a;
  if (k >= 1) { g.drawImage(sp.c, x0, y0); g.restore(); return; }
  const edge = sp.size * .9, X = sp.pad - edge + (sp.tw + 2 * edge) * k;
  WG.clearRect(0, 0, sp.w, sp.h); WG.globalCompositeOperation = 'source-over'; WG.drawImage(sp.c, 0, 0);
  WG.globalCompositeOperation = 'destination-in';
  const gr = WG.createLinearGradient(X - edge, 0, X, 0); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  WG.fillStyle = gr; WG.fillRect(0, 0, sp.w, sp.h);
  g.drawImage(WIPE, 0, 0, sp.w, sp.h, x0, y0, sp.w, sp.h);
  g.restore();
}
function drawTyped(g, it, t, a) {             // caps: letters appear one by one, each fading and rising a little
  const sp = it.sp; if (a <= 0 || t < it.t0) return;
  const kk = clamp((t - it.t0) / it.d) * sp.n, i = Math.floor(kk), f = kk - i;
  const x0 = it.x - sp.w / 2, y0 = it.y - sp.h / 2;
  g.save(); g.globalAlpha = a;
  if (i >= sp.n) g.drawImage(sp.c, x0, y0);
  else {
    const wFull = sp.pad + sp.xs[i] + 1;
    if (i > 0) g.drawImage(sp.c, 0, 0, wFull, sp.h, x0, y0, wFull, sp.h);
    const wNext = sp.pad + sp.xs[i + 1] + 1 + (i + 1 === sp.n ? sp.pad : 0), ww = Math.max(1, wNext - wFull);
    g.globalAlpha = a * f;
    g.drawImage(sp.c, wFull, 0, ww, sp.h, x0 + wFull, y0 + (1 - f) * 10, ww, sp.h);
  }
  g.restore();
}

// ---------- ornaments ----------
let STAR;
function makeStar() {
  const c = mk(80, 80), g = c.getContext('2d'); g.translate(40, 40);
  const rg = g.createRadialGradient(0, 0, 0, 0, 0, 38); rg.addColorStop(0, 'rgba(255,236,190,.9)'); rg.addColorStop(.35, 'rgba(232,196,120,.35)'); rg.addColorStop(1, 'rgba(232,196,120,0)');
  g.fillStyle = rg; g.fillRect(-40, -40, 80, 80);
  g.fillStyle = '#e2bd72';
  g.beginPath(); g.moveTo(0, -30); g.quadraticCurveTo(3, -3, 30, 0); g.quadraticCurveTo(3, 3, 0, 30); g.quadraticCurveTo(-3, 3, -30, 0); g.quadraticCurveTo(-3, -3, 0, -30); g.fill();
  g.fillStyle = '#fff8e6'; g.beginPath(); g.arc(0, 0, 3.2, 0, 7); g.fill();
  return c;
}
function star(g, x, y, s, a, rot = 0) {
  if (a <= 0) return; g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(rot); g.scale(s, s); g.drawImage(STAR, -40, -40); g.restore();
}
function heartPath(g, x, y, s) {
  g.beginPath(); g.moveTo(x, y + s * .35);
  g.bezierCurveTo(x - s * 1.1, y - s * .35, x - s * .45, y - s * 1.05, x, y - s * .45);
  g.bezierCurveTo(x + s * .45, y - s * 1.05, x + s * 1.1, y - s * .35, x, y + s * .35); g.closePath();
}
function drawDivider(g, it, t, a) {
  const k = E.out(prog(t, it.t0, it.d)); if (k <= 0 || a <= 0) return;
  const half = it.w / 2 * k, x = it.x ?? 540, y = it.y;
  g.save(); g.globalAlpha = a; g.strokeStyle = GOLD; g.lineWidth = 2; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x - 22, y); g.lineTo(x - 22 - half, y); g.moveTo(x + 22, y); g.lineTo(x + 22 + half, y); g.stroke();
  g.fillStyle = GOLD; [-1, 1].forEach(sd => { g.beginPath(); g.arc(x + sd * (30 + half), y, 3.5 * k, 0, 7); g.fill(); });
  g.fillStyle = ROSE; heartPath(g, x, y + 2, 13 * E.back(k)); g.fill();
  g.restore();
}
// July 2026 starts on a Wednesday
const CAL = { days: 31, first: 2, mark: 27, head: ['ДС', 'СС', 'СР', 'БС', 'ЖМ', 'СБ', 'ЖС'] };
function drawCalendar(g, it, t, a) {
  if (a <= 0 || t < it.t0) return;
  const x0 = 252, cw = 96, y0 = it.y, rh = 66;
  g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = 'rgba(255,255,255,.95)'; g.shadowBlur = 8;
  const kh = prog(t, it.t0, .5);
  g.font = '30px CSC'; g.fillStyle = GOLD; g.globalAlpha = a * kh;
  CAL.head.forEach((d, i) => g.fillText(d, x0 + cw * i + cw / 2, y0));
  g.globalAlpha = a; g.strokeStyle = 'rgba(168,133,79,.45)'; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(x0 + 20, y0 + 30); g.lineTo(x0 + 7 * cw - 20, y0 + 30); g.stroke();
  g.font = '40px CSC';
  for (let d = 1; d <= CAL.days; d++) {
    const idx = d - 1 + CAL.first, cx = x0 + (idx % 7) * cw + cw / 2, cy = y0 + 66 + Math.floor(idx / 7) * rh;
    const kd = E.out(prog(t, it.t0 + .25 + d * .028, .35));
    if (kd <= 0) continue;
    g.globalAlpha = a * kd; g.fillStyle = d === CAL.mark ? SCRIPT : INK;
    g.fillText(String(d), cx, cy + (1 - kd) * 12);
    if (d === CAL.mark) {
      const kr = E.inOut(prog(t, it.t0 + 1.35, .9));
      if (kr > 0) {
        g.globalAlpha = a; g.shadowBlur = 0; g.strokeStyle = GOLD; g.lineWidth = 3;
        g.beginPath(); g.ellipse(cx, cy, 36, 31, -.15, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2.1 * kr); g.stroke();
        g.fillStyle = ROSE; heartPath(g, cx + 32, cy - 30, 11 * E.back(prog(t, it.t0 + 2.1, .5))); if (t > it.t0 + 2.1) g.fill();
        g.shadowBlur = 8;
        const tw = t - it.t0 - 2.1;
        if (tw > 0) for (let s = 0; s < 4; s++) { const ph = tw * 1.6 + s * 1.7; star(g, cx + Math.cos(s * 1.9) * 58, cy + Math.sin(s * 1.9) * 46, .32 + .12 * Math.sin(ph), Math.max(0, Math.sin(ph)) * .9, ph * .4); }
      }
    }
  }
  g.restore();
}
function drawIcon(g, it, t, a) {
  const k = E.back(prog(t, it.t0, it.d)); if (k <= 0 || a <= 0) return;
  g.save(); g.globalAlpha = a * clamp(k); g.translate(it.x ?? 540, it.y); g.scale(k, k);
  g.strokeStyle = GOLD; g.fillStyle = GOLD; g.lineWidth = 3; g.lineCap = 'round'; g.lineJoin = 'round';
  if (it.type === 'glass') {
    const sway = Math.sin(t * 2.2) * .04;
    [[-1, -.32], [1, .32]].forEach(([sd, r]) => {
      g.save(); g.translate(sd * 14, 6); g.rotate(r + sd * sway);
      g.beginPath(); g.moveTo(-11, -30); g.lineTo(11, -30); g.lineTo(7, -6); g.quadraticCurveTo(0, 2, -7, -6); g.closePath(); g.stroke();
      g.globalAlpha *= .35; g.beginPath(); g.moveTo(-9, -20); g.lineTo(9, -20); g.lineTo(7, -6); g.quadraticCurveTo(0, 1, -7, -6); g.closePath(); g.fill(); g.globalAlpha /= .35;
      g.beginPath(); g.moveTo(0, -2); g.lineTo(0, 18); g.moveTo(-8, 18); g.lineTo(8, 18); g.stroke();
      g.restore();
    });
    star(g, 0, -40, .3, .6 + .4 * Math.sin(t * 4), t);
  } else {
    const bob = Math.sin(t * 3) * 2;
    g.translate(0, bob);
    g.beginPath(); g.ellipse(-12, 14, 9, 7, -.4, 0, 7); g.fill(); g.beginPath(); g.ellipse(14, 8, 9, 7, -.4, 0, 7); g.fill();
    g.beginPath(); g.moveTo(-4, 12); g.lineTo(-4, -22); g.lineTo(22, -28); g.lineTo(22, 6); g.stroke();
    g.lineWidth = 6; g.beginPath(); g.moveTo(-4, -20); g.lineTo(22, -26); g.stroke();
  }
  g.restore();
}
function drawPin(g, it, t, a) {
  const k = E.back(prog(t, it.t0, it.d)); if (k <= 0 || a <= 0) return;
  const bounce = Math.abs(Math.sin((t - it.t0) * 2.4)) * 18 * (t > it.t0 + it.d ? 1 : 0);
  g.save(); g.globalAlpha = a * clamp(k);
  g.fillStyle = 'rgba(80,90,60,.18)'; g.beginPath(); g.ellipse(it.x, it.y + 52, 26 - bounce * .4, 7, 0, 0, 7); g.fill();
  g.translate(it.x, it.y - bounce); g.scale(k, k);
  g.shadowColor = 'rgba(60,70,40,.25)'; g.shadowBlur = 10; g.shadowOffsetY = 4;
  g.fillStyle = '#7d8a5c';
  g.beginPath(); g.moveTo(0, 48); g.bezierCurveTo(-10, 28, -34, 8, -34, -14); g.arc(0, -14, 34, Math.PI, 0); g.bezierCurveTo(34, 8, 10, 28, 0, 48); g.fill();
  g.shadowColor = 'transparent'; g.fillStyle = '#fbf7ee'; g.beginPath(); g.arc(0, -14, 13, 0, 7); g.fill();
  g.restore();
}
const PAL = ['#d8c2a2', '#9aa587', '#c58b69', '#f1e8d6', '#86664c'];
function drawPalette(g, it, t, a) {
  if (a <= 0 || t < it.t0) return;
  const gap = 92, x0 = (it.x ?? 540) - gap * 2;
  PAL.forEach((col, i) => {
    const k = E.back(prog(t, it.t0 + i * .13, .5)); if (k <= 0) return;
    const bob = Math.sin(t * 2 + i) * 3;
    g.save(); g.globalAlpha = a * clamp(k * 1.5); g.translate(x0 + i * gap, it.y + bob); g.scale(k, k);
    g.shadowColor = 'rgba(40,50,30,.28)'; g.shadowBlur = 12; g.shadowOffsetY = 4;
    g.fillStyle = '#fbf8f0'; g.beginPath(); g.arc(0, 0, 37, 0, 7); g.fill();
    g.shadowColor = 'transparent'; g.fillStyle = col; g.beginPath(); g.arc(0, 0, 31, 0, 7); g.fill();
    g.restore();
  });
}

// ---------- picture layers ----------
const IMG = {};
function spriteXform(m, sp, t, a0, a1, idx, last) {
  const enterD = .05 + idx * .12, lead = a0 === 0 ? 0 : .35;   // next scene starts while the last one leaves
  let dx = 0, dy = 0, s = 1, rot = 0, ox = sp.x + sp.w / 2, oy = sp.y + sp.h / 2;
  let alpha = a0 === 0 ? prog(t, .1, .7) : prog(t, a0 - lead + enterD * .5, .6);
  const ex = last ? 0 : E.inOut(prog(t, a1 - .45, .6));
  alpha *= 1 - ex;
  const kin = prog(t, a0 - lead + enterD, 1.1);
  switch (m) {
    case 'top': dy = -110 * (1 - E.out(kin)) + 7 * Math.sin(t * 1.5 + idx) - 80 * ex; break;
    case 'bottom': dy = 190 * (1 - E.back(prog(t, a0 - lead + .15 + idx * .14, 1.0))) + 120 * ex; s = 1 + .006 * Math.sin(t * 1.7 + idx); oy = sp.y + sp.h; break;
    case 'float': dy = -60 * (1 - E.out(kin)) + 11 * Math.sin(t * 1.9 + 1) - 80 * ex; rot = .06 * Math.sin(t * 1.3); break;
    case 'peek': dx = 260 * (1 - E.out(prog(t, a0 + 1.4, 1.1))) + 200 * ex; rot = .05 * Math.sin(t * 1.6); oy = sp.y + sp.h; alpha = Math.min(alpha, prog(t, a0 + 1.4, .4)); break;
    case 'sway': dy = -120 * (1 - E.out(kin)) - 90 * ex; rot = .022 * Math.sin(t * 1.4); oy = sp.y; break;
    case 'whole': s = .9 + .1 * E.out(prog(t, a0, 1.2)) + .012 * prog(t, a0, a1 - a0) - .04 * ex; break;
    case 'push': s = 1 + .05 * prog(t, a0, a1 - a0 + .5); alpha = (a0 === 0 ? 1 : prog(t, a0 - lead, .7)) * (1 - ex); break;
  }
  return { dx, dy, s, rot, ox, oy, alpha };
}
function drawLayers(g, sc, t, a0, a1) {
  IMG[sc.img].forEach((sp, i) => {
    const m = sc.motions[i] || 'top', x = spriteXform(m, sp, t, a0, a1, i, sc.last);
    if (x.alpha <= 0) return;
    g.save(); g.globalAlpha = x.alpha;
    g.translate(x.ox + x.dx, x.oy + x.dy); g.rotate(x.rot); g.scale(x.s, x.s); g.translate(-x.ox, -x.oy);
    g.drawImage(sp.im, sp.x, sp.y, sp.w, sp.h);
    g.restore();
  });
}

// ---------- build ----------
function build() {
  SCENES.forEach((sc, si) => {
    const [a0, a1] = SCENE_T[si]; sc.a0 = a0; sc.a1 = a1;
    let t = a0 + (si === 0 ? .9 : .7);
    for (const it of sc.items) {
      it.x = it.x ?? 540;
      if (it.k === 's') { it.sp = textSprite(it.str, 'GVK', it.size, { color: SCRIPT, glow: sc.glow, maxW: 900 }); it.d = Math.max(.7, [...it.str].length / 15); }
      else if (it.k === 'c' || it.k === 'g') { it.sp = textSprite(it.str, 'CSC', it.size, { sp: it.sp ?? 0, color: it.k === 'g' ? GOLD : INK, glow: sc.glow, maxW: it.maxW ?? 860 }); it.d = [...it.str].length / (it.cps ?? 34); }
      else it.d = { cal: 1.6, div: .6, icon: .45, pin: .6, pal: .9 }[it.k];
      it.t0 = t; t += it.d + .1;
    }
    sc.textEnd = t;
    // a few ambient sparkles around the text block
    const ys = sc.items.map(i => i.y); const yMin = Math.min(...ys) - 40, yMax = Math.max(...ys) + 40;
    sc.sparks = Array.from({ length: 7 }, () => ({ x: rnd(170, 910), y: rnd(yMin, yMax), s: rnd(.22, .42), ph: rnd(0, 6.28), sp: rnd(1.2, 2.2) }));
  });
}
function drawItems(g, sc, t, a) {
  for (const it of sc.items) {
    if (it.k === 's') {
      drawScript(g, it, t, a);
      const k = prog(t, it.t0, it.d);                       // pen glint travelling with the wipe
      if (k > 0 && k < 1) star(g, it.x - it.sp.tw / 2 + it.sp.tw * E.inOut(k), it.y - it.sp.size * .15, .45, a * Math.sin(Math.PI * k), t * 3);
    }
    else if (it.k === 'c' || it.k === 'g') drawTyped(g, it, t, a);
    else if (it.k === 'div') drawDivider(g, it, t, a);
    else if (it.k === 'cal') drawCalendar(g, it, t, a);
    else if (it.k === 'icon') drawIcon(g, it, t, a);
    else if (it.k === 'pin') drawPin(g, it, t, a);
    else if (it.k === 'pal') drawPalette(g, it, t, a);
  }
  for (const s of sc.sparks) { const ph = (t - sc.a0) * s.sp + s.ph; star(g, s.x, s.y, s.s, a * .55 * Math.max(0, Math.sin(ph)) * prog(t, sc.a0 + 1, 1), ph * .3); }
}

let ctx;
function render(t) {
  const g = ctx;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#fffefb'; g.fillRect(0, 0, W, H);
  SCENES.forEach(sc => {
    if (t < sc.a0 - .4 || t > sc.a1 + .2) return;
    drawLayers(g, sc, t, sc.a0, sc.a1);
    const exit = sc.last ? 1 : 1 - prog(t, sc.a1 - .5, .45);
    g.save(); g.translate(0, -18 * (1 - exit)); drawItems(g, sc, t, exit); g.restore();
  });
  const fin = 1 - prog(t, 0, .35), fout = prog(t, DUR - .7, .7), f = Math.max(fin, fout);
  if (f > 0) { g.globalAlpha = f; g.fillStyle = '#fffefb'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
}

async function init() {
  await Promise.all(['GVK', 'CSC'].map(f => document.fonts.load(`64px ${f}`, 'АлдиярҚұрметтіағайынӘҒҚҢӨҰҮҺІң 2026')));
  ctx = document.getElementById('cv').getContext('2d');
  for (const [k, list] of Object.entries(window.SPR)) {
    IMG[k] = await Promise.all(list.map(async s => { const im = new Image(); im.src = s.src; await im.decode(); return { ...s, im }; }));
  }
  STAR = makeStar();
  build();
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
