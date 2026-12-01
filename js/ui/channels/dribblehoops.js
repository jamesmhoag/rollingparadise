// DribbleHoops on the Sports Book's TV (docs/DRIBBLEHOOPS.md): draws a broadcast (sport/dribblehoops.js) at any
// moment, in six tones of green at 160 × 120. The court is a place in three dimensions (ui/fieldcam.js) and every camera
// is a spot in the building looking at it: the centre-court camera high on the near side, tracking the ball, tighter on
// a set offence and wider through the middle; and the close ones (low on a baseline, over a backboard, under the basket
// for a free throw, following a player or the ball, in front of a bench). Across the court from the main camera: the
// home bench, the announcers at their table, the visitors' bench, each coach on their feet, the home crowd behind.
// Everyone is an athlete at their own height with one of the twelve animals' heads. Everything here is a function of
// the moment, so the same second always draws the same picture.
import { W, E, S, K, H, M, darker, TV_W as SW, textWidth } from '../pix.js';
import { frame } from '../../sport/packing.js';
import * as DH from '../../sport/dribblehoops.js';
import { HOOPS } from '../../content/hoopteams.js';
import { TUNING } from '../../content/tuning.js';
import { BUILDS } from '../athlete.js';
import { commercial, anchors, hash, bottomLine } from './packing.js';
import { sides, F, RUN, card, callTimes, preCard, callLine, deskNames } from './globall.js';
import { teamStudio, washOut, scoreBoxes, underBar, scoreLine, lerp, mid, pose } from './teamgame.js';
import { camera, onScreen, poly, line3 } from '../pix3d.js';
import { ground, stood, lineHalf, crowd, cast as castOn } from '../fieldcam.js';
import { clamp } from '../../util.js';
import { t } from '../../text.js';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], unit = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
const hump = (u) => Math.sin(Math.PI * clamp(u, 0, 1));
// the poses that are basketball's own (the rest are Globall's, by name): facing right, feet at 0
const P = {
  drib1: pose('2,-18 1,-15 0,-8 -2,-12 -3,-9 3,-11 5,-8 2,-4 3,0 -2,-4 -3,0'), // the dribble: the hand down on the ball
  drib2: pose('2,-18 1,-15 0,-8 -2,-12 -3,-9 3,-11 4,-6 2,-4 3,0 -2,-4 -3,0'),
  guard: pose('1,-18 1,-15 0,-8 3,-12 6,-11 -2,-11 -3,-7 2,-4 3,0 -2,-4 -3,0'), // the ball protected: an arm out, the ball on the far hand
  juke: pose('-2,-18 -1,-15 0,-8 -3,-12 -5,-9 3,-11 5,-7 4,-4 6,0 -2,-4 -2,0'), // a wide step, the body leaning the other way
  gather: pose('0,-18 0,-15 0,-8 2,-12 3,-14 2,-11 4,-14 1,-4 2,0 -1,-4 -2,0'), // the ball brought up
  shoot: pose('0,-19 0,-16 0,-9 1,-19 2,-23 2,-19 4,-23 1,-5 1,0 -1,-5 -1,0'), // … and let go
  follow: pose('0,-19 0,-16 0,-9 0,-13 0,-10 2,-19 5,-21 1,-5 1,0 -1,-5 -1,0'), // the hand left hanging
  layup: pose('2,-19 1,-16 0,-9 -1,-13 -2,-10 3,-19 5,-23 3,-6 2,-2 -1,-5 -2,0'),
  dunk: pose('2,-19 1,-16 0,-9 3,-19 6,-22 3,-18 6,-21 2,-6 0,-3 -2,-5 -4,-2'),
  pass: pose('1,-19 1,-16 0,-9 3,-14 6,-14 3,-13 6,-13 1,-5 2,0 -1,-5 -3,0'),
  catch: pose('1,-19 1,-16 0,-9 2,-14 5,-16 2,-13 5,-15 1,-5 2,0 -1,-5 -2,0'),
  over: pose('0,-19 0,-16 0,-9 -1,-19 0,-23 1,-19 1,-23 1,-5 1,0 -1,-5 -1,0'), // the ball held over the head, to throw it in
  slide1: pose('1,-17 1,-14 0,-8 -3,-12 -6,-11 4,-12 7,-11 3,-4 5,0 -3,-4 -5,0'), // the defender's stance, sliding
  slide2: pose('1,-17 1,-14 0,-8 -3,-12 -6,-12 4,-12 7,-12 2,-4 3,0 -2,-4 -3,0'),
  reach: pose('3,-17 2,-14 0,-8 -2,-12 -3,-9 5,-11 9,-9 3,-4 5,0 -3,-4 -5,0'), // a hand at the ball
  hands: pose('0,-19 0,-16 0,-9 -2,-19 -2,-23 2,-19 3,-23 1,-5 2,0 -1,-5 -2,0'), // hands up
  set: pose('0,-18 0,-15 0,-8 1,-12 3,-11 1,-11 3,-10 1,-4 2,0 -1,-4 -2,0'), // feet set, arms in: a screen, a charge taken
  bench: pose('0,-14 0,-11 0,-5 1,-8 3,-6 1,-8 3,-5 4,-5 4,0 3,-5 3,0'), // sat on the bench
  towel: pose('0,-14 0,-11 0,-5 1,-10 1,-14 1,-8 3,-5 4,-5 4,0 3,-5 3,0'), // … wiping down
  drink: pose('0,-14 0,-11 0,-5 2,-9 2,-13 1,-8 3,-5 4,-5 4,0 3,-5 3,0'),
  lean: pose('2,-13 1,-10 0,-5 2,-7 4,-5 2,-7 4,-4 4,-5 4,0 3,-5 3,0'), // … leaning in
  point: pose('0,-19 0,-16 0,-9 -1,-12 -1,-9 3,-15 7,-16 1,-5 1,0 -1,-5 -1,0'),
  both: pose('1,-18 1,-15 0,-8 2,-12 4,-11 2,-11 4,-10 2,-4 3,0 -2,-4 -3,0'), // the dribble picked up: the ball in both hands, looking for someone
  kneel: pose('1,-13 1,-10 0,-4 2,-7 3,-4 2,-7 4,-5 3,-4 3,0 -1,-1 -5,0'), // down on a knee at the table, waiting to go in
  slap: pose('1,-19 1,-16 0,-9 -1,-12 -1,-9 3,-17 6,-20 1,-5 2,0 -1,-5 -2,0'), // a hand up to the one coming the other way
  // the referee's own signals: a basket (an arm straight up), a three (both), a foul (a fist up, the other arm at who
  // did it), a charge (a hand behind the head), a blocking foul (hands on hips), a timeout (a T), the shot clock (a tap
  // on the head), eight seconds (both hands out, fingers up)
  sigTwo: pose('0,-19 0,-16 0,-9 -1,-12 -1,-9 1,-20 1,-24 1,-5 1,0 -1,-5 -1,0'),
  sigThree: pose('0,-19 0,-16 0,-9 -2,-20 -2,-24 2,-20 2,-24 1,-5 1,0 -1,-5 -1,0'),
  sigFoul: pose('0,-19 0,-16 0,-9 -1,-20 -1,-24 3,-15 7,-14 1,-5 1,0 -1,-5 -1,0'),
  sigCharge: pose('0,-19 0,-16 0,-9 4,-19 1,-20 -3,-15 -7,-15 1,-5 1,0 -1,-5 -1,0'),
  sigBlock: pose('0,-19 0,-16 0,-9 -4,-12 -1,-9 4,-12 1,-9 1,-5 2,0 -1,-5 -2,0'),
  sigTime: pose('0,-19 0,-16 0,-9 0,-15 0,-21 4,-21 -3,-21 1,-5 1,0 -1,-5 -1,0'),
  sigClock: pose('0,-19 0,-16 0,-9 -1,-12 -1,-9 3,-21 0,-22 1,-5 1,0 -1,-5 -1,0'),
  sigEight: pose('0,-19 0,-16 0,-9 3,-17 6,-21 3,-16 6,-20 1,-5 1,0 -1,-5 -1,0'),
};
const poseOf = (p) => (typeof p === 'string' ? P[p] || F[p] || F.stand : p);
const WALK = ['r1', 'r2', 'r3', 'r4'], step = (sec, n, rate = 11) => (rate === 11 ? RUN(sec + n * 0.13) : WALK[Math.floor(sec * rate + n) % 4]);
// (the referee: a striped shirt over black; the coaches and the announcers in dark suits)
const STRIPES = { skin: H, sleeve: W, suit: W, thigh: K, legs: K, shoes: K }, SUITED = { skin: H, sleeve: S, suit: S, thigh: S, legs: S, shoes: K };
const UNITS = 25.2; // (how tall the basketball build stands, in its own units)

// ---------- the match's people ----------
// who: { teams: [two team indexes, the second at home], records, forms }. The home side changes tone if both wear the same.
function people(who) { const sd = sides({ clubs: who.teams, records: who.records, forms: who.forms }, HOOPS); sd.ix = who.teams; return sd; }
const man = (sd, team, id) => DH.playerOf(sd.ix[team], id);
const short = (s) => String(s).toUpperCase().slice(0, 20);
function callText(call, sd) {
  if (!call) return '';
  const tm = sd.c[call.team ?? 0], nm = (id) => (id != null && id >= 0 ? tm.squad[id]?.name ?? '' : '');
  return t(call.key, { name: nm(call.who), name2: nm(call.who2), team: tm.name, code: tm.code, n: call.n ?? 0 });
}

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
      const o = axis ? oz : ox, d = axis ? dz : dx; if (Math.abs(d) < 1e-9) continue;
      const tt = (lim - o) / d; if (tt <= 0 || tt >= best) continue;
      const u = axis ? ox + dx * tt : oz + dz * tt; if (Math.abs(u) > (axis ? EDGE_X : EDGE_Z) + 0.01) continue;
      best = tt; along = u + (axis ? 300 : 700) + (lim > 0 ? 0 : 1300); end = axis ? 0 : Math.sign(lim);
    }
    if (best === Infinity) return K;
    const h = oy + dy * best; if (h < 0) return S;
    if (h < 3) { const n = Math.floor(along / 14), f = along / 14 - n, kk = ((n % 4) + 4) % 4; return h > 2.6 ? H : f < 0.04 ? K : [M, K, S, E][kk] === K && h > 0.9 && h < 2 && f > 0.2 && f < 0.75 ? W : [M, K, S, E][kk]; }
    if (h > 40) return K;
    const c = crowd(along / 3, (h - 3) / 3, best * k > 0.8, px, py, light, lively, sec);
    return h > 24 ? darker(c) : c;
  };
}
// a basket: the support, the backboard, the rim and the net (kicking as a ball drops through), the shot clock over it
function basket(scr, c, list, s, clock, swish, sec) {
  const bx = s * (CX - 4), rx = s * HOOP_X, d = onScreen(c, [rx, 10, 0]); if (!d) return;
  list.add(d[2] + 0.4, () => {
    line3(scr, c, [s * (CX + 4), 0, 0], [s * (CX + 4), 11.5, 0], S); line3(scr, c, [s * (CX + 4), 11.5, 0], [bx, 11.5, 0], S);
    poly(scr, c, [[bx, 9.5, -3], [bx, 13, -3], [bx, 13, 3], [bx, 9.5, 3]], W);
    for (const [a, b2] of [[[bx, 10, -1], [bx, 11.5, -1]], [[bx, 11.5, -1], [bx, 11.5, 1]], [[bx, 11.5, 1], [bx, 10, 1]], [[bx, 9.5, -3], [bx, 9.5, 3]]]) line3(scr, c, a, b2, M);
    const rim = (i, r, y, wob = 0) => { const a = (i / 10) * Math.PI * 2; return [rx + Math.cos(a) * r, y, Math.sin(a) * r + wob]; };
    for (let i = 0; i < 10; i++) { const wob = swish ? Math.sin(sec * 30 + i) * 0.25 : 0; line3(scr, c, rim(i, 0.75, 10), rim(i, 0.45, 8.6, wob), W); line3(scr, c, rim(i, 0.75, 10), rim(i + 1, 0.75, 10), K); }
    const top = onScreen(c, [bx, 14.4, 0]);
    if (top && clock != null && top[2] < 150) { const str = String(Math.max(0, Math.ceil(clock))), w = textWidth(str) + 3; scr.rect(Math.round(top[0] - w / 2), Math.round(top[1]) - 3, w, 7, K); scr.text(str, Math.round(top[0] - w / 2) + 2, Math.round(top[1]) - 2, clock < 5 ? W : H); }
  });
}
// a slab in the world (a bench, the announcers' table): its top and the face toward us
function slab(scr, c, list, x0, x1, z0, z1, h, top, face) {
  const d = onScreen(c, [(x0 + x1) / 2, h, (z0 + z1) / 2]); if (!d) return;
  list.add(d[2] + 0.3, () => { const zf = c.at[2] > z1 ? z1 : z0; poly(scr, c, [[x0, 0, zf], [x0, h, zf], [x1, h, zf], [x1, 0, zf]], face); poly(scr, c, [[x0, h, z0], [x0, h, z1], [x1, h, z1], [x1, h, z0]], top); });
}
function hoopBall(scr, x, y, r) { scr.disc(x, y, r + 1, K); scr.disc(x, y, r, H); if (r >= 2) { scr.rect(x - r, y, r * 2 + 1, 1, S); scr.rect(x, y - r, 1, r * 2 + 1, S); } else scr.set(x, y, W); }

// ---------- who is where, doing what ----------
// One beat at k (0 … 1) → what the ten players are doing ({ [side × 5 + place]: { pose, up, face, at } }) and where
// the ball is ([x, y, height], court feet). at(side, place): where each stands now.
function verbs(b, k, sec, at) {
  const e = b.e, who = {}, off = e && e.off >= 0 ? e.off : b.off, def = 1 - off, q = b.q;
  const set = (tm, i, o) => { if (tm >= 0 && i >= 0) who[tm * 5 + i] = o; };
  const hp = off >= 0 ? DH.hoopOf(off, q) : [CX, CZ];
  // the ball in a player's hands: bounced (a dribble) unless a height is given; from: the side it is kept away from
  const held = (tm, i, h = null, from = null) => { const p = at(tm, i), d = from ? unit(sub(p, from)) : unit(sub(hp, p)); return [p[0] + d[0] * 1.4, p[1] + d[1] * 1.4, h ?? 0.5 + 2.6 * Math.abs(Math.sin(sec * 9))]; };
  let ball = b.has && b.has[0] >= 0 && b.has[1] >= 0 ? held(b.has[0], b.has[1], 3.4) : null;
  if (!e || !b.p1 || b.kind !== e.act) return { who, ball };
  const hk = e.rt && e.hold ? clamp(e.hold / b.dur, 0, 0.9) : e.still && e.act === 'inb' ? clamp(e.still / b.dur, 0, 0.9) : 0, go = k >= hk, u = go ? (k - hk) / (1 - hk) : 0;
  const start = (tm, i) => [b.p0[tm * 10 + i * 2], b.p0[tm * 10 + i * 2 + 1]], end = (tm, i) => [b.p1[tm * 10 + i * 2], b.p1[tm * 10 + i * 2 + 1]];
  const slide = Math.floor(sec * 5) % 2 ? 'slide1' : 'slide2', drib = Math.floor(sec * 6) % 2 ? 'drib1' : 'drib2';
  const marker = (m, pick) => set(def, m, { pose: !go ? slide : pick === 'steal' ? 'reach' : pick === 'block' ? 'hands' : slide, face: at(off, e.who ?? e.c) });
  // (sizing it up: the ball protected and bounced on the far hand, or, the dribble picked up, held in both)
  const sized = (c, m) => { set(off, c, { pose: e.dead ? 'both' : 'guard', face: m >= 0 ? mid(at(off, c), at(def, m), -1) : hp }); if (m >= 0) marker(m, null); return held(off, c, e.dead ? 3.8 : null, m >= 0 ? at(def, m) : null); };
  // a ball in flight from a to b2: up from the hands and down to them, higher the further it goes
  const flown = (a, b2, v, h0, h1, arc) => { const p = mid(a, b2, v); return [p[0], p[1], lerp(h0, h1, v) + hump(v) * arc]; };
  const rimOf = (tm) => DH.hoopOf(tm, q), through = (r, v, made) => (made ? [r[0], r[1], lerp(10, 1.2, v)] : [r[0], r[1], 10 + hump(v) * 1.5]);
  if (e.act === 'adv') { set(off, e.who, { pose: null, drib: true }); ball = held(off, e.who); }
  else if (e.act === 'play' || e.act === 'cut') ball = e.act === 'play' ? sized(e.who, e.by ?? -1) : held(off, e.c);
  else if (e.act === 'screen') { ball = k < 0.7 ? sized(e.who, e.by) : held(off, e.who); if (k > 0.55) set(off, e.scr, { pose: 'set' }); }
  else if (e.act === 'face') {
    if (!go) ball = sized(e.who, e.by);
    else {
      marker(e.by, e.def); const lost = e.res === 'strip' && u > 0.45;
      set(off, e.who, { pose: lost ? 'land' : e.pick === 'juke' ? 'juke' : null, drib: true }); ball = lost ? held(def, e.by, 3) : held(off, e.who);
    }
  } else if (e.act === 'pass' || e.act === 'inb') {
    const from = start(off, e.who), to = e.res === 'ok' ? end(off, e.to) : e.res === 'cut' ? end(def, e.by) : mid(from, end(off, e.to), 0.4), len = Math.hypot(to[0] - from[0], to[1] - from[1]);
    if (!go) ball = e.act === 'inb' ? held(off, e.who, 8) : sized(e.who, e.mk);
    else {
      if (e.act === 'pass' && e.mk >= 0 && e.def) marker(e.mk, e.def);
      set(off, e.who, { pose: u < 0.5 ? (e.act === 'inb' ? 'over' : 'pass') : 'stand', face: to });
      if (e.res === 'ok' && u > 0.6) set(off, e.to, { pose: 'catch', face: from }); if (e.res === 'cut' && u > 0.5) set(def, e.by, { pose: 'reach', face: from });
      ball = flown(mid(at(off, e.who), from, 0.5), to, u, e.act === 'inb' ? 8 : 4.6, e.res === 'tip' ? 1 : 4.6, e.res === 'tip' ? 3 : len / 14);
    }
    if (e.act === 'inb' && !go) set(off, e.who, { pose: 'over' });
  } else if (e.act === 'shot') {
    const sh = e.who, rim = rimOf(off), made = e.res === 'make' || e.res === 'and1', near = e.kind === 'dunk' || e.kind === 'layup', d = Math.hypot(rim[0] - start(off, sh)[0], rim[1] - start(off, sh)[1]);
    if (!go) ball = sized(sh, e.by ?? -1);
    else if (near) { // run in and up: laid in off the glass, or thrown down
      const dunk = e.kind === 'dunk', rise = hump((u - 0.38) / 0.5), top = dunk ? 3.1 : 2, hand = toward(at(off, sh), rim, 1.6), let2 = dunk ? 0.66 : 0.6;
      set(off, sh, { pose: u < 0.38 ? null : u < 0.9 ? e.kind : 'land', up: rise * top, face: rim, drib: u < 0.3 });
      ball = e.res === 'charge' ? held(off, sh, 4) : e.res === 'block' && u > 0.5 ? flown(hand, mid(hand, start(off, sh), 1.4), (u - 0.5) / 0.5, 9, 1, 2)
        : u < let2 ? (u < 0.3 ? held(off, sh) : [hand[0], hand[1], lerp(4.5, dunk ? 10.6 : 9.4, (u - 0.3) / (let2 - 0.3))]) : u < 0.76 ? flown(hand, rim, (u - let2) / (0.76 - let2), dunk ? 10.6 : 9.4, 10, dunk ? 0 : 0.8) : through(rim, (u - 0.76) / 0.24, made);
      if (e.by >= 0 && e.look === 'marked') set(def, e.by, e.res === 'charge' ? { pose: u < 0.5 ? 'set' : 'slideBack', face: at(off, sh) } : { pose: 'hands', up: rise * 2.2, face: at(off, sh) });
      if (e.res === 'charge' && u > 0.5) set(off, sh, { pose: 'land', face: rim });
    } else { // the jump shot: up, the wrist over, the hand left hanging
      const from = at(off, sh);
      set(off, sh, { pose: u < 0.2 ? 'gather' : u < 0.42 ? 'shoot' : u < 0.72 ? 'follow' : 'stand', up: hump((u - 0.16) / 0.4) * 1.5, face: rim });
      if (e.by >= 0 && e.look !== 'open') set(def, e.by, { pose: 'hands', up: e.look === 'marked' ? hump((u - 0.2) / 0.4) * 1.8 : 0, face: from });
      const v = (u - 0.3) / 0.56;
      ball = u < 0.3 ? [from[0], from[1], lerp(4.2, 9, u / 0.3)] : e.res === 'block' && v > 0.2 ? flown(mid(from, rim, 0.2), mid(from, rim, -0.3), (v - 0.2) / 0.8, 10.5, 1, 1.5)
        : v < 1 ? flown(from, rim, v, 9, 10, 1.5 + d / 5.5) : through(rim, (u - 0.86) / 0.14, made);
    }
  } else if (e.act === 'ft') {
    const rim = rimOf(e.team), from = at(e.team, e.who), v = (k - 0.35) / 0.5;
    set(e.team, e.who, { pose: k < 0.3 ? 'gather' : k < 0.55 ? 'shoot' : k < 0.8 ? 'follow' : 'stand', face: rim });
    ball = k < 0.35 ? [from[0], from[1], lerp(4.2, 8.6, k / 0.35)] : v < 1 ? flown(from, rim, v, 8.6, 10, 4) : through(rim, (k - 0.85) / 0.15, e.made);
  } else if (e.act === 'reb') {
    const rim = rimOf(off), to = end(e.team, e.slot);
    set(e.team, e.slot, { pose: 'hands', up: hump((k - 0.3) / 0.55) * 2.4, face: rim });
    ball = k < 0.55 ? flown(rim, [e.land[0], e.land[1]], k / 0.55, 10, 9.6, 1.6) : flown([e.land[0], e.land[1]], to, (k - 0.55) / 0.45, 9.6, 6, 0);
  } else if (e.act === 'loose') {
    const from = at(off, Math.max(0, e.c)), spot = e.at, to = e.oob ? [spot[0], spot[1] < CZ ? -4 : DH.WID + 4] : end(e.team, e.slot);
    if (!e.oob) set(e.team, e.slot, { pose: k > 0.5 ? 'reach' : null, face: spot });
    ball = k < 0.5 ? flown(from, spot, k / 0.5, 3, 0.6, 1.5) : flown(spot, to, (k - 0.5) / 0.5, 0.6, e.oob ? 0.6 : 3, 1);
  } else if (e.act === 'tip') {
    for (const tm of [0, 1]) set(tm, 4, { pose: 'hands', up: hump(k / 0.6) * 2.6, face: [CX, CZ] });
    ball = k < 0.5 ? [CX, CZ, 5 + hump(k) * 9] : flown([CX, CZ], end(e.win, 0), (k - 0.5) / 0.5, 12, 4, 0);
  }
  return { who, ball };
}
const toward = (a, b2, d) => { const v = unit(sub(b2, a)); return [a[0] + v[0] * d, a[1] + v[1] * d]; };
// the benches across the court (the home side's on our left), each coach on their feet, the two at the table
const BENCH = [70, 24], TABLE = [CX, DH.WID + 4.5];
const REF_POSE = { toss: 'sigThree', foul: 'sigFoul', two: 'sigTwo', three: 'sigThree', charge: 'sigCharge', blocking: 'sigBlock', end: 'sigTwo', timeout: 'sigTime', shot: 'sigClock', eight: 'sigEight', ft: 'sigTwo' };
// a scene: everyone to draw ({ x, y, hx, hy, pose, kit, up }) and the ball. o.bench: a side gathered at its bench
function scene(b, k, sec, sd, cast, o = {}) {
  const A = [], live = !!b.p0 && !o.empty, at = (tm, i) => mid([b.p0[tm * 10 + i * 2], b.p0[tm * 10 + i * 2 + 1]], [b.p1[tm * 10 + i * 2], b.p1[tm * 10 + i * 2 + 1]], k);
  const V = live ? verbs(b, k, sec, at) : { who: {}, ball: null }, ball = o.bench != null ? null : V.ball, bx = ball ? ball[0] : CX, by = ball ? ball[1] : CZ;
  const kit = (tm, id) => { const p = man(sd, tm, id); return { look: sd.look[tm], pat: sd.pat[tm], accent: sd.accent[tm], animal: p.animal, ft: p.ft }; };
  const put = (x, y, h, pz, kt, up = 0) => A.push({ x, y, hx: h[0], hy: h[1], pose: poseOf(pz), kit: kt, up });
  const change = b.kind === 'sub' && b.e ? b.e : null, huddle = (tm) => !change && o.bench != null;
  if (live) for (const tm of [0, 1]) for (let i = 0; i < 5; i++) {
    const id = b.on[tm][i], v = V.who[tm * 5 + i]; if (change && change.team === tm && id === change.now) continue;
    if (huddle(tm)) { const a = (i - 2) * 0.5; put(BENCH[tm] + Math.sin(a) * 7, DH.WID + 0.5 - Math.cos(a) * 3.5, [-Math.sin(a), 1], Math.floor(sec * 2 + i) % 2 ? 'stand' : 'ready2', kit(tm, id)); continue; }
    const p = v?.at || at(tm, i), n = tm * 10 + i * 2, mv = [b.p1[n] - b.p0[n], b.p1[n + 1] - b.p0[n + 1]], fast = Math.hypot(mv[0], mv[1]) / Math.max(0.2, b.dur) > 2.2;
    const face = v?.face ? sub(v.face, p) : fast ? mv : sub([bx, by], p), mine = v?.pose ?? (fast ? step(sec, i + tm * 3) : v?.drib ? (Math.floor(sec * 6) % 2 ? 'drib1' : 'drib2') : tm === b.off ? (Math.floor(sec * 2 + i) % 2 ? 'ready2' : 'stand') : Math.floor(sec * 4 + i) % 2 ? 'slide1' : 'slide2');
    put(p[0], p[1], Math.hypot(face[0], face[1]) < 0.01 ? [1, 0] : face, mine, kit(tm, id), v?.up || 0);
  }
  // the referee, down the near sideline with the ball
  if (live && o.bench == null) put(clamp(bx * 0.8 + CX * 0.2, 5, DH.LEN - 5), 2.5, REF_POSE[b.ref] && k < 0.85 ? [bx < CX ? 1 : -1, 0] : [0, 1], REF_POSE[b.ref] && k < 0.85 ? REF_POSE[b.ref] : 'stand', { look: STRIPES, pat: 'stripes', accent: K, animal: cast.ref, ft: 6.2 });
  for (const tm of [0, 1]) {
    // the five on the bench: wiping down, drinking, leaning in; up for their own side's big moments
    const sat = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((id) => (!b.on || !b.on[tm].includes(id)) && !(change && change.team === tm && id === change.was)).slice(0, 5), up = b.cheer === tm && b.hype >= 0.75;
    if (change && change.team === tm) { // the one going in kneels at the table end of the bench, up and out to the line; a slap of hands; the one coming off to a towel and the bench
      const side = tm ? 1 : -1, wait = [BENCH[tm] + side * 10, DH.WID + 1.6], line = [BENCH[tm] + side * 5, DH.WID - 1.5], inn = [line[0], DH.WID - 12], seat = [BENCH[tm] + side * 8.5, DH.WID + 4.6];
      const a = k < 0.3 ? wait : k < 0.6 ? mid(wait, line, (k - 0.3) / 0.3) : mid(line, inn, (k - 0.6) / 0.4), z = k < 0.55 ? mid(inn, line, k / 0.55) : mid(line, seat, (k - 0.55) / 0.45), meet = k > 0.45 && k < 0.66;
      put(a[0], a[1], k < 0.3 ? [0, -1] : sub(k < 0.6 ? line : inn, a), k < 0.3 ? 'kneel' : meet ? 'slap' : step(sec, 1), kit(tm, change.now));
      put(z[0], z[1], k > 0.9 ? [0, -1] : sub(k < 0.55 ? line : seat, z), meet ? 'slap' : k > 0.9 ? 'towel' : step(sec, 2, 6), kit(tm, change.was));
    }
    sat.forEach((id, n) => { const r = hash(id * 17 + tm * 91 + Math.floor(sec / 3.5)), x = BENCH[tm] + (n - 2) * 3.4; put(x, DH.WID + 4.6, [0, -1], up ? (Math.floor(sec * 5 + n) % 2 ? 'fists' : 'leap') : r < 0.2 ? 'towel' : r < 0.35 ? 'drink' : r < 0.55 ? 'lean' : 'bench', kit(tm, id), up ? Math.max(0, Math.sin(sec * 8 + n)) * 0.8 : 0); });
    // the coach: pacing with the ball, pointing, arms out at a call against them, down in the middle of a huddle
    const c = TEAMS_COACH(sd, tm), cx = BENCH[tm] + clamp((bx - BENCH[tm]) * 0.3, -11, 11), against = b.kind === 'whistle' && b.e?.team === tm, pacing = Math.abs(Math.sin(sec * 0.7 + tm * 2)) > 0.55;
    const cp = huddle(tm) ? 'squat' : against ? 'wide' : b.cheer === tm && b.hype >= 0.7 ? 'fists' : b.cheer === 1 - tm && b.hype >= 0.85 ? 'head' : pacing ? step(sec, tm, 5) : hash(Math.floor(sec / 2.2) + tm * 7) < 0.5 ? 'point' : 'stand';
    put(huddle(tm) ? BENCH[tm] : cx, DH.WID + (huddle(tm) ? 0.2 : 1.8), huddle(tm) ? [0, 1] : pacing ? [Math.cos(sec * 0.7 + tm * 2) > 0 ? 1 : -1, 0] : [bx - cx, -6], cp, c);
  }
  // the two announcers at their table, facing us
  cast.desk.forEach((animal, n) => put(TABLE[0] + (n ? 2.6 : -2.6), TABLE[1] + 1.2, [0, -1], hash(n * 5 + Math.floor(sec / 1.7)) < 0.3 ? 'lean' : 'bench', { look: SUITED, animal, ft: 6 }));
  return { A, ball };
}
const TEAMS_COACH = (sd, tm) => ({ look: SUITED, animal: sd.c[tm].coach, ft: 6.1 });

// ---------- the cameras ----------
// name → a camera for this moment. g: { ball: [x, y, h] (court), fx: where the main camera is looking along the
// court, s: which end (+1: x 94), who: a player's place to follow, team: whose bench }
function cameraFor(name, g) {
  const s = g.s || 1, bw = g.ball ? [wx(g.ball[0]), g.ball[2], wz(g.ball[1])] : [0, 4, 0];
  if (name === 'baseline') return camera([s * (CX + 3), 3.6, 10], [s * (CX - 9), 4.4, 0], 0.78);
  if (name === 'ft') return camera([s * (HOOP_X - 27), 7.5, 15], [s * (HOOP_X - 4), 6.5, 0], 0.7); // (behind the shooter's shoulder, the basket beyond)
  if (name === 'basket') return camera([s * (CX - 4.6), 14.4, 0.01], [s * (CX - 10.5), 0, 0], 1); // (over the top of the backboard, looking down past the rim at the floor)
  if (name === 'bench') return camera([wx(BENCH[g.team ?? 0]), 6, -4], [wx(BENCH[g.team ?? 0]), 3.2, -CZ - 5], 0.95);
  if (name === 'ball') return camera([bw[0] * 0.75, 13, CZ + 16], [bw[0], Math.max(4, bw[1] * 0.8), bw[2]], 0.42);
  if (name === 'player') { const p = g.who || [CX, CZ]; return camera([wx(p[0]) - s * 5, 10, wz(p[1]) + 24], [wx(p[0]), 4.2, wz(p[1])], 0.6); }
  if (name === 'final') return camera([0, 6.5, 30], [0, 5, 0], 0.72);
  // centre court: high on the near side, tracking the ball; tighter on a set offence, wider through the middle
  const fx = clamp(g.fx, -(CX - 22), CX - 22), wide = clamp(1 - (Math.abs(g.fx) - 9) / 14, 0, 1);
  return camera([fx, 31, CZ + 47], [fx, 3, -6], lerp(0.66, 0.86, wide));
}
function paint(scr, c, sc, b, sec, sd, clocks, swish, near = null) {
  const e = b.e, ft = e && b.kind === 'ft' ? { s: DH.hoopOf(e.team, b.q)[0] > CX ? 1 : -1, home: e.team === 1 } : null;
  const jeer = (b.cheer === 0 && b.hype >= 0.65) || (b.kind === 'whistle' && e?.team === 1 && e.kind !== 'charge');
  ground(scr, c, floorTone, arena(sd, sec, { hype: b.hype, cheer: b.cheer, ft, jeer }));
  const list = castOn(scr, c);
  for (const s of [-1, 1]) basket(scr, c, list, s, clocks, swish === s, sec);
  for (const tm of [0, 1]) slab(scr, c, list, wx(BENCH[tm]) - 9, wx(BENCH[tm]) + 9, -CZ - 6.4, -CZ - 4.6, 1.5, M, S);
  slab(scr, c, list, -6, 6, -CZ - 4.6, -CZ - 2.6, 2.7, H, K);
  for (const a of sc.A) {
    const x = wx(a.x), z = wz(a.y), on = onScreen(c, [x, 0, z]); if (!on) continue;
    list.add(on[2], () => stood(scr, c, x, z, [a.hx, -a.hy], a.kit.ft / UNITS, a.pose, a.kit.look, { animal: a.kit.animal, pat: a.kit.pat, accent: a.kit.accent, build: BUILDS.hoops, up: a.up }));
  }
  if (sc.ball) list.ball([wx(sc.ball[0]), sc.ball[2] + 0.4, wz(sc.ball[1])], 0.42, (x, y, r) => hoopBall(scr, x, y, r));
  list.flush();
  // the near stand's front rows, backs to us along the bottom of the picture: sliding as the camera pans, up for a home moment
  if (near != null) for (let n = -1; n < 20; n++) {
    const slid = Math.round(near * 2), col = n + Math.floor(slid / 9), r = hash(col * 37 + 11), x = n * 9 - (((slid % 9) + 9) % 9), up = b.cheer === 1 && r < 0.2 + b.hype * 0.7 && Math.sin(sec * (7 + r * 5) + r * 9) > 0;
    const y = 113 + Math.round(r * 2) - (up ? 2 : 0), tone = r < 0.5 ? K : S;
    scr.disc(x + 4, y, 3, tone); scr.rect(x, y + 3, 9, 8, tone); if (up) { scr.rect(x, y - 5, 2, 6, tone); scr.rect(x + 7, y - 5, 2, 6, tone); }
  }
}

// ---------- the bar, the cards, the desk ----------
// The score bar along the top: both sides and their points (the side with the ball brighter), the period and the game
// clock, each side's fouls this period (lit once it is giving up free throws) and timeouts left, the shot clock.
function bar(scr, f, sd, sec, replay, callT) {
  const b = f.b, T = TUNING.dribblehoops, done = b.scene === 'final' || b.card === 'result', scored = b.e && b.kind === b.e.act && f.k > 0.86 ? b.e.score : b.score;
  scr.rect(0, 0, SW, 12, K); scr.rect(0, 11, SW, 1, E);
  let x = scoreBoxes(scr, sd, scored, b.off) + 1;
  if (done) { const s = t('tv.dh.final').toUpperCase(); scr.text(s, SW - 3 - textWidth(s), 3, W); }
  else {
    const left = Math.max(0, DH.periodSecs(b.q) - f.clock), per = b.q <= 4 ? `Q${b.q}` : b.q > 5 ? `OT${b.q - 4}` : 'OT';
    x += scr.text(per, x, 3, H) + 4; x += scr.text(left < 60 ? left.toFixed(1) : `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`, x, 3, W) + 5;
    for (const i of [0, 1]) {
      for (let n = 0; n < T.bonus; n++) scr.rect(x + n * 3, 2 + i * 4, 2, 3, n < b.tf[i] ? (b.tf[i] >= T.bonus ? W : H) : S);
      for (let n = 0; n < T.timeouts; n++) scr.rect(x + T.bonus * 3 + 2 + n * 3, 3 + i * 4, 2, 1, n < b.tos[i] ? W : S);
    }
    const sc = Math.max(0, lerp(b.sc[0], b.sc[1], f.k)), str = String(Math.ceil(sc)).padStart(2, ' ');
    scr.rect(SW - 13, 1, 12, 9, sc < 5 && Math.floor(sec * 4) % 2 ? M : S); scr.text(str, SW - 11, 3, W);
  }
  underBar(scr, callLine(callText(b.call, sd), sec, callT, b), replay || b.replay || !!b.rp, sec);
}
const topLine = (sd, tm, top) => `${sd.c[tm].code} ${String(sd.c[tm].squad[top.who]?.name ?? '').toUpperCase()} ${top.n}`;

// which close camera shows a play again, and who it follows
const closeOf = (e) => (e.act !== 'shot' ? 'player' : e.res === 'block' || e.res === 'charge' ? 'baseline' : e.kind === 'dunk' || e.kind === 'layup' ? 'player' : e.pts === 3 ? 'ball' : 'basket');
// The channel for one match: draw(scr, sec) paints the broadcast at `sec` seconds in. who: { teams, records, forms }.
// replay: a clip in the studio show (marked Replay, and seen from the close cameras).
export function dribblehoopsChannel(bc, who, { replay = false } = {}) {
  const sd = people(who), m = bc.match, cast = bc.cast || { ref: 'owl', desk: ['hog', 'fox'] }, calls = callTimes(bc), B = bc.beats;
  const byEv = new Map(); B.forEach((b, n) => { if (b.e && b.i != null && b.kind === b.e.act) byEv.set(b.i, n); });
  // where the ball is at a moment (for the camera, which eases after it)
  const ballAt = (sec) => { const f = frame(bc, sec), b = f.b; if (!b.p0 || b.scene !== 'court') return null; return scene(b, f.k, sec, sd, cast).ball; };
  const focus = (sec) => { let n = 0, x = 0; for (const d of [-0.45, -0.3, -0.15, 0, 0.12]) { const p = ballAt(sec + d); if (p) { x += p[0]; n++; } } return n ? wx(x / n) : 0; };
  const endOf = (b, e) => (e && e.off >= 0 ? (DH.hoopOf(e.act === 'ft' ? e.team : e.off, b.q)[0] > CX ? 1 : -1) : 1);
  // one beat of the court from a camera
  const shoot = (scr, b, k, sec, name, o = {}) => {
    const sc = scene(b, k, sec, sd, cast, o), e = b.e, s = endOf(b, e), act = e && b.kind === e.act ? e : null;
    const who = act && b.p1 ? (() => { const tm = act.act === 'face' && act.res === 'strip' ? 1 - act.off : act.off, i = act.act === 'face' && act.res === 'strip' ? act.by : act.who ?? act.c ?? 0, n = tm * 10 + Math.max(0, i) * 2; return mid([b.p0[n], b.p0[n + 1]], [b.p1[n], b.p1[n + 1]], k); })() : null;
    const c = cameraFor(name, { ball: sc.ball, fx: name === 'court' ? focus(sec) : 0, s, who, team: o.bench ?? b.team });
    const made = act && ((act.act === 'shot' && (act.res === 'make' || act.res === 'and1')) || (act.act === 'ft' && act.made)) && k > 0.8;
    paint(scr, c, sc, b, sec, sd, b.scene === 'court' && b.sc ? lerp(b.sc[0], b.sc[1], k) : null, made ? s : 0, name === 'court' ? c.at[0] : null);
  };
  // a play shown again: the move before it, then the play, from a close camera
  const again = (scr, rp, sec) => {
    const n = byEv.get(rp.i); if (n == null) return false;
    const u = clamp((sec - rp.t0) / (rp.dur || 1), 0, 0.999), pre = B[n - 1]?.e && B[n - 1].scene === 'court' && B[n - 1].p0 && B[n - 1].kind === B[n - 1].e.act ? B[n - 1] : null, cam = closeOf(B[n].e);
    if (pre && u < 0.3) shoot(scr, pre, lerp(0.4, 1, u / 0.3), sec, cam === 'ball' || cam === 'basket' ? 'player' : cam); else shoot(scr, B[n], pre ? (u - 0.3) / 0.7 : u, sec, cam);
    return true;
  };
  // (a clip of the studio show: the shot its beats lead up to chooses the camera)
  const clipCam = (n) => { for (const x of [n, n + 1, n - 1]) if (B[x]?.kind === 'shot' && B[x].e) return closeOf(B[x].e); return 'player'; };
  // everything but a commercial: the court from this beat's camera (or the winners, the desk, a card), then the bar
  const view = (scr, f, sec) => {
      const { b, k } = f;
      if (b.scene === 'final') { // the winners together and jumping, the bench on the court
        const w = b.team, still = { ...b, p0: null, e: null, cheer: w, hype: 1 }, sc = scene(still, k, sec, sd, cast, { empty: true });
        for (let i = 0; i < 7; i++) { const p = man(sd, w, i); sc.A.push({ x: CX + (i - 3) * 3.2, y: CZ + (i % 2) * 3, hx: 0, hy: -1, pose: poseOf(Math.sin(sec * 7 + i * 1.7) > 0 ? 'leap' : 'wide'), kit: { look: sd.look[w], pat: sd.pat[w], accent: sd.accent[w], animal: p.animal, ft: p.ft }, up: Math.max(0, Math.sin(sec * 7 + i * 1.7)) * 1.6 }); }
        paint(scr, cameraFor('final', {}), sc, still, sec, sd, null, 0);
      } else if (b.scene === 'desk') { shoot(scr, { ...b, e: null, cam: 'court' }, k, sec, 'court', { empty: true }); washOut(scr); anchors(scr, k * b.dur, sec, cast.desk, t('tv.bug').toUpperCase()); bottomLine(scr, scoreLine(sd, b)); }
      else if (b.scene === 'card') {
        shoot(scr, { ...b, e: null }, k, sec, 'court', { empty: true });
        if (b.card === 'pre') preCard(scr, sd, t('tuner.dribblehoops'));
        else if (b.card === 'five') card(scr, [short(sd.c[b.team].name), ...sd.c[b.team].squad.slice(0, 5).map((p) => `${p.pos.padEnd(2)} ${String(p.num).padStart(2)} ${p.name.toUpperCase().padEnd(10)}`)]);
        else if (b.card === 'half') card(scr, [t('tv.dh.call.half').toUpperCase(), scoreLine(sd, b), ...b.tops.map((top, tm) => topLine(sd, tm, top))]);
        else { const tops = m.players.map((side) => { const who2 = side.reduce((a, p, i) => (p.pts > side[a].pts ? i : a), 0); return { who: who2, n: side[who2].pts }; });
          card(scr, [t('tv.dh.final').toUpperCase(), scoreLine(sd, b), ...(m.periods > 4 ? [t('tv.dh.ot', { n: m.periods - 4 }).toUpperCase()] : []), ...tops.map((top, tm) => topLine(sd, tm, top)), t('tv.dh.call.wins', { team: short(sd.c[b.team].name) }).toUpperCase()]); }
      } else if (b.rp && again(scr, b.rp, sec)) { /* a basket or a stop again, over the walk up or at a whistle */ }
      else if (b.cam === 'bench') shoot(scr, b, k, sec, 'bench', { bench: b.team ?? 0 });
      else shoot(scr, b, k, sec, replay && b.kind === b.e?.act ? clipCam(f.i) : b.cam || 'court');
      bar(scr, f, sd, sec, replay, calls[f.i]);
  };
  return { total: bc.total, finale: bc.finale, draw: (scr, sec) => { const f = frame(bc, sec); if (f.b.scene === 'ad') commercial(scr, f.b, f.k, sec); else view(scr, f, sec); } };
}

// ---------- before a bet: the studio show ----------
// Highlights from other matches around the league (dunks, threes, blocks, shots at the buzzer; marked Highlights,
// Replay), the two announcers at the desk, and the commercials, round and round, as Prize Packing's (DB-15).
export function dribblehoopsStudio(seed) {
  let ch = null;
  return teamStudio(seed, HOOPS.length, (sd2, teams) => { const bc = DH.broadcast(DH.script(sd2, teams.map((team) => ({ p: 0.5, team })))); return { bc, clips: DH.highlights(bc), channel: (cut) => dribblehoopsChannel(cut, { teams }, { replay: true }) }; },
    (scr, into, sec, line, cast, home) => {
      ch ||= people({ teams: home });
      const still = { scene: 'desk', kind: 'desk', q: 1, hype: 0.3, cheer: -1, dur: 10, p0: null, on: null, off: -1 }, sc = scene(still, 0, sec, ch, { ref: cast.ump, desk: cast.desk }, { empty: true });
      paint(scr, cameraFor('court', { fx: 0 }), sc, still, sec, ch, null, 0); washOut(scr);
      anchors(scr, into, sec, cast.desk, t('tv.bug').toUpperCase()); bottomLine(scr, t(`tv.dh.studio.${line}`, deskNames(cast.desk)));
    });
}
