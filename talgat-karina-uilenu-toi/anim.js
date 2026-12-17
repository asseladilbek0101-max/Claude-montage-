// Талғат & Карина · Үйлену той — deterministic frame-by-frame animation of index.html.
// render.js calls window.renderFrame(i) for every frame and screenshots the page.
(() => {
'use strict';
const FPS = 30, DUR = 42.5;
const VP_H = 805, PAGE_H = 5570, MAX_SCROLL = PAGE_H - VP_H;
const INTRO_END = 0.93;            // collage cover, then hard cut to the phone
const ZOOM = [0.93, 3.6];          // slow push-in on the closed envelope
const PRESS = [2.95, 3.55];        // the wax seal is pressed once before the envelope opens
const F_TOP = [3.3, 5.0];          // the four flaps lift one after another, towards the viewer
const F_BOT = [3.9, 5.6];
const F_SIDE = [4.5, 6.2];
const SHADE = [3.6, 6.3];          // light comes into the envelope
// momentum "flicks" like a finger scroll: [start time, target scroll] (the times of the sample video + 3.2 s)
const FLICKS = [[9.05, 278], [10.4, 502], [12.8, 792], [16.6, 979], [19.6, 1310], [21.2, 1505], [22.4, 1690],
                [25.0, 1950], [25.8, 2245], [27.0, 2465], [30.4, 2715], [31.2, 3080], [33.4, 3460], [35.8, 3700],
                [36.8, 4165], [39.2, 4540], [41.0, MAX_SCROLL + 10], [41.55, MAX_SCROLL]];
// countdown: as in the sample — 39 days 20 h 00 min 22 s left near the end of the video
const TOI = Date.parse('2026-11-28T17:00:00+05:00');
const NOW0 = TOI - ((39 * 24 + 20) * 3600 + 22 + 41.2) * 1000;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeOut = x => 1 - Math.pow(1 - clamp(x), 3);
const easeInOut = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const easeSine = x => { x = clamp(x); return 0.5 - 0.5 * Math.cos(Math.PI * x); };
const easeBack = x => { x = clamp(x); const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
let seed = 17;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const SVGNS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs, parent) => { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };

// ---------- scroll curve ----------
function flickDur(d) { return 1.25 + Math.abs(d) / 1100; }
function scrollAt(t) {
  let s = 0;
  for (const [t0, target] of FLICKS) {
    if (t < t0) break;
    const d = target - s, dur = flickDur(d), k = 4.0;
    const x = clamp((t - t0) / dur);
    s = s + d * (1 - Math.exp(-k * x)) / (1 - Math.exp(-k));
  }
  return s;
}

const page = $('#page');

// ---------- calendar: November 2026 starts on a Sunday, the wedding is on Saturday the 28th ----------
function buildCalendar() {
  const cal = $('#cal');
  const cx = i => 111 + i * 35.6;
  ['ДС', 'СС', 'СР', 'БС', 'ЖМ', 'СН', 'ЖС'].forEach((w, i) => {
    const d = document.createElement('div'); d.className = 'wd'; d.textContent = w;
    d.style.left = cx(i) + 'px'; d.style.top = '2250px'; cal.appendChild(d);
  });
  const FIRST = 6, ROW0 = 2295, DAY = 28;
  for (let n = 1; n <= 30; n++) {
    const k = n - 1 + FIRST, col = k % 7, row = Math.floor(k / 7);
    const d = document.createElement('div'); d.className = 'day'; d.textContent = n;
    d.style.left = cx(col) + 'px'; d.style.top = (ROW0 + row * 34.5) + 'px'; cal.appendChild(d);
  }
  const kd = DAY - 1 + FIRST;
  const svg = svgEl('svg', { width: 60, height: 56, viewBox: '0 0 60 56' });
  svg.style.left = (cx(kd % 7) - 30) + 'px'; svg.style.top = (ROW0 + Math.floor(kd / 7) * 34.5 - 29) + 'px'; svg.style.overflow = 'visible';
  svgEl('path', { id: 'heart', d: 'M30 51C22 44 7 35 6 22C5 13 11 7 18 7C24 7 28 11 30 15C32 11 36 7 42 7C49 7 55 13 54 22C53 35 38 44 30 51Z',
    fill: 'none', stroke: '#5f74a0', 'stroke-width': 1.5, 'stroke-linecap': 'round' }, svg);
  cal.appendChild(svg);
}
function buildCountdown() {
  const box = $('#cdBox');
  const xs = [105, 181, 258, 331], labels = ['күн', 'сағат', 'мин', 'сек'];
  xs.forEach((x, i) => {
    const n = document.createElement('div'); n.className = 'cd cdn'; n.style.cssText = `left:${x}px;top:5407px;font-size:27px;line-height:1.2;margin-top:-.6em;font-weight:500`;
    const l = document.createElement('div'); l.className = 'cd'; l.textContent = labels[i]; l.style.cssText = `left:${x}px;top:5436px;font-size:15.5px;line-height:1.2;margin-top:-.6em`;
    box.appendChild(n); box.appendChild(l);
    if (i) { const s = document.createElement('div'); s.className = 'cdsep'; s.style.left = ((xs[i - 1] + x) / 2) + 'px'; box.appendChild(s); }
  });
}
function countdownText(t) {
  const ms = Math.max(0, TOI - (NOW0 + t * 1000));
  const sec = Math.floor(ms / 1000), d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
  return [d, h, m, s].map(v => String(v).padStart(2, '0'));
}

// ---------- hero: torn paper edge, monogram frame, names ----------
function tornEdge(y0, amp) {
  const pts = []; const ph = [rnd() * 6, rnd() * 6, rnd() * 6];
  for (let x = -6; x <= 444; x += 3 + rnd() * 4) {
    const big = Math.sin(x / 57 + ph[0]) * .45 + Math.sin(x / 21 + ph[1]) * .3 + Math.sin(x / 8 + ph[2]) * .12;
    pts.push([x, y0 + amp * big + (rnd() - .5) * 4]);
  }
  return pts;
}
function buildTornHero() {
  const sv = $('#tornHero');
  const e = tornEdge(608, 11);
  const defs = svgEl('defs', {}, sv);
  const f = svgEl('filter', { id: 'tornSh', x: '-10%', y: '-30%', width: '120%', height: '160%' }, defs);
  svgEl('feDropShadow', { dx: 0, dy: -2, stdDeviation: 2.6, 'flood-color': '#2a3242', 'flood-opacity': .42 }, f);
  const d = 'M' + e.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L') + 'L444 640L-6 640Z';
  svgEl('path', { d, fill: '#f7f5f2', filter: 'url(#tornSh)' }, sv);
  svgEl('path', { d: 'M' + e.map(([x, y]) => `${x.toFixed(1)} ${(y + 1).toFixed(1)}`).join('L'), fill: 'none', stroke: '#ffffff', 'stroke-width': 1.8, opacity: .95 }, sv);
}
let monoPaths = [];
function buildMono() {
  const g = $('#monoFrame');
  const ell = (rx, ry) => `M${75 - rx} 79A${rx} ${ry} 0 1 1 ${75 + rx} 79A${rx} ${ry} 0 1 1 ${75 - rx} 79Z`;
  const ps = [ell(47, 62), ell(42.5, 57.5)];
  // crown on top and drop below: small fleur with scrolls, mirrored
  const half = ['M75 5C71 9 71 14 75 17C79 14 79 9 75 5Z',
                'M75 17C67 11 58 12 56 18C54.5 23 59 26 62 23C64 21 62 18 60 19',
                'M75 21C69 19 63 21 60 25', 'M75 153C71 149 71 144 75 141C79 144 79 149 75 153Z',
                'M75 141C67 147 58 146 56 140C54.5 135 59 132 62 135C64 137 62 140 60 139',
                // side scrolls
                'M27 63C21 68 20 77 24 82C27 86 32 84 32 80C32 77 29 76 27.5 78',
                'M27 95C21 90 20 81 24 76'];
  const mx = s => s.replace(/(-?\d+(?:\.\d+)?)(\s+)(-?\d+(?:\.\d+)?)/g, (m, x, sp, y) => (150 - +x) + sp + y);
  for (const s of half) { ps.push(s); if (!/^M75 (5|153)C/.test(s)) ps.push(mx(s)); }
  for (const p of ps) { const e = svgEl('path', { d: p }, g); monoPaths.push(e); }
  for (const [x, y] of [[75, 26], [75, 132], [20, 79], [130, 79]]) svgEl('circle', { cx: x, cy: y, r: 1.5, fill: '#a98d55', stroke: 'none' }, g);
}
function layoutNames() {
  // centre "Талғат & Карина" as one line
  const els = ['#nT', '#nA', '#nK'].map(s => $(s));
  const ws = els.map(e => e.offsetWidth - parseFloat(getComputedStyle(e).fontSize) * 1.0);
  const gap = 12, total = ws[0] + ws[1] + ws[2] + gap * 2;
  let x = 219 - total / 2;
  els.forEach((e, i) => { e.style.left = (x - parseFloat(getComputedStyle(e).fontSize) * .5).toFixed(1) + 'px'; x += ws[i] + gap; });
}
const heroSparks = [], progSparks = [], footSparks = [];
function buildSparks() {
  const g = $('#heroSpark');
  for (let i = 0; i < 26; i++) {
    const c = svgEl('circle', { r: (0.7 + rnd() * 1.2).toFixed(2), fill: i % 3 ? '#c4a96e' : '#ffffff' }, g);
    heroSparks.push({ c, x: rnd() * 438, y: rnd() * 600, sp: 6 + rnd() * 10, ph: rnd() * 6.28, tw: 0.6 + rnd() * 1.4 });
  }
  const gp = $('#progSpark');
  for (let i = 0; i < 22; i++) {
    const c = svgEl('circle', { cx: (rnd() * 400).toFixed(1), cy: (rnd() * 515).toFixed(1), r: (0.5 + rnd()).toFixed(2), fill: '#fff' }, gp);
    progSparks.push({ c, ph: rnd() * 6.28, sp: 0.6 + rnd() * 1.4 });
  }
  const gf = $('#spark');
  for (let i = 0; i < 40; i++) {
    const c = svgEl('circle', { r: (0.5 + rnd() * 1.1).toFixed(2), fill: '#fff' }, gf);
    footSparks.push({ c, x: rnd() * 438, y: rnd() * 465, sp: 4 + rnd() * 8, ph: rnd() * 6.28, tw: 0.6 + rnd() * 1.4 });
  }
}

// ---------- envelope: four flaps cut along the folds of the photo ----------
// fold lines measured on the photo (1080x1920), mapped to the 438x762 cover (scale 0.40556, 8 px cropped on top)
const K = 438 / 1080, OY = -8;
const P = (x, y) => [x * K, y * K + OY];
function buildEnvelope() {
  const poly = pts => `polygon(${pts.map(([x, y]) => `${x.toFixed(2)}px ${y.toFixed(2)}px`).join(',')})`;
  $('#eT').style.clipPath = poly([P(81.6, -20), P(1002.4, -20), P(540, 881)]);
  $('#eB').style.clipPath = poly([P(537, 837), P(-20, 1697.6), P(-20, 1940), P(1100, 1940), P(1100, 1696.6)]);
  $('#eL').style.clipPath = poly([P(-20, -20), P(81.6, -20), P(525.3, 854.7), P(-20, 1697.6)]);
  $('#eR').style.clipPath = poly([P(1002.4, -20), P(1100, -20), P(1100, 1696.6), P(551.3, 867.6)]);
  // hinges: top edge, bottom edge, left and right edges of the photo
  $('#fT').style.transformOrigin = `219px ${OY}px`;
  $('#fB').style.transformOrigin = `219px ${(1920 * K + OY).toFixed(1)}px`;
  $('#fL').style.transformOrigin = `0px 381px`;
  $('#fR').style.transformOrigin = `438px 381px`;
}
function flapAngle(t, [a, b]) { return 97 * easeInOut((t - a) / (b - a)); }   // past 90° a flap is out of sight
function setCover(t) {
  const z = 1 + 0.075 * easeSine((t - ZOOM[0]) / (ZOOM[1] - ZOOM[0]));
  $('#envz').style.transform = `scale(${z.toFixed(4)})`;
  const aT = flapAngle(t, F_TOP), aB = flapAngle(t, F_BOT), aS = flapAngle(t, F_SIDE);
  const vis = a => a < 92 ? 'visible' : 'hidden';
  const shadeF = a => `brightness(${(1 - 0.16 * Math.sin(a * Math.PI / 180)).toFixed(3)})`;
  $('#fT').style.transform = `rotateX(${aT.toFixed(2)}deg)`; $('#fT').style.visibility = vis(aT); $('#eT').style.filter = shadeF(aT);
  $('#fB').style.transform = `rotateX(${(-aB).toFixed(2)}deg)`; $('#fB').style.visibility = vis(aB); $('#eB').style.filter = shadeF(aB);
  $('#fL').style.transform = `rotateY(${(-aS).toFixed(2)}deg)`; $('#fL').style.visibility = vis(aS); $('#eL').style.filter = shadeF(aS);
  $('#fR').style.transform = `rotateY(${aS.toFixed(2)}deg)`; $('#fR').style.visibility = vis(aS); $('#eR').style.filter = shadeF(aS);
  // the seal: pressed once, then it goes up with the top flap
  const pr = clamp((t - PRESS[0]) / (PRESS[1] - PRESS[0]));
  const ps = 1 - 0.045 * Math.sin(Math.PI * clamp(pr * 1.6)) + 0.03 * Math.sin(Math.PI * clamp((pr - .55) / .45));
  $('#seal').style.transform = `scale(${ps.toFixed(4)})`;
  const sh = clamp((t - 1.5) / 1.5);
  $('#sealShine').style.backgroundPosition = `${(-170 + sh * 340).toFixed(1)}px 0`;
  $('#glow').style.opacity = (1 - easeInOut((t - F_TOP[0]) / 1.2)).toFixed(3);
  $('#shade').style.opacity = (1 - easeInOut((t - SHADE[0]) / (SHADE[1] - SHADE[0]))).toFixed(3);
}

// ---------- intro collage (static first frame) ----------
const KEEP_IDS = ['ring', 'tornSh'];
function stripIds(n) { if (n.removeAttribute) n.removeAttribute('id'); n.querySelectorAll && n.querySelectorAll('[id]').forEach(e => { if (!KEEP_IDS.includes(e.id)) e.removeAttribute('id'); }); return n; }
function buildIntro() {
  const intro = $('#intro');
  const bg = document.createElement('img'); bg.className = 'bgimg'; bg.src = 'assets/intro_bg.jpg'; intro.appendChild(bg);
  // left column: the closed envelope on top, then the invitation
  const L = document.createElement('div'); L.className = 'col'; L.style.cssText = 'left:110px;width:230px'; intro.appendChild(L);
  const sc = 230 / 438;
  const cov = stripIds($('#cover').cloneNode(true)); cov.style.cssText = `position:absolute;left:0;top:0;height:762px;transform:scale(${sc});transform-origin:0 0`;
  const shd = cov.querySelector('div'); if (shd) shd.remove();
  L.appendChild(cov);
  const pL = stripIds(page.cloneNode(true)); pL.style.cssText = `position:absolute;left:0;top:${Math.round(762 * sc)}px;transform:scale(${sc});transform-origin:0 0`; L.appendChild(pL);
  // right column: date … hosts
  const R = document.createElement('div'); R.className = 'col'; R.style.cssText = 'left:400px;width:212px'; intro.appendChild(R);
  const sr = 212 / 438;
  const pR = stripIds(page.cloneNode(true)); pR.style.cssText = `position:absolute;left:0;top:${-Math.round(1700 * sr)}px;transform:scale(${sr});transform-origin:0 0`; R.appendChild(pR);
  // small phone showing the first page
  const ph = stripIds($('#phone').cloneNode(true));
  for (const sel of ['.cover', '.urlbar', '.scrollbar']) { const c = ph.querySelector(sel); if (c) c.remove(); }
  ph.style.cssText = 'left:108px;top:370px;transform:scale(.478);transform-origin:0 0';
  intro.appendChild(ph);
}

// ---------- animated elements ----------
let anims = [], sways = [];
let calT0 = 0, dateT0 = 0, heartLen = 160, dHeartLen = 250, monoLens = [];
function prepare() {
  buildCalendar(); buildCountdown(); buildTornHero(); buildMono(); buildSparks(); buildEnvelope();
  layoutNames();
  const sealShine = document.createElement('div'); sealShine.id = 'sealShine';
  sealShine.style.cssText = 'left:0;top:0;width:166px;height:166px;background:linear-gradient(105deg,rgba(255,255,255,0) 35%,rgba(255,255,255,.55) 50%,rgba(255,255,255,0) 65%) 0 0/166px 166px no-repeat;' +
    '-webkit-mask-image:url(assets/seal.png);-webkit-mask-size:166px 166px;mask-image:url(assets/seal.png);mask-size:166px 166px;mix-blend-mode:soft-light';
  $('#seal').appendChild(sealShine);
  const cd = countdownText(0); $$('.cdn').forEach((e, i) => e.textContent = cd[i]);
  setCover(0);
  buildIntro();               // clones show every element in its final state
  // trigger time: when the element's top enters the lower part of the screen
  const ts = []; for (let t = 0; t <= DUR; t += 1 / 60) ts.push([t, scrollAt(t)]);
  const enter = y => { for (const [t, s] of ts) if (s + VP_H * 0.9 > y + 20) return Math.max(t, 9.1); return DUR; };
  $$('[data-a]', page).forEach(el => {
    const y = el.dataset.y ? +el.dataset.y : (el.offsetTop || parseFloat(el.style.top) || 0);
    const at = el.dataset.at ? +el.dataset.at : enter(y);
    anims.push({ el, kind: el.dataset.a, t0: at + (+el.dataset.d || 0), dy: +el.dataset.dy || 24, wd: +el.dataset.wd || 1.3 });
  });
  $$('img.sw', page).forEach(el => {
    el.style.transformOrigin = `${el.dataset.ox || '50%'} ${el.dataset.oy || '50%'}`;
    sways.push({ el, amp: +el.dataset.sway || 0, ph: rnd() * 6.28, per: 3.6 + rnd() * 1.6 });
  });
  calT0 = anims.find(a => a.el.id === 'cal').t0;
  dateT0 = anims.find(a => a.el.id === 'time17').t0;
  heartLen = $('#heart').getTotalLength();
  dHeartLen = $('#dHeart').getTotalLength();
  monoLens = monoPaths.map(p => p.getTotalLength());
}

function applyAnim(a, t) {
  const x = (t - a.t0);
  let o = 1, tr = '';
  switch (a.kind) {
    case 'up':   { const e = easeOut(x / .9);  o = e; tr = `translateY(${(1 - e) * a.dy}px)`; break; }
    case 'fade': { const e = easeOut(x / 1.1); o = e; break; }
    case 'left': { const e = easeOut(x / 1.2); o = clamp(x / .6); tr = `translateX(${-(1 - e) * 70}px)`; break; }
    case 'right':{ const e = easeOut(x / 1.2); o = clamp(x / .6); tr = `translateX(${(1 - e) * 70}px)`; break; }
    case 'pop':  { const e = easeBack(x / .95); o = clamp(x / .45); tr = `scale(${.62 + .38 * e})`; break; }
    case 'write': write(a.el, x, a.wd); return;
  }
  a.el.style.opacity = o.toFixed(3);
  a.el.style.transform = tr;
}
function write(el, x, wd) {
  // handwriting: the word is revealed from left to right behind a soft edge
  const u = clamp(x / wd), e = easeInOut(u);
  el.style.opacity = clamp(x / .25).toFixed(3);
  el.style.transform = `translateY(${((1 - easeOut(u)) * 5).toFixed(2)}px)`;
  const m = u >= 1 ? 'none' : `linear-gradient(90deg,#000 ${(e * 118 - 16).toFixed(2)}%,rgba(0,0,0,0) ${(e * 118).toFixed(2)}%)`;
  el.style.webkitMaskImage = m; el.style.maskImage = m;
}
function popIn(el, x, from = .6) {
  const e = easeBack(x / .95);
  el.style.opacity = clamp(x / .45).toFixed(3);
  el.style.transform = `scale(${(from + (1 - from) * e).toFixed(4)})`;
}

function render(t) {
  $('#intro').style.display = t < INTRO_END ? 'block' : 'none';
  // scroll
  const s = scrollAt(t);
  page.style.transform = `translateY(${-s.toFixed(2)}px)`;
  // browser bar slides away with the first scroll; iOS-like scroll indicator while moving
  const ub = easeInOut((t - FLICKS[0][0]) / .4);
  $('#urlbar').style.transform = `translateY(${(43 * ub).toFixed(2)}px)`;
  const v = Math.abs(scrollAt(t + 1 / 30) - s) * 30;
  let sv = 0; for (let k = 0; k <= 24; k++) { const tt = t - k / 30; if (tt < 0) break; const vv = Math.abs(scrollAt(tt + 1 / 30) - scrollAt(tt)) * 30; if (vv > 25) { sv = 1 - k / 24; break; } }
  $('#sbar').style.opacity = (0.9 * (v > 25 ? 1 : sv)).toFixed(3);
  $('#sbar').style.transform = `translateY(${(8 + (VP_H - 46 - 16) * clamp(s / MAX_SCROLL)).toFixed(2)}px)`;
  // cover: slow push-in on the envelope, then the flaps open one by one
  const cover = $('#cover');
  const open = t > F_SIDE[1] + .05;
  cover.style.display = open ? 'none' : 'block';
  if (!open) setCover(t);
  // first page: picture eases out, monogram is drawn, names are written by hand
  const kb = easeInOut((t - 3.4) / 8);
  $('#heroPh').style.transform = `scale(${(1.06 - .06 * kb).toFixed(4)})`;
  const mp = easeInOut((t - 5.2) / 1.7);
  monoPaths.forEach((p, i) => { p.style.strokeDasharray = monoLens[i]; p.style.strokeDashoffset = (monoLens[i] * (1 - mp)).toFixed(2); });
  $('#monoFrame').parentNode.querySelectorAll('circle').forEach(c => c.style.opacity = clamp((t - 6.3) / .5).toFixed(3));
  popIn($('#mT'), t - 5.9, .8); popIn($('#mK'), t - 6.2, .8);
  write($('#nT'), t - 6.6, 1.05);
  popIn($('#nA'), t - 7.55, .5);
  write($('#nK'), t - 7.8, 1.05);
  for (const [id, t0] of [['#pv1', 8.55], ['#pv2', 8.75]]) { const e = easeOut((t - t0) / .9); $(id).style.opacity = e.toFixed(3); $(id).style.transform = `translateY(${((1 - e) * 16).toFixed(2)}px)`; }
  { const e = easeOut((t - 5.6) / 1.2); const cf = $('#cfHero'); cf.style.opacity = clamp((t - 5.6) / .6).toFixed(3); cf.style.transform = `translate(${((1 - e) * 40).toFixed(2)}px, ${((1 - e) * 20).toFixed(2)}px) rotate(${((1 - e) * 14).toFixed(2)}deg)`; }
  $('#ringText').setAttribute('transform', `rotate(${(t * 22).toFixed(2)} 46 46)`);
  for (const k of heroSparks) {
    const y = (k.y + t * k.sp) % 610, x = k.x + Math.sin(t * .7 + k.ph) * 6;
    k.c.setAttribute('cx', x.toFixed(1)); k.c.setAttribute('cy', y.toFixed(1));
    k.c.setAttribute('opacity', (clamp((t - 4.2) / 1.5) * (0.2 + 0.7 * Math.pow(0.5 + 0.5 * Math.sin(t * k.tw * 2 + k.ph), 2))).toFixed(3));
  }
  // entrances
  for (const a of anims) applyAnim(a, t);
  // gentle sway of the cut-out flowers
  for (const w of sways) {
    const ph = 2 * Math.PI * t / w.per + w.ph;
    w.el.style.transform = `rotate(${(w.amp * Math.sin(ph)).toFixed(3)}deg)`;
  }
  // hearts are drawn by hand: around 17:00 and on the 28th in the calendar
  const dh = easeInOut((t - dateT0 + .15) / 1.4);
  $('#dHeart').style.strokeDasharray = dHeartLen; $('#dHeart').style.strokeDashoffset = (dHeartLen * (1 - dh)).toFixed(2);
  const hp = easeInOut((t - calT0 - .6) / 1.4);
  $('#heart').style.strokeDasharray = heartLen; $('#heart').style.strokeDashoffset = (heartLen * (1 - hp)).toFixed(2);
  // programme: slow push-in on the table picture, twinkling lights
  const pp = clamp((s - 1800) / 1500);
  $('#progImg').style.transform = `scale(${(1.1 - .1 * pp).toFixed(4)})`;
  for (const k of progSparks) k.c.setAttribute('opacity', (0.1 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(t * k.sp * 2 + k.ph), 3)).toFixed(3));
  // footer: drifting sparkles, slow zoom, countdown
  const fp = clamp((s - 4300) / 465);
  $('#footImg').style.transform = `scale(${(1.08 - .08 * fp).toFixed(4)})`;
  for (const k of footSparks) {
    const y = (k.y - t * k.sp + 4650) % 465, x = k.x + Math.sin(t * .6 + k.ph) * 5;
    k.c.setAttribute('cx', x.toFixed(1)); k.c.setAttribute('cy', y.toFixed(1));
    k.c.setAttribute('opacity', (0.15 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * k.tw * 2 + k.ph), 3)).toFixed(3));
  }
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
