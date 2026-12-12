// Анель · Қыз ұзату — deterministic frame-by-frame animation of index.html.
// render.js calls window.renderFrame(i) for every frame and screenshots the page.
(() => {
'use strict';
const FPS = 30, DUR = 29.0;
const VP_H = 767, PAGE_H = 5008, MAX_SCROLL = PAGE_H - VP_H;
const INTRO_END = 0.93;            // collage cover, then hard cut to the phone
const COVER_FADE = [2.95, 3.5];    // frame picture fades into the hero
// momentum "flicks" like a finger scroll: [start time, target scroll]
const FLICKS = [[4.8, 353], [6.3, 651], [7.7, 941], [9.3, 1158], [11.0, 1541], [13.3, 2134],
                [15.9, 2581], [18.4, 3056], [20.9, 3425], [23.2, 3873], [25.6, MAX_SCROLL]];
// countdown: the moment the video starts, and the celebration (Almaty time)
const NOW0 = Date.parse('2026-12-12T13:00:00+05:00');
const TOI = Date.parse('2027-02-04T19:00:00+05:00');

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeOut = x => 1 - Math.pow(1 - clamp(x), 3);
const easeInOut = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const easeBack = x => { x = clamp(x); const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
let seed = 11;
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

// ---------- build static parts ----------
const page = $('#page');
function buildCalendar() {
  const cal = $('#cal');
  const cx = i => 110 + i * 36.5;
  ['ДС', 'СС', 'СР', 'БС', 'ЖМ', 'СН', 'ЖС'].forEach((w, i) => {
    const d = document.createElement('div'); d.className = 'wd'; d.textContent = w;
    d.style.left = cx(i) + 'px'; d.style.top = '1937px'; cal.appendChild(d);
  });
  // February 2027 starts on a Monday and has 28 days
  for (let n = 1; n <= 28; n++) {
    const col = (n - 1) % 7, row = Math.floor((n - 1) / 7);
    const d = document.createElement('div'); d.className = 'day'; d.textContent = n;
    d.style.left = cx(col) + 'px'; d.style.top = (1986 + row * 36) + 'px'; cal.appendChild(d);
  }
  const svg = svgEl('svg', { width: 60, height: 56, viewBox: '0 0 60 56', id: 'heartSvg' });
  svg.style.left = (cx(3) - 30) + 'px'; svg.style.top = (1986 - 30) + 'px'; svg.style.overflow = 'visible';
  svgEl('path', { id: 'heart', d: 'M30 50C22 43 7 34 6 21C5 12 11 6 18 6C24 6 28 10 30 14C32 10 36 6 42 6C49 6 55 12 54 21C53 34 38 43 30 50Z',
    fill: 'none', stroke: '#5f8190', 'stroke-width': 1.3, 'stroke-linecap': 'round' }, svg);
  cal.appendChild(svg);
}
function buildCountdown() {
  const box = $('#cdBox');
  const xs = [105, 181, 257, 333], labels = ['күн', 'сағат', 'мин', 'сек'];
  xs.forEach((x, i) => {
    const n = document.createElement('div'); n.className = 'cd cdn'; n.style.cssText = `left:${x}px;top:4862px;font-size:26px;line-height:1.2;margin-top:-.6em;color:#fff;font-family:Forum`;
    const l = document.createElement('div'); l.className = 'cd'; l.textContent = labels[i]; l.style.cssText = `left:${x}px;top:4893px;font-size:14.5px;line-height:1.2;margin-top:-.6em;color:#fff;font-family:Forum;letter-spacing:.03em`;
    box.appendChild(n); box.appendChild(l);
    if (i) { const s = document.createElement('div'); s.className = 'cdsep'; s.style.left = (x - 38) + 'px'; box.appendChild(s); }
  });
}
function countdownText(t) {
  let ms = Math.max(0, TOI - (NOW0 + t * 1000));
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
  const top = tornEdge(0, 1, 26), bot = tornEdge(640, -1, 24);
  const inner = [...top, ...bot.slice().reverse()];
  const poly = inner.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',');
  $('#tornImg').style.clipPath = `polygon(${poly})`;
  // white fibrous paper margin + soft shadow under the picture
  const outerTop = top.map(([x, y]) => [x, y - 3 - rnd() * 4]), outerBot = bot.map(([x, y]) => [x, y + 3 + rnd() * 4]);
  const sh = $('#tornShadow');
  const defs = svgEl('defs', {}, sh);
  const f = svgEl('filter', { id: 'tornSh', x: '-10%', y: '-10%', width: '120%', height: '120%' }, defs);
  svgEl('feDropShadow', { dx: 0, dy: 2, stdDeviation: 3, 'flood-color': '#5b5a55', 'flood-opacity': .35 }, f);
  const d = 'M' + [...outerTop, ...outerBot.slice().reverse()].map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L') + 'Z';
  svgEl('path', { d, fill: '#fffefc', filter: 'url(#tornSh)' }, sh);
  // thin fibres on the edge
  const ed = $('#tornEdge');
  for (const edge of [top, bot]) {
    const dd = 'M' + edge.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L');
    svgEl('path', { d: dd, fill: 'none', stroke: '#ffffff', 'stroke-width': 1.6, opacity: .9 }, ed);
  }
}
const birdsFlock = [];
function buildFlock() {
  const g = $('#flock');
  [[0, 210, 1.0, 0], [34, 236, .8, .9], [62, 198, .7, 1.7], [-26, 250, .65, 2.4]].forEach(([dx, y, s, ph]) => {
    const p = svgEl('path', { fill: 'none', stroke: '#4a5f86', 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
    birdsFlock.push({ p, dx, y, s, ph });
  });
}
const sparks = [];
function buildSparks() {
  const g = $('#spark');
  for (let i = 0; i < 34; i++) {
    const c = svgEl('circle', { cx: (rnd() * 438).toFixed(1), cy: (rnd() * 331).toFixed(1), r: (0.6 + rnd() * 1.1).toFixed(2), fill: '#fff' }, g);
    sparks.push({ c, ph: rnd() * 6.28, sp: 0.6 + rnd() * 1.4 });
  }
}
function buildSeal() {
  let d = '';
  for (let i = 0; i <= 120; i++) {
    const a = i / 120 * Math.PI * 2;
    const r = 66 + 2.4 * Math.sin(5 * a + 1) + 1.6 * Math.sin(9 * a + 2.2) + 1.1 * Math.sin(17 * a + .4) + .6 * Math.sin(31 * a);
    d += (i ? 'L' : 'M') + (75 + r * Math.cos(a)).toFixed(2) + ' ' + (75 + r * Math.sin(a)).toFixed(2);
  }
  d += 'Z';
  $('#sealPath').setAttribute('d', d); $('#sealPathClip').setAttribute('d', d);
}

// ---------- intro collage (static first frame) ----------
function stripIds(n) { if (n.removeAttribute) n.removeAttribute('id'); n.querySelectorAll && n.querySelectorAll('[id]').forEach(e => { if (!['wax', 'disc', 'shine', 'sealClip', 'sealShadow', 'sealPathClip'].includes(e.id)) e.removeAttribute('id'); }); return n; }
function buildIntro() {
  const intro = $('#intro');
  const bg = document.createElement('img'); bg.className = 'bgimg'; bg.src = 'assets/yurt.jpg'; intro.appendChild(bg);
  // left column: frame picture on top, then the invitation
  const L = document.createElement('div'); L.className = 'col'; L.style.cssText = 'left:120px;width:230px'; intro.appendChild(L);
  const sc = 230 / 438;
  const cov = stripIds($('#cover').cloneNode(true)); cov.style.cssText = `position:absolute;left:0;top:0;transform:scale(${sc});transform-origin:0 0`; L.appendChild(cov);
  const pL = stripIds(page.cloneNode(true)); pL.style.cssText = `position:absolute;left:0;top:${Math.round(767 * sc)}px;transform:scale(${sc});transform-origin:0 0`; L.appendChild(pL);
  // right column: date … hosts
  const R = document.createElement('div'); R.className = 'col'; R.style.cssText = 'left:405px;width:200px'; intro.appendChild(R);
  const sr = 200 / 438;
  const pR = stripIds(page.cloneNode(true)); pR.style.cssText = `position:absolute;left:0;top:${-Math.round(1712 * sr)}px;transform:scale(${sr});transform-origin:0 0`; R.appendChild(pR);
  // small phone showing the hero
  const ph = stripIds($('#phone').cloneNode(true));
  const c = ph.querySelector('.cover'); if (c) c.remove();
  ph.style.cssText = 'left:118px;top:378px;transform:scale(.478);transform-origin:0 0';
  intro.appendChild(ph);
}

// ---------- animated elements ----------
let anims = [], sways = [];
function prepare() {
  buildCalendar(); buildCountdown(); buildTorn(); buildFlock(); buildSparks(); buildSeal();
  const cd = countdownText(0); $$('.cdn').forEach((e, i) => e.textContent = cd[i]);
  buildIntro();               // clones show every element in its final state
  // trigger time: when the element's top enters the lower part of the screen
  const ts = []; for (let t = 0; t <= DUR; t += 1 / 60) ts.push([t, scrollAt(t)]);
  const enter = y => { for (const [t, s] of ts) if (s + VP_H * 0.9 > y + 20) return Math.max(t, 3.2); return DUR; };
  $$('[data-a]', page).forEach(el => {
    const y = el.dataset.y ? +el.dataset.y : el.offsetTop;
    const at = el.dataset.at ? +el.dataset.at : enter(y);
    anims.push({ el, kind: el.dataset.a, t0: at + (+el.dataset.d || 0), dy: +el.dataset.dy || 24 });
  });
  $$('img.sw', page).forEach(el => {
    el.style.transformOrigin = `${el.dataset.ox || '50%'} ${el.dataset.oy || '50%'}`;
    sways.push({ el, amp: +el.dataset.sway || 0, bob: +el.dataset.bob || 0, ph: rnd() * 6.28, per: 3.6 + rnd() * 1.6 });
  });
  const cal = anims.find(a => a.el.id === 'cal'); calT0 = cal ? cal.t0 : 11;
  const card = anims.find(a => a.el.classList.contains('card')); bflyT0 = card ? card.t0 + 0.5 : 8;
  const torn = $('#torn').offsetTop; tornT0 = enter(torn);
  heartLen = $('#heart').getTotalLength();
}
let calT0 = 0, bflyT0 = 0, tornT0 = 0, heartLen = 160;

function applyAnim(a, t) {
  const x = (t - a.t0);
  let o = 1, tr = '';
  switch (a.kind) {
    case 'up':   { const e = easeOut(x / .9);  o = e; tr = `translateY(${(1 - e) * a.dy}px)`; break; }
    case 'fade': { const e = easeOut(x / 1.1); o = e; break; }
    case 'left': { const e = easeOut(x / 1.2); o = clamp(x / .6); tr = `translateX(${-(1 - e) * 70}px)`; break; }
    case 'right':{ const e = easeOut(x / 1.2); o = clamp(x / .6); tr = `translateX(${(1 - e) * 70}px)`; break; }
    case 'pop':  { const e = easeBack(x / .95); o = clamp(x / .45); tr = `scale(${.62 + .38 * e})`; break; }
    case 'rise': { const e = easeOut(x / 1.3); o = clamp(x / .7); tr = `translateY(${(1 - e) * 80}px)`; break; }
  }
  a.el.style.opacity = o.toFixed(3);
  a.el.style.transform = tr;
}

function render(t) {
  // intro collage
  $('#intro').style.display = t < INTRO_END ? 'block' : 'none';
  // scroll
  const s = scrollAt(t);
  page.style.transform = `translateY(${-s.toFixed(2)}px)`;
  // cover: slow zoom, shine on the seal, then fade into the hero
  const cover = $('#cover');
  const co = 1 - easeInOut((t - COVER_FADE[0]) / (COVER_FADE[1] - COVER_FADE[0]));
  cover.style.display = co <= 0 ? 'none' : 'block';
  cover.style.opacity = co.toFixed(3);
  const z = 1 + 0.11 * easeInOut((t - INTRO_END) / 2.5);
  $('#coverImg').style.transform = `scale(${z.toFixed(4)})`;
  const sealOut = easeInOut((t - 2.8) / .6);
  $('#seal').style.transform = `scale(${(z * (1 + .1 * sealOut)).toFixed(4)})`;
  $('#seal').style.opacity = (1 - sealOut * .6).toFixed(3);
  const sh = clamp((t - 1.45) / .9);
  $('#sealShine').setAttribute('x', (-60 + sh * 230).toFixed(1));
  // entrances
  for (const a of anims) applyAnim(a, t);
  // gentle sway / bob of the cut-out flowers and birds
  for (const w of sways) {
    const ph = 2 * Math.PI * t / w.per + w.ph;
    const rot = w.amp * Math.sin(ph), bob = w.bob * Math.sin(ph * 1.3);
    w.el.style.transform = `translateY(${bob.toFixed(2)}px) rotate(${rot.toFixed(3)}deg)`;
  }
  // portrait: slow push-in (Ken Burns)
  const kb = easeInOut((t - 2.9) / 7.5);
  $('#portrait').style.transform = `scale(${(1.08 - .08 * kb).toFixed(4)}) translate(${(-4 + 4 * kb).toFixed(2)}px, ${(5 - 5 * kb).toFixed(2)}px)`;
  // yurt picture: parallax + slow zoom while it passes through the screen
  const tornTop = 2645, p = clamp((s - (tornTop - VP_H)) / (640 + VP_H));
  $('#yurt').style.transform = `translateY(${((p - .5) * 56).toFixed(2)}px) scale(${(1.07 - .07 * p).toFixed(4)})`;
  // flock crossing the sky of the yurt picture
  const ft = t - tornT0 + 1.2;
  for (const b of birdsFlock) {
    const x = -40 + ft * 38 + b.dx, y = b.y - ft * 4 + Math.sin(ft * 1.3 + b.ph) * 3;
    const flap = Math.sin(ft * 9 + b.ph * 3), w = 11 * b.s, hgt = (2 + 5 * flap) * b.s;
    b.p.setAttribute('d', `M${(x - w).toFixed(1)} ${(y - hgt).toFixed(1)}Q${(x - w * .45).toFixed(1)} ${(y - hgt * .4 - 3 * b.s).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}Q${(x + w * .45).toFixed(1)} ${(y - hgt * .4 - 3 * b.s).toFixed(1)} ${(x + w).toFixed(1)} ${(y - hgt).toFixed(1)}`);
    b.p.style.opacity = ft < 0 ? 0 : 1;
  }
  // calendar heart is drawn by hand
  const hp = easeInOut((t - calT0 - .6) / 1.4);
  $('#heart').style.strokeDasharray = heartLen;
  $('#heart').style.strokeDashoffset = (heartLen * (1 - hp)).toFixed(2);
  // butterfly flies in and settles on the card
  const bt = t - bflyT0, bf = $('#butterfly'), bimg = $('#bfly');
  if (bt < 0) { bf.style.opacity = 0; }
  else {
    const u = easeOut(bt / 2.0), q = 1 - u;
    const P = [[150, -150], [90, 120], [30, -40], [0, 0]];
    const bx = q * q * q * P[0][0] + 3 * q * q * u * P[1][0] + 3 * q * u * u * P[2][0] + u * u * u * P[3][0];
    const by = q * q * q * P[0][1] + 3 * q * q * u * P[1][1] + 3 * q * u * u * P[2][1] + u * u * u * P[3][1];
    const flying = clamp(1 - (bt - 1.6) / .6);
    const f = flying * (0.5 + 0.5 * Math.abs(Math.cos(bt * 2 * Math.PI * 6.5))) + (1 - flying) * (0.86 + 0.14 * Math.cos(bt * 2 * Math.PI * .9));
    bf.style.opacity = clamp(bt / .35).toFixed(3);
    bf.style.transform = `translate(${bx.toFixed(2)}px, ${by.toFixed(2)}px) rotate(${(flying * -12 + Math.sin(bt * 1.7) * 3).toFixed(2)}deg)`;
    bimg.style.transform = `scaleX(${f.toFixed(3)})`;
  }
  // footer sparkles + countdown
  for (const k of sparks) k.c.setAttribute('opacity', (0.15 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(t * k.sp * 2 + k.ph), 3)).toFixed(3));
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
