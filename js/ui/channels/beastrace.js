// Beast Racing on the Sports Book's TV: draws a show (sport/beastrace-broadcast.js) at any moment, in six tones of
// green at 160 × 120, through the 3D renderer in ui/pix3d.js (docs/BEASTRACE.md, Stage 16). The world: Paradise Downs,
// the dirt oval with its rails, poles and wire, the infield with its lake and tote board, the grandstand and its
// spires, the gate; the runners, each a steed of its kind with its jockey up (ui/steed.js). Over it the broadcast's
// overlay: the bar, the call and the running order. Everything is a function of the moment.
import { W, E, S, K, H, M, TV_W as SW, TV_H as SH, textWidth } from '../pix.js';
import { camera, poly, line3, onScreen, painter, outline, text3, shadowFill, dither } from '../pix3d.js';
import * as CO from '../../sport/course.js';
import { runnersAt, orderAt, leaderAt, frame, shotAt, callAt, clockAt, fractionAt, toRun, PARADE_INTRO, PARADE_EACH } from '../../sport/beastrace-broadcast.js';
import { beatSecs, marginOf, GOINGS, ASKED, SPENT, PULLED } from '../../sport/beastrace.js';
import { steed, draw as drawSteed, TONES } from '../steed.js';
import { commercial, anchors, studioWall, bottomLine, crowdHead, centred, headFor } from './packing.js';
import { figure, place, snap } from '../pix.js';
import { bug as fcBug, wave, hash } from './fastcar.js';
import { ANIMALS } from '../../content/packers.js';
import { BEASTS, styleOf } from '../../content/beasts.js';
import { JOCKEYS, SILKS } from '../../content/jockeys.js';
import { t } from '../../text.js';

const PIC_H = 97; // the picture above the overlay (the bar and the running order take the rest)
const C = (x, y, zc) => [x, y, -zc]; // a place on the course's own ground (x east, zc north) in the world
const wp = (p, lat, y = 0) => { const a = CO.at(p, lat); return [a.x, y, -a.z]; };
const fwdOf = (p, lat) => { const h = CO.at(p, lat).h; return [Math.cos(h), 0, -Math.sin(h)]; };
const up = (s) => String(s).toUpperCase();
// race time as the clock shows it: 1:14.3, or :49.6 under a minute
const clockText = (s) => { const m = Math.floor(s / 60), r = (s - m * 60).toFixed(1).padStart(4, '0'); return m ? `${m}:${r}` : `:${r}`; };
const marginText = (m) => (typeof m === 'number' ? t('tv.br.by.lengths', { n: m }) : t(`tv.br.by.${m}`));

// ---------- the world ----------
// The oval as strips of ground, built once for the track's size: each a place on the middle of the track, with the
// world points of the rail and the outside fence there.
let GEO = null;
function geo() {
  const key = `${CO.GOAL()}:${CO.pathGap()}`; if (GEO?.key === key) return GEO;
  const lap = CO.LAP(), p0 = CO.chute(), ring = [], R = CO.radius(), hw = lap / 8;
  for (let s = 0; s <= lap + 1e-6; s += lap / 96) ring.push(p0 + Math.min(s, lap - 1e-3));
  const pt = (p) => ({ p, in: wp(p, 0.35), out: wp(p, CO.PATHS + 0.65), mid: (() => { const a = CO.at(p, 0.35); return C(Math.max(-hw, Math.min(hw, a.x)), 0, 0); })() });
  GEO = { key, R, hw, ring: ring.map(pt), chute: [-CO.chute() * 0.6, 0, p0].map(pt), far: R + (CO.PATHS + 0.65 - CO.MID) * CO.pathGap() };
  return GEO;
}
const going = { dirt: H, wet: false };
function world(scr, c, sec, o = {}) {
  const G = geo(), off = o.day?.going | 0, dirt = off >= 3 ? dither(E, H, 3) : off === 2 ? dither(H, E, 4) : off === 1 ? H : dither(H, W, 5);
  // the sky, haze along the horizon, the ground
  const fg = Math.hypot(c.f[0], c.f[2]) || 1, far = onScreen(c, [c.at[0] + (c.f[0] / fg) * 6000, 0, c.at[2] + (c.f[2] / fg) * 6000]), hy = far ? Math.max(0, Math.min(SH, Math.round(far[1]))) : c.f[1] < 0 ? 0 : SH;
  scr.rect(0, 0, SW, hy, H); for (let y = Math.max(0, hy - 5); y < hy; y++) for (let x = 0; x < SW; x++) if (y >= hy - 2 || (x + y) % 2 === 0) scr.px[y * SW + x] = W;
  scr.rect(0, hy, SW, SH - hy, M);
  // the land beyond: the casino's towers past the backstretch, low hills round the rest
  for (let k = 0; k < 26; k++) { const a = (k / 26) * Math.PI * 2, d = 520, x = Math.cos(a) * d, z = Math.sin(a) * d, tall = a > 0.9 && a < 2.3, h = tall ? 60 + hash(k) * 90 : 14 + hash(k) * 16, w = tall ? 22 + hash(k + 9) * 16 : 150;
    const r = [c.r[0] * w / 2, 0, c.r[2] * w / 2], b = C(x, 0, z); poly(scr, c, [[b[0] - r[0], 0, b[2] - r[2]], [b[0] + r[0], 0, b[2] + r[2]], [b[0] + r[0], h, b[2] + r[2]], [b[0] - r[0], h, b[2] - r[2]]], tall ? (px, py) => (py % 4 === 1 && (px + k) % 3 === 0 ? W : S) : E); }
  // the infield (grass, a lake), then the track's dirt, strip by strip
  const strips = [...G.ring.slice(0, -1).map((a, k) => [a, G.ring[k + 1]]), [G.chute[0], G.chute[1]], [G.chute[1], G.chute[2]]];
  for (const [a, b] of G.ring.slice(0, -1).map((x, k) => [x, G.ring[k + 1]])) poly(scr, c, [a.in, b.in, b.mid, a.mid], E);
  { const lake = []; for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; lake.push(C(-G.hw * 0.35 + Math.cos(a) * G.hw * 0.5, 0, Math.sin(a) * G.R * 0.36 + G.R * 0.1)); } poly(scr, c, lake, dither(H, E, 2)); }
  text3(scr, c, C(G.hw * 0.2, 0.02, -G.R * 0.42), [1, 0, 0], [0, 0, -1], up(t('tv.br.track')), 1.6, S); // (the name in clipped hedge)
  for (const [a, b] of strips) poly(scr, c, [a.in, b.in, b.out, a.out], dirt);
  poly(scr, c, [C(-G.hw * 0.55, 0.01, -(G.far + 0.2)), C(G.hw * 1.05, 0.01, -(G.far + 0.2)), C(G.hw * 1.05 - 4, 0.01, -(G.far - 2.1)), C(-G.hw * 0.55 - 4, 0.01, -(G.far - 2.1))], shadowFill(scr, 1)); // (the stand's shadow across the outside of the stretch)
  if (off >= 2) for (let k = 0; k < 40; k++) { const pt = onScreen(c, wp(CO.chute() + hash(k) * CO.LAP(), 0.6 + hash(k + 70) * CO.PATHS, 0)); if (pt && pt[2] < 120) scr.rect(pt[0], pt[1], Math.max(1, Math.round(c.F / pt[2] * 0.8)), 1, M); } // (puddles)
  // the wire, the rails and their posts, the poles
  const wire = CO.wireAt(); line3(scr, c, wp(wire, 0.35, 0.02), wp(wire, CO.PATHS + 0.65, 0.02), S);
  for (const [a, b] of strips) { for (const side of ['in', 'out']) { const A = a[side], B = b[side]; line3(scr, c, [A[0], 0.45, A[2]], [B[0], 0.45, B[2]], W); line3(scr, c, A, [A[0], 0.45, A[2]], side === 'in' ? W : H); } }
  for (let d = 0; d < CO.LAP() - 1; d += CO.furlong()) { const p = wire - d, a = wp(p, 0.2), tall = d === CO.furlong() || d === 2 * CO.furlong() ? 2.4 : 1.6; for (let y = 0; y < tall; y += 0.4) line3(scr, c, [a[0], y, a[2]], [a[0], y + 0.4, a[2]], Math.round(y / 0.4) % 2 ? W : K); }
  { const a = wp(wire, 0.1), top = onScreen(c, [a[0], 3.2, a[2]]); line3(scr, c, a, [a[0], 3.2, a[2]], K); if (top) scr.disc(Math.round(top[0]), Math.round(top[1]), Math.max(1, Math.round((c.F * 0.3) / top[2])), W); }
  // things that stand up, far to near: the tote board, the grandstand, the gate, the runners
  const pp = painter(), depth = (pt) => { const v = onScreen(c, pt); return v ? v[2] : -1; };
  { const b = C(G.hw * 0.25, 0, -G.R * 0.8), wd = 20, hgt = 4.5, d = depth(b);
    if (d > 0) pp.add(d, () => { poly(scr, c, [[b[0] - wd / 2, 1.5, b[2]], [b[0] + wd / 2, 1.5, b[2]], [b[0] + wd / 2, 1.5 + hgt, b[2]], [b[0] - wd / 2, 1.5 + hgt, b[2]]], K); for (const s of [-1, 1]) line3(scr, c, [b[0] + s * wd * 0.4, 0, b[2]], [b[0] + s * wd * 0.4, 1.5, b[2]], K);
      if (c.at[2] < b[2]) return; text3(scr, c, [b[0], 4.6, b[2]], [1, 0, 0], [0, 1, 0], up(t('tv.br.track')), 0.3, W); if (o.board) text3(scr, c, [b[0], 2.6, b[2]], [1, 0, 0], [0, 1, 0], o.board, 0.45, wave(sec, 5) > 0 || !o.flash ? H : K); }); }
  { const z0 = G.far + 3, z1 = G.far + 20, x0 = -G.hw * 0.55, x1 = G.hw * 1.05, hgt = 11, d = depth(C((x0 + x1) / 2, 0, -z0)), crowd = (px, py) => { const n = hash(px * 13.7 + py * 7.3 + (o.hype > 0.6 ? Math.floor(sec * 6) : 0)); return n > 0.72 ? W : n > 0.5 ? H : n > 0.3 ? S : K; };
    if (d > 0 && !(c.at[2] > z0 - 1 && c.f[2] < 0)) pp.add(d + 6, () => { // (not from a camera stood in it, looking out)
      poly(scr, c, [C(x0, 0.8, -z0), C(x1, 0.8, -z0), C(x1, hgt, -z1), C(x0, hgt, -z1)], crowd); // (the steps of the stand, full of crowd)
      poly(scr, c, [C(x0, hgt + 3, -z0 - 4), C(x1, hgt + 3, -z0 - 4), C(x1, hgt + 4, -z1), C(x0, hgt + 4, -z1)], K); // (the roof)
      for (const x of [x0, x1]) poly(scr, c, [C(x, 0, -z0), C(x, 0, -z1), C(x, hgt + 4, -z1), C(x, hgt + 3, -z0 - 4), C(x, 0.8, -z0)], S);
      for (const x of [G.hw * 0.35, G.hw * 0.62]) { poly(scr, c, [C(x - 2, hgt + 4, -z1 + 2), C(x + 2, hgt + 4, -z1 + 2), C(x, hgt + 15, -z1 + 2)], W); poly(scr, c, [C(x - 2, hgt + 4, -z1 + 2), C(x + 2, hgt + 4, -z1 + 2), C(x + 2, hgt + 7, -z1 + 2), C(x - 2, hgt + 7, -z1 + 2)], H); } // (the twin spires)
      poly(scr, c, [C(x0, 0, -z0 + 0.6), C(x1, 0, -z0 + 0.6), C(x1, 0.9, -z0 + 0.6), C(x0, 0.9, -z0 + 0.6)], (px, py) => (hash(px * 3.1 + py) > 0.5 ? K : S)); // (the crowd on the rail)
    }); }
  if (o.gate) { const n = 12, tow = typeof o.gate === 'number' ? o.gate : 0, d = depth(wp(-0.7, CO.MID + tow)); // (tow: paths it has been drawn off to the outside, once the field is away)
    if (d > 0) pp.add(d - 0.3, () => { for (let k = 0; k <= n; k++) { const a = wp(-0.75, 0.5 + tow + (k * CO.PATHS) / n), b2 = wp(0.35, 0.5 + tow + (k * CO.PATHS) / n); line3(scr, c, a, [a[0], 1.5, a[2]], K); line3(scr, c, [a[0], 1.5, a[2]], [b2[0], 1.5, b2[2]], S); line3(scr, c, b2, [b2[0], 1.5, b2[2]], K); }
      const l = wp(0.35, 0.5 + tow), r = wp(0.35, CO.PATHS + 0.5 + tow); poly(scr, c, [[l[0], 1.5, l[2]], [r[0], 1.5, r[2]], [r[0], 1.9, r[2]], [l[0], 1.9, l[2]]], K); }); }
  return { pp, depth };
}

// ---------- the runners ----------
// who: { runners: [{ name, kind, num, silks, jockey: { name, animal }, … }] in post order, day }
const headTone = (animal) => [W, H, E, H, M, H, W, E, H, S, E, S][Math.max(0, ANIMALS.indexOf(animal))];
const gaitOf = (x) => x.gait || (x.gear === ASKED ? 'drive' : x.gear === SPENT ? 'tire' : x.gear === PULLED ? 'pull' : 'run');
const MARK = new Uint8Array(SW * SH);
// near enough for a jockey's own head to be built (nine pixels a length and up): further off it is a ball in its tone
const res9 = (c, pos) => { const v = onScreen(c, [pos[0], 0.5, pos[2]]); return !!v && c.F / v[2] >= 9; };
function runner(scr, c, who, x, sec, pp, depth) {
  const info = who.runners[x.i], pos = x.pos || wp(x.p, x.lat), d = depth(pos); if (d <= 0 || d > 420) return;
  pp.add(d, () => {
    const gait = gaitOf(x), fwd = x.fwd || fwdOf(x.p, x.lat), rate = gait === 'stand' ? 0.5 : gait === 'walk' ? 1 : 1.2 + (x.v ?? 4) * 0.28;
    const model = steed(info.kind, { phase: (sec * rate + x.i * 0.37) % 1, gait, flourish: x.flourish, garland: x.garland, low: x.low, mud: x.mud ?? (going.wet && x.p != null ? Math.min(1, Math.max(0, x.p) / CO.GOAL()) * (going.wet > 1 ? 1 : 0.6) : 0), jockey: x.jockey === false ? null : { silks: info.silks, animal: res9(c, pos) ? info.jockey?.animal : null, head: headTone(info.jockey?.animal), pose: x.pose || (gait === 'drive' ? 'drive' : gait === 'walk' || gait === 'stand' || gait === 'pull' ? 'sit' : 'crouch') } });
    const rt = [-fwd[2], 0, fwd[0]], sh = [[0.5, 0.2], [0.5, -0.2], [-0.5, -0.2], [-0.5, 0.2]].map(([a, b]) => [pos[0] + fwd[0] * a + rt[0] * b, 0.01, pos[2] + fwd[2] * a + rt[2] * b]);
    poly(scr, c, sh, shadowFill(scr, 1)); // (its shadow on the dirt: under a flier, clear of it)
    const res = drawSteed(scr, c, model, pos, fwd, MARK);
    if (res.px >= 9) outline(scr, MARK, res.box); else if (res.box) { const [x0, y0, x1, y1] = res.box; for (let y = y0; y <= y1; y++) MARK.fill(0, y * SW + x0, y * SW + x1 + 1); }
    // the dirt it kicks up; close in, the number on its cloth and its jockey's own head
    if (!model.flier && (gait === 'run' || gait === 'drive') && res.px >= 4) for (let k = 0; k < (going.wet > 1 ? 6 : 3); k++) { const pt = res.at([-0.55 - hash(k + Math.floor(sec * 12) + x.i) * 0.5, hash(k * 3 + Math.floor(sec * 12)) * (going.wet > 1 ? 0.5 : 0.25), (hash(k * 7 + x.i) - 0.5) * 0.3]); if (pt) scr.set(pt[0], pt[1], going.wet ? (k % 3 ? M : W) : W); } // (dust on a fast track; mud and a splash on an off one)
    if (res.px >= 24) { const cp = res.at([model.seat[0] - 0.04, model.seat[1] - 0.12, (c.r[0] * rt[0] + c.r[2] * rt[2] > 0 ? -1 : 1) * 0.2]); if (cp) { const s = String(info.num); scr.text(s, Math.round(cp[0] - textWidth(s) / 2), Math.round(cp[1]) - 2, K); } }
  });
}
function scene(scr, c, who, xs, sec, o = {}) {
  going.wet = Math.max(0, (who.day?.going | 0) - 1); // (1 muddy, 2 sloppy)
  const { pp, depth } = world(scr, c, sec, { ...o, day: who.day });
  for (const x of xs) runner(scr, c, who, x, sec, pp, depth);
  pp.flush();
}

// ---------- the cameras ----------
// The pan camera, high in the grandstand on the wire: turns with the front of the field (the leader to the sixth
// runner), tighter when they are bunched, wider when they are strung out, never so wide that a runner is a blob (a
// length is at least PAN.min pixels: the back markers run out of the picture first). The rest stand where the table
// in docs/BEASTRACE.md puts them, each on a lens that shows a runner at the size given here (pixels a length).
const PAN = { min: 5.2, max: 12.5, fit: 150, tight: 1.3 }, CLOSE = { turn: 13, back: 15, over: 12, head: [9, 20, 3900], gate: 0.9, wire: 0.72 };
const lensFor = (px, d) => 2 * Math.atan(SW / 2 / (px * d)); // the lens that shows a length `px` pixels long at distance d
function panCam(xs, lead, tight = 1) {
  const G = geo(), at = C(G.hw * 0.75, 15, -(G.far + 16)), ps = xs.map((x) => x.p).sort((a, b) => b - a), front = ps[0], back = ps[Math.min(ps.length - 1, 5)];
  const mid = wp((front + back) / 2 - 0.5, 3), d = Math.hypot(mid[0] - at[0], mid[2] - at[2], at[1]), px = Math.max(PAN.min, Math.min(PAN.max * tight, PAN.fit / Math.max(6, front - back + 4)));
  return camera(at, [mid[0], 0.8, mid[2]], lensFor(px, d), SW, PIC_H);
}
function camFor(cam, xs, lead) {
  const G = geo(), L = xs[lead] || xs[0], look = wp(L.p - 1.5, 3, 0.6), W_ = SW, Hh = PIC_H, f = CO.furlong();
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  if (cam === 'gate') return camera(wp(11, -3.2, 1), wp(1.5, 3.6, 0.5), CLOSE.gate, W_, Hh);
  if (cam === 'turn') { const at = wp(2 * f + 62, CO.PATHS + 5, 3.2); return camera(at, look, lensFor(CLOSE.turn, dist(at, look)), W_, Hh); }
  if (cam === 'back') { const at = wp(L.p + 1.5, CO.PATHS + 9, 1.8), lk = wp(L.p - 1.2, 2.2, 0.5); return camera(at, lk, lensFor(CLOSE.back, dist(at, lk)), W_, Hh); }
  if (cam === 'over') { const lk = wp(L.p - 4, 3, 0), a = CO.at(L.p - 4, 3), at = C(a.x + a.out[0] * 14, 44, a.z + a.out[1] * 14); return camera(at, lk, lensFor(CLOSE.over, dist(at, lk)), W_, Hh); }
  if (cam === 'head') { const at = C(G.hw * 1.3, 2.6, -(G.R + CO.pathGap() * 0.5)), lk = [look[0], 0.6, -(-(G.R))]; return camera(at, lk, lensFor(Math.max(CLOSE.head[0], Math.min(CLOSE.head[1], CLOSE.head[2] / (dist(at, lk) + 60))), dist(at, lk)), W_, Hh); }
  if (cam === 'wire') { const wx = CO.at(CO.wireAt()).x, at = C(wx + 0.5, 1.1, -(G.far + 6)), lk = C(wx - 2.5, 0.55, -(G.R)); return camera(at, lk, CLOSE.wire, W_, Hh); }
  return panCam(xs, lead, cam === 'tight' ? PAN.tight : 1);
}

// ---------- the overlay ----------
// the bug: LIVE or REPLAY as FastCar's; PHOTO and INQUIRY blinking, OFFICIAL and PADDOCK steady, in its place
function bug(scr, sec, mode = 'live') {
  fcBug(scr, sec, mode === 'live', mode === 'replay', t('tuner.beast')); if (mode === 'live' || mode === 'replay' || !mode) return;
  const l = up(t(`tv.br.bug.${mode}`)), w = textWidth(l) + 5, on = mode === 'official' || mode === 'paddock' || wave(sec, 6) > -0.2; scr.rect(SW - w, 0, w, 8, on ? W : K); scr.text(l, SW - w + 3, 1, on ? K : W);
}
// the running order along the bottom: every saddle-cloth number in the order they run, leader on the left, a gap in
// the row where the field has a gap of three lengths or more (hold: the first three, lit, after the wire)
function orderRow(scr, who, order, gaps = [], hold = 0) {
  scr.rect(0, 111, SW, 9, K); let x = 2;
  order.forEach((i, k) => {
    if (k && gaps[k]) x += 2; const info = who.runners[i], bg = TONES[info.silks?.body] ?? W, fg = bg === W || bg === H ? K : W, s = String(info.num), lit = hold && k < hold;
    scr.rect(x, 112, 10, 7, hold && !lit ? S : bg === K ? S : bg); scr.text(s, x + Math.round((10 - textWidth(s)) / 2), 113, hold && !lit ? M : fg); if (lit) scr.rect(x, 119, 10, 1, W);
    x += 11;
  });
}
// the bar above it: the leader and its lead, the clock, the fraction or the distance to run; under them the call
function bar(scr, left, right, line, sec, lineCol = W) {
  const y = 97; scr.rect(0, y, SW, 14, K); scr.rect(0, y, SW, 1, E);
  scr.text(left, 2, y + 2, W); if (right) scr.text(right, SW - 2 - textWidth(right), y + 2, H);
  if (textWidth(line) <= SW - 4) return scr.text(line, 2, y + 8, lineCol);
  const run = textWidth(line) + 24, x0 = 2 - Math.floor((sec * 26) % run); scr.text(line, x0, y + 8, lineCol); scr.text(line, x0 + run, y + 8, lineCol); // (a ticker when it is longer than the bar)
}
const tag = (who, i) => `${who.runners[i].num} ${up(who.runners[i].name)}`;
function callText(who, call) {
  if (!call) return '';
  return up(t(`tv.br.call.${call.key}`, { a: call.i != null ? tag(who, call.i) : '', b: call.y != null ? up(who.runners[call.y].name) : '', n: call.n ?? '', time: call.secs != null ? clockText(call.secs) : '', by: call.margin != null ? marginText(call.margin) : '' }));
}
function card(scr, title, lines, y0 = 8) {
  const h = 14 + lines.length * 7; scr.tone(8, y0 + 2, SW - 12, h, 1); scr.rect(6, y0, SW - 12, h, K); scr.rect(6, y0, SW - 12, 1, W); scr.rect(6, y0 + 1, SW - 12, 1, M); scr.rect(6, y0 + 9, SW - 12, 1, S); centred(scr, title, y0 + 3, W);
  lines.forEach((l, i) => scr.text(l, 10, y0 + 12 + i * 7, i === 0 ? W : H));
}
// the bugler: stood, the near arm up to the horn (the figure's eleven joints, ui/pix.js)
const BUGLER = [[0, -19], [0, -16], [0, -9], [-3, -13], [-4, -9], [4, -15], [6, -18], [-1, -5], [-2, 0], [1, -5], [2, 0]];
const ordinal = (k) => t(`tv.br.place.${Math.min(k, 3)}`, { n: k + 1 });

// ---------- the race show ----------
// show: raceShow(); who: the field ({ runners, day }), in post order.
export function beastChannel(show, who, { replay = false } = {}) {
  const bug = (scr, sec, mode = 'live') => liveBug(scr, sec, replay && (mode === 'live' || !mode) ? 'replay' : mode); // (replay: the race shown again, in the highlights)
  const r = show.r, bs = beatSecs(), fin = r.finish, off = fin.official, winner = off[0];
  const xsAt = (bf) => runnersAt(r, bf), gapsOf = (b, order) => order.map((i, k) => k > 0 && r.P[b * r.n + order[k - 1]] - r.P[b * r.n + i] >= 3);
  const wins = up(t('tv.br.call.wins', { a: tag(who, winner) })), deskless = (scr, sec, mode) => bug(scr, sec, mode);
  const overlay = (scr, sec, bf, call, mode, hold = 0) => {
    const b = Math.max(0, Math.min(r.B, Math.floor(bf))), order = hold ? off : orderAt(r, b), L = leaderAt(r, bf), fr = fractionAt(r, bf), lead = hold ? winner : L.lead;
    const left = hold ? `${tag(who, winner)}` : bf < 2 ? up(t('tv.br.derby')) : `${tag(who, lead)} ${up(marginText(marginOf(L.by)))}`;
    const run = toRun(r.P[b * r.n + order[0]]), right = `${fr && bf - fr.b < 5 / bs ? clockText(fr.secs) : clockText(clockAt(r, bf))} ${run > 0 ? `${run.toFixed(run < 2 ? 1 : 0)}F` : ''}`.trim();
    bar(scr, left.slice(0, 26), right, call, sec); orderRow(scr, who, order, gapsOf(b, order), hold); bug(scr, sec, mode);
  };
  return {
    total: show.total, show, finale: show.finale,
    draw(scr, sec) {
      const f = frame(show, sec), seg = f.seg, s = f.s;
      if (seg.kind === 'ad') return commercial(scr, seg, f.k, sec);
      const favs = who.runners.filter((x) => x.price != null).sort((a, b) => b.price - a.price).slice(0, 2).map((x) => `${x.num} ${x.odds}`).join('  '); // (the tote board before the race: the two favourites and their prices)
      if (seg.kind === 'bugle') {
        // the call to the post: a bugler in the infield, in front of the tote board
        const G = geo(), bx = G.hw * 0.25, c = camera(C(bx - 5, 1.6, -(G.R * 0.8 + 24)), C(bx, 3.2, -(G.R * 0.8)), 0.95, SW, PIC_H);
        scene(scr, c, who, [], sec, { hype: 0.4, board: favs });
        const j = snap(place(BUGLER, 58, 96, 1, 2).map(([x, y], k) => (k === 6 ? [x + Math.round(wave(sec, 9) * 0.6), y] : [x, y]))), an = who.runners[0].jockey?.animal ? ANIMALS[(ANIMALS.indexOf(who.runners[0].jockey.animal) + 5) % 12] : 'owl';
        scr.toneEllipse(58, 97, 14, 2, 1); figure(scr, j, { skin: H, suit: K, legs: W, shoes: K, sleeve: K }, 2, headFor(an, j, 1, 'stand', sec, 2));
        const [hx, hy] = j[6]; scr.line(hx, hy, hx + 16, hy - 5, W, 2); scr.disc(hx + 18, hy - 6, 3, W); scr.disc(hx + 19, hy - 6, 1, H); // (the horn, and its bell)
        if (wave(sec, 7) > 0) for (let k = 0; k < 3; k++) scr.set(hx + 24 + k * 4, hy - 9 - k * 2 + Math.round(wave(sec, 5, k)), W);
        bar(scr, up(t('tv.br.derby')), up(t(`tv.br.going.${GOINGS[who.day?.going | 0]}`)), up(t('tv.br.bugle')), sec); orderRow(scr, who, [...Array(r.n).keys()]); return bug(scr, sec);
      }
      if (seg.kind === 'jog' || seg.kind === 'back') {
        // round to the chute at a jog before the race; after it, the beaten walked back past the stands, heads low
        const jog = seg.kind === 'jog', list = jog ? [...Array(r.n).keys()] : off.slice(1), base = jog ? -16 + s * 1.9 : CO.wireAt() - 46 + s * 1.2;
        const xs = list.map((i, k) => ({ i, p: base - k * (jog ? 2.6 : 3.1), lat: jog ? 3 + (k % 2) : 3, gait: jog ? 'pull' : 'walk', low: !jog, v: jog ? 2 : 1.1, mud: jog ? 0 : undefined }));
        const mid = xs[Math.floor(xs.length / 2)], a = CO.at(mid.p, 3), c = jog ? camera(wp(8, CO.PATHS + 9, 4), [wp(mid.p, 3)[0], 0.6, wp(mid.p, 3)[2]], 0.75, SW, PIC_H) : camera(C(a.x + 2, 5, -(geo().far + 9)), C(a.x, 0.5, a.z), 0.75, SW, PIC_H);
        scene(scr, c, who, xs, sec, { gate: jog, hype: 0.4, board: jog ? favs : off.slice(0, 4).map((i) => who.runners[i].num).join(' ') });
        bar(scr, jog ? up(t('tv.br.derby')) : tag(who, winner), jog ? up(t('tv.br.furlongs', { n: Math.round(CO.GOAL() / CO.furlong()) })) : clockText(fin.secs), up(t(jog ? 'tv.br.jog' : 'tv.br.back')), sec); orderRow(scr, who, jog ? list : off, [], jog ? 0 : 3); return bug(scr, sec, jog ? 'live' : fin.photo ? 'photo' : 'live');
      }
      if (seg.kind === 'parade') {
        // the post parade: the field walking past the stands in post order; each runner in turn close up, with its card
        const each = seg.dur / (r.n + PARADE_INTRO / PARADE_EACH), intro = each * (PARADE_INTRO / PARADE_EACH), k = s < intro ? -1 : Math.min(r.n - 1, Math.floor((s - intro) / each));
        const base = CO.chute() + 60 + s * 1.1, xs = who.runners.map((_, i) => ({ i, p: base - i * 3.2, lat: 3, gait: 'walk', v: 1.2 }));
        const c = k < 0 ? camera(C(CO.at(base - 16).x, 9, -(geo().far + 14)), wp(base - 17, 3, 0.5), 0.7, SW, PIC_H) : (() => { const a = CO.at(xs[k].p, 3); return camera(C(a.x + 0.4, 0.95, -(geo().far + 1.6)), C(a.x, 0.55, a.z), 0.8, SW, PIC_H); })();
        scene(scr, c, who, xs, sec, { hype: 0.3, board: favs });
        const line = k < 0 ? up(t('tv.br.parade')) : up(t('tv.br.rider', { kind: t(`tv.br.kind.${who.runners[k].kind}`), jockey: who.runners[k].jockey.name, odds: who.runners[k].odds || '' }));
        bar(scr, k < 0 ? up(t('tv.br.derby')) : tag(who, k), k < 0 ? up(t(`tv.br.going.${GOINGS[who.day?.going | 0]}`)) : up(t('tv.br.post', { n: k + 1 })), line, sec); orderRow(scr, who, [...Array(r.n).keys()]); return bug(scr, sec);
      }
      if (seg.kind === 'load') {
        // loading: stall by stall from the rail out, the last one balking before it is led in
        const per = (seg.dur - 3) / r.n, xs = who.runners.map((_, i) => { const t1 = (i + 1) * per + (i === r.n - 1 ? 1.2 : 0), back = Math.max(0, t1 - s); return { i, p: -0.15 - back * 2.2 - (i === r.n - 1 && back > 0 && back < 1.2 ? Math.abs(wave(sec, 9)) * 0.3 : 0), lat: 0.5 + ((i + 0.5) * CO.PATHS) / r.n, gait: back > 0 ? 'walk' : 'stand', v: 1 }; });
        const c = s < seg.dur * 0.45 ? camera(wp(-9, CO.PATHS + 7, 3.4), wp(-2, 3.6, 0.5), 0.9, SW, PIC_H) : camFor('gate', xs, 0);
        scene(scr, c, who, xs, sec, { gate: true, hype: 0.5, board: favs });
        bar(scr, up(t('tv.br.derby')), up(t('tv.br.furlongs', { n: Math.round(CO.GOAL() / CO.furlong()) })), up(t(s > seg.dur - 3 ? 'tv.br.call.allIn' : 'tv.br.loading')), sec, s > seg.dur - 3 ? W : E); orderRow(scr, who, [...Array(r.n).keys()]); return bug(scr, sec);
      }
      if (seg.kind === 'race' || seg.kind === 'gallop') {
        const rs = sec - show.t0, bf = Math.min(r.B, rs / bs), xs = xsAt(bf), over = seg.kind === 'gallop', shot = over ? { cam: 'pan' } : shotAt(show, rs), L = leaderAt(r, bf);
        const c = camFor(shot.cam === 'pan' && toRun(xs[L.lead].p) < 1.3 ? 'tight' : shot.cam, xs, over ? winner : L.lead), stretch = toRun(xs[L.lead].p) < 1.6;
        if (over) xs[winner].pose = 'win';
        scene(scr, c, who, xs, sec, { gate: rs < 3 ? true : rs < 12 ? (rs - 3) * 1.3 : 0, hype: over || stretch || rs < 4 ? 0.9 : 0.3, board: orderAt(r, bf).slice(0, 4).map((i) => who.runners[i].num).join(' ') });
        const call = over ? (fin.photo ? up(t('tv.br.call.photo')) : wins) : callText(who, callAt(show, rs));
        return overlay(scr, sec, bf, call, over && fin.photo ? 'photo' : 'live', over && !fin.photo ? 3 : 0);
      }
      if (seg.kind === 'photo') {
        // the photo: the still at the wire, a line down the winner's nose
        const bf = fin.times[fin.order[0]], xs = xsAt(bf), wx = CO.at(CO.wireAt()).x, lk = C(wx - 0.6, 0.5, -geo().R + (xs[fin.order[0]].lat - CO.MID) * CO.pathGap()), c = camera(C(wx - 0.2, 0.9, -(geo().far + 5)), lk, 0.55, SW, PIC_H);
        scene(scr, c, who, xs, 0.3, { hype: 0.9 }); scr.tone(0, 0, SW, PIC_H, 1, (x, y) => (x + y) % 2 === 0);
        const nose = onScreen(c, wp(xs[fin.order[0]].p, xs[fin.order[0]].lat, 0)); if (nose && f.k > 0.35) scr.rect(Math.round(nose[0]) + Math.round(c.F / nose[2] * 0.72), 0, 1, PIC_H, W);
        bar(scr, up(t('tv.br.photo')), '', f.k > 0.6 ? up(t('tv.br.call.byMargin', { a: tag(who, fin.order[0]), by: marginText(marginOf(fin.margins[1])) })) : up(t('tv.br.call.photo')), sec); orderRow(scr, who, off, [], f.k > 0.6 ? 3 : 0); return bug(scr, sec, 'photo');
      }
      if (seg.kind === 'replay' || seg.kind === 'wire' || seg.kind === 'inquiry') {
        const bf = seg.from + (seg.to - seg.from) * f.k, xs = xsAt(bf), lead = seg.kind === 'inquiry' ? fin.inquiry.on : orderAt(r, bf)[0];
        scene(scr, camFor(seg.kind === 'replay' ? 'head' : seg.kind === 'wire' ? 'wire' : f.k < 0.5 ? 'over' : 'head', xs, lead), who, xs, sec, { hype: 0.8 });
        const inq = fin.inquiry, line = seg.kind === 'inquiry' ? up(t('tv.br.call.inquiry', { a: who.runners[inq.by].num, b: who.runners[inq.on].num })) : wins;
        bar(scr, tag(who, seg.kind === 'inquiry' ? inq.by : winner), clockText(fin.secs), line, sec); orderRow(scr, who, off, [], seg.kind === 'inquiry' ? 0 : 3); return bug(scr, sec, seg.kind === 'inquiry' ? 'inquiry' : 'replay');
      }
      // the cards: the stewards' ruling, the official order, the result
      if (seg.kind === 'ruling' || seg.kind === 'official' || seg.kind === 'result') {
        scr.fill(S); for (let y = 0; y < PIC_H; y++) for (let x = 0; x < SW; x++) if ((x - y + 400) % 14 < 5) scr.px[y * SW + x] = (x - y + 400) % 14 === 0 ? E : M;
        const inq = fin.inquiry, row = (i, k) => `${ordinal(k)} ${tag(who, i)}${k ? ` ${up(marginText(marginOf(fin.margins[fin.order.indexOf(i)] || 0.5)))}` : ''}`;
        if (seg.kind === 'ruling') card(scr, up(t('tv.br.stewards')), [up(t('tv.br.call.inquiry', { a: who.runners[inq.by].num, b: who.runners[inq.on].num })), inq.down ? up(t('tv.br.call.down', { a: tag(who, inq.by), n: off.indexOf(inq.by) + 1 })) : up(t('tv.br.call.stands'))], 26);
        else if (seg.kind === 'official') card(scr, `${up(t('tv.br.official'))}  ${clockText(fin.secs)}`, off.slice(0, 4).map(row), 18);
        else card(scr, up(t('tv.fc.result')), off.slice(0, 3).map((i, k) => `${ordinal(k)} ${tag(who, i)}  ${who.runners[i].pays?.[k] || ''}`).concat(r.fracs.length ? [up(t('tv.br.fractions', { times: r.fracs.map(clockText).join(' ') }))] : []), 18);
        bar(scr, up(t('tv.br.derby')), up(t('tv.final')), seg.kind === 'ruling' ? up(t(inq.down ? 'tv.br.call.down' : 'tv.br.call.stands', { a: tag(who, inq.by), n: off.indexOf(inq.by) + 1 })) : wins, sec); orderRow(scr, who, off, [], 3); return bug(scr, sec, seg.kind === 'ruling' ? 'inquiry' : 'official');
      }
      // the winner's circle: the garland over the beast, the jockey's arm up, the beast's own flourish
      const G = geo(), wx = CO.at(CO.wireAt()).x, pos = C(wx - 6, 0, -(G.far - 1.5)), c = camera(C(wx - 6 + Math.sin(f.k * 0.8) * 1.2, 0.9, -(G.far - 5.2)), [pos[0], 0.62, pos[2]], 0.6, SW, PIC_H);
      scene(scr, c, who, [{ i: winner, pos, fwd: [1, 0, 0], gait: 'stand', pose: wave(sec, 2.5) > -0.3 ? 'win' : 'sit', flourish: wave(sec, 1.3) > 0, garland: true }], sec, { hype: 0.9 });
      bar(scr, up(t('tv.br.circle')), clockText(fin.secs), wins, sec); orderRow(scr, who, off, [], 3); return bug(scr, sec, 'official');
    },
  };
}

// ---------- the paddock show, before the bet ----------
// show: paddockShow(); who: the field. Each runner in turn round the walking ring with its card; the desk; highlights
// from round the meet; the commercials.
function paddock(scr, who, k, s, sec) {
  const info = who.runners[k], a = 2.2 - s * 0.36, rad = 3.1, pos = [Math.cos(a) * rad, 0, Math.sin(a) * rad], fwd = [Math.sin(a), 0, -Math.cos(a)], c = camera([0.6, 1.25, 8.6], [0, 0.55, 0], 0.95, SW, PIC_H);
  scr.rect(0, 0, SW, PIC_H, H); const hy = 34; scr.rect(0, hy, SW, PIC_H - hy, E);
  // the paddock: trees and a rail of crowd behind, the ring's fence, its turf worn to a path
  for (let i = 0; i < 9; i++) { const x = 6 + i * 19 + Math.round(hash(i) * 6); scr.disc(x, hy - 12 - Math.round(hash(i + 3) * 5), 9, S); scr.disc(x - 3, hy - 16, 5, M); scr.rect(x - 1, hy - 5, 2, 6, K); }
  for (let x = 2; x < SW; x += 7) crowdHead(scr, x + Math.round(hash(x) * 2), hy - 3 + Math.round(hash(x + 5) * 2), ANIMALS[Math.floor(hash(x * 3) * 12)], hash(x + 1) > 0.5 ? 1 : -1, 0.5, false);
  scr.rect(0, hy + 1, SW, 1, W); scr.rect(0, hy + 2, SW, 1, S);
  const ring = (rr, y, col) => { for (let i = 0; i < 40; i++) { const u = (i / 40) * Math.PI * 2, v = ((i + 1) / 40) * Math.PI * 2; line3(scr, c, [Math.cos(u) * rr, y, Math.sin(u) * rr], [Math.cos(v) * rr, y, Math.sin(v) * rr], col); } };
  for (let i = 0; i < 40; i++) { const u = (i / 40) * Math.PI * 2, v = ((i + 1) / 40) * Math.PI * 2; poly(scr, c, [[Math.cos(u) * 2.6, 0, Math.sin(u) * 2.6], [Math.cos(v) * 2.6, 0, Math.sin(v) * 2.6], [Math.cos(v) * 3.6, 0, Math.sin(v) * 3.6], [Math.cos(u) * 3.6, 0, Math.sin(u) * 3.6]], dither(H, E, 3)); }
  ring(4.3, 0.5, W);
  const pp = painter(); runner(scr, c, who, { i: k, pos, fwd, gait: 'walk', v: 1.2 }, sec, pp, (pt) => { const v = onScreen(c, pt); return v ? v[2] : -1; }); pp.flush();
  // its card: number, name, kind and rider; record, form and style; the day
  const rec = info.record || [0, 0, 0, 0], form = info.form > 0 ? `+${info.form}` : `${info.form || 0}`;
  bar(scr, tag(who, k), up(t(`tv.br.kind.${info.kind}`)), up(s % 6.5 < 3.2 ? t('tv.br.card.rec', { jockey: info.jockey.name, starts: rec[0], wins: rec[1], places: rec[2], shows: rec[3] }) : t('tv.br.card.day', { style: t(`tv.br.style.${info.style}`), form, going: t(`tv.br.going.${GOINGS[who.day?.going | 0]}`), wind: t(`tv.br.wind.${(who.day?.wind | 0) + 1}`) })), sec);
  orderRow(scr, who, [...Array(who.runners.length).keys()]); scr.rect(2 + k * 11, 119, 10, 1, W); bug(scr, sec, 'paddock');
}
const liveBug = (...a) => bug(...a);
export function paddockChannel(show, who) {
  const seedish = who.runners.reduce((n, x) => n + x.num * 7 + x.name.length, 0), cast = [ANIMALS[seedish % 12], ANIMALS[(seedish + 5) % 12]], clips = new Map();
  return {
    total: Infinity, show,
    draw(scr, sec) {
      const f = frame(show, sec), seg = f.seg;
      if (seg.kind === 'ad') return commercial(scr, seg, f.k, sec);
      if (seg.kind === 'walk') return paddock(scr, who, seg.who, f.s, sec);
      if (seg.kind === 'desk') { scr.fill(K); studioWall(scr, sec); scr.rect(54, 12, 52, 32, K); scr.rect(56, 14, 48, 28, E); scr.rect(56, 14, 48, 1, H); up(t('tuner.beast')).split(' ').forEach((w, i) => centred(scr, w, 19 + i * 8, W));
        anchors(scr, f.s, sec, cast, up(t('tv.bug'))); return bottomLine(scr, t(`tv.br.desk.${seg.line}`, { going: t(`tv.br.going.${GOINGS[who.day?.going | 0]}`) })); }
      // a highlight: the stretch run of another race round the meet, from the pan camera, then the wire
      if (!clips.has(seg)) clips.set(seg, { runners: seg.card.runners.map((x, k) => ({ name: BEASTS[x.beast].name, kind: BEASTS[x.beast].kind, num: k + 1, silks: SILKS[k % SILKS.length], jockey: JOCKEYS[x.jockey] })), day: seg.card });
      const w2 = clips.get(seg), bf = seg.from + f.s / beatSecs(), xs = runnersAt(seg.r, bf), lead = orderAt(seg.r, bf)[0];
      scene(scr, camFor(toRun(xs[lead].p) < 0.25 ? 'wire' : 'tight', xs, lead), w2, xs, sec, { hype: 0.9 });
      const h = up(t('tv.highlights')); bar(scr, h, clockText(clockAt(seg.r, bf)), up(t('tv.br.desk.0', { going: t(`tv.br.going.${GOINGS[seg.card.going | 0]}`) })), sec); orderRow(scr, w2, orderAt(seg.r, bf)); bug(scr, sec, 'replay');
    },
  };
}
// a card's field as the pictures need it, from the stable as it stands in the tables (the lab and the stills: the game
// builds its own with the records and the odds, run.js beastWho())
export const castOf = (c) => ({ day: { going: c.going, wind: c.wind }, runners: c.runners.map((x, k) => { const b = BEASTS[x.beast]; return { name: b.name, kind: b.kind, num: k + 1, silks: SILKS[k % SILKS.length], jockey: JOCKEYS[x.jockey], record: [b.starts, b.wins, b.places, b.shows], form: b.form, style: styleOf(b), odds: '', pays: [] }; }) });
export { scene, camFor, world };
