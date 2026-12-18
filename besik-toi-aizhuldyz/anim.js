// Айжұлдыз · бесік той — deterministic frame-by-frame animation of index.html.
// render.js calls window.renderFrame(i) for every frame and screenshots the page (no audio).
(() => {
'use strict';
const FPS = 30, DUR = 47.0;
const G = window.GEOM, C = G.cam;
// scene 1: the album
const COVER = [1.45, 3.65];            // the cover turns over its spine and lands on the table
const ZOOM = [2.7, 5.4];               // the camera moves in onto the first page
const BURST = [2.2, 3.7];              // butterflies fly out of the album
const PEN_IN = [5.0, 5.6], WRITE = [5.6, 7.9], PEN_OUT = [7.95, 8.6];
// scene changes
const X01 = [8.8, 9.6], X12 = [17.0, 17.8], X23 = [26.6, 27.4], X34 = [36.0, 36.8];
const END = [46.1, 46.95];
const ZOOM_S = 1.62, TILT = -13;       // final zoom, and the roll that levels the page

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
const hash = i => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };

// ---------- text helpers ----------
// the writing edge, in px from the element's left side: it sweeps over the glyphs, not the padding
const wEase = u => .72 * clamp(u) + .28 * easeSine(u);
function edgeX(el, u) {
  if (el._pad === undefined) el._pad = parseFloat(getComputedStyle(el).paddingLeft);
  const W = el.offsetWidth, pad = el._pad;
  return pad - 8 + wEase(u) * (W - 2 * pad + 36);
}
function write(el, x, wd) {
  const u = clamp(x / wd);
  el.style.opacity = x <= 0 ? '0' : '1';
  el.style.transform = `translateY(${((1 - easeOut(u)) * 3).toFixed(2)}px)`;
  const E = edgeX(el, u);
  const m = u >= 1 ? 'none' : `linear-gradient(90deg,#000 ${(E - 28).toFixed(1)}px,rgba(0,0,0,0) ${(E + 6).toFixed(1)}px)`;
  el.style.webkitMaskImage = m; el.style.maskImage = m;
}
const penEdge = (el, u) => clamp(edgeX(el, u) - 10, el._pad, el.offsetWidth - el._pad);
function fadeUp(el, x, dy = 16, d = .9) {
  const e = easeOut(x / d);
  el.style.opacity = e.toFixed(3);
  el.style.transform = `translateY(${((1 - e) * dy).toFixed(2)}px)`;
  el.style.filter = e < 1 ? `blur(${((1 - easeOut(x / (d * .7))) * 3).toFixed(2)}px)` : 'none';
}
function popIn(el, x, from = .5, d = .7) {
  const e = easeBack(x / d);
  el.style.opacity = clamp(x / (d * .5)).toFixed(3);
  el.style.transform = `scale(${(from + (1 - from) * e).toFixed(4)})`;
}
function fit(span_, maxW) {
  const pad = parseFloat(getComputedStyle(span_).paddingLeft) * 2;
  const w = span_.getBoundingClientRect().width - pad;
  if (w > maxW) { const row = span_.parentElement, fs = parseFloat(getComputedStyle(row).fontSize); row.style.fontSize = (fs * maxW / w).toFixed(2) + 'px'; }
}
const WRITES = [];
const addWrite = (id, t0, wd, pen) => WRITES.push({ el: $('#' + id), t0, wd, pen });
const place = (el, b) => { el.style.left = b[0] + 'px'; el.style.top = b[1] + 'px'; el.style.width = b[2] + 'px'; el.style.height = b[3] + 'px'; };

// ---------- the album: the photo's camera, the cover turning in 3D ----------
const BW = C.w, BH = C.h;
const proj = X => [C.f * X[0] / X[2] + C.cx, C.f * X[1] / X[2] + C.cy];
const P3 = (o, a, ka, b, kb) => [o[0] + a[0] * ka + b[0] * kb, o[1] + a[1] * ka + b[1] * kb, o[2] + a[2] * ka + b[2] * kb];
function sq2q(q) {
  // homography of the unit square onto the quad q (corners in the order (0,0) (1,0) (1,1) (0,1))
  const [x0, y0] = q[0], [x1, y1] = q[1], [x2, y2] = q[2], [x3, y3] = q[3];
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / den, h = (dx1 * dy3 - dx3 * dy1) / den;
  return [[x1 - x0 + g * x1, x3 - x0 + h * x3, x0], [y1 - y0 + g * y1, y3 - y0 + h * y3, y0], [g, h, 1]];
}
const m3d = (M, W, H) => `matrix3d(${M[0][0] / W},${M[1][0] / W},0,${M[2][0] / W},${M[0][1] / H},${M[1][1] / H},0,${M[2][1] / H},0,0,1,0,${M[0][2]},${M[1][2]},0,${M[2][2]})`;
function coverQuad(a) {
  // the cover turned by angle a (radians) about the spine; returns its corners on screen (before the camera)
  const d = [Math.cos(a) * C.eu[0] + Math.sin(a) * C.n[0], Math.cos(a) * C.eu[1] + Math.sin(a) * C.n[1], Math.cos(a) * C.eu[2] + Math.sin(a) * C.n[2]];
  return [P3(C.O, d, 0, C.ev, 0), P3(C.O, d, BW, C.ev, 0), P3(C.O, d, BW, C.ev, BH), P3(C.O, d, 0, C.ev, BH)].map(proj);
}
const orient = q => (q[1][0] - q[0][0]) * (q[3][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[3][0] - q[0][0]);
const A_END = 180 + Math.asin(Math.min(.5, C.thick / BW)) * 180 / Math.PI;   // the cover's edge rests on the table
const Q0 = coverQuad(0), O0 = orient(Q0);
const Hm = sq2q(Q0);
const mapH = (u, v) => { u /= BW; v /= BH; const w = Hm[2][0] * u + Hm[2][1] * v + Hm[2][2]; return [(Hm[0][0] * u + Hm[0][1] * v + Hm[0][2]) / w, (Hm[1][0] * u + Hm[1][1] * v + Hm[1][2]) / w]; };
const P0 = mapH(BW * .5, BH * .5);
const TARGET = [356, 604];
let cam0 = { c: [P0[0], P0[1]], s: 1, r: 0 };
const camMap = ([x, y]) => {
  const dx = (x - P0[0]) * cam0.s, dy = (y - P0[1]) * cam0.s, c = Math.cos(cam0.r), s = Math.sin(cam0.r);
  return [cam0.c[0] + dx * c - dy * s, cam0.c[1] + dx * s + dy * c];
};
function pagePen(te) {
  // position of the pen on the first page while "Шақыру" is written, in screen px
  const u = clamp((te - WRITE[0]) / (WRITE[1] - WRITE[0]));
  const ln = $('#pl'), w = $('#wPage');
  const x = ln.offsetLeft + w.offsetLeft + penEdge(w, u);
  const y = ln.offsetTop + w.offsetTop + w.offsetHeight * (.58 + .13 * Math.sin(u * 52) * Math.sin(u * 8.1));
  return camMap(mapH(x, y));
}

// ---------- particles ----------
let cv, cx, DPR;
const DOTS = [];
function buildParticles() {
  const cols = ['240,170,200', '232,200,130', '255,255,255', '214,180,232', '246,196,214'];
  for (let i = 0; i < 60; i++) DOTS.push({ x: hash(i + 11) * 720, y: hash(i + 211) * 1320, sp: 10 + hash(i + 311) * 22, r: 1.5 + hash(i + 411) * 3.2, ph: hash(i + 511) * 6.28, sw: 8 + hash(i + 611) * 16, col: cols[i % cols.length] });
}
function glow(x, y, r, a, col) {
  if (a <= 0.003 || r <= 0) return;
  const g = cx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(.35, `rgba(${col},${a * .45})`); g.addColorStop(1, `rgba(${col},0)`);
  cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r, 0, 6.2832); cx.fill();
}
function star(x, y, r, a, rot = 0) {
  if (a <= 0.01) return;
  glow(x, y, r * 2.4, a * .5, '255,214,140');
  cx.save(); cx.translate(x, y); cx.rotate(rot);
  cx.fillStyle = `rgba(255,248,226,${a})`;
  cx.beginPath();
  const k = r * .16;
  cx.moveTo(0, -r); cx.quadraticCurveTo(k, -k, r, 0); cx.quadraticCurveTo(k, k, 0, r); cx.quadraticCurveTo(-k, k, -r, 0); cx.quadraticCurveTo(-k, -k, 0, -r);
  cx.fill(); cx.restore();
}
function trailSparks(t, t0, t1, rate, life, pos, seedBase, spread = 24, fall = 26, size = 1) {
  const k0 = Math.max(0, Math.ceil((t - life - t0) * rate)), k1 = Math.floor((Math.min(t, t1) - t0) * rate);
  for (let k = k0; k <= k1; k++) {
    const te = t0 + k / rate, age = t - te;
    const lf = life * (.55 + .45 * hash(seedBase + k * 7.1));
    if (age < 0 || age > lf) continue;
    const p = pos(te); if (!p) continue;
    const ang = hash(seedBase + k * 3.3) * 6.2832, v = spread * (.3 + .7 * hash(seedBase + k * 5.7));
    const x = p[0] + Math.cos(ang) * v * age, y = p[1] + Math.sin(ang) * v * age + fall * age * age;
    const q = age / lf, tw = .55 + .45 * Math.sin(age * 22 + k);
    const r = size * (0.7 + 1.8 * hash(seedBase + k * 9.9)) * (1 - .5 * q);
    if (hash(seedBase + k * 2.2) < .22) star(x, y, r * 2.6, (1 - q) * tw * .9, age * 2);
    else { glow(x, y, r * 3.2, (1 - q) * .5 * tw, '255,205,110'); cx.fillStyle = `rgba(255,240,205,${((1 - q) * tw).toFixed(3)})`; cx.beginPath(); cx.arc(x, y, r * .6, 0, 6.2832); cx.fill(); }
  }
}
function penAt(w, te) {
  const u = clamp((te - w.t0) / w.wd);
  if (te < w.t0 || u >= 1) return null;
  const r = w.el.getBoundingClientRect(), k = r.width / w.el.offsetWidth;
  return [r.left + penEdge(w.el, u) * k, r.top + r.height * (.56 + .15 * Math.sin(u * 46) * Math.sin(u * 7.3))];
}

// ---------- butterflies (drawn) ----------
const BCOL = [['178,132,222', '250,236,255'], ['236,128,176', '255,232,242'], ['226,180,92', '255,244,214'], ['204,150,226', '255,246,255'], ['242,150,186', '255,246,248']];
function butterfly(x, y, s, rot, flap, ci, a) {
  if (a <= .01) return;
  const [c1, c2] = BCOL[ci % BCOL.length];
  cx.save(); cx.translate(x, y); cx.rotate(rot); cx.globalAlpha = clamp(a);
  const k = .16 + .84 * Math.abs(Math.cos(flap));
  for (const side of [-1, 1]) {
    cx.save(); cx.scale(side * k, 1);
    const g = cx.createRadialGradient(s * .1, -s * .1, s * .05, s * .55, -s * .3, s * 1.05);
    g.addColorStop(0, `rgba(${c2},.98)`); g.addColorStop(.55, `rgba(${c1},.95)`); g.addColorStop(1, `rgba(${c1},.75)`);
    cx.fillStyle = g;
    cx.beginPath(); cx.moveTo(0, -s * .04);
    cx.bezierCurveTo(s * .32, -s * .98, s * 1.18, -s * 1.08, s * 1.02, -s * .36);
    cx.bezierCurveTo(s * .96, -s * .06, s * .46, s * .04, 0, s * .06); cx.fill();
    cx.beginPath(); cx.moveTo(0, s * .04);
    cx.bezierCurveTo(s * .56, s * .06, s * .86, s * .44, s * .62, s * .72);
    cx.bezierCurveTo(s * .42, s * .96, s * .12, s * .58, 0, s * .2); cx.fill();
    cx.strokeStyle = 'rgba(190,140,70,.55)'; cx.lineWidth = Math.max(.6, s * .045);
    cx.beginPath(); cx.moveTo(s * .14, -s * .2); cx.bezierCurveTo(s * .5, -s * .75, s * 1.0, -s * .85, s * .98, -s * .38); cx.stroke();
    cx.fillStyle = 'rgba(255,255,255,.55)';
    cx.beginPath(); cx.arc(s * .62, -s * .5, s * .09, 0, 6.2832); cx.fill();
    cx.restore();
  }
  cx.fillStyle = 'rgba(96,62,78,.92)';
  cx.beginPath(); cx.ellipse(0, s * .12, s * .055, s * .4, 0, 0, 6.2832); cx.fill();
  cx.strokeStyle = 'rgba(96,62,78,.8)'; cx.lineWidth = Math.max(.5, s * .03);
  cx.beginPath(); cx.moveTo(0, -s * .22); cx.quadraticCurveTo(-s * .1, -s * .55, -s * .26, -s * .7);
  cx.moveTo(0, -s * .22); cx.quadraticCurveTo(s * .1, -s * .55, s * .26, -s * .7); cx.stroke();
  cx.restore();
}
// butterflies that fly out of the album as it opens (screen px)
const FLOCK = [];
function buildFlock() {
  for (let i = 0; i < 16; i++) {
    FLOCK.push({ t0: BURST[0] + (BURST[1] - BURST[0]) * (i / 15) + (hash(i + 3) - .5) * .15,
      u: .15 + .7 * hash(i + 21), v: .15 + .7 * hash(i + 31),
      vx: (hash(i + 41) - .5) * 340, vy: -(150 + 170 * hash(i + 51)), s: 20 + 16 * hash(i + 61),
      fr: 9 + 5 * hash(i + 71), wob: 30 + 40 * hash(i + 81), ph: hash(i + 91) * 6.28, ci: i });
  }
}
function flockAt(b, t) {
  const age = t - b.t0;
  if (age < 0 || age > 4.2) return null;
  const st = camMap(mapH(b.u * BW, b.v * BH));
  const x = st[0] + b.vx * age + b.wob * Math.sin(age * 2.2 + b.ph);
  const y = st[1] + b.vy * age - 14 * age * age + 18 * Math.sin(age * 3.1 + b.ph);
  return [x, y, age];
}

function drawFx(t) {
  cx.setTransform(DPR, 0, 0, DPR, 0, 0);
  cx.clearRect(0, 0, 720, 1280);
  cx.globalCompositeOperation = 'lighter';
  if (t < X01[1]) {
    // the gold stars on the cover twinkle until it opens
    const so = 1 - clamp((t - COVER[0]) / .35);
    G.stars.forEach((p, i) => {
      const per = 1.1 + hash(i + 31) * .9, x = (t - hash(i + 41) * 1.2) / per;
      if (x < 0) return;
      const f = x % 1, q = camMap(p);
      star(q[0], q[1], 4 + 4 * hash(i + Math.floor(x) * 3), Math.sin(Math.PI * f) * .9 * so * clamp(t / .6), f * 1.5);
    });
    // golden glitter drifting around the closed album
    if (t < COVER[0] + .8) {
      const go = clamp(t / .5) * (1 - clamp((t - COVER[0]) / .8));
      for (let i = 0; i < 44; i++) {
        const per = 1.2 + hash(i + 1200) * 1.1, x = (t + hash(i + 1210) * per) / per, f = x % 1, n = Math.floor(x);
        const side = hash(i * 3 + n * 7 + 1220), along = hash(i * 5 + n * 11 + 1230);
        const u = side < .5 ? (side < .25 ? -0.02 : 1.02) : along, v = side < .5 ? along : (side < .75 ? -0.02 : 1.02);
        const p = camMap(mapH(u * BW + (hash(i + n + 1240) - .5) * 40, v * BH + (hash(i + n + 1250) - .5) * 40));
        star(p[0], p[1] - f * 14, 2 + 4 * hash(i + n * 3 + 1260), Math.sin(Math.PI * f) * .8 * go, f * 2);
      }
    }
    // golden dust lifting off the page as it is uncovered
    if (t > COVER[0] + .5 && t < 6.8) {
      for (let i = 0; i < 40; i++) {
        const t0 = COVER[0] + .5 + hash(i + 700) * 1.8, age = t - t0, life = 1.4 + hash(i + 710);
        if (age < 0 || age > life) continue;
        const q = age / life;
        const p = camMap(mapH(60 + hash(i + 720) * 640, 80 + hash(i + 730) * 800));
        const x = p[0] + Math.sin(age * 2 + i) * 10, y = p[1] - 40 * age - 10 * age * age;
        star(x, y, 2 + 4 * hash(i + 740), Math.sin(Math.PI * q) * .8, age * 2);
      }
    }
    // the butterflies fly out of the album
    for (const b of FLOCK) {
      const p = flockAt(b, t); if (!p) continue;
      const [x, y, age] = p;
      const a = clamp(age / .35) * (1 - clamp((age - 3.2) / 1.0));
      const vx = b.vx + b.wob * 2.2 * Math.cos(age * 2.2 + b.ph), vy = b.vy - 28 * age + 56 * Math.cos(age * 3.1 + b.ph);
      const rot = Math.atan2(vx, -vy) * .55;
      const sc = b.s * (.55 + .45 * clamp(age / .6)) * (1 + .18 * age);
      glow(x, y, sc * 2.2, .18 * a, '255,226,240');
      cx.globalCompositeOperation = 'source-over';
      butterfly(x, y, sc, rot, age * b.fr * Math.PI + b.ph, b.ci, a);
      cx.globalCompositeOperation = 'lighter';
      if (hash(b.ci + Math.floor(age * 12) * 7) < .5) star(x + (hash(Math.floor(age * 12) + b.ci) - .5) * 10, y + sc * .6, 2.2, .6 * a, age * 3);
    }
    // the pen's sparkles while it writes
    if (t > WRITE[0] && t < WRITE[1] + 1) {
      const h = t < WRITE[1] ? pagePen(t) : null;
      if (h) glow(h[0], h[1], 22, .35, '255,214,140');
      trailSparks(t, WRITE[0], WRITE[1], 55, .9, te => te < WRITE[1] ? pagePen(te) : null, 900, 22, 30, .95);
    }
    // a slow shimmer along the written word
    if (t > WRITE[1] && t < X01[1]) {
      const u = (t - WRITE[1] - .2) / .9;
      if (u > 0 && u < 1) { const p = camMap(mapH(150 + 460 * u, 420)); star(p[0], p[1], 13, Math.sin(Math.PI * u), u * 3); }
    }
  }
  // floating confetti dots and a few butterflies on the cards
  if (t > X01[0]) {
    const vis = clamp((t - X01[0]) / 1.2) * (1 - clamp((t - END[0]) / .6));
    for (const p of DOTS) {
      const y = (p.y + (t - X01[0]) * p.sp) % 1320 - 20, x = p.x + Math.sin(t * .6 + p.ph) * p.sw;
      const a = vis * (.2 + .26 * (.5 + .5 * Math.sin(t * 1.3 + p.ph)));
      cx.globalCompositeOperation = 'source-over';
      cx.fillStyle = `rgba(${p.col},${a.toFixed(3)})`; cx.beginPath(); cx.arc(x, y, p.r, 0, 6.2832); cx.fill();
      cx.globalCompositeOperation = 'lighter';
    }
    for (let i = 0; i < 10; i++) {
      const per = 1.6 + hash(i + 900), x = (t - X01[0] - hash(i + 910) * 2) / per; if (x < 0) continue;
      const n = Math.floor(x), f = x % 1;
      star(60 + 600 * hash(i * 7 + n * 13 + 1), 80 + 1100 * hash(i * 11 + n * 17 + 2), 4 + 5 * hash(i + n), Math.sin(Math.PI * f) * .7 * vis, f * 2);
    }
    // two butterflies cross each card slowly
    cx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 8; i++) {
      const t0 = X01[0] + .8 + i * 4.6 + hash(i + 1500) * 1.2, age = t - t0, life = 7.5;
      if (age < 0 || age > life) continue;
      const q = age / life, dir = i % 2 ? -1 : 1;
      const x = dir > 0 ? lerp(-40, 760, q) : lerp(760, -40, q);
      const yb = i % 4 < 2 ? 130 + 150 * hash(i + 1510) : 1080 + 150 * hash(i + 1510);   // above or below the text
      const y = yb - 70 * q + 22 * Math.sin(age * 1.9 + i);
      const a = clamp(age / .6) * clamp((life - age) / .6) * vis;
      butterfly(x, y, 15 + 6 * hash(i + 1520), dir * (1.15 + .15 * Math.sin(age * 2)), age * 10 * Math.PI, i + 1, a * .9);
    }
    cx.globalCompositeOperation = 'lighter';
  }
  // the pens of the handwritten words on the cards
  WRITES.forEach((w, i) => {
    if (w.pen || t < w.t0 || t > w.t0 + w.wd + 1.0) return;
    if (w.el.closest('.scene').style.display === 'none') return;
    const h = penAt(w, Math.min(t, w.t0 + w.wd - .001));
    if (h && t < w.t0 + w.wd) { star(h[0], h[1], 9, .95, t * 4); glow(h[0], h[1], 24, .3, '255,214,140'); }
    trailSparks(t, w.t0, w.t0 + w.wd, 50, .9, te => penAt(w, te), 1000 + i * 977, 22, 30, .85);
  });
  cx.globalCompositeOperation = 'source-over';
}

// ---------- scenes ----------
function scene0(t) {
  // camera: from the whole album to the first page, levelled
  const e = easeInOut(span(t, ZOOM));
  cam0 = { c: [lerp(P0[0], TARGET[0], e), lerp(P0[1], TARGET[1], e)], s: lerp(1, ZOOM_S, e) * (1 + .025 * easeSine(t / 1.6) * (1 - e)), r: TILT * e * Math.PI / 180 };
  $('#cam0').style.transform = `translate(${cam0.c[0].toFixed(2)}px,${cam0.c[1].toFixed(2)}px) rotate(${(TILT * e).toFixed(3)}deg) scale(${cam0.s.toFixed(4)}) translate(${(-P0[0]).toFixed(2)}px,${(-P0[1]).toFixed(2)}px)`;
  // the cover turns over the spine (in 3D, through the photo's camera)
  const k = easeInOut(span(t, COVER));
  const deg = A_END * k, a = deg * Math.PI / 180, sh = Math.sin(Math.min(a, Math.PI));
  const q = coverQuad(a), o = orient(q);
  const front = o * O0 > 0, tiny = Math.abs(o) < Math.abs(O0) * .004;
  const cov = $('#cover'), end = $('#endp');
  if (!tiny) {
    const m = m3d(sq2q(q), BW, BH);
    (front ? cov : end).style.transform = m;
  }
  cov.style.visibility = front && !tiny ? 'visible' : 'hidden';
  end.style.visibility = !front && !tiny ? 'visible' : 'hidden';
  cov.style.filter = deg > .5 ? `brightness(${(1 - .16 * sh).toFixed(3)})` : 'none';
  end.style.filter = `brightness(${(.78 + .22 * clamp((deg - 100) / 80)).toFixed(3)})`;
  $('#pageShade').style.opacity = (.8 * sh * (deg < 90 ? 1 : .6 + .4 * sh)).toFixed(3);
  $('#strap').style.opacity = (1 - clamp((deg - 1) / 22)).toFixed(3);
  write($('#wPage'), t - WRITE[0], WRITE[1] - WRITE[0]);
  // the golden pen
  const pen = $('#pen');
  let p = null, op = 1;
  if (t >= PEN_IN[0] && t < PEN_IN[1]) { const kk = easeOut(span(t, PEN_IN)), qq = pagePen(WRITE[0]); p = [lerp(900, qq[0], kk), lerp(120, qq[1], kk)]; op = clamp((t - PEN_IN[0]) / .2); }
  else if (t >= PEN_IN[1] && t < WRITE[1]) p = pagePen(Math.max(t, WRITE[0]));
  else if (t >= WRITE[1] && t < PEN_OUT[1]) { const kk = easeIn(span(t, PEN_OUT)), qq = pagePen(WRITE[1] - .001); p = [lerp(qq[0], 960, kk), lerp(qq[1], 80, kk)]; }
  if (p) {
    pen.style.display = 'block';
    const lift = t < WRITE[0] || t > WRITE[1] ? 1 : 0;
    pen.style.transform = `translate(${(p[0] - 20).toFixed(2)}px,${(p[1] - 400).toFixed(2)}px) scale(.82)`;
    pen.style.opacity = op.toFixed(3);
    $('#penShadow').setAttribute('transform', `translate(${44 + 10 * lift} ${428 + 14 * lift}) rotate(-40)`);
  } else pen.style.display = 'none';
}
const drift = (id, t, t0, len, s0 = 1.02, ds = .045) => { $(id).style.transform = `scale(${(s0 + ds * easeSine((t - t0) / len)).toFixed(4)})`; };
function scene1(t) {
  drift('#cam1', t, X01[0], 9);
  write($('#wKur'), t - 9.9, 1.35);
  $$('#s1 .bl .w').forEach((el, i) => fadeUp(el, t - (11.45 + i * .42), 14));
}
function scene2(t) {
  drift('#cam2', t, X12[0], 10.4);
  // the big butterfly opens and closes its wings; the small one flutters about
  const fl = .78 + .22 * Math.cos(t * 2 * Math.PI * .9);
  $('#bf1').style.transform = `translate(${(3 * Math.sin(t * .7)).toFixed(2)}px,${(4 * Math.sin(t * 1.1)).toFixed(2)}px) rotate(${(1.5 * Math.sin(t * .8)).toFixed(2)}deg) scaleX(${fl.toFixed(3)})`;
  const f2 = .45 + .55 * Math.abs(Math.cos(t * Math.PI * 2.4));
  $('#bf2').style.transform = `translate(${(18 * Math.sin(t * .75) + 6 * Math.sin(t * 2.1)).toFixed(2)}px,${(12 * Math.sin(t * 1.05 + .5)).toFixed(2)}px) rotate(${(8 * Math.sin(t * .9)).toFixed(2)}deg) scaleX(${f2.toFixed(3)})`;
  fadeUp($('#i1'), t - 18.1, 14); fadeUp($('#i2'), t - 18.5, 14);
  write($('#wName'), t - 19.1, 1.6);
  $$('#s2 .ib .w').forEach((el, i) => fadeUp(el, t - (20.9 + i * .45), 14));
}
function scene3(t) {
  drift('#cam3', t, X23[0], 10);
  write($('#wDay'), t - 27.7, 1.3);
  fadeUp($('#c1'), t - 29.2, 12); fadeUp($('#c2'), t - 29.55, 12);
  { const x = t - 30.1, e = easeOut(x / .5), bnc = x > .5 ? Math.abs(Math.sin((x - .5) * 7)) * Math.exp(-(x - .5) * 5) * 8 : 0;
    $('#pin').style.opacity = clamp(x / .25).toFixed(3); $('#pin').style.transform = `translateY(${(-(1 - e) * 40 - bnc).toFixed(2)}px)`; }
  fadeUp($('#l1'), t - 30.6, 12);
  write($('#wHall'), t - 31.0, 1.2);
  fadeUp($('#l3'), t - 32.3, 12);
}
function scene4(t) {
  drift('#cam4', t, X34[0], 11);
  // the stork and its cloud float
  $('#stork').style.transform = `translate(${(2.5 * Math.sin(t * .9)).toFixed(2)}px,${(4 * Math.sin(t * 1.25)).toFixed(2)}px) rotate(${(.5 * Math.sin(t * .8 + 1)).toFixed(3)}deg)`;
  write($('#wHost'), t - 37.1, 1.2);
  fadeUp($('#hNames'), t - 38.5, 12);
  const dp = easeInOut(span(t, [39.0, 39.7]));
  $('#div').style.clipPath = `inset(0 ${(50 - 50 * dp).toFixed(2)}% 0 ${(50 - 50 * dp).toFixed(2)}%)`;
  popIn($('#divS'), t - 39.0, .2, .6); $('#divS').style.transformOrigin = '150px 15px';
  write($('#q1'), t - 39.8, 1.35); write($('#q2'), t - 41.25, 1.6);
}

const SCENES = ['#s0', '#s1', '#s2', '#s3', '#s4'];
const XS = [X01, X12, X23, X34];
function render(t) {
  const vis = [t < X01[1], t >= X01[0] && t < X12[1], t >= X12[0] && t < X23[1], t >= X23[0] && t < X34[1], t >= X34[0]];
  SCENES.forEach((id, i) => $(id).style.display = vis[i] ? 'block' : 'none');
  XS.forEach((x, i) => $(SCENES[i + 1]).style.opacity = easeInOut(span(t, x)).toFixed(3));
  if (vis[0]) scene0(t);
  if (vis[1]) scene1(t);
  if (vis[2]) scene2(t);
  if (vis[3]) scene3(t);
  if (vis[4]) scene4(t);
  $$('.gold').forEach((el, i) => el.style.backgroundPosition = `${(50 + 48 * Math.sin(t * .9 + i * 1.3)).toFixed(2)}% 0`);
  const f = Math.max(.5 * Math.sin(Math.PI * span(t, X01)), ...XS.slice(1).map(x => .28 * Math.sin(Math.PI * span(t, x))));
  $('#flash').style.opacity = f.toFixed(3);
  $('#white').style.opacity = Math.max(1 - easeOut(t / .6), easeInOut(span(t, END))).toFixed(3);
  drawFx(t);
}

async function init() {
  await document.fonts.load('40px "GV Kazakh"'); await document.fonts.load('40px "Bad Script KZ"');
  await document.fonts.ready;
  await Promise.all($$('img').map(i => i.decode ? i.decode().catch(() => {}) : 0));
  DPR = window.devicePixelRatio || 1;
  cv = $('#fx'); cv.width = 720 * DPR; cv.height = 1280 * DPR; cx = cv.getContext('2d');
  $('#page').style.transform = m3d(Hm, BW, BH);
  $('#cover').style.transform = m3d(Hm, BW, BH);
  place($('#strap'), G.strap);
  place($('#bf1'), G.bf[0]); place($('#bf2'), G.bf[1]); place($('#stork'), G.stork);
  SCENES.slice(1).forEach(id => $(id).style.display = 'block');
  fit($('#wPage'), 560); fit($('#wCover'), 470);
  $$('#s1 .bl .w').forEach(el => fit(el, 500));
  $$('#s2 .bl .w').forEach(el => fit(el, 440));
  fit($('#wName'), 470); fit($('#wKur'), 480); fit($('#wDay'), 470); fit($('#wHall'), 400);
  fit($('#wHost'), 470); fit($('#q1'), 540); fit($('#q2'), 600); fit($('#hNames'), 500);
  buildParticles(); buildFlock();
  addWrite('wPage', WRITE[0], WRITE[1] - WRITE[0], true);
  addWrite('wKur', 9.9, 1.35); addWrite('wName', 19.1, 1.6); addWrite('wDay', 27.7, 1.3); addWrite('wHall', 31.0, 1.2);
  addWrite('wHost', 37.1, 1.2); addWrite('q1', 39.8, 1.35); addWrite('q2', 41.25, 1.6);
  render(0);
  window.READY = true;
}
window.FPS = FPS; window.DUR = DUR;
window.renderAt = t => render(t);
window.renderFrame = i => render(i / FPS);
init();
})();
