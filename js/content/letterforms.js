// GT-6k letters drawn, not set: each capital as the line a pen would follow (its strokes: a stem, a bowl, an arm), drawn
// in a studio's own hand (how heavy, how the weight swells and thins, how a stroke ends, how far it leans), and any
// stroke can be the animal's own part instead of ink: the squirrel's tail is the S, the dolphin's body the C, the
// crab's claws the arms of the U, the mammoth's trunk the J, a tusk the C. Two letters can be drawn together, one through
// the other with a gap where they cross (a monogram). Nothing here is a typeface: the letters are lines and the studio
// draws them. → parts [[polys, kind]] ('f' the colour, 'd' the light colour, 'x' cut), in a box with the capitals 1
// high, y down.

const TAU = Math.PI * 2;
// ---- the skeleton alphabet: each letter's strokes as paths (M, L, Q, C) in its own box, capitals 1 high, y down ----
const SK = {
  A: [0.8, ['M0 1L.4 0', 'M.4 0L.8 1', 'M.17 .64L.63 .64']],
  B: [0.62, ['M0 0L0 1', 'M0 0L.3 0C.56 0 .56 .48 .3 .48L0 .48', 'M0 .48L.34 .48C.64 .48 .64 1 .34 1L0 1']],
  C: [0.72, ['M.68 .2C.6 .05 .48 0 .37 0C.14 0 0 .22 0 .5C0 .78 .14 1 .37 1C.48 1 .6 .95 .68 .8']],
  D: [0.7, ['M0 0L0 1', 'M0 0L.3 0C.6 0 .7 .25 .7 .5C.7 .75 .6 1 .3 1L0 1']],
  E: [0.56, ['M0 0L0 1', 'M0 0L.56 0', 'M0 .5L.46 .5', 'M0 1L.56 1']],
  F: [0.54, ['M0 0L0 1', 'M0 0L.54 0', 'M0 .5L.44 .5']],
  G: [0.74, ['M.68 .2C.6 .05 .48 0 .37 0C.14 0 0 .22 0 .5C0 .78 .14 1 .37 1C.52 1 .66 .92 .7 .78L.7 .56', 'M.7 .56L.44 .56']],
  H: [0.66, ['M0 0L0 1', 'M.66 0L.66 1', 'M0 .5L.66 .5']],
  I: [0, ['M0 0L0 1']],
  J: [0.46, ['M.46 0L.46 .7C.46 .9 .34 1 .22 1C.1 1 0 .92 0 .78']],
  K: [0.64, ['M0 0L0 1', 'M.62 0L.02 .6', 'M.2 .42L.64 1']],
  L: [0.54, ['M0 0L0 1', 'M0 1L.54 1']],
  M: [0.84, ['M0 1L0 0', 'M0 0L.42 .66', 'M.42 .66L.84 0', 'M.84 0L.84 1']],
  N: [0.68, ['M0 1L0 0', 'M0 0L.68 1', 'M.68 1L.68 0']],
  O: [0.78, ['M.39 0C.17 0 0 .22 0 .5C0 .78 .17 1 .39 1C.61 1 .78 .78 .78 .5C.78 .22 .61 0 .39 0Z']],
  P: [0.6, ['M0 0L0 1', 'M0 0L.3 0C.6 0 .6 .52 .3 .52L0 .52']],
  Q: [0.8, ['M.39 0C.17 0 0 .22 0 .5C0 .78 .17 1 .39 1C.61 1 .78 .78 .78 .5C.78 .22 .61 0 .39 0Z', 'M.48 .74L.8 1.06']],
  R: [0.64, ['M0 0L0 1', 'M0 0L.3 0C.6 0 .6 .5 .3 .5L0 .5', 'M.26 .5L.64 1']],
  S: [0.62, ['M.6 .16C.52 .04 .42 0 .31 0C.13 0 .03 .11 .03 .25C.03 .56 .62 .44 .62 .74C.62 .9 .5 1 .31 1C.17 1 .06 .94 0 .82']],
  T: [0.7, ['M0 0L.7 0', 'M.35 0L.35 1']],
  U: [0.68, ['M0 0L0 .64C0 .88 .14 1 .34 1C.54 1 .68 .88 .68 .64L.68 0']],
  V: [0.76, ['M0 0L.38 1', 'M.38 1L.76 0']],
  W: [1.02, ['M0 0L.24 1', 'M.24 1L.51 .3', 'M.51 .3L.78 1', 'M.78 1L1.02 0']],
  X: [0.7, ['M0 0L.7 1', 'M.7 0L0 1']],
  Y: [0.72, ['M0 0L.36 .52', 'M.72 0L.36 .52', 'M.36 .52L.36 1']],
  Z: [0.62, ['M0 0L.62 0', 'M.62 0L0 1', 'M0 1L.62 1']],
  7: [0.62, ['M0 0L.62 0', 'M.62 0L.2 1']],
};
// a path's points (M, L, Q, C; Z closes), each curve in steps
function trace(d, steps = 18) {
  const tk = d.match(/[MLQCZ]|-?[\d.]+/g), pts = []; let i = 0, cmd = '', cur = [0, 0], start = [0, 0], closed = false; const n = () => +tk[i++];
  while (i < tk.length) { if (/[MLQCZ]/.test(tk[i])) cmd = tk[i++];
    if (cmd === 'M') { cur = [n(), n()]; start = cur; pts.push(cur); } else if (cmd === 'L') { cur = [n(), n()]; pts.push(cur); }
    else if (cmd === 'Q') { const c = [n(), n()], e = [n(), n()], s = cur; for (let k = 1; k <= steps; k++) { const t = k / steps, u = 1 - t; pts.push([u * u * s[0] + 2 * u * t * c[0] + t * t * e[0], u * u * s[1] + 2 * u * t * c[1] + t * t * e[1]]); } cur = e; }
    else if (cmd === 'C') { const c1 = [n(), n()], c2 = [n(), n()], e = [n(), n()], s = cur; for (let k = 1; k <= steps; k++) { const t = k / steps, u = 1 - t; pts.push([0, 1].map((j) => u * u * u * s[j] + 3 * u * u * t * c1[j] + 3 * u * t * t * c2[j] + t * t * t * e[j])); } cur = e; }
    else if (cmd === 'Z') { closed = true; if (Math.hypot(cur[0] - start[0], cur[1] - start[1]) > 1e-6) pts.push(start); } }
  return { pts: resample(pts, 0.025), closed };
}
const len = (pts) => pts.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);
// points every step along a polyline
function resample(pts, step) {
  if (pts.length < 2) return pts; const out = [pts[0]]; let carry = 0;
  for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], d = Math.hypot(x1 - x0, y1 - y0); let t = step - carry; while (t <= d) { out.push([x0 + ((x1 - x0) * t) / d, y0 + ((y1 - y0) * t) / d]); t += step; } carry = d - (t - step); }
  const last = pts[pts.length - 1], e = out[out.length - 1]; if (Math.hypot(last[0] - e[0], last[1] - e[1]) > step * 0.3) out.push(last); return out;
}
// ---- drawing a line with width ----
export const ring = (cx, cy, rx, ry = rx, n = 24, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * TAU; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
const normals = (pts) => pts.map((_, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; });
// a band along pts, w(i) wide at point i (a number, or a function of i and t 0 … 1 along it), offset to one side if asked
export function band(pts, w, { off = 0 } = {}) {
  const N = normals(pts), L = [], R = [], wd = typeof w === 'function' ? w : () => w;
  pts.forEach((p, i) => { const h = wd(i, i / Math.max(1, pts.length - 1)) / 2, o = typeof off === 'function' ? off(i / Math.max(1, pts.length - 1)) : off; L.push([p[0] + N[i][0] * (o + h), p[1] + N[i][1] * (o + h)]); R.push([p[0] + N[i][0] * (o - h), p[1] + N[i][1] * (o - h)]); });
  return [...L, ...R.reverse()];
}
export const area = (p) => p.reduce((a, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return a + x * v - u * y; }, 0) / 2;
const pos = (p) => (area(p) < 0 ? p.slice().reverse() : p);

// ---- the hands: how each studio's pen draws a stroke ----
// weight (of the capitals' height), contrast (0 even … 1: the stroke thins as it runs across), axis (the pen's angle,
// degrees: where it is thickest), ends ('round', 'square', 'slab', 'flare', 'point', 'ball'), slant (degrees, a lean)
export const HANDS = {
  block: { weight: 0.2, contrast: 0, ends: 'square' }, // (heavy, even, cut square: Blockhaus)
  varsity: { weight: 0.19, contrast: 0.15, axis: 0, ends: 'slab' }, // (heavy, a little contrast, slab serifs)
  pro: { weight: 0.18, contrast: 0.3, axis: 20, ends: 'point', slant: 12 }, // (leaning, sharp ends)
  heritage: { weight: 0.1, contrast: 0.55, axis: 0, ends: 'slab' }, // (light Roman, thick and thin)
  comic: { weight: 0.22, contrast: 0, ends: 'round', slant: 6 }, // (fat, round, bouncy)
  script: { weight: 0.12, contrast: 0.7, axis: 35, ends: 'point', slant: 18 }, // (a pen at an angle, leaning hard)
  deco: { weight: 0.13, contrast: 0.85, axis: 0, ends: 'square' }, // (thin hairlines against thick stems)
  frontier: { weight: 0.16, contrast: 0.4, axis: 0, ends: 'flare' }, // (flared, spurred ends)
  guild: { weight: 0.14, contrast: 0.75, axis: 40, ends: 'flare' }, // (a broad nib, pointed flares)
  neon: { weight: 0.09, contrast: 0, ends: 'round', inline: true }, // (a tube: even, round, a line down it)
};
// the width at a point by the stroke's direction there, the hand's weight and contrast
function penWidth(hand, pts, i) {
  const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], ang = Math.atan2(b[1] - a[1], b[0] - a[0]), ax = ((hand.axis ?? 0) * Math.PI) / 180;
  const across = Math.abs(Math.cos(ang - ax)); // (1 running across the pen's thick way: thin then)
  return hand.weight * (1 - (hand.contrast || 0) * across * 0.85);
}
// a stroke in a hand → polys: the band and its ends
function inked(hand, pts, closed, grow = 0, free = [true, true]) {
  const n = pts.length, ends = hand.ends || 'round', out = [], near = (t) => (t < 0.5 ? (free[0] ? t : 1) : (free[1] ? 1 - t : 1)); // (how near a free end: a joined end is never tapered or flared)
  const W = (i, t) => { let w = penWidth(hand, pts, i) + grow; if (!closed && ends === 'point') w *= Math.min(1, 0.25 + 3 * near(t)); if (!closed && ends === 'flare') w *= 1 + 0.6 * Math.max(0, 1 - 6 * near(t)); return w; };
  out.push(band(pts, W));
  if (!closed) for (const [p, q, t] of [[pts[0], pts[1], 0], [pts[n - 1], pts[n - 2], 1]]) {
    if (!free[t] && ends !== 'round') { const w = W(t ? n - 1 : 0, t); out.push(ring(p[0], p[1], w / 2, undefined, 14)); continue; } // (a joint: filled round, nothing on it)
    const w = W(t ? n - 1 : 0, t), dx = p[0] - q[0], dy = p[1] - q[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
    if (ends === 'round' || ends === 'ball') out.push(ring(p[0], p[1], (ends === 'ball' ? w * 0.75 : w / 2), undefined, 16));
    if (ends === 'square') out.push([[p[0] - uy * w / 2, p[1] + ux * w / 2], [p[0] + ux * grow / 2 - uy * w / 2, p[1] + uy * grow / 2 + ux * w / 2], [p[0] + ux * grow / 2 + uy * w / 2, p[1] + uy * grow / 2 - ux * w / 2], [p[0] + uy * w / 2, p[1] - ux * w / 2]]);
    if (ends === 'slab') { const s = hand.weight * 0.9 + grow, h = hand.weight * 0.32 + grow; out.push([[p[0] - uy * s + ux * h * 0.1, p[1] + ux * s + uy * h * 0.1], [p[0] - uy * s - ux * h, p[1] + ux * s - uy * h], [p[0] + uy * s - ux * h, p[1] - ux * s - uy * h], [p[0] + uy * s + ux * h * 0.1, p[1] - ux * s + uy * h * 0.1]]); }
  }
  return out;
}

// ---- the animal's part, in place of a stroke (or on it) ----
// each (pts: the stroke's line, hand, o: options, grow) → [[kind, polys]]: the part drawn along the stroke's own line,
// so the letter is still there in its shape
const along = (pts, t) => { const i = Math.min(pts.length - 1, Math.max(0, Math.round(t * (pts.length - 1)))); return [pts[i], normals(pts)[i], i]; };
// (which side of a stroke is its outside: away from where the letter's middle is)
const outward = (pts, centre) => { const [p, nrm] = along(pts, 0.5); return Math.sign((p[0] - centre[0]) * nrm[0] + (p[1] - centre[1]) * nrm[1]) || 1; };
export const PARTS = {
  // a bushy tail: swelling toward its end, the fur cut in along its outside, curling round at the tip (a squirrel's)
  tail: (pts, hand, o, g, side) => { const w0 = hand.weight * 0.8, w1 = hand.weight * (o.big ?? 3), ext = curlOn(pts, o.curl ?? 0.9, 0.12), P = [...pts, ...ext], W = (i, t) => w0 + (w1 - w0) * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.55) + g;
    // (the fur: soft tufts out along its outside, more and bigger toward the end, and a light streak down its middle)
    const N = normals(P), tufts = []; for (let k = Math.round(P.length * 0.4); k < P.length - 2; k += 5) { const t = k / (P.length - 1), w = W(k, t) / 2, [x, y] = P[k], [nx, ny] = N[k]; tufts.push(ring(x + nx * side * w * 0.7, y + ny * side * w * 0.7, w * 0.45 + g, undefined, 14)); }
    return [['f', [band(P, W), ...tufts]], ...(g ? [] : [['d', [band(P.slice(Math.round(P.length * 0.3), -4), (i, t) => W(0, 0.3 + 0.7 * t) * 0.12, { off: (t) => side * W(0, 0.3 + 0.7 * t) * 0.12 })]]])]; },
  // a body: the head at the start (and its beak), the back's fin, the flukes at the end, the light belly (a dolphin's)
  body: (pts, hand, o, g, side) => { const P = pts, W = (i, t) => hand.weight * (o.big ?? 1.9) * (t < 0.18 ? 0.7 + 1.7 * t : 1 - 0.75 * ((t - 0.18) / 0.82) ** 1.4) + g, out = [band(P, W)];
    const [h, hn] = along(P, 0), back = [P[0][0] - P[1][0], P[0][1] - P[1][1]], bl = Math.hypot(...back) || 1, bx = back[0] / bl, by = back[1] / bl, bw = W(0, 0) / 2;
    out.push([[h[0] + hn[0] * bw * 0.6, h[1] + hn[1] * bw * 0.6], [h[0] + bx * hand.weight * (o.beak ?? 0.9), h[1] + by * hand.weight * (o.beak ?? 0.9)], [h[0] - hn[0] * bw * 0.4, h[1] - hn[1] * bw * 0.4]]);
    const [f, fn] = along(P, o.finAt ?? 0.38), fw = W(0, o.finAt ?? 0.38) / 2, [f2] = along(P, (o.finAt ?? 0.38) + 0.1);
    out.push([[f[0] + fn[0] * side * fw * 0.8, f[1] + fn[1] * side * fw * 0.8], [f2[0] + fn[0] * side * (fw + hand.weight * 1.1) + (f2[0] - f[0]) * 0.8, f2[1] + fn[1] * side * (fw + hand.weight * 1.1) + (f2[1] - f[1]) * 0.8], [f2[0] + fn[0] * side * fw * 0.7, f2[1] + fn[1] * side * fw * 0.7]]);
    const [e, en] = along(P, 1), dir = [P[P.length - 1][0] - P[P.length - 2][0], P[P.length - 1][1] - P[P.length - 2][1]], dl = Math.hypot(...dir) || 1, ux = dir[0] / dl, uy = dir[1] / dl, fl = hand.weight * (o.flukes ?? 1.3);
    out.push([[e[0] - ux * 0.02, e[1] - uy * 0.02], [e[0] + en[0] * fl + ux * fl * 0.5, e[1] + en[1] * fl + uy * fl * 0.5], [e[0] + ux * fl * 0.25, e[1] + uy * fl * 0.25], [e[0] - en[0] * fl + ux * fl * 0.5, e[1] - en[1] * fl + uy * fl * 0.5]]);
    if (g) return [['f', out]];
    const belly = band(P.slice(Math.round(P.length * 0.06), Math.round(P.length * 0.7)), (i, t) => W(0, 0.06 + t * 0.64) * 0.32, { off: (t) => -side * W(0, 0.06 + t * 0.64) * 0.28 });
    const [ey, eyn] = along(P, 0.07); return [['f', out], ['d', [belly]], ['x', [ring(ey[0] + eyn[0] * side * W(0, 0.07) * 0.18, ey[1] + eyn[1] * side * W(0, 0.07) * 0.18, hand.weight * 0.16, undefined, 12)]]]; },
  // a claw at each free end: the stroke thick, jointed, opening into a pincer (a crab's)
  claw: (pts, hand, o, g, side) => { const W = () => hand.weight * (o.big ?? 1.25) + g, out = [band(pts, W)], cuts = [];
    for (const t of o.ends ?? [0, 1].filter((e) => o.free?.[e] ?? e === 1)) { const [p] = along(pts, t), q = along(pts, t ? 0.9 : 0.1)[0], dx = p[0] - q[0], dy = p[1] - q[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, nx = -uy, ny = ux, s = hand.weight * (o.pincer ?? 2.2) + g;
      // (the claw's palm, its fixed finger out straight and the moving one curving in to meet it, the gap between them cut)
      out.push(ring(p[0] + ux * s * 0.15, p[1] + uy * s * 0.15, s * 0.42, s * 0.42, 20));
      out.push(band(arcPts([p[0] + ux * s * 0.3 + nx * s * 0.22, p[1] + uy * s * 0.3 + ny * s * 0.22], [p[0] + ux * s * 0.95 + nx * s * 0.42, p[1] + uy * s * 0.95 + ny * s * 0.42], [p[0] + ux * s * 1.25 + nx * s * 0.05, p[1] + uy * s * 1.25 + ny * s * 0.05]), (i, t) => s * 0.34 * (1 - 0.8 * t) + g));
      out.push(band(arcPts([p[0] + ux * s * 0.3 - nx * s * 0.22, p[1] + uy * s * 0.3 - ny * s * 0.22], [p[0] + ux * s * 0.85 - nx * s * 0.34, p[1] + uy * s * 0.85 - ny * s * 0.34], [p[0] + ux * s * 1.15 - nx * s * 0.02, p[1] + uy * s * 1.15 - ny * s * 0.02]), (i, t) => s * 0.26 * (1 - 0.8 * t) + g));
      cuts.push(ring(p[0] + ux * s * 0.72, p[1] + uy * s * 0.72, s * 0.11, s * 0.11, 12)); }
    for (const t of [0.35, 0.62]) { const [p, nrm] = along(pts, t), w = W() * 0.62; cuts.push(band([[p[0] - nrm[0] * w, p[1] - nrm[1] * w], [p[0] + nrm[0] * w, p[1] + nrm[1] * w]], 0.022)); }
    return [['f', out], ...(g ? [] : [['x', cuts]])]; },
  // the letter as an open claw: thick where its arms meet, each arm a finger tapering to its point at a free end, the
  // teeth cut along the inside (a crab's: the C, the U, the V as pincers)
  pincer: (pts, hand, o, g, side) => { const fr = o.free || [true, true], W = (i, t) => { const d = Math.min(fr[0] ? t : 1, fr[1] ? 1 - t : 1); return hand.weight * (o.big ?? 1.9) * Math.min(1, 0.12 + 1.9 * d) + g; }, teeth = [];
    for (let k = 3; k < pts.length - 3; k += 3) { const t = k / (pts.length - 1), d = Math.min(fr[0] ? t : 1, fr[1] ? 1 - t : 1); if (d > 0.42) continue; const [p, n] = along(pts, t), w = W(k, t) / 2, [q] = along(pts, Math.min(1, t + 0.04)); teeth.push([[p[0] - n[0] * side * w * 1.02, p[1] - n[1] * side * w * 1.02], [q[0] - n[0] * side * w * 0.45, q[1] - n[1] * side * w * 0.45], [q[0] - n[0] * side * w * 1.02 + (q[0] - p[0]), q[1] - n[1] * side * w * 1.02 + (q[1] - p[1])]]); }
    return [['f', [band(pts, W)]], ...(g ? [] : [['x', teeth]])]; },
  // a tusk: light, thick at its root, curving to a point, a ring or two near the root (a mammoth's, a boar's)
  tusk: (pts, hand, o, g) => { if (o.pair) { const m = Math.round(pts.length / 2), q = { ...o, pair: false }; return [...PARTS.tusk(pts.slice(0, m + 1).reverse(), hand, q, g), ...PARTS.tusk(pts.slice(m), hand, q, g)]; } // (a pair, from the middle out: the U's two tusks)
    const P = o.rev ? pts.slice().reverse() : pts, W = (i, t) => hand.weight * (o.big ?? 1.5) * (1 - 0.92 * t ** 1.2) + g;
    return [[o.dark ? 'f' : 'd', [band(P, W)]], ...(g ? [] : [['x', [0.07, 0.13].map((t) => { const [p, n] = along(P, t), w = W(0, t) * 0.6; return band([[p[0] - n[0] * w, p[1] - n[1] * w], [p[0] + n[0] * w, p[1] + n[1] * w]], 0.016); })]])]; },
  // a trunk: wrinkled across, curling up at its end, two nostrils (an elephant's, a mammoth's)
  trunk: (pts, hand, o, g) => { const ext = curlOn(pts, o.curl ?? 0.7, 0.08), P = [...pts, ...ext], W = (i, t) => hand.weight * (o.big ?? 1.6) * (1 - 0.55 * t) + g, cuts = [];
    for (let k = 5; k < P.length * 0.7; k += 6) { const [p, n] = along(P, k / (P.length - 1)), w = W(0, k / (P.length - 1)) * 0.5; cuts.push(band([[p[0] + n[0] * w * 0.15, p[1] + n[1] * w * 0.15], [p[0] + n[0] * w * 1.1, p[1] + n[1] * w * 1.1]], 0.02)); }
    const [e] = along(P, 1); return [['f', [band(P, W), ring(e[0], e[1], W(0, 1) / 2, undefined, 14)]], ...(g ? [] : [['x', cuts]])]; },
  // a horn: ridged across, curling round, pointed (a ram's, a bull's)
  horn: (pts, hand, o, g) => { const ext = curlOn(pts, o.curl ?? 1.1, 0.1), P = [...pts, ...ext], W = (i, t) => hand.weight * (o.big ?? 1.7) * (1 - 0.9 * t) + g, cuts = [];
    for (let k = 3; k < P.length * 0.75; k += 5) { const [p, n] = along(P, k / (P.length - 1)), w = W(0, k / (P.length - 1)) * 0.55; cuts.push(band([[p[0] - n[0] * w * 1.1, p[1] - n[1] * w * 1.1], [p[0] - n[0] * w * 0.1, p[1] - n[1] * w * 0.1]], 0.02)); }
    return [[o.light ? 'd' : 'f', [band(P, W)]], ...(g ? [] : [['x', cuts]])]; },
  // an arm with its suckers, curling at the end (an octopus's)
  tentacle: (pts, hand, o, g, side) => { const ext = curlOn(pts, o.curl ?? 1.2, 0.07), P = [...pts, ...ext], W = (i, t) => hand.weight * (o.big ?? 1.3) * (1 - 0.8 * t) + g, dots = [];
    for (let k = 3; k < P.length - 4; k += 3) { const t = k / (P.length - 1), [p, n] = along(P, t), w = W(0, t); dots.push(ring(p[0] - n[0] * side * w * 0.22, p[1] - n[1] * side * w * 0.22, w * 0.16, undefined, 10)); }
    return [['f', [band(P, W)]], ...(g ? [] : [['d', dots]])]; },
  // a long neck and its head at the start, the bill bent down, its end dark (a flamingo's, a heron's)
  neck: (pts, hand, o, g, side) => { const P = pts, W = () => hand.weight * (o.thin ?? 0.75) + g, [h, hn] = along(P, 0), r = hand.weight * 1.05 + g, back = [P[0][0] - P[2][0], P[0][1] - P[2][1]], bl = Math.hypot(...back) || 1, bx = back[0] / bl, by = back[1] / bl;
    // (the head upright whatever way the neck comes in: the bill out forward, to the right, bending down; the eye above it)
    const c = [h[0] + bx * r * 0.6, h[1] + by * r * 0.6], f = o.face ?? 1, tip = [c[0] + f * r * 1.9, c[1] + r * 1.5];
    const bill = band(arcPts([c[0] + f * r * 0.6, c[1] - r * 0.05], [c[0] + f * r * 1.9, c[1] - r * 0.15], tip), (i, t) => r * 0.85 * (1 - 0.7 * t) + g);
    return [['f', [band(P, W), ring(c[0], c[1], r, undefined, 18)]], [o.billLight === false ? 'f' : 'd', [bill]], ...(g ? [] : [['x', [ring(c[0] + f * r * 0.15, c[1] - r * 0.3, r * 0.2, undefined, 10)]]])]; },
  // quills: the stroke drawn as a sheaf of long spines, light at their tips (a porcupine's)
  quills: (pts, hand, o, g) => { const n = o.n ?? 4, W = hand.weight * 1.6, f = [], d = [];
    for (let k = 0; k < n; k++) { const off = (k / (n - 1) - 0.5) * W, sh = (k % 2) * 0.08, P = pts.slice(Math.round(sh * pts.length)), Q = extend(P, 0.12 + 0.08 * (k % 3)), w = (i, t) => (W / n) * 1.1 * (1 - 0.9 * t) + g; f.push(band(Q, w, { off })); if (!g) d.push(band(Q.slice(Math.round(Q.length * 0.72)), (i, t) => (W / n) * 0.9 * (1 - t), { off })); }
    return [['f', f], ...(g ? [] : [['d', d]])]; },
  // a feather: the quill down the middle, the vane either side notched (a bird's)
  feather: (pts, hand, o, g) => { const W = (i, t) => hand.weight * (o.big ?? 1.7) * Math.sin(Math.min(1, t * 1.1) * Math.PI * 0.9 + 0.15) + g, cuts = [];
    for (const t of [0.35, 0.6]) { const [p, n] = along(pts, t), w = W(0, t) / 2; for (const s of [1, -1]) cuts.push([[p[0] + n[0] * s * w * 1.1, p[1] + n[1] * s * w * 1.1], [p[0] + n[0] * s * w * 0.3, p[1] + n[1] * s * w * 0.3], [p[0] + n[0] * s * w * 1.1 + (pts[Math.min(pts.length - 1, Math.round(t * pts.length) + 3)][0] - p[0]), p[1] + n[1] * s * w * 1.1 + (pts[Math.min(pts.length - 1, Math.round(t * pts.length) + 3)][1] - p[1])]]); }
    return [['f', [band(pts, W)]], ...(g ? [] : [['x', [...cuts, band(pts.slice(2, -3), 0.012)]]])]; },
  // a bill: the stroke as the bill, deep at its root, a ridge along it, its tip dark (a toucan's)
  bill: (pts, hand, o, g) => { const P = o.rev ? pts.slice().reverse() : pts, W = (i, t) => hand.weight * (o.big ?? 1.6) * (1 - 0.85 * t ** 1.3) + g;
    return [['d', [band(P, W)]], ['f', [band(P.slice(Math.round(P.length * 0.78)), (i, t) => W(0, 0.78 + 0.22 * t))]], ...(g ? [] : [['x', [band(P.slice(1, Math.round(P.length * 0.8)), 0.014)]]])]; },
  // a ghost's trailing wisp: the stroke thinning to a wavy, rippling end (the Boogeys)
  wisp: (pts, hand, o, g, side) => { const W = (i, t) => hand.weight * (o.big ?? 1.6) * (t < 0.55 ? 1 : 1 - 0.85 * ((t - 0.55) / 0.45)) + g;
    return [['f', [band(pts, W, { off: (t) => (t > 0.5 ? Math.sin(t * 26) * hand.weight * 0.35 * (t - 0.5) * 2 : 0) })]]]; },
  // a cue: long and straight, its tip light, a ring at the joint (the Hustlers)
  cue: (pts, hand, o, g) => { const P = o.rev ? pts.slice().reverse() : pts, W = (i, t) => hand.weight * (1.25 - 0.55 * t) + g, n = P.length;
    return [['f', [band(P, W)]], ...(g ? [] : [['d', [band(P.slice(Math.round(n * 0.9)), (i, t) => W(0, 0.9 + 0.1 * t) * 1.02), band(P.slice(Math.round(n * 0.45), Math.round(n * 0.5)), (i, t) => W(0, 0.47) * 1.04)]]])]; },
  // a fin up off the stroke's back (a shark's: the Sharks)
  fin: (pts, hand, o, g, side) => { const t = o.at ?? 0.45, [p, n] = along(pts, t), [q] = along(pts, Math.min(1, t + 0.16)), [r] = along(pts, Math.max(0, t - 0.06)), w = penWidth(hand, pts, 0) / 2, h = hand.weight * (o.big ?? 2.4) + g;
    return [['f', [[[r[0] + n[0] * side * w * 0.6, r[1] + n[1] * side * w * 0.6], [p[0] + n[0] * side * h + (q[0] - p[0]) * 0.9, p[1] + n[1] * side * h + (q[1] - p[1]) * 0.9], [q[0] + n[0] * side * (h * 0.25), q[1] + n[1] * side * (h * 0.25)], [q[0] + n[0] * side * w * 0.6, q[1] + n[1] * side * w * 0.6]]]]]; },
  // a card suit at the stroke's free end (the Aces: a spade; hearts, clubs, diamonds)
  suit: (pts, hand, o, g) => { const t = o.at ?? (o.free?.[1] === false ? 0 : 1), [p] = along(pts, t), s = hand.weight * (o.big ?? 1.6) + g, kind = o.suit || 'spade', f = [];
    if (kind === 'diamond') f.push([[p[0], p[1] - s], [p[0] + s * 0.7, p[1]], [p[0], p[1] + s], [p[0] - s * 0.7, p[1]]]);
    else if (kind === 'club') f.push(ring(p[0], p[1] - s * 0.45, s * 0.42), ring(p[0] - s * 0.45, p[1] + s * 0.1, s * 0.42), ring(p[0] + s * 0.45, p[1] + s * 0.1, s * 0.42), [[p[0] - s * 0.15, p[1]], [p[0] + s * 0.15, p[1]], [p[0] + s * 0.35, p[1] + s * 0.8], [p[0] - s * 0.35, p[1] + s * 0.8]]);
    else { const up = kind === 'spade' ? -1 : 1; f.push(ring(p[0] - s * 0.38, p[1] - up * s * 0.05, s * 0.42), ring(p[0] + s * 0.38, p[1] - up * s * 0.05, s * 0.42), [[p[0] - s * 0.78, p[1] - up * s * 0.1], [p[0], p[1] + up * s * 0.9], [p[0] + s * 0.78, p[1] - up * s * 0.1]]); if (kind === 'spade') f.push([[p[0] - s * 0.12, p[1] + s * 0.2], [p[0] + s * 0.12, p[1] + s * 0.2], [p[0] + s * 0.32, p[1] + s * 0.75], [p[0] - s * 0.32, p[1] + s * 0.75]]); }
    return [[o.light ? 'd' : 'f', f]]; },
  // a rake's teeth at the stroke's end (the Croupiers)
  rake: (pts, hand, o, g) => { const t = o.at ?? 1, [p] = along(pts, t), q = along(pts, t ? 0.9 : 0.1)[0], dx = p[0] - q[0], dy = p[1] - q[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, nx = -uy, ny = ux, s = hand.weight * 2.2 + g, f = [band([[p[0] - nx * s, p[1] - ny * s], [p[0] + nx * s, p[1] + ny * s]], hand.weight * 0.55 + g)];
    for (let k = 0; k < 5; k++) { const a = -s + (2 * s * k) / 4; f.push(band([[p[0] + nx * a, p[1] + ny * a], [p[0] + nx * a + ux * s * 0.6, p[1] + ny * a + uy * s * 0.6]], hand.weight * 0.28 + g)); } return [['f', f]]; },
  // a coin's milled edge along the stroke's outside (the Bank Shots, the Jackpots)
  coin: (pts, hand, o, g, side) => (g ? [] : [['x', Array.from({ length: Math.round(pts.length / 2.5) }, (_, k) => { const [p, n] = along(pts, (k + 0.5) / Math.round(pts.length / 2.5)), w = penWidth(hand, pts, 0) / 2; return band([[p[0] + n[0] * side * w * 0.55, p[1] + n[1] * side * w * 0.55], [p[0] + n[0] * side * w * 1.1, p[1] + n[1] * side * w * 1.1]], 0.014); })]]),
  // a flat paddle at the free end, crosshatched (a beaver's tail)
  paddle: (pts, hand, o, g) => { const t = o.free?.[1] === false ? 0 : 1, [p] = along(pts, t), q = along(pts, t ? 0.9 : 0.1)[0], dx = p[0] - q[0], dy = p[1] - q[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, L = hand.weight * 3 + g, W = hand.weight * 1.4 + g, c = [p[0] + ux * L * 0.45, p[1] + uy * L * 0.45], a = Math.atan2(uy, ux);
    const pad = ring(0, 0, L * 0.55, W, 24).map(([x, y]) => [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a)]), cuts = [];
    if (!g) for (const k of [-0.5, -0.15, 0.2]) for (const s2 of [1, -1]) { const x0 = k * L, x1 = x0 + L * 0.3, rot = ([x, y]) => [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a)]; cuts.push(band([rot([x0, -s2 * W * 0.7]), rot([x1, s2 * W * 0.7])], 0.014)); }
    return [['f', [band(pts, penWidth(hand, pts, 0) + g), pad]], ...(cuts.length ? [['x', cuts]] : [])]; },
  // a mane: pointed tufts all along the stroke's outside (a lion's, a stallion's)
  mane: (pts, hand, o, g, side) => [['f', [band(pts, penWidth(hand, pts, 0) * 1.1 + g), ...spikesAlong(pts, hand, side, 2, 1.5, (k) => hand.weight * (o.big ?? 1.1) * (0.8 + 0.4 * ((k * 7) % 5) / 4) + g)]]],
  // a light streak down the stroke (a badger's white stripe, a penguin's front)
  streak: (pts, hand, o, g, side) => [['f', inked(hand, pts, false, g)], ...(g ? [] : [['d', [band(pts.slice(2, -2), (i) => penWidth(hand, pts, i) * (o.w ?? 0.4), { off: () => side * penWidth(hand, pts, 0) * (o.off ?? 0) })]]])],
  // short spines along its outside (a hedgehog's)
  spines: (pts, hand, o, g, side) => [['f', spikesAlong(pts, hand, side, 1, -1.2, () => hand.weight * (o.big ?? 0.9) + g, 0.5)]],
  // curved claws hooked off the free ends (a sloth's, a bear's)
  hooks: (pts, hand, o, g) => { const f = []; for (const t of [0, 1].filter((e) => o.free?.[e] ?? e === 1)) { const [p, n] = along(pts, t), q = along(pts, t ? 0.92 : 0.08)[0], dx = p[0] - q[0], dy = p[1] - q[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, s = hand.weight * (o.big ?? 1.6) + g;
      for (const k of [-1, 0, 1]) { const b = [p[0] + n[0] * k * penWidth(hand, pts, 0) * 0.32, p[1] + n[1] * k * penWidth(hand, pts, 0) * 0.32]; f.push(band(arcPts(b, [b[0] + ux * s * 0.9, b[1] + uy * s * 0.9], [b[0] + ux * s * 0.7 + n[0] * s * 0.6, b[1] + uy * s * 0.7 + n[1] * s * 0.6]), (i, tt) => hand.weight * 0.45 * (1 - 0.85 * tt) + g)); } }
    return [['f', [band(pts, penWidth(hand, pts, 0) + g), ...f]]]; },
  // a needle of a bill out past the free end (a hummingbird's, a marlin's)
  needle: (pts, hand, o, g) => { const t = o.free?.[1] === false ? 0 : 1, [p] = along(pts, t), q = along(pts, t ? 0.92 : 0.08)[0], dx = p[0] - q[0], dy = p[1] - q[1], l = Math.hypot(dx, dy) || 1, L = o.len ?? 0.7;
    return [['f', [band(pts, penWidth(hand, pts, 0) + g), band([p, [p[0] + (dx / l) * L, p[1] + (dy / l) * L]], (i, tt) => hand.weight * 0.5 * (1 - 0.9 * tt) + g)]]]; },
  // the stroke winding on into a spiral, an even line (a snail's shell, a curl)
  spiral: (pts, hand, o, g) => { const P = [...pts, ...curlOn(pts, o.turns ?? 1.5, o.r ?? 0.2)]; return [['f', [band(P, penWidth(hand, pts, 0) * (o.big ?? 1) + g)]]]; },
  // a row of teeth along the inside (a crocodile's jaw)
  jaws: (pts, hand, o, g, side) => { const N = normals(pts), f = [inked(hand, pts, false, g)].flat(), w = penWidth(hand, pts, 0) / 2, d = [];
    for (let k = 2; k < pts.length - 2; k += 2) { const [x, y] = pts[k], [nx, ny] = N[k], q = pts[k + 1], L = hand.weight * 0.6; d.push([[x - nx * side * w * 0.7, y - ny * side * w * 0.7], [x - nx * side * (w + L) + (q[0] - x) * 0.5, y - ny * side * (w + L) + (q[1] - y) * 0.5], [q[0] - nx * side * w * 0.7, q[1] - ny * side * w * 0.7]]); }
    return [['f', f], [o.dark ? 'f' : 'd', d]]; },
  // three claw marks slashed through (a panther's, a cougar's)
  slash: (pts, hand, o, g) => (g ? [] : [['x', [-1, 0, 1].map((k) => { const [p, n] = along(pts, (o.at ?? 0.5) + k * 0.07), w = penWidth(hand, pts, 0) * 0.9; return band([[p[0] - n[0] * w + k * 0.01, p[1] - n[1] * w - 0.05], [p[0] + n[0] * w + 0.03, p[1] + n[1] * w + 0.05]], (i, t) => hand.weight * 0.2 * Math.sin(Math.PI * t)); })]]),
  // a stinger: the stroke curling up to a barb (a scorpion's, a hornet's)
  stinger: (pts, hand, o, g) => { const ext = curlOn(pts, o.curl ?? 0.45, 0.14), P = [...pts, ...ext], e = P[P.length - 1], q = P[P.length - 3], dx = e[0] - q[0], dy = e[1] - q[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, s = hand.weight * 1.3 + g;
    return [['f', [band(P, (i, t) => penWidth(hand, pts, 0) * (1 - 0.35 * t) + g), [[e[0] + ux * s * 1.2, e[1] + uy * s * 1.2], [e[0] - uy * s * 0.5, e[1] + ux * s * 0.5], [e[0] + uy * s * 0.5, e[1] - ux * s * 0.5]]]]]; },
  // stripes cut in from alternate sides, tapering (a tiger's)
  stripes: (pts, hand, o, g) => (g ? [] : [['x', Array.from({ length: o.n ?? 4 }, (_, k) => { const t = (k + 0.55) / ((o.n ?? 4) + 0.1), [p, n] = along(pts, t), s = k % 2 ? 1 : -1, w = hand.weight * 0.75, [q] = along(pts, Math.min(1, t + 0.09)), [m] = along(pts, Math.min(1, t + 0.05)); return [[p[0] + n[0] * s * w, p[1] + n[1] * s * w], [q[0] + n[0] * s * w, q[1] + n[1] * s * w], [m[0] - n[0] * s * w * 0.55, m[1] - n[1] * s * w * 0.55]]; })]]),
  // plain bands across (an armadillo's, a hornet's)
  bands: (pts, hand, o, g) => (g ? [] : [['x', Array.from({ length: o.n ?? 4 }, (_, k) => { const [p, n] = along(pts, (k + 1) / ((o.n ?? 4) + 1)), w = hand.weight * 1.3; return band([[p[0] - n[0] * w, p[1] - n[1] * w], [p[0] + n[0] * w, p[1] + n[1] * w]], hand.weight * 0.22); })]]),
  // dice pips cut into the stroke (the Pips, Snake Eyes, Boxcars)
  pips: (pts, hand, o, g) => (g ? [] : [['x', Array.from({ length: o.n ?? 3 }, (_, k) => { const [p] = along(pts, (k + 0.5) / (o.n ?? 3)); return ring(p[0], p[1], hand.weight * 0.22, undefined, 14); })]]),
  // a stack of chips: the stroke in short rounded slabs, the edge-notches of a casino chip on each (the Stackers, the Antes)
  chips: (pts, hand, o, g) => { const n = o.n ?? 5, f = [], x = []; for (let k = 0; k < n; k++) { const a = Math.round((k / n) * (pts.length - 1)), b = Math.round(((k + 1) / n) * (pts.length - 1)), seg = pts.slice(a, b + 1); if (seg.length < 2) continue; f.push(band(seg, hand.weight * 1.35 + g)); if (!g) { const [p, nrm] = along(seg, 0.5), w = hand.weight * 0.68; x.push(band([[p[0] - nrm[0] * w, p[1] - nrm[1] * w], [p[0] - nrm[0] * w * 0.55, p[1] - nrm[1] * w * 0.55]], hand.weight * 0.25), band([[p[0] + nrm[0] * w, p[1] + nrm[1] * w], [p[0] + nrm[0] * w * 0.55, p[1] + nrm[1] * w * 0.55]], hand.weight * 0.25)); x.push(band([[seg[seg.length - 1][0] - nrm[0] * w, seg[seg.length - 1][1] - nrm[1] * w], [seg[seg.length - 1][0] + nrm[0] * w, seg[seg.length - 1][1] + nrm[1] * w]], 0.02)); } }
    return [['f', f], ...(g ? [] : [['x', x]])]; },
  // an arrowhead at the stroke's end (the Hi-Los, the Longshots)
  arrow: (pts, hand, o, g) => { const t = o.at ?? 1, [p] = along(pts, t), q = along(pts, t ? 0.92 : 0.08)[0], dx = p[0] - q[0], dy = p[1] - q[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, s = hand.weight * 1.9 + g;
    return [['f', [[[p[0] + ux * s, p[1] + uy * s], [p[0] - uy * s * 0.8 - ux * s * 0.2, p[1] + ux * s * 0.8 - uy * s * 0.2], [p[0] + uy * s * 0.8 - ux * s * 0.2, p[1] - ux * s * 0.8 - uy * s * 0.2]]]]]; },
  // a crown's points up off the stroke (the Kings)
  crown: (pts, hand, o, g) => { const n = o.n ?? 3, f = []; for (let k = 0; k < n; k++) { const [p, nrm] = along(pts, (k + 0.5) / n), s = -1, h = hand.weight * (k === (n - 1) / 2 ? 2.4 : 1.8) + g, w = hand.weight * 0.6 + g; f.push([[p[0] - (pts[1][0] - pts[0][0]) * 0 - nrm[1] * w, p[1] + nrm[0] * w], [p[0] + nrm[0] * s * h, p[1] + nrm[1] * s * h], [p[0] + nrm[1] * w, p[1] - nrm[0] * w]]); f.push(ring(p[0] + nrm[0] * s * h, p[1] + nrm[1] * s * h, hand.weight * 0.3 + g, undefined, 10)); } return [['f', f]]; },
};
// points along a stroke's outside, every other one: each from its foot (reach points on), leaning on (+) or back (−), len(k) long
function spikesAlong(pts, hand, side, reach, lean, len, foot = 0.6) { const N = normals(pts), w = penWidth(hand, pts, 0) / 2, out = [];
  for (let k = 1; k < pts.length - 1; k += 2) { const [x, y] = pts[k], [nx, ny] = N[k], q = pts[Math.min(pts.length - 1, k + reach)], L = len(k); out.push([[x + nx * side * w * foot, y + ny * side * w * foot], [x + nx * side * (w + L) + (q[0] - x) * lean, y + ny * side * (w + L) + (q[1] - y) * lean], [q[0] + nx * side * w * foot, q[1] + ny * side * w * foot]]); }
  return out; }
// a curl off the end of a line: carrying on the way it was going and winding round (turns, radius)
function curlOn(pts, turns, r) {
  const n = pts.length, [x, y] = pts[n - 1], [px, py] = pts[n - 2], a0 = Math.atan2(y - py, x - px), side = Math.sign(cross(pts)) || 1, out = [];
  const cx = x + Math.cos(a0 + (side * Math.PI) / 2) * r, cy = y + Math.sin(a0 + (side * Math.PI) / 2) * r;
  for (let k = 1; k <= 24; k++) { const t = k / 24, a = a0 - (side * Math.PI) / 2 + side * t * turns * TAU, rr = r * (1 - 0.55 * t); out.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]); }
  return resample([pts[n - 1], ...out], 0.025).slice(1);
}
const cross = (pts) => { let s = 0; for (let i = 1; i < pts.length - 1; i++) { const a = pts[i - 1], b = pts[i], c = pts[i + 1]; s += (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); } return s; };
const extend = (pts, by) => { const n = pts.length, [x, y] = pts[n - 1], [px, py] = pts[n - 2], l = Math.hypot(x - px, y - py) || 1; return [...pts, [x + ((x - px) / l) * by, y + ((y - py) / l) * by]]; };
const arcPts = (a, b, c) => Array.from({ length: 13 }, (_, i) => { const t = i / 12, u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]; });
// ---- ornaments of a whole letter (its box [x0, y0, x1, y1]): a crown or a hat on it, a mask across it, eyes in it ----
export const ORNAMENTS = {
  // a crown sat on the top (the Kings): its band and three or five points, a jewel in the middle
  crown: ([x0, y0, x1], h, o) => { const w = (x1 - x0) * (o.w ?? 0.8), cx = (x0 + x1) / 2 + (o.dx ?? 0), b = y0 - h.weight * 0.2, H = w * 0.45, n = o.n ?? 3, pts = [[cx - w / 2, b]];
    for (let k = 0; k < n; k++) { const x = cx - w / 2 + (w * (k + 0.5)) / n; pts.push([x - w / n / 2 + w * 0.02, b - H * 0.45], [x, b - H * (k === (n - 1) / 2 ? 1 : 0.8)], [x + w / n / 2 - w * 0.02, b - H * 0.45]); } pts.push([cx + w / 2, b]);
    return [['f', [pts, ...Array.from({ length: n }, (_, k) => ring(cx - w / 2 + (w * (k + 0.5)) / n, b - H * (k === (n - 1) / 2 ? 1 : 0.8), w * 0.05, undefined, 10))]], ['d', [ring(cx, b - H * 0.2, w * 0.06, undefined, 10)]]]; },
  // a top hat over it, tipped (the High Rollers)
  hat: ([x0, y0, x1], h, o) => { const w = (x1 - x0) * (o.w ?? 0.75), cx = (x0 + x1) / 2 + (o.dx ?? 0), b = y0 - h.weight * 0.1, tilt = (o.tilt ?? -8) * Math.PI / 180, rot = (pts) => pts.map(([x, y]) => [cx + (x - cx) * Math.cos(tilt) - (y - b) * Math.sin(tilt), b + (x - cx) * Math.sin(tilt) + (y - b) * Math.cos(tilt)]);
    return [['f', [rot([[cx - w * 0.62, b], [cx + w * 0.62, b], [cx + w * 0.62, b - w * 0.1], [cx - w * 0.62, b - w * 0.1]]), rot([[cx - w * 0.38, b - w * 0.08], [cx + w * 0.38, b - w * 0.08], [cx + w * 0.34, b - w * 0.75], [cx - w * 0.34, b - w * 0.75]])]], ['d', [rot([[cx - w * 0.37, b - w * 0.14], [cx + w * 0.37, b - w * 0.14], [cx + w * 0.365, b - w * 0.26], [cx - w * 0.365, b - w * 0.26]])]]]; },
  // a jester's cap's points with their bells (the Wildcards)
  jester: ([x0, y0, x1], h, o) => { const w = (x1 - x0) * (o.w ?? 0.9), cx = (x0 + x1) / 2, b = y0 - h.weight * 0.15, f = [[[cx - w / 2, b], [cx + w / 2, b], [cx + w * 0.3, b - w * 0.2], [cx - w * 0.3, b - w * 0.2]]], d = [];
    for (const [s, l] of [[-1, 0.9], [0, 0.7], [1, 0.9]]) { const tip = [cx + s * w * 0.55, b - w * l * 0.75]; f.push(band(arcPts([cx + s * w * 0.15, b - w * 0.15], [cx + s * w * 0.2, b - w * l * 0.7], tip), (i, t) => w * 0.22 * (1 - 0.85 * t))); d.push(ring(tip[0], tip[1], w * 0.08, undefined, 12)); }
    return [['f', f], ['d', d]]; },
  // a bandit's mask across it, its eyes cut out (the Rascals)
  mask: ([x0, y0, x1, y1], h, o) => { const y = y0 + (y1 - y0) * (o.at ?? 0.34), w = (x1 - x0) * 1.15, cx = (x0 + x1) / 2, t = (y1 - y0) * 0.17;
    return [['f', [[[cx - w / 2, y - t * 0.4], [cx, y - t * 0.7], [cx + w / 2, y - t * 0.4], [cx + w / 2 + t * 0.3, y + t * 0.6], [cx, y + t * 0.5], [cx - w / 2 - t * 0.3, y + t * 0.6]]]], ['x', [ring(cx - w * 0.2, y, t * 0.32, t * 0.22), ring(cx + w * 0.2, y, t * 0.32, t * 0.22)]]]; },
  // two eyes looking out of it (the Snake Eyes, the Pit Bosses): light, with their pupils
  eyes: ([x0, y0, x1, y1], h, o) => { const y = y0 + (y1 - y0) * (o.at ?? 0.3), cx = (x0 + x1) / 2, sep = (x1 - x0) * (o.sep ?? 0.24), r = (o.r ?? 0.1);
    return [['d', [ring(cx - sep, y, r * 1.3, r), ring(cx + sep, y, r * 1.3, r)]], ['f', [ring(cx - sep, y, r * 0.5), ring(cx + sep, y, r * 0.5)]]]; },
  // a pair of ears on top: round, pointed, long, or fluffy (a panda's, a wolf's, a jackrabbit's, a koala's)
  ears: ([x0, y0, x1], h, o) => { const kind = o.ear || 'round', w = x1 - x0, f = [], d = [];
    for (const s of [-1, 1]) { const cx = (x0 + x1) / 2 + s * w * (o.sep ?? 0.32), b = y0 + h.weight * 0.3, r = w * (o.r ?? 0.17);
      if (kind === 'pointed' || kind === 'long') { const H = kind === 'long' ? r * 4.2 : r * 2.2; f.push([[cx - r, b], [cx + s * r * 0.4, b - H], [cx + r, b]]); d.push([[cx - r * 0.45, b - h.weight * 0.2], [cx + s * r * 0.3, b - H * 0.75], [cx + r * 0.45, b - h.weight * 0.2]]); }
      else { f.push(ring(cx, b - r * 0.6, r)); if (kind === 'fluffy') for (let k = 0; k < 6; k++) { const a = Math.PI + s * 0.3 + (k / 5) * Math.PI * 0.9 * -s + (s < 0 ? 0 : Math.PI * 0.1); f.push(ring(cx + Math.cos(a) * r, b - r * 0.6 + Math.sin(a) * r, r * 0.34, undefined, 10)); } d.push(ring(cx, b - r * 0.55, r * 0.5)); } }
    return [['f', f], ['d', d]]; },
  // antlers branching up off the top (a stag's)
  antlers: ([x0, y0, x1], h, o) => { const w = x1 - x0, f = [];
    for (const s of [-1, 1]) { const b = [(x0 + x1) / 2 + s * w * 0.22, y0 + h.weight * 0.2], beam = arcPts(b, [b[0] + s * w * 0.5, b[1] - w * 0.3], [b[0] + s * w * 0.35, b[1] - w * 0.95]); f.push(band(beam, (i, t) => h.weight * 0.55 * (1 - 0.6 * t)));
      for (const t of [0.35, 0.65, 0.9]) { const p = beam[Math.round(t * 12)]; f.push(band([p, [p[0] - s * w * 0.12, p[1] - w * 0.28]], (i, tt) => h.weight * 0.4 * (1 - 0.8 * tt))); } }
    return [['f', f]]; },
  // horns curving out from the top corners (a bull's, a bison's)
  horns: ([x0, y0, x1], h, o) => { const w = x1 - x0, f = []; for (const s of [-1, 1]) { const b = [(x0 + x1) / 2 + s * w * 0.3, y0 + h.weight * 0.3]; f.push(band(arcPts(b, [b[0] + s * w * 0.6, b[1] - w * 0.05], [b[0] + s * w * 0.5, b[1] - w * (o.h ?? 0.5)]), (i, t) => h.weight * 1.1 * (1 - 0.9 * t))); } return [[o.light ? 'd' : 'f', f]]; },
  // a comb along the top (a rooster's), light
  comb: ([x0, y0, x1], h, o) => { const w = (x1 - x0) * 0.7, cx = (x0 + x1) / 2, b = y0 + h.weight * 0.3, pts = [[cx - w / 2, b]]; for (let k = 0; k < 5; k++) { const x = cx - w / 2 + (w * (k + 0.5)) / 5; pts.push([x, b - w * (0.35 + 0.15 * Math.sin(k * 1.7 + 1))], [x + w / 10, b - w * 0.12]); } pts.push([cx + w / 2, b]); return [['d', [pts]]]; },
  // eye patches (a panda's): dark ovals tipped down and out, light eyes in them
  patches: ([x0, y0, x1, y1], h, o) => { const y = y0 + (y1 - y0) * (o.at ?? 0.42), cx = (x0 + x1) / 2, sep = (x1 - x0) * 0.22, r = (x1 - x0) * 0.13, tilt = (a) => (s) => ring(cx + s * sep, y, r * 1.25, r, 20).map(([x, yy]) => { const dx = x - (cx + s * sep), dy = yy - y, c = Math.cos(s * a), sn = Math.sin(s * a); return [cx + s * sep + dx * c - dy * sn, y + dx * sn + dy * c]; });
    return [['d', [-1, 1].map((s) => ring(cx + s * sep, y, r * 1.7, r * 1.4))], ['f', [-1, 1].map(tilt(0.6))], ['d', [-1, 1].map((s) => ring(cx + s * sep * 1.08, y - r * 0.15, r * 0.35))]]; },
  // a four-leaf clover in its corner (the Lucky Sevens)
  clover: ([x0, y0, x1, y1], h, o) => { const c = [x1 + (o.dx ?? 0.05), y0 + (y1 - y0) * (o.at ?? 0.7)], r = h.weight * 1.1; return [['f', [ring(c[0], c[1] - r, r * 0.72), ring(c[0] + r, c[1], r * 0.72), ring(c[0], c[1] + r, r * 0.72), ring(c[0] - r, c[1], r * 0.72), band([[c[0], c[1]], [c[0] + r * 0.6, c[1] + r * 2.2]], h.weight * 0.3)]]]; },
};
export const ORN_IDS = Object.keys(ORNAMENTS);
export const PART_IDS = Object.keys(PARTS);
// (the parts that go on a stroke, the stroke still inked under them; the rest are the stroke)
const HEADED = ['neck', 'body', 'trunk', 'tusk', 'bill'];
const ON_TOP = ['stripes', 'bands', 'pips', 'arrow', 'crown', 'fin', 'suit', 'rake', 'coin', 'slash'];
export const LETTERS = Object.keys(SK);

// ---- a letter, or two, drawn ----
// L: { str ('S', or two letters 'SD' drawn one through the other), hand (a HANDS id, or its own settings), parts:
// [{ ch (which letter, 0 or 1), stroke (its index, or 'main': the longest), part (a PARTS id), …its options }],
// rev (draw a stroke from its other end: the head of a body at the bottom), gap (the cut round the letter in front) }
export function letterParts(L) {
  const hand = typeof L.hand === 'object' ? L.hand : HANDS[L.hand] || HANDS.block, chars = [...String(L.str || 'A').toUpperCase()].filter((c) => SK[c]).slice(0, 2); if (!chars.length) chars.push('A');
  const lay = chars.map((c, k) => { const [w, ds] = SK[c], dx = chars.length > 1 ? (k ? (L.dx ?? 0.36) : 0) : 0, dy = chars.length > 1 ? (k ? (L.dy ?? 0.12) : 0) : 0, sc = k ? (L.scale2 ?? 0.86) : 1;
    return { c, w, strokes: ds.map((d) => { const { pts, closed } = trace(d); return { pts: pts.map(([x, y]) => [dx + x * sc, dy + y * sc]), closed }; }) }; });
  const slant = Math.tan(((hand.slant || 0) * Math.PI) / 180), sk = (polys) => polys.map((p) => p.map(([x, y]) => [x + (1 - y) * slant, y]));
  const drawLetter = (li, grow) => { const { strokes } = lay[li], all = strokes.flatMap((s) => s.pts), cx = all.reduce((a, p) => a + p[0], 0) / all.length, cy = all.reduce((a, p) => a + p[1], 0) / all.length, main = strokes.reduce((b, s, i) => (len(s.pts) > len(strokes[b].pts) ? i : b), 0), out = [];
    const freeOf = (si) => { const s = strokes[si]; if (s.closed) return [false, false]; return [s.pts[0], s.pts[s.pts.length - 1]].map((e) => !strokes.some((o, oi) => oi !== si && o.pts.some((q) => Math.hypot(q[0] - e[0], q[1] - e[1]) < 0.07))); };
    strokes.forEach((s, si) => { const free = freeOf(si), dress = (L.parts || []).filter((q) => (q.ch ?? 0) === li && (q.stroke === si || (q.stroke ?? 'main') === 'main' && si === main));
      const own = dress.find((q) => !ON_TOP.includes(q.part)); // (a part that is the stroke: a tail, a body, a claw … the rest go on it)
      // (an animal's head or a tusk's root goes at the stroke's upper end, so it sits the right way up; rev turns it round on purpose)
      const ownQ = dress.find((q) => !ON_TOP.includes(q.part)), headed = ownQ && HEADED.includes(ownQ.part) && s.pts[0][1] > s.pts[s.pts.length - 1][1] + 0.05;
      const rv = dress.some((q) => q.rev) !== !!headed, pts = rv ? s.pts.slice().reverse() : s.pts, side = outward(pts, [cx, cy]), fr = rv ? free.slice().reverse() : free;
      if (own && PARTS[own.part]) out.push(...PARTS[own.part](pts, hand, { ...own, free: fr }, grow, side)); else out.push(['f', inked(hand, pts, s.closed, grow, fr)]);
      for (const q of dress) if (q !== own && PARTS[q.part]) out.push(...PARTS[q.part](pts, hand, { ...q, free: fr }, grow, side)); });
    return out; };
  const parts = [];
  const pushAll = (list, kindOverride) => { for (const [k, ps] of list) parts.push([ps.map(pos), kindOverride || k]); };
  pushAll(drawLetter(0, 0));
  if (lay.length > 1) { const gap = L.gap ?? hand.weight * 0.45; pushAll(drawLetter(1, gap).filter(([k]) => k !== 'x'), 'x'); pushAll(drawLetter(1, 0).map(([k, ps]) => [L.second === 'd' && k === 'f' ? 'd' : k, ps])); }
  if (hand.inline) for (const s of lay.flatMap((l) => l.strokes)) parts.push([[pos(band(s.pts, hand.weight * 0.22))], 'x']);
  // the letter's own ornaments (ORNAMENTS): over its top, across it, in it
  const all = lay.flatMap((l) => l.strokes.flatMap((s) => s.pts)), box = [Math.min(...all.map((p) => p[0])) - hand.weight / 2, Math.min(...all.map((p) => p[1])) - hand.weight / 2, Math.max(...all.map((p) => p[0])) + hand.weight / 2, Math.max(...all.map((p) => p[1])) + hand.weight / 2];
  for (const o of L.orn || []) if (ORNAMENTS[o.kind]) for (const [k, ps] of ORNAMENTS[o.kind](box, hand, o)) parts.push([ps.map(pos), k]);
  return parts.map(([ps, k]) => [sk(ps), k]);
}
