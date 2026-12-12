// Алина · Қыз ұзату — deterministic frame-by-frame animation of index.html.
// render.js calls window.renderFrame(i) for every frame and screenshots the page.
(() => {
'use strict';
const FPS = 30, DUR = 27.0;
const VP_H = 767, PAGE_H = 5150, MAX_SCROLL = PAGE_H - VP_H;
const INTRO = [0.85, 1.05];          // collage, then a short dissolve to the phone
const FLAP = [1.0, 3.6];             // the envelope flap lifts with the seal
const COVER_FADE = [3.5, 4.1];       // envelope dissolves into the hero
// countdown: the moment the video starts, and the celebration (Almaty time)
const NOW0 = Date.parse('2026-12-12T13:00:00+05:00');
const TOI = Date.parse('2027-02-10T18:00:00+05:00');
// The scroll movement is copied from the sample video: page offset (px) for every frame
// from frame CURVE_F0, measured by phase correlation of consecutive frames.
const CURVE_F0 = 168;
const CURVE = [0,14,31,54,71,87,98,112,129,141,152,163,173,182,189,199,205,214,219,227,231,237,242,242,242,272,300,326,351,374,396,416,430,453,469,485,500,513,526,538,549,559,569,578,586,594,601,608,614,620,625,630,635,640,645,649,653,657,661,665,668,671,674,676,678,680,682,684,686,688,690,691,693,694,696,697,698,699,700,701,702,703,704,704,705,705,706,706,706,707,707,707,707,707,707,707,707,707,707,707,707,707,741,761,775,797,809,828,839,853,869,881,892,902,911,920,928,936,943,950,956,962,966,971,976,980,984,988,992,995,998,1001,1004,1007,1010,1013,1015,1017,1019,1021,1022,1024,1025,1026,1028,1029,1029,1029,1066,1100,1131,1161,1175,1202,1227,1250,1272,1293,1312,1330,1347,1363,1377,1391,1404,1416,1427,1437,1447,1456,1465,1473,1481,1488,1493,1501,1505,1511,1516,1521,1525,1529,1533,1536,1540,1543,1546,1549,1552,1555,1557,1559,1561,1563,1565,1567,1568,1570,1571,1573,1573,1573,1573,1609,1633,1656,1678,1698,1717,1735,1752,1763,1781,1795,1807,1819,1830,1838,1848,1859,1866,1875,1901,1943,1974,2003,2030,2056,2080,2102,2123,2143,2162,2179,2195,2210,2224,2237,2250,2261,2272,2282,2291,2300,2308,2315,2322,2329,2335,2341,2345,2350,2355,2359,2363,2367,2371,2374,2377,2380,2383,2386,2388,2391,2393,2395,2397,2399,2401,2402,2403,2405,2406,2407,2408,2409,2410,2411,2412,2413,2414,2415,2416,2417,2417,2418,2418,2418,2419,2419,2419,2419,2419,2419,2419,2419,2419,2419,2419,2419,2419,2419,2419,2419,2419,2419,2419,2419,2419,2419,2472,2497,2537,2566,2594,2620,2644,2667,2688,2708,2727,2744,2760,2775,2789,2802,2815,2827,2838,2848,2857,2866,2874,2882,2889,2896,2902,2908,2912,2917,2922,2927,2931,2935,2939,2942,2945,2948,2951,2954,2957,2959,2961,2963,2965,2967,2968,2970,2972,2973,2975,2976,2977,2978,2979,2980,2981,2982,2983,2984,2985,2985,2986,2986,2987,2987,2987,2987,2987,2987,2987,2987,2987,2987,2987,2987,2987,2987,2987,2987,2987,2987,2987,2987,2987,2987,2987,2987,2987,2987,2987,3039,3070,3098,3125,3150,3173,3195,3215,3234,3252,3269,3281,3296,3310,3326,3338,3349,3357,3369,3378,3387,3395,3402,3409,3416,3422,3426,3432,3437,3442,3446,3450,3454,3458,3461,3464,3467,3470,3473,3475,3477,3479,3481,3483,3484,3486,3487,3488,3489,3491,3492,3493,3494,3495,3496,3497,3498,3499,3500,3501,3501,3502,3502,3503,3503,3503,3503,3503,3503,3503,3503,3503,3518,3542,3578,3604,3629,3652,3674,3694,3713,3731,3748,3763,3778,3792,3805,3817,3828,3836,3848,3857,3866,3874,3881,3888,3895,3901,3905,3910,3915,3920,3925,3929,3933,3937,3940,3943,3946,3949,3949,3950,3966,3982,4000,4014,4027,4039,4050,4060,4070,4079,4088,4096,4103,4110,4117,4123,4127,4133,4138,4143,4148,4152,4156,4159,4162,4165,4168,4171,4174,4176,4178,4180,4182,4184,4184,4184,4184,4216,4240,4262,4283,4303,4321,4338,4354,4369,4383,4396,4409,4420,4431,4441,4450,4459,4467,4475,4482,4489,4495,4501,4505,4510,4515,4520,4524,4528,4532,4536,4539,4542,4545,4547,4548,4548,4548,4548,4548,4548,4548,4548,4548,4548,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547,4547];
// sample page offset -> our page offset (our page has no address lines and a shorter calendar)
const MAP = [[0, 0], [2419, 2419], [2987, 2913], [3503, 3339], [3950, 3786], [4184, 4020], [4547, MAX_SCROLL]];

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeOut = x => 1 - Math.pow(1 - clamp(x), 3);
const easeInOut = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const easeBack = x => { x = clamp(x); const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const SVGNS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs, parent) => { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };

// ---------- scroll curve ----------
const SM = CURVE.map((v, i) => (CURVE[Math.max(0, i - 1)] + 2 * v + CURVE[Math.min(CURVE.length - 1, i + 1)]) / 4);
function mapScroll(s) {
  for (let i = 1; i < MAP.length; i++) {
    const [a0, b0] = MAP[i - 1], [a1, b1] = MAP[i];
    if (s <= a1) return b0 + (b1 - b0) * (s - a0) / (a1 - a0);
  }
  return MAP[MAP.length - 1][1];
}
function scrollAt(t) {
  const f = t * FPS + 1 - CURVE_F0;          // frame k of the sample is at t = (k-1)/30
  if (f <= 0) return 0;
  const i = Math.floor(f), u = f - i;
  const a = SM[Math.min(i, SM.length - 1)], b = SM[Math.min(i + 1, SM.length - 1)];
  return clamp(mapScroll(a + (b - a) * u), 0, MAX_SCROLL);
}

// ---------- build static parts ----------
const page = $('#page');
const CX = [94.5, 135.5, 177, 219, 260.5, 299.5, 341.5];
function buildCalendar() {
  const cal = $('#cal');
  ['ДС', 'СС', 'СР', 'БС', 'ЖМ', 'СН', 'ЖС'].forEach((w, i) => {
    const d = document.createElement('div'); d.className = 'wd'; d.textContent = w;
    d.style.left = CX[i] + 'px'; d.style.top = '2780px'; cal.appendChild(d);
  });
  // February 2027 starts on a Monday and has 28 days
  for (let n = 1; n <= 28; n++) {
    const col = (n - 1) % 7, row = Math.floor((n - 1) / 7);
    const d = document.createElement('div'); d.className = 'day'; d.textContent = n;
    d.style.left = CX[col] + 'px'; d.style.top = (2830 + row * 38) + 'px'; cal.appendChild(d);
  }
  const svg = svgEl('svg', { width: 60, height: 56, viewBox: '0 0 60 56', id: 'heartSvg' });
  svg.style.left = (CX[2] - 30) + 'px'; svg.style.top = (2868 - 30) + 'px'; svg.style.overflow = 'visible';
  svgEl('path', { id: 'heart', d: 'M30 50C22 43 8 34 7 21C6 12 12 6 19 6C24.5 6 28 10 30 14C32 10 35.5 6 41 6C48 6 54 12 53 21C52 34 38 43 30 50Z',
    fill: 'none', stroke: '#5a1a1e', 'stroke-width': 1.4, 'stroke-linecap': 'round' }, svg);
  cal.appendChild(svg);
}
function buildCountdown() {
  const box = $('#cdBox');
  const xs = [105.5, 182, 259, 331.5], labels = ['күн', 'сағат', 'мин', 'сек'];
  xs.forEach((x, i) => {
    const n = document.createElement('div'); n.className = 'cdn'; n.style.left = x + 'px'; n.style.top = '4975px';
    const l = document.createElement('div'); l.className = 'cdl'; l.textContent = labels[i]; l.style.left = x + 'px'; l.style.top = '5005px';
    box.appendChild(n); box.appendChild(l);
    if (i) { const s = document.createElement('div'); s.className = 'cdsep'; s.style.left = ((x + xs[i - 1]) / 2) + 'px'; box.appendChild(s); }
  });
}
function countdownText(t) {
  const ms = Math.max(0, TOI - (NOW0 + t * 1000));
  const sec = Math.floor(ms / 1000), d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
  return [d, h, m, s].map(v => String(v).padStart(2, '0'));
}
function tornEdge(y0, sign, amp) {
  // irregular torn line across 438 px: big soft hills + small jagged teeth
  const pts = []; const ph = [rnd() * 6, rnd() * 6, rnd() * 6];
  for (let x = -6; x <= 444; x += 3 + rnd() * 4) {
    const big = Math.sin(x / 61 + ph[0]) * .45 + Math.sin(x / 23 + ph[1]) * .3 + Math.sin(x / 9 + ph[2]) * .12;
    const y = y0 + sign * (amp * (0.55 + big * .55) + (rnd() - .5) * 4.5);
    pts.push([x, y]);
  }
  return pts;
}
function buildTorn() {
  const H = 668;
  const top = tornEdge(0, 1, 30), bot = tornEdge(H, -1, 26);
  const inner = [...top, ...bot.slice().reverse()];
  $('#tornImg').style.clipPath = `polygon(${inner.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`;
  // white fibrous paper margin + soft shadow under the picture
  const outerTop = top.map(([x, y]) => [x, y - 3 - rnd() * 4]), outerBot = bot.map(([x, y]) => [x, y + 3 + rnd() * 4]);
  const sh = $('#tornShadow');
  const f = svgEl('filter', { id: 'tornSh', x: '-10%', y: '-10%', width: '120%', height: '120%' }, svgEl('defs', {}, sh));
  svgEl('feDropShadow', { dx: 0, dy: 2, stdDeviation: 3, 'flood-color': '#4a3a36', 'flood-opacity': .35 }, f);
  const d = 'M' + [...outerTop, ...outerBot.slice().reverse()].map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L') + 'Z';
  svgEl('path', { d, fill: '#fffefc', filter: 'url(#tornSh)' }, sh);
  const ed = $('#tornEdge');
  for (const edge of [top, bot]) {
    svgEl('path', { d: 'M' + edge.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L'), fill: 'none', stroke: '#ffffff', 'stroke-width': 1.6, opacity: .9 }, ed);
  }
}
// ---------- wax seal: bumpy wax, shield, gold filigree ----------
const P = a => a.map(v => v.toFixed(2)).join(' ');
function shieldPath(k, cy = 101) {
  // outline of the shield, scaled by k around (100, cy)
  const pts = [[50, 60], [70, 60, 87, 56, 100, 45], [113, 56, 130, 60, 150, 60], [151, 80, 153, 98, 151, 113], [148, 134, 125, 147, 100, 156], [75, 147, 52, 134, 49, 113], [47, 98, 49, 80, 50, 60]];
  const tr = (x, y) => [100 + (x - 100) * k, cy + (y - cy) * k];
  let d = 'M' + P(tr(...pts[0]));
  for (const s of pts.slice(1)) d += 'C' + P([...tr(s[0], s[1]), ...tr(s[2], s[3]), ...tr(s[4], s[5])]);
  return d + 'Z';
}
function buildSeal() {
  let d = '';
  for (let i = 0; i <= 160; i++) {
    const a = i / 160 * Math.PI * 2;
    const r = 90 + 3.0 * Math.sin(5 * a + 1) + 2.0 * Math.sin(9 * a + 2.2) + 1.3 * Math.sin(17 * a + .4) + .7 * Math.sin(29 * a);
    d += (i ? 'L' : 'M') + (100 + r * Math.cos(a)).toFixed(2) + ' ' + (100 + r * Math.sin(a)).toFixed(2);
  }
  d += 'Z';
  $('#sealPath').setAttribute('d', d); $('#sealPathClip').setAttribute('d', d);
  // raised lip of the wax around the impression
  let lip = '', lip2 = '';
  for (let i = 0; i <= 160; i++) {
    const a = i / 160 * Math.PI * 2;
    const w = 1.6 * Math.sin(7 * a + .3) + 1.1 * Math.sin(13 * a + 1.1);
    const r1 = 77 + w, r2 = 72.5 + w * .6;
    lip += (i ? 'L' : 'M') + (100 + r1 * Math.cos(a)).toFixed(2) + ' ' + (100 + r1 * Math.sin(a)).toFixed(2);
    lip2 += (i ? 'L' : 'M') + (100 + r2 * Math.cos(a)).toFixed(2) + ' ' + (100 + r2 * Math.sin(a)).toFixed(2);
  }
  $('#sealLip').setAttribute('d', lip + 'Z'); $('#sealLip2').setAttribute('d', lip2 + 'Z');
  $('#shieldO').setAttribute('d', shieldPath(1));
  $('#shieldI').setAttribute('d', shieldPath(.9));
  $('#shieldG').setAttribute('d', shieldPath(.83));
  // filigree: right half, mirrored to the left, then the whole top mirrored under the text
  const half = ['M100 84C106 77 114 75 120 79C125 82 124 89 119 89C115 89 115 84 118 83',
                'M100 76C104 71 110 70 114 72', 'M103 90C113 91 123 90 132 86', 'M100 61V88'];
  const mx = s => s.replace(/(-?\d+(?:\.\d+)?)(\s+)(-?\d+(?:\.\d+)?)/g, (m, x, sp, y) => (200 - +x) + sp + y);
  const my = s => s.replace(/(-?\d+(?:\.\d+)?)(\s+)(-?\d+(?:\.\d+)?)/g, (m, x, sp, y) => x + sp + (202 - +y)).replace(/V(\d+)/g, (m, y) => 'V' + (202 - +y));
  const orn = $('#orn');
  const all = [];
  for (const s of half) { all.push(s); if (!/^M100 61V/.test(s)) all.push(mx(s)); }
  for (const s of [...all]) all.push(my(s));
  for (const s of all) svgEl('path', { d: s }, orn);
  for (const y of [58, 144]) svgEl('path', { d: `M100 ${y - 5}L103.5 ${y}L100 ${y + 5}L96.5 ${y}Z`, fill: 'url(#gold)', stroke: 'none' }, orn);
}

// ---------- envelope flap (linen) ----------
function flapPaths(c) {
  const side = 190 * c, tip = 432 * c, r = 13;
  const slope = (tip - side) / 219;
  const ay = tip - r * slope;
  const shape = `M-2 -2H440V${side.toFixed(2)}L${219 + r} ${ay.toFixed(2)}Q219 ${tip.toFixed(2)} ${219 - r} ${ay.toFixed(2)}L-2 ${side.toFixed(2)}Z`;
  const line = `M-2 ${side.toFixed(2)}L${219 - r} ${ay.toFixed(2)}Q219 ${tip.toFixed(2)} ${219 + r} ${ay.toFixed(2)}L440 ${side.toFixed(2)}`;
  return { shape, line };
}
function setCover(t) {
  const p = easeInOut((t - FLAP[0]) / (FLAP[1] - FLAP[0]));
  const c = 1 - 0.68 * p;
  const { shape, line } = flapPaths(c);
  const flap = $('#flap');
  flap.style.clipPath = `path('${shape}')`;
  flap.style.backgroundSize = `438px ${(395 * c).toFixed(2)}px`;
  $('#flapLine').setAttribute('d', line);
  $('#pocket').style.opacity = (p * 1).toFixed(3);
  const y = 404 * c, s = 1 + 0.28 * p, rot = 50 * p;
  $('#seal').style.transform = `translate(219px, ${y.toFixed(2)}px) perspective(700px) rotateX(${rot.toFixed(2)}deg) scale(${s.toFixed(4)})`;
  const sh = clamp((t - 1.25) / 1.0);
  $('#sealShine').setAttribute('x', (-70 + sh * 280).toFixed(1));
}

// ---------- intro collage (static first frame) ----------
const KEEP = ['wax', 'waxIn', 'rim', 'lip', 'gold', 'shine', 'sealClip', 'sealShadow', 'emb', 'sealPathClip', 'tornSh'];
function stripIds(n) { if (n.removeAttribute) n.removeAttribute('id'); n.querySelectorAll && n.querySelectorAll('[id]').forEach(e => { if (!KEEP.includes(e.id)) e.removeAttribute('id'); }); return n; }
function buildIntro() {
  const intro = $('#intro');
  const bg = document.createElement('img'); bg.className = 'bgimg'; bg.src = 'assets/yurt.jpg'; intro.appendChild(bg);
  // left column: envelope on top, then the invitation
  const L = document.createElement('div'); L.className = 'col'; L.style.cssText = 'left:120px;width:230px'; intro.appendChild(L);
  const sc = 230 / 438;
  const cov = stripIds($('#cover').cloneNode(true)); cov.style.cssText = `position:absolute;left:0;top:0;transform:scale(${sc});transform-origin:0 0`; L.appendChild(cov);
  const pL = stripIds(page.cloneNode(true)); pL.style.cssText = `position:absolute;left:0;top:${Math.round(767 * sc)}px;transform:scale(${sc});transform-origin:0 0`; L.appendChild(pL);
  // right column: from the bottom of the yurt picture down to the RSVP
  const R = document.createElement('div'); R.className = 'col'; R.style.cssText = 'left:405px;width:200px'; intro.appendChild(R);
  const sr = 200 / 438;
  const pR = stripIds(page.cloneNode(true)); pR.style.cssText = `position:absolute;left:0;top:${-Math.round(1735 * sr)}px;transform:scale(${sr});transform-origin:0 0`; R.appendChild(pR);
  // small phone showing the hero
  const ph = stripIds($('#phone').cloneNode(true));
  const c = ph.querySelector('.cover'); if (c) c.remove();
  ph.style.cssText = 'left:118px;top:372px;transform:scale(.478);transform-origin:0 0';
  intro.appendChild(ph);
}

// ---------- animated elements ----------
let anims = [], sways = [];
let calT0 = 0, tornTop = 1734, pframeTop = 3229, heartLen = 160;
function prepare() {
  buildCalendar(); buildCountdown(); buildTorn(); buildSeal();
  const cd = countdownText(0); $$('.cdn').forEach((e, i) => e.textContent = cd[i]);
  setCover(0);
  buildIntro();               // clones show every element in its final state
  // trigger time: when the element's top enters the lower part of the screen
  const ts = []; for (let t = 0; t <= DUR; t += 1 / 60) ts.push([t, scrollAt(t)]);
  const enter = y => { for (const [t, s] of ts) if (s + VP_H * 0.9 > y + 20) return Math.max(t, COVER_FADE[1]); return DUR; };
  $$('[data-a]', page).forEach(el => {
    const y = el.dataset.y ? +el.dataset.y : el.offsetTop;
    const at = el.dataset.at ? +el.dataset.at : enter(y);
    anims.push({ el, kind: el.dataset.a, t0: at + (+el.dataset.d || 0), dy: +el.dataset.dy || 24 });
  });
  $$('img.sw', page).forEach(el => {
    el.style.transformOrigin = `${el.dataset.ox || '50%'} ${el.dataset.oy || '50%'}`;
    sways.push({ el, amp: +el.dataset.sway || 0, ph: rnd() * 6.28, per: 3.6 + rnd() * 1.6 });
  });
  const cal = anims.find(a => a.el.id === 'cal'); calT0 = cal ? cal.t0 : 13;
  heartLen = $('#heart').getTotalLength();
}

function applyAnim(a, t) {
  const x = (t - a.t0);
  let o = 1, tr = '';
  switch (a.kind) {
    case 'up':   { const e = easeOut(x / .9);  o = e; tr = `translateY(${(1 - e) * a.dy}px)`; break; }
    case 'fade': { const e = easeOut(x / 1.1); o = e; break; }
    case 'left': { const e = easeOut(x / 1.2); o = clamp(x / .6); tr = `translateX(${-(1 - e) * 60}px)`; break; }
    case 'right':{ const e = easeOut(x / 1.2); o = clamp(x / .6); tr = `translateX(${(1 - e) * 60}px)`; break; }
    case 'pop':  { const e = easeBack(x / .95); o = clamp(x / .45); tr = `scale(${.62 + .38 * e})`; break; }
    case 'rise': { const e = easeOut(x / 1.3); o = clamp(x / .7); tr = `translateY(${(1 - e) * 70}px)`; break; }
  }
  a.el.style.opacity = o.toFixed(3);
  a.el.style.transform = tr;
}

function render(t) {
  // intro collage dissolves into the phone
  const io = 1 - clamp((t - INTRO[0]) / (INTRO[1] - INTRO[0]));
  $('#intro').style.display = io <= 0 ? 'none' : 'block';
  $('#intro').style.opacity = io.toFixed(3);
  // scroll
  const s = scrollAt(t);
  page.style.transform = `translateY(${-s.toFixed(2)}px)`;
  // envelope: flap lifts with the seal, then dissolves into the hero
  const cover = $('#cover');
  const co = 1 - easeInOut((t - COVER_FADE[0]) / (COVER_FADE[1] - COVER_FADE[0]));
  cover.style.display = co <= 0 ? 'none' : 'block';
  cover.style.opacity = co.toFixed(3);
  setCover(t);
  // entrances
  for (const a of anims) applyAnim(a, t);
  // gentle sway of the cut-out flowers
  for (const w of sways) {
    const rot = w.amp * Math.sin(2 * Math.PI * t / w.per + w.ph);
    w.el.style.transform = `rotate(${rot.toFixed(3)}deg)`;
  }
  // portrait: slow push-out (Ken Burns)
  const kb = easeInOut((t - 3.4) / 8);
  $('#portrait').style.transform = `scale(${(1.07 - .07 * kb).toFixed(4)}) translate(${(3 - 3 * kb).toFixed(2)}px, ${(6 - 6 * kb).toFixed(2)}px)`;
  // yurt picture: parallax + slow zoom while it passes through the screen
  const p = clamp((s - (tornTop - VP_H)) / (668 + VP_H));
  $('#yurt').style.transform = `translateY(${((p - .5) * 60).toFixed(2)}px) scale(${(1.08 - .08 * p).toFixed(4)}) rotate(${((p - .5) * 6).toFixed(3)}deg)`;
  // peony picture: slow zoom while visible
  const q = clamp((s - (pframeTop - VP_H)) / (165 + VP_H));
  $('#peonyImg').style.transform = `scale(${(1.1 - .1 * q).toFixed(4)})`;
  // calendar heart is drawn by hand
  const hp = easeInOut((t - calT0 - .6) / 1.4);
  $('#heart').style.strokeDasharray = heartLen;
  $('#heart').style.strokeDashoffset = (heartLen * (1 - hp)).toFixed(2);
  // countdown ticks
  const cd = countdownText(t); $$('.cdn', page).forEach((e, i) => e.textContent = cd[i]);
}

async function init() {
  await document.fonts.ready;
  await Promise.all($$('img').map(i => i.decode ? i.decode().catch(() => {}) : 0));
  prepare();
  await Promise.all($$('img').map(i => i.decode ? i.decode().catch(() => {}) : 0));
  render(0);
  window.READY = true;
}
window.FPS = FPS; window.DUR = DUR;
window.renderAt = t => render(t);
window.renderFrame = i => render(i / FPS);
window.scrollAt = scrollAt;
init();
})();
