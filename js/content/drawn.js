// GT-6m the studios' own drawings. Every studio draws each club's symbol itself, the way a club's mark is drawn: the
// animal (or thing) head on, side on or in action, in up to four tones of the club's colours (B its body, D the dark
// that shapes it, L the light, K the line), with nothing behind it. Each subject is drawn once as a set of parts with a
// meaning (a mane, an ear, an eye, a muzzle, a tusk …) by its own drawing below, and each studio draws those parts its
// own way: its view, its eyes and mouth, its line, how many tones, and its hand (cut into facets, puffed round, bent
// as tubes, set on a grid of eighths, carved, swept, mirrored). A studio tries many of each (a variant: other eyes,
// another mouth, another colourway, a wider head …); tools/studios.mjs judges them and keeps the best.
// Nothing here is pixels: like every mark it is outlines in a unit box (y down), drawn at whatever size it is shown.
import { MASCOT_ART } from './logoart.js';
import { parsePath, bounds } from './vector.js';
import { area } from './letterforms.js';

const TAU = Math.PI * 2;
// ---- the pen: curves through points, mirrored halves, strokes with width, outlines grown and shrunk ----
// a closed (or open) curve through points; a point with a third value 'c' is a corner
export function curve(pts, closed = true, n = 6) {
  const P = []; for (const p of pts) { P.push([p[0], p[1]]); if (p[2] === 'c') P.push([p[0], p[1]]); }
  const N = P.length, g = (i) => (closed ? P[((i % N) + N) % N] : P[Math.max(0, Math.min(N - 1, i))]), out = [];
  for (let i = 0; i < (closed ? N : N - 1); i++) { const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); if (b[0] === c[0] && b[1] === c[1]) continue;
    for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); } }
  if (!closed) out.push(P[N - 1]); return out;
}
export const mir = (p) => p.map(([x, y, c]) => (c ? [1 - x, y, c] : [1 - x, y])).reverse();
// a shape symmetric about the middle, from its left half (top middle … bottom middle)
export const sym = (half, n = 6) => curve([...half, ...mir(half.slice(1, -1))], true, n);
export const ell = (cx, cy, rx, ry = rx, rot = 0, n = 36) => { const c = Math.cos(rot), s = Math.sin(rot); return Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, x = rx * Math.cos(a), y = ry * Math.sin(a); return [cx + x * c - y * s, cy + x * s + y * c]; }); };
// a stroke along points (a curve through them), w0 wide at the start and w1 at the end (0: a point)
export function stroke(pts, w0, w1 = w0, n = 8) {
  const c = curve(pts, false, n), L = [], R = [], len = [0]; for (let i = 1; i < c.length; i++) len.push(len[i - 1] + Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]));
  c.forEach((p, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, t = len[i] / (len[len.length - 1] || 1), h = (w0 + (w1 - w0) * t) / 2;
    L.push([p[0] - (dy / l) * h, p[1] + (dx / l) * h]); R.push([p[0] + (dy / l) * h, p[1] - (dx / l) * h]); });
  return [...L, ...R.reverse()];
}
// an outline grown (d > 0) or shrunk (d < 0) all round
export function fat(p, d) {
  const n = p.length; if (n < 3 || !d) return p; const sgn = area(p) > 0 ? -1 : 1, out = [];
  for (let i = 0; i < n; i++) { const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n]; let ax = b[0] - a[0], ay = b[1] - a[1], bx = c[0] - b[0], by = c[1] - b[1]; const la = Math.hypot(ax, ay) || 1, lb = Math.hypot(bx, by) || 1;
    const n1 = [ay / la, -ax / la], n2 = [by / lb, -bx / lb]; let nx = n1[0] + n2[0], ny = n1[1] + n2[1]; const ln = Math.hypot(nx, ny) || 1; nx /= ln; ny /= ln; const k = 1 / Math.max(0.5, nx * n1[0] + ny * n1[1]);
    out.push([b[0] + sgn * nx * d * k, b[1] + sgn * ny * d * k]); }
  return out;
}
const span = (p) => { const b = bounds([p]); return Math.min(b[2] - b[0], b[3] - b[1]); };
// ---- the hands' tools ----
// fewest corners that keep the shape (Douglas–Peucker, closed), at most k
function dp(pts, eps) { if (pts.length < 3) return pts; const [a, b] = [pts[0], pts[pts.length - 1]]; let best = -1, at = 0; const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
  for (let i = 1; i < pts.length - 1; i++) { const d = Math.abs((pts[i][0] - a[0]) * dy - (pts[i][1] - a[1]) * dx) / l; if (d > best) { best = d; at = i; } }
  return best > eps ? [...dp(pts.slice(0, at + 1), eps).slice(0, -1), ...dp(pts.slice(at), eps)] : [a, b]; }
// at most eps from the shape: a hand that cuts corners
export function cut(p, eps) { if (p.length < 6) return p; let far = 0, j = 0; for (let i = 0; i < p.length; i++) { const d = Math.hypot(p[i][0] - p[0][0], p[i][1] - p[0][1]); if (d > far) { far = d; j = i; } }
  const out = [...dp(p.slice(0, j + 1), eps).slice(0, -1), ...dp([...p.slice(j), p[0]], eps).slice(0, -1)]; return out.length >= 3 ? out : p; }
export const round = (p, it = 2) => { let q = p; for (let k = 0; k < it; k++) q = q.flatMap((a, i) => { const b = q[(i + 1) % q.length]; return [[a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]]; }); return q; };
// every edge turned to the nearest eighth of a turn, the shape closed again (the geometric hand)
export function octi(p, eps = 0.02) {
  const q = cut(p, eps), n = q.length, e = q.map((a, i) => { const b = q[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), t = Math.round(Math.atan2(dy, dx) / (TAU / 8)) * (TAU / 8); return [Math.cos(t) * l, Math.sin(t) * l]; });
  const ex = e.reduce((s, v) => s + v[0], 0), ey = e.reduce((s, v) => s + v[1], 0), out = []; let x = q[0][0], y = q[0][1];
  e.forEach((v, i) => { out.push([x, y]); x += v[0] - ex / n; y += v[1] - ey / n; void i; }); return out;
}
// a carved edge: notches cut in now and then (the woodcut hand), the same every time for the same shape
export function rough(p, amp, seed = 1) {
  const out = [], sgn = area(p) > 0 ? -1 : 1; let s = seed * 9301 + p.length * 49297; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; out.push(a); if (Math.hypot(b[0] - a[0], b[1] - a[1]) < amp * 0.8 || r() > 0.42) continue; const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), d = amp * (0.5 + r());
    out.push([a[0] + dx * 0.4, a[1] + dy * 0.4], [a[0] + dx * 0.5 - sgn * (dy / l) * d, a[1] + dy * 0.5 + sgn * (dx / l) * d], [a[0] + dx * 0.6, a[1] + dy * 0.6]); }
  return out;
}
// the same outline through a small resample (so the hands have corners to work with)
const even = (p, step) => { const out = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], k = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let j = 0; j < k; j++) out.push([a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k]); } return out; };

// ---- the parts every face is made of ----
// D: { t: tone, p: [outline …], r: what it is }; P: the studio's (and variant's) choices
const part = (t, r, ...p) => ({ t, r, p });
// two eyes (or one, side on: its front toward +x), each by the studio's way with an eye
function eyes(P, cx, cy, sep, s, { one = false } = {}) {
  const out = [], k = s * (P.big || 1), one1 = (ex, flip) => { const f = (pts) => (flip ? mir(pts) : pts), e = [];
    if (P.eye === 'round') { e.push(part('L', 'eye', ell(ex, cy, k * 1.05, k * 1.25)), part('K', 'pupil', ell(ex + (flip ? -1 : 1) * k * 0.3, cy + k * 0.1, k * 0.55, k * 0.65)), part('L', 'glint', ell(ex + (flip ? -1 : 1) * k * 0.12, cy - k * 0.2, k * 0.2))); }
    else if (P.eye === 'dot') e.push(part('K', 'eye', ell(ex, cy, k * 0.55)));
    else if (P.eye === 'slit') e.push(part('L', 'eye', curve(f([[ex - k * 1.2, cy - k * 0.1, 'c'], [ex, cy - k * 0.5], [ex + k * 1.1, cy + k * 0.05, 'c'], [ex, cy + k * 0.35]]))), part('K', 'pupil', curve(f([[ex + k * 0.1, cy - k * 0.45, 'c'], [ex + k * 0.28, cy], [ex + k * 0.1, cy + k * 0.35, 'c'], [ex - k * 0.08, cy]]))));
    else { // angry: an almond, its top falling to the inner corner, a brow come down over it
      e.push(part('L', 'eye', curve(f([[ex - k * 1.15, cy - k * 0.35, 'c'], [ex - k * 0.1, cy - k * 0.6], [ex + k * 1.05, cy + k * 0.05, 'c'], [ex + k * 0.05, cy + k * 0.5]]))), part('K', 'pupil', ell(ex + (flip ? -1 : 1) * k * 0.2, cy + k * 0.05, k * 0.36, k * 0.4)));
      if (P.glint !== false) e.push(part('L', 'glint', ell(ex + (flip ? -1 : 1) * k * 0.08, cy - k * 0.12, k * 0.12)));
      e.push(part('K', 'brow', curve(f([[ex - k * 1.45, cy - k * 0.75, 'c'], [ex + k * 0.1, cy - k * 0.62], [ex + k * 1.35, cy - k * 0.12, 'c'], [ex + k * 1.1, cy + k * 0.18, 'c'], [ex - k * 0.05, cy - k * 0.38]])))); }
    return e; };
  out.push(...one1(cx - sep, false)); if (!one) out.push(...one1(cx + sep, true)); return out;
}
// a mouth under a nose, head on: shut (a line), snarl (open, two fangs), grin (wide, teeth), roar (wide open, a tongue)
function mouthFront(P, cx, y, w, h) {
  const m = P.mouth || 'shut', out = [];
  if (m === 'shut' || m === 'line') { out.push(part('K', 'mouth', stroke([[cx - w, y - h * 0.15], [cx - w * 0.45, y + h * 0.25], [cx, y]], h * 0.22, h * 0.12)), part('K', 'mouth', stroke([[cx, y], [cx + w * 0.45, y + h * 0.25], [cx + w, y - h * 0.15]], h * 0.12, h * 0.22))); return out; }
  const wide = m === 'grin' ? 1.25 : 1, deep = m === 'roar' ? 1.6 : m === 'grin' ? 0.8 : 1.1;
  const mo = m === 'grin' ? sym([[cx, y - h * 0.1], [cx - w * 0.6 * wide, y - h * 0.15], [cx - w * wide, y - h * 0.35, 'c'], [cx - w * 0.6, y + h * deep * 0.7], [cx, y + h * deep]]) : sym([[cx, y - h * 0.2], [cx - w * 0.7, y - h * 0.1], [cx - w * wide, y + h * 0.1, 'c'], [cx - w * 0.6, y + h * deep * 0.75], [cx, y + h * deep]]);
  out.push(part('K', 'mouth', mo));
  if (m === 'roar') out.push(part('D', 'tongue', sym([[cx, y + h * deep * 0.45], [cx - w * 0.45, y + h * deep * 0.65], [cx - w * 0.3, y + h * deep * 0.92], [cx, y + h * deep * 0.95]])));
  if (m === 'grin') out.push(part('L', 'teeth', sym([[cx, y - h * 0.05], [cx - w * 0.8, y - h * 0.12], [cx - w * 0.6, y + h * 0.3], [cx, y + h * 0.35]])));
  else for (const sx of [-1, 1]) out.push(part('L', 'fang', curve([[cx + sx * w * 0.62, y - h * 0.05, 'c'], [cx + sx * w * 0.28, y - h * 0.02, 'c'], [cx + sx * w * 0.5, y + h * (m === 'roar' ? 0.75 : 0.62), 'c']])));
  return out;
}
const ear = (t, kind, x, y, r, lean = 0) => kind === 'pointed' ? curve([[x - r * 0.9, y + r * 0.6, 'c'], [x - r * 0.4 + lean * r, y - r * 0.4], [x + lean * r, y - r * 1.4, 'c'], [x + r * 0.7, y - r * 0.2], [x + r * 0.9, y + r * 0.6, 'c']]) : ell(x, y, r, r * (kind === 'long' ? 1.9 : 1));
// a ring of tufts (a mane, a ruff, hair): n points between r0 and r1, curling one way
function tufts(cx, cy, r0, r1, n, { from = 0, to = TAU, curl = 0.3, sq = 1 } = {}) {
  const pts = [], full = Math.abs(to - from - TAU) < 1e-6;
  for (let i = 0; i <= n * 2 - (full ? 1 : 0); i++) { const a = from + ((to - from) * i) / (n * 2) - Math.PI / 2, r = i % 2 ? r1 : r0, b = a + (i % 2 ? curl / n : 0); pts.push([cx + Math.cos(b) * r, cy + Math.sin(b) * r * sq, ...(i % 2 ? ['c'] : [])]); }
  if (!full) pts.push([cx, cy]); return curve(pts, true, 5);
}

// ---- the subjects: each drawn head on (front) and side on (side, facing right), as parts in their order ----
// (P: big eyes, wide head, the eye and the mouth, n: tufts; each subject reads what it can use)
const SUBJECT_DRAW = {
  lion: {
    front: (P) => { const w = P.wide || 1, n = P.n || 14, o = [];
      o.push(part('D', 'mane', tufts(0.5, 0.5, 0.36 * w, 0.48 * w, n, { curl: 1.2 })), part('B', 'mane', tufts(0.5, 0.52, 0.3 * w, 0.37 * w, n - 2, { curl: -0.9 })));
      for (const x of [0.3, 0.7]) o.push(part('B', 'ear', ell(0.5 + (x - 0.5) * w, 0.27, 0.075)), part('D', 'ear', ell(0.5 + (x - 0.5) * w * 0.95, 0.285, 0.04)));
      o.push(part('B', 'face', sym([[0.5, 0.26], [0.39, 0.28], [0.32 - (w - 1) * 0.1, 0.38], [0.3 - (w - 1) * 0.12, 0.5], [0.33, 0.63], [0.41, 0.74], [0.5, 0.79]])));
      o.push(part('L', 'bridge', sym([[0.5, 0.36], [0.47, 0.4], [0.46, 0.54], [0.5, 0.58]])));
      o.push(...eyes(P, 0.5, 0.47, 0.09 * w, 0.045));
      o.push(...mouthFront(P, 0.5, 0.69, 0.08, 0.06));
      for (const x of [-1, 1]) o.push(part('L', 'muzzle', ell(0.5 + x * 0.055, 0.645, 0.065, 0.05)));
      o.push(part('K', 'nose', curve([[0.445, 0.575], [0.5, 0.565], [0.555, 0.575], [0.5, 0.635, 'c']])));
      return o; },
    side: (P) => { const n = P.n || 9, o = [], open = P.mouth === 'roar' || P.mouth === 'snarl';
      o.push(part('D', 'mane', curve([[0.62, 0.14], ...Array.from({ length: n }, (_, i) => { const a = -0.55 * Math.PI + (i / (n - 1)) * 1.25 * Math.PI, r = i % 2 ? 0.34 : 0.44; return [0.5 - Math.sin(a + Math.PI / 2) * r * 0.9, 0.5 - Math.cos(a + Math.PI / 2) * r, ...(i % 2 ? [] : ['c'])]; }), [0.62, 0.92, 'c'], [0.66, 0.6]])));
      o.push(part('B', 'ear', ell(0.53, 0.25, 0.06, 0.07)), part('D', 'ear', ell(0.545, 0.26, 0.03, 0.04)));
      o.push(part('B', 'head', curve([[0.48, 0.3], [0.62, 0.24], [0.74, 0.3], [0.82, 0.4], [0.9, 0.45, 'c'], [0.9, 0.53], [open ? 0.8 : 0.86, open ? 0.57 : 0.6], ...(open ? [[0.74, 0.6, 'c'], [0.84, 0.7], [0.8, 0.74]] : [[0.8, 0.68]]), [0.68, 0.74], [0.56, 0.76], [0.5, 0.6]])));
      if (open) o.push(part('K', 'mouth', curve([[0.9, 0.55, 'c'], [0.74, 0.59, 'c'], [0.84, 0.69, 'c']])), part('L', 'fang', curve([[0.86, 0.555, 'c'], [0.82, 0.565, 'c'], [0.845, 0.63, 'c']])), part('D', 'tongue', curve([[0.77, 0.6, 'c'], [0.8, 0.64], [0.78, 0.66, 'c']])));
      o.push(part('L', 'muzzle', curve([[0.78, 0.42], [0.88, 0.47], [0.86, 0.54], [0.76, 0.55]])));
      o.push(part('K', 'nose', curve([[0.86, 0.43], [0.915, 0.44, 'c'], [0.91, 0.49, 'c'], [0.87, 0.48]])));
      o.push(...eyes(P, 0.69, 0.375, 0, 0.04, { one: true }));
      if (!open) o.push(part('K', 'mouth', stroke([[0.88, 0.57], [0.82, 0.6], [0.75, 0.585]], 0.012, 0.006)));
      return o; } },
  mammoth: {
    front: (P) => { const w = P.wide || 1, o = [];
      for (const s of [-1, 1]) o.push(part('D', 'ear', curve([[0.5 + s * 0.17, 0.27], [0.5 + s * 0.36 * w, 0.24], [0.5 + s * 0.46 * w, 0.38], [0.5 + s * 0.42 * w, 0.58], [0.5 + s * 0.3, 0.62], [0.5 + s * 0.22, 0.5]])), part('B', 'ear', curve([[0.5 + s * 0.2, 0.3], [0.5 + s * 0.34 * w, 0.29], [0.5 + s * 0.41 * w, 0.4], [0.5 + s * 0.37 * w, 0.54], [0.5 + s * 0.27, 0.55]])));
      o.push(part('D', 'hair', tufts(0.5, 0.25, 0.1, 0.17, P.n ? Math.max(4, P.n >> 1) : 6, { from: -1.25, to: 1.25, curl: 0.4 })));
      o.push(part('B', 'head', sym([[0.5, 0.16], [0.4, 0.19], [0.32, 0.3], [0.31, 0.44], [0.36, 0.56], [0.43, 0.62], [0.5, 0.64]])));
      for (const s of [-1, 1]) o.push(part('L', 'tusk', stroke([[0.5 + s * 0.085, 0.6], [0.5 + s * 0.16, 0.73], [0.5 + s * 0.28, 0.8], [0.5 + s * 0.36, 0.72], [0.5 + s * 0.37, 0.62]], 0.055, 0.004)));
      o.push(part('B', 'trunk', stroke([[0.5, 0.45], [0.5, 0.66], [0.49, 0.8], [0.53, 0.9], [0.6, 0.9], [0.61, 0.85]], 0.13, 0.05)));
      for (const y of [0.64, 0.7, 0.76]) o.push(part('D', 'ridge', stroke([[0.46, y], [0.5, y + 0.012], [0.54, y]], 0.012, 0.012)));
      o.push(...eyes(P, 0.5, 0.41, 0.1 * w, 0.035));
      return o; },
    side: (P) => { const o = [], up = P.mouth === 'roar' || P.mouth === 'snarl';
      o.push(part('D', 'hair', curve([[0.36, 0.2], [0.5, 0.08], [0.6, 0.12, 'c'], [0.58, 0.2], [0.66, 0.2, 'c'], [0.64, 0.28], [0.42, 0.4]])));
      o.push(part('B', 'head', curve([[0.3, 0.75], [0.28, 0.45], [0.38, 0.22], [0.54, 0.14], [0.66, 0.22], [0.72, 0.36], [0.74, 0.5], [0.7, 0.62], [0.6, 0.7], [0.5, 0.8]])));
      o.push(part('B', 'trunk', stroke(up ? [[0.68, 0.44], [0.78, 0.56], [0.88, 0.5], [0.92, 0.34], [0.88, 0.22], [0.82, 0.24]] : [[0.68, 0.44], [0.74, 0.62], [0.74, 0.8], [0.8, 0.92], [0.88, 0.9], [0.88, 0.84]], 0.13, 0.05)));
      o.push(part('D', 'ear', curve([[0.42, 0.3], [0.52, 0.32], [0.54, 0.5], [0.48, 0.64], [0.4, 0.6], [0.36, 0.44]])));
      o.push(part('L', 'tusk', stroke([[0.64, 0.6], [0.7, 0.76], [0.82, 0.82], [0.94, 0.74], [0.97, 0.62]], 0.065, 0.006)));
      o.push(...eyes(P, 0.63, 0.36, 0, 0.032, { one: true }));
      return o; } },
  flamingo: {
    front: (P) => { const w = P.wide || 1, o = [];
      o.push(part('B', 'neck', stroke([[0.5, 0.5], [0.5, 0.75], [0.5, 0.98]], 0.2, 0.24)));
      o.push(part('D', 'crest', tufts(0.5, 0.22, 0.06, 0.13, 3, { from: -0.7, to: 0.7, curl: 0.8 })));
      o.push(part('B', 'head', ell(0.5, 0.36, 0.19 * w, 0.18)));
      o.push(...eyes(P, 0.5, 0.33, 0.1 * w, 0.04));
      o.push(part('L', 'bill', sym([[0.5, 0.36], [0.44, 0.38], [0.42, 0.46], [0.44, 0.55], [0.5, 0.58]])));
      o.push(part('K', 'bill', sym([[0.5, 0.55], [0.445, 0.54], [0.45, 0.62], [0.5, 0.7, 'c']])));
      return o; },
    side: (P) => { const o = [];
      o.push(part('B', 'neck', stroke([[0.36, 0.98], [0.3, 0.8], [0.36, 0.62], [0.5, 0.52], [0.52, 0.4], [0.46, 0.3]], 0.12, 0.1)));
      o.push(part('D', 'wing', curve([[0.18, 0.98], [0.22, 0.86], [0.3, 0.84], [0.34, 0.98]])));
      o.push(part('B', 'head', ell(0.5, 0.22, 0.13, 0.11, -0.2)));
      o.push(part('L', 'bill', curve([[0.58, 0.16], [0.72, 0.17], [0.8, 0.24], [0.76, 0.3], [0.66, 0.28], [0.58, 0.28]])));
      o.push(part('K', 'bill', curve([[0.74, 0.2], [0.82, 0.28], [0.8, 0.4, 'c'], [0.74, 0.31]])));
      o.push(...eyes(P, 0.52, 0.19, 0, 0.032, { one: true }));
      return o; } },
  crab: {
    front: (P) => { const w = P.wide || 1, o = [], open = P.mouth !== 'shut';
      for (const s of [-1, 1]) for (const [y, l] of [[0.6, 0.0], [0.67, 0.04], [0.74, 0.06]]) o.push(part('D', 'leg', stroke([[0.5 + s * 0.24, y], [0.5 + s * (0.36 + l) * w, y - 0.02], [0.5 + s * (0.42 + l) * w, y + 0.1]], 0.045, 0.012)));
      for (const s of [-1, 1]) { o.push(part('B', 'arm', stroke([[0.5 + s * 0.2, 0.55], [0.5 + s * 0.32 * w, 0.46], [0.5 + s * 0.33 * w, 0.32]], 0.08, 0.07)));
        const cx = 0.5 + s * 0.33 * w, f = (pts) => (s > 0 ? pts : pts.map(([x, y, c]) => (c ? [1 - x, y, c] : [1 - x, y]))), cx0 = s > 0 ? cx : 1 - cx;
        o.push(part('B', 'claw', curve(f([[cx0 - 0.1, 0.3], [cx0 - 0.12, 0.18], [cx0 - 0.04, 0.06], [cx0 + 0.06, 0.04, 'c'], [cx0 + 0.02, 0.12], [cx0 - 0.02, 0.2], [cx0 + 0.01, 0.23], [cx0 + 0.1, 0.14, 'c'], [cx0 + 0.13, 0.24], [cx0 + 0.07, 0.34]]))));
        o.push(part('L', 'claw', curve(f([[cx0 - 0.08, 0.2], [cx0 - 0.07, 0.12], [cx0 - 0.03, 0.09], [cx0 - 0.05, 0.16]])))); }
      for (const s of [-1, 1]) o.push(part('B', 'stalk', stroke([[0.5 + s * 0.06, 0.46], [0.5 + s * 0.08, 0.36]], 0.035, 0.03)));
      o.push(part('B', 'shell', sym([[0.5, 0.42], [0.38, 0.41], [0.26 - (w - 1) * 0.1, 0.46], [0.19 - (w - 1) * 0.12, 0.55], [0.23, 0.66], [0.34, 0.74], [0.5, 0.77]])));
      o.push(part('D', 'shell', sym([[0.5, 0.66], [0.38, 0.69], [0.31, 0.68], [0.36, 0.73], [0.5, 0.76]])));
      for (const s of [-1, 1]) o.push(part('L', 'eye', ell(0.5 + s * 0.085, 0.33, 0.045)), part('K', 'pupil', ell(0.5 + s * 0.075, 0.335, 0.022)));
      if (P.eye !== 'dot' && P.eye !== 'round') for (const s of [-1, 1]) o.push(part('K', 'brow', curve(s < 0 ? [[0.36, 0.28, 'c'], [0.47, 0.3], [0.53, 0.335, 'c'], [0.45, 0.32]] : mir([[0.36, 0.28, 'c'], [0.47, 0.3], [0.53, 0.335, 'c'], [0.45, 0.32]]))));
      o.push(...(open ? mouthFront(P, 0.5, 0.57, 0.09, 0.055) : mouthFront({ mouth: 'shut' }, 0.5, 0.57, 0.08, 0.05)));
      return o; },
    // (side on: low and wide, one great claw up and open, the small one forward)
    side: (P) => { const o = [], open = P.mouth !== 'shut';
      for (const [x, l] of [[0.22, 0.0], [0.3, 0.02], [0.4, 0.03], [0.5, 0.02]]) o.push(part('D', 'leg', stroke([[x, 0.72], [x - 0.08 - l, 0.8], [x - 0.04 - l, 0.93]], 0.045, 0.012)));
      o.push(part('B', 'arm', stroke([[0.16, 0.66], [0.08, 0.6], [0.1, 0.52]], 0.06, 0.05)), part('B', 'claw', curve([[0.04, 0.54], [0.06, 0.44, 'c'], [0.1, 0.48], [0.13, 0.43, 'c'], [0.16, 0.52], [0.12, 0.58]])));
      o.push(part('B', 'arm', stroke([[0.56, 0.62], [0.7, 0.56], [0.74, 0.44]], 0.1, 0.09)));
      o.push(part('B', 'claw', curve([[0.66, 0.46], [0.6, 0.32], [0.64, 0.18], [0.76, 0.08], [0.9, 0.06, 'c'], [0.82, 0.12], [0.74, 0.2], [0.75, 0.27], [0.86, 0.24], [0.97, 0.18, 'c'], [0.94, 0.32], [0.84, 0.44]])));
      o.push(part('L', 'claw', curve([[0.66, 0.36], [0.67, 0.24], [0.72, 0.17], [0.7, 0.27]])));
      for (const x of [0.36, 0.5]) o.push(part('B', 'stalk', stroke([[x, 0.56], [x + 0.02, 0.44]], 0.035, 0.03)));
      o.push(part('B', 'shell', curve([[0.1, 0.7], [0.2, 0.55], [0.4, 0.5], [0.6, 0.55], [0.66, 0.66], [0.56, 0.78], [0.36, 0.8], [0.16, 0.78]])));
      o.push(part('D', 'shell', curve([[0.14, 0.75], [0.36, 0.73], [0.6, 0.7], [0.56, 0.78], [0.36, 0.8], [0.16, 0.78]])));
      for (const x of [0.38, 0.52]) o.push(part('L', 'eye', ell(x, 0.42, 0.04)), part('K', 'pupil', ell(x + 0.012, 0.425, 0.02)));
      if (P.eye !== 'dot' && P.eye !== 'round') o.push(part('K', 'brow', curve([[0.32, 0.36, 'c'], [0.45, 0.39], [0.58, 0.37, 'c'], [0.56, 0.4], [0.45, 0.42, 'c'], [0.34, 0.4]])));
      o.push(...(open ? mouthFront(P, 0.45, 0.62, 0.08, 0.05) : mouthFront({ mouth: 'shut' }, 0.45, 0.62, 0.07, 0.045)));
      return o; } },
  panda: {
    front: (P) => { const w = P.wide || 1, o = [];
      for (const s of [-1, 1]) o.push(part('K', 'ear', ell(0.5 + s * 0.27 * w, 0.2, 0.1)));
      o.push(part('L', 'head', sym([[0.5, 0.16], [0.36, 0.18], [0.24 - (w - 1) * 0.1, 0.3], [0.2 - (w - 1) * 0.12, 0.46], [0.25, 0.64], [0.36, 0.74], [0.5, 0.77]])));
      o.push(part('B', 'band', curve([[0.21, 0.28], [0.5, 0.23], [0.79, 0.28], [0.8, 0.36], [0.5, 0.31], [0.2, 0.36]])));
      for (const s of [-1, 1]) o.push(part('K', 'patch', ell(0.5 + s * 0.12 * w, 0.47, 0.085, 0.11, s * -0.6)));
      o.push(...eyes({ ...P, eye: P.eye === 'dot' ? 'dot' : P.eye === 'round' ? 'round' : 'slit' }, 0.5, 0.47, 0.12 * w, 0.03));
      o.push(part('L', 'muzzle', ell(0.5, 0.63, 0.12, 0.09)));
      o.push(...mouthFront(P, 0.5, 0.66, 0.06, 0.05));
      o.push(part('K', 'nose', curve([[0.45, 0.575], [0.5, 0.565], [0.55, 0.575], [0.5, 0.625, 'c']])));
      return o; },
    side: (P) => { const o = [];
      o.push(part('K', 'ear', ell(0.44, 0.24, 0.1)));
      o.push(part('L', 'head', curve([[0.24, 0.5], [0.3, 0.3], [0.48, 0.22], [0.66, 0.28], [0.76, 0.42], [0.88, 0.5], [0.88, 0.6], [0.74, 0.7], [0.5, 0.78], [0.3, 0.72]])));
      o.push(part('B', 'band', curve([[0.3, 0.29], [0.5, 0.21], [0.72, 0.3], [0.7, 0.37], [0.5, 0.29], [0.28, 0.37]])));
      o.push(part('K', 'patch', ell(0.64, 0.45, 0.08, 0.1, -0.5)));
      o.push(...eyes({ ...P, eye: 'slit' }, 0.64, 0.45, 0, 0.028, { one: true }));
      o.push(part('K', 'nose', ell(0.87, 0.5, 0.035, 0.03)));
      o.push(part('K', 'mouth', stroke([[0.86, 0.6], [0.8, 0.63], [0.74, 0.61]], 0.014, 0.006)));
      return o; } },
  'th.ghost': {
    front: (P) => { const w = P.wide || 1, o = [], N = 3, bot = [];
      for (let i = 0; i <= N * 2; i++) { const x = 0.72 * w + 0.5 * (1 - w) - ((0.44 * w) * i) / (N * 2); bot.push([x, i % 2 ? 0.8 : 0.92, ...(i % 2 ? [] : ['c'])]); }
      const body = curve([[0.5, 0.1], [0.66, 0.14], [0.72 + (w - 1) * 0.2, 0.32], [0.74 + (w - 1) * 0.2, 0.55], ...bot, [0.26 - (w - 1) * 0.2, 0.55], [0.28 - (w - 1) * 0.2, 0.32], [0.34, 0.14]]);
      for (const s of [-1, 1]) o.push(part('L', 'arm', stroke([[0.5 + s * 0.2, 0.5], [0.5 + s * 0.36, 0.44], [0.5 + s * 0.42, 0.3]], 0.12, 0.05)));
      o.push(part('D', 'body', body), part('L', 'body', fat(body, -0.035).map(([x, y]) => [x - 0.02, y - 0.01])));
      if (P.eye === 'round') for (const s of [-1, 1]) o.push(part('K', 'eye', ell(0.5 + s * 0.09, 0.36, 0.06, 0.08)));
      else o.push(...eyes({ ...P, glint: false }, 0.5, 0.36, 0.09, 0.05));
      o.push(part('K', 'mouth', P.mouth === 'shut' ? stroke([[0.42, 0.55], [0.5, 0.52], [0.58, 0.55]], 0.025, 0.025) : ell(0.5, 0.56, 0.06, P.mouth === 'grin' ? 0.04 : 0.075)));
      return o; },
    side: (P) => { const o = [], body = curve([[0.56, 0.12], [0.74, 0.2], [0.8, 0.4], [0.74, 0.6], [0.6, 0.72], [0.44, 0.78], [0.3, 0.86], [0.12, 0.94, 'c'], [0.22, 0.8], [0.32, 0.64], [0.34, 0.4], [0.42, 0.18]]);
      o.push(part('D', 'body', body), part('L', 'body', fat(body, -0.035).map(([x, y]) => [x - 0.015, y - 0.012])));
      o.push(part('L', 'arm', stroke([[0.62, 0.52], [0.8, 0.5], [0.92, 0.42]], 0.1, 0.04)));
      o.push(...eyes({ ...P, glint: false }, 0.66, 0.34, 0, 0.045, { one: true }));
      o.push(part('K', 'mouth', ell(0.72, 0.5, 0.04, P.mouth === 'shut' ? 0.012 : 0.05)));
      return o; } },
};
export const DRAWN_SUBJECTS = Object.keys(SUBJECT_DRAW);

// ---- the studios' hands ----
// view: front | side | icon (the drawing the game had: its three views, drawn up again); eyes, mouths: the ones it
// will try; tones: how many; merge: where a tone goes when it has fewer; line: its keyline round the whole (of the
// size); inner: a line round every part; hand: what it does to every outline; flip: faces the other way
export const HANDS = {
  varsity: { view: 'front', eyes: ['angry'], mouths: ['snarl', 'roar', 'shut'], tones: 4, line: 0.03, inner: 0.011, hand: (p) => p },
  comic: { view: 'front', eyes: ['round'], mouths: ['grin', 'roar', 'snarl'], tones: 4, big: 1.45, line: 0.036, inner: 0.016, hand: (p) => round(fat(p, 0.008), 1), wide: 1.08 },
  deco: { view: 'front', eyes: ['slit', 'dot'], mouths: ['shut'], tones: 3, merge: { K: 'D' }, inline: 0.012, hand: (p) => cut(p, span(p) < 0.08 ? 0.006 : 0.016) },
  block: { view: 'front', eyes: ['dot'], mouths: ['shut', 'grin'], tones: 3, merge: { K: 'D' }, gap: 0.012, hand: (p) => (span(p) < 0.06 ? octi(p, 0.008) : octi(p, 0.022)) },
  tube: { view: 'front', eyes: ['dot', 'round'], mouths: ['shut', 'grin'], tones: 2, merge: { L: 'B', D: 'K' }, tube: 0.02, hand: (p) => p },
  pro: { view: 'side', eyes: ['slit', 'angry'], mouths: ['roar', 'snarl'], tones: 4, line: 0.028, inner: 0.009, hand: (p) => cut(p, 0.012) },
  guild: { view: 'side', flip: true, eyes: ['slit'], mouths: ['roar'], tones: 3, merge: { D: 'B' }, inner: 0.008, erased: true, hand: (p) => cut(p, 0.007) },
  frontier: { view: 'side', eyes: ['angry'], mouths: ['shut', 'snarl'], tones: 2, merge: { D: 'B', K: 'L' }, inner: 0.01, hand: (p) => (span(p) < 0.08 ? p : rough(even(p, 0.03), 0.012, p.length)) },
  script: { view: 'side', eyes: ['angry'], mouths: ['snarl', 'roar'], tones: 3, merge: { D: 'K' }, line: 0.022, inner: 0.008, sweep: 0.12, hand: (p) => round(p, 1) },
  heritage: { view: 'icon', tones: 3, line: 0.02, hand: (p) => round(p, 1) },
};
// the variants a studio tries: each a seed into its choices (and the club's colours, chosen apart: tonesFor)
const rand = (seed) => { let s = (seed * 2654435761) >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
export function variantOf(studio, v) {
  const H = HANDS[studio], r = rand(v * 97 + studio.length * 13 + 7), pick = (a) => a[Math.floor(r() * a.length) % a.length];
  return { eye: pick(H.eyes || ['angry']), mouth: pick(H.mouths || ['shut']), big: (H.big || 1) * (0.88 + r() * 0.28), wide: (H.wide || 1) * (0.92 + r() * 0.16), n: 10 + 2 * Math.floor(r() * 4), pal: Math.floor(r() * 3), view: H.view === 'icon' ? ['side', 'body', 'front'][v % 3] : H.view };
}
const ICON_TONE = { f: 'B', d: 'L', o: 'B', x: 'x' };
// a studio's drawing of a subject (variant v): [[outlines, tone 1 … 4 or 'x'] …] in order, in a unit box
const DRAWN = new Map();
export function drawing(studio, subject, v = 0) {
  const key = `${studio}|${subject}|${v}`; if (DRAWN.has(key)) return DRAWN.get(key);
  const H = HANDS[studio] || HANDS.varsity, P = variantOf(studio, v), D = SUBJECT_DRAW[subject]; let parts;
  if (H.view === 'icon' || !D) { // (the game's own drawing, any studio's fallback: drawn up smoother, its light parts kept)
    const id = MASCOT_ART[`${subject}.${P.view}`] && P.view !== 'body' ? `${subject}.${P.view}` : subject, a = MASCOT_ART[id]; if (!a) { DRAWN.set(key, null); return null; }
    const k = 1 / Math.max(...a.box); parts = a.parts.map(([d, t]) => part(ICON_TONE[t] || 'B', 'icon', ...parsePath(d, 8).map((p) => p.map(([x, y]) => [x * k, y * k]))));
  } else parts = (P.view === 'side' && D.side ? D.side : D.front)(P);
  const tone = (t) => (t === 'x' ? 'x' : H.merge?.[t] || t), out = [], T = { B: '1', D: '2', L: '3', K: '4', x: 'x' };
  // (the hand: every outline through it; swept back for speed; flipped to face the other way)
  const sweep = H.sweep ? (p) => p.map(([x, y]) => [x - H.sweep * Math.max(0, 0.55 - x) * (1 + (y - 0.5)), y]) : (p) => p;
  const flip = H.flip ? (p) => p.map(([x, y]) => [1 - x, y]).reverse() : (p) => p;
  for (const q of parts) { const t = tone(q.t), ps = q.p.map((p) => flip(H.hand(sweep(p)))).filter((p) => p.length > 2);
    if (H.tube) { // (bent tubes: each part its outline, and what was under it cleared first)
      for (const p of ps) { const w = Math.min(H.tube, span(p) * 0.3); if (span(p) < H.tube * 3) { out.push([[p], T[t]]); continue; } out.push([[fat(p, -w / 2)], 'x'], [[fat(p, w / 2), fat(p, -w / 2).reverse()], T[t]]); } continue; }
    if (H.inner && t !== 'K' && (H.tones > 2 || t !== 'L')) out.push([ps.map((p) => fat(p, H.inner)), T[tone('K')]]);
    if (H.gap && span(ps[0] || [[0, 0]]) > 0.05) out.push([ps.map((p) => fat(p, H.gap)), 'x']);
    out.push([ps, T[t]]);
    if (H.inline && t === 'B' && ps.some((p) => span(p) > 0.15)) for (const p of ps) if (span(p) > 0.15) out.push([[fat(p, -H.inline * 2.2), fat(p, -H.inline * 3.2).reverse()], T[tone('L')]]); }
  // (the heraldic way: the neck torn off in points, not cut)
  if (H.erased && (P.view === 'side')) { const b = bounds(out.filter(([, t]) => t !== 'x').flatMap(([p]) => p)), y = b[3] - 0.05, teeth = []; for (let i = 0; i <= 8; i++) teeth.push([b[0] - 0.02 + ((b[2] - b[0] + 0.04) * i) / 8, y + (i % 2 ? -0.05 : 0.01)]); out.push([[[...teeth, [b[2] + 0.05, b[3] + 0.1], [b[0] - 0.05, b[3] + 0.1]]], 'x']); }
  const r = out.map(([p, t]) => [p, t]); DRAWN.set(key, r); if (DRAWN.size > 800) DRAWN.delete(DRAWN.keys().next().value); return r;
}
// ---- the club's colours on the four tones ----
// B one of the club's own; L the lightest to hand; D what shapes it; K the line: the darkest. A colourway is judged on
// how far apart the tones that touch are; pal picks the first, second or third best.
export const light = (hex) => { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return 0.5; const n = parseInt(m[1], 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
export function tonesFor(col, studio, pal = 0, subject = '') {
  const C = { ...col, w: '#f4f1e6', k: '#16161a' }, H = HANDS[studio] || {}, all = [];
  for (const B of ['p', 's', 'a']) for (const D of ['p', 's', 'a', 'k']) for (const Lt of ['w', 'a', 'p', 's']) for (const K of ['k', 's', 'p']) {
    if (new Set([B, D, Lt, K]).size < Math.min(4, H.tones || 4) - (H.tones === 2 ? 0 : 0)) continue; const l = (k) => light(C[k]);
    let s = Math.min(Math.abs(l(B) - l(D)), 0.45) * 2 + Math.min(Math.abs(l(B) - l(Lt)), 0.5) * 1.5 + Math.min(Math.abs(l(Lt) - l(K)), 0.6) + (B === 'p' ? 1 : B === 's' ? 0.1 : 0) + (K === 'k' ? 0.2 : 0) + (D !== 'k' ? 0.15 : 0) + Math.min(Math.abs(l(B) - l(K)), 0.4) * 1.5;
    if (!H.line && l(B) > 0.85) s -= 0.6; // (a pale body with no line round it is lost on a pale ground)
    if (l(K) > Math.min(l(B), l(D)) + 0.05) s -= 1; if (l(Lt) < l(B) && Lt !== 'w') s -= 0.5; if (subject === 'panda' && Lt !== 'w') s -= 0.3; if (studio === 'tube' && B === 'k') s -= 2;
    all.push([s, B + D + Lt + K]); }
  all.sort((a, b) => b[0] - a[0]); const seen = []; for (const [, t] of all) if (!seen.includes(t) && seen.length < 3) seen.push(t); return seen[pal % seen.length] || 'pswk';
}
