// A small 3D renderer for the TV's six-tone picture (ui/pix.js): a camera, polygons clipped at the near plane and
// filled solid or in a pattern, and painter's-order drawing (far first). Used by FastCar's broadcast
// (ui/channels/fastcar.js). No DOM.
//
// World: x and z across the ground, y up. A camera looks from `at` towards `look`; fov is the full horizontal angle.
import { W, E, S, K, H, M, darker, TV_W, TV_H, glyphOf } from './pix.js';

export const NEAR = 0.05;
export function camera(at, look, fov = 1.1, w = TV_W, h = TV_H) {
  let f = [look[0] - at[0], look[1] - at[1], look[2] - at[2]]; const fl = Math.hypot(...f) || 1; f = f.map((v) => v / fl);
  let r = [f[2], 0, -f[0]]; const rl = Math.hypot(...r) || 1; r = r.map((v) => -v / rl); // (right: forward × up)
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  return { at, f, r, u, F: w / 2 / Math.tan(fov / 2), cx: w / 2, cy: h / 2, w, h };
}
// a world point in the camera's frame: [right, up, forward]
export const toView = (c, p) => { const x = p[0] - c.at[0], y = p[1] - c.at[1], z = p[2] - c.at[2]; return [x * c.r[0] + y * c.r[1] + z * c.r[2], x * c.u[0] + y * c.u[1] + z * c.u[2], x * c.f[0] + y * c.f[1] + z * c.f[2]]; };
export const project = (c, v) => [c.cx + (c.F * v[0]) / v[2], c.cy - (c.F * v[1]) / v[2]];
// a world point on screen ([x, y, depth]), or null behind the camera
export function onScreen(c, p) { const v = toView(c, p); if (v[2] < NEAR) return null; const [x, y] = project(c, v); return [x, y, v[2]]; }

// keep the part of a polygon on the far side of a plane across one axis (ax: 0, 1 or 2) at `at`: points[ax] >= at
export function clipAt(vs, ax, at) {
  const out = [];
  for (let i = 0; i < vs.length; i++) {
    const a = vs[i], b = vs[(i + 1) % vs.length], ina = a[ax] >= at, inb = b[ax] >= at;
    if (ina) out.push(a);
    if (ina !== inb) { const k = (at - a[ax]) / (b[ax] - a[ax]), p = [0, 1, 2].map((j) => a[j] + (b[j] - a[j]) * k); p[ax] = at; out.push(p); }
  }
  return out;
}
// keep the part of a polygon (view-space points) in front of the near plane
const clipNear = (vs) => clipAt(vs, 2, NEAR);
// A filled polygon on screen (points [x, y]), in a colour or a pattern: fill is a colour (0–5) or (x, y) → colour,
// or −1 for "leave it". → the pixels' bounding box [x0, y0, x1, y1] (or null)
export function fillPoly(scr, pts, fill, mark = null) {
  if (pts.length < 3) return null;
  let y0 = Infinity, y1 = -Infinity; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  const ya = Math.max(0, Math.ceil(y0 - 0.5)), yb = Math.min(scr.h - 1, Math.floor(y1 - 0.5));
  if (ya > yb) return null;
  const solid = typeof fill === 'number'; let bx0 = Infinity, bx1 = -Infinity;
  for (let y = ya; y <= yb; y++) {
    const sy = y + 0.5; let xa = Infinity, xb = -Infinity;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      if ((p[1] <= sy && q[1] > sy) || (q[1] <= sy && p[1] > sy)) { const x = p[0] + ((sy - p[1]) * (q[0] - p[0])) / (q[1] - p[1]); xa = Math.min(xa, x); xb = Math.max(xb, x); }
    }
    if (xa > xb) continue;
    const s = Math.max(0, Math.ceil(xa - 0.5)), e = Math.min(scr.w - 1, Math.floor(xb - 0.5)); if (s > e) continue;
    bx0 = Math.min(bx0, s); bx1 = Math.max(bx1, e);
    if (solid) { if (fill >= 0) scr.px.fill(fill, y * scr.w + s, y * scr.w + e + 1); }
    else for (let x = s; x <= e; x++) { const c = fill(x, y); if (c >= 0) scr.px[y * scr.w + x] = c; }
    if (mark) for (let x = s; x <= e; x++) mark[y * scr.w + x] = 1;
  }
  return bx0 <= bx1 ? [bx0, ya, bx1, yb] : null;
}
// a world polygon through the camera: clipped, projected, filled → its bounding box, or null when nothing shows
export function poly(scr, c, world, fill, mark = null) {
  const vs = clipNear(world.map((p) => toView(c, p))); if (vs.length < 3) return null;
  return fillPoly(scr, vs.map((v) => project(c, v)), fill, mark);
}
// a world line, one pixel wide (clipped at the near plane)
export function line3(scr, c, a, b, col) {
  let va = toView(c, a), vb = toView(c, b);
  if (va[2] < NEAR && vb[2] < NEAR) return;
  if (va[2] < NEAR || vb[2] < NEAR) { const k = (NEAR - va[2]) / (vb[2] - va[2]), m = [va[0] + (vb[0] - va[0]) * k, va[1] + (vb[1] - va[1]) * k, NEAR]; if (va[2] < NEAR) va = m; else vb = m; }
  const [x0, y0] = project(c, va), [x1, y1] = project(c, vb);
  if (Math.max(Math.abs(x0), Math.abs(x1)) > 4000 || Math.max(Math.abs(y0), Math.abs(y1)) > 4000) return;
  scr.line(x0, y0, x1, y1, col, 1);
}
// Text painted on a surface in the world: the 3×5 font laid out from `center` along u (the reading direction) and up v,
// each lit cell a little quad of side `cell`, seen in perspective like the surface it is on. → false when the cells
// would come out under half a pixel (too far to read: nothing drawn)
export function text3(scr, c, center, u, v, str, cell, col) {
  const s = String(str), wCells = s.length * 4 - 1, at = (x, y) => [center[0] + u[0] * (x - wCells / 2) * cell + v[0] * (2.5 - y) * cell, center[1] + u[1] * (x - wCells / 2) * cell + v[1] * (2.5 - y) * cell, center[2] + u[2] * (x - wCells / 2) * cell + v[2] * (2.5 - y) * cell];
  const p0 = onScreen(c, at(0, 0)), p1 = onScreen(c, at(1, 0)); if (!p0 || !p1 || Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) < 0.5) return false;
  for (let k = 0; k < s.length; k++) { const g = glyphOf(s[k]); for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) if ((+g[y] >> (2 - x)) & 1) { const gx = k * 4 + x; poly(scr, c, [at(gx, y), at(gx + 1, y), at(gx + 1, y + 1), at(gx, y + 1)], col); } }
  return true;
}
// patterns: two colours in a checker of `size` pixels, a dither (one pixel in `every` the second colour), dots
// A fill fixed to a plane in the world, not to the picture (so what is painted on it pans with it as the camera
// moves): o a corner of the plane, ua and ub its two edges from there; tex(u, v, foot) → a tone, where u and v are how
// far along each edge (in world units) the pixel's ray meets the plane, and foot how much of the world one pixel spans
// there. For poly()'s fill.
export function planeFill(c, o, ua, ub, tex) {
  const la = Math.hypot(...ua) || 1, lb = Math.hypot(...ub) || 1, ea = ua.map((v) => v / la), n = [ua[1] * ub[2] - ua[2] * ub[1], ua[2] * ub[0] - ua[0] * ub[2], ua[0] * ub[1] - ua[1] * ub[0]];
  const nn = Math.hypot(...n) || 1, nrm = n.map((v) => v / nn), eb0 = [nrm[1] * ea[2] - nrm[2] * ea[1], nrm[2] * ea[0] - nrm[0] * ea[2], nrm[0] * ea[1] - nrm[1] * ea[0]], eb = eb0[0] * ub[0] + eb0[1] * ub[1] + eb0[2] * ub[2] < 0 ? eb0.map((v) => -v) : eb0;
  const { at, f, r, u, F, cx, cy } = c, off = (o[0] - at[0]) * nrm[0] + (o[1] - at[1]) * nrm[1] + (o[2] - at[2]) * nrm[2];
  return (px, py) => {
    const a = px + 0.5 - cx, b = cy - py - 0.5, d = [f[0] * F + r[0] * a + u[0] * b, f[1] * F + r[1] * a + u[1] * b, f[2] * F + r[2] * a + u[2] * b];
    const dn = d[0] * nrm[0] + d[1] * nrm[1] + d[2] * nrm[2]; if (Math.abs(dn) < 1e-9) return K;
    const t = off / dn, q = [at[0] + d[0] * t - o[0], at[1] + d[1] * t - o[1], at[2] + d[2] * t - o[2]];
    const uu = q[0] * ea[0] + q[1] * ea[1] + q[2] * ea[2], vv = q[0] * eb[0] + q[1] * eb[1] + q[2] * eb[2];
    return tex(uu, vv, Math.abs(t) * Math.hypot(...d) / F / Math.max(0.2, Math.abs(dn) / Math.hypot(...d)));
  };
}
export const checker = (a, b, size = 1) => (x, y) => ((Math.floor(x / size) + Math.floor(y / size)) & 1 ? b : a);
export const dither = (a, b, every = 2) => (x, y) => ((x + y * 3) % every === 0 ? b : a);
export const dots = (a, b) => (x, y) => (x % 3 === 1 && y % 3 === 1 ? b : a);
// Painter's order: a list of things to draw, each at a depth, drawn far to near.
export function painter() { const items = []; return { add(z, draw) { items.push([z, draw]); }, flush() { items.sort((a, b) => b[0] - a[0]); for (const [, d] of items) d(); items.length = 0; } }; }
// One pixel of black round what `mark` holds (a model just drawn), where it meets anything else: the 1-pixel outline
// on near sprites. box: [x0, y0, x1, y1] to look in.
export function outline(scr, mark, box) {
  if (!box) return;
  const [x0, y0, x1, y1] = box, w = scr.w;
  for (let y = Math.max(0, y0 - 1); y <= Math.min(scr.h - 1, y1 + 1); y++) for (let x = Math.max(0, x0 - 1); x <= Math.min(w - 1, x1 + 1); x++) {
    const i = y * w + x; if (mark[i]) continue;
    if ((x > 0 && mark[i - 1] === 1) || (x < w - 1 && mark[i + 1] === 1) || (y > 0 && mark[i - w] === 1) || (y < scr.h - 1 && mark[i + w] === 1)) { scr.px[i] = K; mark[i] = 2; }
  }
  for (let y = Math.max(0, y0 - 1); y <= Math.min(scr.h - 1, y1 + 1); y++) for (let x = Math.max(0, x0 - 1); x <= Math.min(w - 1, x1 + 1); x++) mark[y * w + x] = 0;
}
// The sun: where the light comes from (a unit vector along the ground, toward the sun), and a colour as a face turned
// to it or away from it shows it: away, a tone darker (never into the black of the outlines); toward, a dark thing a tone up.
export const SUN = [0.82, 0, 0.57];
const AWAY = { [W]: H, [H]: E, [E]: M, [M]: S, [S]: S, [K]: K };
export const faceTone = (col, nrm) => { if (typeof col !== 'number') return col; const d = nrm[0] * SUN[0] + nrm[2] * SUN[2]; return d < -0.2 ? AWAY[col] : d > 0.2 && col === S ? M : col; };
// a fill that darkens what is already there by n tones: a shadow lying on the ground
export const shadowFill = (scr, n = 1) => (x, y) => darker(scr.px[y * scr.w + x], n);
export { W, E, S, K, H, M };
