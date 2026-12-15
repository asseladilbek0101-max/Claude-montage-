// Бексұлтан & Әсел · Үйлену той — deterministic frame-by-frame animation of index.html.
// render.js calls window.renderFrame(i) for every frame and screenshots the page.
(() => {
'use strict';
const FPS = 30, DUR = 33.0;
const VP_H = 767, PAGE_H = 5328, MAX_SCROLL = PAGE_H - VP_H;
const INTRO_END = 0.93;            // collage cover, then hard cut to the phone
const ZOOM = [0.93, 5.6];          // slow push-in on the closed envelope
const FLAP = [2.9, 5.2];           // the flap slowly lifts with the seal
const COVER_FADE = [5.0, 5.9];     // the envelope dissolves into the hero, then the names are written
// momentum "flicks" like a finger scroll: [start time, target scroll]
const FLICKS = [[8.7, 353], [10.2, 630], [11.6, 941], [13.2, 1420], [14.9, 1820], [17.2, 2454],
                [19.8, 2901], [22.3, 3376], [24.8, 3745], [27.1, 4193], [29.5, MAX_SCROLL]];
// countdown: the moment the video starts, and the celebration (Shymkent time)
const NOW0 = Date.parse('2026-12-15T13:00:00+05:00');
const TOI = Date.parse('2027-12-24T19:00:00+05:00');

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
    d.style.left = cx(i) + 'px'; d.style.top = '2217px'; cal.appendChild(d);
  });
  // December 2027 starts on a Wednesday and has 31 days; the wedding is on Friday the 24th
  const FIRST = 2, ROW0 = 2266, DAY = 24;
  for (let n = 1; n <= 31; n++) {
    const k = n - 1 + FIRST, col = k % 7, row = Math.floor(k / 7);
    const d = document.createElement('div'); d.className = 'day'; d.textContent = n;
    d.style.left = cx(col) + 'px'; d.style.top = (ROW0 + row * 36) + 'px'; cal.appendChild(d);
  }
  const kd = DAY - 1 + FIRST;
  const svg = svgEl('svg', { width: 60, height: 56, viewBox: '0 0 60 56', id: 'heartSvg' });
  svg.style.left = (cx(kd % 7) - 30) + 'px'; svg.style.top = (ROW0 + Math.floor(kd / 7) * 36 - 30) + 'px'; svg.style.overflow = 'visible';
  svgEl('path', { id: 'heart', d: 'M30 50C22 43 7 34 6 21C5 12 11 6 18 6C24 6 28 10 30 14C32 10 36 6 42 6C49 6 55 12 54 21C53 34 38 43 30 50Z',
    fill: 'none', stroke: '#a8874a', 'stroke-width': 1.4, 'stroke-linecap': 'round' }, svg);
  cal.appendChild(svg);
}
function buildCountdown() {
  const box = $('#cdBox');
  const xs = [105, 181, 257, 333], labels = ['күн', 'сағат', 'мин', 'сек'];
  xs.forEach((x, i) => {
    const n = document.createElement('div'); n.className = 'cd cdn'; n.style.cssText = `left:${x}px;top:5182px;font-size:26px;line-height:1.2;margin-top:-.6em;color:#fff;font-family:Forum`;
    const l = document.createElement('div'); l.className = 'cd'; l.textContent = labels[i]; l.style.cssText = `left:${x}px;top:5213px;font-size:14.5px;line-height:1.2;margin-top:-.6em;color:#fff;font-family:Forum;letter-spacing:.03em`;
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
    const p = svgEl('path', { fill: 'none', stroke: '#a98a4c', 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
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
// ---------- wax seal: shield-shaped wax, shield impression, gold filigree ----------
const P = a => a.map(v => v.toFixed(2)).join(' ');
const SHIELD = [[50, 60], [70, 60, 87, 56, 100, 45], [113, 56, 130, 60, 150, 60], [151, 80, 153, 98, 151, 113],
                [148, 134, 125, 147, 100, 156], [75, 147, 52, 134, 49, 113], [47, 98, 49, 80, 50, 60]];
function shieldPath(k, cy = 101) {
  const tr = (x, y) => [100 + (x - 100) * k, cy + (y - cy) * k];
  let d = 'M' + P(tr(...SHIELD[0]));
  for (const s of SHIELD.slice(1)) d += 'C' + P([...tr(s[0], s[1]), ...tr(s[2], s[3]), ...tr(s[4], s[5])]);
  return d + 'Z';
}
function shieldPoly(k, n, smooth, bump, cy = 101) {
  // sample the shield outline, round its corners (like soft wax) and add small bumps
  let pts = []; let p0 = SHIELD[0];
  for (const s of SHIELD.slice(1)) {
    for (let i = 0; i < n; i++) {
      const u = i / n, v = 1 - u;
      const x = v * v * v * p0[0] + 3 * v * v * u * s[0] + 3 * v * u * u * s[2] + u * u * u * s[4];
      const y = v * v * v * p0[1] + 3 * v * v * u * s[1] + 3 * v * u * u * s[3] + u * u * u * s[5];
      pts.push([100 + (x - 100) * k, cy + (y - cy) * k]);
    }
    p0 = [s[4], s[5]];
  }
  for (let it = 0; it < smooth; it++) {
    pts = pts.map((_, i) => { let sx = 0, sy = 0; for (let j = -3; j <= 3; j++) { const q = pts[(i + j + pts.length) % pts.length]; sx += q[0]; sy += q[1]; } return [sx / 7, sy / 7]; });
  }
  return 'M' + pts.map(([x, y]) => {
    const a = Math.atan2(y - cy, x - 100);
    const f = 1 + bump * (Math.sin(7 * a + 1) * .9 + Math.sin(13 * a + 2.2) * .6 + Math.sin(23 * a + .4) * .35);
    return P([100 + (x - 100) * f, cy + (y - cy) * f]);
  }).join('L') + 'Z';
}
function buildSeal() {
  const wax = shieldPoly(1.34, 40, 9, .016);
  $('#sealPath').setAttribute('d', wax); $('#sealPathClip').setAttribute('d', wax);
  $('#sealLip').setAttribute('d', shieldPoly(1.17, 40, 5, .01));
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

// ---------- envelope: inside, two side flaps, bottom flap, top flap with the seal ----------
const TIP = 462, SIDE = 318;
function buildEnvelope() {
  const poly = pts => `polygon(${pts.map(([x, y]) => `${x}px ${y}px`).join(',')})`;
  $('#eSideL').style.clipPath = poly([[-4, 246], [214, 468], [224, 474], [214, 480], [-4, 780]]);
  $('#eSideR').style.clipPath = poly([[442, 246], [224, 468], [214, 474], [224, 480], [442, 780]]);
  let b = `M-4 588L${205} ${480.6}Q219 ${473.5} ${233} ${480.6}L442 588V772H-4Z`;
  $('#eBot').style.clipPath = `path('${b}')`;
  $('#lowEdges').setAttribute('d', `M-4 588L205 480.6Q219 473.5 233 480.6L442 588`);
  // the top flap keeps its closed shape; opening squashes the whole flap towards its fold
  const { shape } = flapPaths(1);
  $('#eFlap').style.clipPath = `path('${shape}')`;
  $('#flapDeco').style.clipPath = `path('${shape}')`;
  $('#flapLine').setAttribute('d', flapPaths(1).line);
  // garlands along the two lower edges of the flap, meeting under the seal
  const d = [219 / 262.1, 144 / 262.1], n = [144 / 262.1, -219 / 262.1];
  const ax = 219 - d[0] * 30 + n[0] * 20, ay = TIP - d[1] * 30 + n[1] * 20;
  const ang = Math.atan2(-d[0], d[1]) * 180 / Math.PI;   // image "up" along the edge, towards the corner
  const gl = $('#garL'), gr = $('#garR'), gh = 58 * 870 / 200;
  gl.style.left = (ax - 29).toFixed(1) + 'px'; gl.style.top = (ay - gh).toFixed(1) + 'px'; gl.style.transform = `rotate(${(-Math.abs(ang)).toFixed(2)}deg)`;
  gr.style.left = (438 - ax - 29).toFixed(1) + 'px'; gr.style.top = (ay - gh).toFixed(1) + 'px'; gr.style.transform = `rotate(${Math.abs(ang).toFixed(2)}deg)`;
}
function flapPaths(c) {
  const side = SIDE * c, tip = TIP * c, r = 15;
  const slope = (tip - side) / 219;
  const ay = tip - r * slope;
  const shape = `M-4 -4H442V${side.toFixed(2)}L${219 + r} ${ay.toFixed(2)}Q219 ${tip.toFixed(2)} ${219 - r} ${ay.toFixed(2)}L-4 ${side.toFixed(2)}Z`;
  const line = `M-4 ${side.toFixed(2)}L${219 - r} ${ay.toFixed(2)}Q219 ${tip.toFixed(2)} ${219 + r} ${ay.toFixed(2)}L442 ${side.toFixed(2)}`;
  return { shape, line };
}
function setCover(t) {
  const z = 1 + 0.27 * easeInOut((t - ZOOM[0]) / (ZOOM[1] - ZOOM[0]));
  $('#envz').style.transform = `scale(${z.toFixed(4)})`;
  const p = easeInOut((t - FLAP[0]) / (FLAP[1] - FLAP[0]));
  const c = 1 - 0.4 * p;
  $('#flapBox').style.transform = `scaleY(${c.toFixed(4)})`;
  $('#eFlap').style.filter = `brightness(${(1 + 0.05 * p).toFixed(3)})`;
  const y = TIP * c - 8 * c, rot = Math.acos(clamp(c, .2, 1)) * 180 / Math.PI;
  $('#seal').style.transform = `translate(219px, ${y.toFixed(2)}px) perspective(700px) rotateX(${(rot * .8).toFixed(2)}deg) scale(${(1 + .05 * p).toFixed(4)})`;
  const sh = clamp((t - 1.4) / 1.4);
  $('#sealShine').setAttribute('x', (-70 + sh * 280).toFixed(1));
}

// ---------- intro collage (static first frame) ----------
const KEEP_IDS = ['wax', 'waxIn', 'rim', 'lip', 'gold', 'shine', 'sealClip', 'sealShadow', 'emb', 'sealPathClip'];
function stripIds(n) { if (n.removeAttribute) n.removeAttribute('id'); n.querySelectorAll && n.querySelectorAll('[id]').forEach(e => { if (!KEEP_IDS.includes(e.id)) e.removeAttribute('id'); }); return n; }
function buildIntro() {
  const intro = $('#intro');
  const bg = document.createElement('img'); bg.className = 'bgimg'; bg.src = 'assets/intro_bg.jpg'; intro.appendChild(bg);
  // left column: frame picture on top, then the invitation
  const L = document.createElement('div'); L.className = 'col'; L.style.cssText = 'left:120px;width:230px'; intro.appendChild(L);
  const sc = 230 / 438;
  const cov = stripIds($('#cover').cloneNode(true)); cov.style.cssText = `position:absolute;left:0;top:0;transform:scale(${sc});transform-origin:0 0`; L.appendChild(cov);
  const pL = stripIds(page.cloneNode(true)); pL.style.cssText = `position:absolute;left:0;top:${Math.round(767 * sc)}px;transform:scale(${sc});transform-origin:0 0`; L.appendChild(pL);
  // right column: date … hosts
  const R = document.createElement('div'); R.className = 'col'; R.style.cssText = 'left:405px;width:200px'; intro.appendChild(R);
  const sr = 200 / 438;
  const pR = stripIds(page.cloneNode(true)); pR.style.cssText = `position:absolute;left:0;top:${-Math.round(1990 * sr)}px;transform:scale(${sr});transform-origin:0 0`; R.appendChild(pR);
  // small phone showing the hero
  const ph = stripIds($('#phone').cloneNode(true));
  const c = ph.querySelector('.cover'); if (c) c.remove();
  ph.style.cssText = 'left:118px;top:378px;transform:scale(.478);transform-origin:0 0';
  intro.appendChild(ph);
}

// ---------- animated elements ----------
let anims = [], sways = [];
function prepare() {
  buildCalendar(); buildCountdown(); buildTorn(); buildFlock(); buildSparks(); buildSeal(); buildEnvelope();
  const cd = countdownText(0); $$('.cdn').forEach((e, i) => e.textContent = cd[i]);
  setCover(0);
  buildIntro();               // clones show every element in its final state
  // trigger time: when the element's top enters the lower part of the screen
  const ts = []; for (let t = 0; t <= DUR; t += 1 / 60) ts.push([t, scrollAt(t)]);
  const enter = y => { for (const [t, s] of ts) if (s + VP_H * 0.9 > y + 20) return Math.max(t, 5.6); return DUR; };
  $$('[data-a]', page).forEach(el => {
    const y = el.dataset.y ? +el.dataset.y : el.offsetTop;
    const at = el.dataset.at ? +el.dataset.at : enter(y);
    anims.push({ el, kind: el.dataset.a, t0: at + (+el.dataset.d || 0), dy: +el.dataset.dy || 24, wd: +el.dataset.wd || 1.3 });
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
    case 'write': {
      // handwriting: the name is revealed from left to right behind a soft edge
      const u = clamp(x / a.wd), e = easeInOut(u);
      o = clamp(x / .25); tr = `translateY(${((1 - easeOut(u)) * 5).toFixed(2)}px)`;
      const m = u >= 1 ? 'none' : `linear-gradient(90deg,#000 ${(e * 118 - 16).toFixed(2)}%,rgba(0,0,0,0) ${(e * 118).toFixed(2)}%)`;
      a.el.style.webkitMaskImage = m; a.el.style.maskImage = m;
      break;
    }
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
  // cover: slow push-in on the envelope, the flap lifts with the seal, then it dissolves into the hero
  const cover = $('#cover');
  const co = 1 - easeInOut((t - COVER_FADE[0]) / (COVER_FADE[1] - COVER_FADE[0]));
  cover.style.display = co <= 0 ? 'none' : 'block';
  cover.style.opacity = co.toFixed(3);
  if (co > 0) setCover(t);
  // entrances
  for (const a of anims) applyAnim(a, t);
  // gentle sway / bob of the cut-out flowers and birds
  for (const w of sways) {
    const ph = 2 * Math.PI * t / w.per + w.ph;
    const rot = w.amp * Math.sin(ph), bob = w.bob * Math.sin(ph * 1.3);
    w.el.style.transform = `translateY(${bob.toFixed(2)}px) rotate(${rot.toFixed(3)}deg)`;
  }
  // portrait: slow push-in (Ken Burns)
  const kb = easeInOut((t - 5.0) / 7.5);
  $('#portrait').style.transform = `scale(${(1.08 - .08 * kb).toFixed(4)}) translate(${(-4 + 4 * kb).toFixed(2)}px, ${(5 - 5 * kb).toFixed(2)}px)`;
  // swallows picture: parallax + slow zoom while it passes through the screen
  const tornTop = 2965, p = clamp((s - (tornTop - VP_H)) / (640 + VP_H));
  $('#tornPic').style.transform = `translateY(${((p - .5) * 56).toFixed(2)}px) scale(${(1.07 - .07 * p).toFixed(4)})`;
  // small gold swallows crossing the swallows picture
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
