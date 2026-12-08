// The league's flag (docs/GLOBALL.md, GB-38): no words on it, only the emblem woven into the cloth: a dark green sun
// half risen over the bottom edge and the casino's palm (the title sign's own, content/flagpalm.js) in white rising up
// through it, on a tint green field. The cloth flies from its pole in the wind, and the picture on it moves with the
// cloth: every thread of it is carried by the folds, lit on the faces turned up to the light, in shade in the troughs.
// The wind is never a loop: two travelling waves whose strength, speed and phase each drift on their own slow noise, the
// folds deepening toward the free end, the cloth sagging toward the pole when the wind drops and streaming out in a gust.
import { W, E, S, K, H, M } from './pix.js';
import { FLAG_PALM } from '../content/flagpalm.js';

// the cloth's own resolution (threads across, down) and its emblem: 0 the field, 1 the sun, 2 the palm
export const CLOTH = { w: 60, h: 40 };
const FIELD = 0, SUN = 1, TREE = 2;
// each part's tone, lit and in shade
const RAMP = [[H, E, M], [M, S, K], [W, W, H]];
export const EMBLEM = (() => {
  const { w, h } = CLOTH, out = new Uint8Array(w * h), r = h * 0.62, cx = w * 0.5;
  const ph = Math.round(h * 0.97), pw = Math.round((ph * FLAG_PALM[0].length) / FLAG_PALM.length), px0 = Math.round(cx - pw * 0.42), py0 = h - ph;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let c = FIELD;
    if (Math.hypot(x + 0.5 - cx, y + 0.5 - h) < r) c = SUN; // (half risen: its centre on the bottom edge)
    const mx = Math.floor(((x - px0) * FLAG_PALM[0].length) / pw), my = Math.floor(((y - py0) * FLAG_PALM.length) / ph);
    if (my >= 0 && my < FLAG_PALM.length && mx >= 0 && mx < FLAG_PALM[0].length && FLAG_PALM[my][mx] === '#') c = TREE;
    out[y * w + x] = c;
  }
  return out;
})();
// smooth value noise in one dimension, −1 … 1 (a seed apart for each thing it drives)
const h1 = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
export const drift = (t, seed = 0) => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return h1(i + seed * 57) * (1 - u) + h1(i + 1 + seed * 57) * u; };
// the wind at time t: gust (0 slack … 1 a strong blow) and the two waves' phases, each running at its own drifting speed
export function windAt(t) {
  const gust = Math.max(0, Math.min(1, 0.62 + 0.3 * drift(t * 0.31, 1) + 0.12 * drift(t * 1.3, 2)));
  return { gust, p1: t * 5.1 + 2.4 * drift(t * 0.22, 3), p2: t * 7.9 + 2.1 * drift(t * 0.37, 4), a1: 0.8 + 0.35 * drift(t * 0.5, 5), a2: 0.45 + 0.3 * drift(t * 0.7, 6) };
}
// every thread of the cloth, N to a thread's width: fn(u, v) at its middle
const threads = (N, fn) => { const { w: cw, h: ch } = CLOTH; for (let j = 0; j < ch * N; j++) for (let i = 0; i < cw * N; i++) fn((i + 0.5) / (cw * N), (j + 0.5) / (ch * N)); };
// the two waves' height at thread (u, v)
const waveOf = (u, v, wd) => Math.sin(u * 9.4 - wd.p1 + v * 0.9) * wd.a1 + Math.sin(u * 15.2 - wd.p2 + v * 2.1) * wd.a2 * 0.5;
// where thread (u, v) of the cloth is at time t, from the top of the pole: [x, y] in pixels for a flag w × h
export function clothAt(u, v, t, w, h, wd = windAt(t)) {
  const amp = h * (0.09 + 0.12 * wd.gust) * Math.pow(u, 1.15);
  const wave = waveOf(u, v, wd);
  const sag = (1 - wd.gust) * h * 0.32 * u * u, reach = w * (0.86 + 0.14 * wd.gust);
  return [u * reach - Math.abs(wave) * u * w * 0.03, v * h * (1 - 0.1 * u * (1 - wd.gust)) + wave * amp + sag];
}
// Draw the flag on its pole: the pole's top at (x0, y0), a cloth w × h flying to the right (dir 1) or the left (−1);
// the pole runs down to poleTo. t: seconds (the wind's own clock).
export function drawFlag(scr, x0, y0, w, h, t, { dir = 1, poleTo = null } = {}) {
  const { w: cw, h: ch } = CLOTH, wd = windAt(t), N = 3, dv = 1 / (ch * N);
  if (poleTo != null) { scr.rect(x0 - 1, y0 - 2, 2, poleTo - y0 + 2, W); scr.rect(x0, y0 - 2, 1, poleTo - y0 + 2, H); scr.rect(x0 - 1, y0 - 3, 3, 1, W); }
  threads(N, (u, v) => {
    const [px, py] = clothAt(u, v, t, w, h, wd);
    // (the cloth's tilt across the folds: turned up to the light, it is lit; turned down, in shade)
    const slope = (clothAt(Math.min(1, u + 0.02), v, t, w, h, wd)[1] - py) / Math.max(1e-3, w * 0.02) + (clothAt(u, Math.min(1, v + dv), t, w, h, wd)[1] - py - h * dv) * 0.02;
    const part = EMBLEM[Math.floor(v * ch) * cw + Math.floor(u * cw)], light = slope < -0.2 ? 0 : slope > 0.2 ? 2 : 1;
    scr.set(Math.round(x0 + dir * (1 + px)), Math.round(y0 + py), RAMP[part][light]);
  });
}
// GB-9b the same flag as a thing in the world, for a camera anywhere round it: its pole from base (world yards [x, y up,
// z]) up `pole` yards, the cloth L × h yards flying off the top on the wind (a direction along the ground, [x, z]),
// its folds both up and down and across the wind, so from the side it streams, from behind it ripples end on. proj:
// the camera's projection (pix3d onScreen with the camera bound): [x, y, depth] or null. Drawn over the picture (it
// flies above the stand), each thread as big as it comes out at that distance.
export function drawFlag3d(scr, proj, base, t, { pole = 18, L = 6, h = 4, wind = [1, 0.25] } = {}) {
  const wl = Math.hypot(wind[0], wind[1]) || 1, wx = wind[0] / wl, wz = wind[1] / wl, nx = -wz, nz = wx, wd = windAt(t), top = [base[0], base[1] + pole, base[2]];
  const a = proj(base), b = proj(top); if (!a || !b) return false;
  // the pole: a line from its foot to its top, thicker as it comes nearer
  const pw = Math.max(1, Math.round(0.25 * (a[0] !== b[0] || a[1] !== b[1] ? (Math.abs(a[1] - b[1]) / pole) : 1)));
  for (let s = 0, n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])) + 1; s <= n; s++) { const x = a[0] + ((b[0] - a[0]) * s) / n, y = a[1] + ((b[1] - a[1]) * s) / n; scr.rect(Math.round(x), Math.round(y), pw, 1, s < 2 ? H : W); }
  scr.rect(Math.round(b[0]) - pw, Math.round(b[1]) - 1, pw * 2 + 1, 1, W); // (the finial)
  const tip = proj([top[0] + wx * L, top[1], top[2] + wz * L]), span = tip ? Math.hypot(tip[0] - b[0], tip[1] - b[1]) : 0, hpx = Math.abs((proj([top[0], top[1] - h, top[2]]) || b)[1] - b[1]);
  const { w: cw, h: ch } = CLOTH, N = Math.max(1, Math.min(5, Math.ceil(Math.max(span, hpx * 1.5) / cw))), dot = Math.max(1, Math.round(Math.max(span, hpx * 1.5) / (cw * N)));
  threads(N, (u, v) => {
    const [along, down] = clothAt(u, v, t, L, h, wd);
    const fold = waveOf(u, v, wd) * h * (0.06 + 0.1 * wd.gust) * Math.pow(u, 1.1);
    const p = proj([top[0] + wx * along + nx * fold, top[1] - down, top[2] + wz * along + nz * fold]); if (!p) return;
    const slope = Math.cos(u * 9.4 - wd.p1 + v * 0.9) * wd.a1 + Math.cos(u * 15.2 - wd.p2 + v * 2.1) * wd.a2; // (the cloth turned to the light or away from it)
    const part = EMBLEM[Math.floor(v * ch) * cw + Math.floor(u * cw)], light = slope > 0.45 ? 0 : slope < -0.45 ? 2 : 1;
    scr.rect(Math.round(p[0]), Math.round(p[1]), dot, dot, RAMP[part][light]);
  });
  return true;
}
