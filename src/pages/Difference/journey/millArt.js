// Our own small chakki mill, for the "field to atta" journey (Canvas 2D, LOCAL units, +y down; see common.js).
//
//   drawFacade / drawFacadeLights     front wall (engine depth k 0.72), origin = bottom-left of the wall on the ground
//   drawBackWall                      inside back wall (k 0.55), origin = its bottom-left on the floor
//   drawCleaner / drawChakki / drawPacker   the three machines (k 0.62), origin = floor point under each one's centre
//   drawTruck / drawTruckLights       the delivery pickup, facing right, origin = rear wheel ground contact
//
// Static parts are painted once into offscreen sprites at the resolution the current transform needs (1, 2, 3 or
// 4.5 device px per unit, chosen from ctx.getTransform()), so they stay sharp when the camera zooms in. Everything
// that moves is drawn live from t and the inputs: no state is kept between frames.

import { PI, TAU, clamp, lerp, ss, rng, hash2, mix, rgb, cv, softEllipse, HI_FONT, EN_FONT, PAL } from './common.js';

export const MILL = { width: 980, wallH: 300, door: [400, 600], roofH: 80 };
export const ROOM = { floor: [172, 160, 140], wall: [224, 209, 174], ceiling: [122, 110, 94] };
export const STATIONS = { cleaner: 220, chakki: 500, packer: 790 };

/* ------------------------------------------------------------------ sprite cache, sized to the current zoom */
const SPR = new Map();
let fontEpoch = 0;
if (typeof document !== 'undefined' && document.fonts && document.fonts.addEventListener) {
  document.fonts.addEventListener('loadingdone', () => { fontEpoch++; });
}
function devScale(ctx) {
  const m = ctx.getTransform();
  return Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1;
}
const LEVELS = [1, 2, 3, 4.5];
function levelOf(ctx, max) {
  const s = devScale(ctx);
  for (let i = 0; i < LEVELS.length; i++) if (LEVELS[i] >= s * 0.9) return Math.min(LEVELS[i], max);
  return max;
}
// A static drawing of the box (x, y, w, h) in local units, painted once per resolution level.
function baked(key, L, x, y, w, h, paint, epoch = 0) {
  const id = key + '@' + L;
  let s = SPR.get(id);
  if (!s || s.epoch !== epoch) {
    const c = cv(w * L, h * L), g = c.getContext('2d');
    g.setTransform(L, 0, 0, L, -x * L, -y * L);
    paint(g, L);
    s = { c, x, y, w, h, pw: w * L, ph: h * L, epoch };
    SPR.set(id, s);
  }
  return s;
}
function put(ctx, s, dx = 0, dy = 0) {
  ctx.drawImage(s.c, 0, 0, s.pw, s.ph, s.x + dx, s.y + dy, s.w, s.h);
}
function memo(id, make) {
  let v = SPR.get(id);
  if (!v) { v = make(); SPR.set(id, v); }
  return v;
}

/* ------------------------------------------------------------------ small painting helpers */
const dk = (c, f) => [c[0] * f, c[1] * f, c[2] * f];
const lt = (c, f) => mix(c, [255, 251, 240], f);
const frac = (x) => x - Math.floor(x);
function lg(g, x0, y0, x1, y1, stops) {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  for (let i = 0; i < stops.length; i += 2) gr.addColorStop(stops[i], stops[i + 1]);
  return gr;
}
function rg(g, x0, y0, r0, x1, y1, r1, stops) {
  const gr = g.createRadialGradient(x0, y0, r0, x1, y1, r1);
  for (let i = 0; i < stops.length; i += 2) gr.addColorStop(stops[i], stops[i + 1]);
  return gr;
}
function rrect(g, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
function poly(g, p) {
  g.beginPath();
  g.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.closePath();
}
function seg2(g, x0, y0, x1, y1, w, col) {
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineWidth = w; g.strokeStyle = col; g.stroke();
}
// a feathered rectangle (shadows of boards, boxes)
function softRect(g, x, y, w, h, blur, col, a) {
  const n = 6;
  for (let i = 0; i < n; i++) {
    const k = ((i + 0.5) / n) * blur;
    rrect(g, x - blur / 2 + k, y - blur / 2 + k, w + blur - 2 * k, h + blur - 2 * k, blur - k + 1);
    g.fillStyle = rgb(col, a / n * 1.6);
    g.fill();
  }
}
// textures: fine grain (one device px whatever the zoom) and soft large blotches
function grainTile() {
  return memo('grainTile', () => {
    const n = 160, c = cv(n, n), g = c.getContext('2d'), im = g.createImageData(n, n), d = im.data, r = rng(4242);
    for (let i = 0; i < n * n; i++) {
      const o = i * 4, v = r(), a = r() * r();
      if (v < 0.5) { d[o] = 52; d[o + 1] = 38; d[o + 2] = 24; d[o + 3] = a * 120; }
      else { d[o] = 255; d[o + 1] = 249; d[o + 2] = 236; d[o + 3] = a * 100; }
    }
    g.putImageData(im, 0, 0);
    return c;
  });
}
function mottleTile() {
  return memo('mottleTile', () => {
    const n = 256, c = cv(n, n), g = c.getContext('2d'), r = rng(99);
    for (let i = 0; i < 90; i++) {
      const x = r() * n, y = r() * n, rx = 6 + r() * 34, ry = rx * (0.45 + r() * 0.6), dark = r() < 0.5, a = 0.07 + r() * 0.12;
      for (let ox = -n; ox <= n; ox += n) for (let oy = -n; oy <= n; oy += n) {
        softEllipse(g, x + ox, y + oy, rx, ry, dark ? [86, 62, 36] : [255, 248, 230], a);
      }
    }
    return c;
  });
}
function weaveTile() {  // jute: coarse basket weave
  return memo('weaveTile', () => {
    const n = 64, c = cv(n, n), g = c.getContext('2d'), r = rng(7);
    const cell = 4;
    for (let j = 0; j < n / cell; j++) for (let i = 0; i < n / cell; i++) {
      const over = (i + j) % 2 === 0, x = i * cell, y = j * cell, v = 0.85 + r() * 0.3;
      g.fillStyle = `rgba(${over ? 255 : 40},${over ? 236 : 26},${over ? 200 : 10},${over ? 0.18 * v : 0.22 * v})`;
      if (over) g.fillRect(x + 0.4, y + 0.6, cell - 0.8, cell - 1.2);
      else g.fillRect(x + 0.6, y + 0.4, cell - 1.2, cell - 0.8);
    }
    for (let i = 0; i < 40; i++) {  // a few stray fibres
      g.beginPath(); const x = r() * n, y = r() * n, a = r() * PI;
      g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9);
      g.lineWidth = 0.5; g.strokeStyle = 'rgba(70,46,20,.25)'; g.stroke();
    }
    return c;
  });
}
function tex(g, tile, scale, alpha, x, y, w, h) {
  const p = g.createPattern(tile, 'repeat');
  if (p.setTransform) p.setTransform(new DOMMatrix([scale, 0, 0, scale, 0, 0]));
  const a = g.globalAlpha;
  g.globalAlpha = a * alpha;
  g.fillStyle = p;
  g.fillRect(x, y, w, h);
  g.globalAlpha = a;
}
// a vertical bar of painted steel (legs, posts), lit from the left
function bar(g, x, y0, y1, w, col) {
  g.fillStyle = lg(g, x, 0, x + w, 0, [0, rgb(lt(col, 0.28)), 0.3, rgb(col), 0.75, rgb(dk(col, 0.78)), 1, rgb(dk(col, 0.55))]);
  g.fillRect(x, y0, w, y1 - y0);
  g.fillStyle = 'rgba(255,250,236,.32)'; g.fillRect(x, y0, Math.min(0.8, w * 0.2), y1 - y0);
}
// a box in the machines' oblique view: front face (x, y, w, h), depth d along D (up and a little right)
function obox(g, x, y, w, h, d, D, col, o = {}) {
  const dx = D[0] * d, dy = D[1] * d;
  if (dx > 0) {
    poly(g, [x + w, y, x + w + dx, y + dy, x + w + dx, y + h + dy, x + w, y + h]);
    g.fillStyle = lg(g, x + w, 0, x + w + dx, 0, [0, rgb(dk(col, 0.62)), 1, rgb(dk(col, 0.5))]);
    g.fill();
  }
  poly(g, [x, y, x + dx, y + dy, x + w + dx, y + dy, x + w, y]);
  g.fillStyle = lg(g, x, y + dy, x + w, y, [0, rgb(lt(col, o.topLift ?? 0.3)), 1, rgb(lt(col, (o.topLift ?? 0.3) * 0.5))]);
  g.fill();
  g.fillStyle = lg(g, x, y, x + w * 0.9, y + h, [0, rgb(lt(col, 0.1)), 0.55, rgb(col), 1, rgb(dk(col, 0.8))]);
  g.fillRect(x, y, w, h);
  seg2(g, x, y + 0.4, x + w, y + 0.4, 0.8, 'rgba(255,250,236,.45)');
  seg2(g, x, y + h - 0.4, x + w, y + h - 0.4, 0.8, 'rgba(20,12,6,.25)');
}

/* ------------------------------------------------------------------ grains, dust, small parts */
function paintKernel(g, len, v) {
  const w = len * 0.5;
  g.beginPath(); g.ellipse(0, 0, len / 2, w / 2, 0, 0, TAU);
  g.fillStyle = lg(g, 0, -w / 2, 0, w / 2, v
    ? [0, '#dcae66', 0.5, '#b47c36', 1, '#7c4e1c']
    : [0, '#f0cd88', 0.5, '#cf9a48', 1, '#8f602a']);
  g.fill();
  g.beginPath(); g.moveTo(-len * 0.34, w * 0.04); g.quadraticCurveTo(0, w * 0.24, len * 0.34, w * 0.04);
  g.lineWidth = len * 0.06; g.strokeStyle = 'rgba(96,58,18,.5)'; g.stroke();
}
function kernelAtlas(L) {
  return memo('kat@' + L, () => {
    const N = 12, len = 3.2, cell = Math.ceil((len + 1.2) * L) + 2, c = cv(N * cell, 2 * cell), g = c.getContext('2d');
    for (let v = 0; v < 2; v++) for (let i = 0; i < N; i++) {
      g.setTransform(L, 0, 0, L, (i + 0.5) * cell, (v + 0.5) * cell);
      g.rotate((i / N) * PI);
      paintKernel(g, len, v);
    }
    return { c, N, cell, u: cell / L };
  });
}
function kern(ctx, at, x, y, ang, v = 0, z = 1) {
  const i = Math.floor(((((ang % PI) + PI) % PI) / PI) * at.N) % at.N, s = at.u * z;
  ctx.drawImage(at.c, i * at.cell, v * at.cell, at.cell, at.cell, x - s / 2, y - s / 2, s, s);
}
// kernels painted straight into a sprite (heaps, beds)
function kernelsIn(g, r, n, pick, len = 3.2) {
  for (let i = 0; i < n; i++) {
    const p = pick(r);
    if (!p) continue;
    g.save(); g.translate(p[0], p[1]); g.rotate(r() * PI);
    g.globalAlpha = 0.8 + r() * 0.2;
    paintKernel(g, len * (0.85 + r() * 0.3), r() < 0.25 ? 1 : 0);
    g.restore();
  }
  g.globalAlpha = 1;
}
// a heap of wheat rising out of an opening whose front rim runs from A to B, its back rim offset by (ox, oy)
function wheatHeap(g, r, A, B, ox, oy, h, n) {
  const mid = (u) => [lerp(A[0], B[0], u) + ox * 0.55, lerp(A[1], B[1], u) + oy * 0.55];
  const topY = (u) => mid(u)[1] - h * Math.pow(Math.sin(PI * clamp(u, 0, 1)), 0.7);
  poly(g, [A[0], A[1], B[0], B[1], B[0] + ox, B[1] + oy, A[0] + ox, A[1] + oy]);
  g.fillStyle = '#8f6a33'; g.fill();
  g.beginPath(); g.moveTo(A[0], A[1]);
  g.lineTo(A[0] + ox * 0.55, A[1] + oy * 0.55);
  for (let i = 1; i <= 24; i++) { const u = i / 24; g.lineTo(mid(u)[0], topY(u)); }
  g.lineTo(B[0], B[1]); g.closePath();
  const cx = lerp(A[0], B[0], 0.4), cy = topY(0.4);
  g.fillStyle = rg(g, cx - 6, cy + 2, 1, cx, cy + h * 0.6, Math.abs(B[0] - A[0]) * 0.75, [0, '#e7bf78', 0.5, '#c99a52', 1, '#8a6230']);
  g.fill();
  const pts = [];
  for (let i = 0; i < n; i++) {
    const u = r(), s = Math.sqrt(r()), x = mid(u)[0] + (r() - 0.5) * 2, yt = topY(u) + 0.8, yf = lerp(A[1], B[1], u) - 0.6;
    pts.push([x, lerp(yf, yt, s)]);
  }
  pts.sort((p, q) => p[1] - q[1]);
  for (const p of pts) {
    g.save(); g.translate(p[0], p[1]); g.rotate(r() * PI);
    g.globalAlpha = 0.85 + r() * 0.15;
    paintKernel(g, 2.7 + r() * 0.7, r() < 0.25 ? 1 : 0);
    g.restore();
  }
  g.globalAlpha = 1;
  // soft shade on the far right of the heap
  softEllipse(g, lerp(A[0], B[0], 0.82), topY(0.8) + h * 0.5, Math.abs(B[0] - A[0]) * 0.22, h * 0.7, [60, 36, 12], 0.2);
}
function dotSprite(id, col, a, hard = 0) {
  return memo('dot' + id, () => {
    const c = cv(48, 48), g = c.getContext('2d');
    if (hard) {
      g.fillStyle = rg(g, 20, 20, 2, 24, 24, 23, [0, rgb(lt(col, 0.4), a), 0.6, rgb(col, a), 0.85, rgb(dk(col, 0.7), a), 1, rgb(col, 0)]);
      g.beginPath(); g.arc(24, 24, 23, 0, TAU); g.fill();
    } else softEllipse(g, 24, 24, 23, 23, col, a);
    return c;
  });
}
const FLOUR = () => dotSprite('flour', [253, 249, 238], 1);
const DUST = () => dotSprite('dust2', [168, 152, 126], 1);
const STONE = () => dotSprite('stone', [108, 100, 92], 1, 1);
const GLOW = () => dotSprite('glow', [255, 244, 214], 1);
function dot(ctx, d, x, y, r) { ctx.drawImage(d, x - r, y - r, 2 * r, 2 * r); }

// a pulley seen face-on, drawn live; lighting stays fixed while it turns
function pulley(ctx, x, y, R, ang, spokes, speed = 0) {
  const g = ctx;
  g.beginPath(); g.arc(x, y, R, 0, TAU); g.arc(x, y, R * 0.74, 0, TAU, true);
  g.fillStyle = lg(g, x - R, y - R, x + R, y + R, [0, '#9a9c98', 0.4, '#6c6e6b', 1, '#323332']);
  g.fill();
  g.beginPath(); g.arc(x, y, R - 0.9, PI * 0.9, PI * 1.75); g.lineWidth = 0.9; g.strokeStyle = 'rgba(236,236,228,.55)'; g.stroke();
  g.beginPath(); g.arc(x, y, R * 0.76, PI * 0.1, PI * 0.8); g.lineWidth = 0.8; g.strokeStyle = 'rgba(236,236,228,.3)'; g.stroke();
  g.beginPath(); g.arc(x, y, R * 0.76, PI * 1.1, PI * 1.85); g.lineWidth = 0.9; g.strokeStyle = 'rgba(16,14,12,.45)'; g.stroke();
  const blur = clamp(speed * 0.02, 0, 0.6);
  const passes = blur > 0.05 ? 3 : 1;
  for (let p = passes - 1; p >= 0; p--) {
    g.globalAlpha = p === 0 ? 1 : 0.35 / p;
    const a0 = ang - p * blur * 0.5;
    for (let i = 0; i < spokes; i++) {
      const a = a0 + (i * TAU) / spokes, c = Math.cos(a), s = Math.sin(a), nx = -s, ny = c;
      const r0 = R * 0.2, r1 = R * 0.77, w0 = R * 0.1, w1 = R * 0.06, bend = R * 0.08;
      const lit = 0.5 + 0.5 * Math.cos(a + 2.4);
      g.beginPath();
      g.moveTo(x + c * r0 + nx * w0, y + s * r0 + ny * w0);
      g.quadraticCurveTo(x + c * (r0 + r1) / 2 + nx * (w1 + bend), y + s * (r0 + r1) / 2 + ny * (w1 + bend), x + c * r1 + nx * w1, y + s * r1 + ny * w1);
      g.lineTo(x + c * r1 - nx * w1, y + s * r1 - ny * w1);
      g.quadraticCurveTo(x + c * (r0 + r1) / 2 - nx * (w1 - bend), y + s * (r0 + r1) / 2 - ny * (w1 - bend), x + c * r0 - nx * w0, y + s * r0 - ny * w0);
      g.closePath();
      g.fillStyle = rgb(mix([52, 53, 52], [138, 140, 136], lit));
      g.fill();
    }
  }
  g.globalAlpha = 1;
  g.beginPath(); g.arc(x, y, R * 0.24, 0, TAU);
  g.fillStyle = lg(g, x - R * 0.24, y - R * 0.24, x + R * 0.24, y + R * 0.24, [0, '#a3a59f', 0.5, '#6a6c69', 1, '#363735']); g.fill();
  g.beginPath(); g.arc(x, y, R * 0.1, 0, TAU); g.fillStyle = '#2c2c2a'; g.fill();
  const kx = Math.cos(ang) * R * 0.1, ky = Math.sin(ang) * R * 0.1;
  g.beginPath(); g.arc(x + kx * 0.6, y + ky * 0.6, R * 0.035, 0, TAU); g.fillStyle = '#c9c9c2'; g.fill();
  g.beginPath(); g.arc(x - R * 0.04, y - R * 0.04, R * 0.05, 0, TAU); g.fillStyle = 'rgba(230,230,222,.7)'; g.fill();
}
// a small solid pulley (motor shafts): grooved disc with holes
function smallPulley(ctx, x, y, R, ang, speed = 0) {
  const g = ctx;
  g.beginPath(); g.arc(x, y, R, 0, TAU);
  g.fillStyle = lg(g, x - R, y - R, x + R, y + R, [0, '#b2b4ae', 0.45, '#777976', 1, '#3a3b39']); g.fill();
  for (let k = 0.85; k > 0.5; k -= 0.15) {
    g.beginPath(); g.arc(x, y, R * k, 0, TAU); g.lineWidth = 0.35; g.strokeStyle = 'rgba(20,20,18,.35)'; g.stroke();
  }
  const blur = clamp(speed * 0.015, 0, 1);
  for (let i = 0; i < 3; i++) {
    const a = ang + (i * TAU) / 3;
    g.beginPath(); g.arc(x + Math.cos(a) * R * 0.48, y + Math.sin(a) * R * 0.48, R * 0.16, 0, TAU);
    g.fillStyle = `rgba(28,26,24,${0.85 - blur * 0.6})`; g.fill();
  }
  if (blur > 0.05) {
    g.beginPath(); g.arc(x, y, R * 0.64, 0, TAU); g.arc(x, y, R * 0.32, 0, TAU, true);
    g.fillStyle = `rgba(60,58,54,${blur * 0.35})`; g.fill();
  }
  g.beginPath(); g.arc(x, y, R * 0.22, 0, TAU); g.fillStyle = '#4a4a46'; g.fill();
  g.beginPath(); g.arc(x - R * 0.06, y - R * 0.06, R * 0.08, 0, TAU); g.fillStyle = 'rgba(235,235,226,.7)'; g.fill();
}
// a V-belt between two pulleys (the straight runs, and the wraps on the rims)
function belt(ctx, x1, y1, r1, x2, y2, r2, w, phase) {
  const g = ctx, dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy), base = Math.atan2(dy, dx);
  const b = Math.acos(clamp((r1 - r2) / d, -1, 1)), a1 = base + b, a2 = base - b;
  const P = (x, y, r, a) => [x + Math.cos(a) * (r + w * 0.3), y + Math.sin(a) * (r + w * 0.3)];
  const p1 = P(x1, y1, r1, a1), p2 = P(x2, y2, r2, a1), p3 = P(x2, y2, r2, a2), p4 = P(x1, y1, r1, a2);
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]);
  g.arc(x2, y2, r2 + w * 0.3, a1, a2, true);
  g.lineTo(p4[0], p4[1]);
  g.arc(x1, y1, r1 + w * 0.3, a2, a1 + TAU, true);
  g.lineWidth = w; g.strokeStyle = '#2f2b28'; g.stroke();
  g.lineWidth = w * 0.32; g.strokeStyle = 'rgba(120,112,104,.4)'; g.stroke();
  // a joint in the belt travels along the upper run
  const u = frac(phase);
  const jx = lerp(p4[0], p3[0], u), jy = lerp(p4[1], p3[1], u);
  g.beginPath(); g.arc(jx, jy, w * 0.42, 0, TAU); g.fillStyle = 'rgba(150,140,128,.35)'; g.fill();
  g.lineCap = 'butt';
}

/* ================================================================== FACADE */
const CL = {
  wall: [234, 220, 185], dado: [180, 128, 82], plinth: [116, 72, 58], pillar: [214, 188, 144],
  cement: [192, 184, 168], grille: [42, 64, 50], tin: [172, 178, 180],
};
const FAC = {
  top: -300, bot: -24, dado: -78, doorTop: -178, opening: [408, 592],
  win: [[135, 265], [735, 865]], winT: -172, winB: -106,
  board: [262, 718, -290, -214], lamps: [380, 600],
};
function grilleBars(x0, x1) {
  const n = Math.round((x1 - x0) / 11.5), xs = [];
  for (let i = 1; i < n; i++) xs.push(x0 + ((x1 - x0) * i) / n);
  return xs;
}

function paintFacadeWall(g, L, logo) {
  const W = 980, { top, bot } = FAC, H = bot - top;
  g.save();
  g.beginPath(); g.rect(0, top, W, H); g.clip();
  g.fillStyle = rgb(CL.wall); g.fillRect(0, top, W, H);
  tex(g, mottleTile(), 1.4, 0.55, 0, top, W, H);
  tex(g, grainTile(), 1 / L, 0.38, 0, top, W, H);
  // the lower band, painted ochre
  const yd = FAC.dado;
  g.fillStyle = rgb(CL.dado); g.fillRect(0, yd, W, bot - yd);
  tex(g, mottleTile(), 0.9, 0.45, 0, yd, W, bot - yd);
  tex(g, grainTile(), 1 / L, 0.5, 0, yd, W, bot - yd);
  g.fillStyle = lg(g, 0, yd, 0, bot, [0, 'rgba(255,232,196,.12)', 1, 'rgba(70,36,14,.22)']); g.fillRect(0, yd, W, bot - yd);
  g.fillStyle = rgb(dk(CL.dado, 0.68), 0.9); g.fillRect(0, yd, W, 2.2);
  g.fillStyle = 'rgba(255,248,230,.5)'; g.fillRect(0, yd - 1.2, W, 1.2);
  // the sun from the upper left
  g.fillStyle = lg(g, 0, top, W * 0.85, bot + 80, [0, 'rgba(255,248,228,.22)', 0.5, 'rgba(255,248,228,0)', 1, 'rgba(90,58,28,.15)']);
  g.fillRect(0, top, W, H);
  // shade under the eaves, beside the corner pillars
  g.fillStyle = lg(g, 0, top, 0, top + 50, [0, 'rgba(46,30,14,.5)', 0.25, 'rgba(46,30,14,.24)', 1, 'rgba(46,30,14,0)']);
  g.fillRect(0, top, W, 50);
  g.fillStyle = lg(g, 30, 0, 54, 0, [0, 'rgba(46,30,14,.28)', 1, 'rgba(46,30,14,0)']); g.fillRect(30, top, 24, H);
  g.fillStyle = lg(g, 932, 0, 950, 0, [0, 'rgba(46,30,14,0)', 1, 'rgba(46,30,14,.16)']); g.fillRect(932, top, 18, H);
  // faint rain streaks under the sills and the ends of the sunshades
  const r = rng(31);
  const streak = (x, y, len, a) => {
    g.fillStyle = lg(g, 0, y, 0, y + len, [0, `rgba(96,72,44,${a})`, 1, 'rgba(96,72,44,0)']);
    g.fillRect(x, y, 1.5 + r() * 2.5, len);
  };
  for (const [x0, x1] of FAC.win) {
    for (let i = 0; i < 7; i++) streak(x0 - 4 + r() * (x1 - x0 + 8), FAC.winB + 6, 20 + r() * 26, 0.04 + r() * 0.05);
    streak(x0 - 14, FAC.winT - 6, 30 + r() * 30, 0.06); streak(x1 + 11, FAC.winT - 6, 30 + r() * 30, 0.06);
  }
  streak(384, FAC.doorTop - 16, 30, 0.06); streak(614, FAC.doorTop - 16, 26, 0.06);
  g.restore();
  for (const [x0, x1] of FAC.win) paintWindow(g, L, x0, x1);
  paintDoor(g, L);
  paintMeter(g, L);
  paintSign(g, L, logo);
}

function paintWindow(g, L, x0, x1) {
  const yT = FAC.winT, yB = FAC.winB, w = x1 - x0, h = yB - yT, s = 7;
  // raised plaster surround
  g.fillStyle = rgb(lt(CL.wall, 0.3)); g.fillRect(x0 - s, yT - s, w + 2 * s, h + 2 * s);
  tex(g, grainTile(), 1 / L, 0.5, x0 - s, yT - s, w + 2 * s, h + 2 * s);
  g.fillStyle = 'rgba(70,46,22,.22)'; g.fillRect(x1 + s, yT - s + 2, 2, h + 2 * s);
  g.fillStyle = 'rgba(70,46,22,.14)'; g.fillRect(x0 - s, yB + s, w + 2 * s + 2, 1.6);
  g.fillStyle = 'rgba(255,252,240,.55)'; g.fillRect(x0 - s, yT - s, w + 2 * s, 1); g.fillRect(x0 - s, yT - s, 1, h + 2 * s);
  // glass, reflecting the sky
  g.save(); g.beginPath(); g.rect(x0, yT, w, h); g.clip();
  g.fillStyle = lg(g, 0, yT, 0, yB, [0, '#6b7b80', 0.4, '#47535a', 1, '#2d3236']); g.fillRect(x0, yT, w, h);
  g.fillStyle = lg(g, x0, yT, x0 + w * 0.7, yB, [0, 'rgba(206,222,228,.42)', 0.45, 'rgba(206,222,228,.06)', 1, 'rgba(206,222,228,0)']);
  g.fillRect(x0, yT, w, h);
  for (let i = 0; i < 3; i++) {
    const sx = x0 + 18 + i * 38;
    poly(g, [sx, yT, sx + 12, yT, sx - 22, yB, sx - 34, yB]);
    g.fillStyle = 'rgba(236,244,246,.07)'; g.fill();
  }
  // steel sashes behind the grille
  const sash = [56, 74, 62];
  g.fillStyle = rgb(sash);
  g.fillRect(x0, yT, w, 3.4); g.fillRect(x0, yB - 3.4, w, 3.4); g.fillRect(x0, yT, 3.4, h); g.fillRect(x1 - 3.4, yT, 3.4, h);
  g.fillRect(x0 + w / 2 - 1.8, yT, 3.6, h);
  g.fillRect(x0, yT + h * 0.42, w, 2.4);
  for (const xx of [x0 + w / 4, x0 + (3 * w) / 4]) g.fillRect(xx - 1, yT, 2, h);
  // the lintel and the left jamb throw shade into the opening
  g.fillStyle = lg(g, 0, yT, 0, yT + 16, [0, 'rgba(10,8,6,.55)', 1, 'rgba(10,8,6,0)']); g.fillRect(x0, yT, w, 16);
  g.fillStyle = lg(g, x0, 0, x0 + 9, 0, [0, 'rgba(10,8,6,.45)', 1, 'rgba(10,8,6,0)']); g.fillRect(x0, yT, 9, h);
  // the grille in front: square bars, two flats and a small arch
  const bars = grilleBars(x0, x1), gr = CL.grille, fy = [yT + h * 0.3, yT + h * 0.72];
  for (const bx of bars) { g.fillStyle = 'rgba(8,8,6,.32)'; g.fillRect(bx + 0.6, yT + 2, 1.6, h); }
  for (const yy of fy) { g.fillStyle = 'rgba(8,8,6,.3)'; g.fillRect(x0 + 1, yy + 1.6, w, 2.2); }
  for (const bx of bars) {
    g.fillStyle = lg(g, bx - 0.9, 0, bx + 0.9, 0, [0, rgb(lt(gr, 0.35)), 0.5, rgb(gr), 1, rgb(dk(gr, 0.7))]);
    g.fillRect(bx - 0.9, yT, 1.8, h);
  }
  for (const yy of fy) {
    g.fillStyle = lg(g, 0, yy - 1.2, 0, yy + 1.2, [0, rgb(lt(gr, 0.3)), 1, rgb(dk(gr, 0.75))]);
    g.fillRect(x0, yy - 1.2, w, 2.4);
  }
  const cx = (x0 + x1) / 2, ar = (x1 - x0) / 7;
  g.beginPath(); g.arc(cx, fy[0], ar, PI, TAU); g.lineWidth = 1.6; g.strokeStyle = rgb(gr); g.stroke();
  g.beginPath(); g.arc(cx, fy[1], ar, 0, PI); g.stroke();
  g.restore();
  // sill
  g.fillStyle = rgb(CL.cement); g.fillRect(x0 - 10, yB + s - 2, w + 20, 6);
  g.fillStyle = 'rgba(255,252,240,.6)'; g.fillRect(x0 - 10, yB + s - 2, w + 20, 1);
  g.fillStyle = lg(g, 0, yB + s + 4, 0, yB + s + 9, [0, 'rgba(46,30,14,.3)', 1, 'rgba(46,30,14,0)']); g.fillRect(x0 - 8, yB + s + 4, w + 22, 5);
  // the sunshade (chajja) over it, and its shadow
  const cy = yT - s - 9;
  g.fillStyle = lg(g, 0, cy + 8, 0, cy + 26, [0, 'rgba(46,30,14,.42)', 1, 'rgba(46,30,14,0)']);
  poly(g, [x0 - 14, cy + 8, x1 + 14, cy + 8, x1 + 22, cy + 26, x0 - 6, cy + 26]); g.fill();
  g.fillStyle = lg(g, 0, cy, 0, cy + 8, [0, rgb(lt(CL.cement, 0.35)), 0.3, rgb(CL.cement), 1, rgb(dk(CL.cement, 0.72))]);
  g.fillRect(x0 - 14, cy, w + 28, 8);
  tex(g, grainTile(), 1 / L, 0.5, x0 - 14, cy, w + 28, 8);
  g.fillStyle = 'rgba(255,252,240,.7)'; g.fillRect(x0 - 14, cy, w + 28, 0.9);
}

function paintDoor(g, L) {
  const [ox0, ox1] = FAC.opening, yT = FAC.doorTop, yB = FAC.bot;
  // the dim inside of the mill
  g.fillStyle = lg(g, 0, yT, 0, yB, [0, '#21170f', 0.55, '#2e2218', 0.86, '#45352a', 1, '#5a4632']);
  g.fillRect(ox0, yT, ox1 - ox0, yB - yT);
  g.save(); g.beginPath(); g.rect(ox0, yT, ox1 - ox0, yB - yT); g.clip();
  softEllipse(g, 530, -110, 64, 54, [128, 104, 70], 0.28);
  softEllipse(g, 488, -34, 96, 13, [156, 132, 98], 0.34);
  // a hint of the mill inside: sacks against the far wall, a machine in the gloom
  for (const [sx, sy, w, h] of [[416, -30, 44, 20], [452, -32, 40, 18], [430, -48, 40, 18], [548, -30, 40, 16]]) {
    g.beginPath(); g.ellipse(sx + w / 2, sy - h / 2, w / 2, h / 2, 0, 0, TAU); g.fillStyle = 'rgba(96,74,48,.55)'; g.fill();
    g.beginPath(); g.ellipse(sx + w / 2 - 3, sy - h * 0.62, w * 0.36, h * 0.24, 0, 0, TAU); g.fillStyle = 'rgba(150,120,84,.25)'; g.fill();
  }
  g.fillStyle = 'rgba(70,82,72,.35)'; g.fillRect(496, -96, 34, 48);
  g.beginPath(); g.ellipse(513, -98, 26, 7, 0, 0, TAU); g.fillStyle = 'rgba(120,120,112,.3)'; g.fill();
  softEllipse(g, 500, -27, 90, 5, [240, 232, 214], 0.18);
  g.fillStyle = lg(g, 0, yT, 0, yT + 36, [0, 'rgba(8,4,2,.6)', 1, 'rgba(8,4,2,0)']); g.fillRect(ox0, yT, ox1 - ox0, 36);
  g.fillStyle = lg(g, ox0, 0, ox0 + 20, 0, [0, 'rgba(8,4,2,.5)', 1, 'rgba(8,4,2,0)']); g.fillRect(ox0, yT, 20, yB - yT);
  g.restore();
  // bottom bar of the rolled-up shutter, with its handles
  g.fillStyle = lg(g, 0, yT, 0, yT + 5, [0, '#9aa29f', 1, '#5c6462']); g.fillRect(ox0, yT, ox1 - ox0, 5);
  for (const hx of [470, 530]) {
    g.beginPath(); g.moveTo(hx - 5, yT + 5); g.quadraticCurveTo(hx, yT + 12, hx + 5, yT + 5);
    g.lineWidth = 1.4; g.strokeStyle = '#555c5a'; g.stroke();
  }
  // side guide channels
  for (const gx of [400, 592]) {
    g.fillStyle = lg(g, gx, 0, gx + 8, 0, [0, '#bcc3c0', 0.35, '#929a98', 1, '#5d6564']); g.fillRect(gx, yT, 8, yB - yT);
    g.fillStyle = 'rgba(20,16,12,.55)'; g.fillRect(gx + 3.3, yT, 1.4, yB - yT);
  }
  g.fillStyle = lg(g, 600, 0, 608, 0, [0, 'rgba(46,30,14,.25)', 1, 'rgba(46,30,14,0)']); g.fillRect(600, yT, 8, yB - yT);
  // drum housing of the shutter
  const bx0 = 394, bx1 = 606, by0 = yT - 17;
  g.fillStyle = lg(g, 0, by0, 0, yT, [0, '#adb5af', 0.35, '#929b95', 1, '#646d68']); g.fillRect(bx0, by0, bx1 - bx0, 17);
  g.fillStyle = 'rgba(255,255,248,.45)'; g.fillRect(bx0, by0 + 0.5, bx1 - bx0, 0.8);
  g.fillStyle = 'rgba(20,20,16,.3)'; g.fillRect(bx0, by0 + 9, bx1 - bx0, 0.8);
  g.fillStyle = 'rgba(255,255,248,.25)'; g.fillRect(bx0, by0 + 9.8, bx1 - bx0, 0.6);
  g.fillStyle = 'rgba(20,20,16,.35)'; g.fillRect(bx0, yT - 0.8, bx1 - bx0, 0.8);
  g.fillStyle = 'rgba(46,30,14,.25)'; g.fillRect(bx1, by0 + 2, 3, 17);
  // sunshade over the door
  const cy = by0 - 10;
  g.fillStyle = lg(g, 0, cy + 10, 0, cy + 20, [0, 'rgba(46,30,14,.4)', 1, 'rgba(46,30,14,0)']);
  poly(g, [380, cy + 10, 620, cy + 10, 626, cy + 20, 386, cy + 20]); g.fill();
  g.fillStyle = lg(g, 0, cy, 0, cy + 10, [0, rgb(lt(CL.cement, 0.35)), 0.3, rgb(CL.cement), 1, rgb(dk(CL.cement, 0.7))]);
  g.fillRect(380, cy, 240, 10);
  tex(g, grainTile(), 1 / L, 0.5, 380, cy, 240, 10);
  g.fillStyle = 'rgba(255,252,240,.7)'; g.fillRect(380, cy, 240, 0.9);
}

function paintMeter(g, L) {
  const x = 622, y = -168, w = 26, h = 34;
  // conduit up to the eaves
  g.fillStyle = lg(g, x + 11, 0, x + 15, 0, [0, '#c9cdcb', 1, '#7d8482']); g.fillRect(x + 11, -296, 4, y + 296);
  for (const cy of [-270, -230, -190]) { g.fillStyle = '#8a908e'; g.fillRect(x + 9.5, cy, 7, 2); }
  softRect(g, x + 3, y + 3, w, h, 4, [40, 26, 12], 0.3);
  rrect(g, x, y, w, h, 1.5);
  g.fillStyle = lg(g, x, y, x + w, y + h, [0, '#c2c8c4', 0.5, '#9da49f', 1, '#727a75']); g.fill();
  rrect(g, x + 5, y + 6, w - 10, 12, 1); g.fillStyle = '#2c3236'; g.fill();
  g.fillStyle = 'rgba(210,226,232,.35)'; g.fillRect(x + 5, y + 6, w - 10, 3);
  g.beginPath(); g.arc(x + 10, y + 12.5, 1, 0, TAU); g.fillStyle = '#d24a36'; g.fill();
  g.fillStyle = '#dfe6d4'; g.fillRect(x + 13, y + 10.5, 6, 3);
  g.fillStyle = 'rgba(255,255,250,.5)'; g.fillRect(x, y, w, 0.8);
}

function paintSign(g, L, logo) {
  const [x0, x1, y0, y1] = FAC.board, w = x1 - x0, h = y1 - y0;
  softRect(g, x0 + 5, y0 + 6, w, h, 9, [40, 26, 12], 0.34);
  // lamp arms above the board
  for (const lx of FAC.lamps) {
    g.fillStyle = '#6c706c'; g.fillRect(lx - 3, -299, 6, 3.4);
    g.beginPath(); g.moveTo(lx, -296); g.quadraticCurveTo(lx + 1, -290, lx, -288);
    g.lineWidth = 1.6; g.strokeStyle = '#4b4f4c'; g.stroke();
  }
  rrect(g, x0, y0, w, h, 3); g.fillStyle = '#1d3a20'; g.fill();
  rrect(g, x0 + 2, y0 + 2, w - 4, h - 4, 2);
  g.fillStyle = lg(g, 0, y0, 0, y1, [0, '#3d703c', 0.5, '#2f5d30', 1, '#264f29']); g.fill();
  g.save(); g.clip();
  tex(g, grainTile(), 1 / L, 0.3, x0, y0, w, h);
  g.fillStyle = lg(g, x0, y0, x0 + w * 0.7, y1 + 90, [0, 'rgba(255,252,230,.16)', 0.6, 'rgba(255,252,230,0)', 1, 'rgba(0,0,0,.14)']);
  g.fillRect(x0, y0, w, h);
  g.restore();
  rrect(g, x0 + 6, y0 + 6, w - 12, h - 12, 2); g.lineWidth = 1.1; g.strokeStyle = 'rgba(226,190,96,.85)'; g.stroke();
  g.beginPath(); g.moveTo(x0 + 1.2, y1 - 3); g.lineTo(x0 + 1.2, y0 + 1.2); g.lineTo(x1 - 3, y0 + 1.2);
  g.lineWidth = 0.9; g.strokeStyle = 'rgba(200,230,190,.35)'; g.stroke();
  // logo on a cream plaque
  let tx0 = x0 + 16;
  if (logo) {
    const ph = h - 18, lw = (ph - 4) * 343 / 293, pw = lw + 8, px = x0 + 13, py = y0 + 9;
    softRect(g, px + 1.5, py + 2, pw, ph, 3, [0, 0, 0], 0.3);
    rrect(g, px, py, pw, ph, 4); g.fillStyle = '#f6f0e1'; g.fill();
    g.drawImage(logo, px + 4, py + 2, lw, ph - 4);
    tx0 = px + pw + 12;
  }
  const tx1 = x1 - 16, cx = (tx0 + tx1) / 2, avail = tx1 - tx0;
  const name = 'मधु ग्रेन्स', sub = 'चक्की आटा';
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  let fs = 36;
  g.font = `700 ${fs}px ${HI_FONT}`;
  const mw = g.measureText(name).width;
  if (mw > avail * 0.92) { fs *= (avail * 0.92) / mw; g.font = `700 ${fs}px ${HI_FONT}`; }
  const yb = y0 + 45;
  g.fillStyle = 'rgba(6,20,8,.5)'; g.fillText(name, cx + 1.2, yb + 1.6);
  g.fillStyle = '#fbf6e8'; g.fillText(name, cx, yb);
  g.font = `600 14px ${HI_FONT}`;
  const sw = g.measureText(sub).width, ys = y1 - 9.5;
  g.fillStyle = 'rgba(6,20,8,.45)'; g.fillText(sub, cx + 0.8, ys + 1);
  g.fillStyle = '#e8c56c'; g.fillText(sub, cx, ys);
  for (const sgn of [-1, 1]) {
    const a = cx + sgn * (sw / 2 + 8), b = cx + sgn * (sw / 2 + 40);
    seg2(g, a, ys - 5, b, ys - 5, 1, 'rgba(232,197,108,.85)');
    g.beginPath(); g.arc(b + sgn * 3, ys - 5, 1.3, 0, TAU); g.fillStyle = 'rgba(232,197,108,.85)'; g.fill();
  }
  // lamp heads: small enamel shades over the board
  for (const lx of FAC.lamps) {
    poly(g, [lx - 2.5, -289, lx + 2.5, -289, lx + 8, -283, lx - 8, -283]);
    g.fillStyle = lg(g, lx - 8, 0, lx + 8, 0, [0, '#5f8063', 0.35, '#3d5c41', 1, '#1f3322']); g.fill();
    g.fillStyle = 'rgba(240,236,220,.8)'; g.fillRect(lx - 7.5, -283.6, 15, 1);
  }
}

function paintPlinth(g, L) {
  const x0 = -16, x1 = 996, y0 = FAC.bot;
  g.fillStyle = lg(g, 0, 0, 0, 7, [0, 'rgba(40,26,12,.5)', 1, 'rgba(40,26,12,0)']); g.fillRect(x0 - 6, 0, x1 - x0 + 12, 7);
  g.fillStyle = rgb(CL.plinth); g.fillRect(x0, y0, x1 - x0, -y0);
  g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, -y0); g.clip();
  tex(g, mottleTile(), 0.8, 0.5, x0, y0, x1 - x0, -y0);
  tex(g, grainTile(), 1 / L, 0.7, x0, y0, x1 - x0, -y0);
  g.fillStyle = lg(g, x0, 0, x1, 0, [0, 'rgba(255,230,200,.1)', 1, 'rgba(30,14,6,.12)']); g.fillRect(x0, y0, x1 - x0, -y0);
  g.fillStyle = lg(g, 0, y0, 0, 0, [0, 'rgba(255,230,200,.05)', 1, 'rgba(30,14,6,.28)']); g.fillRect(x0, y0, x1 - x0, -y0);
  g.restore();
  // cement coping on top
  g.fillStyle = lg(g, 0, y0 - 2, 0, y0 + 3, [0, rgb(lt(CL.cement, 0.3)), 1, rgb(dk(CL.cement, 0.82))]);
  g.fillRect(x0 - 2, y0 - 2, x1 - x0 + 4, 5);
  g.fillStyle = 'rgba(30,16,8,.35)'; g.fillRect(x0 - 2, y0 + 3, x1 - x0 + 4, 1.2);
  // steps up to the door
  for (let i = 0; i < 3; i++) {
    const sx0 = 392 - i * 8, sx1 = 608 + i * 8, sy = y0 + i * 8;
    g.fillStyle = lg(g, 0, sy, 0, sy + 8, [0, rgb(lt(CL.cement, 0.2)), 1, rgb(dk(CL.cement, 0.78))]);
    g.fillRect(sx0, sy, sx1 - sx0, 8);
    tex(g, grainTile(), 1 / L, 0.6, sx0, sy, sx1 - sx0, 8);
    g.fillStyle = 'rgba(255,252,240,.6)'; g.fillRect(sx0, sy, sx1 - sx0, 1.4);
    g.fillStyle = 'rgba(60,46,30,.3)'; g.fillRect(sx1 - 3, sy, 3, 8);
    g.fillStyle = lg(g, 0, sy + 8, 0, sy + 10, [0, 'rgba(30,16,8,.3)', 1, 'rgba(30,16,8,0)']); g.fillRect(sx0 - 8, sy + 8, sx1 - sx0 + 16, 2);
  }
}

function paintPillar(g, L) {
  const x0 = 0, x1 = 40, yT = -294, yB = -34, c = CL.pillar;
  g.fillStyle = lg(g, x0, 0, x1, 0, [0, rgb(lt(c, 0.35)), 0.18, rgb(lt(c, 0.15)), 0.62, rgb(c), 1, rgb(dk(c, 0.74))]);
  g.fillRect(x0, yT, x1 - x0, yB - yT);
  tex(g, mottleTile(), 0.7, 0.4, x0, yT, x1 - x0, yB - yT);
  tex(g, grainTile(), 1 / L, 0.7, x0, yT, x1 - x0, yB - yT);
  g.fillStyle = lg(g, 0, yT, 0, yT + 40, [0, 'rgba(46,30,14,.4)', 1, 'rgba(46,30,14,0)']); g.fillRect(x0, yT, x1 - x0, 40);
  // capital and base mouldings
  const mould = (y, h) => {
    g.fillStyle = lg(g, x0 - 4, 0, x1 + 4, 0, [0, rgb(lt(c, 0.4)), 0.25, rgb(lt(c, 0.2)), 0.7, rgb(dk(c, 0.92)), 1, rgb(dk(c, 0.7))]);
    g.fillRect(x0 - 4, y, x1 - x0 + 8, h);
    g.fillStyle = 'rgba(255,250,236,.55)'; g.fillRect(x0 - 4, y, x1 - x0 + 8, 0.9);
    g.fillStyle = 'rgba(40,24,10,.3)'; g.fillRect(x0 - 4, y + h - 1, x1 - x0 + 8, 1);
  };
  mould(-306, 12);
  mould(yB, 11);
  g.fillStyle = 'rgba(255,252,240,.5)'; g.fillRect(x0, yT, 0.9, yB - yT);
}

function corrTile(L) {
  return memo('corr@' + L, () => {
    const P = 6, wpx = Math.round(P * L * 2), c = cv(wpx, 2), g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, wpx, 0);
    for (let k = 0; k < 2; k++) {
      const o = k * 0.5;
      gr.addColorStop(o + 0.0, 'rgb(152,158,160)');
      gr.addColorStop(o + 0.07, 'rgb(212,216,214)');
      gr.addColorStop(o + 0.14, 'rgb(190,195,196)');
      gr.addColorStop(o + 0.27, 'rgb(150,156,158)');
      gr.addColorStop(o + 0.38, 'rgb(114,120,124)');
      gr.addColorStop(o + 0.499, 'rgb(140,146,148)');
    }
    g.fillStyle = gr; g.fillRect(0, 0, wpx, 2);
    return c;
  });
}
function paintRoof(g, L) {
  const x0 = -26, x1 = 1006, yE = -298, yR = -372, P = 6;
  // the dark underside of the overhang
  g.fillStyle = lg(g, 0, yE - 2, 0, yE + 6, [0, '#3e3830', 1, 'rgba(62,56,48,0)']); g.fillRect(x0, yE - 2, x1 - x0, 8);
  for (let x = x0 + 30; x < x1; x += 72) { g.fillStyle = 'rgba(120,100,76,.35)'; g.fillRect(x, yE - 1, 5, 3); }
  // the sheets, with a wavy cut edge along the eave
  g.save();
  g.beginPath(); g.moveTo(x0, yR);
  g.lineTo(x1, yR);
  for (let x = x1; x >= x0; x -= 0.5) g.lineTo(x, yE + 1.3 * Math.cos(TAU * ((x - x0) / P - 0.15)));
  g.closePath(); g.clip();
  const p = g.createPattern(corrTile(L), 'repeat');
  p.setTransform(new DOMMatrix([1 / L, 0, 0, 1 / L, x0, 0]));
  g.fillStyle = p; g.fillRect(x0, yR, x1 - x0, yE - yR + 3);
  // sheets differ a little; one is newer and brighter
  const r = rng(12);
  for (let sx = x0, k = 0; sx < x1; sx += 11 * P, k++) {
    const v = r();
    g.fillStyle = v < 0.2 ? 'rgba(255,255,250,.12)' : v < 0.45 ? 'rgba(70,64,52,.08)' : v < 0.55 ? 'rgba(120,90,60,.06)' : 'rgba(0,0,0,0)';
    g.fillRect(sx, yR, 11 * P, yE - yR + 3);
  }
  tex(g, mottleTile(), 1.2, 0.3, x0, yR, x1 - x0, yE - yR + 3);
  tex(g, grainTile(), 1 / L, 0.35, x0, yR, x1 - x0, yE - yR + 3);
  // light: the slope catches the sky; brighter on the left, a little haze toward the ridge
  g.fillStyle = lg(g, x0, 0, x1, 0, [0, 'rgba(255,250,236,.16)', 0.6, 'rgba(255,250,236,0)', 1, 'rgba(30,24,16,.12)']);
  g.fillRect(x0, yR, x1 - x0, yE - yR + 3);
  g.fillStyle = lg(g, 0, yR, 0, yE, [0, 'rgba(230,236,240,.18)', 0.5, 'rgba(230,236,240,0)', 1, 'rgba(30,24,16,.12)']);
  g.fillRect(x0, yR, x1 - x0, yE - yR + 3);
  // side laps of the sheets, the end lap across, rows of hook bolts
  for (let sx = x0 + 11 * P; sx < x1; sx += 11 * P) {
    g.fillStyle = 'rgba(30,30,28,.28)'; g.fillRect(sx + 1.4, yR, 1.2, yE - yR + 3);
    g.fillStyle = 'rgba(255,255,250,.3)'; g.fillRect(sx + 0.6, yR, 0.7, yE - yR + 3);
  }
  const yl = -334;
  g.fillStyle = 'rgba(255,255,250,.35)'; g.fillRect(x0, yl, x1 - x0, 0.8);
  g.fillStyle = lg(g, 0, yl + 0.8, 0, yl + 4, [0, 'rgba(30,28,24,.35)', 1, 'rgba(30,28,24,0)']); g.fillRect(x0, yl + 0.8, x1 - x0, 3.2);
  for (const by of [-304, -338, -364]) {
    for (let x = x0 + P * 0.1, j = 0; x < x1; x += P, j++) {
      if (j % 3) continue;
      g.beginPath(); g.ellipse(x, by, 1.6, 1.1, 0, 0, TAU); g.fillStyle = 'rgba(226,228,224,.8)'; g.fill();
      g.beginPath(); g.ellipse(x + 0.2, by + 0.1, 0.8, 0.6, 0, 0, TAU); g.fillStyle = '#4a4a46'; g.fill();
      if (r() < 0.08) {
        g.fillStyle = lg(g, 0, by, 0, by + 10, [0, 'rgba(130,80,40,.16)', 1, 'rgba(130,80,40,0)']); g.fillRect(x - 0.6, by + 1, 1.3, 10);
      }
    }
  }
  g.restore();
  // lit cut edge along the eave
  g.beginPath();
  for (let x = x0; x <= x1; x += 0.5) {
    const y = yE + 1.3 * Math.cos(TAU * ((x - x0) / P - 0.15));
    if (x === x0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.lineWidth = 0.9; g.strokeStyle = 'rgba(236,238,234,.7)'; g.stroke();
  // ridge cap
  g.fillStyle = lg(g, 0, yR - 9, 0, yR + 3, [0, '#e2e5e2', 0.45, '#b7bcbc', 1, '#6f7678']);
  rrect(g, x0 + 2, yR - 9, x1 - x0 - 4, 12, 4); g.fill();
  for (let x = x0 + 40; x < x1; x += 64) {
    g.beginPath(); g.arc(x, yR - 4, 1.1, 0, TAU); g.fillStyle = '#555'; g.fill();
  }
  // verge flashing at both ends
  for (const [ax, bx] of [[x0, x0 + 4], [x1 - 4, x1]]) {
    g.fillStyle = lg(g, ax, 0, bx, 0, [0, '#c9cdcb', 1, '#7c8381']); g.fillRect(ax, yR - 2, bx - ax, yE - yR + 3);
  }
  // dust exhaust pipe with rain cap
  const px = 872;
  softEllipse(g, px + 9, -338, 14, 4, [30, 28, 24], 0.35);
  g.fillStyle = lg(g, px - 5, 0, px + 5, 0, [0, '#dde1de', 0.35, '#b4bab8', 1, '#6c7372']); g.fillRect(px - 5, -414, 10, 76);
  poly(g, [px - 9, -338, px + 9, -338, px + 6, -346, px - 6, -346]);
  g.fillStyle = lg(g, px - 9, 0, px + 9, 0, [0, '#d4d8d5', 1, '#71787a']); g.fill();
  g.fillStyle = '#3a3633'; g.fillRect(px - 6, -420, 12, 6);
  poly(g, [px - 14, -420, px + 14, -420, px, -430]);
  g.fillStyle = lg(g, px - 14, 0, px + 14, 0, [0, '#e4e7e4', 0.4, '#b8bdbb', 1, '#6a7072']); g.fill();
  softEllipse(g, px - 2, -416, 8, 4, [250, 246, 236], 0.35);
}

function paintVent(g) {  // turbo ventilator, static parts (the vanes are drawn live)
  softEllipse(g, 7, 1, 17, 4, [30, 28, 24], 0.4);
  poly(g, [-12, 1, 12, 1, 8, -5, -8, -5]);
  g.fillStyle = lg(g, -12, 0, 12, 0, [0, '#d6dad7', 1, '#6e7577']); g.fill();
  g.fillStyle = lg(g, -6, 0, 6, 0, [0, '#dfe2df', 0.35, '#b2b8b7', 1, '#646b6d']); g.fillRect(-6, -14, 12, 10);
  g.beginPath(); g.ellipse(0, -27, 15, 13, 0, 0, TAU);
  g.fillStyle = rg(g, -5, -32, 1, 0, -27, 16, [0, '#e8ebe8', 0.5, '#a9afae', 1, '#5f6668']); g.fill();
  g.beginPath(); g.ellipse(0, -15, 12, 3, 0, 0, TAU); g.fillStyle = '#8d9493'; g.fill();
}
function drawVent(ctx, L, x, t, k) {
  const s = baked('vent', L, -18, -44, 40, 48, paintVent);
  put(ctx, s, x, -350);
  const g = ctx, cy = -377, N = 18, w = (2.1 + k * 0.5) * t;
  for (let i = 0; i < N; i++) {
    const a = (i * TAU) / N + w, sn = Math.sin(a), cs = Math.cos(a);
    if (cs < -0.05) continue;
    const xb = x + 14.6 * sn, xt = x + 3 * sn, tw = 3.4 * cs;
    g.beginPath(); g.moveTo(xt, cy - 12.4); g.quadraticCurveTo(xb + tw, cy - 3, x + 11.5 * sn, cy + 11);
    const lit = sn < 0 ? 0.65 : 0.25;
    g.lineWidth = 0.5 + 0.9 * cs; g.strokeStyle = `rgba(50,54,56,${0.45 * cs + 0.1})`; g.stroke();
    g.beginPath(); g.moveTo(xt - 0.5, cy - 12.2); g.quadraticCurveTo(xb + tw - 0.7, cy - 3, x + 11.5 * sn - 0.6, cy + 11);
    g.lineWidth = 0.5; g.strokeStyle = `rgba(250,252,248,${lit * cs})`; g.stroke();
  }
  g.beginPath(); g.ellipse(x, cy - 12.6, 4, 1.4, 0, 0, TAU); g.fillStyle = '#c8cdcb'; g.fill();
}

export function drawFacade(ctx, { alpha = 1, logo = null, t = 0 } = {}) {
  const L = levelOf(ctx, 3);
  const hasLogo = !!(logo && logo.complete !== false && (logo.naturalWidth || logo.width));
  const a = clamp(alpha, 0, 1), a0 = ctx.globalAlpha;
  if (a > 0.002) {
    const wall = baked('fwall' + (hasLogo ? 'L' : ''), L, -2, -302, 984, 280, (g, l) => paintFacadeWall(g, l, hasLogo ? logo : null), fontEpoch);
    ctx.globalAlpha = a0 * a;
    put(ctx, wall);
    ctx.globalAlpha = a0;
  }
  put(ctx, baked('fplinth', L, -24, -28, 1028, 38, paintPlinth));
  const pil = baked('fpillar', L, -6, -310, 52, 288, paintPillar);
  put(ctx, pil, -10, 0);
  put(ctx, pil, 950, 0);
  put(ctx, baked('froof', L, -30, -434, 1040, 142, paintRoof));
  drawVent(ctx, L, 250, t, 0);
  drawVent(ctx, L, 742, t, 1);
}

export function drawFacadeLights(ctx, { glow = 1 } = {}) {
  const k = clamp(glow, 0, 1);
  if (k <= 0) return;
  const g = ctx, [ox0, ox1] = FAC.opening, yT = FAC.doorTop + 5, yB = FAC.bot, a0 = g.globalAlpha;
  g.save();
  // the open door: the lit mill inside, a pool of light on the yard
  g.fillStyle = lg(g, 0, yT, 0, yB, [0, rgb([255, 150, 70], 0.3 * k), 0.6, rgb([255, 172, 92], 0.55 * k), 1, rgb([255, 196, 122], 0.8 * k)]);
  g.fillRect(ox0, yT, ox1 - ox0, yB - yT);
  softEllipse(g, 500, -96, 150, 118, [255, 160, 80], 0.16 * k);
  softEllipse(g, 500, 4, 176, 24, [255, 178, 98], 0.5 * k);
  softEllipse(g, 500, 26, 128, 40, [255, 170, 90], 0.2 * k);
  // windows: warm light between the grille bars
  for (const [x0, x1] of FAC.win) {
    const xs = [x0, ...grilleBars(x0, x1), x1], ys = [FAC.winT, FAC.winT + (FAC.winB - FAC.winT) * 0.3, FAC.winT + (FAC.winB - FAC.winT) * 0.72, FAC.winB];
    for (let j = 0; j < 3; j++) for (let i = 0; i < xs.length - 1; i++) {
      const ya = ys[j] + (j ? 1.4 : 4), yb = ys[j + 1] - 1.4;
      g.fillStyle = lg(g, 0, ya, 0, yb, [0, rgb([255, 160, 76], 0.45 * k), 1, rgb([255, 186, 108], 0.62 * k)]);
      g.fillRect(xs[i] + 1.1, ya, xs[i + 1] - xs[i] - 2.2, yb - ya);
    }
    softEllipse(g, (x0 + x1) / 2, -140, 100, 62, [255, 160, 80], 0.16 * k);
    softEllipse(g, (x0 + x1) / 2, -92, 80, 14, [255, 170, 90], 0.12 * k);
  }
  // the lamps over the board wash it with light
  for (const lx of FAC.lamps) {
    g.globalAlpha = a0 * k; put(g, coneSprite('lampCone', LAMPCONE), lx, 0); g.globalAlpha = a0;
    softEllipse(g, lx, -262, 96, 34, [255, 214, 150], 0.14 * k);
    softEllipse(g, lx, -283, 9, 4, [255, 246, 220], 0.95 * k);
    softEllipse(g, lx, -281, 26, 12, [255, 214, 150], 0.3 * k);
  }
  softEllipse(g, 490, -252, 240, 42, [255, 214, 150], 0.1 * k);
  g.restore();
}

/* ================================================================== BACK WALL */
const BW = { win: [[296, 436], [652, 792]], winT: -286, winB: -236, bulbs: [118, 548, 900] };
function paintSack(g, L, x, y, w, h, kind, r, flip) {
  // a filled sack lying on its side: x, y = left end on its bed, w x h
  const col = kind === 1 ? [226, 222, 208] : [170, 134, 88];
  const top = y - h, mid = y - h / 2, e = 5;
  g.save();
  softEllipse(g, x + w / 2 + 3, y - 1, w * 0.55, 5, PAL.shadow, 0.45);
  g.beginPath();
  g.moveTo(x + e, y - 2);
  g.bezierCurveTo(x - 2, y - 4, x - 3, top + 6, x + e + 1, top + 3);
  g.bezierCurveTo(x + w * 0.3, top - 3, x + w * 0.7, top - 3, x + w - e - 1, top + 3);
  g.bezierCurveTo(x + w + 3, top + 6, x + w + 2, y - 4, x + w - e, y - 2);
  g.bezierCurveTo(x + w * 0.7, y + 1, x + w * 0.3, y + 1, x + e, y - 2);
  g.closePath();
  g.fillStyle = lg(g, 0, top, 0, y, [0, rgb(lt(col, 0.22)), 0.45, rgb(col), 1, rgb(dk(col, 0.62))]);
  g.fill();
  g.clip();
  tex(g, kind === 1 ? grainTile() : weaveTile(), kind === 1 ? 1 / L : 0.22, kind === 1 ? 0.6 : 0.9, x - 4, top - 4, w + 8, h + 8);
  g.fillStyle = lg(g, x, 0, x + w, 0, [0, 'rgba(255,246,226,.14)', 0.5, 'rgba(255,246,226,0)', 1, 'rgba(30,16,6,.2)']); g.fillRect(x - 4, top - 4, w + 8, h + 8);
  // soft folds
  for (let i = 0; i < 4; i++) {
    const fx = x + w * (0.2 + r() * 0.6);
    g.beginPath(); g.moveTo(fx, top + 2); g.quadraticCurveTo(fx + (r() - 0.5) * 10, mid, fx + (r() - 0.5) * 6, y - 1);
    g.lineWidth = 2 + r() * 2; g.strokeStyle = 'rgba(40,24,8,.08)'; g.stroke();
  }
  if (kind === 1) {  // a printed stripe on the white woven sack
    g.fillStyle = 'rgba(46,91,46,.55)'; g.fillRect(x + w * 0.62, top - 4, 3, h + 8);
    g.fillStyle = 'rgba(46,91,46,.35)'; g.fillRect(x + w * 0.62 + 5, top - 4, 1.2, h + 8);
  } else if (r() < 0.6) {  // a faded stencil
    g.save(); g.translate(x + w * 0.5, mid + 3); g.rotate((r() - 0.5) * 0.12);
    g.font = `700 ${h * 0.34}px ${HI_FONT}`; g.textAlign = 'center';
    g.fillStyle = 'rgba(40,52,90,.24)'; g.fillText('गेहूँ', 0, 0);
    g.restore();
  }
  g.restore();
  // stitched end
  const sx = flip ? x + w - 4 : x + 4;
  g.beginPath(); g.moveTo(sx, top + 5); g.quadraticCurveTo(sx + (flip ? 2 : -2), mid, sx, y - 4);
  g.setLineDash([1.6, 1.6]); g.lineWidth = 0.8; g.strokeStyle = kind === 1 ? 'rgba(120,110,90,.6)' : 'rgba(236,214,170,.55)'; g.stroke(); g.setLineDash([]);
}
function paintBackWall(g, L) {
  const W = 980, top = -300;
  g.save();
  g.beginPath(); g.rect(0, top, W, 300); g.clip();
  g.fillStyle = rgb(ROOM.wall); g.fillRect(0, top, W, 300);
  tex(g, mottleTile(), 1.2, 0.55, 0, top, W, 300);
  tex(g, grainTile(), 1 / L, 0.32, 0, top, W, 300);
  for (const [a, b] of BW.win) softEllipse(g, (a + b) / 2 + 24, -206, 190, 120, [255, 248, 228], 0.3);
  g.fillStyle = lg(g, 0, top, 0, top + 44, [0, 'rgba(50,34,18,.42)', 1, 'rgba(50,34,18,0)']); g.fillRect(0, top, W, 44);
  g.fillStyle = lg(g, 0, 0, 70, 0, [0, 'rgba(50,34,18,.3)', 1, 'rgba(50,34,18,0)']); g.fillRect(0, top, 70, 300);
  g.fillStyle = lg(g, W - 70, 0, W, 0, [0, 'rgba(50,34,18,0)', 1, 'rgba(50,34,18,.3)']); g.fillRect(W - 70, top, 70, 300);
  g.fillStyle = lg(g, 0, -100, 0, 0, [0, 'rgba(250,244,228,0)', 1, 'rgba(250,244,228,.16)']); g.fillRect(0, -100, W, 100);
  // skirting
  g.fillStyle = rgb(dk(ROOM.wall, 0.8)); g.fillRect(0, -12, W, 12);
  tex(g, grainTile(), 1 / L, 0.6, 0, -12, W, 12);
  g.fillStyle = 'rgba(255,250,236,.35)'; g.fillRect(0, -12, W, 0.9);
  g.fillStyle = lg(g, 0, -7, 0, 0, [0, 'rgba(40,26,12,0)', 1, 'rgba(40,26,12,.35)']); g.fillRect(0, -7, W, 7);
  g.restore();

  // high windows full of daylight
  for (const [x0, x1] of BW.win) {
    const yT = BW.winT, yB = BW.winB;
    softEllipse(g, (x0 + x1) / 2, (yT + yB) / 2, (x1 - x0) * 0.85, 58, [255, 250, 236], 0.55);
    g.fillStyle = rgb(lt(ROOM.wall, 0.5)); g.fillRect(x0 - 5, yT - 5, x1 - x0 + 10, yB - yT + 10);
    g.fillStyle = lg(g, 0, yT, 0, yB, [0, '#f4f6f0', 0.6, '#fbf8ee', 1, '#efe6cf']); g.fillRect(x0, yT, x1 - x0, yB - yT);
    softEllipse(g, x0 + 40, yT + 18, 50, 14, [214, 230, 236], 0.5);
    g.fillStyle = 'rgba(214,196,160,.8)'; g.fillRect(x0, yB - 4, x1 - x0, 4);  // lit sill
    const fr = [92, 84, 72];
    g.fillStyle = rgb(fr);
    g.fillRect(x0, yT, x1 - x0, 2.6); g.fillRect(x0, yT, 2.6, yB - yT); g.fillRect(x1 - 2.6, yT, 2.6, yB - yT);
    g.fillRect((x0 + x1) / 2 - 1.5, yT, 3, yB - yT); g.fillRect(x0, (yT + yB) / 2 - 1.2, x1 - x0, 2.4);
    for (const bx of grilleBars(x0, x1)) { g.fillStyle = 'rgba(70,62,52,.85)'; g.fillRect(bx - 0.8, yT, 1.6, yB - yT); }
    // the beam falling into the room
    poly(g, [x0 + 4, yB, x1 - 4, yB, x1 + 150, 0, x0 + 110, 0]);
    g.fillStyle = lg(g, 0, yB, 0, 0, [0, 'rgba(255,248,226,.13)', 1, 'rgba(255,248,226,0)']); g.fill();
  }
  // wiring batten along the top, drops to the board and the panel
  g.fillStyle = lg(g, 0, -294, 0, -290, [0, '#efe5cf', 1, '#b9ab8e']); g.fillRect(0, -294, W, 4);
  seg2(g, 0, -292.4, W, -292.4, 0.6, 'rgba(50,40,30,.6)');
  for (let x = 20; x < W; x += 46) { g.fillStyle = 'rgba(80,70,60,.5)'; g.fillRect(x, -294.5, 1.4, 5); }
  // bulbs with enamel shades
  for (const bx of BW.bulbs) {
    seg2(g, bx, -290, bx + 0.6, -244, 0.9, 'rgba(36,30,26,.85)');
    softEllipse(g, bx, -232, 46, 34, [255, 220, 160], 0.3);
    poly(g, [bx - 2.4, -246, bx + 2.4, -246, bx + 10, -238, bx - 10, -238]);
    g.fillStyle = lg(g, bx - 10, 0, bx + 10, 0, [0, '#5f8063', 0.35, '#3d5c41', 1, '#1f3322']); g.fill();
    g.fillStyle = '#f1ece0'; g.fillRect(bx - 9.6, -238.6, 19.2, 1);
    g.beginPath(); g.ellipse(bx, -235.2, 3.4, 3.6, 0, 0, TAU);
    g.fillStyle = rg(g, bx - 0.8, -236, 0.3, bx, -235.2, 3.8, [0, '#fffdf2', 0.5, '#ffe7ae', 1, '#e9b866']); g.fill();
    softEllipse(g, bx, -235, 9, 8, [255, 240, 200], 0.7);
  }
  // main switch and starter on the left, with conduits
  {
    const x = 16, y = -214;
    g.fillStyle = lg(g, x + 15, 0, x + 19, 0, [0, '#c4c8c4', 1, '#7d8380']); g.fillRect(x + 15, -290, 4, y + 290);
    softRect(g, x + 3, y + 3, 36, 30, 4, [40, 26, 12], 0.3);
    rrect(g, x, y, 36, 30, 1.5); g.fillStyle = lg(g, x, y, x + 36, y + 30, [0, '#a8b0ac', 1, '#5f6763']); g.fill();
    g.fillStyle = 'rgba(255,255,250,.4)'; g.fillRect(x, y, 36, 0.8);
    g.fillStyle = '#3c3c3a'; g.fillRect(x + 36, y + 8, 6, 3); g.fillStyle = '#b8352a'; g.fillRect(x + 40, y + 4, 3, 9);
    const sy = y + 38;
    softRect(g, x + 7, sy + 3, 26, 22, 3, [40, 26, 12], 0.28);
    rrect(g, x + 4, sy, 26, 22, 1.2); g.fillStyle = lg(g, x + 4, sy, x + 30, sy + 22, [0, '#9aa6a0', 1, '#56605b']); g.fill();
    g.beginPath(); g.arc(x + 11, sy + 14, 2.6, 0, TAU); g.fillStyle = '#3f8a4a'; g.fill();
    g.beginPath(); g.arc(x + 22, sy + 14, 2.6, 0, TAU); g.fillStyle = '#b8392c'; g.fill();
    g.beginPath(); g.arc(x + 17, sy + 6, 3, 0, TAU); g.fillStyle = '#f2efe4'; g.fill();
    seg2(g, x + 17, sy + 6, x + 18.6, sy + 4.4, 0.5, '#222');
    seg2(g, x + 17, sy - 8, x + 17, sy, 2.4, '#8a908c');
  }
  // a round sieve hanging on a nail
  {
    const x = 352, y = -196, R = 15;
    softEllipse(g, x + 3, y + 3, R + 3, R + 3, PAL.shadow, 0.28);
    g.beginPath(); g.arc(x, y, R, 0, TAU); g.fillStyle = lg(g, x - R, y - R, x + R, y + R, [0, '#d8b77c', 1, '#8e6a3a']); g.fill();
    g.beginPath(); g.arc(x, y, R - 3, 0, TAU); g.fillStyle = '#6e604c'; g.fill();
    g.save(); g.clip();
    for (let i = -R; i < R; i += 1.6) {
      seg2(g, x + i, y - R, x + i, y + R, 0.35, 'rgba(220,214,196,.55)');
      seg2(g, x - R, y + i, x + R, y + i, 0.35, 'rgba(220,214,196,.55)');
    }
    softEllipse(g, x - 4, y - 4, 8, 6, [255, 250, 236], 0.25);
    g.restore();
    g.beginPath(); g.arc(x, y - R - 1.5, 1.2, 0, TAU); g.fillStyle = '#4a4440'; g.fill();
  }
  // a plain wall clock
  {
    const x = 548, y = -270, R = 11;
    softEllipse(g, x + 2.5, y + 3, R + 2, R + 2, PAL.shadow, 0.3);
    g.beginPath(); g.arc(x, y, R, 0, TAU); g.fillStyle = lg(g, x - R, y - R, x + R, y + R, [0, '#9a6b3e', 1, '#5a3a1c']); g.fill();
    g.beginPath(); g.arc(x, y, R - 2, 0, TAU); g.fillStyle = '#f5f0e2'; g.fill();
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12;
      seg2(g, x + Math.cos(a) * (R - 3.2), y + Math.sin(a) * (R - 3.2), x + Math.cos(a) * (R - 4.6), y + Math.sin(a) * (R - 4.6), i % 3 ? 0.4 : 0.8, '#3a3430');
    }
    seg2(g, x, y, x - 3.4, y - 3.2, 0.9, '#2a2420'); seg2(g, x, y, x + 5.2, y - 4.6, 0.6, '#2a2420');
  }
  // shelf on the right with tins, a ledger and folded pouches
  {
    const x0 = 878, x1 = 968, y = -214;
    for (const bx of [892, 954]) { poly(g, [bx - 1, y, bx + 1, y, bx + 1, y + 14, bx - 1, y + 3]); g.fillStyle = '#5c5652'; g.fill(); }
    softRect(g, x0 + 2, y + 2, x1 - x0, 4, 3, [40, 26, 12], 0.35);
    g.fillStyle = lg(g, 0, y - 1, 0, y + 4, [0, '#b48a58', 1, '#6e4e2c']); g.fillRect(x0, y - 1, x1 - x0, 5);
    const tin = (x, w, h) => {
      g.fillStyle = lg(g, x, 0, x + w, 0, [0, '#e4e6e2', 0.3, '#b8bcba', 0.7, '#8c9290', 1, '#5c6260']); g.fillRect(x, y - 1 - h, w, h);
      g.beginPath(); g.ellipse(x + w / 2, y - 1 - h, w / 2, 1.6, 0, 0, TAU); g.fillStyle = '#d3d6d3'; g.fill();
    };
    tin(882, 12, 16); tin(896, 10, 12); tin(908, 9, 9);
    g.fillStyle = '#8e2f2a'; g.fillRect(920, y - 5, 20, 4); g.fillStyle = '#7a2622'; g.fillRect(921, y - 8.5, 18, 3.5);
    g.fillStyle = 'rgba(240,226,190,.8)'; g.fillRect(921, y - 6.6, 18, 0.5);
    for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#c29b6c' : '#cfa877'; g.fillRect(944, y - 1.6 - i * 1.6, 20, 1.6); }
    g.fillStyle = 'rgba(46,91,46,.8)'; g.fillRect(954, y - 7.4, 3, 6.4);
    g.fillStyle = 'rgba(255,252,240,.45)'; g.fillRect(x0, y - 1, x1 - x0, 0.6);
  }
  // sacks of wheat stacked against the wall
  const r = rng(51);
  const pile = (x, rows, w, h) => {
    for (let j = 0; j < rows.length; j++) {
      for (let i = 0; i < rows[j]; i++) {
        const sx = x + j * w * 0.5 + i * (w - 2) + (r() - 0.5) * 3, sy = -1 - j * (h - 5);
        paintSack(g, L, sx, sy, w, h, r() < 0.16 ? 1 : 0, r, r() < 0.5);
      }
    }
  };
  pile(64, [3, 2, 1], 60, 34);
  pile(752, [3, 2], 58, 33);
}
function drawBackMotes(ctx, t) {
  const d = GLOW();
  for (let w = 0; w < BW.win.length; w++) {
    const [x0, x1] = BW.win[w];
    for (let i = 0; i < 12; i++) {
      const h1 = hash2(i, w * 7 + 1), h2 = hash2(i, w * 7 + 2), h3 = hash2(i, w * 7 + 3);
      const v = frac(h1 + t * (0.012 + 0.02 * h3));
      const y = lerp(BW.winB + 6, -30, v);
      const xc = lerp(x0 + 30, x1 + 70, v), xs = (x1 - x0) * 0.6;
      const x = xc + (h2 - 0.5) * xs + Math.sin(t * (0.4 + h3) + i) * 4;
      ctx.globalAlpha = 0.5 * Math.sin(PI * v) * (0.6 + 0.4 * Math.sin(t * 1.3 + i * 2));
      dot(ctx, d, x, y, 0.9 + h3 * 0.9);
    }
  }
  ctx.globalAlpha = 1;
}
export function drawBackWall(ctx, { t = 0 } = {}) {
  const L = levelOf(ctx, 3);
  put(ctx, baked('backwall', L, -2, -302, 984, 304, paintBackWall, fontEpoch));
  const a0 = ctx.globalAlpha;
  drawBackMotes(ctx, t);
  ctx.globalAlpha = a0;
}

/* ================================================================== CLEANER */
const MC = { blue: [88, 116, 128], green: [62, 90, 72], motor: [76, 98, 116], steel: [168, 174, 176] };
const CN = { D: [0.12, -0.3], x0: -86, y0: -150, x1: 78, y1: -112, th: 15, dep: 46, w: 14 };
CN.ox = CN.D[0] * CN.dep; CN.oy = CN.D[1] * CN.dep;
CN.u = (() => { const dx = CN.x1 - CN.x0, dy = CN.y1 - CN.y0, l = Math.hypot(dx, dy); return [dx / l, dy / l]; })();
const deckY = (x) => CN.y0 + ((x - CN.x0) * (CN.y1 - CN.y0)) / (CN.x1 - CN.x0);
const railY = (x) => deckY(x) + CN.th + 10;
const CN_LIP = [CN.x1 + 19 + CN.ox * 0.35, CN.y1 + 21 + CN.oy * 0.35];
const CN_SACK = { x: 99, y: -58, rx: 17, ry: 5 };
const CN_PUL = { x: 26, y: -78, R: 12 }, CN_MOT = { x: 26, y: -21, R: 11, pR: 5 };

function paintCleanerBack(g, L) {
  const { ox, oy } = CN, col = MC.blue;
  softEllipse(g, 0, -4, 128, 16, PAL.shadow, 0.4);
  softEllipse(g, -4, -2, 96, 8, PAL.shadow, 0.35);
  // back frame (further away, a little darker)
  g.save(); g.globalAlpha = 0.85;
  bar(g, -86 + ox, -214 + oy, oy, 6, dk(col, 0.7));
  bar(g, 64 + ox, railY(64) + oy, oy, 6, dk(col, 0.7));
  poly(g, [-86 + ox, railY(-86) + oy, 70 + ox, railY(70) + oy, 70 + ox, railY(70) + 6 + oy, -86 + ox, railY(-86) + 6 + oy]);
  g.fillStyle = rgb(dk(col, 0.6)); g.fill();
  g.restore();
  // the tall front-left post that also carries the hopper, and the front-right leg
  bar(g, -92, -214, 0, 6, col);
  bar(g, 64, railY(64), 0, 6, col);
  for (const fx of [-92, 64]) { g.fillStyle = rgb(dk(col, 0.6)); g.fillRect(fx - 1.5, -3, 9, 3); }
  // lower cross rail
  obox(g, -92, -32, 162, 5, 6, CN.D, dk(col, 0.95));
  // the sloping rail under the deck
  poly(g, [-92, railY(-92), 70, railY(70), 70, railY(70) + 6, -92, railY(-92) + 6]);
  g.fillStyle = lg(g, 0, railY(0) - 3, 0, railY(0) + 6, [0, rgb(lt(col, 0.25)), 1, rgb(dk(col, 0.7))]); g.fill();
  seg2(g, -92, railY(-92) + 0.4, 70, railY(70) + 0.4, 0.7, 'rgba(255,250,236,.45)');
  // tray for stones and straw, on two short bars
  for (const bx of [-42, 22]) poly(g, [bx, -36, bx + 3, -36, bx + 3 + ox, -36 + oy, bx + ox, -36 + oy]), g.fillStyle = rgb(dk(col, 0.6)), g.fill();
  {
    const tx0 = -50, tx1 = 34, ty = -47;
    poly(g, [tx0, ty, tx1, ty, tx1 + ox * 0.9, ty + oy * 0.9, tx0 + ox * 0.9, ty + oy * 0.9]);
    g.fillStyle = lg(g, 0, ty + oy, 0, ty, [0, '#8d918f', 1, '#6c706e']); g.fill();
    const r = rng(77);
    g.save(); g.clip();
    for (let i = 0; i < 90; i++) {
      const u = r(), v = r(), x = lerp(tx0 + 3, tx1 - 3, u) + ox * 0.9 * v, y = ty + oy * 0.9 * v;
      if (r() < 0.55) { g.beginPath(); g.ellipse(x, y, 0.8 + r() * 0.9, 0.6 + r() * 0.6, r() * PI, 0, TAU); g.fillStyle = rgb(mix([90, 84, 78], [150, 140, 128], r())); g.fill(); }
      else { const a = r() * PI; seg2(g, x, y, x + Math.cos(a) * 3.4, y + Math.sin(a) * 1.4, 0.5, rgb(mix([196, 168, 96], [232, 206, 140], r()))); }
    }
    g.restore();
    poly(g, [tx0, ty, tx1, ty, tx1 - 2.5, ty + 8, tx0 + 2.5, ty + 8]);
    g.fillStyle = lg(g, tx0, 0, tx1, 0, [0, '#c3c8c6', 0.4, '#9ea4a2', 1, '#646a68']); g.fill();
    seg2(g, tx0, ty + 0.4, tx1, ty + 0.4, 0.8, 'rgba(255,255,250,.6)');
  }
  // the blower: a snail-shaped fan housing with its duct pointing left
  {
    const bx = -110, by = -104, R = 14;
    obox(g, -138, -124, 26, 11, 10, CN.D, MC.blue);
    poly(g, [-142, -127, -138, -124, -138, -113, -142, -110]); g.fillStyle = rgb(dk(MC.blue, 0.7)); g.fill();
    g.beginPath(); g.ellipse(-142, -118.5, 1.6, 8.5, 0, 0, TAU); g.fillStyle = '#2a2826'; g.fill();
    g.beginPath(); g.arc(bx + 5, by - 8, R * 0.8, 0, TAU); g.fillStyle = rgb(dk(MC.motor, 0.7)); g.fill();
    g.beginPath(); g.moveTo(bx - R, by); g.arc(bx, by, R, PI, PI * 2.95); g.lineTo(bx - R - 1, by - R - 4); g.closePath();
    g.fillStyle = rg(g, bx - 5, by - 6, 2, bx, by, R + 4, [0, rgb(lt(MC.blue, 0.3)), 0.6, rgb(MC.blue), 1, rgb(dk(MC.blue, 0.65))]); g.fill();
    g.beginPath(); g.arc(bx, by, R * 0.45, 0, TAU); g.fillStyle = rgb(dk(MC.blue, 0.72)); g.fill();
    g.beginPath(); g.arc(bx, by, R * 0.22, 0, TAU); g.fillStyle = '#3c3e3c'; g.fill();
    g.beginPath(); g.arc(bx, by, R - 1, PI * 1.05, PI * 1.6); g.lineWidth = 0.9; g.strokeStyle = 'rgba(255,250,236,.5)'; g.stroke();
    // mounting arm to the post, and a cloth sleeve up to the deck
    obox(g, -98, -98, 8, 4, 4, CN.D, dk(MC.blue, 0.8));
    g.beginPath(); g.moveTo(-104, -117); g.quadraticCurveTo(-96, -126, -90, -134);
    g.lineWidth = 7; g.strokeStyle = '#d8cdb4'; g.stroke();
    g.lineWidth = 2; g.strokeStyle = 'rgba(120,100,70,.35)'; g.stroke();
  }
  // motor on the floor, seen from its pulley end
  paintMotor(g, CN_MOT.x, CN_MOT.y, CN_MOT.R, 30, [0.36, -0.26], MC.motor);
  // bracket under the rail that carries the eccentric shaft
  poly(g, [CN_PUL.x - 5, railY(CN_PUL.x - 5) + 6, CN_PUL.x + 5, railY(CN_PUL.x + 5) + 6, CN_PUL.x + 3, CN_PUL.y, CN_PUL.x - 3, CN_PUL.y]);
  g.fillStyle = rgb(dk(col, 0.75)); g.fill();
}

function paintMotor(g, x, y, R, len, D, col) {
  // a totally enclosed fan-cooled motor lying with its shaft toward the viewer
  const bx = x + D[0] * len, by = y + D[1] * len, l = Math.hypot(bx - x, by - y), nx = -(by - y) / l, ny = (bx - x) / l;
  softEllipse(g, x + D[0] * len * 0.5 + 4, y + R + 1, R * 1.6, 4, PAL.shadow, 0.5);
  // feet and base channel
  for (const [fx, fy] of [[x, y], [bx, by]]) {
    poly(g, [fx - R * 0.8, fy + R * 0.98, fx + R * 0.8, fy + R * 0.98, fx + R * 0.7, fy + R * 0.6, fx - R * 0.7, fy + R * 0.6]);
    g.fillStyle = rgb(dk(col, 0.7)); g.fill();
  }
  obox(g, x - R * 1.05, y + R * 0.98 - 1, R * 2.1, 3.2, len, D, [70, 70, 68], { topLift: 0.15 });
  // body: back circle + tangent band, finned
  g.beginPath(); g.arc(bx, by, R * 1.02, 0, TAU); g.fillStyle = rgb(dk(col, 0.55)); g.fill();
  poly(g, [x + nx * R, y + ny * R, bx + nx * R, by + ny * R, bx - nx * R, by - ny * R, x - nx * R, y - ny * R]);
  g.fillStyle = lg(g, x - nx * R, y - ny * R, x + nx * R, y + ny * R, [0, rgb(lt(col, 0.35)), 0.35, rgb(col), 1, rgb(dk(col, 0.5))]);
  g.fill();
  for (let k = -0.85; k <= 0.86; k += 0.19) {
    const ax = x + nx * R * k, ay = y + ny * R * k;
    seg2(g, ax, ay, ax + (bx - x), ay + (by - y), 0.7, 'rgba(255,255,250,.22)');
    seg2(g, ax + nx * 0.8, ay + ny * 0.8, ax + nx * 0.8 + (bx - x), ay + ny * 0.8 + (by - y), 0.7, 'rgba(10,14,20,.3)');
  }
  // terminal box on top
  const tx = x + (bx - x) * 0.5 - nx * R * 0.95, ty = y + (by - y) * 0.5 - ny * R * 0.95;
  obox(g, tx - R * 0.35, ty - R * 0.3, R * 0.7, R * 0.42, R * 0.5, D, col);
  // the end shield facing us
  g.beginPath(); g.arc(x, y, R, 0, TAU);
  g.fillStyle = rg(g, x - R * 0.35, y - R * 0.35, R * 0.1, x, y, R, [0, rgb(lt(col, 0.35)), 0.6, rgb(col), 1, rgb(dk(col, 0.62))]); g.fill();
  g.beginPath(); g.arc(x, y, R * 0.92, PI * 0.95, PI * 1.7); g.lineWidth = R * 0.07; g.strokeStyle = 'rgba(255,255,250,.35)'; g.stroke();
  for (let i = 0; i < 4; i++) {
    const a = PI / 4 + (i * PI) / 2;
    g.beginPath(); g.arc(x + Math.cos(a) * R * 0.78, y + Math.sin(a) * R * 0.78, R * 0.08, 0, TAU); g.fillStyle = 'rgba(30,34,40,.6)'; g.fill();
  }
  g.beginPath(); g.arc(x, y, R * 0.5, 0, TAU); g.fillStyle = rgb(dk(col, 0.82)); g.fill();
  g.beginPath(); g.arc(x, y, R * 0.5, PI, PI * 1.5); g.lineWidth = R * 0.05; g.strokeStyle = 'rgba(255,255,250,.3)'; g.stroke();
  // nameplate on the side
  const px = x + (bx - x) * 0.3 + nx * R * 0.3, py = y + (by - y) * 0.3 + ny * R * 0.3;
  poly(g, [px, py, px + (bx - x) * 0.3, py + (by - y) * 0.3, px + (bx - x) * 0.3 + nx * R * 0.3, py + (by - y) * 0.3 + ny * R * 0.3, px + nx * R * 0.3, py + ny * R * 0.3]);
  g.fillStyle = 'rgba(214,206,180,.75)'; g.fill();
}

function paintDeck(g, L) {
  const { x0, y0, x1, y1, th, ox, oy } = CN, col = MC.blue, r = rng(202);
  // the sieve surface (seen from above) with a bed of wheat on it
  poly(g, [x0, y0, x1, y1, x1 + ox, y1 + oy, x0 + ox, y0 + oy]);
  g.fillStyle = '#8f9597'; g.fill();
  g.save(); g.clip();
  for (let i = 0; i < 60; i++) {
    const u = i / 60, px = lerp(x0, x1, u), py = lerp(y0, y1, u);
    seg2(g, px, py, px + ox, py + oy, 0.4, 'rgba(40,44,46,.45)');
  }
  g.fillStyle = lg(g, x0, 0, x1, 0, [0, 'rgba(206,160,82,1)', 0.55, 'rgba(204,158,80,.9)', 1, 'rgba(200,154,78,.55)']);
  g.fillRect(x0 - 2, y0 + oy - 2, x1 - x0 + ox + 4, y1 - y0 - oy + 4);
  {
    const pts = [];
    for (let i = 0; i < 900; i++) {
      const u = Math.pow(r(), 0.9), v = 0.02 + r() * 0.96;
      if (r() < u * 0.5) continue;
      pts.push([lerp(x0, x1, u) + ox * v, lerp(y0, y1, u) + oy * v]);
    }
    pts.sort((p, q) => p[1] - q[1] - (p[0] - q[0]) * 0.05);
    for (const p of pts) {
      g.save(); g.translate(p[0], p[1]); g.rotate(r() * PI); g.globalAlpha = 0.75 + r() * 0.25;
      paintKernel(g, 2.5 + r() * 0.6, r() < 0.25 ? 1 : 0); g.restore();
    }
    g.globalAlpha = 1;
  }
  g.fillStyle = lg(g, 0, y0 + oy, 0, y0, [0, 'rgba(30,20,10,.25)', 0.4, 'rgba(30,20,10,0)', 1, 'rgba(255,240,200,.12)']);
  g.fillRect(x0 - 2, y0 + oy - 2, x1 - x0 + ox + 4, y1 - y0 - oy + 4);
  g.restore();
  // inner face of the far side wall, and the closed upper end
  poly(g, [x0 + ox, y0 + oy, x1 + ox, y1 + oy, x1 + ox, y1 + oy - 5, x0 + ox, y0 + oy - 5]);
  g.fillStyle = lg(g, 0, y0 + oy - 5, 0, y0 + oy, [0, rgb(lt(col, 0.45)), 1, rgb(lt(col, 0.15))]); g.fill();
  poly(g, [x0, y0, x0 + ox, y0 + oy, x0 + ox, y0 + oy - 5, x0, y0 - 5]);
  g.fillStyle = rgb(dk(col, 0.7)); g.fill();
  // outlet chute at the low end
  {
    const ax = x1 - 4, ay = y1 + 2, bx = x1 + 19, by = y1 + 21;
    poly(g, [ax, ay, bx, by, bx + ox * 0.7, by + oy * 0.7, ax + ox * 0.7, ay + oy * 0.7]);
    g.fillStyle = '#9b7a44'; g.fill();
    g.save(); g.clip();
    kernelsIn(g, r, 40, (q) => { const u = q(), v = q() * 0.7; return [lerp(ax, bx, u) + ox * v, lerp(ay, by, u) + oy * v]; }, 3);
    g.restore();
    poly(g, [ax, ay, bx, by, bx, by + 7, ax, ay + 9]);
    g.fillStyle = lg(g, ax, ay, bx, by + 7, [0, rgb(lt(col, 0.1)), 1, rgb(dk(col, 0.7))]); g.fill();
    seg2(g, ax, ay + 0.4, bx, by + 0.4, 0.8, 'rgba(255,250,236,.5)');
  }
  // the front side panel of the sieve box
  poly(g, [x0, y0, x1, y1, x1, y1 + th, x0, y0 + th]);
  g.fillStyle = lg(g, 0, y0, 0, y0 + th, [0, rgb(lt(col, 0.2)), 0.5, rgb(col), 1, rgb(dk(col, 0.7))]); g.fill();
  g.save(); g.clip(); tex(g, grainTile(), 1 / L, 0.35, x0, y0 - 2, x1 - x0, y1 - y0 + th + 4);
  g.fillStyle = lg(g, x0, 0, x1, 0, [0, 'rgba(255,250,236,.12)', 1, 'rgba(0,0,0,.12)']); g.fillRect(x0, y0 - 2, x1 - x0, y1 - y0 + th + 4);
  g.restore();
  seg2(g, x0, y0 + 0.6, x1, y1 + 0.6, 1.2, 'rgba(255,252,240,.6)');
  seg2(g, x0, y0 + th - 0.5, x1, y1 + th - 0.5, 0.9, 'rgba(20,14,8,.35)');
  for (const u of [0.24, 0.5, 0.76]) {
    const px = lerp(x0, x1, u), py = lerp(y0, y1, u);
    g.fillStyle = 'rgba(255,252,240,.35)'; g.fillRect(px - 1.6, py + 1.5, 0.8, th - 3);
    g.fillStyle = 'rgba(20,14,8,.3)'; g.fillRect(px + 0.8, py + 1.5, 0.8, th - 3);
    for (const dy of [3, th - 3]) { g.beginPath(); g.arc(px - 0.4, py + dy, 0.7, 0, TAU); g.fillStyle = 'rgba(40,40,40,.6)'; g.fill(); }
  }
  {
    const px = lerp(x0, x1, 0.36), py = lerp(y0, y1, 0.36);
    poly(g, [px, py + 4, px + 16, py + 4 + 16 * (y1 - y0) / (x1 - x0), px + 16, py + 10 + 16 * (y1 - y0) / (x1 - x0), px, py + 10]);
    g.fillStyle = '#c9b98a'; g.fill();
  }
}

function paintHopperC(g, L) {
  const col = MC.blue, ox = CN.ox * 0.9, oy = CN.oy * 0.9, r = rng(303);
  const tA = [-108, -214], tB = [-46, -214], bA = [-80, -174], bB = [-66, -174];
  // the right side, in shade
  poly(g, [tB[0], tB[1], tB[0] + ox, tB[1] + oy, bB[0] + ox * 0.4, bB[1] + oy * 0.4, bB[0], bB[1]]);
  g.fillStyle = rgb(dk(col, 0.58)); g.fill();
  // wheat heaped in the open top
  wheatHeap(g, r, tA, tB, ox, oy, 9, 420);
  // the front face
  poly(g, [tA[0], tA[1], tB[0], tB[1], bB[0], bB[1], bA[0], bA[1]]);
  g.fillStyle = lg(g, tA[0], tA[1], tB[0], bB[1], [0, rgb(lt(col, 0.28)), 0.55, rgb(col), 1, rgb(dk(col, 0.72))]); g.fill();
  g.save(); g.clip(); tex(g, grainTile(), 1 / L, 0.35, tA[0], tA[1], 70, 42); g.restore();
  seg2(g, tA[0], tA[1] + 0.6, tB[0], tB[1] + 0.6, 1.4, 'rgba(255,252,240,.6)');
  seg2(g, -98, -204, -52, -204, 0.7, 'rgba(255,252,240,.25)');
  seg2(g, -98, -203.3, -52, -203.3, 0.7, 'rgba(20,14,8,.25)');
  // throat and slide gate
  obox(g, -79, -174, 12, 5, 5, CN.D, dk(col, 0.85));
  g.fillStyle = '#9da3a2'; g.fillRect(-67, -171.5, 9, 1.8);
  g.beginPath(); g.arc(-57.5, -170.6, 1.4, 0, TAU); g.fillStyle = '#2e2e2c'; g.fill();
  // brackets bolting it to the post
  for (const by of [-208, -186]) { obox(g, -94, by, 10, 3, 3, CN.D, dk(col, 0.8)); }
}

function paintSackC(g, L, part) {
  const { x, y, rx, ry } = CN_SACK, col = [172, 136, 88], r = rng(404);
  if (part === 0) {  // the open mouth and the wheat inside
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fillStyle = '#3a2814'; g.fill();
    g.beginPath(); g.ellipse(x, y + 1.6, rx - 2.5, ry - 1.6, 0, 0, TAU);
    g.fillStyle = rg(g, x - 4, y, 1, x, y + 1.6, rx, [0, '#e2b66c', 0.6, '#c3914a', 1, '#8a5f28']); g.fill();
    g.save(); g.clip();
    kernelsIn(g, r, 60, (q) => [x + (q() - 0.5) * 2 * rx, y + 1.6 + (q() - 0.5) * 2 * ry], 2.8);
    g.restore();
    return;
  }
  // the body of the jute sack, with its rolled-down rim
  softEllipse(g, x + 4, -1, 30, 5, PAL.shadow, 0.55);
  g.beginPath();
  g.moveTo(x - rx, y + 1);
  g.bezierCurveTo(x - rx - 3, y + 14, x - rx - 6, -26, x - rx - 5, -9);
  g.quadraticCurveTo(x - rx - 4.5, -0.5, x - rx + 3, -0.6);
  g.quadraticCurveTo(x, 1.4, x + rx - 2, -0.8);
  g.quadraticCurveTo(x + rx + 4, -1, x + rx + 4.5, -10);
  g.bezierCurveTo(x + rx + 5.5, -28, x + rx + 2, y + 14, x + rx, y + 1);
  g.ellipse(x, y + 1, rx, ry, 0, 0, PI, false);
  g.closePath();
  g.fillStyle = lg(g, x - rx - 5, 0, x + rx + 5, 0, [0, rgb(lt(col, 0.16)), 0.3, rgb(lt(col, 0.05)), 0.62, rgb(col), 1, rgb(dk(col, 0.5))]); g.fill();
  g.save(); g.clip();
  tex(g, weaveTile(), 0.13, 0.75, x - rx - 6, y - 6, 2 * rx + 12, -y + 8);
  tex(g, mottleTile(), 0.35, 0.5, x - rx - 6, y - 6, 2 * rx + 12, -y + 8);
  softEllipse(g, x - 6, y + 24, 9, 16, [255, 236, 200], 0.12);
  g.fillStyle = lg(g, 0, y, 0, 0, [0, 'rgba(0,0,0,0)', 0.75, 'rgba(0,0,0,0)', 1, 'rgba(30,16,6,.3)']); g.fillRect(x - rx - 6, y, 2 * rx + 12, -y);
  for (let i = 0; i < 4; i++) {
    const fx = x - rx + 6 + i * 8 + r() * 4;
    g.beginPath(); g.moveTo(fx, y + 6); g.quadraticCurveTo(fx + (r() - 0.5) * 8, y / 2, fx + (r() - 0.5) * 5, -2);
    g.lineWidth = 2.2; g.strokeStyle = 'rgba(40,24,8,.1)'; g.stroke();
  }
  g.restore();
  // rolled rim
  g.beginPath(); g.ellipse(x, y + 1.5, rx + 0.5, ry + 1.2, 0, 0.05, PI - 0.05);
  g.lineWidth = 4; g.strokeStyle = rgb(lt(col, 0.15)); g.stroke();
  g.beginPath(); g.ellipse(x, y + 0.4, rx + 0.3, ry + 0.4, 0, 0.1, PI - 0.1);
  g.lineWidth = 0.9; g.strokeStyle = 'rgba(255,240,206,.55)'; g.stroke();
  g.beginPath(); g.ellipse(x, y + 3.4, rx + 0.6, ry + 1.6, 0, 0.1, PI - 0.1);
  g.lineWidth = 0.8; g.strokeStyle = 'rgba(40,24,8,.3)'; g.stroke();
}

export function drawCleaner(ctx, { t = 0, run = 1 } = {}) {
  const L = levelOf(ctx, 4.5), rn = clamp(run, 0, 1), on = rn > 0.001;
  const at = kernelAtlas(L), a0 = ctx.globalAlpha;
  const ang = on ? t * 14 : 0;
  const sh = 2.2 * rn * Math.sin(ang), sx = CN.u[0] * sh, sy = CN.u[1] * sh;
  put(ctx, baked('clBack', L, -150, -230, 280, 236, paintCleanerBack));
  // stones and straw dropping through into the tray
  const st = STONE();
  for (let i = 0; i < 16; i++) {
    const h1 = hash2(i, 11), h2 = hash2(i, 12), h3 = hash2(i, 13);
    if (h3 > rn) continue;
    const P = 0.9 + h2 * 0.9, ph = frac(h1 + t / P);
    if (ph > 0.42) continue;
    const s = ph / 0.42, x = lerp(-44, 26, h1) + s * 3, ys = deckY(x) + CN.th, y = lerp(ys, -45, s * s);
    ctx.globalAlpha = a0 * Math.min(1, s * 8) * Math.min(1, (1 - s) * 10);
    if (i % 3 === 2) {
      const a = h2 * PI + s * 3;
      ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * 1.8, y - Math.sin(a) * 1.8); ctx.lineTo(x + Math.cos(a) * 1.8, y + Math.sin(a) * 1.8);
      ctx.lineWidth = 0.6; ctx.strokeStyle = '#d9bd7c'; ctx.stroke();
    } else dot(ctx, st, x, y, 0.8 + h2 * 0.6);
  }
  ctx.globalAlpha = a0;
  // spring strips holding the deck, and the rod from the eccentric
  for (const fx of [-56, 40]) {
    const xa = fx, ya = railY(fx), xb = fx + 4 + sx, yb = deckY(fx + 4) + CN.th + sy;
    seg2(ctx, xa, ya, xb, yb, 3, '#8c6a42');
    seg2(ctx, xa - 0.8, ya, xb - 0.8, yb, 0.8, 'rgba(255,232,190,.5)');
  }
  const pinX = CN_PUL.x + Math.cos(ang) * 3.5, pinY = CN_PUL.y + Math.sin(ang) * 3.5;
  seg2(ctx, pinX, pinY, 32 + sx, deckY(32) + CN.th + sy, 2.4, '#7b8282');
  seg2(ctx, pinX - 0.6, pinY, 31.4 + sx, deckY(32) + CN.th + sy, 0.7, 'rgba(255,255,250,.45)');
  // the shaking deck
  put(ctx, baked('clDeck', L, -92, -176, 206, 104, paintDeck), sx, sy);
  // wheat travelling down the sieve
  if (on) {
    const n = Math.round(46 * rn);
    for (let i = 0; i < n; i++) {
      const h1 = hash2(i, 21), h2 = hash2(i, 22), h3 = hash2(i, 23);
      const u = frac(h1 + t * (0.16 + 0.08 * h2)), v = 0.1 + 0.8 * h3;
      const x = lerp(CN.x0, CN.x1, u) + CN.ox * v + sx, y = lerp(CN.y0, CN.y1, u) + CN.oy * v + sy;
      ctx.globalAlpha = a0 * Math.min(1, u * 10, (1 - u) * 10);
      kern(ctx, at, x, y, h2 * 7 + u * 9, i % 4 === 0 ? 1 : 0, 0.95);
    }
    ctx.globalAlpha = a0;
    // the trickle from the hopper onto the deck
    for (let i = 0; i < 7; i++) {
      const u = frac(hash2(i, 31) + t * 2.4), x = -73 + (hash2(i, 32) - 0.5) * 4, y = lerp(-169, -154, u * u);
      kern(ctx, at, x + sx * u, y, hash2(i, 33) * 6 + u * 4, 0, 0.9);
    }
  }
  put(ctx, baked('clHopper', L, -112, -240, 80, 74, paintHopperC));
  // drive: motor pulley, belt, eccentric pulley
  belt(ctx, CN_MOT.x, CN_MOT.y, CN_MOT.pR, CN_PUL.x, CN_PUL.y, CN_PUL.R, 2.6, on ? t * 1.6 : 0);
  smallPulley(ctx, CN_MOT.x, CN_MOT.y, CN_MOT.pR, on ? ang * 2.4 : 0, on ? 34 * rn : 0);
  pulley(ctx, CN_PUL.x, CN_PUL.y, CN_PUL.R, ang, 4, on ? 14 * rn : 0);
  ctx.beginPath(); ctx.arc(pinX, pinY, 2.2, 0, TAU); ctx.fillStyle = '#5a5f60'; ctx.fill();
  // the sack: back of the mouth, the stream of clean wheat, then the front
  put(ctx, baked('clSack0', L, 78, -66, 42, 16, (g, l) => paintSackC(g, l, 0)));
  if (on) {
    const lx = CN_LIP[0] + sx, ly = CN_LIP[1] + sy, ey = CN_SACK.y + 1;
    ctx.globalAlpha = a0 * 0.55 * rn;
    ctx.fillStyle = lg(ctx, 0, ly, 0, ey, [0, 'rgba(206,156,76,.9)', 1, 'rgba(206,156,76,.4)']);
    ctx.beginPath(); ctx.moveTo(lx - 2.2, ly); ctx.quadraticCurveTo(lx + 1, ly + 10, lx - 0.4, ey); ctx.lineTo(lx + 3.6, ey); ctx.quadraticCurveTo(lx + 4.6, ly + 10, lx + 2.2, ly); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = a0;
    const n = Math.round(22 * rn);
    for (let i = 0; i < n; i++) {
      const h1 = hash2(i, 41), h2 = hash2(i, 42), u = frac(h1 + t * 2.1);
      const y = lerp(ly, ey, 0.3 * u + 0.7 * u * u), x = lx + 1 + (h2 - 0.5) * 4 * (0.4 + u) + u * 1.5;
      kern(ctx, at, x, y, h2 * 9 + u * 6, i % 5 === 0 ? 1 : 0, 0.92);
    }
  }
  put(ctx, baked('clSack1', L, 76, -64, 46, 70, (g, l) => paintSackC(g, l, 1)));
  // the blower puffs chaff and dust out to the left
  if (on) {
    const d = DUST();
    for (let i = 0; i < 7; i++) {
      const h1 = hash2(i, 51), h2 = hash2(i, 52), u = frac(h1 + t * (0.42 + h2 * 0.2));
      const x = -143 - 30 * u - h2 * 4, y = -119 - 12 * u + Math.sin(t * 1.7 + i) * 2 * u;
      ctx.globalAlpha = a0 * 0.42 * rn * Math.pow(Math.sin(PI * Math.min(1, u * 1.1)), 0.9);
      dot(ctx, d, x, y, 2.5 + 12 * u);
    }
    ctx.globalAlpha = a0;
  }
}

/* ================================================================== CHAKKI */
const CK = {
  xc: -4, D: [0.1, -0.34], ky: 0.33,
  tunR: 72, tunBot: -138, tunTop: -166,
  stR: 60, stTop: -180,
  pul: { x: -4, y: -74, R: 30 },
  mot: { x: 86, y: -29, R: 18, len: 46, D: [0.36, -0.26], pR: 10 },
  bin: { x: -92, y: -42, rx: 30, ry: 9, rb: 26 },
  mouth: [-90, -95],
  shoeLip: [0, -196],
};
function bandPath(g, cx, y0, y1, R, ry) {
  g.beginPath();
  g.moveTo(cx - R, y0); g.lineTo(cx - R, y1);
  g.ellipse(cx, y1, R, ry, 0, PI, 0, true);
  g.lineTo(cx + R, y0);
  g.ellipse(cx, y0, R, ry, 0, 0, PI, false);
  g.closePath();
}
function paintStoneFace(g, L) {
  const R = CK.stR, q = rng(515);
  g.save(); g.beginPath(); g.arc(0, 0, R, 0, TAU); g.clip();
  g.fillStyle = rg(g, 0, 0, R * 0.1, 0, 0, R, [0, '#aaa296', 0.7, '#9b9488', 1, '#867f74']);
  g.fillRect(-R, -R, 2 * R, 2 * R);
  for (let i = 0; i < 10; i++) {
    const a = q() * TAU, rr = q() * R * 0.8;
    softEllipse(g, Math.cos(a) * rr, Math.sin(a) * rr, 10 + q() * 18, 8 + q() * 14, i % 2 ? [70, 62, 54] : [232, 222, 204], 0.16);
  }
  const n = Math.round(R * R * 0.9);
  for (let i = 0; i < n; i++) {
    const a = q() * TAU, rr = R * Math.sqrt(q()), x = Math.cos(a) * rr, y = Math.sin(a) * rr, t = q(), z = 0.3 + q() * q() * 1.1;
    g.fillStyle = t < 0.5 ? rgb([44, 40, 36], 0.16 + q() * 0.3) : t < 0.92 ? rgb([238, 231, 218], 0.18 + q() * 0.3) : t < 0.97 ? 'rgba(124,84,58,.3)' : 'rgba(255,255,255,.75)';
    g.fillRect(x, y, z, z * (0.6 + q() * 0.7));
  }
  // harp-dressed furrows, so the turning is easy to follow
  g.lineCap = 'round';
  for (let s = 0; s < 6; s++) {
    const a0 = (s * TAU) / 6, dx = Math.cos(a0), dy = Math.sin(a0), nx = -dy, ny = dx;
    for (let k = 0; k < 3; k++) {
      const off = 8 + k * 7.5, l0 = 15 + k * 3, l1 = Math.sqrt(Math.max(0, (R - 5) ** 2 - off * off));
      const xa = nx * off + dx * l0, ya = ny * off + dy * l0, xb = nx * off + dx * l1, yb = ny * off + dy * l1;
      seg2(g, xa, ya, xb, yb, k === 0 ? 3 : 2.2, 'rgba(40,34,30,.38)');
      seg2(g, xa + nx * 1.4, ya + ny * 1.4, xb + nx * 1.4, yb + ny * 1.4, 0.8, 'rgba(244,238,226,.32)');
    }
  }
  // pecked rings
  for (let rr = 22; rr < R - 8; rr += 9) {
    const cnt = Math.floor((TAU * rr) / 5), off = q() * TAU;
    for (let i = 0; i < cnt; i++) {
      if (q() < 0.2) continue;
      const a = off + (i / cnt) * TAU, x = Math.cos(a) * rr, y = Math.sin(a) * rr, d = a + PI / 2 + 0.9;
      seg2(g, x, y, x + Math.cos(d) * 2, y + Math.sin(d) * 2, 0.7, rgb([38, 32, 28], 0.18 + q() * 0.18));
    }
  }
  // flour that has crept out over the stone
  softEllipse(g, 0, 0, 26, 26, [250, 246, 236], 0.35);
  g.beginPath(); g.arc(0, 0, R - 6, 0, TAU); g.lineWidth = 4; g.strokeStyle = 'rgba(250,246,236,.16)'; g.stroke();
  // iron hoop round the edge, with bolts
  g.beginPath(); g.arc(0, 0, R - 2, 0, TAU); g.lineWidth = 4.4; g.strokeStyle = '#4c4844'; g.stroke();
  g.beginPath(); g.arc(0, 0, R - 0.6, 0, TAU); g.lineWidth = 1; g.strokeStyle = 'rgba(200,196,188,.5)'; g.stroke();
  for (let i = 0; i < 16; i++) {
    const a = (i * TAU) / 16;
    g.beginPath(); g.arc(Math.cos(a) * (R - 2.2), Math.sin(a) * (R - 2.2), 1.3, 0, TAU); g.fillStyle = '#8f8a82'; g.fill();
  }
  // lifting holes
  for (const a of [0.7, 0.7 + PI]) {
    g.beginPath(); g.arc(Math.cos(a) * R * 0.62, Math.sin(a) * R * 0.62, 2.6, 0, TAU); g.fillStyle = '#2e2924'; g.fill();
    g.beginPath(); g.arc(Math.cos(a) * R * 0.62 - 0.6, Math.sin(a) * R * 0.62 - 0.6, 2.6, PI, PI * 1.6); g.lineWidth = 0.6; g.strokeStyle = 'rgba(240,236,226,.5)'; g.stroke();
  }
  // the eye, its iron bridge and the wheat going down
  const E = 11;
  softEllipse(g, 0, 0, E + 7, E + 7, [40, 30, 22], 0.35);
  g.beginPath(); g.arc(0, 0, E, 0, TAU); g.fillStyle = rg(g, 0, 0, 2, 0, 0, E, [0, '#2a1d12', 1, '#120b06']); g.fill();
  for (let i = 0; i < 14; i++) {
    const a = q() * TAU, rr = 3 + q() * (E - 5);
    g.save(); g.translate(Math.cos(a) * rr, Math.sin(a) * rr); g.rotate(q() * PI); g.globalAlpha = 0.7 + q() * 0.3; paintKernel(g, 3.4, 0); g.restore();
  }
  g.globalAlpha = 1;
  g.fillStyle = lg(g, 0, -2.6, 0, 2.6, [0, '#6e6862', 1, '#36322e']); g.fillRect(-E - 4, -2.6, 2 * E + 8, 5.2);
  g.fillStyle = 'rgba(220,214,204,.45)'; g.fillRect(-E - 4, -2.6, 2 * E + 8, 0.7);
  for (const x of [-E - 1.5, E + 1.5]) { g.beginPath(); g.arc(x, 0, 1.4, 0, TAU); g.fillStyle = '#9a958d'; g.fill(); }
  g.restore();
}
function paintChakkiBack(g, L) {
  const { xc, D, ky, tunR, tunBot, tunTop } = CK, col = MC.green, r = rng(606);
  softEllipse(g, 4, -6, 132, 20, PAL.shadow, 0.42);
  softEllipse(g, -2, -3, 100, 9, PAL.shadow, 0.4);
  // stand: back legs, then the frame and front legs
  const dx = D[0] * 100, dy = D[1] * 100;
  bar(g, -70 + dx, -120 + dy, dy, 9, dk(col, 0.62));
  bar(g, 49 + dx, -120 + dy, dy, 9, dk(col, 0.62));
  poly(g, [58, -30, 58 + dx, -30 + dy, 58 + dx, -25 + dy, 58, -25]); g.fillStyle = rgb(dk(col, 0.55)); g.fill();
  poly(g, [58, -110, 58 + dx, -110 + dy, 58 + dx * 0.25, -30 + dy * 0.25, 58, -36]); g.fillStyle = rgb(dk(col, 0.5)); g.fill();
  // the bevel gearbox under the stones
  obox(g, -28, -112, 46, 30, 30, D, [70, 74, 72]);
  for (let i = 0; i < 4; i++) seg2(g, -24 + i * 12, -110, -24 + i * 12, -84, 1, 'rgba(255,255,250,.12)');
  // top frame and front legs
  obox(g, -72, -122, 132, 11, 100, D, col);
  bar(g, -72, -111, 0, 9, col);
  bar(g, 51, -111, 0, 9, col);
  obox(g, -72, -34, 132, 6, 0, D, dk(col, 0.92));
  poly(g, [60, -34, 60 + dx, -34 + dy, 60 + dx, -29 + dy, 60, -28]); g.fillStyle = rgb(dk(col, 0.5)); g.fill();
  for (const fx of [-72, 51]) { g.fillStyle = rgb(dk(col, 0.55)); g.fillRect(fx - 2, -3, 13, 3); }
  // bearing block for the pulley shaft
  obox(g, CK.pul.x - 9, -96, 18, 10, 14, D, [74, 78, 76]);
  // the tun: the steel casing round the stones
  const ry = tunR * ky, tc = [92, 112, 98];
  softEllipse(g, xc + 6, tunBot + 4, tunR + 10, ry + 4, PAL.shadow, 0.45);
  bandPath(g, xc, tunTop, tunBot, tunR, ry);
  g.fillStyle = lg(g, xc - tunR, 0, xc + tunR, 0, [0, rgb(dk(tc, 0.7)), 0.12, rgb(lt(tc, 0.18)), 0.32, rgb(lt(tc, 0.3)), 0.6, rgb(tc), 0.86, rgb(dk(tc, 0.6)), 1, rgb(dk(tc, 0.42))]);
  g.fill();
  g.save(); g.clip();
  tex(g, grainTile(), 1 / L, 0.4, xc - tunR, tunTop - ry, 2 * tunR, 70);
  // a rolled bead and flanged seams with bolts
  g.beginPath(); g.ellipse(xc, tunBot - 9, tunR, ry, 0, 0.02, PI - 0.02); g.lineWidth = 1.4; g.strokeStyle = 'rgba(255,255,250,.3)'; g.stroke();
  g.beginPath(); g.ellipse(xc, tunBot - 7.8, tunR, ry, 0, 0.02, PI - 0.02); g.lineWidth = 1; g.strokeStyle = 'rgba(10,20,14,.28)'; g.stroke();
  for (const a of [0.35, 1.25, 2.3, 2.85]) {
    const x = xc + tunR * Math.cos(a), y = tunTop + ry * Math.sin(a), sc = Math.sin(a);
    g.fillStyle = rgb(dk(tc, 0.62)); g.fillRect(x - 1.6 * sc, y, 3.2 * sc, tunBot - tunTop);
    g.fillStyle = 'rgba(255,255,250,.25)'; g.fillRect(x - 1.6 * sc, y, 0.7 * sc, tunBot - tunTop);
    for (const by of [5, 14, 23]) { g.beginPath(); g.ellipse(x, y + by, 1.1 * sc, 1.1, 0, 0, TAU); g.fillStyle = '#c6c9c2'; g.fill(); }
  }
  // flour dust settled on the casing: fine powder near the top edge, a few thin dribbles
  for (let i = 0; i < 26; i++) {
    const a = 0.12 + r() * 2.9, sc = Math.sin(a), x = xc + tunR * Math.cos(a), y = tunTop + ry * sc, len = 4 + r() * 14, w = (0.8 + r() * 2.2) * sc;
    g.fillStyle = lg(g, 0, y, 0, y + len, [0, `rgba(250,246,236,${0.18 + r() * 0.2})`, 1, 'rgba(250,246,236,0)']);
    g.fillRect(x - w / 2, y, w, len);
  }
  g.fillStyle = lg(g, 0, tunTop, 0, tunTop + 30, [0, 'rgba(250,246,236,.16)', 0.4, 'rgba(250,246,236,0)', 1, 'rgba(250,246,236,0)']);
  g.fillRect(xc - tunR, tunTop, 2 * tunR, 60);
  for (let i = 0; i < 260; i++) {
    const a = r() * PI, x = xc + tunR * Math.cos(a) * Math.sqrt(r()), y = tunTop + ry * Math.sin(a) + r() * 26;
    g.fillStyle = `rgba(252,249,240,${0.15 + r() * 0.3})`; g.fillRect(x, y, 0.5, 0.5);
  }
  g.restore();
  // the flat lid ring of the casing, dusted with flour
  g.beginPath(); g.ellipse(xc, tunTop, tunR, ry, 0, 0, TAU);
  g.fillStyle = lg(g, xc - tunR, tunTop - ry, xc + tunR, tunTop + ry, [0, '#b8beb9', 0.5, '#98a09a', 1, '#6e7570']); g.fill();
  g.save(); g.clip();
  tex(g, grainTile(), 1 / L, 0.4, xc - tunR, tunTop - ry, 2 * tunR, 2 * ry);
  g.beginPath(); g.ellipse(xc, tunTop, CK.stR + 3, (CK.stR + 3) * ky, 0, 0, TAU); g.lineWidth = 5; g.strokeStyle = 'rgba(250,247,238,.4)'; g.stroke();
  g.beginPath(); g.ellipse(xc, tunTop, CK.stR + 6, (CK.stR + 6) * ky, 0, 0, TAU); g.lineWidth = 4; g.strokeStyle = 'rgba(250,247,238,.16)'; g.stroke();
  for (let i = 0; i < 500; i++) {
    const a = r() * TAU, rr = lerp(CK.stR, tunR, Math.pow(r(), 1.6));
    g.fillStyle = `rgba(252,249,240,${0.2 + r() * 0.4})`;
    g.fillRect(xc + Math.cos(a) * rr, tunTop + Math.sin(a) * rr * ky, 0.4 + r() * 0.6, 0.4 + r() * 0.4);
  }
  g.restore();
  g.beginPath(); g.ellipse(xc, tunTop, tunR - 0.6, ry - 0.3, 0, 0.1, PI - 0.1); g.lineWidth = 1.2; g.strokeStyle = 'rgba(255,255,250,.7)'; g.stroke();
  g.beginPath(); g.ellipse(xc, tunTop, tunR - 0.6, ry - 0.3, 0, PI + 0.3, TAU - 0.3); g.lineWidth = 0.8; g.strokeStyle = 'rgba(30,30,28,.3)'; g.stroke();
  // posts that carry the hopper, standing on the back of the lid
  for (const [px, tx] of [[xc - 52, -44], [xc + 50, 36]]) {
    const py = tunTop - ry * 0.68;
    poly(g, [px - 2.5, py, px + 2.5, py, tx + 2.5, -232, tx - 2.5, -232]);
    g.fillStyle = lg(g, px - 3, 0, px + 3, 0, [0, rgb(lt(col, 0.3)), 1, rgb(dk(col, 0.6))]); g.fill();
    softEllipse(g, px + 2, py + 1, 5, 2, PAL.shadow, 0.4);
  }
  // the flour spout, out of the front-left of the casing
  {
    const ax = xc - 46, ay = -142, bx = CK.mouth[0], by = CK.mouth[1], w = 7;
    const dx2 = bx - ax, dy2 = by - ay, l = Math.hypot(dx2, dy2), nx = -dy2 / l, ny = dx2 / l;
    poly(g, [ax + nx * w, ay + ny * w, bx + nx * w, by + ny * w, bx - nx * w, by - ny * w, ax - nx * w, ay - ny * w]);
    g.fillStyle = lg(g, ax - nx * w, ay - ny * w, ax + nx * w, ay + ny * w, [0, rgb(lt(tc, 0.3)), 0.5, rgb(tc), 1, rgb(dk(tc, 0.55))]); g.fill();
    seg2(g, ax - nx * w, ay - ny * w, bx - nx * w, by - ny * w, 0.9, 'rgba(255,255,250,.5)');
    softEllipse(g, ax - 2, ay + 2, 9, 7, [252, 249, 240], 0.3);
    g.beginPath(); g.ellipse(bx, by + 0.5, 7.4, 2.8, -0.15, 0, TAU); g.fillStyle = '#2a2722'; g.fill();
    g.beginPath(); g.ellipse(bx, by + 0.5, 7.4, 2.8, -0.15, 0, PI); g.lineWidth = 1; g.strokeStyle = 'rgba(255,255,250,.5)'; g.stroke();
    softEllipse(g, bx, by + 1, 6, 2.2, [252, 249, 240], 0.55);
  }
  // the motor and its base
  paintMotor(g, CK.mot.x, CK.mot.y, CK.mot.R, CK.mot.len, CK.mot.D, MC.motor);
  // its cable, looping away across the floor
  const mt = CK.mot;
  g.beginPath(); g.moveTo(mt.x + 14, mt.y - 24); g.bezierCurveTo(mt.x + 34, mt.y - 30, mt.x + 40, mt.y + 6, mt.x + 30, mt.y + 26);
  g.lineWidth = 2.2; g.strokeStyle = '#2a2826'; g.stroke();
  g.lineWidth = 0.6; g.strokeStyle = 'rgba(200,196,186,.3)'; g.stroke();
  // inside of the flour bin
  const b = CK.bin;
  g.beginPath(); g.ellipse(b.x, b.y, b.rx, b.ry, 0, 0, TAU);
  g.fillStyle = lg(g, 0, b.y - b.ry, 0, b.y + b.ry, [0, '#8e9592', 0.4, '#5f6663', 1, '#3a3f3d']); g.fill();
  g.beginPath(); g.ellipse(b.x, b.y, b.rx - 1, b.ry - 0.5, 0, PI + 0.2, TAU - 0.2); g.lineWidth = 1; g.strokeStyle = 'rgba(240,244,240,.6)'; g.stroke();
}
function paintBinFront(g, L) {
  const b = CK.bin, r = rng(707);
  softEllipse(g, b.x + 6, -2, b.rx + 8, 6, PAL.shadow, 0.55);
  g.beginPath();
  g.moveTo(b.x - b.rx, b.y);
  g.lineTo(b.x - b.rb, -2);
  g.ellipse(b.x, -2, b.rb, b.ry * 0.86, 0, PI, 0, true);
  g.lineTo(b.x + b.rx, b.y);
  g.ellipse(b.x, b.y, b.rx, b.ry, 0, 0, PI, false);
  g.closePath();
  g.fillStyle = lg(g, b.x - b.rx, 0, b.x + b.rx, 0, [0, '#7e8582', 0.12, '#d9dfdb', 0.3, '#eef2ee', 0.55, '#a9b0ac', 0.85, '#6a716e', 1, '#4a504d']);
  g.fill();
  g.save(); g.clip();
  tex(g, grainTile(), 1 / L, 0.3, b.x - b.rx, b.y, 2 * b.rx, 50);
  for (let i = 0; i < 10; i++) {
    const x = b.x - b.rx + 3 + r() * (2 * b.rx - 6), y = b.y + 2, len = 5 + r() * 16, w = 0.8 + r() * 1.8;
    g.fillStyle = lg(g, 0, y, 0, y + len, [0, `rgba(252,249,240,${0.2 + r() * 0.25})`, 1, 'rgba(252,249,240,0)']);
    g.fillRect(x, y, w, len);
  }
  g.fillStyle = lg(g, 0, -14, 0, 0, [0, 'rgba(0,0,0,0)', 1, 'rgba(20,16,10,.3)']); g.fillRect(b.x - b.rx, -14, 2 * b.rx, 14);
  g.restore();
  g.beginPath(); g.ellipse(b.x, b.y + 0.6, b.rx + 0.4, b.ry + 0.4, 0, 0.04, PI - 0.04); g.lineWidth = 2.4; g.strokeStyle = '#d0d6d2'; g.stroke();
  g.beginPath(); g.ellipse(b.x, b.y, b.rx + 0.4, b.ry + 0.2, 0, 0.3, PI - 0.6); g.lineWidth = 0.8; g.strokeStyle = 'rgba(255,255,255,.85)'; g.stroke();
  for (let i = 0; i < 120; i++) {
    const a = 0.1 + r() * 2.9;
    g.fillStyle = `rgba(252,249,240,${0.3 + r() * 0.5})`;
    g.fillRect(b.x + Math.cos(a) * (b.rx + 0.4), b.y + Math.sin(a) * (b.ry + 0.4) - 0.5 + r() * 1.6, 0.5 + r() * 0.8, 0.5);
  }
}
function paintHopperK(g, L) {
  const col = [150, 158, 160], D = CK.D, r = rng(808);
  const tA = [-46, -236], tB = [38, -236], bA = [-12, -208], bB = [4, -208], ox = D[0] * 36, oy = D[1] * 36;
  // cross bar between the posts, behind
  obox(g, -48, -234, 90, 3.6, 4, D, dk(MC.green, 0.8));
  poly(g, [tB[0], tB[1], tB[0] + ox, tB[1] + oy, bB[0] + ox * 0.3, bB[1] + oy * 0.3, bB[0], bB[1]]);
  g.fillStyle = rgb(dk(col, 0.55)); g.fill();
  wheatHeap(g, r, tA, tB, ox, oy, 11, 520);
  poly(g, [tA[0], tA[1], tB[0], tB[1], bB[0], bB[1], bA[0], bA[1]]);
  g.fillStyle = lg(g, tA[0], tA[1], tB[0], bB[1], [0, '#e6ebe8', 0.25, '#c4cac7', 0.6, '#98a09d', 1, '#5f6664']); g.fill();
  g.save(); g.clip(); tex(g, grainTile(), 1 / L, 0.3, tA[0], tA[1], 90, 30);
  seg2(g, -30, -226, 22, -226, 0.6, 'rgba(255,255,250,.4)'); seg2(g, -30, -225.4, 22, -225.4, 0.6, 'rgba(20,20,18,.25)');
  g.restore();
  seg2(g, tA[0], tA[1] + 0.6, tB[0], tB[1] + 0.6, 1.6, 'rgba(255,255,252,.75)');
  // throat, the shaking feed shoe and the rod that knocks it
  obox(g, -11, -208, 14, 5, 5, D, dk(col, 0.8));
  g.fillStyle = '#9ea5a3'; g.fillRect(3, -206, 7, 1.6);
}
function paintShoe(g) {
  // a small tilted steel trough from the throat towards the eye, a little wheat in it
  poly(g, [-11, -204, 3, -197.5, 3, -194.5, -11, -200.5]);
  g.fillStyle = lg(g, 0, -204, 0, -194, [0, '#c9cfcc', 1, '#6f7673']); g.fill();
  poly(g, [-11, -204, 3, -197.5, 4.2, -199.4, -9.8, -206]); g.fillStyle = '#4f4a42'; g.fill();
  const r = rng(12);
  for (let i = 0; i < 7; i++) {
    const u = r(); g.save(); g.translate(lerp(-9.5, 2.5, u), lerp(-204.4, -198.4, u) - r() * 0.6); g.rotate(r() * PI); paintKernel(g, 2.5, i % 3 ? 0 : 1); g.restore();
  }
  seg2(g, -11, -204, 3, -197.5, 0.6, 'rgba(255,255,250,.6)');
}
// a soft cone of light computed per pixel (canvas gradients dither visibly once the sprite is enlarged)
// C: a/b = narrow/wide end centres, w0/w1 = half widths there, a = peak alpha, col, fin/fout = where the
// fade-in ends and the fade-out starts (fractions of the length), box = [x, y, w, h], S = px per unit,
// floor = optional y below which the light dies away (so a headlight does not shine into the road)
function coneSprite(id, C) {
  return memo(id, () => {
    const [x0, y0, w, h] = C.box, S = C.S || 1, c = cv(Math.ceil(w * S), Math.ceil(h * S)), g = c.getContext('2d');
    const im = g.createImageData(c.width, c.height), d = im.data, [cr, cg, cb] = C.col;
    const dx = C.bx - C.ax, dy = C.by - C.ay, l2 = dx * dx + dy * dy, l = Math.sqrt(l2);
    for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) {
      const x = x0 + (i + 0.5) / S, y = y0 + (j + 0.5) / S;
      const u = ((x - C.ax) * dx + (y - C.ay) * dy) / l2;
      if (u <= 0 || u >= 1) continue;
      const dist = Math.abs((x - C.ax) * -dy + (y - C.ay) * dx) / l, hw = lerp(C.w0, C.w1, u);
      if (dist >= hw) continue;
      const cross = 1 - ss(dist / hw);
      let a = C.a * cross * cross * ss(u / C.fin) * (1 - ss((u - C.fout) / (1 - C.fout)));
      if (C.floor !== undefined && y > C.floor) a *= clamp(1 - (y - C.floor) / 7, 0, 1);
      if (a <= 0.002) continue;
      const o = (j * c.width + i) * 4;
      d[o] = cr; d[o + 1] = cg; d[o + 2] = cb; d[o + 3] = Math.round(a * 255);
    }
    g.putImageData(im, 0, 0);
    return { c, x: x0, y: y0, w, h, pw: c.width, ph: c.height };
  });
}
// the shaft of daylight from the high window, upper left, across the chakki
const BEAM = { ax: -150, ay: -300, bx: 96, by: -40, w0: 34, w1: 84, a: 0.26, col: [255, 246, 222], fin: 0.18, fout: 0.35, box: [-200, -330, 400, 360] };
const beamSprite = () => coneSprite('beam', BEAM);
// the shop lamps over the sign board (x relative to the lamp)
const LAMPCONE = { ax: 0, ay: -283, bx: 0, by: -212, w0: 7, w1: 92, a: 0.62, col: [255, 222, 160], fin: 0.04, fout: 0.05, box: [-94, -284, 188, 74], S: 2 };
// the truck's headlight
const HEADCONE = { ax: 165, ay: -58, bx: 330, by: -42, w0: 4, w1: 58, a: 0.62, col: [255, 234, 186], fin: 0.03, fout: 0.08, box: [163, -106, 170, 116], S: 2, floor: 0 };
const beamAt = (x, y) => {  // 0..1, how much of the beam is at (x, y)
  const ax = -150, ay = -300, bx = 96, by = -40, dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy);
  const u = ((x - ax) * dx + (y - ay) * dy) / (l * l), d = Math.abs((x - ax) * -dy + (y - ay) * dx) / l;
  return clamp(1 - d / (40 + 30 * u), 0, 1) * clamp((1 - u) * 3, 0, 1);
};

export function drawChakki(ctx, { t = 0, run = 1, flour = 0.5 } = {}) {
  const L = levelOf(ctx, 4.5), rn = clamp(run, 0, 1), on = rn > 0.001, fl = clamp(flour, 0, 1);
  const a0 = ctx.globalAlpha, at = kernelAtlas(L);
  const { xc, ky, stR, stTop, tunTop } = CK, sry = stR * ky;
  const aStone = on ? t * 2.3 : 0.6, aPul = on ? t * 4.6 : 0.3;
  put(ctx, baked('ckBack', L, -150, -240, 290, 248, paintChakkiBack));
  // the runner stone: its side, banded with an iron hoop whose bolts travel round, then its turning face
  {
    const g = ctx, y0 = stTop, y1 = tunTop + 0.5;
    bandPath(g, xc, y0, y1, stR, sry);
    g.fillStyle = lg(g, xc - stR, 0, xc + stR, 0, [0, '#5e5850', 0.12, '#a39b8f', 0.3, '#b6aea2', 0.6, '#8c857a', 0.86, '#57524b', 1, '#3b3733']);
    g.fill();
    g.save(); g.clip();
    const hy = y0 + 4;
    g.beginPath(); g.ellipse(xc, hy, stR, sry, 0, 0, PI); g.ellipse(xc, hy + 6, stR, sry, 0, PI, 0, true); g.closePath();
    g.fillStyle = lg(g, xc - stR, 0, xc + stR, 0, [0, '#3c3834', 0.25, '#6d6760', 0.6, '#4a4540', 1, '#26231f']); g.fill();
    for (let i = 0; i < 16; i++) {
      const th = aStone + (i * TAU) / 16, s = Math.sin(th);
      if (s < 0.05) continue;
      const x = xc + stR * Math.cos(th), y = hy + 3 + sry * s, w = 1.5 * Math.sqrt(s);
      g.beginPath(); g.ellipse(x, y, w, 1.4, 0, 0, TAU); g.fillStyle = '#a19c94'; g.fill();
      g.beginPath(); g.ellipse(x - w * 0.3, y - 0.4, w * 0.45, 0.5, 0, 0, TAU); g.fillStyle = 'rgba(255,255,250,.6)'; g.fill();
    }
    {  // the hoop's joint plate, the easiest mark to follow
      const th = aStone + 0.9, s = Math.sin(th);
      if (s > 0.05) {
        const x = xc + stR * Math.cos(th), y = hy + 3 + sry * s;
        g.fillStyle = 'rgba(30,28,24,.7)'; g.fillRect(x - 4 * s, y - 3.4, 8 * s, 6.8);
        g.fillStyle = 'rgba(200,196,188,.4)'; g.fillRect(x - 4 * s, y - 3.4, 8 * s, 0.7);
      }
    }
    for (let i = 0; i < 22; i++) {
      const th = aStone + hash2(i, 61) * TAU, s = Math.sin(th);
      if (s < 0.05) continue;
      const x = xc + stR * Math.cos(th), y = y0 + 11 + sry * s + hash2(i, 62) * 2;
      g.beginPath(); g.ellipse(x, y, 0.9 * s + 0.2, 0.6, 0, 0, TAU);
      g.fillStyle = hash2(i, 63) < 0.5 ? 'rgba(240,234,222,.3)' : 'rgba(40,36,32,.3)'; g.fill();
    }
    g.fillStyle = lg(g, 0, y1 + sry - 4, 0, y1 + sry, [0, 'rgba(250,246,236,0)', 1, 'rgba(250,246,236,.5)']);
    g.fillRect(xc - stR, y1 + sry - 4, 2 * stR, 5);
    g.restore();
    const face = baked('ckFace', L, -stR, -stR, 2 * stR, 2 * stR, paintStoneFace);
    g.save(); g.translate(xc, y0); g.scale(1, ky); g.rotate(aStone);
    g.drawImage(face.c, 0, 0, face.pw, face.ph, -stR, -stR, 2 * stR, 2 * stR);
    g.restore();
    g.beginPath(); g.ellipse(xc, y0, stR, sry, 0, 0, TAU);
    g.fillStyle = lg(g, xc - stR * 0.8, y0 - sry, xc + stR * 0.7, y0 + sry, [0, 'rgba(255,240,210,.26)', 0.45, 'rgba(255,240,210,.03)', 1, 'rgba(30,18,8,.3)']);
    g.fill();
    g.beginPath(); g.ellipse(xc, y0, stR - 0.5, sry - 0.2, 0, 0.1, PI - 0.1); g.lineWidth = 0.9; g.strokeStyle = 'rgba(255,252,240,.45)'; g.stroke();
    softEllipse(g, xc + 24, y0 - 7, 30, 7, [40, 26, 12], 0.2);  // the hopper's shadow falls on the stone
  }
  // hopper above, its shoe, and wheat trickling into the eye
  put(ctx, baked('ckHopper', L, -52, -268, 100, 66, paintHopperK));
  {
    const jig = on ? Math.sin(t * 31) * 0.6 * rn : 0;
    const s = baked('ckShoe', L, -13, -208, 19, 16, paintShoe);
    ctx.save(); ctx.translate(jig, 0); put(ctx, s); ctx.restore();
    seg2(ctx, xc + 3, stTop - 1, 1 + jig, -197, 1, '#6b6c68');
    if (on) {
      const n = Math.round(9 * rn);
      for (let i = 0; i < n; i++) {
        const u = frac(hash2(i, 71) + t * 2.8), x = lerp(CK.shoeLip[0] + jig, xc + (hash2(i, 72) - 0.5) * 6, u), y = lerp(CK.shoeLip[1], stTop - 0.5, u * u);
        ctx.globalAlpha = a0 * Math.min(1, (1 - u) * 8);
        kern(ctx, at, x, y, hash2(i, 73) * 6 + u * 5, i % 3 === 0 ? 1 : 0, 0.9);
      }
      ctx.globalAlpha = a0;
    }
  }
  // flour heap growing in the bin, the falling stream, then the bin's front wall
  const b = CK.bin, yl = lerp(-6, -37, fl), hm = 4 + 11 * fl, apex = yl - hm;
  {
    const g = ctx, x = b.x, w = b.rx - 3;
    g.beginPath();
    g.moveTo(x - w, yl);
    g.bezierCurveTo(x - w * 0.6, yl - hm * 0.35, x - w * 0.3, apex, x, apex);
    g.bezierCurveTo(x + w * 0.3, apex, x + w * 0.6, yl - hm * 0.35, x + w, yl);
    g.ellipse(x, yl, w, b.ry - 1, 0, 0, PI, false);
    g.closePath();
    g.fillStyle = rg(g, x - w * 0.35, apex + hm * 0.2, 1, x, yl, w * 1.1, [0, '#fffdf6', 0.5, '#f3ecdc', 0.85, '#ddd2bb', 1, '#c8bca3']);
    g.fill();
    softEllipse(g, x + w * 0.45, yl - hm * 0.2, w * 0.5, hm * 0.5 + 2, [120, 100, 70], 0.12);
    if (on) {
      g.beginPath(); g.ellipse(x, apex + 1.2, 4.2, 1.5, 0, 0, TAU); g.fillStyle = 'rgba(190,176,150,.5)'; g.fill();
    }
  }
  if (on) {
    const g = ctx, mx = CK.mouth[0], my = CK.mouth[1] + 1.5, ey = Math.max(apex + 1, b.y - 6), sw = 1.6 + 2 * rn;
    const wob = Math.sin(t * 9) * 0.5;
    g.globalAlpha = a0 * (0.4 + 0.5 * rn);
    g.beginPath();
    g.moveTo(mx - sw, my);
    g.quadraticCurveTo(mx - sw * 0.8 + wob, (my + ey) / 2, mx - sw * 1.5, ey);
    g.lineTo(mx + sw * 1.5, ey);
    g.quadraticCurveTo(mx + sw * 0.8 + wob, (my + ey) / 2, mx + sw, my);
    g.closePath();
    g.fillStyle = lg(g, mx - sw * 1.5, 0, mx + sw * 1.5, 0, [0, 'rgba(244,238,222,.2)', 0.35, 'rgba(255,253,246,.95)', 0.7, 'rgba(236,228,210,.8)', 1, 'rgba(220,210,190,.2)']);
    g.fill();
    g.globalAlpha = a0;
    const f = FLOUR(), n = Math.round(26 * rn);
    for (let i = 0; i < n; i++) {
      const h1 = hash2(i, 81), h2 = hash2(i, 82), u = frac(h1 + t * (1.3 + h2 * 0.5));
      const y = lerp(my, ey, u * u * 0.6 + u * 0.4), x = mx + (h2 - 0.5) * (2 + 7 * u) + Math.sin(t * 3 + i) * 0.6 * u;
      g.globalAlpha = a0 * 0.75 * Math.min(1, (1 - u) * 5);
      dot(g, f, x, y, 0.6 + h2 * 0.7);
    }
    g.globalAlpha = a0;
  }
  put(ctx, baked('ckBin', L, b.x - b.rx - 4, b.y - b.ry - 4, 2 * b.rx + 18, -b.y + b.ry + 8, paintBinFront));
  if (on) {
    const g = ctx, d = FLOUR(), my = Math.max(apex, b.y - 6);
    for (let i = 0; i < 6; i++) {
      const h1 = hash2(i, 91), h2 = hash2(i, 92), u = frac(h1 + t * (0.32 + h2 * 0.2));
      const x = b.x + (h2 - 0.5) * 30 * u + (h2 - 0.5) * 6, y = my - 2 - 22 * u;
      g.globalAlpha = a0 * 0.28 * rn * Math.sin(PI * u);
      dot(g, d, x, y, 3 + 11 * u);
    }
    g.globalAlpha = a0;
  }
  // drive: big pulley, V-belt, motor pulley
  belt(ctx, CK.pul.x, CK.pul.y, CK.pul.R, CK.mot.x, CK.mot.y, CK.mot.pR, 4.6, on ? t * 0.9 : 0);
  pulley(ctx, CK.pul.x, CK.pul.y, CK.pul.R, aPul, 6, on ? 4.6 * rn : 0);
  smallPulley(ctx, CK.mot.x, CK.mot.y, CK.mot.pR, on ? aPul * 3 : 0.4, on ? 14 * rn : 0);
  // daylight and floating flour dust
  put(ctx, beamSprite());
  {
    const g = ctx, d = GLOW(), n = 44;
    for (let i = 0; i < n; i++) {
      const h1 = hash2(i, 101), h2 = hash2(i, 102), h3 = hash2(i, 103);
      const x = -130 + frac(h1 + t * (0.006 + 0.012 * h3)) * 250 + Math.sin(t * (0.3 + h3 * 0.5) + i) * 5;
      const y = -280 + frac(h2 - t * (0.004 + 0.01 * h3)) * 240 + Math.cos(t * (0.25 + h2 * 0.4) + i * 1.7) * 4;
      const bm = beamAt(x, y), edge = Math.min(1, (x + 130) / 20, (120 - x) / 20, (y + 280) / 20, (-40 - y) / 20);
      const al = (0.12 + 0.75 * bm) * (0.45 + 0.55 * rn) * clamp(edge, 0, 1) * (0.55 + 0.45 * Math.sin(t * 1.1 + i * 2.3));
      if (al <= 0.01) continue;
      g.globalAlpha = a0 * al;
      dot(g, d, x, y, 0.55 + h3 * 0.9);
    }
    g.globalAlpha = a0;
  }
}

/* ================================================================== PACKER */
const PK = {
  D: [0.08, -0.3],
  bin: { x: -100, R: 32, yTop: -196, yCyl: -146, yOut: -124, ky: 0.28 },
  tbl: { x0: -134, x1: 36, y: -54, dep: 40 },
  pw: 30, ph: 40, pouchY: -60, fillX: -100, endX: 16,
  sealer: [-44, 2],
  pallet: [44, 150],
};
function paintPouch(g, L, logo, sealed) {
  // standing pouch, bottom centre at (0, 0), 30 x 40
  const w = PK.pw, h = PK.ph, k = PAL.kraft, hw = w / 2;
  softEllipse(g, 2, -0.5, hw + 4, 2.4, PAL.shadow, 0.5);
  g.beginPath();
  g.moveTo(-hw + 1.5, 0);
  g.quadraticCurveTo(-hw - 0.6, -h * 0.5, -hw + 0.4, -h + (sealed ? 5 : 1));
  g.lineTo(hw - 0.4, -h + (sealed ? 5 : 1));
  g.quadraticCurveTo(hw + 0.6, -h * 0.5, hw - 1.5, 0);
  g.quadraticCurveTo(0, 1.2, -hw + 1.5, 0);
  g.closePath();
  g.fillStyle = lg(g, -hw, 0, hw, 0, [0, rgb(lt(k, 0.25)), 0.25, rgb(lt(k, 0.08)), 0.7, rgb(k), 1, rgb(dk(k, 0.72))]);
  g.fill();
  g.save(); g.clip();
  tex(g, grainTile(), 1 / L, 0.5, -hw - 1, -h - 1, w + 2, h + 2);
  for (let i = 0; i < 5; i++) {
    const x = -hw + 4 + i * 5.6;
    g.fillStyle = lg(g, x, 0, x + 3, 0, [0, 'rgba(255,240,210,.08)', 1, 'rgba(60,36,10,.07)']); g.fillRect(x, -h, 3, h);
  }
  // dark green band with the name, thin gold rules
  const b0 = -19, b1 = -9.5;
  g.fillStyle = '#244a26'; g.fillRect(-hw - 1, b0, w + 2, b1 - b0);
  g.fillStyle = 'rgba(194,146,0,.9)'; g.fillRect(-hw - 1, b0 - 0.9, w + 2, 0.6); g.fillRect(-hw - 1, b1 + 0.3, w + 2, 0.6);
  g.fillStyle = '#f4ecd6'; g.font = `700 4.6px ${HI_FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillText('चक्की आटा', 0, b1 - 2.8);
  // logo
  if (logo) { const lh = 10.5, lw = (lh * 343) / 293; g.drawImage(logo, -lw / 2, -33.5, lw, lh); }
  else { g.beginPath(); g.arc(0, -28, 4.5, 0, TAU); g.fillStyle = 'rgba(46,91,46,.7)'; g.fill(); }
  g.fillStyle = 'rgba(60,40,16,.55)'; g.font = `600 2.6px ${EN_FONT}`; g.fillText('MADHU GRAINS', 0, -4);
  // gusset folds and bottom
  seg2(g, -hw + 2.4, -h + 6, -hw + 3, -1.5, 0.5, 'rgba(60,36,10,.25)');
  seg2(g, hw - 2.4, -h + 6, hw - 3, -1.5, 0.5, 'rgba(255,240,210,.25)');
  g.fillStyle = lg(g, 0, -4, 0, 0, [0, 'rgba(40,20,4,0)', 1, 'rgba(40,20,4,.25)']); g.fillRect(-hw, -4, w, 5);
  g.restore();
  if (sealed) {
    // crimped heat seal along the top
    g.fillStyle = lg(g, -hw, 0, hw, 0, [0, rgb(lt(k, 0.3)), 1, rgb(dk(k, 0.8))]); g.fillRect(-hw + 0.4, -h, w - 0.8, 5.2);
    for (let x = -hw + 1.2; x < hw - 0.8; x += 0.9) { g.fillStyle = 'rgba(80,50,20,.28)'; g.fillRect(x, -h + 0.6, 0.4, 4); }
    g.fillStyle = 'rgba(255,246,226,.5)'; g.fillRect(-hw + 0.4, -h, w - 0.8, 0.6);
    g.beginPath(); g.moveTo(hw - 0.4, -h + 1.4); g.lineTo(hw - 2, -h + 2.2); g.lineTo(hw - 0.4, -h + 3); g.fillStyle = '#5a4020'; g.fill();
  } else {
    // the open mouth
    g.beginPath(); g.ellipse(0, -h + 1, hw - 0.6, 2.4, 0, 0, TAU); g.fillStyle = '#3c2a16'; g.fill();
    g.beginPath(); g.ellipse(0, -h + 1, hw - 0.6, 2.4, 0, 0, PI); g.lineWidth = 0.9; g.strokeStyle = rgb(lt(k, 0.3)); g.stroke();
  }
}
function paintLyingPouch(g, L, top) {
  // a filled pouch lying flat, seen from its long side: 46 x 8.6, bottom-left at (0, 0)
  const k = PAL.kraft, w = 46, h = 8.6;
  g.beginPath();
  g.moveTo(3, 0); g.quadraticCurveTo(-1, -h / 2, 2.5, -h);
  g.quadraticCurveTo(w / 2, -h - 1.4, w - 3, -h);
  g.quadraticCurveTo(w + 0.5, -h / 2, w - 3, 0);
  g.quadraticCurveTo(w / 2, 1, 3, 0);
  g.closePath();
  g.fillStyle = lg(g, 0, -h - 1, 0, 1, [0, rgb(lt(k, 0.28)), 0.45, rgb(k), 1, rgb(dk(k, 0.6))]); g.fill();
  g.save(); g.clip();
  tex(g, grainTile(), 1 / L, 0.45, -1, -h - 2, w + 2, h + 3);
  g.fillStyle = '#244a26'; g.fillRect(w * 0.56, -h - 2, 7, h + 3);
  g.fillStyle = 'rgba(194,146,0,.9)'; g.fillRect(w * 0.56 - 0.6, -h - 2, 0.5, h + 3); g.fillRect(w * 0.56 + 7.1, -h - 2, 0.5, h + 3);
  g.fillStyle = lg(g, 0, 0, w, 0, [0, 'rgba(255,246,226,.12)', 1, 'rgba(30,16,6,.15)']); g.fillRect(-1, -h - 2, w + 2, h + 3);
  g.restore();
  // crimped end
  g.fillStyle = rgb(lt(k, 0.15)); g.fillRect(w - 3.4, -h + 1.4, 2.4, h - 2.4);
  for (let y = -h + 1.8; y < -1; y += 0.9) { g.fillStyle = 'rgba(80,50,20,.3)'; g.fillRect(w - 3.4, y, 2.4, 0.35); }
  seg2(g, 3, -h + 0.5, w - 4, -h + 0.5, 0.6, 'rgba(255,246,226,.45)');
}
function paintPouchTop(g, L, logo) {
  // the face of the top pouch of a pile, lying up and seen from above (foreshortened), front edge at y = 0
  const k = PAL.kraft, w = 46, d = 9, dx = 0.08 * 30;
  poly(g, [2.5, 0, w - 3, 0, w - 3 + dx, -d, 2.5 + dx, -d]);
  g.fillStyle = lg(g, 0, -d, 0, 0, [0, rgb(lt(k, 0.35)), 1, rgb(lt(k, 0.12))]); g.fill();
  g.save(); g.clip();
  tex(g, grainTile(), 1 / L, 0.4, 0, -d - 1, w + 4, d + 2);
  g.fillStyle = '#2a522c'; poly(g, [w * 0.56, 0, w * 0.56 + 7, 0, w * 0.56 + 7 + dx, -d, w * 0.56 + dx, -d]); g.fill();
  if (logo) { g.save(); g.translate(w * 0.32 + dx / 2, -d / 2); g.scale(1, 0.32); const lh = 16, lw = (lh * 343) / 293; g.drawImage(logo, -lw / 2, -lh / 2, lw, lh); g.restore(); }
  g.restore();
}
function paintPackerBack(g, L) {
  const D = PK.D, b = PK.bin, ry = b.R * b.ky, t = PK.tbl, steel = [176, 182, 184];
  softEllipse(g, -8, -4, 160, 16, PAL.shadow, 0.4);
  softEllipse(g, 96, -2, 64, 7, PAL.shadow, 0.45);
  // legs of the flour bin (behind the table)
  for (const [lx, back] of [[b.x - 23, 1], [b.x + 21, 1], [b.x - 26, 0], [b.x + 24, 0]]) {
    const ox = back ? D[0] * 40 : 0, oy = back ? D[1] * 40 : 0;
    bar(g, lx + ox, b.yCyl + oy - 2, oy, 4, back ? [110, 116, 118] : steel);
  }
  // the pipe that brings flour from the chakki
  g.beginPath(); g.moveTo(-122, -236); g.quadraticCurveTo(-122, -214, -110, -200);
  g.lineWidth = 8; g.strokeStyle = '#8d9496'; g.stroke();
  g.lineWidth = 2.2; g.strokeStyle = 'rgba(240,244,242,.55)'; g.beginPath(); g.moveTo(-124.4, -236); g.quadraticCurveTo(-124.4, -213, -112.6, -199); g.stroke();
  g.fillStyle = '#7d8486'; g.fillRect(-127, -233, 10, 3);
  // bin: open top with flour, cylinder, cone, valve, spout
  g.beginPath(); g.ellipse(b.x, b.yTop, b.R, ry, 0, 0, TAU); g.fillStyle = '#6f7674'; g.fill();
  g.beginPath(); g.ellipse(b.x, b.yTop + 2.5, b.R - 2, ry - 1.4, 0, 0, TAU);
  g.fillStyle = rg(g, b.x - 8, b.yTop, 1, b.x, b.yTop + 2, b.R, [0, '#fffcf2', 0.6, '#efe7d4', 1, '#c9bea4']); g.fill();
  g.beginPath(); g.ellipse(b.x, b.yTop, b.R, ry, 0, PI + 0.15, TAU - 0.15); g.lineWidth = 1; g.strokeStyle = 'rgba(255,255,255,.7)'; g.stroke();
  bandPath(g, b.x, b.yTop, b.yCyl, b.R, ry);
  g.fillStyle = lg(g, b.x - b.R, 0, b.x + b.R, 0, [0, '#7c8380', 0.12, '#d7ddd9', 0.3, '#f0f3f0', 0.55, '#aab1ad', 0.85, '#6b726f', 1, '#4b514e']); g.fill();
  g.save(); g.clip(); tex(g, grainTile(), 1 / L, 0.3, b.x - b.R, b.yTop, 2 * b.R, 70);
  g.beginPath(); g.ellipse(b.x, b.yTop + 16, b.R, ry, 0, 0.05, PI - 0.05); g.lineWidth = 0.8; g.strokeStyle = 'rgba(30,34,32,.3)'; g.stroke();
  g.beginPath(); g.ellipse(b.x, b.yTop + 16.8, b.R, ry, 0, 0.05, PI - 0.05); g.lineWidth = 0.6; g.strokeStyle = 'rgba(255,255,255,.4)'; g.stroke();
  g.restore();
  g.beginPath(); g.ellipse(b.x, b.yTop + 0.6, b.R + 0.4, ry + 0.4, 0, 0.04, PI - 0.04); g.lineWidth = 2; g.strokeStyle = '#d4dad6'; g.stroke();
  g.beginPath();
  g.moveTo(b.x - b.R, b.yCyl); g.ellipse(b.x, b.yCyl, b.R, ry, 0, PI, 0, true);
  g.lineTo(b.x + 5, b.yOut); g.lineTo(b.x - 5, b.yOut); g.closePath();
  g.fillStyle = lg(g, b.x - b.R, 0, b.x + b.R, 0, [0, '#737a77', 0.15, '#c8cecb', 0.35, '#dde2df', 0.6, '#98a09c', 1, '#4a504d']); g.fill();
  obox(g, b.x - 7, b.yOut, 14, 7, 8, D, [140, 146, 148]);
  bar(g, b.x - 3, b.yOut + 7, b.yOut + 13, 6, steel);
  // indicator of the scale, on the front-left leg
  {
    const x = -158, y = -108;
    obox(g, -134, y + 8, 6, 3, 3, D, [90, 94, 96]);
    softRect(g, x + 2, y + 2, 26, 20, 3, [30, 20, 10], 0.3);
    obox(g, x, y, 26, 20, 6, D, [72, 76, 80]);
    rrect(g, x + 3, y + 4, 20, 8.5, 1); g.fillStyle = '#130d0b'; g.fill();
    for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x + 5 + i * 5.3, y + 16, 1.3, 0, TAU); g.fillStyle = i === 3 ? '#b8392c' : '#c9ccc8'; g.fill(); }
  }
  // the table: top, conveyor belt, apron, legs
  const dx = D[0] * t.dep, dy = D[1] * t.dep;
  bar(g, t.x0 + 2 + dx, t.y + dy, dy, 4, [120, 126, 128]);
  bar(g, t.x1 - 6 + dx, t.y + dy, dy, 4, [120, 126, 128]);
  poly(g, [t.x0, t.y, t.x1, t.y, t.x1 + dx, t.y + dy, t.x0 + dx, t.y + dy]);
  g.fillStyle = lg(g, 0, t.y + dy, 0, t.y, [0, '#c4cac7', 1, '#e3e7e4']); g.fill();
  const c0 = -72, c1 = t.x1 - 2;
  poly(g, [c0, t.y - 0.5, c1, t.y - 0.5, c1 + dx * 0.92, t.y + dy * 0.92, c0 + dx * 0.92, t.y + dy * 0.92]);
  g.fillStyle = lg(g, 0, t.y + dy, 0, t.y, [0, '#3a3836', 1, '#4c4946']); g.fill();
  // scale platform
  poly(g, [-124, t.y - 2, -76, t.y - 2, -76 + dx * 0.9, t.y - 2 + dy * 0.9, -124 + dx * 0.9, t.y - 2 + dy * 0.9]);
  g.fillStyle = lg(g, -124, t.y + dy, -76, t.y, [0, '#f2f5f3', 1, '#b5bcb8']); g.fill();
  g.fillStyle = '#8e9592'; g.fillRect(-124, t.y - 2, 48, 2);
  obox(g, t.x0, t.y, t.x1 - t.x0, 8, 0, D, steel);
  seg2(g, c0, t.y + 4, c1, t.y + 4, 0.6, 'rgba(30,30,30,.25)');
  for (const lx of [t.x0 + 2, t.x1 - 6]) { bar(g, lx, t.y + 8, 0, 4, steel); g.fillStyle = '#5c6260'; g.fillRect(lx - 1, -2, 6, 2); }
  obox(g, t.x0 + 4, -12, t.x1 - t.x0 - 8, 3, t.dep, D, [150, 156, 158]);
  // roller ends of the conveyor
  for (const rx of [c0 + 3, c1 - 3]) {
    g.beginPath(); g.arc(rx, t.y + 4, 2.8, 0, TAU); g.fillStyle = '#7d8482'; g.fill();
    g.beginPath(); g.arc(rx, t.y + 4, 1, 0, TAU); g.fillStyle = '#3a3c3b'; g.fill();
  }
  // the band sealer at the back of the belt
  {
    const [s0, s1] = PK.sealer;
    bar(g, s0 + 18 + dx * 0.9, t.y + dy * 0.9 - 40, t.y + dy * 0.9, 4, [110, 116, 118]);
    obox(g, s0 + dx * 0.7, -124 + dy * 0.7, s1 - s0, 20, 16, D, [150, 156, 160]);
    const sx = s0 + dx * 0.7, sy = -124 + dy * 0.7;
    for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(30,30,30,.4)'; g.fillRect(sx + 4 + i * 3, sy + 4, 1.4, 8); }
    g.beginPath(); g.arc(sx + 32, sy + 7, 1.6, 0, TAU); g.fillStyle = '#e0432f'; g.fill();
    softEllipse(g, sx + 32, sy + 7, 4, 4, [255, 90, 60], 0.4);
    g.beginPath(); g.arc(sx + 37, sy + 13, 2.6, 0, TAU); g.fillStyle = '#2f3130'; g.fill();
    seg2(g, sx + 37, sy + 13, sx + 38.4, sy + 11.2, 0.7, '#ddd');
  }
  // wooden pallet for the packed stock
  {
    const [p0, p1] = PK.pallet, wood = [176, 136, 90];
    obox(g, p0, -9, p1 - p0, 2.6, 34, D, wood, { topLift: 0.2 });
    for (const bx of [p0 + 1, (p0 + p1) / 2 - 5, p1 - 11]) {
      g.fillStyle = lg(g, bx, 0, bx + 10, 0, [0, rgb(lt(wood, 0.1)), 1, rgb(dk(wood, 0.7))]); g.fillRect(bx, -6.4, 10, 4.4);
    }
    g.fillStyle = rgb(dk(wood, 0.7)); g.fillRect(p0, -2, p1 - p0, 2);
    g.fillStyle = 'rgba(30,16,6,.4)'; g.fillRect(p0 + 11, -6.4, (p1 - p0) / 2 - 17, 4.4); g.fillRect((p0 + p1) / 2 + 5, -6.4, (p1 - p0) / 2 - 16, 4.4);
  }
}
function paintSealerFront(g) {
  const [s0, s1] = PK.sealer;
  obox(g, s0 - 2, -104, s1 - s0 + 4, 8, 0, PK.D, [168, 174, 178]);
  g.fillStyle = 'rgba(30,30,30,.35)'; g.fillRect(s0, -100.4, s1 - s0, 0.8);
  g.fillStyle = 'rgba(40,40,40,.5)'; g.fillRect(s0 - 2, -96.5, s1 - s0 + 4, 0.6);
}

export function drawPacker(ctx, { t = 0, run = 1, stack = 0, logo = null } = {}) {
  const L = levelOf(ctx, 4.5), rn = clamp(run, 0, 1), on = rn > 0.001;
  const hasLogo = !!(logo && logo.complete !== false && (logo.naturalWidth || logo.width)), lk = hasLogo ? 'L' : '';
  const a0 = ctx.globalAlpha, T = PK.tbl;
  put(ctx, baked('pkBack', L, -168, -236, 324, 242, paintPackerBack));
  // the cycle: a pouch is filled under the spout, waits, then rides the belt through the sealer
  const ph = on ? frac(t / 3) : 0.3;
  const fill = on ? ss((ph - 0.08) / 0.45) : 0.55;
  const slide = on ? ss((ph - 0.62) / 0.33) : 0;
  const px = lerp(PK.fillX, PK.endX, slide);
  const pAlpha = on ? Math.min(1, ph / 0.06) * Math.min(1, (1 - ph) / 0.05) : 1;
  // belt slats move while the pouch rides
  {
    const g = ctx, dx = PK.D[0] * T.dep * 0.92, dy = PK.D[1] * T.dep * 0.92, c0 = -72, c1 = T.x1 - 2, span = c1 - c0;
    const off = slide * (PK.endX - PK.fillX) + Math.floor(on ? t / 3 : 0) * (PK.endX - PK.fillX);
    for (let i = 0; i < 12; i++) {
      const x = c0 + frac(i / 12 + off / span) * span;
      seg2(g, x, T.y - 0.5, x + dx, T.y + dy, 0.6, 'rgba(120,114,108,.55)');
    }
  }
  // stock of packed pouches on the pallet
  {
    const n = clamp(stack, 0, 16), full = Math.floor(n), part = n - full;
    const lp = baked('pkLie', L, -2, -11, 50, 13, paintLyingPouch);
    const tp = baked('pkTop' + lk, L, -1, -11, 52, 12, (g, l) => paintPouchTop(g, l, hasLogo ? logo : null));
    const piles = [[PK.pallet[0] + 4, 0], [PK.pallet[0] + 56, 0]];
    for (let i = 0; i < Math.min(16, full + (part > 0.01 ? 1 : 0)); i++) {
      const p = i < 8 ? 0 : 1, lvl = i % 8, x = piles[p][0] + (hash2(i, 5) - 0.5) * 3, y = -9 - lvl * 8.4;
      ctx.globalAlpha = a0 * (i < full ? 1 : part);
      if (lvl % 2) { ctx.save(); ctx.translate(x + 46, y); ctx.scale(-1, 1); put(ctx, lp); ctx.restore(); }
      else put(ctx, lp, x, y);
      const topOfPile = (p === 0 && (i === Math.min(7, full - 1 + (part > 0.01 ? 1 : 0)))) || (p === 1 && i === full - 1 + (part > 0.01 ? 1 : 0));
      if (topOfPile) put(ctx, tp, x, y - 8.6);
    }
    ctx.globalAlpha = a0;
  }
  // the bin's slide valve opens while filling
  {
    const g = ctx, open = on && ph > 0.06 && ph < 0.55 ? 1 : 0, b = PK.bin;
    const a = open ? -0.9 : -0.15, hx = b.x + 7, hy = b.yOut + 3;
    seg2(g, hx, hy, hx + Math.cos(a) * 12, hy + Math.sin(a) * 12, 1.6, '#3c3e3d');
    g.beginPath(); g.arc(hx + Math.cos(a) * 12, hy + Math.sin(a) * 12, 2, 0, TAU); g.fillStyle = '#b8392c'; g.fill();
    // flour falling from the spout into the pouch
    if (on && ph > 0.07 && ph < 0.55) {
      const sy = b.yOut + 13, ey = PK.pouchY - PK.ph + 2;
      g.globalAlpha = a0 * rn;
      g.fillStyle = lg(g, b.x - 2.5, 0, b.x + 2.5, 0, [0, 'rgba(240,232,214,.3)', 0.4, 'rgba(255,253,246,.95)', 1, 'rgba(226,216,196,.3)']);
      g.fillRect(b.x - 2.2, sy, 4.4, ey - sy);
      const f = FLOUR();
      for (let i = 0; i < 6; i++) {
        const u = frac(hash2(i, 111) + t * 3), x = b.x + (hash2(i, 112) - 0.5) * 6 * u;
        g.globalAlpha = a0 * 0.6 * (1 - u);
        dot(g, f, x, ey - 2 - 6 * u, 1.2 + 2 * u);
      }
      g.globalAlpha = a0;
    }
  }
  // the pouch on the scale or on the belt
  {
    const sealed = px > PK.sealer[0] + 16;
    const s = baked('pkPouch' + (sealed ? 'S' : 'O') + lk, L, -18, -43, 36, 46, (g, l) => paintPouch(g, l, hasLogo ? logo : null, sealed), fontEpoch);
    const bulge = on ? 0.88 + 0.12 * fill : 0.94;
    ctx.save();
    ctx.globalAlpha = a0 * pAlpha;
    ctx.translate(px, PK.pouchY);
    ctx.scale(bulge, 1);
    put(ctx, s);
    ctx.restore();
  }
  put(ctx, baked('pkSealer', L, -48, -106, 56, 12, paintSealerFront));
  // weight on the display
  {
    const g = ctx, onScale = px < -82, kg = onScale ? 5 * fill + (on && fill > 0.02 && fill < 0.99 ? hash2(Math.floor(t * 12), 3) * 0.04 : 0) : 0;
    const txt = kg.toFixed(2);
    g.save();
    g.font = `700 6.6px 'Consolas', 'Courier New', monospace`;
    g.textAlign = 'right'; g.textBaseline = 'alphabetic';
    g.fillStyle = 'rgba(255,80,50,.25)'; g.fillText('8.88', -138, -97.6);
    g.fillStyle = '#ff6a45'; g.fillText(txt, -138, -97.6);
    g.font = `600 3px ${EN_FONT}`; g.fillStyle = '#d65a3c'; g.fillText('kg', -134.6, -97.8);
    g.restore();
  }
}

/* ================================================================== TRUCK */
const TRK = { R: 15, fw: 122 };
function paintTruck(g, L) {
  const green = [44, 86, 48], cab = [226, 224, 214], r = rng(909);
  softEllipse(g, 56, 1, 122, 6, PAL.shadow, 0.55);
  softEllipse(g, 60, 0, 96, 3, PAL.shadow, 0.5);
  // chassis, tank, exhaust, mudflap
  g.fillStyle = '#3a3836'; g.fillRect(-42, -37, 190, 7);
  g.fillStyle = lg(g, 0, -33, 0, -22, [0, '#4c4a48', 1, '#242322']); g.fillRect(36, -33, 28, 11);
  g.fillStyle = 'rgba(200,200,196,.25)'; g.fillRect(36, -33, 28, 0.8);
  g.fillStyle = '#5c5a58'; g.fillRect(42, -33, 2, 11); g.fillRect(56, -33, 2, 11);
  g.fillStyle = '#2c2b2a'; g.fillRect(-26, -27, 14, 2.4);
  g.fillStyle = '#1f1e1d'; g.fillRect(-23, -30, 4.4, 20); g.fillStyle = 'rgba(120,118,112,.4)'; g.fillRect(-23, -30, 0.7, 20);
  // the rear wheel arch / mudguard
  g.beginPath(); g.arc(0, -15, 18.5, PI, TAU); g.lineTo(18.5, -30); g.lineTo(-18.5, -30); g.closePath(); g.fillStyle = '#1c1b1a'; g.fill();
  // cargo box: floor edge, dropside, posts
  const x0 = -50, x1 = 78, yF = -37, yS = -70;
  g.fillStyle = '#2f302e'; g.fillRect(x0, yF - 4, x1 - x0, 4);
  // load first (it sits behind the side)
  const carton = (x, y, w, h, shade) => {
    const c = mix([182, 136, 86], [150, 108, 64], shade);
    g.fillStyle = lg(g, 0, y - h, 0, y, [0, rgb(lt(c, 0.18)), 1, rgb(dk(c, 0.8))]); g.fillRect(x, y - h, w, h);
    g.fillStyle = 'rgba(255,240,210,.35)'; g.fillRect(x, y - h, w, 0.8);
    g.fillStyle = 'rgba(40,20,6,.35)'; g.fillRect(x + w - 0.8, y - h, 0.8, h);
    g.fillStyle = 'rgba(214,186,140,.6)'; g.fillRect(x + w / 2 - 2, y - h, 4, h);
    g.fillStyle = 'rgba(46,91,46,.75)'; g.fillRect(x + 4, y - h + 4, 6, 3);
  };
  carton(-46, yS, 30, 20, 0.2); carton(-15, yS, 34, 25, 0.5); carton(20, yS, 30, 19, 0.1); carton(51, yS, 24, 23, 0.6);
  carton(-40, yS - 20, 22, 13, 0.4); carton(24, yS - 19, 22, 12, 0.7);
  for (let i = 0; i < 4; i++) {  // a few packed pouches lying on the cartons
    g.save(); g.translate(-12 + (i % 2) * 2, yS - 25 - i * 4.2); g.scale(0.62, 0.5);
    if (i % 2) { g.translate(46, 0); g.scale(-1, 1); }
    paintLyingPouch(g, L); g.restore();
  }
  // a rope over the load
  g.beginPath(); g.moveTo(-48, yS + 2); g.quadraticCurveTo(-30, yS - 36, 0, yS - 30); g.quadraticCurveTo(40, yS - 36, 76, yS + 2);
  g.lineWidth = 0.9; g.strokeStyle = '#d8c79c'; g.stroke();
  // the dropside panel in brand green
  g.fillStyle = lg(g, 0, yS, 0, yF - 4, [0, rgb(lt(green, 0.18)), 0.5, rgb(green), 1, rgb(dk(green, 0.7))]);
  g.fillRect(x0, yS, x1 - x0, yF - 4 - yS);
  g.save(); g.beginPath(); g.rect(x0, yS, x1 - x0, yF - 4 - yS); g.clip();
  tex(g, grainTile(), 1 / L, 0.35, x0, yS, x1 - x0, 30);
  g.fillStyle = lg(g, x0, 0, x1, 0, [0, 'rgba(255,250,230,.12)', 1, 'rgba(0,0,0,.12)']); g.fillRect(x0, yS, x1 - x0, 30);
  for (const ry of [yS + 6, yF - 10]) {
    g.fillStyle = 'rgba(255,250,230,.2)'; g.fillRect(x0, ry, x1 - x0, 0.8);
    g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x0, ry + 0.8, x1 - x0, 0.8);
  }
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.font = `700 14px ${HI_FONT}`;
  g.fillStyle = 'rgba(0,0,0,.3)'; g.fillText('मधु ग्रेन्स', 14.6, yF - 14.4);
  g.fillStyle = '#f3ead2'; g.fillText('मधु ग्रेन्स', 14, yF - 15);
  g.font = `600 5.6px ${HI_FONT}`; g.fillStyle = '#e0c06a'; g.fillText('चक्की आटा', 14, yF - 7.4);
  g.restore();
  g.fillStyle = lg(g, 0, yS - 3, 0, yS, [0, '#c8ccc8', 1, '#7c8280']); g.fillRect(x0, yS - 3, x1 - x0, 3);
  for (const [px, pw] of [[x0, 4], [x1 - 4, 4]]) {
    g.fillStyle = lg(g, px, 0, px + pw, 0, [0, '#9aa09e', 1, '#4e5452']); g.fillRect(px, yS - 3, pw, yF - yS - 1);
  }
  for (const hx of [-30, 0, 30, 60]) { g.fillStyle = '#2a2b2a'; g.fillRect(hx, yF - 5.4, 3, 1.6); }
  // tail lamp on the rear post
  rrect(g, x0 - 1.2, -66, 3.6, 10, 1); g.fillStyle = '#8e1f18'; g.fill();
  g.fillStyle = 'rgba(255,160,140,.5)'; g.fillRect(x0 - 0.8, -65, 1, 4);
  g.fillStyle = '#c98a22'; g.fillRect(x0 - 1.2, -55, 3.6, 3);
  // cab
  g.beginPath();
  g.moveTo(80, -31); g.lineTo(80, -96);
  g.quadraticCurveTo(80, -102, 87, -102);
  g.lineTo(127, -102); g.quadraticCurveTo(131, -102, 133, -98.5);
  g.lineTo(148, -73); g.quadraticCurveTo(150, -70.5, 154, -70);
  g.lineTo(160, -68.5); g.quadraticCurveTo(164, -67.5, 164, -63);
  g.lineTo(164, -36); g.quadraticCurveTo(164, -31, 159, -31);
  g.lineTo(TRK.fw + 11.2, -31); g.arc(TRK.fw, -15, 19.5, -0.96, -PI + 0.96, true);
  g.lineTo(80, -31); g.closePath();
  g.fillStyle = lg(g, 0, -102, 0, -31, [0, rgb(lt(cab, 0.4)), 0.4, rgb(cab), 1, rgb(dk(cab, 0.74))]); g.fill();
  g.save(); g.clip();
  g.fillStyle = lg(g, 80, 0, 164, 0, [0, 'rgba(255,255,250,.1)', 0.7, 'rgba(0,0,0,0)', 1, 'rgba(0,0,0,.14)']); g.fillRect(78, -104, 90, 75);
  tex(g, grainTile(), 1 / L, 0.25, 78, -104, 90, 75);
  // brand stripe
  g.fillStyle = rgb(green); g.fillRect(78, -58, 90, 4.4);
  g.fillStyle = 'rgba(194,146,0,.9)'; g.fillRect(78, -52.8, 90, 0.9);
  g.restore();
  // side window with the sky in it
  g.beginPath(); g.moveTo(89, -97); g.lineTo(127, -97); g.quadraticCurveTo(129, -97, 130.5, -94.5); g.lineTo(141, -75); g.lineTo(89, -75); g.closePath();
  g.fillStyle = lg(g, 89, -97, 120, -75, [0, '#8fa4ae', 0.5, '#4a5a63', 1, '#2c353b']); g.fill();
  g.save(); g.clip();
  poly(g, [104, -98, 112, -98, 98, -74, 90, -74]); g.fillStyle = 'rgba(230,240,244,.18)'; g.fill();
  g.fillStyle = 'rgba(20,22,24,.5)'; g.fillRect(89, -84, 14, 10);
  g.restore();
  seg2(g, 133.4, -98, 148.4, -73, 3, 'rgba(40,52,58,.75)');
  // door seams, handle, mirror, step, bumper, lamp
  g.beginPath(); g.moveTo(86, -99.5); g.lineTo(86, -33); g.moveTo(86, -33); g.lineTo(138, -33);
  g.moveTo(132, -99.5); g.lineTo(144, -77); g.lineTo(144, -40);
  g.lineWidth = 0.7; g.strokeStyle = 'rgba(40,36,30,.45)'; g.stroke();
  g.fillStyle = '#4a4844'; g.fillRect(91, -66, 8, 2);
  g.fillStyle = '#3a3a38'; g.fillRect(134, -82, 5, 2);
  rrect(g, 137, -92, 5, 11, 1.5); g.fillStyle = '#2a2b2c'; g.fill();
  g.fillStyle = '#2a2928'; g.fillRect(92, -31, 26, 3);
  rrect(g, 150, -38, 17, 8, 2); g.fillStyle = lg(g, 0, -38, 0, -30, [0, '#6a6a68', 1, '#2a2a29']); g.fill();
  g.beginPath(); g.moveTo(161, -64); g.quadraticCurveTo(166, -62, 165.4, -55); g.lineTo(160.5, -55); g.closePath();
  g.fillStyle = '#f2efe4'; g.fill();
  g.fillStyle = 'rgba(160,190,210,.5)'; g.fillRect(162, -62, 1.4, 5);
  g.fillStyle = '#d48a24'; g.fillRect(161, -50, 3.4, 3);
  // the dark wheel well seen through the arch
  g.beginPath(); g.moveTo(TRK.fw - 11.2, -31); g.arc(TRK.fw, -15, 19.5, -PI + 0.96, -0.96); g.closePath(); g.fillStyle = '#1c1b1a'; g.fill();
  g.fillStyle = 'rgba(255,255,250,.55)'; g.fillRect(84, -101.4, 44, 0.8);
}
function wheel(ctx, x, y, R, ang) {
  const g = ctx;
  g.beginPath(); g.arc(x, y, R, 0, TAU);
  g.fillStyle = rg(g, x - R * 0.3, y - R * 0.3, R * 0.2, x, y, R, [0, '#4a4846', 0.7, '#2c2b2a', 1, '#151414']); g.fill();
  for (let i = 0; i < 22; i++) {
    const a = ang + (i * TAU) / 22;
    g.beginPath(); g.arc(x, y, R - 0.6, a, a + 0.12); g.lineWidth = 1.4; g.strokeStyle = 'rgba(70,68,64,.8)'; g.stroke();
  }
  g.beginPath(); g.arc(x, y, R * 0.8, 0, TAU); g.lineWidth = 0.6; g.strokeStyle = 'rgba(120,118,112,.35)'; g.stroke();
  g.beginPath(); g.arc(x, y, R * 0.6, 0, TAU);
  g.fillStyle = rg(g, x - R * 0.2, y - R * 0.25, R * 0.05, x, y, R * 0.6, [0, '#eef0ee', 0.6, '#b6bbba', 1, '#737877']); g.fill();
  g.beginPath(); g.arc(x, y, R * 0.6, 0, TAU); g.lineWidth = 0.8; g.strokeStyle = 'rgba(40,40,40,.4)'; g.stroke();
  for (let i = 0; i < 6; i++) {
    const a = ang + (i * TAU) / 6;
    g.beginPath(); g.arc(x + Math.cos(a) * R * 0.36, y + Math.sin(a) * R * 0.36, R * 0.07, 0, TAU); g.fillStyle = '#4a4e4e'; g.fill();
    g.beginPath(); g.arc(x + Math.cos(a + 0.5) * R * 0.48, y + Math.sin(a + 0.5) * R * 0.48, R * 0.045, 0, TAU); g.fillStyle = 'rgba(60,64,64,.6)'; g.fill();
  }
  g.beginPath(); g.arc(x, y, R * 0.17, 0, TAU); g.fillStyle = '#8d9292'; g.fill();
  g.beginPath(); g.arc(x - R * 0.05, y - R * 0.05, R * 0.07, 0, TAU); g.fillStyle = 'rgba(255,255,255,.6)'; g.fill();
  g.beginPath(); g.arc(x, y, R, 0, TAU);
  g.fillStyle = lg(g, x - R, y - R, x + R, y + R, [0, 'rgba(255,255,250,.12)', 0.5, 'rgba(0,0,0,0)', 1, 'rgba(0,0,0,.25)']); g.fill();
}
export function drawTruck(ctx, { wheel: ang = 0, t = 0 } = {}) {
  const L = levelOf(ctx, 4.5);
  const bob = Math.sin(ang * 2.3) * 0.35 + Math.sin(ang * 5.1) * 0.15;
  put(ctx, baked('truck', L, -56, -134, 226, 140, paintTruck, fontEpoch), 0, bob);
  wheel(ctx, 0, -TRK.R, TRK.R, ang);
  wheel(ctx, TRK.fw, -TRK.R, TRK.R, ang);
}
export function drawTruckLights(ctx, { glow = 1 } = {}) {
  const k = clamp(glow, 0, 1);
  if (k <= 0) return;
  const g = ctx;
  g.save();
  const a0 = g.globalAlpha;
  g.globalAlpha = a0 * k; put(g, coneSprite('headCone', HEADCONE)); g.globalAlpha = a0;
  softEllipse(g, 165, -59, 12, 8, [255, 248, 222], 0.95 * k);
  softEllipse(g, 166, -59, 36, 24, [255, 222, 160], 0.35 * k);
  softEllipse(g, 250, 2, 78, 8, [255, 226, 170], 0.35 * k);
  softEllipse(g, -50, -61, 6, 6, [255, 70, 50], 0.9 * k);
  softEllipse(g, -52, -60, 26, 18, [255, 40, 30], 0.3 * k);
  softEllipse(g, -48, 1, 26, 4, [255, 50, 40], 0.2 * k);
  softEllipse(g, 162.6, -48.5, 5, 4, [255, 170, 60], 0.6 * k);
  g.restore();
}
