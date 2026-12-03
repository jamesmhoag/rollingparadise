// The House's commercials on the Sports Book TVs: a break card, then three spots, each AD_EACH seconds of cut-together
// shots made from the game's own things (its dice, chips, drinks, packs, jackets and wallets, the sports on the
// Book's TVs) and ending on the brand's logo (content/brands.js, the same one that signs its room). One spot each:
//   0 the Lounge       a pour, the drinks dressed over the top (umbrellas, cherries, a sugar rim, fire), Diamond Drop
//   1 the Diesmith     a molten pool lighting the foundry, dice dropped in to melt, the cast slammed shut, a super die
//   2 Chip Exchange    towers of chips close up, chips raining onto the stacks, one spinning down, the tiers' board
//   3 Trick Trader     a foil pack, torn open, its tricks flying out, a rare pull, the fan
//   4 Dice Shop        one die tumbling, dozens poured out, every one a six, the shelves, boxcars
//   5 Coat Check       the coats going round, the claim ticket, the bell, held and won back
//   6 Gift Shop        the jacket rack, the wallet wall, a jacket turning, a wallet opening, the exit
//   7 Dodgy Corner     rain on the corner, a torch finding what was dropped, a closer look, finders keepers
//   8 Royal Paradise   the sea at sunrise, the tower, the pool, the games and the tables, the trip planned and booked
//   9 Penthouse Suite  the lift going up, the doors opening on the skyline, a toast, the key, fireworks
//  10 Sports Book      a coin turning over, gold raining and stacking over the games, cut to the beat, the board
//  11 Paradise Casino  the whole House cut to a beat: roll, stack, sip, rip, bet, win; then the sign
// commercial(scr, b, k, sec) draws a break (b: { ads, dur }) at k (0 … 1) through it.
import * as D from '../../data.js';
import { t } from '../../text.js';
import { AD_CARD, AD_EACH } from '../../sport/packing.js';
import { brandOfAd } from '../../content/brands.js';
import {
  SW, SH, W, E, S, K, H, M, camera, field, glow, pool, vignette, rays, shimmer, sparkle, twinkles, rotM, mulM, litTone, stage, die3, disc3, box3, pt,
  stamp, words, slam, burst, polyFill, lowerThird, logo, run, shake, ripple, letterbox, inset, span, easeOut, easeIn, easeIo, backOut, lerp, rnd, rankOf, toneAt, bay,
} from './adkit.js';
import { fontPixels } from '../brand.js';

const say = (n, k) => t(`tv.ad.${n}.${k}`);
const up = (s) => String(s).toUpperCase();
// a colour of the game's (a jacket's, a wallet's, a drink's) as the tone nearest it on the TV
const toneOf = (hex) => { const n = parseInt(String(hex || '#888888').slice(1), 16), l = (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255; return toneAt((1 - l) * 5.2); };

// ---------- grounds ----------
// the plane y = 0 seen through a camera: f(x, z, dist) → a level for each pixel that sees it (else sky(x, y))
function ground(scr, cam, f, sky = null) {
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
    const a = (x + 0.5 - cam.cx) / cam.F, b = -(y + 0.5 - cam.cy) / cam.F, d = [cam.f[0] + cam.r[0] * a + cam.u[0] * b, cam.f[1] + cam.r[1] * a + cam.u[1] * b, cam.f[2] + cam.r[2] * a + cam.u[2] * b];
    let v = null; if (d[1] < -1e-4) { const k = -cam.at[1] / d[1]; v = f(cam.at[0] + d[0] * k, cam.at[2] + d[2] * k, k); }
    if (v == null && sky) v = sky(x, y); if (v != null) scr.px[y * SW + x] = toneAt(v + bay(x, y));
  }
}
// casino felt under a lamp: dark, a pool of light, its weave
const felt = (cx = 0, cz = 0, r = 9) => (x, z, d) => 3.9 - 1.9 * Math.max(0, 1 - Math.hypot(x - cx, z - cz) / r) + ((Math.floor(x * 3) + Math.floor(z * 3)) & 1) * 0.25 + Math.min(1, d / 60);
// a dark room with points of light out of focus (bokeh)
function bokeh(scr, u, seed = 1, base = 4.6) {
  field(scr, 0, 0, SW - 1, SH - 1, (x, y) => base - (1 - y / SH) * 0.6);
  for (let i = 0; i < 14; i++) { const x = (rnd(seed + i) * 190 - 15 + u * (4 + rnd(i) * 6)) % 190 - 15, y = rnd(seed * 7 + i) * 80, r = 4 + rnd(i * 3) * 7; pool(scr, Math.round(x), Math.round(y), r, r, -1.4 - rnd(i) * 0.8); }
}
// a sweep of studio backdrop: a gradient falling away from a lit middle
const sweep = (scr, cx = 80, cy = 50, lift = 2.2, base = 4.8) => field(scr, 0, 0, SW - 1, SH - 1, (x, y) => base - lift * Math.max(0, 1 - Math.hypot((x - cx) / 90, (y - cy) / 70)));
// a shelf seen square on: its board, lit along its lip
const shelf = (scr, x, y, w) => { scr.rect(x, y, w, 3, S); scr.rect(x, y, w, 1, H); scr.rect(x, y + 3, w, 1, K); glow(scr, x, y + 4, x + w - 1, y + 8, (i, j) => 1.4 - (j - y - 4) * 0.3); };

// ---------- things ----------
// a die thrown: from (xs, zs) to rest at (xt, zt), turning (nx, nz whole turns) to sit square, six up; launched at t0,
// from h0 up. → [position, turn]
function thrown(u, o) {
  const tt = Math.max(0, u - o.t0), e = 1 - Math.exp(-2.4 * tt), g = 46, s = o.s ?? 1;
  let h = 0, v = Math.sqrt(2 * g * o.h0), left = tt; const fall = Math.sqrt((2 * o.h0) / g);
  if (left < fall) h = o.h0 - 0.5 * g * left * left; else { left -= fall; v *= 0.42; while (v > 0.6) { const air = (2 * v) / g; if (left < air) { h = v * left - 0.5 * g * left * left; break; } left -= air; v *= 0.42; } }
  return [[lerp(o.xs, o.xt, e), s + Math.max(0, h), lerp(o.zs, o.zt, e)], rotM(Math.PI * 2 * o.nx * e, o.yaw + o.spin * (1 - Math.exp(-3 * tt)), Math.PI * 2 * o.nz * e)];
}
// a pour of dice: n of them, landing over a w × d patch
const pourOf = (n, seed, w = 18, d = 12, from = -14) => Array.from({ length: n }, (_, i) => { const r = (k) => rnd(seed + i * 17 + k), xt = (i % 8) * (w / 7.5) - w / 2 + (r(1) - 0.5) * 1.2, zt = Math.floor(i / 8) * (d / 5) - d / 2 + 2 + (r(2) - 0.5) * 1.2;
  return { xs: from + r(3) * 4, zs: zt - 2 + r(4) * 2, xt, zt, h0: 4 + r(5) * 4, t0: i * 0.035, nx: 2 + Math.floor(r(6) * 3), nz: 1 + Math.floor(r(7) * 3), yaw: r(8) * 6, spin: 4 + r(9) * 6, body: r(10) < 0.2 ? S : r(10) < 0.3 ? E : W }; });
// a chip: its tone, its edge spots, its inlay
const CHIPS = [[W, S], [E, W], [S, W], [M, H], [H, K], [K, H]];
function chip(st, p, m, kind, o = {}) { const [c, sp] = CHIPS[kind % CHIPS.length]; disc3(st, p, 1.6, 0.34, m, { n: 18, rim: (i) => (i % 3 === 0 ? sp : c), top: c, inlay: sp === K ? M : darker1(c), spots: 6, floor: o.floor }); }
const darker1 = (c) => toneAt(rankOf(c) + 1);
// a gold coin, in 3D: a face with a raised ring, a reeded rim
const coin3 = (st, p, m, r = 1.4) => disc3(st, p, r, r * 0.16, m, { n: 22, rim: (i) => (i % 2 ? H : E), top: H, inlay: W });
// a coin flat to the picture, turning (spin: its angle about its upright axis), r its radius → the pixels it took
function coin2(scr, x, y, r, spin, mask) {
  const c = Math.cos(spin), rx = Math.max(0.6, Math.abs(c) * r), edge = Math.max(1, Math.round(r * 0.22 * Math.abs(Math.sin(spin))));
  const put = (px, py, tone) => { if (px < 0 || py < 0 || px >= SW || py >= SH) return; scr.px[py * SW + px] = tone; if (mask) mask[py * SW + px] = 1; };
  for (let j = -r; j <= r; j++) { const hw = rx * Math.sqrt(Math.max(0, 1 - (j * j) / (r * r))), x0 = Math.round(x - hw), x1 = Math.round(x + hw);
    for (let i = x0 - edge; i < x0; i++) put(i, Math.round(y + j), E);
    for (let i = x0; i <= x1; i++) { const rel = hw ? (i - x) / hw : 0, ring = Math.abs(Math.hypot(rel, j / r) - 0.7) < 0.12; put(i, Math.round(y + j), ring ? W : rel < -0.3 && j < 0 ? W : rel > 0.5 ? E : H); }
    put(x0 - edge - 1, Math.round(y + j), K); put(x1 + 1, Math.round(y + j), K); }
  for (let i = Math.round(x - rx - edge); i <= Math.round(x + rx); i++) { put(i, Math.round(y - r - 1), K); put(i, Math.round(y + r + 1), K); }
}

// a glass and what is in it, square on: kind (tall, goblet, coupe, martini), at (cx, base), h tall; fill 0 … 1;
// liquid its level; turn: where its highlight sits as it goes round
const PROFILES = {
  tall: { from: 0.07, hw: (k) => 0.3 + 0.05 * k },
  goblet: { from: 0.4, hw: (k) => 0.42 * Math.sin(Math.min(1, k * 1.25) * Math.PI / 2) * (1 - 0.08 * k), stem: 0.035 },
  coupe: { from: 0.6, hw: (k) => 0.62 * Math.sqrt(k), stem: 0.03 },
  martini: { from: 0.5, hw: (k) => 0.62 * k, stem: 0.03 },
};
function glass(scr, kind, cx, base, h, o = {}) {
  const P = PROFILES[kind], fill = o.fill ?? 0.8, turn = o.turn ?? 0, liq = o.liquid ?? 2.4, top = base - h, lv = P.from + (1 - P.from) * fill * 0.94;
  for (let y = Math.max(0, top - 1); y <= Math.min(SH - 1, base); y++) {
    const k = (base - y) / h;
    if (k < P.from) { // the foot and the stem
      const hw = k < 0.035 ? h * 0.3 * (1 - k * 4) : (P.stem ?? 0.3) * h + (k > P.from - 0.04 ? (k - P.from + 0.04) * h * 2 : 0);
      for (let x = Math.round(cx - hw) - 1; x <= Math.round(cx + hw) + 1; x++) { const e = x < cx - hw || x > cx + hw; scr.set(x, y, e ? K : x < cx - hw * 0.3 ? W : P.stem ? H : liq < 3 ? E : M); }
      continue;
    }
    const kk = (k - P.from) / (1 - P.from), hw = P.hw(kk) * h, x0 = Math.round(cx - hw), x1 = Math.round(cx + hw);
    for (let x = x0; x <= x1; x++) {
      const rel = (x - cx) / Math.max(1, hw), band = Math.abs(rel - (-0.5 + 0.25 * Math.sin(turn))) < 0.13, i = y * SW + x;
      if (x < 0 || x >= SW) continue;
      if (k <= lv) { const lvl = liq + rel * 0.7 + (lv - k) * 1.2 - (o.glowing ? 1.5 : 0); scr.px[i] = band ? W : toneAt(lvl + bay(x, y)); }
      else scr.px[i] = band ? H : darker1toward(scr.px[i]);
    }
    scr.set(x0 - 1, y, K); scr.set(x1 + 1, y, K); scr.set(x0, y, H); scr.set(x1, y, M);
  }
  // the lip and the liquid's top: two flat ellipses
  const rw = P.hw(1) * h, lw = P.hw((lv - P.from) / (1 - P.from)) * h, ly = base - lv * h;
  if (fill > 0.02) { scr.ellipse(Math.round(cx), Math.round(ly), Math.round(lw), Math.max(1, Math.round(lw * 0.16)), toneAt(liq - 1.2)); scr.rect(Math.round(cx - lw * 0.6), Math.round(ly), Math.round(lw * 0.5), 1, W); }
  for (let a = 0; a < 64; a++) { const th = (a / 64) * Math.PI * 2, x = Math.round(cx + Math.cos(th) * rw), y = Math.round(top + Math.sin(th) * Math.max(1, rw * 0.16)); scr.set(x, y, Math.sin(th) < 0 ? H : W); if (o.rim) if (rnd(a + Math.floor(turn * 3)) < 0.7) scr.set(x, y - 1 - (a % 2), a % 3 ? W : H); }
  return { top, rw, ly, lw };
}
const darker1toward = (c) => (rankOf(c) >= 4 ? M : rankOf(c) >= 2 ? toneAt(rankOf(c) - 1) : c); // (the room seen through glass: a tone lighter)
// bubbles rising in a glass from its bottom to the top of what is in it
function fizz(scr, cx, from, to, w, u, n = 10, seed = 3) { for (let i = 0; i < n; i++) { const p = (u * (0.8 + rnd(seed + i)) + rnd(seed * 5 + i)) % 1, y = Math.round(lerp(from, to, p)), x = Math.round(cx + (rnd(i * 9 + seed) - 0.5) * w + Math.sin(u * 6 + i) * 0.8); scr.set(x, y, W); if (p > 0.5) scr.set(x + 1, y, H); } }
// what dresses a drink
function iceCube(scr, x, y, s) { scr.rect(x - 1, y - 1, s + 2, s + 2, K); scr.rect(x, y, s, s, H); scr.rect(x, y, s, 1, W); scr.rect(x, y, 1, s, W); scr.rect(x + s - 1, y + 1, 1, s - 1, E); scr.rect(x + 1, y + s - 1, s - 1, 1, E); }
function cherry(scr, x, y, r = 3) { scr.line(x, y - r, x + r + 2, y - r - 6, K, 1); scr.disc(x, y, r + 1, K); scr.disc(x, y, r, S); scr.disc(x - 1, y - 1, Math.max(1, r - 2), M); scr.set(x - 1, y - r + 1, W); }
function umbrella(scr, x, y, r, open = 1) { scr.line(x, y, x + r * 0.8, y + r * 1.6, M, 1); const R = r * open; for (let i = 0; i <= 8; i++) { const a = Math.PI + (i / 8) * Math.PI, b = Math.PI + ((i + 1) / 8) * Math.PI; if (i < 8) polyFill(scr, [[x, y], [x + Math.cos(a) * R, y + Math.sin(a) * R * 0.75], [x + Math.cos(b) * R, y + Math.sin(b) * R * 0.75]], i % 2 ? W : E); } scr.line(x - R, y, x + R, y, K, 1); scr.set(x, y - Math.round(R * 0.75) - 1, K); }
function lemon(scr, x, y, r) { scr.disc(x, y, r + 1, K); scr.disc(x, y, r, H); scr.disc(x, y, r - 1, W); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; scr.line(x, y, x + Math.cos(a) * (r - 1), y + Math.sin(a) * (r - 1), H, 1); } scr.set(x, y, E); }
function starfish(scr, x, y, r, turn) { const p = []; for (let i = 0; i < 10; i++) { const a = turn + (i / 10) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.42 : r; p.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); } polyFill(scr, p.map(([a, b]) => [x + (a - x) * 1.25, y + (b - y) * 1.25]), K); polyFill(scr, p, H); scr.set(x, y, W); }
// flames standing on a drink: tongues licking up from its top, white at the root, flickering
function flame(scr, x, y, w, h, u) {
  field(scr, x - w, y - h, x + w, y, (px, py) => { const k = (y - py) / h, sway = Math.sin(k * 5 - u * 14) * 2.5 * k, rel = Math.abs(px - x - sway) / (w * Math.pow(1 - k, 0.7) * (0.75 + 0.25 * Math.sin(px * 0.7 + u * 11)));
    if (rel > 1 || rnd(px * 31 + py * 7 + Math.floor(u * 12)) < k * 0.35) return null; return rel * 1.6 + k * 1.8; });
}
function sword(scr, x, y, len) { scr.line(x, y, x + len * 0.35, y - len, W, 1); scr.line(x + len * 0.35 - 3, y - len + 4, x + len * 0.35 + 3, y - len + 3, H, 2); scr.line(x + len * 0.35, y - len, x + len * 0.42, y - len - 4, M, 2); }
function straw(scr, x0, y0, x1, y1) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)); for (let i = 0; i <= n; i++) { const x = Math.round(lerp(x0, x1, i / n)), y = Math.round(lerp(y0, y1, i / n)); scr.rect(x - 1, y, 3, 1, Math.floor(i / 3) % 2 ? W : S); scr.set(x - 2, y, K); scr.set(x + 2, y, K); } }
function gem(scr, x, y, r) { polyFill(scr, [[x - r - 1, y - 1], [x, y - r - 2], [x + r + 1, y - 1], [x, y + r + 2]], K); polyFill(scr, [[x - r, y - 1], [x, y - r], [x + r, y - 1], [x, y + r]], H); polyFill(scr, [[x - r, y - 1], [x, y - r], [x, y - 1]], W); }
// a jacket on its hanger, square on: s its size (1: about 30 pixels tall), tone its cloth, sway its swing (radians)
function jacket(scr, cx, top, s, tone, sway = 0, look = 0) {
  const rot = ([x, y]) => [cx + x * Math.cos(sway) - y * Math.sin(sway), top + x * Math.sin(sway) + y * Math.cos(sway)], P = (pts) => pts.map(([x, y]) => rot([x * s, y * s]));
  scr.line(...rot([0, -5 * s]), ...rot([0, -1 * s]), K, 1); scr.set(...rot([1, -6 * s]).map(Math.round), K); // (the hook)
  const body = P([[-4, 0], [4, 0], [10, 3], [13, 24], [9, 25], [9, 30], [-9, 30], [-9, 25], [-13, 24], [-10, 3]]);
  polyFill(scr, body.map(([x, y]) => [cx + (x - cx) * 1.08, top + (y - top) * 1.04 - 0.5]), K); polyFill(scr, body, tone);
  polyFill(scr, P([[0, 1], [10, 3], [13, 24], [9, 25], [9, 30], [0, 30]]), darker1(tone)); // (its far side a tone down)
  polyFill(scr, P([[-4, 0], [-1, 12], [0, 16], [1, 12], [4, 0], [2, 0], [0, 9], [-2, 0]]), rankOf(tone) > 2 ? H : M); // (the lapels)
  scr.line(...rot([-9 * s, 24 * s]), ...rot([-9 * s, 10 * s]), K, 1); scr.line(...rot([9 * s, 24 * s]), ...rot([9 * s, 10 * s]), K, 1);
  for (let i = 0; i < 3; i++) scr.set(...rot([0.5 * s, (18 + i * 4) * s]).map(Math.round), rankOf(tone) > 2 ? W : K);
  if (look) { const [px, py] = rot([5 * s, 20 * s]); scr.rect(Math.round(px), Math.round(py), Math.round(3 * s), 1, H); }
}
// a wallet: closed, or open (k 0 … 1) with its cards fanned
function wallet(scr, cx, cy, s, tone, open = 0, clasp = 0) {
  const w = Math.round(26 * s), h = Math.round(17 * s), x = Math.round(cx - w / 2), y = Math.round(cy - h / 2);
  if (open > 0) for (let i = 0; i < 3; i++) { const a = (-0.5 + i * 0.5) * open, cxw = cx + Math.sin(a) * 6 * s, cyw = y - 8 * s * open; polyFill(scr, [[cxw - 8 * s, cyw], [cxw + 8 * s, cyw], [cxw + 8 * s, cyw + 11 * s], [cxw - 8 * s, cyw + 11 * s]].map(([px, py]) => [cx + (px - cx) * Math.cos(a) - (py - cy) * Math.sin(a), cy + (px - cx) * Math.sin(a) + (py - cy) * Math.cos(a)]), i === 1 ? W : H); }
  scr.rect(x - 1, y - 1, w + 2, h + 2, K); scr.rect(x, y, w, h, tone); scr.rect(x, y, w, 1, toneAt(rankOf(tone) - 1)); scr.rect(x + Math.round(w / 2), y, 1, h, darker1(tone)); scr.rect(x, y + h - 1, w, 1, darker1(tone));
  for (let i = 2; i < w - 2; i += 2) { scr.set(x + i, y + 2, toneAt(rankOf(tone) - 1)); scr.set(x + i, y + h - 3, toneAt(rankOf(tone) - 1)); } // (its stitching)
  if (clasp === 1) { scr.rect(x + w - 4, y + h / 2 - 2, 4, 4, W); scr.set(x + w - 3, y + h / 2 - 1, E); } else if (clasp === 2) for (let i = 0; i < 6; i++) scr.set(x + w + i, Math.round(y + h / 2 + Math.sin(i) * 2), i % 2 ? H : W);
}
// a foil pack, square on (turn: how far round it has gone, its width the cosine of it), its set's name; → its mask
function pack(scr, cx, cy, s, name, q, u, turn = 0, torn = 0) {
  const w = Math.max(2, Math.round(30 * s * Math.abs(Math.cos(turn)))), h = Math.round(44 * s), x = Math.round(cx - w / 2), y = Math.round(cy - h / 2), mask = new Uint8Array(SW * SH), back = Math.cos(turn) < 0;
  scr.rect(x - 1, y + 2, w + 2, h - 3, K);
  for (let j = 3; j < h - 3; j++) for (let i = 0; i < w; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= SW || Y >= SH) continue; const stripe = ((i + j * 0.6 + u * 4) % 8) < 4; scr.px[Y * SW + X] = back ? (stripe ? M : S) : stripe ? S : M; mask[Y * SW + X] = 1; }
  for (const [yy, dir] of [[y, 1], [y + h - 3, -1]]) { if (dir > 0 && torn >= 1) continue; for (let i = 0; i < w; i++) { const z = i % 3, tall = dir > 0 ? 3 - z : z + 1; if (dir > 0 && i / w < torn) continue; scr.rect(x + i, dir > 0 ? yy + z : yy, 1, tall, H); scr.set(x + i, dir > 0 ? yy + z - 1 : yy + tall, K); } }
  if (!back && w > 16) { const cy2 = y + Math.round(h * 0.42); star(scr, cx, cy2, Math.round(7 * s), W, u); const p = fontPixels(up(name), 'comic', Math.max(5, Math.round(5 * s)), W); stamp(scr, p, cx, y + h * 0.72, { centre: true, scale: Math.min(1, (w - 4) / p.w), shadow: 1 }); for (let i = 0; i < q; i++) sparkle(scr, cx - (q - 1) * 3 + i * 6, y + h - 9, 1, H); }
  return mask;
}
function star(scr, x, y, r, c, u = 0) { const p = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2 + Math.sin(u * 2) * 0.1, rr = i % 2 ? r * 0.45 : r; p.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); } polyFill(scr, p.map(([a, b]) => [x + (a - x) * 1.3, y + (b - y) * 1.3]), K); polyFill(scr, p, c); }
// a trick card, square on (flip: its turn, the back shown past a quarter), its trick's name
function card(scr, cx, cy, s, name, flip = 0, lit = false) {
  const c = Math.cos(flip), w = Math.max(1, Math.round(22 * s * Math.abs(c))), h = Math.round(31 * s), x = Math.round(cx - w / 2), y = Math.round(cy - h / 2);
  scr.rect(x - 1, y - 1, w + 2, h + 2, K);
  if (c < 0) { scr.rect(x, y, w, h, S); for (let j = 2; j < h - 2; j += 3) scr.rect(x + 2, y + j, Math.max(0, w - 4), 1, M); return; }
  scr.rect(x, y, w, h, lit ? W : H); scr.rect(x + 1, y + 1, Math.max(0, w - 2), Math.round(h * 0.55), lit ? H : E); star(scr, cx, y + Math.round(h * 0.3), Math.round(5 * s * Math.abs(c)), lit ? W : H);
  if (w > 12) { const p = fontPixels(name, 'script', Math.max(5, Math.round(5 * s)), K); stamp(scr, p, cx, y + Math.round(h * 0.78), { centre: true, scale: Math.min(1, (w - 2) / p.w), shadow: false, outline: false }); }
}

// ---------- the sports on the Book's TVs, as backdrops ----------
// built when first wanted (a moment of play in each, from the sports' own broadcasts); a stadium stands in till then
const SPORTS = {}; let asked = false;
function wantSports() {
  if (asked) return; asked = true;
  const pick = (bc) => { const b = bc.beats.find((x) => x.t > bc.total * 0.22 && !['ad', 'desk', 'pre', 'card', 'talk', 'stats', 'final', 'walk', 'intro', 'rounddesk', 'roundstats'].includes(x.scene ?? x.kind) && !['ad', 'desk', 'pre', 'walk'].includes(x.kind)); return b ? b.t : bc.total * 0.3; };
  const odds = [{ p: 0.55 }, { p: 0.45 }];
  Promise.all([import('./globall.js'), import('../../sport/globall.js'), import('../../content/clubs.js')]).then(([C, G, L]) => { const bc = G.broadcast(G.script(11, odds)); SPORTS.globall = { ch: C.globallChannel(bc, { clubs: [0, 1], records: [[L.CLUBS[0].w, L.CLUBS[0].l], [L.CLUBS[1].w, L.CLUBS[1].l]], forms: [L.CLUBS[0].form, L.CLUBS[1].form] }), at: pick(bc) }; }).catch(() => {});
  const team = (chan, sport, content, list, key) => Promise.all([import(chan), import(sport), import(content)]).then(([C, G, L]) => { const T = L[list], bc = G.broadcast(G.script(5, odds.map((o, i) => ({ ...o, team: i })))); SPORTS[key] = { ch: C[`${key}Channel`](bc, { teams: [0, 1], records: [0, 1].map((i) => [T[i].w, T[i].l]), forms: [0, 1].map((i) => T[i].form) }), at: pick(bc) }; }).catch(() => {});
  team('./kickball.js', '../../sport/kickball.js', '../../content/teams.js', 'TEAMS', 'kickball');
  team('./dribblehoops.js', '../../sport/dribblehoops.js', '../../content/hoopteams.js', 'HOOPS', 'dribblehoops');
  Promise.all([import('./packing.js'), import('../../sport/packing.js')]).then(([C, P]) => { const a = D.PACKERS[3], b = D.rivalsOf(a)[0], bc = P.broadcast(P.script(9, odds)); SPORTS.packing = { ch: C.packingChannel(bc, { names: [a.name, b.name], animals: [a.animal, b.animal], records: [[3, 1], [2, 2]] }), at: pick(bc) + 6 }; }).catch(() => {});
}
// a moment of a sport at second u of the shot (a stadium under its lights until the sport is ready)
function sport(scr, key, u) {
  wantSports(); const s = SPORTS[key];
  if (s) { try { s.ch.draw(scr, s.at + u); return; } catch { SPORTS[key] = null; } }
  field(scr, 0, 0, SW - 1, SH - 1, (x, y) => (y < 50 ? 4.4 - (rnd(x * 3 + y * 7 + Math.floor(u * 8)) < 0.08 ? 3 : 0) : 3 - (y - 50) / 60));
  for (const lx of [24, 136]) { pool(scr, lx, 14, 18, 10, -2.5); scr.rect(lx - 6, 10, 13, 6, W); }
}

// ---------- the end card: the logo on its own ground, its line under it ----------
function endCard(scr, n, u, d, ground = 'rays') {
  const id = brandOfAd(n);
  if (ground === 'rays') { field(scr, 0, 0, SW - 1, SH - 1, (x, y) => 4.9 - 1.8 * Math.max(0, 1 - Math.hypot((x - 80) / 110, (y - 48) / 60))); rays(scr, 80, 46, 14, u * 0.35, -1); }
  else if (ground === 'stage') { sweep(scr, 80, 40, 2.6); scr.rect(0, 86, SW, SH - 86, K); glow(scr, 20, 86, 140, 96, (x, y) => -1.5 * (1 - (y - 86) / 10)); }
  else { field(scr, 0, 0, SW - 1, SH - 1, (x, y) => 5 - ((x + y * 2 + u * 40) % 40 < 20 ? 0.8 : 0)); }
  twinkles(scr, 7, 8, 6, 152, 80, u, n * 11);
  const L = logo(scr, id, 80, 45, 132, u, 0.1);
  const k = span(u, 0.7, 1.2), line = up(say(n, 'line')), p = fontPixels(line, 'display', 6, H);
  if (k > 0) { const cut = Math.round(p.w * k); stamp(scr, { w: cut, h: p.h, px: Uint8Array.from({ length: cut * p.h }, (_, i) => p.px[Math.floor(i / cut) * p.w + (i % cut)]) }, 80 - Math.round(p.w / 2), 84, { shadow: 1 }); }
  if (L) { scr.rect(80 - Math.round(64 * easeOut(span(u, 0.5, 0.9))), 80, Math.round(128 * easeOut(span(u, 0.5, 0.9))), 1, M); }
  const hk = span(u, d - 0.9, d - 0.5); if (hk > 0) { const p2 = fontPixels(up(t('title.hotel')), 'display', 5, M); stamp(scr, p2, 80, 107, { centre: true, shadow: false }); }
}

// ---------- the spots ----------
// each: a list of shots ({ d, draw(scr, u, k), cut }), adding up to AD_EACH seconds (the last one stretches to fit)
const SPOTS = [];
const spot = (n, shots) => { SPOTS[n] = shots; };

// 0 · The Lounge
spot(0, [
  { d: 1.8, draw(scr, u) { // the bar: three glasses slide in along it, the bottles lit behind
    bokeh(scr, u, 4, 4.4); for (let i = 0; i < 9; i++) { const x = 6 + i * 18, h = 14 + (i % 3) * 5; scr.rect(x, 58 - h, 7, h, S); scr.rect(x + 2, 58 - h - 5, 3, 6, S); scr.rect(x + 1, 58 - h + 3, 1, h - 6, M); }
    shelf(scr, 0, 58, SW); field(scr, 0, 80, SW - 1, SH - 1, (x, y) => 3.2 + (y - 80) / 30 - (Math.abs(x - 80) < 50 ? 0.6 : 0)); scr.rect(0, 80, SW, 1, H);
    const D3 = D.DRINKS; [['tall', 32, 2.6, D3[0]], ['goblet', 80, 2, D3[5]], ['coupe', 128, 1.6, D3[6]]].forEach(([kind, x, liq], i) => { const s = easeOut(span(u, i * 0.18, i * 0.18 + 0.6)), gx = x + (1 - s) * 140; if (s > 0) { const g = glass(scr, kind, gx, 98, 40, { liquid: liq, fill: 0.85, turn: u * 2 + i }); fizz(scr, gx, 96, g.ly, g.lw, u, 6, i); } });
    burst(scr, 124, 26, 30, 12, u, 0.9, say(0, 'c1'), { px: 9 });
  } },
  { d: 1.9, cut: 'whip', draw(scr, u) { // the pour: a tall one filling, ice dropping in
    sweep(scr, 70, 50, 2.4, 4.9); const fill = easeOut(span(u, 0.1, 1.5)) * 0.9, base = 112;
    const g = glass(scr, 'tall', 80, base, 92, { liquid: 2.6, fill, turn: u * 1.5 });
    if (u < 1.55) { const sx = 74 + Math.sin(u * 20) * 0.5; for (let y = 0; y < g.ly; y++) { const w = 3 + Math.round(Math.sin(y * 0.4 + u * 30)); scr.rect(Math.round(sx - w / 2), y, w, 1, y % 5 ? E : H); } scr.rect(Math.round(sx), 0, 1, Math.round(g.ly), W); for (let i = 0; i < 6; i++) sparkle(scr, sx + (rnd(i + Math.floor(u * 12)) - 0.5) * 16, g.ly - rnd(i * 3) * 5, 1); }
    fizz(scr, 80, base - 8, g.ly + 2, g.lw * 1.3, u, 16);
    [0.5, 0.85, 1.15].forEach((at, i) => { if (u < at) return; const drop = easeIn(span(u, at, at + 0.18)), y = lerp(-8, g.ly - 2 + i * 6, drop) + Math.sin(u * 5 + i) * (drop >= 1 ? 1 : 0); iceCube(scr, 66 + i * 9, Math.round(y), 8); if (u - at > 0.18 && u - at < 0.45) for (let j = 0; j < 5; j++) { const p = (u - at - 0.18) / 0.27; scr.set(70 + i * 9 + (j - 2) * 4 * p * 2, Math.round(g.ly - 9 * Math.sin(p * Math.PI) * (1 + j % 2)), W); } });
    words(scr, D.DRINKS[0].name.toUpperCase(), 'cocktail', 9, 128, 24, { shadow: 2 });
  } },
  { d: 2.2, cut: 'flash', draw(scr, u) { // over the top: the Paradise Special dressed piece by piece, each called out
    sweep(scr, 80, 40, 2.8); rays(scr, 80, 60, 10, u * 0.4, -0.6, 0, 0, SW - 1, 95);
    const g = glass(scr, 'coupe', 80, 116, 84, { liquid: 1.7, fill: 0.8, turn: u * 2.5, rim: u > 1.4 });
    fizz(scr, 80, Math.round(g.ly + 10), Math.round(g.ly + 2), g.lw * 1.4, u, 10);
    starfish(scr, 88, Math.round(g.ly + 8), 5, u * 0.5);
    const pop = (at) => backOut(span(u, at, at + 0.2));
    if (u > 0.2) umbrella(scr, 52, Math.round(g.top - 14), 16, pop(0.2));
    if (u > 0.7) { const s = pop(0.7); cherry(scr, 112, Math.round(g.top - 6 - 4 * s), Math.round(3 * s) + 1); cherry(scr, 120, Math.round(g.top - 2 - 3 * s), Math.round(3 * s)); }
    const call = (str, at, until, x, y, tx, ty) => { if (u < at || u > until) return; scr.line(x, y, tx, ty, W, 1); slam(scr, str, 'comic', 8, x, y - 4, u, at, { until }); };
    call(say(0, 'c2'), 0.25, 0.75, 30, 28, 48, 40); call(t('tv.ad.0.c5'), 0.75, 1.3, 130, 24, 116, 38); call(t('tv.ad.0.c6'), 1.4, 1.9, 120, 52, 106, Math.round(g.top)); call(t('tv.ad.0.c7'), 1.9, 2.2, 40, 96, 80, Math.round(g.ly + 8));
  } },
  { d: 1.6, cut: 'zoom', draw(scr, u) { // fire: the Royal Blend, alight, a sword through two cherries
    field(scr, 0, 0, SW - 1, SH - 1, (x, y) => 5.2 - Math.max(0, 1 - Math.hypot(x - 80, y - 40) / 60) * 2 - (rnd(x + y * 160 + Math.floor(u * 10)) < 0.015 ? 2 : 0));
    pool(scr, 80, 44, 46, 34, -1.4); const g = glass(scr, 'goblet', 80, 118, 76, { liquid: 2.6, fill: 0.88, turn: u * 3, rim: true });
    flame(scr, 80, Math.round(g.ly), g.lw * 1.7, 40, u); for (let i = 0; i < 8; i++) { const p = (u * 1.5 + rnd(i)) % 1; scr.set(Math.round(80 + (rnd(i * 3) - 0.5) * 30), Math.round(g.ly - 40 - p * 30), p < 0.5 ? W : H); }
    sword(scr, 104, Math.round(g.ly + 4), 40); cherry(scr, 112, Math.round(g.ly - 16), 3); cherry(scr, 115, Math.round(g.ly - 26), 3);
    slam(scr, say(0, 'c3'), 'comic', 12, 80, 14, u, 0.25); shake(scr, u, 0.25, 0.3, 3);
  } },
  { d: 1.5, cut: 'iris', draw(scr, u) { // the Diamond Drop, shining
    field(scr, 0, 0, SW - 1, SH - 1, () => 5); rays(scr, 80, 50, 18, -u * 0.8, -1.4); pool(scr, 80, 52, 50, 40, -1.2);
    const g = glass(scr, 'coupe', 80, 108, 70, { liquid: 0.6, fill: 0.8, turn: u * 4, glowing: true }); gem(scr, 78, Math.round(g.ly + 6), 4);
    twinkles(scr, 12, 30, 10, 130, 100, u, 9); words(scr, D.DRINKS[8].name, 'formal', 13, 80, 18, { c: W, shadow: 2 }); lowerThird(scr, say(0, 'c4'), u, 0.4, 1.5, 100);
  } },
  { d: 3.0, cut: 'flash', draw(scr, u, k) { endCard(scr, 0, u, 3, 'stage'); } },
]);

// 1 · The Diesmith
const POOL_Y = 92;
// molten metal: a dark crust turning over, bright where it cracks
const lava = (x, y, u) => { const n = Math.sin(x * 0.55 + u * 2.2) + Math.sin(y * 0.8 - u * 2.8 + x * 0.25) + Math.sin((x - y) * 0.33 + u * 3.4); return n > 1.1 ? 0.1 : n > 0.4 ? 1 : 2.1 + n * 0.25; };
// the foundry by the light of its pool: dark walls lit from below, chains, embers rising, the pool turning over
function foundry(scr, u, near = 1) {
  field(scr, 0, 0, SW - 1, SH - 1, (x, y) => 5.2 - 3.4 * Math.max(0, 1 - Math.hypot((x - 80) / 110, (y - POOL_Y) / 75)) - (Math.sin(u * 13) * 0.15));
  for (const cx of [26, 52, 112, 138]) for (let y = 0; y < 40 + (cx % 3) * 8; y += 3) { scr.rect(cx, y, 2, 2, K); scr.set(cx, y + 2, S); }
  const rx = 58 * near, ry = 13 * near;
  field(scr, 80 - rx, POOL_Y - ry, 80 + rx, POOL_Y + ry, (x, y) => { const d = ((x - 80) / rx) ** 2 + ((y - POOL_Y) / ry) ** 2; if (d > 1) return null; return d > 0.86 ? 2.6 : lava(x * 0.6, y * 1.6, u) + d * 0.6; });
  scr.ellipse(80, POOL_Y + ry + 2, rx + 4, 4, K); scr.rect(0, POOL_Y + ry + 4, SW, SH, K); glow(scr, 0, POOL_Y + ry + 4, SW - 1, SH - 1, (x, y) => -1.5 * Math.max(0, 1 - Math.abs(x - 80) / 90) * (1 - (y - POOL_Y - ry) / 20));
  for (let i = 0; i < 16; i++) { const p = (u * 0.5 + rnd(i)) % 1, x = 80 + (rnd(i * 5) - 0.5) * 110 + Math.sin(u * 3 + i) * 4, y = POOL_Y - p * 90; scr.set(Math.round(x), Math.round(y), p < 0.5 ? W : H); }
  ripple(scr, 30, POOL_Y - ry, u, 1, 0.5);
}
// the cast's two halves, gap apart either side of the middle: lit(side, x0) → each one's light; more(side, x0): what else is on it
function casts(scr, gap, lit, more = null) { for (const side of [-1, 1]) { const x0 = side < 0 ? 80 - gap - 70 : 80 + gap; scr.rect(x0, 26, 70, 70, K); field(scr, x0 + 1, 27, x0 + 68, 94, lit(side, x0)); more?.(side, x0); } }
spot(1, [
  { d: 2.0, draw(scr, u) { foundry(scr, u); slam(scr, say(1, 'c1'), 'engraved', 9, 80, 24, u, 0.5); letterbox(scr, 10); } },
  { d: 2.2, cut: 'whip', draw(scr, u) { // dice dropped in: a splash each, sinking, glowing as they go
    const cam = camera([0, 3.4, 12], [0, 1, 0], 1.05);
    ground(scr, cam, (x, z) => { const r = Math.hypot(x * 0.8, z * 1.3); return r > 8.6 ? 4.2 - Math.max(0, 1 - (r - 8.6) / 4) * 1.6 : r > 8 ? 2.6 : lava(x * 2.2, z * 3, u); }, (x, y) => 5.1 - Math.max(0, (y - 10) / 40) * 2.6);
    for (const cx of [20, 46, 118, 142]) for (let y = 0; y < 28; y += 3) { scr.rect(cx, y, 2, 2, K); scr.set(cx, y + 2, S); }
    const st = stage(cam), drops = [[-3, 0.15], [1.5, 0.55], [-0.5, 0.95], [3.4, 1.3]];
    drops.forEach(([x, at], i) => { const fall = u - at; if (fall < 0) return; const land = 0.38, y = fall < land ? 9 - (fall / land) ** 2 * 9 + 1 : 1 - (fall - land) * 1.4, heat = Math.max(0, Math.min(3, (fall - land) * 3)); if (y < -1.2) return;
      die3(st, [x, y, (i % 2) * 1.5 - 1], 0.9, rotM(fall * 3 + i, fall * 2, fall * 4 * (i % 2 ? 1 : -1)), toneAt(Math.max(0, 1.2 - heat)), { floor: 0, hot: Math.round(heat / 2) }); });
    const mask = st.draw(scr);
    drops.forEach(([x, at], i) => { const s = u - at - 0.38; if (s < 0 || s > 0.6) return; for (let j = 0; j < 12; j++) { const a = (j / 12) * Math.PI * 2, v = 2 + rnd(j + i) * 2, p = pt(cam, [x + Math.cos(a) * v * s * 1.6, Math.max(0, 6 * s - 14 * s * s) * (1 + rnd(j)), (i % 2) * 1.5 - 1 + Math.sin(a) * v * s]); if (p) scr.rect(Math.round(p[0]), Math.round(p[1]), 2, 2, j % 3 ? W : H); }
      for (let j = 0; j < 24; j++) { const a = (j / 24) * Math.PI * 2, p = pt(cam, [x + Math.cos(a) * s * 4, 0, (i % 2) * 1.5 - 1 + Math.sin(a) * s * 4]); if (p) scr.set(Math.round(p[0]), Math.round(p[1]), W); } });
    shimmer(scr, mask, u * 120 - 20, 4, 1); ripple(scr, 0, 50, u, 1, 0.4);
  } },
  { d: 1.8, cut: 'cut', draw(scr, u) { // the pour into the cast
    field(scr, 0, 0, SW - 1, SH - 1, (x, y) => 5 - 3.2 * Math.max(0, 1 - Math.hypot((x - 84) / 80, (y - 86) / 60)) - Math.max(0, 1 - Math.hypot((x - 60) / 40, (y - 28) / 20)) * 1.6);
    const tilt = easeOut(span(u, 0, 0.5)) * 0.7, lx = 54, ly = 30; // (the ladle)
    polyFill(scr, [[lx - 22, ly - 4], [lx + 14, ly - 4 - tilt * 14], [lx + 12, ly + 10 - tilt * 10], [lx - 18, ly + 12]], K); polyFill(scr, [[lx - 20, ly - 2], [lx + 12, ly - 2 - tilt * 14], [lx + 10, ly + 8 - tilt * 10], [lx - 16, ly + 10]], S); scr.rect(lx - 50, ly - 2, 30, 3, S);
    polyFill(scr, [[lx - 18, ly - 1], [lx + 11, ly - 1 - tilt * 14], [lx + 11, ly + 1 - tilt * 12], [lx - 18, ly + 2]], W);
    const sx = lx + 12, sy = ly - tilt * 12; if (u > 0.4 && u < 1.6) for (let y = Math.round(sy); y < 84; y++) { const w = 2 + Math.round(Math.abs(Math.sin(y * 0.5 + u * 20))), x = sx + (y - sy) * 0.18 + Math.sin(y * 0.3 + u * 15); scr.rect(Math.round(x - w / 2), y, w, 1, (y + Math.floor(u * 30)) % 4 ? W : H); }
    scr.rect(56, 84, 64, 36, K); scr.rect(58, 86, 60, 34, S); scr.rect(58, 86, 60, 1, M); for (let x = 60; x < 116; x += 8) scr.rect(x, 90, 1, 28, M); // (the cast)
    const lvl = span(u, 0.5, 1.6); scr.rect(70, 86, 36, 6, K); if (lvl > 0) { field(scr, 71, 91 - Math.round(lvl * 4), 104, 91, (x, y) => lava(x, y * 2, u) * 0.6); scr.rect(72, 91 - Math.round(lvl * 4), 32, 1, W); }
    pool(scr, 88, 86, 50, 24, -1.6); for (let i = 0; i < 10; i++) { const p = (u * 2 + rnd(i)) % 1; scr.set(Math.round(88 + (rnd(i * 3) - 0.5) * 40 * p), Math.round(84 - Math.sin(p * Math.PI) * 18), W); }
    lowerThird(scr, say(1, 'c3'), u, 0.3, 1.8, 100);
  } },
  { d: 1.2, cut: 'cut', draw(scr, u) { // the cast slammed shut
    field(scr, 0, 0, SW - 1, SH - 1, () => 4.7); const k = easeIn(span(u, 0, 0.3)), gap = Math.round((1 - k) * 70);
    casts(scr, gap, (side, x0) => (x, y) => 3.2 + (y - 27) / 50 + (side > 0 ? 0.5 : 0) - (Math.abs(x - 80) < 20 + gap ? 0.4 : 0), (side, x0) => { scr.rect(x0 + 1, 27, 68, 1, H);
      const fx = side < 0 ? x0 + 69 : x0; for (let y = 40; y < 82; y += 1) scr.set(fx, y, y % 2 ? W : H); for (let b = 0; b < 4; b++) scr.disc(x0 + 10 + (b % 2) * 50, 34 + Math.floor(b / 2) * 52, 2, M); });
    if (u > 0.3) { for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, l = 10 + rnd(i) * 30, p = span(u, 0.3, 0.7); if (p < 1) scr.line(80 + Math.cos(a) * l * p, 60 + Math.sin(a) * l * p, 80 + Math.cos(a) * (l * p + 6), 60 + Math.sin(a) * (l * p + 6), W, 1); } if (u < 0.4) glow(scr, 0, 0, SW - 1, SH - 1, () => -4); }
    slam(scr, say(1, 'c2'), 'comic', 16, 80, 104, u, 0.3); shake(scr, u, 0.3, 0.5, 5);
  } },
  { d: 2.0, cut: 'cut', draw(scr, u) { // it opens: the super die, spinning faster and faster
    field(scr, 0, 0, SW - 1, SH - 1, () => 5); const open = easeOut(span(u, 0, 0.5)), gap = Math.round(open * 56);
    rays(scr, 80, 60, 16, u * (1 + u * 2), -2.2, 80 - gap, 0, 80 + gap, SH - 1); pool(scr, 80, 60, 20 + gap, 50, -2.2);
    casts(scr, gap, (side, x0) => (x, y) => 3.4 + (y - 27) / 60 - (side < 0 ? (x - x0) / 60 : (x0 + 70 - x) / 60) * 1.8);
    const cam = camera([0, 0.5, 9], [0, 0, 0], 1.0), st = stage(cam), spin = 1.2 * u + 7 * u ** 3, rise = easeOut(span(u, 0.2, 1.2));
    die3(st, [0, -2 + rise * 2.2, 0], 1.3 + rise * 0.5, rotM(0.5 + spin * 0.4, spin, 0.3), W, { hot: 1 });
    const mask = st.draw(scr); shimmer(scr, mask, (u * 200) % 220 - 40, 5, 2);
    for (let i = 0; i < 3; i++) { const r = ((u * 1.5 + i / 3) % 1) * 60; for (let a = 0; a < 40; a++) { const th = (a / 40) * Math.PI * 2; scr.set(Math.round(80 + Math.cos(th) * r), Math.round(56 + Math.sin(th) * r * 0.4), r < 30 ? W : H); } }
    if (u > 1.1) for (let i = 0; i < 20; i++) { const a = rnd(i) * Math.PI * 2, l = 30 + rnd(i * 3) * 40; scr.line(80 + Math.cos(a) * l, 56 + Math.sin(a) * l * 0.7, 80 + Math.cos(a) * (l + 8 + u * 6), 56 + Math.sin(a) * (l + 8 + u * 6) * 0.7, H, 1); }
    slam(scr, say(1, 'c4'), 'comic', 11, 80, 106, u, 0.9); if (u > 1.85) glow(scr, 0, 0, SW - 1, SH - 1, () => -(u - 1.85) * 30);
  } },
  { d: 2.8, cut: 'flash', draw(scr, u) { foundry(scr, u * 0.5, 0.8); glow(scr, 0, 0, SW - 1, SH - 1, () => 1.2); logo(scr, 'smith', 80, 44, 132, u, 0.1); const p = fontPixels(up(say(1, 'line')), 'display', 6, H); if (u > 0.7) stamp(scr, p, 80, 84, { centre: true, shadow: 1 }); } },
]);

// 2 · Chip Exchange
const STACKS = [[-7, -6, 30, 0], [-3.2, -2, 22, 1], [3, -4, 36, 2], [7.5, -9, 26, 3], [-9, -13, 34, 4], [1, -12, 40, 5], [10, -1, 18, 0], [-5, 3, 14, 2]];
spot(2, [
  { d: 2.0, draw(scr, u) { // through the towers, looking up
    bokeh(scr, u, 21, 4.8); const z = 14 - easeIo(u / 2) * 8, cam = camera([Math.sin(u) * 1.5, 1.2, z], [0, 5.5, z - 14], 1.15), st = stage(cam);
    ground(scr, cam, felt(0, -4, 14));
    for (const [x, zz, n, c] of STACKS) for (let i = 0; i < n; i++) chip(st, [x, 0.17 + i * 0.36, zz], rotM(0, (i * 0.7 + x) % 1, 0), c);
    const mask = st.draw(scr); shimmer(scr, mask, (u * 150) % 200 - 20, 4, 1); vignette(scr);
    slam(scr, say(2, 'c1'), 'marquee', 11, 80, 20, u, 0.8);
  } },
  { d: 1.8, cut: 'whip', draw(scr, u) { // close on a stack's edge, up to its top
    const y = 1 + easeIo(span(u, 0, 1.6)) * 7, cam = camera([4.2, y, 4.2], [0, y + 0.6, 0], 0.9), st = stage(cam);
    bokeh(scr, u, 3, 4.9); for (let i = 0; i < 24; i++) chip(st, [0, 0.17 + i * 0.36, 0], rotM(0, i * 0.4, 0), i % 6 === 5 ? 1 : 0); chip(st, [3, 0.17, -4], rotM(0, 0, 0), 2);
    const mask = st.draw(scr); shimmer(scr, mask, (u * 160) % 200 - 30, 6, 1); twinkles(scr, 5, 20, 10, 140, 100, u, 2);
  } },
  { d: 2.4, cut: 'flash', draw(scr, u) { // raining chips: each falls turning and lands flat on a stack, the stacks climbing
    const cam = camera([0, 10, 15], [0, 3.2, 0], 1.1), st = stage(cam), base = [[-5, 0, 6, 0], [0, -2, 9, 2], [5, 0, 5, 1]], rain = 34;
    sweep(scr, 80, 30, 1.8, 4.9); ground(scr, cam, felt(0, 0, 12));
    const h = base.map(([, , n]) => n), land = (j) => 0.15 + j * 0.06;
    for (let j = 0; j < rain; j++) if (u >= land(j)) h[j % 3]++;
    base.forEach(([x, z, , c], s) => { for (let i = 0; i < h[s]; i++) chip(st, [x, 0.17 + i * 0.36, z], rotM(0, i * 0.9, 0), (c + Math.floor(i / 3)) % 6); });
    for (let j = 0; j < rain; j++) { const left = land(j) - u; if (left < 0 || left > 1.2) continue; const s = j % 3, [x, z] = base[s], hh = base[s][2] + Math.floor(j / 3) + 0.17 + 0.36 * 0; const y = hh * 0.36 + 0.17 + 30 * left * left; chip(st, [x + (rnd(j) - 0.5) * left * 4, y, z + (rnd(j + 1) - 0.5) * left * 3], rotM(left * 9 * (j % 2 ? 1 : -1), left * 4, left * 7), (j * 5) % 6); }
    const mask = st.draw(scr); shimmer(scr, mask, (u * 140) % 220 - 30, 5, 1);
    for (let j = 0; j < rain; j++) { const since = u - land(j); if (since < 0 || since > 0.4) continue; const s = j % 3, p = pt(cam, [base[s][0], (base[s][2] + Math.floor(j / 3) + 1) * 0.36 + 0.5 + since * 3, base[s][1]]); if (p) words(scr, `+${D.CHIP_TIERS[1 + (j % 4)]?.price ?? 5}¢`.replace('¢', ''), 'comic', 6, p[0], p[1] - 4, { shadow: 1 }); }
    lowerThird(scr, say(2, 'c2'), u, 0.5, 2.4, 100);
  } },
  { d: 1.6, cut: 'zoom', draw(scr, u) { // one chip spinning down on its edge, wobbling, falling flat
    const cam = camera([0, 3.2, 7], [0, 1, 0], 0.95), st = stage(cam); bokeh(scr, u, 8, 4.7); ground(scr, cam, felt(0, 0, 6));
    const lean = Math.PI / 2 - easeIn(span(u, 0, 1.4)) * (Math.PI / 2 - 0.02), yaw = u * (14 - u * 6);
    const m = mulM(rotM(0, yaw, 0), rotM(0, 0, lean)); chip(st, [0, 0.2 + Math.sin(lean) * 1.55, 0], m, 0);
    const mask = st.draw(scr); shimmer(scr, mask, (u * 180) % 200 - 30, 4, 2); if (u > 1.4 && u < 1.6) shake(scr, u, 1.4, 0.2, 2);
  } },
  { d: 1.4, cut: 'slide', draw(scr, u) { // the tiers' board: each tier turning over to its price
    field(scr, 0, 0, SW - 1, SH - 1, (x, y) => 4.6 - ((x + y) % 6 === 0 ? 0.6 : 0)); const tiers = D.CHIP_TIERS.slice(1);
    tiers.forEach((tr, i) => { const y = 12 + i * 19, flip = span(u, 0.1 + i * 0.12, 0.3 + i * 0.12); scr.rect(10, y, 140, 15, K); scr.rect(11, y + 1, 138, 13, S); scr.rect(11, y + 7, 138, 1, K);
      if (flip > 0.5) { words(scr, up(tr.name), 'board', 8, 60, y + 7, { c: W, shadow: false }); words(scr, `${tr.price}¢`, 'board', 8, 126, y + 7, { c: H, shadow: false }); } else scr.rect(12, y + 2 + Math.round(flip * 10), 136, 2, M);
      coin2(scr, 20, y + 7, 5, u * 6 + i); });
  } },
  { d: 2.8, cut: 'flash', draw(scr, u) { endCard(scr, 2, u, 2.8, 'rays'); } },
]);

// 3 · Trick Trader
const TRICK_NAMES = () => Object.values(D.TRICKS).map((x) => x.name).filter(Boolean);
spot(3, [
  { d: 1.8, draw(scr, u) { // the pack, turning under the light
    sweep(scr, 80, 46, 2.6, 5); pool(scr, 80, 110, 50, 8, -1.2); const P = D.PACKS[4];
    const mask = pack(scr, 80, 56, 1.7, P.name, P.q, u, Math.sin(u * 1.6) * 0.9); shimmer(scr, mask, (u * 120) % 200 - 40, 8, 2); twinkles(scr, 8, 20, 10, 140, 100, u, 5);
    slam(scr, say(3, 'c1'), 'comic', 11, 80, 106, u, 1.1);
  } },
  { d: 1.6, cut: 'zoom', draw(scr, u) { // torn open: the strip off, the light out
    sweep(scr, 80, 30, 2, 5); const tear = easeOut(span(u, 0.15, 0.7)), P = D.PACKS[4];
    if (tear > 0.3) rays(scr, 80, 16, 12, u, -1.8, 20, 0, 140, 60);
    const mask = pack(scr, 80, 70, 2.2, P.name, P.q, u, 0, tear); shimmer(scr, mask, (u * 150) % 220 - 40, 8, 2);
    if (u > 0.7) { const f = u - 0.7; polyFill(scr, [[40 + f * 60, 20 - f * 60], [100 + f * 60, 14 - f * 70], [100 + f * 60, 18 - f * 70], [40 + f * 60, 24 - f * 60]], H); }
    if (tear > 0.3) pool(scr, 80, 22, 40, 14, -2);
    for (let i = 0; i < 10; i++) { const p = span(u, 0.5 + rnd(i) * 0.3, 1.5); if (p > 0 && p < 1) sparkle(scr, 80 + (rnd(i * 3) - 0.5) * 80 * p, 22 - p * 30, 2); }
  } },
  { d: 2.4, cut: 'cut', draw(scr, u) { // the tricks fly out, one after another, at the camera
    field(scr, 0, 0, SW - 1, SH - 1, (x, y) => 5 - 2.4 * Math.max(0, 1 - Math.hypot(x - 80, y - 100) / 90)); rays(scr, 80, 110, 16, u * 0.5, -0.8);
    const names = TRICK_NAMES(); for (let i = 5; i >= 0; i--) { const p = span(u, i * 0.28, i * 0.28 + 0.9); if (p <= 0) continue; const e = easeOut(p), side = i % 2 ? 1 : -1;
      card(scr, 80 + side * (10 + i * 8) * e, lerp(110, 50 - (i % 3) * 8, e), 0.6 + e * 1.1, names[(i * 7) % names.length], (1 - e) * 3); }
    twinkles(scr, 10, 10, 10, 150, 110, u, 13);
  } },
  { d: 1.6, cut: 'flash', draw(scr, u) { // the rare pull: one card turned over, shining
    field(scr, 0, 0, SW - 1, SH - 1, () => 5); rays(scr, 80, 56, 20, u * 0.9, -2); const flip = Math.PI * (1 - easeOut(span(u, 0.1, 0.6)));
    pool(scr, 80, 56, 60, 50, -1.4); card(scr, 80, 56, 2.6, TRICK_NAMES()[2], flip, true); twinkles(scr, 14, 20, 10, 140, 100, u, 7);
    burst(scr, 124, 26, 26, 12, u, 0.6, say(3, 'c2'), { px: 11 });
  } },
  { d: 1.6, cut: 'whip', draw(scr, u) { // the fan
    sweep(scr, 80, 80, 2.4, 4.9); const names = TRICK_NAMES();
    for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.28 * easeOut(span(u, 0, 0.5)), x = 80 + Math.sin(a) * 50, y = 74 - Math.cos(a) * 18; card(scr, Math.round(x), Math.round(y), 1.3, names[(i * 11 + 3) % names.length]); }
    lowerThird(scr, say(3, 'c3'), u, 0.3, 1.6, 100);
  } },
  { d: 3.0, cut: 'flash', draw(scr, u) { endCard(scr, 3, u, 3, 'stripes'); } },
]);

// 4 · Dice Shop
spot(4, [
  { d: 1.8, draw(scr, u) { // one die tumbling down the felt, the camera running with it
    const o = { xs: -10, zs: 0, xt: 6, zt: 0, h0: 5, t0: 0, nx: 3, nz: 2, yaw: 0.6, spin: 5 }, [p, m] = thrown(u, o);
    const cam = camera([p[0] - 3, 3, 8], [p[0] + 1, 1, 0], 1.0), st = stage(cam); ground(scr, cam, felt(p[0], 0, 7), () => 4.8);
    { const s = pt(cam, [p[0], 0, p[2]]); if (s) scr.toneEllipse(Math.round(s[0]), Math.round(s[1]), 12, 3, 1); }
    die3(st, p, 1, m, W); const mask = st.draw(scr); shimmer(scr, mask, (u * 130) % 220 - 40, 4, 1); vignette(scr);
  } },
  { d: 2.6, cut: 'whip', draw(scr, u) { // the pour: dozens at once
    const cam = camera([0, 13, 13], [0, 0, -1.5], 1.05), st = stage(cam), dice = pourOf(40, 7); ground(scr, cam, felt(0, 0, 14));
    for (const o of dice) { const [p, m] = thrown(u, o); die3(st, p, 0.8, m, o.body); }
    const mask = st.draw(scr); shimmer(scr, mask, (u * 120) % 220 - 40, 4, 1); slam(scr, say(4, 'c1'), 'comic', 12, 80, 16, u, 0.5); shake(scr, u, 0.15, 0.8, 2);
  } },
  { d: 1.6, cut: 'cut', draw(scr, u) { // from above: every one of them a six
    const h = 19 - easeOut(span(u, 0, 1.6)) * 5, cam = camera([0, h, 0.01], [0, 0, -1], 1.0), st = stage(cam), dice = pourOf(40, 7);
    ground(scr, cam, felt(0, 0, 16)); for (const o of dice) { const [p, m] = thrown(9, o); die3(st, p, 0.8, m, o.body); }
    st.draw(scr); burst(scr, 80, 60, 28, 12, u, 0.35, say(4, 'c2'), { px: 11 });
  } },
  { d: 1.6, cut: 'slide', draw(scr, u) { // the shelves: a die of every material, lit as the light passes
    field(scr, 0, 0, SW - 1, SH - 1, (x) => 4.5 + ((x - 6) % 37 < 2 ? 0.6 : 0)); const mats = Object.values(D.MATERIALS).map((m) => m.name);
    const cam = camera([0, 0, 14], [0, 0, 0], 1.0), st = stage(cam), rows = [2.1, -2.9], tones = [W, H, E, M, S, W, H, W];
    for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { const k = r * 4 + i; die3(st, [-6.3 + i * 4.2, rows[r], 0], 0.85, rotM(0.45, u * 1.4 + k, 0.15), tones[k]); }
    const mask = st.draw(scr); shimmer(scr, mask, (u * 160) % 200 - 30, 6, 2);
    rows.forEach((ry, r) => { const y = Math.round(pt(cam, [0, ry - 1.25, 0])[1]); shelf(scr, 4, y, 152); for (let i = 0; i < 4; i++) words(scr, up(mats[r * 4 + i] || ''), 'display', 4, Math.round(pt(cam, [-6.3 + i * 4.2, 0, 0])[0]), y + 6, { c: H, shadow: false }); });
    glow(scr, 0, 0, SW - 1, SH - 1, (x) => (Math.abs(x - u * 110) < 18 ? -1 : 0)); lowerThird(scr, say(4, 'c4'), u, 0.4, 1.6, 104);
  } },
  { d: 1.4, cut: 'zoom', draw(scr, u) { // two at the camera: boxcars
    const cam = camera([0, 3, 9], [0, 0.8, 0], 1.0), st = stage(cam); ground(scr, cam, felt(0, 0, 8), () => 4.9);
    [[-1.4, 0], [1.4, 1]].forEach(([x, i]) => { const [p, m] = thrown(u, { xs: x * 2, zs: -12, xt: x, zt: 2, h0: 3, t0: i * 0.08, nx: 2, nz: 1, yaw: 0.3 - i * 0.6, spin: 3 }); die3(st, p, 1, m, W); });
    st.draw(scr); slam(scr, say(4, 'c3'), 'comic', 14, 80, 22, u, 0.85); shake(scr, u, 0.85, 0.3, 3);
  } },
  { d: 3.0, cut: 'flash', draw(scr, u) { endCard(scr, 4, u, 3, 'rays'); } },
]);

// 5 · Coat Check
const JACKET_TONES = () => Object.values(D.JACKETS).map((j) => toneOf(j.color));
spot(5, [
  { d: 2.2, draw(scr, u) { // the coats going round on the line
    sweep(scr, 80, 30, 2, 4.8); scr.rect(0, 22, SW, 2, M); scr.rect(0, 22, SW, 1, H); const tones = JACKET_TONES(), n = 10;
    const at = (i) => { const a = (i / n) * Math.PI * 2 + u * 0.9; return [80 + Math.sin(a) * 90, Math.cos(a)]; };
    [...Array(n).keys()].sort((a, b) => at(a)[1] - at(b)[1]).forEach((i) => { const [x, d] = at(i); if (d < -0.2) return; jacket(scr, x, 26, 0.9 + d * 0.5, tones[i % tones.length], Math.sin(u * 3 + i) * 0.05); });
    scr.rect(0, 92, SW, 28, K); scr.rect(0, 92, SW, 2, H); glow(scr, 0, 94, SW - 1, SH - 1, () => -0.6); slam(scr, say(5, 'c3'), 'deco', 9, 80, 104, u, 0.6);
  } },
  { d: 1.6, cut: 'whip', draw(scr, u) { // the claim ticket, swung in
    field(scr, 0, 0, SW - 1, SH - 1, (x, y) => 4.6 - ((x * 2 + y) % 16 < 2 ? 0.5 : 0)); pool(scr, 80, 56, 70, 50, -1.4);
    const sw = Math.sin(u * 5) * 0.12 * (1 - span(u, 0, 1.4)), cx = 80, cy = 58, w = 70, hgt = 44;
    const P = [[-w / 2, -hgt / 2], [w / 2, -hgt / 2], [w / 2, hgt / 2], [-w / 2, hgt / 2]].map(([x, y]) => [cx + x * Math.cos(sw) - y * Math.sin(sw), cy + x * Math.sin(sw) + y * Math.cos(sw)]);
    polyFill(scr, P.map(([x, y]) => [cx + (x - cx) * 1.05, cy + (y - cy) * 1.06 + 2]), K); polyFill(scr, P, H); polyFill(scr, P.map(([x, y]) => [cx + (x - cx) * 0.86, cy + (y - cy) * 0.8]), W);
    scr.disc(Math.round(P[0][0] + 8), Math.round(P[0][1] + 8), 3, K); words(scr, say(5, 'c1'), 'deco', 7, cx, cy - 12, { c: S, shadow: false, outline: false });
    const no = String(Math.min(999, Math.floor(u * 400))).padStart(3, '0'); words(scr, `${no}`, 'board', 16, cx, cy + 6, { c: K, shadow: false, outline: false });
  } },
  { d: 1.8, cut: 'cut', draw(scr, u) { // the bell on the counter
    field(scr, 0, 0, SW - 1, SH - 1, (x, y) => (y > 78 ? 3.2 + (y - 78) / 30 : 4.6)); scr.rect(0, 78, SW, 1, H);
    const hit = span(u, 0.3, 0.32), sq = u > 0.3 && u < 0.45 ? 2 : 0; scr.ellipse(80, 76, 26, 4, K); scr.ellipse(80, 75, 24, 3, M);
    for (let y = 0; y < 22 - sq; y++) { const hw = Math.round(20 * Math.sqrt(1 - ((22 - y) / 22) ** 2)); scr.rect(80 - hw, 74 - y, hw * 2 + 1, 1, y > 16 ? W : H); scr.set(80 - hw - 1, 74 - y, K); scr.set(80 + hw + 1, 74 - y, K); }
    scr.rect(78, 50 + sq, 5, 4, K); scr.rect(79, 50 + sq, 3, 3, W); glow(scr, 60, 52, 75, 74, () => -1);
    if (hit > 0 && u < 1) for (let i = 0; i < 3; i++) { const r = (u - 0.3) * 60 + i * 8; for (let a = -5; a <= 5; a++) { const th = -Math.PI / 2 + a * 0.15; scr.set(Math.round(80 + Math.cos(th) * r), Math.round(56 + Math.sin(th) * r * 0.7), H); } }
    slam(scr, say(5, 'c2'), 'comic', 14, 120, 30, u, 0.32); shake(scr, u, 0.3, 0.2, 2);
  } },
  { d: 1.8, cut: 'slide', draw(scr, u) { // handed back across the counter
    sweep(scr, 80, 40, 2.2, 4.8); scr.rect(0, 90, SW, 30, S); scr.rect(0, 90, SW, 2, H); const x = lerp(-30, 80, easeOut(span(u, 0, 0.8)));
    jacket(scr, x, 30, 1.8, JACKET_TONES()[5], Math.sin(u * 5) * 0.08 * (1 - span(u, 0.6, 1.6)), 1); twinkles(scr, 5, 40, 20, 120, 80, u, 3);
    slam(scr, say(5, 'c4'), 'deco', 9, 80, 104, u, 0.9);
  } },
  { d: 1.6, cut: 'flash', draw(scr, u) { // the rail of everything held, the last one swinging
    field(scr, 0, 0, SW - 1, SH - 1, () => 4.6); scr.rect(0, 18, SW, 2, H); const tones = JACKET_TONES();
    for (let i = 0; i < 8; i++) jacket(scr, 12 + i * 19, 22, 0.75, tones[(i + 3) % tones.length], i === 7 ? Math.sin(u * 6) * 0.2 * (1 - u / 1.6) : 0);
    for (let i = 0; i < 8; i++) { scr.rect(8 + i * 19, 52, 9, 6, W); scr.rect(8 + i * 19, 52, 9, 1, H); words(scr, String(40 + i), 'board', 4, 12 + i * 19, 55, { c: K, shadow: false, outline: false }); }
    lowerThird(scr, up(say(5, 'line')), u, 0.2, 1.6, 90);
  } },
  { d: 2.8, cut: 'flash', draw(scr, u) { endCard(scr, 5, u, 2.8, 'stage'); } },
]);

// 6 · Gift Shop
spot(6, [
  { d: 2.4, draw(scr, u) { // down the jacket rack
    sweep(scr, 110, 30, 2, 4.8); const tones = JACKET_TONES(), names = Object.values(D.JACKETS).map((j) => j.name), off = u * 1.6;
    for (let i = 13; i >= 0; i--) { const d = i - off; if (d < -0.6) continue; const s = 1.9 / (1 + d * 0.45), x = 20 + 150 * (1 - 1 / (1 + d * 0.32)); scr.rect(Math.round(x) - 3, Math.round(30 - 14 * s), 8, 1, M); jacket(scr, x, 30 - 12 * s, s, tones[i % tones.length], Math.sin(u * 4 + i) * 0.03);
      if (s > 1.2) { const tx = Math.round(x + 10 * s), ty = Math.round(30 + 6 * s); scr.rect(tx, ty, 14, 8, W); scr.rect(tx, ty, 14, 1, H); words(scr, `${D.JACKETS[Object.keys(D.JACKETS)[i % names.length]].price}`, 'board', 4, tx + 7, ty + 4, { c: K, shadow: false, outline: false }); } }
    slam(scr, say(6, 'c1'), 'hand', 14, 52, 98, u, 0.9);
  } },
  { d: 2.0, cut: 'whip', draw(scr, u) { // the wallet wall: lights coming up cubby by cubby
    field(scr, 0, 0, SW - 1, SH - 1, () => 4.6); const W8 = Object.values(D.WALLETS);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const i = r * 4 + c, x = 10 + c * 36, y = 8 + r * 34, on = u > 0.12 + i * 0.12; scr.rect(x, y, 32, 30, K); field(scr, x + 1, y + 1, x + 30, y + 28, (px, py) => (on ? 3.2 - Math.max(0, 1 - Math.hypot(px - x - 16, py - y - 6) / 18) * 2 : 4.4));
      wallet(scr, x + 16, y + 17, 0.8, toneOf(W8[i % W8.length].color), 0, i % 3); }
    lowerThird(scr, say(6, 'c2'), u, 0.8, 2.0, 104);
  } },
  { d: 1.6, cut: 'zoom', draw(scr, u) { // one jacket turning on its stand, its name called
    sweep(scr, 80, 50, 2.6); const J = Object.values(D.JACKETS), i = 3 + Math.floor(u / 0.55) % 4, turn = Math.cos(u * 5.7);
    pool(scr, 80, 110, 40, 6, 1); jacket(scr, 80, 22, 2.6 * (0.55 + 0.45 * Math.abs(turn)), toneOf(J[i].color)); scr.rect(79, 100, 3, 20, M);
    slam(scr, up(J[i].name), 'varsity', 10, 80, 108, u, (i - 3) * 0.55, { until: (i - 2) * 0.55 });
  } },
  { d: 1.4, cut: 'cut', draw(scr, u) { // a wallet opening, its cards fanning, coins tumbling out
    sweep(scr, 80, 60, 2.2); wallet(scr, 80, 74, 2.2, toneOf(D.WALLETS.fine_leather?.color ?? '#4a2412'), easeOut(span(u, 0.15, 0.6)), 1);
    const mask = new Uint8Array(SW * SH); for (let i = 0; i < 6; i++) { const p = span(u, 0.5 + i * 0.08, 1.4); if (p > 0) coin2(scr, 36 + i * 18, Math.round(lerp(70, 108, easeIn(p))), 7, u * 8 + i, mask); } shimmer(scr, mask, (u * 150) % 200 - 20, 4);
    slam(scr, say(6, 'c3'), 'hand', 12, 80, 18, u, 0.4);
  } },
  { d: 1.6, cut: 'slide', draw(scr, u) { // the way out, through the shop
    const open = easeIo(span(u, 0.3, 1.2)); field(scr, 0, 0, SW - 1, SH - 1, (x, y) => 4.4 + y / 120);
    field(scr, 50, 22, 110, 110, (x, y) => 0.6 + (y - 22) / 90); for (let i = 0; i < 5; i++) jacket(scr, 58 + i * 11, 40, 0.5, JACKET_TONES()[i]);
    const dw = Math.round(60 * (1 - open)); scr.rect(50, 22, dw, 88, S); scr.rect(50, 22, dw, 1, M); if (dw > 6) scr.disc(50 + dw - 5, 66, 2, H); scr.rect(48, 20, 64, 2, K); scr.rect(48, 22, 2, 88, K); scr.rect(110, 22, 2, 88, K);
    const ex = fontPixels(up(t('floor.exit.name')), 'display', 7, W); scr.rect(64, 6, 32, 12, K); if (Math.floor(u * 6) % 4) stamp(scr, ex, 80, 12, { centre: true, shadow: false }); pool(scr, 80, 12, 30, 10, -1);
    lowerThird(scr, say(6, 'c4'), u, 0.6, 1.6, 100);
  } },
  { d: 3.0, cut: 'flash', draw(scr, u) { endCard(scr, 6, u, 3, 'stripes'); } },
]);

// 7 · Dodgy Corner
function rain(scr, u, n = 50) { for (let i = 0; i < n; i++) { const x = (rnd(i) * 200 + u * 60) % 200 - 20, y = (rnd(i * 3) * 140 + u * 220) % 140 - 10; scr.line(x, y, x - 2, y + 5, i % 3 ? M : H, 1); } }
function alley(scr, u) { field(scr, 0, 0, SW - 1, SH - 1, (x, y) => (y < 70 ? 4.7 - ((x % 22) < 1 || (y % 9) < 1 ? -0.3 : 0) : 3.9 + (y - 70) / 60 - ((x + Math.floor(u * 2)) % 30 < 2 ? 0.6 : 0))); pool(scr, 120, 20, 30, 50, -1.6); scr.rect(118, 0, 3, 60, K); scr.rect(112, 4, 15, 4, H); }
spot(7, [
  { d: 2.2, draw(scr, u) { alley(scr, u); rain(scr, u); glow(scr, 0, 0, SW - 1, SH - 1, (x, y) => (Math.floor((y + x * 0.3) / 5) % 2 ? 0.8 : 0)); slam(scr, say(7, 'c1'), 'club', 12, 60, 34, u, 0.8); letterbox(scr, 12); } },
  { d: 2.2, cut: 'fade', draw(scr, u) { // a torch finds things on the ground
    field(scr, 0, 0, SW - 1, SH - 1, (x, y) => 5 - ((x * 3 + y * 7) % 23 === 0 ? 0.7 : 0)); const bx = 20 + Math.sin(u * 1.6) * 60 + u * 30, by = 72 + Math.cos(u * 2) * 10;
    const things = [[42, 70, 'card'], [86, 84, 'ticket'], [118, 66, 'bone'], [70, 94, 'chip']];
    for (const [x, y, k] of things) { if (Math.hypot(x - bx, y - by) > 34) continue; if (k === 'card') card(scr, x, y, 0.6, '', 0.2); else if (k === 'ticket') { scr.rect(x - 9, y - 5, 18, 10, K); scr.rect(x - 8, y - 4, 16, 8, H); scr.rect(x - 8, y - 1, 16, 1, M); } else if (k === 'bone') { const cam = camera([0, 3, 6], [0, 0, 0], 1), st = stage(cam); die3(st, [(x - 80) / 13, 0.5, (y - 70) / 13], 0.6, rotM(0.4, 0.8, 0.2), H); st.draw(scr); } else coin2(scr, x, y, 4, 0.3); }
    glow(scr, 0, 0, SW - 1, SH - 1, (x, y) => { const d = Math.hypot((x - bx) / 36, (y - by) / 24); return d < 1 ? -2.2 * (1 - d * d) : 0.6; }); rain(scr, u, 20);
  } },
  { d: 1.6, cut: 'iris', draw(scr, u) { // through the glass: a closer look
    field(scr, 0, 0, SW - 1, SH - 1, () => 4.6); card(scr, 70, 64, 1.2, TRICK_NAMES()[9], 0.15);
    const lx = 70 + Math.sin(u * 2) * 10, ly = 56; glow(scr, lx - 26, ly - 26, lx + 26, ly + 26, (x, y) => (Math.hypot(x - lx, y - ly) < 24 ? -1 : 0)); inset(scr, (sub) => { field(sub, 0, 0, SW - 1, SH - 1, () => 3); card(sub, 80, 60, 3.4, TRICK_NAMES()[9], 0.1); }, Math.round(lx - 16), ly - 12, 32);
    for (let a = 0; a < 80; a++) { const th = (a / 80) * Math.PI * 2; scr.set(Math.round(lx + Math.cos(th) * 25), Math.round(ly + Math.sin(th) * 25), a % 10 < 5 ? W : H); scr.set(Math.round(lx + Math.cos(th) * 26), Math.round(ly + Math.sin(th) * 26), K); }
    scr.line(lx + 18, ly + 18, lx + 34, ly + 34, S, 4); scr.line(lx + 18, ly + 18, lx + 34, ly + 34, M, 2);
  } },
  { d: 1.6, cut: 'glitch', draw(scr, u) { // snapped: each find a photo in the flash
    const i = Math.min(2, Math.floor(u / 0.53)), into = u - i * 0.53; field(scr, 0, 0, SW - 1, SH - 1, () => 4.8);
    scr.rect(30, 16, 100, 80, W); field(scr, 34, 20, 125, 82, (x, y) => 3.8 - Math.max(0, 1 - Math.hypot(x - 80, y - 50) / 50) * 1.5);
    if (i === 0) card(scr, 80, 52, 1.2, TRICK_NAMES()[4], 0.2); else if (i === 1) { scr.rect(60, 42, 40, 20, H); scr.rect(60, 51, 40, 1, M); words(scr, t('tuner.book').toUpperCase(), 'board', 5, 80, 52, { c: K, shadow: false, outline: false }); } else coin2(scr, 80, 52, 14, 0.4);
    if (into < 0.08) glow(scr, 0, 0, SW - 1, SH - 1, () => -4);
    slam(scr, say(7, 'c2'), 'club', 10, 80, 106, u, 1.0);
  } },
  { d: 1.4, cut: 'cut', draw(scr, u) { alley(scr, u); rain(scr, u); words(scr, up(say(7, 'c3')), 'board', 8, 80, 50, { c: H }); vignette(scr, 2.4); } },
  { d: 3.0, cut: 'fade', draw(scr, u) { endCard(scr, 7, u, 3, 'stripes'); rain(scr, u, 25); } },
]);

// 8 · Royal Paradise (the hotel)
function sea(scr, u, sunY = 52) {
  field(scr, 0, 0, SW - 1, 59, (x, y) => 4.4 - (y / 60) * 2.8 + Math.max(0, 1 - Math.hypot(x - 80, y - sunY) / 60) * -1.5);
  scr.disc(80, sunY, 14, W); for (let y = sunY - 6; y < sunY + 15; y += 3) scr.rect(60, y, 40, 1, H);
  field(scr, 0, 60, SW - 1, SH - 1, (x, y) => 3.4 + (y - 60) / 50 - (Math.abs(x - 80) < 18 - (y - 60) * 0.1 && (x + y * 3 + Math.floor(u * 12)) % 5 < 2 ? 2.5 : 0));
  scr.rect(0, 60, SW, 1, H);
}
function palm(scr, x, y, h, u, dir = 1) { for (let i = 0; i < h; i++) { const px = Math.round(x + Math.sin(i / h * 1.4) * 8 * dir); scr.rect(px - 1, y - i, 3, 1, K); } const tx = Math.round(x + Math.sin(1.4) * 8 * dir), ty = y - h;
  for (let f = 0; f < 6; f++) { const a = -Math.PI / 2 + (f - 2.5) * 0.55 + Math.sin(u * 2 + f) * 0.05; for (let i = 0; i < 20; i++) { const px = tx + Math.cos(a) * i, py = ty + Math.sin(a) * i + (i * i) / 30; scr.rect(Math.round(px), Math.round(py), 2, 2, K); } } }
spot(8, [
  { d: 2.0, draw(scr, u) { sea(scr, u, 56 - u * 6); palm(scr, 18, 120, 70, u); palm(scr, 144, 120, 56, u, -1); for (let i = 0; i < 3; i++) { const bx = (u * 20 + i * 30) % 160, by = 24 + i * 6; scr.line(bx - 3, by - 2, bx, by, K, 1); scr.line(bx, by, bx + 3, by - 2, K, 1); } letterbox(scr, 12); slam(scr, say(8, 'c1'), 'script', 10, 80, 22, u, 0.6); } },
  { d: 1.8, cut: 'fade', draw(scr, u) { // the tower, the camera rising up it to the crown, searchlights over it
    const rise = easeIo(span(u, 0, 1.8)) * 80; field(scr, 0, 0, SW - 1, SH - 1, (x, y) => 4.6 - y / 200); rays(scr, 80, 140, 6, Math.sin(u * 1.4) * 0.4, -1, 0, 0, SW - 1, SH - 1);
    for (let y = -80; y < 120; y++) { const Y = y + rise; if (Y < 0 || Y >= SH) continue; scr.rect(44, Y, 72, 1, y < -60 ? K : S); if (y >= -60) for (let x = 48; x < 112; x += 6) if (y % 8 < 4) scr.rect(x, Y, 3, 1, rnd(x * 7 + Math.floor(y / 8) * 3 + Math.floor(u * 2)) < 0.55 ? H : M); }
    const cy = -66 + rise; if (cy > -20) { const P = [[60, cy + 8], [62, cy - 6], [70, cy + 2], [80, cy - 10], [90, cy + 2], [98, cy - 6], [100, cy + 8]]; polyFill(scr, P, H); pool(scr, 80, Math.round(cy), 30, 14, -1.8); twinkles(scr, 4, 60, cy - 12, 100, cy + 6, u, 4); }
  } },
  { d: 1.6, cut: 'whip', draw(scr, u) { // the pool from above
    field(scr, 0, 0, SW - 1, SH - 1, (x, y) => ((x + y) % 12 < 1 ? 2.2 : 1.6)); field(scr, 24, 18, 136, 102, (x, y) => 2.6 + (Math.sin(x * 0.4 + u * 3) + Math.sin(y * 0.5 - u * 2 + x * 0.2) > 1.2 ? -1.4 : 0));
    scr.rect(23, 17, 114, 1, W); scr.rect(23, 103, 114, 1, W); for (let i = 0; i < 5; i++) { scr.rect(4, 14 + i * 20, 14, 7, H); scr.rect(4, 14 + i * 20, 14, 1, W); }
    const fx = 50 + Math.sin(u) * 30, fy = 60 + Math.cos(u * 0.7) * 20; scr.disc(Math.round(fx), Math.round(fy), 7, W); scr.disc(Math.round(fx), Math.round(fy), 3, 1); for (let a = 0; a < 4; a++) scr.rect(Math.round(fx + Math.cos(a * 1.57 + 0.78) * 5), Math.round(fy + Math.sin(a * 1.57 + 0.78) * 5), 2, 2, S);
    scr.disc(142, 30, 12, E); for (let a = 0; a < 8; a++) scr.line(142, 30, 142 + Math.cos(a * 0.78) * 12, 30 + Math.sin(a * 0.78) * 12, H, 1);
  } },
  { d: 1.6, cut: 'flash', draw(scr, u) { sport(scr, u < 0.8 ? 'globall' : 'dribblehoops', u); glow(scr, 0, 0, SW - 1, SH - 1, () => 0.6); lowerThird(scr, say(8, 'c2'), u, 0.1, 1.6, 86); if (Math.abs(u - 0.8) < 0.06) glow(scr, 0, 0, SW - 1, SH - 1, () => -3); } },
  { d: 1.6, cut: 'zoom', draw(scr, u) { // the tables: a wheel going round, dice in the air
    sweep(scr, 80, 60, 2, 4.6); const turn = u * 5, cx = 64, cy = 62;
    for (let r = 40; r >= 0; r--) for (let a = 0; a < 90; a++) { const th = (a / 90) * Math.PI * 2 + turn; if (r < 14) { scr.set(Math.round(cx + Math.cos(th) * r), Math.round(cy + Math.sin(th) * r * 0.55), r < 4 ? W : M); continue; } scr.set(Math.round(cx + Math.cos(th) * r), Math.round(cy + Math.sin(th) * r * 0.55), r > 36 ? S : (a % 6) < 3 ? K : r > 30 ? H : E); }
    const bth = -turn * 1.6; scr.disc(Math.round(cx + Math.cos(bth) * 33), Math.round(cy + Math.sin(bth) * 18), 2, W);
    const cam = camera([0, 2, 10], [0, 1, 0], 1), st = stage(cam); for (let i = 0; i < 2; i++) die3(st, [3 + i * 1.6, 2.5 + Math.sin(u * 4 + i) * 1.2, 1], 0.6, rotM(u * 5 + i, u * 3, u * 4), W); st.draw(scr);
    slam(scr, say(8, 'c3'), 'comic', 14, 124, 24, u, 0.3);
  } },
  { d: 1.4, cut: 'slide', draw(scr, u) { // the trip planned: ticked off, booked
    field(scr, 0, 0, SW - 1, SH - 1, (x, y) => 2.6 + ((x + y) % 7 === 0 ? 0.6 : 0)); scr.rect(28, 10, 104, 100, K); scr.rect(30, 12, 100, 96, W); scr.rect(30, 12, 100, 12, H);
    words(scr, up(t('title.hotel')), 'display', 4, 80, 15, { c: K, shadow: false, outline: false });
    ['c5', 'c6', 'c7', 'c8'].forEach((c, i) => { const y = 32 + i * 16; scr.rect(38, y, 9, 9, K); scr.rect(39, y + 1, 7, 7, W); if (u > 0.15 + i * 0.2) { scr.line(39, y + 4, 42, y + 7, K, 2); scr.line(42, y + 7, 47, y - 1, K, 2); } words(scr, up(say(8, c)), 'display', 6, 52, y + 1, { left: true, c: S, shadow: false, outline: false }); });
    if (u > 0.95) { const k = backOut(span(u, 0.95, 1.15)); stamp(scr, fontPixels(say(8, 'c4'), 'comic', 14, E), 98, 84, { centre: true, scale: 2.2 - 1.2 * k, shadow: 1 }); shake(scr, u, 0.95, 0.2, 2); }
  } },
  { d: 2.0, cut: 'flash', draw(scr, u) { endCard(scr, 8, u, 2, 'rays'); } },
]);

// 9 · Penthouse Suite
function skyline(scr, u, lift = 0) {
  field(scr, 0, 0, SW - 1, SH - 1, (x, y) => 5 - (y / SH) * 1.6); for (let i = 0; i < 30; i++) if (rnd(i + Math.floor(u * 3)) < 0.8) scr.set(Math.round(rnd(i * 3) * SW), Math.round(rnd(i * 7) * 50), i % 4 ? H : W);
  scr.disc(128, 22 - lift, 8, W); scr.disc(124, 20 - lift, 7, toneAt(4.5));
  for (let i = 0; i < 14; i++) { const w = 8 + rnd(i) * 10, h = 20 + rnd(i * 5) * 40, x = i * 12 - 4; scr.rect(Math.round(x), Math.round(SH - h + lift), Math.round(w), Math.round(h), K); for (let y = SH - h + 4; y < SH; y += 4) for (let xx = x + 2; xx < x + w - 1; xx += 3) if (rnd(xx * 13 + y * 7 + Math.floor(u * 1.5)) < 0.35) scr.set(Math.round(xx), Math.round(y + lift), M); }
}
spot(9, [
  { d: 1.8, draw(scr, u) { // the lift going up
    field(scr, 0, 0, SW - 1, SH - 1, (x, y) => 4.2 + ((x % 8) === 0 ? 0.5 : 0)); scr.rect(40, 14, 80, 40, K); scr.rect(42, 16, 76, 36, S);
    const floors = ['1', '2', '3', '4', say(9, 'c4')], at = Math.min(4, Math.floor(easeIn(span(u, 0, 1.5)) * 5)); floors.forEach((f, i) => { const x = 48 + i * 15; scr.disc(x + 4, 34, 6, i === at ? W : M); words(scr, f, 'board', 6, x + 4, 34, { c: i === at ? K : S, shadow: false, outline: false }); });
    const ay = 22 - Math.round((u * 8) % 4); polyFill(scr, [[76, ay + 4], [80, ay], [84, ay + 4]], H); slam(scr, say(9, 'c1'), 'deco', 10, 80, 82, u, 0.5);
  } },
  { d: 1.8, cut: 'cut', draw(scr, u) { skyline(scr, u); const k = easeIo(span(u, 0.1, 1.1)), dw = Math.round(80 * (1 - k)); scr.rect(0, 0, dw, SH, S); scr.rect(SW - dw, 0, dw, SH, S); scr.rect(dw - 1, 0, 1, SH, H); scr.rect(SW - dw, 0, 1, SH, H); lowerThird(scr, say(9, 'c2'), u, 0.9, 1.8, 96); } },
  { d: 1.8, cut: 'whip', draw(scr, u) { skyline(scr, u, 20); glow(scr, 0, 0, SW - 1, SH - 1, () => 1); [[56, 0], [104, 0.3]].forEach(([x, ph]) => { const g = glass(scr, 'coupe', x, 116, 64, { liquid: 1.4, fill: 0.8, turn: u * 2 + ph }); fizz(scr, x, Math.round(g.ly + 8), Math.round(g.ly), g.lw, u, 8); }); if (u > 0.6 && u < 0.8) { glow(scr, 70, 40, 90, 70, () => -2); twinkles(scr, 6, 70, 40, 90, 60, u, 2); } } },
  { d: 1.8, cut: 'zoom', draw(scr, u) { field(scr, 0, 0, SW - 1, SH - 1, () => 5); rays(scr, 80, 60, 12, u * 0.4, -0.9); const cam = camera([0, 0, 9], [0, 0, 0], 1), st = stage(cam), m = rotM(0.2, u * 2.2, 0.15);
    box3(st, [0, 0, 0], 3.2, 2, 0.12, m, H); const mask = st.draw(scr); shimmer(scr, mask, (u * 160) % 220 - 30, 8, 2); words(scr, say(9, 'c4'), 'deco', 12, 80, 58, { c: K, shadow: false, outline: false }); slam(scr, say(9, 'c3'), 'formal', 10, 80, 100, u, 0.8); } },
  { d: 1.8, cut: 'flash', draw(scr, u) { skyline(scr, u); for (let f = 0; f < 4; f++) { const at = f * 0.35, p = u - at; if (p < 0 || p > 0.9) continue; const cx = 30 + f * 34, cy = 30 + (f % 2) * 14; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = easeOut(span(p, 0, 0.5)) * 22; scr.set(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r + p * p * 10), p < 0.5 ? W : H); } } } },
  { d: 2.8, cut: 'flash', draw(scr, u) { skyline(scr, u, 10); glow(scr, 0, 0, SW - 1, SH - 1, () => 1.5); logo(scr, 'penthouse', 80, 44, 136, u, 0.1); if (u > 0.7) words(scr, up(say(9, 'line')), 'display', 6, 80, 86, { c: H }); } },
]);

// 10 · Sports Book
// gold falling over the picture, piling into columns along the bottom; u the seconds it has rained
function goldRain(scr, u, n = 40, cols = 7) {
  const mask = new Uint8Array(SW * SH), h = new Array(cols).fill(0), land = (j) => 0.1 + j * (1.8 / n);
  for (let j = 0; j < n; j++) if (u >= land(j) + 0.5) h[j % cols]++;
  for (let c = 0; c < cols; c++) for (let i = 0; i < h[c]; i++) { const x = 12 + c * (136 / (cols - 1)), y = 112 - i * 3; scr.rect(Math.round(x - 8), y - 1, 17, 4, K); scr.rect(Math.round(x - 7), y, 15, 2, i % 2 ? H : W); scr.rect(Math.round(x - 7), y + 2, 15, 1, E); for (let q = 0; q < 15; q++) mask[(y) * SW + Math.round(x - 7) + q] = 1; }
  for (let j = 0; j < n; j++) { const p = (u - land(j)) / 0.5; if (p < 0 || p >= 1) continue; const c = j % cols, x = 12 + c * (136 / (cols - 1)) + (rnd(j) - 0.5) * 10 * (1 - p), y = -10 + p * p * (112 - h[c] * 3 + 10); coin2(scr, Math.round(x), Math.round(y), 4 + (j % 3), u * 7 + j, mask); }
  shimmer(scr, mask, (u * 130) % 220 - 30, 6, 2); twinkles(scr, 8, 6, 60, 154, 112, u, 17);
}
spot(10, [
  { d: 1.6, draw(scr, u) { // a coin turning over, slowly, in the light
    field(scr, 0, 0, SW - 1, SH - 1, () => 5); pool(scr, 80, 56, 60, 44, -1.6); const cam = camera([0, 0, 6], [0, 0, 0], 1), st = stage(cam);
    coin3(st, [0, Math.sin(u * 2) * 0.2, 0], rotM(Math.PI / 2 - 0.6 + u * 2.2, 0.35, 0.1), 1.5); const mask = st.draw(scr); shimmer(scr, mask, (u * 170) % 220 - 40, 8, 2); twinkles(scr, 10, 30, 10, 130, 100, u, 4);
  } },
  { d: 2.4, cut: 'flash', draw(scr, u) { sport(scr, 'globall', u); glow(scr, 0, 0, SW - 1, SH - 1, () => 1.2); goldRain(scr, u); slam(scr, say(10, 'c1'), 'varsity', 10, 80, 20, u, 0.6); } },
  { d: 1.8, cut: 'whip', draw(scr, u) { // cut to the beat: three sports, a word on each
    const i = Math.min(2, Math.floor(u / 0.6)), into = u - i * 0.6; sport(scr, ['kickball', 'dribblehoops', 'packing'][i], into); glow(scr, 0, 0, SW - 1, SH - 1, () => 1);
    const mask = new Uint8Array(SW * SH); for (let j = 0; j < 12; j++) { const a = (j / 12) * Math.PI * 2, r = easeOut(span(into, 0, 0.4)) * 60; coin2(scr, Math.round(80 + Math.cos(a) * r), Math.round(60 + Math.sin(a) * r * 0.8), 4, u * 9 + j, mask); } shimmer(scr, mask, (u * 200) % 220, 5);
    slam(scr, say(10, ['c2', 'c3', 'c4'][i]), 'comic', 18, 80, 56, into, 0.05); if (into < 0.06) glow(scr, 0, 0, SW - 1, SH - 1, () => -3);
  } },
  { d: 2.0, cut: 'cut', draw(scr, u) { // towers of coins, gold still dropping on them
    const cam = camera([Math.sin(u * 0.6) * 3, 1 + u * 2.4, 13], [0, 4 + u, 0], 1.1), st = stage(cam); sweep(scr, 80, 20, 1.6, 4.9); ground(scr, cam, felt(0, 0, 12));
    const towers = [[-5, -2, 18], [-1, -5, 26], [3, -1, 14], [6.5, -6, 30], [-8, -8, 22], [1.5, 3, 9]];
    for (const [x, z, n] of towers) { for (let i = 0; i < n; i++) coin3(st, [x, 0.12 + i * 0.25, z], rotM(0, i * 0.5, 0)); const p = (u * 1.7 + x * 0.1) % 1; coin3(st, [x, n * 0.25 + 8 * (1 - p) * (1 - p), z], rotM(p * 8, 0, p * 5)); }
    const mask = st.draw(scr); shimmer(scr, mask, (u * 140) % 220 - 30, 7, 2); twinkles(scr, 10, 10, 10, 150, 90, u, 8);
  } },
  { d: 1.4, cut: 'slide', draw(scr, u) { // the board: today's sports and their prices
    field(scr, 0, 0, SW - 1, SH - 1, () => 4.8); words(scr, say(10, 'c5'), 'varsity', 7, 80, 10, { c: H, shadow: 1 }); const sp = D.SPORTS, odds = D.ODDS;
    for (let i = 0; i < 6; i++) { const y = 20 + i * 16, flip = span(u, 0.1 + i * 0.08, 0.3 + i * 0.08); scr.rect(6, y, 148, 13, K); scr.rect(7, y + 1, 146, 11, S); scr.rect(7, y + 6, 146, 1, K);
      if (flip > 0.5) { words(scr, up(sp[i % sp.length].name), 'board', 7, 8, y + 2, { left: true, c: W, shadow: false, outline: false }); words(scr, odds[(i * 9 + 13) % odds.length][1], 'board', 7, 134, y + 6, { c: H, shadow: false, outline: false }); } else scr.rect(8, y + 2 + Math.round(flip * 8), 144, 2, M); }
  } },
  { d: 2.8, cut: 'flash', draw(scr, u) { endCard(scr, 10, u, 2.8, 'rays'); goldRain(scr, u * 0.6, 14, 5); } },
]);

// 11 · Paradise Casino: the whole House, cut to a beat
const REEL = [[4, 1], [2, 2], [0, 1], [3, 2], [10, 1], [1, 4]]; // [spot, shot] borrowed for each beat
spot(11, [
  { d: 1.4, draw(scr, u) { field(scr, 0, 0, SW - 1, SH - 1, () => 5); for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, on = (i + Math.floor(u * 14)) % 4 === 0; scr.disc(Math.round(80 + Math.cos(a) * 66), Math.round(60 + Math.sin(a) * 48), on ? 2 : 1, on ? W : M); } if (u > 0.5 && Math.floor(u * 10) % 3) logo(scr, 'casino', 80, 58, 110, u, 0.5, { still: true }); } },
  ...REEL.map(([n, s], i) => ({ d: 1.0, cut: i % 2 ? 'glitch' : 'flash', draw(scr, u) { const sh = SPOTS[n][s]; sh.draw(scr, 0.6 + u * 0.9, 0.5); slam(scr, say(11, `c${i + 1}`), 'comic', 16, 80, 60, u, 0.05); } })),
  { d: 3.6, cut: 'flash', draw(scr, u) { endCard(scr, 11, u, 3.6, 'rays'); } },
]);

// ---------- the break ----------
// the card: Paradise Sports, we'll be right back
function breakCard(scr, s) {
  field(scr, 0, 0, SW - 1, SH - 1, (x, y) => 5 - Math.max(0, 1 - Math.abs(y - 60) / 30) * 1.2); rays(scr, 80, 60, 12, s * 0.8, -0.7, 0, 30, SW - 1, 90);
  const k = easeOut(span(s, 0, 0.35)); scr.rect(Math.round(80 - 80 * k), 44, Math.round(160 * k), 1, H); scr.rect(Math.round(80 - 80 * k), 76, Math.round(160 * k), 1, H);
  slam(scr, up(t('tv.ad.break')), 'marquee', 9, 80, 54, s, 0.1); words(scr, up(t('tv.bug')), 'script', 9, 80, 68, { c: H, shadow: 1 });
}
const SHOW = new Map(); // (each spot's shots, with the last stretched so they add up to AD_EACH)
function shotsOf(n) {
  if (SHOW.has(n)) return SHOW.get(n); const list = SPOTS[n % SPOTS.length] || SPOTS[11], sum = list.reduce((a, x) => a + x.d, 0);
  const out = list.map((x, i) => (i === list.length - 1 ? { ...x, d: Math.max(0.5, x.d + AD_EACH - sum) } : x)); SHOW.set(n, out); return out;
}
export const spotLength = (n) => shotsOf(n).reduce((a, x) => a + x.d, 0);
// one spot at second u of it (the TV lab and the checks draw one on its own)
export function drawSpot(scr, n, u) { run(scr, shotsOf(n), Math.max(0, Math.min(AD_EACH - 0.001, u))); }
export function commercial(scr, b, k, sec) {
  const s = k * b.dur; wantSports();
  if (s < AD_CARD) return breakCard(scr, s);
  const i = Math.min(b.ads.length - 1, Math.floor((s - AD_CARD) / AD_EACH)), u = s - AD_CARD - i * AD_EACH;
  drawSpot(scr, b.ads[i], u);
  if (u < 0.12 && i > 0) glow(scr, 0, 0, SW - 1, SH - 1, (x, y) => (rnd(y * 3 + Math.floor(sec * 30)) < 0.5 ? -3 : 2)); // (the cut between spots: a burst of snow)
}
