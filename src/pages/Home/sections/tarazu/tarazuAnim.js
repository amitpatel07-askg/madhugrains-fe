/*
 * "Tarazu", the brass balance on the home page: the visitor picks a 1, 5, 10 or 25 kg brass weight and
 * watches atta or rice being weighed against it. Plain JavaScript on two canvases, no dependencies.
 *
 *   const a = mount(sectionElement, { lang: 'en' | 'hi', images: { atta, rice }, onOrder(product, kg) {} });
 *   a.setLang('hi');
 *   a.destroy();
 *
 * It stops drawing when it is off-screen, when the tab is hidden and when nothing moves, and shows a finished
 * still for visitors who prefer reduced motion. Loaded on demand by GrainBalance.jsx.
 */

/* Every user-visible string lives here. */
var STRINGS = {
  en: {
    eyebrow: 'The brass balance',
    title: ['Weigh your ', 'own pack', ''],
    lead: 'Tap a brass weight and watch the other pan fill until the scale sits level.',
    prodGroup: 'Choose a product',
    wtGroup: 'Choose a weight',
    atta: { name: 'Chakki Atta', short: 'Atta', line: 'Stone-ground wheat flour that makes soft rotis.' },
    rice: { name: 'Premium Rice', short: 'Rice', line: 'Long-grain rice for your everyday meals.' },
    kg: '{n} kg',
    weigh: 'Weigh {n} kg',
    idle: 'Tap a weight to begin',
    weighing: 'Weighing {n} kg…',
    done: '{n} kg on the scale',
    packs: 'Packs: 1 kg, 5 kg, 10 kg and 25 kg',
    order: 'Order now',
    orderKg: 'Order {n} kg {short}',
    details: 'Details',
    detailsOf: '{name} details',
    origin: 'From our family farms, Bainganiya, Madhya Pradesh'
  },
  hi: {
    eyebrow: 'पीतल का तराज़ू',
    title: ['अपना पैक ', 'ख़ुद तौलिए', ''],
    lead: 'कोई भी बाट चुनिए और देखिए, दूसरा पलड़ा तब तक भरता है जब तक तराज़ू बराबर न हो जाए।',
    prodGroup: 'क्या तौलना है, चुनिए',
    wtGroup: 'बाट चुनिए',
    atta: { name: 'चक्की आटा', short: 'आटा', line: 'चक्की पर पिसा गेहूं का आटा, जिससे रोटियां नरम बनती हैं।' },
    rice: { name: 'प्रीमियम चावल', short: 'चावल', line: 'लंबे दाने वाला चावल, रोज़ के खाने के लिए।' },
    kg: '{n} किलो',
    weigh: '{n} किलो तौलिए',
    idle: 'शुरू करने के लिए कोई बाट दबाइए',
    weighing: '{n} किलो तुल रहा है…',
    done: 'तराज़ू पर {n} किलो',
    packs: 'पैक: 1, 5, 10 और 25 किलो',
    order: 'ऑर्डर करें',
    orderKg: '{n} किलो {short} ऑर्डर करें',
    details: 'विवरण',
    detailsOf: '{name} का विवरण',
    origin: 'हमारे परिवार के खेतों से, बैंगनिया, मध्य प्रदेश'
  }
};

var PRODS = ['atta', 'rice'], KGS = [1, 5, 10, 25];
var TAU = Math.PI * 2;

/* ---- Scene geometry, in design units: the scene is 360 units wide and 432 tall. ---- */
var DW = 360, DH = 432;
var PVX = 180, PVY = 82;                 // knife-edge pivot
var LB = 108, EYE = 5;                   // beam half-length; the hanging eye sits this far below the beam axis
var CH = 118;                            // from the eye down to the centre of the pan rim
var RP = 48, DEPTH = 9, RIN = 43;        // pan rim radius, dish depth, usable inner radius
var KE = 0.15, RY = RP * KE;             // everything round is seen slightly from above
var THMAX = 0.148;                       // the beam stops at about 8.5 degrees
var BACK = 300, ROW = 362, FRONT = 390;  // counter: back edge, the row of weights, front edge
var WR = [16, 22, 27, 33];               // body radius of the four weights
var SEATX = [44, 124, 210, 302];         // where they stand on the counter
var BTNX = [6, 84, 166, 254, 354];       // edges of the four tap targets
var SRCX = PVX + LB + 8, SRCY = 34;      // where the pour enters the picture
var GRAV = 1500, HSTEP = 1 / 120;
var NC = RIN * 2;                        // columns of the heap height-field (one unit each)
var HOX = RIN + 8, HTOP = CH - 50, HH = 68;   // box of the heap canvas, in pan space
var LIM_RICE = 0.56, LIM_FLOUR = 0.8;    // natural slopes (tan of the angle of repose)

var BRASS = [0, '#5f430d', 0.07, '#9a741d', 0.2, '#dcb654', 0.285, '#fff3c2', 0.33, '#f2d57c', 0.5, '#c99d31',
  0.72, '#93701b', 0.88, '#6a4b0f', 0.955, '#a8842f', 1, '#6f5113'];
var WOOD = [0, '#1c100b', 0.12, '#3e2620', 0.3, '#6d4a3a', 0.36, '#8a6149', 0.45, '#5d4037', 0.75, '#3a231c',
  0.93, '#24140f', 0.97, '#4a3026', 1, '#22130e'];

/* Lathe profiles: [height, radius, curve]. The curve says how the radius gets there from the previous point:
   s = smooth, o = quarter-round out, i = quarter-round in, none = straight. Two points at one height make a step. */
var STAND = [
  [-11, 0], [-11, 3.4], [-9.5, 6.6, 'o'], [9, 6.6],
  [9, 8.6], [11.5, 8.6], [15.5, 3.4, 'i'], [94, 4.3], [94, 6.4], [97, 6.4], [97, 4.6],
  [150, 10.8, 's'], [178, 5, 's'], [178, 7.8], [181.5, 7.8], [181.5, 5.4], [184, 5.4], [208, 21.5, 'i'],
  [208, 23.5], [212.5, 23.5], [214, 22.5],
  [214, 39.5], [216.5, 41, 'o'], [222, 41], [223, 39.6], [224.5, 39.6], [226, 42, 'o'], [231, 42], [234, 40.5]
];
var WPROF = [   // in units of the body radius
  [0, 0], [0.11, 0.27, 'o'], [0.2, 0.3, 's'], [0.33, 0.19, 's'], [0.42, 0.19], [0.46, 0.3, 'i'], [0.5, 0.3],
  [0.5, 0.52], [0.72, 0.93, 'o'], [0.8, 0.935], [0.805, 0.91], [0.83, 0.91], [0.835, 0.94],
  [1.67, 0.995], [1.675, 0.965], [1.7, 0.965], [1.705, 1], [1.75, 1], [1.8, 0.96, 'i']
];

/* How much has been poured after the fraction x of the pouring time: quick start, long careful tail. */
var CUM = (function () {
  var a = [0], t = 0, i, x;
  for (i = 0; i < 200; i++) { x = (i + 0.5) / 200; t += Math.min(1, x / 0.07) * Math.pow(1 - x, 0.8); a.push(t); }
  for (i = 0; i <= 200; i++) a[i] /= t;
  return a;
})();
function poured(x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  var f = x * 200, i = f | 0;
  return CUM[i] + (CUM[i + 1] - CUM[i]) * (f - i);
}

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function rnd(a, b) { return a + Math.random() * (b - a); }
function fmt(s, o) { return s.replace(/\{(\w+)\}/g, function (m, k) { return o[k]; }); }
function rng(seed) {   // small seeded generator, so the drawn textures are the same on every build
  return function () {
    seed = (seed + 0x6D2B79F5) | 0;
    var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function h(tag, cls, parent, txt) {
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  if (txt != null) e.textContent = txt;
  if (parent) parent.appendChild(e);
  return e;
}
function icon(d, parent) {
  var s = h('span', 'sg-ico', parent);
  s.setAttribute('aria-hidden', 'true');
  s.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
  return s;
}
var I_BAG = '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>';
var I_ARROW = '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>';
var I_BOX = '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>';
var I_PIN = '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>';

function mount(host, opts) {
  opts = opts || {};
  var lang = STRINGS[opts.lang] ? opts.lang : 'en';
  var reduced = opts.reducedMotion != null ? !!opts.reducedMotion
    : !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var dead = false, timers = [], offs = [];

  function on(t, ev, fn) { t.addEventListener(ev, fn); offs.push(function () { t.removeEventListener(ev, fn); }); }
  function later(fn, ms) {
    var id = setTimeout(function () {
      timers.splice(timers.indexOf(id), 1);
      if (!dead) fn();
    }, ms);
    timers.push(id);
  }

  /* ------------------------------------------------------------------ markup */
  var root = h('div', 'sg-root' + (reduced ? ' sg-reduced' : ''), host);
  var wrap = h('div', 'sg-wrap', root);
  var head = h('div', 'sg-head', wrap);
  var eEyebrow = h('span', 'sg-eyebrow', head);
  var eTitle = h('h2', 'sg-title', head);
  eTitle.id = opts.titleId || 'sg-title';
  var eT1 = document.createTextNode(''), eT2 = h('em'), eT3 = document.createTextNode('');
  eTitle.appendChild(eT1); eTitle.appendChild(eT2); eTitle.appendChild(eT3);
  var eLead = h('p', 'sg-lead', head);

  var sw = h('div', 'sg-switch', wrap);
  sw.setAttribute('role', 'group');
  h('span', 'sg-switch-thumb', sw).setAttribute('aria-hidden', 'true');
  var tabs = PRODS.map(function (p) {
    var b = h('button', 'sg-tab', sw);
    b.type = 'button';
    on(b, 'click', function () { setProd(p); });
    return b;
  });

  var stage = h('div', 'sg-stage', wrap);
  h('span', 'sg-outline', stage).setAttribute('aria-hidden', 'true');
  var scene = h('div', 'sg-scene', h('div', 'sg-arch', stage));
  var bgC = h('canvas', 'sg-cv', scene), fgC = h('canvas', 'sg-cv', scene);
  bgC.setAttribute('aria-hidden', 'true');
  fgC.setAttribute('aria-hidden', 'true');
  var tray = h('div', 'sg-weights', scene);
  tray.setAttribute('role', 'group');
  var wBtns = KGS.map(function (kg, i) {
    var b = h('button', 'sg-wt', tray);
    b.type = 'button';
    b.style.left = (BTNX[i] / DW * 100) + '%';
    b.style.width = ((BTNX[i + 1] - BTNX[i]) / DW * 100) + '%';
    b.lab = h('span', 'sg-wt-label', b);
    b.lab.style.left = ((SEATX[i] - BTNX[i]) / (BTNX[i + 1] - BTNX[i]) * 100) + '%';
    on(b, 'click', function () { select(kg, true); });
    on(b, 'pointerenter', function (e) { if (e.pointerType === 'mouse') { wts[i].hover = 1; wake(); } });
    on(b, 'pointerleave', function () { wts[i].hover = 0; wake(); });
    on(b, 'focus', function () { wts[i].hover = 1; wake(); });
    on(b, 'blur', function () { wts[i].hover = 0; wake(); });
    return b;
  });

  var card = h('div', 'sg-card', wrap);
  var cardTop = h('div', 'sg-card-top', card);
  var photo = h('span', 'sg-photo', cardTop);
  photo.setAttribute('aria-hidden', 'true');
  var imgs = PRODS.map(function (p) {
    var im = h('img', 'sg-photo-img', photo);
    im.alt = ''; im.width = 84; im.height = 84; im.decoding = 'async';
    im.src = (opts.images && opts.images[p]) || '';
    return im;
  });
  var cardTxt = h('div', 'sg-card-txt', cardTop);
  var eStatus = h('p', 'sg-status', cardTxt);
  eStatus.setAttribute('role', 'status');
  var eName = h('h3', 'sg-name', cardTxt);
  var eLine = h('p', 'sg-line', cardTxt);
  var ePacks = h('p', 'sg-packs', card);
  icon(I_BOX, ePacks);
  var ePacksT = h('span', '', ePacks);
  var actions = h('div', 'sg-actions', card);
  var bOrder = h('button', 'sg-order', actions);
  bOrder.type = 'button';
  icon(I_BAG, bOrder);
  var eOrderT = h('span', '', bOrder);
  var aDetails = h('a', 'sg-details', actions);
  var eDetailsT = h('span', '', aDetails);
  icon(I_ARROW, aDetails);
  var eOrigin = h('p', 'sg-origin', wrap);
  icon(I_PIN, eOrigin);
  var eOriginT = h('span', '', eOrigin);

  on(bOrder, 'click', function () {
    if (typeof opts.onOrder === 'function') opts.onOrder(prod, sel || undefined);
  });

  /* ------------------------------------------------------------------ state */
  var bg = bgC.getContext('2d'), fg = fgC.getContext('2d');
  var cssW = 0, dpr = 1, PX = 1, W = 0, H = 0, sp = null;
  var heapC = document.createElement('canvas'), heapG = heapC.getContext('2d');
  var hf = new Float32Array(NC), tmp = new Float32Array(NC), stamps = [];

  var prod = 'atta', sel = 0, ref = 1, phase = 0;   // phase: 0 nothing chosen, 1 weighing, 2 weighed
  var th = 0, om = 0, phL = 0, omL = 0, phR = 0, omR = 0, rest = 1, clock = 0, accum = 0;
  var thD = 0, phLD = 0, phRD = 0, elx = 0, ely = 0, erx = 0, ery = 0;
  var wts = KGS.map(function (kg, i) {   // st: 0 on the counter, 1 on its way to the pan, 2 on the pan, 3 on its way back
    return { kg: kg, i: i, R: WR[i], st: 0, x: SEATX[i], y: ROW, x0: 0, y0: 0, t: 0, dur: 1, q: 0, lift: 0, hover: 0, hint: -1 };
  });
  var heap = { st: 0, prod: 'atta', mass: 0, fade: 1 };   // st: 0 empty, 1 filling, 2 full, 3 being cleared
  var pour = { on: false, t: 0, dur: 1, M: 0, frac: 0, acc: 0, N: 0, area: 0, hit: false, prev: false };
  var grains = [], flour = [], dust = [], kill = 0, want = false, wait = 0, puffT = 0, dirty = false;
  var touched = false, demoed = false, demoRun = false;
  var visible = !('IntersectionObserver' in window), raf = 0, tick = 0, last = 0, frozen = false;

  /* ------------------------------------------------------------------ drawing helpers */
  function spr(w, hh, ox, oy) {   // a sprite canvas; its context draws in units with the origin at (ox, oy)
    var c = document.createElement('canvas');
    c.width = Math.ceil(w * PX) + 2; c.height = Math.ceil(hh * PX) + 2;
    var o = { c: c, g: c.getContext('2d'), ox: Math.round(ox * PX) + 1, oy: Math.round(oy * PX) + 1 };
    o.g.setTransform(PX, 0, 0, PX, o.ox, o.oy);
    return o;
  }
  function gradH(g, x0, x1, stops) {
    var lg = g.createLinearGradient(x0, 0, x1, 0), i;
    for (i = 0; i < stops.length; i += 2) lg.addColorStop(stops[i], stops[i + 1]);
    return lg;
  }
  function gradV(g, y0, y1, stops) {
    var lg = g.createLinearGradient(0, y0, 0, y1), i;
    for (i = 0; i < stops.length; i += 2) lg.addColorStop(stops[i], stops[i + 1]);
    return lg;
  }
  function blit(g, s, x, y, rot) {
    if (rot) {
      var c = Math.cos(rot), sn = Math.sin(rot);
      g.setTransform(c, sn, -sn, c, x * PX, y * PX);
      g.drawImage(s.c, -s.ox, -s.oy);
      g.setTransform(1, 0, 0, 1, 0, 0);
    } else g.drawImage(s.c, x * PX - s.ox, y * PX - s.oy);
  }
  function soft(g, x, y, rx, ry, a) {   // a soft elliptical shadow
    if (a <= 0.01) return;
    g.globalAlpha = a;
    g.drawImage(sp.sh, (x - rx) * PX, (y - ry) * PX, 2 * rx * PX, 2 * ry * PX);
    g.globalAlpha = 1;
  }

  /* A turned solid, drawn ring by ring from the bottom up. Each ring is an ellipse filled with the metal's
     left-to-right ramp, so the highlight follows the form; rings that face up catch light, overhangs shade. */
  function lathe(g, prof, cx, y0, mat) {
    var top = prof[0][0], n = Math.round((prof[prof.length - 1][0] - top) * PX);
    var R = new Float32Array(n + 1), i, j, s = 0, y, a, b, t, r, d, occ, lim = Math.ceil(5 * PX);
    for (i = 0; i <= n; i++) {
      y = top + i / PX;
      while (s < prof.length - 2 && y >= prof[s + 1][0]) s++;
      a = prof[s]; b = prof[s + 1];
      t = b[0] > a[0] ? clamp((y - a[0]) / (b[0] - a[0]), 0, 1) : 1;
      if (b[2] === 's') t = t * t * (3 - 2 * t);
      else if (b[2] === 'o') t = Math.sqrt(1 - (1 - t) * (1 - t));
      else if (b[2] === 'i') t = 1 - Math.sqrt(1 - t * t);
      R[i] = (a[1] + (b[1] - a[1]) * t) * PX;
    }
    for (i = n; i >= 0; i--) {
      r = R[i];
      if (r < 0.4) continue;
      g.setTransform(r, 0, 0, r * KE, cx, y0 + top * PX + i);
      g.beginPath(); g.arc(0, 0, 1, 0, TAU);
      g.fillStyle = mat(top + i / PX); g.fill();
      d = i > 0 ? r - R[i - 1] : 0;
      occ = 0;
      for (j = 1; j <= lim && i - j >= 0; j++) occ = Math.max(occ, (R[i - j] - r) * (1 - j / (lim + 1)));
      if (d > 0.04) { g.fillStyle = 'rgba(255,244,205,' + clamp(d * 0.42, 0, 0.5).toFixed(3) + ')'; g.fill(); }
      t = (d < 0 ? -d * 0.5 : 0) + occ * 0.1 / PX;
      if (t > 0.02) { g.fillStyle = 'rgba(38,22,2,' + clamp(t, 0, 0.55).toFixed(3) + ')'; g.fill(); }
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
  function glint(g, x, y, r, a) {
    var rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, 'rgba(255,255,255,' + (a || 0.95) + ')'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  function ball(g, x, y, r) {
    var rg = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r);
    rg.addColorStop(0, '#fff6d0'); rg.addColorStop(0.3, '#e5c060'); rg.addColorStop(0.75, '#a37a1c'); rg.addColorStop(1, '#5f430d');
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  function ring(g, x, y, r, w) {
    g.beginPath(); g.arc(x, y, r, 0, TAU);
    g.strokeStyle = '#5c400c'; g.lineWidth = w; g.stroke();
    g.strokeStyle = '#dcb654'; g.lineWidth = w * 0.6; g.stroke();
    g.beginPath(); g.arc(x, y, r, Math.PI * 1.05, Math.PI * 1.6);
    g.strokeStyle = 'rgba(255,246,208,.9)'; g.lineWidth = w * 0.3; g.stroke();
  }
  function chain(g, x0, y0, x1, y1) {   // long link, round link, long link ...
    g.save();
    g.lineCap = 'round';
    g.setLineDash([2.9, 1.7, 0.01, 1.7]);
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1);
    g.strokeStyle = '#553a0a'; g.lineWidth = 1.75; g.stroke();
    g.strokeStyle = '#d5ae4e'; g.lineWidth = 1; g.stroke();
    g.beginPath(); g.moveTo(x0 - 0.25, y0 - 0.2); g.lineTo(x1 - 0.25, y1 - 0.2);
    g.strokeStyle = 'rgba(255,246,208,.85)'; g.lineWidth = 0.4; g.stroke();
    g.restore();
  }
  function engrave(g, txt, x, y, size) {   // cut into the metal: dark upper-left edge, light lower-right edge
    var d = Math.max(0.3, size * 0.04);
    g.font = '700 ' + size + 'px "Playfair Display", Georgia, "Times New Roman", serif';
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.fillStyle = 'rgba(255,245,200,.85)'; g.fillText(txt, x + d, y + d);
    g.fillStyle = 'rgba(46,28,2,.9)'; g.fillText(txt, x - d * 0.6, y - d * 0.6);
    g.fillStyle = '#6f5112'; g.fillText(txt, x, y);
  }
  function shadowOf(s, blur, alpha) {   // a blurred silhouette of a sprite
    var m = Math.ceil(blur * PX * 2.6), c = document.createElement('canvas'), g;
    c.width = s.c.width + 2 * m; c.height = s.c.height + 2 * m;
    g = c.getContext('2d');
    g.shadowColor = 'rgba(0,0,0,' + alpha + ')'; g.shadowBlur = blur * PX; g.shadowOffsetX = c.width + 20;
    g.drawImage(s.c, m - c.width - 20, m);
    return { c: c, ox: s.ox + m, oy: s.oy + m };
  }

  /* ------------------------------------------------------------------ sprites */
  function buildWeight(i) {
    var R = WR[i], T = 1.8 * R + 0.96 * R * KE, s = spr(2 * R + 6, T + 5, R + 3, T + 3), g = s.g;
    var brass = gradH(g, -1, 1, BRASS), prof = [], j, n = String(KGS[i]), size = (n.length > 1 ? 0.86 : 0.98) * R;
    for (j = 0; j < WPROF.length; j++) prof.push([WPROF[j][0] * R, WPROF[j][1] * R, WPROF[j][2]]);
    lathe(g, prof, s.ox, s.oy - T * PX, function () { return brass; });
    g.setTransform(PX, 0, 0, PX, s.ox, s.oy);
    engrave(g, n, 0, -T + 1.25 * R + R * KE + size * 0.345, size);
    glint(g, -0.11 * R, -T + 0.12 * R, 0.17 * R);
    glint(g, -0.42 * R, -T + 0.66 * R, 0.2 * R, 0.5);
    return s;
  }

  function buildStand() {
    var s = spr(96, 296, 48, 50), g = s.g, brass = gradH(g, -1, 1, BRASS), wood = gradH(g, -1, 1, WOOD);
    lathe(g, STAND, s.ox, s.oy, function (y) { return y < 214 ? brass : wood; });
    g.setTransform(PX, 0, 0, PX, s.ox, s.oy);
    // the "kanta" frame: a small arch above the pivot in which the pointer plays
    g.lineCap = 'round';
    [['#553a0a', 3.5, 0], ['#b0851f', 2.7, 0], ['#e3bf5c', 1.5, 0.3], ['#fff3c2', 0.5, 0.65]].forEach(function (t) {
      g.beginPath(); g.moveTo(-6.85 - t[2], -4); g.lineTo(-6.85 - t[2], -30 - t[2]);
      g.arc(-t[2], -30 - t[2], 6.85, Math.PI, TAU); g.lineTo(6.85 - t[2], -4);
      g.strokeStyle = t[0]; g.lineWidth = t[1]; g.stroke();
    });
    g.fillStyle = gradH(g, -2.5, 2.5, BRASS); g.fillRect(-2.5, -39.2, 5, 1.5);
    ball(g, 0, -41.6, 2.8);
    g.beginPath(); g.moveTo(-1.4, -35.4); g.lineTo(0, -33.3); g.lineTo(1.4, -35.4); g.closePath();
    g.fillStyle = '#f2d57c'; g.fill();
    return s;
  }

  function buildBeam() {
    var s = spr(2 * LB + 34, 58, LB + 17, 38), g = s.g, x, rg;
    function ty(x) { var u = Math.min(1, Math.abs(x) / LB); return -(1.9 + 3.6 * (1 - u * u)); }
    function by(x) { var u = Math.min(1, Math.abs(x) / LB); return 1.4 + 2.4 * (1 - u * u); }
    ring(g, -LB, EYE, 3, 1.5); ring(g, LB, EYE, 3, 1.5);
    // the bar: thick at the pivot, fine at the ends
    g.beginPath(); g.moveTo(-LB - 7, ty(LB));
    for (x = -LB; x <= LB; x += 6) g.lineTo(x, ty(x));
    g.lineTo(LB + 7, ty(LB)); g.lineTo(LB + 7, by(LB));
    for (x = LB; x >= -LB; x -= 6) g.lineTo(x, by(x));
    g.lineTo(-LB - 7, by(LB)); g.closePath();
    g.fillStyle = gradV(g, -5.6, 4, [0, '#fff0b8', 0.2, '#efcd70', 0.5, '#c99d31', 0.8, '#93701b', 1, '#684a0e']);
    g.fill();
    g.strokeStyle = 'rgba(64,42,6,.55)'; g.lineWidth = 0.45; g.stroke();
    g.beginPath();
    for (x = -LB - 6; x <= LB + 6; x += 6) g.lineTo(x, ty(x) + 1.05);
    g.strokeStyle = 'rgba(255,251,228,.9)'; g.lineWidth = 0.55; g.stroke();
    ball(g, -LB - 9.5, -0.3, 2.9); ball(g, LB + 9.5, -0.3, 2.9);
    [-74, -30, 30, 74].forEach(function (cx) {   // small turned collars
      g.fillStyle = gradH(g, cx - 1.7, cx + 1.7, BRASS);
      g.fillRect(cx - 1.7, ty(cx) - 0.9, 3.4, by(cx) - ty(cx) + 1.8);
      g.strokeStyle = 'rgba(64,42,6,.5)'; g.lineWidth = 0.35;
      g.strokeRect(cx - 1.7, ty(cx) - 0.9, 3.4, by(cx) - ty(cx) + 1.8);
    });
    // the pointer ("kanta") rises from the beam into the frame on the column
    g.beginPath(); g.moveTo(-1.4, -6); g.lineTo(0, -31.8); g.lineTo(1.4, -6); g.closePath();
    g.fillStyle = gradH(g, -1.4, 1.4, [0, '#fff8dc', 0.45, '#f0d27a', 1, '#9a741d']); g.fill();
    g.strokeStyle = 'rgba(64,42,6,.55)'; g.lineWidth = 0.3; g.stroke();
    // boss over the knife edge
    ball(g, 0, 0, 8.4);
    g.beginPath(); g.arc(0, 0, 5.9, 0, TAU); g.strokeStyle = 'rgba(70,46,6,.5)'; g.lineWidth = 0.5; g.stroke();
    g.beginPath(); g.arc(0, 0, 5.3, 0, TAU); g.strokeStyle = 'rgba(255,246,208,.5)'; g.lineWidth = 0.35; g.stroke();
    rg = g.createRadialGradient(-0.8, -0.9, 0.1, 0, 0, 2.6);
    rg.addColorStop(0, '#fbfcfd'); rg.addColorStop(0.5, '#aab0b8'); rg.addColorStop(1, '#414a57');
    g.fillStyle = rg; g.beginPath(); g.arc(0, 0, 2.6, 0, TAU); g.fill();
    return s;
  }

  function buildPans() {
    var w = 2 * RP + 8, hh = CH + DEPTH + 18, b = spr(w, hh, RP + 4, 5), f = spr(w, hh, RP + 4, 5), g = b.g, lg;
    var bot = CH + DEPTH + RY * 0.78, ax = RP * 0.866, ay = CH + RY * 0.5;
    /* back: hook, far chain, the inside of the dish and the far half of the rim */
    g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, 1.5); g.lineTo(0, 7.6); g.strokeStyle = '#553a0a'; g.lineWidth = 1.9; g.stroke();
    g.strokeStyle = '#dcb654'; g.lineWidth = 1.1; g.stroke();
    ring(g, 0, 10.2, 2.5, 1.25);
    chain(g, 0, 12.8, 0, CH - RY);
    g.beginPath(); g.ellipse(0, CH, RP, RY, 0, 0, TAU);
    g.fillStyle = gradH(g, -RP, RP, [0, '#63450e', 0.22, '#8f6c1b', 0.55, '#bf942c', 0.84, '#ecd07a', 1, '#b98d27']);
    g.fill();
    g.save(); g.clip();
    lg = g.createLinearGradient(0, CH - RY, 0, CH + RY);
    lg.addColorStop(0, 'rgba(44,26,0,.6)'); lg.addColorStop(0.4, 'rgba(44,26,0,.05)'); lg.addColorStop(1, 'rgba(255,240,190,.16)');
    g.fillStyle = lg; g.fillRect(-RP, CH - RY, 2 * RP, 2 * RY);
    g.restore();
    g.beginPath(); g.ellipse(0, CH, RP, RY, 0, Math.PI, TAU);
    g.strokeStyle = gradH(g, -RP, RP, [0, '#d6b150', 0.3, '#f7e19a', 0.7, '#caa13a', 1, '#8c6a1a']);
    g.lineWidth = 1; g.stroke();
    /* front: the outside of the dish, the near half of the rim and the two near chains */
    g = f.g;
    g.beginPath(); g.moveTo(-RP, CH);
    g.bezierCurveTo(-RP * 0.94, CH + DEPTH * 1.05, -RP * 0.5, bot, 0, bot);
    g.bezierCurveTo(RP * 0.5, bot, RP * 0.94, CH + DEPTH * 1.05, RP, CH);
    g.ellipse(0, CH, RP, RY, 0, 0, Math.PI);
    g.closePath();
    g.fillStyle = gradH(g, -RP, RP, BRASS); g.fill();
    g.save(); g.clip();
    lg = g.createLinearGradient(0, CH + RY * 0.2, 0, bot);
    lg.addColorStop(0, 'rgba(40,24,0,0)'); lg.addColorStop(1, 'rgba(40,24,0,.5)');
    g.fillStyle = lg; g.fillRect(-RP, CH, 2 * RP, bot - CH + 1);
    g.restore();
    g.beginPath(); g.ellipse(0, CH + 0.9, RP - 0.3, RY, 0, 0.12, Math.PI - 0.12);
    g.strokeStyle = 'rgba(54,34,2,.5)'; g.lineWidth = 0.5; g.stroke();
    g.beginPath(); g.ellipse(0, CH, RP, RY, 0, 0, Math.PI);
    g.strokeStyle = gradH(g, -RP, RP, [0, '#e9c867', 0.28, '#fff6cf', 0.6, '#e2bd58', 1, '#a07a20']);
    g.lineWidth = 1.25; g.stroke();
    chain(g, 0, 12.8, -ax, ay); chain(g, 0, 12.8, ax, ay);
    return [b, f];
  }

  function buildGrains() {   // rice: 16 turns of a long grain in 4 shades, on one sheet
    var L = 7.4, Wd = 2.1, cs = Math.ceil(9 * PX) + 2, c = document.createElement('canvas'), g, r, s, a;
    var tone = [['#ffffff', '#ebe3cf'], ['#fbf7ea', '#dcd2b9'], ['#efe8d6', '#c9bd9d'], ['#e0d7c0', '#b5a785']];
    c.width = cs * 16; c.height = cs * 4;
    g = c.getContext('2d');
    for (s = 0; s < 4; s++) for (r = 0; r < 16; r++) {
      a = r / 16 * Math.PI;
      g.setTransform(PX, 0, 0, PX, (r + 0.5) * cs, (s + 0.5) * cs);
      g.beginPath(); g.ellipse(0, 0, L / 2, Wd / 2, a, 0, TAU);
      g.fillStyle = gradV(g, -L / 2 * Math.abs(Math.sin(a)) - Wd / 2, L / 2 * Math.abs(Math.sin(a)) + Wd / 2, [0, tone[s][0], 1, tone[s][1]]);
      g.fill();
      g.strokeStyle = 'rgba(96,78,40,.42)'; g.lineWidth = 0.32; g.stroke();
    }
    return { c: c, cs: cs };
  }

  function build() {
    var g, rg, lg, c, i, r = rng(11), pans;
    sp = { w: [] };
    for (i = 0; i < 4; i++) sp.w.push(buildWeight(i));
    sp.stand = buildStand();
    sp.beam = buildBeam();
    pans = buildPans(); sp.panB = pans[0]; sp.panF = pans[1];
    c = document.createElement('canvas'); c.width = pans[0].c.width; c.height = pans[0].c.height;
    g = c.getContext('2d'); g.drawImage(pans[0].c, 0, 0); g.drawImage(pans[1].c, 0, 0);
    sp.panSh = shadowOf({ c: c, ox: pans[0].ox, oy: pans[0].oy }, 5, 0.5);
    sp.beamSh = shadowOf(sp.beam, 5, 0.5);
    sp.standSh = shadowOf(sp.stand, 6, 0.5);
    // soft round shadow
    c = document.createElement('canvas'); c.width = c.height = 64; g = c.getContext('2d');
    rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, 'rgba(0,0,0,.62)'); rg.addColorStop(0.5, 'rgba(0,0,0,.3)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 64, 64); sp.sh = c;
    // flour: a soft streak for the stream, a mote of dust, and a fine fleck pattern for the heap
    c = document.createElement('canvas'); c.width = 32; c.height = 4; g = c.getContext('2d');
    lg = g.createLinearGradient(0, 0, 32, 0);
    lg.addColorStop(0, 'rgba(250,241,220,0)'); lg.addColorStop(0.3, 'rgba(250,241,220,.3)'); lg.addColorStop(0.5, 'rgba(255,250,236,.72)');
    lg.addColorStop(0.7, 'rgba(250,241,220,.3)'); lg.addColorStop(1, 'rgba(250,241,220,0)');
    g.fillStyle = lg; g.fillRect(0, 0, 32, 4); sp.streak = c;
    c = document.createElement('canvas'); c.width = c.height = 32; g = c.getContext('2d');
    rg = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    rg.addColorStop(0, 'rgba(255,249,234,.8)'); rg.addColorStop(0.45, 'rgba(250,240,218,.3)'); rg.addColorStop(1, 'rgba(250,240,218,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 32, 32); sp.dust = c;
    c = document.createElement('canvas'); c.width = c.height = 64; g = c.getContext('2d');
    for (i = 0; i < 150; i++) {
      g.fillStyle = r() < 0.55 ? 'rgba(146,104,52,' + (0.14 + r() * 0.2).toFixed(2) + ')' : 'rgba(255,255,255,' + (0.25 + r() * 0.3).toFixed(2) + ')';
      g.beginPath(); g.arc(r() * 64, r() * 64, 0.4 + r() * 0.75, 0, TAU); g.fill();
    }
    sp.fleck = heapG.createPattern(c, 'repeat');
    sp.rice = buildGrains();
  }

  /* ------------------------------------------------------------------ the still part of the scene */
  function paintStatic() {
    var g = bg, lg, rg, i, k, a, x, y, r = rng(5), R;
    g.setTransform(PX, 0, 0, PX, 0, 0);
    g.clearRect(0, 0, DW, DH + 4);
    // wall, with a pool of warm light behind the scale
    g.fillStyle = gradV(g, 0, BACK, [0, '#14301a', 0.55, '#285228', 1, '#1d4120']);
    g.fillRect(0, 0, DW, BACK + 1);
    rg = g.createRadialGradient(168, 150, 8, 168, 150, 220);
    rg.addColorStop(0, 'rgba(226,206,128,.30)'); rg.addColorStop(0.45, 'rgba(130,168,92,.12)'); rg.addColorStop(1, 'rgba(30,61,30,0)');
    g.fillStyle = rg; g.fillRect(0, 0, DW, BACK);
    // the niche darkens towards its edge
    rg = g.createRadialGradient(180, 180, 112, 180, 180, 184);
    rg.addColorStop(0, 'rgba(6,18,8,0)'); rg.addColorStop(1, 'rgba(6,18,8,.55)');
    g.fillStyle = rg; g.fillRect(0, 0, DW, 180);
    g.fillStyle = gradH(g, 0, DW, [0, 'rgba(6,18,8,.55)', 0.19, 'rgba(6,18,8,0)', 0.81, 'rgba(6,18,8,0)', 1, 'rgba(6,18,8,.55)']);
    g.fillRect(0, 180, DW, BACK - 180);
    // a gold hairline and a hand-dotted border follow the arch
    g.beginPath(); g.moveTo(8, BACK); g.lineTo(8, 180); g.arc(180, 180, 172, Math.PI, TAU); g.lineTo(352, BACK);
    g.strokeStyle = 'rgba(218,165,32,.5)'; g.lineWidth = 0.9; g.stroke();
    g.fillStyle = 'rgba(255,243,214,.3)';
    for (y = BACK - 9; y > 180; y -= 7.4) for (k = 0; k < 2; k++) { g.beginPath(); g.arc(k ? 345.5 : 14.5, y, 0.85, 0, TAU); g.fill(); }
    for (i = 0; i <= 70; i++) {
      a = Math.PI + i / 70 * Math.PI;
      g.beginPath(); g.arc(180 + 165.5 * Math.cos(a), 180 + 165.5 * Math.sin(a), i % 5 === 0 ? 1.25 : 0.85, 0, TAU); g.fill();
    }
    // counter top
    g.fillStyle = gradV(g, BACK, FRONT, [0, '#523528', 0.2, '#74503d', 1, '#684534']);
    g.fillRect(0, BACK, DW, FRONT - BACK);
    for (i = 0; i < 30; i++) {
      y = BACK + 2 + r() * (FRONT - BACK - 4);
      g.beginPath(); g.moveTo(-5, y);
      g.bezierCurveTo(90, y + (r() - 0.5) * 5, 240, y + (r() - 0.5) * 5, 365, y + (r() - 0.5) * 3);
      g.strokeStyle = r() < 0.6 ? 'rgba(38,20,12,' + (0.07 + r() * 0.13).toFixed(2) + ')' : 'rgba(214,160,116,' + (0.05 + r() * 0.09).toFixed(2) + ')';
      g.lineWidth = 0.4 + r() * 1.1; g.stroke();
    }
    g.fillStyle = gradV(g, BACK, BACK + 16, [0, 'rgba(10,6,3,.6)', 1, 'rgba(10,6,3,0)']);
    g.fillRect(0, BACK, DW, 16);
    rg = g.createRadialGradient(170, BACK + 34, 4, 170, BACK + 34, 150);
    rg.addColorStop(0, 'rgba(255,214,150,.16)'); rg.addColorStop(1, 'rgba(255,214,150,0)');
    g.fillStyle = rg; g.fillRect(0, BACK, DW, FRONT - BACK);
    // counter front: lit edge, dark face, a thin brass inlay
    g.fillStyle = gradV(g, FRONT, DH + 6, [0, '#4d3128', 1, '#2b1814']);
    g.fillRect(0, FRONT, DW, DH + 6 - FRONT);
    for (i = 0; i < 12; i++) {
      y = FRONT + 3 + r() * (DH - FRONT);
      g.beginPath(); g.moveTo(-5, y); g.bezierCurveTo(120, y + (r() - 0.5) * 4, 250, y + (r() - 0.5) * 4, 365, y);
      g.strokeStyle = 'rgba(20,10,6,' + (0.1 + r() * 0.14).toFixed(2) + ')'; g.lineWidth = 0.5 + r(); g.stroke();
    }
    g.fillStyle = '#a17b62'; g.fillRect(0, FRONT - 0.9, DW, 1.5);
    g.fillStyle = 'rgba(255,226,190,.35)'; g.fillRect(0, FRONT - 0.9, DW, 0.5);
    g.fillStyle = 'rgba(218,165,32,.6)'; g.fillRect(0, FRONT + 6.5, DW, 1);
    // brass-ringed seats for the four weights
    for (i = 0; i < 4; i++) {
      R = WR[i] + 3.4; y = ROW - WR[i] * KE;
      g.beginPath(); g.ellipse(SEATX[i], y, R, R * KE, 0, 0, TAU);
      g.fillStyle = 'rgba(22,10,6,.42)'; g.fill();
      g.strokeStyle = gradH(g, SEATX[i] - R, SEATX[i] + R, [0, '#8a6418', 0.3, '#f0d27a', 0.7, '#c99d31', 1, '#7a5915']);
      g.lineWidth = 1.1; g.stroke();
    }
    // the stand: its shadow on the wall and on the counter, then the turned column itself
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.save();
    g.beginPath(); g.rect(0, 0, W, BACK * PX); g.clip();
    g.globalAlpha = 0.7; blit(g, sp.standSh, PVX + 6, PVY + 8, 0);
    g.restore();
    g.drawImage(sp.sh, (PVX - 52) * PX, (PVY + 224) * PX, 118 * PX, 22 * PX);
    g.drawImage(sp.stand.c, Math.round(PVX * PX - sp.stand.ox), Math.round(PVY * PX - sp.stand.oy));
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  /* ------------------------------------------------------------------ the heap on the right pan */
  function floorY(x) { return CH + DEPTH * (1 - x * x / (RP * RP)) - 1.2; }   // inside of the dish, in pan space
  function colX(c) { return c - RIN + 0.5; }
  function surfY(c) { return floorY(colX(c)) - hf[c]; }
  function colOf(x) { return clamp(Math.round(x + RIN - 0.5), 0, NC - 1); }

  function clearHeap() {
    var i;
    for (i = 0; i < NC; i++) hf[i] = 0;
    stamps.length = 0;
    heapG.setTransform(1, 0, 0, 1, 0, 0);
    heapG.clearRect(0, 0, heapC.width, heapC.height);
  }
  function stampRice(s) {
    var cs = sp.rice.cs;
    heapG.setTransform(1, 0, 0, 1, 0, 0);
    heapG.drawImage(sp.rice.c, s.r * cs, s.s * cs, cs, cs, (s.x + HOX) * PX - cs / 2, (s.y - HTOP) * PX - cs / 2, cs, cs);
  }
  /* One grain of rice comes to rest: it rolls downhill while the slope is steeper than rice can hold. */
  function dropRice(x, a0) {
    var c = clamp(colOf(x), 3, NC - 4), n, z, dl, dr, k, y, sl, st;
    for (n = 0; n < 70; n++) {
      z = hf[c] - floorY(colX(c));
      dl = z - (hf[c - 1] - floorY(colX(c - 1)));
      dr = z - (hf[c + 1] - floorY(colX(c + 1)));
      if (dl <= LIM_RICE && dr <= LIM_RICE) break;
      k = dl > dr ? -1 : dr > dl ? 1 : (Math.random() < 0.5 ? -1 : 1);
      if (c + k < 3 || c + k > NC - 4) break;
      c += k;
    }
    y = surfY(c); sl = (surfY(c + 2) - surfY(c - 2)) / 4;
    for (k = -3; k <= 3; k++) hf[c + k] += a0 * (4 - Math.abs(k)) / 16;
    st = {
      x: colX(c) + rnd(-1.3, 1.3), y: y - 0.6,
      r: ((Math.round((Math.atan(sl) + rnd(-0.55, 0.55)) / Math.PI * 16) % 16) + 16) % 16,
      s: clamp(Math.round(1.1 + sl * 2.4 + rnd(-0.9, 0.9)), 0, 3)
    };
    stamps.push(st);
    stampRice(st);
  }
  function dropFlour(x, area) {
    var c0 = x + RIN - 0.5, m = Math.round(c0), k, c, w, sum = 0;
    for (k = -6; k <= 6; k++) { c = m + k; if (c >= 1 && c <= NC - 2) sum += Math.exp(-(c - c0) * (c - c0) / 9); }
    if (!sum) return;
    for (k = -6; k <= 6; k++) { c = m + k; if (c >= 1 && c <= NC - 2) hf[c] += area * Math.exp(-(c - c0) * (c - c0) / 9) / sum; }
  }
  function relaxFlour() {   // flour slides until no slope is too steep, and its crest rounds off
    var it, c, d, m;
    for (it = 0; it < 3; it++) {
      for (c = 1; c < NC; c++) {
        d = (hf[c - 1] - floorY(colX(c - 1))) - (hf[c] - floorY(colX(c)));
        if (d > LIM_FLOUR) { m = Math.min(hf[c - 1], (d - LIM_FLOUR) * 0.5); hf[c - 1] -= m; hf[c] += m; }
        else if (d < -LIM_FLOUR) { m = Math.min(hf[c], (-d - LIM_FLOUR) * 0.5); hf[c] -= m; hf[c - 1] += m; }
      }
    }
    for (c = 1; c < NC - 1; c++) tmp[c] = hf[c] + 0.1 * (hf[c - 1] + hf[c + 1] - 2 * hf[c]);
    for (c = 1; c < NC - 1; c++) hf[c] = tmp[c];
  }
  function paintFlour() {
    var g = heapG, a = 0, b = NC - 1, c, top = 1e9, lg;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, heapC.width, heapC.height);
    while (a < NC && hf[a] < 0.1) a++;
    while (b > a && hf[b] < 0.1) b--;
    if (b - a < 2) return;
    g.setTransform(PX, 0, 0, PX, HOX * PX, -HTOP * PX);
    g.beginPath(); g.moveTo(colX(a) - 0.8, floorY(colX(a)) + 0.6);
    for (c = a; c <= b; c++) { g.lineTo(colX(c), surfY(c)); if (surfY(c) < top) top = surfY(c); }
    g.lineTo(colX(b) + 0.8, floorY(colX(b)) + 0.6);
    for (c = b; c >= a; c -= 3) g.lineTo(colX(c), floorY(colX(c)) + 2.5);
    g.closePath();
    g.lineJoin = 'round';
    g.strokeStyle = 'rgba(248,238,214,.28)'; g.lineWidth = 2.4; g.stroke();   // a powdery edge
    lg = g.createLinearGradient(colX(a), top, colX(b), CH + DEPTH);
    lg.addColorStop(0, '#fffaf0'); lg.addColorStop(0.45, '#f3e6cb'); lg.addColorStop(1, '#d2bb92');
    g.fillStyle = lg; g.fill();
    g.save(); g.clip();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = sp.fleck; g.fillRect(0, 0, heapC.width, heapC.height);
    g.setTransform(PX, 0, 0, PX, HOX * PX, -HTOP * PX);
    lg = g.createLinearGradient(0, CH - 2, 0, CH + DEPTH);
    lg.addColorStop(0, 'rgba(120,88,40,0)'); lg.addColorStop(1, 'rgba(120,88,40,.32)');
    g.fillStyle = lg; g.fillRect(-HOX, CH - 2, 2 * HOX, DEPTH + 4);
    g.restore();
  }
  function sizeHeap(kg) {   // how big a heap this many kilos makes
    var R = (prod === 'rice' ? 40 : 39) * Math.pow(kg / 25, 0.2);
    pour.M = kg;
    pour.area = (prod === 'rice' ? 0.58 : 0.72) * R * R;
    pour.N = Math.round(pour.area / 3.1);
    heap.prod = prod;
  }
  function fillHeap(kg) {   // the finished heap in one go (reduced motion)
    var i, n;
    clearHeap(); sizeHeap(kg);
    if (prod === 'rice') {
      for (i = 0; i < pour.N; i++) dropRice(rnd(-2.5, 2.5) + (Math.random() < 0.4 ? rnd(-13, 13) : 0), pour.area / pour.N);
    } else {
      n = 110;
      for (i = 0; i < n; i++) { dropFlour(1.5 * Math.sin(i * 0.21), pour.area / n); relaxFlour(); }
      paintFlour();
    }
  }
  function repaintHeap() {
    var i;
    heapC.width = Math.ceil(2 * HOX * PX); heapC.height = Math.ceil(HH * PX);
    if (heap.prod === 'rice') for (i = 0; i < stamps.length; i++) stampRice(stamps[i]);
    else paintFlour();
  }

  /* ------------------------------------------------------------------ simulation */
  function kin() {   // where the beam ends are right now
    var b = reduced ? 0 : rest, c, s;
    thD = th + b * 0.0055 * Math.sin(clock * 1.15);
    phLD = phL + b * 0.004 * Math.sin(clock * 0.83 + 1);
    phRD = phR + b * 0.004 * Math.sin(clock * 0.71 + 2.3);
    c = Math.cos(thD); s = Math.sin(thD);
    elx = PVX - LB * c - EYE * s; ely = PVY - LB * s + EYE * c;
    erx = PVX + LB * c - EYE * s; ery = PVY + LB * s + EYE * c;
  }
  function fly(w, st) {
    w.st = st; w.t = 0; w.q = 0; w.x0 = w.x; w.y0 = w.y - w.lift; w.lift = 0; w.hint = -1;
    w.dur = (st === 1 ? 0.56 : 0.5) + 0.16 * Math.abs(w.x0 - (st === 1 ? PVX - LB : SEATX[w.i])) / 240;
  }
  function startPour() {
    clearHeap(); sizeHeap(sel);
    heap.st = 1; heap.mass = 0; heap.fade = 1;
    pour.on = true; pour.t = 0; pour.frac = 0; pour.acc = 0; pour.hit = false; pour.prev = false;
    pour.dur = 1.45 + 0.11 * Math.sqrt(sel);
  }
  function clearRight() {   // stop pouring and take away whatever is on the right pan
    pour.on = false;
    if (grains.length || flour.length) kill = 1;
    if (heap.st) heap.st = 3;
  }

  function step(dt) {
    var moving = false, still, i, w, p, q, tx, ty, cx, cy, c, lx, ly, dx, dy, cr, sr, target, mL = 0, mR, w0, acc, k, f1, df, rate, wd, n, lw;
    // --- beam (a damped balance with stops) and pans (light pendulums) ---
    for (i = 0; i < 4; i++) if (wts[i].st === 2) mL += wts[i].kg;
    mR = heap.mass * heap.fade;
    target = clamp((mR - mL) / ref * 5 * THMAX, -THMAX * 1.15, THMAX * 1.15);
    w0 = 7 / Math.sqrt(1 + 0.4 * Math.min(2, (mL + mR) / 25));   // a loaded beam swings more slowly
    accum = Math.min(accum + dt, 0.1);
    while (accum >= HSTEP) {
      accum -= HSTEP;
      acc = -w0 * w0 * (th - target) - 0.66 * w0 * om;
      om += acc * HSTEP; th += om * HSTEP;
      if (th > THMAX) { th = THMAX; if (om > 0) om *= -0.28; }
      else if (th < -THMAX) { th = -THMAX; if (om < 0) om *= -0.28; }
      k = LB * (om * om * Math.cos(th) + acc * Math.sin(th)) / CH;
      omL += (k - 29 * phL - 1.1 * omL) * HSTEP; phL += omL * HSTEP;
      omR += (-k - 29 * phR - 1.1 * omR) * HSTEP; phR += omR * HSTEP;
    }
    still = Math.abs(th - target) < 0.004 && Math.abs(om) < 0.012;
    if (!still || Math.abs(phL) > 0.006 || Math.abs(omL) > 0.03 || Math.abs(phR) > 0.006 || Math.abs(omR) > 0.03) moving = true;
    kin();
    cr = Math.cos(phRD); sr = Math.sin(phRD);

    // --- weights: in the air, or lifting a little under the pointer ---
    for (i = 0; i < 4; i++) {
      w = wts[i];
      if (w.st === 1 || w.st === 3) {
        moving = true;
        w.t += dt / w.dur;
        p = Math.min(1, w.t); q = p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p); w.q = q;
        if (w.st === 1) {
          ly = CH + DEPTH - 1.5 + w.R * KE * 0.96;
          tx = elx - ly * Math.sin(phLD); ty = ely + ly * Math.cos(phLD);
          cx = lerp(w.x0, tx, 0.9); cy = Math.min(ty - 88, w.y0 - 30);
        } else { tx = SEATX[i]; ty = ROW; cx = lerp(w.x0, tx, 0.1); cy = w.y0 - 62; }
        w.x = (1 - q) * (1 - q) * w.x0 + 2 * q * (1 - q) * cx + q * q * tx;
        w.y = (1 - q) * (1 - q) * w.y0 + 2 * q * (1 - q) * cy + q * q * ty;
        if (p >= 1) {
          if (w.st === 1) { w.st = 2; om -= 0.2; omL += (w.x0 > tx ? 1 : -1) * 0.13; }
          else { w.st = 0; w.x = tx; w.y = ty; }
        }
      } else if (w.st === 0) {
        if (w.hint >= 0) { w.hint += dt / 0.5; if (w.hint >= 1) w.hint = -1; moving = true; }
        ty = Math.max(w.hover ? 3 : 0, w.hint >= 0 ? 4.5 * Math.sin(Math.PI * w.hint) : 0);
        if (Math.abs(ty - w.lift) > 0.04) { w.lift += (ty - w.lift) * Math.min(1, dt * 16); moving = true; } else w.lift = ty;
      }
    }

    // --- pouring ---
    if (want && !heap.st && kill <= 0 && sel && wts[KGS.indexOf(sel)].st === 2) {
      wait -= dt;
      if (wait <= 0) { want = false; startPour(); }
    }
    if (want) moving = true;
    if (pour.on) {
      moving = true;
      pour.t += dt;
      f1 = poured(pour.t / pour.dur); df = f1 - pour.frac; pour.frac = f1;
      rate = df / dt * pour.dur;
      wd = SRCX + 1.4 * Math.sin(clock * 3.3) + 0.7 * Math.sin(clock * 7.9);   // the pouring hand is never quite still
      if (heap.prod === 'rice') {
        lw = 2 + 0.5 * Math.sqrt(pour.M);
        pour.acc += df * pour.N;
        while (pour.acc >= 1) {
          pour.acc -= 1;
          grains.push({ x: wd + rnd(-lw, lw), y: SRCY - rnd(0, 8), vx: -22 + rnd(-7, 7), vy: 150 + rnd(-25, 25), r: rnd(0, 16), vr: rnd(-12, 12), s: (Math.random() * 3) | 0, b: 0, m: pour.M / pour.N });
        }
      } else if (df > 0) {
        flour.push({ x: wd, y: SRCY, vx: -22, vy: 150, w: (4 + 0.9 * Math.sqrt(pour.M)) * Math.sqrt(Math.min(1.5, rate)), m: df * pour.M, brk: !pour.prev });
        pour.prev = true;
        if (Math.random() < 0.9) dust.push({ x: wd + rnd(-4, 4), y: SRCY + rnd(8, 90), vx: rnd(-22, 22), vy: rnd(110, 240), l: 0, d: rnd(0.45, 0.85), s: rnd(1.1, 2.4), a: 0.55, g: 500 });
      }
      if (pour.t >= pour.dur) pour.on = false;
    }
    // rice: grains fall, bounce once or not at all, and come to rest
    for (i = grains.length - 1; i >= 0; i--) {
      p = grains[i];
      p.vy += GRAV * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
      dx = p.x - erx; dy = p.y - ery; lx = dx * cr + dy * sr; ly = -dx * sr + dy * cr;
      if (Math.abs(lx) > RIN - 3 && p.b && ly > CH - 40) { lx = clamp(lx, -RIN + 3, RIN - 3); p.vx = -p.vx * 0.4; p.x = erx + lx * cr - ly * sr; }
      c = colOf(lx);
      if (ly >= surfY(c) - 1 || ly > CH + 14) {
        if (kill > 0) grains.splice(i, 1);
        else if (!p.b && Math.random() < (hf[c] < 1.5 ? 0.7 : 0.42)) {   // bare brass is bouncier than a heap
          k = (surfY(clamp(c + 2, 0, NC - 1)) - surfY(clamp(c - 2, 0, NC - 1))) / 4;
          p.b = 1; p.vy = -rnd(70, 190); p.vx = rnd(-50, 50) + k * 110; p.vr = rnd(-30, 30); p.y -= 1.5;
        } else {
          dropRice(lx, pour.area / pour.N);
          heap.mass += p.m; omR += p.vx * 0.00004;
          grains.splice(i, 1);
        }
      }
    }
    // flour: the stream is a chain of samples; each one lands and adds to the heap
    n = 0;
    for (i = 0; i < flour.length; i++) {
      p = flour[i];
      p.vy += GRAV * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      dx = p.x - erx; dy = p.y - ery; lx = dx * cr + dy * sr; ly = -dx * sr + dy * cr;
      if (ly >= surfY(colOf(lx)) - 0.5) {
        if (kill <= 0) {
          dropFlour(lx, p.m * pour.area / pour.M); heap.mass += p.m; dirty = true; pour.hit = true;
          puffT -= dt;
          if (puffT <= 0) {
            puffT = 0.045;
            dust.push({ x: p.x + rnd(-4, 4), y: p.y - 2, vx: rnd(-30, 30), vy: rnd(-36, -8), l: 0, d: rnd(0.7, 1.2), s: rnd(6, 11), a: 0.26, g: -6, grow: 18 });
          }
        }
      } else flour[n++] = p;
    }
    flour.length = n;
    if (dirty) { dirty = false; relaxFlour(); paintFlour(); }
    for (i = dust.length - 1; i >= 0; i--) {
      p = dust[i];
      p.l += dt / p.d;
      if (p.l >= 1) { dust.splice(i, 1); continue; }
      p.vx *= 1 - Math.min(1, 2.2 * dt); p.vy += p.g * dt; if (p.g > 0) p.vy *= 1 - Math.min(1, 1.8 * dt);
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    if (grains.length || flour.length || dust.length) moving = true;
    if (kill > 0) { kill -= dt / 0.16; if (kill <= 0) { grains.length = 0; flour.length = 0; } moving = true; }
    if (heap.st === 1 && !pour.on && !grains.length && !flour.length) { heap.st = 2; heap.mass = pour.M; }
    if (heap.st === 3) {
      moving = true;
      heap.fade -= dt / 0.3;
      if (heap.fade <= 0) { heap.st = 0; heap.mass = 0; heap.fade = 1; clearHeap(); }
    }

    if (phase === 1 && heap.st === 2 && still && mL === sel) settled();
    rest = moving ? Math.max(0, rest - dt * 4) : Math.min(1, rest + dt * 0.6);
    return moving;
  }

  /* ------------------------------------------------------------------ one frame */
  function draw() {
    var g = fg, i, w, p, n, c, s, cs, a, b, y, lx, ly, wd;
    if (!sp) return;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    g.clearRect(0, 0, W, H);
    kin();
    // soft shadows on the wall and on the counter
    g.globalAlpha = 0.6;
    blit(g, sp.beamSh, PVX + 5, PVY + 7, thD);
    blit(g, sp.panSh, elx + 5, ely + 7, phLD);
    blit(g, sp.panSh, erx + 5, ery + 7, phRD);
    g.globalAlpha = 1;
    soft(g, elx + 6, BACK + 19, RP * 0.98, 6, 0.42 - (BACK - ely - CH) * 0.0022);
    soft(g, erx + 6, BACK + 19, RP * 0.98, 6, 0.42 - (BACK - ery - CH) * 0.0022);
    blit(g, sp.beam, PVX, PVY, thD);
    // left pan and whatever stands on it
    blit(g, sp.panB, elx, ely, phLD);
    c = Math.cos(phLD); s = Math.sin(phLD);
    for (i = 0; i < 4; i++) {
      w = wts[i];
      if (w.st === 2) {
        ly = CH + DEPTH - 1.5 + w.R * KE * 0.96;
        w.x = elx - ly * s; w.y = ely + ly * c;
        soft(g, w.x + 2.5, w.y - w.R * KE, w.R * 1.2, w.R * KE * 1.5, 0.5);
        blit(g, sp.w[i], w.x, w.y, phLD);
      } else if ((w.st === 1 && w.q >= 0.78) || (w.st === 3 && w.q < 0.2)) blit(g, sp.w[i], w.x, w.y, 0);
    }
    blit(g, sp.panF, elx, ely, phLD);
    // right pan, the heap, and what is still falling
    blit(g, sp.panB, erx, ery, phRD);
    c = Math.cos(phRD); s = Math.sin(phRD);
    if (heap.st) {
      g.setTransform(c, s, -s, c, erx * PX, ery * PX);
      g.globalAlpha = heap.fade;
      g.drawImage(heapC, -HOX * PX, (HTOP - (1 - heap.fade) * 6) * PX);
      g.setTransform(1, 0, 0, 1, 0, 0);
    }
    a = kill > 0 ? clamp(kill, 0, 1) : 1;
    g.globalAlpha = a;
    cs = sp.rice.cs;
    for (i = 0; i < grains.length; i++) {
      p = grains[i];
      if (p.y < 60) g.globalAlpha = a * clamp((p.y - 38) / 22, 0, 1);
      g.drawImage(sp.rice.c, ((((p.r | 0) % 16) + 16) % 16) * cs, p.s * cs, cs, cs, p.x * PX - cs / 2, p.y * PX - cs / 2, cs, cs);
      if (p.y < 60) g.globalAlpha = a;
    }
    n = flour.length;
    if (n) {
      for (i = 0; i < n; i++) {
        p = flour[i]; b = i + 1 < n ? flour[i + 1] : null;
        if (b ? b.brk : !pour.on) continue;
        y = b ? b.y : SRCY; wd = b ? (p.w + b.w) / 2 : p.w;
        wd *= Math.pow(150 / p.vy, 0.3);
        lx = b ? (p.x + b.x) / 2 : p.x; ly = a * clamp((y - 36) / 26, 0.15, 1);
        g.globalAlpha = ly * 0.4;   // a faint veil of powder around the stream
        g.drawImage(sp.streak, (lx - wd * 2.1) * PX, y * PX, 4.2 * wd * PX, (p.y - y) * PX);
        g.globalAlpha = ly;
        g.drawImage(sp.streak, (lx - wd) * PX, y * PX, 2 * wd * PX, (p.y - y) * PX);
      }
      p = flour[0];
      if (pour.hit && !p.brk) {   // join the stream to the heap
        ly = surfY(colOf((p.x - erx) * c + (p.y - ery) * s));
        y = ery + ly * c;
        wd = p.w * Math.pow(150 / p.vy, 0.3);
        g.globalAlpha = a;
        if (y > p.y) g.drawImage(sp.streak, (p.x - wd) * PX, p.y * PX, 2 * wd * PX, (y - p.y) * PX);
      }
    }
    g.globalAlpha = 1;
    blit(g, sp.panF, erx, ery, phRD);
    for (i = 0; i < dust.length; i++) {
      p = dust[i]; wd = p.s + (p.grow || 0) * p.l;
      g.globalAlpha = a * p.a * (1 - p.l) * Math.min(1, p.l * 8) * clamp((p.y - 40) / 20, 0, 1);
      g.drawImage(sp.dust, (p.x - wd) * PX, (p.y - wd) * PX, 2 * wd * PX, 2 * wd * PX);
    }
    g.globalAlpha = 1;
    // weights on the counter, then the ones in the air
    for (i = 0; i < 4; i++) {
      w = wts[i];
      if (w.st === 0) {
        soft(g, SEATX[i] + 2.5, ROW - w.R * KE + 0.5, w.R * 1.25, w.R * KE * 1.7, 0.62 - w.lift * 0.05);
        blit(g, sp.w[i], SEATX[i], ROW - w.lift, 0);
      }
    }
    for (i = 0; i < 4; i++) {
      w = wts[i];
      if (w.st === 1) soft(g, SEATX[i] + 2.5, ROW - w.R * KE + 0.5, w.R * 1.25, w.R * KE * 1.7, 0.62 * (1 - w.q * 3.2));
      else if (w.st === 3) soft(g, SEATX[i] + 2.5, ROW - w.R * KE + 0.5, w.R * 1.25, w.R * KE * 1.7, 0.62 * (w.q - 0.66) * 3);
      if ((w.st === 1 && w.q < 0.78) || (w.st === 3 && w.q >= 0.2)) blit(g, sp.w[i], w.x, w.y, 0);
    }
  }

  /* ------------------------------------------------------------------ loop: runs only while something moves */
  function frame(now) {
    var real, moving;
    raf = 0;
    if (dead) return;
    if (!visible || document.hidden) { last = 0; return; }
    real = last ? (now - last) / 1000 : 1 / 60;
    last = now;
    clock += Math.min(0.2, real);
    moving = step(Math.min(0.05, real));
    draw();
    if (moving) raf = requestAnimationFrame(frame);
    else tick = setTimeout(function () { tick = 0; raf = requestAnimationFrame(frame); }, 64);   // at rest the beam only breathes: about 14 frames a second is plenty
  }
  function wake() {
    if (dead || reduced || frozen || !visible || document.hidden || !sp) return;
    if (tick) { clearTimeout(tick); tick = 0; }
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function sleep() {
    if (raf) cancelAnimationFrame(raf);
    if (tick) clearTimeout(tick);
    raf = tick = 0; last = 0;
  }

  /* ------------------------------------------------------------------ choices */
  function setText(e, s) { if (e.textContent !== s) e.textContent = s; }
  function ui() {
    var S = STRINGS[lang], P = S[prod];
    root.setAttribute('lang', lang);
    setText(eEyebrow, S.eyebrow);
    eT1.nodeValue = S.title[0]; setText(eT2, S.title[1]); eT3.nodeValue = S.title[2];
    setText(eLead, S.lead);
    sw.setAttribute('aria-label', S.prodGroup);
    sw.setAttribute('data-prod', prod);
    tabs.forEach(function (b, i) { setText(b, S[PRODS[i]].name); b.setAttribute('aria-pressed', PRODS[i] === prod ? 'true' : 'false'); });
    tray.setAttribute('aria-label', S.wtGroup);
    wBtns.forEach(function (b, i) {
      setText(b.lab, fmt(S.kg, { n: KGS[i] }));
      b.setAttribute('aria-label', fmt(S.weigh, { n: KGS[i] }));
      b.setAttribute('aria-pressed', KGS[i] === sel ? 'true' : 'false');
    });
    imgs.forEach(function (im, i) { im.className = 'sg-photo-img' + (PRODS[i] === prod ? ' sg-on' : ''); });
    setText(eStatus, !sel ? S.idle : fmt(phase === 2 ? S.done : S.weighing, { n: sel }));
    setText(eName, P.name);
    setText(eLine, P.line);
    setText(ePacksT, S.packs);
    setText(eOrderT, sel ? fmt(S.orderKg, { n: sel, short: P.short }) : S.order);
    setText(eDetailsT, S.details);
    aDetails.setAttribute('href', '/products#' + prod);
    aDetails.setAttribute('aria-label', fmt(S.detailsOf, { name: P.name }));
    setText(eOriginT, S.origin);
  }
  function instant() {   // reduced motion: jump straight to the finished picture
    wts.forEach(function (w, i) { w.st = w.kg === sel ? 2 : 0; w.x = SEATX[i]; w.y = ROW; w.lift = 0; w.hint = -1; });
    grains.length = flour.length = dust.length = 0;
    kill = 0; want = false; pour.on = false;
    th = om = phL = omL = phR = omR = 0;
    heap.st = 0; heap.mass = 0; heap.fade = 1;
    if (sel) { fillHeap(sel); heap.st = 2; heap.mass = sel; phase = 2; } else { clearHeap(); phase = 0; }
    ui(); draw();
  }
  function select(kg, user) {
    var w = wts[KGS.indexOf(kg)];
    if (user) touched = true;
    if (sel === kg && phase === 1) return;   // already being weighed
    sel = kg; ref = kg; phase = 1;
    if (reduced) { instant(); return; }
    wts.forEach(function (o) {
      if (o === w) { if (o.st === 0 || o.st === 3) fly(o, 1); }
      else if (o.st === 1 || o.st === 2) fly(o, 3);
    });
    clearRight();
    want = true; wait = 0.28;
    ui(); wake();
  }
  function setProd(p) {
    touched = true;
    if (p === prod) return;
    prod = p;
    if (reduced) { instant(); return; }
    if (sel) { phase = 1; clearRight(); want = true; wait = 0.2; }
    ui(); wake();
  }
  function settled() {
    phase = 2; ui();
    bOrder.classList.remove('sg-pulse');
    void bOrder.offsetWidth;
    bOrder.classList.add('sg-pulse');
    if (demoRun && !touched) {   // after the demonstration, the other weights stir once, to invite a tap
      demoRun = false;
      wts.forEach(function (w, i) { if (w.st === 0) later(function () { if (!touched && w.st === 0) { w.hint = 0; wake(); } }, 350 + i * 170); });
    }
  }

  /* ------------------------------------------------------------------ sizing, visibility, clean-up */
  function fit(force) {
    var w = scene.clientWidth, d = Math.min(2, window.devicePixelRatio || 1);
    if (!w || (!force && w === cssW && d === dpr)) return;
    cssW = w; dpr = d; PX = w / DW * d;
    W = Math.round(w * d); H = Math.round(scene.clientHeight * d);
    bgC.width = fgC.width = W; bgC.height = fgC.height = H;
    build(); paintStatic(); repaintHeap(); draw(); wake();
  }

  var ro = null, io = null, fitRaf = 0;
  function refit() { if (!fitRaf) fitRaf = requestAnimationFrame(function () { fitRaf = 0; if (!dead) fit(false); }); }
  if ('ResizeObserver' in window) { ro = new ResizeObserver(refit); ro.observe(scene); }
  on(window, 'resize', refit);
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(function (es) {
      var e = es[es.length - 1];
      visible = e.isIntersecting;
      if (!visible) { sleep(); return; }
      wake();
      if (!reduced && !demoed && !touched && e.intersectionRatio >= 0.55) {
        demoed = true;   // show once how it works, with the smallest weight
        later(function () { if (!touched && !sel) { demoRun = true; select(1, false); } }, 700);
      }
    }, { threshold: [0, 0.55] });
    io.observe(stage);
  }
  else if (!reduced) later(function () { if (!touched && !sel) { demoRun = true; select(1, false); } }, 900);
  on(document, 'visibilitychange', function () { if (document.hidden) sleep(); else wake(); });

  ui();
  fit(true);
  if (reduced) { sel = 1; ref = 1; instant(); }
  if (document.fonts && document.fonts.load) {   // the engraved numerals want the heading face
    document.fonts.load('700 20px "Playfair Display"').then(function () {
      if (dead || !sp) return;
      for (var i = 0; i < 4; i++) sp.w[i] = buildWeight(i);
      draw();
    }, function () {});
  }

  return {
    setLang: function (l) { if (!dead && STRINGS[l]) { lang = l; ui(); } },
    _step: function (sec) {   // test hook: freeze the loop and advance by hand; a negative value resumes
      frozen = sec >= 0;
      if (!frozen) { wake(); return; }
      sleep();
      for (var t = 0; t < sec - 1e-6; t += 1 / 60) { clock += 1 / 60; step(1 / 60); }
      draw();
    },
    destroy: function () {
      if (dead) return;
      dead = true;
      sleep();
      if (fitRaf) cancelAnimationFrame(fitRaf);
      timers.forEach(clearTimeout); timers.length = 0;
      offs.forEach(function (f) { f(); }); offs.length = 0;
      if (ro) ro.disconnect();
      if (io) io.disconnect();
      bgC.width = bgC.height = fgC.width = fgC.height = heapC.width = heapC.height = 0;
      sp = null;
      if (root.parentNode) root.parentNode.removeChild(root);
    }
  };
}

export { mount, STRINGS };
