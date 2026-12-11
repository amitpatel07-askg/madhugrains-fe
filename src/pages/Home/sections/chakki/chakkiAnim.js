/*
 * Home page: "चक्की और सूप" (the stone mill and the winnowing fan) for Chakki Atta and Rice.
 * Everything is drawn in Canvas 2D from code; each scene uses a 300 x 400 unit space scaled to its canvas.
 *
 *   const a = mount(sectionElement, { lang: 'en' | 'hi', reducedMotion?, onOrder(product, kg) {} });
 *   a.setLang('hi');  a.destroy();
 *
 * The loop runs only while the section is on screen, the tab is visible and something moves; visitors who
 * prefer reduced motion get a finished still. Loaded on demand by ChakkiSoop.jsx.
 */

var STRINGS = {
  en: {
    eyebrow: 'The stone mill & the winnowing fan',
    t1: 'Chakki Atta', tAnd: '&', t2: 'Rice',
    lead: 'Two old kitchen tools, for the two grains we bring from our family farms in Bainganiya, Madhya Pradesh.',
    attaSub: 'Stone-ground wheat flour', attaName: 'Chakki Atta',
    attaLine: 'Stone-ground wheat flour, for soft rotis at every meal.',
    attaHint: 'Hold to grind',
    attaAria: 'Stone mill. Press and hold, or hold the Space key, to turn it faster.',
    riceSub: 'Long-grain rice', riceName: 'Long Grain Rice',
    riceLine: 'Long-grain rice for the everyday family table.',
    riceHint: 'Hold to winnow',
    riceAria: 'Winnowing fan. Press and hold, or hold the Space key, to toss the rice faster.',
    packs: 'Packs (kg)', packOne: '{n} kg pack',
    order: 'Order now', orderKg: 'Order {n} kg {short}', attaShort: 'Atta', riceShort: 'Rice', details: 'Details'
  },
  hi: {
    eyebrow: 'चक्की और सूप',
    t1: 'चक्की आटा', tAnd: 'और', t2: 'चावल',
    lead: 'रसोई के दो पुराने साथी, और बैंगनिया, मध्य प्रदेश के हमारे अपने खेतों से आटा और चावल।',
    attaSub: 'चक्की में पिसा गेहूँ का आटा', attaName: 'चक्की आटा',
    attaLine: 'पत्थर की चक्की पर पिसा आटा, नरम रोटियों के लिए।',
    attaHint: 'दबाए रखें, चक्की चलेगी',
    attaAria: 'पत्थर की चक्की। दबाकर रखें या स्पेस बटन दबाए रखें, चक्की तेज़ चलेगी।',
    riceSub: 'लंबे दाने वाला चावल', riceName: 'लंबे दाने का चावल',
    riceLine: 'लंबे दाने वाला चावल, घर की रोज़ की थाली के लिए।',
    riceHint: 'दबाए रखें, सूप फटकेगा',
    riceAria: 'बाँस का सूप। दबाकर रखें या स्पेस बटन दबाए रखें, चावल तेज़ फटकेगा।',
    packs: 'पैक (किलो)', packOne: '{n} किलो का पैक',
    order: 'ऑर्डर करें', orderKg: '{n} किलो {short} ऑर्डर करें', attaShort: 'आटा', riceShort: 'चावल', details: 'पूरी जानकारी'
  }
};

var PACKS = [1, 5, 10, 25];
var W = 300, H = 400, PI = Math.PI, TAU = PI * 2;
var AWAKE_MS = 9000;   // idle rhythm runs this long after the last attention, then the tools rest
var BURST_MS = 1500;  // a quick tap still gives this much fast work

/* ---------------------------------------------------------------- helpers */
function rng(seed) {
  var a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function cv(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
function wrapPi(x) { x = (x + PI) % TAU; if (x < 0) x += TAU; return x - PI; }
function rgba(rgb, a) { return 'rgba(' + rgb + ',' + a.toFixed(3) + ')'; }

function softEllipse(g, x, y, rx, ry, rgb, a) {
  g.save(); g.translate(x, y); g.scale(1, ry / rx);
  var gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
  gr.addColorStop(0, rgba(rgb, a)); gr.addColorStop(0.5, rgba(rgb, a * 0.62)); gr.addColorStop(1, rgba(rgb, 0));
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, TAU); g.fill(); g.restore();
}
function softDot(rPx, rgb, a) {
  var d = Math.ceil(rPx * 2) + 2, c = cv(d, d), g = c.getContext('2d');
  softEllipse(g, d / 2, d / 2, rPx, rPx, rgb, a);
  return c;
}
/* a strip of n rotations (over half a turn) x vars variants of a small drawing */
function atlas(n, vars, cell, draw) {
  var c = cv(n * cell, vars * cell), g = c.getContext('2d'), i, v;
  for (v = 0; v < vars; v++) for (i = 0; i < n; i++) {
    g.setTransform(1, 0, 0, 1, (i + 0.5) * cell, (v + 0.5) * cell);
    g.rotate(i / n * PI); draw(g, v);
  }
  return { c: c, n: n, cell: cell };
}
function blit(ctx, at, v, ang, x, y) {
  var i = Math.floor((((ang % PI) + PI) % PI) / PI * at.n) % at.n;
  ctx.drawImage(at.c, i * at.cell, v * at.cell, at.cell, at.cell, x - at.cell / 2, y - at.cell / 2, at.cell, at.cell);
}

/* wheat kernel and rice grain, centred, lying along x; L is the length in current units */
function kernel(g, L) {
  var w = L * 0.47;
  g.beginPath(); g.ellipse(0, 0, L / 2, w / 2, 0, 0, TAU);
  var gr = g.createLinearGradient(0, -w / 2, 0, w / 2);
  gr.addColorStop(0, '#f0c97f'); gr.addColorStop(0.5, '#d29b46'); gr.addColorStop(1, '#93611f');
  g.fillStyle = gr; g.fill();
  g.beginPath(); g.moveTo(-L * 0.36, w * 0.02); g.quadraticCurveTo(0, w * 0.2, L * 0.36, w * 0.02);
  g.lineWidth = Math.max(0.4, L * 0.055); g.strokeStyle = 'rgba(92,54,14,.62)'; g.stroke();
}
function riceGrain(g, L, f) {  // f = foreshortening of the length while tumbling
  var l = L * f, w = L * 0.26;
  g.beginPath(); g.moveTo(-l / 2, 0);
  g.bezierCurveTo(-l * 0.42, -w * 0.66, l * 0.36, -w * 0.66, l / 2, -w * 0.04);
  g.bezierCurveTo(l * 0.4, w * 0.64, -l * 0.4, w * 0.62, -l / 2, 0);
  var gr = g.createLinearGradient(0, -w / 2, 0, w / 2);
  gr.addColorStop(0, '#fffefa'); gr.addColorStop(0.55, '#f6efdf'); gr.addColorStop(1, '#cdbf9f');
  g.fillStyle = gr; g.fill();
}

/* mud-plastered floor: pool of light, swept plaster arcs, a light shaft, chalk dots */
function bakeFloor(g, s, seed) {
  var r = rng(seed), i, x, y, row, gr;
  g.setTransform(s, 0, 0, s, 0, 0);
  gr = g.createRadialGradient(126, 236, 12, 150, 214, 292);
  gr.addColorStop(0, '#94603f'); gr.addColorStop(0.4, '#784a31'); gr.addColorStop(0.78, '#50301f'); gr.addColorStop(1, '#3a2118');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.lineCap = 'round';
  for (row = 0; row < 17; row++) {
    y = 46 + row * 23;
    for (x = -34 + (row % 2) * 27; x < W + 40; x += 54) {
      g.save(); g.translate(x + (r() - 0.5) * 22, y + (r() - 0.5) * 12); g.rotate((r() - 0.5) * 0.3); g.scale(1, 0.52);
      var rad = 26 + r() * 16;
      g.beginPath(); g.arc(0, 0, rad, PI * 1.08, PI * 1.92);
      g.lineWidth = 8 + r() * 7; g.strokeStyle = rgba('255,226,186', 0.012 + r() * 0.024); g.stroke();
      g.beginPath(); g.arc(0, 3, rad + 3, PI * 1.1, PI * 1.9);
      g.lineWidth = 1.2; g.strokeStyle = rgba('34,14,8', 0.03 + r() * 0.06); g.stroke();
      g.restore();
    }
  }
  for (i = 0; i < 2400; i++) {
    g.fillStyle = r() < 0.5 ? rgba('255,232,200', 0.03 + r() * 0.05) : rgba('28,12,6', 0.04 + r() * 0.08);
    var z = 0.4 + r() * 1.1; g.fillRect(r() * W, r() * H, z, z * (0.5 + r()));
  }
  // a soft shaft of late light from the upper left
  for (i = 0; i < 7; i++) {
    var wd = 24 + i * 15;
    gr = g.createLinearGradient(40, 0, 250, 330);
    gr.addColorStop(0, rgba('255,214,150', 0.035)); gr.addColorStop(1, rgba('255,214,150', 0));
    g.fillStyle = gr; g.beginPath();
    g.moveTo(52 - wd * 0.35, -10); g.lineTo(52 + wd * 0.5, -10); g.lineTo(236 + wd, 360); g.lineTo(150 - wd * 0.9, 360); g.closePath(); g.fill();
  }
  gr = g.createLinearGradient(0, 0, 0, 190);
  gr.addColorStop(0, 'rgba(22,9,4,.5)'); gr.addColorStop(1, 'rgba(22,9,4,0)');
  g.fillStyle = gr; g.fillRect(0, 0, W, 190);
  // mandana-style chalk dots following the arch
  var n = 0, px, py, al;
  function dotAt(ax, ay, a2) { g.beginPath(); g.arc(ax, ay, 1.15, 0, TAU); g.fillStyle = rgba('250,236,206', a2); g.fill(); }
  for (i = 0; i <= 58; i++) {
    var th = PI + PI * i / 58;
    dotAt(150 + 138 * Math.cos(th), 150 + 138 * Math.sin(th), 0.5);
    if (i % 2 === 0 && i > 0 && i < 58) dotAt(150 + 131 * Math.cos(th), 150 + 131 * Math.sin(th), 0.22);
  }
  for (py = 157.5; py < H - 16; py += 7.5, n++) {
    al = 0.5 * (1 - smooth((py - 210) / 150));
    if (al < 0.02) break;
    for (px = 12; px <= 288; px += 276) dotAt(px, py, al);
  }
}

/* cylinder side: an unrolled strip drawn in thin slices, so the marks travel round the stone */
function bandPath(g, cx, y0, y1, R, K) {
  g.beginPath(); g.moveTo(cx - R, y0); g.lineTo(cx - R, y1);
  g.ellipse(cx, y1, R, R * K, 0, PI, 0, true);
  g.lineTo(cx + R, y0);
  g.ellipse(cx, y0, R, R * K, 0, 0, PI, false);
  g.closePath();
}
function makeStrip(R, hgt, s, r) {
  var C = Math.round(TAU * R * s), hp = Math.ceil((hgt + 6) * s), c = cv(C + Math.ceil(C / 40) + 4, hp), g = c.getContext('2d'), i, x, y, z, t;
  g.fillStyle = '#989186'; g.fillRect(0, 0, C, hp);
  for (i = 0; i < 9; i++) {  // slow tonal drift round the stone
    x = r() * C; softEllipse(g, x, r() * hp, 60 * s, hp * 0.8, i % 2 ? '70,62,54' : '226,216,198', 0.16);
    softEllipse(g, x - C, r() * hp, 60 * s, hp * 0.8, i % 2 ? '70,62,54' : '226,216,198', 0.16);
  }
  var n = Math.round(C * hp / (s * s) * 0.5);
  for (i = 0; i < n; i++) {
    t = r(); x = r() * C; y = r() * hp; z = (0.35 + r() * r() * 1.25) * s;
    g.fillStyle = t < 0.5 ? rgba('44,40,36', 0.16 + r() * 0.3) : t < 0.92 ? rgba('238,231,218', 0.18 + r() * 0.32) : t < 0.97 ? 'rgba(124,84,58,.3)' : 'rgba(255,255,255,.75)';
    g.fillRect(x, y, z, z * (0.6 + r() * 0.7));
  }
  // rows of slanted chisel cuts, the way a mason dresses the side of a millstone
  var cnt = Math.round(C / (4.6 * s)), stp = C / cnt, rows = Math.max(2, Math.round(hgt / 9)), j, y0, len;
  g.lineCap = 'round';
  for (j = 0; j < rows; j++) {
    for (i = 0; i < cnt; i++) {
      x = i * stp + (r() - 0.5) * 1.4 * s; y0 = (4 + j * (hgt - 2) / rows + r() * 1.5) * s; len = ((hgt - 4) / rows - 1.2 - r() * 1.8) * s;
      var sl = (j % 2 ? -1 : 1) * 2.4 * s;
      g.beginPath(); g.moveTo(x, y0); g.lineTo(x + sl, y0 + len);
      g.lineWidth = 0.85 * s; g.strokeStyle = rgba('40,34,30', 0.2 + r() * 0.2); g.stroke();
      g.beginPath(); g.moveTo(x + 0.9 * s, y0); g.lineTo(x + sl + 0.9 * s, y0 + len);
      g.lineWidth = 0.6 * s; g.strokeStyle = rgba('240,233,220', 0.14 + r() * 0.16); g.stroke();
    }
  }
  g.drawImage(c, 0, 0, Math.ceil(C / 40) + 4, hp, C, 0, Math.ceil(C / 40) + 4, hp);  // wrap margin
  return { c: c, C: C, h: hp };
}
function drawSide(g, st, cx, y0, R, K, hgt, a, s) {
  var N = 32, du = st.C / 2 / N, i, x0, x1, u;
  g.save(); g.setTransform(s, 0, 0, s, 0, 0); bandPath(g, cx, y0, y0 + hgt, R, K); g.clip(); g.setTransform(1, 0, 0, 1, 0, 0);
  for (i = 0; i < N; i++) {
    x0 = cx - R * Math.cos(PI * i / N); x1 = cx - R * Math.cos(PI * (i + 1) / N);
    u = ((PI * i / N + a) / TAU * st.C) % st.C; if (u < 0) u += st.C;
    g.drawImage(st.c, u, 0, du, st.h, x0 * s - 0.3, (y0 + K * R * Math.sin(PI * (i + 0.5) / N) - 3) * s, (x1 - x0) * s + 0.6, st.h);
  }
  g.restore();
}
/* fixed light on a cylinder side: lit from the upper left, shade to the right */
function makeBandLight(R, K, hgt, s, seam) {
  var pad = 3, c = cv((2 * R + 2 * pad) * s, (hgt + R * K + 2 * pad) * s), g = c.getContext('2d'), gr;
  g.setTransform(s, 0, 0, s, (R + pad) * s, pad * s);
  bandPath(g, 0, 0, hgt, R, K);
  gr = g.createLinearGradient(-R, 0, R, 0);
  gr.addColorStop(0, 'rgba(26,14,8,.34)'); gr.addColorStop(0.1, 'rgba(255,240,214,.06)'); gr.addColorStop(0.28, 'rgba(255,240,214,.3)');
  gr.addColorStop(0.5, 'rgba(120,100,80,0)'); gr.addColorStop(0.78, 'rgba(24,13,7,.42)'); gr.addColorStop(1, 'rgba(14,7,3,.72)');
  g.fillStyle = gr; g.fill();
  g.save(); bandPath(g, 0, 0, hgt, R, K); g.clip();
  g.beginPath(); g.ellipse(0, hgt, R, R * K, 0, 0, PI);
  g.lineWidth = seam ? 3.4 : 7; g.strokeStyle = seam ? 'rgba(20,10,5,.6)' : 'rgba(20,10,5,.34)'; g.stroke();
  if (seam) {
    g.beginPath(); g.ellipse(0, 1, R, R * K, 0, 0.1, PI - 0.25);
    g.lineWidth = 1.5; g.strokeStyle = 'rgba(255,246,226,.36)'; g.stroke();
  }
  g.restore();
  return { c: c, ox: R + pad, oy: pad };
}

/* motes hanging in the light */
function makeMotes(n, r) {
  var m = [], i;
  for (i = 0; i < n; i++) m.push({ x: 20 + r() * 260, y: 30 + r() * 300, vx: (r() - 0.5) * 4, vy: (r() - 0.5) * 3, ph: r() * TAU, z: 0.6 + r() * 0.9 });
  return m;
}
function stepMotes(m, dt, wind) {
  for (var i = 0; i < m.length; i++) {
    var p = m[i];
    p.ph += dt * (0.5 + p.z * 0.4);
    p.x += (p.vx + wind * p.z + Math.sin(p.ph * 0.7) * 2.2) * dt; p.y += (p.vy + Math.cos(p.ph * 0.53) * 1.8) * dt;
    if (p.x > 292) p.x = 8; else if (p.x < 8) p.x = 292;
    if (p.y > 350) p.y = 24; else if (p.y < 24) p.y = 350;
  }
}
function drawMotes(ctx, m, spr, s) {
  for (var i = 0; i < m.length; i++) {
    var p = m[i], beam = 1 - Math.min(1, Math.abs((p.x - 52) - (p.y + 10) * 0.52) / 90);  // brighter inside the shaft of light
    ctx.globalAlpha = (0.2 + 0.7 * beam) * (0.55 + 0.45 * Math.sin(p.ph));
    var d = spr.width * p.z;
    ctx.drawImage(spr, p.x * s - d / 2, p.y * s - d / 2, d, d);
  }
  ctx.globalAlpha = 1;
}

/* ================================================================ CHAKKI */
function Chakki() {
  var cx = 150, topY = 205, K = 0.46, RT = 114, hT = 33, RB = 119, hB = 20, RH = 87, E = 16.5, HZ = 1.12,
    seamY = topY + hT, bedY = seamY + 2, floorY = bedY + hB, NMAX = 9000;
  var s = 1, floor, fg, top, strip, sLight, tLight, hSpr, hSh, kAt, dot, puff, mote, blobL, blobD, bowl;
  var a = 0.75, w = 0, amount = 0.3, kern = [], riders = [], flour = [], puffs = [], motes,
    kAcc = 0, fAcc = 0, pAcc = 0, drag = false, dragA = 0, gox = 0, goy = 0, r = rng(71);
  motes = makeMotes(15, r);

  function makeTop() {
    var q = rng(5), R = RT, d = Math.ceil(2 * R * s) + 2, c = cv(d, d), g = c.getContext('2d'), i, an, rad, x, y, t, z, gr;
    g.translate(d / 2, d / 2); g.scale(s, s);
    g.beginPath(); g.arc(0, 0, R, 0, TAU); g.clip();
    gr = g.createRadialGradient(0, 0, R * 0.1, 0, 0, R);
    gr.addColorStop(0, '#a9a297'); gr.addColorStop(0.72, '#9b9489'); gr.addColorStop(1, '#8a8379');
    g.fillStyle = gr; g.fillRect(-R, -R, 2 * R, 2 * R);
    for (i = 0; i < 9; i++) {
      an = q() * TAU; rad = q() * R * 0.85;
      softEllipse(g, Math.cos(an) * rad, Math.sin(an) * rad, 20 + q() * 26, 14 + q() * 22, i % 2 ? '66,58,50' : '230,220,202', 0.15);
    }
    var n = Math.round(R * R * 0.5);
    for (i = 0; i < n; i++) {
      an = q() * TAU; rad = R * Math.sqrt(q()); x = Math.cos(an) * rad; y = Math.sin(an) * rad; t = q(); z = 0.35 + q() * q() * 1.3;
      g.fillStyle = t < 0.5 ? rgba('44,40,36', 0.16 + q() * 0.3) : t < 0.92 ? rgba('238,231,218', 0.18 + q() * 0.32) : t < 0.97 ? 'rgba(124,84,58,.3)' : 'rgba(255,255,255,.75)';
      g.fillRect(x, y, z, z * (0.6 + q() * 0.7));
    }
    // peck marks left by the mason's chisel, ring after ring
    g.lineCap = 'round';
    for (rad = 25; rad < R - 5; rad += 6.6) {
      var cnt = Math.floor(TAU * rad / 5.6), off = q() * TAU;
      for (i = 0; i < cnt; i++) {
        if (q() < 0.1) continue;
        an = off + i / cnt * TAU + (q() - 0.5) * 0.03;
        var dir = an + PI / 2 + 0.95, l = 2.2 + q() * 1.9, rr = rad + (q() - 0.5) * 1.6;
        x = Math.cos(an) * rr; y = Math.sin(an) * rr;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(dir) * l, y + Math.sin(dir) * l);
        g.lineWidth = 0.85; g.strokeStyle = rgba('38,32,28', 0.2 + q() * 0.22); g.stroke();
        g.beginPath(); g.moveTo(x + 0.75, y + 0.5); g.lineTo(x + 0.75 + Math.cos(dir) * l, y + 0.5 + Math.sin(dir) * l);
        g.lineWidth = 0.55; g.strokeStyle = rgba('242,235,222', 0.12 + q() * 0.16); g.stroke();
      }
    }
    // a pale quartz vein, so the eye can follow the turning
    g.beginPath(); g.moveTo(-R * 0.78, -R * 0.5);
    g.bezierCurveTo(-R * 0.4, -R * 0.2, -R * 0.42, R * 0.18, -R * 0.12, R * 0.42);
    g.bezierCurveTo(R * 0.02, R * 0.56, R * 0.02, R * 0.74, R * 0.2, R * 0.97);
    g.lineWidth = 2.6; g.strokeStyle = 'rgba(240,234,222,.13)'; g.stroke();
    g.lineWidth = 0.9; g.strokeStyle = 'rgba(246,241,230,.42)'; g.stroke();
    // worn rim
    g.beginPath(); g.arc(0, 0, R - 1.4, 0, TAU); g.lineWidth = 2.8; g.strokeStyle = 'rgba(236,228,212,.3)'; g.stroke();
    g.beginPath(); g.arc(0, 0, R - 5, 0, TAU); g.lineWidth = 1; g.strokeStyle = 'rgba(40,32,26,.14)'; g.stroke();
    // the eye: lip, throat, wooden bridge, iron pin, wheat
    softEllipse(g, 0, 0, E + 13, E + 13, '40,30,22', 0.3);
    g.beginPath(); g.arc(0, 0, E + 4, 0, TAU); g.fillStyle = '#b3aca0'; g.fill();
    g.lineWidth = 0.8; g.strokeStyle = 'rgba(40,32,26,.4)'; g.stroke();
    gr = g.createRadialGradient(0, 0, 2, 0, 0, E);
    gr.addColorStop(0, '#2c1e14'); gr.addColorStop(1, '#170e09');
    g.beginPath(); g.arc(0, 0, E, 0, TAU); g.fillStyle = gr; g.fill();
    for (i = 0; i < 16; i++) {
      an = q() * TAU; rad = 3.5 + q() * (E - 5.5);
      g.save(); g.translate(Math.cos(an) * rad, Math.sin(an) * rad); g.rotate(q() * PI); g.globalAlpha = 0.72 + q() * 0.28; kernel(g, 7.4); g.restore();
    }
    g.globalAlpha = 1;
    gr = g.createLinearGradient(0, -3.4, 0, 3.4);
    gr.addColorStop(0, '#94643a'); gr.addColorStop(1, '#583518');
    g.fillStyle = gr; g.fillRect(-E - 2.5, -3.2, 2 * E + 5, 6.4);
    g.strokeStyle = 'rgba(30,16,8,.55)'; g.lineWidth = 0.7; g.strokeRect(-E - 2.5, -3.2, 2 * E + 5, 6.4);
    g.beginPath(); g.arc(0, 0, 3.5, 0, TAU); g.fillStyle = '#2b2623'; g.fill();
    g.beginPath(); g.arc(-0.9, -0.9, 1.1, 0, TAU); g.fillStyle = 'rgba(210,205,198,.7)'; g.fill();
    // socket of the handle
    g.beginPath(); g.arc(RH, 0, 9.5, 0, TAU); g.fillStyle = 'rgba(190,182,170,.8)'; g.fill();
    g.beginPath(); g.arc(RH, 0, 7.2, 0, TAU); g.fillStyle = '#33291f'; g.fill();
    return c;
  }

  function makeTopLight() {
    var R = RT, c = cv((2 * R + 4) * s, (2 * R * K + 4) * s), g = c.getContext('2d'), gr;
    g.setTransform(s, 0, 0, s, (R + 2) * s, (R * K + 2) * s);
    g.beginPath(); g.ellipse(0, 0, R, R * K, 0, 0, TAU); g.clip();
    gr = g.createLinearGradient(-R * 0.8, -R * K, R * 0.7, R * K);
    gr.addColorStop(0, 'rgba(255,238,206,.34)'); gr.addColorStop(0.45, 'rgba(255,238,206,.05)'); gr.addColorStop(1, 'rgba(34,20,10,.34)');
    g.fillStyle = gr; g.fillRect(-R, -R, 2 * R, 2 * R);
    g.beginPath(); g.ellipse(0, 0, R - 0.6, (R - 0.6) * K, 0, 0, TAU); g.lineWidth = 1.2; g.strokeStyle = 'rgba(30,18,10,.28)'; g.stroke();
    return c;
  }

  function makeHandle() {
    var hw = 24 * HZ, hh = 66 * HZ, z = s * HZ, c = cv(hw * s, hh * s), g = c.getContext('2d'), gr, i;
    g.setTransform(z, 0, 0, z, hw / 2 * s, (hh - 5 * HZ) * s);  // origin = foot of the peg
    softEllipse(g, 0.5, 0.5, 10, 4.4, '20,10,4', 0.7);
    g.beginPath(); g.moveTo(-6.6, 0); g.lineTo(-5.4, -44); g.quadraticCurveTo(-7.2, -47, -7, -52);
    g.quadraticCurveTo(-6.6, -58.5, 0, -58.5); g.quadraticCurveTo(6.6, -58.5, 7, -52);
    g.quadraticCurveTo(7.2, -47, 5.4, -44); g.lineTo(6.6, 0); g.quadraticCurveTo(0, 3.4, -6.6, 0); g.closePath();
    gr = g.createLinearGradient(-7, 0, 7, 0);
    gr.addColorStop(0, '#6a3f20'); gr.addColorStop(0.3, '#c68a4c'); gr.addColorStop(0.55, '#96602f'); gr.addColorStop(1, '#3f2411');
    g.fillStyle = gr; g.fill();
    g.save(); g.clip();
    for (i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-5 + i * 2.5, -57); g.lineTo(-5.4 + i * 2.7, 2); g.lineWidth = 0.5; g.strokeStyle = 'rgba(50,26,10,.22)'; g.stroke(); }
    gr = g.createLinearGradient(0, -59, 0, -40);
    gr.addColorStop(0, 'rgba(255,226,180,.4)'); gr.addColorStop(1, 'rgba(255,226,180,0)'); g.fillStyle = gr; g.fillRect(-8, -59, 16, 19);
    gr = g.createLinearGradient(0, -12, 0, 3);
    gr.addColorStop(0, 'rgba(28,14,6,0)'); gr.addColorStop(1, 'rgba(28,14,6,.5)'); g.fillStyle = gr; g.fillRect(-8, -12, 16, 16);
    g.beginPath(); g.moveTo(-6, -44.5); g.quadraticCurveTo(0, -42.6, 6, -44.5); g.lineWidth = 0.9; g.strokeStyle = 'rgba(40,20,8,.55)'; g.stroke();
    g.restore();
    return c;
  }

  function ringW() { return 6 + 12 * Math.pow(amount, 0.75); }  // the heap stays inside the parat
  function landing(ps) {  // where flour leaving the seam at angle ps comes to rest
    var t = Math.pow(r(), 1.7), rl = RB - 2.5 + ringW() * t, sn = Math.sin(ps);
    return [cx + rl * Math.cos(ps), floorY + K * rl * sn - (sn > 0 ? (1 - t) * (1 + 4 * amount) * sn : 0) + (r() - 0.5) * 1.4, t];
  }
  function stamp(x, y, t) {
    var z;
    var zw, zh;
    if (r() < 0.7) {  // the soft body of the heap: flat, overlapping mounds lying on the dish
      z = (3.2 + r() * 3.4) * (1.25 - t * 0.6) * s; zw = z * 1.55; zh = z * 0.8;
      fg.globalAlpha = 0.1; fg.drawImage(blobD, x * s - zw + 0.4 * s, y * s - zh + 1.4 * s, zw * 2, zh * 2);
      fg.globalAlpha = 0.24 + r() * 0.2; fg.drawImage(blobL, x * s - zw, y * s - zh, zw * 2, zh * 2);
    } else {  // a little loose dust on it
      z = (0.7 + r() * 0.9) * s;
      fg.globalAlpha = 0.22 + r() * 0.26; fg.drawImage(blobL, x * s - z, y * s - z, z * 2, z * 2);
    }
    fg.globalAlpha = 1;
    if (amount < 1) amount += 1 / NMAX;
  }
  function hidden(ps, x) { return Math.sin(ps) <= 0.03 && Math.abs(x - cx) < RB + 2.5; }
  function seed(n) {
    var keep = amount, i, ps, p;
    fg.setTransform(1, 0, 0, 1, 0, 0);
    for (i = 0; i < n; i++) {
      amount = keep * (i + 1) / n; ps = r() * TAU; p = landing(ps);
      if (!hidden(ps, p[0])) stamp(p[0], p[1], p[2]);
    }
    amount = keep;
  }

  function parat(g) {  // the wide, shallow brass dish the mill stands in; the flour collects in it
    var PR = RB + 21, y0 = floorY - 2, gr;
    softEllipse(g, cx + 6, y0 + 9, PR + 10, (PR + 10) * K, '18,8,2', 0.55);
    g.beginPath(); g.ellipse(cx, y0 + 4.5, PR + 1.5, (PR + 1.5) * K, 0, 0, TAU);  // the outer wall, seen below the rim
    gr = g.createLinearGradient(cx - PR, 0, cx + PR, 0);
    gr.addColorStop(0, '#4a3008'); gr.addColorStop(0.3, '#9c7321'); gr.addColorStop(0.45, '#d9b25c'); gr.addColorStop(0.62, '#8d6519'); gr.addColorStop(1, '#3f2906');
    g.fillStyle = gr; g.fill();
    g.beginPath(); g.ellipse(cx, y0, PR + 1.5, (PR + 1.5) * K, 0, 0, TAU);  // the rolled rim
    gr = g.createLinearGradient(cx - PR, y0 - PR * K, cx + PR, y0 + PR * K);
    gr.addColorStop(0, '#f6dc8e'); gr.addColorStop(0.35, '#c99a3a'); gr.addColorStop(0.7, '#f1cf78'); gr.addColorStop(1, '#8a6216');
    g.fillStyle = gr; g.fill();
    g.beginPath(); g.ellipse(cx, y0 + 1, PR - 4.5, (PR - 4.5) * K, 0, 0, TAU);  // inside of the dish
    gr = g.createRadialGradient(cx - 18, y0 - 8, 8, cx, y0, PR);
    gr.addColorStop(0, '#c59434'); gr.addColorStop(0.65, '#a1741f'); gr.addColorStop(1, '#6b4810');
    g.fillStyle = gr; g.fill();
    g.beginPath(); g.ellipse(cx, y0 + 1, PR - 4.5, (PR - 4.5) * K, 0, PI * 1.05, PI * 1.95);  // shine on the far inner wall
    g.lineWidth = 1.4; g.strokeStyle = 'rgba(255,236,170,.45)'; g.stroke();
    g.beginPath(); g.ellipse(cx, y0, PR + 1.5, (PR + 1.5) * K, 0, 0.15, PI - 0.15);  // light along the front of the rim
    g.lineWidth = 1; g.strokeStyle = 'rgba(255,244,205,.7)'; g.stroke();
  }

  function makeBowl() {  // a tilted brass katori pouring wheat into the eye of the mill
    var c = cv(96 * s, 78 * s), g = c.getContext('2d'), gr, q = rng(19), i, x, y;
    g.setTransform(s, 0, 0, s, 48 * s, 34 * s); g.rotate(-0.45);
    g.beginPath(); g.ellipse(0, 0, 32, 29, 0, 0, PI); g.closePath();  // the body
    gr = g.createLinearGradient(-32, 0, 32, 0);
    gr.addColorStop(0, '#5a3b0a'); gr.addColorStop(0.28, '#c08f2e'); gr.addColorStop(0.42, '#f7dd94'); gr.addColorStop(0.58, '#b88626'); gr.addColorStop(1, '#4c3107');
    g.fillStyle = gr; g.fill();
    gr = g.createLinearGradient(0, 0, 0, 29);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(40,20,0,.35)');
    g.fillStyle = gr; g.fill();
    g.beginPath(); g.ellipse(0, 0, 32, 8.5, 0, 0, TAU);  // the opening
    gr = g.createLinearGradient(0, -8, 0, 8); gr.addColorStop(0, '#3c2706'); gr.addColorStop(1, '#8a6218');
    g.fillStyle = gr; g.fill();
    g.save(); g.beginPath(); g.ellipse(0, 0, 30, 7.4, 0, 0, TAU); g.clip();
    for (i = 0; i < 46; i++) {  // wheat, gathered toward the low lip
      x = -27 + Math.pow(q(), 1.6) * 44; y = (q() - 0.5) * 10;
      g.save(); g.translate(x, y); g.rotate(q() * PI); g.globalAlpha = 0.85 + q() * 0.15; kernel(g, 6.6); g.restore();
    }
    g.restore(); g.globalAlpha = 1;
    g.beginPath(); g.ellipse(0, 0, 32, 8.5, 0, 0, TAU); g.lineWidth = 2.4; g.strokeStyle = '#e9c467'; g.stroke();
    g.beginPath(); g.ellipse(0, 0, 32, 8.5, 0, 0.2, PI - 0.2); g.lineWidth = 0.9; g.strokeStyle = 'rgba(255,246,210,.85)'; g.stroke();
    return c;
  }
  var BX = cx + 31, BY = 58, LIPX = cx + 2, LIPY = 72;  // bowl centre and its pouring lip

  function build(scale, pw, ph) {
    s = scale;
    var q = rng(23), g, bedStrip, bedLight;
    bowl = makeBowl();
    top = makeTop(); tLight = makeTopLight(); hSpr = makeHandle();
    strip = makeStrip(RT, hT, s, q); sLight = makeBandLight(RT, K, hT, s, true);
    bedStrip = makeStrip(RB, hB, s, q); bedLight = makeBandLight(RB, K, hB, s, false);
    hSh = cv(60 * s, 34 * s); g = hSh.getContext('2d');
    g.setTransform(s, 0, 0, s, 12 * s, 10 * s); g.rotate(0.34); softEllipse(g, 17, 0, 23, 6.2, '26,14,6', 0.5);
    var kc = Math.ceil(8.2 * s) + 4;
    kAt = atlas(12, 1, kc, function (c2) { c2.scale(s, s); kernel(c2, 7.6); });
    dot = softDot(Math.max(1.3, 1.25 * s), '255,246,226', 1);
    mote = softDot(Math.max(1.8, 1.8 * s), '255,232,190', 0.9);
    puff = softDot(20 * s, '250,238,214', 0.5);
    blobL = softDot(6 * s, '251,244,226', 0.8); blobD = softDot(6 * s, '70,38,16', 0.32);

    floor = cv(pw, ph); fg = floor.getContext('2d');
    bakeFloor(fg, s, 11);
    fg.setTransform(s, 0, 0, s, 0, 0);
    softEllipse(fg, cx + 20, floorY + 16, RB + 50, (RB + 50) * K * 1.04, '22,9,3', 0.6);
    softEllipse(fg, cx + 3, floorY + 2, RB + 9, (RB + 9) * K, '16,7,2', 0.6);
    parat(fg);
    fg.beginPath(); fg.ellipse(cx, bedY, RB, RB * K, 0, 0, TAU); fg.fillStyle = '#79736a'; fg.fill();
    fg.setTransform(1, 0, 0, 1, 0, 0);
    drawSide(fg, bedStrip, cx, bedY, RB, K, hB, 1.3, s);
    fg.drawImage(bedLight.c, (cx - bedLight.ox) * s, (bedY - bedLight.oy) * s);
    fg.setTransform(s, 0, 0, s, 0, 0);  // flour that has gathered on the ledge of the bed stone
    fg.beginPath(); fg.ellipse(cx, bedY - 0.2, RB - 2.2, (RB - 2.2) * K, 0, 0.05, PI - 0.05);
    fg.lineWidth = 2.2; fg.lineCap = 'round'; fg.strokeStyle = 'rgba(250,240,220,.3)'; fg.stroke();
    seed(Math.round(amount * NMAX));
  }

  function step(dt, drive, resting) {
    var tgt = resting ? 0 : lerp(0.45, 2.1, drive), i, p;  // at most about a third of a turn a second: a hand, not a motor
    if (drag) w += (clamp(wrapPi(dragA - a) / 0.09, -4.5, 4.5) - w) * Math.min(1, dt * 14);
    else {
      w += (tgt - w) * (1 - Math.exp(-dt / (tgt > w ? 0.8 : 1.2)));
      if (tgt === 0 && Math.abs(w) < 0.006) w = 0;
    }
    a += w * dt;
    var sp = Math.abs(w);
    kAcc += dt * sp * 13;
    while (kAcc >= 1) {
      kAcc--;
      kern.push({ x: LIPX + (r() - 0.5) * 4, y: LIPY + r() * 3, vx: (r() - 0.5) * 4 - 1.5, vy: 12 + r() * 26, ang: r() * PI, spin: (r() - 0.5) * 10, ey: topY - 2 + (r() - 0.5) * 6, b: r() < 0.13 ? 1 : 0 });
    }
    fAcc += dt * 120 * sp * Math.min(1, sp * 3);
    while (fAcc >= 1) {
      fAcc--;
      var ps = r() * TAU, ld = landing(ps);
      if (Math.sin(ps) > 0.03) flour.push({ x0: cx + (RT + 0.5) * Math.cos(ps), y0: seamY + K * RT * Math.sin(ps) + 1.2, x1: ld[0], y1: ld[1], k: ld[2], t: 0, T: 0.5 + r() * 0.55, ph: r() * TAU, al: 0.55 + r() * 0.45 });
      else if (!hidden(ps, ld[0])) stamp(ld[0], ld[1], ld[2]);
    }
    if (sp > 1.1) {
      pAcc += dt * (sp - 1.1) * 4.5;
      while (pAcc >= 1) {
        pAcc--; var pa = 0.15 + r() * (PI - 0.3);
        puffs.push({ x: cx + (RB + 8) * Math.cos(pa), y: floorY + K * (RB + 8) * Math.sin(pa) - 6, vx: Math.cos(pa) * 9 + 3, vy: -5 - r() * 8, t: 0, T: 1.5 + r() * 0.9, z: 0.5 + r() * 0.4 });
      }
    }
    for (i = kern.length - 1; i >= 0; i--) {
      p = kern[i]; p.vy += 430 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.ang += p.spin * dt;
      if (p.y >= p.ey && p.vy > 0) {
        if (p.b === 1) { p.b = 2; p.vy = -50 - r() * 38; p.vx = (r() < 0.5 ? -1 : 1) * (16 + r() * 30); p.ey = topY + (r() - 0.35) * 22; }
        else {
          if (p.b === 2 && riders.length < 12) {  // a kernel that bounced off the lip rides the stone
            var dx = p.x - cx, dy = (p.y - topY) / K, ca = Math.cos(-a), sa = Math.sin(-a);
            riders.push({ x: dx * ca - dy * sa, y: dx * sa + dy * ca, ang: p.ang - a, t: 0, T: 5 + r() * 6 });
          }
          kern.splice(i, 1);
        }
      }
    }
    for (i = riders.length - 1; i >= 0; i--) { riders[i].t += dt * (0.25 + sp); if (riders[i].t > riders[i].T) riders.splice(i, 1); }
    fg.setTransform(1, 0, 0, 1, 0, 0);
    for (i = flour.length - 1; i >= 0; i--) {
      p = flour[i]; p.t += dt;
      if (p.t >= p.T) { stamp(p.x1, p.y1, p.k); flour.splice(i, 1); }
    }
    for (i = puffs.length - 1; i >= 0; i--) { p = puffs[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.t >= p.T) puffs.splice(i, 1); }
    stepMotes(motes, dt, 0.6);
  }

  function drawHandle(ctx) {
    var hx = cx + RH * Math.cos(a), hy = topY + K * RH * Math.sin(a);
    ctx.drawImage(hSh, (hx - 12) * s, (hy - 10) * s);
    ctx.drawImage(hSpr, (hx - 12 * HZ) * s, (hy - 61 * HZ) * s);
  }

  function draw(ctx) {
    var i, p, u, x, y;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(floor, 0, 0);
    drawSide(ctx, strip, cx, topY, RT, K, hT, a, s);
    ctx.drawImage(sLight.c, (cx - sLight.ox) * s, (topY - sLight.oy) * s);
    ctx.setTransform(s, 0, 0, s * K, cx * s, topY * s); ctx.rotate(a);
    ctx.drawImage(top, -RT - 1 / s, -RT - 1 / s, top.width / s, top.height / s);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(tLight, (cx - RT - 2) * s, (topY - RT * K - 2) * s);
    var ca = Math.cos(a), sa = Math.sin(a);
    for (i = 0; i < riders.length; i++) {
      p = riders[i]; ctx.globalAlpha = Math.min(1, (p.T - p.t) * 1.5);
      blit(ctx, kAt, 0, p.ang + a, (cx + p.x * ca - p.y * sa) * s, (topY + (p.x * sa + p.y * ca) * K) * s);
    }
    ctx.globalAlpha = 1;
    var back = sa < 0;
    if (back) drawHandle(ctx);
    ctx.drawImage(bowl, (BX - 48) * s, (BY - 34) * s);
    for (i = 0; i < kern.length; i++) { p = kern[i]; blit(ctx, kAt, 0, p.ang, p.x * s, p.y * s); }
    if (!back) drawHandle(ctx);
    var dw = dot.width;
    for (i = 0; i < flour.length; i++) {
      p = flour[i]; u = p.t / p.T;
      x = lerp(p.x0, p.x1, 1 - (1 - u) * (1 - u)) + Math.sin(p.ph + u * 5) * 0.7; y = lerp(p.y0, p.y1, Math.pow(u, 1.7));
      ctx.globalAlpha = p.al * Math.min(1, u * 6);
      ctx.drawImage(dot, x * s - dw / 2, y * s - dw / 2);
    }
    for (i = 0; i < puffs.length; i++) {
      p = puffs[i]; u = p.t / p.T;
      var d = puff.width * p.z * (0.55 + u * 0.9);
      ctx.globalAlpha = 0.34 * Math.sin(PI * Math.sqrt(u));
      ctx.drawImage(puff, p.x * s - d / 2, p.y * s - d / 2, d, d);
    }
    ctx.globalAlpha = 1;
    drawMotes(ctx, motes, mote, s);
  }

  return {
    build: build, step: step, draw: draw,
    quiet: function () { return w === 0 && !drag && !kern.length && !flour.length && !puffs.length; },
    freeze: function () {  // a finished still for reduced motion
      amount = 0.8; a = 2.3; w = 0.9;
      fg.setTransform(1, 0, 0, 1, 0, 0); seed(Math.round(0.65 * NMAX));
      for (var i = 0; i < 150; i++) step(1 / 60, 0.25, false);
    },
    grab: function (ux, uy) {  // is the pointer on the wooden handle?
      var hx = cx + RH * Math.cos(a), hy = topY + K * RH * Math.sin(a);
      if (Math.abs(ux - hx) > 16 || uy > hy + 10 || uy < hy - 72) return false;
      gox = hx - ux; goy = hy - uy; drag = true; dragA = a; return true;
    },
    dragTo: function (ux, uy) { dragA = Math.atan2((uy + goy - topY) / K, ux + gox - cx); },
    drop: function () { drag = false; w = clamp(w, -2.4, 2.4); }
  };
}

/* ================================================================== SOOP */
function Soop() {
  var cx = 150, by = 184, A0 = 0.56, B0 = 0.83, AL = Math.asin(A0), D = 186, WB = 66, WF = 121, RC = 46, LIP = 8, HW = 40, SPL = 0.34, G = 1500;
  var s = 1, hm, floor, fg, tex, rest, restOx, restOy, rw, rh, wcache = {}, still, stillOk = false, pitch = 0, shadow, gAt, gSh, hAt, mote, U = [], N = 150;
  var grains = [], husk = [], motes, cyc = -1, wait = 0.6, drv = 0, strength = 0.9, launched = false, flying = 0,
    A = A0, lift = 0, r = rng(909);
  var TW = 2 * WF + 16, TP = 10, TH = D + LIP + 2 * TP;
  motes = makeMotes(13, r);

  (function outline() {  // the U of the rim, front-left round the back to front-right
    var pts = [], i, t, len = 0, acc;
    function add(u, v, nx, ny) { pts.push({ u: u, v: v, nx: nx, ny: ny }); }
    var sdx = WF - WB, sdy = D - RC, sl = Math.sqrt(sdx * sdx + sdy * sdy), snx = -sdy / sl, sny = -sdx / sl;
    for (i = 0; i <= 26; i++) { t = i / 26; add(lerp(-WF, -WB, t), lerp(D, RC, t), snx, sny); }
    for (i = 1; i <= 10; i++) { t = PI + PI / 2 * i / 10; add(-WB + RC + RC * Math.cos(t), RC + RC * Math.sin(t), Math.cos(t), Math.sin(t)); }
    for (i = 1; i <= 16; i++) { t = i / 16; add(lerp(-WB + RC, WB - RC, t), 0, 0, -1); }
    for (i = 1; i <= 10; i++) { t = PI * 1.5 + PI / 2 * i / 10; add(WB - RC + RC * Math.cos(t), RC + RC * Math.sin(t), Math.cos(t), Math.sin(t)); }
    for (i = 1; i <= 26; i++) { t = i / 26; add(lerp(WB, WF, t), lerp(RC, D, t), -snx, sny); }
    for (var pass = 0; pass < 14; pass++) {
      var cp = pts.map(function (q2) { return [q2.u, q2.v]; });
      for (i = 1; i < pts.length - 1; i++) { pts[i].u = (cp[i - 1][0] + 2 * cp[i][0] + cp[i + 1][0]) / 4; pts[i].v = (cp[i - 1][1] + 2 * cp[i][1] + cp[i + 1][1]) / 4; }
    }
    for (i = 0; i < pts.length; i++) {
      var pa = pts[Math.max(0, i - 1)], pb = pts[Math.min(pts.length - 1, i + 1)], tl = Math.hypot(pb.u - pa.u, pb.v - pa.v);
      pts[i].nx = (pb.v - pa.v) / tl; pts[i].ny = -(pb.u - pa.u) / tl;
    }
    for (i = 1; i < pts.length; i++) len += Math.hypot(pts[i].u - pts[i - 1].u, pts[i].v - pts[i - 1].v);
    for (i = 0, acc = 0; i < pts.length; i++) {
      if (i) acc += Math.hypot(pts[i].u - pts[i - 1].u, pts[i].v - pts[i - 1].v);
      var m = Math.min(acc / len, 1 - acc / len);
      pts[i].h = HW * (1 - Math.pow(1 - Math.min(1, m / 0.43), 1.55));
    }
    U = pts;
  })();
  var n = U.length, bx = new Float32Array(n), byy = new Float32Array(n), tx = new Float32Array(n), ty = new Float32Array(n);

  function floorPath(g) {
    g.beginPath(); g.moveTo(U[0].u, U[0].v);
    for (var i = 1; i < n; i++) g.lineTo(U[i].u, U[i].v);
    g.quadraticCurveTo(0, D + LIP * 2, U[0].u, U[0].v); g.closePath();
  }
  function lipPath(g) { g.beginPath(); g.moveTo(-WF, D); g.quadraticCurveTo(0, D + LIP * 2, WF, D); }
  function halfW(v) { return v < RC ? WB - RC + Math.sqrt(Math.max(0, RC * RC - (RC - v) * (RC - v))) : lerp(WB, WF, (v - RC) / (D - RC)); }

  function makeTex() {  // woven floor of the fan, flat (2/2 twill of split bamboo)
    var q = rng(31), c = cv(TW * s, TH * s), g = c.getContext('2d'), i, j, cell = 5.3, gr, x, y;
    g.setTransform(s, 0, 0, s, TW / 2 * s, TP * s);
    g.save(); floorPath(g); g.clip();
    g.fillStyle = '#8a6630'; g.fillRect(-TW / 2, -TP, TW, TH);
    var ni = Math.ceil(TW / cell / 2) + 1, nj = Math.ceil(TH / cell) + 1, wt = [], ft = [];
    for (i = -ni; i <= ni; i++) wt[i + ni] = 50 + q() * 12;
    for (j = 0; j <= nj; j++) ft[j] = 44 + q() * 12;
    for (j = 0; j <= nj; j++) for (i = -ni; i <= ni; i++) {
      x = i * cell; y = j * cell - 3;
      var over = ((i + j) % 4 + 4) % 4 < 2;
      if (over) {  // a strip running front to back lies on top here
        g.fillStyle = 'hsl(37,50%,' + wt[i + ni].toFixed(1) + '%)'; g.fillRect(x + 0.35, y - 0.2, cell - 0.7, cell + 0.4);
        g.fillStyle = 'rgba(255,238,196,.22)'; g.fillRect(x + 0.35, y - 0.2, 0.9, cell + 0.4);
        g.fillStyle = 'rgba(58,32,8,.3)'; g.fillRect(x + cell - 1.2, y - 0.2, 0.85, cell + 0.4);
      } else {  // a strip running side to side lies on top
        g.fillStyle = 'hsl(34,48%,' + ft[j].toFixed(1) + '%)'; g.fillRect(x - 0.2, y + 0.35, cell + 0.4, cell - 0.7);
        g.fillStyle = 'rgba(255,238,196,.2)'; g.fillRect(x - 0.2, y + 0.35, cell + 0.4, 0.9);
        g.fillStyle = 'rgba(58,32,8,.32)'; g.fillRect(x - 0.2, y + cell - 1.2, cell + 0.4, 0.85);
      }
    }
    for (j = 0; j <= nj; j++) for (i = -ni; i <= ni; i++) {  // where a strip dives under its neighbour
      x = i * cell; y = j * cell - 3;
      var o1 = ((i + j) % 4 + 4) % 4 < 2, o2 = ((i + j + 1) % 4 + 4) % 4 < 2;
      if (o1 !== o2) { g.fillStyle = 'rgba(48,26,6,.26)'; g.fillRect(x + cell - 0.7, y, 1.4, cell); g.fillRect(x, y + cell - 0.7, cell, 1.4); }
    }
    for (i = 0; i < 700; i++) { g.fillStyle = q() < 0.5 ? 'rgba(255,240,200,.07)' : 'rgba(50,28,8,.08)'; g.fillRect((q() - 0.5) * TW, q() * TH - TP, 0.6 + q() * 4, 0.5); }
    // light and shade across the floor
    softEllipse(g, -28, D * 0.72, 120, 90, '255,232,178', 0.2);
    gr = g.createLinearGradient(0, 0, 0, 70); gr.addColorStop(0, 'rgba(36,18,4,.5)'); gr.addColorStop(1, 'rgba(36,18,4,0)');
    g.fillStyle = gr; g.fillRect(-TW / 2, -TP, TW, 80);
    g.lineJoin = 'round';
    for (i = 0; i < 3; i++) {  // the crease where floor meets wall
      g.beginPath(); g.moveTo(U[0].u, U[0].v); for (j = 1; j < n; j++) g.lineTo(U[j].u, U[j].v);
      g.lineWidth = 30 - i * 11; g.strokeStyle = 'rgba(36,18,4,' + (0.09 + i * 0.05) + ')'; g.stroke();
    }
    g.restore();
    // the bound front lip
    g.lineCap = 'round';
    g.translate(0, 5); lipPath(g); g.lineWidth = 5; g.strokeStyle = '#3a2410'; g.stroke(); g.translate(0, -5);
    lipPath(g); g.lineWidth = 6; g.strokeStyle = '#5e3d18'; g.stroke();
    g.lineWidth = 3.6; g.strokeStyle = '#b98b48'; g.stroke();
    for (i = -20; i <= 20; i++) {
      x = i * 5.5; y = D + LIP * (1 - (x / WF) * (x / WF));
      g.beginPath(); g.moveTo(x - 1.2, y - 3); g.lineTo(x + 1.2, y + 3); g.lineWidth = 1.1; g.strokeStyle = 'rgba(238,212,156,.8)'; g.stroke();
    }
    return c;
  }

  /* Walls and rim are vector work, too dear to redo every frame of a toss. They are drawn once per 2 degrees of
     pitch into a small cache; a vertical stretch about the back edge then matches the exact pose. */
  function walls(g, a2, b2, ox, oy) {
    var i, p, oyy = by - oy, gr;
    g.setTransform(s, 0, 0, s, -ox * s, 0);
    for (i = 0; i < n; i++) {
      p = U[i];
      bx[i] = cx + p.u; byy[i] = oyy + p.v * a2;
      tx[i] = cx + p.u + p.nx * p.h * SPL; ty[i] = oyy + (p.v + p.ny * p.h * SPL) * a2 - p.h * b2;
    }
    g.beginPath(); g.moveTo(bx[0], byy[0]);
    for (i = 1; i < n; i++) g.lineTo(bx[i], byy[i]);
    for (i = n - 1; i >= 0; i--) g.lineTo(tx[i], ty[i]);
    g.closePath();
    gr = g.createLinearGradient(cx - WF - 12, 0, cx + WF + 12, 0);
    gr.addColorStop(0, '#6f4c20'); gr.addColorStop(0.2, '#8c6630'); gr.addColorStop(0.5, '#b38a48'); gr.addColorStop(0.82, '#d2aa64'); gr.addColorStop(1, '#c69b55');
    g.fillStyle = gr; g.fill();
    g.lineJoin = 'round'; g.lineCap = 'round';
    g.beginPath();  // upright stakes of the wall
    for (i = 1; i < n - 1; i += 2) { g.moveTo(bx[i], byy[i]); g.lineTo(tx[i], ty[i]); }
    g.lineWidth = 0.7; g.strokeStyle = 'rgba(52,28,8,.2)'; g.stroke();
    var f, k2;
    for (k2 = 0; k2 < 6; k2++) {  // strands woven round them
      f = 0.14 + k2 * 0.14; g.beginPath();
      for (i = 3; i < n - 3; i++) { var X = lerp(bx[i], tx[i], f), Y = lerp(byy[i], ty[i], f); if (i === 3) g.moveTo(X, Y); else g.lineTo(X, Y); }
      g.lineWidth = 1; g.strokeStyle = 'rgba(48,26,6,.3)'; g.stroke();
      g.beginPath();
      for (i = 3; i < n - 3; i++) { X = lerp(bx[i], tx[i], f - 0.08); Y = lerp(byy[i], ty[i], f - 0.08); if (i === 3) g.moveTo(X, Y); else g.lineTo(X, Y); }
      g.lineWidth = 0.8; g.strokeStyle = 'rgba(255,236,190,.2)'; g.stroke();
    }
    g.beginPath(); g.moveTo(bx[0], byy[0]); for (i = 1; i < n; i++) g.lineTo(bx[i], byy[i]);
    g.lineWidth = 2.2; g.strokeStyle = 'rgba(36,18,4,.3)'; g.stroke();
    // the cane-bound rim
    g.beginPath(); g.moveTo(tx[0], ty[0]); for (i = 1; i < n; i++) g.lineTo(tx[i], ty[i]);
    g.lineWidth = 6.2; g.strokeStyle = '#4f3214'; g.stroke();
    g.beginPath(); g.moveTo(tx[0], ty[0] - 0.7); for (i = 1; i < n; i++) g.lineTo(tx[i], ty[i] - 0.7);
    g.lineWidth = 3.9; g.strokeStyle = '#a8793d'; g.stroke();
    g.beginPath(); g.moveTo(tx[2], ty[2] - 1.7); for (i = 3; i < n - 2; i++) g.lineTo(tx[i], ty[i] - 1.7);
    g.lineWidth = 1.1; g.strokeStyle = 'rgba(255,230,176,.5)'; g.stroke();
    g.beginPath();
    for (i = 1; i < n - 1; i++) { g.moveTo(tx[i] - 1.5, ty[i] + 2.5); g.lineTo(tx[i] + 1.5, ty[i] - 2.9); }
    g.lineWidth = 1; g.strokeStyle = 'rgba(60,34,10,.5)'; g.stroke();
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
  function drawTray(g, pd, lf, ox, oy) {  // g at identity; pd = pitch in degrees, lf = lift
    var qi = Math.round(pd / 2), aq = Math.sin(AL - qi * 2 * PI / 180), a2 = Math.sin(AL - pd * PI / 180), c = wcache[qi], k = a2 / aq;
    if (!c) { c = wcache[qi] = cv(rw, rh); walls(c.getContext('2d'), aq, Math.cos(AL - qi * 2 * PI / 180), restOx, restOy); }
    g.setTransform(s, 0, 0, s * a2, (cx - ox) * s, (by - lf - oy) * s);
    g.drawImage(tex, -TW / 2, -TP, TW, TH);
    g.setTransform(1, 0, 0, k, (restOx - ox) * s, (by - lf - oy) * s - (by - restOy) * s * k);
    g.drawImage(c, 0, 0);
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  function heap() {  // a resting place in the heap of rice
    for (var k = 0; k < 8; k++) {
      var g1 = (r() + r() + r() - 1.5) / 1.5, g2 = (r() + r() + r() - 1.5) / 1.5;
      var v = D * (0.6 + g2 * 0.24), u = g1 * halfW(v) * 0.62;
      if (v > 18 && v < D - 20 && Math.abs(u) < halfW(v) - 13) return [u, v];
    }
    return [(r() - 0.5) * 60, D * 0.5];
  }

  function build(scale, pw, ph, small) {
    s = scale;
    var g, i, q = rng(64), p;
    tex = makeTex();
    restOx = Math.floor((cx - WF - 26) * s) / s; restOy = Math.floor((by - HW - 30) * s) / s;
    rw = Math.ceil((2 * WF + 54) * s); rh = Math.ceil(((D + LIP) * 0.62 + HW + 40) * s); wcache = {};
    rest = cv(rw, rh); drawTray(rest.getContext('2d'), 0, 0, restOx, restOy);
    still = cv(pw, ph); stillOk = false;
    shadow = cv(300 * s, 150 * s); g = shadow.getContext('2d'); g.setTransform(s, 0, 0, s, 0, 0);
    softEllipse(g, 150, 75, 142, 56, '18,7,2', 0.74);
    var L = 10.6, gc = Math.ceil(L * s) + 8;
    gAt = atlas(16, 4, gc, function (c2, v) {
      c2.scale(s, s);
      if (v === 0) { c2.shadowColor = 'rgba(44,22,4,.6)'; c2.shadowBlur = 1.6 * s; c2.shadowOffsetX = 0.7 * s; c2.shadowOffsetY = 1.2 * s; }
      riceGrain(c2, L, v < 2 ? 1 : v === 2 ? 0.76 : 0.52);
      c2.shadowColor = 'transparent';
    });
    gSh = softDot(5 * s, '36,18,4', 0.5);
    hm = cv(64 * s, 64 * s); g = hm.getContext('2d'); g.setTransform(s, 0, 0, s, 0, 0);  // body of the heap
    softEllipse(g, 33, 35, 30, 30, '66,38,10', 0.55); softEllipse(g, 31, 30, 25, 25, '255,248,232', 1);
    var hc = Math.ceil(9.4 * s) + 4;
    hAt = atlas(8, 3, hc, function (c2, v) {
      c2.scale(s, s);
      var l = 6 + v * 1.4, wd = 2.8 + v * 0.6;
      c2.beginPath(); c2.moveTo(-l / 2, 0.2); c2.quadraticCurveTo(-l * 0.1, -wd * 0.75, l / 2, -0.3); c2.quadraticCurveTo(l * 0.15, wd * 0.6, -l / 2, 0.2);
      c2.fillStyle = v === 1 ? 'rgba(244,220,160,.92)' : 'rgba(228,194,128,.9)'; c2.fill();
      c2.beginPath(); c2.moveTo(-l * 0.38, 0.1); c2.lineTo(l * 0.4, -0.15); c2.lineWidth = 0.4; c2.strokeStyle = 'rgba(120,80,30,.55)'; c2.stroke();
    });
    mote = softDot(Math.max(1.8, 1.8 * s), '255,232,190', 0.9);

    floor = cv(pw, ph); fg = floor.getContext('2d');
    bakeFloor(fg, s, 12);
    fg.setTransform(1, 0, 0, 1, 0, 0);
    for (i = 0; i < 26; i++) {  // chaff and a few stray grains already lying about
      p = [196 + q() * 100, 300 + q() * 70];
      if (q() < 0.2) blit(fg, gAt, 0, q() * PI, (20 + q() * 250) * s, (318 + q() * 50) * s);
      else { fg.globalAlpha = 0.5 + q() * 0.4; blit(fg, hAt, i % 3, q() * PI, p[0] * s, p[1] * s); fg.globalAlpha = 1; }
    }
    N = small ? 300 : 380;
    if (grains.length !== N) {
      grains = [];
      for (i = 0; i < N; i++) { p = heap(); grains.push({ u: p[0], v: p[1], ang: r() * PI, st: 0, t: 0, T: 1, u0: 0, f0: 0, z0: 0, u1: 0, v1: 0, hp: 0, spin: 0, tum: 0, tv: 0, a1: 0, du: 0 }); }
    }
  }

  function key(c, ks) {  // smooth interpolation through [time, value] keys
    for (var i = 1; i < ks.length; i++) if (c <= ks[i][0]) return lerp(ks[i - 1][1], ks[i][1], smooth((c - ks[i - 1][0]) / (ks[i][0] - ks[i - 1][0])));
    return ks[ks.length - 1][1];
  }
  var KP = [[0, 0], [0.22, -3.5], [0.4, 11.5], [0.66, -1.2], [0.98, 0]], KL = [[0, 0], [0.22, -5], [0.4, 17], [0.68, 2], [0.98, 0]];

  function step(dt, drive, resting) {
    var i, g, p;
    drv += (drive - drv) * Math.min(1, dt * 3.5);
    if (cyc < 0) {
      wait = Math.min(wait, lerp(1.9, 0.5, drv)) - dt;
      if (wait <= 0 && !resting) { cyc = 0; launched = false; strength = lerp(0.84, 1.12, drv); }
    }
    if (cyc >= 0) {
      cyc += dt;
      pitch = key(cyc, KP) * strength;
      A = Math.sin(AL - pitch * PI / 180); lift = key(cyc, KL) * strength;
      if (!launched && cyc >= 0.34) {
        launched = true;
        for (i = 0; i < N; i++) {
          g = grains[i];
          if (g.st !== 0 || r() > 0.9) continue;
          p = heap(); g.st = 2; g.t = -(r() * 0.06 + g.v / D * 0.05);
          g.T = (0.6 + r() * 0.36) * Math.sqrt(strength); g.hp = G * g.T * g.T / 8; g.du = (r() - 0.5) * 50;
          g.u1 = p[0]; g.v1 = p[1]; g.spin = (r() - 0.5) * 9; g.tv = 3 + r() * 7; g.tum = r() * TAU; g.a1 = r() * PI;
        }
        var nh = Math.round(lerp(9, 15, drv));
        for (i = 0; i < nh; i++) husk.push({ x: cx + (r() - 0.5) * 120, y: by + D * A0 * 0.5 - 24 - r() * 62, vx: 16 + r() * 26, vy: -(46 + r() * 64), ang: r() * PI, spin: (r() - 0.5) * 7, t: -(0.12 + r() * 0.42), ph: r() * TAU, v: (r() * 3) | 0, wind: 52 + r() * 46, land: r() < 0.22 ? 300 + r() * 80 : 999 });
      }
      if (cyc >= 0.98) { cyc = -1; wait = 9; A = A0; lift = 0; pitch = 0; }
    }
    flying = 0;
    for (i = 0; i < N; i++) {
      g = grains[i];
      if (g.st === 0) continue;
      g.t += dt;
      if (g.st === 2 && g.t >= 0) { g.st = 1; g.u0 = g.u; g.f0 = g.v; g.z0 = (lift + g.v * (A0 - A)) / B0; }
      if (g.st === 1) {
        if (g.t >= g.T) { g.st = 0; g.u = g.u1; g.v = g.v1; g.ang = g.a1; }
        else { g.ang += g.spin * dt; g.tum += g.tv * dt; }
      }
      if (g.st) flying++;
    }
    for (i = husk.length - 1; i >= 0; i--) {
      p = husk[i]; p.t += dt;
      if (p.t < 0) continue;
      p.vx += (p.wind - p.vx) * dt * 1.5; p.vy += (20 - p.vy) * dt * 1.25; p.ph += dt * 5;
      p.x += (p.vx + Math.sin(p.ph) * 9) * dt; p.y += (p.vy + Math.cos(p.ph * 0.8) * 7) * dt; p.ang += p.spin * dt;
      if (p.y > p.land && p.x < W - 8) { fg.setTransform(1, 0, 0, 1, 0, 0); fg.globalAlpha = 0.8; blit(fg, hAt, p.v, p.ang, p.x * s, p.y * s); fg.globalAlpha = 1; husk.splice(i, 1); stillOk = false; }
      else if (p.x > W + 8 || p.t > 6) husk.splice(i, 1);
    }
    stepMotes(motes, dt, 5);
  }

  function base(ctx) {  // floor, shadow, fan and the rice lying in it
    var i, g, sh = lift * 0.6, oy = (by - lift) * s;
    ctx.drawImage(floor, 0, 0);
    ctx.globalAlpha = 1 - clamp(lift, 0, 20) * 0.012;
    ctx.drawImage(shadow, (cx + 18 - 150 - sh * 0.5) * s, (by + D * A0 * 0.5 + 76 + sh * 0.5 - 75) * s, (300 + sh) * s, 150 * s);
    ctx.globalAlpha = 1;
    if (cyc < 0) ctx.drawImage(rest, restOx * s, restOy * s);
    else drawTray(ctx, pitch, lift, 0, 0);
    ctx.globalAlpha = clamp(1 - flying / N * 1.15, 0, 1);
    if (ctx.globalAlpha > 0) ctx.drawImage(hm, (cx - 70) * s, oy + (D * 0.6 * A - 34 * A / A0) * s, 140 * s, 68 * A / A0 * s);
    ctx.globalAlpha = 1;
    for (i = 0; i < N; i++) { g = grains[i]; if (g.st !== 1) blit(ctx, gAt, 0, g.ang, (cx + g.u) * s, oy + g.v * A * s); }
  }
  function draw(ctx) {
    var i, g, u, z;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (cyc < 0 && !flying) {  // between tosses the whole fan is one cached picture
      if (!stillOk) { base(still.getContext('2d')); stillOk = true; }
      ctx.drawImage(still, 0, 0);
    } else { stillOk = false; base(ctx); }
    var sw = gSh.width;
    for (i = 0; i < N; i++) {  // shadows of the rice in the air, then the rice itself
      g = grains[i];
      if (g.st !== 1) continue;
      u = g.t / g.T; z = g.z0 * (1 - u) + 4 * g.hp * u * (1 - u);
      g.sx = (cx + lerp(g.u0, g.u1, u) + Math.sin(PI * u) * (7 + g.du)) * s; g.sy = (by + lerp(g.f0, g.v1, u) * A0) * s; g.sz = z;
      if (z > 4) { ctx.globalAlpha = 0.5 * (1 - Math.min(1, z / 130)); ctx.drawImage(gSh, g.sx - sw / 2, g.sy - sw / 4, sw, sw / 2); }
    }
    ctx.globalAlpha = 1;
    for (i = 0; i < N; i++) {
      g = grains[i];
      if (g.st !== 1) continue;
      var c2 = Math.abs(Math.cos(g.tum));
      blit(ctx, gAt, c2 > 0.75 ? 1 : c2 > 0.4 ? 2 : 3, g.ang, g.sx, g.sy - g.sz * B0 * s);
    }
    for (i = 0; i < husk.length; i++) {
      g = husk[i];
      if (g.t < 0) continue;
      ctx.globalAlpha = Math.min(1, g.t * 5) * (g.x > W - 40 ? Math.max(0, (W + 6 - g.x) / 46) : 1);
      blit(ctx, hAt, g.v, g.ang, g.x * s, g.y * s);
    }
    ctx.globalAlpha = 1;
    drawMotes(ctx, motes, mote, s);
  }

  return {
    build: build, step: step, draw: draw,
    quiet: function () { return cyc < 0 && !flying && !husk.length; },
    freeze: function () { wait = 0; for (var i = 0; i < 49; i++) step(1 / 60, 0.3, false); cyc = -1; A = A0; lift = 0; pitch = 0; for (i = 0; i < 4; i++) stepHusk(); },
    grab: function () { return false; }
  };
  function stepHusk() { for (var i = 0; i < husk.length; i++) { var p = husk[i]; if (p.t < 0) p.t = 0.3; p.x += 26 + i * 7; p.y -= 8; } }
}

/* ================================================================= mount */
var BAG = '<svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>';
var ARROW = '<svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';

function mount(root, opts) {
  opts = opts || {};
  var lang = STRINGS[opts.lang] ? opts.lang : 'en';
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var forced = typeof opts.reducedMotion === 'boolean';
  var reduced = forced ? opts.reducedMotion : !!(mq && mq.matches);
  var offs = [], timers = [], texts = [], dead = false, raf = 0, last = 0, inView = false, awakeUntil = 0;
  var scenes = [Chakki(), Soop()], keys = ['atta', 'rice'], cans = [], ctxs = [], tools = [], figs = [], pxw = [0, 0], ready = [false, false];
  var held = [false, false], hover = [false, false], burst = [0, 0], downAt = [0, 0], dragging = false, pack = [null, null], orderTxt = [];
  function orderLabel(i) {  // once a pack is picked the button names it: "Order 5 kg Atta"
    var S = STRINGS[lang];
    orderTxt[i].textContent = pack[i] ? S.orderKg.replace('{n}', pack[i]).replace('{short}', S[keys[i] + 'Short']) : S.order;
  }

  function on(t, ev, fn, o) { t.addEventListener(ev, fn, o); offs.push(function () { t.removeEventListener(ev, fn, o); }); }
  function el(tag, cls, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; }
  function txt(node, key2, attr) { texts.push([node, key2, attr]); return node; }

  /* ---- markup: real DOM text, the canvases are decoration ---- */
  root.classList.add('sg-root');
  var wrap = el('div', 'sg-wrap', root), head = el('header', 'sg-head', wrap);
  txt(el('p', 'sg-eyebrow', head), 'eyebrow');
  var h2 = el('h2', 'sg-title', head);
  txt(el('span', '', h2), 't1'); h2.appendChild(document.createTextNode(' '));
  txt(el('em', 'sg-amp', h2), 'tAnd'); h2.appendChild(document.createTextNode(' '));
  txt(el('span', '', h2), 't2');
  txt(el('p', 'sg-lead', head), 'lead');
  var grid = el('div', 'sg-grid', wrap);

  keys.forEach(function (k, i) {
    var item = el('article', 'sg-item sg-item--' + k, grid);
    var fig = el('div', 'sg-fig', item); figs[i] = fig;
    el('span', 'sg-arch', fig).setAttribute('aria-hidden', 'true');
    var niche = el('div', 'sg-niche', fig);
    var c = el('canvas', 'sg-canvas', niche); c.setAttribute('aria-hidden', 'true'); cans[i] = c; ctxs[i] = c.getContext('2d');
    var tool = el('button', 'sg-tool', fig); tool.type = 'button'; tools[i] = tool;
    txt(tool, k + 'Aria', 'aria-label');
    var hint = el('span', 'sg-hint', tool); hint.setAttribute('aria-hidden', 'true');
    el('span', 'sg-hint-dot', hint); txt(el('span', 'sg-hint-text', hint), k + 'Hint');

    var info = el('div', 'sg-info', item);
    txt(el('p', 'sg-sub', info), k + 'Sub');
    var nameId = 'sg-name-' + k + '-' + Math.random().toString(36).slice(2, 7);
    var name = txt(el('h3', 'sg-name', info), k + 'Name'); name.id = nameId;
    item.setAttribute('aria-labelledby', nameId);
    txt(el('p', 'sg-line', info), k + 'Line');
    var packs = el('div', 'sg-packs', info); packs.setAttribute('role', 'group');
    var pl = txt(el('span', 'sg-packs-label', packs), 'packs'); pl.id = nameId + '-p'; packs.setAttribute('aria-labelledby', pl.id);
    var chips = el('span', 'sg-chips', packs);
    PACKS.forEach(function (nkg) {
      var b = el('button', 'sg-chip', chips); b.type = 'button'; b.textContent = String(nkg);
      b.setAttribute('aria-pressed', 'false'); b.setAttribute('data-kg', nkg);
      texts.push([b, 'packOne', 'aria-label', nkg]);
      on(b, 'click', function () {
        var was = pack[i] === nkg; pack[i] = was ? null : nkg;
        Array.prototype.forEach.call(chips.children, function (x) { x.setAttribute('aria-pressed', String(!was && x === b)); });
        orderLabel(i);
      });
    });
    var acts = el('div', 'sg-actions', info);
    var order = el('button', 'sg-order', acts); order.type = 'button'; order.innerHTML = BAG;
    orderTxt[i] = el('span', '', order);
    txt(el('span', 'sg-sr', order), k + 'Name');
    on(order, 'click', function () {
      if (typeof opts.onOrder === 'function') opts.onOrder(k, pack[i] || undefined);
    });
    var det = el('a', 'sg-details', acts); det.href = '/products#' + k;
    txt(el('span', '', det), 'details'); txt(el('span', 'sg-sr', det), k + 'Name');
    det.insertAdjacentHTML('beforeend', ARROW);

    /* ---- working the tool: press and hold, hover, or focus + Space ---- */
    function press(now) { held[i] = true; downAt[i] = now; wake(); tool.classList.add('sg-is-held'); }
    function release() {
      if (!held[i]) return;
      held[i] = false; burst[i] = Math.max(burst[i], downAt[i] + BURST_MS); tool.classList.remove('sg-is-held');
      if (dragging && i === 0) { dragging = false; scenes[0].drop(); tool.classList.remove('sg-is-drag'); }
      wake();
    }
    function units(e) { var b = tool.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * H]; }
    on(tool, 'pointerdown', function (e) {
      if (reduced || (e.pointerType === 'mouse' && e.button !== 0)) return;
      press(performance.now());
      if (e.pointerType === 'mouse') {
        try { tool.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ }
        var p = units(e);
        if (i === 0 && ready[0] && scenes[0].grab(p[0], p[1])) { dragging = true; tool.classList.add('sg-is-drag'); }
      }
    });
    on(tool, 'pointermove', function (e) {
      if (e.pointerType !== 'mouse' || reduced) return;
      if (!hover[i]) { hover[i] = true; wake(); }
      if (i === 0 && dragging) { var p = units(e); scenes[0].dragTo(p[0], p[1]); }
    });
    on(tool, 'pointerup', release);
    on(tool, 'pointercancel', function () { downAt[i] = -1e9; release(); });
    on(tool, 'lostpointercapture', release);
    on(tool, 'pointerleave', function (e) { hover[i] = false; if (e.pointerType !== 'mouse' || !dragging) release(); });
    on(tool, 'keydown', function (e) {
      if (e.key === ' ' || e.key === 'Spacebar' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat && !reduced) press(performance.now()); }
    });
    on(tool, 'keyup', function (e) { if (e.key === ' ' || e.key === 'Spacebar' || e.key === 'Enter') release(); });
    on(tool, 'blur', release);
    on(tool, 'focus', wake);
    on(tool, 'contextmenu', function (e) { e.preventDefault(); });
  });

  function applyLang() {
    var S = STRINGS[lang];
    root.setAttribute('lang', lang);
    texts.forEach(function (t) {
      var v = S[t[1]]; if (t[3] != null) v = v.replace('{n}', t[3]);
      if (t[2]) t[0].setAttribute(t[2], v); else t[0].textContent = (t[0].className === 'sg-sr' ? ': ' : '') + v;
    });
    orderLabel(0); orderLabel(1);
  }

  /* ---- canvas sizing and building ---- */
  function size() {
    if (dead) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2), i, cw, pw, ph;
    for (i = 0; i < 2; i++) {
      cw = cans[i].clientWidth; if (!cw) continue;
      pw = Math.round(cw * dpr); ph = Math.round(pw * H / W);
      if (pw === pxw[i]) continue;
      pxw[i] = pw; cans[i].width = pw; cans[i].height = ph;
      scenes[i].build(pw / W, pw, ph, cw < 250);
      if (reduced) scenes[i].freeze();
      ready[i] = true;
      scenes[i].draw(ctxs[i]);
      if (i === 0) { later(size, 0); return; }  // the second scene in its own task
    }
    kick();
  }
  function later(fn, ms) { var id = setTimeout(function () { timers.splice(timers.indexOf(id), 1); fn(); }, ms); timers.push(id); }

  /* ---- the loop: runs only while on screen, tab visible, and something is moving ---- */
  function wake() { awakeUntil = performance.now() + AWAKE_MS; kick(); }
  function kick() {
    if (raf || dead || reduced || !inView || document.hidden || !(ready[0] && ready[1])) return;
    last = performance.now(); raf = requestAnimationFrame(frame);
  }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function frame(now) {
    raf = 0;
    var dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)), i, drive, any = false, quiet = true;
    last = now;
    for (i = 0; i < 2; i++) if (held[i] || hover[i] || now < burst[i]) any = true;
    if (any) awakeUntil = now + AWAKE_MS;
    var resting = now > awakeUntil;
    for (i = 0; i < 2; i++) {
      drive = (held[i] || now < burst[i]) ? 1 : hover[i] ? 0.4 : 0;
      scenes[i].step(dt, drive, resting);
      scenes[i].draw(ctxs[i]);
      if (!scenes[i].quiet()) quiet = false;
    }
    if (!(resting && quiet)) raf = requestAnimationFrame(frame);
  }

  var io = null, ro = null, rsT = 0;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(function (en) {
      inView = en[en.length - 1].isIntersecting;
      if (inView) wake(); else stop();
    }, { threshold: [0.02, 0.35, 0.7] });
    io.observe(root);
  } else { inView = true; }
  on(document, 'visibilitychange', function () { if (document.hidden) stop(); else if (inView) wake(); });
  function resized() { clearTimeout(rsT); rsT = setTimeout(size, 160); }
  if ('ResizeObserver' in window) { ro = new ResizeObserver(resized); ro.observe(grid); } else on(window, 'resize', resized);
  function setReduced(v) {
    reduced = v; root.classList.toggle('sg-reduced', v); stop();
    pxw = [0, 0]; ready = [false, false]; scenes = [Chakki(), Soop()]; size(); if (!v) wake();
  }
  if (mq && !forced) {
    var mqFn = function (e) { setReduced(e.matches); };
    if (mq.addEventListener) { mq.addEventListener('change', mqFn); offs.push(function () { mq.removeEventListener('change', mqFn); }); }
    else if (mq.addListener) { mq.addListener(mqFn); offs.push(function () { mq.removeListener(mqFn); }); }
  }

  root.classList.toggle('sg-reduced', reduced);
  applyLang();
  awakeUntil = performance.now() + AWAKE_MS;
  later(size, 30);

  return {
    setLang: function (l) { if (STRINGS[l] && !dead) { lang = l; applyLang(); } },
    destroy: function () {
      if (dead) return; dead = true;
      stop(); clearTimeout(rsT); timers.forEach(clearTimeout); timers = [];
      if (io) io.disconnect(); if (ro) ro.disconnect();
      offs.forEach(function (f) { f(); }); offs = [];
      if (wrap.parentNode === root) root.removeChild(wrap);
      root.classList.remove('sg-root', 'sg-reduced'); root.removeAttribute('lang');
      scenes = []; cans = []; ctxs = []; texts = [];
    }
  };
}

export { mount, STRINGS };

