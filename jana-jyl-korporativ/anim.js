// Жаңа жылдық корпоративтік кешке шақыру — deterministic frame-by-frame animation of index.html.
// render.js calls window.renderFrame(i) for every frame and screenshots the page (no audio).
(() => {
'use strict';
const FPS = 30, DUR = 38.0;
// scene 1: closed envelope, golden swirl around the seal, the flap opens, the card comes out, "Кешке шақыру" is written
const SWIRL = [2.45, 4.15], BURST = 4.05;
const FLAP = [4.15, 5.45];                 // flap turns over its hinge (0 -> 180 degrees)
const RISE = [5.35, 6.75];                 // card slides out of the envelope
const CARD_Y0 = 800, CARD_Y1 = 330;
const FLASH = [8.95, 9.5, 10.45];          // white-gold flash into scene 2
const S1_END = 9.5;
const X23 = [19.3, 20.25], X34 = [29.05, 29.95];  // soft cross-fades between scenes
const LINES2_T0 = 12.0, LINES2_DT = 0.42;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeOut = x => 1 - Math.pow(1 - clamp(x), 3);
const easeIn = x => Math.pow(clamp(x), 2.2);
const easeInOut = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const easeSine = x => { x = clamp(x); return 0.5 - 0.5 * Math.cos(Math.PI * x); };
const easeBack = x => { x = clamp(x); const c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const lerp = (a, b, x) => a + (b - a) * x;
const span = (t, [a, b]) => clamp((t - a) / (b - a));
const hash = i => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };

// ---------- text helpers ----------
function write(el, x, wd) {
  // handwriting: the word is revealed from left to right behind a soft edge
  const u = clamp(x / wd), e = easeInOut(u);
  el.style.opacity = x <= 0 ? '0' : clamp(x / .2).toFixed(3);
  el.style.transform = `translateY(${((1 - easeOut(u)) * 4).toFixed(2)}px)`;
  const m = u >= 1 ? 'none' : `linear-gradient(90deg,#000 ${(e * 118 - 16).toFixed(2)}%,rgba(0,0,0,0) ${(e * 118).toFixed(2)}%)`;
  el.style.webkitMaskImage = m; el.style.maskImage = m;
}
function fadeUp(el, x, dy = 16, d = .9) {
  const e = easeOut(x / d);
  el.style.opacity = e.toFixed(3);
  el.style.transform = `translateY(${((1 - e) * dy).toFixed(2)}px)`;
  el.style.filter = e < 1 ? `blur(${((1 - easeOut(x / (d * .7))) * 3).toFixed(2)}px)` : 'none';
}
function slideX(el, x, dx) { const e = easeOut(x / 1.0); el.style.opacity = clamp(x / .55).toFixed(3); el.style.transform = `translateX(${((1 - e) * dx).toFixed(2)}px)`; }
function popIn(el, x, from = .6) {
  const e = easeBack(x / .95);
  el.style.opacity = clamp(x / .45).toFixed(3);
  el.style.transform = `scale(${(from + (1 - from) * e).toFixed(4)})`;
}
// fit a word into a width (its ink, without the padding of the animated span)
function fit(span_, maxW) {
  const pad = parseFloat(getComputedStyle(span_).paddingLeft) * 2;
  const w = span_.getBoundingClientRect().width - pad;
  if (w > maxW) {
    const row = span_.parentElement, fs = parseFloat(getComputedStyle(row).fontSize);
    row.style.fontSize = (fs * maxW / w).toFixed(2) + 'px';
  }
}

// every handwritten word: element, start time, duration; a golden sparkle follows the pen
const WRITES = [];
const addWrite = (id, t0, wd, col = 'gold') => WRITES.push({ el: $('#' + id), t0, wd, col });

// ---------- layout ----------
function layoutDate() {
  const row = $('#dRow');
  const d25 = $('#d25'), mon = $('#dMon'), tim = $('#dTime'), dv = $('#dDiv');
  const w25 = d25.getBoundingClientRect().width, wm = mon.getBoundingClientRect().width, wt = tim.getBoundingClientRect().width;
  const g1 = 20, g2 = 24, total = w25 + g1 + wm + g2 + 2 + g2 + wt;
  let x = 360 - total / 2;
  const cy = 66;
  d25.style.left = x.toFixed(1) + 'px'; d25.style.top = (cy - 67).toFixed(1) + 'px'; x += w25 + g1;
  mon.style.left = x.toFixed(1) + 'px'; mon.style.top = (cy - 39).toFixed(1) + 'px'; x += wm + g2;
  dv.style.left = x.toFixed(1) + 'px'; dv.style.top = (cy - 54).toFixed(1) + "px"; dv.style.height = "108px"; x += 2 + g2;
  tim.style.left = x.toFixed(1) + 'px'; tim.style.top = (cy - 39).toFixed(1) + 'px';
}

// ---------- particles (drawn fresh every frame from t only) ----------
let cv, cx, DPR;
const AMB1 = [], SNOW = [];
function buildParticles() {
  for (let i = 0; i < 46; i++) AMB1.push({ x: hash(i + 1) * 720, y: hash(i + 101) * 1280, sp: 8 + hash(i + 201) * 18, r: .6 + hash(i + 301) * 1.6, ph: hash(i + 401) * 6.28, tw: .5 + hash(i + 501) * 1.5 });
  for (let i = 0; i < 70; i++) SNOW.push({ x: hash(i + 601) * 720, y: hash(i + 701) * 1300, sp: 18 + hash(i + 801) * 30, r: .7 + hash(i + 901) * 1.9, ph: hash(i + 1001) * 6.28, sw: 6 + hash(i + 1101) * 14, gold: hash(i + 1201) < .45 });
}
function glow(x, y, r, a, col) {
  if (a <= 0.003 || r <= 0) return;
  const g = cx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(.35, `rgba(${col},${a * .45})`); g.addColorStop(1, `rgba(${col},0)`);
  cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r, 0, 6.2832); cx.fill();
}
function star(x, y, r, a, rot = 0) {
  // a bright 4-point sparkle with a soft halo
  if (a <= 0.01) return;
  glow(x, y, r * 2.4, a * .55, '255,214,140');
  cx.save(); cx.translate(x, y); cx.rotate(rot);
  cx.fillStyle = `rgba(255,250,232,${a})`;
  cx.beginPath();
  const k = r * .16;
  cx.moveTo(0, -r); cx.quadraticCurveTo(k, -k, r, 0); cx.quadraticCurveTo(k, k, 0, r); cx.quadraticCurveTo(-k, k, -r, 0); cx.quadraticCurveTo(-k, -k, 0, -r);
  cx.fill(); cx.restore();
}
// sparkles thrown off by a moving source: pos(te) gives the source position at emission time te
function trailSparks(t, t0, t1, rate, life, pos, seedBase, spread = 26, fall = 20, size = 1) {
  const k0 = Math.max(0, Math.ceil((t - life - t0) * rate)), k1 = Math.floor((Math.min(t, t1) - t0) * rate);
  for (let k = k0; k <= k1; k++) {
    const te = t0 + k / rate, age = t - te;
    const lf = life * (.55 + .45 * hash(seedBase + k * 7.1));
    if (age < 0 || age > lf) continue;
    const p = pos(te); if (!p) continue;
    const ang = hash(seedBase + k * 3.3) * 6.2832, v = spread * (.3 + .7 * hash(seedBase + k * 5.7));
    const x = p[0] + Math.cos(ang) * v * age, y = p[1] + Math.sin(ang) * v * age + fall * age * age;
    const q = age / lf, tw = .55 + .45 * Math.sin(age * 22 + k);
    const r = size * (0.7 + 1.9 * hash(seedBase + k * 9.9)) * (1 - .5 * q);
    if (hash(seedBase + k * 2.2) < .22) star(x, y, r * 2.6, (1 - q) * tw * .9, age * 2);
    else { glow(x, y, r * 3.2, (1 - q) * .55 * tw, '255,210,120'); cx.fillStyle = `rgba(255,246,220,${((1 - q) * tw).toFixed(3)})`; cx.beginPath(); cx.arc(x, y, r * .6, 0, 6.2832); cx.fill(); }
  }
}
// the moving "pen" of a written word, in screen coordinates
function penAt(w, te) {
  const u = clamp((te - w.t0) / w.wd);
  if (te < w.t0 || u >= 1) return null;
  const r = w.el.getBoundingClientRect();
  const e = easeInOut(u), f = clamp(e * 1.18 - .07);
  const pad = r.height * .24;
  return [r.left + r.width * f, r.top + r.height * (.55 + .16 * Math.sin(u * 46) * Math.sin(u * 7.3)) + 0 * pad];
}

// scene 1 camera (scale about 360,260) maps envelope coordinates to the screen
// base framing 1.1x from the top edge, then a slow push-in towards (360, 300)
let cam1s = 1.1, cam1T = [-36, 0];
const cam1 = (x, y) => [cam1T[0] + cam1s * x, cam1T[1] + cam1s * y];
const SEAL = [355.4, 680];

function drawFx(t) {
  cx.setTransform(DPR, 0, 0, DPR, 0, 0);
  cx.clearRect(0, 0, 720, 1280);
  cx.globalCompositeOperation = 'lighter';
  if (t < S1_END + .2) {
    // floating golden dust in front of the bokeh
    const vis = 1 - clamp((t - 9.2) / .3);
    for (const p of AMB1) {
      const y = ((p.y - t * p.sp) % 1280 + 1280) % 1280, x = p.x + Math.sin(t * .6 + p.ph) * 10;
      const a = (.18 + .5 * Math.pow(.5 + .5 * Math.sin(t * p.tw * 2 + p.ph), 3)) * vis * clamp(t / .8);
      glow(x, y, p.r * 4, a * .6, '255,206,120');
      cx.fillStyle = `rgba(255,240,200,${(a * .9).toFixed(3)})`; cx.beginPath(); cx.arc(x, y, p.r * .7, 0, 6.2832); cx.fill();
    }
    // golden swirl around the seal
    const comet = te => {
      if (te < SWIRL[0] || te > SWIRL[1]) return null;
      const u = span(te, SWIRL), e = easeInOut(u);
      const a = -Math.PI * .5 + 6.2832 * 2.15 * e;
      const rx = lerp(150, 70, Math.pow(u, 1.4)), ry = rx * .5;
      const yl = -26 * Math.sin(Math.PI * u);
      return cam1(SEAL[0] + rx * Math.cos(a), SEAL[1] + yl + ry * Math.sin(a));
    };
    if (t > SWIRL[0] && t < SWIRL[1] + 1.2) {
      // the glowing ribbon behind the comet
      const tail = 46, fade = t > SWIRL[1] ? 1 - clamp((t - SWIRL[1]) / .25) : 1;
      cx.lineCap = 'round';
      for (let pass = 0; pass < 2; pass++) {
        for (let k = tail; k >= 1; k--) {
          const te = Math.min(t, SWIRL[1]) - k * .011;
          const p0 = comet(te), p1 = comet(te + .011); if (!p0 || !p1) continue;
          const q = 1 - k / tail;
          if (pass === 0) { cx.strokeStyle = `rgba(255,196,96,${(.22 * q * fade).toFixed(3)})`; cx.lineWidth = 4 + 12 * q; }
          else { cx.strokeStyle = `rgba(255,244,214,${(.95 * q * q * fade).toFixed(3)})`; cx.lineWidth = .6 + 2.8 * q; }
          cx.beginPath(); cx.moveTo(p0[0], p0[1]); cx.lineTo(p1[0], p1[1]); cx.stroke();
        }
      }
      const h = comet(Math.min(t, SWIRL[1]));
      if (h && t <= SWIRL[1] + .05) { star(h[0], h[1], 15, 1, t * 3); glow(h[0], h[1], 34, .45, '255,210,130'); }
      trailSparks(t, SWIRL[0], SWIRL[1], 120, 1.1, comet, 11, 28, 30, 1.25);
    }
    // burst and glow when the swirl closes on the seal
    const bx = t - BURST;
    if (bx > -.4 && bx < 1.6) {
      const c = cam1(SEAL[0], SEAL[1]);
      const pk = bx < 0 ? easeIn((bx + .4) / .4) : 1 - easeOut(bx / 1.4);
      glow(c[0], c[1], 140 * cam1s, .55 * pk, '255,214,140');
      if (bx > 0) {
        const r = 30 + 150 * easeOut(bx / .9), a = .55 * (1 - clamp(bx / .9));
        cx.strokeStyle = `rgba(255,226,160,${a.toFixed(3)})`; cx.lineWidth = 2.2 * (1 - clamp(bx / .9)) + .3;
        cx.beginPath(); cx.ellipse(c[0], c[1], r, r * .78, 0, 0, 6.2832); cx.stroke();
        for (let i = 0; i < 26; i++) {
          const ang = hash(i + 50) * 6.2832, v = 90 + 160 * hash(i + 80), q = clamp(bx / (0.8 + .6 * hash(i + 90)));
          if (q >= 1) continue;
          const x = c[0] + Math.cos(ang) * v * easeOut(q) * 1.1, y = c[1] + Math.sin(ang) * v * easeOut(q) * .85 + 40 * q * q;
          star(x, y, 2 + 5 * hash(i + 70), (1 - q) * .9, q * 3);
        }
      }
    }
    // sparkles in the corners of the open flap while the card comes out
    if (t > RISE[0] && t < 9.3) {
      for (let i = 0; i < 9; i++) {
        const ph = hash(i + 140) * 3, per = 1.1 + hash(i + 150);
        const x = (t - RISE[0] - ph) / per; if (x < 0) continue;
        const f = x % 1, n = Math.floor(x);
        const px = 140 + 440 * hash(i * 13 + n * 7 + 3), py = 470 + 300 * hash(i * 17 + n * 5 + 9);
        const p = cam1(px, py);
        star(p[0], p[1], 3 + 4 * hash(i + n), Math.sin(Math.PI * f) * .55, f);
      }
    }
  }
  // falling snow and golden flakes over the cards (scenes 2-4)
  if (t > S1_END - .1) {
    const vis = clamp((t - S1_END) / 1.2);
    for (const p of SNOW) {
      const y = (p.y + (t - S1_END) * p.sp) % 1300 - 10, x = p.x + Math.sin(t * .7 + p.ph) * p.sw;
      const a = vis * (.25 + .45 * (.5 + .5 * Math.sin(t * 1.7 + p.ph)));
      if (p.gold) { glow(x, y, p.r * 3.6, a * .5, '255,205,120'); cx.fillStyle = `rgba(255,236,190,${(a * .8).toFixed(3)})`; }
      else { glow(x, y, p.r * 2.6, a * .35, '255,255,255'); cx.fillStyle = `rgba(255,255,255,${(a * .85).toFixed(3)})`; }
      cx.beginPath(); cx.arc(x, y, p.r * .75, 0, 6.2832); cx.fill();
    }
  }
  // the pens of handwritten words
  WRITES.forEach((w, i) => {
    if (t < w.t0 || t > w.t0 + w.wd + 1.0) return;
    if (getComputedStyle(w.el.closest('.scene')).display === 'none') return;
    const h = penAt(w, Math.min(t, w.t0 + w.wd - .001));
    if (h && t < w.t0 + w.wd) { star(h[0], h[1], 9, .95, t * 4); glow(h[0], h[1], 26, .35, '255,214,140'); }
    trailSparks(t, w.t0, w.t0 + w.wd, 55, .9, te => penAt(w, te), 1000 + i * 977, 22, 30, .9);
  });
  // twinkles on the numbers 2027
  if (t > 25.6 && t < 30.2) {
    const r = $('#w2027').getBoundingClientRect();
    for (let i = 0; i < 6; i++) {
      const per = 1.3 + hash(i + 300) * .8, x = (t - 25.6 - hash(i + 310) * 1.2) / per; if (x < 0) continue;
      const n = Math.floor(x), f = x % 1;
      star(r.left + r.width * (.2 + .6 * hash(i * 5 + n * 11)), r.top + r.height * (.3 + .4 * hash(i * 3 + n * 13)), 4 + 5 * hash(i + n), Math.sin(Math.PI * f) * .85, f * 2);
    }
  }
  cx.globalCompositeOperation = 'source-over';
}

// ---------- scenes ----------
function scene1(t) {
  const k = 1 + 0.05 * easeSine(t / S1_END);
  cam1s = 1.1 * k; cam1T = [360 + (-36 - 360) * k, 300 + (0 - 300) * k];
  $('#cam1').style.transform = `translate(${cam1T[0].toFixed(2)}px, ${cam1T[1].toFixed(2)}px) scale(${cam1s.toFixed(4)})`;
  write($('#w1a'), t - .35, 1.0);
  write($('#w1b'), t - 1.15, 1.45);
  // flap turns up over its hinge
  const a = 180 * easeInOut(span(t, FLAP));
  const front = a < 90, sh = Math.sin(a * Math.PI / 180);
  $('#eFlapF').style.visibility = front ? 'visible' : 'hidden';
  $('#eFlapB').style.visibility = front ? 'hidden' : 'visible';
  $('#eFlapF').style.transform = `perspective(1100px) rotateX(${a.toFixed(2)}deg)`;
  $('#eFlapB').style.transform = `perspective(1100px) rotateX(${(a - 180).toFixed(2)}deg)`;
  $('#eFlapF').style.filter = `brightness(${(1 + .06 * sh).toFixed(3)})`;
  $('#eFlapB').style.filter = `brightness(${(1 - .35 * sh).toFixed(3)})`;
  $('#eShadow').style.opacity = (1 - clamp(a / 70)).toFixed(3);
  // the seal answers the swirl with a small pulse
  const pb = t - BURST;
  const ps = 1 + .05 * Math.sin(Math.PI * clamp((pb + .25) / .6));
  $('#eSeal').style.transform = `scale(${ps.toFixed(4)})`;
  $('#eSeal').style.filter = `drop-shadow(1px 3px 3px rgba(60,40,20,.35)) brightness(${(1 + .25 * Math.sin(Math.PI * clamp((pb + .3) / .9))).toFixed(3)})`;
  // card comes out
  const ru = easeInOut(span(t, RISE));
  $('#card1').style.top = lerp(CARD_Y0, CARD_Y1, ru).toFixed(2) + 'px';
  write($('#c1a'), t - 6.75, 1.0);
  write($('#c1b'), t - 7.6, 1.15);
  // warm up before the flash
  const fl = easeIn(span(t, [FLASH[0], FLASH[1]]));
  $('#s1').style.filter = fl > 0 ? `brightness(${(1 + .6 * fl).toFixed(3)}) saturate(${(1 - .3 * fl).toFixed(3)})` : 'none';
}
function scene2(t) {
  const x = t - S1_END;
  $('#cam2').style.transform = `scale(${(1.16 + 0.04 * easeSine(x / 10.8)).toFixed(4)})`;
  write($('#w2'), t - 10.35, 1.6);
  $$('#s2 .cl .w').forEach((el, i) => fadeUp(el, t - (LINES2_T0 + i * LINES2_DT), 14));
  const o = $('#orn2');
  const lp = easeInOut((t - 15.55) / 1.1);
  o.querySelector('.ol').style.strokeDasharray = '86 200';
  o.querySelector('.ol').style.opacity = lp.toFixed(3);
  o.querySelector('.ol').style.clipPath = `inset(0 ${(50 - 50 * lp).toFixed(2)}% 0 ${(50 - 50 * lp).toFixed(2)}%)`;
  popIn(o.querySelector('.os'), t - 15.5, .2);
  o.querySelector('.os').style.transformOrigin = '110px 12px';
  o.querySelector('.os').style.transform += ` rotate(${(90 * (1 - easeOut((t - 15.5) / 1.2))).toFixed(2)}deg)`;
}
function scene3(t) {
  const x = t - X23[0];
  $('#cam3').style.transform = `scale(${(1.0 + 0.04 * easeSine(x / 10.6)).toFixed(4)})`;
  write($('#w3a'), t - 20.4, 1.3);
  popIn($('#d25'), t - 21.75, .55);
  slideX($('#dMon'), t - 22.0, -40);
  const dv = easeInOut((t - 22.3) / .7);
  $('#dDiv').style.transform = `scaleY(${dv.toFixed(3)})`; $('#dDiv').style.opacity = clamp(dv * 3).toFixed(3);
  slideX($('#dTime'), t - 22.55, 40);
  fadeUp($('#t3c .w'), t - 23.45, 16);
  write($('#w3d'), t - 24.05, 1.35);
  // 2027 rises with a warm glow
  const y = t - 25.5, e = easeOut(y / 1.3);
  const w = $('#w2027');
  w.style.opacity = clamp(y / .6).toFixed(3);
  w.style.transform = `translateY(${((1 - e) * 34).toFixed(2)}px) scale(${(.92 + .08 * e).toFixed(4)})`;
  const gl = .5 + .5 * Math.sin((t - 25.5) * 2.2);
  w.style.filter = `drop-shadow(0 2px 2px rgba(90,40,0,.45)) drop-shadow(0 0 ${(6 + 8 * gl * e).toFixed(1)}px rgba(255,200,110,${(.55 * e).toFixed(3)}))`;
}
function scene4(t) {
  const x = t - X34[0];
  $('#cam4').style.transform = `scale(${(1.16 + 0.04 * easeSine(x / 9)).toFixed(4)})`;
  write($('#w4a'), t - 30.25, 1.15);
  fadeUp($('#t4b .w'), t - 31.5, 14);
  write($('#w4c'), t - 32.35, .9);
  write($('#w4d'), t - 33.2, 1.6);
  write($('#w4e'), t - 34.75, 1.0);
}

function render(t) {
  // which scenes are on screen
  const vis = [t < S1_END, t >= S1_END - .001 && t < X23[1], t >= X23[0] && t < X34[1], t >= X34[0]];
  ['#s1', '#s2', '#s3', '#s4'].forEach((id, i) => $(id).style.display = vis[i] ? 'block' : 'none');
  $('#s3').style.opacity = easeInOut(span(t, X23)).toFixed(3);
  $('#s4').style.opacity = easeInOut(span(t, X34)).toFixed(3);
  if (vis[0]) scene1(t);
  if (vis[1]) scene2(t);
  if (vis[2]) scene3(t);
  if (vis[3]) scene4(t);
  // gold shimmer on the golden words
  $$('.gold,.gold2').forEach((el, i) => el.style.backgroundPosition = `${(50 + 48 * Math.sin(t * .9 + i * 1.3)).toFixed(2)}% 0`);
  // flash and soft light between scenes
  let f = 0;
  if (t >= FLASH[0] && t < FLASH[2]) f = t < FLASH[1] ? easeIn(span(t, [FLASH[0], FLASH[1]])) : 1 - easeOut(span(t, [FLASH[1], FLASH[2]]));
  f = Math.max(f, .32 * Math.sin(Math.PI * span(t, X23)), .32 * Math.sin(Math.PI * span(t, X34)));
  $('#flash').style.opacity = f.toFixed(3);
  $('#fade').style.opacity = (1 - easeOut(t / .5)).toFixed(3);
  drawFx(t);
}

async function init() {
  await document.fonts.load('40px "GV Kazakh"'); await document.fonts.load('40px "Forum"');
  await document.fonts.ready;
  await Promise.all($$('img').map(i => i.decode ? i.decode().catch(() => {}) : 0));
  DPR = window.devicePixelRatio || 1;
  cv = $('#fx'); cv.width = 720 * DPR; cv.height = 1280 * DPR; cx = cv.getContext('2d');
  // fit long lines inside the cards (sizes in card units, the camera adds 10 %)
  ['#s2', '#s3', '#s4'].forEach(id => $(id).style.display = 'block');
  fit($('#w2'), 336);
  $$('#s2 .cl .w').forEach(el => fit(el, 330));
  fit($('#w4d'), 330); fit($('#w4a'), 300); fit($('#t4b .w'), 320);
  fit($('#w1b'), 640); fit($('#c1b'), 400);
  layoutDate();
  buildParticles();
  addWrite('w1a', .35, 1.0); addWrite('w1b', 1.15, 1.45);
  addWrite('c1a', 6.75, 1.0); addWrite('c1b', 7.6, 1.15);
  addWrite('w2', 10.35, 1.6);
  addWrite('w3a', 20.4, 1.3); addWrite('w3d', 24.05, 1.35);
  addWrite('w4a', 30.25, 1.15); addWrite('w4c', 32.35, .9); addWrite('w4d', 33.2, 1.6); addWrite('w4e', 34.75, 1.0);
  render(0);
  window.READY = true;
}
window.FPS = FPS; window.DUR = DUR;
window.renderAt = t => render(t);
window.renderFrame = i => render(i / FPS);
init();
})();
