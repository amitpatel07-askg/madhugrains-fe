// Field art for the "field to atta" journey: wheat clumps at every growth stage, stubble, sheaves (पूला),
// farm people (reaping with a hansiya, feeding the thresher, carrying sheaves, driving) and the tractor with its
// seed drill or trolley. Canvas 2D, local units and conventions from common.js (origin at the ground point, +y down,
// light from the upper left, no outlines, stateless animation from t).

import { PI, TAU, clamp, lerp, ss, seg, rng, hash2, mix, rgb, sprite, softEllipse, PAL } from './common.js';

const frac = (x) => x - Math.floor(x);
const SUN = [255, 244, 222];
const lit = (c, k) => mix(c, SUN, k);
const dim = (c, k) => mix(c, PAL.shadow, k);

/* ================================================================== shared path helpers */

// Closed (or open) path through points, rounded with quadratic curves; a point [x, y, 1] keeps a sharp corner.
function smoothPath(g, pts, closed = true) {
  const n = pts.length;
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  g.beginPath();
  if (closed) {
    const s = mid(pts[n - 1], pts[0]);
    g.moveTo(s[0], s[1]);
    for (let i = 0; i < n; i++) {
      const p = pts[i], m = mid(p, pts[(i + 1) % n]);
      if (p[2]) { g.lineTo(p[0], p[1]); g.lineTo(m[0], m[1]); } else g.quadraticCurveTo(p[0], p[1], m[0], m[1]);
    }
    g.closePath();
  } else {
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < n - 1; i++) {
      const p = pts[i], m = mid(p, pts[i + 1]);
      g.quadraticCurveTo(p[0], p[1], m[0], m[1]);
    }
    g.lineTo(pts[n - 1][0], pts[n - 1][1]);
  }
}

const qpt = (p0, p1, p2, t) => {
  const u = 1 - t;
  return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]];
};
const qtan = (p0, p1, p2, t) => {
  const u = 1 - t;
  return [2 * u * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]), 2 * u * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1])];
};

// A ribbon along a quadratic curve with width wf(t). half: 0 = whole, 1 / -1 = only one side of the centre line.
function ribbon(g, p0, p1, p2, wf, half = 0, n = 12) {
  const A = [], Bs = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = qpt(p0, p1, p2, t), d = qtan(p0, p1, p2, t);
    const l = Math.hypot(d[0], d[1]) || 1, nx = -d[1] / l, ny = d[0] / l, w = wf(t) / 2;
    const wa = half < 0 ? 0 : w, wb = half > 0 ? 0 : w;
    A.push([p[0] + nx * wa, p[1] + ny * wa]);
    Bs.push([p[0] - nx * wb, p[1] - ny * wb]);
  }
  g.beginPath();
  g.moveTo(A[0][0], A[0][1]);
  for (let i = 1; i <= n; i++) g.lineTo(A[i][0], A[i][1]);
  for (let i = n; i >= 0; i--) g.lineTo(Bs[i][0], Bs[i][1]);
  g.closePath();
}

// Which side (+1 / -1 in ribbon terms) of a curve faces the light direction L.
function litSide(p0, p2, L) {
  const dx = p2[0] - p0[0], dy = p2[1] - p0[1], l = Math.hypot(dx, dy) || 1;
  const nx = -dy / l, ny = dx / l;
  return nx * L[0] + ny * L[1] >= 0 ? 1 : -1;
}

// Tapered capsule from a to b (round ends), widths wa, wb.
function capsule(g, a, b, wa, wb) {
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  g.beginPath();
  g.arc(a[0], a[1], wa / 2, ang + PI / 2, ang + PI * 1.5);
  g.arc(b[0], b[1], wb / 2, ang - PI / 2, ang + PI / 2);
  g.closePath();
}

// Gradient across a limb so it reads round, lit from L (a unit vector toward the light, local coords).
function limbFill(g, a, b, wa, wb, col, L, k = 1) {
  capsule(g, a, b, wa, wb);
  let nx = -(b[1] - a[1]), ny = b[0] - a[0];
  const l = Math.hypot(nx, ny) || 1;
  nx /= l; ny /= l;
  if (nx * L[0] + ny * L[1] < 0) { nx = -nx; ny = -ny; }
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, w = Math.max(wa, wb) / 2;
  const gr = g.createLinearGradient(mx + nx * w, my + ny * w, mx - nx * w, my - ny * w);
  gr.addColorStop(0, rgb(lit(col, 0.26 * k)));
  gr.addColorStop(0.42, rgb(col));
  gr.addColorStop(1, rgb(dim(col, 0.36 * k)));
  g.fillStyle = gr;
  g.fill();
}

// Gradient for a larger shape: light at centre + L*r, dark at centre - L*r.
function bodyGrad(g, cx, cy, r, col, L, kl = 0.24, kd = 0.34) {
  const gr = g.createLinearGradient(cx + L[0] * r, cy + L[1] * r, cx - L[0] * r, cy - L[1] * r);
  gr.addColorStop(0, rgb(lit(col, kl)));
  gr.addColorStop(0.45, rgb(col));
  gr.addColorStop(1, rgb(dim(col, kd)));
  return gr;
}

function kf(u, keys) {
  // keys: [[u, x, y], ...] ascending u from 0 to 1 (last key = first key for a loop); smooth in between
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (u >= a[0] && u <= b[0]) {
      const s = ss((u - a[0]) / (b[0] - a[0] || 1));
      return [lerp(a[1], b[1], s), lerp(a[2], b[2], s)];
    }
  }
  const z = keys[keys.length - 1];
  return [z[1], z[2]];
}

/* ================================================================== wheat */

export const CROP_LEVELS = [0.05, 0.1, 0.16, 0.24, 0.32, 0.42, 0.52, 0.6, 0.68, 0.76, 0.83, 0.9, 0.96, 1.0];

export function cropLevel(g) {
  let i = 0;
  for (let k = 0; k < CROP_LEVELS.length; k++) if (g >= CROP_LEVELS[k] - 1e-6) i = k;
  return i;
}

// Height of a clump (to the tips of the ears; awns reach up to ~10 more) at growth g.
export function cropHeight(g) {
  const u = clamp(g / 0.7, 0, 1);
  return 4 + 111 * Math.pow(u, 1.25);
}

const C_SPROUT = { leaf: [104, 148, 64], hi: [164, 194, 110], lo: [62, 102, 46], stem: [110, 150, 70], ear: [110, 148, 80], earHi: [166, 192, 126], awn: [150, 176, 112] };
const C_GREEN = { leaf: [84, 128, 56], hi: [146, 176, 100], lo: [44, 80, 40], stem: [102, 140, 68], ear: [106, 142, 78], earHi: [150, 178, 112], awn: [114, 146, 82] };
const C_YELLOW = { leaf: [150, 146, 72], hi: [200, 190, 118], lo: [96, 96, 48], stem: [180, 170, 92], ear: [192, 176, 98], earHi: [228, 212, 148], awn: [210, 196, 134] };
const C_GOLD = { leaf: [190, 164, 108], hi: [230, 208, 156], lo: [138, 110, 66], stem: [212, 180, 110], ear: [202, 156, 82], earHi: [238, 208, 144], awn: [226, 200, 148] };
const C_DRY = [160, 132, 86];

function mixPal(a, b, t) {
  const o = {};
  for (const k in a) o[k] = mix(a[k], b[k], t);
  return o;
}
function cropPal(g) {
  const base = mixPal(C_SPROUT, C_GREEN, seg(g, 0.1, 0.32));
  const r = seg(g, 0.72, 0.97);
  const o = r <= 0 ? base : r < 0.5 ? mixPal(base, C_YELLOW, r * 2) : mixPal(C_YELLOW, C_GOLD, r * 2 - 1);
  o.awnA = 0.6 + 0.24 * r; // green awns stay quiet, ripe ones catch the light
  return o;
}

// One wheat ear at (x, y) pointing along angle ang (0 = straight up, + to the right).
function drawEar(g, x, y, ang, Le, We, Lawn, pal, dk, R) {
  if (Le < 0.6) return;
  g.save();
  g.translate(x, y);
  g.rotate(ang);
  const n = Math.max(4, Math.round(Le / 0.95));
  const taper = (s) => Math.pow(Math.sin(PI * (0.12 + 0.8 * s)), 0.6) * (1 - 0.25 * s);
  const earC = mix(pal.ear, pal.lo, dk), hiC = mix(pal.earHi, pal.ear, dk * 0.9), awnC = mix(pal.awn, pal.lo, dk * 0.6);
  if (Lawn > 0.6) {
    g.lineWidth = 0.24;
    g.lineCap = 'round';
    g.strokeStyle = rgb(awnC, pal.awnA || 0.8);
    g.beginPath();
    for (let i = 0; i < n; i++) {
      const s = (i + 0.5) / n, side = i % 2 ? 1 : -1;
      const yy = -Le * s, xx = side * We * 0.28 * taper(s);
      const a = side * (0.06 + 0.2 * (1 - s)) + (R() - 0.5) * 0.1;
      const L = Lawn * (0.7 + 0.4 * s) * (0.88 + R() * 0.24);
      g.moveTo(xx, yy);
      g.quadraticCurveTo(xx + Math.sin(a) * L * 0.5, yy - Math.cos(a) * L * 0.5, xx + Math.sin(a * 1.4) * L, yy - Math.cos(a * 1.4) * L);
    }
    g.stroke();
  }
  // the ear body, a slim spindle in the shaded tone, so the spikelets sit together as one ear
  g.beginPath();
  g.moveTo(0, 0.6);
  g.quadraticCurveTo(We * 0.66, -Le * 0.42, 0.2, -Le - 0.4);
  g.quadraticCurveTo(-We * 0.66, -Le * 0.42, 0, 0.6);
  g.fillStyle = rgb(mix(earC, pal.lo, 0.4));
  g.fill();
  // spikelets in two alternating rows, long and overlapping like scales
  for (let i = 0; i < n; i++) {
    const s = (i + 0.5) / n, side = i % 2 ? 1 : -1, tp = taper(s);
    const yy = -Le * s * 0.97 - 0.1, xx = side * We * 0.16 * tp;
    const rx = We * 0.25 * tp + 0.28, ry = Le / n * 1.3 + 0.25;
    g.beginPath();
    g.ellipse(xx, yy, rx, ry, side * 0.3, 0, TAU);
    g.fillStyle = rgb(mix(earC, pal.lo, side > 0 ? 0.16 : 0));
    g.fill();
    if (side < 0 || i % 4 === 1) {
      g.beginPath();
      g.ellipse(xx - rx * 0.28, yy - ry * 0.18, rx * 0.42, ry * 0.6, side * 0.3, 0, TAU);
      g.fillStyle = rgb(hiC, 0.5);
      g.fill();
    }
  }
  g.restore();
}

// One leaf blade from base, leaving at angle dir (0 = up), with droop 0..1 bending the tip over.
function drawLeaf(g, base, dir, len, w, droop, col, hi, L, curl = 0) {
  const side = Math.sin(dir) >= 0 ? 1 : -1;
  const d2 = dir + side * droop * 1.9;
  const p0 = base;
  const p1 = [base[0] + Math.sin(dir) * len * 0.55, base[1] - Math.cos(dir) * len * 0.55];
  const p2 = [p1[0] + Math.sin(d2) * len * 0.5, p1[1] - Math.cos(d2) * len * 0.5];
  const wf = (t) => w * (t < 0.12 ? lerp(0.5, 1, t / 0.12) : Math.pow(1 - (t - 0.12) / 0.88, 1.2)) * (1 - curl * 0.5 * Math.sin(PI * t));
  ribbon(g, p0, p1, p2, wf);
  g.fillStyle = rgb(col);
  g.fill();
  ribbon(g, p0, p1, p2, (t) => wf(t) * 0.9, litSide(p0, p2, L));
  g.fillStyle = rgb(hi, 0.5);
  g.fill();
}

const LIGHT = [-0.7071, -0.7071];

function paintClump(g, gv, v, seed) {
  const R = rng(seed);
  const pal = cropPal(gv);
  const H = cropHeight(gv) * (0.93 + 0.1 * R());
  const ripe = seg(gv, 0.72, 0.98);
  const lean = [-0.07, 0.03, 0.11][v] + (R() - 0.5) * 0.06;
  const L = LIGHT;

  if (gv < 0.38) {
    // seedlings and tillers: blades straight from the soil
    const grow = seg(gv, 0.05, 0.36);
    const n = Math.round(lerp(3, 12, grow)) + (v - 1);
    const leaves = [];
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? i / (n - 1) : 0.5;
      const dir = lean * 0.6 + (t - 0.5) * lerp(0.6, 1.25, grow) + (R() - 0.5) * 0.25;
      const droop = lerp(0.04, 0.5, grow) * (0.3 + Math.abs(t - 0.5) * 1.5) * (0.7 + R() * 0.6);
      const len = H * (1.02 - Math.abs(t - 0.5) * 0.45) * (0.85 + R() * 0.25) / (1 - droop * 0.45);
      const w = lerp(0.85, 2.5, seg(gv, 0.05, 0.3)) * (0.85 + R() * 0.3);
      const bx = (R() - 0.5) * lerp(2, 7, grow);
      leaves.push({ bx, dir, len, droop, w, d: R() });
    }
    leaves.sort((a, b) => a.d - b.d);
    for (const f of leaves) {
      const dk = (1 - f.d) * 0.35;
      drawLeaf(g, [f.bx, 0.5], f.dir, f.len, f.w, f.droop, mix(pal.leaf, pal.lo, dk), mix(pal.hi, pal.leaf, dk), L);
    }
  } else {
    const ns = [5, 6, 4][v] + (R() < 0.3 ? 1 : 0);
    // the ear comes out of the boot (swollen flag-leaf sheath) nearly full size, awns with it
    const earG = seg(gv, 0.53, 0.62);
    const headed = gv >= 0.53;
    const Le = headed ? 11.5 * (0.62 + 0.38 * earG) * (1 + ripe * 0.1) : 0, We = 3.4 + ripe * 0.4;
    const Lawn = headed ? 12.5 * (0.6 + 0.4 * earG) : 0;
    const boot = seg(gv, 0.44, 0.52);
    const stemW = lerp(1.0, 1.35, seg(gv, 0.38, 0.6));
    // basal leaves (behind everything)
    const nb = 3 + (v === 1 ? 1 : 0);
    for (let i = 0; i < nb; i++) {
      const s = i % 2 ? 1 : -1;
      const dir = lean + s * (0.5 + R() * 0.5);
      const len = Math.min(H * 0.34, 32) * (0.8 + R() * 0.4);
      const dry = clamp(ripe * 1.4, 0, 1);
      const col = mix(mix(pal.leaf, pal.lo, 0.35), C_DRY, dry * 0.85);
      drawLeaf(g, [(R() - 0.5) * 4, 0.5], dir, len, 2.4 * (1 - dry * 0.3), 0.6 + R() * 0.35, col, mix(col, pal.hi, 0.4), L, dry);
    }
    const stems = [];
    for (let i = 0; i < ns; i++) {
      const f = ns > 1 ? i / (ns - 1) - 0.5 : 0;
      const bx = f * 7 + (R() - 0.5) * 2;
      const h = H * (0.86 + R() * 0.14);
      const tx = bx * 1.2 + f * H * 0.13 + Math.sin(lean) * h * 0.5 + (R() - 0.5) * 3;
      stems.push({ i, f, bx, h, tx, d: R() });
    }
    stems.sort((a, b) => a.d - b.d);
    for (const s of stems) {
      const dk = (1 - s.d) * 0.34;
      const side0 = s.i % 2 ? 1 : -1;
      const nodS = (s.tx - s.bx >= 0 ? 1 : -1) * (Math.abs(s.f) < 0.1 && R() < 0.5 ? -1 : 1);
      const nod = ripe * (0.35 + R() * 0.55) * nodS;
      const sh = headed ? s.h - Le * Math.cos(nod) - 1 : s.h * 0.74;
      const p0 = [s.bx, 0.5], p2 = [s.tx - (headed ? Math.sin(nod) * Le * 0.5 : 0), -sh];
      const p1 = [s.bx + (p2[0] - s.bx) * 0.22, -sh * 0.55];
      const stemC = mix(pal.stem, pal.lo, dk);
      ribbon(g, p0, p1, p2, (t) => stemW * (1 - 0.3 * t));
      g.fillStyle = rgb(stemC);
      g.fill();
      ribbon(g, p0, p1, p2, (t) => stemW * 0.8 * (1 - 0.3 * t), litSide(p0, p2, L));
      g.fillStyle = rgb(mix(pal.hi, stemC, 0.35), 0.6);
      g.fill();
      // leaves at the nodes
      const nodes = headed ? [0.12, 0.3, 0.48, 0.66] : [0.14, 0.34, 0.54, 0.74];
      for (let j = 0; j < nodes.length; j++) {
        const tn = nodes[j];
        const bp = qpt(p0, p1, p2, tn), td = qtan(p0, p1, p2, tn);
        const sAng = Math.atan2(td[0], -td[1]);
        const side = (j + s.i) % 2 ? side0 : -side0;
        const low = 1 - j / (nodes.length - 1);
        const dry = clamp(ripe * (0.8 + low * 0.9), 0, 1);
        const dir = sAng + side * (0.3 + 0.35 * R() + low * 0.2);
        const len = Math.min(H * 0.36, 36) * [1.0, 0.95, 0.85, headed ? 0.6 : 0.8][j] * (0.85 + R() * 0.3);
        const droop = clamp([0.7, 0.55, 0.42, 0.22][j] * (0.7 + R() * 0.6) + dry * 0.3, 0, 1);
        const w = [2.5, 2.7, 2.7, 2.5][j] * Math.pow(H / 115, 0.25) * (1 - dry * 0.25);
        const col = mix(mix(pal.leaf, pal.lo, dk), C_DRY, dry * dry * 0.8);
        drawLeaf(g, bp, dir, len, w, droop, col, mix(pal.hi, col, 0.3 + dk), L, dry);
      }
      if (!headed) {
        // young rolled leaves rising out of the top; later the boot swells where the ear is forming
        const ang = Math.atan2(p2[0] - p1[0], -(p2[1] - p1[1]));
        const col = mix(pal.leaf, pal.lo, dk * 0.7);
        if (boot > 0) {
          const q = [p2[0] + Math.sin(ang) * 9, p2[1] - Math.cos(ang) * 9];
          ribbon(g, p2, [(p2[0] + q[0]) / 2, (p2[1] + q[1]) / 2], q, (t) => stemW * (1 + boot * 1.6 * Math.sin(PI * (0.15 + 0.7 * t))));
          g.fillStyle = rgb(mix(pal.stem, pal.lo, dk * 0.6));
          g.fill();
        }
        drawLeaf(g, p2, ang + side0 * 0.15, s.h * 0.3, 2.2, 0.12 + R() * 0.15, col, mix(pal.hi, col, 0.2), L);
        if (R() < 0.6) drawLeaf(g, [p2[0], p2[1] + 4], ang - side0 * 0.35, s.h * 0.26, 2.3, 0.35, col, mix(pal.hi, col, 0.3), L);
      } else {
        const td = qtan(p0, p1, p2, 1);
        const ang = Math.atan2(td[0], -td[1]) + nod;
        // peduncle neck bending into the nod
        if (Math.abs(nod) > 0.1) {
          const q = [p2[0] + Math.sin(ang - nod * 0.5) * 2.4, p2[1] - Math.cos(ang - nod * 0.5) * 2.4];
          g.beginPath(); g.moveTo(p2[0], p2[1]); g.lineTo(q[0], q[1]);
          g.lineWidth = stemW * 0.75; g.lineCap = 'round'; g.strokeStyle = rgb(stemC); g.stroke();
          drawEar(g, q[0], q[1], ang, Le * (0.92 + R() * 0.16), We, Lawn, pal, dk, R);
        } else {
          drawEar(g, p2[0], p2[1], ang, Le * (0.92 + R() * 0.16), We, Lawn, pal, dk, R);
        }
      }
    }
  }

  // lower canopy in shadow, a touch of sun at the top
  g.save();
  g.globalCompositeOperation = 'source-atop';
  const dark = ripe > 0.5 ? [66, 50, 26] : [28, 44, 20];
  const gr = g.createLinearGradient(0, -H, 0, 0);
  gr.addColorStop(0, 'rgba(255,240,205,0.07)');
  gr.addColorStop(0.42, 'rgba(0,0,0,0)');
  gr.addColorStop(0.8, rgb(dark, gv < 0.3 ? 0.12 : 0.32));
  gr.addColorStop(1, rgb(dark, gv < 0.3 ? 0.3 : 0.6));
  g.fillStyle = gr;
  g.fillRect(-60, -H - 40, 120, H + 50);
  g.restore();
  // soft contact shade on the soil, behind the plant
  g.save();
  g.globalCompositeOperation = 'destination-over';
  softEllipse(g, 1.5, 0.2, lerp(6, 14, seg(gv, 0.05, 0.4)), 2.4, [44, 32, 18], gv < 0.3 ? 0.22 : 0.32);
  g.restore();
}

function paintStubble(g, v) {
  const R = rng(900 + v * 13);
  const straw = PAL.straw;
  // pale litter of straw and chaff on the soil, then the contact shade
  softEllipse(g, 0, 1.0, 19, 5.2, [196, 168, 116], 0.3);
  softEllipse(g, 1.5, 0.4, 13, 2.2, PAL.shadow, 0.18);
  g.lineCap = 'round';
  // fallen straws lying every which way
  for (let k = 0; k < 8 + v * 2; k++) {
    const x0 = (R() - 0.5) * 28, y0 = 0.4 - R() * 2.2, len = 4 + R() * 9;
    const a = (R() - 0.5) * 0.7 + (R() < 0.5 ? 0 : PI);
    const x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len * 0.22;
    const c = mix(straw, R() < 0.5 ? PAL.shadow : SUN, 0.1 + R() * 0.25);
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1);
    g.lineWidth = 0.5 + R() * 0.3; g.strokeStyle = rgb(c, 0.9); g.stroke();
  }
  // short cut stalks, the stubs of the plants, irregular and a little uneven
  const n = 18 + v * 3;
  const stubs = [];
  for (let i = 0; i < n; i++) {
    const cl = Math.floor(R() * 4);
    const bx = (cl - 1.5) * 6.5 + (R() - 0.5) * 6;
    stubs.push({ bx, h: 3.6 + R() * 5.2, a: (R() - 0.5) * 0.5, w: 0.7 + R() * 0.35, d: R(), y: (R() - 0.5) * 3.2 });
  }
  stubs.sort((p, q) => p.y - q.y);
  for (const st of stubs) {
    const tx = st.bx + Math.sin(st.a) * st.h, ty = st.y - Math.cos(st.a) * st.h;
    const body = mix(straw, PAL.shadow, 0.12 + (1 - st.d) * 0.3);
    capsule(g, [st.bx, st.y + 0.3], [tx, ty], st.w, st.w * 0.85);
    g.fillStyle = rgb(body);
    g.fill();
    g.beginPath(); g.moveTo(st.bx - st.w * 0.25, st.y); g.lineTo(tx - st.w * 0.25, ty + 0.3);
    g.lineWidth = st.w * 0.35; g.strokeStyle = rgb(lit(straw, 0.3), 0.55); g.stroke();
    // the cut: a small dark hollow
    g.beginPath(); g.ellipse(tx, ty, st.w * 0.42, st.w * 0.16, st.a, 0, TAU);
    g.fillStyle = rgb(mix(straw, PAL.shadow, 0.55), 0.9); g.fill();
    // a dry leaf sheath at some stubs
    if (st.d > 0.6 && R() < 0.4) {
      g.beginPath(); g.moveTo(st.bx, st.y - 1); g.quadraticCurveTo(st.bx + 3, st.y - 3, st.bx + 5.5, st.y - 0.6);
      g.lineWidth = 0.7; g.strokeStyle = rgb(mix(C_DRY, straw, 0.4)); g.stroke();
    }
  }
  g.save();
  g.globalCompositeOperation = 'source-atop';
  const gr = g.createLinearGradient(0, -9, 0, 1.5);
  gr.addColorStop(0, 'rgba(255,246,224,0.1)');
  gr.addColorStop(1, 'rgba(60,40,20,0.22)');
  g.fillStyle = gr; g.fillRect(-20, -14, 40, 18);
  g.restore();
}

function paintSheaf(g, v) {
  const R = rng(500 + v * 31);
  const pal = cropPal(1);
  const lean = [-0.05, 0.03, 0.09][v];
  // cast shadow to the lower right, contact shade under the butts
  softEllipse(g, 10, -0.4, 21, 4, PAL.shadow, 0.26);
  softEllipse(g, 1, 0, 13, 2.6, PAL.shadow, 0.45);
  const waistY = -19, topY = -36;
  const N = 52;
  const st = [];
  for (let i = 0; i < N; i++) {
    const u = R();
    st.push({
      u, d: R(),
      b: [(u - 0.5) * 21 + (R() - 0.5) * 2, -R() * 1.2],
      w: [(u - 0.5) * 9 + lean * 19, waistY + (R() - 0.5) * 1.5],
      t: [(u - 0.5) * 24 + lean * 36 + (R() - 0.5) * 3, topY + Math.abs(u - 0.5) * 7 + R() * 3],
    });
  }
  st.sort((a, b) => a.d - b.d);
  g.lineCap = 'round';
  for (const s of st) {
    const dk = (1 - s.d) * 0.45 + (s.u > 0.6 ? (s.u - 0.6) * 0.5 : 0);
    const col = mix(mix(pal.stem, [150, 118, 66], dk), SUN, s.u < 0.35 ? (0.35 - s.u) * 0.5 : 0);
    g.beginPath();
    g.moveTo(s.b[0], s.b[1]);
    g.quadraticCurveTo(s.w[0] + (s.b[0] - s.w[0]) * 0.3, (s.b[1] + s.w[1]) / 2, s.w[0], s.w[1]);
    g.quadraticCurveTo(s.w[0] + (s.t[0] - s.w[0]) * 0.25, (s.w[1] + s.t[1]) / 2, s.t[0], s.t[1]);
    g.lineWidth = 1.15; g.strokeStyle = rgb(col); g.stroke();
    // cut end
    g.beginPath(); g.arc(s.b[0], s.b[1] + 0.2, 0.5, 0, TAU);
    g.fillStyle = rgb(mix(col, PAL.shadow, 0.35)); g.fill();
  }
  // ears fanning out at the top
  const ears = st.slice().sort((a, b) => a.d - b.d);
  for (const s of ears) {
    const dk = (1 - s.d) * 0.4;
    const f = (s.t[0] - lean * 36) / 12;
    const ang = f * 0.55 + lean + Math.sign(f) * f * f * 0.35 + (R() - 0.5) * 0.2;
    drawEar(g, s.t[0], s.t[1], ang, 8.5 + R() * 2.5, 3.1, 9, pal, dk, R);
  }
  // twisted straw band at the waist
  const bw = 6.2;
  g.save();
  g.translate(lean * 19, waistY);
  g.beginPath();
  g.moveTo(-bw, -1.6); g.quadraticCurveTo(0, 0.2, bw, -1.6);
  g.lineTo(bw, 1.4); g.quadraticCurveTo(0, 3.2, -bw, 1.4); g.closePath();
  const bg = g.createLinearGradient(0, -1.6, 0, 3);
  bg.addColorStop(0, rgb(lit([178, 146, 84], 0.25)));
  bg.addColorStop(1, rgb([120, 92, 50]));
  g.fillStyle = bg; g.fill();
  g.lineWidth = 0.45; g.strokeStyle = 'rgba(80,56,26,0.55)';
  g.beginPath();
  for (let x = -bw + 0.8; x < bw; x += 1.5) {
    const yc = 0.95 * (1 - (x / bw) ** 2);
    g.moveTo(x - 0.7, -1.3 + yc); g.lineTo(x + 0.7, 1.4 + yc);
  }
  g.stroke();
  g.restore();
  // round it: light from the left, shade to the right and at the foot
  g.save();
  g.globalCompositeOperation = 'source-atop';
  let gr = g.createLinearGradient(-14, 0, 14, 0);
  gr.addColorStop(0, 'rgba(255,240,205,0.16)');
  gr.addColorStop(0.5, 'rgba(0,0,0,0)');
  gr.addColorStop(1, 'rgba(70,46,18,0.3)');
  g.fillStyle = gr; g.fillRect(-30, -52, 60, 56);
  gr = g.createLinearGradient(0, -14, 0, 0);
  gr.addColorStop(0, 'rgba(70,46,18,0)');
  gr.addColorStop(1, 'rgba(70,46,18,0.35)');
  g.fillStyle = gr; g.fillRect(-30, -14, 60, 16);
  g.restore();
}

export function makeCropSprites(B) {
  const clump = CROP_LEVELS.map((gv, li) => [0, 1, 2].map((v) => {
    const H = cropHeight(gv);
    const top = Math.ceil(H * 1.06 + (gv >= 0.5 ? 16 : 6));
    const w = gv < 0.38 ? 72 : 80;
    return sprite(w, top + 4, w / 2, top, B, (g) => paintClump(g, gv, v, 1000 + li * 37 + v * 7919));
  }));
  const stubble = [0, 1, 2].map((v) => sprite(40, 21, 20, 13, B, (g) => paintStubble(g, v)));
  const sheaf = [0, 1, 2].map((v) => sprite(66, 68, 30, 62, B, (g) => paintSheaf(g, v)));
  return { clump, stubble, sheaf };
}

/* ================================================================== people */

const PEOPLE = [
  { woman: false, top: [234, 228, 212], low: [238, 232, 217], lower: 'dhoti', safa: [196, 114, 46], safa2: [226, 176, 90], tail: true, skin: [118, 80, 52] },
  { woman: false, top: [222, 212, 188], low: [212, 204, 184], lower: 'pyjama', safa: [150, 48, 44], safa2: [204, 128, 66], tail: false, skin: [102, 68, 44] },
  { woman: true, saree: [128, 50, 58], border: [192, 148, 74], blouse: [62, 84, 60], skin: [116, 78, 54] },
  { woman: true, saree: [84, 108, 72], border: [194, 144, 72], blouse: [130, 56, 50], skin: [108, 72, 48] },
];
const LIMB = { thigh: 23, shin: 23.5, torso: 27, neck: 30.5, upper: 17.5, fore: 19 /* to the grip point */ };

const upP = (p, a, l) => [p[0] + Math.sin(a) * l, p[1] - Math.cos(a) * l];
const downP = (p, a, l) => [p[0] + Math.sin(a) * l, p[1] + Math.cos(a) * l];

// Two-bone IK: from root a to target t; bend +1 / -1 picks the side of the middle joint.
function ik(a, t, l1, l2, bend) {
  let dx = t[0] - a[0], dy = t[1] - a[1], d = Math.hypot(dx, dy);
  const maxd = (l1 + l2) * 0.999;
  if (d > maxd) { dx *= maxd / d; dy *= maxd / d; d = maxd; }
  d = Math.max(d, Math.abs(l1 - l2) + 0.01);
  const ca = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
  const e = Math.atan2(dy, dx) + bend * Math.acos(ca);
  return { m: [a[0] + Math.cos(e) * l1, a[1] + Math.sin(e) * l1], e: [a[0] + dx, a[1] + dy] };
}

function walkFoot(u, S) {
  u = frac(u);
  if (u < 0.6) return { p: [lerp(S, -S, u / 0.6), -3.9], a: 0 };
  const s = (u - 0.6) / 0.4;
  return { p: [lerp(-S, S, ss(s)), -3.9 - Math.sin(PI * s) * 4.2], a: Math.sin(PI * s) * 0.35 - 0.1 * s };
}

function rig(pose, t, variant) {
  const ph = t + variant * 0.37;
  const r = { pose, Wn: null, Wf: null, fAn: 0, fAf: 0, sheaf: null, load: null, handful: 0, sickle: false };
  let H, tA, hA, An, Af;
  if (pose === 'reap') {
    const u = frac(ph / 1.5);
    r.u = u;
    H = [0, -36 + 0.7 * Math.sin(u * TAU)];
    tA = 1.0 + 0.07 * Math.sin(u * TAU - 0.9);
    hA = tA + 0.42;
    An = [7, -3.9]; Af = [-5.5, -3.9];
    r.Wn = kf(u, [[0, 37, -20], [0.28, 41, -16], [0.5, 30, -15], [0.72, 27, -22], [1, 37, -20]]);
    r.Wf = kf(u, [[0, 32, -34], [0.2, 41, -30], [0.48, 36, -27], [0.7, 29, -35], [0.88, 29, -37], [1, 32, -34]]);
    r.sickle = true;
    r.handful = u > 0.24 && u < 0.86 ? Math.min(1, (u - 0.24) / 0.06, (0.86 - u) / 0.06) : 0;
  } else if (pose === 'feed') {
    const u = frac(ph / 2);
    r.u = u;
    const push = u < 0.45 ? ss(u / 0.45) : u < 0.55 ? 1 : u < 0.8 ? 1 - ss((u - 0.55) / 0.25) : 0;
    H = [0, -49];
    tA = 0.1 + 0.14 * push;
    hA = tA + 0.18;
    An = [5.5, -3.9]; Af = [-6, -3.9];
    const dip = u > 0.55 ? Math.sin(PI * seg(u, 0.55, 1)) : 0;
    r.Wn = [lerp(15, 31, push), -60 + dip * 10];
    r.Wf = [lerp(20, 36, push), -61 + dip * 9];
    // the sheaf: held while pushing, slides on into the machine, a new one is lifted in
    if (u < 0.5) r.sheaf = { x: r.Wn[0] - 5, y: r.Wn[1] + 0.5, a: 1 };
    else if (u < 0.64) r.sheaf = { x: r.Wn[0] - 5 + (u - 0.5) * 150, y: r.Wn[1] + 0.5, a: 1 - seg(u, 0.56, 0.64) };
    else if (u > 0.78) r.sheaf = { x: r.Wn[0] - 5, y: r.Wn[1] + 0.5, a: seg(u, 0.78, 0.88) };
  } else if (pose === 'carry') {
    const u = frac(ph / 1.1);
    r.u = u;
    const fn = walkFoot(u, 9), ff = walkFoot(u + 0.5, 9);
    An = fn.p; Af = ff.p; r.fAn = fn.a; r.fAf = ff.a;
    H = [0.5, -49.2 - 0.9 * Math.cos((u - 0.3) * 2 * TAU)];
    tA = 0.04;
    hA = 0.0;
    r.load = true;
    const sw = Math.sin(u * TAU);
    r.swing = sw;
  } else if (pose === 'drive') {
    H = [0, -4.5];
    tA = -0.05 + 0.012 * Math.sin(ph * 1.3);
    hA = 0.05 + 0.04 * Math.sin(ph * 0.6);
    An = [22, 30.5]; Af = [19.5, 30.5];
    const st = Math.sin(ph * 0.9) * 0.8;
    r.Wn = [13.5 + st * 0.3, -14.5 + st];
    r.Wf = [12, -16 - st];
  } else {
    const b = Math.sin(ph * 1.6) * 0.25;
    H = [0, -49.3];
    tA = 0.02 + b * 0.02;
    hA = 0.05 + 0.04 * Math.sin(ph * 0.45);
    An = [2.4, -3.9]; Af = [-2.8, -3.9];
  }
  r.H = H; r.tA = tA; r.hA = hA;
  r.u_ = [Math.sin(tA), -Math.cos(tA)];
  r.v_ = [Math.cos(tA), Math.sin(tA)];
  r.S = upP(H, tA, LIMB.torso);
  r.N = upP(H, tA, LIMB.neck);
  r.C = upP(r.N, hA, 6.4);
  // legs
  const ln = ik(H, An, LIMB.thigh, LIMB.shin, -1), lf = ik([H[0] - 1, H[1]], Af, LIMB.thigh, LIMB.shin, -1);
  r.Kn = ln.m; r.An = ln.e; r.Kf = lf.m; r.Af = lf.e;
  // arms
  const S = r.S;
  if (pose === 'carry') {
    r.Wn = [r.C[0] + 5, r.C[1] - 9.2];
    const a = 0.32 * r.swing;
    r.Wf = [S[0] + Math.sin(a) * 34, S[1] + Math.cos(a) * 34 - 1];
  } else if (pose === 'stand') {
    r.Wn = [S[0] + 2.5, S[1] + 34.5];
    r.Wf = [S[0] - 2.2, S[1] + 34.2];
  }
  const an = ik(S, r.Wn, LIMB.upper, LIMB.fore, 1), af = ik([S[0] - 1.2, S[1] + 0.4], r.Wf, LIMB.upper, LIMB.fore, 1);
  r.En = an.m; r.Wn = an.e; r.Ef = af.m; r.Wf = af.e;
  return r;
}

// torso frame: a along the spine (up), b forward (chest side)
const tf = (r, a, b) => [r.H[0] + r.u_[0] * a + r.v_[0] * b, r.H[1] + r.u_[1] * a + r.v_[1] * b];
// head frame: a forward (face side), b down
const hf = (r, a, b) => [r.C[0] + Math.cos(r.hA) * a - Math.sin(r.hA) * b, r.C[1] + Math.sin(r.hA) * a + Math.cos(r.hA) * b];

function wristOf(E, W) {
  // the wrist sits a little before the grip point
  const dx = W[0] - E[0], dy = W[1] - E[1], l = Math.hypot(dx, dy) || 1;
  return [W[0] - dx / l * 4.2, W[1] - dy / l * 4.2];
}

function drawFoot(g, A, ang, col, L) {
  g.save();
  g.translate(A[0], A[1]);
  g.rotate(ang);
  g.beginPath();
  g.moveTo(-2.3, -0.8);
  g.quadraticCurveTo(-2.6, 3.4, -1.2, 3.9);
  g.lineTo(6.2, 3.9);
  g.quadraticCurveTo(7.2, 3.6, 6.4, 2.6);
  g.quadraticCurveTo(3.4, 1.2, 1.6, -0.9);
  g.closePath();
  g.fillStyle = bodyGrad(g, 1.5, 1.5, 4, col, L, 0.18, 0.3);
  g.fill();
  // thin chappal sole
  g.beginPath(); g.moveTo(-2.4, 3.9); g.lineTo(6.6, 3.9);
  g.lineWidth = 0.8; g.strokeStyle = 'rgba(52,34,22,0.85)'; g.stroke();
  g.restore();
}

function drawHand(g, E, W, col, L) {
  const wr = wristOf(E, W);
  const a = Math.atan2(W[1] - wr[1], W[0] - wr[0]);
  g.save();
  g.translate((wr[0] + W[0]) / 2, (wr[1] + W[1]) / 2);
  g.rotate(a);
  g.beginPath();
  g.ellipse(0.4, 0, 3.0, 1.85, 0, 0, TAU);
  g.fillStyle = rgb(mix(col, SUN, 0.06));
  g.fill();
  g.restore();
}

function drawArm(g, r, P, near, L) {
  const S = near ? r.S : [r.S[0] - 1.2, r.S[1] + 0.4];
  const E = near ? r.En : r.Ef, W = near ? r.Wn : r.Wf;
  const k = near ? 0 : 0.22;
  const skin = dim(P.skin, k);
  const wr = wristOf(E, W);
  limbFill(g, E, wr, 3.9, 3.1, skin, L);
  drawHand(g, E, W, skin, L);
  if (P.woman) {
    // the pallu wraps the shoulder and most of the upper arm; its border edge shows
    const sa = dim(mix(P.saree, SUN, 0.05), k);
    const e = [lerp(S[0], E[0], 0.8), lerp(S[1], E[1], 0.8)];
    limbFill(g, S, e, 6.6, 5.6, sa, L);
    const e2 = [lerp(S[0], E[0], 0.92), lerp(S[1], E[1], 0.92)];
    limbFill(g, e, e2, 5.6, 5.0, dim(P.blouse, k), L);
    g.beginPath();
    const pa = Math.atan2(E[1] - S[1], E[0] - S[0]) + PI / 2;
    g.moveTo(e[0] + Math.cos(pa) * 2.9, e[1] + Math.sin(pa) * 2.9);
    g.lineTo(e[0] - Math.cos(pa) * 2.9, e[1] - Math.sin(pa) * 2.9);
    g.lineWidth = 1.3; g.strokeStyle = rgb(dim(P.border, k), 0.85); g.stroke();
    // glass bangles
    const b1 = [lerp(E[0], wr[0], 0.86), lerp(E[1], wr[1], 0.86)], b2 = [lerp(E[0], wr[0], 0.94), lerp(E[1], wr[1], 0.94)];
    const ang = Math.atan2(wr[1] - E[1], wr[0] - E[0]) + PI / 2;
    g.lineWidth = 0.7;
    for (const [b, c] of [[b1, 'rgba(178,40,52,0.9)'], [b2, 'rgba(214,180,96,0.9)']]) {
      g.beginPath();
      g.moveTo(b[0] + Math.cos(ang) * 1.9, b[1] + Math.sin(ang) * 1.9);
      g.lineTo(b[0] - Math.cos(ang) * 1.9, b[1] - Math.sin(ang) * 1.9);
      g.strokeStyle = c; g.stroke();
    }
  } else {
    const cl = dim(P.top, k);
    limbFill(g, S, E, 6.4, 5.4, cl, L);
    limbFill(g, E, [lerp(E[0], wr[0], 0.5), lerp(E[1], wr[1], 0.5)], 5.4, 5.0, cl, L);
  }
}

function drawLeg(g, r, P, near, L) {
  const Hh = near ? r.H : [r.H[0] - 1, r.H[1]];
  const K = near ? r.Kn : r.Kf, A = near ? r.An : r.Af;
  const k = near ? 0 : 0.2;
  const skin = dim(P.skin, k);
  if (P.woman) {
    limbFill(g, K, A, 4.6, 3.4, skin, L);
  } else if (P.lower === 'dhoti') {
    limbFill(g, K, A, 4.6, 3.4, skin, L);
    const cl = dim(P.low, k);
    limbFill(g, Hh, K, 11.5, 9.2, cl, L, 0.8);
    limbFill(g, K, [lerp(K[0], A[0], 0.58), lerp(K[1], A[1], 0.58)], 9.2, 8.2, cl, L, 0.8);
  } else {
    const cl = dim(P.low, k);
    limbFill(g, Hh, K, 10.5, 8.2, cl, L, 0.8);
    limbFill(g, K, [lerp(K[0], A[0], 0.9), lerp(K[1], A[1], 0.9)], 8.2, 6.2, cl, L, 0.8);
  }
  drawFoot(g, A, near ? r.fAn : r.fAf, dim(P.skin, k + 0.08), L);
}

function hemPoints(r, back) {
  // front hem from the forward thigh, back hem from the rearward thigh
  const kn = r.Kn, kfr = r.Kf;
  const fwdK = kn[0] >= kfr[0] ? kn : kfr, bckK = kn[0] >= kfr[0] ? kfr : kn;
  const along = (K, s) => [lerp(r.H[0], K[0], s), lerp(r.H[1], K[1], s)];
  const nrm = (K, sgn) => {
    const dx = K[0] - r.H[0], dy = K[1] - r.H[1], l = Math.hypot(dx, dy) || 1;
    return [sgn * dy / l, -sgn * dx / l];
  };
  const f = along(fwdK, back), nf = nrm(fwdK, 1);
  const b = along(bckK, back), nb = nrm(bckK, -1);
  return { front: [f[0] + nf[0] * 6.2, f[1] + nf[1] * 6.2], back: [b[0] + nb[0] * 6.8, b[1] + nb[1] * 6.8] };
}

function drawKurta(g, r, P, L) {
  const hem = hemPoints(r, 0.8);
  // kurta hangs from the shoulders, falls over the thighs to the knees
  const pts = [
    hem.back,
    tf(r, 2, -7.4),
    tf(r, 14, -7.0),
    tf(r, 24, -6.4),
    tf(r, 28.6, -4.2),
    tf(r, 30.4, -1.8),
    tf(r, 30.0, 2.4),
    tf(r, 25.5, 6.6),
    tf(r, 16, 7.8),
    tf(r, 6, 7.4),
    tf(r, 0.5, 7.0),
    hem.front,
  ];
  const mid = [(hem.front[0] + hem.back[0]) / 2, (hem.front[1] + hem.back[1]) / 2 + 2.5];
  smoothPath(g, [...pts, mid]);
  const c = tf(r, 12, 0);
  g.fillStyle = bodyGrad(g, c[0], c[1], 20, P.top, L, 0.22, 0.3);
  g.fill();
  // a few soft folds
  g.save();
  g.clip();
  g.lineCap = 'round';
  g.lineWidth = 1.2;
  g.strokeStyle = rgb(dim(P.top, 0.5), 0.18);
  g.beginPath();
  let a = tf(r, 21, -3), b = tf(r, 3, -4.5);
  g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]);
  a = tf(r, 4, 3); b = [lerp(hem.front[0], hem.back[0], 0.3), lerp(hem.front[1], hem.back[1], 0.3)];
  g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]);
  a = tf(r, 2, -1); b = [lerp(hem.front[0], hem.back[0], 0.65), lerp(hem.front[1], hem.back[1], 0.65)];
  g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]);
  g.stroke();
  g.restore();
}

function drawSareeBody(g, r, P, L) {
  // skirt from the waist to the ankles, following the legs
  const xs = [r.Kn[0], r.Kf[0]], ax = [r.An[0], r.Af[0]];
  const fwd = r.Kn[0] >= r.Kf[0] ? 0 : 1;
  const Kf = fwd === 0 ? r.Kn : r.Kf, Kb = fwd === 0 ? r.Kf : r.Kn;
  const Af = r.An[0] >= r.Af[0] ? r.An : r.Af, Ab = r.An[0] >= r.Af[0] ? r.Af : r.An;
  const nrm = (A, B, sgn) => {
    const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1;
    return [sgn * dy / l, -sgn * dx / l];
  };
  const n1 = nrm(r.H, Kf, 1), n2 = nrm(Kf, Af, 1), n3 = nrm(r.H, Kb, -1), n4 = nrm(Kb, Ab, -1);
  const hemY = Math.max(r.An[1], r.Af[1]) + 1.2;
  const skirt = [
    tf(r, 3, -7.0),
    tf(r, 3, 7.0),
    [Kf[0] + n1[0] * 5.6, Kf[1] + n1[1] * 5.6],
    [Af[0] + n2[0] * 4.2 + 1.2, Math.min(Af[1] + 0.8, hemY) ],
    [Ab[0] + n4[0] * 4.6 - 0.8, Math.min(Ab[1] + 0.8, hemY)],
    [Kb[0] + n3[0] * 6.2, Kb[1] + n3[1] * 6.2],
  ];
  smoothPath(g, skirt);
  const c = tf(r, -12, 0);
  g.fillStyle = bodyGrad(g, c[0], c[1], 22, P.saree, L, 0.2, 0.34);
  g.fill();
  g.save();
  g.clip();
  // border along the hem
  g.beginPath();
  g.moveTo(skirt[3][0] + 6, skirt[3][1] - 2.6);
  g.lineTo(skirt[4][0] - 6, skirt[4][1] - 2.6);
  g.lineWidth = 2.2; g.strokeStyle = rgb(P.border, 0.85); g.stroke();
  // pleats in front
  g.lineWidth = 0.8; g.strokeStyle = rgb(dim(P.saree, 0.6), 0.35);
  g.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = tf(r, 2, 4.5 - i * 1.6);
    g.moveTo(a[0], a[1]);
    g.lineTo(lerp(skirt[2][0], skirt[3][0], 0.9) - i * 2.4, skirt[3][1]);
  }
  g.stroke();
  g.restore();
  // upper body: the saree drape over a blouse
  const top = [
    tf(r, 1, -7.0),
    tf(r, 14, -6.6),
    tf(r, 24, -6.0),
    tf(r, 28.6, -3.8),
    tf(r, 30.4, -1.6),
    tf(r, 30.0, 2.2),
    tf(r, 25.5, 6.4),
    tf(r, 16, 7.2),
    tf(r, 6, 6.4),
    tf(r, 1, 6.6),
  ];
  smoothPath(g, top);
  const c2 = tf(r, 16, 0);
  g.fillStyle = bodyGrad(g, c2[0], c2[1], 16, mix(P.saree, SUN, 0.04), L, 0.22, 0.3);
  g.fill();
  // diagonal drape line from the shoulder to the waist
  g.save();
  g.clip();
  g.beginPath();
  let a = tf(r, 29, 1), b = tf(r, 4, -7);
  g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]);
  g.lineWidth = 2.0; g.strokeStyle = rgb(P.border, 0.7); g.stroke();
  a = tf(r, 24, 4); b = tf(r, 6, -3);
  g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]);
  g.lineWidth = 1.0; g.strokeStyle = rgb(dim(P.saree, 0.6), 0.25); g.stroke();
  g.restore();
}

function headPath(g, r) {
  smoothPath(g, [
    hf(r, -5.0, 0.2), hf(r, -3.8, -4.4), hf(r, 0.2, -6.1), hf(r, 3.9, -4.3), hf(r, 4.7, -1.4),
    hf(r, 5.6, 0.7), hf(r, 4.7, 2.2), hf(r, 4.2, 4.6), hf(r, 1.2, 5.6), hf(r, -3.2, 4.0),
  ]);
}

function drawHead(g, r, P, L) {
  // neck
  limbFill(g, tf(r, 27, 0.4), hf(r, -0.6, 3.6), 4.4, 4.0, dim(P.skin, 0.08), L);
  headPath(g, r);
  g.fillStyle = bodyGrad(g, r.C[0], r.C[1], 6, P.skin, L, 0.2, 0.34);
  g.fill();
  if (P.woman) {
    // pallu over the head, falling down the back
    const pts = [
      hf(r, 3.8, -4.6), hf(r, 1.2, -7.6), hf(r, -4.4, -6.4), hf(r, -6.8, -2.0), hf(r, -7.0, 4.2),
      tf(r, 24, -7.6), tf(r, 14, -8.4), tf(r, 6, -8.0), tf(r, 10, -5.5), tf(r, 22, -2.5),
      hf(r, -1.6, 5.0), hf(r, 0.8, 1.6), hf(r, 2.4, -2.6),
    ];
    smoothPath(g, pts);
    g.fillStyle = bodyGrad(g, r.C[0], r.C[1] + 6, 12, mix(P.saree, SUN, 0.05), L, 0.24, 0.32);
    g.fill();
    g.save();
    g.clip();
    // border framing the face
    smoothPath(g, [hf(r, 3.8, -4.6), hf(r, 2.4, -2.6), hf(r, 0.8, 1.6), hf(r, -1.6, 5.0), tf(r, 22, -2.5)], false);
    g.lineWidth = 2.6; g.strokeStyle = rgb(P.border, 0.8); g.stroke();
    g.restore();
  } else {
    const pts = [
      hf(r, 4.4, -1.9), hf(r, 5.3, -5.3), hf(r, 3.0, -8.8), hf(r, -1.0, -9.6), hf(r, -5.3, -7.6),
      hf(r, -6.7, -3.4), hf(r, -5.9, 0.4), hf(r, -2.6, -1.0), hf(r, 1.6, -2.1),
    ];
    if (P.tail) {
      // loose end of the safa, hanging down behind the head
      const o = hf(r, -5.4, -3.0), o2 = hf(r, -4.2, -0.6);
      smoothPath(g, [o, [o[0] - 2.2, o[1] + 5.5], [o[0] - 2.4, o[1] + 12.5], [o[0] + 0.2, o[1] + 12.2], [o2[0], o2[1] + 3], o2]);
      g.fillStyle = rgb(dim(P.safa, 0.24));
      g.fill();
    }
    smoothPath(g, pts);
    g.fillStyle = bodyGrad(g, r.C[0], r.C[1] - 4, 7, P.safa, L, 0.26, 0.36);
    g.fill();
    g.save();
    g.clip();
    g.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const y0 = -2.6 - i * 1.7;
      smoothPath(g, [hf(r, 5.4, y0 - 0.6), hf(r, 0, y0 - 1.6 + i * 0.3), hf(r, -6.8, y0 + 2.6)], false);
      g.lineWidth = 0.9;
      g.strokeStyle = i % 2 ? rgb(dim(P.safa, 0.5), 0.35) : rgb(P.safa2, 0.45);
      g.stroke();
    }
    g.restore();
  }
}

// A bundle of cut wheat lying along +x from its butt end at the origin (ears at the far end), th thick.
function drawBundle(g, len, th, L, alpha = 1, earsLeft = false, seed = 1) {
  if (alpha <= 0.01) return;
  const R = rng(4100 + seed * 97);
  g.save();
  if (alpha < 1) g.globalAlpha *= alpha;
  if (earsLeft) g.scale(-1, 1);
  const pal = cropPal(1);
  const tieX = len * 0.34, earX = len * 0.62;
  // loose mass of straw: full at the butts, pinched at the band, fanning into the ears
  smoothPath(g, [[0.3, -th * 0.42], [tieX * 0.5, -th * 0.4], [tieX, -th * 0.3], [earX, -th * 0.55], [len * 0.84, -th * 0.5],
    [len * 0.9, 0], [len * 0.84, th * 0.48], [earX, th * 0.52], [tieX, th * 0.3], [tieX * 0.5, th * 0.42], [0.3, th * 0.44]]);
  const gr = g.createLinearGradient(0, -th * 0.6, 0, th * 0.6);
  gr.addColorStop(0, rgb(lit(pal.stem, 0.16)));
  gr.addColorStop(0.5, rgb(dim(pal.stem, 0.12)));
  gr.addColorStop(1, rgb(dim(pal.stem, 0.45)));
  g.fillStyle = gr;
  g.fill();
  // strands: gathered at the band, spreading towards both ends
  g.lineCap = 'round';
  for (let i = 0; i < 20; i++) {
    const f = (i % 2 ? i : 19 - i) / 19 - 0.5;
    const y0 = f * th * 0.82 + (R() - 0.5) * 1.2, y1 = f * th * 1.0 + (R() - 0.5) * 1.6;
    const c = f < -0.2 ? lit(pal.stem, 0.3 + R() * 0.1) : f > 0.25 ? dim(pal.stem, 0.25 + R() * 0.15) : mix(pal.stem, SUN, R() * 0.2);
    g.beginPath();
    g.moveTo(R() * 1.6 - 0.3, y0);
    g.quadraticCurveTo(tieX, f * th * 0.5, earX + R() * 5 - 1, y1);
    g.lineWidth = 0.55 + R() * 0.35; g.strokeStyle = rgb(c, 0.9); g.stroke();
  }
  // ears, fanning out
  for (let i = 0; i < 14; i++) {
    const f = (i % 2 ? i : 13 - i) / 13 - 0.5;
    const ang = PI / 2 + f * 0.8 + (R() - 0.5) * 0.2;
    const dk = f > 0.2 ? 0.32 : f < -0.2 ? 0 : 0.14;
    drawEar(g, earX - 2 + R() * 4, f * th * 0.85, ang, len * 0.19, 2.6, len * 0.16, pal, dk, R);
  }
  // cut ends, a little ragged
  g.fillStyle = rgb(dim(pal.stem, 0.36));
  for (let i = 0; i < 8; i++) {
    g.beginPath();
    g.ellipse(0.2 + R() * 1.0, (i / 7 - 0.5) * th * 0.78, 0.5, 0.65, 0, 0, TAU);
    g.fill();
  }
  // twisted straw band across the waist
  g.beginPath();
  g.moveTo(tieX - 0.4, -th * 0.33); g.quadraticCurveTo(tieX + 1.2, 0, tieX - 0.4, th * 0.33);
  g.lineWidth = 2.0; g.strokeStyle = 'rgb(132,102,58)'; g.stroke();
  g.beginPath();
  for (let k = -2; k <= 2; k++) { g.moveTo(tieX - 0.9, k * th * 0.12 - 0.5); g.lineTo(tieX + 0.9, k * th * 0.12 + 0.6); }
  g.lineWidth = 0.35; g.strokeStyle = 'rgba(70,48,22,0.6)'; g.stroke();
  g.restore();
}

function drawSickle(g, E, W, u) {
  const a = Math.atan2(W[1] - E[1], W[0] - E[0]);
  g.save();
  g.translate(W[0], W[1]);
  g.rotate(a + 0.25);
  // wooden handle through the fist
  capsule(g, [-2.4, 0], [3.4, 0], 1.6, 1.4);
  g.fillStyle = 'rgb(108,72,40)';
  g.fill();
  // crescent blade (hansiya), edge on the inside of the curve
  g.beginPath();
  g.moveTo(3.2, -0.5);
  g.bezierCurveTo(9.5, -1.8, 13.5, 3.5, 10.5, 9.2);
  g.bezierCurveTo(11.6, 4.2, 8.6, 0.9, 3.2, 0.7);
  g.closePath();
  const gr = g.createLinearGradient(4, -1, 11, 8);
  gr.addColorStop(0, 'rgb(150,150,146)');
  gr.addColorStop(0.5, 'rgb(104,104,100)');
  gr.addColorStop(1, 'rgb(70,70,68)');
  g.fillStyle = gr;
  g.fill();
  g.beginPath();
  g.moveTo(3.6, 0.6);
  g.bezierCurveTo(8.6, 1.0, 11.4, 4.4, 10.5, 9.0);
  g.lineWidth = 0.35; g.strokeStyle = 'rgba(232,232,226,0.75)'; g.stroke();
  g.restore();
}

function drawHandful(g, W, alpha, u) {
  if (alpha <= 0.01) return;
  const pal = cropPal(1);
  const R = rng(77);
  const lean = 0.55 + 0.25 * Math.sin(u * TAU);
  g.save();
  g.globalAlpha *= alpha;
  g.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const a = lean + (i - 3.5) * 0.07, len = 19 + (i % 3) * 2.5;
    const bx = W[0] - Math.sin(a) * 6, by = W[1] + Math.cos(a) * 6;
    const tx = W[0] + Math.sin(a) * len, ty = W[1] - Math.cos(a) * len;
    g.beginPath();
    g.moveTo(bx, by);
    g.lineTo(tx, ty);
    g.lineWidth = 0.8; g.strokeStyle = rgb(i % 2 ? pal.stem : lit(pal.stem, 0.2)); g.stroke();
    drawEar(g, tx, ty, a + 0.2, 8, 2.6, 7, pal, i % 3 === 0 ? 0.2 : 0, R);
  }
  g.restore();
}

export function drawPerson(ctx, { pose = 'stand', t = 0, variant = 0, facing = 1 } = {}) {
  const vi = ((variant | 0) % PEOPLE.length + PEOPLE.length) % PEOPLE.length;
  const P = PEOPLE[vi];
  const L = [-facing * 0.7071, -0.7071];
  const r = rig(pose, t, variant | 0);
  const g = ctx;
  g.save();
  g.scale(facing, 1);
  if (pose !== 'drive') {
    const cx = (r.An[0] + r.Af[0]) / 2 + (pose === 'reap' ? 8 : 0);
    softEllipse(g, cx + 3 * facing, 0.2, pose === 'reap' ? 24 : 15, 3.2, PAL.shadow, 0.34);
  }
  // far side
  if (pose === 'reap') drawHandful(g, r.Wf, r.handful, r.u);
  drawArm(g, r, P, false, L);
  drawLeg(g, r, P, false, L);
  drawLeg(g, r, P, true, L);
  if (P.woman) drawSareeBody(g, r, P, L);
  else {
    if (P.lower === 'dhoti') {
      // the dhoti's front fold between the legs
      const a = [lerp(r.H[0], r.Kn[0], 0.85), lerp(r.H[1], r.Kn[1], 0.85)], b = [lerp(r.H[0], r.Kf[0], 0.85), lerp(r.H[1], r.Kf[1], 0.85)];
      smoothPath(g, [[r.H[0] - 2, r.H[1] - 2], [r.H[0] + 4, r.H[1]], [a[0] + 2, a[1] + 2], [b[0] - 2, b[1] + 2]]);
      g.fillStyle = rgb(dim(P.low, 0.12));
      g.fill();
    }
    drawKurta(g, r, P, L);
  }
  drawHead(g, r, P, L);
  if (r.load) {
    // a sheaf carried across the head on a cloth pad
    const top = hf(r, -0.5, -8.6);
    const bob = r.hA;
    g.save();
    g.translate(top[0], top[1] - 1.2);
    g.rotate(bob + 0.04 * Math.sin(r.u * TAU * 2));
    // the cloth pad (indhi) between head and load
    g.beginPath(); g.ellipse(0.5, 2.2, 6.4, 1.9, 0, 0, TAU);
    g.fillStyle = rgb(P.woman ? dim(P.saree, 0.15) : [196, 186, 164]); g.fill();
    g.translate(-27, -5.2);
    drawBundle(g, 52, 15, L, 1, false, 3 + (variant | 0));
    g.restore();
  }
  if (r.sheaf) {
    g.save();
    g.translate(r.sheaf.x, r.sheaf.y);
    g.rotate(0.06);
    drawBundle(g, 40, 10, L, r.sheaf.a, false, 7 + (variant | 0) + Math.floor((t + (variant | 0) * 0.37) / 2));
    g.restore();
  }
  drawArm(g, r, P, true, L);
  if (r.sickle) drawSickle(g, r.En, r.Wn, r.u);
  g.restore();
}

/* ================================================================== tractor */

export const TRACTOR = {
  rearR: 30,
  frontR: 17,
  length: 162, // body, from the hitch (x = -38) to the front weight (x = 124)
  tail: -38,
  nose: 124,
  wheelbase: 90,
  height: 116, // to the top of the driver's head
  pulley: [40, -36],
  hitch: [-38, -19],
  exhaust: [63, -100.4],
  seat: [-5, -67.5],
  drillEnd: -105, // rearmost x with the seed drill (its dust trails further back while sowing)
  trolleyEnd: -180, // rearmost x with the trolley
};

const TYRE = [56, 52, 48];
const RIM = [196, 188, 166];

function drawTyre(g, cx, cy, R, ang, opts) {
  const { lugs = 0, rimR = R * 0.58, bolts = 6, holes = 4, shade = 0 } = opts;
  const tc = dim(TYRE, shade);
  const tyreR = lugs ? R - 2.1 : R;
  // tyre body
  let gr = g.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.2, cx, cy, R);
  gr.addColorStop(0, rgb(lit(tc, 0.12)));
  gr.addColorStop(0.7, rgb(tc));
  gr.addColorStop(1, rgb(dim(tc, 0.4)));
  g.beginPath();
  g.arc(cx, cy, tyreR, 0, TAU);
  g.fillStyle = gr;
  g.fill();
  if (lugs) {
    // tread lugs stand out of the outline, chevrons alternate
    for (let k = 0; k < lugs; k++) {
      const a = ang + (k * TAU) / lugs + (k % 2 ? 0.05 : -0.05);
      const l = Math.max(0, Math.cos(a + 2.36));
      const c = mix(dim(tc, 0.15), [120, 116, 108], l * 0.55);
      const w0 = 0.1, w1 = 0.07, r0 = tyreR - 1.0, r1 = R;
      g.beginPath();
      g.moveTo(cx + Math.cos(a - w0) * r0, cy + Math.sin(a - w0) * r0);
      g.lineTo(cx + Math.cos(a - w1) * r1, cy + Math.sin(a - w1) * r1);
      g.lineTo(cx + Math.cos(a + w1) * r1, cy + Math.sin(a + w1) * r1);
      g.lineTo(cx + Math.cos(a + w0) * r0, cy + Math.sin(a + w0) * r0);
      g.closePath();
      g.fillStyle = rgb(c);
      g.fill();
      // lug end on the shoulder of the sidewall
      const a2 = a + (k % 2 ? 0.05 : -0.05);
      g.beginPath();
      g.moveTo(cx + Math.cos(a2) * (tyreR - 4.2), cy + Math.sin(a2) * (tyreR - 4.2));
      g.lineTo(cx + Math.cos(a2) * (tyreR - 0.6), cy + Math.sin(a2) * (tyreR - 0.6));
      g.lineWidth = 1.6;
      g.strokeStyle = rgb(mix(tc, [10, 10, 10], 0.4), 0.7);
      g.stroke();
    }
  } else {
    // small tread blocks on the rim of a front / trolley tyre
    const n = Math.round(R * 1.1);
    g.lineWidth = 0.9;
    g.strokeStyle = rgb(dim(tc, 0.4), 0.8);
    g.beginPath();
    for (let k = 0; k < n; k++) {
      const a = ang + (k * TAU) / n;
      g.moveTo(cx + Math.cos(a) * (R - 1.8), cy + Math.sin(a) * (R - 1.8));
      g.lineTo(cx + Math.cos(a) * (R - 0.2), cy + Math.sin(a) * (R - 0.2));
    }
    g.stroke();
  }
  // sheen on the upper-left of the sidewall
  g.beginPath();
  g.arc(cx, cy, tyreR * 0.84, PI * 1.02, PI * 1.5);
  g.lineWidth = tyreR * 0.16;
  g.strokeStyle = 'rgba(255,250,240,0.07)';
  g.stroke();
  // bead ring
  g.beginPath();
  g.arc(cx, cy, rimR + 1.6, 0, TAU);
  g.lineWidth = 1.4;
  g.strokeStyle = 'rgba(14,12,10,0.5)';
  g.stroke();
  // rim disc
  const rc = dim(RIM, shade);
  gr = g.createLinearGradient(cx - rimR, cy - rimR, cx + rimR, cy + rimR);
  gr.addColorStop(0, rgb(lit(rc, 0.3)));
  gr.addColorStop(0.5, rgb(rc));
  gr.addColorStop(1, rgb(dim(rc, 0.4)));
  g.beginPath();
  g.arc(cx, cy, rimR, 0, TAU);
  g.fillStyle = gr;
  g.fill();
  // rolled edge
  g.beginPath();
  g.arc(cx, cy, rimR - 0.8, 0, TAU);
  g.lineWidth = 1.2;
  g.strokeStyle = rgb(dim(rc, 0.35), 0.6);
  g.stroke();
  // dish and holes
  g.beginPath();
  g.arc(cx, cy, rimR * 0.62, 0, TAU);
  g.fillStyle = rgb(dim(rc, 0.18));
  g.fill();
  for (let k = 0; k < holes; k++) {
    const a = ang + (k * TAU) / holes + PI / holes;
    const hx = cx + Math.cos(a) * rimR * 0.8, hy = cy + Math.sin(a) * rimR * 0.8;
    g.save();
    g.translate(hx, hy);
    g.rotate(a + PI / 2);
    g.beginPath();
    g.ellipse(0, 0, rimR * 0.17, rimR * 0.09, 0, 0, TAU);
    g.fillStyle = 'rgba(26,22,20,0.85)';
    g.fill();
    g.restore();
  }
  // bolts
  g.fillStyle = rgb(dim(rc, 0.5));
  for (let k = 0; k < bolts; k++) {
    const a = ang + (k * TAU) / bolts;
    g.beginPath();
    g.arc(cx + Math.cos(a) * rimR * 0.44, cy + Math.sin(a) * rimR * 0.44, Math.max(0.6, rimR * 0.06), 0, TAU);
    g.fill();
  }
  // hub
  gr = g.createRadialGradient(cx - rimR * 0.08, cy - rimR * 0.1, 0, cx, cy, rimR * 0.26);
  gr.addColorStop(0, rgb(lit(dim(rc, 0.3), 0.2)));
  gr.addColorStop(1, rgb(dim(rc, 0.55)));
  g.beginPath();
  g.arc(cx, cy, rimR * 0.26, 0, TAU);
  g.fillStyle = gr;
  g.fill();
}

function puffs(g, x, y, t, n, period, opt) {
  const { dx = -48, dy = -30, r0 = 2.5, r1 = 12, col = [118, 116, 110], a0 = 0.3 } = opt;
  for (let i = 0; i < n; i++) {
    const age = frac(t / period + i / n);
    const wob = Math.sin((t * 1.3 + i * 2.1)) * 2;
    const px = x + dx * age + dx * 0.25 * age * age + wob * age;
    const py = y + dy * age * (1 - age * 0.35);
    const a = a0 * (1 - age) * Math.min(1, age * 7);
    softEllipse(g, px, py, r0 + (r1 - r0) * age, (r0 + (r1 - r0) * age) * 0.82, col, a);
  }
}

function drawDrill(g, wheel, t, sowing) {
  const blue = [66, 92, 118];
  // three-point linkage
  g.lineCap = 'round';
  g.strokeStyle = 'rgb(54,54,52)';
  g.lineWidth = 2.4;
  g.beginPath(); g.moveTo(-26, -22); g.lineTo(-52, -25); g.stroke();
  g.lineWidth = 2.0;
  g.beginPath(); g.moveTo(-24, -50); g.lineTo(-52, -47); g.stroke();
  g.lineWidth = 2.2;
  g.beginPath(); g.moveTo(-52, -47); g.lineTo(-54, -25); g.stroke();
  // far depth wheel
  drawTyre(g, -93, -7.5, 7.5, wheel * 30 / 7.5 + 0.3, { rimR: 4.5, bolts: 4, holes: 0, shade: 0.35 });
  // tines: two staggered ranks across the width, far ones first
  const tips = [];
  for (let i = 0; i < 9; i++) {
    const depth = (8 - i) / 8; // 1 far .. 0 near
    const ox = depth * 11, oy = -depth * 4.2;
    const bx = (i % 2 ? -66 : -81) + ox, by = -24 + oy;
    const tip = [bx + 4.5, 1.2 + oy * 0.15];
    tips.push({ tip, depth, bx, by });
    const c = mix([60, 60, 58], [28, 28, 26], depth * 0.6);
    // seed tube
    g.beginPath();
    g.moveTo(-86 + i * 4.2 + ox * 0.4, -34 + oy * 0.6);
    g.quadraticCurveTo(bx - 3, by + 4, bx + 1.6, -8 + oy * 0.4);
    g.lineWidth = 1.0;
    g.strokeStyle = rgb(mix([40, 40, 38], [90, 90, 86], 1 - depth), 0.9);
    g.stroke();
    // spring tine
    g.beginPath();
    g.moveTo(bx, by);
    g.quadraticCurveTo(bx - 4.5, by + 12, tip[0], tip[1]);
    g.lineWidth = 1.7;
    g.strokeStyle = rgb(c);
    g.stroke();
    g.beginPath();
    g.moveTo(tip[0] - 1.8, tip[1] - 4.2);
    g.lineTo(tip[0] + 0.8, tip[1]);
    g.lineWidth = 2.2;
    g.strokeStyle = rgb(mix(c, [120, 116, 108], 0.3));
    g.stroke();
  }
  // main frame bar
  g.beginPath();
  g.rect(-97, -27, 47, 4.5);
  let gr = g.createLinearGradient(0, -27, 0, -22.5);
  gr.addColorStop(0, rgb(lit(blue, 0.2)));
  gr.addColorStop(1, rgb(dim(blue, 0.4)));
  g.fillStyle = gr;
  g.fill();
  // seed box
  g.beginPath();
  g.moveTo(-98, -55); g.lineTo(-46, -55); g.lineTo(-46, -44); g.lineTo(-51, -34); g.lineTo(-92, -34); g.lineTo(-98, -44); g.closePath();
  gr = g.createLinearGradient(-99, -55, -60, -30);
  gr.addColorStop(0, rgb(lit(blue, 0.25)));
  gr.addColorStop(0.55, rgb(blue));
  gr.addColorStop(1, rgb(dim(blue, 0.38)));
  g.fillStyle = gr;
  g.fill();
  // panel seam, and the lid with a lip
  g.fillStyle = 'rgba(20,30,44,0.35)';
  g.fillRect(-98, -44.6, 52, 0.9);
  g.fillStyle = 'rgba(220,230,240,0.18)';
  g.fillRect(-98, -43.7, 52, 0.6);
  g.beginPath();
  g.rect(-100, -58, 56, 3.6);
  gr = g.createLinearGradient(0, -58, 0, -54.4);
  gr.addColorStop(0, rgb(lit(blue, 0.35)));
  gr.addColorStop(1, rgb(dim(blue, 0.3)));
  g.fillStyle = gr;
  g.fill();
  // seed metering shaft and outlets under the box
  g.fillStyle = 'rgba(30,32,34,0.75)';
  for (let i = 0; i < 9; i++) g.fillRect(-88 + i * 4.2, -35, 2.4, 2.6);
  // weathering
  g.fillStyle = 'rgba(120,90,60,0.18)';
  g.fillRect(-92, -38, 40, 3);
  // near depth wheel
  drawTyre(g, -97, -7.5, 7.5, wheel * 30 / 7.5, { rimR: 4.5, bolts: 4, holes: 0 });
  g.lineWidth = 2;
  g.strokeStyle = 'rgb(50,50,48)';
  g.beginPath(); g.moveTo(-97, -7.5); g.lineTo(-90, -25); g.stroke();
  // soil turned by the near tines
  for (const tp of tips) {
    if (tp.depth > 0.3) continue;
    softEllipse(g, tp.tip[0] - 2, 0.5, 4.5, 1.6, [70, 50, 32], 0.45);
  }
  if (sowing) {
    // seed trickling down the tubes into the furrow
    g.fillStyle = 'rgba(206,160,74,0.95)';
    for (let i = 0; i < 9; i++) {
      const tp = tips[i];
      if (tp.depth > 0.6) continue;
      for (let k = 0; k < 3; k++) {
        const f = frac(t * 2.6 + i * 0.37 + k / 3);
        g.beginPath();
        g.ellipse(tp.tip[0] - 0.6 + f * 0.4, -8 + f * 8.4 + tp.tip[1] * 0.2, 0.55, 0.38, 0.5, 0, TAU);
        g.fill();
      }
    }
    // small clods thrown back and dust rising behind
    for (let i = 0; i < 6; i++) {
      const f = frac(t * 1.6 + i / 6);
      const x = -70 - (i % 3) * 12 - f * 8, y = -Math.sin(PI * f) * 2.5;
      g.beginPath(); g.arc(x, y, 0.7, 0, TAU);
      g.fillStyle = `rgba(92,68,44,${(0.7 * (1 - f)).toFixed(3)})`;
      g.fill();
    }
    puffs(g, -84, -3, t, 7, 2.2, { dx: -44, dy: -18, r0: 3, r1: 13, col: [170, 142, 106], a0: 0.26 });
  }
}

function sackPath(g, w, h, lump) {
  const hw = w / 2;
  g.beginPath();
  g.moveTo(-hw + 1.6, -h + 1.0);
  g.bezierCurveTo(-hw * 0.4, -h - 1.8 - lump, hw * 0.3, -h - 0.6 + lump, hw - 1.4, -h + 0.7);
  g.bezierCurveTo(hw + 1.2, -h * 0.7, hw + 0.9, -h * 0.25, hw - 0.8, -0.7);
  g.bezierCurveTo(hw * 0.3, 0.9, -hw * 0.3, 0.6, -hw + 0.7, -0.8);
  g.bezierCurveTo(-hw - 1.0, -h * 0.3, -hw - 1.2, -h * 0.7, -hw + 1.6, -h + 1.0);
  g.closePath();
}

function drawSack(g, x, y, ang, k, alpha) {
  const w = 28.5, h = 14.5;
  const lump = (hash2(k, 3) - 0.5) * 1.6;
  g.save();
  g.translate(x, y);
  g.rotate(ang);
  if (alpha < 1) g.globalAlpha *= alpha;
  // contact shade on what lies below
  g.beginPath();
  g.ellipse(1.2, 0.2, w * 0.5, 2.4, 0, 0, TAU);
  g.fillStyle = 'rgba(46,36,24,0.25)';
  g.fill();
  sackPath(g, w, h, lump);
  const jute = k % 4 === 3;
  const base = jute ? [190, 158, 112] : [228, 224, 210];
  const gr = g.createLinearGradient(-w * 0.2, -h - 1, w * 0.1, 0.5);
  gr.addColorStop(0, rgb(lit(base, 0.3)));
  gr.addColorStop(0.45, rgb(base));
  gr.addColorStop(1, rgb(dim(base, 0.36)));
  g.fillStyle = gr;
  g.fill();
  g.save();
  g.clip();
  // the light on the round top, shade tucked under the belly
  softEllipse(g, -w * 0.12, -h * 0.72, w * 0.36, h * 0.3, SUN, 0.35);
  softEllipse(g, w * 0.08, 0.5, w * 0.55, h * 0.3, PAL.shadow, 0.22);
  // faint weave and, on the plastic sacks, a thin printed stripe
  g.lineWidth = 0.3;
  g.strokeStyle = jute ? 'rgba(96,70,36,0.16)' : 'rgba(120,112,96,0.07)';
  g.beginPath();
  for (let xx = -w / 2; xx < w / 2; xx += 1.2) { g.moveTo(xx, -h - 2); g.lineTo(xx + 1, 1); }
  g.stroke();
  if (!jute) {
    g.strokeStyle = 'rgba(70,112,86,0.22)';
    g.lineWidth = 0.9;
    g.beginPath(); g.moveTo(-w / 2, -h * 0.55); g.quadraticCurveTo(0, -h * 0.62 - lump * 0.4, w / 2, -h * 0.55); g.stroke();
  }
  // creases where the sack is pinched at its ends
  g.strokeStyle = rgb(dim(base, 0.5), 0.3);
  g.lineWidth = 0.6;
  g.beginPath();
  g.moveTo(-w / 2 + 1.5, -h * 0.75); g.quadraticCurveTo(-w / 2 + 4.5, -h * 0.5, -w / 2 + 2, -h * 0.2);
  g.moveTo(w / 2 - 4, -h * 0.85); g.quadraticCurveTo(w / 2 - 6.5, -h * 0.5, w / 2 - 3.5, -h * 0.15);
  g.stroke();
  g.restore();
  // sewn mouth: stitches along the right end, tufted corners
  g.lineWidth = 0.45;
  g.strokeStyle = 'rgba(100,90,74,0.55)';
  g.setLineDash([0.9, 0.7]);
  g.beginPath();
  g.moveTo(w / 2 - 2.2, -h + 1.4);
  g.quadraticCurveTo(w / 2 - 0.9, -h * 0.5, w / 2 - 2.0, -1.4);
  g.stroke();
  g.setLineDash([]);
  g.fillStyle = rgb(dim(base, 0.1));
  g.beginPath(); g.moveTo(w / 2 - 1.8, -h + 1.0); g.lineTo(w / 2 + 1.4, -h - 0.4); g.lineTo(w / 2 - 0.4, -h + 2.6); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(w / 2 - 1.4, -1.4); g.lineTo(w / 2 + 1.5, 0.0); g.lineTo(w / 2 - 0.4, -3.0); g.closePath(); g.fill();
  g.restore();
}

const SACK_SLOTS = [
  [-158, -52], [-129.5, -52], [-101, -52], [-72.5, -52],
  [-144, -65], [-115.5, -65], [-87, -65],
  [-130, -78], [-101.5, -78],
  [-116, -91],
];

function drawTrolley(g, wheel, t, load) {
  const paint = [64, 98, 116];
  // drawbar
  g.beginPath();
  g.moveTo(-36, -21); g.lineTo(-58, -38); g.lineTo(-58, -33); g.lineTo(-38, -17.5); g.closePath();
  g.fillStyle = 'rgb(48,48,46)';
  g.fill();
  // sacks (their bottoms are hidden by the side wall)
  const n = clamp(load, 0, 1) * SACK_SLOTS.length;
  for (let k = 0; k < SACK_SLOTS.length; k++) {
    const f = clamp(n - k, 0, 1);
    if (f <= 0) break;
    const s = SACK_SLOTS[k];
    const j1 = hash2(k, 7) - 0.5, j2 = hash2(k, 11) - 0.5;
    drawSack(g, s[0] + j1 * 3, s[1] - (1 - ss(f)) * 9, j2 * 0.08, k, ss(f));
  }
  // underframe
  g.fillStyle = 'rgb(44,44,42)';
  g.fillRect(-178, -37, 122, 5);
  // wheel and mudguard
  drawTyre(g, -116, -17, 17, wheel * 30 / 17, { rimR: 9.5, bolts: 6, holes: 0 });
  g.beginPath();
  g.arc(-116, -17, 20.5, PI + 0.32, TAU - 0.32);
  g.arc(-116, -17, 18.6, TAU - 0.32, PI + 0.32, true);
  g.closePath();
  g.fillStyle = 'rgb(46,50,52)';
  g.fill();
  // box side
  const x0 = -178, x1 = -56, y0 = -58, y1 = -36;
  let gr = g.createLinearGradient(0, y0, 0, y1);
  gr.addColorStop(0, rgb(lit(paint, 0.22)));
  gr.addColorStop(0.35, rgb(paint));
  gr.addColorStop(1, rgb(dim(paint, 0.35)));
  g.fillStyle = gr;
  g.fillRect(x0, y0, x1 - x0, y1 - y0);
  // dust and rust low on the panel
  g.save();
  g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip();
  gr = g.createLinearGradient(0, y0 + 8, 0, y1);
  gr.addColorStop(0, 'rgba(150,118,80,0)');
  gr.addColorStop(1, 'rgba(150,118,80,0.38)');
  g.fillStyle = gr;
  g.fillRect(x0, y0, x1 - x0, y1 - y0);
  softEllipse(g, -150, -40, 10, 4, [120, 70, 40], 0.25);
  softEllipse(g, -78, -39, 7, 3, [120, 70, 40], 0.22);
  g.restore();
  // stiffener ribs
  for (let x = x0 + 14; x < x1 - 4; x += 20.5) {
    g.fillStyle = rgb(lit(paint, 0.2));
    g.fillRect(x, y0 + 2, 1.1, y1 - y0 - 3);
    g.fillStyle = rgb(dim(paint, 0.4));
    g.fillRect(x + 1.1, y0 + 2, 1.4, y1 - y0 - 3);
  }
  // top rail and a thin painted pinstripe
  gr = g.createLinearGradient(0, y0 - 1.6, 0, y0 + 2);
  gr.addColorStop(0, rgb(lit(paint, 0.35)));
  gr.addColorStop(1, rgb(dim(paint, 0.2)));
  g.fillStyle = gr;
  g.fillRect(x0 - 1, y0 - 1.6, x1 - x0 + 2, 3.6);
  g.fillStyle = 'rgba(214,180,90,0.55)';
  g.fillRect(x0 + 2, y0 + 4.2, x1 - x0 - 4, 0.8);
  // tail lamps
  g.fillStyle = 'rgb(150,40,30)';
  g.fillRect(x0 + 1.5, y1 - 6, 3, 3.2);
  g.fillStyle = 'rgba(255,180,150,0.5)';
  g.fillRect(x0 + 1.8, y1 - 5.8, 1.2, 1.2);
}

function drawBody(g, t, wheel, driver) {
  const red = PAL.tractorRed;
  const grey = [70, 70, 68];
  // far wheels, peeking out behind
  drawTyre(g, 93, -18.5, 17, (wheel * 30) / 17 + 0.4, { rimR: 9.5, bolts: 5, holes: 3, shade: 0.45 });
  // transmission and rear housing
  g.fillStyle = rgb(dim(grey, 0.15));
  g.beginPath();
  g.moveTo(-18, -48); g.lineTo(34, -48); g.lineTo(38, -26); g.lineTo(-18, -24); g.closePath();
  g.fill();
  // engine block, sump, front axle
  let gr = g.createLinearGradient(0, -44, 0, -24);
  gr.addColorStop(0, rgb(lit(grey, 0.1)));
  gr.addColorStop(1, rgb(dim(grey, 0.4)));
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(36, -44); g.lineTo(112, -44); g.lineTo(112, -28); g.lineTo(100, -24); g.lineTo(46, -24); g.lineTo(36, -30); g.closePath();
  g.fill();
  g.fillStyle = 'rgba(30,30,28,0.6)';
  g.beginPath(); g.arc(64, -33, 3.2, 0, TAU); g.fill();
  g.fillStyle = 'rgba(160,160,150,0.35)';
  g.beginPath(); g.arc(63.2, -33.8, 1.2, 0, TAU); g.fill();
  g.fillStyle = rgb(dim(grey, 0.3));
  g.fillRect(84, -30, 9, 13);
  // front weight frame
  gr = g.createLinearGradient(0, -40, 0, -26);
  gr.addColorStop(0, 'rgb(92,92,88)');
  gr.addColorStop(1, 'rgb(46,46,44)');
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(112, -40); g.lineTo(124, -40); g.quadraticCurveTo(126, -40, 126, -37); g.lineTo(126, -29); g.quadraticCurveTo(126, -26, 123, -26); g.lineTo(112, -26); g.closePath();
  g.fill();
  // footrest
  g.fillStyle = 'rgb(40,40,38)';
  g.fillRect(4, -39, 34, 2.4);
  // hood
  g.beginPath();
  g.moveTo(31, -65);
  g.lineTo(108, -61.5);
  g.quadraticCurveTo(116, -61, 117, -54);
  g.lineTo(118, -42);
  g.lineTo(33, -42);
  g.closePath();
  gr = g.createLinearGradient(0, -65, 0, -42);
  gr.addColorStop(0, rgb(lit(red, 0.3)));
  gr.addColorStop(0.18, rgb(lit(red, 0.08)));
  gr.addColorStop(0.55, rgb(red));
  gr.addColorStop(1, rgb(dim(red, 0.3)));
  g.fillStyle = gr;
  g.fill();
  g.save();
  g.clip();
  // long soft reflection and dust at the bottom
  gr = g.createLinearGradient(31, 0, 118, 0);
  gr.addColorStop(0, 'rgba(255,240,220,0.14)');
  gr.addColorStop(0.5, 'rgba(255,240,220,0)');
  gr.addColorStop(1, 'rgba(40,10,6,0.18)');
  g.fillStyle = gr;
  g.fillRect(31, -66, 88, 25);
  g.fillStyle = 'rgba(236,224,200,0.55)';
  g.fillRect(34, -57.4, 74, 0.9);
  g.fillStyle = 'rgba(40,14,10,0.35)';
  g.fillRect(34, -43.5, 84, 1.5);
  // dust from the field on the lower panel
  gr = g.createLinearGradient(0, -52, 0, -42);
  gr.addColorStop(0, 'rgba(160,128,90,0)');
  gr.addColorStop(1, 'rgba(160,128,90,0.3)');
  g.fillStyle = gr;
  g.fillRect(31, -52, 88, 11);
  g.restore();
  // side vents
  g.fillStyle = 'rgba(40,16,12,0.75)';
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    g.moveTo(94 + i * 4, -54); g.lineTo(96.4 + i * 4, -54); g.lineTo(94.4 + i * 4, -47); g.lineTo(92 + i * 4, -47); g.closePath();
    g.fill();
  }
  // grille, seen nearly edge-on
  gr = g.createLinearGradient(115, 0, 121, 0);
  gr.addColorStop(0, 'rgb(64,60,56)');
  gr.addColorStop(1, 'rgb(34,32,30)');
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(115.5, -58); g.quadraticCurveTo(119, -58, 120.5, -55); g.lineTo(121, -42); g.lineTo(117.8, -42); g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(170,166,156,0.55)';
  g.lineWidth = 0.5;
  g.beginPath();
  for (let y = -55; y < -43; y += 2) { g.moveTo(117.4, y); g.lineTo(120.6, y); }
  g.stroke();
  // headlamp
  g.beginPath(); g.arc(110.5, -51.5, 2.6, 0, TAU);
  g.fillStyle = 'rgb(180,176,168)'; g.fill();
  g.beginPath(); g.arc(110.1, -51.9, 1.7, 0, TAU);
  g.fillStyle = 'rgb(236,232,214)'; g.fill();
  // dashboard / fuel tank cowl
  g.beginPath();
  g.moveTo(18, -58); g.lineTo(20, -71); g.quadraticCurveTo(21, -73.5, 24, -73.5); g.lineTo(31, -72.5); g.lineTo(34, -64.6); g.lineTo(33, -50); g.lineTo(20, -50); g.closePath();
  gr = g.createLinearGradient(18, -74, 34, -50);
  gr.addColorStop(0, rgb(lit(red, 0.3)));
  gr.addColorStop(0.5, rgb(red));
  gr.addColorStop(1, rgb(dim(red, 0.35)));
  g.fillStyle = gr;
  g.fill();
  // air pre-cleaner and exhaust
  g.fillStyle = 'rgb(56,56,54)';
  g.fillRect(55.6, -73, 2.4, 10);
  g.beginPath(); g.ellipse(56.8, -75, 3.2, 2.6, 0, 0, TAU); g.fillStyle = 'rgba(96,92,84,0.95)'; g.fill();
  g.beginPath(); g.ellipse(56.2, -75.8, 1.8, 1.1, 0, 0, TAU); g.fillStyle = 'rgba(200,196,186,0.45)'; g.fill();
  // exhaust: soot-dark pipe with a perforated heat guard, the tip bent back
  gr = g.createLinearGradient(64, 0, 68, 0);
  gr.addColorStop(0, 'rgb(96,90,84)');
  gr.addColorStop(0.4, 'rgb(60,56,52)');
  gr.addColorStop(1, 'rgb(30,28,26)');
  g.fillStyle = gr;
  g.fillRect(64.7, -96, 2.6, 34);
  g.lineCap = 'butt';
  g.beginPath(); g.moveTo(66, -95.5); g.quadraticCurveTo(66, -99.5, 63, -100.2);
  g.lineWidth = 2.6; g.strokeStyle = 'rgb(48,44,40)'; g.stroke();
  g.fillStyle = 'rgba(110,70,36,0.35)';
  g.fillRect(64.7, -96, 2.6, 5);
  gr = g.createLinearGradient(63, 0, 69.4, 0);
  gr.addColorStop(0, 'rgb(150,146,136)');
  gr.addColorStop(0.45, 'rgb(112,108,100)');
  gr.addColorStop(1, 'rgb(58,56,52)');
  g.fillStyle = gr;
  g.beginPath(); g.rect(63, -89, 6.2, 17); g.fill();
  g.fillStyle = 'rgba(34,32,30,0.55)';
  for (let yy = -87.4; yy < -73; yy += 2.2) for (let xx = 63.9; xx < 69; xx += 1.7) { g.beginPath(); g.arc(xx + ((yy * 10) % 2 ? 0.8 : 0), yy, 0.36, 0, TAU); g.fill(); }
  // seat
  g.fillStyle = 'rgb(48,46,44)';
  g.fillRect(-7, -63, 2.4, 14);
  gr = g.createLinearGradient(0, -82, 0, -63);
  gr.addColorStop(0, 'rgb(76,70,64)');
  gr.addColorStop(1, 'rgb(36,32,30)');
  g.fillStyle = gr;
  smoothPath(g, [[-18, -82], [-12.5, -82.5], [-12, -66], [-17.5, -65]]);
  g.fill();
  smoothPath(g, [[-17, -68.5], [3, -68.5], [4, -64.5], [-16, -63.5]]);
  g.fill();
  // steering column and wheel
  g.lineCap = 'round';
  g.strokeStyle = 'rgb(40,38,36)';
  g.lineWidth = 2.0;
  g.beginPath(); g.moveTo(24, -71); g.lineTo(15, -84); g.stroke();
  if (driver !== null && driver !== false) {
    g.save();
    g.translate(TRACTOR.seat[0], TRACTOR.seat[1]);
    drawPerson(g, { pose: 'drive', t, variant: driver | 0, facing: 1 });
    g.restore();
  }
  g.save();
  g.translate(14, -84.5);
  g.rotate(-0.42);
  g.beginPath(); g.ellipse(0, 0, 9, 2.4, 0, 0, TAU);
  g.lineWidth = 1.5; g.strokeStyle = 'rgb(34,32,30)'; g.stroke();
  g.beginPath(); g.ellipse(0, 0, 9, 2.4, 0, PI * 1.05, PI * 1.6);
  g.lineWidth = 0.6; g.strokeStyle = 'rgba(200,196,186,0.4)'; g.stroke();
  g.restore();
}

function drawRearWheelAndFender(g, wheel, shake) {
  const red = PAL.tractorRed;
  drawTyre(g, 0, -30, 30, wheel, { lugs: 22, rimR: 17, bolts: 8, holes: 4 });
  g.save();
  g.translate(0, shake);
  // fender over the rear wheel
  const a0 = PI + 0.1, a1 = TAU - 0.4;
  // inner face of the fender, in shadow
  g.beginPath();
  g.arc(0, -30, 33.2, a0, a1);
  g.arc(0, -30, 31.0, a1, a0, true);
  g.closePath();
  g.fillStyle = rgb(dim(red, 0.55));
  g.fill();
  // the broad outer face
  g.beginPath();
  g.arc(0, -30, 38, a0, a1);
  g.arc(0, -30, 32.6, a1, a0, true);
  g.closePath();
  const gr = g.createLinearGradient(-30, -72, 30, -30);
  gr.addColorStop(0, rgb(lit(red, 0.26)));
  gr.addColorStop(0.45, rgb(red));
  gr.addColorStop(1, rgb(dim(red, 0.34)));
  g.fillStyle = gr;
  g.fill();
  g.save();
  g.clip();
  // rolled edge catching the sun, dust settled low at the back
  g.beginPath();
  g.arc(0, -30, 37.2, a0 + 0.08, PI * 1.6);
  g.lineWidth = 1.1; g.strokeStyle = 'rgba(255,236,214,0.3)'; g.stroke();
  g.beginPath();
  g.arc(0, -30, 33.4, a0, a1);
  g.lineWidth = 1.2; g.strokeStyle = 'rgba(40,12,8,0.35)'; g.stroke();
  softEllipse(g, -34, -36, 8, 10, [150, 120, 84], 0.35);
  g.restore();
  // tail lamp on the fender
  g.save();
  g.translate(Math.cos(PI + 0.42) * 36.4, -30 + Math.sin(PI + 0.42) * 36.4);
  g.rotate(0.42 - PI / 2);
  g.fillStyle = 'rgb(46,44,42)';
  g.fillRect(-2.2, -1.6, 4.4, 3.4);
  g.fillStyle = 'rgb(196,70,36)';
  g.fillRect(-1.6, -1.1, 3.2, 2.2);
  g.restore();
  g.restore();
}

function drawPulley(g, t) {
  const [px, py] = TRACTOR.pulley;
  g.fillStyle = 'rgb(48,48,46)';
  g.fillRect(px - 6, py - 1.5, 6, 3);
  const a = t * 14;
  const gr = g.createLinearGradient(px - 6, py - 6, px + 6, py + 6);
  gr.addColorStop(0, 'rgb(150,148,140)');
  gr.addColorStop(1, 'rgb(64,62,58)');
  g.beginPath(); g.arc(px, py, 5.8, 0, TAU); g.fillStyle = gr; g.fill();
  g.beginPath(); g.arc(px, py, 4.4, 0, TAU); g.fillStyle = 'rgb(70,68,64)'; g.fill();
  g.strokeStyle = 'rgb(118,116,108)';
  g.lineWidth = 1.0;
  g.beginPath();
  for (let k = 0; k < 4; k++) {
    const b = a + (k * PI) / 2;
    g.moveTo(px, py); g.lineTo(px + Math.cos(b) * 4.2, py + Math.sin(b) * 4.2);
  }
  g.stroke();
  g.beginPath(); g.arc(px, py, 1.2, 0, TAU); g.fillStyle = 'rgb(150,148,140)'; g.fill();
}

export function drawTractor(ctx, { wheel = 0, t = 0, attach = null, load = 0, sowing = false, driver = 1 } = {}) {
  const g = ctx;
  g.save();
  // ground shade under the whole machine
  softEllipse(g, 50, 0, 86, 6, PAL.shadow, 0.3);
  softEllipse(g, 2, 0.2, 32, 3.2, PAL.shadow, 0.4);
  softEllipse(g, 91, 0.2, 18, 2.4, PAL.shadow, 0.4);
  if (attach === 'trolley') {
    softEllipse(g, -116, 0.2, 60, 4, PAL.shadow, 0.3);
    drawTrolley(g, wheel, t, load);
  } else if (attach === 'drill') {
    softEllipse(g, -72, 0.2, 30, 3, PAL.shadow, 0.3);
    drawDrill(g, wheel, t, sowing);
  }
  // body shakes a little with the engine; wheels stay on the ground
  const shake = 0.28 * Math.sin(t * 53) + 0.12 * Math.sin(t * 31);
  g.save();
  g.translate(0, shake);
  drawBody(g, t, wheel, driver);
  g.restore();
  // hitch
  g.fillStyle = 'rgb(46,46,44)';
  g.fillRect(-38, -21, 16, 3.4);
  g.beginPath(); g.arc(TRACTOR.hitch[0], TRACTOR.hitch[1], 1.8, 0, TAU); g.fill();
  // near wheels
  drawTyre(g, 90, -17, 17, (wheel * 30) / 17, { rimR: 9.5, bolts: 5, holes: 3 });
  // front axle hub cover
  g.beginPath(); g.arc(90, -17, 2.4, 0, TAU); g.fillStyle = 'rgb(60,58,56)'; g.fill();
  drawRearWheelAndFender(g, wheel, shake);
  drawPulley(g, t);
  // exhaust smoke drifting back
  puffs(g, TRACTOR.exhaust[0] - 0.5, TRACTOR.exhaust[1], t, 12, 3.4, { dx: -58, dy: -26, r0: 2.6, r1: 17, col: [118, 114, 108], a0: 0.2 });
  g.restore();
}
