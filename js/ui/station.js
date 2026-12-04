// Paradise Sports, the station itself (docs/BROADCAST-POLISH.md, Stage B): its emblem, its wordmark and the two
// locked up together, the ident that opens a show, the stinger into and out of a replay and the bumper into and out
// of a break. Drawn straight in the TV's pixels and six tones (the same on the TV and in a headless check), in the
// manner of the House's brands (content/brands.js): an emblem, a lead word lit, a small line under it.
//
// The emblem: a sun going down into the sea, cut by the bands of its reflection, a ball's path circling it (the
// game is a rolling one), the horizon under it. No DOM.
import { W, E, S, K, H, M, textWidth } from './pix.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = (u) => { const v = clamp(u, 0, 1); return v * v * (3 - 2 * v); };

// the emblem, centred on (cx, cy), r the sun's radius in pixels (4 and up). o.build (0 … 1): drawn up from nothing
// (the ident): the sun rises, the bands cut, the ring sweeps round; o.gleam (0 … 1, or null): a sweep of light across;
// o.sec: the moment (the reflection shimmers)
export function emblem(scr, cx, cy, r, o = {}) {
  const b = o.build ?? 1, rise = Math.round((1 - ease(b / 0.45)) * r * 1.6), sweep = ease((b - 0.35) / 0.5), bands = ease((b - 0.2) / 0.4);
  const hz = cy + Math.round(r * 0.45), ring = { rx: r * 1.55, ry: r * 0.5, tilt: -0.28 };
  // the ring's far half first (behind the sun), then the sun, then the near half
  const ringAt = (a) => { const x = Math.cos(a) * ring.rx, y = Math.sin(a) * ring.ry; return [cx + x * Math.cos(ring.tilt) - y * Math.sin(ring.tilt), cy + x * Math.sin(ring.tilt) + y * Math.cos(ring.tilt)]; };
  const arc = (from, to, c) => { const n = Math.ceil(ring.rx * 4); for (let i = 0; i <= n; i++) { const a = from + ((to - from) * i) / n; if (a - from > (to - from) * sweep * 1.001 && o.build != null) break; const [x, y] = ringAt(a); scr.set(Math.round(x), Math.round(y), c); if (r >= 7) scr.set(Math.round(x), Math.round(y) + 1, c === W ? H : c); } };
  if (sweep > 0) arc(Math.PI, Math.PI * 2, M);
  // the sun: white at the top, warming down; the bands of its reflection cutting the lower half, thicker as they go down
  for (let y = -r; y <= r; y++) {
    const yy = cy + y + rise; if (yy > hz) continue;
    const half = Math.sqrt(Math.max(0, r * r - y * y)), d = (y + r) / (2 * r);
    const cut = y > r * 0.05 && bands > 0 && (() => { const step = Math.max(3, Math.round(r / 2.5)); return (y - Math.round(r * 0.05)) % step === step - 1 && bands > 0.5; })();
    if (cut) continue;
    scr.rect(Math.round(cx - half), yy, Math.max(1, Math.round(half * 2) + 1), 1, d < 0.45 ? W : d < 0.75 ? H : E);
  }
  // the horizon, and the sun's reflection broken on the sea under it: short strokes, narrowing as they come nearer,
  // shimmering slowly
  const hw = Math.round(r * 1.25);
  scr.rect(cx - hw, hz + 1, hw * 2 + 1, 1, E);
  for (let k = 1; k <= Math.max(2, Math.round(r / 3)); k++) { const w = Math.max(1, Math.round(r * (0.85 - k * 0.22))), off = (k + Math.floor((o.sec ?? 0) * 1.2)) % 2 ? 1 : -1; scr.rect(cx - w + off, hz + 1 + k * 2, w * 2 + 1, 1, k === 1 ? H : E); }
  if (sweep > 0) arc(0, Math.PI, W);
  if (o.gleam != null && o.gleam > 0 && o.gleam < 1) { const gx = Math.round(cx - r * 2 + o.gleam * r * 4); scr.tone(gx, cy - r - 1, 2, r * 2 + 4, -1); }
}

// the wordmark: PARADISE large and lit, SPORTS spaced out small under it between two rules. sc: PARADISE's size (1, 2,
// 3). → its width
export const wordmarkWidth = (sc = 2) => textWidth('PARADISE', sc);
export function wordmark(scr, x, y, sc = 2, o = {}) {
  const w = wordmarkWidth(sc), lit = o.tone ?? W;
  // (the lead word with a shadow a pixel down and right, as a lit sign has its glow)
  const rv = o.reveal ?? 1, lead = 'PARADISE'.slice(0, Math.ceil(8 * rv - 1e-9));
  scr.text(lead, x + 1, y + 1, K, sc); scr.text(lead, x, y, lit, sc); if (rv < 1) return w;
  const y2 = y + 5 * sc + Math.max(2, sc), sm = 'SPORTS', gap = Math.max(1, Math.round((w - textWidth(sm)) / (sm.length * 2 + 2))), sw = sm.length * (3 + gap) - gap, sx = x + Math.round((w - sw) / 2);
  for (let i = 0; i < sm.length; i++) scr.text(sm[i], sx + i * (3 + gap), y2, o.small ?? H);
  if (sx - 3 > x) { scr.rect(x, y2 + 2, sx - 3 - x, 1, E); scr.rect(sx + sw + 2, y2 + 2, x + w - (sx + sw + 2), 1, E); }
  return w;
}
// the emblem and the wordmark locked up: the emblem on the left, the words beside it. size: 'small' (the bug), 'mid'
// (cards, the desk front), 'big' (the ident, the studio wall). → { w, h }
const LOCK = { small: { r: 4, sc: 1 }, mid: { r: 7, sc: 2 }, big: { r: 11, sc: 3 } };
export function lockupSize(size = 'mid') { const L = LOCK[size]; return { w: Math.round(L.r * 3.4) + 3 + wordmarkWidth(L.sc), h: Math.max(L.r * 2 + 4, 5 * L.sc + 8) }; }
export function logo(scr, x, y, size = 'mid', o = {}) {
  const L = LOCK[size], ew = Math.round(L.r * 3.4), { w, h } = lockupSize(size);
  emblem(scr, x + Math.round(ew / 2), y + Math.round(h / 2) - 1, L.r, o);
  const show = o.build == null ? 1 : ease((o.build - 0.55) / 0.35);
  if (show > 0) { const wx = x + ew + 3, wy = y + Math.round((h - (5 * L.sc + Math.max(2, L.sc) + 5)) / 2); wordmark(scr, wx, wy, L.sc, { ...o, reveal: show }); }
  return { w, h };
}
// the logo centred on the screen at row y
export function logoCentred(scr, y, size = 'mid', o = {}) { const { w } = lockupSize(size); return logo(scr, Math.round((scr.w - w) / 2), y, size, o); }

// ---------- the idents, stingers and bumpers (BR-2) ----------
// the backdrop they share: dark, the sun's bands of light raking across it
function backdrop(scr, u, sec) {
  scr.fill(K);
  for (let y = 0; y < scr.h; y++) { const band = (y + Math.floor(sec * 6)) % 12; if (band < 2) scr.rect(0, y, scr.w, 1, S); }
  scr.tone(0, Math.round(scr.h * 0.62), scr.w, 2, 1);
  void u;
}
// the ident that opens a show (2.5 s): the emblem built up, the words wiped on, a sweep of light across; line: the show
export const IDENT_SECS = 2.5;
export function ident(scr, s, sec, line = '') {
  const u = clamp(s / IDENT_SECS, 0, 1);
  backdrop(scr, u, sec);
  const { h } = lockupSize('big');
  logoCentred(scr, 34, 'big', { build: Math.min(1, u * 1.35), gleam: u > 0.75 ? (u - 0.75) / 0.25 : null });
  if (line && u > 0.6) { const str = String(line).toUpperCase().slice(0, 38), tw = textWidth(str); scr.text(str, Math.round((scr.w - tw) / 2), 34 + h + 10, u > 0.7 ? H : E); }
}
// the stinger into or out of a replay (under a second): the emblem swept across the picture on a band of the station's
// light, wiping it; u: 0 … 1 through it. Drawn over whatever is under it; it covers the whole picture at u = 0.5, so
// the cut under it lands unseen
export const STINGER_SECS = 0.8;
export function stinger(scr, u) {
  // (a dark panel sweeps in from the left until it covers the picture, the cut lands under it, and it sweeps on out to
  // the right, showing the new picture behind it; its edges lit, the emblem riding in it)
  const v = clamp(u, 0, 1), span = scr.w + 50, into = v < 0.5;
  scr.note?.('cover', 0, 0, { u: v }); // (the camera check, tools/cams.mjs: a player hidden under the stinger is covered, as it is meant to be)
  const edge = Math.round((into ? v * 2 : (v - 0.5) * 2) * span) - 25;
  for (let y = 0; y < scr.h; y++) {
    const sk = Math.round((scr.h / 2 - y) * 0.3), e = edge + sk;
    // (P4 the panel banded, the station's sun-bands across it, so it reads as a panel over a dark picture too: a studio,
    // a night hall; not a lone line crossing the dark)
    const fill = y % 8 < 2 ? S : K;
    if (into) { if (e > 0) scr.rect(0, y, Math.min(scr.w, e), 1, fill); scr.rect(e, y, 2, 1, W); scr.rect(e + 2, y, 2, 1, E); }
    else { if (e < scr.w) scr.rect(Math.max(0, e), y, scr.w - Math.max(0, e), 1, fill); scr.rect(e - 2, y, 2, 1, W); scr.rect(e - 4, y, 2, 1, E); }
  }
  const mid = into ? Math.min(Math.round(scr.w / 2), edge - 30) : Math.max(Math.round(scr.w / 2), edge + 30);
  emblem(scr, mid, Math.round(scr.h / 2) - 6, 12);
}
// the bumper into a break ("back after this") or out of it ("Paradise Sports"): 2 s, the logo on its backdrop
export const BUMPER_SECS = 2;
export function bumper(scr, s, sec, line) {
  const u = clamp(s / BUMPER_SECS, 0, 1);
  backdrop(scr, u, sec);
  logoCentred(scr, 30, 'mid', { gleam: u });
  if (line) { const str = String(line).toUpperCase().slice(0, 38), tw = textWidth(str); scr.rect(0, 70, scr.w, 11, S); scr.text(str, Math.round((scr.w - tw) / 2), 73, W); }
}
// where a broadcast cuts between the live picture and a replay (beats: [{ t, … }], in order; isRep(beat): whether it
// is a replay) → the moments of those cuts
export function replayEdges(beats, isRep) { const out = []; for (let i = 1; i < beats.length; i++) if (!!isRep(beats[i]) !== !!isRep(beats[i - 1])) out.push(beats[i].t); return out; }
// the stinger's progress at sec if one of those cuts is within half a stinger of it (u: 0 … 1, the cut at 0.5), else null
export function stingerAt(edges, sec) {
  let lo = 0, hi = edges.length - 1;
  while (lo < hi) { const m = (lo + hi) >> 1; if (edges[m] < sec - STINGER_SECS / 2) lo = m + 1; else hi = m; }
  const t = edges[lo]; return t != null && Math.abs(sec - t) < STINGER_SECS / 2 ? 0.5 + (sec - t) / STINGER_SECS : null;
}
