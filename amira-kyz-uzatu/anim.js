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
const CURVE = [0,9.8,29.8,50.8,72.6,94,114.5,133.2,149.4,163.4,175.7,186.7,197.4,207.4,216.5,224.9,232.9,240.3,247.4,254,260.1,265.9,271.4,276.4,280.9,285.2,289.3,293.4,296.7,300.1,303.1,306.1,308.9,311.7,314,316,318,320.1,325.1,329.2,332.8,336.1,338.9,341.3,343.4,345.3,347.1,348.8,350.1,351.5,352.4,353.4,354.3,355.2,355.3,361,384.2,410.9,436.7,460.8,482.8,503.7,523.1,541.1,558.1,574.1,585.3,603.1,616.1,628.3,639.4,650.4,660.3,669.4,678.3,684.4,694,701.1,708,714.1,720,725.9,730.9,735.8,740.1,744.1,748.2,751.5,754.8,758.3,761.3,764.1,767,769.2,771.7,773.8,775.9,777.9,780,782,784,785.6,787.2,788.8,789.8,790.9,791.9,793,794,794.8,795.6,795.7,795.7,801.7,827.4,852,875.1,896.7,916.8,935.6,952.9,969.8,985,999.2,1013,1025.7,1037.4,1048.6,1058.8,1065.8,1077.6,1086,1093.9,1101,1108.1,1114.5,1120.4,1126.3,1130.4,1135.4,1139.8,1144.3,1148.3,1152.3,1155.6,1159,1162,1165,1167.9,1170.7,1173,1175,1177.3,1179.2,1181.2,1183,1184.8,1186.1,1187.3,1188.6,1189.9,1190.9,1191.9,1192.9,1193.9,1194.9,1195.7,1196.7,1197.6,1197.7,1198.7,1199,1199.8,1204.8,1221.8,1244.3,1265.8,1285.6,1303.9,1321.2,1337.5,1352.7,1366.9,1380.1,1392.3,1404,1414.9,1425,1434.7,1443.8,1451.9,1459.8,1466.9,1473.8,1480.1,1486.2,1491.7,1496.7,1501.8,1506.1,1510.5,1514.5,1516.3,1521.7,1524.8,1527.8,1530.8,1533.6,1535.9,1538.2,1540.2,1542.5,1544.3,1546.1,1547.9,1549.7,1550.9,1552.2,1553.5,1554.7,1555.7,1556.7,1557.8,1558.8,1559.6,1560.6,1561.4,1562.2,1562.9,1563.7,1563.7,1569.8,1600,1636.4,1668.9,1698.9,1727.4,1754.3,1779.1,1802.2,1824.2,1844.3,1863.4,1881.2,1897.5,1913.4,1927.8,1941.7,1954.5,1966.6,1978,1988.2,1998.3,2007.3,2016,2024.2,2031.3,2038.5,2045,2051.1,2057.1,2062.2,2067.2,2072.1,2076.1,2080.2,2084.1,2087.9,2091.2,2094.2,2097.1,2099.9,2102.7,2105,2107.3,2109.3,2111.1,2113.1,2115,2116.8,2118,2119.4,2120.7,2122,2123,2124,2125,2126,2126.8,2127.8,2128.6,2129.4,2130.1,2130.9,2131.7,2131.9,2132.1,2132.8,2133.5,2133.7,2134,2134.2,2134.5,2134.5,2134.5,2134.5,2134.5,2145.6,2158.8,2166.3,2176.4,2183.5,2189.4,2195.3,2201.7,2210.8,2225.5,2244.4,2263.3,2281.1,2297.4,2312.6,2327.3,2340.5,2353.3,2365.2,2376.2,2386.3,2395.9,2405.1,2413.6,2421.5,2428.6,2435.7,2442.1,2448,2453.8,2458.9,2463.9,2468.3,2472.6,2476.7,2480.6,2484.5,2487.5,2489.3,2493.6,2496.5,2498.7,2501,2503.3,2505.3,2507.4,2509.2,2509.8,2512,2513.9,2515.1,2516.6,2517.6,2518.8,2519.8,2520.8,2521.5,2522.4,2523.2,2524.1,2524.6,2525.3,2526,2526.2,2526.9,2526.9,2527.9,2539.6,2560.9,2589.7,2616.9,2642.9,2667,2689.6,2710.7,2730.6,2748.9,2766.3,2782.6,2797.7,2811.7,2824.9,2837.5,2849.3,2860,2870.2,2879.8,2888.7,2896.8,2904.7,2912.3,2918.7,2925.1,2931.2,2936.7,2941.7,2946.6,2951.4,2955.5,2959.5,2963.4,2966.8,2970.1,2973.1,2975.9,2978.8,2981.2,2983.8,2985.9,2988,2990.1,2992,2993.9,2995.8,2997.2,2998.7,3000,3001,3002.4,3003.4,3004.5,3005.2,3006.3,3007.1,3007.3,3007.3,3007.3,3016.2,3028.2,3042.4,3057.2,3070.9,3083.5,3095.5,3106.7,3117.3,3127,3136.1,3144.6,3152.8,3160.2,3167,3173.5,3179.6,3185.5,3190.8,3195.9,3200.3,3204.7,3208.7,3212.8,3216.1,3219.4,3222.4,3225.5,3228.4,3230.7,3233,3235.3,3237.3,3239.4,3241.2,3243,3244.9,3246.7,3248,3249.4,3250.4,3251.7,3252.7,3253.7,3254.5,3255.5,3256.4,3257.4,3258.2,3259,3259.8,3260,3260.8,3260.8,3273.5,3295,3315.9,3335.8,3353.8,3370.8,3386.8,3401.8,3415.8,3429,3441,3452.6,3463.6,3473.5,3482.6,3491.5,3499.6,3507.6,3514.7,3521.2,3527.8,3533.7,3539.2,3544.2,3549.2,3554.1,3558.1,3562.1,3565.6,3568.9,3570.7,3575.6,3578.5,3581.2,3583.6,3585.8,3587.9,3589.9,3591.9,3593.8,3595.6,3597,3598.3,3599.5,3600.9,3602.2,3602.2,3602.2,3602.2,3616.2,3632.6,3648.8,3664,3678,3691.2,3703.4,3715.1,3726,3736,3745.5,3754.4,3762.5,3770.4,3777.5,3784.4,3790.9,3796.7,3802.7,3807.7,3812.5,3816.8,3821.3,3825.1,3829,3832.8,3834.1,3838.1,3841,3843.8,3846.6,3848.9,3850.9,3852.9,3854.9,3856.8,3858.6,3860.6,3861.9,3863.1,3863.9,3869,3891.5,3914.4,3936.3,3956.3,3975.4,3993.2,4010.1,4025.3,4040,4053.7,4066.3,4078.3,4089.3,4099.9,4109.5,4118.6,4127.1,4135,4142.6,4149.7,4156.2,4162.3,4167.7,4173.1,4178.1,4182.6,4185.4,4186.1,4186.1,4185.9,4185.7,4184.9,4184,4183.9,4183.6,4183.4,4183.2,4183,4183,4182.2,4182.2,4182.2,4182.2,4182.2,4182.2,4182.2,4182.2,4182.2,4182.2,4182.2,4182.2,4182.2,4182.2,4182.2,4182.2,4182.2,4182.2,4182.2,4182.2,4182.2,4182.2,4182.2,4182.1,4167.2,4144.1,4117.5,4091.3,4065.6,4041.4,4019.4,3999.4,3982.1,3967.2,3953.2,3940,3927.9,3916.2,3905.5,3895.5,3886,3877.4,3869.3,3861.3,3854.2,3847.7,3841.2,3835.3,3829.9,3824.8,3819.8,3815.4,3810.9,3807.1,3803.2,3799.8,3796.7,3793.7,3790.8,3787.9,3785.6,3777.1,3747.3,3721.1,3696.4,3673.5,3651.5,3631.5,3612.5,3595.2,3582.4,3563.1,3548.8,3535,3522.3,3510.6,3499.6,3489.1,3479.4,3472.5,3461.7,3453.8,3446.2,3439.3,3432.9,3426.7,3420.8,3415.8,3410.6,3406.2,3401.9,3397.8,3393.9,3390.5,3387.1,3384,3380.9,3379.7,3377.8,3354.8,3332.7,3311.6,3291.7,3273.4,3256.3,3240,3225,3211,3197.8,3185.6,3173.8,3162.8,3152.6,3143.5,3134.5,3125.9,3118.4,3110.9,3104.3,3097.9,3092,3086,3080.9,3076.1,3071.7,3067.2,3065.1,3065,3065,3065,3041.9,3012.8,2982,2952.1,2924.1,2897.9,2873.8,2850.8,2829.7,2809.6,2790.7,2773.5,2757.1,2741.8,2727.6,2714.3,2701.5,2689.9,2678.9,2668.7,2659,2650.1,2641.6,2633.6,2626.5,2619.4,2613.2,2607.1,2601.5,2596.2,2591.3,2586.4,2584.3,2578.2,2574.3,2572.4,2572.3,2558.1,2538.7,2520.2,2503,2486.6,2471.4,2460.4,2443.5,2430.8,2419.1,2408.1,2397.5,2387.9,2378.9,2370.4,2362.4,2355.3,2348.4,2341.9,2335.7,2330.3,2326.2,2321.1,2316.7,2312.2,2310.1,2310.1,2298.9,2283.6,2264.5,2243.4,2228.4,2204.7,2187.4,2171.1,2155.7,2141.5,2128.3,2115.5,2103.8,2095.7,2082.6,2073.1,2064.1,2055.5,2047.6,2040.4,2033.3,2027.2,2021.1,2015.6,2010.1,2005.2,2000.3,1996.2,1992.2,1988.3,1984.9,1984.9,1969.6,1952.7,1925.5,1905,1885.9,1867.8,1851,1835.1,1820.3,1806.6,1793.6,1781.6,1770.4,1759.7,1750.1,1740.9,1732,1724,1716.5,1709.4,1702.9,1696.8,1690.8,1685.4,1680.3,1675.4,1671.3,1666.9,1665,1659.6,1656.2,1652.8,1650,1647.1,1644.2,1641.9,1639.6,1638.6,1635.5,1633.6,1631.7,1629.9,1628.6,1626.7,1625.7,1624.4,1623,1621.9,1620.9,1620.1,1619,1618,1617.1,1616.4,1615.6,1615.6,1599.5,1577.4,1554.4,1532.4,1512.3,1493.3,1475.4,1458.5,1443.3,1428.5,1414.7,1401.9,1389.9,1378.9,1368.3,1358.6,1349.4,1340.9,1332.9,1325.3,1318.2,1311.7,1305.6,1300.1,1296,1290.9,1286,1281.6,1277.5,1273.5,1271.6,1271.5,1271.5,1271.5,1271.4,1250.5,1230.1,1209,1189.5,1171.2,1154.1,1138.1,1123,1109,1095.8,1083.6,1072.4,1061.4,1051.4,1041.8,1032.8,1024.7,1017.2,1010.1,1003.1,996.6,992.1,985.2,980.1,975.2,970.9,966.4,962.5,960.5,960.4,950.7,934.5,917.4,902.2,887.9,874.1,861.4,849.4,838.4,828.2,818.2,809.3,800.7,792.8,785.2,778.3,771.7,765.6,759.6,754.6,749.5,745,744.9,740.8,723.5,705.5,689.2,673.4,659.1,645.8,633.2,621.4,610.3,600.1,590.4,581.3,573.2,565.2,557.6,550.7,544.1,538,532.6,527.1,522.2,517.3,517.3,517.2,487.4,466.9,447.6,429.7,412.7,396.8,382,368,355,342.9,331.7,321.1,311.1,302,293,285,277.4,270.3,263.4,257.2,251.4,246,243.6,243.5,243.5,237.5,202.5,170.4,140.4,112.3,86.2,61.5,38.6,17.1,-1.3,-8.4,-12.3,-12.3,-10.5,-7.8,-4.9,-2,0];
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
