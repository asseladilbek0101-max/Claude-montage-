// Самат & Алина · Үйлену той — deterministic frame-by-frame animation of index.html.
// render.js calls window.renderFrame(i) for every frame and screenshots the page.
(() => {
'use strict';
const FPS = 30, DUR = 45.0;
const VP_H = 805, PAGE_H = 6014, MAX_SCROLL = PAGE_H - VP_H;
const INTRO_END = 0.93;            // collage cover, then hard cut to the phone
// cover: names on burgundy flowers, the lace envelope is tapped, the flap lifts, the card comes out and fills the screen
const MONO = [1.0, 2.3];
const TAP = 5.0, PRESS = [5.05, 5.6];
const TXT_OUT = [5.4, 6.0];
const FLAP = [5.6, 7.0];           // the lace flap turns up over its hinge (0 -> 180 degrees)
const RISE = [6.8, 8.0];           // the card slides out of the envelope
const DROP = [7.85, 8.85];         // the envelope falls away
const CZOOM = [8.0, 9.2];          // the card grows into the first page
const COVER_END = 9.25;
// card geometry inside the envelope (cover coordinates)
const CARD0 = { x: 54, y: 340, s: 330 / 438 }, CARD_UP = 70, CARD_H0 = 300;   // only the top of the card (the crest) is inside the envelope
// momentum "flicks" like a finger scroll: [start time, target scroll]
const FLICKS = [[13.2, 490], [14.6, 640], [16.8, 1000], [20.2, 1330], [23.0, 1640], [24.4, 1900], [25.8, 2140],
                [28.2, 2330], [29.4, 2950], [31.8, 3200], [33.2, 3720], [36.0, 4020], [37.4, 4420], [39.8, 4800],
                [41.8, MAX_SCROLL + 10], [42.35, MAX_SCROLL]];
const ENTER_MIN = 13.0;
// countdown: 39 days 20 h 00 min 22 s left near the end of the video (as in the previous invitation)
const TOI = Date.parse('2026-11-28T17:00:00+05:00');
const NOW0 = TOI - ((39 * 24 + 20) * 3600 + 22 + 43.8) * 1000;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeOut = x => 1 - Math.pow(1 - clamp(x), 3);
const easeIn = x => Math.pow(clamp(x), 2.2);
const easeInOut = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const easeSine = x => { x = clamp(x); return 0.5 - 0.5 * Math.cos(Math.PI * x); };
const easeBack = x => { x = clamp(x); const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const lerp = (a, b, x) => a + (b - a) * x;
const span = (t, [a, b]) => clamp((t - a) / (b - a));
let seed = 23;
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
    d.style.left = cx(i) + 'px'; d.style.top = '2134px'; cal.appendChild(d);
  });
  const FIRST = 6, ROW0 = 2179, DAY = 28;
  for (let n = 1; n <= 30; n++) {
    const k = n - 1 + FIRST, col = k % 7, row = Math.floor(k / 7);
    const d = document.createElement('div'); d.className = 'day'; d.textContent = n;
    d.style.left = cx(col) + 'px'; d.style.top = (ROW0 + row * 34.5) + 'px'; cal.appendChild(d);
  }
  const kd = DAY - 1 + FIRST;
  const svg = svgEl('svg', { width: 60, height: 56, viewBox: '0 0 60 56' });
  svg.style.left = (cx(kd % 7) - 30) + 'px'; svg.style.top = (ROW0 + Math.floor(kd / 7) * 34.5 - 29) + 'px'; svg.style.overflow = 'visible';
  svgEl('path', { id: 'heart', d: 'M30 51C22 44 7 35 6 22C5 13 11 7 18 7C24 7 28 11 30 15C32 11 36 7 42 7C49 7 55 13 54 22C53 35 38 44 30 51Z',
    fill: 'none', stroke: '#8b2a35', 'stroke-width': 1.5, 'stroke-linecap': 'round' }, svg);
  cal.appendChild(svg);
}
function buildCountdown() {
  const box = $('#cdBox');
  const xs = [105, 181, 258, 331], labels = ['күн', 'сағат', 'мин', 'сек'];
  xs.forEach((x, i) => {
    const n = document.createElement('div'); n.className = 'cd cdn'; n.style.cssText = `left:${x}px;top:5634px;font-size:27px;line-height:1.2;margin-top:-.6em;font-weight:500`;
    const l = document.createElement('div'); l.className = 'cd'; l.textContent = labels[i]; l.style.cssText = `left:${x}px;top:5663px;font-size:15.5px;line-height:1.2;margin-top:-.6em`;
    box.appendChild(n); box.appendChild(l);
    if (i) { const s = document.createElement('div'); s.className = 'cdsep'; s.style.left = ((xs[i - 1] + x) / 2) + 'px'; box.appendChild(s); }
  });
}
function countdownText(t) {
  const ms = Math.max(0, TOI - (NOW0 + t * 1000));
  const sec = Math.floor(ms / 1000), d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
  return [d, h, m, s].map(v => String(v).padStart(2, '0'));
}

// ---------- hero: torn paper edge; cover: monogram frame ----------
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
  const e = tornEdge(768, 8);
  const defs = svgEl('defs', {}, sv);
  const f = svgEl('filter', { id: 'tornSh', x: '-10%', y: '-30%', width: '120%', height: '160%' }, defs);
  svgEl('feDropShadow', { dx: 0, dy: -2, stdDeviation: 2.6, 'flood-color': '#3a2226', 'flood-opacity': .4 }, f);
  const d = 'M' + e.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L') + 'L444 800L-6 800Z';
  svgEl('path', { d, fill: '#ebe6e1', filter: 'url(#tornSh)' }, sv);
  svgEl('path', { d: 'M' + e.map(([x, y]) => `${x.toFixed(1)} ${(y + 1).toFixed(1)}`).join('L'), fill: 'none', stroke: '#ffffff', 'stroke-width': 1.8, opacity: .95 }, sv);
}
let monoPaths = [], monoLens = [];
function buildMono(g, col) {
  const ell = (rx, ry) => `M${75 - rx} 79A${rx} ${ry} 0 1 1 ${75 + rx} 79A${rx} ${ry} 0 1 1 ${75 - rx} 79Z`;
  const ps = [ell(47, 62), ell(42.5, 57.5)];
  const half = ['M75 5C71 9 71 14 75 17C79 14 79 9 75 5Z',
                'M75 17C67 11 58 12 56 18C54.5 23 59 26 62 23C64 21 62 18 60 19',
                'M75 21C69 19 63 21 60 25', 'M75 153C71 149 71 144 75 141C79 144 79 149 75 153Z',
                'M75 141C67 147 58 146 56 140C54.5 135 59 132 62 135C64 137 62 140 60 139',
                'M27 63C21 68 20 77 24 82C27 86 32 84 32 80C32 77 29 76 27.5 78',
                'M27 95C21 90 20 81 24 76'];
  const mx = s => s.replace(/(-?\d+(?:\.\d+)?)(\s+)(-?\d+(?:\.\d+)?)/g, (m, x, sp, y) => (150 - +x) + sp + y);
  for (const s of half) { ps.push(s); if (!/^M75 (5|153)C/.test(s)) ps.push(mx(s)); }
  for (const p of ps) monoPaths.push(svgEl('path', { d: p }, g));
  for (const [x, y] of [[75, 26], [75, 132], [20, 79], [130, 79]]) svgEl('circle', { cx: x, cy: y, r: 1.6, fill: col, stroke: 'none' }, g);
}
const inkCtx = document.createElement('canvas').getContext('2d');
function layoutNames(ids, gap = 11) {
  // centre "Самат & Алина" as one line by the ink of the letters (the script has long swashes)
  const els = ids.map(s => $(s));
  const m = els.map(e => {
    const fs = parseFloat(getComputedStyle(e).fontSize);
    inkCtx.font = `${fs}px "GV Kazakh"`; inkCtx.letterSpacing = (0.03 * fs).toFixed(2) + 'px';
    const r = inkCtx.measureText(e.textContent);
    return { fs, l: -r.actualBoundingBoxLeft, r: r.actualBoundingBoxRight };
  });
  const total = m.reduce((a, k) => a + k.r - k.l, 0) + gap * 2;
  let x = 219 - total / 2;
  els.forEach((e, i) => { e.style.left = (x - m[i].l - m[i].fs * .5).toFixed(1) + 'px'; x += m[i].r - m[i].l + gap; });
}
const heroSparks = [], archSparks = [], progSparks = [], footSparks = [];
function buildSparks() {
  const g = $('#heroSpark');
  for (let i = 0; i < 26; i++) {
    const c = svgEl('circle', { r: (0.7 + rnd() * 1.2).toFixed(2), fill: i % 3 ? '#c6a56a' : '#ffffff' }, g);
    heroSparks.push({ c, x: rnd() * 438, y: rnd() * 740, sp: 6 + rnd() * 10, ph: rnd() * 6.28, tw: 0.6 + rnd() * 1.4 });
  }
  const ga = $('#archSpark');
  for (let i = 0; i < 18; i++) {
    const c = svgEl('circle', { cx: (20 + rnd() * 260).toFixed(1), cy: (30 + rnd() * 330).toFixed(1), r: (0.5 + rnd() * .9).toFixed(2), fill: '#f2dca8' }, ga);
    archSparks.push({ c, ph: rnd() * 6.28, sp: 0.6 + rnd() * 1.4 });
  }
  const gp = $('#progSpark');
  for (let i = 0; i < 24; i++) {
    const c = svgEl('circle', { cx: (rnd() * 400).toFixed(1), cy: (rnd() * 515).toFixed(1), r: (0.5 + rnd()).toFixed(2), fill: i % 2 ? '#ffe2b0' : '#fff' }, gp);
    progSparks.push({ c, ph: rnd() * 6.28, sp: 0.6 + rnd() * 1.4 });
  }
  const gf = $('#spark');
  for (let i = 0; i < 36; i++) {
    const c = svgEl('circle', { r: (0.6 + rnd() * 1.2).toFixed(2), fill: i % 3 ? '#f4dc9c' : '#fff' }, gf);
    footSparks.push({ c, x: rnd() * 438, y: rnd() * 560, sp: 4 + rnd() * 8, ph: rnd() * 6.28, tw: 0.6 + rnd() * 1.4 });
  }
}

// ---------- cover ----------
function setCover(t) {
  // slow push-in on the flowers
  $('#cbg').style.transform = `scale(${(1 + 0.06 * easeSine((t - INTRO_END) / (CZOOM[1] - INTRO_END))).toFixed(4)})`;
  // monogram, title and names
  const mp = easeInOut(span(t, MONO));
  monoPaths.forEach((p, i) => { p.style.strokeDasharray = monoLens[i]; p.style.strokeDashoffset = (monoLens[i] * (1 - mp)).toFixed(2); });
  $('#cmonoFrame').querySelectorAll('circle').forEach(c => c.style.opacity = clamp((t - 2.1) / .5).toFixed(3));
  popIn($('#cmC'), t - 1.75, .8); popIn($('#cmA'), t - 2.0, .8);
  { const e = easeOut((t - 2.2) / .9); $('#ccap').style.opacity = e.toFixed(3); $('#ccap').style.transform = `translateY(${((1 - e) * 12).toFixed(2)}px)`; }
  write($('#cS'), t - 2.5, 1.0);
  popIn($('#cAmp'), t - 3.4, .5);
  write($('#cL'), t - 3.55, 1.0);
  const out = 1 - easeInOut(span(t, TXT_OUT));
  $('#cmono').style.opacity = out.toFixed(3);
  for (const id of ['#ccap', '#cS', '#cAmp', '#cL']) $(id).style.opacity = (parseFloat($(id).style.opacity || 1) * out).toFixed(3);
  // hint under the envelope, breathing until the tap
  const hin = clamp((t - 4.3) / .7), pulse = 0.78 + 0.22 * Math.cos((t - 4.3) * 2 * Math.PI / 1.6);
  $('#chint').style.opacity = (hin * (t < 5 ? pulse : 1) * (1 - easeInOut((t - 5.2) / .5))).toFixed(3);
  // the envelope floats gently before it is tapped
  const fl = Math.sin(t * 2 * Math.PI / 3.4) * 1.6 * (1 - clamp((t - 4.6) / .4));
  // tap: two rings spread from the seal
  $$('#tap i').forEach((r, k) => {
    const x = (t - TAP - k * .16) / .75;
    r.style.opacity = x > 0 && x < 1 ? (0.85 * (1 - x)).toFixed(3) : '0';
    r.style.transform = `scale(${(0.35 + 0.9 * easeOut(x)).toFixed(3)})`;
  });
  // seal pressed once
  const pr = span(t, PRESS);
  const ps = 1 - 0.06 * Math.sin(Math.PI * clamp(pr * 1.6)) + 0.03 * Math.sin(Math.PI * clamp((pr - .55) / .45));
  $('#seal').style.transform = `scale(${ps.toFixed(4)})`;
  // flap turns up over its hinge
  const a = 180 * easeInOut(span(t, FLAP));
  const front = a < 90;
  $('#eFlapF').style.visibility = front ? 'visible' : 'hidden';
  $('#seal').style.visibility = front ? 'visible' : 'hidden';
  $('#eFlapB').style.visibility = front ? 'hidden' : 'visible';
  $('#eFlap').style.zIndex = front ? 5 : 2;
  const sh = Math.sin(a * Math.PI / 180);
  $('#eFlapF').style.filter = `brightness(${(1 - 0.12 * sh).toFixed(3)})`;
  $('#eFlapB').style.filter = `brightness(${(1 - 0.22 * sh).toFixed(3)})`;
  // the envelope falls away
  const dr = easeIn(span(t, DROP));
  const dy = (fl + 620 * dr).toFixed(2), eo = (1 - clamp((dr - .55) / .45)).toFixed(3);
  for (const id of ['#eBack', '#eFront', '#eShadow']) { $(id).style.transform = `translateY(${dy}px)`; $(id).style.opacity = eo; }
  $('#eFlap').style.transform = `translateY(${dy}px) perspective(900px) rotateX(${a.toFixed(2)}deg)`;
  $('#eFlap').style.opacity = eo;
  // the card: out of the envelope, then it grows into the first page
  const ru = easeInOut(span(t, RISE)), cz = easeInOut(span(t, CZOOM));
  const y1 = lerp(CARD0.y, CARD_UP, ru) + fl * (1 - ru);
  const cx = lerp(CARD0.x, 0, cz), cy = lerp(y1, 0, cz), cs = lerp(CARD0.s, 1, cz);
  const card = $('#ccard');
  card.style.transform = `translate(${cx.toFixed(2)}px, ${cy.toFixed(2)}px) scale(${cs.toFixed(4)})`;
  // the card unfolds downwards while it grows
  const hv = lerp(CARD_H0, 779, easeInOut(span(t, [CZOOM[0] - .05, CZOOM[1] - .1])));
  card.style.clipPath = `inset(0 0 ${(779 - hv).toFixed(2)}px 0 round ${(5 * (1 - cz)).toFixed(2)}px)`;
  $('#ccardW').style.filter = cz < 1 ? `drop-shadow(0 ${(8 * (1 - cz)).toFixed(1)}px ${(9 * (1 - cz)).toFixed(1)}px rgba(25,0,6,${(0.45 * (1 - cz)).toFixed(3)}))` : 'none';
}

// ---------- intro collage (static first frame) ----------
const KEEP_IDS = ['ring', 'tornSh'];
function stripIds(n) {
  // clones lose their ids (so the animation never touches them); styles written for an id still apply through a class
  const strip = e => { if (e.id && !KEEP_IDS.includes(e.id)) { e.classList.add('x-' + e.id); e.removeAttribute('id'); } };
  if (n.getAttribute && n.id) strip(n);
  n.querySelectorAll && n.querySelectorAll('[id]').forEach(strip);
  return n;
}
function buildIntro() {
  const intro = $('#intro');
  const bg = document.createElement('img'); bg.className = 'bgimg'; bg.src = 'assets/intro_bg.jpg'; intro.appendChild(bg);
  // left column: the closed envelope on top, then the invitation
  const L = document.createElement('div'); L.className = 'col'; L.style.cssText = 'left:110px;width:230px'; intro.appendChild(L);
  const sc = 230 / 438;
  const cov = stripIds($('#cover').cloneNode(true)); cov.style.cssText = `position:absolute;left:0;top:0;height:640px;transform:scale(${sc});transform-origin:0 0`;
  L.appendChild(cov);
  const pL = stripIds(page.cloneNode(true)); pL.style.cssText = `position:absolute;left:0;top:${Math.round(640 * sc)}px;transform:scale(${sc});transform-origin:0 0`; L.appendChild(pL);
  // right column: date … programme
  const R = document.createElement('div'); R.className = 'col'; R.style.cssText = 'left:400px;width:212px'; intro.appendChild(R);
  const sr = 212 / 438;
  const pR = stripIds(page.cloneNode(true)); pR.style.cssText = `position:absolute;left:0;top:${-Math.round(1630 * sr)}px;transform:scale(${sr});transform-origin:0 0`; R.appendChild(pR);
  // small phone showing the first page
  const ph = stripIds($('#phone').cloneNode(true));
  for (const sel of ['.cover', '.urlbar', '.scrollbar']) { const c = ph.querySelector(sel); if (c) c.remove(); }
  ph.style.cssText = 'left:108px;top:370px;transform:scale(.478);transform-origin:0 0';
  intro.appendChild(ph);
}

// ---------- animated elements ----------
let anims = [], sways = [];
let calT0 = 0, dateT0 = 0, heartLen = 160, dHeartLen = 250;
function prepare() {
  buildCalendar(); buildCountdown(); buildTornHero(); buildMono($('#cmonoFrame'), '#e3cfa6'); buildSparks();
  layoutNames(['#nS', '#nA', '#nL']); layoutNames(['#cS', '#cAmp', '#cL']);
  const sealShine = document.createElement('div'); sealShine.id = 'sealShine';
  sealShine.style.cssText = 'left:0;top:0;width:81.7px;height:85.4px;background:linear-gradient(105deg,rgba(255,255,255,0) 35%,rgba(255,255,240,.6) 50%,rgba(255,255,255,0) 65%) 0 0/81.7px 85.4px no-repeat;' +
    '-webkit-mask-image:url(assets/seal.png);-webkit-mask-size:81.7px 85.4px;mask-image:url(assets/seal.png);mask-size:81.7px 85.4px;mix-blend-mode:soft-light';
  $('#seal').appendChild(sealShine);
  const cd = countdownText(0); $$('.cdn').forEach((e, i) => e.textContent = cd[i]);
  monoLens = monoPaths.map(p => p.getTotalLength());
  setCover(4.9);              // the collage shows the closed envelope with its titles
  buildIntro();               // clones show every element in its final state
  // trigger time: when the element's top enters the lower part of the screen
  const ts = []; for (let t = 0; t <= DUR; t += 1 / 60) ts.push([t, scrollAt(t)]);
  const enter = y => { for (const [t, s] of ts) if (s + VP_H * 0.9 > y + 20) return Math.max(t, ENTER_MIN); return DUR; };
  $$('[data-a]', page).forEach(el => {
    const y = el.dataset.y ? +el.dataset.y : (el.offsetTop || parseFloat(el.style.top) || 0);
    const at = el.dataset.at ? +el.dataset.at : enter(y);
    anims.push({ el, kind: el.dataset.a, t0: at + (+el.dataset.d || 0), dy: +el.dataset.dy || 24, wd: +el.dataset.wd || 1.3 });
  });
  $$('img.sw', page).forEach(el => {
    el.style.transformOrigin = `${el.dataset.ox || '50%'} ${el.dataset.oy || '50%'}`;
    sways.push({ el, amp: +el.dataset.sway || 0, ph: rnd() * 6.28, per: 3.6 + rnd() * 1.6, base: el.style.transform || '' });
  });
  calT0 = anims.find(a => a.el.id === 'cal').t0;
  dateT0 = anims.find(a => a.el.id === 'time17').t0;
  heartLen = $('#heart').getTotalLength();
  dHeartLen = $('#dHeart').getTotalLength();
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
function fadeUp(el, x, dy = 16) { const e = easeOut(x / .9); el.style.opacity = e.toFixed(3); el.style.transform = `translateY(${((1 - e) * dy).toFixed(2)}px)`; }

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
  // cover
  const cover = $('#cover');
  const open = t >= COVER_END;
  cover.style.display = open ? 'none' : 'block';
  if (!open) setCover(t);
  // first page: the card has become the page; crest letters, names written by hand
  const kb = easeInOut((t - COVER_END) / 9);
  $('#heroPh').style.transform = `scale(${(1 + .035 * kb).toFixed(4)})`;
  popIn($('#hC'), t - 9.35, .75); popIn($('#hA'), t - 9.6, .75);
  fadeUp($('#hLabel'), t - 9.75, 12);
  write($('#nS'), t - 9.95, 1.05);
  popIn($('#nA'), t - 10.9, .5);
  write($('#nL'), t - 11.05, 1.05);
  fadeUp($('#pv1'), t - 11.95); fadeUp($('#pv2'), t - 12.15); fadeUp($('#hDate'), t - 12.35, 12);
  $('#ringText').setAttribute('transform', `rotate(${(t * 22).toFixed(2)} 46 46)`);
  for (const k of heroSparks) {
    const y = (k.y + t * k.sp) % 760, x = k.x + Math.sin(t * .7 + k.ph) * 6;
    k.c.setAttribute('cx', x.toFixed(1)); k.c.setAttribute('cy', y.toFixed(1));
    k.c.setAttribute('opacity', (clamp((t - 9.3) / 1.5) * (0.2 + 0.7 * Math.pow(0.5 + 0.5 * Math.sin(t * k.tw * 2 + k.ph), 2))).toFixed(3));
  }
  // entrances
  for (const a of anims) applyAnim(a, t);
  // gentle sway of the cut-out flowers
  for (const w of sways) {
    const ph = 2 * Math.PI * t / w.per + w.ph;
    w.el.style.transform = `${w.base} rotate(${(w.amp * Math.sin(ph)).toFixed(3)}deg)`;
  }
  // hearts are drawn by hand: around 17:00 and on the 28th in the calendar
  const dh = easeInOut((t - dateT0 + .15) / 1.4);
  $('#dHeart').style.strokeDasharray = dHeartLen; $('#dHeart').style.strokeDashoffset = (dHeartLen * (1 - dh)).toFixed(2);
  const hp = easeInOut((t - calT0 - .6) / 1.4);
  $('#heart').style.strokeDasharray = heartLen; $('#heart').style.strokeDashoffset = (heartLen * (1 - hp)).toFixed(2);
  // slow push-ins on the pictures while they pass, twinkling lights
  $('#archImg').style.transform = `scale(${(1.1 - .1 * clamp((s - 900) / 1100)).toFixed(4)})`;
  for (const k of archSparks) k.c.setAttribute('opacity', (0.05 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * k.sp * 2 + k.ph), 4)).toFixed(3));
  $('#progImg').style.transform = `scale(${(1.1 - .1 * clamp((s - 1700) / 1500)).toFixed(4)})`;
  for (const k of progSparks) k.c.setAttribute('opacity', (0.1 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(t * k.sp * 2 + k.ph), 3)).toFixed(3));
  $('#venueImg').style.transform = `scale(${(1.12 - .12 * clamp((s - 2450) / 1300)).toFixed(4)})`;
  // footer: fireflies, slow zoom, countdown
  const fp = clamp((s - 4700) / 509);
  $('#footImg').style.transform = `scale(${(1.08 - .08 * fp).toFixed(4)})`;
  for (const k of footSparks) {
    const y = (k.y - t * k.sp + 5600) % 560, x = k.x + Math.sin(t * .6 + k.ph) * 5;
    k.c.setAttribute('cx', x.toFixed(1)); k.c.setAttribute('cy', y.toFixed(1));
    k.c.setAttribute('opacity', (0.15 + 0.7 * Math.pow(0.5 + 0.5 * Math.sin(t * k.tw * 2 + k.ph), 3)).toFixed(3));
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
