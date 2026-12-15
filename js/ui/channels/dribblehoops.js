// DribbleHoops on the Sports Book's TV (docs/DRIBBLEHOOPS.md): draws a broadcast (sport/dribblehoops.js) at any
// moment, in six tones of green at 160 × 120. The court is a place in three dimensions (ui/fieldcam.js) and every camera
// is a spot in the building looking at it: the centre-court camera high on the near side, tracking the ball, tighter on
// a set offence and wider through the middle; and the close ones (low on a baseline, over a backboard, under the basket
// for a free throw, following a player or the ball, in front of a bench). Across the court from the main camera: the
// home bench, the announcers at their table, the visitors' bench, each coach on their feet, the home crowd behind.
// Every player is a hooper (ui/hooper.js): their own body, by their height and build, moving as basketball is played,
// with one of the twelve animals' heads. Everything here is a function of
// the moment, so the same second always draws the same picture.
import { chromeOf } from './chrome.js';
import { printFor } from '../kitprint.js';
import { fitWords } from '../fitwords.js';
import { stinger, stingerAt, replayEdges } from '../station.js';
import { W, E, S, K, H, M, darker, LADDER, screen, TV_W as SW, TV_H as SH, textWidth, SAFE_X, SAFE_Y } from '../pix.js';
import { frame } from '../../sport/packing.js';
import * as DH from '../../sport/dribblehoops.js';
import { HOOPS } from '../../content/hoopteams.js';
import { TUNING } from '../../content/tuning.js';
import { bodyOf, rigOf, move, mix, ballIn, RELEASE, timed, dunkKeys } from '../hooper.js';
import { commercial, anchors, hash, bottomLine, bigScreen, centred } from './packing.js';
import { hoopsCards } from '../../sport/stats.js';
import { sides, card, callTimes, preCard, callLine, deskNames } from './globall.js';
import { portrait } from '../portrait.js';
import { fanShot } from './highlights.js';
import { shotNote, seen } from '../intents.js';
import { studioDesk, teamStudio, washOut, scoreBoxes, underBar, scoreLine, lerp, mid, callText, studioMatch, deskOver } from './teamgame.js';
import { camera, onScreen, poly, line3 } from '../pix3d.js';
import { ground, stood, lineHalf, crowd, cast as castOn, setHouse, houseOf, LIGHT, setLight, shadowsOf } from '../fieldcam.js';
import { HEIGHT } from '../athlete.js';
import { composeAround } from '../compose.js';
import { followTrackAhead, liveliness } from '../follow.js';
import { inFrame } from '../targets.js';
import { stopPlan, shotIn } from '../cutaway.js';
import { clamp } from '../../util.js';
import { t } from '../../text.js';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], unit = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
const hump = (u) => Math.sin(Math.PI * clamp(u, 0, 1));
// (the referee: a striped shirt over black; the coaches and the announcers in dark suits)
const STRIPES = { skin: H, sleeve: W, suit: W, thigh: K, legs: K, shoes: K }, SUITED = { skin: H, sleeve: S, suit: S, thigh: S, legs: S, shoes: K };
const BOTH = { on: 'both' };

// ---------- the match's people ----------
// who: { teams: [two team indexes, the second at home], records, forms }. The home side changes tone if both wear the same.
export function people(who) { const sd = sides({ clubs: who.teams, records: who.records, forms: who.forms }, HOOPS); sd.ix = who.teams; sd.bare = sd.look.map((l) => ({ ...l, bare: true, sleeve: l.skin })); return sd; } // (a singlet: the arms and shoulders bare)
const man = (sd, team, id) => DH.playerOf(sd.ix[team], id);
// (a player as drawn: their side's colours on their own body)
const kitOf = (sd, tm, id) => { const p = man(sd, tm, id); return { side: tm, id, look: sd.bare[tm], pat: sd.pat[tm], accent: sd.accent[tm], print: printFor(sd.c[tm], p, sd.tone?.[tm] === 'light'), animal: p.animal, ft: p.ft, B: bodyOf(p) }; };
const short = (s) => fitWords(String(s).toUpperCase(), 20); // (whole words: A-4)

// ---------- the building ----------
// The court in the world: x along it from the middle, z across it (the main camera's side at +z), y up; feet.
const CX = DH.LEN / 2, CZ = DH.WID / 2, wx = (x) => x - CX, wz = (y) => CZ - y;
const HOOP_X = CX - DH.RIM, EDGE_X = CX + 9, EDGE_Z = CZ + 7;
// the floor: the boards, the lines, the paint, the centre circle; a dark apron round it
function floorTone(x, z, fp, vx, vz, se) {
  const ax = Math.abs(x), az = Math.abs(z); if (ax > EDGE_X || az > EDGE_Z) return -1;
  const lx = lineHalf(fp, vx, vz, se, 1, 0, 0.28), lz = lineHalf(fp, vx, vz, se, 0, 1, 0.28), ring = (cx, cz, r) => { const dx = ax - cx, dz = z - cz, d = Math.hypot(dx, dz) || 1; return Math.abs(d - r) < lineHalf(fp, vx * Math.sign(x || 1), vz, se, dx / d, dz / d, 0.28); };
  if ((az <= CZ + lz && Math.abs(ax - CX) < lx) || (ax <= CX + lx && Math.abs(az - CZ) < lz)) return W;
  if (ax > CX || az > CZ) return S;
  if (ax < lx || ring(0, 0, 6)) return W;
  const base = CX - ax;
  if (az < DH.CORNER ? base > 14.2 && ring(HOOP_X, 0, DH.ARC) : Math.abs(az - DH.CORNER) < lz && base <= 14.2) return W; // (the arc, straight in the corners)
  if (base <= DH.PAINT_L && az <= DH.PAINT_W / 2) return Math.abs(base - DH.PAINT_L) < lx || Math.abs(az - DH.PAINT_W / 2) < lz ? W : M;
  if (base > DH.PAINT_L && ring(CX - DH.PAINT_L, 0, 6)) return W;
  return Math.hypot(ax, z) < 6 ? E : H;
}
// what is round the floor: the boards along its edge, the crowd rising behind them (the home side's: up for its own
// big moments, sat for the visitors'), the dark of the roof
// mood: { hype, cheer, jeer (a basket or a call against the home side), ft: { s: the end, home: whose } (a free throw
// being taken: behind that basket the crowd waves at a visitor and holds still for one of its own) }
function arena(sd, sec, mood) {
  const light = sd.tone[1] === 'light', { hype, cheer } = mood; let end = 0;
  const lively = (r) => (mood.ft && end === mood.ft.s ? (mood.ft.home ? false : r < 0.7 && 'wave') : mood.jeer ? r < 0.4 && 'jeer' : cheer === 1 ? r < 0.2 + hype * 0.7 : cheer === 0 ? r < 0.03 : r < hype * 0.35);
  return (ox, oy, oz, dx, dy, dz, px, py, k) => {
    let best = Infinity, along = 0;
    for (const [axis, lim] of [[0, EDGE_X], [0, -EDGE_X], [1, EDGE_Z], [1, -EDGE_Z]]) {
      const o = axis ? oz : ox, d = axis ? dz : dx; if (d * lim <= 1e-9) continue; // (only a stand the ray is heading out through: a camera up in one stand looks across at the other, not at the heads round it)
      const tt = (lim - o) / d; if (tt <= 0 || tt >= best) continue;
      const u = axis ? ox + dx * tt : oz + dz * tt; if (Math.abs(u) > (axis ? EDGE_X : EDGE_Z) + 0.01) continue;
      best = tt; along = u + (axis ? 300 : 700) + (lim > 0 ? 0 : 1300); end = axis ? 0 : Math.sign(lim);
    }
    if (best === Infinity) return K;
    const h = oy + dy * best; if (h < 0) return S;
    if (h < 3) { const n = Math.floor(along / 14), f = along / 14 - n, kk = ((n % 4) + 4) % 4; return h > 2.6 ? H : f < 0.04 ? K : [M, K, S, E][kk] === K && h > 0.9 && h < 2 && f > 0.2 && f < 0.75 ? W : [M, K, S, E][kk]; }
    if (h > 40) return K;
    const c = crowd(along / 1.5, (h - 3) / 1.5, best * k > 1.1 && (best * k) / 1.5 / 0.85, px, py, light, lively, sec, 0.85); // (small: no bigger than the people on the benches in front of them, and no two rows alike)
    return h > 24 ? darker(c) : c;
  };
}
// a basket: the support, the backboard, the rim and the net, the shot clock over it. The net is a mesh that hangs from
// the rim, drawn in two halves (the far one before whatever is under the basket, the near one after) so a ball dropping
// through is inside it. swish (0 … 1, or −1): a ball going through: the net bulges round it on the way down and kicks up after.
// DB-34 kick (after the ball has gone through: { u: 0 … 1 over the kick, dunk, clean }): the net snaps back up and flicks
// out, the hem over where it hangs, and sways till it settles; a dunk pulls it hardest and shakes the rim; for its first
// moments it is drawn bold, so a basket is seen from up in the stand
function basket(scr, c, list, s, clock, swish, sec, kick = null) {
  const bx = s * (CX - 4), rx = s * HOOP_X, d = onScreen(c, [rx, 10, 0]), g = onScreen(c, [rx, 0, 0]); if (!d) return;
  seen(scr, 'goal', d[0], d[1]); // (the rim: what a graphic must keep off, A-13)
  const depth = g ? g[2] : d[2], fine = c.F / d[2] > 2.4, N = fine ? 12 : 8, RINGS = fine ? 4 : 2, live = swish >= 0, ku = kick ? clamp(kick.u, 0, 1) : 1, dunk = kick?.dunk;
  // (BP-6 a miss off the iron: kick.rattle: the rim rings and the net is jostled, less than a make's kick, never bold)
  const rat = kick?.rattle, amp = kick ? (rat ? 0.28 : dunk ? 0.8 : kick.clean ? 1.05 : 0.75) : 0, L = kick ? amp * (Math.sin(Math.PI * Math.min(1, ku * 2.4)) * (1 - ku) ** 1.2 + 0.35 * Math.sin(ku * 19) * (1 - ku) ** 2) : 0, bold = kick && !rat && ku < 0.34;
  const shake = (kick && (dunk || rat) ? (1 - ku) : 0) * (rat ? 0.08 : 0.14) * Math.sin(sec * 55);
  const at = (i, ring) => { const tt = ring / RINGS, a = (i / N) * Math.PI * 2, pull = live ? (dunk ? 0.6 : 0.3) * hump(swish) * tt : 0, r = lerp(0.75, 0.42, tt ** 0.7) + (live ? 0.3 * Math.exp(-(((tt - swish * 1.5) / 0.3) ** 2)) : 0) + Math.max(0, L) * 0.5 * tt;
    return [rx + Math.cos(a) * r, 10 - 1.55 * tt - pull + L * 1.4 * tt ** 1.4 + (ring === 0 ? shake : shake * (1 - tt)), Math.sin(a) * r + (live || kick ? Math.sin(sec * 28 + ring) * 0.1 * tt * (kick ? 1 - ku : 1) : 0)]; };
  const nearSide = (i) => { const a = ((i + 0.25) / N) * Math.PI * 2; return Math.cos(a) * (c.at[0] - rx) + Math.sin(a) * c.at[2] > 0; };
  const net = (front) => { for (let i = 0; i < N; i++) { if (nearSide(i) !== front) continue;
    for (let ring = 0; ring < RINGS; ring++) { if (fine) { line3(scr, c, at(i, ring), at(i + 0.5, ring + 1), W); line3(scr, c, at(i + 1, ring), at(i + 0.5, ring + 1), W); } else line3(scr, c, at(i, ring), at(i, ring + 1), W); if (bold) line3(scr, c, at(i, ring + 0.5), at(i + 1, ring + 0.5), W); }
    if (fine || bold) line3(scr, c, at(i + 0.5, RINGS), at(i + 1.5, RINGS), bold ? W : H);
    line3(scr, c, at(i, 0), at(i + 1, 0), K); } };
  list.add(depth + 1.3, () => {
    line3(scr, c, [s * (CX + 4), 0, 0], [s * (CX + 4), 11.5, 0], S); line3(scr, c, [s * (CX + 4), 11.5, 0], [bx, 11.5, 0], S);
    poly(scr, c, [[bx, 9.5, -3], [bx, 13, -3], [bx, 13, 3], [bx, 9.5, 3]], W);
    for (const [a, b2] of [[[bx, 10, -1], [bx, 11.5, -1]], [[bx, 11.5, -1], [bx, 11.5, 1]], [[bx, 11.5, 1], [bx, 10, 1]], [[bx, 9.5, -3], [bx, 9.5, 3]]]) line3(scr, c, a, b2, M);
    line3(scr, c, [bx, 10, 0], [rx - s * 0.75, 10, 0], K); net(false);
    const top = onScreen(c, [bx, 14.4, 0]);
    if (top && clock != null && top[2] < 150) { const str = String(Math.max(0, Math.ceil(clock))), w = textWidth(str) + 3; scr.rect(Math.round(top[0] - w / 2), Math.round(top[1]) - 3, w, 7, K); scr.text(str, Math.round(top[0] - w / 2) + 2, Math.round(top[1]) - 2, clock < 5 ? W : H); }
  });
  list.add(depth - 1.3, () => net(true));
}
// a slab in the world (a bench, the announcers' table): its top and the face toward us
function slab(scr, c, list, x0, x1, z0, z1, h, top, face) {
  const d = onScreen(c, [(x0 + x1) / 2, h, (z0 + z1) / 2]); if (!d) return;
  list.add(d[2] + 0.3, () => { const zf = c.at[2] > z1 ? z1 : z0; poly(scr, c, [[x0, 0, zf], [x0, h, zf], [x1, h, zf], [x1, 0, zf]], face); poly(scr, c, [[x0, h, z0], [x0, h, z1], [x1, h, z1], [x1, h, z0]], top); });
}
// DB-39 the ball: two tones, lit from above (H) and in its own shade below (E), with its seams (S): the two great circles
// round it and the two curved ones, drawn on the sphere as the camera sees it, turned by its spin. spin: { c (the
// camera), a (the spin's axis, a unit vector in the world), th (how far round it has turned) }, or none (held: as it lies).
// the spin of a ball going at v (world, feet a second): backspin (a shot, a pass: the top of the ball turning back toward
// whoever let it go) at about two turns a second, or rolling forward at its speed over its radius (a loose ball), at
// most four turns a second; its axis level and square to the way it goes. How far round it has turned is by the clock.
export const BACKSPIN = 2.2 * 2 * Math.PI, MAX_ROLL = 4 * 2 * Math.PI;
export function spinOf(c, s, sec) {
  if (!s) return null; const [vx, , vz] = s.v, h = Math.hypot(vx, vz); if (h < 0.5) return null;
  const roll = [vz / h, 0, -vx / h]; // (up × the way it goes, level: a ball turning about it rolls forward)
  const rate = s.kind === 'back' ? -BACKSPIN : Math.min(MAX_ROLL, Math.hypot(...s.v) / 0.42);
  return { c, a: roll, th: rate * sec };
}
const LIT = (() => { const l = [-0.35, 0.85, 0.4], n = Math.hypot(...l); return l.map((v) => v / n); })();
export function hoopBall(scr, x, y, r, spin = null) {
  if (scr.note('ball', x, y)) return;
  scr.disc(x, y, r + 1, K);
  const c = spin?.c, R = r + 0.5, w = clamp(0.8 / R, 0.13, 0.42), a = spin?.a, th = spin?.th || 0, ct = Math.cos(th), st = Math.sin(th);
  for (let py = -r; py <= r; py++) for (let px = -r; px <= r; px++) {
    const dx = px / R, dy = py / R, d2 = dx * dx + dy * dy; if (d2 > 1) continue;
    const nz = Math.sqrt(1 - d2);
    // the surface's normal in the world: right, up, and back toward the camera (a camera-less ball faces straight on)
    const n = c ? [dx * c.r[0] - dy * c.u[0] - nz * c.f[0], dx * c.r[1] - dy * c.u[1] - nz * c.f[1], dx * c.r[2] - dy * c.u[2] - nz * c.f[2]] : [dx, -dy, nz];
    // turned back by the spin into the ball's own frame (Rodrigues), where the seams are fixed
    let q = n; if (a && th) { const an = a[0] * n[0] + a[1] * n[1] + a[2] * n[2], cr = [a[1] * n[2] - a[2] * n[1], a[2] * n[0] - a[0] * n[2], a[0] * n[1] - a[1] * n[0]]; q = [0, 1, 2].map((j) => n[j] * ct - cr[j] * st + a[j] * an * (1 - ct)); }
    const seam = Math.abs(q[0]) < w || Math.abs(q[1]) < w || Math.abs(Math.abs(q[2]) - 0.72) < w * 0.8;
    const lit = n[0] * LIT[0] + n[1] * LIT[1] + n[2] * LIT[2] > -0.05;
    scr.set(x + px, y + py, seam ? (lit ? S : K) : lit ? (r <= 1 && px === 0 && py === 0 ? W : H) : E);
  }
}

// ---------- the ball's flight to the basket ----------
// DB-32: every shot goes up over the rim and comes down into it from above. The top of the arc over the rim, by the shot
// (feet); the ring's and the ball's radius.
export const APEX = { ft: 4, close: 4, hook: 5, mid: 4.6, three: 5.6, deep: 6.6, layup: 1.4 }, RING_R = 0.75, BALL_R = 0.42;
// a ball's flight from a to b ([x, y, height]) whose top is `top` high: along the floor at an even speed, its height a
// parabola through that top (v 0 … 1)
export function arcOf(a, b, top) {
  const D = b[2] - a[2], A = Math.max(top - a[2], D + 0.3, 0.3), B2 = 2 * (A + Math.sqrt(Math.max(0, A * (A - D))));
  return (v) => [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v, a[2] + B2 * v + (D - B2) * v * v];
}
// the rebound a missed shot's event leads to (its landing: where the sim sent the carom), so the shot comes off the rim
// the way the rebound then goes, with no jump at the cut
const CAROM = new WeakMap();
function caroms(bc) { let shot = null; for (const b of bc.beats) { const e = b.e; if (!e) continue; if (e.act === 'shot' || e.act === 'ft') shot = e; else if (e.act === 'reb' && shot && !e.bat && e.land) { CAROM.set(shot, e.land); shot = null; } } }
// where a miss comes off: up off the side of the rim it caroms toward (the rebound starts from here). land: where the sim
// sent it (BP-4: off the front, short; off the back, long or across to the weak side), else out over the front
export const offRim = (r, land = null) => { const d = land ? [land[0] - r[0], land[1] - r[1]] : [r[0] > CX ? -1 : 1, 0], n = Math.hypot(d[0], d[1]) || 1; return [r[0] + (d[0] / n) * 1.6, r[1] + (d[1] / n) * 1.6, 11.4]; };
// A shot's flight from the hand (from) to the basket (rim: [x, y, 10]): made, down into the middle of the ring; missed, onto
// the front or the back of it. DB-33 off the glass (bank): to the top corner of the square nearest the shooter, then down
// into the ring. → { fly: v → [x, y, h], end, glass }
export function flightOf(kind, from, rim, bank, made, seed = 0) {
  const top = kind === 'dunk' ? Math.max(from[2], 10.6) + 0.15 : rim[2] + (APEX[kind] ?? 4.6), toward = unit([from[0] - rim[0], from[1] - rim[1]]), front = hash(seed * 13 + 7) < 0.55 ? 1 : -1;
  const end = made ? [rim[0], rim[1], kind === 'dunk' ? 10.2 : 10.15] : [rim[0] + toward[0] * front * (RING_R + 0.1), rim[1] + toward[1] * front * (RING_R + 0.1), 10 + BALL_R + 0.03];
  if (!bank) return { fly: arcOf(from, end, top), end };
  const glass = [rim[0] + (rim[0] > CX ? 1 : -1) * 1.25, rim[1] + (from[1] > rim[1] ? 1 : -1) * 0.85, 11.15];
  const f1 = arcOf(from, glass, Math.max(glass[2] + 0.45, kind === 'layup' ? 11.6 : rim[2] + 2.6)), f2 = arcOf(glass, end, glass[2] + 0.1);
  return { fly: (v) => (v < 0.8 ? f1(v / 0.8) : f2((v - 0.8) / 0.2)), end, glass };
}
const seedOf = (e) => Math.round((e.t || 0) * 10) + (e.who ?? 0) * 7 + (e.q || 0) * 1000;

// ---------- who is where, doing what ----------
// One beat at k (0 … 1) → what the ten players are doing ({ [side × 5 + place]: { mv: the move (ui/hooper.js), u: how far
// through it, up, top, face } }) and where the ball is: [x, y, height] (court feet), or { tm, i }: in that player's hands.
// at(side, place): where each stands now; G(side, place, move, o, from, facing): where the ball is in their hands in a move.
function verbs(b, k, sec, at, G) {
  const e = b.e, who = {}, off = e && e.off >= 0 ? e.off : b.off, def = 1 - off, q = b.q; let net = -1, ref = null, spin = null;
  const set = (tm, i, o) => { if (tm >= 0 && i >= 0) who[tm * 5 + i] = o; };
  const hp = off >= 0 ? DH.hoopOf(off, q) : [CX, CZ], has = (tm, i) => ({ tm, i }), REF = { ref: true }, S2 = k * b.dur;
  let ball = b.has && b.has[0] >= 0 && b.has[1] >= 0 ? has(b.has[0], b.has[1]) : null;
  const refAt = (kk) => (b.r0 ? mid(b.r0, b.r1 || b.r0, clamp(kk, 0, 1)) : [CX, -1.5]);
  // DB-29 the walk to the line: the ball tossed to the referee by whoever has it, and jogged to the baseline
  if (b.kind === 'lineup' && b.p0) {
    const h = b.has && b.has[0] >= 0 ? [b.p0[b.has[0] * 10 + b.has[1] * 2], b.p0[b.has[0] * 10 + b.has[1] * 2 + 1]] : null, w = Math.min(0.6, b.dur * 0.25) / b.dur;
    if (h && k < w) { const a = [...h, 3.6], r = [...refAt(w), 4]; ball = flownTo(a, r, k / w, Math.hypot(a[0] - r[0], a[1] - r[1]) / 14); if (k > w * 0.7) ref = { arms: 'catch' }; }
    else { ball = REF; ref = { arms: 'chin' }; }
    return { who, ball, net, ref };
  }
  if (!e || !b.p1 || b.kind !== e.act) return { who, ball, net, ref };
  const hk = e.rt && e.hold ? clamp(e.hold / b.dur, 0, 0.9) : e.act === 'inb' && e.hand ? clamp(e.hand / b.dur, 0, 0.9) : e.still && e.act === 'inb' ? clamp(e.still / b.dur, 0, 0.9) : 0, go = k >= hk, u = go ? (k - hk) / (1 - hk) : 0;
  const start = (tm, i) => [b.p0[tm * 10 + i * 2], b.p0[tm * 10 + i * 2 + 1]], end = (tm, i) => [b.p1[tm * 10 + i * 2], b.p1[tm * 10 + i * 2 + 1]], gap = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1]);
  const pace = (tm, i) => gap(start(tm, i), end(tm, i)) / Math.max(0.2, b.dur);
  // the marker: broken down with the arms spread while it is sized up; then a reach, a hand up, a slide, or giving ground
  const marker = (m, pick) => set(def, m, { mv: !go ? 'guard' : pick === 'steal' ? 'reach' : pick === 'block' ? 'hand' : e.res === 'gain' || e.res === 'by' ? 'retreat' : 'slide', face: at(off, e.who ?? e.c) });
  // (sizing it up, stood with a marker on them: a shoulder to the marker and the ball bounced low on the far hand; the
  // dribble gone: held at the hip in both. Still coming, or nobody on them yet: dribbling, facing the way they are going)
  const sized = (c, m) => { const on = m >= 0 && gap(at(off, c), at(def, m)) < 7; set(off, c, e.dead ? { mv: 'triple', face: on ? at(def, m) : hp } : on && pace(off, c) < 2.5 && gap(at(off, c), at(def, m)) < 3 ? { mv: 'protect', face: at(def, m) } : { mv: 'dribble', press: m >= 0 ? clamp((11 - gap(at(off, c), at(def, m))) / 8, 0, 1) : 0, face: on ? at(def, m) : undefined }); if (on) marker(m, null); return has(off, c); };
  // a ball in flight from a to b2 ([x, y, height]): higher the further it goes
  const flown = (a, b2, v, arc) => flownTo(a, b2, v, arc);
  // (… and one off the floor: down to it two thirds of the way there, and up)
  const skipped = (a, b2, v) => { const fl = [...mid(a, b2, 0.62), 0.42]; return v < 0.62 ? flown(a, fl, v / 0.62, 0) : flown(fl, b2, (v - 0.62) / 0.38, 0.3); };
  // made: down through the net (net: how far through); missed: off the rim, up and out over the front of it
  const rimOf = (tm) => { const r = DH.hoopOf(tm, q); return [r[0], r[1], 10]; }, through = (r, v) => { net = clamp(v, 0, 1); return [r[0], r[1], lerp(10.15, 1.2, clamp(v, 0, 1))]; };
  const offOf = (from, r, v) => flown(from, offRim(r, e && CAROM.get(e)), clamp(v, 0, 1), 0.7);
  // a defender gone to a shooter: up against them as the shot goes up, and back to their own spot after
  const upTo = (i, sh, rim, d) => { const w = clamp(u * 2.4, 0, 1) * clamp((1 - u) / 0.15, 0, 1), to = toward(at(off, sh), rim, d); return mid(at(def, i), to, w * w * (3 - 2 * w)); };
  if (e.act === 'adv') { set(off, e.who, { mv: e.brk ? 'push' : 'dribble' }); ball = has(off, e.who); if (e.mk >= 0 && gap(at(off, e.who), at(def, e.mk)) < 9) set(def, e.mk, { mv: pace(def, e.mk) > 1 ? 'retreat' : 'guard', face: at(off, e.who) }); }
  else if (e.act === 'play' || e.act === 'cut') ball = e.act === 'play' ? sized(e.who, e.by ?? -1) : has(off, e.c);
  else if (e.act === 'screen') { ball = k < 0.7 ? sized(e.who, e.by) : has(off, e.who); if (k >= 0.7) set(off, e.who, { mv: 'drive' }); if (k > 0.55) set(off, e.scr, { mv: 'screen', face: at(def, e.by) }); }
  else if (e.act === 'face') {
    if (!go) ball = sized(e.who, e.by);
    else { // DB-36 the move reads, and so does the defender
      const c0 = start(off, e.who), c1 = end(off, e.who), m0 = at(def, e.by), moved = sub(c1, c0), stood = !e.move;
      let mv = 'drive';
      if (e.res === 'strip') mv = u > 0.45 ? 'stumble' : 'drive'; // (the ball poked away: reaching back after it)
      else if (e.res === 'stop') mv = 'jumpstop'; // (pulled up: a jump stop, the ball up in both hands, a pivot looking for the pass)
      else if (e.pick === 'juke') mv = e.res === 'stay' && u > 0.65 ? 'triple' : e.jk === 'spin' ? 'spin' : e.jk === 'side' ? 'sidestep' : stood ? 'juke' : 'drive';
      set(off, e.who, { mv, u, face: mv === 'drive' && !stood ? null : m0 });
      if (e.res === 'dodge') { // the wrong way: a lunge to the side of the fake, a hand where the ball was, then the turn to recover
        const away = unit(moved[0] || moved[1] ? [-moved[0], -moved[1]] : [0, 1]), hd = unit(sub(c0, m0)), lat = [hd[1], -hd[0]], w = hump(clamp(u / 0.8, 0, 1));
        set(def, e.by, { mv: 'bite', u, fall: !!e.big, side: Math.sign(away[0] * lat[0] + away[1] * lat[1]) || 1, face: c0, at: [m0[0] + away[0] * 1.8 * w, m0[1] + away[1] * 1.8 * w] });
      } else if (e.res === 'stay') set(def, e.by, { mv: 'slide', face: c0 });
      else if (e.res === 'stop') set(def, e.by, { mv: u < 0.3 ? 'slide' : 'screen', face: c0 }); // (stepped across, the feet set)
      else if (e.res === 'strip') set(def, e.by, { mv: u < 0.45 ? 'reach' : 'dribble', face: u < 0.45 ? c0 : DH.hoopOf(def, q) }); // (poked away, scooped up, turned up the floor)
      else if (e.res === 'by') set(def, e.by, { mv: u < 0.3 ? 'reach' : 'run', v: 13, face: u < 0.3 ? c0 : at(off, e.who) }); // (the hips turned open: chasing from behind)
      else if (e.res === 'gain') set(def, e.by, { mv: 'retreat', face: c0 }); // (shoulder into chest: pushed back a step, still in front)
      else marker(e.by, e.def);
      ball = e.res === 'strip' && u > 0.45 ? has(def, e.by) : has(off, e.who);
    }
  } else if (e.act === 'fetch') { // DB-35 the ball down through the net, a bounce or two, and still under the basket; the referee jogs to it and picks it up
    const r = DH.hoopOf(1 - off, q), drop = [r[0], r[1], 1.2], spot = [...e.at, BALL_R], near = gap(refAt(k), e.at) < 1.6 && k > 0.6;
    ball = near ? REF : S2 < 0.25 ? flown(drop, [...mid(r, e.at, 0.4), BALL_R], S2 / 0.25, 0) : S2 < 0.7 ? flown([...mid(r, e.at, 0.4), BALL_R], spot, (S2 - 0.25) / 0.45, 1.1) : S2 < 1 ? flown(spot, spot, (S2 - 0.7) / 0.3, 0.35) : spot;
    ref = near ? { mv: 'knees', arms: 'chin' } : { face: e.at };
  } else if (e.act === 'carry') { ball = REF; ref = { arms: 'chin' }; set(off, e.who, { mv: 'run' }); }
  else if (e.act === 'pass' || e.act === 'inb') {
    const low = e.act === 'pass' && e.low && e.res === 'ok', mv = e.act === 'inb' ? 'over' : low ? 'bounce' : 'pass', from = start(off, e.who), to2 = e.res === 'ok' ? end(off, e.to) : e.res === 'cut' ? end(def, e.by) : mid(from, end(off, e.to), 0.4), hc = low ? 0.05 : clamp(0.5 + (hash(seedOf(e) * 3 + 1) - 0.5) * 0.7, 0, 1), to = [...toward(to2, from, 1.3), e.res === 'tip' ? 1 : 3.1 + hc * 2.4], len = gap(to, from);
    if (!go) ball = e.act === 'inb' ? has(off, e.who) : sized(e.who, e.mk);
    else {
      if (e.act === 'pass' && e.mk >= 0 && e.def) marker(e.mk, e.def);
      const far = clamp((len - 8) / 30, 0, 1); // (FT-7 how long a pass it is: a flick at 8 feet, the whole body at 38)
      set(off, e.who, { mv, u, face: to, far });
      if (e.res === 'ok' && u > 0.55) set(off, e.to, { mv: 'catch', face: from, high: hc }); if (e.res === 'cut' && u > 0.5) set(def, e.by, { mv: 'reach', face: from });
      const r = RELEASE[mv], v = (u - r) / (1 - r), let2 = () => G(off, e.who, mv, { u: r, far }, at(off, e.who), to);
      ball = u < r ? has(off, e.who) : low ? skipped(let2(), to, v) : flown(let2(), to, v, e.res === 'tip' ? 3 : len / 14);
    }
    if (e.act === 'inb' && !go) set(off, e.who, { mv: 'held' });
    if (e.act === 'inb' && e.kind === 'base' && !go) { if (k < hk * 0.55) { ball = REF; ref = { mv: 'stand', arms: 'catch', face: at(off, e.who) }; } else ref = { mv: 'stand', face: at(off, e.who) }; } // (DB-35: the referee hands it to the inbounder)
  } else if (e.act === 'shot') {
    const sh = e.who, rim = rimOf(off), made = e.res === 'make' || e.res === 'and1', near = e.kind === 'dunk' || e.kind === 'layup', d = gap(rim, start(off, sh)), on = e.by >= 0 && e.look !== 'open', seed = seedOf(e);
    if (!go) ball = sized(sh, e.by ?? -1);
    else if (near) { // run in and up: laid in (off the glass from the side), or thrown down; whoever is there goes up with them, bodies together
      // (a take-off from the game: where along the run they pick it up and leave the floor, from the distance it puts them at)
      const dEnd = gap(rim, end(off, sh)), span2 = Math.max(0.5, d - dEnd), tk = e.take ? { gather: clamp((d - e.take - e.gather) / span2, 0, 0.9), take: clamp((d - e.take) / span2, 0.05, 0.95), reach: e.take } : {};
      const style = e.kind === 'dunk' ? dunkStyle(e) : null, KK = dunkKeys(e.kind, style), uu = timed(KK, u, tk), rawAt = (x) => { let a = 0, z = 1; for (let n = 0; n < 20; n++) { const m = (a + z) / 2; if (timed(KK, m, tk) < x) a = m; else z = m; } return (a + z) / 2; }; // (rawAt: the beat's own clock where the move's reaches x)
      const r = RELEASE[e.kind], mine = { mv: e.kind, u, ...tk }, rise = hump((uu - 0.38) / 0.52), was = (u0) => G(off, sh, e.kind, { u: u0, ...tk }, mid(start(off, sh), end(off, sh), hk + u0 * (1 - hk)), rim);
      set(off, sh, e.res === 'charge' && u > 0.5 ? { mv: 'stumble', face: rim } : { ...mine, face: rim, style, brk: e.brk });
      // (DR-45: a block is at the hand, on the way up: never a ball on its way down)
      const path = uu >= r && e.res !== 'charge' && e.res !== 'block' ? flightOf(e.kind, was(rawAt(r)), rim, !!e.bank, made, seed) : null;
      ball = e.res === 'charge' ? has(off, sh) : e.res === 'block' && u > 0.5 ? flown(was(0.5), [...mid(was(0.5), start(off, sh), 1.4), 1], (u - 0.5) / 0.5, 2)
        : uu < r ? has(off, sh) : uu < 0.76 ? path.fly((uu - r) / (0.76 - r)) : made ? through(rim, (uu - 0.76) / 0.24) : offOf(path.end, rim, (uu - 0.76) / 0.24);
      if (on) set(def, e.by, e.res === 'charge' ? { mv: u < 0.5 ? 'screen' : 'down', face: at(off, sh) } : { mv: e.look === 'marked' ? 'wall' : 'hand', up: rise * (e.look === 'marked' ? 2.3 : 1.7), at: upTo(e.by, sh, rim, 1.9), face: at(off, sh) });
      // (and the nearest other defender under the basket goes up too, a moment after)
      if (e.res !== 'charge') { let j = -1, bd = 9; for (let x = 0; x < 5; x++) { const dd = gap(at(def, x), rim); if (x !== e.by && dd < bd) { bd = dd; j = x; } } if (j >= 0) set(def, j, { mv: 'wall', up: hump((u - 0.46) / 0.5) * 1.8, at: upTo(j, sh, rim, 3.4), face: at(off, sh) }); }
    } else { // the jump shot: the dip, the set point, let go on the way up, the hand left hanging. DB-38 close in under the
      // basket, the hook: side on, one hand, high over the defender. Either way taken where they stand, and landed there.
      const from = e.at ? e.at.slice() : at(off, sh), r = RELEASE.shot, style = e.hook || e.post === 'hook' ? 'hook' : e.post || (e.sp === 'pull' || e.brk ? 'pull' : null);
      set(off, sh, { mv: 'shot', u, face: rim, style, at: from });
      if (on) set(def, e.by, e.look === 'marked' ? { mv: 'hand', up: hump((u - 0.22) / 0.42) * 1.9, at: upTo(e.by, sh, rim, 2.2), face: from } : { mv: u < 0.6 ? 'close' : 'stance', at: upTo(e.by, sh, rim, 3.6), face: from });
      const v = (u - r) / (0.86 - r), let2 = G(off, sh, 'shot', { u: r, style }, from, rim), path = flightOf(style === 'hook' ? 'hook' : e.kind, let2, rim, !!e.bank, made, seed);
      // (DR-45: blocked just off the hand, still on its way up, and sent back the way it came)
      ball = u < r ? has(off, sh) : e.res === 'block' && v > BLOCK_V ? flown(path.fly(BLOCK_V), [...mid(from, rim, -0.3), 1], (v - BLOCK_V) / (1 - BLOCK_V), 1.5)
        : v < 1 ? path.fly(v) : made ? through(rim, (u - 0.86) / 0.14) : offOf(path.end, rim, (u - 0.86) / 0.14);
    }
  } else if (e.act === 'ft') { // DB-29 bounced out by the referee, a few dribbles, set, and up; between free throws the ball goes back to him
    const rim = rimOf(e.team), from = at(e.team, e.who), R = RELEASE.shot, rf = refAt(0), path = flightOf('ft', G(e.team, e.who, 'ft', { u: R }, from, rim), rim, false, e.made, seedOf(e)), t1 = 0.45, t2 = 1.6, t3 = 2.25, t4 = 2.95, t5 = 3.35;
    set(e.team, e.who, S2 < t1 ? { mv: 'catch', face: rf } : S2 < t2 ? { mv: 'dribble', face: rim } : { mv: 'ft', u: S2 < t3 ? ((S2 - t2) / (t3 - t2)) * R : R + ((S2 - t3) / (t4 - t3)) * 0.4, face: rim });
    ball = S2 < t1 ? skipped([rf[0], rf[1], 3.6], [...toward(from, rf, 1.2), 3.4], S2 / t1) : S2 < t3 ? has(e.team, e.who) : S2 < t4 ? path.fly((S2 - t3) / (t4 - t3)) : e.made ? through(rim, (S2 - t4) / (t5 - t4)) : offOf(path.end, rim, (S2 - t4) / (t5 - t4));
    ref = S2 < t1 ? { mv: 'bounce', u: (S2 / t1) * 0.5, face: from } : { mv: 'stand', face: rim };
    if (e.n < e.of && S2 >= t5) { // the nearest player in the lane fetches it and passes it back to the referee
      let tm = -1, i = -1, bd = 99; for (const x of [0, 1]) for (let n = 0; n < 5; n++) { if (x === e.team && n === e.who) continue; const dd = gap(at(x, n), rim); if (dd < bd) { bd = dd; tm = x; i = n; } }
      const p0 = at(tm, i), fl = toward(rim, p0, 2.5), lie = e.made ? [rim[0], rim[1], 1.2] : offRim(rim), a2 = (S2 - t5) / 0.7, w = hump(clamp(a2 * 0.5, 0, 1));
      set(tm, i, a2 < 1 ? { mv: a2 > 0.7 ? 'catch' : 'run', v: 6, at: mid(p0, fl, w), face: fl } : { mv: 'pass', u: clamp((a2 - 1) / 0.6, 0, 1), at: mid(p0, fl, w), face: rf });
      const hand = [...mid(p0, fl, w), 3.8];
      ball = a2 < 1 ? flown(lie, [...fl, 3.6], a2, e.made ? 0.6 : 0.4) : a2 < 1.25 ? hand : a2 < 1.9 ? flown(hand, [rf[0], rf[1], 4], (a2 - 1.25) / 0.65, 1) : REF;
      if (a2 > 1.6) ref = { mv: 'stand', arms: 'catch', face: p0 };
    }
  } else if (e.act === 'reb' && e.bat) { // DR-47 hands up from both sides, and it is batted out of the scrum to the perimeter
    const rim = rimOf(off), [bt, bi] = e.bat, tp = at(bt, bi), hit = [...toward(tp, rim, 0.6), 11.3], got = end(e.team, e.slot);
    if (!(bt === e.team && bi === e.slot)) set(bt, bi, { mv: 'tip', u: clamp(k / 0.5, 0, 1), face: rim });
    set(e.team, e.slot, k > 0.72 ? { mv: 'catch', face: hit } : { mv: 'run' });
    ball = k < 0.3 ? flown(offRim(rim), hit, k / 0.3, 0.6) : k < 0.85 ? flown(hit, [...toward(got, hit, 1), 4.2], (k - 0.3) / 0.55, 2.2) : has(e.team, e.slot);
  } else if (e.act === 'reb') {
    // (FT-2 the further from the rim it is gathered, the lower: a long one off the rim met at the chest, a tight one up high)
    const rim = rimOf(off), got = mid(start(e.team, e.slot), end(e.team, e.slot), 0.55), high = clamp(1 - (Math.hypot(got[0] - rim[0], got[1] - rim[1]) - 5) / 9, 0.2, 1);
    set(e.team, e.slot, { mv: 'rebound', u: k, face: rim, high });
    ball = k < 0.55 ? flown(offRim(rim, e.land), G(e.team, e.slot, 'rebound', { u: 0.55, high }, got, rim), k / 0.55, 1.4) : has(e.team, e.slot);
  } else if (e.act === 'loose') {
    const from = at(off, Math.max(0, e.c)), spot = e.at, to = e.oob ? [spot[0], spot[1] < CZ ? -4 : DH.WID + 4] : end(e.team, e.slot);
    if (!e.oob && k > 0.5) set(e.team, e.slot, { mv: 'reach', face: spot });
    ball = k < 0.5 ? flown([...from, 3], [...spot, 0.6], k / 0.5, 1.5) : flown([...spot, 0.6], [...to, e.oob ? 0.6 : 3], (k - 0.5) / 0.5, 1);
  } else if (e.act === 'tip') {
    for (const tm of [0, 1]) set(tm, 4, { mv: 'hand', up: hump(k / 0.6) * 2.6, face: [CX, CZ] });
    ball = k < 0.5 ? [CX, CZ, 5 + hump(k) * 9] : flown([CX, CZ, 12], [...end(e.win, 0), 4], (k - 0.5) / 0.5, 0);
  }
  // DB-39 a ball off the hands spins: a shot, a free throw or a pass with backspin; a loose ball, a rebound, a tip or one
  // batted out tumbling forward, rolling with its speed. (spin: how it turns, worked out from the way it goes)
  if (Array.isArray(ball) && e) spin = ['shot', 'ft', 'pass', 'inb'].includes(e.act) ? 'back' : 'roll';
  return { who, ball, net, ref, spin };
}
// a ball in flight from a to b ([x, y, height]): higher the further it goes
const flownTo = (a, b2, v, arc) => { const p = mid(a, b2, v); return [p[0], p[1], lerp(a[2], b2[2], v) + hump(v) * arc]; };
// DR-45: how far into its flight a blocked jump shot is met (still rising, a foot or two off the hand)
export const BLOCK_V = 0.08;
// AD-1 which dunk: an alley-oop off the wing play's lob; on an open break the showy ones (reverse, spin, the long one
// from the line, a tomahawk); out of a juke in the paint the power dunk; otherwise one hand or two, the tomahawk now and then
function dunkStyle(e) {
  const r = hash(e.who * 37 + Math.round((e.rt || 0) * 100) + (e.score ? e.score[0] * 3 + e.score[1] : 0));
  if (e.play === 'wing') return 'alley';
  if (e.take >= 11) return 'long'; // (from out by the line: the long one, off one foot in a stride)
  if (e.take >= 8) return ['reverse', 'spin', 'tomahawk', 'two'][Math.floor(r * 4)]; // (room in the air for the showy ones)
  if (e.brk && e.look === 'open') return ['tomahawk', 'two', 'one'][Math.floor(r * 3)];
  if (e.juke) return r < 0.6 ? 'power' : 'tomahawk';
  return e.look === 'marked' ? (r < 0.5 ? 'two' : 'power') : ['one', 'two', 'tomahawk'][Math.floor(r * 3)];
}
const toward = (a, b2, d) => { const v = unit(sub(b2, a)); return [a[0] + v[0] * d, a[1] + v[1] * d]; };
// the benches across the court (the home side's on our left), each coach on their feet, the two at the table
const BENCH = [70, 24], TABLE = [CX, DH.WID + 4.5];
const ease = (x) => { const v = clamp(x, 0, 1); return v * v * (3 - 2 * v); };
// the home side's tunnel: out of the stands on the far side at the home bench's end (court feet)
const TUNNEL = [14, DH.WID + 4];
const REF_POSE = { toss: 'sigThree', foul: 'sigFoul', two: 'sigTwo', three: 'sigThree', charge: 'sigCharge', blocking: 'sigBlock', end: 'sigTwo', timeout: 'sigTime', shot: 'sigClock', eight: 'sigEight', ft: 'sigTwo' };
// anyone drawn: who they are (kt: their look and their body), in a move, at p, heading h (a unit), up off the floor
const actor = (kt, name, mo, p, h, up) => { const m = move(kt.B, name, mo); return { kt, m, pose: m.pose, p, h, up: up ?? m.up }; };
const skOf = (f) => f.sk || (f.sk = rigOf(f.kt.B, f.pose));
// where the ball is in someone's hands, on the court
const hold = (f) => { const q = ballIn(skOf(f), f.m.ball || BOTH), u = f.kt.B.unit; return [f.p[0] + (f.h[0] * q[0] + f.h[1] * q[2]) * u, f.p[1] + (f.h[1] * q[0] - f.h[0] * q[2]) * u, f.up + q[1] * u]; };
const heading = (face, p) => { const f = sub(face, p); return Math.hypot(f[0], f[1]) < 0.01 ? [1, 0] : unit(f); };
// the ten on the court at k through a beat: each one's move ({ [side × 5 + place]: actor }), and the ball as verbs() has it.
// only: just the one with the ball (for the camera, which only wants to know where the ball is)
function ten(b, k, sec, sd, skip, only) {
  const at = (tm, i) => mid([b.p0[tm * 10 + i * 2], b.p0[tm * 10 + i * 2 + 1]], [b.p1[tm * 10 + i * 2], b.p1[tm * 10 + i * 2 + 1]], k);
  const fig = (tm, i, name, mo, p, face, up) => actor(kitOf(sd, tm, b.on[tm][i]), name, { sec, n: tm * 5 + i, ...mo }, p, heading(face, p), up);
  const G2 = (tm, i, name, mo, p, face) => hold(fig(tm, i, name, mo, p, face)), V = verbs(b, k, sec, at, G2), vb = V.ball;
  // (DB-39 the ball's velocity in the air, from where it was a moment before: the spin is worked out from it)
  let vel = null; if (V.spin && Array.isArray(vb)) { const dt = 0.04, k0 = k - dt / Math.max(0.2, b.dur); if (k0 >= 0) { const b0 = verbs(b, k0, sec - dt, at, G2).ball; if (Array.isArray(b0)) vel = [(vb[0] - b0[0]) / dt, (vb[2] - b0[2]) / dt, (vb[1] - b0[1]) / dt]; } }
  const rp = b.r0 ? mid(b.r0, b.r1 || b.r0, k) : [CX, -1.5], bp = !vb ? [CX, CZ] : vb.ref ? rp : vb.tm != null ? at(vb.tm, vb.i) : vb, F = {};
  const onBall = b.e && b.off >= 0 && vb && vb.tm === b.off ? b.e.mk ?? -1 : -1; // (the defender whose player has the ball)
  const rim = b.off >= 0 ? DH.hoopOf(b.off, b.q) : null, air = b.e && b.kind === b.e.act && (b.kind === 'reb' || (b.kind === 'shot' && k > 0.55));
  for (const tm of [0, 1]) for (let i = 0; i < 5; i++) {
    const v = V.who[tm * 5 + i]; if (skip(tm, b.on[tm][i]) || (only && !(vb && vb.tm === tm && vb.i === i))) continue;
    // (nothing of their own to do: they run, a defender slides or puts a body on someone under a shot, or they stand ready: by how fast they are going and which way)
    const p = v?.at ?? at(tm, i), n = tm * 10 + i * 2, mv = [b.p1[n] - b.p0[n], b.p1[n + 1] - b.p0[n + 1]], away = mv[0] * (bp[0] - p[0]) + mv[1] * (bp[1] - p[1]) < 0, sp = Math.hypot(mv[0], mv[1]) / Math.max(0.2, b.dur), isDef = tm !== b.off && b.off >= 0;
    const box = air && isDef && !v && sp < 6 && Math.hypot(p[0] - rim[0], p[1] - rim[1]) < 12;
    // (a defender: runs when it is far; gives ground backwards in front of the ball coming at them; slides across; stood, the one on the ball is broken down with the arms spread and the others have a hand in the lane)
    // (VA-5 at a free throw, the tired ones lean on their knees: a few in the first quarter, most by the fourth)
    const name = v?.mv ?? (b.kind === 'ft' ? (Math.hypot(p[0] - rim[0], p[1] - rim[1]) < 15 ? 'ready' : hash(tm * 13 + i * 5 + (b.q ?? 1) * 7) < 0.1 + 0.18 * Math.min(4, b.q ?? 1) ? 'knees' : 'stand') : box ? 'box' : sp > (isDef && away ? 8 : 5) || (sp > 2.2 && !isDef) ? 'run' : isDef ? (sp > 1 ? (away ? 'retreat' : 'slide') : i === onBall ? 'guard' : 'stance') : hash(tm * 31 + i * 7 + Math.floor(sec / 3)) < 0.18 ? 'call' : 'idle');
    const face = v?.face ? v.face : box || b.kind === 'ft' ? rim : name === 'run' || ((name === 'dribble' || name === 'drive') && sp > 2) ? [p[0] + mv[0], p[1] + mv[1]] : name === 'dribble' || name === 'drive' ? DH.hoopOf(tm, b.q) : bp, hd = heading(face, p);
    F[tm * 5 + i] = fig(tm, i, name, { u: v?.u, v: v?.v ?? sp, top: v?.top, style: v?.style, brk: v?.brk, take: v?.take, gather: v?.gather, reach: v?.reach, fall: v?.fall, high: v?.high, far: v?.far, press: v?.press, side: v?.side ?? (Math.sign(mv[0] * hd[1] - mv[1] * hd[0]) || 1) }, p, face, v?.up);
  }
  return { F, vb, bp, rp, net: V.net, ref: V.ref, spin: V.spin && vel ? { kind: V.spin, v: [vel[0], vel[1], -vel[2]] } : null };
}
const BLEND = 0.22; // (seconds a move takes to come out of the one before it)
const SUIT = (name, num, ft) => bodyOf({ name, num, ft, pos: 'SF' }, true);
const PRESS = { ...SUITED }, PRESS_ANIMALS = ['owl', 'yak', 'fox', 'emu', 'hog', 'bat'];
// ED-1 each stoppage's bank: its first shot first, the rest in an order of the seed's
export const STOP_BANK = { timeout: ['huddle', 'dance', 'other', 'crowd', 'behind', 'mascot'], huddle: ['huddle', 'coach', 'crowd', 'dance'], break: ['rafters', 'dance', 'huddle', 'mascot', 'crowd', 'other'] };
const STOPS = ['timeout', 'huddle', 'break'], DANCERS = 6, DANCE_ANIMALS = ['fox', 'cat', 'doe', 'emu', 'owl', 'yak'];
const MASCOT_X = BENCH[0] - 14;
const MASCOT = { skin: H, sleeve: M, suit: M, thigh: M, legs: H, shoes: K };
// a scene: everyone to draw ({ p, h, kt, pose or sk, up }) and the ball. o.bench: a side gathered at its bench; o.prev:
// the beat before (each player's move comes out of the one they were in); o.only: only whoever has the ball
export function scene(b, k, sec, sd, cast, o = {}) {
  const A = [], live = !!b.p0 && !o.empty, kit = (tm, id) => kitOf(sd, tm, id);
  const put = (x, y, h, name, kt, up, mo) => A.push(actor(kt, name, { sec, n: A.length, ...mo }, [x, y], heading([x + h[0], y + h[1]], [x, y]), up));
  // (BC-31 a change seen from the bench camera as the game goes on: b.change, through its own seconds)
  const change = b.kind === 'sub' && b.e ? b.e : b.change ? b.change.e : null, huddle = (tm) => !change && o.bench != null;
  const ck = b.change && b.kind !== 'sub' ? clamp((b.t + k * b.dur - b.change.t0) / b.change.dur, 0, 1) : k;
  const T = live ? ten(b, k, sec, sd, (tm, id) => huddle(tm) || (change && change.team === tm && id === change.now), o.only) : { F: {}, vb: null, bp: [CX, CZ], net: -1 }, bx = T.bp[0], by = T.bp[1];
  // DB-10 the referee: where the match has him, moving at the speed it has him moving (a jog, never a glide), signalling
  // side on, and doing his jobs with the ball (verbs() says which)
  let refFig = null;
  if (live && o.bench == null && b.r0) {
    const r0 = b.r0, r1 = b.r1 || r0, at = mid(r0, r1, k), go = sub(r1, r0), v = Math.hypot(go[0], go[1]) / Math.max(0.2, b.dur), job = T.ref || {}, sig = REF_POSE[b.ref] && k < 0.85 ? REF_POSE[b.ref] : null;
    const kt = { look: STRIPES, pat: 'stripes', accent: K, animal: cast.ref, B: SUIT('referee', 0, 6.2) }, moving = v > 1.2 && !job.mv;
    const name = job.mv ?? (moving ? 'run' : sig ?? 'stand'), arms = job.arms ?? (moving && sig ? sig : null);
    const face = job.face ?? (moving ? [at[0] + go[0], at[1] + go[1]] : sig ? [at[0] + (bx < CX ? 1 : -1), at[1]] : [bx, by]);
    refFig = actor(kt, name, { sec, n: 97, v, u: job.u, arms }, at, heading(face, at));
    if (sig && name === sig && !arms) { // (a signal eased up over a fifth of a second and back down before the beat ends, never switched)
      const s0 = k * b.dur, w = Math.min(1, s0 / 0.2, Math.max(0, (0.85 * b.dur - s0) / 0.2)), e = w * w * (3 - 2 * w);
      if (e < 1) refFig.pose = mix(move(kt.B, 'stand', { sec, n: 97 }).pose, refFig.pose, e); }
  }
  // each move comes out of the one before it: for its first moments a player is between where the last beat left them and this one
  const t0 = k * b.dur, pb = o.prev;
  if (live && !o.only && pb && pb.p1 && pb.on && pb.scene === b.scene && t0 < BLEND) {
    const was = ten(pb, 0.999, sec - t0, sd, () => false).F, w = t0 / BLEND, e = w * w * (3 - 2 * w);
    for (const key of Object.keys(T.F)) { const f = T.F[key], g = was[key], n = Math.floor(key / 5) * 10 + (key % 5) * 2;
      if (!g || g.kt !== f.kt || Math.hypot(pb.p1[n] - b.p0[n], pb.p1[n + 1] - b.p0[n + 1]) > 1.5) continue;
      f.pose = mix(g.pose, f.pose, e); f.h = heading([g.h[0] * (1 - e) + f.h[0] * e, g.h[1] * (1 - e) + f.h[1] * e], [0, 0]); f.up = g.up * (1 - e) + f.up * e; f.sk = null; }
  }
  for (const f of Object.values(T.F)) A.push(f);
  const vb = T.vb, ball = o.bench != null || !vb ? null : vb.ref ? (refFig ? hold(refFig) : null) : vb.tm != null ? (T.F[vb.tm * 5 + vb.i] ? hold(T.F[vb.tm * 5 + vb.i]) : null) : vb;
  if (o.only) return { A, ball, net: T.net, spin: T.spin };
  if (live) for (const tm of [0, 1]) if (huddle(tm)) for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.5; put(BENCH[tm] + Math.sin(a) * 7, DH.WID + 0.5 - Math.cos(a) * 3.5, [-Math.sin(a), 1], i % 2 ? 'knees' : 'idle', kit(tm, b.on[tm][i])); }
  if (refFig) A.push(refFig);
  for (const tm of [0, 1]) {
    // the five on the bench: wiping down, drinking, leaning in; up for their own side's big moments
    const sat = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((id) => (!b.on || !b.on[tm].includes(id)) && !(change && change.team === tm && id === change.was)).slice(0, 5), up = b.cheer === tm && b.hype >= 0.75;
    if (change && change.team === tm) { // the one going in kneels at the table end of the bench, up and out to the line; a slap of hands; the one coming off to a towel and the bench
      const side = tm ? 1 : -1, wait = [BENCH[tm] + side * 10, DH.WID + 1.6], line = [BENCH[tm] + side * 5, DH.WID - 1.5], inn = [line[0], DH.WID - 12], seat = [BENCH[tm] + side * 8.5, DH.WID + 4.6];
      const k = ck, a = k < 0.3 ? wait : k < 0.6 ? mid(wait, line, (k - 0.3) / 0.3) : mid(line, inn, (k - 0.6) / 0.4), z = k < 0.55 ? mid(inn, line, k / 0.55) : mid(line, seat, (k - 0.55) / 0.45), meet = k > 0.45 && k < 0.66;
      put(a[0], a[1], k < 0.3 ? [0, -1] : sub(k < 0.6 ? line : inn, a), k < 0.3 ? 'kneel' : meet ? 'slap' : 'run', kit(tm, change.now), 0, { v: 9 });
      put(z[0], z[1], k > 0.9 ? [0, -1] : sub(k < 0.55 ? line : seat, z), meet ? 'slap' : k > 0.9 ? 'towel' : 'run', kit(tm, change.was), 0, { v: 5 });
    }
    // (a big moment: each in their own way and their own time: up and jumping, on their feet with a fist, clapping from the seat, or not moved at all)
    sat.forEach((id, n) => { const r = hash(id * 17 + tm * 91 + Math.floor(sec / 3.5)), own = hash(id * 53 + tm * 7 + 2), x = BENCH[tm] + (n - 2) * 3.4, how = !up ? null : own < 0.35 ? 'cheer' : own < 0.55 ? 'fist' : own < 0.85 ? 'clap' : 'sit';
      put(x, DH.WID + 4.6, [0, -1], how ?? (b.cheer === tm && b.hype >= 0.5 && own < 0.3 ? 'clap' : r < 0.2 ? 'towel' : r < 0.35 ? 'drink' : r < 0.55 ? 'leanin' : 'sit'), kit(tm, id), how === 'cheer' ? Math.max(0, Math.sin(sec * (6 + own * 5) + own * 9)) * (0.4 + own) : 0); });
    // the coach: pacing with the ball, pointing, arms out at a call against them, down in the middle of a huddle
    const c = coachOf(sd, tm), cx = BENCH[tm] + clamp((bx - BENCH[tm]) * 0.3, -11, 11), against = b.kind === 'whistle' && b.e?.team === tm, pacing = Math.abs(Math.sin(sec * 0.7 + tm * 2)) > 0.55;
    const yell = (b.kind === 'coach' || b.yell) && b.team === tm, cp = yell ? 'gestures' : huddle(tm) ? 'knees' : against ? 'wide' : b.cheer === tm && b.hype >= 0.7 ? 'fist' : b.cheer === 1 - tm && b.hype >= 0.85 ? 'head' : pacing ? 'run' : hash(Math.floor(sec / 2.2) + tm * 7) < 0.5 ? 'point' : 'stand';
    put(yell ? BENCH[tm] : huddle(tm) ? BENCH[tm] : cx, DH.WID + (huddle(tm) ? 0.2 : 1.8), yell ? [0.6, -1] : huddle(tm) ? [0, 1] : pacing ? [Math.cos(sec * 0.7 + tm * 2) > 0 ? 1 : -1, 0] : [bx - cx, -6], cp, c, 0, { v: 4, u: k, seq: yell ? COACH_SEQS[Math.floor(hash(Math.round(b.t * 10)) * COACH_SEQS.length)] : null });
  }
  // (EX-4, VD-5 the floor's edges: photographers sat along each baseline either side of the basket's support, turned to
  // the ball; the home mascot by the home bench end, cheering through the stoppages and the home side's big moments)
  if (o.bench == null && !o.only) {
    for (const [ex, sx] of [[-3.5, 1], [DH.LEN + 3.5, -1]]) for (const y of [8, 15, 35, 42]) put(ex, y, [bx - ex, by - y], 'sit', { look: PRESS, animal: PRESS_ANIMALS[Math.floor(hash(ex * 3 + y) * PRESS_ANIMALS.length)], B: SUIT('press', Math.round(y), 5.8) }, 0, { v: 0, u: k });
  }
  if (!o.only) {
    const stop = STOPS.includes(b.kind) || ['ft', 'sub', 'whistle'].includes(b.kind) || (b.cheer === 0 && (b.hype ?? 0) >= 0.7), beat = Math.floor(sec * 1.8);
    put(MASCOT_X, DH.WID + 2.2, stop ? [0, -1] : [bx - MASCOT_X, -6], stop ? ['fist', 'wide', 'clap', 'fist'][beat % 4] : 'stand', { look: MASCOT, animal: sd.c[0].coach, B: SUIT('mascot', 1, 6.6) }, stop && beat % 2 ? 0.25 : 0, { v: 0, u: k });
  }
  // ED-1 the dance team: out on the near half of the floor through a timeout or a break, a routine in unison (each a
  // touch behind the one before, a ripple down the line), in the home side's colours
  if (!o.only && STOPS.includes(b.kind)) for (let n = 0; n < DANCERS; n++) {
    const s0 = sec - n * 0.08, step = Math.floor(s0 * 2) % 8, x = CX + (n - (DANCERS - 1) / 2) * 4.2, y = CZ - 7 + (n % 2) * 2.5;
    const mv = ['cheer', 'clap', 'wide', 'clap', 'fist', 'stclap', 'cheer', 'wide'][step], hop = mv === 'cheer' ? Math.max(0, Math.sin(s0 * Math.PI * 2)) * 0.9 : 0;
    put(x, y, [Math.sin(s0 * 1.1 + n) * 0.3, -1], mv, { look: sd.bare[1], pat: sd.pat[1], accent: sd.accent[1], animal: DANCE_ANIMALS[n % DANCE_ANIMALS.length], B: SUIT('dance', n + 20, 5.7) }, hop, { v: 0, u: k });
  }
  // the two announcers at their table, facing us
  cast.desk.forEach((animal, n) => put(TABLE[0] + (n ? 2.6 : -2.6), TABLE[1] + 1.2, [0, -1], hash(n * 5 + Math.floor(sec / 1.7)) < 0.3 ? 'leanin' : 'sit', { look: SUITED, animal, B: SUIT('desk', n, 6) }));
  return { A, ball, net: T.net, spin: T.spin };
}
// what a coach does in their close-up (AD-10): a few gestures in turn, each eased into and held long enough to read
const COACH_SEQS = [['point', 'yell', 'wide'], ['wide', 'head', 'point'], ['yell', 'point', 'stclap'], ['head', 'yell', 'point'], ['point', 'stclap', 'yell']];
const coachOf = (sd, tm) => ({ look: SUITED, animal: sd.c[tm].coach, B: SUIT(sd.c[tm].coach, tm + 1, 6.1) });

// ---------- the cameras ----------
// name → a camera for this moment. g: { ball: [x, y, h] (court), fx: where the main camera is looking along the
// court, s: which end (+1: x 94), who: a player's place to follow, team: whose bench }
function cameraFor(name, g) {
  const s = g.s || 1, bw = g.ball ? [wx(g.ball[0]), g.ball[2], wz(g.ball[1])] : [0, 4, 0];
  if (name === 'baseline') return camera([s * (CX + 3), 3.6, 10], [s * (CX - 9), 4.4, 0], 0.78);
  if (name === 'floor') return camera([s * (HOOP_X - 9), 1.2, CZ + 3.5], [s * (HOOP_X - 1), 6.5, 0], 0.5); // (on the floor just off the near sideline, looking up at the rim)
  if (name === 'under') return camera([s * (HOOP_X - 1.8), 0.6, 1], [s * HOOP_X, 10, 0], 0.62); // (under the basket, looking up through the net)
  if (name === 'stands') return camera([s * (HOOP_X - 34), 36, CZ + 74], [s * (HOOP_X - 2), 7.5, 0], 0.17); // (a long lens from the top of the stand, tight on the rim)
  if (name === 'flight') { const p = g.who || [CX, CZ], back = [wx(p[0]) - s * 8, 7.6, wz(p[1]) + 2.5]; return camera(back, [lerp(bw[0], s * HOOP_X, 0.35), Math.max(6.5, bw[1]), bw[2] * 0.65], 0.72); } // (behind the shooter, following the ball off the hand to the rim)
  if (name === 'basket') return camera([s * (CX - 4.6), 14.4, 0.01], [s * (CX - 10.5), 0, 0], 1); // (over the top of the backboard, looking down past the rim at the floor)
  if (name === 'coach') { const x = wx(BENCH[g.team ?? 0]); return camera([x + 3, 5, wz(DH.WID - 14)], [x, 4, wz(DH.WID + 1.8)], 0.62); } // (AD-10: close on a coach at the sideline)
  // ED-1, ED-5 the cutaways at a stoppage: the huddle from behind its bench (the floor and the far stand past it), the
  // mascot close, the dance team from the floor, the crowd across the court, the arena from up in the rafters
  if (name === 'behind') { const x = wx(BENCH[g.team ?? 0]); return camera([x + 9, 15, -CZ - 6.6], [x - 1, 0, -CZ + 5], 0.95); }
  if (name === 'mascot') { const x = wx(MASCOT_X); return camera([x - 7, 4.4, -CZ + 14], [x, 3.4, -CZ - 2.2], 0.62); }
  if (name === 'dance') return camera([0, 4.2, CZ + 21], [0, 3.4, 0], 0.62);
  if (name === 'crowd') return camera([12, 5, 9], [EDGE_X + 10, 12, -8], 0.62);
  if (name === 'rafters') return camera([-(EDGE_X - 4), 36, -(EDGE_Z - 3)], [6, 0, 3], 1.2);
  if (name === 'bench') return camera([wx(BENCH[g.team ?? 0]), 6, -4], [wx(BENCH[g.team ?? 0]), 3.2, -CZ - 5], 0.95);
  if (name === 'ball') return camera([bw[0] * 0.75, 13, CZ + 16], [bw[0], Math.max(4, bw[1] * 0.8), bw[2]], 0.42);
  if (name === 'player') { const p = g.who || [CX, CZ]; return camera([wx(p[0]) - s * 5, 10, wz(p[1]) + 24], [wx(p[0]), 4.2, wz(p[1])], 0.6); }
  if (name === 'final') return camera([0, 6.5, 30], [0, 5, 0], 0.72);
  // centre court: high on the near side, tracking the ball; tighter on a set offence, wider through the middle
  const fx = clamp(g.fx, -(CX - 17), CX - 17), wide = clamp(1 - (Math.abs(g.fx) - 9) / 14, 0, 1);
  return camera([fx, 31, CZ + 47], [fx, 0, 2], lerp(0.6, 0.8, wide)); // (aimed a little low: the score bar is along the bottom)
}
// DB-40 the arena's lights: four banks hung high over the floor, one over each quarter of it ([x, z, height], feet in the
// world). Everyone throws four short faint shadows, one away from each, darkest where they cross under the feet.
export const BANKS = [[-24, -12, 42], [-24, 12, 42], [24, -12, 42], [24, 12, 42]];
// DB-41 the shiny floor: everyone on it is seen again upside down in the boards under their feet, faint (one step toward
// their own tones from the floor's), fading out from the feet down and gone a little past their knees' mirror; and the
// banks of lights shine back off it as soft pools. Only on the floor and its apron, never on the stands.
// One floor mark for each body, drawn in one pass (DB-40, DB-41): the four shadows from the banks and the gloss of the
// floor under the feet, faked together rather than the body drawn a second time. Every pixel it touches goes a step
// darker, two where they overlap. The shadows: a short streak away from each bank. The reflection: a column under the
// feet as wide as the body, solid near the feet and then in alternate rows, gone at a little over half the body's
// height. Only on the floor (inside its outline as the camera sees it); the banks shine back off it as soft pools.
// the floor's outline as the camera sees it, one span a row (it is convex): [x0, x1] for each row, empty where it is not
const ROWS = new Map(), MARKS = new Map();
function floorRows(c, w, h) {
  let r = ROWS.get(h); if (!r) ROWS.set(h, (r = { x0: new Int16Array(h), x1: new Int16Array(h) })); r.x0.fill(w); r.x1.fill(-1);
  const pts = [[-EDGE_X, -EDGE_Z], [EDGE_X, -EDGE_Z], [EDGE_X, EDGE_Z], [-EDGE_X, EDGE_Z]].map(([x, z]) => onScreen(c, [x, 0, z]));
  if (!pts.every(Boolean)) { r.x0.fill(0); r.x1.fill(w - 1); return r; } // (a corner behind the lens: let it all through)
  for (let i = 0; i < 4; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % 4], y0 = Math.max(0, Math.ceil(Math.min(ay, by))), y1 = Math.min(h - 1, Math.floor(Math.max(ay, by)));
    for (let y = y0; y <= y1; y++) { const x = ay === by ? ax : ax + ((bx - ax) * (y - ay)) / (by - ay); r.x0[y] = Math.min(r.x0[y], Math.floor(x)); r.x1[y] = Math.max(r.x1[y], Math.ceil(x)); } }
  return r;
}
function shine(scr, c, A) {
  const w = scr.w, h = scr.h, R = floorRows(c, w, h), on = (x, y) => y >= 0 && y < h && x >= R.x0[y] && x <= R.x1[y];
  let M = MARKS.get(w * 4096 + h); if (!M) MARKS.set(w * 4096 + h, (M = new Uint8Array(w * h)));
  const touched = [], mark = (x, y) => { if (!on(x, y)) return; const k = y * w + x; if (!M[k]++) touched.push(k); };
  for (const [bx, bz, bh] of BANKS) { const m = onScreen(c, [bx, -bh, bz]); if (!m) continue; const x = Math.round(m[0]), y = Math.round(m[1]); if (!on(x, y)) continue;
    const r = Math.max(2, Math.round((c.F * 3) / m[2])); scr.relight(x - r, y - r, x + r, y + r, (px, py) => (on(px, py) && ((px - x) ** 2) / (r * r) + ((py - y) ** 2) / (r * r * 0.3) < 1 ? -1 : 0)); }
  const one = new Set();
  for (const a of A) {
    const x = wx(a.p[0]), z = wz(a.p[1]), f = onScreen(c, [x, 0, z]); if (!f || f[2] < 6) continue;
    const ft = a.kt.B?.ft || 6.5, tall = (c.F * ft) / f[2], fx = Math.round(f[0]), fy = Math.round(f[1]), half = Math.max(1, Math.round(tall * 0.13));
    // the shadows: one streak away from each bank, thinning as it goes (one body's own streaks crossing count once)
    one.clear();
    for (const [dx, dz] of shadowsOf(x, z, ft)) { const t = onScreen(c, [x + dx, 0, z + dz]); if (!t) continue; const n = Math.max(1, Math.round(Math.hypot(t[0] - f[0], t[1] - f[1])));
      for (let i = 0; i <= n; i++) { const u = i / n, cx = Math.round(f[0] + (t[0] - f[0]) * u), cy = Math.round(f[1] + (t[1] - f[1]) * u), r = Math.round(half * (1 - 0.6 * u)); for (let j = -r; j <= r; j++) one.add(cy * 4096 + cx + j); } }
    for (const k of one) { const y = Math.floor(k / 4096); mark(k - y * 4096, y); }
    // the reflection: under the feet (as far below the floor as they are off it), as wide as the body, fading in rows
    const lift = Math.round((a.up || 0) * tall * 0.15), deep = Math.round(tall * 0.55);
    for (let d = 1; d <= deep; d++) { if (d > tall * 0.25 && d % 2) continue; const wd = Math.max(1, Math.round(half * 1.2 * (1 - (0.5 * d) / deep))); for (let j = -wd; j <= wd; j++) mark(fx + j, fy + lift + d); }
  }
  for (const k of touched) { scr.px[k] = darker(scr.px[k], Math.min(2, M[k])); M[k] = 0; }
}
// where a hooper stands, in the world and on the picture
const placedOn = (c, a) => { const x = wx(a.p[0]), z = wz(a.p[1]); return { x, z, on: onScreen(c, [x, 0, z]), B: a.kt.B }; };
// (A-13 the picture composed clear of the bar and the call's strip over it: everyone on the court, js/ui/compose.js)
function paint(scr, c, sc, b, sec, sd, clocks, end, near = null, kick = null) {
  c = composeAround(c, sc.A.filter((a) => a.kt.side != null).map((a) => { const { x, z } = placedOn(c, a); return { foot: [x, a.up || 0, z], tall: a.kt.B.unit * HEIGHT }; }), { top: 2, bot: BAR_Y - 11 });
  const was = { ...LIGHT }; setLight({ banks: BANKS }); try { paintLit(scr, c, sc, b, sec, sd, clocks, end, near, kick); } finally { setLight(was); }
}
function paintLit(scr, c, sc, b, sec, sd, clocks, end, near = null, kick = null) {
  const e = b.e, swish = sc.net ?? -1, ft = e && b.kind === 'ft' ? { s: DH.hoopOf(e.team, b.q)[0] > CX ? 1 : -1, home: e.team === 1 } : null;
  const jeer = (b.cheer === 0 && b.hype >= 0.65) || (b.kind === 'whistle' && e?.team === 1 && e.kind !== 'charge');
  ground(scr, c, floorTone, arena(sd, sec, { hype: b.hype, cheer: b.cheer, ft, jeer }));
  const list = castOn(scr, c);
  for (const s of [-1, 1]) basket(scr, c, list, s, clocks, end === s ? swish : -1, sec, kick && kick.s === s ? kick : null);
  for (const tm of [0, 1]) slab(scr, c, list, wx(BENCH[tm]) - 9, wx(BENCH[tm]) + 9, -CZ - 6.4, -CZ - 4.6, 1.5, M, S);
  slab(scr, c, list, -6, 6, -CZ - 4.6, -CZ - 2.6, 2.7, H, K);
  if (sc.tunnel) { const [tx, ty] = sc.tunnel; slab(scr, c, list, wx(tx) - 3.4, wx(tx) - 2.6, -(ty - CZ) - 6, -(ty - CZ) + 0.5, 7.5, S, M); slab(scr, c, list, wx(tx) + 2.6, wx(tx) + 3.4, -(ty - CZ) - 6, -(ty - CZ) + 0.5, 7.5, S, M); slab(scr, c, list, wx(tx) - 3.4, wx(tx) + 3.4, -(ty - CZ) - 6, -(ty - CZ) + 0.5, 0.6, K, K); slab(scr, c, list, wx(tx) - 3.4, wx(tx) + 3.4, -(ty - CZ) - 6, -(ty - CZ) - 5, 7.5, K, K); } // (the home side's tunnel, its mouth dark)
  shine(scr, c, sc.A);
  for (const a of sc.A) { // (everyone is a hooper: their own body in a move of basketball's)
    const { x, z, on, B } = placedOn(c, a); if (!on || on[2] < 6) continue; // (nobody right up against a lens)
    // (h: how tall they stand in the picture; a close-up's head noted too, what a graphic must keep off: A-13)
    const hh = (c.F * B.unit * HEIGHT) / on[2]; if (a.kt.side != null && hh > 40) seen(scr, 'part', on[0], on[1] - hh * 0.92, { side: a.kt.side });
    if (a.kt.side != null && scr.note('actor', on[0], on[1] - 8, { side: a.kt.side, id: a.kt.id, animal: a.kt.animal, h: hh })) continue;
    list.add(on[2], () => { const sk = skOf(a); stood(scr, c, x, z, [a.h[0], -a.h[1]], B.unit, null, a.kt.look, { animal: a.kt.animal, pat: a.kt.pat, accent: a.kt.accent, print: a.kt.print, build: B, up: a.up, sk, headSize: B.headSize, headTurn: sk.look * (B.left ? -1 : 1), nod: sk.nod, shadow: false }); });
  }
  const sp = spinOf(c, sc.spin, sec);
  for (const bl of sc.ball ? [sc.ball, ...(sc.balls || [])] : sc.balls || []) list.ball([wx(bl[0]), Math.max(0.4, bl[2]), wz(bl[1])], 0.42, (x, y, r) => hoopBall(scr, x, y, r, bl === sc.ball ? sp : null), true); // (in the turn of the spot under it: a body in front of it hides it; a shootaround's many)
  list.flush();
  // the near stand's front rows, backs to us just over the score bar: small, uneven, sliding as the camera pans, up for a home moment
  if (near != null) for (let n = -1; n < 34; n++) {
    const slid = Math.round(near * 2), col = n + Math.floor(slid / 5), r = hash(col * 37 + 11), r2 = hash(col * 91 + 5); if (r2 < 0.14) continue;
    const x = n * 5 - (((slid % 5) + 5) % 5) + Math.round(r2 * 2), up = b.cheer === 1 && r < 0.2 + b.hype * 0.7 && Math.sin(sec * (7 + r * 5) + r * 9) > 0;
    const y = 104 + Math.round(r * 3) - (up ? 1 : 0), tone = r < 0.45 ? K : r < 0.85 ? S : M;
    scr.rect(x + 1, y - 1, 2, 2, tone); scr.rect(x, y + 1, 4, 7, tone); if (up) { scr.rect(x - 1, y - 3, 1, 4, tone); scr.rect(x + 4, y - 3, 1, 4, tone); }
  }
}

// ---------- the bar, the cards, the desk ----------
// DB-37 a player's card as they are introduced: the head shot in the side's shirt, the number and the name, the position
// and the side, their season per game (only the numbers they have), and how they have done against tonight's side
function introCard(scr, p, sd, tm, k) {
  if (!p) return;
  const x0 = Math.round(SAFE_X - (1 - clamp(k * 5, 0, 1)) ** 2 * 160), y0 = 66, w = SW - 2 * SAFE_X, kit = sd.c[tm].kit || {}, dark = kit.shirt === 'dark';
  scr.rect(x0, y0, w, 48, K); scr.rect(x0, y0, w, 1, E);
  portrait(scr, x0 + 3, y0 + 4, 30, 34, { sport: 'dribblehoops', animal: p.animal, num: p.num, kit: { ...kit, shirt: sd.tone?.[tm] ?? kit.shirt } }, k * 3); // (their portrait, ui/portrait.js: the one every graphic uses)
  const tx = x0 + 40; scr.text(fitWords(`#${p.num} ${String(p.name).toUpperCase()}`, 22), tx, y0 + 4, W);
  scr.text(`${p.pos} - ${sd.c[tm].code}`, tx, y0 + 11, H);
  p.stats.forEach(([lab, v], n) => { const label = lab.replace('%', ''); // (the font has no per cent sign: FG and 3P are percentages)
    const x = tx + (n % 3) * 36, y = y0 + 19 + Math.floor(n / 3) * 7; scr.text(label, x, y, E); scr.text(v, x + textWidth(label) + 3, y, W); });
  if (p.vs) scr.text(`VS ${p.vs.code} ${p.vs.w}-${p.vs.l}  ${p.vs.ppg.toFixed(1)} PPG`.slice(0, 30), x0 + 3, y0 + 41, H);
}
// The score bar along the bottom: both sides and their points (the visitors on the left and the home side on the right,
// as a basketball broadcast has them, the same all game: they do not swap at half time; the side with the ball brighter), the period and the game clock, each side's
// fouls this period (lit once it is giving up free throws) and timeouts left, the shot clock. The call in a strip over
// it; LIVE or REPLAY in the top corner.
const BAR_Y = SH - SAFE_Y - 11; // (its words inside the safe area, BC-23; the bar runs on to the bottom edge)
function bar(scr, f, sd, sec, replay, callT) {
  if (scr.clean) return; // (a classic's picture: the game without its broadcast's interface, HL-14)
  const b = f.b, T = TUNING.dribblehoops, done = b.scene === 'final' || b.card === 'result', scored = b.e && b.kind === b.e.act && f.k > 0.86 ? b.e.score : b.score, y = BAR_Y;
  const order = [0, 1]; // (the visitors, then the home side: fixed, DB-21)
  if (chromeOf(scr)?.bug === false) return underBar(scr, callLine(callText(b.call, sd), sec, callT, b), true, sec, { callY: SH - SAFE_Y - 9, tagX: 0, tagY: 0 }); // (HL-17 no score bar: the caption where the bar was)
  scr.rect(0, y, SW, SH - y, K); scr.rect(0, y, SW, 1, E);
  let x = scoreBoxes(scr, sd, scored, b.off, { y: y + 3, order }) + 1;
  if (done) { const s = t('tv.dh.final').toUpperCase(); scr.text(s, SW - SAFE_X - textWidth(s), y + 3, W); }
  else {
    const left = Math.max(0, DH.periodSecs(b.q) - f.clock), per = b.q <= 4 ? `Q${b.q}` : b.q > 5 ? `OT${b.q - 4}` : 'OT';
    x += scr.text(per, x, y + 3, H) + 4; x += scr.text(left < 60 ? left.toFixed(1) : `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`, x, y + 3, W) + 5;
    order.forEach((tm, i) => {
      for (let n = 0; n < T.bonus; n++) scr.rect(x + n * 3, y + 2 + i * 4, 2, 3, n < b.tf[tm] ? (b.tf[tm] >= T.bonus ? W : H) : S);
      for (let n = 0; n < T.timeouts; n++) scr.rect(x + T.bonus * 3 + 2 + n * 3, y + 3 + i * 4, 2, 1, n < b.tos[tm] ? W : S);
    });
    const sc = Math.max(0, lerp(b.sc[0], b.sc[1], f.k)), str = String(Math.ceil(sc)).padStart(2, ' ');
    scr.rect(SW - SAFE_X - 10, y + 1, 12, 9, sc < 5 && Math.floor(sec * 4) % 2 ? M : S); scr.text(str, SW - SAFE_X - 8, y + 3, W);
  }
  underBar(scr, callLine(callText(b.call, sd), sec, callT, b), replay || b.replay || !!b.rp, sec, { callY: y - 9, tagX: 0, tagY: 0 });
}
const topLine = (sd, tm, top) => `${sd.c[tm].code} ${String(sd.c[tm].squad[top.who]?.name ?? '').toUpperCase()} ${top.n}`;

// which close camera shows a play again, and who it follows
// (a basket has several: at the rim, following the player, from the floor to the side, from under the net, a long lens
// from the stands; a jump shot, following the ball, from behind the shooter off the hand, over the backboard, under the
// net, from the stands. Which, is by the moment, so the same basket is always shown the same way)
const RIM_CAMS = ['player', 'floor', 'stands', 'player', 'floor'], THREE_CAMS = ['ball', 'flight', 'stands', 'flight', 'under'], JUMP_CAMS = ['basket', 'flight', 'under', 'stands', 'floor'];
const closeOf = (e) => { if (e.act !== 'shot') return 'player'; if (e.res === 'block' || e.res === 'charge') return 'baseline'; const made = e.res === 'make' || e.res === 'and1', n = Math.floor(hash(Math.floor(e.t * 7) + 3) * 5);
  return e.kind === 'dunk' || e.kind === 'layup' ? (made ? RIM_CAMS[n] : 'player') : !made ? (e.pts === 3 ? 'ball' : 'basket') : (e.pts === 3 ? THREE_CAMS : JUMP_CAMS)[n]; };
const LEAD_CAMS = ['player', 'baseline', 'floor']; // (the ones that can show the move before the shot as well)
// The channel for one match: draw(scr, sec) paints the broadcast at `sec` seconds in. who: { teams, records, forms }.
// replay: a clip in the studio show (marked Replay, and seen from the close cameras).
export function dribblehoopsChannel(bc, who, { replay = false, cams = replay } = {}) { // (cams: the replay's cameras)
  caroms(bc);
  const sd = people(who), m = bc.match, cast = bc.cast || { ref: 'owl', desk: ['hog', 'fox'] }, calls = callTimes(bc), B = bc.beats, cards = who.cards || hoopsCards(who.teams || [0, 1]);
  const ixOf = new Map(B.map((b, n) => [b, n])), byEv = new Map(); B.forEach((b, n) => { if (b.e && b.i != null && b.kind === b.e.act) byEv.set(b.i, n); });
  // where the ball is at a moment (for the camera, which eases after it)
  const ballAt = (sec) => { const f = frame(bc, sec), b = f.b; if (!b.p0 || b.scene !== 'court') return null; return scene(b, f.k, sec, sd, cast, { only: true }).ball; };
  // where the centre-court camera looks: it trails the ball loosely (where the ball has been over the last second and a
  // bit, averaged) and has give either side: the ball can be GIVE feet off the middle of the picture before it is pulled along
  // (CC-1, CC-2 the court camera holds: a dead zone round the ball and eased moves, worked out once (ui/follow.js); still
  // while the ball is worked round the arc, moving once and smoothly when it goes the length of the floor)
  let track = null;
  const playX = (sec) => { const p = ballAt(sec); return Array.isArray(p) ? p[0] : null; };
  const courtAim = (sec) => (track || (track = followTrackAhead(playX, 0, bc.total ?? B.at(-1).t + B.at(-1).dur, { dead: 11, vmax: 34, acc: 40, jump: 12, lo: 14, hi: DH.LEN - 14 })))(sec);
  const focus = (sec) => wx(courtAim(sec));
  const endOf = (b, e) => (e && e.off >= 0 ? (DH.hoopOf(e.act === 'ft' ? e.team : e.off, b.q)[0] > CX ? 1 : -1) : 1);
  // one beat of the court from a camera
  const shoot = (scr, b, k, sec, name, o = {}) => {
    shotNote(scr, name); // (A-11 the shot's intent, by its camera)
    const sc = scene(b, k, sec, sd, cast, { ...o, prev: B[ixOf.get(b) - 1] }), e = b.e, s = endOf(b, e), act = e && b.kind === e.act ? e : null;
    const who = act && b.p1 ? (() => { const tm = act.act === 'face' && act.res === 'strip' ? 1 - act.off : act.off, i = act.act === 'face' && act.res === 'strip' ? act.by : act.who ?? act.c ?? 0, n = tm * 10 + Math.max(0, i) * 2; return mid([b.p0[n], b.p0[n + 1]], [b.p1[n], b.p1[n + 1]], k); })() : null;
    const c = cameraFor(name, { ball: sc.ball, fx: name === 'court' ? focus(sec) : 0, s, who, team: o.bench ?? b.team });
    paint(scr, c, sc, b, sec, sd, b.scene === 'court' && b.sc ? lerp(b.sc[0], b.sc[1], k) : null, s, name === 'court' ? c.at[0] : null, kickAt(b, sec) || rattleAt(sec));
  };
  // DB-34 the net's kick: from the moment the ball has gone through it (the end of a made shot's beat, or a made free
  // throw's drop), for KICK seconds
  const KICK = 0.6, kickAt = (b, sec) => { const n = ixOf.get(b); if (n == null) return null;
    for (let x = n; x >= Math.max(0, n - 4); x--) { const a = B[x], e = a.e; if (!e || a.kind !== e.act) continue;
      const made = (e.act === 'shot' && (e.res === 'make' || e.res === 'and1')) || (e.act === 'ft' && e.made); if (!made) continue;
      const t0 = e.act === 'ft' ? a.t + 3.35 : a.t + a.dur, u = (sec - t0) / KICK; if (u < 0 || u >= 1) return null;
      return { u, dunk: e.kind === 'dunk', clean: hash(seedOf(e)) < 0.5, s: DH.hoopOf(e.act === 'ft' ? e.team : e.off, a.q)[0] > CX ? 1 : -1 }; }
    return null; };
  // BP-6 the rim rattled: the last time in the past moment the ball was at the iron (on the ring, not through the middle
  // of it), looked back for in steps; the rim rings and the net jostles from then for RATTLE seconds
  const RATTLE = 0.45, rattleAt = (sec) => { for (let j = 0; j * 0.05 < RATTLE; j++) { const p = ballAt(sec - j * 0.05); if (!Array.isArray(p)) continue;
    for (const s of [-1, 1]) { const r = Math.hypot(p[0] - (CX + s * HOOP_X), p[1] - CZ); if (Math.abs(r - 0.75) < 0.45 && Math.abs(p[2] - 10.3) < 0.8) return { u: (j * 0.05) / RATTLE, rattle: true, s }; } }
    return null; };
  // a play shown again: the move before it, then the play, from a close camera
  const REPLAY_END = 0.85, again = (scr, rp, sec) => {
    const n = byEv.get(rp.i); if (n == null || sec >= rp.t0 + (rp.dur || 1)) return false;
    const u = clamp((sec - rp.t0) / (rp.dur || 1), 0, 0.999), pre = B[n - 1]?.e && B[n - 1].scene === 'court' && B[n - 1].p0 && B[n - 1].kind === B[n - 1].e.act ? B[n - 1] : null, cam = closeOf(B[n].e);
    const k2 = pre ? (u - 0.3) / 0.7 : u; // (the cameras at the rim only come in once the ball is on its way)
    // (targets in frame: the replay ends as the ball drops through and the play is done, k 0.85 of the shot; the rest of
    // the walk-up is live again, never the rim's camera held on an empty basket and the stands)
    if (k2 > REPLAY_END) return false;
    // (the lead-up: a camera with the play in it, else centre court's, which always has it)
    if (pre && u < 0.3) { const kp = lerp(0.4, 1, u / 0.3), lc = LEAD_CAMS.includes(cam) ? cam : 'player'; shoot(scr, pre, kp, sec, inFrame((p) => shoot(p, pre, kp, sec, lc), { y0: 0, y1: 104 }).any ? lc : 'court'); return true; }
    // (a camera fixed on the rim only once the ball is in its picture: until then the one following the shooter)
    let use = (cam === 'under' || cam === 'stands') && k2 < 0.5 ? 'player' : cam;
    if (use !== 'player' && !inFrame((p) => shoot(p, B[n], k2, sec, use), { y0: 0, y1: 104 }).ball) use = 'player';
    if (!inFrame((p) => shoot(p, B[n], k2, sec, use), { y0: 0, y1: 104 }).any) use = 'court';
    shoot(scr, B[n], k2, sec, use);
    return true;
  };
  // ---------- DB-37 the introductions ----------
  // the visitors' shootaround at the end they start attacking: everyone with a ball, shooting from their own spot, the
  // ball back to them off the floor; the player being introduced at the free-throw line. Clearing: off to their bench.
  // The home side in the dark, each run out from the bench into a spotlight at centre court; the anthem, both benches lined up.
  const intros = (scr, b, k, sec) => {
    const all = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], A2 = [], balls = [];
    const on = b.scene === 'warm' ? [all, [0, 1, 2, 3, 4]] : b.scene === 'lights' ? [[5, 6, 7, 8, 9], all] : [all, all];
    const still = { ...b, p0: null, e: null, on, cheer: b.cheer ?? -1, hype: b.hype ?? 0.3 }, sc = scene(still, k, sec, sd, cast, { empty: true });
    let fx = 0, spot = null, near = null;
    if (b.scene === 'warm') {
      const hp = DH.hoopOf(0, 1), sg = hp[0] > CX ? 1 : -1, rim = [hp[0], hp[1], 10]; fx = wx(hp[0] - sg * 17);
      for (const j of all) {
        const star = b.kind === 'intro' && j === b.who, ang = ((j - 4.5) / 4.5) * 1.25, r = 14 + (j % 3) * 4.5, mine = star ? [hp[0] - sg * 15, hp[1]] : [hp[0] - sg * Math.cos(ang) * r, hp[1] + Math.sin(ang) * r];
        if (b.kind === 'clear') { // (off to the bench, the ball under an arm: the starters to the seats, the rest behind)
          const seat = [BENCH[0] + ((j % 5) - 2) * 3.4, DH.WID + (j < 5 ? 3.2 : 1.2)], w = clamp(k * 1.25 - (j % 5) * 0.04, 0, 1), at = mid(mine, seat, w * w * (3 - 2 * w));
          const f = actor(kitOf(sd, 0, j), w < 1 ? 'run' : 'stand', { sec, n: j, v: w < 1 ? 7 : 0, arms: 'chin' }, at, heading(w < 1 ? seat : [at[0], 0], at)); A2.push(f); balls.push(hold(f)); continue;
        }
        const per = 2.4 + hash(j * 7 + 1) * 0.9, ph = (((sec + hash(j * 3 + 2) * 5) / per) % 1 + 1) % 1, made = hash(j * 11 + Math.floor((sec + hash(j * 3 + 2) * 5) / per)) < 0.7, kind = r > 22 || star ? 'three' : 'mid';
        const R = RELEASE.shot, u = ph < 0.42 ? ph / 0.42 : 1, f = actor(kitOf(sd, 0, j), ph < 0.42 ? 'shot' : ph > 0.9 ? 'catch' : 'stand', { sec, n: j, u }, mine, heading(rim, mine)); A2.push(f);
        const from = [...mine, 8.8], path = flightOf(kind, from, rim, false, made, j * 31 + Math.floor(sec / per));
        balls.push(u < R ? hold(f) : ph < 0.42 ? path.fly(((u - R) / (1 - R)) * 0.35) : ph < 0.7 ? path.fly(0.35 + ((ph - 0.42) / 0.28) * 0.65) : ph < 0.78 ? (made ? [rim[0], rim[1], lerp(10.15, 1.2, (ph - 0.7) / 0.08)] : flownTo(path.end, offRim(rim), (ph - 0.7) / 0.08, 0.7))
          : flownTo(made ? [rim[0], rim[1], 1.2] : offRim(rim), [...toward(mine, rim, 1.2), 3.6], (ph - 0.78) / 0.22, made ? 1.6 : 0.8));
        if (star) spot = mine;
      }
    } else if (b.scene === 'lights') { // DB-37 out of the tunnel at a run, down between two lines of their teammates slapping hands with each, out into the spotlight at centre court
      const T0 = TUNNEL, lane = DH.WID - 2.6, end = [T0[0] + 22, lane], line = (j) => [CX + (j - 2) * 3.6, CZ - 3];
      const gauntlet = [5, 6, 7, 8, 9].map((j, n) => ({ j, at: [T0[0] + 5 + n * 4, lane + (n % 2 ? 2 : -2)] }));
      const path = (u) => u < 0.1 ? mid([T0[0], T0[1]], [T0[0] + 2, lane], u / 0.1) : u < 0.55 ? mid([T0[0] + 2, lane], end, (u - 0.1) / 0.45) : u < 0.75 ? mid(end, line(b.who), ease((u - 0.55) / 0.2)) : line(b.who);
      const run = path(k), going = k < 0.75, nxt = path(Math.min(1, k + 0.02));
      // the starters already out, on their line at centre court, and the one coming
      for (let j = 0; j < b.who; j++) { const at = line(j), mv = hash(j * 5 + Math.floor(sec / 0.8)) < 0.5 ? 'clap' : 'cheer'; A2.push(actor(kitOf(sd, 1, j), mv, { sec, n: j }, at, heading(run, at), mv === 'cheer' ? Math.max(0, Math.sin(sec * 7 + j)) * 0.8 : 0)); }
      const hi = gauntlet.some((g) => Math.abs(g.at[0] - run[0]) < 1.6) && going; // (a hand up as they pass each one)
      A2.push(actor(kitOf(sd, 1, b.who), going ? 'run' : Math.sin(sec * 6) > 0 ? 'cheer' : 'fist', { sec, n: b.who, v: going ? 13 : 0, arms: hi ? 'slap' : null }, run, heading(going ? nxt : [run[0], 0], run), !going && Math.sin(sec * 6) > 0 ? Math.max(0, Math.sin(sec * 6)) * 1.3 : 0));
      // the bench, two lines from the tunnel: each slaps hands as the runner goes by, and jumps after
      for (const g of gauntlet) { const d = run[0] - g.at[0], near = Math.abs(d) < 2 && going, after = d > 2 || !going;
        A2.push(actor(kitOf(sd, 1, g.j), near ? 'slap' : after ? (hash(g.j + Math.floor(sec / 0.6)) < 0.5 ? 'cheer' : 'clap') : 'stclap', { sec, n: g.j }, g.at, heading(near ? run : [g.at[0] - 3, lane], g.at), after && Math.sin(sec * 8 + g.j) > 0.3 ? 0.7 : 0)); }
      spot = run; fx = 0; if (k < 0.55) near = [wx(clamp(run[0], T0[0] + 4, T0[0] + 18)), wz(lane)]; // (down on the floor beside them for the run through the team, then the cut to centre court)
    } else { // the anthem: both benches on their feet in a line in front of their seats, still
      for (const tm of [0, 1]) for (const j of all) { const at = [BENCH[tm] + (j - 4.5) * 2.3, DH.WID - 2]; A2.push(actor(kitOf(sd, tm, j), 'stand', { sec, n: j + tm * 10 }, at, [0, 1])); }
    }
    sc.A.push(...A2); sc.ball = null; sc.balls = balls; if (b.scene === 'lights') sc.tunnel = TUNNEL;
    const c = near ? camera([near[0] + 4, 9, near[1] + 30], [near[0], 3.6, near[1] - 1], 0.66) : cameraFor('court', { fx });
    paint(scr, c, sc, still, sec, sd, null, 0, near ? null : c.at[0]);
    if (b.scene === 'lights') { // the lights out: everything two tones darker but the spotlight on the one being introduced, and two beams sweeping the stands
      const on2 = spot && onScreen(c, [wx(spot[0]), 3, wz(spot[1])]), b1 = [80 + Math.sin(sec * 0.9) * 60, 22], b2 = [80 + Math.sin(sec * 0.7 + 2) * 60, 26];
      for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
        const i = y * SW + x, d = on2 ? Math.hypot((x - on2[0]) / 1.3, y - on2[1]) : 99, beam = Math.hypot(x - b1[0], (y - b1[1]) * 1.8) < 14 || Math.hypot(x - b2[0], (y - b2[1]) * 1.8) < 12;
        scr.px[i] = d < 13 ? scr.px[i] : darker(scr.px[i], d < 17 || beam || y < 34 ? 1 : 2);
      }
      // (the crowd going nuts: on its feet, and the flashes going off all over the stands)
      for (let n = 0; n < 26; n++) { const r = hash(n * 13 + Math.floor(sec * 9)); if (r < 0.5) scr.set(Math.floor(hash(n * 7 + Math.floor(sec * 9) * 3) * SW), 2 + Math.floor(hash(n * 31 + Math.floor(sec * 9)) * 30), W); }
    }
    // the words: the card, or the line along the bottom
    // (the home side: the name along the bottom through the run-out, the card once they are in the light)
    if (b.kind === 'intro' && b.scene === 'lights' && k < 0.55) { const p = cards[b.team]?.[b.who]; if (p) bottomLine(scr, `#${p.num} ${p.name}`); }
    else if (b.kind === 'intro') introCard(scr, cards[b.team]?.[b.who], sd, b.team, b.scene === 'lights' ? (k - 0.55) / 0.45 : k);
    else bottomLine(scr, b.kind === 'clear' ? t('tv.dh.intro.clear', { team: short(sd.c[0].name) }) : t('tv.dh.intro.anthem'));
    if (b.kind === 'intro' && b.who === 0) { scr.rect(0, 0, SW, 12, K); centred(scr, (b.team ? t('tv.dh.intro.home', { team: short(sd.c[1].name) }) : t('tv.dh.intro.away', { team: short(sd.c[0].name) })).toUpperCase().slice(0, 38), 4, W); }
  };
  // (a clip of the studio show: the shot its beats lead up to chooses the camera)
  const clipCam = (n) => { for (const x of [n, n + 1, n - 1]) if (B[x]?.kind === 'shot' && B[x].e) return closeOf(B[x].e); return 'player'; };
  // everything but a commercial: the court from this beat's camera (or the winners, the desk, a card), then the bar
  const view = (scr, f, sec) => {
      const { b, k } = f;
      { const own = b.scene === 'final' ? 'final' : b.scene === 'desk' ? 'desk' : b.scene === 'card' ? 'card' : ['warm', 'lights', 'anthem'].includes(b.scene) ? 'intro' : null; if (own) shotNote(scr, own); }
      if (b.scene === 'final') { // the winners together and jumping, the bench on the court
        const w = b.team, still = { ...b, p0: null, e: null, cheer: w, hype: 1 }, sc = scene(still, k, sec, sd, cast, { empty: true });
        for (let i = 0; i < 7; i++) { // (A-7 each in their own way and their own time, never a row of clones: up and jumping, a fist, clapping, arms out; their own pace and height, turned their own way, in a loose knot)
          const own = hash(i * 31 + w * 7 + 5), r = hash(i * 13 + 2), rate = 5.5 + r * 3.5, jump = Math.sin(sec * rate + i * 2.3 + own * 6), how = own < 0.4 ? (jump > 0 ? 'cheer' : 'wide') : own < 0.6 ? 'fist' : own < 0.8 ? 'clap' : (jump > 0.3 ? 'cheer' : 'clap');
          const at = [CX + (i - 3) * 3 + (hash(i * 7 + 1) - 0.5) * 2.4, CZ + (hash(i * 11 + 3) - 0.5) * 4.5], face = [Math.sin(i * 2.1 + own) * 0.6, -1];
          sc.A.push(actor(kitOf(sd, w, i), how, { sec: sec + own * 3, n: i }, at, face, how === 'cheer' ? Math.max(0, jump) * (0.9 + 1.2 * r) : 0)); }
        paint(scr, cameraFor('final', {}), sc, still, sec, sd, null, 0);
      } else if (b.scene === 'desk') { studioDesk(scr, k * b.dur, sec, cast.desk, scoreLine(sd, b), [t('tuner.dribblehoops'), t('tv.dh.call.half')]); return; } // (A-3 half time in the studio, no bar or LIVE) // (the desk's own line is along the bottom, where the bar would be)
      else if (b.scene === 'warm' || b.scene === 'lights' || b.scene === 'anthem') { intros(scr, b, k, sec); return; }
      else if (b.scene === 'card') {
        shoot(scr, { ...b, e: null }, k, sec, 'court', { empty: true });
        if (b.card === 'pre') preCard(scr, sd, t('tuner.dribblehoops'));
        else if (b.card === 'five') card(scr, [short(sd.c[b.team].name), ...sd.c[b.team].squad.slice(0, 5).map((p) => `${p.pos.padEnd(2)} ${String(p.num).padStart(2)} ${p.name.toUpperCase().padEnd(10)}`)]);
        else if (b.card === 'half') card(scr, [t('tv.dh.call.half').toUpperCase(), scoreLine(sd, b), ...b.tops.map((top, tm) => topLine(sd, tm, top))]);
        else { const tops = m.players.map((side) => { const who2 = side.reduce((a, p, i) => (p.pts > side[a].pts ? i : a), 0); return { who: who2, n: side[who2].pts }; });
          card(scr, [t('tv.dh.final').toUpperCase(), scoreLine(sd, b), ...(m.periods > 4 ? [t('tv.dh.ot', { n: m.periods - 4 }).toUpperCase()] : []), ...tops.map((top, tm) => topLine(sd, tm, top)), t('tv.dh.call.wins', { team: short(sd.c[b.team].name) }).toUpperCase()]); }
        if (b.card !== 'pre') return; // (A-3 a full card carries the score: no bar or LIVE over it)
      } else if (b.rp && again(scr, b.rp, sec)) { /* a basket or a stop again, over the walk up or at a whistle */ }
      else if (STOPS.includes(b.kind)) { // ED-1 a stoppage cut as a few shots from the bank
        const tm = b.team ?? 0, sh = shotIn(stopPlan(b.dur, STOP_BANK[b.kind], Math.round(b.t * 10)), k * b.dur), name = sh.name;
        if (name === 'huddle' || name === 'behind') shoot(scr, b, k, sec, name === 'huddle' ? 'bench' : 'behind', { bench: tm });
        else if (name === 'other') shoot(scr, { ...b, team: 1 - tm }, k, sec, 'bench', { bench: 1 - tm });
        else if (name === 'crowd') fanShot(scr, sec, { seed: Math.round(b.t), side: 1, mood: b.cheer === 0 && b.hype >= 0.6 ? 'jeer' : b.cheer === 1 ? 'cheer' : 'clap', tag: false }); // (the fans close, in the front row: A-9, a crowd shot framed on the crowd, not the stanchion)
        else shoot(scr, b, k, sec, name, { bench: tm });
      }
      else if (b.cam === 'bench') shoot(scr, b, k, sec, 'bench', { bench: b.team ?? 0 });
      else if (b.cam === 'coach') shoot(scr, b, k, sec, 'coach');
      else shoot(scr, b, k, sec, cams && b.kind === b.e?.act ? clipCam(f.i) : b.cam || 'court');
      bar(scr, f, sd, sec, replay, calls[f.i]);
  };
  const house = houseOf(bc.match?.seed ?? 1, bc.finale ? 1 : 0);
  // (BR-2, ED-4 the station's stinger over every cut into and out of a replay)
  const edges = replay ? [] : replayEdges(B, (b) => b.replay || !!b.rp); // (a replay over the game going on, BC-31: in and out under the stinger too)
  return { total: bc.total, finale: bc.finale, courtAim, playX, draw: (scr, sec) => { setHouse(house); const f = frame(bc, sec); if (f.b.scene === 'ad') commercial(scr, f.b, f.k, sec); else view(scr, f, sec); const u = stingerAt(edges, sec); if (u != null) stinger(scr, u); },
    chrome: (scr, sec) => { if (scr.clean) return; const f = frame(bc, sec); if (f.b.scene !== 'ad') bar(scr, f, sd, sec, true, -Infinity); } }; // (HL-17 the interface alone)
}

// ---------- before a bet: the studio show ----------
// Highlights from other matches around the league (dunks, threes, blocks, shots at the buzzer; marked Highlights,
// Replay), the two announcers at the desk, and the commercials, round and round, as Prize Packing's (DB-15).
export function dribblehoopsStudio(seed) {
  let ch = null;
  return teamStudio(seed, HOOPS.length, studioMatch(DH, dribblehoopsChannel, 'dribblehoops'),
    (scr, into, sec, line, cast, home, shot) => {
      ch ||= people({ teams: home });
      const still = { scene: 'desk', kind: 'desk', q: 1, hype: 0.3, cheer: -1, dur: 10, p0: null, on: null, off: -1 }, sc = scene(still, 0, sec, ch, { ref: cast.ump, desk: cast.desk }, { empty: true });
      paint(scr, cameraFor('court', { fx: 0 }), sc, still, sec, ch, null, 0); deskOver(scr, into, sec, cast.desk, t(`tv.dh.studio.${line}`, deskNames(cast.desk)), shot); // (its clip on a big screen behind them, DK-5)
    });
}
