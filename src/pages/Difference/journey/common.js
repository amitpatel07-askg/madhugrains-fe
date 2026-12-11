// Shared helpers, units and colours for the "field to atta" journey drawing (Canvas 2D).
//
// UNITS AND COORDINATES (every art module follows these):
// - Each object is drawn in its own LOCAL units: +x to the right, +y DOWN (canvas), origin at the point where the
//   object touches the ground (unless a function says otherwise), so the object itself sits at negative y.
// - 1 local unit = 1/600 of the view height for an object in the nearest row (depth k = 1). The engine scales an
//   object by its depth k (0 < k <= 1.2), so a farther object simply comes out smaller. Sizes to aim for, at k = 1:
//   a standing person about 95 units tall, a full-grown wheat plant about 115, a tractor rear wheel radius 30.
// - On a big screen with zoom and DPR one unit can reach about 4 device pixels, so detail must hold up at that size.
// - Sprites are pre-drawn canvases: { c, w, h, ax, ay } where w, h is their size in local units and (ax, ay) the
//   anchor (usually the ground point) measured from the sprite's top-left, in local units. Draw with drawSprite().
// - Light comes from the upper left (the sun). No black outlines, no faces or eyes, nothing cartoonish: muted,
//   natural colours, soft gradients and soft contact shadows, like a painted documentary illustration.
// - Animated parts must be STATELESS: compute everything from the time t (seconds) and the inputs, so a still frame
//   can be drawn at any moment and nothing depends on the previous frame.

export const PI = Math.PI;
export const TAU = Math.PI * 2;

export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (t) => {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
};
// 0..1 position of p inside [a, b]
export const seg = (p, a, b) => clamp((p - a) / (b - a), 0, 1);

// Small seeded random generator (same seed, same sequence).
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Stable pseudo-random number in [0, 1) for a pair of integers.
export function hash2(i, j) {
  let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// Colours are [r, g, b] arrays; rgb() turns one into a CSS colour.
export const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
export const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

export function cv(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

// Pre-draw a sprite: w, h in local units, (ax, ay) the anchor inside it, B = device pixels per local unit.
// draw(g) is called with the origin moved to the anchor and the scale set, so it draws in local units.
export function sprite(w, h, ax, ay, B, draw) {
  const c = cv(w * B, h * B);
  const g = c.getContext('2d');
  g.scale(B, B);
  g.translate(ax, ay);
  draw(g);
  return { c, w, h, ax, ay };
}

// Draw a sprite at the current origin, optionally stretched (sx, sy) around its anchor.
export function drawSprite(ctx, s, sx = 1, sy = 1) {
  ctx.drawImage(s.c, -s.ax * sx, -s.ay * sy, s.w * sx, s.h * sy);
}

// A soft, feathered ellipse (shadows, glows, dust). color is [r, g, b].
export function softEllipse(g, x, y, rx, ry, color, a) {
  if (rx <= 0 || ry <= 0) return;
  g.save();
  g.translate(x, y);
  g.scale(1, ry / rx);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
  gr.addColorStop(0, rgb(color, a));
  gr.addColorStop(0.55, rgb(color, a * 0.6));
  gr.addColorStop(1, rgb(color, 0));
  g.fillStyle = gr;
  g.beginPath();
  g.arc(0, 0, rx, 0, TAU);
  g.fill();
  g.restore();
}

export const HI_FONT = "'Nirmala UI', 'Noto Sans Devanagari', 'Mangal', 'Kohinoor Devanagari', sans-serif";
export const EN_FONT = "'Inter', 'Segoe UI', Arial, sans-serif";

// Shared palette, so every part of the scene belongs to the same picture.
export const PAL = {
  shadow: [43, 29, 14],
  soilPlowed: [138, 106, 74],
  soilSown: [110, 82, 56],
  soilDry: [184, 152, 112],
  yard: [205, 179, 138], // khaliyan floor (packed, plastered earth)
  cropGreen: [94, 143, 58],
  cropDeep: [63, 117, 51],
  cropYellow: [190, 176, 82],
  cropGold: [216, 178, 92],
  straw: [227, 201, 138],
  grain: [196, 148, 62],
  tractorRed: [181, 54, 43],
  thresherTeal: [47, 110, 115],
  steel: [154, 163, 170],
  galvanized: [184, 192, 198],
  brandGreen: [46, 91, 46],
  kraft: [201, 161, 117],
  wallCream: [234, 219, 181],
  flour: [244, 236, 214],
  skin: [122, 82, 54],
  clothWhite: [233, 226, 210],
  saree: [142, 47, 58],
  turban: [200, 116, 42],
  hair: [34, 26, 22],
};
