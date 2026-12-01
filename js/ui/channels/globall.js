// Globall on the Sports Book's TV (docs/GLOBALL.md): draws a broadcast (sport/globall.js) at any moment, in four
// colours at 160 × 120. The stadium camera, locked high in the main stand, slides along to follow the ball goal to goal:
// the far stand and its boards, the pitch in perspective with the 22 small players round the ball, the near crowd, and
// the broadcast bar along the top. Close-ups for the celebrations, the frustration and the goalkeeper's punt; a closer
// view for each kick-off; the shootout from behind the kicker. Everyone is one of the twelve animals.
// Everything here is a function of the moment, so the same second always draws the same picture.
import { W, E, S, K, TV_W as SW, TV_H as SH, figure, place, snap, textWidth, NECK, HIP, HB, HF } from '../pix.js';
import { frame } from '../../sport/packing.js';
import { ANIMALS } from '../../content/packers.js';
import * as GL from '../../sport/globall.js';
import { CLUBS } from '../../content/clubs.js';
import { commercial, anchors, headFor, hash, animalAt, crowdHead, centred, studioShow, bottomLine } from './packing.js';
import { RNG, clamp } from '../../util.js';
import { t } from '../../text.js';

const wave = (s, f, ph) => Math.sin(s * f + ph);
const pose = (s) => s.split(' ').map((p) => p.split(',').map(Number));
// ---------- the big figures (close-ups, kick-offs, the shootout): poses facing right, feet at 0 ----------
const F = {
  stand: pose('0,-19 0,-16 0,-9 -1,-12 -1,-9 1,-12 1,-9 1,-5 1,0 -1,-5 -1,0'),
  run1: pose('2,-18 1,-16 0,-9 -2,-13 -4,-10 3,-13 5,-15 3,-5 5,-2 -2,-5 -4,-1'),
  run2: pose('2,-18 1,-16 0,-9 3,-13 5,-15 -2,-13 -4,-10 -2,-5 -4,-1 3,-5 5,-2'),
  naruto1: pose('5,-16 3,-14 0,-8 -2,-12 -7,-11 -1,-13 -6,-12 3,-4 5,-1 -2,-4 -4,0'),
  naruto2: pose('5,-16 3,-14 0,-8 -2,-12 -7,-11 -1,-13 -6,-12 -2,-4 -4,0 3,-4 5,-1'),
  slide: pose('-1,-14 -1,-11 0,-5 -3,-13 -5,-17 2,-13 4,-17 3,-1 -3,0 4,-1 -2,0'),
  fists: pose('0,-19 0,-16 0,-9 -2,-15 -2,-20 2,-15 2,-20 1,-5 2,0 -1,-5 -2,0'),
  duck: pose('4,-10 2,-9 -1,-5 3,-7 6,-7 4,-6 7,-6 3,-3 3,0 1,-3 0,0'),
  head: pose('0,-19 0,-16 0,-9 -3,-17 -1,-21 3,-17 1,-21 1,-5 1,0 -1,-5 -1,0'),
  squat: pose('3,-10 2,-9 -2,-5 1,-7 3,-4 2,-7 4,-4 2,-3 3,0 -1,-3 0,0'),
  sat: pose('1,-12 1,-9 0,-3 3,-6 5,-3 2,-6 4,-2 5,-2 8,0 4,-1 7,0'),
  hold: pose('0,-19 0,-16 0,-9 2,-13 3,-11 2,-12 3,-11 1,-5 1,0 -1,-5 -1,0'),
  punt: pose('-2,-18 -1,-15 0,-9 -3,-14 -6,-15 2,-14 5,-16 -1,-5 -1,0 5,-10 9,-14'),
  kick: pose('-1,-18 -1,-15 0,-9 -3,-13 -5,-12 2,-12 4,-13 -1,-5 -1,0 4,-7 8,-8'),
  ready: pose('0,-18 0,-15 0,-8 -4,-12 -7,-11 4,-12 7,-11 -3,-4 -4,0 3,-4 4,0'),
  dive: pose('10,-9 7,-9 0,-8 10,-11 14,-12 10,-10 14,-10 -4,-8 -8,-7 -4,-9 -8,-10'),
  crouch: pose('0,-13 0,-11 0,-6 -3,-8 -4,-4 3,-8 4,-4 -3,-3 -4,0 3,-3 4,0'),
};
// how each pose holds its head (packing.js headFor): face down diving, bowed when down, square on looking along
const HEAD_AS = { dive: 'flat', squat: 'sitHead', sat: 'sitHead', ready: 'flexFront', crouch: 'flexFront' };
const LOOKS = { light: { skin: W, suit: W, legs: K, shoes: K }, dark: { skin: E, suit: K, legs: W, shoes: K } };
const ACCENT = { light: E, dark: S };
const keeperLook = (tone) => ({ skin: S, suit: S, legs: tone === 'light' ? K : W, shoes: K });
const REF = { skin: K, suit: K, legs: K, shoes: K };

// a kit's pattern over the shirt: stripes, hoops, halves or a sash, in the accent colour
function kitPattern(scr, j, z, look, pat, accent) {
  if (!pat || pat === 'plain') return;
  const half = Math.round(2.5 * z), [nx, ny] = j[NECK], [hx, hy] = j[HIP];
  for (let y = Math.min(ny, hy); y <= Math.max(ny, hy); y++) for (let x = Math.min(nx, hx) - half; x <= Math.max(nx, hx) + half; x++) {
    if (x < 0 || y < 0 || x >= SW || y >= SH || scr.px[y * SW + x] !== look.suit) continue;
    const u = x - nx, v = y - ny, m4 = (n) => ((n % 4) + 4) % 4;
    if (pat === 'stripes' ? m4(u) < 2 : pat === 'hoops' ? m4(v) < 2 : pat === 'halves' ? u < 0 : Math.abs(u + v * 0.7) < z * 1.3) scr.set(x, y, accent);
  }
}
// one big figure: a pose at (x, y) facing dir, z its size, in a look, with its animal's head
function big(scr, key, x, y, dir, z, look, animal, sec, o = {}) {
  const j = o.joints || snap(place(F[key], x, y, dir, z)), as = HEAD_AS[key] || key;
  const hd = headFor(animal, j, dir, as, sec, z >= 2.6 ? 2 : 1), view = o.view ? { kind: o.view } : null;
  figure(scr, j, look, z, hd, true, view);
  if (o.pat) kitPattern(scr, j, z, look, o.pat, o.accent);
  return j;
}
const bob = (key, sec, ph, amp = 1) => { const j = F[key].map((p) => p.slice()); for (const i of [HB, HF]) j[i][1] += Math.round(wave(sec, 6, ph) * amp); return j; };

// ---------- the match's people: kits, names, heads ----------
// who: { clubs: [two club indexes], records, forms }. The away club changes into the other tone if both play in the same.
function sides(who) {
  const c = who.clubs.map((i) => CLUBS[i] || CLUBS[0]), tone = [c[0].kit.shirt, c[1].kit.shirt === c[0].kit.shirt ? (c[0].kit.shirt === 'light' ? 'dark' : 'light') : c[1].kit.shirt];
  return { c, tone, look: tone.map((x) => LOOKS[x]), pat: c.map((x) => x.kit.pattern), accent: tone.map((x) => ACCENT[x]), records: who.records || [], forms: who.forms || [] };
}
const playerOf = (sd, team, i) => sd.c[team].squad[i] || sd.c[team].squad[0];
const lookOf = (sd, team, i) => (i === 0 ? keeperLook(sd.tone[team]) : sd.look[team]);
const short = (s) => String(s).toUpperCase().slice(0, 18);
function callText(call, sd) {
  if (!call) return '';
  const club = sd.c[call.team ?? 0], p = call.who != null && call.who >= 0 ? club.squad[call.who] : null;
  return t(call.key, { name: p ? p.name : '', team: club.name, code: club.code });
}

// ---------- the stadium camera ----------
// The pitch, 100 long and 1 across (far touchline 0, near 1), seen from high in the main stand: rows nearer the
// camera are lower and wider. The camera slides along to follow the ball (cam: the pitch x at the middle of the screen).
const FAR_Y = 36, NEAR_Y = 104, PXU = 3.1;
const rowY = (wy) => FAR_Y + (NEAR_Y - FAR_Y) * (wy * 0.85 + 0.15 * wy * wy);
const scaleAt = (wy) => 0.62 + 0.5 * wy;
const P = (wx, wy, cam) => { const sc = scaleAt(wy); return [80 + (wx - cam) * PXU * sc, rowY(wy), sc]; };
const ROWS = (() => { const r = []; for (let y = FAR_Y; y <= NEAR_Y; y++) { let lo = 0, hi = 1; for (let n = 0; n < 20; n++) { const m = (lo + hi) / 2; if (rowY(m) < y) lo = m; else hi = m; } r.push([y, (lo + hi) / 2]); } return r; })();
const camFor = (bx) => clamp(bx, 24, 76);
const seg = (scr, a, b, cam, c = W) => { const p = P(a[0], a[1], cam), q = P(b[0], b[1], cam); scr.line(Math.round(p[0]), Math.round(p[1]), Math.round(q[0]), Math.round(q[1]), c); };
const path = (scr, pts, cam) => { for (let i = 1; i < pts.length; i++) seg(scr, pts[i - 1], pts[i], cam); };
const arc = (cx, cy, r, a0, a1) => Array.from({ length: 17 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / 16; return [cx + Math.cos(a) * r, cy + (Math.sin(a) * r) / 65]; });

// the far stand: rows of heads, each end its own club's colours, on their feet when their side is on the attack
function farStand(scr, cam, sec, hype, cheer, sd) {
  scr.rect(0, 11, SW, FAR_Y - 11, K);
  for (let row = 0; row < 6; row++) for (let i = 0; i < 120; i++) {
    const wx = -30 + i * 1.35 + (row % 2) * 0.6, sc = 0.5 - row * 0.025, x = Math.round(80 + (wx - cam) * PXU * sc); if (x < 0 || x >= SW) continue;
    const r = hash(row * 300 + i), end = wx < 50 ? 0 : 1, up = (cheer === end && r < 0.4 + hype * 0.5) || hype > 0.8 + r * 0.3;
    const y = 28 - row * 3 - (up && wave(sec, 7 + r * 5, r * 9) > 0 ? 1 : 0), c = r < 0.2 ? S : end === 0 ? (sd.tone[0] === 'light' ? W : E) : sd.tone[1] === 'light' ? W : E;
    scr.set(x, y, c); if (r > 0.6) scr.set(x + 1, y, c);
  }
  // the boards along the far touchline, the House's advertisers in panels
  for (let i = -4; i < 14; i++) { const a = P(i * 9, 0, cam), b = P(i * 9 + 9, 0, cam), x0 = Math.round(a[0]), x1 = Math.round(b[0]); scr.rect(x0, FAR_Y - 4, x1 - x0, 3, i % 2 ? W : S); scr.rect(x0 + 2, FAR_Y - 3, Math.max(0, x1 - x0 - 4), 1, i % 2 ? S : E); }
  scr.rect(0, FAR_Y - 1, SW, 1, K);
}
function pitch(scr, cam) {
  for (const [y, wy] of ROWS) {
    const l = Math.round(P(0, wy, cam)[0]), r = Math.round(P(100, wy, cam)[0]);
    scr.rect(0, y, SW, 1, S); scr.rect(l, y, r - l, 1, E);
  }
  path(scr, [[0, 0], [100, 0], [100, 1], [0, 1], [0, 0]], cam); seg(scr, [50, 0], [50, 1], cam);
  path(scr, arc(50, 0.5, 9, 0, Math.PI * 2), cam);
  for (const g of [0, 100]) {
    const d = g ? -1 : 1, x = (n) => g + d * n;
    path(scr, [[g, 0.2], [x(16), 0.2], [x(16), 0.8], [g, 0.8]], cam); path(scr, [[g, 0.37], [x(5.5), 0.37], [x(5.5), 0.63], [g, 0.63]], cam);
    const s = P(x(11), 0.5, cam); scr.set(Math.round(s[0]), Math.round(s[1]), W);
    path(scr, arc(x(11), 0.5, 9, g ? Math.PI - 0.93 : -0.93, g ? Math.PI + 0.93 : 0.93), cam);
    for (const wy of [0, 1]) { const f = P(g, wy, cam); scr.rect(Math.round(f[0]), Math.round(f[1]) - 4, 1, 4, W); scr.rect(Math.round(f[0]) + d, Math.round(f[1]) - 4, 2 * d, 2, E); } // (the corner flags)
  }
}
// a goal on its line: the net behind, the posts and the bar
function goal(scr, g, cam, bulge = 0) {
  const d = g ? 1 : -1, a = P(g, 0.444, cam), b = P(g, 0.556, cam), h = Math.round(10 * a[2]);
  const na = P(g + d * 2.5, 0.444, cam), nb = P(g + d * 2.5, 0.556, cam);
  for (let y = Math.round(a[1]) - h; y <= Math.round(b[1]); y++) for (let x = Math.round(Math.min(a[0], na[0], nb[0])); x <= Math.round(Math.max(a[0], na[0], nb[0])); x++) if ((x + y) % 2 === 0 && (x - Math.round(a[0])) * d > 0) scr.set(x + (bulge ? d : 0), y, (x + y) % 4 ? E : W);
  scr.rect(Math.round(a[0]), Math.round(a[1]) - h, 1, h + 1, W); scr.rect(Math.round(b[0]), Math.round(b[1]) - h, 1, h + 1, W);
  scr.line(Math.round(a[0]), Math.round(a[1]) - h, Math.round(b[0]), Math.round(b[1]) - h, W);
}
// the near crowd along the bottom, in silhouette, up for the big moments
function nearCrowd(scr, cam, sec, hype, cheer) {
  scr.rect(0, 105, SW, 15, K);
  for (let i = 0; i < 40; i++) {
    const wx = -20 + i * 3.6, x = Math.round(80 + (wx - cam) * PXU * 1.25), r = hash(i + 4100); if (x < -4 || x > SW + 4) continue;
    const end = wx < 50 ? 0 : 1, jump = (cheer === end || hype > 0.85) && r < 0.3 + hype * 0.6 ? Math.round(Math.max(0, wave(sec, 5 + r * 3, r * 7)) * 3) : 0;
    scr.rect(x - 4, 111 - jump, 9, 9, S); crowdHead(scr, x, 108 - jump, animalAt(hash(i + 77)), r > 0.5 ? 1 : -1, 0.5, false);
  }
}

// The small players of the stadium view, a few pixels each: h head, s shirt, p shorts, k boots and legs. Each drawn
// with its feet at the anchor, facing right (mirrored to face left).
const SPR = {
  stand: ['.hh.', '.hh.', 'ssss', 'ssss', '.ss.', '.pp.', '.k.k', '.k.k', '.k.k'],
  run1: ['..hh', '..hh', '.sss', 'ssss', '.ss.', '.pp.', '.k.k', 'k..k', 'k...'],
  run2: ['..hh', '..hh', '.sss', 'sss.', '.ss.', '.pp.', '.kk.', '.kk.', '..k.'],
  kick: ['.hh..', '.hh..', 'sss..', 'sss..', '.ss..', '.pp..', '.k.k.', '.k..k', '.k...'],
  slide: ['.......', 'hh.....', 'hh.....', 'ssssppk', '.....kk'],
  lunge: ['.hh...', '.hh...', 'sss...', '.ss...', '.ss...', '.pp...', '.k..k.', '.k...k', 'k.....'],
  jump: ['s.hh.s', 's.hh.s', '.ssss.', '..ss..', '..ss..', '..pp..', '..kk..', '.k..k.', '......', '......'],
  dive: ['hh......', 'hhsssppk', '.......k'],
  point: ['.hh..', '.hhss', 'ssss.', 'ssss.', '.ss..', '.pp..', '.kk..', '.kk..', '.kk..'],
  up: ['...s', '.hhs', '.hhs', 'ssss', 'ssss', '.ss.', '.pp.', '.kk.', '.kk.', '.kk.'],
};
// (outlined in black, a pixel out, like every figure on the TV)
function sprite(scr, key, x, y, dir, look) {
  const rows = SPR[key], w = rows[0].length, x0 = Math.round(x - w / 2), y0 = Math.round(y) - rows.length + 1, col = { h: S, s: look.suit, p: look.legs, k: K };
  const each = (f) => rows.forEach((row, r) => { for (let c = 0; c < w; c++) { const ch = row[dir < 0 ? w - 1 - c : c]; if (ch !== '.') f(x0 + c, y0 + r, col[ch]); } });
  each((px, py, c) => { if (c !== K) { scr.set(px - 1, py, K); scr.set(px + 1, py, K); scr.set(px, py - 1, K); } }); // (the legs are their own outline)
  each((px, py, c) => scr.set(px, py, c));
}
// (at this size a kit is one tone, shirt and shorts: the light side white, the dark side black; the goalkeepers dark green)
const smallLook = (sd, team, i) => (i === 0 ? { suit: S, legs: S } : sd.tone[team] === 'light' ? { suit: W, legs: W } : { suit: K, legs: S });

// Where everyone is at the start or end of a play: each side in its shape round the ball, the carrier on it, the
// marker goal side of them. ball: [x, y] on the pitch; st: { team, who, mk }; ph: the phase.
function layout(ball, st, ph) {
  const out = [];
  for (const team of [0, 1]) {
    const right = GL.attacksRight(team, ph), bx = right ? ball[0] : 100 - ball[0], by = right ? ball[1] : 1 - ball[1], att = st ? st.team === team : team === 0;
    for (let i = 0; i < 11; i++) {
      let [x, y] = GL.homeOf(i, bx, by, att);
      if (st && att && st.who === i) { x = bx - 1.2; y = by; }
      if (st && !att && st.mk === i) { x = bx - 2.2; y = by + 0.03; } // (goal side of the carrier)
      out.push(right ? [x, y] : [100 - x, 1 - y]);
    }
  }
  return out;
}
// the players at a moment of a beat: positions mixed from the play's start to its end, each one's sprite and facing
function players(b, k, sec, ballNow) {
  const e = b.e, s0 = b.s0 || e?.s0, s1 = b.s1 || e?.s1 || s0, ph = b.ph;
  const A = layout([b.ball[0], b.ball[1]], s0, ph), B = layout([b.ball[2], b.ball[3]], s1, ph), u = k;
  return A.map((a, n) => {
    const team = n < 11 ? 0 : 1, i = n % 11, q = B[n], d = Math.hypot(q[0] - a[0], (q[1] - a[1]) * 60);
    let x = a[0] + (q[0] - a[0]) * u + wave(sec, 0.7, n) * 0.5, y = a[1] + (q[1] - a[1]) * u + wave(sec, 0.5, n * 1.7) * 0.008;
    const moving = d / Math.max(0.3, b.dur) > 1.2, f = Math.floor(sec * 8 + n) % 2;
    let key = moving ? (f ? 'run1' : 'run2') : 'stand', dir = Math.sign(ballNow[0] - x) || 1;
    const carrier = s0 && s0.team === team && s0.who === i, marker = s0 && s0.team !== team && s0.mk === i;
    if (carrier) { dir = GL.attacksRight(team, ph) ? 1 : -1; if (['pass', 'goalkick', 'corner', 'kickoff', 'shot', 'roll'].includes(b.kind) && k < 0.3) key = b.e?.header ? 'jump' : 'kick'; }
    if (carrier && e?.act === 'face' && e.res === 'dodged') y += Math.sin(Math.PI * k) * 0.05 * (y < 0.5 ? 1 : -1);
    if (marker && e?.act === 'face') { if (e.m === 'tackle' && k > 0.3 && k < 0.85) key = 'slide'; else if (e.m === 'poke' && k > 0.3 && k < 0.75) key = 'lunge'; }
    if (e?.by === i && team !== s0?.team && k > 0.55) key = 'lunge';
    if (i === 0 && b.kind === 'shot' && team !== e.team && e.dive && k > 0.42) { key = 'dive'; y = y + (ballNow[1] - y) * 0.7; }
    return { team, i, x, y, key, dir };
  });
}
// the referee: following play, a little behind it and nearer the camera; a signal for set pieces and the whistle
function referee(scr, ballNow, b, cam, sec) {
  const x = ballNow[0] + (b.ball[2] > b.ball[0] ? -7 : 7), y = clamp(ballNow[1] + 0.18, 0.05, 0.95), p = P(x, y, cam);
  sprite(scr, b.ref === 'whistle' ? 'up' : b.ref === 'point' ? 'point' : Math.floor(sec * 6) % 2 ? 'run1' : 'run2', p[0], p[1], ballNow[0] > x ? 1 : -1, REF);
}
// the ball: a white dot on the grass, up off its shadow in the air
function ballAt(b, k) {
  const [x0, y0, x1, y1, h] = b.ball, u = b.kind === 'settle' ? 1 : k;
  return [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, (h || 0) * Math.sin(Math.PI * Math.min(1, u))];
}
function drawBall(scr, bp, cam) {
  const p = P(bp[0], bp[1], cam), x = Math.round(p[0]), y = Math.round(p[1]), up = Math.round(bp[2] * 2.2 * p[2]);
  if (up > 0) scr.rect(x - 1, y, 2, 1, K);
  scr.rect(x - 2, y - 1 - up, 4, 2, K); scr.rect(x - 1, y - 2 - up, 2, 4, K); scr.rect(x - 1, y - 1 - up, 2, 2, W);
}
function stadium(scr, b, k, sec, sd, opts = {}) {
  const bp = opts.ball || (b.ball ? ballAt(b, k) : [50, 0.5, 0]), cam = opts.cam ?? camFor(bp[0]);
  farStand(scr, cam, sec, b.hype, b.cheer, sd); pitch(scr, cam);
  const scored = b.kind === 'shot' && b.e?.res === 'goal' && k > 0.8;
  goal(scr, 0, cam, scored && b.ball[2] < 50); goal(scr, 100, cam, scored && b.ball[2] > 50);
  const ps = opts.players || (b.ball ? players(b, k, sec, bp) : []);
  const ref = opts.noRef ? null : { ref: true, y: clamp(bp[1] + 0.18, 0.05, 0.95) };
  for (const pl of [...ps, ...(ref ? [ref] : [])].sort((a, c) => a.y - c.y)) {
    if (pl.ref) { referee(scr, bp, b.ball ? b : { ...b, ball: [bp[0], bp[1], bp[0], bp[1]] }, cam, sec); continue; }
    const p = P(pl.x, pl.y, cam); sprite(scr, pl.key, p[0], p[1], pl.dir, smallLook(sd, pl.team, pl.i));
  }
  drawBall(scr, bp, cam);
  nearCrowd(scr, cam, sec, b.hype, b.cheer);
}
// everyone in their places for the kick-off (and the walk out to them from the tunnel)
const lineUp = (ph, kickTeam) => layout([50, 0.5], { team: kickTeam, who: 9, mk: -1 }, ph).map(([x, y], n) => ({ team: n < 11 ? 0 : 1, i: n % 11, x, y, key: 'stand', dir: GL.attacksRight(n < 11 ? 0 : 1, ph) ? 1 : -1 }));

// ---------- the close-ups ----------
function closeBack(scr, sec, hype, cheer, sd) {
  scr.fill(K);
  for (let row = 0; row < 5; row++) for (let i = 0; i < 30; i++) {
    const r = hash(row * 50 + i + 900), x = i * 6 + (row % 2) * 3 - 2, end = x < 80 ? 0 : 1, up = (cheer === end && r < 0.5 + hype * 0.4) || hype > 0.85 + r * 0.2;
    const y = 16 + row * 6 - (up && wave(sec, 6 + r * 4, r * 8) > 0 ? 2 : 0);
    scr.rect(x - 2, y + 3, 5, 4, r < 0.3 ? S : end === 0 ? (sd.tone[0] === 'light' ? W : E) : sd.tone[1] === 'light' ? W : E); crowdHead(scr, x, y, animalAt(hash(row * 50 + i)), r > 0.5 ? 1 : -1, 0.4, false);
  }
  for (let i = 0; i < 6; i++) { scr.rect(i * 28, 46, 27, 6, i % 2 ? W : S); scr.rect(i * 28 + 4, 48, 19, 2, i % 2 ? S : E); }
  scr.rect(0, 52, SW, SH - 52, E);
  for (let y = 56; y < SH; y += 9) for (let x = (y / 9) % 2 ? 0 : 1; x < SW; x += 2) scr.set(x, y, S);
}
// a celebration (slide, the arms-back sprint, ducking under the corner flag, fists), the other side gutted, a goalkeeper's
// punt; each a club's player with their own animal's head
function closeUp(scr, b, k, sec, sd) {
  closeBack(scr, sec, b.hype, b.cheer, sd);
  const team = b.team, who = b.who ?? 9, pl = playerOf(sd, team, who), look = lookOf(sd, team, who), kit = { pat: who ? sd.pat[team] : null, accent: sd.accent[team] };
  const mate = playerOf(sd, team, who === 10 ? 9 : 10), dir = 1, s = k * b.dur;
  if (b.close === 'slide') {
    const x = Math.round(20 + Math.min(1, k / 0.6) * 80);
    big(scr, 'run1', x - 42 + Math.round(k * 30), 100, dir, 2.3, sd.look[team], mate.animal, sec, { joints: snap(place(Math.floor(sec * 8) % 2 ? F.run1 : F.run2, x - 42 + Math.round(k * 30), 100, dir, 2.3)), ...kit });
    big(scr, 'slide', x, 114, dir, 3, look, pl.animal, sec, { joints: snap(place(bob('slide', sec, 0, 2), x, 114, dir, 3)), ...kit });
  } else if (b.close === 'naruto') {
    const x = Math.round(14 + k * 120), f = Math.floor(sec * 9) % 2 ? 'naruto1' : 'naruto2';
    big(scr, f, x - 34, 102, dir, 2.3, sd.look[team], mate.animal, sec, { joints: snap(place(F[f === 'naruto1' ? 'naruto2' : 'naruto1'], x - 34, 102, dir, 2.3)), ...kit });
    big(scr, f, x, 116, dir, 3, look, pl.animal, sec, kit);
  } else if (b.close === 'flag') {
    scr.rect(128, 52, 2, 62, W); for (let i = 0; i < 9; i++) scr.rect(130, 53 + i, 12 - i + Math.round(wave(sec, 6, i * 0.4)), 1, i % 3 ? E : S);
    big(scr, 'run1', Math.round(20 + Math.min(1, k * 1.5) * 50), 104, dir, 2.3, sd.look[team], mate.animal, sec, { joints: snap(place(Math.floor(sec * 8) % 2 ? F.run1 : F.run2, Math.round(20 + Math.min(1, k * 1.5) * 50), 104, dir, 2.3)), ...kit });
    big(scr, s < 0.6 ? 'run1' : 'duck', 112, 116, dir, 3, look, pl.animal, sec, kit);
  } else if (b.close === 'fists') {
    const j = snap(place(bob('fists', sec, 1, 3), 80, 116 - Math.round(Math.abs(wave(sec, 5, 0)) * 6), dir, 3));
    big(scr, 'fists', 0, 0, dir, 3, look, pl.animal, sec, { joints: j, ...kit });
  } else if (b.close === 'punt') {
    const kicked = k > 0.55, j = snap(place(kicked ? F.punt : F.hold, 66, 116, dir, 3));
    big(scr, kicked ? 'punt' : 'hold', 0, 0, dir, 3, look, pl.animal, sec, { joints: j });
    const bx = kicked ? 96 + (k - 0.55) * 150 : j[HF][0] + 3, by = kicked ? 70 - (k - 0.55) * 160 : j[HF][1] - 1;
    if (by > 10) { scr.disc(Math.round(bx), Math.round(by), 3, K); scr.disc(Math.round(bx), Math.round(by), 2, W); }
  } else if (b.close === 'gutted' || b.close === 'head' || b.close === 'squat') {
    // the side that conceded: the goalkeeper down on the grass, a defender with their hands on their head; or the
    // shooter who missed
    if (b.close === 'gutted') {
      big(scr, 'sat', 52, 114, dir, 3, keeperLook(sd.tone[team]), playerOf(sd, team, 0).animal, sec);
      const d = playerOf(sd, team, 3); big(scr, 'head', 118, 112, -1, 2.6, sd.look[team], d.animal, sec, { joints: snap(place(bob('head', sec, 2, 0.6), 118, 112, -1, 2.6)), pat: sd.pat[team], accent: sd.accent[team] });
    } else big(scr, b.close, 80, 116, wave(sec, 0.8, 0) > 0 ? 1 : -1, 3, look, pl.animal, sec, { joints: snap(place(bob(b.close, sec, 0, b.close === 'head' ? 0.6 : 0), 80, 116, wave(sec, 0.8, 0) > 0 ? 1 : -1, 3)), ...kit });
  }
}
// the end: the winners celebrating, a loser down on the grass behind them
function finalUp(scr, b, k, sec, sd) {
  closeBack(scr, sec, 1, b.team, sd);
  const w = b.team, l = 1 - w;
  big(scr, 'sat', 128, 104, -1, 2.2, sd.look[l], playerOf(sd, l, 9).animal, sec, { pat: sd.pat[l], accent: sd.accent[l] });
  for (const [i, x, z] of [[10, 44, 2.6], [9, 82, 3]]) big(scr, 'fists', x, 116, x < 60 ? 1 : -1, z, sd.look[w], playerOf(sd, w, i).animal, sec, { joints: snap(place(bob('fists', sec, i, 3), x, 116 - Math.round(Math.abs(wave(sec, 5, i)) * 5), x < 60 ? 1 : -1, z)), pat: sd.pat[w], accent: sd.accent[w] });
}
// the kick-off, closer: the centre circle, the kickers over the ball, the other side across the line, the referee
function kickoffView(scr, b, k, sec, sd) {
  closeBack(scr, sec, b.hype, -1, sd);
  scr.line(80, 52, 80, 119, W); scr.ellipse(80, 98, 62, 14, W); scr.ellipse(80, 98, 61, 13, E); scr.rect(78, 52, 5, 1, W);
  const kt = b.e.s0.team, ot = 1 - kt, kd = GL.attacksRight(kt, b.ph) ? 1 : -1, at = (n) => 80 + kd * n;
  const fig = (team, i, x, y, z, d, key = 'stand') => big(scr, key, x, y, d, z, lookOf(sd, team, i), playerOf(sd, team, i).animal, sec, { pat: i ? sd.pat[team] : null, accent: sd.accent[team] });
  // the back of the picture first: the rest of both sides lined up, the referee by the line
  for (const [team, i, n, y] of [[kt, 2, -66, 70], [kt, 7, -40, 72], [ot, 3, 66, 70], [ot, 6, 42, 72], [ot, 5, 18, 74]]) fig(team, i, at(n), y, 1.15, team === kt ? kd : -kd);
  big(scr, 'stand', at(-10), 78, kd, 1.25, REF, sd.ref, sec);
  fig(kt, 5, at(-52), 92, 1.6, kd); fig(ot, 10, at(48), 94, 1.7, -kd);
  // the kick-off: the forward taps it back to the midfielder
  const tap = k > 0.5, bx = tap ? 80 - kd * Math.min(26, (k - 0.5) * 110) : 80;
  fig(kt, 6, at(-30), 112, 2.1, kd); fig(kt, 9, at(-6), 114, 2.2, kd, tap && k < 0.72 ? 'kick' : 'stand');
  scr.disc(Math.round(bx), 112, 2, K); scr.disc(Math.round(bx), 111, 1, W);
}
// the shootout: from behind the kicker, the goalkeeper head on in the goal
function pensView(scr, b, k, sec, sd) {
  closeBack(scr, sec, b.hype, b.cheer, sd);
  const e = b.e, kt = e.team, gt = 1 - kt, s = k * b.dur, res = b.kind === 'penRes', strike = res || s > 1.7, fly = res ? 1 : clamp((s - 1.7) / 0.5, 0, 1);
  // the goal: the net, the posts and the bar
  scr.rect(34, 40, 93, 52, K); for (let y = 42; y < 92; y += 4) scr.rect(35, y, 91, 1, S); for (let x = 37; x < 126; x += 4) scr.rect(x, 41, 1, 51, S);
  scr.rect(32, 38, 97, 3, W); scr.rect(32, 38, 3, 55, W); scr.rect(126, 38, 3, 55, W);
  scr.rect(60, 112, 41, 1, W); scr.disc(80, 113, 1, W);
  const side = e.n % 2, [ta, tu] = GL.targetAt(e.target, side), [da, du] = GL.targetAt(e.dive, side);
  const tx = 34 + ta * 92, ty = 40 + tu * 52, dx = 34 + da * 92, dy = 40 + du * 52;
  // the goalkeeper: ready on the line, then the dive at the kick
  const kl = keeperLook(sd.tone[gt]), ka = playerOf(sd, gt, 0).animal, dived = strike && fly > 0.2;
  if (!dived) big(scr, 'ready', 80, 92, 1, 1.9, kl, ka, sec, { view: 'front', joints: snap(place(bob('ready', sec, 0, 1), 80, 92, 1, 1.9)) });
  else if (e.dive === 'high') big(scr, 'fists', 80, 88, 1, 1.9, kl, ka, sec, { view: 'front' });
  else if (e.dive === 'legs') big(scr, 'crouch', 80, 92, 1, 1.9, kl, ka, sec, { view: 'front' });
  else { const d = dx < 80 ? -1 : 1; big(scr, 'dive', Math.round(80 + d * 18), Math.round(Math.max(60, dy + 6)), d, 1.9, kl, ka, sec); }
  // the ball: on the spot, then to its target (in the net, saved and out, or wide)
  const saved = e.res === 'saved', bx = 80 + (tx - 80) * fly, by = 113 + (ty - 113) * fly - Math.sin(Math.PI * fly) * 8;
  const out = saved && fly >= 1 ? [bx + (bx < 80 ? -14 : 14), by + 10] : [bx, by];
  scr.disc(Math.round(out[0]), Math.round(out[1]), 2, K); scr.disc(Math.round(out[0]), Math.round(out[1]), 1, W);
  // the kicker from behind: the run-up, the strike
  const kp = playerOf(sd, kt, e.who), kx = Math.round(strike ? 76 : 54 + Math.min(1, s / 1.6) * 22), ky = 140;
  big(scr, 'stand', kx, ky, 1, 3, lookOf(sd, kt, e.who), kp.animal, sec, { view: 'back', joints: snap(place(strike ? F.stand : Math.floor(sec * 8) % 2 ? F.run1 : F.run2, kx, ky, 1, 3)), pat: e.who ? sd.pat[kt] : null, accent: sd.accent[kt] });
}

// ---------- the bar and the cards ----------
// the match clock: minutes and seconds since the kick-off (on past the half's time in stoppage), ET in extra time
const clockOf = (b, f) => {
  if (b.ph > 3) return t('tv.gl.pens');
  const n = Math.floor(GL.phaseBase(b.ph) + Math.max(0, f.clock));
  return `${b.ph >= 2 ? `${t('tv.gl.et')} ` : ''}${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
};
function bar(scr, f, sd, stop, sec, replay, callT) {
  const b = f.b, y = 1; scr.rect(0, 0, SW, 11, K); scr.rect(0, 11, SW, 1, E);
  const sc = b.score, a = sd.c[0].code, z = sd.c[1].code;
  let x = 3; x += scr.text(a, x, y + 2, W) + 3;
  for (const [i, v] of [[0, sc[0]], [1, sc[1]]]) { const s = String(v), w = textWidth(s) + 4; scr.rect(x, y + 1, w, 7, i ? S : E); scr.text(s, x + 2, y + 2, W); x += w + (i ? 3 : 1); }
  scr.text(z, x, y + 2, W);
  const fin = b.scene === 'final' || (b.scene === 'card' && b.card === 'result');
  const clk = fin ? t('tv.gl.ft') : b.kind === 'whistle' && b.ph === 0 && f.k > 0.5 || (b.scene === 'desk' && b.kind === 'desk') ? t('tv.gl.ht') : clockOf(b, f);
  const cw = textWidth(clk); scr.text(clk, SW - 3 - cw, y + 2, W);
  if (!fin && clk !== t('tv.gl.ht') && b.ph < 4 && f.clock >= GL.phaseLen(b.ph) && stop[b.ph]) { const st = `+${stop[b.ph]}`, w = textWidth(st) + 4; scr.rect(SW - 6 - cw - w, y + 1, w, 7, W); scr.text(st, SW - 4 - cw - w, y + 2, K); }
  // the shootout: each side's kicks, scored and missed, a mark each
  if (b.ph > 3 || b.scene === 'pens') {
    scr.rect(0, 12, SW, 14, K);
    for (const team of [0, 1]) { const row = 14 + team * 6; scr.text(sd.c[team].code, 3, row, E); (b.pens?.[team] || []).forEach((g, i) => { scr.rect(20 + i * 5, row, 4, 4, g ? W : S); if (!g) scr.line(20 + i * 5, row, 23 + i * 5, row + 3, K); }); }
  }
  // the call under the bar, for a few seconds after it is made
  const line = callText(b.call, sd).toUpperCase();
  if (line && sec - callT < 4 && b.scene !== 'ad') { const yy = b.ph > 3 || b.scene === 'pens' ? 27 : 13, max = Math.floor((SW - 6) / 4), s = line.length > max ? line.slice(0, max - 1) + '.' : line; scr.rect(0, yy, SW, 8, K); centred(scr, s, yy + 2, W); }
  // live (or a replay, in the highlights)
  const tag = (replay ? t('tv.replay') : t('tv.live')).toUpperCase();
  if (!replay && wave(sec, 4, 0) > -0.5) scr.disc(4, 115, 1, W);
  scr.text(tag, replay ? 3 : 8, 113, W);
}
function card(scr, lines) {
  const w = Math.min(152, Math.max(...lines.map((l) => textWidth(l))) + 12), x = Math.round((SW - w) / 2), h = lines.length * 7 + 6, y = Math.round(62 - h / 2);
  scr.rect(x, y, w, h, K); scr.rect(x, y, w, 1, W); scr.rect(x, y + h - 1, w, 1, E);
  lines.forEach((l, i) => centred(scr, l, y + 4 + i * 7, i === 0 ? W : E));
}
const recText = (sd, i) => { const r = sd.records[i], f = sd.forms[i] ?? 0; return `${r ? `W${r[0]} L${r[1]}` : ''} ${t('tv.gl.form', { n: f > 0 ? `+${f}` : f })}`.trim(); };
function desk(scr, s, sec, cast, line) {
  scr.fill(K);
  for (let i = 0; i < 8; i++) { scr.rect(i * 20 + 9, 1, 2, 74, S); scr.rect(i * 20 + 4, 2, 12, 1, W); }
  scr.ellipse(80, 30, 18, 18, E); scr.ellipse(80, 30, 18, 6, S); scr.rect(62, 30, 37, 1, S); scr.rect(80, 12, 1, 37, S); // (the globe on the studio's screen)
  const words = t('tuner.globall').toUpperCase(); scr.text(words, Math.round((SW - textWidth(words)) / 2), 52, W);
  anchors(scr, s, sec, cast, t('tv.bug').toUpperCase()); bottomLine(scr, line);
}

const VIEWS = { ad: (scr, b, k, sec) => commercial(scr, b, k, sec), close: closeUp, final: finalUp, kickoff: kickoffView, pens: pensView };
// The channel for one match: draw(scr, sec) paints the broadcast at `sec` seconds in. who: { clubs, records, forms }.
export function globallChannel(bc, who, { replay = false } = {}) {
  const sd = sides(who), m = bc.match, cast = bc.cast || { ref: 'owl', desk: ['hog', 'fox'] }; sd.ref = cast.ref;
  // when each beat's call was made (the line under the bar shows for a few seconds after)
  let callT = 0; const calls = bc.beats.map((b, i) => { if (i === 0 || b.call !== bc.beats[i - 1].call) callT = b.t; return callT; });
  return {
    total: bc.total, finale: bc.finale,
    draw(scr, sec) {
      const f = frame(bc, sec), { b, k } = f, view = VIEWS[b.scene];
      if (view) { view(scr, b, k, sec, sd); if (b.scene === 'ad') return; }
      else if (b.scene === 'desk') { desk(scr, k * b.dur, sec, cast.desk, `${sd.c[0].code} ${b.score[0]}-${b.score[1]} ${sd.c[1].code}`); }
      else if (b.scene === 'pre' || b.scene === 'walk' || b.scene === 'card') {
        const kick = m.first, lined = lineUp(0, kick), u = b.scene === 'walk' ? Math.min(1, k * 1.15) : 1;
        const ps = b.scene === 'card' ? [] : lined.map((p) => ({ ...p, x: 50 + (p.x - 50) * u + (p.team ? 1.5 : -1.5) * (1 - u), y: 1.02 + (p.y - 1.02) * u, key: u < 1 ? (Math.floor(sec * 8 + p.i) % 2 ? 'run1' : 'run2') : 'stand' }));
        stadium(scr, b, k, sec, sd, { ball: [50, 0.5, 0], cam: 50, players: ps, noRef: b.scene === 'card' });
        if (b.scene === 'pre') card(scr, [t('tuner.globall').toUpperCase(), short(sd.c[0].name), recText(sd, 0), t('tv.vs').toUpperCase(), short(sd.c[1].name), recText(sd, 1)]);
        if (b.scene === 'card') {
          const score = `${sd.c[0].code} ${b.score[0]}-${b.score[1]} ${sd.c[1].code}`;
          if (b.card === 'result') card(scr, [t('tv.gl.fulltime').toUpperCase(), score, ...(m.pens ? [t('tv.gl.onPens', { a: m.pens[0], b: m.pens[1] }).toUpperCase()] : m.end === 'et' ? [t('tv.gl.aet').toUpperCase()] : []), t('tv.gl.won.reg', { team: short(sd.c[b.team].name) }).toUpperCase()]);
          else card(scr, [t(`tv.gl.card.${b.card}`).toUpperCase(), score]);
        }
      } else stadium(scr, b, k, sec, sd);
      bar(scr, f, sd, m.stop, sec, replay, calls[f.i]);
    },
  };
}

// ---------- before a bet: the studio show ----------
// Goals from other matches around the league (marked Highlights, Replay), the two announcers at the desk, and the
// commercials, round and round, as Prize Packing's (docs/GLOBALL.md, GB-9). seed: which matches and which announcers.
export function globallStudio(seed) {
  const rng = new RNG(seed >>> 0), cast = [rng.pick(ANIMALS), rng.pick(ANIMALS)];
  const goals = (n) => {
    const out = [];
    for (let tries = 0; out.length < n && tries < 12; tries++) {
      const a = rng.int(CLUBS.length), b = (a + 1 + rng.int(CLUBS.length - 1)) % CLUBS.length;
      const bc = GL.broadcast(GL.script(rng.int(2 ** 31), [{ p: 0.5 }, { p: 0.5 }])), ch = globallChannel(bc, { clubs: [a, b] }, { replay: true });
      for (const c of GL.highlights(bc).slice(0, 2)) out.push({ kind: 'hl', dur: c.t1 - c.t0, from: c.t0, ch });
    }
    return out;
  };
  const show = studioShow(rng, ({ add, adBreak, talk }) => { for (let c = 0; c < 4; c++) { for (const x of goals(3)) add(x); talk(); adBreak(); talk(); } },
    (scr) => { const h = t('tv.highlights').toUpperCase(), w = textWidth(h) + 6; scr.rect(SW - w, 111, w, 9, K); scr.text(h, SW - w + 3, 113, W); },
    (scr, into, sec, line) => desk(scr, into, sec, cast, t(`tv.gl.studio.${line}`, { a: t(`packing.animal.${cast[0]}`), b: t(`packing.animal.${cast[1]}`) })));
  return { ...show, cast };
}
