// Амира · Қыз ұзату — deterministic frame-by-frame animation of index.html.
// render.js calls window.renderFrame(i) for every frame and screenshots the page.
// (anim.js is generated from this file by tools/build_anim.py, which inserts the measured scroll curve.)
(() => {
'use strict';
const FPS = 30, DUR = 40.2;
const PAGE_H = 4548;
// countdown: the moment the video starts, and the celebration (Almaty time)
const NOW0 = Date.parse('2026-12-12T13:00:00+05:00');
const TOI = Date.parse('2027-02-26T18:00:00+05:00');

// The scroll movement is copied from the sample video: page offset (px) for every frame from
// frame CURVE_F0 on (frame k is at t = k/30), measured by phase correlation of consecutive frames.
const CURVE_F0 = 150;
/*CURVE*/
// sample page offset -> our page offset (our page has no address lines, no venue picture and a 4-row calendar)
const MAP = [[-400, -400], [0, 0], [2164, 2164], [3367, 3023], [7000, 6656]];

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, u) => a + (b - a) * u;
const easeOut = x => 1 - Math.pow(1 - clamp(x), 3);
const easeInOut = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const easeBack = x => { x = clamp(x); const c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const SVGNS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs, parent) => { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
const page = $('#page');
const ORN = '#a7847f', LINE = '#4d4240';

// ---------- scroll curve and browser bars ----------
const SM = CURVE.map((v, i) => (CURVE[Math.max(0, i - 1)] + 2 * v + CURVE[Math.min(CURVE.length - 1, i + 1)]) / 4);
function mapScroll(s) {
  for (let i = 1; i < MAP.length; i++) {
    const [a0, b0] = MAP[i - 1], [a1, b1] = MAP[i];
    if (s <= a1) return b0 + (b1 - b0) * (s - a0) / (a1 - a0);
  }
  return MAP[MAP.length - 1][1];
}
function scrollAt(t) {
  const f = t * FPS - CURVE_F0;
  if (f <= 0) return 0;
  const i = Math.floor(f), u = f - i;
  const a = SM[Math.min(i, SM.length - 1)], b = SM[Math.min(i + 1, SM.length - 1)];
  return mapScroll(a + (b - a) * u);
}
// 1 = browser bars expanded, 0 = collapsed (first swipe collapses them, they come back at the bottom)
function barsAt(t) {
  if (t < 5.07) return 1;
  if (t < 26.37) return 1 - easeInOut((t - 5.07) / 0.26);
  return easeInOut((t - 26.37) / 0.3);
}

// ---------- ornaments ----------
// Kazakh-style medallion: running scroll border, eight ram-horn motifs, rosette in the middle
function polar(r, a) { return [100 + r * Math.sin(a), 100 - r * Math.cos(a)]; }
function medallionSVG(R, cls) {
  const svg = svgEl('svg', { width: 2 * R, height: 2 * R, viewBox: '0 0 200 200', class: cls || 'med' });
  const g = svgEl('g', { fill: 'none', stroke: ORN, 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
  svgEl('circle', { cx: 100, cy: 100, r: 97.5 }, g);
  svgEl('circle', { cx: 100, cy: 100, r: 81.5 }, g);
  // running scroll: unrolled unit in (x along the ring, y outwards), mapped onto the ring
  const N = 20, unit = [[[0, -5], [9, -5], [15, -3], [15, 1]], [[15, 1], [15, 5.6], [9.6, 6.4], [8.3, 3.7]], [[8.3, 3.7], [7.4, 1.9], [9, .2], [10.8, 1]], [[15, 0], [16, -4], [21, -5], [28.3, -5]]];
  let d = '';
  for (let k = 0; k < N; k++) {
    const a0 = k * 2 * Math.PI / N;
    const P = ([x, y]) => polar(89.5 + y, a0 + x / 90).map(v => v.toFixed(2)).join(' ');
    for (const seg of unit) d += `M${P(seg[0])}C${P(seg[1])} ${P(seg[2])} ${P(seg[3])}`;
  }
  svgEl('path', { d }, g);
  // ram-horn motif (pointing outwards), eight copies
  const horn = 'M0 -20L0 -46 C-4 -58 -20 -64 -26 -56 C-32 -48 -24 -40 -18 -44 C-14 -47 -17 -52 -21 -50 M0 -46 C4 -58 20 -64 26 -56 C32 -48 24 -40 18 -44 C14 -47 17 -52 21 -50 M0 -30 C-6 -30 -12 -34 -12 -39 C-12 -43 -7 -44 -6 -41 M0 -30 C6 -30 12 -34 12 -39 C12 -43 7 -44 6 -41';
  for (let k = 0; k < 8; k++) {
    const gg = svgEl('g', { transform: `translate(100 100) rotate(${k * 45})` }, g);
    svgEl('path', { d: horn }, gg);
    svgEl('path', { d: 'M0 -76L3.5 -70L0 -64L-3.5 -70Z', fill: ORN, stroke: 'none' }, gg);
    const g2 = svgEl('g', { transform: `rotate(22.5)` }, gg);
    svgEl('path', { d: 'M0 -50C5 -57 5 -64 0 -70C-5 -64 -5 -57 0 -50Z', fill: ORN, stroke: 'none', opacity: .85 }, g2);
    svgEl('circle', { cx: 0, cy: -38, r: 2.2, fill: ORN, stroke: 'none' }, g2);
  }
  svgEl('circle', { cx: 100, cy: 100, r: 15 }, g);
  svgEl('path', { d: 'M100 88C104 96 104 96 112 100C104 104 104 104 100 112C96 104 96 104 88 100C96 96 96 96 100 88Z', fill: ORN, stroke: 'none' }, g);
  return svg;
}
const STAR = 'M0 -10C1 -3 2 -1.5 7.5 0C2 1.5 1 3 0 10C-1 3 -2 1.5 -7.5 0C-2 -1.5 -1 -3 0 -10Z';
function star(cx, cy, sc = 1, parent = page, anim) {
  const s = svgEl('svg', { width: 16, height: 20, viewBox: '-8 -10 16 20' }, parent);
  s.style.left = (cx - 8) + 'px'; s.style.top = (cy - 10) + 'px';
  if (sc !== 1) s.style.transform = `scale(${sc})`;
  svgEl('path', { d: STAR, fill: LINE }, s);
  if (anim) s.dataset.a = anim;
  return s;
}
function hline(x0, x1, y, parent = page, anim = 'fade', w = 1) {
  const d = document.createElement('div');
  d.style.cssText = `left:${x0}px;top:${y - w / 2}px;width:${x1 - x0}px;height:${w}px;background:var(--line)`;
  if (anim) d.dataset.a = anim;
  parent.appendChild(d); return d;
}

// ---------- text ----------
// txt, cls, size (px), ls (em), x (centre) or left, b = baseline (page px)
const TEXTS = [];
function T(o) { TEXTS.push(o); }
function buildTexts() {
  for (const o of TEXTS) {
    const el = document.createElement('div');
    el.className = 't ' + (o.cls || 'caps');
    el.textContent = o.txt;
    el.style.fontSize = o.size + 'px';
    if (o.ls) el.style.letterSpacing = o.ls + 'em';
    if (o.color) el.style.color = o.color;
    if (o.id) el.id = o.id;
    if (o.a !== undefined) { if (o.a) el.dataset.a = o.a; } else el.dataset.a = 'up';
    if (o.d) el.dataset.d = o.d;
    if (o.y) el.dataset.y = o.y;
    const probe = document.createElement('span');
    probe.style.cssText = 'position:static;display:inline-block;width:0;height:0;vertical-align:baseline';
    el.appendChild(probe);
    (o.parent || page).appendChild(el);
    o.el = el; o.probe = probe;
  }
}
function placeTexts() {
  for (const o of TEXTS) {
    const el = o.el;
    const base = o.probe.offsetTop;
    // trailing letter-spacing is not ink: centre on the glyphs
    const w = el.offsetWidth - (o.ls ? o.ls * o.size : 0);
    let left = o.left !== undefined ? o.left : o.x - w / 2;
    if (o.right !== undefined) left = o.right - w;
    el.style.left = left.toFixed(2) + 'px';
    el.style.top = (o.b - base).toFixed(2) + 'px';
  }
}

// ---------- page content ----------
const CAPS = { size: 21.5, ls: .105 };
function content() {
  // hero
  T({ txt: 'Амира', cls: 'scr', size: 79, left: 69, b: 159.4, a: '' });
  T({ txt: 'қыз ұзату', cls: 'scr', size: 46, left: 159, b: 209.5, a: '' });
  // poem
  ['Шаңырақтың шырағысың,', 'шаттығы,', 'Текті жердің тұяғысың, ақ', 'гүлі.', 'Мың жыл құда болуға да', 'атты күн,', 'Екі жасқа Құдай берсін бақ', 'бүгін!']
    .forEach((s, i) => T({ txt: s, cls: 'scr', size: 34, x: 206, b: 803 + 43 * i }));
  T({ txt: 'Құрметті', cls: 'scr', size: 44, x: 208, b: 1207.8 });
  ['Ағайын-туыс, бауырлар,', 'Құда-жекжат,', 'Нағашы-жиен, бөлелер,', 'Құрбы-құрдас,', 'Дос-жарандар,', 'Әріптестер!']
    .forEach((s, i) => T({ txt: s, ...CAPS, x: 206, b: 1250.4 + 25.6 * i }));
  T({ txt: 'Сіздерді аяулы қызымыз', ...CAPS, x: 206, b: 1427 });
  T({ txt: 'Амираның', cls: 'scr', size: 48, x: 209, b: 1485 });
  ['Ұзату тойына арналған', 'салтанатты', 'дастарханымыздың', 'қадірлі қонағы болуға', 'шақырамыз!']
    .forEach((s, i) => T({ txt: s, ...CAPS, x: 206, b: [1529, 1554, 1580, 1606, 1631][i] }));
  // date
  T({ txt: 'Той салтанаты:', cls: 'scr', size: 44, x: 207.5, b: 2209 });
  T({ txt: '26 ақпан 2027 жылы', size: 26.5, ls: .04, x: 205, b: 2254.5 });
  T({ txt: 'ақпан', size: 34, ls: .02, x: 206, b: 2321 });
  T({ txt: '2027', size: 26, ls: .02, x: 206, b: 2358.5, cls: 'caps', a: 'fade' });
  // programme
  T({ txt: 'Той бағдарламасы:', cls: 'scr', size: 44, x: 207, b: 2643 });
  const P = { size: 19, ls: .105 };
  T({ txt: '18:00', size: 20.5, x: 308, b: 2756.5, a: 'right' });
  T({ txt: 'Қонақтардың', ...P, x: 308, b: 2778.6, a: 'right', d: .08 });
  T({ txt: 'жиналуы', ...P, x: 308, b: 2800.6, a: 'right', d: .16 });
  T({ txt: '19:00', size: 20.5, x: 79, b: 2871.5, a: 'left' });
  T({ txt: 'Тойдың', ...P, x: 79, b: 2894, a: 'left', d: .08 });
  T({ txt: 'басталуы', ...P, x: 79, b: 2915, a: 'left', d: .16 });
  T({ txt: '23:30', size: 20.5, x: 308, b: 2981.5, a: 'right' });
  T({ txt: 'Шығарып салу', ...P, x: 308, b: 3002.5, a: 'right', d: .08 });
  // venue
  T({ txt: 'Мекенжайы:', cls: 'scr', size: 44, x: 207, b: 3169.8 });
  T({ txt: 'Жұлдыз', cls: 'scr', size: 56, x: 208, b: 3243 });
  T({ txt: 'тойханасы', ...CAPS, x: 205, b: 3285 });
  T({ txt: 'Картаны ашу', size: 23.5, ls: .246, x: 205, b: 3336.6, id: 'mapT' });
  // hosts
  T({ txt: 'Құрметпен, той иелері:', size: 21.5, ls: .156, x: 206.5, b: 3415 });
  T({ txt: 'Бақыт - Сәуле', cls: 'scr', size: 46, x: 207, b: 3466.5 });
  // RSVP
  T({ txt: 'Тойға қатысуыңызды', cls: 'scr', size: 32, x: 207, b: 3564 });
  T({ txt: 'растауыңызды сұраймыз!', cls: 'scr', size: 32, x: 204, b: 3605 });
  T({ txt: 'Аты-жөніңіз:', size: 23.5, ls: .174, x: 205, b: 3650.6 });
  T({ txt: 'Есім(дер)іңіз', size: 19.2, ls: .166, left: 44, b: 3698, color: '#9b8f8c', y: 3666 });
  const N = { size: 19.1, ls: .105 };
  ['(жұбайыңызбен келетін болсаңыз,', 'екеуіңіздің де есімдеріңізді', 'жазуыңызды сұраймыз)']
    .forEach((s, i) => T({ txt: s, ...N, left: 15, b: [3761, 3783.4, 3806][i] }));
  T({ txt: 'Қатысуыңыз:', cls: 'scr', size: 32, left: 17, b: 3869.5 });
  const R = { size: 19.2, ls: .105 };
  T({ txt: 'Қатысамын', ...R, left: 56, b: 3922.6 });
  T({ txt: 'Жұбайыммен барамын', ...R, left: 56, b: 3961 });
  T({ txt: 'Өкінішке қарай, келе', ...R, left: 56, b: 4000 });
  T({ txt: 'алмаймын', ...R, left: 15, b: 4024, y: 3985 });
}

function buildStatic() {
  // hero arch
  arch(274, 707, 'assets/hand.jpg', [0, 230, 941, 1365], 'arch1');
  medal(87, 318, 80, 'm1', 1); medal(343, 690, 56, 'm2', -1);
  star(372.5, 425); star(39.5, 633);
  medal(366, 77, 33, 'm0', 1);
  // second arch
  arch(1693, 2126, 'assets/hand.jpg', [120, 120, 700, 1015], 'arch2');
  medal(327, 1737, 78, 'm3', -1); medal(63, 2097, 56, 'm4', 1);
  star(39.5, 1840, 1, page, 'pop'); star(372.5, 2072, 1, page, 'pop');
  // date block
  hline(78, 196, 2274.5, page, 'fade'); hline(215, 333, 2274.5, page, 'fade'); star(205.5, 2274.5, 1, page, 'pop');
  hline(76, 165, 2350, page, 'fade'); hline(248, 336, 2350, page, 'fade');
  buildCalendar();
  buildProgramme();
  // map link underline
  const ul = hline(103, 307, 3339.5, page, 'fade', 1.4); ul.dataset.y = 3318;
  // hosts divider
  hline(78, 196, 3506, page, 'fade'); hline(215, 333, 3506, page, 'fade'); star(205.5, 3506, 1, page, 'pop');
  buildRSVP();
  buildFooter();
}
function arch(photoTop, frameBottom, src, rect, id) {
  // frame: thin line, semicircle top (r 166.5) and a bottom line
  const fr = svgEl('svg', { width: 412, height: frameBottom - photoTop + 40, viewBox: `0 ${photoTop - 30} 412 ${frameBottom - photoTop + 40}` });
  fr.style.left = '0px'; fr.style.top = (photoTop - 30) + 'px'; fr.style.zIndex = 3;
  const cy = photoTop - 28.5 + 166.5;
  svgEl('path', { d: `M39.5 ${frameBottom}V${cy}A166.5 166.5 0 0 1 372.5 ${cy}V${frameBottom}Z`, fill: 'none', stroke: LINE, 'stroke-width': 1.1 }, fr);
  // photo arch: 282 wide, r 141
  const box = document.createElement('div'); box.className = 'arch'; box.id = id;
  const h = frameBottom - 24 - photoTop;
  box.style.cssText = `left:64px;top:${photoTop}px;width:282px;height:${h}px;border-radius:141px 141px 0 0`;
  const img = document.createElement('img'); img.src = src;
  const [sx, sy, sw, sh] = rect; const k = 282 / sw;
  img.style.cssText = `width:${941 * k}px;height:${1672 * k}px;left:${-sx * k}px;top:${-sy * k}px;transform-origin:${(sx + sw / 2) * k}px ${(sy + sh / 2) * k}px`;
  box.appendChild(img); page.appendChild(box); page.appendChild(fr);
  box.dataset.a = 'fade'; box.dataset.y = photoTop + 60;
  fr.dataset.a = 'fade'; fr.dataset.y = photoTop + 40;
  return box;
}
const MEDALS = [];
function medal(cx, cy, r, id, dir) {
  const s = medallionSVG(r); s.id = id; s.style.left = (cx - r) + 'px'; s.style.top = (cy - r) + 'px'; s.style.zIndex = 2; s.style.opacity = .62;
  page.appendChild(s); MEDALS.push({ el: s, dir, ph: (cx * 7 + cy) % 360 });
  return s;
}
const CX = [67.5, 113, 158.5, 204, 249.5, 295, 340.5];
function buildCalendar() {
  const cal = document.createElement('div'); cal.style.cssText = 'left:0;top:0;width:412px;height:1px'; page.appendChild(cal);
  ['ДС', 'СС', 'СР', 'БС', 'ЖМ', 'СБ', 'ЖС'].forEach((w, i) => T({ txt: w, cls: 'mont', size: 14, ls: .06, x: CX[i], b: 2387.5, color: '#7a6f6c', parent: cal, a: 'fade', d: i * .03, y: 2377 }));
  hline(54, 358, 2393.5, page, 'fade', 1).style.background = '#8d8280';
  // February 2027 starts on a Monday and has 28 days
  for (let n = 1; n <= 28; n++) {
    const col = (n - 1) % 7, row = Math.floor((n - 1) / 7);
    T({ txt: String(n), cls: 'mont', size: 18, x: CX[col], b: 2428 + row * 40.5, color: '#6a605d', parent: cal, a: 'fade', d: .25 + row * .08 + col * .02, y: 2400 });
  }
  const svg = svgEl('svg', { width: 40, height: 40, viewBox: '-20 -20 40 40' }, page);
  svg.style.left = (CX[4] - 20) + 'px'; svg.style.top = (2543 - 20) + 'px';
  svgEl('circle', { id: 'dayRing', cx: 0, cy: 0, r: 17, fill: 'none', stroke: '#5b504e', 'stroke-width': 1.3, transform: 'rotate(-90)' }, svg);
}
function buildProgramme() {
  const ln = document.createElement('div'); ln.id = 'progLine';
  ln.style.cssText = 'left:205.5px;top:2697.5px;width:1px;height:382.5px;background:var(--line);transform-origin:50% 0';
  page.appendChild(ln);
  [[142.5, 206, 2784], [206, 270, 2887.5], [142.5, 206, 2993.5]].forEach(([a, b, y], i) => {
    const h = hline(a, b, y, page, i === 1 ? 'right' : 'left'); h.dataset.d = .1;
  });
  [['assets/c1.jpg', 82.5, 2782.5], ['assets/c2.jpg', 330, 2886], ['assets/c3.jpg', 82.5, 2992]].forEach(([src, cx, cy]) => {
    const c = document.createElement('div'); c.className = 'circ';
    c.style.cssText = `left:${cx - 47.5}px;top:${cy - 47.5}px;width:95px;height:95px`;
    const img = document.createElement('img'); img.src = src; c.appendChild(img);
    c.dataset.a = 'pop'; page.appendChild(c);
  });
}
function buildRSVP() {
  const pill = document.createElement('div');
  pill.style.cssText = 'left:14px;top:3666px;width:384px;height:52px;border:1.2px solid #5d5150;border-radius:26px;background:rgba(255,252,250,.55)';
  pill.dataset.a = 'fade'; page.appendChild(pill);
  const m = medallionSVG(19); m.style.left = (372 - 19) + 'px'; m.style.top = (3692 - 19) + 'px'; m.style.borderRadius = '50%';
  m.style.background = 'rgba(214,190,184,.55)'; m.dataset.a = 'pop'; m.id = 'mIcon'; page.appendChild(m);
  [3916, 3955, 3993].forEach((cy, i) => {
    const c = document.createElement('div');
    c.style.cssText = `left:${27 - 12.5}px;top:${cy - 12.5}px;width:25px;height:25px;border-radius:50%;border:1.4px solid #4d4240`;
    c.dataset.a = 'pop'; c.dataset.d = i * .06; page.appendChild(c);
  });
  const btn = document.createElement('div');
  btn.style.cssText = 'left:117px;top:4055px;width:178px;height:37px;border-radius:19px;background:linear-gradient(180deg,#7a5254,#5e3c3f);box-shadow:0 2px 5px rgba(70,30,35,.25)';
  btn.dataset.a = 'pop'; page.appendChild(btn);
  T({ txt: 'Жіберу', cls: 'scr w', size: 29, x: 206, b: 4082, color: '#fff', a: 'pop', y: 4055 });
}
function buildFooter() {
  const f = document.createElement('div'); f.className = 'foot'; f.id = 'foot';
  f.style.top = '4137px'; f.style.height = (PAGE_H - 4137) + 'px';
  const img = document.createElement('img'); img.src = 'assets/rugs_foot.jpg'; img.id = 'footImg'; f.appendChild(img);
  const sh = document.createElement('div'); sh.className = 'shade'; f.appendChild(sh);
  page.appendChild(f);
  T({ txt: 'Той салтанатына дейін:', cls: 'scr', size: 41, left: 22, b: 4306, color: '#fff', id: 'footT' });
  const xs = [100, 166, 234.5, 309], labels = ['Күн', 'Сағат', 'Минут', 'Секунд'];
  xs.forEach((x, i) => {
    T({ txt: '00', cls: 'cdn', size: 32, x, b: 4393, color: '#fff', id: 'cd' + i, a: 'up', d: .1 + i * .08 });
    T({ txt: labels[i], cls: 'cdl', size: 16, x, b: 4413.5, color: '#fff', a: 'up', d: .15 + i * .08 });
    if (i) { const s = document.createElement('div'); s.style.cssText = `left:${(x + xs[i - 1]) / 2}px;top:4371px;width:1px;height:50px;background:rgba(255,255,255,.35)`; s.dataset.a = 'fade'; s.dataset.d = .3; page.appendChild(s); }
  });
}
function countdownText(t) {
  const ms = Math.max(0, TOI - (NOW0 + t * 1000));
  const s = Math.floor(ms / 1000);
  const p = n => String(n).padStart(2, '0');
  return [p(Math.floor(s / 86400)), p(Math.floor(s / 3600) % 24), p(Math.floor(s / 60) % 60), p(s % 60)];
}

// ---------- intro collage (static first seconds) ----------
function stripIds(n) { if (n.removeAttribute) n.removeAttribute('id'); n.querySelectorAll && n.querySelectorAll('[id]').forEach(e => { if (e.id !== 'dayRing') e.removeAttribute('id'); }); return n; }
function buildIntro() {
  const intro = $('#intro');
  // left column (continues under the small phone): the page from the poem on
  const L = document.createElement('div'); L.className = 'col'; L.style.cssText = 'left:72px;top:190px;width:280px;height:1090px'; intro.appendChild(L);
  const pL = stripIds(page.cloneNode(true)); pL.style.cssText = `left:${50 - 72}px;top:${168 - 190}px;transform:scale(.79);transform-origin:0 0`; L.appendChild(pL);
  // right column: from the bride's name down to the venue
  const R = document.createElement('div'); R.className = 'col'; R.style.cssText = 'left:388px;top:0;width:264px;height:1280px'; intro.appendChild(R);
  const pR = stripIds(page.cloneNode(true)); pR.style.cssText = `left:${384 - 388}px;top:-944px;transform:scale(.66);transform-origin:0 0`; R.appendChild(pR);
  [L, R].forEach(c => c.style.boxShadow = '0 0 14px rgba(40,40,40,.18)');
  // small phone showing the top of the page, without browser bars
  const ph = stripIds($('#phone').cloneNode(true));
  ph.querySelectorAll('.bar,.under').forEach(e => e.remove());
  const pw = ph.querySelector('.pagewrap'); pw.style.cssText = 'left:-23px;top:26px;transform:scale(1.06);transform-origin:0 0';
  pw.firstElementChild.style.transform = 'none';
  ph.style.cssText = 'left:70px;top:186px;transform:scale(.65);transform-origin:0 0';
  intro.appendChild(ph);
}

// ---------- animated elements ----------
let anims = [];
let calT0 = 30, progT0 = 30, ringLen = 107;
const PHONE_IN = [2.4, 3.5], PAGE_IN = [3.0, 3.9], INTRO_OUT = [2.4, 4.3];
function prepare() {
  content();
  buildStatic();
  buildTexts();
  placeTexts();
  const cd = countdownText(0); for (let i = 0; i < 4; i++) $('#cd' + i).firstChild.textContent = cd[i];
  // footer title fills the width, like in the sample
  const ft = $('#footT'); const want = 388; const have = ft.offsetWidth; ft.style.fontSize = (41 * want / have).toFixed(2) + 'px';
  placeTexts();
  buildIntro();          // clones show every element in its final state
  // trigger time: when the element's top comes into the lower part of the screen
  const ts = []; for (let t = 0; t <= DUR; t += 1 / 60) ts.push([t, scrollAt(t), barsAt(t)]);
  const enter = y => {
    for (const [t, s, b] of ts) { const visBottom = s + (lerp(880, 794, b) - 100) - 40; if (visBottom > y) return t; }
    return DUR;
  };
  $$('[data-a]', page).forEach(el => {
    const y = el.dataset.y ? +el.dataset.y : (el.offsetTop || parseFloat(el.style.top) || 0);
    let t0 = enter(y) + (+el.dataset.d || 0);
    if (t0 < PAGE_IN[1]) t0 = -10;           // on screen when the phone appears: already shown
    anims.push({ el, kind: el.dataset.a, t0 });
  });
  calT0 = enter(2400); progT0 = enter(2700);
  ringLen = 2 * Math.PI * 17;
}
function applyAnim(a, t) {
  const x = t - a.t0;
  let o = 1, tr = '';
  switch (a.kind) {
    case 'up':   { const e = easeOut(x / .9);  o = clamp(x / .7); tr = `translateY(${((1 - e) * 16).toFixed(2)}px)`; break; }
    case 'fade': { o = easeOut(x / 1.0); break; }
    case 'left': { const e = easeOut(x / 1.0); o = clamp(x / .6); tr = `translateX(${(-(1 - e) * 40).toFixed(2)}px)`; break; }
    case 'right':{ const e = easeOut(x / 1.0); o = clamp(x / .6); tr = `translateX(${((1 - e) * 40).toFixed(2)}px)`; break; }
    case 'pop':  { const e = easeBack(x / .8); o = clamp(x / .4); tr = `scale(${(.7 + .3 * e).toFixed(4)})`; break; }
  }
  a.el.style.opacity = o.toFixed(3);
  a.el.style.transform = tr;
}

function render(t) {
  // intro collage, then the phone fades in over it
  const io = 1 - easeInOut((t - INTRO_OUT[0]) / (INTRO_OUT[1] - INTRO_OUT[0]));
  $('#intro').style.display = io <= 0 ? 'none' : 'block';
  $('#intro').style.opacity = io.toFixed(3);
  const po = easeInOut((t - PHONE_IN[0]) / (PHONE_IN[1] - PHONE_IN[0]));
  const ph = $('#phone');
  ph.style.display = po <= 0 ? 'none' : 'block';
  ph.style.opacity = po.toFixed(3);
  ph.style.transform = `scale(${(.97 + .03 * easeOut((t - PHONE_IN[0]) / 1.4)).toFixed(4)})`;
  const go = easeInOut((t - PAGE_IN[0]) / (PAGE_IN[1] - PAGE_IN[0]));
  $('#pagewrap').style.opacity = go.toFixed(3);
  $('#under').style.opacity = go >= 1 ? '1' : '0';   // black only behind an overscrolled page
  // browser bars
  const b = barsAt(t);
  $('#topbar').style.height = (77 + 25 * b).toFixed(2) + 'px';
  $('#botbar').style.top = (880 - 86 * b).toFixed(2) + 'px';
  const url = $('#url'); url.style.top = (lerp(57, 59, b)).toFixed(2) + 'px'; url.style.transform = `scale(${lerp(.86, 1, b).toFixed(3)})`;
  $('#urlsub').style.opacity = b.toFixed(3);
  $('#icoX').style.opacity = b.toFixed(3); $('#icoDots').style.opacity = b.toFixed(3);
  const pg = clamp((t - 3.3) / 1.4); const prog = $('#prog');
  prog.style.width = (412 * (.55 + .45 * easeOut(pg))).toFixed(1) + 'px';
  prog.style.opacity = (b * (1 - clamp((t - 4.8) / .3))).toFixed(3);
  // scroll
  const s = scrollAt(t);
  page.style.transform = `translateY(${(100 - s).toFixed(2)}px)`;
  // entrances
  for (const a of anims) applyAnim(a, t);
  // medallions turn slowly
  for (const m of MEDALS) m.el.style.transform = `rotate(${(m.ph + m.dir * t * 9).toFixed(2)}deg)`;
  // arch photos: slow push-in / pull-out
  const k1 = easeInOut((t - 2.4) / 14);
  $('#arch1 img').style.transform = `scale(${(1.09 - .09 * k1).toFixed(4)})`;
  const p2 = clamp((s - (1693 - 780)) / (433 + 780));
  $('#arch2 img').style.transform = `scale(${(1.12 - .12 * p2).toFixed(4)}) translateY(${((p2 - .5) * 14).toFixed(2)}px)`;
  // programme line draws downwards
  $('#progLine').style.transform = `scaleY(${easeInOut((t - progT0 + .1) / 1.6).toFixed(4)})`;
  // the chosen day is circled by hand
  const r = $('#dayRing'); const rp = easeInOut((t - calT0 - .9) / 1.2);
  r.style.strokeDasharray = ringLen; r.style.strokeDashoffset = (ringLen * (1 - rp)).toFixed(2);
  // countdown footer: slow zoom of the rug picture, ticking numbers
  const pf = clamp((s - (4137 - 780)) / (411 + 780));
  $('#footImg').style.transform = `scale(${(1.1 - .1 * pf).toFixed(4)})`;
  const cd = countdownText(t); for (let i = 0; i < 4; i++) $('#cd' + i).firstChild.textContent = cd[i];
}

async function init() {
  await document.fonts.load('20px Forum', 'АБВ'); await document.fonts.load('40px "GV Kazakh"', 'Аб');
  await document.fonts.load('18px Montserrat', '123'); await document.fonts.load('bold 30px LSerif', '0123'); await document.fonts.load('16px LSerif', 'Күн');
  await document.fonts.ready;
  prepare();
  await document.fonts.ready;
  await Promise.all($$('img').map(i => i.decode ? i.decode().catch(() => {}) : 0));
  render(0);
  window.READY = true;
}
window.FPS = FPS; window.DUR = DUR;
window.renderAt = t => render(t);
window.renderFrame = i => render(i / FPS);
window.scrollAt = scrollAt;
// debug: the whole page, every element in its final state (for comparing with the sample)
window.pageOnly = () => {
  anims.forEach(a => { a.el.style.opacity = 1; a.el.style.transform = ''; });
  const c = page.cloneNode(true); c.style.transform = 'none'; c.id = 'dbg';
  document.body.innerHTML = ''; document.body.style.cssText = 'width:412px;height:' + PAGE_H + 'px;overflow:visible';
  document.documentElement.style.cssText = 'width:412px;height:' + PAGE_H + 'px;overflow:visible';
  document.body.appendChild(c);
};
init();
})();
