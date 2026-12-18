// Айлин · 1 жас, тұсаукесер — deterministic frame-by-frame animation of index.html.
// render.js calls window.renderFrame(i) for every frame and screenshots the page (no audio).
(() => {
'use strict';
const FPS = 30, DUR = 50.0;
const G = window.GEOM;
// scene 1: the book
const COVER = [1.6, 3.25];             // the cover turns over its spine (0 -> 180 degrees)
const ZOOM = [1.5, 4.1];               // the camera moves in onto the first page
const PEN_IN = [3.85, 4.6], WRITE = [4.6, 8.0], PEN_OUT = [8.05, 8.8];
// scene changes
const X01 = [9.0, 9.9], X12 = [24.3, 25.1], X23 = [33.3, 34.1];
const END = [48.9, 49.8];
const ZOOM_S = 1.08, TILT = 0;         // final zoom (the photo is taken straight from above)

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

// ---------- the book: homography of the cover and the camera ----------
const Hm = G.book.H;
const mapH = (u, v) => { const w = Hm[2][0] * u + Hm[2][1] * v + Hm[2][2]; return [(Hm[0][0] * u + Hm[0][1] * v + Hm[0][2]) / w, (Hm[1][0] * u + Hm[1][1] * v + Hm[1][2]) / w]; };
const P0 = mapH(G.book.w / 2, G.book.h / 2);
const TARGET = [372, 640];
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
  const cols = ['240,160,186', '232,196,122', '255,255,255', '250,200,214', '214,130,160'];
  for (let i = 0; i < 64; i++) DOTS.push({ x: hash(i + 11) * 720, y: hash(i + 211) * 1320, sp: 10 + hash(i + 311) * 22, r: 1.6 + hash(i + 411) * 3.4, ph: hash(i + 511) * 6.28, sw: 8 + hash(i + 611) * 16, col: cols[i % cols.length] });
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
      star(q[0], q[1], 5 + 4 * hash(i + Math.floor(x) * 3), Math.sin(Math.PI * f) * .95 * so * clamp(t / .6), f * 1.5);
    });
    // golden glitter drifting around the closed book
    if (t < COVER[0] + .8) {
      const go = clamp(t / .5) * (1 - clamp((t - COVER[0]) / .8));
      for (let i = 0; i < 46; i++) {
        const per = 1.2 + hash(i + 1200) * 1.1, x = (t + hash(i + 1210) * per) / per, f = x % 1, n = Math.floor(x);
        const side = hash(i * 3 + n * 7 + 1220), along = hash(i * 5 + n * 11 + 1230);
        const u = side < .5 ? (side < .25 ? -0.02 : 1.02) : along, v = side < .5 ? along : (side < .75 ? -0.02 : 1.02);
        const p = camMap(mapH(u * G.book.w + (hash(i + n + 1240) - .5) * 30, v * G.book.h + (hash(i + n + 1250) - .5) * 30));
        star(p[0], p[1] - f * 14, 2 + 4 * hash(i + n * 3 + 1260), Math.sin(Math.PI * f) * .85 * go, f * 2);
      }
    }
    // golden dust lifting off the page as it is uncovered
    if (t > COVER[0] + .4 && t < 6.5) {
      for (let i = 0; i < 40; i++) {
        const t0 = COVER[0] + .4 + hash(i + 700) * 1.6, age = t - t0, life = 1.4 + hash(i + 710);
        if (age < 0 || age > life) continue;
        const q = age / life;
        const p = camMap(mapH(40 + hash(i + 720) * 440, 60 + hash(i + 730) * 460));
        const x = p[0] + Math.sin(age * 2 + i) * 10, y = p[1] - 40 * age - 10 * age * age;
        star(x, y, 2 + 4 * hash(i + 740), Math.sin(Math.PI * q) * .8, age * 2);
      }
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
      if (u > 0 && u < 1) { const p = camMap(mapH(90 + 340 * u, 250)); star(p[0], p[1], 12, Math.sin(Math.PI * u), u * 3); }
    }
  }
  // floating confetti dots on the cards
  if (t > X01[0]) {
    const vis = clamp((t - X01[0]) / 1.2) * (1 - clamp((t - END[0]) / .6));
    for (const p of DOTS) {
      const y = (p.y + (t - X01[0]) * p.sp) % 1320 - 20, x = p.x + Math.sin(t * .6 + p.ph) * p.sw;
      const a = vis * (.22 + .28 * (.5 + .5 * Math.sin(t * 1.3 + p.ph)));
      cx.globalCompositeOperation = 'source-over';
      cx.fillStyle = `rgba(${p.col},${a.toFixed(3)})`; cx.beginPath(); cx.arc(x, y, p.r, 0, 6.2832); cx.fill();
      cx.globalCompositeOperation = 'lighter';
    }
    for (let i = 0; i < 10; i++) {
      const per = 1.6 + hash(i + 900), x = (t - X01[0] - hash(i + 910) * 2) / per; if (x < 0) continue;
      const n = Math.floor(x), f = x % 1;
      star(60 + 600 * hash(i * 7 + n * 13 + 1), 80 + 1100 * hash(i * 11 + n * 17 + 2), 4 + 5 * hash(i + n), Math.sin(Math.PI * f) * .7 * vis, f * 2);
    }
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
  // camera: from the whole book to the first page, levelled
  const e = easeInOut(span(t, ZOOM));
  cam0 = { c: [lerp(P0[0], TARGET[0], e), lerp(P0[1], TARGET[1], e)], s: lerp(1, ZOOM_S, e) * (1 + .012 * easeSine(t / 1.6) * (1 - e)), r: TILT * e * Math.PI / 180 };
  $('#cam0').style.transform = `translate(${cam0.c[0].toFixed(2)}px,${cam0.c[1].toFixed(2)}px) rotate(${(TILT * e).toFixed(3)}deg) scale(${cam0.s.toFixed(4)}) translate(${(-P0[0]).toFixed(2)}px,${(-P0[1]).toFixed(2)}px)`;
  // the cover turns over the spine
  const a = 180 * easeInOut(span(t, COVER)), sh = Math.sin(a * Math.PI / 180);
  const tr = `perspective(1400px) rotateY(${(-a).toFixed(2)}deg)`;
  $('#cover').style.transform = tr; $('#endp').style.transform = tr;
  $('#cover').style.visibility = a < 90 ? 'visible' : 'hidden';
  $('#endp').style.visibility = a >= 90 && a < 179.5 ? 'visible' : 'hidden';
  $('#cover').style.filter = `brightness(${(1 - .12 * sh).toFixed(3)})`;
  $('#endp').style.filter = `brightness(${(.82 + .18 * clamp((a - 90) / 90)).toFixed(3)})`;
  $('#pageShade').style.opacity = (.85 * sh * (a < 90 ? 1 : .7 + .3 * sh)).toFixed(3);
  write($('#wPage'), t - WRITE[0], WRITE[1] - WRITE[0]);
  // the golden pen
  const pen = $('#pen');
  let p = null, o = 1;
  if (t >= PEN_IN[0] && t < PEN_IN[1]) { const k = easeOut(span(t, PEN_IN)), q = pagePen(WRITE[0]); p = [lerp(900, q[0], k), lerp(120, q[1], k)]; o = clamp((t - PEN_IN[0]) / .2); }
  else if (t >= PEN_IN[1] && t < WRITE[1]) p = pagePen(Math.max(t, WRITE[0]));
  else if (t >= WRITE[1] && t < PEN_OUT[1]) { const k = easeIn(span(t, PEN_OUT)), q = pagePen(WRITE[1] - .001); p = [lerp(q[0], 960, k), lerp(q[1], 80, k)]; }
  if (p) {
    pen.style.display = 'block';
    const lift = t < WRITE[0] || t > WRITE[1] ? 1 : 0;
    pen.style.transform = `translate(${(p[0] - 20).toFixed(2)}px,${(p[1] - 400).toFixed(2)}px) scale(.82)`;
    pen.style.opacity = o.toFixed(3);
    $('#penShadow').setAttribute('transform', `translate(${44 + 10 * lift} ${428 + 14 * lift}) rotate(-40)`);
  } else pen.style.display = 'none';
}
function archLife(t, sc) {
  // the balloons sway on their strings, the pram rocks gently
  $(sc + ' .balA').style.transform = `rotate(${(2.2 * Math.sin(t * 2 * Math.PI / 4.6) + .8 * Math.sin(t * 2 * Math.PI / 2.3 + 1)).toFixed(3)}deg) translateY(${(2.5 * Math.sin(t * 2 * Math.PI / 3.1)).toFixed(2)}px)`;
  $(sc + ' .pram').style.transform = `rotate(${(1.1 * Math.sin(t * 2 * Math.PI / 3.4)).toFixed(3)}deg) translateY(${(-1.6 * Math.abs(Math.sin(t * 2 * Math.PI / 3.4))).toFixed(2)}px)`;
}
function scene1(t) {
  $('#cam1').style.transform = `scale(${(1.02 + .04 * easeSine((t - X01[0]) / 16)).toFixed(4)})`;
  archLife(t, '#s1');
  write($('#wName'), t - 10.2, 1.45);
  fadeUp($('#a1'), t - 11.75, 14); fadeUp($('#a2'), t - 12.05, 14);
  const out = 1 - easeInOut(span(t, [15.6, 16.1]));
  $('#pA').style.opacity = out.toFixed(3);
  $('#pA').style.transform = `translateY(${(-12 * (1 - out)).toFixed(2)}px)`;
  $('#pA').style.display = out > 0 ? 'block' : 'none';
  $('#pB').style.display = t > 16 ? 'block' : 'none';
  write($('#wKur'), t - 16.3, 1.2);
  $$('#pB .bl .w').forEach((el, i) => fadeUp(el, t - (17.65 + i * .38), 14));
}
function scene2(t) {
  $('#cam2').style.transform = `scale(${(1 + .045 * easeSine((t - X12[0]) / 9.8)).toFixed(4)})`;
  $('#glow').style.opacity = (.95 * easeInOut(span(t, [24.6, 25.8]))).toFixed(3);
  // the butterfly flutters about
  const fl = .5 + .5 * Math.abs(Math.cos(t * Math.PI * 2.6));
  const bx = 16 * Math.sin(t * .8) + 6 * Math.sin(t * 2.1), by = 10 * Math.sin(t * 1.15 + .5) - 4 * Math.abs(Math.sin(t * 2.6 * Math.PI / 2));
  $('#bf1').style.transform = `translate(${bx.toFixed(2)}px,${by.toFixed(2)}px) rotate(${(6 * Math.sin(t * .9)).toFixed(2)}deg) scaleX(${fl.toFixed(3)})`;
  fadeUp($('#g0'), t - 25.3, 14);
  write($('#wAil'), t - 25.8, 1.4);
  $$('#s2 .gl .w').forEach((el, i) => fadeUp(el, t - (27.4 + i * .4), 14));
}
let dayEls = [], dowEls = [], cRing = null, cRingLen = 0, headRect = null, headLen = 0;
function buildCalendar() {
  const card = $('#card'), top = 258, colX = i => 72 + i * 70;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('id', 'calHead'); svg.setAttribute('viewBox', '0 0 492 38'); svg.style.top = top + 'px';
  headRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  for (const [k, v] of Object.entries({ x: 1, y: 1, width: 490, height: 36, rx: 18 })) headRect.setAttribute(k, v);
  svg.appendChild(headRect); $('#pC').appendChild(svg);
  headLen = headRect.getTotalLength ? headRect.getTotalLength() : 1100;
  ['ДС', 'СС', 'СР', 'БС', 'ЖМ', 'СН', 'ЖС'].forEach((d, i) => {
    const e = document.createElement('div'); e.className = 'dow'; e.textContent = d;
    e.style.left = colX(i) + 'px'; e.style.top = (top + 10) + 'px'; $('#pC').appendChild(e); dowEls.push(e);
  });
  // November 2026 starts on a Sunday
  for (let d = 1; d <= 22; d++) {
    const k = d + 5, row = Math.floor(k / 7), col = k % 7;
    const e = document.createElement('div'); e.className = 'day'; e.textContent = d;
    e.style.left = colX(col) + 'px'; e.style.top = (top + 58 + row * 46) + 'px'; $('#pC').appendChild(e); dayEls.push(e);
    if (d === 14) {
      const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      s.setAttribute('id', 'c14'); s.setAttribute('width', 58); s.setAttribute('height', 58); s.setAttribute('viewBox', '0 0 52 52');
      s.style.left = (colX(col) - 29) + 'px'; s.style.top = (top + 58 + row * 46 - 15) + 'px';
      cRing = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      cRing.setAttribute('d', 'M26 4.5C38 4.5 47.5 14 47.5 26S38 47.5 26 47.5 4.5 38 4.5 26 14.5 3.5 28.5 5.2');
      cRing.setAttribute('fill', 'none'); cRing.setAttribute('stroke', '#c9a05d'); cRing.setAttribute('stroke-width', '1.8'); cRing.setAttribute('stroke-linecap', 'round');
      s.appendChild(cRing); $('#pC').appendChild(s);
      cRingLen = cRing.getTotalLength();
    }
  }
}
function scene3(t) {
  $('#cam3').style.transform = `scale(${(1.02 + .035 * easeSine((t - X23[0]) / 16.5)).toFixed(4)})`;
  archLife(t, '#s3');
  // the day and the place
  write($('#wDay'), t - 34.6, 1.1);
  fadeUp($('#c1'), t - 35.8, 12); fadeUp($('#c2'), t - 36.05, 12);
  const hp = easeInOut(span(t, [36.3, 37.1]));
  headRect.style.strokeDasharray = headLen; headRect.style.strokeDashoffset = (headLen * (1 - hp)).toFixed(2);
  dowEls.forEach((e, i) => fadeUp(e, t - (36.5 + i * .06), 8, .6));
  dayEls.forEach((e, i) => popIn(e, t - (36.95 + i * .035), .3, .55));
  const rp = easeInOut(span(t, [37.95, 38.75]));
  cRing.style.strokeDasharray = cRingLen; cRing.style.strokeDashoffset = (cRingLen * (1 - rp)).toFixed(2);
  dayEls[13].style.color = rp > .9 ? '#a3305a' : '';
  { const x = t - 38.7, e = easeOut(x / .5), bnc = x > .5 ? Math.abs(Math.sin((x - .5) * 7)) * Math.exp(-(x - .5) * 5) * 8 : 0;
    $('#pin').style.opacity = clamp(x / .25).toFixed(3); $('#pin').style.transform = `translateY(${(-(1 - e) * 40 - bnc).toFixed(2)}px)`; }
  fadeUp($('#l1'), t - 39.0, 12); fadeUp($('#l2'), t - 39.25, 12); fadeUp($('#l3'), t - 39.5, 12);
  const out = 1 - easeInOut(span(t, [41.6, 42.1]));
  $('#pC').style.opacity = out.toFixed(3); $('#pC').style.display = out > 0 ? 'block' : 'none';
  // the hosts
  $('#pD').style.display = t > 42 ? 'block' : 'none';
  write($('#wHost'), t - 42.3, 1.15);
  fadeUp($('#hNames'), t - 43.6, 12);
  const dp = easeInOut(span(t, [44.0, 44.7]));
  $('#divL').style.strokeDasharray = '100 32 100'; $('#div').style.clipPath = `inset(0 ${(50 - 50 * dp).toFixed(2)}% 0 ${(50 - 50 * dp).toFixed(2)}%)`;
  popIn($('#divS'), t - 44.0, .2, .6); $('#divS').style.transformOrigin = '120px 8px';
  write($('#q1'), t - 44.8, 1.25); write($('#q2'), t - 46.1, .7); write($('#q3'), t - 46.85, 1.2);
}

function render(t) {
  const vis = [t < X01[1], t >= X01[0] && t < X12[1], t >= X12[0] && t < X23[1], t >= X23[0]];
  ['#s0', '#s1', '#s2', '#s3'].forEach((id, i) => $(id).style.display = vis[i] ? 'block' : 'none');
  $('#s1').style.opacity = easeInOut(span(t, X01)).toFixed(3);
  $('#s2').style.opacity = easeInOut(span(t, X12)).toFixed(3);
  $('#s3').style.opacity = easeInOut(span(t, X23)).toFixed(3);
  if (vis[0]) scene0(t);
  if (vis[1]) scene1(t);
  if (vis[2]) scene2(t);
  if (vis[3]) scene3(t);
  $$('.gold').forEach((el, i) => el.style.backgroundPosition = `${(50 + 48 * Math.sin(t * .9 + i * 1.3)).toFixed(2)}% 0`);
  const f = Math.max(.55 * Math.sin(Math.PI * span(t, X01)), .3 * Math.sin(Math.PI * span(t, X12)), .3 * Math.sin(Math.PI * span(t, X23)));
  $('#flash').style.opacity = f.toFixed(3);
  $('#white').style.opacity = Math.max(1 - easeOut(t / .6), easeInOut(span(t, END))).toFixed(3);
  drawFx(t);
}

async function init() {
  await document.fonts.load('40px "GV Kazakh"'); await document.fonts.load('40px "Forum"');
  await document.fonts.ready;
  await Promise.all($$('img').map(i => i.decode ? i.decode().catch(() => {}) : 0));
  DPR = window.devicePixelRatio || 1;
  cv = $('#fx'); cv.width = 720 * DPR; cv.height = 1280 * DPR; cx = cv.getContext('2d');
  const H = Hm;
  $('#bookR').style.transform = `matrix3d(${H[0][0]},${H[1][0]},0,${H[2][0]},${H[0][1]},${H[1][1]},0,${H[2][1]},0,0,1,0,${H[0][2]},${H[1][2]},0,${H[2][2]})`;
  ['#s1', '#s2', '#s3'].forEach(id => $(id).style.display = 'block');
  $('#pB').style.display = 'block'; $('#pD').style.display = 'block';
  fit($('#wPage'), 420);
  $$('#pB .bl .w').forEach(el => fit(el, 470));
  $$('#s2 .gl .w').forEach(el => fit(el, 340));
  fit($('#wAil'), 400); fit($('#g0'), 340); fit($('#q1'), 470); fit($('#hNames'), 470); fit($('#wName'), 470);
  buildCalendar();
  buildParticles();
  addWrite('wPage', WRITE[0], WRITE[1] - WRITE[0], true);
  addWrite('wName', 10.2, 1.45); addWrite('wKur', 16.3, 1.2); addWrite('wAil', 25.8, 1.4);
  addWrite('wDay', 34.6, 1.1); addWrite('wHost', 42.3, 1.15);
  addWrite('q1', 44.8, 1.25); addWrite('q2', 46.1, .7); addWrite('q3', 46.85, 1.2);
  render(0);
  window.READY = true;
}
window.FPS = FPS; window.DUR = DUR;
window.renderAt = t => render(t);
window.renderFrame = i => render(i / FPS);
init();
})();
