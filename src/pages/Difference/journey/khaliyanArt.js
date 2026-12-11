// Khaliyan (threshing yard) art for the "field to atta" journey, Canvas 2D.
//
//   makeKhaliyanSprites(B) -> { stack, heap, chaff, bag: [pp, jute], tree: [neem, mango, babool], bush: [shrub, grass] }
//   drawThresher(ctx, { t, run })   the thresher machine, drawn live (pulleys, belt, chaff stream, grain, dust)
//   THRESHER = { pulley, pulleyR, feed, grainOut, chaffOut }   local points on the machine
//
// Local units, anchors and lighting follow common.js: origin on the ground, +y down, light from the upper left,
// no outlines. Sprites are baked once per B. The machine body is baked once per device scale (read from the
// context transform) and cached; everything that moves is computed from t alone.

import { PI, TAU, clamp, lerp, rng, hash2, mix, rgb, cv, sprite, softEllipse, PAL } from './common.js';

/* ================================================================ helpers */

const L3 = (() => {
  const x = -0.55, y = -0.68, z = 0.48, l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
})();
const lit3 = (x, y, z) => (x * L3[0] + y * L3[1] + z * L3[2]) / (Math.hypot(x, y, z) || 1);
const WARM = [255, 238, 204];
const COOL = [18, 24, 30];
const SH = PAL.shadow;
const frac = (x) => x - Math.floor(x);

function ramp(st, s) {
  s = clamp(s, 0, 1) * (st.length - 1);
  const i = Math.min(st.length - 2, Math.floor(s));
  return mix(st[i], st[i + 1], s - i);
}
function angDiff(a, b) {
  let d = (b - a) % TAU;
  if (d > PI) d -= TAU;
  if (d < -PI) d += TAU;
  return d;
}
// lit (s > 0) or shaded (s < 0) version of a colour
const tone = (c, s, kl = 0.5, kd = 0.62) => (s >= 0 ? mix(c, WARM, s * kl) : mix(c, COOL, -s * kd));

// pointed lens (leaf, ear, kernel) from (x, y) along angle a; wid is the full width
function lens(g, x, y, a, len, wid, mid = 0.45) {
  const c = Math.cos(a), s = Math.sin(a);
  const mx = x + c * len * mid, my = y + s * len * mid, nx = -s * wid, ny = c * wid;
  g.moveTo(x, y);
  g.quadraticCurveTo(mx + nx, my + ny, x + c * len, y + s * len);
  g.quadraticCurveTo(mx - nx, my - ny, x, y);
}
function polyPath(g, p) {
  g.beginPath();
  g.moveTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length; i++) g.lineTo(p[i][0], p[i][1]);
  g.closePath();
}
function circlePoly(x, y, r, n = 40) {
  const p = [];
  for (let i = 0; i < n; i++) p.push([x + r * Math.cos((i / n) * TAU), y + r * Math.sin((i / n) * TAU)]);
  return p;
}
function blobCanvas(px, col, a = 1) {
  const c = cv(px, px);
  softEllipse(c.getContext('2d'), px / 2, px / 2, px / 2, px / 2, col, a);
  return c;
}
// Catmull-Rom curve through pts, seg samples per span
function spline(pts, seg) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < seg; k++) {
      const t = k / seg, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(pts[pts.length - 1].slice());
  return out;
}

// An extruded flat shape seen slightly from the upper left: the side faces are swept along (dx, dy) and shaded by
// their direction, then the front face is filled with `front` (a fill style) if given.
function prism(g, pts, dx, dy, base, front, kl = 0.42, kd = 0.6) {
  const n = pts.length;
  let area = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    area += a[0] * b[1] - b[0] * a[1];
  }
  const sg = area > 0 ? 1 : -1;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    const ex = b[0] - a[0], ey = b[1] - a[1], el = Math.hypot(ex, ey) || 1;
    const nx = (sg * ey) / el, ny = (-sg * ex) / el;
    if (nx * dx + ny * dy <= 0) continue;
    const c = rgb(tone(base, lit3(nx, ny, 0.1), kl, kd));
    g.beginPath();
    g.moveTo(a[0], a[1]);
    g.lineTo(b[0], b[1]);
    g.lineTo(b[0] + dx, b[1] + dy);
    g.lineTo(a[0] + dx, a[1] + dy);
    g.closePath();
    g.fillStyle = c;
    g.fill();
    g.lineWidth = 0.4;
    g.strokeStyle = c;
    g.stroke();
  }
  if (front) {
    polyPath(g, pts);
    g.fillStyle = front;
    g.fill();
  }
}
// a flat face lit from the upper left
function faceGrad(g, x0, y0, x1, y1, base, k = 0.42) {
  const gr = g.createLinearGradient(x0, y0, x0 + (x1 - x0) * 0.5, y1);
  gr.addColorStop(0, rgb(tone(base, 0.5 * k / 0.42)));
  gr.addColorStop(0.45, rgb(base));
  gr.addColorStop(1, rgb(tone(base, -0.5 * k / 0.42)));
  return gr;
}
// a round steel bar, lit on the side that faces the light
function bar(g, x0, y0, x1, y1, w, base) {
  let dx = x1 - x0, dy = y1 - y0;
  const l = Math.hypot(dx, dy) || 1;
  let nx = -dy / l, ny = dx / l;
  if (nx * L3[0] + ny * L3[1] < 0) { nx = -nx; ny = -ny; }
  g.lineCap = 'round';
  const line = (o, lw, col) => {
    g.beginPath();
    g.moveTo(x0 + nx * o, y0 + ny * o);
    g.lineTo(x1 + nx * o, y1 + ny * o);
    g.lineWidth = lw;
    g.strokeStyle = col;
    g.stroke();
  };
  line(0, w, rgb(tone(base, -0.5)));
  line(w * 0.14, w * 0.62, rgb(base));
  line(w * 0.3, w * 0.2, rgb(tone(base, 0.6), 0.75));
}
function bolt(g, x, y, r = 0.85) {
  g.beginPath(); g.arc(x + 0.25, y + 0.3, r * 1.05, 0, TAU); g.fillStyle = 'rgba(14,20,22,.42)'; g.fill();
  g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = 'rgba(150,160,160,.75)'; g.fill();
  g.beginPath(); g.arc(x - r * 0.3, y - r * 0.32, r * 0.42, 0, TAU); g.fillStyle = 'rgba(236,240,232,.6)'; g.fill();
}
// a sheet-metal seam: a dark groove with a light lip below it
function seam(g, x0, y0, x1, y1, a = 1) {
  g.lineCap = 'butt';
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineWidth = 0.7; g.strokeStyle = `rgba(12,30,32,${0.42 * a})`; g.stroke();
  g.beginPath(); g.moveTo(x0 + 0.55, y0 + 0.6); g.lineTo(x1 + 0.55, y1 + 0.6); g.lineWidth = 0.5; g.strokeStyle = `rgba(214,232,224,${0.2 * a})`; g.stroke();
}
// a source-atop glaze over what is already drawn: warm light from the upper left, cool shade toward the lower right
function glaze(g, x0, y0, x1, y1, lightA, darkA) {
  g.save();
  g.globalCompositeOperation = 'source-atop';
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  gr.addColorStop(0, rgb(WARM, lightA));
  gr.addColorStop(0.45, rgb(WARM, 0));
  gr.addColorStop(0.55, rgb([30, 22, 14], 0));
  gr.addColorStop(1, rgb([30, 22, 14], darkA));
  g.fillStyle = gr;
  g.fillRect(Math.min(x0, x1) - 400, Math.min(y0, y1) - 400, Math.abs(x1 - x0) + 800, Math.abs(y1 - y0) + 800);
  g.restore();
}
// darken the lowest band of what is already drawn (ambient occlusion near the ground)
function baseShade(g, y0, y1, a) {
  g.save();
  g.globalCompositeOperation = 'source-atop';
  const gr = g.createLinearGradient(0, y0, 0, y1);
  gr.addColorStop(0, 'rgba(36,22,10,0)');
  gr.addColorStop(1, `rgba(36,22,10,${a})`);
  g.fillStyle = gr;
  g.fillRect(-500, y0, 1000, y1 - y0 + 20);
  g.restore();
}
// ground shadows go behind everything already drawn
function under(g, fn) {
  g.save();
  g.globalCompositeOperation = 'destination-over';
  fn();
  g.restore();
}

/* ================================================================ foliage */

// Leaf "stamps": small pre-drawn clusters of leaves in L tones x V variants, stamped to build leaf masses.
const LEAF = {
  mango: {
    S: 18,
    draw(g, r, s, st) {
      const n = 11 + ((r() * 5) | 0), L = [];
      for (let i = 0; i < n; i++) {
        const a = r() * TAU, d = 0.5 + r() * 2.3;
        const x = Math.cos(a) * d, y = Math.sin(a) * d * 0.8;
        let an = a + (r() - 0.5) * 0.7;
        an += angDiff(an, PI / 2) * 0.3;
        L.push([x, y, an, 4.2 + r() * 1.5, 1.5 + r() * 0.5, s + (-x * 0.55 - y * 0.8) * 0.035 + (r() - 0.5) * 0.2]);
      }
      L.sort((p, q) => p[5] - q[5]);
      for (const [x, y, an, len, wd, tn] of L) {
        const c = ramp(st, tn);
        g.beginPath(); lens(g, x, y, an, len, wd); g.fillStyle = rgb(c); g.fill();
        const ca = Math.cos(an), sa = Math.sin(an);
        g.beginPath(); g.moveTo(x + ca * len * 0.12, y + sa * len * 0.12); g.lineTo(x + ca * len * 0.86, y + sa * len * 0.86);
        g.lineWidth = 0.2; g.strokeStyle = rgb(mix(c, [214, 222, 176], 0.35), 0.4); g.stroke();
      }
    },
  },
  neem: {
    S: 24,
    draw(g, r, s, st) {
      const n = 4 + ((r() * 3) | 0), items = [], stems = [];
      for (let k = 0; k < n; k++) {
        let a = r() * TAU;
        a += angDiff(a, PI / 2) * 0.35;
        const bx = (r() - 0.5) * 2.4, by = (r() - 0.5) * 2.4, len = 5.4 + r() * 2, bend = (r() - 0.5) * 0.7;
        const tl = s + (r() - 0.5) * 0.12, m = 8 + ((r() * 4) | 0);
        const ca = Math.cos(a), sa = Math.sin(a);
        const P = (t) => [bx + ca * len * t - sa * bend * len * t * t * 0.5, by + sa * len * t + ca * bend * len * t * t * 0.5];
        stems.push([P(0), P(0.5), P(1), tl]);
        for (let j = 0; j <= m; j++) {
          const t = j < m ? (j + 0.6) / (m + 0.3) : 1;
          const [px, py] = P(t);
          const aa = a + bend * t;
          const side = j === m ? 0 : j % 2 ? 1 : -1;
          let la = aa + side * (1.0 + (r() - 0.5) * 0.3);
          la += angDiff(la, PI / 2) * 0.18;
          const ll = 2.3 * (1 - t * 0.3) * (0.85 + r() * 0.3);
          items.push([px, py, la, ll, 0.85, tl + (-px * 0.55 - py * 0.8) * 0.02 + (r() - 0.5) * 0.14]);
        }
      }
      for (const [a, b, c, tl] of stems) {
        g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(b[0] * 2 - (a[0] + c[0]) / 2, b[1] * 2 - (a[1] + c[1]) / 2, c[0], c[1]);
        g.lineWidth = 0.28; g.strokeStyle = rgb(ramp(st, tl - 0.25), 0.8); g.stroke();
      }
      items.sort((p, q) => p[5] - q[5]);
      for (const [x, y, an, len, wd, tn] of items) {
        g.beginPath(); lens(g, x, y, an, len, wd); g.fillStyle = rgb(ramp(st, tn)); g.fill();
      }
    },
  },
  babool: {
    S: 20,
    draw(g, r, s, st) {
      const sprays = 3 + ((r() * 3) | 0), items = [];
      for (let k = 0; k < sprays; k++) {   // feathery fronds: pinnae longest in the middle, so each frond is an oval
        const cx = (r() - 0.5) * 6, cy = (r() - 0.5) * 3.6;
        const a = (r() < 0.5 ? 0 : PI) + (r() - 0.5) * 0.9, len = 3.5 + r() * 2.5;
        const ca = Math.cos(a), sa = Math.sin(a), tl = s + (r() - 0.5) * 0.14;
        const m = 5 + ((r() * 3) | 0);
        for (let j = 0; j < m; j++) {
          const t = (j + 0.5) / m - 0.5, px = cx + ca * len * t, py = cy + sa * len * t;
          const pl = 2.3 * (1 - Math.abs(t) * 1.25) * (0.7 + r() * 0.5);
          for (const side of [-1, 1]) {
            let pa = a + side * (1.3 + (r() - 0.5) * 0.4);
            pa += angDiff(pa, PI / 2) * 0.22;
            const pc = Math.cos(pa), ps = Math.sin(pa), q = Math.max(2, Math.round(pl / 0.42));
            for (let i = 0; i < q; i++) {
              const u = ((i + 0.5) / q) * pl, qx = px + pc * u, qy = py + ps * u;
              items.push([qx, qy, pa + (i % 2 ? 1.2 : -1.2), 0.85, 0.4, tl + (-qx * 0.55 - qy * 0.8) * 0.03 + (r() - 0.5) * 0.16]);
            }
          }
        }
      }
      items.sort((p, q) => p[5] - q[5]);
      for (const [x, y, an, len, wd, tn] of items) {
        g.beginPath(); lens(g, x, y, an, len, wd); g.fillStyle = rgb(ramp(st, tn)); g.fill();
      }
    },
  },
  shrub: {
    S: 9,
    draw(g, r, s, st) {
      const n = 9 + ((r() * 4) | 0), L = [];
      for (let i = 0; i < n; i++) {
        const a = r() * TAU, d = r() * 1.1;
        const x = Math.cos(a) * d, y = Math.sin(a) * d;
        L.push([x, y, a + (r() - 0.5) * 0.8, 1.8 + r() * 0.8, 1.0, s + (-x * 0.55 - y * 0.8) * 0.06 + (r() - 0.5) * 0.2]);
      }
      L.sort((p, q) => p[5] - q[5]);
      for (const [x, y, an, len, wd, tn] of L) {
        g.beginPath(); lens(g, x, y, an, len, wd); g.fillStyle = rgb(ramp(st, tn)); g.fill();
      }
    },
  },
};

const STOPS = {
  mango: [[22, 36, 22], [34, 54, 30], [50, 74, 38], [76, 100, 48], [114, 130, 66], [162, 166, 100]],
  neem: [[30, 46, 24], [48, 72, 34], [74, 100, 44], [108, 134, 58], [148, 162, 84], [192, 192, 122]],
  babool: [[30, 38, 26], [46, 58, 36], [68, 80, 48], [96, 106, 64], [134, 140, 92], [174, 172, 126]],
  shrub: [[40, 46, 26], [62, 72, 38], [90, 98, 52], [124, 128, 72], [160, 158, 102], [198, 192, 138]],
};
const BARK = {
  mango: [[40, 32, 26], [84, 70, 56], [140, 124, 104]],
  neem: [[50, 42, 34], [102, 88, 72], [162, 146, 122]],
  babool: [[30, 25, 22], [62, 51, 44], [112, 98, 84]],
};

function leafAtlas(B, kind, st, seed) {
  const L = 8, V = 4, cell = Math.max(2, Math.ceil(kind.S * B));
  const S = cell / B;
  const c = cv(cell * V, cell * L), g = c.getContext('2d'), r = rng(seed);
  for (let lv = 0; lv < L; lv++) {
    for (let v = 0; v < V; v++) {
      g.setTransform(B, 0, 0, B, (v + 0.5) * cell, (lv + 0.5) * cell);
      g.save();
      g.beginPath(); g.rect(-S / 2, -S / 2, S, S); g.clip();
      kind.draw(g, r, 0.04 + (lv / (L - 1)) * 0.92, st);
      g.restore();
    }
  }
  return { c, cell, S, L, V };
}
function stampAt(g, at, lv, v, x, y, rot, sc) {
  g.save();
  g.translate(x, y);
  if (rot) g.rotate(rot);
  g.scale(sc, sc);
  g.drawImage(at.c, v * at.cell, lv * at.cell, at.cell, at.cell, -at.S / 2, -at.S / 2, at.S, at.S);
  g.restore();
}

// Paint leaf masses. Each clump: { x, y, r, ry, n: [nx, ny, nz] (its place on the crown), d: 0..1 (1 = nearest) }
function paintCanopy(g, at, clumps, o) {
  const r = o.rng;
  const ao = (y) => o.ao * clamp((y - o.cy) / o.ry, 0, 1.3);
  if (o.base > 0 && !o.blobs) o.blobs = [0.04, 0.14, 0.26].map((s) => blobCanvas(64, ramp(o.stops, s), 1));
  for (const cl of clumps) {
    const ry = cl.ry || cl.r, gn = cl.n;
    if (o.base > 0 && Math.hypot(gn[0], gn[1]) < 0.74) {   // a soft dark mass inside the crown (not at its rim, where it would show as a halo)
      const sh = lit3(gn[0], gn[1], gn[2]);
      const k = clamp(Math.round(1 + sh * 1.4 - ao(cl.y) * 3 + (cl.d - 0.5)), 0, 2);
      g.globalAlpha = o.base;
      g.drawImage(o.blobs[k], cl.x - cl.r * 0.66, cl.y - ry * 0.66, cl.r * 1.32, ry * 1.32);
      g.globalAlpha = 1;
    }
    const cnt = Math.max(3, Math.round((o.dens * cl.r * ry * PI) / (at.S * at.S * 0.3)));
    const list = [];
    for (let i = 0; i < cnt; i++) {
      const a = r() * TAU, d = Math.sqrt(r());
      const lx = Math.cos(a) * d, ly = Math.sin(a) * d, lz = Math.sqrt(Math.max(0, 1 - d * d));
      const sh = lit3(gn[0] * 0.55 + lx * 0.8, gn[1] * 0.55 + ly * 0.8, gn[2] * 0.55 + lz * 0.8);
      const x = cl.x + lx * cl.r, y = cl.y + ly * ry;
      const tn = o.t0 + o.tk * sh - (1 - lz) * 0.1 - ao(y) + (cl.d - 0.6) * o.dk + (r() - 0.5) * 0.12;
      list.push([x, y, tn]);
    }
    list.sort((p, q) => p[2] - q[2]);
    for (const [x, y, tn] of list) {
      const lv = clamp(Math.round(clamp(tn, 0, 1) * (at.L - 1)), 0, at.L - 1);
      stampAt(g, at, lv, (r() * at.V) | 0, x, y, (r() - 0.5) * o.rot, o.sc0 + r() * o.sc1);
    }
  }
}

// A tapering limb or trunk through pts: base colour, a core shadow on the far side, a lit edge, bark streaks.
function limb(g, pts, w0, w1, cols, r, o = {}) {
  const P = spline(pts, 8), n = P.length;
  const A = [], Bs = [], W = [], N = [];
  const mi = n >> 1;
  let mdx = P[Math.min(n - 1, mi + 1)][0] - P[Math.max(0, mi - 1)][0], mdy = P[Math.min(n - 1, mi + 1)][1] - P[Math.max(0, mi - 1)][1];
  const flip = -mdy * L3[0] + mdx * L3[1] < 0 ? -1 : 1;
  let len = 0;
  for (let i = 0; i < n; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    dx /= l; dy /= l;
    if (i) len += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    const f = i / (n - 1);
    const w = (lerp(w0, w1, Math.pow(f, o.taper || 0.75)) + (o.flare || 0) * Math.exp(-f * 16)) / 2;
    const nx = -dy * flip, ny = dx * flip;
    A.push([P[i][0] + nx * w, P[i][1] + ny * w]);
    Bs.push([P[i][0] - nx * w, P[i][1] - ny * w]);
    W.push(w); N.push([nx, ny]);
  }
  g.beginPath();
  g.moveTo(A[0][0], A[0][1]);
  for (let i = 1; i < n; i++) g.lineTo(A[i][0], A[i][1]);
  g.arc(P[n - 1][0], P[n - 1][1], W[n - 1], Math.atan2(N[n - 1][1], N[n - 1][0]), Math.atan2(-N[n - 1][1], -N[n - 1][0]), flip > 0);
  for (let i = n - 1; i >= 0; i--) g.lineTo(Bs[i][0], Bs[i][1]);
  g.closePath();
  g.fillStyle = rgb(cols[1]);
  g.fill();
  g.save();
  g.clip();
  g.lineCap = 'round';
  for (let i = 0; i < n - 1; i++) {   // core shadow
    g.beginPath();
    g.moveTo(P[i][0] - N[i][0] * W[i] * 0.62, P[i][1] - N[i][1] * W[i] * 0.62);
    g.lineTo(P[i + 1][0] - N[i + 1][0] * W[i + 1] * 0.62, P[i + 1][1] - N[i + 1][1] * W[i + 1] * 0.62);
    g.lineWidth = W[i] * 1.05; g.strokeStyle = rgb(cols[0], 0.62); g.stroke();
  }
  for (let i = 0; i < n - 1; i++) {   // lit edge
    g.beginPath();
    g.moveTo(P[i][0] + N[i][0] * W[i] * 0.55, P[i][1] + N[i][1] * W[i] * 0.55);
    g.lineTo(P[i + 1][0] + N[i + 1][0] * W[i + 1] * 0.55, P[i + 1][1] + N[i + 1][1] * W[i + 1] * 0.55);
    g.lineWidth = W[i] * 0.42; g.strokeStyle = rgb(cols[2], 0.5); g.stroke();
  }
  const streaks = Math.round(len * (o.bark || 0.9) * (W[0] / 6 + 0.5));
  for (let k = 0; k < streaks; k++) {   // bark
    const i0 = (r() * (n - 2)) | 0, i1 = Math.min(n - 1, i0 + 1 + ((r() * 4) | 0)), f = (r() * 2 - 1) * 0.85;
    g.beginPath();
    for (let i = i0; i <= i1; i++) {
      const x = P[i][0] + N[i][0] * W[i] * f + (r() - 0.5) * 0.4, y = P[i][1] + N[i][1] * W[i] * f;
      i === i0 ? g.moveTo(x, y) : g.lineTo(x, y);
    }
    const lightSide = f > 0.2 && r() < 0.5;
    g.lineWidth = 0.3 + r() * 0.6;
    g.strokeStyle = lightSide ? rgb(cols[2], 0.3) : rgb(cols[0], 0.35 + r() * 0.25);
    g.stroke();
  }
  if (o.shadeY !== undefined) {   // shade cast by the crown onto the top of the trunk
    const gr = g.createLinearGradient(0, o.shadeY, 0, o.shadeY + (o.shadeH || 40));
    gr.addColorStop(0, 'rgba(16,14,10,.62)');
    gr.addColorStop(1, 'rgba(16,14,10,0)');
    g.fillStyle = gr;
    g.fillRect(-400, o.shadeY - 300, 800, 300 + (o.shadeH || 40));
  }
  g.restore();
}

function crownGlaze(g, cx, cy, rx, ry) {
  g.save();
  g.globalCompositeOperation = 'source-atop';
  const gr = g.createRadialGradient(cx - rx * 0.45, cy - ry * 0.6, 0, cx - rx * 0.2, cy - ry * 0.2, rx * 1.5);
  gr.addColorStop(0, 'rgba(255,236,186,.14)');
  gr.addColorStop(0.45, 'rgba(255,236,186,0)');
  gr.addColorStop(0.8, 'rgba(14,22,24,.08)');
  gr.addColorStop(1, 'rgba(14,22,24,.2)');
  g.fillStyle = gr;
  g.fillRect(cx - rx * 2, cy - ry * 3, rx * 4, ry * 6);
  g.restore();
}

function treeShadow(g, cx, rx) {
  under(g, () => {
    softEllipse(g, 2, 0.5, 20, 4.5, SH, 0.5);
    softEllipse(g, cx, 1.5, rx, 9, SH, 0.24);
  });
}

function paintMango(g, B) {
  const r = rng(4101), at = leafAtlas(B, LEAF.mango, STOPS.mango, 11);
  const cx = 2, cy = -142, RX = 108, RY = 74;
  const cl = [];
  for (let guard = 0; cl.length < 72 && guard < 4000; guard++) {
    const px = r() * 2 - 1, py = r() * 2 - 1;
    if (px * px + py * py > 1 || py > 0.74) continue;
    const back = cl.length >= 52;
    const zz = Math.sqrt(Math.max(0, 1 - px * px - py * py));
    const z = back ? -zz * 0.7 : zz;
    const rad = lerp(30, 18, Math.hypot(px, py)) * (0.8 + r() * 0.45);
    cl.push({ x: cx + px * RX, y: cy + py * RY, r: rad, ry: rad * 0.88, n: [px, py * 1.1, z], d: back ? 0 : 0.5 + z * 0.5 });
  }
  cl.sort((a, b) => a.n[2] - b.n[2]);
  const opt = { stops: STOPS.mango, t0: 0.4, tk: 0.52, ao: 0.24, cy, ry: RY, dk: 0.28, base: 0.95, dens: 1.25, rot: 1.0, sc0: 0.85, sc1: 0.35, rng: r };
  paintCanopy(g, at, cl.filter((c) => c.n[2] < 0), opt);
  limbs(g, [
    [[[1, 3], [0, -28], [-2, -60], [4, -96], [-2, -132], [6, -166]], 24, 4, { flare: 14, shadeY: -78, shadeH: 46 }],
    [[[-3, -54], [-24, -82], [-48, -110], [-70, -134]], 13, 4, { shadeY: -96, shadeH: 30 }],
    [[[2, -52], [26, -80], [54, -102], [80, -122]], 12, 4, { shadeY: -96, shadeH: 30 }],
    [[[-38, -98], [-60, -104], [-86, -104]], 4.5, 1.8],
    [[[40, -92], [60, -104], [76, -120]], 4.5, 1.8],
  ], BARK.mango, r);
  paintCanopy(g, at, cl.filter((c) => c.n[2] >= 0), opt);
  crownGlaze(g, cx, cy, RX, RY);
  treeShadow(g, 24, 118);
}

// draw a list of limbs parent-first in the list; painted children-first so each parent covers its children's roots
function limbs(g, list, bc, r) {
  for (let i = list.length - 1; i >= 0; i--) {
    const [pts, w0, w1, o] = list[i];
    limb(g, pts, w0, w1, bc, r, o || {});
  }
}
const ends = (list) => list.map((l) => l[0][l[0].length - 1]);

// leaf clumps gathered round branch ends (tips), plus a few darker inner masses behind
function tipClumps(r, tips, cx, cy, RX, RY, o) {
  const cl = [];
  for (const [tx, ty] of tips) {
    const m = o.per[0] + ((r() * (o.per[1] - o.per[0] + 1)) | 0);
    for (let k = 0; k < m; k++) {
      const x = k === 0 ? tx : tx + (r() - 0.5) * o.spread, y = k === 0 ? ty - 3 : ty + (r() - 0.5) * o.spread * 0.75;
      const px = clamp((x - cx) / RX, -1, 1), py = clamp((y - cy) / RY, -1, 1);
      const zz = Math.sqrt(Math.max(0.05, 1 - Math.min(1, px * px + py * py)));
      const z = k === 0 ? 0.7 * zz : (r() * 1.6 - 0.6) * zz;
      const rad = o.rad[0] + r() * (o.rad[1] - o.rad[0]);
      cl.push({ x, y, r: rad, ry: rad * (o.flat || 0.85), n: [px, py, z], d: 0.5 + z * 0.5 });
    }
  }
  for (let k = 0; k < (o.inner || 0); k++) {
    const a = r() * TAU, d = Math.sqrt(r()) * 0.72, px = Math.cos(a) * d, py = Math.sin(a) * d * 0.8 - 0.08;
    const rad = o.rad[1] * (0.9 + r() * 0.3);
    cl.push({ x: cx + px * RX, y: cy + py * RY, r: rad, ry: rad * (o.flat || 0.85), n: [px, py, -0.6], d: 0.1 });
  }
  return cl.sort((a, b) => a.n[2] - b.n[2]);
}

function paintNeem(g, B) {
  const r = rng(5203), at = leafAtlas(B, LEAF.neem, STOPS.neem, 23);
  const cx = 0, cy = -178, RX = 116, RY = 64;
  const L = [
    [[[1, 3], [3, -40], [0, -75], [-2, -100], [1, -132], [-5, -170], [-2, -206]], 19, 3.6, { flare: 10, shadeY: -122, shadeH: 46 }],
    [[[-2, -94], [-22, -120], [-52, -140], [-84, -150]], 10, 4, { shadeY: -170, shadeH: 30 }],
    [[[0, -94], [24, -118], [54, -136], [86, -148]], 9.5, 4, { shadeY: -170, shadeH: 30 }],
    [[[-40, -133], [-50, -160], [-60, -188]], 5, 2],
    [[[-70, -146], [-96, -151], [-112, -162]], 4.5, 1.8],
    [[[-3, -160], [-26, -190], [-40, -214]], 4.5, 1.8],
    [[[-3, -176], [16, -200], [30, -226]], 4.5, 1.8],
    [[[40, -128], [52, -158], [56, -190]], 5, 2],
    [[[72, -144], [98, -150], [114, -163]], 4.5, 1.8],
    [[[-55, -175], [-76, -188], [-92, -196]], 2.6, 1.2],
    [[[55, -174], [78, -188], [94, -194]], 2.6, 1.2],
    [[[-26, -190], [-10, -222], [-8, -238]], 2.6, 1.2],
  ];
  const cl = tipClumps(r, ends(L), cx, cy, RX, RY, { per: [4, 6], spread: 34, rad: [15, 25], inner: 12 });
  const opt = { stops: STOPS.neem, t0: 0.42, tk: 0.5, ao: 0.2, cy, ry: RY, dk: 0.3, base: 0.36, dens: 1.15, rot: 1.2, sc0: 0.85, sc1: 0.3, rng: r };
  paintCanopy(g, at, cl.filter((c) => c.n[2] < 0.05), opt);
  limbs(g, L, BARK.neem, r);
  paintCanopy(g, at, cl.filter((c) => c.n[2] >= 0.05), opt);
  crownGlaze(g, cx, cy, RX, RY);
  treeShadow(g, 26, 120);
}

function paintBabool(g, B) {
  const r = rng(6307), at = leafAtlas(B, LEAF.babool, STOPS.babool, 31);
  const L = [
    [[[1, 3], [-3, -46], [-1, -94], [-7, -130], [-3, -186], [4, -232], [10, -258]], 14, 2.6, { flare: 8, bark: 1.4 }],
    [[[-7, -124], [-32, -168], [-60, -196], [-84, -208]], 8, 2.6, { bark: 1.2 }],
    [[[-6, -124], [22, -168], [58, -194], [88, -205]], 7, 2.6, { bark: 1.2 }],
    [[[-38, -174], [-46, -208], [-40, -236]], 3.4, 1.3],
    [[[36, -178], [46, -210], [50, -232]], 3.4, 1.3],
    [[[2, -208], [-14, -246], [-22, -268]], 3.4, 1.3],
    [[[6, -222], [32, -246], [60, -254]], 3, 1.2],
    [[[-66, -199], [-86, -207], [-100, -210]], 2.8, 1.1],
    [[[70, -199], [90, -205], [102, -205]], 2.6, 1.1],
    [[[-34, -171], [-56, -214], [-80, -228]], 2.6, 1.1],
  ];
  const pads = [
    { cx: 8, cy: -254, rx: 116, ry: 22 },
    { cx: -84, cy: -210, rx: 48, ry: 13 },
    { cx: 90, cy: -206, rx: 44, ry: 13 },
    { cx: -10, cy: -272, rx: 64, ry: 11 },
    { cx: 50, cy: -234, rx: 40, ry: 10 },
    { cx: -52, cy: -234, rx: 38, ry: 10 },
  ];
  const cl = [];
  for (const p of pads) {
    const m = Math.round(p.rx / 3.4);
    for (let k = 0; k < m; k++) {
      const a = r() * TAU, d = Math.sqrt(r());
      const px = Math.cos(a) * d, py = Math.sin(a) * d;
      const back = r() < 0.3;
      const zz = Math.sqrt(Math.max(0, 1 - d * d));
      const rad = 11 + r() * 8;
      cl.push({ x: p.cx + px * p.rx * 0.88, y: p.cy + py * p.ry * 0.75, r: rad, ry: rad * 0.46, n: [px * 0.7, py * 1.2 - 0.4, back ? -zz : zz], d: back ? 0.1 : 0.5 + zz * 0.5 });
    }
  }
  for (const [x, y] of ends(L)) {
    const rad = 12 + r() * 5;
    cl.push({ x: x + (r() - 0.5) * 4, y: y - 2, r: rad, ry: rad * 0.5, n: [x / 120, -0.5, 0.6], d: 0.8 });
  }
  cl.sort((a, b) => a.n[2] - b.n[2]);
  const opt = { stops: STOPS.babool, t0: 0.44, tk: 0.5, ao: 0.0, cy: -250, ry: 30, dk: 0.3, base: 0.3, dens: 2.0, rot: 0.5, sc0: 0.85, sc1: 0.3, rng: r };
  paintCanopy(g, at, cl.filter((c) => c.n[2] < 0), opt);
  limbs(g, L, BARK.babool, r);
  paintCanopy(g, at, cl.filter((c) => c.n[2] >= 0), opt);
  crownGlaze(g, 10, -246, 120, 40);
  treeShadow(g, 30, 116);
}

function paintShrub(g, B) {
  const r = rng(7411), at = leafAtlas(B, LEAF.shrub, STOPS.shrub, 41);
  const bc = BARK.neem;
  for (const [x, y] of [[-14, -14], [-6, -22], [4, -24], [13, -15], [0, -12]]) {
    limb(g, [[x * 0.15, 0], [x * 0.5, y * 0.5], [x, y]], 1.6, 0.7, bc, r, { bark: 0.2 });
  }
  const cl = [];
  const spots = [[-12, -13, 9], [12, -12, 9], [-5, -21, 10], [6, -22, 10], [0, -14, 10], [-17, -7, 6], [17, -7, 6], [0, -28, 7]];
  for (const [x, y, rad] of spots) {
    const px = x / 20, py = (y + 15) / 15;
    cl.push({ x, y, r: rad, ry: rad * 0.85, n: [px, py, Math.sqrt(Math.max(0.1, 1 - px * px - py * py))], d: 0.6 });
  }
  cl.sort((a, b) => a.y - b.y);
  paintCanopy(g, at, cl, { stops: STOPS.shrub, t0: 0.38, tk: 0.5, ao: 0.25, cy: -16, ry: 14, dk: 0.1, base: 0.85, dens: 1.4, rot: 2, sc0: 0.8, sc1: 0.4, rng: r });
  baseShade(g, -10, 0, 0.35);
  under(g, () => {
    softEllipse(g, 2, 0.5, 22, 3.5, SH, 0.5);
    softEllipse(g, 8, 1.5, 26, 5, SH, 0.18);
  });
}

function paintGrass(g) {
  const r = rng(8521);
  const blades = [];
  for (let i = 0; i < 54; i++) {
    const x = (r() - 0.5) * 14;
    const a = (x / 7) * 0.5 + (r() - 0.5) * 1.5;
    const len = (27 - Math.abs(a) * 9) * (0.55 + r() * 0.5);
    const dry = r() < 0.62;
    blades.push({ x, a, len, w: 0.9 + r() * 0.6, bend: Math.sign(a || 1) * (0.3 + r() * 0.7) * (len / 26), dry, tn: r() });
  }
  blades.sort((p, q) => p.tn - q.tn);
  const DRY = [[118, 94, 54], [168, 140, 86], [206, 180, 122], [230, 210, 158]];
  const GRN = [[54, 62, 30], [88, 98, 48], [126, 132, 70], [160, 162, 100]];
  for (const b of blades) {
    const cx = b.x + Math.sin(b.a) * b.len * 0.55, cy = -Math.cos(b.a) * b.len * 0.55;
    const tx = cx + Math.sin(b.a + b.bend) * b.len * 0.5, ty = cy - Math.cos(b.a + b.bend) * b.len * 0.5;
    const s = 0.25 + b.tn * 0.5 + (b.a < 0 ? 0.15 : -0.05);
    const gr = g.createLinearGradient(b.x, 0, tx, ty);
    const st = b.dry ? DRY : GRN;
    gr.addColorStop(0, rgb(ramp(st, s - 0.3)));
    gr.addColorStop(1, rgb(ramp(st, s + 0.15)));
    g.beginPath();
    g.moveTo(b.x - b.w / 2, 0);
    g.quadraticCurveTo(cx - b.w * 0.25, cy, tx, ty);
    g.quadraticCurveTo(cx + b.w * 0.25, cy, b.x + b.w / 2, 0);
    g.closePath();
    g.fillStyle = gr;
    g.fill();
  }
  for (let i = 0; i < 6; i++) {   // a few seed stalks
    const x = (r() - 0.5) * 10, a = (r() - 0.5) * 0.7, len = 24 + r() * 8;
    const tx = x + Math.sin(a) * len, ty = -Math.cos(a) * len;
    g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + Math.sin(a) * len * 0.5, -len * 0.55, tx, ty);
    g.lineWidth = 0.35; g.strokeStyle = 'rgba(176,150,98,.9)'; g.stroke();
    g.beginPath(); lens(g, tx, ty, a - PI / 2 + (r() - 0.5) * 0.3, 4 + r() * 2, 1.1, 0.4);
    g.fillStyle = rgb(ramp(DRY, 0.6 + r() * 0.3)); g.fill();
  }
  baseShade(g, -7, 0, 0.4);
  under(g, () => {
    softEllipse(g, 1, 0.5, 14, 2.6, SH, 0.5);
    softEllipse(g, 8, 1.5, 22, 4, SH, 0.16);
  });
}

/* ================================================================ harvest: stack, heap, bhusa, sacks */

const STRAW = [[78, 54, 24], [132, 96, 46], [178, 140, 76], [214, 180, 112], [236, 210, 148], [250, 232, 182]];

function wheatEar(g, x, y, a, len, wid, col, dark) {
  g.beginPath(); lens(g, x, y, a, len, wid, 0.5); g.fillStyle = rgb(col); g.fill();
  const c = Math.cos(a), s = Math.sin(a), px = -s * wid * 0.3, py = c * wid * 0.3;
  g.beginPath();
  for (let i = 0; i <= 5; i++) {
    const t = 0.16 + i * 0.13, sd = i % 2 ? 1 : -1;
    const X = x + c * len * t + px * sd, Y = y + s * len * t + py * sd;
    i ? g.lineTo(X, Y) : g.moveTo(X, Y);
  }
  g.lineWidth = 0.3; g.strokeStyle = rgb(dark, 0.42); g.stroke();
}

function paintStack(g) {
  const r = rng(9001);
  const HW = 124, H = 146;
  const lump = (x) => 1 + 0.035 * Math.sin(x * 0.045 + 0.8) + 0.02 * Math.sin(x * 0.13 + 2.1);
  const prof = (x) => -H * lump(x) * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(x) / HW), 2.4)), 0.5);
  const halfAt = (y) => HW * Math.pow(Math.max(0, 1 - (y / H) * (y / H)), 1 / 2.4);
  const light = (x, y) => {
    const nx = clamp(x / HW, -1, 1), ny = clamp(y / H, -1, 0), nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
    return { nx, ny, nz, s: 0.3 + 0.55 * lit3(nx, ny, nz + 0.25) };
  };
  const inside = () => {   // a random point on the face of the stack
    for (;;) {
      const x = (r() * 2 - 1) * HW, y = prof(x) * r();
      if (y > prof(x) + 1) return [x, y];
    }
  };
  // the mass of straw under the ears
  g.beginPath(); g.moveTo(-HW, 0);
  for (let i = 0; i <= 80; i++) { const x = -HW + (2 * HW * i) / 80; g.lineTo(x, prof(x) + 2); }
  g.closePath();
  const gr = g.createRadialGradient(-46, -112, 6, -20, -70, 200);
  gr.addColorStop(0, rgb([200, 162, 92])); gr.addColorStop(0.5, rgb([160, 122, 62])); gr.addColorStop(1, rgb([96, 68, 32]));
  g.fillStyle = gr; g.fill();
  const NB = 8, bucket = [];
  for (let k = 0; k < NB; k++) bucket.push([]);
  for (let i = 0; i < 2600; i++) {   // stalks, drooping outward
    const [x, y] = inside(), L = light(x, y);
    const a = Math.atan2(y + H * 0.42 + 40, x) + (r() - 0.5) * 0.9, l = 4 + r() * 7;
    const tn = L.s - 0.12 + (r() - 0.5) * 0.3;
    bucket[clamp(Math.round(tn * (NB - 1)), 0, NB - 1)].push([x, y, Math.cos(a) * l, Math.sin(a) * l]);
  }
  g.lineCap = 'round';
  for (let k = 0; k < NB; k++) {
    g.beginPath();
    for (const [x, y, dx, dy] of bucket[k]) { g.moveTo(x, y); g.lineTo(x + dx, y + dy); }
    g.lineWidth = 0.55; g.strokeStyle = rgb(ramp(STRAW, k / (NB - 1)), 0.8); g.stroke();
  }
  // courses of sheaves from the bottom up: ears point outward and droop over the course below
  const R = 8, tier = (k, x) => -H * ((k + 0.62) / R) * 0.98 + 2.6 * Math.sin(x * 0.045 + k * 1.7) + 1.5 * Math.sin(x * 0.11 + k);
  for (let k = 0; k < R; k++) {
    const y0 = tier(k, 0), half = halfAt(y0) + 2;
    for (let x = -half; x < half; x += 5) {   // shade under the overhang of this course
      const y = tier(k, x) + 4;
      if (y < prof(x) + 3) continue;
      softEllipse(g, x + 2, y, 8, 3.2, [52, 34, 14], 0.06 + r() * 0.1);
    }
  }
  const ears = [];
  for (let k = 0; k < R; k++) {
    const half = halfAt(tier(k, 0)) + 3, n = Math.round(half * 2 * 0.95);
    for (let i = 0; i < n; i++) {
      const x = (r() * 2 - 1) * half, y = tier(k, x) - r() * 7;
      if (y < prof(x) - 2 || y > -1) continue;
      ears.push([x, y, k]);
    }
  }
  for (let x = -70; x <= 70; x += 3.2) ears.push([x + (r() - 0.5) * 3, prof(x) + 2 + r() * 4, R]);   // the crown
  ears.sort((p, q) => p[2] - q[2] || q[1] - p[1]);
  const awns = [];
  for (const [x, y, k] of ears) {
    const L = light(x, y);
    let vx = x, vy = y + H * 0.42;
    const vl = Math.hypot(vx, vy) || 1;
    vx /= vl; vy /= vl;
    const a = Math.atan2(vy + (k === R ? 0.05 : 0.55), vx) + (r() - 0.5) * 0.9;
    const fore = 0.62 + 0.38 * (1 - L.nz * 0.8), len = (7 + r() * 3.2) * fore, wid = 1.9 + r() * 0.6;
    const tn = L.s + (r() - 0.5) * 0.26;
    wheatEar(g, x, y, a, len, wid, ramp(STRAW, tn), ramp(STRAW, tn - 0.4));
    const c = Math.cos(a), s = Math.sin(a);
    for (let q = 0; q < 3; q++) {
      const t = 0.6 + q * 0.18, sd = q % 2 ? 1 : -1, aa = a + sd * (0.05 + q * 0.04) + (r() - 0.5) * 0.1, al = (6 + r() * 4) * fore;
      const sx = x + c * len * t - s * sd * 0.5, sy = y + s * len * t + c * sd * 0.5;
      awns.push([sx, sy, sx + Math.cos(aa) * al, sy + Math.sin(aa) * al, tn]);
    }
  }
  for (let k = 0; k < 4; k++) {
    g.beginPath();
    for (const [x0, y0, x1, y1, tn] of awns) {
      if (clamp(Math.floor(tn * 4), 0, 3) !== k) continue;
      g.moveTo(x0, y0); g.lineTo(x1, y1);
    }
    g.lineWidth = 0.24; g.strokeStyle = rgb(ramp(STRAW, 0.35 + k * 0.17), 0.6); g.stroke();
  }
  for (let i = 0; i < 18; i++) {   // stray stalks sticking out of the edge
    const x = (r() * 2 - 1) * HW * 0.98, y = prof(x) + 3 + r() * 6, L = light(x, y);
    const a = Math.atan2(y + H * 0.3, x) + (r() - 0.5) * 0.8, l = 5 + r() * 7;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.lineWidth = 0.5; g.strokeStyle = rgb(ramp(STRAW, L.s + 0.1), 0.8); g.stroke();
  }
  // unified light, and the dim foot of the stack
  glaze(g, -HW, -H, HW, 0, 0.1, 0.28);
  baseShade(g, -30, 2, 0.45);
  // straw and stray ears dropped on the floor
  for (let i = 0; i < 70; i++) {
    const x = (r() - 0.5) * 250, y = -1 + r() * 5, a = (r() - 0.5) * 0.5 + (r() < 0.5 ? 0 : PI), l = 5 + r() * 9;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.3);
    g.lineWidth = 0.4 + r() * 0.3; g.strokeStyle = rgb(ramp(STRAW, 0.45 + r() * 0.45), 0.8); g.stroke();
  }
  for (let i = 0; i < 9; i++) {
    const x = (r() - 0.5) * 250, y = 1 + r() * 4;
    wheatEar(g, x, y, (r() < 0.5 ? 0 : PI) + (r() - 0.5) * 0.6, 6.5, 1.9, ramp(STRAW, 0.6 + r() * 0.2), ramp(STRAW, 0.2));
  }
  under(g, () => {
    softEllipse(g, 4, 0, 132, 6, SH, 0.55);
    softEllipse(g, 16, 1.5, 128, 8.5, SH, 0.3);
  });
}

function paintHeap(g) {
  const r = rng(515);
  const HW = 65, H = 48;
  const prof = (x) => { const u = Math.min(1, Math.abs(x) / HW); return -H * Math.pow(Math.max(0, 1 - Math.pow(u, 1.6)), 1.25); };
  const GR = [[84, 52, 18], [132, 90, 38], [178, 130, 60], [208, 162, 88], [232, 198, 130], [248, 224, 170]];
  g.beginPath(); g.moveTo(-HW, 0);
  for (let i = 0; i <= 60; i++) { const x = -HW + (2 * HW * i) / 60; g.lineTo(x, prof(x)); }
  g.closePath();
  let gr = g.createLinearGradient(-HW, 0, HW, 0);
  gr.addColorStop(0, rgb([176, 128, 58])); gr.addColorStop(0.32, rgb([206, 160, 86])); gr.addColorStop(0.55, rgb([182, 134, 62])); gr.addColorStop(1, rgb([112, 76, 32]));
  g.fillStyle = gr; g.fill();
  const shade = (x, y) => {
    const u = x / HW, v = -y / H;
    return 0.56 - 0.38 * u + 0.14 * v - 0.2 * clamp((y + 7) / 7, 0, 1);
  };
  const N = 4200;
  for (let i = 0; i < N; i++) {
    const x = (r() * 2 - 1) * HW, top = prof(x);
    const y = top * (1 - Math.pow(r(), 1.15)) + 0.4;
    if (y < top - 0.3) continue;
    const tn = shade(x, y) + (r() - 0.5) * 0.42;
    const a = r() * PI, len = 1.25 + r() * 0.4, wid = 0.72 + r() * 0.14;
    const c = Math.cos(a), s = Math.sin(a);
    g.beginPath(); g.ellipse(x, y, len / 2, wid / 2, a, 0, TAU); g.fillStyle = rgb(ramp(GR, tn)); g.fill();
    if (tn > 0.45) {
      g.beginPath(); g.arc(x - 0.2, y - 0.18, 0.24, 0, TAU); g.fillStyle = rgb([255, 240, 200], 0.45); g.fill();
    } else if (r() < 0.5) {
      g.beginPath(); g.moveTo(x - c * len * 0.3, y - s * len * 0.3); g.lineTo(x + c * len * 0.3, y + s * len * 0.3);
      g.lineWidth = 0.16; g.strokeStyle = 'rgba(70,40,12,.5)'; g.stroke();
    }
  }
  glaze(g, -HW, -H, HW * 0.6, 0, 0.08, 0.22);
  baseShade(g, -10, 1, 0.38);
  for (let i = 0; i < 90; i++) {   // spilled grain round the foot
    const side = r() < 0.5 ? -1 : 1, x = side * (HW - 8 + Math.pow(r(), 1.5) * 12), y = -1 + r() * 4;
    g.beginPath(); g.ellipse(x, y, 0.65, 0.38, r() * PI, 0, TAU); g.fillStyle = rgb(ramp(GR, 0.35 + r() * 0.35)); g.fill();
  }
  under(g, () => {
    softEllipse(g, 1, 0, HW + 3, 4, SH, 0.55);
    softEllipse(g, 4, 1.5, HW + 4, 5.5, SH, 0.28);
  });
}

function paintChaff(g, B) {
  const r = rng(733);
  const HW = 108, H = 84;
  const prof = (x) => {
    const u = Math.min(1, Math.abs(x) / HW);
    return -H * Math.pow(Math.max(0, 1 - u * u), 0.8) * (1 + 0.05 * Math.sin(x * 0.07 + 1) + 0.035 * Math.sin(x * 0.19 + 2));
  };
  const CH = [[132, 104, 62], [176, 146, 92], [210, 182, 124], [232, 210, 158], [244, 230, 188], [250, 242, 214]];
  const shadeAt = (x, y) => {
    const nx = x / (HW * 1.05), ny = y / (H * 1.1), nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
    return 0.32 + 0.52 * lit3(nx, ny - 0.15, nz + 0.2) - 0.25 * clamp((y + 12) / 12, 0, 1);
  };
  g.beginPath(); g.moveTo(-HW, 0);
  for (let i = 0; i <= 72; i++) { const x = -HW + (2 * HW * i) / 72; g.lineTo(x, prof(x) + 3); }
  g.closePath();
  const gr = g.createRadialGradient(-40, -64, 4, -10, -36, 150);
  gr.addColorStop(0, rgb(CH[3])); gr.addColorStop(0.55, rgb(CH[2])); gr.addColorStop(1, rgb(CH[1]));
  g.fillStyle = gr; g.fill();
  // soft, fluffy edge
  const blobs = [];
  for (let k = 0; k < 6; k++) blobs.push(blobCanvas(Math.max(8, Math.ceil(16 * B)), ramp(CH, 0.2 + k * 0.16), 0.9));
  for (let i = 0; i < 150; i++) {
    const x = (r() * 2 - 1) * HW * 0.98, y = prof(x) + 2 + r() * 6;
    const tn = shadeAt(x, y) + (r() - 0.5) * 0.1, k = clamp(Math.round(tn * 5), 0, 5), s = 4 + r() * 5;
    g.globalAlpha = 0.55;
    g.drawImage(blobs[k], x - s, y - s * 0.8, s * 2, s * 1.6);
  }
  for (let i = 0; i < 70; i++) {   // soft lumps across the face
    const x = (r() * 2 - 1) * HW * 0.85, y = prof(x) * (0.15 + r() * 0.75);
    const tn = shadeAt(x, y) + (r() - 0.5) * 0.12, k = clamp(Math.round(tn * 5), 0, 5), s = 8 + r() * 12;
    g.globalAlpha = 0.28;
    g.drawImage(blobs[k], x - s, y - s * 0.6, s * 2, s * 1.2);
  }
  g.globalAlpha = 1;
  // fine chopped straw, bucketed by tone so each tone is one stroke
  const NB = 8, paths = [];
  for (let k = 0; k < NB; k++) paths.push([]);
  for (let i = 0; i < 3600; i++) {
    const x = (r() * 2 - 1) * HW, top = prof(x) + 1.5;
    const y = top * (1 - Math.pow(r(), 1.1));
    const tn = shadeAt(x, y) + (r() - 0.5) * 0.32, a = r() * PI, l = 1 + r() * r() * 3.2;
    paths[clamp(Math.round(tn * (NB - 1)), 0, NB - 1)].push([x, y, Math.cos(a) * l, Math.sin(a) * l]);
  }
  g.lineCap = 'round';
  for (let k = 0; k < NB; k++) {
    g.beginPath();
    for (const [x, y, dx, dy] of paths[k]) { g.moveTo(x - dx / 2, y - dy / 2); g.lineTo(x + dx / 2, y + dy / 2); }
    g.lineWidth = 0.38; g.strokeStyle = rgb(ramp(CH, k / (NB - 1)), 0.8); g.stroke();
  }
  for (let i = 0; i < 70; i++) {   // a few longer bits of straw on top
    const x = (r() * 2 - 1) * HW * 0.85, y = prof(x) * (0.1 + r() * 0.85), a = (r() - 0.5) * 1.2, l = 3.5 + r() * 5;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.lineWidth = 0.45; g.strokeStyle = rgb(ramp(CH, shadeAt(x, y) + 0.12), 0.85); g.stroke();
  }
  glaze(g, -HW, -H, HW, 0, 0.08, 0.2);
  baseShade(g, -16, 3, 0.32);
  for (let i = 0; i < 160; i++) {   // loose bhusa on the floor
    const side = r() < 0.5 ? -1 : 1, x = side * (HW - 10 + Math.pow(r(), 1.6) * 20), y = -0.5 + r() * 4, a = r() * PI, l = 0.8 + r() * 2.2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.4);
    g.lineWidth = 0.35; g.strokeStyle = rgb(ramp(CH, 0.45 + r() * 0.4), 0.75); g.stroke();
  }
  under(g, () => {
    softEllipse(g, 4, 1, HW + 6, 5, SH, 0.45);
    softEllipse(g, 14, 2, HW + 4, 7, SH, 0.22);
  });
}

// A filled sack standing upright, tied at the neck. kind 0 = white woven PP, 1 = jute.
function paintSack(g, kind) {
  const r = rng(kind ? 1203 : 1101);
  const jute = kind === 1;
  const bw = jute ? 15.6 : 15, nk = jute ? -37 : -38.5;
  const body = () => {
    g.beginPath();
    g.moveTo(-bw + 2, -0.6);
    g.quadraticCurveTo(0, 1.4, bw - 2, -0.6);
    g.bezierCurveTo(bw + 1.6, -7, bw + 0.8, -24, bw - 5, nk + 4.5);
    g.quadraticCurveTo(5.5, nk + 0.6, 3.1, nk);
    g.lineTo(-3.1, nk);
    g.quadraticCurveTo(-5.5, nk + 0.6, -bw + 5, nk + 4.5);
    g.bezierCurveTo(-bw - 0.8, -24, -bw - 1.6, -7, -bw + 2, -0.6);
    g.closePath();
  };
  const top = () => {   // the gathered mouth above the tie
    g.beginPath();
    g.moveTo(-3.2, nk + 0.5);
    g.quadraticCurveTo(-5.5, nk - 2.5, -6.4, nk - 6);
    g.lineTo(-4.2, nk - 5.2); g.lineTo(-3.2, nk - 7.2); g.lineTo(-1.2, nk - 6); g.lineTo(0.6, nk - 7.6);
    g.lineTo(2.4, nk - 5.8); g.lineTo(4.4, nk - 6.9); g.lineTo(6.3, nk - 5.4);
    g.quadraticCurveTo(5.2, nk - 2.2, 3.2, nk + 0.5);
    g.closePath();
  };
  const C = jute ? [[78, 54, 30], [128, 94, 56], [170, 132, 84], [200, 164, 112], [222, 194, 146]] : [[120, 118, 110], [172, 170, 160], [212, 210, 200], [234, 232, 224], [246, 245, 240]];
  // body
  body();
  let gr = g.createLinearGradient(-bw, -30, bw, -4);
  gr.addColorStop(0, rgb(ramp(C, 0.82))); gr.addColorStop(0.45, rgb(ramp(C, 0.6))); gr.addColorStop(1, rgb(ramp(C, 0.2)));
  g.fillStyle = gr; g.fill();
  g.save();
  g.clip();
  // weave
  const sp = jute ? 1.15 : 0.85;
  g.lineWidth = jute ? 0.42 : 0.22;
  g.beginPath();
  for (let y = nk; y < 2; y += sp) { g.moveTo(-bw - 2, y); g.lineTo(bw + 2, y + 0.4); }
  g.strokeStyle = jute ? 'rgba(60,38,16,.2)' : 'rgba(90,90,84,.08)'; g.stroke();
  g.beginPath();
  for (let x = -bw - 2; x < bw + 2; x += sp) { g.moveTo(x, nk); g.lineTo(x + 0.3, 2); }
  g.strokeStyle = jute ? 'rgba(236,206,150,.14)' : 'rgba(255,255,255,.1)'; g.stroke();
  if (jute) {
    for (let i = 0; i < 90; i++) {   // slubs in the coarse weave
      const x = (r() - 0.5) * 2 * bw, y = nk + r() * (2 - nk);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 2.2, y + (r() - 0.5) * 0.6);
      g.lineWidth = 0.4; g.strokeStyle = r() < 0.5 ? 'rgba(70,46,20,.3)' : 'rgba(230,200,150,.25)'; g.stroke();
    }
  } else {
    g.beginPath();   // a faded printed band, as on a reused feed sack
    g.moveTo(-bw - 2, -29); g.quadraticCurveTo(0, -27.6, bw + 2, -29.4);
    g.lineWidth = 1.1; g.strokeStyle = 'rgba(92,128,104,.38)'; g.stroke();
    g.beginPath(); g.moveTo(-bw - 2, -26.8); g.quadraticCurveTo(0, -25.4, bw + 2, -27.2);
    g.lineWidth = 0.45; g.strokeStyle = 'rgba(92,128,104,.3)'; g.stroke();
  }
  // folds gathered toward the neck, and the soft sag of the grain
  for (let i = 0; i < 5; i++) {
    const sx = -2.4 + i * 1.2, ex = -bw * 0.7 + i * bw * 0.35 + (r() - 0.5) * 2, ey = -27 + (r() - 0.5) * 4;
    g.beginPath(); g.moveTo(sx, nk + 0.5); g.quadraticCurveTo((sx + ex) / 2 + (i - 2) * 1.2, (nk + ey) / 2, ex, ey);
    g.lineWidth = 1.2; g.strokeStyle = 'rgba(40,30,20,.13)'; g.stroke();
    g.beginPath(); g.moveTo(sx + 0.7, nk + 0.6); g.quadraticCurveTo((sx + ex) / 2 + (i - 2) * 1.2 + 0.8, (nk + ey) / 2, ex + 0.8, ey);
    g.lineWidth = 0.6; g.strokeStyle = 'rgba(255,250,236,.16)'; g.stroke();
  }
  g.beginPath(); g.moveTo(-bw + 1, -9); g.quadraticCurveTo(-2, -6.6, bw - 3, -9.5);
  g.lineWidth = 1.3; g.strokeStyle = 'rgba(40,30,20,.12)'; g.stroke();
  const gl = g.createLinearGradient(0, -6, 0, 1.5);
  gl.addColorStop(0, 'rgba(30,22,14,0)'); gl.addColorStop(1, 'rgba(30,22,14,.35)');
  g.fillStyle = gl; g.fillRect(-bw - 3, -6, 2 * bw + 6, 8);
  const gs = g.createLinearGradient(-bw, 0, bw, 0);
  gs.addColorStop(0, 'rgba(255,246,224,.12)'); gs.addColorStop(0.3, 'rgba(255,246,224,0)'); gs.addColorStop(0.7, 'rgba(24,18,12,0)'); gs.addColorStop(1, 'rgba(24,18,12,.3)');
  g.fillStyle = gs; g.fillRect(-bw - 3, nk - 2, 2 * bw + 6, -nk + 4);
  g.restore();
  // the mouth above the tie
  top();
  gr = g.createLinearGradient(-6, nk - 7, 6, nk);
  gr.addColorStop(0, rgb(ramp(C, 0.8))); gr.addColorStop(1, rgb(ramp(C, 0.25)));
  g.fillStyle = gr; g.fill();
  g.save(); g.clip();
  for (let i = 0; i < 5; i++) {
    const x = -4 + i * 2;
    g.beginPath(); g.moveTo(x * 0.5, nk + 0.5); g.lineTo(x * 1.3, nk - 7);
    g.lineWidth = 0.5; g.strokeStyle = 'rgba(30,22,14,.22)'; g.stroke();
  }
  g.restore();
  // the tie
  const tie = jute ? [92, 66, 36] : [176, 140, 82];
  for (let i = 0; i < 3; i++) {
    g.beginPath(); g.moveTo(-3.6, nk - 0.4 + i * 0.7); g.quadraticCurveTo(0, nk + 0.5 + i * 0.7, 3.6, nk - 0.6 + i * 0.7);
    g.lineWidth = 0.75; g.strokeStyle = rgb(tone(tie, i === 0 ? 0.3 : -0.2)); g.stroke();
  }
  g.beginPath(); g.moveTo(3.2, nk + 0.6); g.quadraticCurveTo(5.4, nk + 3, 4.6, nk + 6.5);
  g.lineWidth = 0.6; g.strokeStyle = rgb(tie); g.stroke();
  under(g, () => {
    softEllipse(g, 1, 0, bw + 1.5, 2.6, SH, 0.6);
    softEllipse(g, 5, 1, bw + 4, 3.6, SH, 0.25);
  });
}

/* ================================================================ the thresher */

const TD = [7, -5];                                   // the far side of the machine, seen from the upper left
const WHEEL = { x: -12, y: -19, r: 19 };
const HOOD = { x: -29, y: -96, rx: 35, ry: 24 };
const VOL = { x: 52, y: -62, r: 24 };                  // blower housing
const PUL = { x: -29, y: -94, r: 17 };                 // main flat-belt pulley on the drum shaft
const BPUL = { x: 52, y: -62, r: 10 };                 // blower pulley
const VPUL = { x: -29, y: -94, r: 8 };                 // small V-belt pulley behind the main pulley
const PIPE = { x: 68.5, y0: -78, y1: -136, R: 22, th1: PI * 1.42, ext: 8, w: 14 };
const ARC_C = [PIPE.x + PIPE.R, PIPE.y1];
const MOUTH_DIR = [-Math.sin(PIPE.th1), Math.cos(PIPE.th1)];
const ARC_END = [ARC_C[0] + PIPE.R * Math.cos(PIPE.th1), ARC_C[1] + PIPE.R * Math.sin(PIPE.th1)];
const MOUTH = [ARC_END[0] + MOUTH_DIR[0] * PIPE.ext, ARC_END[1] + MOUTH_DIR[1] * PIPE.ext];
const SPOUT = [11, -46];
const FEED = [-121, -76];   // the mouth of the feeding tray, about chest high
const r1 = (v) => Math.round(v * 10) / 10;

export const THRESHER = {
  pulley: [PUL.x, PUL.y],
  pulleyR: PUL.r,
  feed: FEED.slice(),
  grainOut: SPOUT.slice(),
  chaffOut: [r1(MOUTH[0]), r1(MOUTH[1])],
};

const TEAL = [66, 112, 112];
const GALV = PAL.galvanized;
const STEEL = [96, 104, 108];
const RUST = [140, 78, 40];

function bodyPoly() {
  const p = [[-62, -34], [44, -34], [44, -96], [6, -96]];
  for (let i = 1; i < 28; i++) {
    const a = (-PI * i) / 28;
    p.push([HOOD.x + HOOD.rx * Math.cos(a), HOOD.y + HOOD.ry * Math.sin(a)]);
  }
  p.push([-64, -96], [-64, -60]);
  return p;
}

// open-belt tangent points between two pulleys (upper and lower run)
function beltTangents(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d;
  const k = (a.r - b.r) / d, h = Math.sqrt(1 - k * k);
  const res = [];
  for (const s of [-1, 1]) {
    const nx = ux * k - uy * h * s, ny = uy * k + ux * h * s;
    res.push([[a.x + a.r * nx, a.y + a.r * ny], [b.x + b.r * nx, b.y + b.r * ny]]);
  }
  return res;   // [upper, lower] for a left-to-right pair
}
const BELT = beltTangents(VPUL, BPUL);

function paintWheel(g, x, y, k, r) {
  const R = WHEEL.r;
  const tyre = [64 * k, 62 * k, 58 * k];
  prism(g, circlePoly(x, y, R, 44), 2.6, -1.9, tyre, null, 0.35, 0.5);
  // tread lugs on the visible running surface
  g.lineCap = 'butt';
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * TAU, ca = Math.cos(a), sa = Math.sin(a);
    if (ca * 0.8 - sa * 0.58 <= 0.08) continue;
    g.beginPath(); g.moveTo(x + ca * R, y + sa * R); g.lineTo(x + ca * R + 2.6, y + sa * R - 1.9);
    g.lineWidth = 1.1; g.strokeStyle = `rgba(14,14,14,${0.45 * k})`; g.stroke();
  }
  let gr = g.createRadialGradient(x - R * 0.35, y - R * 0.4, R * 0.1, x, y, R);
  gr.addColorStop(0, rgb([96 * k, 92 * k, 86 * k])); gr.addColorStop(0.62, rgb([60 * k, 58 * k, 55 * k])); gr.addColorStop(1, rgb([30 * k, 29 * k, 28 * k]));
  g.beginPath(); g.arc(x, y, R, 0, TAU); g.fillStyle = gr; g.fill();
  g.beginPath(); g.arc(x, y, R * 0.84, PI * 1.05, PI * 1.6); g.lineWidth = 1.1; g.strokeStyle = `rgba(200,196,186,${0.12 * k})`; g.stroke();
  g.beginPath(); g.arc(x, y, R * 0.97, PI * 1.1, PI * 1.5); g.lineWidth = 0.8; g.strokeStyle = `rgba(200,196,186,${0.1 * k})`; g.stroke();
  // dusty lower tyre
  g.save(); g.beginPath(); g.arc(x, y, R, 0, TAU); g.clip();
  gr = g.createLinearGradient(0, y + R * 0.2, 0, y + R);
  gr.addColorStop(0, 'rgba(190,164,124,0)'); gr.addColorStop(1, `rgba(190,164,124,${0.3 * k})`);
  g.fillStyle = gr; g.fillRect(x - R, y, 2 * R, R);
  g.restore();
  // steel rim, dished
  const RR = R * 0.6, rim = [146 * k, 154 * k, 156 * k];
  gr = g.createRadialGradient(x + RR * 0.3, y + RR * 0.35, RR * 0.1, x, y, RR);
  gr.addColorStop(0, rgb(tone(rim, 0.15))); gr.addColorStop(0.7, rgb(tone(rim, -0.25))); gr.addColorStop(1, rgb(tone(rim, -0.55)));
  g.beginPath(); g.arc(x, y, RR, 0, TAU); g.fillStyle = gr; g.fill();
  g.beginPath(); g.arc(x, y, RR - 0.5, PI * 0.95, PI * 1.75); g.lineWidth = 1.1; g.strokeStyle = rgb(tone(rim, 0.6), 0.7); g.stroke();
  g.beginPath(); g.arc(x, y, RR - 0.5, PI * 0.05, PI * 0.75); g.lineWidth = 0.9; g.strokeStyle = rgb(tone(rim, -0.7), 0.6); g.stroke();
  for (let i = 0; i < 5; i++) {   // rust weeping from the rim holes
    const a = (i / 5) * TAU + 0.4;
    g.beginPath(); g.arc(x + Math.cos(a) * RR * 0.62, y + Math.sin(a) * RR * 0.62, 1.2, 0, TAU); g.fillStyle = `rgba(30,26,24,${0.55 * k})`; g.fill();
    softEllipse(g, x + Math.cos(a) * RR * 0.62 + 0.3, y + Math.sin(a) * RR * 0.62 + 1.6, 1.1, 2.4, RUST, 0.35 * k);
  }
  gr = g.createRadialGradient(x - 1.2, y - 1.4, 0.3, x, y, 4.6);
  gr.addColorStop(0, rgb([170 * k, 174 * k, 172 * k])); gr.addColorStop(1, rgb([60 * k, 64 * k, 66 * k]));
  g.beginPath(); g.arc(x, y, 4.6, 0, TAU); g.fillStyle = gr; g.fill();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU - 0.3;
    g.beginPath(); g.arc(x + Math.cos(a) * 3.1, y + Math.sin(a) * 3.1, 0.62, 0, TAU); g.fillStyle = `rgba(36,36,36,${0.7 * k})`; g.fill();
  }
}

function paintThresherBody(g) {
  const r = rng(77);
  /* --- far wheel, frame, stands --- */
  bar(g, -100, -30, -100, -2.5, 2.6, STEEL);                       // jack stand under the tow bar
  g.fillStyle = rgb(tone(STEEL, -0.2)); g.fillRect(-104, -2.6, 8, 2.2);
  bar(g, -58, -35, -110, -29.5, 4.2, tone(TEAL, -0.1));            // tow bar
  g.beginPath(); g.arc(-112.5, -29.5, 2.6, 0, TAU); g.lineWidth = 1.3; g.strokeStyle = rgb(tone(STEEL, 0.2)); g.stroke();
  bar(g, 50, -36, 55, -2.6, 3, STEEL);                              // front stand
  g.fillStyle = rgb(tone(STEEL, -0.2)); g.fillRect(50.5, -2.8, 9, 2.4);
  bar(g, -104, -66, -76, -36, 2.2, STEEL);                          // strut under the chute

  /* --- feeding chute: a sloping steel tray, seen a little from above (behind the body's front plane) --- */
  const CG = [150, 156, 156];   // dull, dusty galvanised sheet
  const cw = [[-125, -82], [-62, -104], [-62, -89], [-121.5, -66]];   // near wall
  const cd = [5, -11];                                                 // across the tray to the far wall's lip
  const far = (p) => [p[0] + cd[0], p[1] + cd[1]];
  const inner = [cw[0], cw[1], far(cw[1]), far(cw[0])];
  polyPath(g, inner);
  let gr = g.createLinearGradient(-92 + cd[0], -94 + cd[1], -92, -94);
  gr.addColorStop(0, rgb(tone(CG, 0.12))); gr.addColorStop(0.5, rgb(tone(CG, -0.3))); gr.addColorStop(1, rgb(tone(CG, -0.75)));
  g.fillStyle = gr; g.fill();
  g.save(); polyPath(g, inner); g.clip();
  const ca = Math.atan2(cw[1][1] - cw[0][1], cw[1][0] - cw[0][0]);
  for (let i = 0; i < 70; i++) {   // loose straw and ears lying along the tray
    const t = r(), u = 0.25 + r() * 0.75;
    const x = lerp(cw[0][0], cw[1][0], t) + cd[0] * u, y = lerp(cw[0][1], cw[1][1], t) + cd[1] * u;
    const a = ca + (r() - 0.5) * 0.5 + (r() < 0.5 ? PI : 0), l = 6 + r() * 14;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.lineWidth = 0.6; g.strokeStyle = rgb(ramp(STRAW, 0.3 + r() * 0.55), 0.9); g.stroke();
  }
  for (let i = 0; i < 7; i++) {
    const t = 0.05 + r() * 0.6, u = 0.3 + r() * 0.5;
    wheatEar(g, lerp(cw[0][0], cw[1][0], t) + cd[0] * u, lerp(cw[0][1], cw[1][1], t) + cd[1] * u, ca + PI + (r() - 0.5) * 0.5, 6.5, 1.9, ramp(STRAW, 0.55 + r() * 0.2), ramp(STRAW, 0.2));
  }
  gr = g.createLinearGradient(-92 + cd[0] * 0.3, -94 + cd[1] * 0.3, -92, -94);   // shade under the near lip
  gr.addColorStop(0, 'rgba(20,20,18,0)'); gr.addColorStop(1, 'rgba(20,20,18,.45)');
  g.fillStyle = gr; g.fillRect(-130, -125, 80, 50);
  g.restore();
  g.lineCap = 'round';
  g.beginPath(); g.moveTo(...far(cw[0])); g.lineTo(...far(cw[1]));   // far lip
  g.lineWidth = 1.1; g.strokeStyle = rgb(tone(CG, 0.4), 0.85); g.stroke();
  g.beginPath(); g.moveTo(...far(cw[0])); g.lineTo(...far(cw[3]));
  g.lineWidth = 0.8; g.strokeStyle = rgb(tone(CG, 0.1), 0.6); g.stroke();
  polyPath(g, cw);
  gr = g.createLinearGradient(-124, -86, -108, -60);
  gr.addColorStop(0, rgb(tone(CG, 0.32))); gr.addColorStop(0.55, rgb(tone(CG, -0.05))); gr.addColorStop(1, rgb(tone(CG, -0.45)));
  g.fillStyle = gr; g.fill();
  g.save(); polyPath(g, cw); g.clip();
  for (let i = 0; i < 18; i++) softEllipse(g, -122 + r() * 58, -100 + r() * 34, 3 + r() * 7, 2 + r() * 4, r() < 0.5 ? [240, 240, 232] : [50, 56, 58], 0.1);
  g.beginPath();   // a pressed stiffening crease along the wall
  g.moveTo(-123, -74.5); g.lineTo(-62, -97);
  g.lineWidth = 1.3; g.strokeStyle = rgb(tone(CG, 0.4), 0.45); g.stroke();
  g.beginPath(); g.moveTo(-123, -73.3); g.lineTo(-62, -95.8);
  g.lineWidth = 0.6; g.strokeStyle = rgb(tone(CG, -0.6), 0.4); g.stroke();
  gr = g.createLinearGradient(0, -82, 0, -64);
  gr.addColorStop(0, 'rgba(170,140,96,0)'); gr.addColorStop(1, 'rgba(170,140,96,.42)');
  g.fillStyle = gr; g.fillRect(-128, -106, 70, 46);
  for (let i = 0; i < 7; i++) {
    const x = -120 + r() * 54, y = -96 + r() * 20, l = 3 + r() * 6;
    const rg = g.createLinearGradient(0, y, 0, y + l);
    rg.addColorStop(0, 'rgba(126,70,34,.3)'); rg.addColorStop(1, 'rgba(126,70,34,0)');
    g.fillStyle = rg; g.fillRect(x, y, 0.8, l);
  }
  for (let i = 0; i < 7; i++) { const t = (i + 0.5) / 7; bolt(g, lerp(-122, -65, t), lerp(-80, -101.5, t) + 2.2, 0.55); }
  g.restore();
  g.beginPath(); g.moveTo(cw[0][0] - 0.3, cw[0][1] - 0.2); g.lineTo(cw[1][0], cw[1][1] - 0.2);   // rolled lip
  g.lineWidth = 1.7; g.strokeStyle = rgb(tone(CG, 0.5)); g.stroke();
  g.beginPath(); g.moveTo(cw[0][0], cw[0][1] + 1); g.lineTo(cw[1][0], cw[1][1] + 1);
  g.lineWidth = 0.5; g.strokeStyle = rgb(tone(CG, -0.6), 0.6); g.stroke();
  g.beginPath(); g.moveTo(cw[0][0] - 0.2, cw[0][1]); g.lineTo(cw[3][0] - 0.2, cw[3][1]);   // rolled mouth edge
  g.lineWidth = 1.3; g.strokeStyle = rgb(tone(CG, 0.25)); g.stroke();
  for (let i = 0; i < 9; i++) {   // straw hanging over the mouth
    const y = lerp(-90, -80, r()), a = PI + 0.35 + (r() - 0.5) * 0.8, l = 4 + r() * 8;
    g.beginPath(); g.moveTo(-121 + r() * 3, y); g.lineTo(-121 + Math.cos(a) * l, y + Math.sin(a) * l + 2);
    g.lineWidth = 0.55; g.strokeStyle = rgb(ramp(STRAW, 0.45 + r() * 0.4), 0.9); g.stroke();
  }

  /* --- main body: drum hood and sieve box --- */
  const bp = bodyPoly();
  prism(g, bp, TD[0], TD[1], TEAL, faceGrad(g, -64, -120, 44, -34, TEAL));
  g.save();
  polyPath(g, bp);
  g.clip();
  for (let i = 0; i < 60; i++) {   // mottled, sun-faded paint
    softEllipse(g, -64 + r() * 110, -122 + r() * 90, 3 + r() * 9, 2 + r() * 6, r() < 0.55 ? [200, 220, 210] : [20, 46, 48], 0.07);
  }
  seam(g, -64, -96, 6, -96);
  seam(g, 6, -96, 6, -34);
  seam(g, -64, -62, 6, -62);
  for (let i = 0; i < 11; i++) bolt(g, -60 + i * 6.4, -93.4, 0.75);
  for (let i = 0; i < 9; i++) bolt(g, 8.8, -92 + i * 7, 0.7);
  for (let i = 0; i < 14; i++) {   // rivets round the hood's edge
    const a = -PI * (i + 0.5) / 14;
    bolt(g, HOOD.x + (HOOD.rx - 3) * Math.cos(a), HOOD.y + (HOOD.ry - 3) * Math.sin(a), 0.6);
  }
  for (let i = 0; i < 6; i++) {   // louvres on the sieve box
    const x = -56 + i * 7.6;
    g.beginPath(); g.moveTo(x, -57); g.lineTo(x + 2.4, -57); g.lineTo(x + 5.4, -41); g.lineTo(x + 3, -41); g.closePath();
    g.fillStyle = 'rgba(16,34,36,.75)'; g.fill();
    g.beginPath(); g.moveTo(x + 2.4, -57); g.lineTo(x + 5.4, -41); g.lineWidth = 0.7; g.strokeStyle = 'rgba(196,224,214,.3)'; g.stroke();
  }
  // inspection door on the right
  g.fillStyle = rgb(tone(TEAL, -0.06)); g.fillRect(13, -90, 26, 22);
  g.lineWidth = 0.7;
  g.beginPath(); g.moveTo(13, -68); g.lineTo(13, -90); g.lineTo(39, -90); g.strokeStyle = 'rgba(12,30,32,.5)'; g.stroke();
  g.beginPath(); g.moveTo(39, -90); g.lineTo(39, -68); g.lineTo(13, -68); g.strokeStyle = 'rgba(214,236,226,.28)'; g.stroke();
  bar(g, 34.5, -83, 34.5, -75, 1.4, [170, 176, 176]);
  // weathering: dust low down, chipped paint, rust runs
  gr = g.createLinearGradient(0, -60, 0, -34);
  gr.addColorStop(0, 'rgba(196,170,128,0)'); gr.addColorStop(1, 'rgba(196,170,128,.42)');
  g.fillStyle = gr; g.fillRect(-70, -60, 120, 27);
  for (let i = 0; i < 26; i++) {
    const x = -62 + r() * 104, y = r() < 0.5 ? -36 - r() * 6 : -40 - r() * 70;
    g.beginPath(); g.ellipse(x, y, 0.6 + r() * 1.4, 0.4 + r() * 0.8, r() * PI, 0, TAU);
    g.fillStyle = r() < 0.6 ? 'rgba(176,184,180,.45)' : 'rgba(120,70,38,.4)'; g.fill();
  }
  for (let i = 0; i < 12; i++) {
    const x = -60 + r() * 100, y = -94 + r() * 50, l = 4 + r() * 9;
    const rg = g.createLinearGradient(0, y, 0, y + l);
    rg.addColorStop(0, 'rgba(132,72,36,.32)'); rg.addColorStop(1, 'rgba(132,72,36,0)');
    g.fillStyle = rg; g.fillRect(x, y, 0.7 + r() * 0.6, l);
  }
  softEllipse(g, PUL.x + 3, PUL.y + 6, 12, 8, [18, 22, 20], 0.25);   // old grease below the shaft
  g.restore();
  // bevelled edges catching the light
  g.lineCap = 'round';
  g.beginPath(); g.moveTo(-64, -60); g.lineTo(-64, -96);
  for (let i = 0; i <= 28; i++) { const a = -PI + (PI * i) / 28; g.lineTo(HOOD.x + HOOD.rx * Math.cos(a), HOOD.y + HOOD.ry * Math.sin(a)); }
  g.lineTo(44, -96);
  g.lineWidth = 0.8; g.strokeStyle = rgb(tone(TEAL, 0.75), 0.55); g.stroke();
  g.beginPath(); g.moveTo(44, -96); g.lineTo(44, -34); g.lineTo(-62, -34);
  g.lineWidth = 0.8; g.strokeStyle = 'rgba(10,26,28,.45)'; g.stroke();
  bar(g, -64, -34.6, 46, -34.6, 3.2, tone(TEAL, -0.25));            // frame rail

  /* --- blower housing --- */
  const vp = circlePoly(VOL.x, VOL.y, VOL.r, 44);
  gr = g.createRadialGradient(VOL.x - 9, VOL.y - 10, 2, VOL.x, VOL.y, VOL.r);
  gr.addColorStop(0, rgb(tone(TEAL, 0.32))); gr.addColorStop(0.7, rgb(tone(TEAL, 0.02))); gr.addColorStop(1, rgb(tone(TEAL, -0.3)));
  prism(g, vp, TD[0] * 0.6, TD[1] * 0.6, TEAL, gr);
  g.save(); g.beginPath(); g.arc(VOL.x, VOL.y, VOL.r, 0, TAU); g.clip();
  for (let i = 0; i < 18; i++) softEllipse(g, VOL.x - 22 + r() * 44, VOL.y - 22 + r() * 44, 2 + r() * 6, 2 + r() * 4, r() < 0.5 ? [200, 220, 210] : [20, 46, 48], 0.07);
  gr = g.createLinearGradient(0, VOL.y + 6, 0, VOL.y + VOL.r);
  gr.addColorStop(0, 'rgba(196,170,128,0)'); gr.addColorStop(1, 'rgba(196,170,128,.3)');
  g.fillStyle = gr; g.fillRect(VOL.x - VOL.r, VOL.y, 2 * VOL.r, VOL.r);
  g.restore();
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; bolt(g, VOL.x + Math.cos(a) * (VOL.r - 2.6), VOL.y + Math.sin(a) * (VOL.r - 2.6), 0.6); }
  g.beginPath(); g.arc(VOL.x, VOL.y, VOL.r - 0.5, PI * 1.0, PI * 1.62); g.lineWidth = 0.9; g.strokeStyle = rgb(tone(TEAL, 0.75), 0.5); g.stroke();
  g.beginPath(); g.arc(VOL.x, VOL.y, 6.5, 0, TAU); g.fillStyle = rgb(tone(STEEL, -0.3)); g.fill();

  /* --- the V-belt from the drum shaft to the blower --- */
  g.lineCap = 'butt';
  for (const [a, b] of BELT) {
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]);
    g.lineWidth = 2.4; g.strokeStyle = 'rgb(38,36,34)'; g.stroke();
    g.beginPath(); g.moveTo(a[0], a[1] - 0.6); g.lineTo(b[0], b[1] - 0.6);
    g.lineWidth = 0.5; g.strokeStyle = 'rgba(150,146,140,.35)'; g.stroke();
  }
  g.beginPath(); g.arc(BPUL.x, BPUL.y, BPUL.r + 1.1, 0, TAU); g.lineWidth = 2.2; g.strokeStyle = 'rgb(38,36,34)'; g.stroke();
  // the thickness of the main pulley's rim
  prism(g, circlePoly(PUL.x, PUL.y, PUL.r, 44), 2.4, -1.8, [104, 110, 112], null, 0.4, 0.5);
  g.beginPath(); g.arc(PUL.x, PUL.y, PUL.r, 0, TAU); g.fillStyle = 'rgba(20,24,26,.55)'; g.fill();   // shadow inside the pulley

  /* --- blower pipe --- */
  const pipe = (ox, oy) => {
    g.beginPath();
    g.moveTo(PIPE.x + ox, PIPE.y0 + oy);
    g.lineTo(PIPE.x + ox, PIPE.y1 + oy);
    g.arc(ARC_C[0] + ox, ARC_C[1] + oy, PIPE.R, PI, PIPE.th1, false);
    g.lineTo(MOUTH[0] + ox, MOUTH[1] + oy);
  };
  g.lineJoin = 'round';
  g.lineCap = 'butt';
  pipe(0, 0); g.lineWidth = PIPE.w; g.strokeStyle = rgb(tone(TEAL, -0.42)); g.stroke();
  pipe(-1.1, -0.8); g.lineWidth = PIPE.w * 0.72; g.strokeStyle = rgb(tone(TEAL, -0.08)); g.stroke();
  pipe(-2.5, -1.7); g.lineWidth = PIPE.w * 0.36; g.strokeStyle = rgb(tone(TEAL, 0.3), 0.85); g.stroke();
  pipe(-3.7, -2.4); g.lineWidth = PIPE.w * 0.1; g.strokeStyle = rgb(tone(TEAL, 0.85), 0.35); g.stroke();
  g.save(); pipe(0, 0); g.lineWidth = PIPE.w; g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 10; i++) {
    const y = PIPE.y0 - r() * 56, x = PIPE.x - 4 + r() * 6, l = 3 + r() * 8;
    const rg = g.createLinearGradient(0, y, 0, y + l);
    rg.addColorStop(0, 'rgba(132,72,36,.3)'); rg.addColorStop(1, 'rgba(132,72,36,0)');
    g.fillStyle = rg; g.fillRect(x, y, 0.8, l);
  }
  g.restore();
  // flanges
  const flange = (x, y, a) => {
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = rgb(tone(TEAL, -0.3)); g.fillRect(-9.5, -1.6, 19, 3.2);
    g.fillStyle = rgb(tone(TEAL, 0.25)); g.fillRect(-9.5, -1.6, 19, 1.1);
    bolt(g, -7.6, 0, 0.55); bolt(g, 0, 0, 0.55); bolt(g, 7.6, 0, 0.55);
    g.restore();
  };
  flange(PIPE.x, PIPE.y0 - 1, 0);
  flange(PIPE.x, -110, 0);
  flange(PIPE.x, PIPE.y1, 0);
  const am = PI * 1.25;
  flange(ARC_C[0] + PIPE.R * Math.cos(am), ARC_C[1] + PIPE.R * Math.sin(am), am - PI);
  // the open mouth
  const ma = Math.atan2(MOUTH_DIR[1], MOUTH_DIR[0]);
  g.save(); g.translate(MOUTH[0], MOUTH[1]); g.rotate(ma);
  g.beginPath(); g.moveTo(-3, -7); g.lineTo(1.5, -8.6); g.lineTo(1.5, 8.6); g.lineTo(-3, 7); g.closePath();
  g.fillStyle = rgb(tone(TEAL, -0.2)); g.fill();
  g.beginPath(); g.ellipse(1.5, 0, 2.4, 8.4, 0, 0, TAU); g.fillStyle = 'rgb(22,30,30)'; g.fill();
  g.beginPath(); g.ellipse(1.5, 0, 2.4, 8.4, 0, PI * 0.6, PI * 1.45); g.lineWidth = 0.9; g.strokeStyle = rgb(tone(TEAL, 0.6), 0.7); g.stroke();
  g.restore();

  /* --- grain spout --- */
  const sp = [[5.5, -64], [17.5, -64], [16, -49], [6, -49]];
  prism(g, sp, TD[0] * 0.3, TD[1] * 0.3, TEAL, null);
  polyPath(g, sp);
  gr = g.createLinearGradient(5, -64, 18, -48);
  gr.addColorStop(0, rgb(tone(TEAL, 0.3))); gr.addColorStop(0.5, rgb(TEAL)); gr.addColorStop(1, rgb(tone(TEAL, -0.45)));
  g.fillStyle = gr; g.fill();
  g.save(); polyPath(g, sp); g.clip();
  gr = g.createLinearGradient(0, -56, 0, -49);
  gr.addColorStop(0, 'rgba(196,170,128,0)'); gr.addColorStop(1, 'rgba(196,170,128,.45)');
  g.fillStyle = gr; g.fillRect(4, -58, 16, 10);
  g.restore();
  g.fillStyle = rgb(tone(GALV, -0.15)); g.fillRect(5.6, -49.6, 10.8, 1.6);   // worn steel lip
  g.fillStyle = rgb(tone(GALV, 0.35)); g.fillRect(5.6, -49.6, 10.8, 0.5);
  g.beginPath(); g.ellipse(SPOUT[0], -47.6, 5, 1.15, 0, 0, TAU); g.fillStyle = 'rgb(34,28,20)'; g.fill();
  for (let i = 0; i < 3; i++) bolt(g, 8 + i * 3.8, -62, 0.5);

  /* --- near wheel --- */
  paintWheel(g, WHEEL.x, WHEEL.y, 1, r);
}

function paintThresherShadow(g) {
  softEllipse(g, 8, 0.5, 112, 7, SH, 0.42);
  softEllipse(g, 24, 2, 120, 10, SH, 0.18);
  softEllipse(g, WHEEL.x + 3, 0, 20, 3.4, SH, 0.6);
  softEllipse(g, 55, 0, 7, 2, SH, 0.5);
  softEllipse(g, -100, 0, 6, 1.8, SH, 0.5);
}

// the turning parts of a pulley (spokes, hub, a paint mark) and its fixed lighting
function pulleyArt(Q, R, spokes, base) {
  const pad = 1;
  const spin = sprite(2 * R + 2 * pad, 2 * R + 2 * pad, R + pad, R + pad, Q, (g) => {
    const ri = R * 0.8;
    g.beginPath(); g.arc(0, 0, R, 0, TAU); g.arc(0, 0, ri, 0, TAU, true);
    g.fillStyle = rgb(base); g.fill();
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * TAU;
      g.save(); g.rotate(a);
      g.beginPath(); g.moveTo(R * 0.22, -R * 0.11); g.quadraticCurveTo(R * 0.55, -R * 0.06, ri + 0.5, -R * 0.075);
      g.lineTo(ri + 0.5, R * 0.075); g.quadraticCurveTo(R * 0.55, R * 0.06, R * 0.22, R * 0.11); g.closePath();
      g.fillStyle = rgb(base); g.fill();
      g.beginPath(); g.moveTo(R * 0.25, -R * 0.06); g.lineTo(ri, -R * 0.04); g.lineWidth = R * 0.03; g.strokeStyle = rgb(tone(base, 0.6), 0.5); g.stroke();
      g.restore();
    }
    g.beginPath(); g.arc(0, 0, R * 0.27, 0, TAU); g.fillStyle = rgb(tone(base, -0.1)); g.fill();
    g.beginPath(); g.arc(0, 0, R * 0.1, 0, TAU); g.fillStyle = 'rgb(30,32,34)'; g.fill();
    g.fillStyle = 'rgba(200,206,206,.8)'; g.fillRect(-R * 0.03, -R * 0.1, R * 0.06, R * 0.06);
    // a worn paint mark, so the eye can follow the turning
    g.beginPath(); g.arc(0, 0, (R + ri) / 2, -0.35, 0.35); g.lineWidth = R - ri - 0.6; g.strokeStyle = 'rgba(214,190,120,.6)'; g.stroke();
  });
  const light = sprite(2 * R + 2 * pad, 2 * R + 2 * pad, R + pad, R + pad, Q, (g) => {
    g.beginPath(); g.arc(0, 0, R, 0, TAU); g.arc(0, 0, R * 0.8, 0, TAU, true);
    const gr = g.createLinearGradient(-R, -R, R, R);
    gr.addColorStop(0, 'rgba(255,246,226,.42)'); gr.addColorStop(0.45, 'rgba(255,246,226,0)'); gr.addColorStop(0.6, 'rgba(10,14,16,0)'); gr.addColorStop(1, 'rgba(10,14,16,.5)');
    g.fillStyle = gr; g.fill();
    g.beginPath(); g.arc(0, 0, R * 0.27, 0, TAU);
    const hg = g.createRadialGradient(-R * 0.09, -R * 0.1, 0, 0, 0, R * 0.27);
    hg.addColorStop(0, 'rgba(255,250,236,.45)'); hg.addColorStop(1, 'rgba(255,250,236,0)');
    g.fillStyle = hg; g.fill();
  });
  return { spin, light, R };
}

const BODY_BOX = { x0: -134, y0: -176, x1: 106, y1: 12 };
const thrCache = new Map();
function thresherArt(scale) {
  const Q = clamp(Math.ceil(scale * 2) / 2, 0.5, 5);
  let a = thrCache.get(Q);
  if (a) return a;
  const bx = BODY_BOX;
  a = {
    body: sprite(bx.x1 - bx.x0, bx.y1 - bx.y0, -bx.x0, -bx.y0, Q, paintThresherBody),
    shadow: sprite(280, 24, 140, 12, Math.min(Q, 2), paintThresherShadow),
    main: pulleyArt(Q, PUL.r, 5, [88, 96, 100]),
    blower: pulleyArt(Q, BPUL.r, 4, [92, 100, 104]),
  };
  if (thrCache.size >= 4) thrCache.delete(thrCache.keys().next().value);
  thrCache.set(Q, a);
  return a;
}

/* --- particles: constant tables, positions come from t --- */

let PART = null;   // soft sprites for chaff, dust and the grain stream, made on first use
function partArt() {
  if (PART) return PART;
  PART = {
    fluff: blobCanvas(48, [236, 216, 164], 1),
    fluffD: blobCanvas(48, [214, 190, 136], 1),
    dust: blobCanvas(48, [204, 184, 146], 1),
  };
  return PART;
}

const NBIT = 96, NFLUFF = 34;
const G = 545;   // gravity in local units per second squared
// A chaff path: launched from the pipe mouth at (ang, v0), slowed by air drag k, sinking at vt; the drift w is
// solved so it lands at (xT, yEnd). Returns the constants chaffPos() needs.
function chaffPath(ang, v0, k, vt, xT, yEnd) {
  const vx = v0 * Math.cos(ang), vy = v0 * Math.sin(ang);
  const yAt = (T) => MOUTH[1] + vt * T + ((vy - vt) / k) * (1 - Math.exp(-k * T));
  let lo = 0.2, hi = 40;
  for (let it = 0; it < 40; it++) { const m = (lo + hi) / 2; if (yAt(m) < yEnd) lo = m; else hi = m; }
  const T = (lo + hi) / 2, E = (1 - Math.exp(-k * T)) / k;
  return { vx, vy, k, vt, T, w: (xT - MOUTH[0] - vx * E) / (T - E), off: 0 };
}
const MA = Math.atan2(MOUTH_DIR[1], MOUTH_DIR[0]);
const MEAN = chaffPath(MA - 0.05, 190, 2.7, 40, 198, -34);
const CHAFF = (() => {
  const out = [];
  for (let i = 0; i < NBIT + NFLUFF; i++) {
    const h = (k) => hash2(i * 7 + 3, k * 13 + 101);
    const fluff = i >= NBIT;
    const P = chaffPath(
      MA + (h(1) - 0.5) * 0.28 - 0.05,
      (fluff ? 150 : 165) + h(2) * 60,
      2.4 + h(3) * 0.7,
      fluff ? 18 + h(4) * 14 : 30 + h(4) * 26,
      158 + (h(6) + h(7)) * 0.5 * 84 + (fluff ? 8 : 0),
      -4 - h(5) * 60,
    );
    out.push({
      fluff, ...P,
      ph: h(8), order: h(9) * 0.96,
      off: (h(10) - 0.5) * 9,
      spin: (h(11) - 0.5) * 16, rot: h(12) * PI,
      len: 1.6 + h(13) * 2.6,
      size: 2.5 + h(14) * 4,
      fl: 1 + h(15) * 2, light: h(16) < 0.55,
    });
  }
  return out;
})();

function chaffPos(p, tau) {
  const e = 1 - Math.exp(-p.k * tau);
  const nx = -MOUTH_DIR[1], ny = MOUTH_DIR[0];
  return [
    MOUTH[0] + nx * p.off * Math.exp(-tau * 3) + p.w * tau + ((p.vx - p.w) / p.k) * e,
    MOUTH[1] + ny * p.off * Math.exp(-tau * 3) + p.vt * tau + ((p.vy - p.vt) / p.k) * e,
  ];
}

export function drawThresher(ctx, { t = 0, run = 0 } = {}) {
  run = clamp(run || 0, 0, 1);
  const m = ctx.getTransform();
  const art = thresherArt(Math.hypot(m.a, m.b) || 1);
  const on = run > 0.001;
  const P = partArt();
  // the ground shadow stays put; the machine shivers a little while it runs
  const s = art.shadow;
  ctx.drawImage(s.c, -s.ax, -s.ay, s.w, s.h);
  const sx = on ? (Math.sin(t * 53) * 0.3 + Math.sin(t * 31.7) * 0.16) * run : 0;
  const sy = on ? Math.sin(t * 61.3 + 1.3) * 0.24 * run : 0;
  ctx.save();
  ctx.translate(sx, sy);
  const b = art.body;
  ctx.drawImage(b.c, -b.ax, -b.ay, b.w, b.h);
  // the V-belt moving
  const ang = on ? t * 10 : 0;
  if (on) {
    ctx.save();
    ctx.lineCap = 'butt';
    ctx.setLineDash([1.2, 12]);
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = `rgba(140,136,128,${0.22 * Math.min(1, run * 2)})`;
    const v = t * VPUL.r * 10;
    const [up, lo] = BELT;
    ctx.lineDashOffset = -v;
    ctx.beginPath(); ctx.moveTo(up[0][0], up[0][1]); ctx.lineTo(up[1][0], up[1][1]); ctx.stroke();
    ctx.lineDashOffset = -v;
    ctx.beginPath(); ctx.moveTo(lo[1][0], lo[1][1]); ctx.lineTo(lo[0][0], lo[0][1]); ctx.stroke();
    ctx.restore();
  }
  const spinOne = (pa, x, y, a) => {
    const sp = pa.spin;
    const blur = on ? Math.min(1, run * 1.2) : 0;
    ctx.save(); ctx.translate(x, y);
    ctx.save(); ctx.rotate(a); ctx.drawImage(sp.c, -sp.ax, -sp.ay, sp.w, sp.h); ctx.restore();
    if (blur > 0.05) {
      for (let j = 1; j <= 3; j++) {
        ctx.globalAlpha = 0.32 * blur;
        ctx.save(); ctx.rotate(a - j * 0.13 * blur); ctx.drawImage(sp.c, -sp.ax, -sp.ay, sp.w, sp.h); ctx.restore();
      }
      ctx.globalAlpha = 1;
    }
    const li = pa.light;
    ctx.drawImage(li.c, -li.ax, -li.ay, li.w, li.h);
    ctx.restore();
  };
  spinOne(art.blower, BPUL.x, BPUL.y, ang * (VPUL.r / BPUL.r) + 0.3);
  spinOne(art.main, PUL.x, PUL.y, ang);
  ctx.restore();
  if (!on) return;

  // grain trickling from the spout
  const gx = SPOUT[0] + sx, gy = SPOUT[1] + sy, fall = 8 - gy, TF = Math.sqrt((2 * fall) / G);
  ctx.save();
  const sg = ctx.createLinearGradient(0, gy, 0, 8);
  sg.addColorStop(0, rgb([188, 146, 76], 0.6 * run)); sg.addColorStop(1, rgb([188, 146, 76], 0.2 * run));
  ctx.strokeStyle = sg;
  ctx.lineWidth = 0.5 + 0.9 * run;
  ctx.beginPath(); ctx.moveTo(gx - 0.3, gy); ctx.quadraticCurveTo(gx - 0.2, gy + fall * 0.5, gx + 0.4, 8); ctx.stroke();
  ctx.beginPath();
  const NK = 18;
  for (let j = 0; j < NK; j++) {
    if (j / NK > run * 1.1) continue;
    const u = frac(t * 2.4 + j / NK + hash2(j, 5) * 0.05), tau = u * TF;
    const x = gx + (hash2(j, 9) - 0.5) * 2.2 * (0.4 + u) + tau * 2, y = gy + 1 + 0.5 * G * tau * tau;
    ctx.moveTo(x + 0.75, y);
    ctx.ellipse(x, y, 0.75, 0.45, hash2(j, 3) * PI, 0, TAU);
  }
  ctx.fillStyle = rgb([200, 156, 80], 0.9);
  ctx.fill();
  ctx.restore();

  // the chaff stream from the pipe
  for (let j = 0; j < 9; j++) {   // dense jet right at the mouth
    const tau = 0.012 + j * 0.04;
    const [x, y] = chaffPos(MEAN, tau);
    const rr = 4.5 + tau * 30;
    ctx.globalAlpha = (0.5 - j * 0.04) * run * (0.85 + 0.15 * Math.sin(t * 11 + j * 1.7));
    ctx.drawImage(j % 2 ? P.fluffD : P.fluff, x - rr, y - rr, rr * 2, rr * 2);
  }
  // the body of the stream: soft puffs riding the mean path at its own speed, spreading as they slow and sink
  const NR = 34, T0 = 0.34, span = MEAN.T - T0, rate = NR / span, f = frac(t * rate), base = Math.floor(t * rate);
  for (let j = 0; j < NR; j++) {
    const s = (j + f) / NR, id = j - base;
    const tau = T0 + s * span;
    const [x0, y0] = chaffPos(MEAN, tau);
    const x = x0 + (hash2(id, 41) - 0.5) * (4 + s * 46), y = y0 + (hash2(id, 42) - 0.5) * (4 + s * 26);
    const rr = (6 + s * 22) * (0.75 + hash2(id, 43) * 0.5);
    ctx.globalAlpha = 0.3 * run * Math.pow(1 - s, 0.7) * Math.min(1, (1 - s) * 6) * (0.7 + 0.3 * hash2(id, 44));
    ctx.drawImage(hash2(id, 45) < 0.5 ? P.fluff : P.fluffD, x - rr, y - rr * 0.8, rr * 2, rr * 1.6);
  }
  ctx.lineCap = 'round';
  for (let i = 0; i < CHAFF.length; i++) {
    const p = CHAFF[i];
    const vis = clamp((run - p.order) * 10, 0, 1);
    if (vis <= 0) continue;
    const u = frac(t / p.T + p.ph), tau = u * p.T;
    let [x, y] = chaffPos(p, tau);
    const fl = Math.min(1, tau * 1.5);
    x += Math.sin(t * p.fl * 2 + p.ph * TAU) * 3 * fl;
    y += Math.cos(t * p.fl * 1.6 + p.ph * 9) * 1.8 * fl;
    const al = vis * clamp(u * 25, 0, 1) * clamp((1 - u) * 6, 0, 1);
    if (p.fluff) {
      const rr = p.size * (1 + tau * 0.7);
      ctx.globalAlpha = al * 0.22 * (1 - u * 0.5);
      ctx.drawImage(p.light ? P.fluff : P.fluffD, x - rr, y - rr * 0.8, rr * 2, rr * 1.6);
    } else {
      const a = p.rot + p.spin * tau, c = Math.cos(a) * p.len * 0.5, sn = Math.sin(a) * p.len * 0.5;
      ctx.globalAlpha = al * 0.9;
      ctx.beginPath(); ctx.moveTo(x - c, y - sn); ctx.lineTo(x + c, y + sn);
      ctx.lineWidth = 0.55;
      ctx.strokeStyle = p.light ? 'rgb(240,222,168)' : 'rgb(198,170,112)';
      ctx.stroke();
    }
  }
  // dust: at the feeding chute, over the bhusa pile, and low round the machine
  for (let j = 0; j < 6; j++) {
    const u = frac(t / 2.6 + j / 6), h = hash2(j, 21);
    const x = FEED[0] + 4 - u * 10 + (h - 0.5) * 8, y = FEED[1] - 6 - u * 16 + (hash2(j, 22) - 0.5) * 6, rr = 4 + u * 9;
    ctx.globalAlpha = 0.16 * run * Math.sin(PI * u);
    ctx.drawImage(P.dust, x - rr, y - rr, rr * 2, rr * 2);
  }
  for (let j = 0; j < 6; j++) {
    const u = frac(t / 4.2 + j / 6), h = hash2(j, 31);
    const x = 160 + h * 90 + u * 14, y = -24 - hash2(j, 32) * 40 - u * 10, rr = 12 + u * 14;
    ctx.globalAlpha = 0.1 * run * Math.sin(PI * u);
    ctx.drawImage(P.fluffD, x - rr, y - rr, rr * 2, rr * 2);
  }
  for (let j = 0; j < 3; j++) {
    const u = frac(t / 5 + j / 3), x = -60 + j * 50 + u * 10, rr = 18 + u * 10;
    ctx.globalAlpha = 0.07 * run * Math.sin(PI * u);
    ctx.drawImage(P.dust, x - rr, -10 - rr * 0.6, rr * 2, rr * 1.2);
  }
  ctx.globalAlpha = 1;
}

/* ================================================================ sprites */

export function makeKhaliyanSprites(B) {
  const out = {
    stack: sprite(300, 178, 150, 168, B, paintStack),
    heap: sprite(152, 60, 76, 54, B, paintHeap),
    chaff: sprite(244, 106, 122, 98, B, (g) => paintChaff(g, B)),
    bag: [sprite(48, 56, 24, 50, B, (g) => paintSack(g, 0)), sprite(48, 56, 24, 50, B, (g) => paintSack(g, 1))],
    tree: [
      sprite(310, 296, 155, 282, B, (g) => paintNeem(g, B)),
      sprite(300, 270, 150, 256, B, (g) => paintMango(g, B)),
      sprite(320, 322, 160, 308, B, (g) => paintBabool(g, B)),
    ],
    bush: [sprite(60, 46, 30, 41, B, (g) => paintShrub(g, B)), sprite(60, 40, 30, 35, B, paintGrass)],
  };
  thresherArt(B);   // warm the machine's cache at this scale
  return out;
}
