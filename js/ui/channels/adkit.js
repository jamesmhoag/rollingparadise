// The commercials' toolkit (ui/channels/ads.js): how a spot is shot and cut at the TV's 160×120 in six tones.
//   tones    a level along the ladder (0 white … 5 black) laid down dithered, so light falls off smoothly: field()
//            paints one, glow() moves what is drawn lighter or darker by one (a pool of light, a vignette, a beam)
//   time     span() and the easings: each shot is timed in its own seconds, 0 … its length
//   solids   a small 3D kit over ui/pix3d.js: dice (pips on their faces), chips (edge spots, an inlay), coins (a
//            reeded rim), boxes; each face lit by one light, outlined in black, clipped to a plane (sinking into a pool)
//   stamps   pictures of text in the game's faces (ui/brand.js) put on the picture: scaled, outlined, with a drop
//            shadow and a shimmer running across them; slams, bursts, lower thirds and sparkles
//   cuts     a spot is a list of shots, each cut in with a transition: a cut, a flash, a whip pan, an iris, a zoom
//            punch, a glitch; and the shake of a hard hit
import { screen, W, E, S, K, H, M, LADDER, darker, TV_W as SW, TV_H as SH } from '../pix.js';
import { camera, toView, project, NEAR, fillPoly, poly, clipAt } from '../pix3d.js';
import { brandPixels, fontPixels } from '../brand.js';
import { PIPS } from '../../dice.js';

export { SW, SH, W, E, S, K, H, M, camera };
const RANK = []; LADDER.forEach((c, i) => { RANK[c] = i; });
export const rankOf = (c) => RANK[c];
export const toneAt = (lv) => LADDER[Math.max(0, Math.min(5, Math.floor(lv)))];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const bay = (x, y) => BAYER[((y & 3) << 2) | (x & 3)];
export const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------- time ----------
export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const span = (u, a, b) => clamp01((u - a) / (b - a));
export const easeOut = (k) => 1 - (1 - k) ** 3;
export const easeIn = (k) => k * k * k;
export const easeIo = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
export const backOut = (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
export const lerp = (a, b, k) => a + (b - a) * k;

// ---------- tone ----------
// every pixel of a box on the picture: f(index, x, y)
function over(x0, y0, x1, y1, f) { for (let y = Math.max(0, y0 | 0); y <= Math.min(SH - 1, y1 | 0); y++) for (let x = Math.max(0, x0 | 0); x <= Math.min(SW - 1, x1 | 0); x++) f(y * SW + x, x, y); }
// f(x, y) → a level along the ladder (0 white … 5 black), or null to leave the pixel
export const field = (scr, x0, y0, x1, y1, f) => over(x0, y0, x1, y1, (i, x, y) => { const v = f(x, y); if (v != null) scr.px[i] = LADDER[Math.max(0, Math.min(5, Math.floor(v + bay(x, y))))]; });
// f(x, y) → steps darker (negative: lighter), dithered between whole steps
export const glow = (scr, x0, y0, x1, y1, f) => over(x0, y0, x1, y1, (i, x, y) => { const d = f(x, y); const n = d ? Math.floor(d + bay(x, y)) : 0; if (n) scr.px[i] = darker(scr.px[i], n); });
// a round pool of light (n < 0) or of shade, falling off to nothing at r
export const pool = (scr, cx, cy, rx, ry, n) => glow(scr, cx - rx, cy - ry, cx + rx, cy + ry, (x, y) => { const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; return d < 1 ? n * (1 - d) : 0; });
// the corners falling into the dark
export const vignette = (scr, n = 1.6) => glow(scr, 0, 0, SW - 1, SH - 1, (x, y) => { const d = ((x - 80) / 92) ** 2 + ((y - 60) / 74) ** 2; return d > 0.45 ? (d - 0.45) * n * 2 : 0; });
// rays turning about a point (the end cards, a reveal): every other wedge a tone up
export function rays(scr, cx, cy, n, turn, lift = -1, x0 = 0, y0 = 0, x1 = SW - 1, y1 = SH - 1) {
  glow(scr, x0, y0, x1, y1, (x, y) => { const a = Math.atan2(y - cy, x - cx) + turn, w = ((a / (Math.PI * 2)) * n % 1 + 1) % 1; return w < 0.5 ? lift * Math.min(1, Math.hypot(x - cx, y - cy) / 30) : 0; });
}
// a sweep of light across what `mask` holds (1 where something shiny was drawn): a diagonal band a tone or two up
export function shimmer(scr, mask, pos, width = 5, n = 2) {
  for (let i = 0; i < mask.length; i++) { if (!mask[i]) continue; const x = i % SW, y = (i / SW) | 0, d = x + y * 0.6 - pos; if (d >= 0 && d < width) scr.px[i] = darker(scr.px[i], -(d < width * 0.45 ? n : 1)); }
}
// a four-pointed sparkle
export function sparkle(scr, x, y, r, c = W) { x |= 0; y |= 0; scr.set(x, y, c); for (let i = 1; i <= r; i++) { const cc = i === r ? H : c; scr.set(x + i, y, cc); scr.set(x - i, y, cc); scr.set(x, y + i, cc); scr.set(x, y - i, cc); } if (r > 2) { scr.set(x + 1, y + 1, H); scr.set(x - 1, y - 1, H); scr.set(x + 1, y - 1, H); scr.set(x - 1, y + 1, H); } }
// sparkles twinkling over a box, each its own beat
export function twinkles(scr, n, x0, y0, x1, y1, u, seed = 1) { for (let i = 0; i < n; i++) { const p = (u * (1.3 + rnd(seed + i) * 1.5) + rnd(seed * 3 + i)) % 1, r = Math.round(Math.sin(p * Math.PI) * 3); if (r > 0) sparkle(scr, x0 + rnd(seed + i * 7) * (x1 - x0), y0 + rnd(seed + i * 13) * (y1 - y0), r); } }

// ---------- solids ----------
const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const LIGHT = norm([-0.45, 0.75, 0.5]); // (from above, to the left and in front: where the cameras stand)
export function rotM(rx, ry, rz) {
  const [a, b, c] = [Math.cos(rx), Math.cos(ry), Math.cos(rz)], [d, e, f] = [Math.sin(rx), Math.sin(ry), Math.sin(rz)];
  return [b * c, -b * f, e, a * f + d * e * c, a * c - d * e * f, -d * b, d * f - a * e * c, d * c + a * e * f, a * b]; // (Rx·Ry·Rz)
}
export const mulM = (a, b) => [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]));
export const mul = (m, p) => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2], m[3] * p[0] + m[4] * p[1] + m[5] * p[2], m[6] * p[0] + m[7] * p[1] + m[8] * p[2]];
// a face's tone in the light: how squarely it faces the light, in steps down from its own (hot: lit from within)
export const litTone = (c, n, hot = 0) => { const d = n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]; return darker(c, (d > 0.55 ? 0 : d > 0.1 ? 1 : d > -0.35 ? 2 : 3) - hot); };
// keep the part of a polygon above the plane y = floor (world)
const clipY = (vs, floor) => (floor == null ? vs : clipAt(vs, 1, floor));
// a scene of solids: add faces (world points, a fill, the outward normal), then draw them far to near, every object
// outlined in black where it meets anything else
export function stage(cam) {
  const items = [];
  const api = {
    cam,
    face(pts, fill, n, obj, floor = null) {
      const c = [0, 1, 2].map((i) => pts.reduce((s, p) => s + p[i], 0) / pts.length);
      if (n && (cam.at[0] - c[0]) * n[0] + (cam.at[1] - c[1]) * n[1] + (cam.at[2] - c[2]) * n[2] <= 0) return; // (turned away)
      const w = clipY(pts, floor); if (w.length < 3) return;
      const z = toView(cam, c)[2]; if (z < NEAR && w.every((p) => toView(cam, p)[2] < NEAR)) return;
      items.push({ z, w, fill, obj });
    },
    draw(scr, outline = true) {
      items.sort((a, b) => b.z - a.z);
      const mask = new Int16Array(SW * SH), zb = new Float32Array(SW * SH);
      for (const it of items) {
        const solid = typeof it.fill !== 'function';
        poly(scr, cam, it.w, (x, y) => { const i = y * SW + x, c = solid ? it.fill : it.fill(x, y); if (c >= 0) { mask[i] = it.obj + 1; zb[i] = it.z; } return c; });
      }
      // (each object's edge black where it stands in front of the background or of something further off)
      if (outline) for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) { const i = y * SW + x, o = mask[i]; if (!o) continue;
        for (const j of [x > 0 ? i - 1 : -1, x < SW - 1 ? i + 1 : -1, y > 0 ? i - SW : -1, y < SH - 1 ? i + SW : -1]) if (j >= 0 && mask[j] !== o && (!mask[j] || zb[j] > zb[i] + 0.02)) { scr.px[i] = K; break; } }
      items.length = 0; return mask;
    },
  };
  return api;
}
let OBJ = 0; export const nextObj = () => (OBJ = (OBJ + 1) % 30000);
// a quad on a face: centre c, axes a and b (half sizes), each a vector
const quad = (c, a, b) => [[c[0] - a[0] - b[0], c[1] - a[1] - b[1], c[2] - a[2] - b[2]], [c[0] + a[0] - b[0], c[1] + a[1] - b[1], c[2] + a[2] - b[2]], [c[0] + a[0] + b[0], c[1] + a[1] + b[1], c[2] + a[2] + b[2]], [c[0] - a[0] + b[0], c[1] - a[1] + b[1], c[2] - a[2] + b[2]]];
// the six faces of a die (+y shows six when it sits square), each with the axes its pips are laid along
const DIE_FACES = [[[0, 1, 0], 6, [1, 0, 0], [0, 0, 1]], [[0, -1, 0], 1, [1, 0, 0], [0, 0, 1]], [[1, 0, 0], 3, [0, 0, 1], [0, 1, 0]], [[-1, 0, 0], 4, [0, 0, 1], [0, 1, 0]], [[0, 0, 1], 2, [1, 0, 0], [0, 1, 0]], [[0, 0, -1], 5, [1, 0, 0], [0, 1, 0]]];
// a die: at p, half size s, turned by m; body its tone (pips K, or W on a dark die); hot: lit from within (steps up);
// floor: hidden under the plane y = floor
export function die3(st, p, s, m, body = W, o = {}) {
  const obj = nextObj(), pipC = o.pip ?? (RANK[body] >= 3 ? W : K), at = (v) => { const r = mul(m, v); return [p[0] + r[0] * s, p[1] + r[1] * s, p[2] + r[2] * s]; };
  for (const [n, val, ua, va] of DIE_FACES) {
    const nw = mul(m, n), c = at(n), A = mul(m, ua).map((v) => v * s), B = mul(m, va).map((v) => v * s);
    st.face(quad(c, A, B), litTone(body, nw, o.hot || 0), nw, obj, o.floor);
    for (const [px, py] of PIPS[val]) { const pc = [c[0] + (A[0] * px + B[0] * py) * 0.52 + nw[0] * s * 0.01, c[1] + (A[1] * px + B[1] * py) * 0.52 + nw[1] * s * 0.01, c[2] + (A[2] * px + B[2] * py) * 0.52 + nw[2] * s * 0.01];
      st.face(quad(pc, A.map((v) => v * 0.17), B.map((v) => v * 0.17)), pipC, nw, obj, o.floor); }
  }
}
// a disc on its side or flat: a chip or a coin. r radius, h thickness; m turns it (its axis +y); n sides
// rim(i): the tone of side i (edge spots, reeding); top: the tone of its face, inlay: a ring's tone inside it
export function disc3(st, p, r, h, m, { n = 20, rim, top, inlay = null, under = null, floor = null, spots = 0 } = {}) {
  const obj = nextObj(), at = (x, y, z) => { const v = mul(m, [x, y, z]); return [p[0] + v[0], p[1] + v[1], p[2] + v[2]]; };
  const ring = (rr, y) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return at(Math.cos(a) * rr, y, Math.sin(a) * rr); });
  const up = mul(m, [0, 1, 0]), dn = up.map((v) => -v), T = ring(r, h / 2), B = ring(r, -h / 2);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = ((i + 0.5) / n) * Math.PI * 2; const nw = mul(m, [Math.cos(a), 0, Math.sin(a)]); st.face([T[i], T[j], B[j], B[i]], litTone(rim(i), nw), nw, obj, floor); }
  const lt = litTone(top, up);
  st.face(T.slice().reverse(), lt, up, obj, floor); st.face(B, litTone(under ?? top, dn), dn, obj, floor);
  if (inlay != null) st.face(ring(r * 0.62, h / 2 + 0.001).reverse(), litTone(inlay, up), up, obj, floor);
  if (spots) for (let k = 0; k < spots; k++) { const a0 = ((k + 0.25) / spots) * Math.PI * 2, a1 = a0 + Math.PI / spots / 1.6, y = h / 2 + 0.0015;
    st.face([at(Math.cos(a0) * r * 0.97, y, Math.sin(a0) * r * 0.97), at(Math.cos(a0) * r * 0.74, y, Math.sin(a0) * r * 0.74), at(Math.cos(a1) * r * 0.74, y, Math.sin(a1) * r * 0.74), at(Math.cos(a1) * r * 0.97, y, Math.sin(a1) * r * 0.97)], litTone(rim(0) === top ? W : rim(0), up), up, obj, floor); }
}
// a box (half sizes hx, hy, hz) in one tone, turned by m
export function box3(st, p, hx, hy, hz, m, tone, o = {}) {
  const obj = o.obj ?? nextObj(), at = (v) => { const r = mul(m, v); return [p[0] + r[0], p[1] + r[1], p[2] + r[2]]; };
  for (const [n, ua, va] of [[[0, 1, 0], [hx, 0, 0], [0, 0, hz]], [[0, -1, 0], [hx, 0, 0], [0, 0, hz]], [[1, 0, 0], [0, 0, hz], [0, hy, 0]], [[-1, 0, 0], [0, 0, hz], [0, hy, 0]], [[0, 0, 1], [hx, 0, 0], [0, hy, 0]], [[0, 0, -1], [hx, 0, 0], [0, hy, 0]]]) {
    const c = at([n[0] * hx, n[1] * hy, n[2] * hz]), nw = mul(m, n);
    st.face(quad(c, mul(m, ua), mul(m, va)), o.fill?.(n) ?? litTone(tone, nw, o.hot || 0), nw, obj, o.floor);
  }
}
// a world point on the picture: [x, y, depth] or null
export const pt = (cam, p) => { const v = toView(cam, p); if (v[2] < NEAR) return null; const [x, y] = project(cam, v); return [x, y, v[2]]; };

// ---------- stamps ----------
// a picture ({ w, h, px }: a tone per pixel, 255 empty) put on the screen at (x, y), scaled by sc (about its centre
// when centred), every empty pixel touching it black (outline), a drop shadow, its tones swapped (tone: all one tone)
export function stamp(scr, pic, x, y, o = {}) {
  if (!pic) return null; const sc = o.scale ?? 1, w = Math.round(pic.w * sc), h = Math.round(pic.h * sc);
  const ox = Math.round(o.centre ? x - w / 2 : x), oy = Math.round(o.centre ? y - h / 2 : y), at = (i, j) => { const sx = Math.floor(i / sc), sy = Math.floor(j / sc); return sx < pic.w && sy < pic.h ? pic.px[sy * pic.w + sx] : 255; };
  const mask = o.mask ? new Uint8Array(SW * SH) : null;
  if (o.shadow !== false) for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) { const sx = ox + i + (o.shadow ?? 2), sy = oy + j + (o.shadow ?? 2); if (sx < 0 || sy < 0 || sx >= SW || sy >= SH) continue; if (at(i, j) !== 255 || at(i - 1, j) !== 255 || at(i, j - 1) !== 255) scr.px[sy * SW + sx] = darker(scr.px[sy * SW + sx], 2); }
  if (o.outline !== false) for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) { if (at(i, j) !== 255) continue; if (at(i - 1, j) !== 255 || at(i + 1, j) !== 255 || at(i, j - 1) !== 255 || at(i, j + 1) !== 255) scr.set(ox + i, oy + j, o.outline ?? K); }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = at(i, j); if (c === 255) continue; const X = ox + i, Y = oy + j; if (X < 0 || Y < 0 || X >= SW || Y >= SH) continue; scr.px[Y * SW + X] = o.tone ?? c; if (mask) mask[Y * SW + X] = 1; }
  if (mask && o.shine != null) shimmer(scr, mask, o.shine, o.shineW ?? 6);
  return { x: ox, y: oy, w, h, mask };
}
// a line of text in a face (content/assets.js FONTS), px tall: centred on x, or from it (o.left)
export const words = (scr, str, font, px, x, y, o = {}) => { const p = fontPixels(str, font, px, o.c ?? W); return stamp(scr, p, o.left ? x : x, y, { ...o, centre: !o.left }); };
// a word slammed in: big and falling to its size with an overshoot, held, then gone in a squash; u the shot's
// seconds, at when it lands
export function slam(scr, str, font, px, x, y, u, at = 0, o = {}) {
  const k = (u - at) / 0.22; if (k < 0 || (o.until != null && u > o.until)) return;
  const out = o.until != null ? span(u, o.until - 0.12, o.until) : 0, sc = (k < 1 ? 2.6 - 1.6 * backOut(k) : 1) * (1 - out * 0.8);
  const p = fontPixels(str, font, px, o.c ?? W); if (sc <= 0.15) return;
  stamp(scr, p, x + (o.shake && k < 2.5 ? Math.round((rnd(Math.floor(u * 24)) - 0.5) * 4) : 0), y, { centre: true, scale: sc, shadow: 2, shine: o.shine === false ? null : (u - at) * 140 - 30, mask: true });
}
// a burst: a star of n points behind a word, turning slowly, popping in at `at`
export function burst(scr, cx, cy, r, n, u, at, str, o = {}) {
  const k = span(u, at, at + 0.2); if (k <= 0) return; const R = r * backOut(k), turn = u * 0.6;
  const pts = []; for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 + turn, rr = i % 2 ? R * 0.72 : R; pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.9]); }
  const fillIn = (c, grow) => { const g = pts.map(([x, y]) => [cx + (x - cx) * grow, cy + (y - cy) * grow]); polyFill(scr, g, c); };
  fillIn(K, 1.12); fillIn(o.c ?? W, 1); fillIn(o.c2 ?? H, 0.82);
  if (str) words(scr, str, o.font || 'comic', o.px || 9, cx, cy, { c: K, outline: false, shadow: false, scale: Math.min(1, k * 1.3) });
}
export const polyFill = (scr, pts, c) => fillPoly(scr, pts, c);
// a lower third: a bar sliding in from the left with a line on it, gone at `until`
export function lowerThird(scr, str, u, at, until, y = 92) {
  const k = easeOut(span(u, at, at + 0.25)) * (1 - easeIn(span(u, until - 0.2, until))); if (k <= 0) return;
  const p = fontPixels(str, 'display', 6, W), w = p.w + 16, x = Math.round(-w + k * (w + 6));
  scr.rect(x, y, w, p.h + 4, K); scr.rect(x, y, w, 1, M); scr.rect(x + w - 3, y, 3, p.h + 4, H); scr.rect(x, y + p.h + 3, w, 1, S);
  stamp(scr, p, x + 6, y + 2, { outline: false, shadow: false });
}
// the brand's logo (ui/brand.js), w pixels wide, centred at (cx, cy), slammed in at `at` with a shimmer across it
export function logo(scr, id, cx, cy, w, u, at = 0, o = {}) {
  const k = span(u, at, at + 0.3); if (k <= 0) return null; const p = brandPixels(id, w);
  return stamp(scr, p, cx, cy, { centre: true, scale: o.still ? 1 : 1.8 - 0.8 * backOut(k), shadow: o.shadow ?? 2, mask: true, shine: o.shine ?? ((u - at) * 90 - 40) % 260 - 20, shineW: 9 });
}

// ---------- cuts ----------
const A = screen(SW, SH), B = screen(SW, SH);
// shots: [{ d: seconds, draw(scr, u, k): u its seconds, k 0 … 1 through it, cut: how it comes in }] → draw the spot
// at second u. Cuts: 'cut', 'flash', 'whip' (a fast pan from the shot before), 'iris', 'zoom' (a punch in),
// 'glitch', 'slide' (pushed in from the right), 'fade' (through black)
export function run(scr, shots, u) {
  let t0 = 0, i = 0; while (i < shots.length - 1 && u >= t0 + shots[i].d) t0 += shots[i++].d;
  const s = shots[i], lu = u - t0, k = Math.min(1, lu / s.d), cut = s.cut || 'cut', TR = { whip: 0.22, iris: 0.35, slide: 0.3, glitch: 0.16, fade: 0.3, zoom: 0.22, flash: 0.14 }[cut] || 0;
  if (cut === 'cut' || lu >= TR || i === 0 && cut !== 'flash' && cut !== 'zoom' && cut !== 'fade') { s.draw(scr, lu, k); return; }
  const p = lu / TR, prev = shots[i - 1];
  if (cut === 'flash') { s.draw(scr, lu, k); glow(scr, 0, 0, SW - 1, SH - 1, () => -4 * (1 - p)); return; }
  if (cut === 'zoom') { s.draw(A, lu, k); const z = 1 + 0.3 * (1 - easeOut(p)); for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) scr.px[y * SW + x] = A.px[Math.floor(60 + (y - 60) / z) * SW + Math.floor(80 + (x - 80) / z)]; return; }
  if (cut === 'fade') { const into = p >= 0.5; (into ? s : prev)?.draw(scr, into ? lu : prev.d, into ? k : 1); glow(scr, 0, 0, SW - 1, SH - 1, () => 5 * (1 - Math.abs(p - 0.5) * 2)); return; }
  prev.draw(A, prev.d - 0.001 + lu * 0.3, 1); s.draw(B, lu, k);
  if (cut === 'iris') { const R = easeIo(p) * 105; for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) { const d = Math.hypot(x - 80, y - 60); scr.px[y * SW + x] = d < R ? B.px[y * SW + x] : d < R + 2 ? K : A.px[y * SW + x]; } return; }
  if (cut === 'glitch') { for (let y = 0; y < SH; y++) { const r = rnd(y * 7 + Math.floor(lu * 60)), from = r < p ? B : A, sh = Math.round((rnd(y + Math.floor(lu * 40)) - 0.5) * 14 * (1 - p)); for (let x = 0; x < SW; x++) scr.px[y * SW + x] = from.px[y * SW + Math.min(SW - 1, Math.max(0, x + sh))]; } return; }
  const e = easeIo(p), off = Math.round(e * SW); // whip and slide: the old shot pushed out left, the new one in from the right
  for (let y = 0; y < SH; y++) { const smear = cut === 'whip' ? Math.round(Math.sin(p * Math.PI) * (8 + rnd(y) * 18)) : 0;
    for (let x = 0; x < SW; x++) { const sx = x + off, src = sx < SW ? A.px[y * SW + Math.min(SW - 1, sx + smear)] : B.px[y * SW + Math.min(SW - 1, sx - SW + smear)]; scr.px[y * SW + x] = src; } }
}
// the picture knocked about by a hit: shifted a few pixels, fading over `len` seconds from `at`
export function shake(scr, u, at, len = 0.35, amp = 4) {
  const k = span(u, at, at + len); if (k <= 0 || k >= 1) return; const a = amp * (1 - k), dx = Math.round((rnd(Math.floor(u * 30)) - 0.5) * 2 * a), dy = Math.round((rnd(Math.floor(u * 30) + 9) - 0.5) * 2 * a);
  A.px.set(scr.px); for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) { const sx = Math.min(SW - 1, Math.max(0, x - dx)), sy = Math.min(SH - 1, Math.max(0, y - dy)); scr.px[y * SW + x] = A.px[sy * SW + sx]; }
}
// a band of the picture rippling sideways (heat over a pool, water)
export function ripple(scr, y0, y1, u, amp = 1.5, f = 0.7) { for (let y = Math.max(0, y0); y <= Math.min(SH - 1, y1); y++) { const sh = Math.round(Math.sin(y * f + u * 9) * amp); if (!sh) continue; const row = scr.px.slice(y * SW, y * SW + SW); for (let x = 0; x < SW; x++) scr.px[y * SW + x] = row[Math.min(SW - 1, Math.max(0, x - sh))]; } }
// cinema bars, top and bottom
export const letterbox = (scr, h = 12) => { scr.rect(0, 0, SW, h, K); scr.rect(0, SH - h, SW, h, K); };
// a picture of a sub-picture drawn small (a sports clip in a box): draw(sub) paints a full frame; it is shown at
// (x, y), w wide, in a black frame
const C = screen(SW, SH);
export function inset(scr, draw, x, y, w) { draw(C); const h = Math.round((w * SH) / SW); scr.rect(x - 1, y - 1, w + 2, h + 2, K); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) scr.set(x + i, y + j, C.px[Math.floor((j * SH) / h) * SW + Math.floor((i * SW) / w)]); }
export { A as SPARE };
