/*
 * "Khet se chakki tak": the journey of our wheat, drawn in Canvas 2D and driven by scroll.
 *   our field (sowing → growing → harvest) → khaliyan (threshing) → road → our mill (cleaning, stone chakki,
 *   packing) → delivery at dusk.
 *
 *   const a = mount(hostElement, {});  a.setProgress(p /* 0..1 *\/);  a.destroy();
 *   await renderStill(canvasElement, p);   // one finished frame (reduced motion)
 *
 * The art lives in fieldArt.js, khaliyanArt.js and millArt.js (all drawn in local units, see common.js); this file
 * owns the world: camera, sky, hills, the fields row by row, ground areas, timing and the order things are drawn in.
 *
 * WORLD: every object stands on the ground at a lateral position X and a depth k (k = 1 is the nearest full row;
 * smaller k is farther). On screen it is scaled by k and its offset from the camera is (X − camX)·k, so near things
 * move faster than far ones (real parallax). The horizon is at y = 318 of a 600-unit-tall view; ground y = 318 + 282·k.
 */
import { PI, TAU, clamp, lerp, ss, seg, hash2, mix, rgb, hex, cv, drawSprite, softEllipse, sprite, PAL } from './common.js';

const HZ = 318;
const yAt = (k) => HZ + 282 * k;

/* ------------------------------------------------------------------ art modules (loaded together, each optional) */
let F = {};
let K = {};
let M = {};
let artPromise = null;
// Only the drawing files that exist are loaded, so a missing one just leaves its part out.
const ART_FILES = import.meta.glob('./*Art.js');
function loadArt() {
  if (!artPromise) {
    const safe = (pr) =>
      pr.catch((e) => {
        console.warn('[journey] a drawing module failed to load', e);
        return {};
      });
    const one = (name) => (ART_FILES[`./${name}.js`] ? safe(ART_FILES[`./${name}.js`]()) : Promise.resolve({}));
    artPromise = Promise.all([one('fieldArt'), one('khaliyanArt'), one('millArt')]).then(
      ([f, k, m]) => {
        F = f;
        K = k;
        M = m;
        buildCurves();
      }
    );
  }
  return artPromise;
}

let LOGO = null;
let logoPromise = null;
function loadLogo() {
  if (!logoPromise) {
    logoPromise = new Promise((res) => {
      const im = new Image();
      im.onload = () => {
        LOGO = im;
        res(im);
      };
      im.onerror = () => res(null);
      im.src = '/images/logo.webp';
    });
  }
  return logoPromise;
}

/* ------------------------------------------------------------------ timeline (chapter starts: 0, .13, .28, .43, .58, .70, .86) */
const FIELD_X1 = 1590; // our field is X 0 … 1590 (near rows); beyond it, other farmers' fields
const DRILL = { p0: 0.012, p1: 0.1, x0: -140, x1: 1720 };
// the harvest front runs at a slant: nearer rows are cut further ahead, so the reapers are never hidden
// behind standing wheat in the rows in front of them
const CUT = { p0: 0.335, p1: 0.425, x0: -240, x1: 2000, slope: 600 };
const THR_X = 2010; // thresher
const THR_K = 0.7;
const KH_TRACTOR_X = 1860;
const TRACTOR_K = 0.9;
const MILL_X0 = 3020; // left edge of the mill's front wall
const K_BACK = 0.55;
const K_MACH = 0.62;
const K_FRONT = 0.72;

const drillX = (p) => lerp(DRILL.x0, DRILL.x1, seg(p, DRILL.p0, DRILL.p1));
const sownP = (x) => DRILL.p0 + ((x - DRILL.x0) / (DRILL.x1 - DRILL.x0)) * (DRILL.p1 - DRILL.p0);
function growth(p) {
  if (p < 0.13) return 0.12;
  if (p < 0.28) return lerp(0.12, 0.74, ss(seg(p, 0.13, 0.28)));
  return lerp(0.74, 1, ss(seg(p, 0.28, 0.335)));
}
// our field: sprouts appear behind the seed drill, then everything grows together
function ourG(x, p) {
  if (p >= 0.13) return growth(p);
  return 0.12 * clamp((p - sownP(x) - 0.004) / 0.024, 0, 1);
}
// other farmers' fields, sown about the same time
const farG = (p) => (p < 0.13 ? 0.12 * ss(seg(p, 0.03, 0.125)) : growth(p));
const cutX = (p, k = 0.9) => lerp(CUT.x0, CUT.x1, seg(p, CUT.p0, CUT.p1)) + (k - 0.9) * CUT.slope;
const farCut = (p) => ss(seg(p, 0.37, 0.47));
const KH_NEAR_X1 = 2700;

function millDoorX() {
  const d = M.MILL && M.MILL.door ? M.MILL.door : [100, 230];
  return MILL_X0 + (d[0] + d[1]) / 2;
}
function station(name) {
  const def = { cleaner: 250, chakki: 500, packer: 760 };
  const s = M.STATIONS && typeof M.STATIONS[name] === 'number' ? M.STATIONS[name] : def[name];
  return MILL_X0 + s;
}
// the tractor: parked at the khaliyan, then pulls the loaded trolley to the mill door
const roadP = (p) => ss(seg(p, 0.585, 0.695));
const tractorX = (p) => lerp(KH_TRACTOR_X, millDoorX() + 120, roadP(p));

/* camera: monotone cubic curves through keyframes, rebuilt once the mill's station positions are known */
function monotone(keys) {
  const n = keys.length;
  const xs = keys.map((q) => q[0]);
  const ys = keys.map((q) => q[1]);
  const d = [];
  const m = new Array(n);
  for (let i = 0; i < n - 1; i++) d[i] = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const s2 = a * a + b * b;
    if (s2 > 9) {
      const tt = 3 / Math.sqrt(s2);
      m[i] = tt * a * d[i];
      m[i + 1] = tt * b * d[i];
    }
  }
  return (x) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i];
    const t = (x - xs[i]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}

const ZIN = 1.8; // zoom inside the mill
let camXc = null;
let zoomC = null;
function buildCurves() {
  const door = millDoorX();
  const cl = station('cleaner');
  const ch = station('chakki');
  const pk = station('packer');
  camXc = monotone([
    [0.0, 360],
    [0.06, 600],
    [0.13, 880],
    [0.28, 1000],
    [0.335, 1010],
    [0.385, 1060],
    [0.43, 1300],
    [0.5, 1950],
    [0.58, 1990],
    [0.64, (1990 + door) / 2 + 60],
    [0.7, door + 40],
    [0.74, cl],
    [0.785, cl + 20],
    [0.815, ch],
    [0.86, ch + 10],
    [0.89, pk],
    [0.93, pk + 10],
    [1.0, MILL_X0 + 940],
  ]);
  zoomC = monotone([
    [0.0, 1],
    [0.7, 1],
    [0.74, ZIN],
    [0.93, ZIN],
    [0.985, 1],
    [1.0, 1],
  ]);
}
buildCurves();

/* sky and light through the year and the day */
const SKY = [
  // p, zenith, horizon, sun height (0 horizon … 1 high), sun x (0 … 1 of the screen)
  [0.0, '#A6C5DC', '#F1E4CE', 0.32, 0.2],
  [0.13, '#80B3DA', '#E2EEF2', 0.7, 0.3],
  [0.28, '#77ADDA', '#E6EEE6', 0.82, 0.42],
  [0.43, '#86B2D5', '#F4E2B4', 0.72, 0.52],
  [0.58, '#8CB1CF', '#F5D8A0', 0.55, 0.6],
  [0.7, '#89A6C6', '#F2CD94', 0.42, 0.66],
  [0.86, '#7690B6', '#F0BE86', 0.24, 0.74],
  [1.0, '#3B4A74', '#E59468', 0.02, 0.8],
].map((r) => [r[0], hex(r[1]), hex(r[2]), r[3], r[4]]);
function skyAt(p) {
  let i = 0;
  while (i < SKY.length - 2 && p > SKY[i + 1][0]) i++;
  const a = SKY[i];
  const b = SKY[i + 1];
  const t = ss(seg(p, a[0], b[0]));
  return { top: mix(a[1], b[1], t), hor: mix(a[2], b[2], t), sunH: lerp(a[3], b[3], t), sunX: lerp(a[4], b[4], t) };
}

/* ------------------------------------------------------------------ field tones */
const STUBBLE = [204, 180, 126];
function cropTone(g, cut) {
  let c;
  if (g <= 0.001) c = PAL.soilPlowed;
  else if (g < 0.3) c = mix(PAL.soilSown, PAL.cropGreen, ss(g / 0.3));
  else if (g < 0.74) c = mix(PAL.cropGreen, PAL.cropDeep, ss((g - 0.3) / 0.44));
  else c = mix(mix(PAL.cropDeep, PAL.cropYellow, ss((g - 0.74) / 0.14)), PAL.cropGold, ss((g - 0.88) / 0.12));
  return cut > 0 ? mix(c, STUBBLE, cut) : c;
}
const under = (c) => mix(c, [52, 44, 26], 0.32); // soil seen between plants

/* ------------------------------------------------------------------ static world pieces */
// Rows of plants nearer than k = 0.45, back to front; farther ground is painted as bands.
const ROWS = [];
for (let i = 0; ; i++) {
  const k = 1.27 / (1 + 0.08 * i);
  if (k < 0.45) break;
  ROWS.unshift(k);
}
const CLUMP_SP = 19;
// the crop sprites are drawn a little smaller so ripe wheat comes to about a person's waist-chest, not over their head
const CROP_SCALE = 0.7;

// Places where no crop grows: khaliyan floor, the road, the mill compound.
// The khaliyan is a round threshing floor: centre X, depth z = 1/k, radius in X and in z.
const YARD = { x: 1995, z: 1 / 0.74, rx: 360, rz: 0.36 };
const inYard = (x, k, grow = 1) => {
  const a = (x - YARD.x) / (YARD.rx * grow);
  const b = (1 / k - YARD.z) / (YARD.rz * grow);
  return a * a + b * b < 1;
};
const ZONES = [
  { x0: 2300, x1: 3000, k0: 0.84, k1: 1.02, kind: 'road' },
  { x0: 2960, x1: 4500, k0: 0.48, k1: 1.4, kind: 'compound' },
];
function inZone(x, k) {
  if (inYard(x, k, 1.08)) return true;
  for (let i = 0; i < ZONES.length; i++) {
    const z = ZONES[i];
    if (x > z.x0 && x < z.x1 && k > z.k0 && k < z.k1) return true;
  }
  return false;
}

const TREES = [
  // X, k, variant, scale
  [-420, 0.36, 1, 1.05],
  [300, 0.26, 0, 0.95],
  [880, 0.31, 2, 1.0],
  [1230, 0.4, 1, 1.0],
  [1610, 0.5, 0, 1.1],
  [2290, 0.47, 1, 1.0],
  [2560, 0.36, 2, 0.95],
  [2880, 0.43, 0, 0.9],
  [4160, 0.46, 1, 1.0],
  [4420, 0.38, 2, 1.0],
];
const POLES = [];
for (let x = 2380; x < 2980; x += 290) POLES.push(x);
for (let x = 4170; x < 5200; x += 290) POLES.push(x);
const POLE_K = 0.82;

/* ------------------------------------------------------------------ cached sprites */
const cache = { B: 0, crop: null, kh: null, khB: 0, khJob: 0, cloud: null, noise: null };
// The khaliyan sprites (trees, stack, heap…) are drawn at k <= 0.8, so they need less detail than the crop.
const khScale = (B) => Math.min(B * 0.8, 2.6);
function bakeKh(B) {
  cache.kh = K.makeKhaliyanSprites ? K.makeKhaliyanSprites(khScale(B)) : null;
  cache.khB = B;
}
// The mill drawings paint their still parts into images the first time they are drawn at a scale. Do that ahead,
// in idle time, at the scales the scroll will use, so the zoom into the mill does not stutter.
function warmMill(B) {
  if (!M.drawChakki || typeof document === 'undefined') return;
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 4;
  const g = c.getContext('2d');
  const base = B / 1.25;
  const jobs = [
    [base * K_FRONT, (x) => M.drawFacade && M.drawFacade(x, { alpha: 1, logo: LOGO, t: 0 })],
    [base * ZIN * K_BACK, (x) => M.drawBackWall && M.drawBackWall(x, { t: 0 })],
    [base * ZIN * K_MACH, (x) => M.drawCleaner && M.drawCleaner(x, { t: 0, run: 1 })],
    [base * ZIN * K_MACH, (x) => M.drawChakki(x, { t: 0, run: 1, flour: 0.5 })],
    [base * ZIN * K_MACH, (x) => M.drawPacker && M.drawPacker(x, { t: 0, run: 1, stack: 4, logo: LOGO })],
    [base * ZIN * K_FRONT, (x) => M.drawFacade && M.drawFacade(x, { alpha: 0.5, logo: LOGO, t: 0 })],
  ];
  const next = () => {
    const j = jobs.shift();
    if (!j) return;
    g.setTransform(j[0], 0, 0, j[0], 0, 0);
    try {
      j[1](g);
    } catch (e) {
      /* only a warm-up */
    }
    idle(next);
  };
  idle(next);
}
const idle = (fn) => (typeof requestIdleCallback === 'function' ? requestIdleCallback(fn, { timeout: 600 }) : setTimeout(fn, 40));
// lazy: the khaliyan set (about 0.3 s of work) is made when the browser is idle, so scrolling never stalls
function bake(B, lazy = false) {
  B = clamp(B, 1, 4);
  if (!cache.crop || Math.abs(B - cache.B) / cache.B >= 0.3) {
    cache.B = B;
    cache.crop = F.makeCropSprites ? F.makeCropSprites(B) : null;
    cache.cloud = makeClouds(Math.min(B, 2));
    if (!cache.noise) cache.noise = makeNoise();
  }
  if (cache.kh && Math.abs(B - cache.khB) / cache.khB < 0.3) return;
  if (!lazy) {
    bakeKh(B);
    return;
  }
  if (cache.khJob) return;
  const run = () => {
    cache.khJob = 0;
    bakeKh(cache.B);
    warmMill(cache.B);
  };
  cache.khJob =
    typeof requestIdleCallback === 'function' ? requestIdleCallback(run, { timeout: 400 }) : setTimeout(run, 30);
}
function makeClouds(B) {
  const out = [];
  for (let v = 0; v < 3; v++) {
    out.push(
      sprite(420, 190, 210, 130, B, (g) => {
        const q = mulberry(17 + v * 31);
        for (let i = 0; i < 16; i++) {
          const x = (q() - 0.5) * 220;
          const y = -q() * 28 - (1 - Math.abs(x) / 120) * 26;
          const r = 16 + q() * 26;
          softEllipse(g, x, y, r * 1.5, r, [255, 255, 255], 0.45);
        }
        for (let i = 0; i < 6; i++) softEllipse(g, (q() - 0.5) * 180, 6 + q() * 6, 70, 14, [214, 222, 232], 0.22);
      })
    );
  }
  return out;
}
function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function makeNoise() {
  const c = cv(160, 160);
  const g = c.getContext('2d');
  const q = mulberry(7);
  for (let i = 0; i < 900; i++) {
    const light = q() < 0.5;
    g.fillStyle = light ? `rgba(255,248,230,${0.05 + q() * 0.08})` : `rgba(60,40,20,${0.05 + q() * 0.08})`;
    const w = 1 + q() * 3;
    g.fillRect(q() * 160, q() * 160, w, w * (0.4 + q() * 0.6));
  }
  return c;
}

/* ------------------------------------------------------------------ the frame */
// view: camX, PZ (device px per unit at k = 1), OX, OY (device px of X = camX, y = 0), w, h (device px)
function proj(v, x, k, yOff = 0) {
  return [v.OX + (x - v.camX) * k * v.PZ, v.OY + (yAt(k) + yOff * k) * v.PZ];
}
function place(ctx, v, x, k) {
  ctx.setTransform(v.PZ * k, 0, 0, v.PZ * k, v.OX + (x - v.camX) * k * v.PZ, v.OY + yAt(k) * v.PZ);
}
// world X range visible at depth k (with a margin in local units)
function xRange(v, k, pad = 40) {
  return [v.camX + (0 - v.OX) / (k * v.PZ) - pad, v.camX + (v.w - v.OX) / (k * v.PZ) + pad];
}

function view(cssW, cssH, dpr, p) {
  // Landscape screens show 600 units of height. Tall phone screens are zoomed in a little (at least 560 units wide
  // or 900 tall, whichever is closer) and use the extra height for more foreground.
  const S = Math.min(cssH / 600, Math.max(cssW / 560, cssH / 900));
  const zoom = zoomC(p);
  const PZ = dpr * S * zoom;
  const zf = clamp((zoom - 1) / (ZIN - 1), 0, 1);
  const extra = cssH / S - 600;
  const bottomY = lerp(600, 540, zf) + extra * lerp(0.45, 0.2, zf); // keep the ground clear of the dots and buttons at the bottom
  const w = Math.round(cssW * dpr);
  const h = Math.round(cssH * dpr);
  const narrow = clamp((1.1 - cssW / cssH) / 0.6, 0, 1);
  // tall phone screens end on the door and the loaded van instead of the open road
  let camX = camXc(p) - narrow * 160 * ss(seg(p, 0.93, 1));
  // a narrow screen sees little of the field, so while sowing the camera follows the tractor and then drifts back
  const follow = narrow * ss(seg(p, 0.005, 0.03)) * (1 - ss(seg(p, 0.1, 0.2)));
  if (follow > 0) camX += follow * Math.max(0, Math.min(drillX(p) - 60, 1300) - camX);
  return { camX, zoom, PZ, OX: w / 2, OY: h - bottomY * PZ, w, h, S, dpr };
}

function drawFrame(ctx, v, p, t) {
  const sky = skyAt(p);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const horY = v.OY + HZ * v.PZ;

  // sky
  const sg = ctx.createLinearGradient(0, Math.min(0, horY - 600 * v.PZ), 0, horY);
  sg.addColorStop(0, rgb(sky.top));
  sg.addColorStop(0.7, rgb(mix(sky.top, sky.hor, 0.55)));
  sg.addColorStop(1, rgb(sky.hor));
  ctx.fillStyle = sg;
  ctx.fillRect(0, 0, v.w, Math.ceil(horY) + 2);

  // stars at dusk
  const night = ss(seg(p, 0.94, 1));
  if (night > 0) {
    for (let i = 0; i < 70; i++) {
      const sx = hash2(i, 3) * v.w;
      const sy = hash2(i, 5) * horY * 0.6;
      ctx.fillStyle = `rgba(255,250,235,${(0.25 + 0.5 * hash2(i, 9)) * night * (0.75 + 0.25 * Math.sin(t * 2 + i))})`;
      ctx.fillRect(sx, sy, 1.4 * v.dpr, 1.4 * v.dpr);
    }
  }

  // sun
  const sunX = v.w * sky.sunX;
  const sunY = horY - (40 + sky.sunH * 300) * v.PZ * 0.9;
  const dusk = ss(seg(p, 0.8, 1));
  const sunCol = mix([255, 246, 220], [255, 170, 90], dusk);
  softEllipse(ctx, sunX, sunY, 260 * v.PZ, 260 * v.PZ, sunCol, 0.22);
  softEllipse(ctx, sunX, sunY, 70 * v.PZ, 70 * v.PZ, sunCol, 0.45);
  ctx.fillStyle = rgb(mix([255, 252, 238], [255, 196, 120], dusk), 0.95 * (1 - ss(seg(p, 0.985, 1))));
  ctx.beginPath();
  ctx.arc(sunX, sunY, 16 * v.PZ, 0, TAU);
  ctx.fill();

  // clouds (slow drift, almost no parallax)
  if (cache.cloud) {
    for (let i = 0; i < 6; i++) {
      const span = 2600;
      const cx = ((((hash2(i, 1) * span + t * (4 + i)) - v.camX * 0.03) % span) + span) % span - span / 2;
      const cy = 90 + hash2(i, 2) * 120;
      const sc = 0.7 + hash2(i, 4) * 0.7;
      ctx.globalAlpha = 0.75 - dusk * 0.35;
      ctx.setTransform(v.PZ * sc, 0, 0, v.PZ * sc, v.OX + cx * v.PZ, v.OY + cy * v.PZ);
      drawSprite(ctx, cache.cloud[i % 3]);
    }
    ctx.globalAlpha = 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  // hills (Satpura-like ridges far away), two layers
  hills(ctx, v, 0.012, 62, mix(mix([120, 138, 160], sky.hor, 0.45), [70, 70, 100], dusk * 0.4), horY, 11);
  hills(ctx, v, 0.03, 30, mix(mix([104, 128, 112], sky.hor, 0.3), [60, 60, 80], dusk * 0.45), horY, 37);
  treeLine(ctx, v, sky, dusk, horY);

  // far fields: bands from the horizon to k = 0.45
  const fg = farG(p);
  const fc = farCut(p);
  const farTone = cropTone(fg, fc);
  let prevY = horY;
  const N = 40;
  for (let j = 1; j <= N; j++) {
    const k = 0.006 * Math.pow(0.46 / 0.006, j / N);
    const y = v.OY + yAt(k) * v.PZ;
    const haze = 1 - ss(seg(k, 0.006, 0.32));
    ctx.fillStyle = rgb(mix(mix(farTone, under(farTone), 0.35), sky.hor, 0.6 * haze));
    ctx.fillRect(0, prevY, v.w, y - prevY + 1);
    prevY = y;
  }
  // other farmers' plots far away, in slightly different shades, with soft edges
  for (let j = 0; j < 9; j++) {
    const k = 0.03 + j * 0.045;
    const [x0, x1] = xRange(v, k, 0);
    const step = 700;
    for (let X = Math.floor(x0 / step) * step; X < x1 + step; X += step) {
      const hsh = hash2(Math.round(X / step), j + 3);
      if (hsh < 0.4) continue;
      const c = proj(v, X + hsh * 200, k);
      const haze = 1 - ss(seg(k, 0.006, 0.32));
      const tone = hsh < 0.7 ? mix(farTone, [250, 236, 190], 0.25) : mix(farTone, [40, 58, 28], 0.3);
      softEllipse(ctx, c[0], c[1], (180 + hsh * 260) * k * v.PZ, 10 * k * v.PZ + 2, mix(tone, sky.hor, 0.5 * haze), 0.35);
    }
  }
  if (cache.noise) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    const km = 0.2;
    ctx.setTransform(v.PZ * km * 0.6, 0, 0, v.PZ * km * 0.18, v.OX - v.camX * km * v.PZ, horY);
    ctx.fillStyle = ctx.createPattern(cache.noise, 'repeat');
    const [ax0, ax1] = xRange(v, km, 200);
    ctx.fillRect(ax0 / 0.6, 0, (ax1 - ax0) / 0.6, (prevY - horY) / (v.PZ * km * 0.18));
    ctx.restore();
  }
  // near ground base, under the plant rows
  const ng = ctx.createLinearGradient(0, prevY, 0, v.h);
  ng.addColorStop(0, rgb(under(farTone)));
  ng.addColorStop(1, rgb(mix(under(farTone), [40, 30, 18], 0.25)));
  ctx.fillStyle = ng;
  ctx.fillRect(0, prevY, v.w, v.h - prevY);

  // our field strips (sown soil, harvested ground) and the clear areas
  groundStrips(ctx, v, p);
  zonesGround(ctx, v, p);

  // haze over the far ground
  const hz = ctx.createLinearGradient(0, horY - 2, 0, horY + 90 * v.PZ);
  hz.addColorStop(0, rgb(sky.hor, 0.55));
  hz.addColorStop(1, rgb(sky.hor, 0));
  ctx.fillStyle = hz;
  ctx.fillRect(0, horY - 2, v.w, 90 * v.PZ + 2);

  // village lights far away, behind everything standing on the ground
  const vglow = ss(seg(p, 0.9, 1));
  if (vglow > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = 0; i < 34; i++) {
      const k = 0.026 + hash2(i, 43) * 0.012;
      const X = 3960 + (hash2(i, 41) - 0.5) * 30000;
      const [sx, sy] = proj(v, X, k, -70 - hash2(i, 47) * 90);
      if (sx < -10 || sx > v.w + 10) continue;
      softEllipse(ctx, sx, sy, 5 * v.dpr, 5 * v.dpr, [255, 204, 128], 0.8 * vglow);
      ctx.fillStyle = `rgba(255,226,170,${vglow})`;
      ctx.fillRect(sx - v.dpr, sy - v.dpr, 2 * v.dpr, 2 * v.dpr);
    }
    ctx.restore();
  }

  // objects and plant rows, back to front
  const objs = sceneObjects(v, p, t);
  objs.sort((a, b) => a.k - b.k);
  let oi = 0;
  const wind = 0.6 + 0.4 * Math.sin(t * 0.37) * Math.sin(t * 0.21 + 1);
  for (let r = 0; r < ROWS.length; r++) {
    const k = ROWS[r];
    while (oi < objs.length && objs[oi].k <= k) drawObj(ctx, v, objs[oi++]);
    plantRow(ctx, v, p, t, r, k, wind);
  }
  while (oi < objs.length) drawObj(ctx, v, objs[oi++]);

  // light of the hour: morning haze, golden afternoon, dusk
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const morning = 1 - ss(seg(p, 0, 0.12));
  if (morning > 0) {
    ctx.fillStyle = `rgba(236,238,246,${0.1 * morning})`;
    ctx.fillRect(0, 0, v.w, v.h);
  }
  const golden = ss(seg(p, 0.3, 0.5)) * (1 - ss(seg(p, 0.8, 0.95)));
  if (golden > 0) {
    ctx.fillStyle = `rgba(255,186,90,${0.07 * golden})`;
    ctx.fillRect(0, 0, v.w, v.h);
  }
  const dark = 0.42 * ss(seg(p, 0.9, 1));
  if (dark > 0) {
    ctx.fillStyle = `rgba(22,26,62,${dark})`;
    ctx.fillRect(0, 0, v.w, v.h);
  }

  // lights after the dusk overlay
  const glow = ss(seg(p, 0.9, 1));
  if (glow > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (M.drawFacadeLights) {
      place(ctx, v, MILL_X0, K_FRONT);
      M.drawFacadeLights(ctx, { glow });
    }
    const tr = truckState(p);
    if (M.drawTruckLights) {
      place(ctx, v, tr.x, tr.k);
      M.drawTruckLights(ctx, { glow });
    }
    ctx.restore();
  }

  // soft vignette
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const vg = ctx.createRadialGradient(v.w / 2, v.h * 0.55, Math.min(v.w, v.h) * 0.35, v.w / 2, v.h * 0.55, Math.max(v.w, v.h) * 0.8);
  vg.addColorStop(0, 'rgba(30,20,10,0)');
  vg.addColorStop(1, 'rgba(30,20,10,0.22)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, v.w, v.h);
}

function hills(ctx, v, k, height, col, horY, seed) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.beginPath();
  ctx.moveTo(0, horY + 2);
  const step = 10 * v.dpr;
  for (let sx = 0; sx <= v.w + step; sx += step) {
    const X = v.camX + (sx - v.OX) / (k * v.PZ);
    const u = X * k * 0.004;
    let hgt = 0.55 + 0.25 * Math.sin(u * 1.3 + seed) + 0.15 * Math.sin(u * 3.1 + seed * 2) + 0.07 * Math.sin(u * 7.7 + seed * 3);
    hgt = Math.max(0.08, hgt);
    ctx.lineTo(sx, horY - hgt * height * v.PZ);
  }
  ctx.lineTo(v.w + step, horY + 2);
  ctx.closePath();
  const gr = ctx.createLinearGradient(0, horY - height * v.PZ, 0, horY);
  gr.addColorStop(0, rgb(col));
  gr.addColorStop(1, rgb(mix(col, [240, 230, 210], 0.25)));
  ctx.fillStyle = gr;
  ctx.fill();
}

function treeLine(ctx, v, sky, dusk, horY) {
  // a soft band of distant trees and villages along the horizon
  const k = 0.03;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.beginPath();
  const step = 6 * v.dpr;
  ctx.moveTo(0, horY + 3);
  for (let sx = 0; sx <= v.w + step; sx += step) {
    const X = v.camX + (sx - v.OX) / (k * v.PZ);
    const i = Math.floor(X / 140);
    const f = X / 140 - i;
    const h0 = hash2(i, 77);
    const h1 = hash2(i + 1, 77);
    const bump = Math.sin(f * PI) * (0.4 + 0.6 * h0);
    const hgt = (h0 < 0.18 ? 0.15 : 0.45 + 0.55 * lerp(h0, h1, f)) * (0.6 + 0.4 * bump);
    ctx.lineTo(sx, horY - hgt * 9 * v.PZ);
  }
  ctx.lineTo(v.w + step, horY + 3);
  ctx.closePath();
  ctx.fillStyle = rgb(mix(mix([72, 96, 70], sky.hor, 0.5), [40, 40, 60], dusk * 0.5));
  ctx.fill();
}

// darker sown soil behind the seed drill, stubble ground after the harvest (our field only)
function groundStrips(ctx, v, p) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const kNear = 1.4;
  const kFar = 0.45;
  const strip = (x0, x1, col, a) => {
    const lo = Math.max(x0, -100000);
    if (x1 <= lo) return;
    ctx.fillStyle = rgb(col, a);
    ctx.beginPath();
    const A = proj(v, lo, kFar);
    const B = proj(v, x1, kFar);
    const C = proj(v, x1, kNear);
    const D = proj(v, lo, kNear);
    ctx.moveTo(A[0], A[1]);
    ctx.lineTo(B[0], B[1]);
    ctx.lineTo(C[0], C[1]);
    ctx.lineTo(D[0], D[1]);
    ctx.closePath();
    ctx.fill();
  };
  if (p < 0.14) {
    // whole field ploughed; sown part darker
    strip(0, FIELD_X1, PAL.soilPlowed, 1);
    const dx = clamp(drillX(p) - 60, 0, FIELD_X1);
    if (dx > 0) strip(0, dx, mix(PAL.soilSown, PAL.cropGreen, ss(seg(p, 0.06, 0.13)) * 0.45), 1);
  }
  if (p > CUT.p0) {
    // stubble ground up to the slanted harvest front
    const N = 10;
    const pts = [];
    for (let i = 0; i <= N; i++) {
      const k = lerp(kFar, kNear, i / N);
      pts.push(proj(v, clamp(cutX(p, k), 0, FIELD_X1), k));
    }
    ctx.fillStyle = rgb(mix(STUBBLE, [120, 96, 60], 0.3), 1);
    ctx.beginPath();
    const a0 = proj(v, 0, kFar);
    const a1 = proj(v, 0, kNear);
    ctx.moveTo(a0[0], a0[1]);
    for (const q of pts) ctx.lineTo(q[0], q[1]);
    ctx.lineTo(a1[0], a1[1]);
    ctx.closePath();
    ctx.fill();
  }
  // furrows across the field while the soil shows
  const show = 1 - ss(seg(p, 0.13, 0.2));
  if (show > 0) {
    for (let r = 0; r < ROWS.length; r++) {
      const k = ROWS[r];
      const a = proj(v, 0, k);
      const b = proj(v, FIELD_X1, k);
      ctx.fillStyle = `rgba(60,40,22,${0.22 * show})`;
      ctx.fillRect(a[0], a[1] - 2.2 * k * v.PZ, b[0] - a[0], 2.2 * k * v.PZ);
      ctx.fillStyle = `rgba(255,236,200,${0.1 * show})`;
      ctx.fillRect(a[0], a[1] - 4.4 * k * v.PZ, b[0] - a[0], 1.4 * k * v.PZ);
    }
  }
}

function zonesGround(ctx, v, p) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  yardGround(ctx, v);
  for (const z of ZONES) {
    const k0 = z.k0;
    const k1 = Math.min(z.k1, 1.6);
    const A = proj(v, z.x0, k0);
    const B = proj(v, z.x1, k0);
    const C = proj(v, z.x1, k1);
    const D = proj(v, z.x0, k1);
    if (Math.max(A[0], D[0]) > v.w + 50 && Math.min(A[0], D[0]) > v.w + 50) continue;
    if (Math.max(B[0], C[0]) < -50) continue;
    let col;
    if (z.kind === 'road') col = mix(PAL.soilDry, [150, 120, 86], 0.25);
    else col = mix(PAL.soilDry, [170, 160, 140], 0.35);
    const gr = ctx.createLinearGradient(0, A[1], 0, C[1]);
    gr.addColorStop(0, rgb(mix(col, [200, 190, 170], 0.25)));
    gr.addColorStop(1, rgb(mix(col, [90, 70, 45], 0.18)));
    ctx.fillStyle = gr;
    ctx.beginPath();
    // soft, slightly irregular edges for the yard; straight for the road and compound
    ctx.moveTo(A[0], A[1]);
    ctx.lineTo(B[0], B[1]);
    ctx.lineTo(C[0], C[1]);
    ctx.lineTo(D[0], D[1]);
    ctx.closePath();
    ctx.fill();
    // soften the edges a little
    ctx.strokeStyle = rgb(mix(col, [120, 96, 64], 0.2), 0.35);
    ctx.lineWidth = 10 * k0 * v.PZ;
    ctx.lineJoin = 'round';
    ctx.stroke();
    // texture anchored to the ground
    if (cache.noise) {
      ctx.save();
      ctx.clip();
      const km = (k0 + k1) / 2;
      const pat = ctx.createPattern(cache.noise, 'repeat');
      ctx.setTransform(v.PZ * km * 0.5, 0, 0, v.PZ * km * 0.35, v.OX + (0 - v.camX) * km * v.PZ, A[1]);
      ctx.fillStyle = pat;
      ctx.fillRect((z.x0 - 200) / 0.5, -200, (z.x1 - z.x0 + 400) / 0.5, 2000);
      ctx.restore();
    }
    if (z.kind === 'road') {
      // wheel ruts
      for (const kk of [0.885, 0.975]) {
        const a = proj(v, z.x0, kk);
        const b = proj(v, z.x1 + 1600, kk);
        ctx.fillStyle = 'rgba(90,66,40,0.22)';
        ctx.fillRect(a[0], a[1] - 3 * kk * v.PZ, b[0] - a[0], 6 * kk * v.PZ);
      }
    }
  }
  // the bund between our field and the khaliyan
  const a = proj(v, FIELD_X1 + 30, 0.45);
  const b = proj(v, FIELD_X1 + 30, 1.4);
  ctx.strokeStyle = 'rgba(150,120,80,0.55)';
  ctx.lineWidth = 9 * v.PZ;
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(b[0], b[1]);
  ctx.stroke();
}

function yardGround(ctx, v) {
  const pts = [];
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * TAU;
    const r = 1 + 0.035 * Math.sin(a * 5 + 1) + 0.02 * Math.sin(a * 11);
    const k = 1 / (YARD.z + Math.sin(a) * YARD.rz * r);
    pts.push(proj(v, YARD.x + Math.cos(a) * YARD.rx * r, k));
  }
  const minX = Math.min(...pts.map((q) => q[0]));
  const maxX = Math.max(...pts.map((q) => q[0]));
  if (maxX < -20 || minX > v.w + 20) return;
  const top = Math.min(...pts.map((q) => q[1]));
  const bot = Math.max(...pts.map((q) => q[1]));
  ctx.save();
  ctx.beginPath();
  pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
  ctx.closePath();
  // a rim of trodden straw and dust around the floor
  ctx.strokeStyle = rgb(mix(PAL.straw, PAL.soilDry, 0.5), 0.55);
  ctx.lineWidth = 16 * 0.74 * v.PZ;
  ctx.lineJoin = 'round';
  ctx.stroke();
  const gr = ctx.createLinearGradient(0, top, 0, bot);
  gr.addColorStop(0, rgb(mix(PAL.yard, [215, 200, 170], 0.3)));
  gr.addColorStop(1, rgb(mix(PAL.yard, [150, 118, 80], 0.22)));
  ctx.fillStyle = gr;
  ctx.fill();
  ctx.clip();
  const c = proj(v, YARD.x - 40, 1 / YARD.z);
  softEllipse(ctx, c[0], c[1], YARD.rx * 0.7 * (1 / YARD.z) * v.PZ, (bot - top) * 0.3, [246, 232, 198], 0.45);
  if (cache.noise) {
    const km = 1 / YARD.z;
    ctx.setTransform(v.PZ * km * 0.5, 0, 0, v.PZ * km * 0.3, v.OX - v.camX * km * v.PZ, top);
    ctx.fillStyle = ctx.createPattern(cache.noise, 'repeat');
    ctx.fillRect((YARD.x - 600) / 0.5, -50, 2400 / 0.5, 2000);
  }
  ctx.restore();
}

function plantRow(ctx, v, p, t, r, k, wind) {
  const S = cache.crop;
  if (!S) return;
  const [x0, x1] = xRange(v, k, 30);
  const off = hash2(r, 101) * CLUMP_SP;
  const i0 = Math.floor((x0 - off) / CLUMP_SP);
  const i1 = Math.ceil((x1 - off) / CLUMP_SP);
  const cx = cutX(p, k);
  const fcut = farCut(p);
  const khCut = ss(seg(p, 0.37, 0.425));
  const ourGrow = p >= 0.13 ? growth(p) : -1;
  const fg = farG(p);
  const y = v.OY + yAt(k) * v.PZ;
  const sc = v.PZ * k;
  const lv = F.cropLevel;
  const ch = F.cropHeight;
  const levels = F.CROP_LEVELS;
  const sheafRow = r % 3 === 1 && k > 0.55;
  const collect = seg(p, 0.432, 0.49);
  for (let i = i0; i <= i1; i++) {
    const h = hash2(i, r);
    const X = off + i * CLUMP_SP + (h - 0.5) * CLUMP_SP * 0.7;
    if (inZone(X, k)) continue;
    const ours = X > 0 && X < FIELD_X1;
    let cut;
    let g;
    if (ours) {
      cut = X < cx;
      g = ourGrow >= 0 ? ourGrow : ourG(X, p);
    } else if (X >= FIELD_X1 && X < KH_NEAR_X1) {
      // the plots around our khaliyan are cut just before the camera gets there
      cut = hash2(i, r + 57) < khCut;
      g = fg;
    } else {
      cut = hash2(i, r + 57) < fcut;
      g = fg;
    }
    const sx = v.OX + (X - v.camX) * sc;
    const v3 = (h * 3) | 0;
    if (cut) {
      ctx.setTransform(sc, 0, 0, sc, sx, y);
      drawSprite(ctx, S.stubble[v3]);
      if (ours && sheafRow && (i & 3) === 0) {
        const a = 1 - ss((collect - hash2(i, r + 9) * 0.7) / 0.3);
        if (a > 0.02) {
          ctx.globalAlpha = a;
          drawSprite(ctx, S.sheaf[v3]);
          ctx.globalAlpha = 1;
        }
      }
      continue;
    }
    if (g <= 0.02) continue;
    const li = lv(g);
    const spr = S.clump[li] && S.clump[li][v3];
    if (!spr) continue;
    const hs = ch(g) / ch(levels[li]);
    const cs = sc * CROP_SCALE;
    const sway = (Math.sin(t * 1.7 + X * 0.012 + r * 0.6) * 0.05 + Math.sin(t * 0.9 + X * 0.004) * 0.04) * wind * (g > 0.3 ? 1 : 0.4);
    ctx.setTransform(cs, 0, -sway * cs, cs * hs, sx, y);
    drawSprite(ctx, spr);
  }
}

/* ------------------------------------------------------------------ objects in the scene at progress p */
// The delivery van waits beside the mill, loaded; at the very end the page lifts a pack out of it (see anchor()).
const TRUCK = { x: MILL_X0 + 820, k: 0.93, cargo: [14, -88] };
function truckState() {
  return { x: TRUCK.x, k: TRUCK.k, wheel: 0 };
}

function sceneObjects(v, p, t) {
  const o = [];
  const add = (x, k, draw, wPad = 400) => {
    const [x0, x1] = xRange(v, k, wPad);
    if (x < x0 || x > x1) return;
    o.push({ x, k, draw });
  };
  const KS = cache.kh;

  // trees
  if (KS && KS.tree) {
    for (const [x, k, vv, scl] of TREES) add(x, k, (c) => drawSprite(c, KS.tree[vv % KS.tree.length], scl, scl), 300);
  }
  // electricity poles along the road
  for (const x of POLES) add(x, POLE_K, (c) => pole(c), 60);
  wires(o, v);

  // sowing: tractor with seed drill
  if (p < 0.13 && F.drawTractor) {
    const x = drillX(p);
    add(x, 0.8, (c) => F.drawTractor(c, { wheel: x / 30, t, attach: 'drill', sowing: p > DRILL.p0 && p < DRILL.p1 }), 300);
  }
  // a farmer watering / walking the field while it grows
  if (p > 0.15 && p < 0.3 && F.drawPerson) {
    const x = lerp(700, 1150, seg(p, 0.15, 0.3));
    add(x, 0.8, (c) => F.drawPerson(c, { pose: 'stand', t, variant: 1, facing: 1 }), 100);
  }
  // harvest: three people cutting along the edge of the standing crop
  if (p > CUT.p0 - 0.004 && p < CUT.p1 + 0.004 && F.drawPerson) {
    [
      [34, 0.64, 0],
      [38, 0.82, 2],
      [36, 1.0, 1],
    ].forEach(([d, k, vv]) => {
      const x = cutX(p, k) - d;
      if (x > 0 && x < FIELD_X1) add(x, k, (c) => F.drawPerson(c, { pose: 'reap', t, variant: vv, facing: 1 }), 100);
    });
  }
  // bundles carried to the khaliyan
  if (F.drawPerson) {
    [
      [0, 0.86, 0],
      [1, 1.02, 2],
    ].forEach(([i, k, vv]) => {
      const q = seg(p, 0.43 + i * 0.012, 0.5 + i * 0.012);
      if (q > 0 && q < 1) add(lerp(1250, 1790, q), k, (c) => F.drawPerson(c, { pose: 'carry', t, variant: vv, facing: 1 }), 100);
    });
  }

  // khaliyan
  if (KS) {
    const inS = ss(seg(p, 0.44, 0.5));
    const used = ss(seg(p, 0.5, 0.575));
    const stack = inS * (1 - 0.75 * used);
    if (stack > 0.01 && KS.stack) add(1790, 0.6, (c) => drawSprite(c, KS.stack, 0.45 + 0.55 * stack, stack), 300);
    const chaff = ss(seg(p, 0.5, 0.575));
    if (chaff > 0.01 && KS.chaff) add(THR_X + 200, THR_K + 0.005, (c) => drawSprite(c, KS.chaff, 0.4 + 0.6 * chaff, chaff), 300);
    const heap = ss(seg(p, 0.505, 0.57)) * (1 - 0.4 * ss(seg(p, 0.565, 0.585)));
    const go = K.THRESHER && K.THRESHER.grainOut ? K.THRESHER.grainOut[0] : 70;
    if (heap > 0.01 && KS.heap) add(THR_X + go, THR_K + 0.03, (c) => drawSprite(c, KS.heap, 0.45 + 0.55 * heap, heap), 200);
    // bags filled beside the heap, then loaded into the trolley
    if (KS.bag) {
      const filled = Math.floor(7 * ss(seg(p, 0.53, 0.572)));
      const loaded = Math.floor(7 * seg(p, 0.574, 0.586));
      for (let b = loaded; b < filled; b++) {
        add(THR_X + go + 80 + (b % 4) * 30 + (b > 3 ? 14 : 0), 0.8 + (b > 3 ? 0.05 : 0), (c) => drawSprite(c, KS.bag[b % 2]), 60);
      }
    }
  }
  if (K.drawThresher) {
    const run = ss(seg(p, 0.485, 0.5)) * (1 - ss(seg(p, 0.565, 0.58)));
    add(THR_X, THR_K, (c) => K.drawThresher(c, { t, run }), 300);
    if (run > 0.02 && F.drawPerson) {
      const fx = K.THRESHER && K.THRESHER.feed ? K.THRESHER.feed[0] : -110;
      add(THR_X + fx - 46, THR_K + 0.015, (c) => F.drawPerson(c, { pose: 'feed', t, variant: 0, facing: 1 }), 100);
    }
  }
  // the tractor: drives the thresher, then pulls the trolley to the mill
  if (p >= 0.13 && F.drawTractor) {
    const x = tractorX(p);
    const load = p < 0.7 ? seg(p, 0.574, 0.586) : 1 - seg(p, 0.7, 0.726);
    add(x, TRACTOR_K, (c) => F.drawTractor(c, { wheel: x / 30, t, attach: 'trolley', load }), 400);
  }

  // the mill
  const fa = 1 - ss(seg(p, 0.7, 0.735)) * (1 - ss(seg(p, 0.915, 0.95)));
  const inside = fa < 0.999;
  if (inside) {
    if (M.drawBackWall) add(MILL_X0, K_BACK, (c) => M.drawBackWall(c, { t }), 1200);
    o.push({ x: MILL_X0, k: K_BACK + 0.001, raw: true, draw: (c) => room(c, v) });
    if (M.drawCleaner) add(station('cleaner'), K_MACH, (c) => M.drawCleaner(c, { t, run: ss(seg(p, 0.715, 0.735)) * (1 - ss(seg(p, 0.8, 0.82))) }), 300);
    if (M.drawChakki)
      add(station('chakki'), K_MACH, (c) => M.drawChakki(c, { t, run: ss(seg(p, 0.76, 0.785)) * (1 - ss(seg(p, 0.88, 0.9))), flour: ss(seg(p, 0.785, 0.86)) }), 300);
    if (M.drawPacker)
      add(station('packer'), K_MACH, (c) =>
        M.drawPacker(c, { t, run: ss(seg(p, 0.85, 0.87)) * (1 - ss(seg(p, 0.935, 0.95))), stack: lerp(2, 16, ss(seg(p, 0.87, 0.93))), logo: LOGO }), 300);
  }
  if (M.drawFacade) add(MILL_X0, K_FRONT, (c) => M.drawFacade(c, { alpha: fa, logo: LOGO, t }), 1400);
  if (M.drawTruck) {
    const tr = truckState(p);
    add(tr.x, tr.k, (c) => M.drawTruck(c, { wheel: tr.wheel, t }), 300);
  }
  beltObj(o, v, p, t);
  // inside the mill, everything in front of the front wall (tractor, truck, poles) fades away like a cutaway
  const ff = 1 - ss(seg(p, 0.722, 0.742)) * (1 - ss(seg(p, 0.925, 0.95)));
  if (ff < 0.999) {
    return o.filter((ob) => ob.k <= K_FRONT + 0.005 || ff > 0.01).map((ob) => {
      if (ob.k <= K_FRONT + 0.005) return ob;
      const d = ob.draw;
      return { ...ob, draw: (c) => { c.globalAlpha *= ff; d(c); } };
    });
  }
  return o;
}

// The room inside the mill: floor, side walls and ceiling between the back wall (k 0.55) and the front wall (k 0.72).
function room(ctx, v) {
  const R = M.ROOM || { floor: [176, 168, 154], wall: [222, 208, 176], ceiling: [196, 186, 166] };
  const W = (M.MILL && M.MILL.width) || 980;
  const H = (M.MILL && M.MILL.wallH) || 300;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const P = (x, k, y) => proj(v, MILL_X0 + x, k, y);
  const quad = (a, b, c, d, fill) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.lineTo(c[0], c[1]);
    ctx.lineTo(d[0], d[1]);
    ctx.closePath();
    ctx.fill();
  };
  const f0 = P(0, K_BACK, 0);
  const f1 = P(W, K_BACK, 0);
  const f2 = P(W, K_FRONT, 0);
  const f3 = P(0, K_FRONT, 0);
  const fg = ctx.createLinearGradient(0, f0[1], 0, f3[1]);
  fg.addColorStop(0, rgb(mix(R.floor, [60, 50, 40], 0.18)));
  fg.addColorStop(1, rgb(R.floor));
  quad(f0, f1, f2, f3, fg);
  const c0 = P(0, K_BACK, -H);
  const c1 = P(W, K_BACK, -H);
  const c2 = P(W, K_FRONT, -H);
  const c3 = P(0, K_FRONT, -H);
  quad(c0, c1, c2, c3, rgb(mix(R.ceiling, [50, 40, 30], 0.2)));
  quad(c0, f0, f3, c3, rgb(mix(R.wall, [70, 55, 40], 0.12)));
  quad(c1, f1, f2, c2, rgb(mix(R.wall, [70, 55, 40], 0.22)));
  // warm light pooling on the floor under the lamps
  for (const x of [0.25, 0.5, 0.75]) {
    const q = P(W * x, (K_BACK + K_FRONT) / 2, 0);
    softEllipse(ctx, q[0], q[1], 160 * K_MACH * v.PZ, 26 * K_MACH * v.PZ, [255, 226, 170], 0.22);
  }
}

function drawObj(ctx, v, ob) {
  ctx.save();
  if (ob.raw) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ob.draw(ctx);
  } else {
    place(ctx, v, ob.x, ob.k);
    ob.draw(ctx);
  }
  ctx.restore();
}

function pole(c) {
  // concrete electricity pole with a cross arm
  softEllipse(c, 0, 0, 10, 3, PAL.shadow, 0.25);
  const g = c.createLinearGradient(-3, 0, 3, 0);
  g.addColorStop(0, '#9A968E');
  g.addColorStop(0.4, '#C9C4B8');
  g.addColorStop(1, '#7F7B74');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(-3.2, 0);
  c.lineTo(-2, -210);
  c.lineTo(2, -210);
  c.lineTo(3.2, 0);
  c.closePath();
  c.fill();
  c.fillStyle = '#6E6A62';
  c.fillRect(-22, -200, 44, 3.5);
  c.fillStyle = '#E8E4DA';
  for (const x of [-18, 0, 18]) c.fillRect(x - 1.5, -204, 3, 4);
}
function wires(o, v) {
  // three sagging wires between neighbouring poles, drawn in screen space at the poles' depth
  o.push({
    x: 0,
    k: POLE_K + 0.0005,
    raw: true,
    draw: (ctx) => {
      ctx.strokeStyle = 'rgba(40,36,32,0.55)';
      ctx.lineWidth = Math.max(0.8, 0.9 * POLE_K * v.PZ);
      for (let i = 0; i < POLES.length - 1; i++) {
        if (POLES[i + 1] - POLES[i] > 400) continue;
        for (const dx of [-18, 0, 18]) {
          const a = proj(v, POLES[i] + dx, POLE_K, -204);
          const b = proj(v, POLES[i + 1] + dx, POLE_K, -204);
          if (b[0] < -20 || a[0] > v.w + 20) continue;
          ctx.beginPath();
          ctx.moveTo(a[0], a[1]);
          ctx.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 22 * POLE_K * v.PZ, b[0], b[1]);
          ctx.stroke();
        }
      }
    },
  });
}

/* ------------------------------------------------------------------ belt between the tractor and the thresher */
function beltObj(o, v, p, t) {
  const run = ss(seg(p, 0.485, 0.5)) * (1 - ss(seg(p, 0.565, 0.58)));
  if (run < 0.02 || !F.TRACTOR || !K.THRESHER) return;
  const tx = tractorX(p);
  o.push({
    x: 0,
    k: (THR_K + TRACTOR_K) / 2,
    raw: true,
    draw: (ctx) => {
      const a = proj(v, tx + F.TRACTOR.pulley[0], TRACTOR_K, F.TRACTOR.pulley[1]);
      const b = proj(v, THR_X + K.THRESHER.pulley[0], THR_K, K.THRESHER.pulley[1]);
      ctx.strokeStyle = 'rgba(40,34,28,0.9)';
      ctx.lineWidth = 2.4 * v.PZ * THR_K;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(a[0], a[1] + s * 5 * v.PZ * TRACTOR_K);
        ctx.lineTo(b[0], b[1] + s * 5 * v.PZ * THR_K);
        ctx.stroke();
      }
      ctx.setLineDash([6 * v.PZ, 10 * v.PZ]);
      ctx.lineDashOffset = -t * 120 * v.PZ * run;
      ctx.strokeStyle = 'rgba(160,150,130,0.6)';
      ctx.lineWidth = 1 * v.PZ;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1] - 5 * v.PZ * TRACTOR_K);
      ctx.lineTo(b[0], b[1] - 5 * v.PZ * THR_K);
      ctx.stroke();
      ctx.setLineDash([]);
    },
  });
}
/* ------------------------------------------------------------------ public API */
function render(ctx, cssW, cssH, dpr, p, t, lazy = false) {
  const v = view(cssW, cssH, dpr, p);
  bake((v.PZ / v.zoom) * 1.25, lazy);
  drawFrame(ctx, v, p, t);
}

export function mount(host, opts = {}) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'display:block;width:100%;height:100%';
  host.appendChild(canvas);
  const ctx = canvas.getContext('2d', { alpha: false });
  let target = clamp(opts.progress || 0, 0, 1);
  let shown = target;
  let cssW = 0;
  let cssH = 0;
  let dpr = 1;
  let raf = 0;
  let last = 0;
  let visible = true;
  let ready = false;
  let dead = false;
  let paused = false;
  const t0 = performance.now();
  // slow device: if frames keep taking too long, draw with fewer pixels (down to 1 per CSS pixel)
  let quality = 1;
  let cost = 0;
  let slow = 0;

  const size = () => {
    const r = canvas.getBoundingClientRect();
    cssW = Math.max(1, r.width);
    cssH = Math.max(1, r.height);
    let d = Math.min(window.devicePixelRatio || 1, cssW < 720 ? 1.6 : 1.75);
    d = Math.max(1, d * quality);
    const cap = 2.6e6;
    if (cssW * cssH * d * d > cap) d = Math.sqrt(cap / (cssW * cssH));
    dpr = d;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
  };
  const frame = (now) => {
    raf = 0;
    if (dead) return;
    const dt = Math.min(0.1, (now - (last || now)) / 1000);
    last = now;
    const gap = target - shown;
    shown += gap * (Math.abs(gap) > 0.2 ? 1 : 1 - Math.exp(-dt * 7));
    if (Math.abs(target - shown) < 0.00005) shown = target;
    if (ready) {
      const a = performance.now();
      render(ctx, cssW, cssH, dpr, shown, (now - t0) / 1000, true);
      cost = cost ? cost * 0.9 + (performance.now() - a) * 0.1 : performance.now() - a;
      slow = cost > 14 ? slow + 1 : 0;
      if (slow > 40 && dpr > 1.01) {
        quality *= 0.8;
        slow = 0;
        cost = 0;
        size();
      }
    }
    if (visible && !paused && !document.hidden) raf = requestAnimationFrame(frame);
  };
  const kick = () => {
    if (!raf && !dead && visible && !paused && !document.hidden) {
      last = 0;
      raf = requestAnimationFrame(frame);
    }
  };
  size();
  const ro = new ResizeObserver(() => {
    size();
    kick();
  });
  ro.observe(canvas);
  const io = new IntersectionObserver((en) => {
    visible = en.some((e) => e.isIntersecting);
    kick();
  });
  io.observe(canvas);
  const onVis = () => kick();
  document.addEventListener('visibilitychange', onVis);

  Promise.all([loadArt(), loadLogo()]).then(() => {
    if (dead) return;
    ready = true;
    kick();
  });

  return {
    setProgress(p) {
      target = clamp(p, 0, 1);
      kick();
    },
    // Where the van's load is on screen right now, in CSS pixels from the canvas' top left, and how many CSS pixels
    // one unit is there. The page starts the flying pack from here.
    anchor() {
      const v = view(cssW, cssH, 1, shown);
      const [x, y] = proj(v, TRUCK.x + TRUCK.cargo[0], TRUCK.k, TRUCK.cargo[1]);
      return { x, y, unit: v.PZ * TRUCK.k, w: cssW, h: cssH };
    },
    // Stop drawing while something covers the whole canvas.
    setPaused(on) {
      paused = !!on;
      kick();
    },
    destroy() {
      dead = true;
      if (raf) cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      canvas.remove();
    },
  };
}

export async function renderStill(canvas, p) {
  await Promise.all([loadArt(), loadLogo()]);
  const r = canvas.getBoundingClientRect();
  const cssW = Math.max(1, r.width);
  const cssH = Math.max(1, r.height);
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
  render(canvas.getContext('2d'), cssW, cssH, dpr, clamp(p, 0, 1), 1.3);
}
