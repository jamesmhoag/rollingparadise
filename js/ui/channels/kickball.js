// Kickball on the Sports Book's TV (docs/KICKBALL.md): draws a broadcast (sport/kickball.js) at any moment, in six
// tones of green at 160 × 120. Every roll is seen from behind the roller (the standard pitch shot: out in centre field,
// a little to one side); a ball kicked into play cuts to high in the stands behind home plate, the whole diamond below,
// following the ball and the runners, and to one close camera for the moment of it (the outfield for a catch, a base
// for a close throw, the fence for a dinger). The announcers' desk has the field behind it, bright and washed out.
// Everyone is one of the twelve animals. Everything here is a function of the moment, so the same second always draws
// the same picture.
import { W, E, S, K, H, M, lighter, darker, TV_W as SW, TV_H as SH, textWidth } from '../pix.js';
import { frame } from '../../sport/packing.js';
import { ANIMALS } from '../../content/packers.js';
import * as KB from '../../sport/kickball.js';
import { TEAMS, ORDER } from '../../content/teams.js';
import { TUNING } from '../../content/tuning.js';
import { BUILDS } from '../athlete.js';
import { commercial, anchors, hash, centred, studioShow, bottomLine } from './packing.js';
import { sides, sprite, closeBack, drawAt, RUN, cycle, ball as bigBall, card, spray, rundown, callTimes, preCard, asClips, deskNames, blob, callLine, verbPose } from './globall.js';
import { camera, onScreen } from '../pix3d.js';
import { ground, stood, lineHalf, crowd, cast as castOn } from '../fieldcam.js';
import { RNG, clamp } from '../../util.js';
import { t } from '../../text.js';

const wave = (s, f, ph) => Math.sin(s * f + ph), lerp = (a, b, u) => a + (b - a) * u, mid = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
const pose = (s) => s.split(' ').map((p) => p.split(',').map(Number));
// the poses that are Kickball's own (the rest are Globall's, by name): facing right, feet at 0
const P = {
  wind: pose('0,-19 0,-16 0,-9 -3,-13 -5,-9 4,-13 7,-10 -1,-5 -2,0 2,-5 3,0'), // the roller: the arm drawn back
  bowl: pose('0,-14 0,-12 0,-6 -3,-9 -4,-5 3,-7 4,-2 -3,-3 -5,0 3,-3 5,0'), // … down low, letting it go along the ground
  flick: pose('0,-17 0,-14 0,-8 -3,-11 -5,-8 4,-12 8,-12 -2,-4 -3,0 2,-4 4,0'), // … side-arm, for the spin
  skip: pose('0,-18 0,-15 0,-8 -3,-13 -4,-17 3,-12 4,-7 -2,-4 -3,0 2,-4 3,0'), // … from up high, for the bounce
  punch: pose('0,-19 0,-16 0,-9 -2,-12 -1,-9 4,-15 8,-15 1,-5 1,0 -1,-5 -1,0'), // the umpire's strike
  safe: pose('0,-18 0,-15 0,-9 -5,-13 -9,-12 5,-13 9,-12 2,-5 3,0 -2,-5 -3,0'), // … arms out flat
  reach: pose('2,-18 1,-15 0,-9 3,-14 7,-15 3,-13 7,-13 3,-5 5,0 -2,-5 -4,0'), // the stretch for a throw
  mitt: pose('0,-19 0,-16 0,-9 -2,-17 -1,-21 2,-17 1,-21 1,-5 1,0 -1,-5 -1,0'), // both hands up under a fly
  toss: pose('1,-19 1,-16 0,-9 -2,-13 -4,-15 4,-15 8,-13 1,-5 2,0 -1,-5 -3,0'), // a throw let go
};
// (the umpire: a light shirt over black, to stand out against the backstop)
const REF = { skin: H, sleeve: H, suit: H, thigh: K, legs: K, shoes: K };
const WALK = cycle(['r1', 'r2', 'r3', 'r4'], 6), BOUNCE = (q) => (Math.floor(q * 3) % 2 ? 'ready2' : 'stand'), CHEER = (q) => (Math.floor(q * 4) % 2 ? 'leap' : 'wide');

// ---------- the match's people ----------
// who: { teams: [two team indexes], records, forms }. The home side changes tone if both wear the same.
function people(who) {
  const sd = sides({ clubs: who.teams, records: who.records, forms: who.forms }, TEAMS); sd.ix = who.teams;
  sd.small = sd.tone.map((x) => (x === 'light' ? { suit: W, legs: H, head: M } : { suit: K, legs: S, head: E }));
  return sd;
}
const man = (sd, team, id) => KB.playerOf(sd.ix[team], id);
const kit = (sd, team, id) => ({ look: sd.look[team], pat: sd.pat[team], accent: sd.accent[team], animal: man(sd, team, id).animal, build: 'kickball' });
const official = (animal) => ({ look: REF, animal, build: 'kickball' });
// who plays a position for the side in the field, with this roller on the strip
const idOf = (pos, rl) => (pos === 'R' ? rl : ORDER.indexOf(pos));
const short = (s) => String(s).toUpperCase().slice(0, 18);
function callText(call, sd) {
  if (!call) return '';
  const tm = sd.c[call.team ?? 0], p = call.who != null && call.who >= 0 ? man(sd, call.team ?? 0, call.who) : null;
  return t(call.key, { name: p ? p.name : '', team: tm.name, code: tm.code, n: call.n ?? 0 });
}

// ---------- the camera behind the roller ----------
// Out in centre field, a little to one side: the roller near and big with their back to us, the plate beyond with the
// kicker beside it, the catcher and the umpire behind, the backstop and the crowd behind them; the next kicker on deck.
const PLATE = [98, 71], HAND = [66, 108];
function rollBack(scr, sec, hype, cheer) {
  scr.fill(K);
  for (let row = 0; row < 5; row++) for (let n = 0; n < 28; n++) { // the crowd behind the plate, up for the big moments
    const r = hash(row * 131 + n * 17 + 40), x = n * 6 + (row % 2) * 3 - 2, up = hype > 0.55 && r < hype * 0.7 && wave(sec, 6 + r * 4, r * 9) > 0;
    const c = r < 0.2 ? S : r < 0.42 ? M : r < 0.6 ? E : r < 0.82 ? H : W, y = 13 + row * 6 - (up ? 1 : 0);
    blob(scr, x, y, c);
  }
  scr.tone(0, 12, SW, 10, 2); scr.tone(0, 22, SW, 8, 1); // (the roof's shadow down the stand)
  scr.tone(0, 12, SW, 34, 1, (x, y) => x % 4 === 0 || y % 4 === 0); // (the backstop's netting)
  for (const x of [20, 60, 100, 140]) scr.rect(x, 12, 1, 34, M);
  scr.rect(0, 44, SW, 5, S); scr.rect(0, 44, SW, 1, H); // (the wall under it, its top in the light)
  for (let n = 0; n < 6; n++) { const x = n * 28 + 4, k = n % 3; scr.rect(x, 45, 22, 3, [W, M, H][k]); scr.rect(x + 3, 46, 12 + k * 2, 1, [S, W, K][k]); }
  scr.rect(0, 49, SW, SH - 49, E);
  for (let y = 49; y < SH; y++) for (let x = (y % 2) * 2; x < SW; x += 4) if (((x + y * 3) >> 3) % 2) scr.set(x, y, M); // (the grass, mown)
  scr.tone(0, 49, SW, 2, 1);
  scr.ellipse(PLATE[0], PLATE[1] + 1, 44, 12, H); scr.tone(PLATE[0] - 44, PLATE[1] + 9, 89, 5, 1, (x, y) => (x + y) % 2 === 0); // (the dirt round the plate)
  scr.line(PLATE[0] - 3, PLATE[1] + 1, -20, 104, W); scr.line(PLATE[0] + 3, PLATE[1] + 1, 190, 96, W); // (the lines out to first and third)
  scr.rect(PLATE[0] - 3, PLATE[1] - 1, 7, 2, W); scr.rect(PLATE[0] - 2, PLATE[1] + 1, 5, 1, W); scr.rect(PLATE[0] - 3, PLATE[1] + 2, 7, 1, E);
  scr.ellipse(147, 68, 8, 2, H); // (the on-deck circle)
  scr.ellipse(HAND[0] - 10, 122, 48, 9, H); scr.rect(42, 116, 26, 2, W); scr.rect(42, 118, 26, 1, E); // (the roller's strip)
}
// where the kicker stands (a right-footer on our right of the plate, facing in), and how far off it the ball crosses
const kickSide = (p) => (p.foot === 'R' ? 1 : -1);
const lineX = (line, side) => PLATE[0] + (line - 2) * 3 * side;
// the roll on its way in, u 0 … 1: straight along the ground, curving for a spin, hopping for a bounce. → [x, y, r, up]
function rolled(e, u, side) {
  const f = (u * 2.2) / (1 + 1.2 * u), x = lerp(HAND[0], lineX(e.line, side), f), y = lerp(HAND[1], PLATE[1], f);
  const curl = e.del === 1 ? Math.sin(Math.PI * f) * 8 * side : 0, hop = e.del === 2 ? Math.abs(Math.sin(u * Math.PI * 3)) * 7 * (1 - 0.5 * u) : 0;
  return [x + curl, y, 4 - 2.2 * f, hop];
}
function smallBall(scr, x, y, r, up = 0) {
  scr.toneEllipse(Math.round(x) + 1, Math.round(y) + Math.round(r), Math.round(r) + 1, 1, 1);
  bigBall(scr, Math.round(x), Math.round(y - up), Math.max(1, Math.round(r)));
}
const UMP = { set: BOUNCE, strike: P.punch, punch: (q) => (Math.floor(q * 5) % 2 ? 'whistle' : P.punch), ball: 'stand', ball4: P.punch, foul: 'fists', out: 'whistle', up: 'whistle' };
// one frame of the roll camera. o: what everyone is doing (roller, kicker, ump: poses; ball: [x, y, r, up] or null;
// kx: how far the kicker stands off the plate; deck: whether the next kicker waits on deck)
function rollView(scr, b, sec, sd, cast, o) {
  const kt = b.kt, ft = 1 - kt, who = man(sd, kt, b.who), side = kickSide(who);
  rollBack(scr, sec, b.hype, b.cheer);
  if (o.deck !== false) drawAt(scr, BOUNCE, sec + 0.4, 147, -1, kit(sd, kt, o.deck ?? (b.slot + 1) % 9), sec, { scale: 1, y: 68, big: 1 });
  drawAt(scr, o.ump ?? UMP[b.ump] ?? 'stand', sec, PLATE[0] - side * 6, b.ump === 'ball4' ? -1 : 1, official(cast.ump), sec, { scale: 1.15, y: PLATE[1] - 15, big: 1, view: 'front', as: 'flexFront' });
  drawAt(scr, o.catcher || 'crouch', sec, PLATE[0], 1, kit(sd, ft, ORDER.indexOf('C')), sec, { scale: 1, y: PLATE[1] - 5, big: 1, view: 'front', as: 'flexFront' });
  if (o.ball && o.ball[4] !== 'near') smallBall(scr, ...o.ball);
  if (o.kicker) drawAt(scr, o.kicker, o.s ?? sec, o.kat ?? PLATE[0] + side * (o.kx ?? 17), -side, kit(sd, kt, b.who), sec, { scale: 1.3, y: PLATE[1] + 4, big: 1, as: o.kas || 'stand' });
  if (o.extra) o.extra();
  if (o.roller !== null) drawAt(scr, o.roller || 'hold', o.s ?? sec, o.rat ?? HAND[0] - 12, 1, kit(sd, ft, o.rid ?? b.rl), sec, { scale: 2.4, y: 126, big: 2, view: 'back', as: 'flexBack', shadow: false });
  if (o.ball && o.ball[4] === 'near') smallBall(scr, ...o.ball);
}
const RELEASE = [P.bowl, P.flick, P.bowl], WINDUP = [P.wind, P.wind, P.skip];
function rollBeat(scr, b, k, sec, sd, cast) {
  const e = b.e, s = k * b.dur, tc = b.wind + b.travel, side = kickSide(man(sd, b.kt, b.who)), u = (s - b.wind) / b.travel;
  const roller = [[0, (q) => (wave(q, 2.2, 0) > 0.6 ? 'step1' : 'hold')], [b.wind - 0.55, 'hold'], [b.wind - 0.28, WINDUP[e.del]], [b.wind, RELEASE[e.del]], [b.wind + 0.35, RELEASE[e.del]], [b.wind + 0.6, 'ready']];
  // the kicker: on their toes, then two steps into it and the swing (or the foot stays down)
  const kicker = e.take ? [[0, BOUNCE], [tc - 0.3, 'ready2'], [tc, 'stand']] : [[0, BOUNCE], [tc - 0.5, 'ready2'], [tc - 0.36, 'step1'], [tc - 0.2, 'step2'], [tc - 0.08, 'drop2'], [tc, 'strike']];
  const kx = e.take ? 17 : lerp(19, 9, clamp((s - (tc - 0.5)) / 0.5, 0, 1));
  rollView(scr, b, sec, sd, cast, { roller, kicker, kx, s, ball: u >= 0 ? rolled(e, clamp(u, 0, 1), side) : null });
}
// after a roll that was not put in play: the ball through to the catcher and back, or off foul; the umpire's call
function callBeat(scr, b, k, sec, sd, cast) {
  const e = b.e, s = k * b.dur, side = kickSide(man(sd, b.kt, b.who)), at = rolled(e, 1, side), foul = e.res.startsWith('foul');
  const dir = foul ? Math.sign(e.play.th) || 1 : 0;
  let ball = null;
  if (foul) { const f = s / 0.7; if (f < 1) ball = [at[0] - dir * f * 110, at[1] - f * 44 - Math.sin(Math.PI * f) * 10, 2 + f * 2, 0]; }
  else if (s < 0.12) ball = [lerp(at[0], PLATE[0], s / 0.12), lerp(at[1], PLATE[1] - 9, s / 0.12), 2, 0];
  else if (s > 0.9 && s < 1.4) { const f = (s - 0.9) / 0.5; ball = [lerp(PLATE[0], HAND[0], f), lerp(PLATE[1] - 12, HAND[1] - 6, f), 2 + 2 * f, Math.sin(Math.PI * f) * 8, 'near']; }
  const gone = e.end === 'k' || e.end === 'walk' || e.end === 'out';
  const kicker = e.take ? (gone && e.end === 'k' ? [[0, 'stand'], [0.5, 'head']] : gone ? [[0, 'stand'], [0.5, WALK]] : [[0, 'stand'], [0.4, 'lookUp'], [1.1, BOUNCE]])
    : e.res === 'miss' ? [[0, 'strike'], [0.18, 'follow'], [0.5, 'brake'], [0.9, gone ? 'head' : 'stand']] : [[0, 'strike'], [0.2, 'follow'], [0.8, e.end === 'out' ? 'head' : 'stand']];
  const kat = e.end === 'walk' && s > 0.5 ? PLATE[0] + side * 17 - (s - 0.5) * 30 : undefined;
  rollView(scr, b, sec, sd, cast, { roller: s > 1.3 ? 'hold' : 'ready', kicker, kx: e.take ? 17 : 9, kat, s, ball, catcher: !foul && s > 0.1 && s < 0.9 ? 'ready' : 'crouch' });
}
// a new kicker walks in from the on-deck circle; the umpire's "Kicker up!"
function upBeat(scr, b, k, sec, sd, cast) {
  const side = kickSide(man(sd, b.kt, b.who)), to = PLATE[0] + side * 17, u = clamp(k * 1.25, 0, 1);
  rollView(scr, b, sec, sd, cast, b.kind === 'kickerup' ? { kicker: null, deck: b.slot } : { kicker: u < 1 ? WALK : BOUNCE, kat: lerp(147, to, u), deck: false, roller: (q) => (wave(q, 2.2, 0) > 0.6 ? 'step1' : 'hold') });
}
// a relief roller: the manager out to the strip and the roller away with their head down; then the new arm warming up
function changeBeat(scr, b, k, sec, sd, cast) {
  const s = k * b.dur, team = b.team, boss = { look: sd.look[team], animal: TEAMS[sd.ix[team]].manager, build: 'kickball' };
  if (b.phase === 'out') {
    const mx = lerp(170, 96, clamp(s / 1.8, 0, 1)), away = Math.max(0, s - 2.2);
    rollView(scr, b, sec, sd, cast, { kicker: BOUNCE, rid: b.was, rat: HAND[0] - 12 - away * 34, roller: away > 0 ? cycle(['hw1', 'hw2'], 3) : 'hold',
      extra: () => drawAt(scr, s < 1.8 ? WALK : 'hug', s, mx, -1, boss, sec, { scale: 2, y: 122, big: 2 }) });
    return;
  }
  const rx = lerp(-20, HAND[0] - 12, clamp(s / 1.2, 0, 1)), f = (s - 1.7) / 0.7;
  rollView(scr, b, sec, sd, cast, { kicker: BOUNCE, rid: b.now, rat: rx, roller: s < 1.2 ? RUN : [[1.2, 'hold'], [1.45, P.wind], [1.7, P.bowl], [2.1, 'ready']], s,
    ball: f > 0 && f < 1 ? [lerp(HAND[0], PLATE[0], f), lerp(HAND[1], PLATE[1] - 6, f), 4 - 2 * f, 0] : null, catcher: f > 0.9 ? 'ready' : 'crouch' });
}

// ---------- the camera high behind home plate ----------
// The field in perspective: home plate at the bottom, the bases, the outfield and its fence, the stands beyond. A place
// on the field (x to the first-base side, y out to centre) → the screen; the camera tips up and across to follow a ball.
const HY = 110, VK = 100, VD = 95, SCL = 1.35, TW = 228, TH = 152, PX = 34, PY = 28, STANDS = 9;
const proj = (x, y) => { const w = y / (y + VD); return [80 + x * SCL * (1 - w), HY - VK * w, 1 - w]; };
// where the field is dirt: round the plate, the roller's strip, the base paths and the infield's arc
const dirtAt = (x, y) => { const a = Math.abs(x); return Math.hypot(x, y) < 13 || Math.hypot(x, y - 40) < 5 || (Math.hypot(x, y - 40) < 58 && a + Math.abs(y - KB.BASES[1][1]) >= KB.BASES[1][1] - 9 && y > a - 9); };
let TEX = null, TEX_FOR = 0;
function texture(fence) {
  if (TEX && TEX_FOR === fence) return TEX;
  TEX = new Uint8Array(TW * TH); TEX_FOR = fence;
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {
    const w = (HY - (j - PY)) / VK; let c = STANDS;
    if (w < 0.95) {
      const y = (VD * w) / (1 - w), sc = SCL * (1 - w), x = (i - PX - 80) / sc, a = Math.abs(x), r = Math.hypot(x, y);
      if (r <= fence && a - y <= 40) {
        const skin = dirtAt(x, y);
        c = Math.abs(a - y) < 0.7 / sc && y > 2 ? W : skin ? (hash(i * 31 + j * 977) < 0.06 ? E : H) : y < a ? M : r > fence - 8 ? ((i + j) % 2 ? H : E) : Math.floor(r / 17) % 2 ? E : (i + j) % 2 ? E : M;
      }
    }
    TEX[j * TW + i] = c;
  }
  return TEX;
}
function park(scr, ox, oy, sec, hype, cheer, sd, kt) {
  const fence = TUNING.kickball.fence, tex = texture(fence);
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
    const i = clamp(x - ox + PX, 0, TW - 1), j = clamp(y - oy + PY, 0, TH - 1); let c = tex[j * TW + i];
    if (c === STANDS) { // the crowd, in twos: a head, the dark between the rows, up when it is their side's moment
      const r = hash((i >> 1) * 7 + (j >> 1) * 1931), end = i < TW / 2 ? 0 : 1, up = (cheer === end || hype > 0.85) && r < hype * 0.6 && wave(sec, 6 + r * 5, r * 9) > 0;
      c = (j >> 1) % 3 === (up ? 1 : 0) ? K : r < 0.45 ? S : r < 0.75 ? M : r < 0.92 ? E : H; if (up && c !== K) c = lighter(c);
    }
    scr.px[y * SW + x] = c;
  }
  const at = (x, y) => { const p = proj(x, y); return [Math.round(p[0]) + ox, Math.round(p[1]) + oy]; };
  for (let th = -46; th <= 46; th += 1) { // the fence, its boards, the foul poles
    const [x, y] = at(...KB.polar(th, fence)), k = Math.floor((th + 46) / 8) % 3;
    scr.rect(x - 1, y - 5, 3, 5, k === 1 ? M : K); scr.rect(x - 1, y - 5, 3, 1, H); if (k === 1 && th % 2) scr.set(x, y - 3, W); if (Math.abs(th) === 46) scr.rect(x, y - 14, 1, 10, W);
  }
  for (const side of [-1, 1]) { // the dugouts, each side's on its own
    const [x, y] = at(side * 62, 6), mine = side < 0 ? 0 : 1;
    scr.rect(x - 11, y - 9, 22, 10, K); scr.rect(x - 12, y - 10, 24, 2, H); scr.rect(x - 11, y, 22, 1, S);
    for (let n = 0; n < 4; n++) { const up = kt === mine && hype > 0.8 && wave(sec, 7, n) > 0; scr.rect(x - 8 + n * 5, y - 5 - (up ? 1 : 0), 2, 2, sd.small[mine].suit === K ? M : W); scr.rect(x - 8 + n * 5, y - 3, 2, 2, sd.small[mine].suit === K ? S : H); }
  }
  for (const [i, bs] of KB.BASES.entries()) { const [x, y] = at(...bs); scr.rect(x - 1, y - 1, i ? 3 : 4, 2, W); scr.rect(x - 1, y + 1, i ? 3 : 4, 1, E); }
  { const [x, y] = at(...KB.STATION.R); scr.rect(x - 2, y, 5, 1, W); }
  return at;
}
// a ball along its path through a play, tt seconds in → [x, y, h]
function ballIn(p, tt) {
  let g = p.ball[0]; for (const x of p.ball) if (x.t0 <= tt) g = x;
  const u = clamp((tt - g.t0) / Math.max(0.01, g.t1 - g.t0), 0, 1), v = g.kind === 'ground' ? u * (1.6 - 0.6 * u) : u, at = mid(g.a, g.b, v);
  const h = g.kind === 'bounce' ? Math.abs(Math.sin(Math.PI * 2 * u)) * g.h * (1 - 0.6 * u) : Math.sin(Math.PI * u) * g.h;
  return [at[0], at[1], tt > g.t1 ? 1.2 : h + (g.kind === 'throw' ? 1.2 : 0)];
}
// where each fielder goes through a play: to the ball, to the base a throw is coming to, to their own base
const TRACKS = new WeakMap(), DUTY = { '1B': 1, '3B': 3, C: 0 };
function tracks(p) {
  if (TRACKS.has(p)) return TRACKS.get(p);
  const out = {}, bx = p.at?.[0] ?? p.land?.[0] ?? 0, aim = p.at || p.land || [0, 100];
  for (const pos of ORDER) out[pos] = [[0.3, KB.STATION[pos]]];
  if (p.at && p.by) out[p.by].push([p.tf, p.at]);
  for (const g of p.ball) if (g.kind === 'throw' && g.by) out[g.by].push([Math.max(g.t0, out[g.by].at(-1)[0] + 0.2), g.b]);
  for (const pos of ORDER) {
    if (out[pos].length > 1) continue;
    const st = KB.STATION[pos], to = DUTY[pos] != null ? KB.BASES[DUTY[pos]] : pos === 'R' ? st : pos === KB.coverOf(2, p.by, bx) ? KB.BASES[2] : mid(st, aim, pos === 'SS' || pos === '2B' ? 0.45 : 0.3);
    out[pos].push([Math.min(2.4, (p.tf || 2) + 0.4), to]);
  }
  TRACKS.set(p, out); return out;
}
const along = (keys, tt) => { let i = 0; while (i < keys.length - 1 && keys[i + 1][0] <= tt) i++; const a = keys[i], b = keys[i + 1]; return !b || tt <= a[0] ? a[1] : mid(a[1], b[1], clamp((tt - a[0]) / (b[0] - a[0]), 0, 1)); };
const DUGOUT = [[-60, 8], [60, 8]], COACH = { 1: [52, 30], 3: [-52, 30] }, DECK = [[-24, -4], [24, -4]];
// a runner through a play → [x, y, moving, sliding] (gone to the dugout once out or home)
function runnerIn(r, tt, kt, p) {
  let at = KB.BASES[r.from], moving = false, slide = false;
  for (const g of r.legs) {
    if (tt < g.t0) break;
    const u = clamp((tt - g.t0) / Math.max(0.01, g.t1 - g.t0), 0, 1) * (g.part ?? 1); at = mid(KB.BASES[g.a], KB.BASES[g.b % 4], u); moving = tt < g.t1;
    slide = moving && g.b >= 2 && g.t1 - tt < 0.3 && p.calls.some((c) => c.id === r.id && c.base === g.b);
  }
  const done = r.out ? r.out.t + 0.4 : r.home != null ? r.home : null;
  if (done != null && tt > done) { at = mid(at, DUGOUT[kt], clamp((tt - done) / 3, 0, 1)); moving = true; slide = false; }
  return [at[0], at[1], moving, slide];
}
const step = (sec, n) => (Math.floor(sec * 8 + n) % 2 ? 'run1' : 'run2');
function fieldView(scr, b, k, sec, sd, cast, opts = {}) {
  const kt = b.kt, ft = 1 - kt, e = b.e, p = e?.play && !e.play.foul ? e.play : null, s = k * b.dur, A = [];
  const tt = b.pt ? lerp(b.pt[0], b.pt[1], k) : 0, live = b.kind === 'play' || b.kind === 'replay';
  const put = (x, y, key, dir, look, id = -1, go = null) => A.push({ x, y, key, dir, look, id, go });
  const facing = (x, to) => (to[0] >= x ? 1 : -1);
  let ball = null;
  const stations = (team, rl, u = 1, from = null) => { for (const pos of ORDER) { const st = KB.STATION[pos], at = from ? mid(from, st, u) : st; put(at[0], at[1], u < 1 ? step(sec, pos.length) : 'stand', from ? facing(from[0], st) : 1, sd.small[team], idOf(pos, rl)); } };
  const onBase = (on) => on.forEach((id, i) => { if (id >= 0) put(KB.BASES[i + 1][0], KB.BASES[i + 1][1] - 1, 'stand', 1, sd.small[kt]); });
  if (live && p) {
    const tr = tracks(p); ball = ballIn(p, tt);
    for (const pos of ORDER) {
      const at = along(tr[pos], tt), nx = along(tr[pos], tt + 0.2), mv = Math.hypot(nx[0] - at[0], nx[1] - at[1]) > 0.4;
      const mine = pos === p.by, got = mine && Math.abs(tt - p.tf) < 0.35, thr = p.ball.some((g) => g.kind === 'throw' && g.from === pos && Math.abs(tt - g.t0) < 0.25);
      put(at[0], at[1], got ? (p.dive ? 'dive' : p.res === 'caught' ? 'jump' : 'lunge') : thr ? 'point' : mv ? step(sec, pos.length) : 'stand', mv ? facing(at[0], nx) : facing(at[0], [ball[0], 0]), sd.small[ft], idOf(pos, e.rl), mv ? [nx[0] - at[0], nx[1] - at[1]] : null);
    }
    for (const r of p.runners) { const [x, y, mv, sl] = runnerIn(r, tt, kt, p), nx = runnerIn(r, tt + 0.15, kt, p); put(x, y - 1, r.from === 0 && tt < 0.3 ? 'kick' : sl ? 'slide' : mv ? step(sec, r.id) : 'stand', x < 0 || (y > 60 && x <= 2) ? -1 : 1, sd.small[kt], r.id, mv && Math.hypot(nx[0] - x, nx[1] - y) > 0.2 ? [nx[0] - x, nx[1] - y] : null); }
  } else if (b.move === 'take') { stations(1, 8, clamp(k * 1.3, 0, 1), DUGOUT[1]); }
  else if (b.move === 'swap') { // one side jogs in, the other out
    const u = clamp(k * 1.2, 0, 1), was = ft, now = kt;
    for (const pos of ORDER) { const at = mid(KB.STATION[pos], DUGOUT[was], u); put(at[0], at[1], step(sec, pos.length), facing(at[0], DUGOUT[was]), sd.small[was]); }
    stations(now, 8, u * 0.6, DUGOUT[now]);
  } else {
    stations(ft, b.rl);
    if (b.move === 'walk') { // the kicker trots down to first, and everyone forced moves up
      const u = clamp(k * 1.15, 0, 1), ids = [e.who, ...e.on], was = [0, 1, 2, 3];
      ids.forEach((id, i) => { if (id < 0) return; const to = i === 0 ? 1 : e.after.on.indexOf(id) + 1 || 4, at = mid(KB.BASES[was[i]], KB.BASES[to % 4], to === was[i] ? 0 : u); put(at[0], at[1] - 1, to !== was[i] && u < 1 ? step(sec, i) : 'stand', 1, sd.small[kt]); });
    } else onBase(b.on);
    ball = b.move === 'settle' && p ? (() => { const from = ballIn(p, p.end + 0.6), at = mid(from, KB.STATION.R, clamp(k * 1.6, 0, 1)); return [at[0], at[1], Math.sin(Math.PI * clamp(k * 1.6, 0, 1)) * 5 + 1.2]; })() : null;
  }
  // the umpire behind the plate, the base coaches in their boxes (windmilling a runner on, or both hands up), the kicker on deck
  put(0, -11, 'stand', 1, { suit: K, legs: K, head: H });
  if (!b.move || b.move === 'walk' || b.move === 'settle') {
    for (const c of [1, 3]) { const sig = live && p ? p.sig.filter((x) => x.coach === c && x.t <= tt && tt - x.t < 1.2).at(-1) : null; put(COACH[c][0], COACH[c][1], sig ? (sig.go ? (Math.floor(sec * 8) % 2 ? 'up' : 'point') : 'jump') : 'stand', c === 1 ? -1 : 1, sd.small[kt]); }
    put(DECK[kt][0], DECK[kt][1], 'stand', kt ? -1 : 1, sd.small[kt]);
  }
  if (opts.cam3 && live && p && ball) return field3(scr, b, sec, sd, cast, A, ball, p); // (shown again: from another camera)
  // the camera follows the ball: across a little, and up when it is deep
  const bs = ball ? proj(ball[0], ball[1]) : [80, HY, 1], lift = ball ? ball[2] * 1.5 * bs[2] : 0;
  const ox = opts.still ? 0 : clamp(Math.round((80 - bs[0]) * 0.45), -30, 30), oy = opts.still ? 0 : clamp(Math.round((66 - (bs[1] - lift)) * 0.8), 0, 26);
  const at = park(scr, ox, oy, sec, b.hype, b.cheer, sd, kt);
  for (const a of A.sort((x, y) => y.y - x.y)) { const [x, y] = at(a.x, a.y); sprite(scr, a.key, x, y, a.dir, a.look); }
  if (ball) { const [x, y] = at(ball[0], ball[1]), up = Math.round(lift); scr.tone(x - 1, y, 3, 1, up > 1 ? 2 : 1); scr.rect(x - 2, y - 2 - up, 4, 3, K); scr.rect(x - 1, y - 3 - up, 2, 5, K); scr.rect(x - 1, y - 2 - up, 2, 3, W); scr.set(x, y - up, H); }
}

// ---------- the replays' cameras ----------
// A play shown again is not seen from high behind home: another camera has it (KB-22). A dinger from low behind the
// plate, the ball going away over the fence; a play at the plate from down the third-base line; a catch in the
// outfield from the fence, looking in; anything else from beside the first-base dugout. The field is drawn as that
// camera sees it (ui/fieldcam.js) and everyone on it is an athlete at a distance, turned as the camera sees them.
const FT = 6.3 / 23; // (a body unit, in the field's own)
function fieldTone(fence) {
  return (x, z, fp, vx, vz, se) => {
    const y = -z, a = Math.abs(x), r = Math.hypot(x, y); if (r > fence || a - y > 40) return -1;
    if (y > 2 && Math.abs(a - y) < 1.41 * lineHalf(fp, vx, vz, se, Math.SQRT1_2 * Math.sign(x || 1), Math.SQRT1_2, 0.35)) return W; // (the foul lines)
    for (const [bx, by] of KB.BASES) if (Math.abs(x - bx) < 1.6 && Math.abs(y - by) < 1.6) return W;
    if (dirtAt(x, y)) return hash(Math.floor(x * 2) * 31 + Math.floor(y * 2) * 977) < 0.05 ? E : H;
    return y < a ? M : r > fence - 8 ? H : Math.floor(r / 17) % 2 ? E : M; // (foul ground, the warning track, the outfield mown in rings)
  };
}
// what is round the field: the outfield fence and its boards, the stands over it and along the foul sides
function parkBeyond(fence, sd, sec, hype, cheer) {
  return (ox, oy, oz, dx, dy, dz, px, py, k) => {
    let best = Infinity, along = 0, wall = 0;
    const qa = dx * dx + dz * dz, qb = 2 * (ox * dx + oz * dz), qc = ox * ox + oz * oz - fence * fence, disc = qb * qb - 4 * qa * qc;
    if (qa > 1e-9 && disc >= 0) { const t = (-qb + Math.sqrt(disc)) / (2 * qa), x = ox + dx * t, y = -(oz + dz * t); if (t > 0 && Math.abs(x) - y <= 41) { best = t; along = Math.atan2(x, y) * fence; wall = 1; } }
    for (const sgn of [1, -1]) { const den = sgn * dx + dz; if (Math.abs(den) < 1e-9) continue; const t = (40 - (sgn * ox + oz)) / den, x = ox + dx * t, y = -(oz + dz * t); if (t > 0 && t < best && sgn * x >= 0 && Math.hypot(x, y) <= fence + 1) { best = t; along = sgn * 400 + y; wall = 2; } }
    if (best === Infinity) return K;
    const h = oy + dy * best, end = along < 0 ? 0 : 1; if (h < 0) return S;
    if (wall === 1 && h < 8) { const n = Math.floor(along / 22), f = along / 22 - n; return h > 7 ? H : f < 0.03 ? S : ((n % 3) + 3) % 3 === 1 ? (h > 2.5 && h < 5.5 && f > 0.2 && f < 0.8 ? W : M) : K; } // (the fence, its boards)
    if (wall === 2 && h < 4) return h > 3.2 ? H : S;
    if (h > 60) return K;
    const c = crowd(along / 3.2, (h - 4) / 3.2, best * k > 0.75, px, py, sd.tone[end] === 'light', (r) => (cheer === end || hype > 0.85) && r < hype * 0.6, sec);
    return h > 26 ? darker(c) : c;
  };
}
function field3(scr, b, sec, sd, cast, A, ball, p) {
  const fence = TUNING.kickball.fence, bw = [ball[0], -ball[1]], toward = (to, f) => [lerp(bw[0], to[0], f), 3, lerp(bw[1], -to[1], f)];
  const side = hash(Math.round(p.end * 100) + b.inn * 7) < 0.5 ? -1 : 1;
  const c = p.res === 'dinger' ? camera([side * 9, 7, 20], toward([0, 120], 0.35), 0.72) // (low behind the plate)
    : p.calls.some((x) => x.base === 4) ? camera([-40, 5, -14], toward([0, 0], 0.6), 0.6) // (down the third-base line, on the plate)
    : p.dive || p.res === 'caught' ? camera([clamp(ball[0] * 0.5, -60, 60), 12, -(fence - 6)], toward([0, 60], 0.25), 0.5) // (from the outfield fence, looking in)
    : camera([side * 62, 6, -10], toward([0, 62], 0.5), 0.62); // (beside a dugout)
  ground(scr, c, fieldTone(fence), parkBeyond(fence, sd, sec, b.hype, b.cheer));
  const list = castOn(scr, c), teamOf = (look) => (look === sd.small[0] ? 0 : look === sd.small[1] ? 1 : -1);
  for (const a of A) {
    const team = teamOf(a.look), x = a.x, z = -a.y, s = onScreen(c, [x, 0, z]); if (!s) continue;
    const who = team < 0 ? official(cast.ump) : kit(sd, team, a.id >= 0 ? a.id : 0), go = a.go ? [a.go[0], -a.go[1]] : a.key === 'stand' || a.key === 'jump' ? [bw[0] - x, bw[1] - z] : [a.dir, 0];
    list.add(s[2], () => stood(scr, c, x, z, go, FT, a.key === 'point' ? P.toss : a.key === 'jump' && a.id >= 0 ? P.mitt : verbPose(a.key, sec, a.id + team * 9 + 20), who.look, { animal: who.animal, pat: who.pat, accent: who.accent, build: BUILDS.kickball }));
  }
  list.ball([bw[0], ball[2] + 0.8, bw[1]], 0.75, (x, y, r) => bigBall(scr, x, y, r)); list.flush();
}

// ---------- the close cameras ----------
const FEET = 114;
// the dirt of the infield, over a close-up's grass: a base on it, the line running through
function dirt(scr, bx) {
  for (let y = 54; y < SH; y++) for (let x = 0; x < SW; x++) scr.px[y * SW + x] = hash(x * 53 + y * 911) < 0.05 ? E : (x + y) % 2 && y < 58 ? E : H;
  scr.tone(0, 54, SW, 2, 1); scr.rect(0, FEET - 2, SW, 1, W);
  scr.rect(bx - 6, FEET - 3, 13, 4, W); scr.rect(bx - 6, FEET + 1, 13, 1, E); scr.rect(bx + 6, FEET - 2, 1, 4, H);
}
// a close play at a base: the runner in from the left, the throw from the right, the umpire's call behind
function baseCam(scr, b, k, sec, sd, cast) {
  const c = b.c, e = b.e, kt = e.kt, ft = 1 - kt, s = k * b.dur, at = b.at - b.pt[0] + 0.0001, safe = !!c.safe, home = c.base === 4, first = c.base === 1 && c.how === 'force';
  closeBack(scr, sec, b.hype, b.cheer, sd, 0); dirt(scr, 100);
  const ump = s > at + 0.25 ? (safe ? P.safe : 'whistle') : 'ready2';
  drawAt(scr, ump, s, 140, -1, official(cast.ump), sec, { scale: 2, y: FEET - 20, big: 1, view: s > at + 0.25 ? 'front' : null, as: s > at + 0.25 ? 'flexFront' : 'stand' });
  // the throw: in before the runner if they are out, after if they are safe
  const tb = at + (safe ? 0.22 : -0.12), f = clamp((s - (tb - 0.5)) / 0.5, 0, 1), cover = idOf(home ? 'C' : KB.coverOf(c.base, null, 0), e.rl);
  const fj = drawAt(scr, [[0, 'ready'], [tb - 0.25, P.reach], [tb + 0.3, P.reach], [tb + 0.6, 'stand']], s, 106, -1, kit(sd, ft, cover), sec, { as: 'stand' });
  if (s > tb - 0.5 && s < tb) bigBall(scr, Math.round(lerp(170, fj[6][0], f)), Math.round(lerp(40, fj[6][1], f) - Math.sin(Math.PI * f) * 6), 3);
  else if (s >= tb) bigBall(scr, fj[6][0], fj[6][1], 3);
  // the runner: through the bag at first, sliding in anywhere else
  const v = 78, x0 = 96 - v * at, rx = x0 + v * Math.min(s, first || safe ? s : at) + (first ? 0 : 0), stop = !first && s > at - 0.25;
  const anim = first ? RUN : [[0, RUN], [at - 0.3, RUN], [at - 0.2, 'drop'], [at - 0.05, 'kneel'], [at + 0.15, 'slideBack'], [at + 0.9, safe ? 'roar2' : 'squat']];
  const x = first ? rx : Math.min(rx, 92);
  if (x < SW + 20) { const j = drawAt(scr, anim, s, x, 1, kit(sd, kt, c.id), sec, { as: stop ? 'slideBack' : 'run' }); if (stop && s < at + 0.2) spray(scr, j[8][0], s, 1); }
}
// a fly run down in the outfield: under it, hands up, in; or the dive
// (an outfield close-up's moment: the play, how far into the shot we are, and when the ball comes down in it)
const deepShot = (b, k) => ({ e: b.e, p: b.e.play, s: k * b.dur, at: b.e.play.hang - b.pt[0], ft: 1 - b.e.kt });
function catchCam(scr, b, k, sec, sd) {
  const { e, p, s, at, ft } = deepShot(b, k), who = kit(sd, ft, idOf(p.by, e.rl));
  const x = 40 + Math.min(s, at) * 34, pan = Math.max(0, x - 70);
  closeBack(scr, sec, b.hype, ft, sd, pan);
  const anim = p.dive ? [[0, RUN], [at - 0.3, RUN], [at - 0.12, 'dive'], [at + 0.7, 'dive'], [at + 1, 'kneel']] : [[0, RUN], [at - 0.45, RUN], [at - 0.25, 'brake'], [at - 0.1, P.mitt], [at + 0.5, P.mitt], [at + 0.8, 'hold']];
  const j = drawAt(scr, anim, s, x - pan, 1, who, sec, { as: p.dive && s > at - 0.12 && s < at + 0.7 ? 'flat' : 'run', lift: p.dive && s > at - 0.12 && s < at + 0.1 ? 8 : 0 });
  const f = clamp(s / at, 0, 1), hx = (j[4][0] + j[6][0]) / 2, hy = Math.min(j[4][1], j[6][1]) - 2;
  bigBall(scr, Math.round(s < at ? lerp(hx - 30, hx, f) : hx), Math.round(s < at ? lerp(-10, hy, f * f) : hy), 4);
}
// a dinger: the outfielder back to the fence and out of room, the ball over it and into the seats
function fenceCam(scr, b, k, sec, sd) {
  const { e, p, s, at, ft } = deepShot(b, k), x = 30 + Math.min(s, at - 0.2) * 40;
  closeBack(scr, sec, 1, e.kt, sd, x * 0.6);
  drawAt(scr, [[0, RUN], [at - 0.3, RUN], [at - 0.15, 'brake'], [at, 'lookUp'], [at + 0.5, 'head']], s, 40 + x * 0.4, 1, kit(sd, ft, ORDER.indexOf(p.th < -15 ? 'LF' : p.th > 15 ? 'RF' : 'CF')), sec, { as: 'stand' });
  const f = s / at, bx = lerp(-10, 150, f * 0.75), by = 20 + (f - 0.6) * (f - 0.6) * 60;
  if (f < 1.25) bigBall(scr, Math.round(bx), Math.round(by), Math.max(1, Math.round(5 - f * 3)));
}
// the dugout: the side on its bench, the manager at the rail; up and out for a dinger
function dugout(scr, b, k, sec, sd) {
  const team = b.team, s = k * b.dur, up = b.hype > 0.8;
  scr.fill(K); scr.rect(0, 12, SW, 10, S); scr.rect(0, 22, SW, 2, H); scr.rect(0, 24, SW, 1, M); // (the roof and its edge)
  for (let x = 6; x < SW; x += 38) scr.rect(x, 24, 3, 60, S);
  scr.rect(0, 84, SW, 5, M); scr.rect(0, 84, SW, 1, H); // (the bench)
  scr.rect(0, 100, SW, 20, E); scr.rect(0, 100, SW, 1, H); scr.tone(0, 101, SW, 3, 1);
  [3, 5, 6, 7, 1].forEach((id, n) => drawAt(scr, up ? CHEER : n % 2 ? 'sat' : 'satSlap', s + n * 0.3, 20 + n * 26, 1, kit(sd, team, id), sec, { scale: 1.9, y: up ? 98 : 92, big: 1, view: up ? 'front' : null, as: up ? 'flexFront' : 'stand', lift: up ? Math.round(Math.max(0, wave(sec, 7, n)) * 6) : 0, shadow: false }));
  scr.rect(0, 94, SW, 2, W); scr.rect(0, 96, SW, 1, H); for (let x = 12; x < SW; x += 30) scr.rect(x, 94, 2, 12, H); // (the rail)
  drawAt(scr, up ? CHEER : 'hug', s, 140, -1, { look: sd.look[team], animal: TEAMS[sd.ix[team]].manager, build: 'kickball' }, sec, { scale: 2.2, y: 116, big: 2, view: up ? 'front' : null, as: up ? 'flexFront' : 'stand' });
}
// the end: the winners out and jumping, square to the camera; a loser sat on the grass behind
function finalUp(scr, b, k, sec, sd) {
  const w = b.team, l = 1 - w;
  closeBack(scr, sec, 1, w, sd, 0);
  drawAt(scr, 'sat', sec, 134, -1, kit(sd, l, 2), sec, { scale: 2.2, y: FEET - 14, as: 'sitHead' });
  for (const [id, x, ph] of [[3, 44, 0], [0, 90, 1.7]]) drawAt(scr, (q) => (Math.sin(q * 7 + ph) > 0 ? 'leap' : 'wide'), sec, x, 1, kit(sd, w, id), sec, { lift: Math.round(Math.max(0, Math.sin(sec * 7 + ph)) * 10), view: 'front', as: 'flexFront' });
}
function closeUp(scr, b, k, sec, sd, cast) { return b.cam === 'catch' ? catchCam(scr, b, k, sec, sd) : b.cam === 'fence' ? fenceCam(scr, b, k, sec, sd) : baseCam(scr, b, k, sec, sd, cast); }

// ---------- the bar, the cards, the desk ----------
// The score bar along the top: both sides and their runs, the inning (an arrow up for the top, down for the bottom),
// a diamond with the occupied bases lit, the count (balls–strikes), the outs, and the roller's arm.
function bar(scr, f, sd, sec, replay, callT) {
  const b = f.b; scr.rect(0, 0, SW, 12, K); scr.rect(0, 10, SW, 1, S); scr.rect(0, 11, SW, 1, E);
  let x = 2;
  for (const i of [0, 1]) { const s = String(b.score[i]), w = textWidth(s) + 4; x += scr.text(sd.c[i].code, x, 3, b.kt === i ? W : H) + 2; scr.rect(x, 2, w, 7, i ? M : E); scr.text(s, x + 2, 3, W); x += w + 3; }
  const fin = b.scene === 'final' || b.card === 'result';
  if (fin) { const s = t('tv.kb.final').toUpperCase(); scr.text(s, SW - 3 - textWidth(s), 3, W); }
  else {
    for (let n = 0; n < 3; n++) scr.rect(x + 2 - n, b.half ? 7 - n : 3 + n, 1 + n * 2, 1, W); // (the arrow)
    x += 7; x += scr.text(String(b.inn), x, 3, W) + 5;
    // the diamond: second at the top, third to the left, first to the right
    for (const [i, dx, dy] of [[1, 4, 0], [2, 0, 3], [0, 8, 3]]) { const on = b.on[i] >= 0, bx = x + dx, by = 2 + dy; scr.set(bx + 1, by, on ? W : M); scr.rect(bx, by + 1, 3, 1, on ? W : M); scr.set(bx + 1, by + 2, on ? W : M); if (on) scr.set(bx + 1, by + 1, H); }
    x += 15; x += scr.text(`${b.count[0]}-${b.count[1]}`, x, 3, W) + 5;
    for (let n = 0; n < 3; n++) { scr.rect(x + n * 4, 4, 3, 3, n < b.outs ? W : S); if (n >= b.outs) scr.set(x + n * 4 + 1, 5, K); }
    x += 15; scr.rect(x, 4, 18, 3, S); scr.rect(x, 4, Math.round(18 * clamp(b.arm, 0, 1)), 3, b.arm < 0.35 ? H : W); scr.rect(x, 7, 18, 1, M); // (the arm)
  }
  // the call under the bar, for a few seconds after it is made
  const line = callLine(callText(b.call, sd), sec, callT, b);
  if (line) { scr.rect(0, 13, SW, 8, K); centred(scr, line, 15, W); }
  const tag = (replay || b.replay ? t('tv.replay') : t('tv.live')).toUpperCase(), rp = replay || b.replay;
  if (!rp && wave(sec, 4, 0) > -0.5) scr.disc(4, 115, 1, W);
  scr.rect(0, 111, textWidth(tag) + (rp ? 6 : 11), 9, K); scr.text(tag, rp ? 3 : 8, 113, W);
}
const scoreLine = (sd, b) => `${sd.c[0].code} ${b.score[0]}-${b.score[1]} ${sd.c[1].code}`;
// the announcers at their desk, the field behind them bright and washed out, the players still to be made out
function desk(scr, b, k, sec, sd, cast, line) {
  fieldView(scr, { ...b, move: b.move || null, kind: 'desk', e: null, pt: null }, k, sec, sd, cast, { still: true });
  const WASH = []; WASH[W] = W; WASH[H] = W; WASH[E] = H; WASH[M] = H; WASH[S] = E; WASH[K] = E;
  for (let i = 0; i < scr.px.length; i++) scr.px[i] = WASH[scr.px[i]];
  anchors(scr, k * b.dur, sec, cast.desk, t('tv.bug').toUpperCase()); bottomLine(scr, line);
}

const ROLL = { roll: rollBeat, call: callBeat, up: upBeat, kickerup: upBeat };
// The channel for one match: draw(scr, sec) paints the broadcast at `sec` seconds in. who: { teams, records, forms }.
export function kickballChannel(bc, who, { replay = false, cams = replay } = {}) {
  const sd = people(who), m = bc.match, cast = bc.cast || { ump: 'owl', desk: ['hog', 'fox'] };
  const calls = callTimes(bc);
  return {
    total: bc.total, finale: bc.finale,
    draw(scr, sec) {
      const f = frame(bc, sec), { b, k } = f;
      if (b.scene === 'ad') return commercial(scr, b, k, sec);
      if (b.scene === 'roll') ROLL[b.kind](scr, b, k, sec, sd, cast);
      else if (b.scene === 'field') fieldView(scr, b, k, sec, sd, cast, { cam3: cams || !!b.replay });
      else if (b.scene === 'close') closeUp(scr, b, k, sec, sd, cast);
      else if (b.scene === 'change') changeBeat(scr, b, k, sec, sd, cast);
      else if (b.scene === 'dugout') dugout(scr, b, k, sec, sd);
      else if (b.scene === 'final') finalUp(scr, b, k, sec, sd);
      else if (b.scene === 'desk') desk(scr, b, k, sec, sd, cast, scoreLine(sd, b));
      else { // a card over the empty field: the two sides, a kicking order, the result
        fieldView(scr, { ...b, move: 'card', e: null }, k, sec, sd, cast, { still: true });
        if (b.card === 'pre') preCard(scr, sd, t('tuner.kickball'));
        else if (b.card === 'lineup') card(scr, [short(sd.c[b.team].name), ...sd.c[b.team].squad.map((p, i) => `${i + 1} ${p.name.toUpperCase().padEnd(10)} ${p.pos.padStart(2)}`)]);
        else card(scr, [t('tv.kb.final').toUpperCase(), scoreLine(sd, b), ...(m.innings > TUNING.kickball.innings ? [t('tv.kb.extras', { n: m.innings }).toUpperCase()] : []), t('tv.kb.call.wins', { team: short(sd.c[b.team].name) }).toUpperCase()]);
      }
      bar(scr, f, sd, sec, replay, calls[f.i]);
    },
  };
}

// ---------- before a bet: the studio show ----------
// Highlights from other matches around the league (dingers, double plays, plays at the plate; marked Highlights,
// Replay), the two announcers at the desk, and the commercials, round and round, as Prize Packing's (KB-17).
export function kickballStudio(seed) {
  const rng = new RNG(seed >>> 0), cast = { ump: rng.pick(ANIMALS), desk: [rng.pick(ANIMALS), rng.pick(ANIMALS)] };
  const a0 = rng.int(TEAMS.length), sd = people({ teams: [a0, (a0 + 1 + rng.int(TEAMS.length - 1)) % TEAMS.length] });
  const clips = (n) => {
    const out = [];
    for (let tries = 0; out.length < n && tries < 8; tries++) {
      const a = rng.int(TEAMS.length), teams = [a, (a + 1 + rng.int(TEAMS.length - 1)) % TEAMS.length];
      const bc = KB.broadcast(KB.script(rng.int(2 ** 31), teams.map((team) => ({ p: 0.5, team }))));
      out.push(...asClips(rng.shuffle(KB.highlights(bc)).slice(0, 2), bc, (cut) => kickballChannel(cut, { teams }, { replay: true })));
    }
    return out;
  };
  const still = { kt: 0, rl: 8, on: [-1, -1, -1], hype: 0.3, cheer: -1, dur: 10 };
  const mark = (scr) => { const h = t('tv.highlights').toUpperCase(), x = SW - textWidth(h) - 6; scr.rect(x, 111, SW - x, 9, K); scr.text(h, x + 3, 113, W); };
  const show = studioShow(rng, rundown(clips), mark, (scr, into, sec, line) => desk(scr, still, into / still.dur, sec, sd, cast, t(`tv.kb.studio.${line}`, deskNames(cast.desk))));
  return { ...show, cast: cast.desk };
}
